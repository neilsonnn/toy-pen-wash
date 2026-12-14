import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { fishEye } from '../src/fish-eye.js'
import { delayedAnchor } from '../src/orbit-cards.js'

const {scene,camera,update,loopSeconds,sealCut}=fishEye()
const swimmer=scene.getObjectByName('Swimmer')
const settings={cardOrbit:true,animationRhythm:'threes',cardRhythm:'fours'}

test('all eye washes have finite vertices and normals for rendering and picking',()=>{
  scene.getObjectByName('Eyelids').traverse(mesh=>{
    if(!mesh.isMesh)return
    const {position,normal}=mesh.geometry.attributes
    assert.ok(position.array.every(Number.isFinite),mesh.material.name+' position')
    assert.ok(normal.array.every(Number.isFinite),mesh.material.name+' normal')
  })
})

test('the hair has a sealed paper cut with every open root above the composition',()=>{
  assert.equal(sealCut,true)
  const hair=scene.getObjectByName('Fringe').children.find(o=>o.isSkinnedMesh&&o.material.userData.region==='set')
  const {skinIndex,position,uv}=hair.geometry.attributes
  const crown=hair.skeleton.bones.findIndex(b=>b.name==='Crown')
  const root=[]
  for(let i=0;i<position.count;i++){
    if(uv.getY(i)===0&&skinIndex.getX(i)===crown)root.push(i)
  }
  assert.ok(root.length)
  const point=new Vector3()
  for(const time of [0,3,6,9]){
    update(time,0,settings)
    scene.updateMatrixWorld(true)
    for(const i of root){
      hair.getVertexPosition(i,point).applyMatrix4(hair.matrixWorld)
      assert.ok(point.y>camera.top)
    }
  }
})

test('the spherical cornea projects a centered UV disc and both ripple sources move inside it',()=>{
  const cap=scene.getObjectByName('Cornea')
  assert.ok(cap.material.userData.water)
  const {radius}=cap.geometry.parameters
  assert.ok(radius>0)
  const {position,uv}=cap.geometry.attributes
  for(let i=0;i<position.count;i++){
    const u=2*uv.getX(i)-1,v=2*uv.getY(i)-1
    assert.ok(Math.abs(position.getX(i)/radius-u)<1e-6)
    assert.ok(Math.abs(position.getY(i)/radius-v)<1e-6)
    assert.ok(Math.abs(u*u+v*v+(position.getZ(i)/radius)**2-1)<1e-6)
  }
  assert.equal(cap.geometry.parameters.thetaLength,Math.PI)
  const bubbles=scene.children.filter(child=>child.userData.ripple!=null)
  assert.deepEqual(bubbles.map(b=>b.userData.ripple),[0,1])
  for(const b of bubbles){
    update(0,0,settings)
    const first=b.position.clone()
    update(2,0,settings)
    assert.ok(b.position.distanceTo(first)>1)
    assert.ok(((b.position.x-cap.position.x)/radius)**2+((b.position.y-cap.position.y)/radius)**2<1)
  }
})

test('swimmer and koi carry working skin weights and share an exact loop on threes',()=>{
  assert.equal(delayedAnchor(swimmer),swimmer.getObjectByName('Head'))
  for(const actor of [swimmer,scene.getObjectByName('Koi')]){
    const skin=actor.children.filter(node=>node.isSkinnedMesh)
    assert.ok(skin.length)
    for(const mesh of skin){
      const {position,skinIndex,skinWeight}=mesh.geometry.attributes
      for(let i=0;i<position.count;i++){
        let sum=0
        for(let j=0;j<4;j++){
          assert.ok(skinIndex.getComponent(i,j)<mesh.skeleton.bones.length)
          sum+=skinWeight.getComponent(i,j)
        }
        assert.ok(Math.abs(sum-1)<1e-6)
      }
    }
    const sample=time=>{
      update(time,0,settings)
      scene.updateMatrixWorld(true)
      return skin[0].skeleton.bones.flatMap(b=>b.matrixWorld.elements)
    }
    const first=sample(0)
    assert.deepEqual(sample(2/24),first)
    assert.notDeepEqual(sample(3/24),first)
    assert.ok(sample(loopSeconds).every((x,i)=>Math.abs(x-first[i])<1e-6))
  }
})

test('the sphere encloses the swimmer and koi throughout their orbit',()=>{
  const cap=scene.getObjectByName('Cornea')
  const radius=cap.geometry.parameters.radius,p=new Vector3()
  const actors=[swimmer,scene.getObjectByName('Koi')]
  for(let t=0;t<loopSeconds;t+=.5){
    update(t,0,settings)
    scene.updateMatrixWorld(true)
    for(const actor of actors)actor.traverse(o=>{
      if(!o.isMesh)return
      for(let i=0;i<o.geometry.attributes.position.count;i+=31){
        o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld)
        if(!(p.distanceTo(cap.position)<radius))assert.fail(o.name+' outside cornea at '+t)
      }
    })
  }
})

test('tear pools stay pinned while crests and glints tremble on threes',()=>{
  const pools=[0,1,2].map(i=>scene.getObjectByName('Tear pool '+i))
  function sample(time){
    update(time,0,settings)
    scene.updateMatrixWorld(true)
    return pools.map(pool=>{
      const surface=pool.children.find(o=>o.isSkinnedMesh)
      const glint=pool.children.find(o=>o.userData.inkFill)
      const vertex=i=>surface.getVertexPosition(i,new Vector3())
      // The bottom and top rows of the first 64 by 20 surface.
      return {matrix:pool.matrixWorld.toArray(),contact:[8,32,55].map(vertex),
        crest:vertex(20*65+32),shine:glint.userData.pigment[0]}
    })
  }
  const first=sample(0)
  assert.deepEqual(sample(2/24),first)
  assert.notDeepEqual(sample(3/24),first)
  const frames=Array.from({length:96},(_,i)=>sample(i/8))
  first.forEach((rest,i)=>{
    const lifts=[],shine=[]
    for(const frame of frames){
      const p=frame[i]
      assert.deepEqual(p.matrix,rest.matrix)
      p.contact.forEach((v,j)=>assert.ok(v.distanceTo(rest.contact[j])<1e-6))
      lifts.push(p.crest.distanceTo(rest.crest))
      shine.push(p.shine)
    }
    assert.ok(Math.max(...lifts)>.5&&Math.max(...lifts)<7)
    assert.ok(Math.max(...shine)-Math.min(...shine)>.2)
  })
  sample(loopSeconds).forEach((p,i)=>{
    assert.ok(p.crest.distanceTo(first[i].crest)<1e-6)
    assert.ok(Math.abs(p.shine-first[i].shine)<1e-6)
  })
})
