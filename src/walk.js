import {Scene, OrthographicCamera, PerspectiveCamera, Vector3} from 'three'
import {cornellBall,cornellBlock} from './cornell.js'
import {fabric} from './hillside-kit.js'
import {asphaltWash} from './hillside-street.js'
import {paint} from './paint.js'
import {light} from './studies.js'
import womanSheet from './walkers/sandals.jpg'
import manSheet from './walkers/orange-shirt.jpg'
import {loadWalker} from './walk-avatar.js'
import {loadMannequin} from '@gasp/mannequin/assets.ts'
import {walkPhysics} from './walk-physics.js'
import {bindCorrectives,bindHandClearance} from './walk-correctives.js'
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

export async function loadWalk(id){
  const hillside=id==='walk-hillside'
  const street=hillside?await import('./hillside.js'):id==='walk-neon'?await import('./neon.js'):null
  const live=await createWalk(street,hillside)
  const key=street?light(...street.lighting):light(-118,43,'#5b6689','#d4edff',.92,.8,.06)
  return {create:()=>live,ref:womanSheet,sheets:{Woman:womanSheet,Man:manSheet},
    scale:.67,sceneryScale:street?.scale,paper:street?.paper??'#111729',darkSky:!hillside,worldLight:!!street,
    figure:key,environment:key,
    style:{sheet:womanSheet,mannequins:false,holdHands:true,ragdoll:false,moveSpeed:.75,
      nib:.78,grain:.82,wet:.94,salt:.58,rough:.7,bleed:.76,breaks:.21,inkTint:.74,warp:.08,registration:.22,
      paperPickup:.4,brushSize:1.67,backwash:.69,...street?.style,cast:1}}
}

function moonlight(scene){
  // One broad wash over the whole stage, with Hillside's asphalt pigments.
  const asphalt=paint('#516589',{region:'set',shadow:'#384669',ink:false,spec:0,seamInk:0})
  const ground=fabric(scene,asphalt,224,224,(u,v)=>new Vector3((u-.5)*20,0,(.5-v)*20))
  ground.scale.setScalar(8)
  ground.position.y=-.002
  asphaltWash(ground,96)
  const plaster=paint('#fff2db',{region:'set',spec:.07,seamInk:0})
  const vermilion=paint('#b3412c',{region:'set',spec:.08})
  const green=paint('#24765d',{region:'set',spec:.08})
  blocks.forEach(({x,z,width,depth,height},i)=>{
    const material=i===1?vermilion:i===2?green:plaster
    const {mesh}=cornellBlock('Block '+(i+1),[width,height,depth],[x,height/2,z],0,material)
    scene.add(mesh)
  })
  const balls=[
    cornellBall(.44,[-5.25,blocks[0].height+.44,-.27]),
    cornellBall(.56,[3.65,.56,1.9]),
    cornellBall(1.92,[1.1,1.92,-11.75])
  ]
  for(const {mesh} of balls)scene.add(mesh)
  return {obstacles:blocks,balls}
}

function streetLevel(scene,street,hillside){
  const level=street.default()
  // Convert the original drawing units to metres and put the roadway at
  // the controller's floor. Keep the animated skyline in the same frame.
  const [units,x,y,z,curb,north,south]=hillside?[46,-72,0,124,185,-750,1080]:[40,0,-1,95,219,-766,460]
  level.scene.scale.setScalar(1/units)
  level.scene.position.set(-x/units,-y/units,-z/units)
  scene.add(level.scene)
  const obstacles=[]
  function solid(cx,cz,width,depth,height){
    obstacles.push({x:(cx-x)/units,z:(cz-z)/units,width:width/units,depth:depth/units,height:height/units})
  }
  // Bound the playable strip at the curbs and the ends of the model.
  for(const side of [-1,1])solid(side*(curb+20),(north+south)/2,40,south-north+80,320)
  for(const end of [north-20,south+20])solid(0,end,curb*2,40,320)
  if(hillside)solid(-146,-307,76,152,75) // parked car
  else solid(-177,-16,97,150,320) // raised plinth and utility pole
  return {obstacles,update:level.update}
}

async function createWalk(street,hillside){
  const scene=new Scene()
  const target=new Vector3(.09,.91,-.42)
  const h=1.38,w=h*1456/816
  const camera=street?new PerspectiveCamera(hillside?72:80,1456/816,.04,200):new OrthographicCamera(-w,w,h,-h,.035,65)
  const angles=street?
    {Street:new Vector3(.36,hillside?-.17:-.68,2.65),'High angle':new Vector3(1.8,1.8,1.8)}:
    {Isometric:new Vector3(5.5,5.5,5.5),'Low angle':new Vector3(2.4,3.2,9)}
  camera.position.copy(Object.values(angles)[0]).add(target)
  camera.lookAt(target)
  const level=street?streetLevel(scene,street,hillside):moonlight(scene)
  const pack=loadMannequin()
  const world=await walkPhysics(level.obstacles,level.balls)
  const [woman,man]=await Promise.all([
    loadWalker(sandals,pack,1.72,'neutral',world.probe),loadWalker(loafers,pack,1.81,'relaxed',world.probe)
  ])
  scene.add(woman.root,man.root,woman.mannequin,man.mannequin)
  const clearHands=bindHandClearance(woman.root)
  const correctPose=bindCorrectives(woman.root)
  const grips=[makeHandhold(woman.root,man.root),makeHandhold(woman.mannequin,man.mannequin,true)]
  const sizes=(await pack).npc?.ragdoll.bodies
  let orbit,input,pose,holding,doll,accumulator=0
  const tracked=new Vector3(),travel=new Vector3()
  // Frame the pair while they're together. Stay with the player if they split.
  function followPoint(out){
    const lead=world.player.position
    if(doll)return out.copy(lead)
    out.subVectors(world.follower.position,lead).multiplyScalar(.5)
    out.y=0
    return out.clampLength(0,.55).add(lead)
  }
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
    orbit?.reset()
    world.reset()
    followPoint(tracked)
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
    orbit.minZoom=.16
    orbit.maxZoom=5
    orbit.maxPolarAngle=street?Math.PI/2+.22:Math.PI/2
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
    // Move camera and pivot together to preserve manual orbit, pan and zoom.
    followPoint(travel).sub(tracked).multiplyScalar(1-Math.exp(-15*elapsed))
    if(travel.lengthSq()>1e-9){
      orbit.target.add(travel)
      orbit.object.position.add(travel)
      tracked.add(travel)
      orbit.update()
    }
  }
  function update(time,dt,settings){
    setRagdoll(settings.ragdoll)
    const redraw=time!==pose||holding!==settings.holdHands
    if(redraw){
      world.drawBalls()
      level.update?.(time)
    }
    for(const walker of [woman,man]){
      if(redraw)walker.draw()
      walker.root.visible=!settings.mannequins
      walker.mannequin.visible=settings.mannequins
    }
    holding=settings.holdHands
    if(redraw){
      const elapsed=pose==null?0:Math.max(0,time-pose)
      for(const grip of grips)grip.draw(doll?.pin,elapsed,holding)
      clearHands(grips[0].joinedArm)
      correctPose()
    }
    pose=time
  }
  return {scene,camera,target,angles,minAspect:.74,minCameraHeight:street?.18:undefined,shadowFocus:tracked,connect,tick,update,reset,
    keydown:event=>input.keydown(event)}
}
