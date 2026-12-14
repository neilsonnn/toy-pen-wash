import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, PerspectiveCamera, Scene, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { characterTime, nightSeconds, nightTiming } from '../src/character-time.js'
import { delayedAnchor } from '../src/orbit-cards.js'
import { addPatrons } from '../src/patrons.js'
import { makeViews } from '../src/views.js'
import { defaultRedraw, timelineFps, washExposure, washTiming } from '../src/wash-cycle.js'

test('Night out holds each pose, moving wash and pen drawing for three frames',()=>{
  const poses=new Set(), inks=new Set(), washes=new Set()
  for(let i=0;i<nightSeconds*timelineFps;i++){
    const t=i/timelineFps
    const pose=characterTime(t,nightTiming)
    const ink=washExposure(t,nightTiming.inkRedraw)
    const {motion,base}=washTiming(t,defaultRedraw,true,undefined,nightTiming.motionFrames)
    const frame=i-i%3
    assert.deepEqual(pose,{body:frame/24,hand:frame/24,eyes:frame/24})
    assert.equal(ink,frame/3)
    assert.equal(motion-base,frame%24/3)
    poses.add(pose.body)
    inks.add(ink)
    washes.add(motion)
  }
  assert.deepEqual([poses.size,inks.size,washes.size],[96,96,96])
})

test('each patron and bar item turns independently while the noodle stand stays live',()=>{
  const scene=new Scene()
  addPatrons(scene)
  const delayed=[]
  scene.traverse(o=>{if(o.userData.delayed)delayed.push(o)})
  const cast=scene.children.filter(o=>o.getObjectByName('Head'))
  assert.equal(cast.length,5)
  for(const actor of cast){
    assert(delayed.includes(actor))
    assert.equal(delayedAnchor(actor),actor.getObjectByName('Head'))
  }
  const glassware=scene.getObjectByName('Glassware')
  const props=glassware.children.filter(o=>delayed.includes(o))
  assert.equal(delayed.length,cast.length+props.length)
  assert(!glassware.getObjectByName('Noodle stand drinks').userData.delayed)
  const counts={}
  const bases=new Set()
  for(const prop of props){
    counts[prop.name]=(counts[prop.name]??0)+1
    const base=prop.localToWorld(delayedAnchor(prop).clone())
    const bounds=new Box3().setFromObject(prop,true)
    assert.equal(base.y,97)
    assert(Math.abs(bounds.min.y-base.y)<.1&&bounds.distanceToPoint(base)<.1,prop.name)
    bases.add(base.toArray().join())
  }
  assert.deepEqual(counts,{'Beer stein':4,Bottle:4,'Chopstick holder':2,'Condiment pot':1})
  assert.equal(bases.size,props.length)
})

test('all five performances repeat after twelve seconds, including reverse seeks',()=>{
  const scene=new Scene(),perform=addPatrons(scene)
  const cast=scene.children.filter(group=>group.getObjectByName('Head'))
  assert.equal(cast.length,5)
  const rigs=cast.map(actor=>actor.children.find(mesh=>mesh.isSkinnedMesh).skeleton)
  const sample=time=>{
    const {body,hand,eyes}=characterTime(time,nightTiming)
    perform(body,hand,eyes)
    scene.updateMatrixWorld(true)
    return rigs.map(rig=>rig.bones.flatMap(b=>b.matrixWorld.elements))
  }
  const blinks=cast.map(()=>0)
  const frames=Array.from({length:96},(_,i)=>{
    const drawing=sample(i/8)
    cast.forEach((actor,k)=>{
      if([-1,1].every(s=>actor.getObjectByName('Lid'+s).scale.y<.04))blinks[k]++
    })
    return drawing
  })
  assert(blinks.every(n=>n>=4),'every actor should reach a closed eyelid on held frames')
  for(let i=95;i>=0;i--){
    const repeat=sample(nightSeconds+i/8)
    for(let j=0;j<cast.length;j++){
      const pose=frames[i][j]
      assert(pose.every(Number.isFinite))
      assert.deepEqual(repeat[j],pose,cast[j].name+' changed on a repeat visit to drawing '+i)
      assert.notDeepEqual(frames[(i+1)%96][j],pose,cast[j].name+' stopped moving')
    }
  }
})

test('each portrait can be framed alone and viewed from the opposite side',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(60,16/9,1,1300)
  camera.position.set(0,140,0)
  const controls=new OrbitControls(camera)
  controls.target.set(0,140,-179)
  controls.update()
  controls.saveState()
  addPatrons(scene)
  scene.updateMatrixWorld(true)
  const views=makeViews({scene,camera},'night',controls)
  for(const [i,[,name,aim]] of views.list.entries()){
    if(aim)continue
    views.set(i+1,true)
    const actor=scene.getObjectByName(name)
    assert.deepEqual(scene.children.filter(c=>c.visible),[actor])
    actor.traverse(mesh=>{
      if(!mesh.isMesh)return
      for(const key of ['position','normal']){
        assert(mesh.geometry.attributes[key].array.every(Number.isFinite),mesh.name+' '+key)
      }
    })
    const head=actor.getObjectByName('Head').getWorldPosition(new Vector3())
    for(let j=0;j<4;j++){
      camera.updateMatrixWorld()
      const ndc=head.clone().project(camera)
      assert(Math.abs(ndc.x)<.001 && Math.abs(ndc.y)<.35 && Math.abs(ndc.z)<1,name+' must remain in frame')
      controls.rotateLeft(Math.PI/2)
    }
  }
  views.set()
  assert(scene.children.every(c=>c.visible))
})
