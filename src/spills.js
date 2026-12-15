import {createStream} from './liquid-stream.js'
import {paint} from './paint.js'
import wick from './wick.wgsl?raw'

// Both vessels shed parcels into the same world. At impact, transfer their
// payload to the cloth instead of leaving a decal on the screen.
export function createSpills(scene){
  const landings=[]
  const interval=1/30
  let remaining=0,lag=0,field,undrawn=false
  const stream=(kind,color)=>createStream(scene,paint(color,{region:'light',seamInk:.45}),d=>impact(kind,d))
  const streams={coffee:stream('coffee','#321a13'),water:stream('water','#b2c7e7')}
  const all=Object.values(streams)
  function emit(kind,...args){streams[kind].emit(...args)}
  function impact(kind,{position:{x,z},volume,velocity}){
    if(!field)return
    const radius=Math.max(3,.88*Math.cbrt(volume))
    const amount=(kind==='coffee'?1:-1)*Math.min(1,volume/(radius*radius*10))
    // The horizontal component lays a short wash along the impact path.
    const travel=Math.hypot(velocity.x,velocity.z)
    const span=Math.min(radius*1.6,travel*.042)
    const ux=velocity.x/Math.max(travel,1),uz=velocity.z/Math.max(travel,1)
    landings.push([x,z,radius,amount])
    if(span>3)landings.push([x+ux*span,z+uz*span,.68*radius,.63*amount])
    // Fine spray in the direction of travel at the foot of a fast jet.
    const angle=Math.atan2(velocity.z,velocity.x)
    const reach=Math.min(2,Math.hypot(velocity.x,velocity.z)/340)
    if(volume>1600&&Math.sin(x*.19+z*.24)>.55){
      for(let i=0;i<3;i++){
        const theta=angle+1.35*Math.sin(x*.23+z*.07+i*2.36)
        const r=radius*(1.2+reach+.35*i)
        landings.push([x+r*Math.cos(theta),z+r*Math.sin(theta),radius*(.27-.065*i),amount*.39])
      }
    }
    remaining=3.6
  }
  function step(dt,hitsSaucer){
    for(const stream of all){
      if(stream.active)undrawn=true
      stream.step(dt,hitsSaucer)
    }
    if(remaining<=0||!field)return
    lag+=dt
    while(lag>=interval&&remaining>0){
      lag-=interval
      remaining-=interval
      if(remaining<1e-6)remaining=0
      field.advance()
      undrawn=true
    }
  }
  function draw(){
    for(const stream of all)stream.draw()
    field?.publish()
    undrawn=false
  }
  function reset(){
    for(const stream of all)stream.reset()
    remaining=lag=landings.length=0
    field?.reset()
    undrawn=false
  }
  function createField(device){
    const module=device.createShaderModule({label:'Coffee and water · cloth absorption',code:wick})
    const pipeline=device.createComputePipeline({layout:'auto',compute:{module,entryPoint:'wick'}})
    const deposits=new Float32Array(4+64*4)
    const buffer=device.createBuffer({size:deposits.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
    const size=[768,640]
    // The last painted sheet stays read-only even if an orbit or a
    // lighting edit presents it again between two liquid exposures.
    const sheets=[0,1,2].map(()=>device.createTexture({size,format:'rgba16float',
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}).createView())
    const groups=sheets.map(from=>sheets.map(to=>from===to?null:device.createBindGroup({
      layout:pipeline.getBindGroupLayout(0),entries:[
        {binding:0,resource:from},{binding:1,resource:to},{binding:2,resource:{buffer}}
      ]})))
    let index=0
    let current=0,changed=false
    function advance(){
      // Extra batches deposit spray without advancing diffusion twice.
      // Submit before reusing the uniform for the next physics tick.
      do{
        const next=current===index?(current+1)%3:3-current-index
        const patches=landings.splice(0,64)
        deposits[0]=patches.length
        deposits[1]=landings.length?0:1
        for(const [i,patch] of patches.entries())deposits.set(patch,4+i*4)
        device.queue.writeBuffer(buffer,0,deposits)
        const encoder=device.createCommandEncoder()
        const pass=encoder.beginComputePass({label:'Wick wet pigment into the weave'})
        pass.setPipeline(pipeline)
        pass.setBindGroup(0,groups[current][next])
        pass.dispatchWorkgroups(size[0]/8,size[1]/8)
        pass.end()
        device.queue.submit([encoder.finish()])
        current=next
      }while(landings.length)
    }
    field={
      sheets,get index(){return index},advance,
      publish(){
        changed||=index!==current
        index=current
      },
      update(){
        const redraw=changed
        changed=false
        return redraw
      },
      reset(){
        const encoder=device.createCommandEncoder()
        for(const view of sheets)encoder.beginRenderPass({colorAttachments:[
          {view,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}
        ]}).end()
        device.queue.submit([encoder.finish()])
        changed=true
      }
    }
    return field
  }
  return {emit,step,draw,reset,createField,get active(){return undrawn||remaining>0||all.some(s=>s.active)}}
}
