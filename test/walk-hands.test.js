import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Quaternion} from 'three'
import {makeHandhold} from '../src/walk-hands.js'

function actor(){
  const root=new Object3D()
  function bone(parent,name,x,y){
    const node=new Object3D()
    node.name=name
    node.position.set(x,y,0)
    parent.add(node)
    return node
  }
  const spine=bone(root,'Spine',0,1)
  for(const side of ['L','R']){
    const arm=bone(spine,'Arm'+side,side==='L'?.2:-.2,.4)
    const forearm=bone(arm,'Forearm'+side,0,-.31)
    bone(forearm,'Hand'+side,0,-.31)
  }
  return root
}

test('the old grip eases out before the other arm reaches on held poses',()=>{
  const lead=actor(),trail=actor()
  trail.position.x=.9
  const grip=makeHandhold(lead,trail)
  const rest=new Quaternion()
  const bend=side=>lead.getObjectByName('Arm'+side).quaternion.angleTo(rest)
  function pose(dt,holding=true){
    for(const root of [lead,trail])root.traverse(b=>b.quaternion.identity())
    grip.draw(null,dt,holding)
  }
  pose(0)
  assert(bend('L')>0)
  assert.equal(bend('R'),0)
  trail.position.x=-.9
  pose(.125)
  assert(bend('L')>0)
  assert.equal(bend('R'),0)
  pose(.125)
  assert.equal(bend('L')+bend('R'),0)
  pose(.125)
  const reaching=bend('R')
  assert(reaching>0)
  pose(.25)
  assert.equal(bend('L'),0)
  assert(bend('R')>reaching)
  pose(.25,false)
  assert.equal(bend('R'),0)
})

test('ragdoll pins lock immediately and retain the same hands across a side change',()=>{
  const lead=actor(),trail=actor(),pin={}
  trail.position.x=.9
  const grip=makeHandhold(lead,trail)
  pin.target=grip.draw(pin).clone()
  assert.equal(pin.leadLeft,true)
  assert.equal(pin.trailLeft,false)
  trail.position.x=-.9
  assert(grip.draw(pin,.5).toArray().every(Number.isFinite))
  assert.equal(pin.leadLeft,true)
  assert.equal(pin.trailLeft,false)
})
