import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { characterTime,createPlayback,exposureAt } from '../src/character-time.js'

const split={cardOrbit:true,animationRhythm:'threes',cameraReink:'fours',cameraRewash:0,washRedraw:24,inkRedraw:4}

test('free orbit follows the live camera',()=>{
  const camera=new PerspectiveCamera(),clock=createPlayback()
  const settings={...split,cardOrbit:false}
  for(let f=0;f<=12;f++){
    camera.position.x=f
    const d=clock.sample(f/24,settings,{camera,moved:true})
    assert.equal(d.view,camera)
    assert(d.present)
  }
})

test('dragging respects independent pose and camera intervals',()=>{
  const clock=createPlayback(),camera=new PerspectiveCamera()
  for(let frame=0;frame<=24;frame++){
    camera.rotation.y=frame*.03
    const now=frame/24,pose=Math.floor(frame/3)*3/24
    const d=clock.sample(now,split,{camera,moved:frame>0})
    assert(d.present,'the room must follow the live camera')
    assert.equal(d.time,pose)
    assert.deepEqual(characterTime(now,split),{body:pose,eyes:pose,hand:pose})
    assert.equal(d.redraw,frame%4===0)
  }
})

test('a short drag while paused settles on the next fourth frame without advancing the pose',()=>{
  const clock=createPlayback(),camera=new PerspectiveCamera()
  const sample=(frame,moved=false)=>clock.sample(3/24,split,{camera,moved,viewSeconds:frame/24})
  sample(0)
  camera.position.x=1
  for(let frame=1;frame<4;frame++){
    const held=sample(frame,frame===1)
    assert(!held.redraw&&clock.pending)
  }
  const next=sample(4)
  assert(next.present&&next.redraw&&!clock.pending)
  assert.equal(next.time,3/24)
})

test('stuttering changes drawing durations while the clock keeps time',()=>{
  const frames=Array.from({length:13},(_,i)=>exposureAt(i/24,'stutter').time*24)
  assert.deepEqual(frames,[0,0,2,2,4,4,4,4,4,9,9,9,12])
})
