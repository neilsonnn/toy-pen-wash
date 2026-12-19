import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,loadStudy,studies} from '../src/studies.js'
import {createPlayback} from '../src/character-time.js'

test('Tapedeck holds machinery on threes while the view follows every frame',async()=>{
  const study=await loadStudy(studies.find(s=>s.id==='tapedeck'))
  const {scene,camera,update}=study.create()
  const settings=initial(study),clock=createPlayback(),parts=[]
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

test('Smoker has a single pulsing halo attached to the cigarette',async()=>{
  const study=await loadStudy(studies.find(s=>s.id==='smoker'))
  const {scene,update,loopSeconds}=study.create()
  const halos=scene.getObjectsByProperty('name','Ember halo')
  assert.equal(halos.length,1)
  const [halo]=halos
  assert.equal(halo.parent.name,'Cigarette')
  for(const [time,level] of [[0,0],[1.25,1],[3.25,0],[loopSeconds,0]]){
    update(time,0,initial(study))
    assert.equal(halo.material.opacity,level)
    assert.equal(halo.visible,level>0)
  }
})
