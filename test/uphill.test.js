import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Vector2,Vector3} from 'three'
import {uphill} from '../src/uphill.js'

test('Uphill has a continuous grade, deep street and seamless wind cycle',()=>{
  const {scene,camera,loopSeconds,update}=uphill()
  assert(camera.isPerspectiveCamera)
  const trees=scene.getObjectByName('Wind in the camphor trees')
  const road=scene.getObjectByName('Indigo shadow on asphalt')
  assert(trees && road)
  update(0)
  scene.updateMatrixWorld()
  const rays=new Raycaster()
  const y=z=>{
    rays.set(new Vector3(0,3,z),new Vector3(0,-1,0))
    return rays.intersectObject(road)[0].point.y
  }
  assert(y(-1)<y(-3) && y(-3)<y(-6))
  assert(Math.abs(y(-8)-y(-18))<1e-5)
  const tyres=scene.getObjectByName('Tyres').geometry
  assert.equal(tyres.userData.surfaceCounts.length,4)
  let index=0
  const points=tyres.attributes.position
  for(const count of tyres.userData.surfaceCounts){
    let low=index
    for(let i=index;i<index+count;i++){
      if(points.getY(i)<points.getY(low))low=i
      assert(points.getX(i)>-3.67,'tyre clears the curb')
    }
    assert(Math.abs(y(points.getZ(low))-points.getY(low))<1e-5,'tyre reaches the road')
    index+=count
  }
  camera.updateMatrixWorld()
  rays.setFromCamera(new Vector2(0,.22),camera)
  assert.equal(rays.intersectObject(scene)[0].object.name,'June sky')
  const start=trees.quaternion.clone()
  update(1)
  assert(start.angleTo(trees.quaternion)>.001)
  update(loopSeconds)
  assert(start.angleTo(trees.quaternion)<1e-6)
})
