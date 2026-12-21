import {mobile} from './mobile.js'
import { createCutFrames,clipMode } from './cut-frames.js'
import cut from './cut.wgsl?raw'
import { brushRecipe } from './brushes.js'
import * as T from 'three'
import { makeSheets,sheetSize } from './paper.js'
import PaperWorker from './paper-worker.js?worker&inline'
import { createWashCycle } from './wash-cycle.js'
import { createCardView,delayedRoot } from './orbit-cards.js'
import { createMotionWash } from './moving-wash.js'
import { createShadowCache } from './shadow-cache.js'
import { createRangeDraw, indexBounds } from './visible-ranges.js'
import repaint from './repaint.wgsl?raw'
import { lensParameters, lensScissor } from './lens.js'
import { writeSurfaceAnchors, writeStrokeAxes, writeStrokePaths } from './surfaces.js'
import { figureReserve } from './reserve.js'
import { setPaint } from './paint.js'
import { createGpuInk } from './gpu-ink.js'
import { createPaperPass } from './paper-pass.js'
import bindings from './bindings.wgsl?raw'
import mesh from './mesh.wgsl?raw'
import wash from './wash.wgsl?raw'
import cornell from './cornell.wgsl?raw'
import topology from './topology.wgsl?raw'

// A narrow Three.js renderer for our scene graph. The exact same buffers
// carry a rig from one pose to another. Only joint matrices, drawing
// pressures and model transforms need updating for a new exposure.
const vertexStride=26
function uploadMesh(device,geometry,ink=false) {
  const {position,normal,uv,skinIndex,skinWeight,undertone,paintLayers}=geometry.attributes
  const morph=geometry.morphAttributes.position?.[0]
  const data=new Float32Array(position.count*vertexStride)
  const ids=new Uint16Array(data.buffer)
  for(let i=0,p=0;i<position.count;i++,p+=vertexStride) {
    data[p+21]=undertone?.getX(i)??0
    if(paintLayers)for(let j=0;j<3;j++)data[p+22+j]=paintLayers.getComponent(i,j)
    data[p]=position.getX(i)
    data[p+1]=position.getY(i)
    data[p+2]=position.getZ(i)
    if(normal){
      data[p+3]=normal.getX(i)
      data[p+4]=normal.getY(i)
      data[p+5]=normal.getZ(i)
    }
    data[p+6]=uv?.getX(i)??0
    data[p+7]=uv?.getY(i)??0
    if(skinIndex){
      for(let k=0;k<4;k++){
        data[p+8+k]=skinWeight.getComponent(i,k)
        ids[(p+12)*2+k]=skinIndex.getComponent(i,k)
      }
    }
    if(morph){
      data[p+14]=morph.getX(i)
      data[p+15]=morph.getY(i)
      data[p+16]=morph.getZ(i)
    }
  }
  // Use the same morph channel as the pose-dependent pen drawings.
  // Other morphs (the blinking lids in particular) retain their own axes.
  const nib=writeStrokeAxes(geometry,data,14,vertexStride,21)
  writeSurfaceAnchors(geometry,data,17,vertexStride,25)
  if(nib)writeStrokePaths(geometry,data,vertexStride,14,17,25)
  function buffer(array,usage) {
    const gpu=device.createBuffer({size:Math.ceil(array.byteLength/4)*4,usage,mappedAtCreation:true})
    new array.constructor(gpu.getMappedRange()).set(array)
    gpu.unmap()
    return gpu
  }
  // In topology mode the same storage is addressed by triangle corner.
  // No expanded vertex stream, CPU edge list or second copy of a rig.
  const dynamic=position.usage===T.DynamicDrawUsage
  const vertices=buffer(data,GPUBufferUsage.VERTEX|GPUBufferUsage.STORAGE|(dynamic?GPUBufferUsage.COPY_DST:0))
  const index=geometry.index?.array
  const indices=index && buffer(index,GPUBufferUsage.INDEX|GPUBufferUsage.STORAGE)
  const format=index instanceof Uint16Array?'uint16':'uint32'
  geometry.addEventListener('dispose',function release(){
    vertices.destroy()
    indices?.destroy()
    geometry.removeEventListener('dispose',release)
  })
  const count=index?.length??position.count
  const refresh=dynamic?dynamicUpload(device,geometry,vertices,data,nib):null
  // Keep pigment batches intact. Splitting triangles at new draw calls
  // can subtly change the shader's screen-space derivatives at seams.
  const bounds=ink&&!dynamic&&!skinIndex&&!morph&&index&&count>=1536&&geometry.userData.surfaceCounts
    ?indexBounds(index,data,vertexStride,nib):null
  return {vertices,indices,format,nib,refresh,bounds,
    get count(){return Math.min(count,geometry.drawRange.count)}}
}

// Only meshes that deform need to retain their interleaved CPU copy.
// Keep wash anchors and stroke seeds in the original pose. Update the
// centreline with the cloth so a width change never pulls its seams off.
function dynamicUpload(device,geometry,vertices,data,nib){
  const {position,normal,undertone}=geometry.attributes
  let version=position.version
  return ()=>{
    if(version===position.version)return
    version=position.version
    for(let i=0,p=0;i<position.count;i++,p+=vertexStride){
      if(undertone)data[p+21]=undertone.getX(i)
      for(let k=0;k<3;k++){
        data[p+k]=position.array[i*3+k]
        if(normal)data[p+3+k]=normal.array[i*3+k]
      }
    }
    if(nib)writeStrokeAxes(geometry,data,14,vertexStride,21)
    device.queue.writeBuffer(vertices,0,data)
  }
}

function tile(device,map){
  const {width,height,data}=map.image
  const size=[width,height]
  const texture=device.createTexture({size,format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING |
    GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT})
  if(data)device.queue.writeTexture({texture},data,{bytesPerRow:width*4},size)
  else device.queue.copyExternalImageToTexture({source:map.image},{texture},size)
  return texture
}

// Only the modeled pen strokes and lettering need four coverage samples.
// Seed their temporary depth buffer from the painted surface so a strand
// disappears behind the cheek, without ever writing to the contour guide.
const inkSamples=4
function inkDepthPipeline(device) {
  const module=device.createShaderModule({label:'Ink occlusion',code:/* wgsl */ `
    @group(0) @binding(0) var surfaces:texture_depth_2d;
    @vertex fn page(@builtin(vertex_index) i:u32) -> @builtin(position) vec4f {
      return vec4f(f32((i<<1u)&2u)*2.-1.,f32(i&2u)*2.-1.,0.,1.);
    }
    // WebKit treats a bare scalar return as color attachment 0 even
    // with frag_depth. A struct keeps the depth output separate.
    struct PenDepth { @builtin(frag_depth) value: f32 }
    @fragment fn depth(@builtin(position) pos:vec4f) -> PenDepth {
      return PenDepth(textureLoad(surfaces,vec2i(pos.xy),0));
    }
  `})
  return device.createRenderPipelineAsync({
    label:'Copy surface depth for pen',layout:'auto',
    vertex:{module,entryPoint:'page'},
    fragment:{module,entryPoint:'depth',targets:[{format:'rgba8unorm',writeMask:0},{format:'r8unorm',writeMask:0}]},
    multisample:{count:inkSamples},
    depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'always'}
  })
}

async function makePipelines(device,layouts) {
  const module=device.createShaderModule({label:'Three mesh, pigment and light',code:[bindings,cut,mesh,wash,cornell,topology].join('\n')})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'))
  const vertex={module,entryPoint:'mesh',buffers:[{arrayStride:vertexStride*4,attributes:[
    {shaderLocation:0,offset:0,format:'float32x3'},
    {shaderLocation:1,offset:12,format:'float32x3'},
    {shaderLocation:2,offset:24,format:'float32x2'},
    {shaderLocation:3,offset:32,format:'float32x4'},
    {shaderLocation:4,offset:48,format:'uint16x4'},
    {shaderLocation:5,offset:56,format:'float32x3'},
    {shaderLocation:6,offset:68,format:'float32x4'},
    {shaderLocation:7,offset:84,format:'float32'},
    {shaderLocation:8,offset:88,format:'float32x3'},
    {shaderLocation:9,offset:100,format:'float32'},
  ]}]}
  function pipeline(entryPoint,additive=false,glaze=false){
    const surface=entryPoint==='wash'||entryPoint==='cutWash'
    const target={format:'rgba8unorm'}
    if(glaze)target.writeMask=GPUColorWrite.RED|GPUColorWrite.GREEN|GPUColorWrite.BLUE
    if(additive)target.blend={
      color:{operation:'add',srcFactor:'one',dstFactor:'one-minus-src-alpha'},
      alpha:{operation:'add',srcFactor:'zero',dstFactor:'one'}
    }
    const targets=[target]
    if(entryPoint==='drawing'||entryPoint==='lettering')targets.push({format:'r8unorm'})
    if(surface||additive)targets.push({format:'rgba8unorm',writeMask:additive||glaze?0:GPUColorWrite.ALL})
    if(surface||additive)targets.push({format:'r8unorm',writeMask:additive||glaze?0:GPUColorWrite.ALL})
    return device.createRenderPipelineAsync({
      label:entryPoint,vertex,
      multisample:{count:entryPoint==='drawing'||entryPoint==='lettering'?inkSamples:1},
      layout:device.createPipelineLayout({bindGroupLayouts:surface?[layouts[0],layouts[1],layouts[3]]:
        entryPoint==='drawing'?layouts.slice(0,2):layouts.slice(0,3)}),
      fragment:{module,entryPoint,targets},
      primitive:{topology:'triangle-list',cullMode:'none'},
      depthStencil:{format:'depth32float',depthWriteEnabled:!additive&&!glaze,depthCompare:'less-equal'}
    })
  }
  const cast=device.createRenderPipelineAsync({
    label:'Key light projection',fragment:{module,entryPoint:'shadowCut',targets:[]},vertex:{...vertex,entryPoint:'lightMesh'},
    layout:device.createPipelineLayout({bindGroupLayouts:layouts.slice(0,2)}),
    primitive:{topology:'triangle-list',cullMode:'none'},
    depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'less',depthBias:2,depthBiasSlopeScale:1.65}
  })
  const wire=device.createRenderPipelineAsync({
    label:'Live triangle topology',
    layout:device.createPipelineLayout({bindGroupLayouts:[layouts[0],layouts[1],layouts[4]]}),
    vertex:{module,entryPoint:'triangleCorner',constants:{vertexStride}},
    fragment:{module,entryPoint:'clay',targets:[{format:'rgba8unorm'},{format:'rgba8unorm',writeMask:0},{format:'r8unorm',writeMask:0}]},
    primitive:{topology:'triangle-list',cullMode:'none'},
    depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'less-equal'}
  })
  return Promise.all([pipeline('wash'),pipeline('lightSprite',true),pipeline('drawing'),pipeline('lettering'),cast,pipeline('cutWash',false,true),wire,pipeline('cutWash')])
}

// Let the GPU compile pipelines while a worker paints the two texture sheets.
// Older browsers and pages that disallow blob workers keep the synchronous path.
function paintSheets(){
  if(typeof OffscreenCanvas==='undefined')return Promise.resolve(makeSheets())
  return new Promise((resolve,reject)=>{
    const worker=new PaperWorker()
    worker.onmessage=({data})=>{worker.terminate();resolve(data)}
    worker.onerror=event=>{event.preventDefault();worker.terminate();reject(event.error)}
  }).catch(()=>makeSheets())
}

export async function makeRenderer(canvas,onLoss) {
  const sheets=paintSheets()
  const adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})
  if(!adapter)throw new Error('WebGPU is unavailable. Open this page in a WebGPU-enabled browser with hardware acceleration on, using localhost or HTTPS.')
  const device=await adapter.requestDevice()
  const {VERTEX:V,FRAGMENT:F}=GPUShaderStage
  const groupLayout=entries=>device.createBindGroupLayout({entries})
  const sampled={visibility:F,texture:{sampleType:'float'}}
  const sampler={visibility:F,sampler:{type:'filtering'}}
  const layouts=[
    groupLayout([
      {binding:0,visibility:V|F,buffer:{type:'uniform'}},{binding:1,...sampled},{binding:2,...sampler},{binding:3,...sampled}
    ]),
    groupLayout([
      {binding:0,visibility:V|F,buffer:{type:'uniform',hasDynamicOffset:true}},
      {binding:1,visibility:V,buffer:{type:'read-only-storage'}}
    ]),
    groupLayout([{binding:0,...sampled},{binding:1,...sampler}]),
    groupLayout([{binding:2,...sampled},{binding:3,visibility:F,texture:{sampleType:'depth'}},
      {binding:4,visibility:F,sampler:{type:'comparison'}},{binding:7,...sampled}]),
    groupLayout([5,6].map(binding=>({binding,visibility:V,buffer:{type:'read-only-storage'}}))),
  ]
  const size=[sheetSize,sheetSize]
  const sheetTexture=()=>device.createTexture({size,format:'rgba8unorm',
    usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
  const washMap=sheetTexture(),paperMap=sheetTexture()
  const upload=sheets.then(({wash,paper})=>{
    device.queue.writeTexture({texture:washMap},wash,{bytesPerRow:sheetSize*4},size)
    device.queue.writeTexture({texture:paperMap},paper,{bytesPerRow:sheetSize*4},size)
  })
  const filter={minFilter:'linear',magFilter:'linear'}
  const clamp=device.createSampler(filter)
  const repeat=device.createSampler({...filter,addressModeU:'repeat',addressModeV:'repeat'})
  const bind=(index,...resources)=>device.createBindGroup({layout:layouts[index],
    entries:resources.map((resource,binding)=>({binding,resource}))})
  function buffer(size,usage=GPUBufferUsage.UNIFORM){
    return device.createBuffer({size,usage:usage|GPUBufferUsage.COPY_DST})
  }
  const frame=new Float32Array(392), globals=buffer(frame.byteLength)
  const fixed=washMap.createView()
  const surfaceBindings=view=>({view,common:bind(0,{buffer:globals},fixed,repeat,view)})
  const staticWash=surfaceBindings(fixed)
  const [pipelines,paper,ink,cycle,seedInk]=await Promise.all([
    makePipelines(device,layouts),createPaperPass(device,washMap,paperMap),createGpuInk(canvas,onLoss,device,paperMap.createView(),repeat),
    createWashCycle(device,repaint,surfaceBindings),inkDepthPipeline(device),upload
  ])
  const sampleMotion=createMotionWash()
  const deposits=new WeakMap()
  const castMap=device.createTexture({label:'Light depth',size:[1536,1536],format:'depth32float',
    usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT})
  const castView=castMap.createView()
  const fromLight=frame.subarray(252,268)
  const needsShadow=createShadowCache(fromLight,frame.subarray(344,364),o=>{
    // skin uploads just once per rig per frame, also for the surface pass.
    skin(o)
    return rigs.get(o.skeleton).data
  })
  const compare=device.createSampler({...filter,compare:'less-equal'})
  const lightGroup=view=>device.createBindGroup({layout:layouts[3],entries:[
    {binding:2,resource:view},{binding:3,resource:castView},{binding:4,resource:compare},{binding:7,resource:paperMap.createView()}
  ]})
  const castGroup=lightGroup(fixed)
  const opticalPasses=new WeakMap()
  let opticalView,opticalGroup
  const sun=new T.OrthographicCamera(-13,13,13,-13,.1,36)
  const softbox=new T.OrthographicCamera(-1650,1650,1400,-1400,10,11800)
  const meshes=new WeakMap(),rigs=new WeakMap(),decals=new WeakMap()
  const alignment=device.limits.minUniformBufferOffsetAlignment
  const drawBytes=128*4
  const stride=Math.ceil(drawBytes/alignment)*alignment
  const capacity=2048
  const records=new Float32Array(capacity*stride/4)
  const draws=buffer(records.byteLength)
  const noLayers=new Float32Array(8)
  const noWash=new Float32Array(4)
  const noGlaze=[0,0,0,-1]
  const drawUniform={buffer:draws,size:drawBytes}
  const rigid=bind(1,drawUniform,{buffer:buffer(64,GPUBufferUsage.STORAGE)})
  const matrix=new T.Matrix4(),normal=new T.Matrix4(),localBone=new T.Matrix4()
  const rgb=new T.Color()
  const cards=createCardView()
  const visible=createRangeDraw()
  const roomTransforms=new WeakMap()
  const cuts=createCutFrames()
  let lowerEdge,figureEdge
  let painting,marks,relief,reliefView,flow,flowView,depth,colorView,inkView,zView,paperColor,frameId=0

  let penSamples,penDepth,fillSamples,fills,fillView,inkPass,inkSurface
  let output=[1,1],overscan=1,cube=false,compactStreet=false
  function resize(w,h){
    const dpr=Math.min(Math.max(window.devicePixelRatio,1.52),2.5,2280/w,3328/h)
    output=[Math.max(2,Math.round(w*dpr)),Math.max(2,Math.round(h*dpr))]
    allocate()
  }
  function allocate(){
    // Keep the full lens field of view but cap the offscreen wash and
    // multisampled ink buffers on touch devices for the two street scenes.
    const ratio=compactStreet
      ?Math.min(overscan,1.25,1792/Math.max(...output))
      :Math.min(overscan,3328/Math.max(...output))
    const tile=Math.min(compactStreet?640:1108,Math.ceil(Math.max(...output)*.55))
    const width=cube?3*tile:Math.ceil(output[0]*ratio)
    const height=cube?2*tile:Math.ceil(output[1]*ratio)
    if(width===painting?.width&&height===painting.height)return
    const usage=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING
    painting?.destroy()
    depth?.destroy()
    marks?.destroy()
    fills?.destroy()
    flow?.destroy()
    relief?.destroy()
    relief=device.createTexture({label:'Paper relief',size:[width,height],format:'r8unorm',usage})
    reliefView=relief.createView()
    painting=device.createTexture({label:'Pigments + coverage',size:[width,height],format:'rgba8unorm',usage})
    depth=device.createTexture({label:'Silhouette depth',size:[width,height],format:'depth32float',usage})
    marks=device.createTexture({label:'Hand-drawn marks',size:[width,height],format:'rgba8unorm',usage})
    fills=device.createTexture({label:'Solid ink coverage',size:[width,height],format:'r8unorm',usage})
    fillView=fills.createView()
    flow=device.createTexture({label:'Surface flow and overlap pressure',size:[width,height],format:'rgba8unorm',usage})
    flowView=flow.createView()
    inkView=marks.createView()
    colorView=painting.createView()
    zView=depth.createView()
    penSamples?.destroy()
    fillSamples?.destroy()
    penDepth?.destroy()
    const transient={size:[width,height],sampleCount:inkSamples,usage:GPUTextureUsage.RENDER_ATTACHMENT}
    penSamples=device.createTexture({...transient,label:'Pen coverage',format:'rgba8unorm'})
    fillSamples=device.createTexture({...transient,label:'Solid ink samples',format:'r8unorm'})
    penDepth=device.createTexture({...transient,label:'Pen depth',format:'depth32float'})
    inkSurface=device.createBindGroup({layout:seedInk.getBindGroupLayout(0),entries:[{binding:0,resource:zView}]})
    inkPass={
      label:'Tapered pen strokes',
      colorAttachments:[
        {view:penSamples.createView(),resolveTarget:inkView,clearValue:[0,0,0,0],loadOp:'clear',storeOp:'discard'},
        {view:fillSamples.createView(),resolveTarget:fillView,clearValue:[0,0,0,0],loadOp:'clear',storeOp:'discard'},
      ],
      depthStencilAttachment:{view:penDepth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}
    }
    frame[32]=width
    frame[33]=height
  }
  function apply(settings,study){
    lowerEdge=study.lowerEdge
    figureEdge=settings.authored?figureReserve(study):null
    cuts.prepare(study,settings)
    frame.set([0,settings.bottomCut,settings.clipRough,Number(!!lowerEdge&&settings.clipProfile)],344)
    if(lowerEdge)frame.set(lowerEdge,348)
    setPaint(frame,settings,study)
    frame.set(brushRecipe(settings),340)
    frame.set([settings.wetBands,settings.bristles],364)
    frame.set([settings.paperOnMesh?settings.grain:0,settings.paperPickup??0],384)
    frame[275]=settings.backwash??0
    paperColor=frame.subarray(44,47)
    softbox.zoom=study.shadowZoom??1
    softbox.updateProjectionMatrix()
    softbox.position.fromArray(frame,48).multiplyScalar(5800)
    softbox.lookAt(0,0,0)
    softbox.updateMatrixWorld(true)
    matrix.multiplyMatrices(softbox.projectionMatrix,softbox.matrixWorldInverse).toArray(fromLight)
    // Use the same world-space sun for surface shading and the depth map.
    const lighting=study.worldLight?-2:study.pigmentShadows?-1:0
    frame.set([lighting,settings.cast,.00023/softbox.zoom,1.2],268)
    if(study.live?.shadowFocus){
      frame.set([study.worldLight?-2:-3,settings.cast,.00024,1.2],268)
    }
    if(study.id==='cornell'){
      frame[268]=settings.dark?3:2
      frame.set([settings.sourceSize,settings.power,settings.bounce,0],336)
    }
    const lens=lensParameters(settings)
    compactStreet=mobile&&(study.id==='hillside'||study.id==='neon')
    cube=!!lens.cube
    overscan=lens.overscan
    allocate()
  }
  function skin(o){
    const s=o.skeleton
    let rig=rigs.get(s)
    if(!rig){
      const data=new Float32Array(16*s.bones.length)
      const gpu=buffer(data.byteLength,GPUBufferUsage.STORAGE)
      rig={data,gpu,group:bind(1,drawUniform,{buffer:gpu})}
      rigs.set(s,rig)
    }
    if(rig.frame!==frameId){
      for(let i=0;i<s.bones.length;i++){
        localBone.multiplyMatrices(s.bones[i].matrixWorld,s.boneInverses[i])
          .premultiply(o.bindMatrixInverse).multiply(o.bindMatrix).toArray(rig.data,i*16)
      }
      rig.frame=frameId
      device.queue.writeBuffer(rig.gpu,0,rig.data)
    }
    return rig.group
  }
  function drawTriangles(pass,buffers){
    if(!buffers.triangles){
      buffers.triangles=device.createBindGroup({layout:layouts[4],entries:[
        {binding:5,resource:{buffer:buffers.vertices}},
        {binding:6,resource:{buffer:buffers.indices??buffers.vertices}}
      ]})
    }
    pass.setBindGroup(2,buffers.triangles)
    drawViews(pass,buffers.count,false,cube?painting.width/3:0)
  }
  function render({scene,camera,lab,optics,shadowFocus,sealCut=false},{time,ink:cel,wash:timing,redraw},settings,solo=false,zoom=camera.zoom,wipe=0,inkOnly=false){
    frameId++
    if(shadowFocus){
      sun.position.fromArray(frame,48).multiplyScalar(18).add(shadowFocus)
      sun.lookAt(shadowFocus)
      sun.updateMatrixWorld()
      matrix.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse).toArray(fromLight)
    }
    const wire=settings.topology
    // The isolated clay turntable shows the exact skinned surface.
    // Keep drawing corrections in the painted view and comparison wipes.
    const rawClay=solo&&Math.abs(settings.clay)===1
    frame[241]=rawClay?0:settings.warp??0
    const clipping=clipMode(settings,solo)
    frame[339]=lab&&!wire?settings.unpaint:0
    frame[366]=lab&&!wire?settings.leftCut:0
    frame[367]=wire||rawClay?0:settings.redrawOffset*settings.penScale
    frame[344]=clipping===1||clipping===2 ? (sealCut?2:1) : 0
    const animatedWash=settings.repaintAll||settings.strategy!==0
    scene.updateMatrixWorld(true)
    camera.updateMatrixWorld(true)
    // With a sampled camera every object already shares the same view.
    // Only continuous camera motion needs per-object reprojection.
    const delayed=settings.animationRhythm&&(settings.orbitHold==='objects'||settings.orbitHold==='locked')
    cards.begin(camera,redraw,settings.orbitHold==='locked')
    cards.projection.toArray(frame,368)
    camera.matrixWorldInverse.toArray(frame,0)
    camera.projectionMatrix.toArray(frame,16)
    const lens=lensParameters(settings)
    if(cube!==!!lens.cube){
      cube=!!lens.cube
      overscan=lens.overscan
      allocate()
    }
    frame[240]=lens.overscan
    const scissor=lensScissor(settings,lens,output,painting)
    if(!cube)visible.begin(camera,frame,scissor)
    frame[34]=time
    frame[35]=cel
    frame[79]=Number(Boolean(camera.isOrthographicCamera))
    const bg=wire?[.95,.958,.97]:scene.background&&!frame[344]&&!frame[366]?rgb.copy(scene.background).convertLinearToSRGB().toArray():paperColor
    const encoder=device.createCommandEncoder({label:'Watercolor exposure'})
    const ordered=[[],[],[],[],[],[],[],[]]
    const needed=new Set()
    scene.traverseVisible(o=>{
      if(!o.isMesh&&!o.isSprite)return
      const m=o.material
      const kind=m.userData.glaze?5:m.transparent?1:m.map?3:m.userData.pigment[15]===1?2:0
      ordered[kind].push(o)
      // Track the last moving exposure even while inspecting topology.
      // A solid may come to rest before the paint is shown again.
      if(animatedWash&&(kind===0||kind===5)){
        const stamp=!settings.repaintAll&&settings.repaintMotion&&settings.washRedraw
          ?sampleMotion(o,timing.motion,frame[39],true,timing.base):timing.base
        if(!wire){
          deposits.set(o,stamp)
          needed.add(stamp)
        }
      }
    })
    let sheetWash=staticWash
    if(!wire){
      // The sheet, background and wet borders follow the slower clock.
      const stamp=animatedWash?timing.base:0
      const useTile=animatedWash||frame[340]!==0
      if(useTile)needed.add(stamp)
      cycle.prepare(encoder,needed,frame[340])
      if(useTile)sheetWash=cycle.get(stamp)
    }
    const {common,view}=sheetWash
    if(lab){
      for(const [i,{mesh,size,radius}] of lab.parts.entries()){
        // Cast and receive shadows from the same apparent pose. Keep the
        // simulation matrices intact for grabbing and the next drawing.
        matrix.copy(mesh.matrixWorld)
        if(delayed&&delayedRoot(mesh)){
          let room=roomTransforms.get(mesh)
          if(!room){room=new T.Matrix4();roomTransforms.set(mesh,room)}
          matrix.premultiply(cards.roomTransform(mesh,room))
        }
        matrix.invert().toArray(frame,276+16*i)
        frame[388+i]=mesh.geometry.id
        frame.set(radius?[0,0,0,radius]:[size[0]/2,size[1]/2,size[2]/2,0],324+4*i)
      }
    }
    let lighting=castGroup,optical
    if(!wire&&optics){
      if(!opticalPasses.has(optics))opticalPasses.set(optics,optics(device))
      optical=opticalPasses.get(optics)
      const holding=delayed&&(!cards.held.equals(camera.matrixWorldInverse)||!cards.projection.equals(camera.projectionMatrix))
      frame[38]=Number(holding)
      const field=optical.render(encoder,camera,frame,settings,holding?cards:null)
      if(field!==opticalView){
        opticalView=field
        opticalGroup=lightGroup(field)
      }
      lighting=opticalGroup
      frame[268]=1
      frame[271]=optical.dropOffset
    }
    const recast=!inkOnly&&!wire&&!lab&&!optics&&settings.cast>0&&
      needsShadow(ordered[0],{
        warp:frame[241],scale:frame[242],skinScale:frame[39],
        worldCut:clipping===1?cuts.matrix():null,authored:frame[244],
        force:shadowFocus||clipping===2
      })
    const shadow=recast?encoder.beginRenderPass({
      label:'Painted cast shadows',
      colorAttachments:[],depthStencilAttachment:{view:castView,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}
    }):null
    const surfacePass=()=>encoder.beginRenderPass({
      colorAttachments:[
        {view:colorView,clearValue:[...bg,1],loadOp:'clear',storeOp:'store'},
        {view:flowView,clearValue:[.5,.5,1,0],loadOp:'clear',storeOp:'store'},
        {view:reliefView,clearValue:[.5,0,0,0],loadOp:'clear',storeOp:'store'}
      ],
      depthStencilAttachment:{view:zView,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}
    })
    let pass=inkOnly?null:shadow||surfacePass()
    let count=0
    if(shadow){
      shadow.setPipeline(pipelines[4])
      shadow.setBindGroup(0,common)
      for(const [index,o] of ordered[0].entries()){
        if(o.material.userData.region==='light')continue
        // The street paintings have their own shaded facades. Only cast
        // the moving figures into this small, camera-following depth map.
        if(shadowFocus&&frame[268]===-2&&!o.isSkinnedMesh)continue
        let buffers=meshes.get(o.geometry)
        if(!buffers){
          buffers=uploadMesh(device,o.geometry)
          meshes.set(o.geometry,buffers)
        }
        shadow.setBindGroup(1,o.isSkinnedMesh?skin(o):rigid,[index*stride])
        drawGeometry(shadow,buffers)
      }
      shadow.end()
      pass=surfacePass()
    }
    if(pass&&scissor)pass.setScissorRect(...scissor)
    // A cheek glaze tests against the face, but cannot change its depth,
    // write to the edge guide, cast a shadow or occlude drawn features.
    for(const kind of wire?[0]:inkOnly?[2,3]:[0,5,1,2,3]){
      const objects=ordered[kind]
      if(kind===2) {
        // Keep the custom tapered ink geometry on its own sheet. Test it
        // against the painted surfaces but never leak it into a wet glaze.
        pass?.end()
        pass=encoder.beginRenderPass(inkPass)
        if(scissor)pass.setScissorRect(...scissor)
        pass.setPipeline(seedInk)
        pass.setBindGroup(0,inkSurface)
        pass.draw(3)
        optical?.ink(pass,flowView)
      }
      if(!objects.length)continue
      const cutSurface=kind===0&&(frame[344]===1||frame[366]>0)
      pass.setPipeline(pipelines[wire?6:cutSurface?7:kind])
      pass.setBindGroup(0,common)
      let active=common
      const localWash=!wire&&animatedWash&&(kind===0||kind===5)
      if(!wire&&(kind===0||kind===5))pass.setBindGroup(2,lighting)
      for(const o of objects){
        const g=o.geometry,m=o.material
        if(localWash){
          const next=cycle.get(deposits.get(o)).common
          if(active!==next)pass.setBindGroup(0,active=next)
        }
        let buffers=meshes.get(g)
        if(!buffers){
          buffers=uploadMesh(device,g,kind===2)
          meshes.set(g,buffers)
        }
        buffers.refresh?.()
        const start=count*stride/4
        if(count>=capacity)throw Error('Draw buffer capacity exceeded')
        o.matrixWorld.toArray(records,start)
        // Only explicitly marked assemblies can hold an earlier view.
        const root=delayed?delayedRoot(o):null
        const shift=root?cards.transform(root):null
        if(shift)shift.toArray(records,start+108)
        else records.fill(0,start+108,start+112)
        if(lab&&shift?.w)roomTransforms.get(root).toArray(records,start+112)
        const view=shift?.w?cards.held:camera.matrixWorldInverse
        view.toArray(records,start+92)
        matrix.multiplyMatrices(view,o.matrixWorld)
        normal.copy(matrix).invert().transpose().toArray(records,start+16)
        if(kind===0||kind===2||kind===5){
          records.set(o.userData.pigment??m.userData.pigment,start+32)
          if(kind===2)records[start+35]=Number(!!(o.userData.inkFill||o.parent?.userData.inkFill))
          records[start+46]=g.id
          if(o.userData.jacketCut)records[start+47]=2
          if(figureEdge&&o.isSkinnedMesh&&kind!==2)records.set(figureEdge,start+48)
        }else{
          rgb.copy(m.color).convertLinearToSRGB().toArray(records,start+32)
          // Normal washes attenuate the background. Additive lights
          // supply zero source alpha. Both preserve the contour guide.
          records[start+35]=Number(m.blending===T.NormalBlending)
          let decal=decals.get(m.map)
          if(!decal){
            decal=bind(2,tile(device,m.map).createView(),clamp)
            decals.set(m.map,decal)
          }
          pass.setBindGroup(2,decal)
        }
        records[start+52]=o.isSkinnedMesh?1:0
        const morph=o.morphTargetInfluences?.[0]??0
        const nib=kind===2&&buffers.nib
        records[start+53]=nib?1-(1-morph)*(settings.nib/.72):morph
        // The pen and wash pipelines share a draw record. Only modeled
        // nibs have a centerline to vary. Never scale a blink or a glyph.
        const pickup=localWash&&settings.strategy===2?(o.userData.washSlot??Math.abs(o.id-scene.id)):0
        records[start+54]=o.isSprite?1:nib?-1:-pickup
        records[start+55]=o.userData.layerShift??m.opacity
        records.set(o.userData.layers??noLayers,start+56)
        records.set(m.userData.wash??noWash,start+80)
        records.set(o.userData.restCut??noWash,start+84)
        records.set(o.userData.glaze??noGlaze,start+88)
        pass.setBindGroup(1,o.isSkinnedMesh?skin(o):rigid,[count*stride])
        if(frame[344])cuts.matrix(o,clipping===2).toArray(records,start+64)
        if(wire){
          // params.z is otherwise the sprite flag. Negative values keep
          // the exact same three-dimensional deformation path active.
          records[start+54]=buffers.indices?(buffers.format==='uint16'?-1:-2):0
          drawTriangles(pass,buffers)
        }else if(kind===2&&buffers.bounds&&!cube&&!shift&&!optics&&settings.nib<=2.5){
          pass.setVertexBuffer(0,buffers.vertices)
          pass.setIndexBuffer(buffers.indices,buffers.format)
          visible.draw(pass,matrix,buffers.bounds,buffers.count)
        }else drawGeometry(pass,buffers,cube?painting.width/3:0)
        count++
      }
    }
    pass.end()
    device.queue.writeBuffer(globals,0,frame)
    device.queue.writeBuffer(draws,0,records,0,count*stride/4)
    const sheet=paper.draw(encoder,painting,depth,marks,flow,reliefView,settings,camera,paperColor,output,view,clipping,lowerEdge,inkOnly)
    device.queue.submit([encoder.finish()])
    ink.draw(sheet,inkView,fillView,camera,settings,cel,zoom,wipe)
  }
  return {resize,apply,render,wipe:ink.present,frameDone:()=>device.queue.onSubmittedWorkDone()}
}

function drawViews(pass,count,indexed,tile){
  const views=tile?6:1
  for(let i=0;i<views;i++){
    if(tile)pass.setViewport(i%3*tile,Math.floor(i/3)*tile,tile,tile,0,1)
    const face=tile?i+1:0
    if(indexed)pass.drawIndexed(count,1,0,0,face)
    else pass.draw(count,1,0,face)
  }
}

function drawGeometry(pass,buffers,tile=0){
  pass.setVertexBuffer(0,buffers.vertices)
  if(buffers.indices)pass.setIndexBuffer(buffers.indices,buffers.format)
  drawViews(pass,buffers.count,!!buffers.indices,tile)
}
