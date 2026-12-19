import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,loadStudy,studies} from '../src/studies.js'
import {createPlayback} from '../src/character-time.js'

test('Tapedeck holds machinery on threes while the view follows every frame',async()=>{
  const study=await loadStudy(studies.find(s=>s.id==='tapedeck'))
  const {scene,camera,update}=study.create()
  const settings={...initial(study),repaintAll:true,repaintRate:24},clock=createPlayback(),parts=[]
  scene.traverse(o=>{if(o.userData.animated)parts.push(o)})
  assert.ok(parts.length)
  let previous
  for(let frame=0;frame<=6;frame++){
    camera.position.x=frame
    const drawing=clock.sample(frame/24,settings,{camera,moved:true})
    assert.equal(drawing.view,camera)
    update(drawing.time,1/24,settings)
    const angles=parts.map(o=>o.rotation.z)
    if(frame%3)assert.deepEqual(angles,previous)
    else if(previous)assert.ok(angles.every((a,i)=>a!==previous[i]))
    previous=angles
  }
})

test('Smoker slowly heats and cools only the ember once per loop',async()=>{
  const study=await loadStudy(studies.find(s=>s.id==='smoker'))
  const {scene,update,loopSeconds}=study.create()
  const settings=initial(study)
  assert.equal(scene.getObjectByProperty('isSprite',true),undefined)
  const tip=scene.getObjectByName('Cigarette ember')
  const heat=time=>{
    update(time,0,settings)
    return tip.userData.pigment[0]
  }
  const cold=heat(0),hot=heat(4)
  assert.equal(loopSeconds,12)
  assert.ok(cold<heat(2)&&heat(2)<hot)
  assert.equal(heat(5.5),hot)
  assert.ok(hot>heat(7)&&heat(7)>cold)
  for(const t of [9.5,11,loopSeconds])assert.equal(heat(t),cold)
})
