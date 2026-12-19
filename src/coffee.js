import * as T from 'three'
import {paint} from './paint.js'
import {createCupPhysics} from './cup-physics.js'
import {createCoffeeFluid} from './coffee-fluid.js'
import {createSpills} from './spills.js'
import {lensParameters} from './lens.js'
import {markDelayed} from './orbit-cards.js'
import models from './coffee-model.json' with {type:'json'}
import {buildBVH} from './coffee-bvh.js'
import traversal from './coffee-bvh.wgsl?raw'
import optics from './coffee.wgsl?raw'
import details from './coffee-ink.wgsl?raw'

// The same closed Blender meshes feed both the raster pen guide and the
// ray tracer. The table is a plane in both, outside the triangle hierarchy.
const ids={glass:1,water:2,coffee:3,ceramic:4,copper:5,brass:6,cork:7,espresso:8,label:10}
const colors={table:'#fbf9f3',glass:'#f2f4f8',water:'#dae4f8',coffee:'#201724',
  ceramic:'#fff9ef',copper:'#fa974b',brass:'#ffbd44',cork:'#ff7043',label:'#f4eece'}

// The saucer shares the cup's centre, but stays on the cloth when the cup moves.
const partsByPivot=Object.values(Object.groupBy(models,m=>m.name==='Saucer'?'saucer':m.pivot.join(',')))
const fills={Espresso:'coffee',Water:'water',Brew:'pot'}

export function createCoffee(){
  // Choose once per scene, independent of viewport size and orientation.
  const simpleGlass=globalThis.matchMedia?.('(pointer: coarse)')?.matches??false
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-728,728,408,-408,1,18000)
  const target=new T.Vector3()
  camera.position.set(0,1500,1500*Math.sqrt(3))
  camera.lookAt(target)
  // The Blender origin is the contact point. Keep glass, liquid,
  // hardware and handle on a single drawing at each place on the table.
  const spills=createSpills(scene),vessels=[],parts=[],walls=[]
  const roots=partsByPivot.map((pieces,index)=>{
    const root=markDelayed(new T.Group(),new T.Vector3(...pieces[0].pivot))
    const fixed=pieces[0].name==='Saucer'
    const fill=pieces.map(m=>fills[m.name]).find(Boolean)
    const kind=fill??'bottle'
    const fluid=fill&&createCoffeeFluid((p,v,volume,section)=>spills.emit(fill,p,v,volume,section),fill)
    if(kind==='coffee')root.position.y=11 // height of the saucer's flat centre
    if(!fixed)vessels.push({root,kind,fluid,index})
    for(const {name,material,positions,normals,indices} of pieces){
      const g=fills[name]?fluid.geometry:new T.BufferGeometry()
      if(!fills[name]){
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
        g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
        g.setIndex(indices)
      }
      const seamInk=material==='ceramic'||kind==='water' ? .62 : material==='glass' ? .87 : 1
      const obj=new T.Mesh(g,paint(colors[material],{seamInk}))
      obj.name=name
      obj.userData.opticalMaterial=name==='Espresso'?'espresso':material
      root.add(obj)
      if(fixed)walls.push(obj)
      else parts.push({mesh:obj})
    }
    scene.add(root)
    return root
  })
  const table=new T.Mesh(new T.PlaneGeometry(120000,120000).rotateX(-Math.PI/2),
    paint(colors.table,{region:'set'}))
  table.name='Table'
  scene.add(table)
  const interaction={
    parts,walls,depthRange:550,drawFluids:spills.draw,
    get active(){return this.physics?.active||vessels.some(v=>v.fluid?.active)||spills.active},
    reset(){this.physics?.reset();spills.reset()}
  }
  const ready=createCupPhysics(vessels,spills.step).then(physics=>{interaction.physics=physics})
  // At grazing angles the bottom of the orthographic sensor can pass
  // through the cloth. Retreat along the viewing axis without moving
  // the orbit pivot or changing the apparent size of the still life.
  const back=new T.Vector3()
  function fitTable(view,settings){
    back.set(0,0,1).applyQuaternion(view.quaternion)
    const halfHeight=lensParameters(settings).overscan/view.projectionMatrix.elements[5]
    const rise=halfHeight*Math.hypot(back.x,back.z)
    const retreat=Math.max(0,(rise-view.position.y)/back.y+view.near+32)
    view.position.addScaledVector(back,retreat)
    const far=(view.position.y+rise)/back.y+64
    if(far>view.far){
      view.far=far
      view.updateProjectionMatrix()
    }
    return retreat
  }
  return {scene,camera,target,fitTable,maxPolarAngle:1.44,interaction,ready,simpleGlass,
    optics:device=>createOptics(device,roots,vessels,spills,simpleGlass)}
}

// The secondary paths are independent of the ink clock. Reproject only
// when the view changes, and retain the light field through camera moves.
function createOptics(device,roots,vessels,spills,simpleGlass){
  // Retain mesh-local geometry for rasterization and a separate world
  // copy for ray queries. Only moving assemblies need their bounds refit.
  const assemblies=roots.map(root=>root.children.map(({geometry:g,userData})=>{
    const p=g.attributes.position.clone(),n=g.attributes.normal.clone()
    return {material:userData.opticalMaterial,positions:p.array,normals:n.array,indices:g.index.array,
      pose(matrix){
        p.copyArray(g.attributes.position.array).applyMatrix4(matrix)
        n.copyArray(g.attributes.normal.array).transformDirection(matrix)
      }}
  }))
  const {nodes,triangles,treeEnds,refit}=buildBVH(assemblies,ids)
  const cloth=spills.createField(device)
  const cup=vessels.find(v=>v.kind==='coffee')
  const pot=vessels.find(v=>v.kind==='pot')
  const inverse=new T.Matrix4()
  const storage=data=>{
    const buffer=device.createBuffer({size:data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,mappedAtCreation:true})
    new Uint8Array(buffer.getMappedRange()).set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength))
    buffer.unmap()
    return {buffer}
  }
  const matrices=40+roots.length*4
  const potSamples=pot.fluid.rimHeights.length,cupSamples=cup.fluid.rimRadii.length
  const params=new Float32Array(matrices+32+potSamples+cupSamples)
  const uniform=device.createBuffer({size:params.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  const shared=[storage(nodes),storage(triangles),{buffer:uniform}]
  const counts=`
    override simpleGlass:bool=${simpleGlass};
    const cardCount=${roots.length}u;
    const potSamples=${potSamples}u;
    const cupSamples=${cupSamples}u;
  `
  const module=device.createShaderModule({label:'Still life · optical paths',code:traversal+counts+optics})
  const pipeline=(entryPoint,constants)=>device.createComputePipeline({label:entryPoint,layout:'auto',compute:{module,entryPoint,constants}})
  const bind=(pipeline,resources)=>device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:resources.flatMap((resource,binding)=>resource?[{resource,binding}]:[])})
  const texture=(width,height)=>device.createTexture({size:[width,height],format:'rgba8unorm',
    usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING})
  const expose=pipeline('expose')
  // Direct shadows collect transparent layers in a single traversal,
  // even when the camera sees full glass reflections.
  const shadows=pipeline('directShadows',{simpleGlass:1})
  let photons,develop,lightMap,light,direct,flux,source,resolve
  function resizeLight(w){
    lightMap?.destroy()
    flux?.destroy()
    flux=null
    lightMap=texture(w,w*2/3)
    light=lightMap.createView()
    direct=bind(shadows,[...shared,null,light])
  }
  function illuminate(encoder,caustics){
    const {width:w,height:h}=lightMap
    if(!caustics)return run(encoder,shadows,direct,w,h)
    if(!flux){
      photons??=pipeline('emitPhotons')
      develop??=pipeline('developLight')
      flux=device.createBuffer({size:w*h*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
      source=bind(photons,[...shared,{buffer:flux},light])
      resolve=bind(develop,[null,null,null,{buffer:flux},light])
    }
    encoder.clearBuffer(flux)
    run(encoder,photons,source,w,h)
    run(encoder,develop,resolve,w,h)
  }
  const sample=device.createSampler({magFilter:'linear',minFilter:'linear'})
  let image,view,groups
  function run(encoder,pipeline,group,width,height){
    const pass=encoder.beginComputePass({label:pipeline.label})
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,group)
    pass.dispatchWorkgroups(Math.ceil(width/8),Math.ceil(height/8))
    pass.end()
  }
  const pen=device.createShaderModule({label:'Optical creases',code:details})
  const creases=device.createRenderPipeline({layout:'auto',
    vertex:{module:pen,entryPoint:'page'},
    fragment:{module:pen,entryPoint:'ink',targets:[{format:'rgba8unorm'},{format:'r8unorm'}]},
    depthStencil:{format:'depth32float',depthWriteEnabled:false,depthCompare:'always'},
    multisample:{count:4}
  })
  let guide,marks
  function ink(pass,flow,painting){
    if(flow!==guide){
      guide=flow
      marks=bind(creases,[view,flow,painting])
    }
    pass.setPipeline(creases)
    pass.setBindGroup(0,marks)
    pass.draw(3)
  }
  const world=new T.Matrix4(),eye=new T.Vector3()
  function render(encoder,camera,frame,settings,cards){
    const scale=simpleGlass?1:settings.opticalScale
    const width=Math.ceil(frame[32]*scale),height=Math.ceil(frame[33]*scale)
    const changed=image?.width!==width||image?.height!==height
    if(changed){
      image?.destroy()
      image=texture(width,height)
      view=image.createView()
      guide=null // The ink pass also binds this view, even at fixed screen size.
    }
    const lightWidth=simpleGlass?768:settings.lightWidth
    const lightChanged=lightMap?.width!==lightWidth
    if(lightChanged)resizeLight(lightWidth)
    if(changed||lightChanged)groups=cloth.sheets.map(sheet=>bind(expose,[...shared,null,null,light,sample,view,sheet]))
    let geometryChanged=false
    for(const vessel of vessels){
      const {root,fluid,index}=vessel
      if(vessel.version===fluid?.version&&vessel.previous?.equals(root.matrixWorld))continue
      vessel.version=fluid?.version
      vessel.previous??=new T.Matrix4()
      vessel.previous.copy(root.matrixWorld)
      for(const part of assemblies[index])part.pose(root.matrixWorld)
      const {nodeStart,nodeEnd,triangleStart,triangleEnd}=refit(index)
      device.queue.writeBuffer(shared[0].buffer,nodeStart*32,nodes,nodeStart*8,(nodeEnd-nodeStart)*8)
      device.queue.writeBuffer(shared[1].buffer,triangleStart*64,triangles,triangleStart*16,(triangleEnd-triangleStart)*16)
      geometryChanged=true
    }
    const stained=cloth.update(encoder)
    const previous=params.slice()
    inverse.copy(cup.root.matrixWorld).invert().toArray(params,matrices)
    inverse.copy(pot.root.matrixWorld).invert().toArray(params,matrices+16)
    params.set(pot.fluid.rimHeights,matrices+32)
    params.set(cup.fluid.rimRadii,matrices+32+potSamples)
    params.set(frame.subarray(60,63))
    params[3]=settings.ior
    const caustics=!simpleGlass&&settings.refraction?settings.caustics:0
    params.set([...frame.subarray(64,67),settings.cast,settings.reflections?settings.reflection:0,
      caustics,settings.environment.spec,0],4)
    // World-space origin and axes of the orthographic sensor.
    const m=camera.matrixWorld.elements
    const sx=frame[240]/frame[16],sy=frame[240]/frame[21]
    params.set([m[12],m[13],m[14],Number(settings.refraction),
      m[0]*sx,m[1]*sx,m[2]*sx,settings.porcelainSamples,
      m[4]*sy,m[5]*sy,m[6]*sy,0,-m[8],-m[9],-m[10]],12)
    // Undo the same projected shift and depth offset used by mesh.wgsl.
    // The table keeps the live sensor above, even between drawings.
    if(cards){
      params[11]=1
      world.copy(cards.held).invert()
      const projection=cards.projection.elements
      for(const [i,root] of roots.entries()){
        const shift=cards.transform(root)
        const x=1/(projection[0]*shift.w),y=1/(projection[5]*shift.w)
        if(i===0){
          const e=world.elements
          params.set([e[0]*x*frame[240],e[1]*x*frame[240],e[2]*x*frame[240],0,
            e[4]*y*frame[240],e[5]*y*frame[240],e[6]*y*frame[240],0,-e[8],-e[9],-e[10],0],28)
        }
        eye.set(-shift.x*x,-shift.y*y,-shift.z).applyMatrix4(world)
        params.set([eye.x,eye.y,eye.z,treeEnds[i]],40+4*i)
      }
    }
    if(!changed&&!lightChanged&&!geometryChanged&&!stained&&params.every((v,i)=>v===previous[i]))return view
    device.queue.writeBuffer(uniform,0,params)
    const modeChanged=(caustics>0)!==(previous[9]>0)
    if(lightChanged||geometryChanged||modeChanged||params.subarray(0,4).some((v,i)=>v!==previous[i])){
      illuminate(encoder,caustics>0)
    }
    run(encoder,expose,groups[cloth.index],width,height)
    return view
  }
  return {render,ink,dropOffset:simpleGlass?0:8}
}
