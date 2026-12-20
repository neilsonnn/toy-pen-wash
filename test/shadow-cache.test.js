import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Matrix4,Mesh} from 'three'
import {createShadowCache} from '../src/shadow-cache.js'

test('reuse shadows across exposures until a light or caster changes',()=>{
  const light=new Matrix4()
  const needsShadow=createShadowCache(light.elements)
  const box=new Mesh(new BoxGeometry())
  const star=new Mesh(new BoxGeometry())
  star.material.userData.region='light'
  const objects=[box,star]
  function redraw(warp=.6,scale=.0018){
    assert.equal(needsShadow(objects,warp,scale),true)
    assert.equal(needsShadow(objects,warp,scale),false)
  }
  redraw()
  star.matrixWorld.makeScale(2,2,2)
  assert.equal(needsShadow(objects,.6,.0018),false)
  light.makeRotationY(.2)
  redraw()
  box.matrixWorld.makeTranslation(1,2,3)
  redraw()
  box.geometry.attributes.position.needsUpdate=true
  redraw()
  box.morphTargetInfluences=[.5]
  redraw()
  box.geometry.setDrawRange(0,3)
  redraw()
  box.geometry=box.geometry.clone()
  redraw()
  redraw(.3)
  redraw(.3,.004)
  objects.shift()
  redraw(.3,.004)
})

test('cut, following-light and skinned draws replace any cached depth',()=>{
  const needsShadow=createShadowCache(new Matrix4().elements)
  const box=new Mesh(new BoxGeometry())
  const draw=force=>needsShadow([box],.6,.0018,force)
  for(const skinned of [false,true]){
    assert.equal(draw(),true)
    assert.equal(draw(),false)
    box.isSkinnedMesh=skinned
    assert.equal(draw(!skinned),true)
    assert.equal(draw(!skinned),true)
    box.isSkinnedMesh=false
  }
  assert.equal(draw(),true)
})
