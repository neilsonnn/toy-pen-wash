import test from 'node:test'
import assert from 'node:assert/strict'
import { createCornell } from '../src/cornell.js'
import { delayedRoot } from '../src/orbit-cards.js'
import { createGrabTrack } from '../src/box-reel.js'

test('only the tall block has an ink-only reserve in the Cornell room',async t=>{
  const {lab}=await setup(t)
  const reserved=mesh=>mesh.material.userData.pigment[13]===1
  const surfaces=[...lab.walls,lab.panel,...lab.parts.map(p=>p.mesh)]
  assert.deepEqual(surfaces.filter(reserved),[lab.tall])
})

test('only the three movable Cornell solids delay the camera angle',async t=>{
  const {lab}=await setup(t)
  assert.equal(lab.parts.length,3)
  for(const {mesh} of lab.parts){
    mesh.traverse(o=>assert.equal(delayedRoot(o),mesh))
  }
  for(const fixed of [...lab.walls,lab.panel])assert.equal(delayedRoot(fixed),null)
})

async function setup(t){
  const {lab,camera,ready}=createCornell()
  await ready
  t.after(()=>lab.physics.dispose())
  return {lab,track:createGrabTrack(lab,camera)}
}

test('the reel grabs two physical surfaces and the cursor stays attached through rotation',async t=>{
  const {lab,track}=await setup(t)
  const {ball,low}=lab
  assert.equal(track.seek(0).opacity,0)
  const onMesh=(seconds,mesh)=>{
    const {held,cursor,opacity}=track.seek(seconds)
    assert.equal(held,mesh)
    assert.equal(lab.physics.held,mesh)
    assert.equal(opacity,1)
    return mesh.worldToLocal(cursor.clone())
  }
  const ballHit=onMesh(1.1,ball)
  assert(Math.abs(ballHit.length()-.525)<.002)
  assert(onMesh(2.5,ball).distanceTo(ballHit)<1e-5)
  const height=ball.position.y
  assert(height>1.8)
  assert.equal(track.seek(3.7).held,null)
  assert(ball.position.y<height-.8)
  const blockHit=onMesh(4.3,low)
  assert(Math.abs(blockHit.z-.63)<.002)
  assert(onMesh(5.8,low).distanceTo(blockHit)<1e-5)
  assert(low.position.y>1.4)
  assert(Math.abs(low.quaternion.x)>.1)
  const end=track.seek(7.95)
  assert.equal(end.held,null)
  assert.equal(end.opacity,0)
  assert(low.position.y<.8)
})

test('seeks integrate skipped substeps, pause holds position and leaving a grab releases the spring',async t=>{
  const {lab,track}=await setup(t)
  const start=lab.ball.position.clone()
  const end=track.seek(5.55)
  assert.equal(end.held,lab.low)
  const paused=lab.low.position.clone()
  track.seek(5.55)
  assert(lab.low.position.equals(paused))
  const reset=track.seek(0)
  assert.equal(reset.held,null)
  assert(lab.ball.position.equals(start))
  for(let i=1;i<=55;i++)track.seek(i/10)
  track.seek(5.55)
  assert(lab.low.position.distanceTo(paused)<.02)
  track.release()
  assert.equal(lab.physics.held,null)
})
