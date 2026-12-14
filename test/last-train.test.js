import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {lastTrain} from '../src/last-train.js'
import {cars,carLength,clearance,runSeconds,trainPosition} from '../src/last-train-cars.js'

const {scene,camera,update,loopSeconds}=lastTrain()
const train=scene.getObjectByName('Last train · four cars')
const cab=train.getObjectByName('Leading cab')
const tail=train.getObjectByName('Trailing cab')

test('Last Train keeps the shifted station camera and loops through a clear platform, stop and pass',()=>{
  assert.equal(loopSeconds,runSeconds)
  const vp=new Vector3(0,.95,-30).project(camera)
  assert(Math.abs((vp.x+1)*728-602)<.01)
  assert(Math.abs((1-vp.y)*408-565)<.01)
  update(0)
  assert.equal(train.visible,false)
  const z=train.position.z
  for(let f=1;f<runSeconds*24;f++){
    const t=f/24
    assert(trainPosition(t)>=trainPosition(t-1/24))
  }
  update(11)
  assert.equal(train.visible,true)
  assert.equal(train.position.z,trainPosition(13.5))
  assert(train.position.z<0)
  update(17)
  assert(train.position.z>0 && train.position.z+tail.position.z<0)
  assert.equal(train.visible,true)
  update(runSeconds-1/24)
  assert.equal(train.visible,false)
  update(runSeconds)
  assert.equal(train.position.z,z)
  assert.equal(train.visible,false)
})

test('on-board LEDs scroll by one column on twos and recover the exact sign on a seek',()=>{
  const columns=o=>o.children.map(m=>m.visible?m.geometry:null)
  for(const end of [cab,tail])for(const name of ['Destination','Service']){
    const board=end.getObjectByName(name)
    assert(board.children.length>=20)
    update(12)
    const original=columns(board)
    assert(original.some(Boolean))
    update(12+1/24)
    assert.deepEqual(columns(board),original)
    update(12+2/24)
    const next=columns(board)
    for(let j=0;j<next.length-1;j++)assert.equal(next[j],original[j+1])
    assert(next.some((g,i)=>g!==original[i]))
    update(11)
    update(12+loopSeconds)
    for(const [i,g] of columns(board).entries())assert.equal(g,original[i])
  }
})

test('wheels touch the rail, the four physical shells share geometry, and mirrors clear the platform',()=>{
  update(12)
  scene.updateMatrixWorld(true)
  const consist=new Box3()
  const first=train.getObjectByName('Car 1')
  for(let i=0;i<cars;i++){
    const car=train.getObjectByName('Car '+(i+1))
    assert.equal(car.children[0].geometry,first.children[0].geometry)
    const bounds=new Box3().setFromObject(car,true)
    const nose=-5.04-i*(carLength+clearance)
    assert(Math.abs(bounds.max.z-nose)<1e-4)
    assert(Math.abs(bounds.min.z-(nose-carLength))<1e-4)
    assert(Math.abs(bounds.min.y+.29)<1e-5)
    consist.union(bounds)
  }
  for(const end of [cab,tail])end.traverse(o=>{
    if(o.isMesh)consist.expandByObject(o,true)
  })
  assert(consist.max.x<-.383)
  assert(consist.min.x>-2.91)
  assert(consist.max.y<3.02)
})

test('depth rejection follows the camera when orbiting to see the departing train',()=>{
  const start=camera.position.clone(), rotation=camera.quaternion.clone()
  try{
    update(21.5)
    assert.equal(train.visible,false)
    camera.position.set(0,1,18)
    camera.lookAt(-1.634,1,train.position.z)
    update(21.5)
    assert.equal(train.visible,true)
  }finally{
    camera.position.copy(start)
    camera.quaternion.copy(rotation)
    update(0)
  }
})
