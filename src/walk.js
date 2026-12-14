import {Scene, OrthographicCamera, Vector3, Mesh, PlaneGeometry} from 'three'
import {cornellBall,cornellBlock} from './cornell.js'
import {paint} from './paint.js'
import {light} from './studies.js'
import womanSheet from './walkers/sandals.jpg'
import manSheet from './walkers/orange-shirt.jpg'
import {loadWalker} from './walk-avatar.js'
import {loadMannequin} from '@gasp/mannequin/assets.ts'
import {walkPhysics} from './walk-physics.js'
import {makeHandhold} from './walk-hands.js'
import {dragCompanion} from './walk-ragdoll.js'
import sandals from './walkers/woman.glb?url'
import loafers from './walkers/man.glb?url'

const step=1/60

// Center X/Z and edge length. Leave the middle clear for a running start.
export const blocks=[
  [-4.95,-.55,2.30],
  [-3.50,-5.65,2.55],
  [ .55,-5.65,1.24],
  [ 4.85,-3.95,1.90],
  [-2.10,3.50,1.05]
].map(([x,z,size])=>({x,z,width:size,depth:size,height:size}))

// Controller axes are relative to the orbit, including during a drag.
// One thumb on the left can steer while another orbits on the right.
function controls(art){
  const keys=new Set(),events=new AbortController()
  let touch=null,tap=null,forward=0,right=0,jump=false
  const listen=(target,event,fn)=>target.addEventListener(event,fn,{capture:true,signal:events.signal})
  const hint=document.createElement('div')
  hint.className='walk-hint'
  hint.textContent=matchMedia('(pointer:coarse)').matches?'Left to walk · Right to orbit · Tap to climb':'WASD to walk · Shift to run · Space to jump or climb · J to hold hands · K for ragdoll'
  document.querySelector('#tools').append(hint)
  function clear(){
    keys.clear()
    touch=tap=null
    jump=false
    forward=right=0
  }
  listen(window,'blur',clear)
  listen(document,'visibilitychange',clear)
  listen(window,'keyup',e=>keys.delete(e.key===' '?'Space':e.code))
  listen(art,'pointerdown',e=>{
    if(e.pointerType!=='touch'||art.classList.contains('lifting'))return
    // Let OrbitControls see the right thumb. Distinguish taps from drags on release.
    if(touch||e.clientX>innerWidth*.5){tap=e;return}
    touch=e
    art.setPointerCapture(e.pointerId)
    e.stopImmediatePropagation()
  })
  listen(art,'pointermove',e=>{
    if(e.pointerId!==touch?.pointerId)return
    forward=(touch.clientY-e.clientY)/58
    right=(e.clientX-touch.clientX)/58
    hint.hidden=true
    e.stopImmediatePropagation()
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(art,event,e=>{
    const start=e.pointerId===touch?.pointerId?touch:tap
    if(e.pointerId!==start?.pointerId)return
    if(event==='pointerup'&&e.timeStamp-start.timeStamp<250&&Math.hypot(start.clientX-e.clientX,start.clientY-e.clientY)<10){
      jump=true
      hint.hidden=true
    }
    if(start===tap){tap=null;return}
    touch=null
    forward=right=0
    e.stopImmediatePropagation()
  })
  return {
    close(){events.abort();hint.remove()},
    keydown(e){
      if(e.code==='Space'||e.key===' '){
        if(!e.repeat)jump=true
        keys.add('Space')
        hint.hidden=true
        return true
      }
      if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code))return false
      keys.add(e.code)
      if(!e.code.startsWith('Shift'))hint.hidden=true
      return true
    },
    read(world,heading,settings,doll){
      const pressed=(a,b)=>Number(keys.has(a)||keys.has(b))
      const y=forward+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')
      const x=right+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')
      const len=Math.max(1,Math.hypot(x,y))
      world.step(y/len,x/len,heading,pressed('ShiftLeft','ShiftRight')||len>1.55,jump,keys.has('Space'),settings.holdHands,doll,settings.moveSpeed)
      jump=false
    }
  }
}

export async function loadWalk(){
  const live=await createWalk()
  return {create:()=>live,ref:womanSheet,sheets:{Woman:womanSheet,Man:manSheet},scale:.67,paper:'#fffdf8',
    figure:light(-42,52,'#897d9e','#fff8de',.76,.8,.035),
    environment:light(-42,52,'#a59eb9','#fff7e5',.5,.8,.02),
    style:{sheet:womanSheet,mannequins:false,holdHands:true,ragdoll:false,moveSpeed:.75,cast:1,
      nib:.7,grain:.47,wet:.75,salt:.65,rough:.53,bleed:.53,breaks:.19,inkTint:.74,warp:.16,registration:.26}}
}

async function createWalk(){
  const scene=new Scene()
  const target=new Vector3(.2,2.35,-1.5)
  const h=7.45,w=h*1456/816
  const camera=new OrthographicCamera(-w,w,h,-h,.035,65)
  // Equal axis foreshortening. Orbit and zoom stay available for close-ups.
  camera.position.setScalar(5.5).add(target)
  camera.lookAt(target)
  const paper=paint('#fffcf6',{region:'set',spec:0,seamInk:0})
  const washOnly=paint('#fffcf6',{region:'set',spec:0,ink:false})
  blocks.forEach(({x,z,width,depth,height},i)=>{
    const {mesh}=cornellBlock('Block '+(i+1),[width,height,depth],[x,height/2,z],0,i===3?washOnly:paper)
    scene.add(mesh)
  })
  const balls=[
    cornellBall(.44,[-5.25,blocks[0].height+.44,-.27]),
    cornellBall(.56,[2.65,.56,1.9],{ink:false}),
    cornellBall(1.92,[1.1,1.92,-11.75])
  ]
  for(const {mesh} of balls)scene.add(mesh)
  const pack=loadMannequin()
  const world=await walkPhysics(blocks,balls)
  const [woman,man]=await Promise.all([
    loadWalker(sandals,pack,1.72,'neutral',world.probe),loadWalker(loafers,pack,1.81,'relaxed',world.probe)
  ])
  const ground=new Mesh(new PlaneGeometry(160,160),paper)
  ground.rotation.x=-Math.PI/2
  ground.position.y=-.002
  ground.name='Paper pavement'
  scene.add(woman.root,man.root,woman.mannequin,man.mannequin,ground)
  const grips=[makeHandhold(woman.root,man.root),makeHandhold(woman.mannequin,man.mannequin,true)]
  const sizes=(await pack).npc?.ragdoll.bodies
  let orbit,input,pose,holding,doll,accumulator=0
  function setRagdoll(enabled){
    if(!!doll===!!enabled)return
    pose=undefined
    if(enabled){
      doll=dragCompanion(world,woman,man,sizes,grips[1])
    }else{
      doll.release()
      doll=null
      for(const grip of grips)grip.reset()
    }
  }
  function reset(){
    setRagdoll(false)
    world.reset()
    pose=undefined
    accumulator=0
    woman.reset(world.player)
    man.reset(world.follower)
    for(const grip of grips)grip.reset()
  }
  reset()
  function connect(art,controls3d){
    orbit=controls3d
    orbit.zoomToCursor=true
    orbit.minZoom=.48
    orbit.maxZoom=14
    orbit.maxPolarAngle=Math.PI/2
    input=controls(art)
    return ()=>input.close()
  }
  function tick(elapsed,settings){
    setRagdoll(settings.ragdoll)
    accumulator+=elapsed
    while(accumulator>=step){
      input.read(world,orbit.getAzimuthalAngle(),settings,doll)
      woman.advance(world.player,step,world.follower)
      if(!doll)man.advance(world.follower,step,world.player)
      accumulator-=step
    }
  }
  function update(time,dt,settings){
    setRagdoll(settings.ragdoll)
    const redraw=time!==pose||holding!==settings.holdHands
    if(redraw)world.drawBalls()
    for(const walker of [woman,man]){
      if(redraw)walker.draw()
      walker.root.visible=!settings.mannequins
      walker.mannequin.visible=settings.mannequins
    }
    holding=settings.holdHands
    if((holding||doll)&&redraw)for(const grip of grips)grip.draw(doll?.pin)
    pose=time
  }
  return {scene,camera,target,minAspect:1.30,shadowFocus:target,connect,tick,update,reset,
    keydown:event=>input.keydown(event)}
}
