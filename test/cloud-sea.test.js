import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { cloudSea } from '../src/cloud-sea.js'
import { delayedRoot, delayedAnchor } from '../src/orbit-cards.js'

const {scene,camera,target,loopSeconds,update,beforeRender}=cloudSea()
scene.updateMatrixWorld(true)
camera.updateMatrixWorld(true)
const get=name=>scene.getObjectByName(name)

test('the three cloud banks have connected surface vertices and independent painted depth',()=>{
  for(const name of ['Western thermals','Noon light','Trade wind']){
    const cloud=get(name)
    const {position,normal,paintLayers}=cloud.geometry.attributes
    assert.equal(position.count,normal.count)
    assert.equal(paintLayers.count,position.count)
    assert.ok(new Box3().setFromObject(cloud).getSize(new Vector3()).z>100)
    assert.equal(delayedRoot(cloud),null)
    assert.ok(cloud.geometry.index.count>position.count*4)
    for(const i of cloud.geometry.index.array)if(i>=position.count)assert.fail(name+' references a missing vertex')
  }
})

test('the taper on every sky mark and grass blade ends at a finite vertex',()=>{
  scene.traverse(o=>{
    if(!o.isMesh||!o.material.name.startsWith('ink'))return
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name)
  })
})

test('the daystar and observer sit in the composition, with only the observer delayed',()=>{
  const observer=get('Observer'),head=get('Head'),sun=get('Daystar')
  const screen=o=>o.getWorldPosition(new Vector3()).project(camera).multiply(new Vector3(728,-408,1)).add(new Vector3(728,408,0))
  assert.equal(delayedRoot(get('Shirt')),observer)
  assert.equal(delayedAnchor(observer),head)
  assert.equal(delayedRoot(sun),null)
  assert.ok(Math.abs(screen(head).x-732)<2)
  assert.ok(Math.abs(screen(head).y-633)<2)
  assert.ok(Math.abs(screen(sun).x-367)<1)
  assert.ok(Math.abs(screen(sun).y-180)<1)
})

test('the idle glance, whitecaps and three cloud banks loop without accumulating drift',()=>{
  const actors=['Head','Trade wind','Noon light','Western thermals','Spindrift'].map(get)
  function sample(time){
    update(time)
    scene.updateMatrixWorld(true)
    return actors.map(o=>o.matrixWorld.toArray())
  }
  const start=sample(0),next=sample(2.7),end=sample(loopSeconds)
  for(const [i,pose] of start.entries()){
    assert.ok(pose.some((x,k)=>Math.abs(x-next[i][k])>1e-3))
    assert.ok(pose.every((x,k)=>Math.abs(x-end[i][k])<1e-8))
  }
})

test('thermal lobes change shape on threes, with a closed loop in cloud-local space',()=>{
  const settings={cardOrbit:true,animationRhythm:'threes',cardRhythm:'fours'}
  for(const name of ['Western thermals','Noon light','Trade wind']){
    const cloud=get(name)
    const {position,skinWeight,skinIndex}=cloud.geometry.attributes
    assert.ok(cloud.isSkinnedMesh)
    for(let i=0;i<position.count;i+=29){
      let total=0
      for(let k=0;k<4;k++){
        assert.ok(skinIndex.getComponent(i,k)<cloud.skeleton.bones.length)
        total+=skinWeight.getComponent(i,k)
      }
      assert.ok(Math.abs(total-1)<1e-6)
    }
    function shape(t){
      update(t,0,settings)
      scene.updateMatrixWorld(true)
      const points=[]
      for(let i=0;i<position.count;i+=653)points.push(cloud.getVertexPosition(i,new Vector3()))
      return points.map((p,i)=>p.distanceTo(points[(i+1)%points.length]))
    }
    const rest=shape(0),held=shape(2/24),risen=shape(3),end=shape(loopSeconds)
    assert.deepEqual(rest,held)
    assert.ok(rest.some((d,i)=>Math.abs(d-risen[i])>5))
    assert.ok(rest.every((d,i)=>Math.abs(d-end[i])<1e-6))
  }
})

test('the hill and daystar face the camera while the bay rotates about a fixed centre',()=>{
  const screen=name=>get(name).getWorldPosition(new Vector3()).project(camera)
  const wave=get('Spindrift')
  const glint=()=>wave.getVertexPosition(0,new Vector3()).applyMatrix4(wave.matrixWorld).project(camera)
  function look(az,up,billboardSky=true){
    camera.position.setFromSphericalCoords(5800,Math.PI/2-up,az)
    camera.lookAt(target)
    beforeRender(camera,{billboardSky})
    scene.updateMatrixWorld(true)
    camera.updateMatrixWorld(true)
  }
  const anchors=['Daystar','Head','Ridgeline','Bay orbit']
  look(0,0)
  const home=anchors.map(screen),bay=glint()
  for(const [az,up] of [[.7,.16],[-1.55,-.35],[Math.PI,.1]]){
    look(az,up)
    for(const [i,name] of anchors.entries())assert.ok(home[i].distanceTo(screen(name))<1e-6)
    assert.ok(bay.distanceTo(glint())>.05)
  }
  look(.7,.16,false)
  assert.ok(home[0].distanceTo(screen('Daystar'))>.08)
  look(0,0,false)
})
