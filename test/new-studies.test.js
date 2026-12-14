import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector2, Vector3 } from 'three'
import { createBoss } from '../src/boss.js'
import { addPatrons } from '../src/patrons.js'
import { lensParameters, paperPoint, sensorPoint } from '../src/lens.js'

function checkSkin(mesh, boneCount) {
  const {position, skinIndex, skinWeight}=mesh.geometry.attributes
  assert(position.count>0)
  for(const attr of [skinIndex,skinWeight]){
    assert.equal(attr.count,position.count)
    assert.equal(attr.itemSize,4)
  }
  for(let i=0;i<position.count;i++){
    let total=0
    for(let j=0;j<4;j++){
      const index=skinIndex.getComponent(i,j)
      const weight=skinWeight.getComponent(i,j)
      assert(Number.isInteger(index) && index>=0 && index<boneCount)
      assert(Number.isFinite(weight) && weight>=0 && weight<=1)
      total+=weight
    }
    assert(Math.abs(1-total)<1e-5)
  }
}

function checkCast(scene,update,actors,boneCount,{held=false}={}){
  const rigs=new Map()
  const buffers=new Set()
  scene.traverse(o=>{
    if(!o.isSkinnedMesh)return
    const {skeleton,geometry}=o
    if(!rigs.has(skeleton))rigs.set(skeleton,[])
    rigs.get(skeleton).push(o)
    if(!buffers.has(geometry))checkSkin(o,boneCount)
    buffers.add(geometry)
  })
  assert.equal(rigs.size,actors)
  const joints=new Set()
  for(const {bones} of rigs.keys()){
    assert.equal(bones.length,boneCount)
    assert(bones.some(b=>b.name==='Head'))
    for(const b of bones){
      assert(!joints.has(b),'Each actor must own independent bones')
      joints.add(b)
    }
  }

  const point=new Vector3()
  const start=new Map()
  for(const t of [0,.8,2.13,3.3,8.21,17.9]){
    update(t)
    scene.updateMatrixWorld(true)
    for(const [rig,meshes] of rigs){
      const values=rig.bones.flatMap(b=>b.matrixWorld.elements)
      assert(values.every(Number.isFinite))
      if(t===0)start.set(rig,values)
      else if(held)assert.deepEqual(values,start.get(rig),'The reference pose moved at '+t)
      else assert.notDeepEqual(values,start.get(rig),'Every actor should move')
      for(const mesh of meshes){
        const count=mesh.geometry.attributes.position.count
        for(const index of [0,Math.floor(count/2),count-1]){
          mesh.getVertexPosition(index,point).applyMatrix4(mesh.matrixWorld)
          assert(point.toArray().every(Number.isFinite))
        }
      }
    }
  }
  return [...rigs.values()].map(meshes=>new Set(meshes.map(m=>m.geometry)))
}

test('three boss portraits hold their poses on independent 48-bone rigs with shared geometry',()=>{
  const {scene,update}=createBoss()
  const [first,...copies]=checkCast(scene,update,3,48,{held:true})
  for(const copy of copies){
    assert.equal(copy.size,first.size)
    for(const buffer of first)assert(copy.has(buffer),'The same geometry must be reused by identity')
  }
})

test('the five night patrons each animate a separate 39-bone skeleton without a DOM',()=>{
  const scene=new Scene()
  const update=addPatrons(scene)
  checkCast(scene,update,5,39)
})

test('a flat lens is the identity and the optical center and reference ray stay fixed',()=>{
  const p=new Vector2(.91,-.63)
  const result=sensorPoint(p,{})
  assert.notEqual(result,p)
  assert.deepEqual(result,new Vector2(.91,-.63))
  assert.equal(lensParameters({}).overscan,1)
  const radius=Math.sqrt(.2)
  for(const settings of [{fisheye:40,distortion:.035},{fisheye:65,distortion:.42},{distortion:-.2}]){
    for(const v of [new Vector2(),new Vector2(radius,-radius)]){
      assert(sensorPoint(v,settings).distanceTo(v)<1e-10)
    }
  }
})

test('fisheye expands peripheral rays and preserves equal physical radii',()=>{
  const lens={fisheye:60}
  const aspect=16/9
  const top=sensorPoint(new Vector2(0,1),lens,aspect)
  const side=sensorPoint(new Vector2(1/aspect,0),lens,aspect)
  assert(Math.abs(top.y-side.x*aspect)<1e-10)
  assert(sensorPoint(new Vector2(1,1),lens).x>1.4)
  assert(sensorPoint(new Vector2(.1,0),lens).x<.1)
  assert.deepEqual(sensorPoint(new Vector2(.75,.3),{framing:1.5}),new Vector2(.5,.3/1.5))
})

test('a larger sensor keeps the original rays and extends smoothly past its corners',()=>{
  const reference=1456/816
  for(const aspect of [393/852,1,1812/627,4]){
    // Fractions of the viewport covered by the centered original.
    const fraction=new Vector2(Math.min(1,reference/aspect),Math.min(1,aspect/reference))
    const lensExtentSq=(aspect**2+1)/((aspect*fraction.x)**2+fraction.y**2)
    for(const style of [{fisheye:40,distortion:.035},{fisheye:65,distortion:.42},{distortion:-.2,framing:1.55},
      {fisheye:64,distortion:.33,framing:1.015,horizon:.145},{horizon:.32}]){
      const extended={...style,lensExtentSq}
      const {overscan}=lensParameters(extended)
      for(const p of [new Vector2(1,1),new Vector2(-.68,.41),new Vector2(0,-1)]){
        const ray=sensorPoint(p.clone().multiply(fraction),extended,aspect)
        assert(ray.divide(fraction).distanceTo(sensorPoint(p,style,reference))<1e-10)
      }
      let last=0
      for(let i=1;i<=64;i++){
        const p=new Vector2(i/64,i/64)
        const ray=sensorPoint(p,extended,aspect)
        assert(ray.x>last && ray.x<=overscan,'No foldover or clamped border in the extra field')
        assert(paperPoint(ray,extended,aspect).distanceTo(p)<1e-6)
        last=ray.x
      }
    }
  }
})

test('overscan contains the entire sensor perimeter, including negative distortion at wide framing',()=>{
  for(const fisheye of [0,25,40,65])for(const distortion of [-.2,0,.42])for(const framing of [.8,1,1.55]){
    const settings={fisheye,distortion,framing}
    const {overscan}=lensParameters(settings)
    assert(Number.isFinite(overscan) && overscan>=1)
    for(let i=-16;i<=16;i++)for(const side of [-1,1]){
      for(const v of [new Vector2(side,i/16),new Vector2(i/16,side)]){
        const ray=sensorPoint(v,settings)
        const extent=Math.max(Math.abs(ray.x),Math.abs(ray.y))
        assert(extent<=overscan+1e-10,`Ray at ${v.toArray()} exceeds overscan for ${JSON.stringify(settings)}`)
      }
    }
  }
})
