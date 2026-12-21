import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { advancePhysics,characterTime,createPaintSchedule,createPlayback,exposureAt } from '../src/character-time.js'

const split={animationRhythm:'threes',cameraReink:'fours',cameraRewash:0,washRedraw:24,inkRedraw:4}

test('ink-only frames preserve paint until a pose, view or wash changes',()=>{
  const schedule=createPaintSchedule()
  const drawing={ink:0,wash:{base:0,motion:0}}
  assert.equal(schedule(drawing,false,false),'all')
  const next={...drawing,ink:1}
  assert.equal(schedule(next,false,false),'ink')
  for(const key of ['publishCamera','redraw','update']){
    assert.equal(schedule({...drawing,[key]:true},false,false),'all')
  }
  assert.equal(schedule({...drawing,wash:{base:0,motion:1}},false,false),'all')
  assert.equal(schedule({...drawing,wash:{base:1,motion:1}},false,false),'all')
  assert.equal(schedule(drawing,false,true),'all')
})

test('sleeping solids finish a pose before reusing it and still reink',()=>{
  const schedule=createPaintSchedule()
  const pose={ink:0,wash:{base:0,motion:0},poseChanged:true,update:true}
  assert.equal(schedule(pose,false,true),'all')
  assert.equal(schedule({...pose,poseChanged:false,update:false},true,true),'all')
  assert.equal(schedule(pose,true,false),'all')
  assert.equal(schedule(pose,true,false),'hold')
  assert.equal(schedule({...pose,ink:1},true,false),'ink')
  assert.equal(schedule(pose,false,false),'all')
})

test('free orbit follows the live camera',()=>{
  const camera=new PerspectiveCamera(),clock=createPlayback()
  const settings={...split,animationRhythm:0,orbitHold:'objects'}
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

test('paused drags sample ink and wash independently and settle after the last movement',()=>{
  const ticks={vsync:1,ones:5,twos:10,threes:15} // 120 Hz display, 24 fps timeline
  for(const [cameraReink,cameraRewash] of [['vsync','ones'],['ones','vsync'],['twos','threes'],['threes','twos']]){
    const clock=createPlayback(),camera=new PerspectiveCamera()
    const settings={...split,cameraReink,cameraRewash,orbitHold:'objects',inkRedraw:0,washRedraw:0}
    let last=clock.sample(0,settings,{camera})
    for(let i=1;i<=60;i++){
      const moved=i<=16
      if(moved)camera.position.x=i
      const d=clock.sample(0,settings,{camera,moved,viewSeconds:i/120})
      const due=rate=>i%ticks[rate]===0&&i-ticks[rate]<16
      assert.equal(d.ink!==last.ink,due(cameraReink))
      assert.equal(d.wash.base!==last.wash.base,due(cameraRewash))
      assert.equal(d.redraw,due('threes'))
      assert.equal(d.poseChanged,false)
      assert.equal(d.present,moved||d.redraw||due(cameraReink)||due(cameraRewash))
      if(i>=16)assert.equal(clock.pending,i<30)
      last=d
    }
  }
})

test('camera repaint follows only published zoom changes under a whole-camera hold',()=>{
  const clock=createPlayback(),camera=new PerspectiveCamera()
  const settings={...split,cameraReink:'vsync',cameraRewash:'ones',orbitHold:'camera',inkRedraw:0,washRedraw:0}
  let last=clock.sample(0,settings,{camera})
  camera.zoom=2
  camera.updateProjectionMatrix()
  for(const frame of [1,2,3,6]){
    const d=clock.sample(frame/24,settings,{camera,moved:true})
    assert.equal(d.publishCamera,frame===3)
    assert.equal(d.ink!==last.ink,frame===3)
    assert.equal(d.wash.base!==last.wash.base,frame===3)
    last=d
  }
})

test('ones advances poses, ink, wash and portrait details once per timeline frame',()=>{
  const clock=createPlayback()
  const settings={...split,animationRhythm:'ones',inkRedraw:1,washRedraw:1}
  for(let tick=0;tick<=120;tick++){
    const frame=Math.floor(tick/5),seconds=tick/120
    const d=clock.sample(seconds,settings)
    assert.equal(d.time,frame/24)
    assert.equal(d.ink,frame)
    assert.equal(d.wash.base,frame)
    assert.equal(d.poseChanged,tick%5===0)
    const parts=characterTime(seconds,{headFrames:1,handFrames:1,eyeFrames:1})
    assert.deepEqual(parts,{body:d.time,hand:d.time,eyes:d.time})
  }
})

test('stuttering changes drawing durations while the clock keeps time',()=>{
  const frames=Array.from({length:13},(_,i)=>exposureAt(i/24,'stutter').time*24)
  assert.deepEqual(frames,[0,0,2,2,4,4,4,4,4,9,9,9,12])
})

for(const rate of [12,24,'vsync'])test('Repaint all at '+rate+' keeps pose, orbit and physics independent',()=>{
  for(const hz of [60,90,120,144]){
    for(const orbitHold of [0,'objects','locked','camera']){
      const normal=createPlayback(),paint=createPlayback(),camera=new PerspectiveCamera()
      const settings={...split,orbitHold,rotationOnly:true,inkRedraw:0,washRedraw:0}
      const repaint={...settings,repaintAll:rate}
      let last,changes=0
      for(let i=0;i<=hz;i++){
        camera.position.x=i
        const opts={camera,moved:i>0}
        const a=normal.sample(i/hz,settings,opts),b=paint.sample(i/hz,repaint,opts)
        for(const key of ['time','poseChanged','update','redraw','publishCamera'])assert.equal(b[key],a[key],key)
        assert.equal(b.view.position.x,a.view.position.x)
        assert.deepEqual(characterTime(i/hz,repaint),characterTime(i/hz,settings))
        const steps=[]
        const rig={physics:{step(...args){steps.push(args)}}}
        advancePhysics(rig,1/hz,a,settings)
        advancePhysics(rig,1/hz,b,repaint)
        assert.deepEqual(steps[1],steps[0])
        assert.equal(b.ink,b.wash.base)
        assert.equal(b.wash.motion,b.wash.base)
        if(b.ink!==last){
          assert.ok(b.present)
          changes++
        }
        last=b.ink
      }
      assert.equal(changes,1+(rate==='vsync'?hz:rate))
      assert.equal(paint.sample(1,repaint,{camera}).ink,last,'paused paint stays still')
    }
  }
})

test('a paint change between held poses does not publish a transform or recapture the orbit',()=>{
  const clock=createPlayback(),camera=new PerspectiveCamera()
  const settings={...split,orbitHold:'objects',inkRedraw:0,washRedraw:0}
  clock.sample(0,settings,{camera})
  camera.position.x=10
  const next=clock.sample(1/24,{...settings,repaintAll:24},{camera,moved:true})
  assert.ok(next.present)
  assert.ok(!next.update&&!next.redraw&&!next.poseChanged)
  assert.equal(next.view.position.x,0)
  assert.equal(next.ink,1)
  const restored=clock.sample(2/24,settings,{camera})
  assert.equal(restored.view.position.x,0)
  assert.equal(restored.ink,0)
  assert.equal(restored.wash.base,0)
})

test('Poses Off releases every orbit hold and publishes the full physics transform',()=>{
  const camera=new PerspectiveCamera()
  for(const orbitHold of ['objects','locked','camera']){
    const playback=createPlayback()
    const settings={...split,orbitHold,rotationOnly:true}
    playback.sample(0,settings,{camera})
    camera.position.x++
    const held=playback.sample(1/60,settings,{camera,moved:true})
    assert.equal(held.time,0)
    assert.notEqual(held.view.position.x,camera.position.x)
    settings.animationRhythm=0
    const live=playback.sample(2/60,settings,{camera,force:true})
    assert.equal(live.time,2/60)
    assert.equal(live.view,camera)
    assert.ok(live.publishCamera)
    const calls=[]
    const rig={physics:{step(...args){calls.push(args)}}}
    const next=playback.sample(3/60,settings,{camera})
    advancePhysics(rig,1/60,next,settings)
    assert.deepEqual(calls,[[1/60,true,true,true]])
    settings.animationRhythm='twos'
    assert.equal(playback.sample(4/60,settings,{camera,force:true}).time,0)
  }
})
