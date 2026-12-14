import test from 'node:test'
import assert from 'node:assert/strict'
import {fishEye} from '../src/fish-eye.js'

test('the koi makes one circuit while the fins and inked fringe flex on threes',()=>{
  const {scene,update,loopSeconds}=fishEye()
  const settings={cardOrbit:true,animationRhythm:'threes',cardRhythm:'fours'}
  const koi=scene.getObjectByName('Koi')
  const center=scene.getObjectByName('Cornea').position
  const fringe=scene.getObjectByName('Fringe')
  const hair=fringe.children.filter(o=>o.isSkinnedMesh)
  assert.ok(hair.length>=2)
  assert.ok(hair.every(o=>o.skeleton===hair[0].skeleton))
  const joints=[koi.getObjectByName('Peduncle'),koi.getObjectByName('Tail'),
    koi.getObjectByName('Pectoral 1'),fringe.getObjectByName('Tip 6')]
  function sample(t){
    update(t,0,settings)
    return joints.map(o=>o.quaternion.clone())
  }
  const first=sample(0)
  assert.deepEqual(sample(2/24),first)
  let previous,angle=0
  for(let i=0;i<=loopSeconds*8;i++){
    const pose=sample(i/8)
    const turn=Math.atan2(koi.position.x-center.x,koi.position.y-center.y)
    if(i){
      const delta=turn-previous
      angle+=Math.atan2(Math.sin(delta),Math.cos(delta))
    }
    previous=turn
    if(i===8)assert.ok(pose.every((q,k)=>q.angleTo(first[k])>.001))
  }
  assert.ok(Math.abs(angle-Math.PI*2)<1e-6)
  assert.ok(sample(loopSeconds).every((q,k)=>q.angleTo(first[k])<1e-6))
})
