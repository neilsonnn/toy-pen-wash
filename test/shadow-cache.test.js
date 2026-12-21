import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Matrix4,Mesh,SkinnedMesh} from 'three'
import {createShadowCache} from '../src/shadow-cache.js'

test('reuse shadows across exposures until a light or caster changes',()=>{
  const light=new Matrix4()
  const needsShadow=createShadowCache(light.elements)
  const box=new Mesh(new BoxGeometry())
  const star=new Mesh(new BoxGeometry())
  star.material.userData.region='light'
  const objects=[box,star]
  function redraw(warp=.6,scale=.0018){
    assert.equal(needsShadow(objects,{warp,scale}),true)
    assert.equal(needsShadow(objects,{warp,scale}),false)
  }
  redraw()
  star.matrixWorld.makeScale(2,2,2)
  assert.equal(needsShadow(objects,{warp:.6,scale:.0018}),false)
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

test('following lights and local cuts replace any cached depth',()=>{
  const needsShadow=createShadowCache(new Matrix4().elements)
  const box=new Mesh(new BoxGeometry())
  const draw=force=>needsShadow([box],{warp:.6,scale:.0018,force})
  assert.equal(draw(),true)
  assert.equal(draw(),false)
  assert.equal(draw(true),true)
  assert.equal(draw(true),true)
  assert.equal(draw(),true)
})

test('held character shadows follow the joint palette and the shared cut',()=>{
  const profile=new Float32Array(20)
  const pose=new Float32Array(32)
  const needsShadow=createShadowCache(new Matrix4().elements,profile,()=>pose)
  const parts=[new SkinnedMesh(new BoxGeometry()),new SkinnedMesh(new BoxGeometry())]
  const settings={warp:.38,scale:.0017,skinScale:.0017,worldCut:new Matrix4(),authored:1}
  function redraw(){
    assert.equal(needsShadow(parts,settings),true)
    assert.equal(needsShadow(parts,settings),false)
  }
  redraw()
  pose[28]=.02
  redraw()
  settings.worldCut.makeRotationX(.3)
  redraw()
  profile[1]=.15
  redraw()
  profile[19]=.25
  redraw()
  parts[1].userData.restCut=[0,0,1,1]
  redraw()
  settings.authored=0
  redraw()
  settings.skinScale=.002
  redraw()
  settings.worldCut=null
  redraw()
})
