import test from 'node:test'
import assert from 'node:assert/strict'
import { Line3, Vector3 } from 'three'
import { defaultCharacterTiming } from '../src/character-time.js'
import { createBoss,bossCycle } from '../src/boss.js'
import { cigaretteAxis, digitPaths } from '../src/boss-hand.js'
import { scalpSurface } from '../src/boss-face.js'

const world=bone=>bone.getWorldPosition(new Vector3())
const times=[0,.81,2.13,3.35,4,4.44,5.72,6.5,7.5,8.21,10.5,11.99,12.75,17.41,19.98,0]

// Recover each digit from the batched skin. The nail and crease geometry
// follows the finger, but only the skin itself can hold the filter.
function fingers(actor,s) {
  const digits=[]
  actor.traverse(mesh=>{
    if(!mesh.isSkinnedMesh || mesh.material.userData.region!=='skin')return
    const {skinIndex}=mesh.geometry.attributes
    let start=0
    for(const count of mesh.geometry.userData.surfaceCounts) {
      const bone=mesh.skeleton.bones[skinIndex.getX(start)]
      if(bone.name.startsWith('Digit '+s+' ')){
        const k=Number(bone.name.at(-1))
        digits[k]={mesh,start,count,bone,path:digitPaths[k]}
      }
      start+=count
    }
  })
  assert.equal(digits.filter(Boolean).length,5)
  return digits
}

test('the two-link arm holds the filter between the lips and fingers through the entire loop',()=>{
  const {scene,update}=createBoss()
  const actor=scene.children[0],get=name=>actor.getObjectByName(name)
  const digits=fingers(actor,-1)
  const cigarette=get('Cigarette')
  const head=get('Head')
  const [x,y,z]=head.userData.bite
  const contact=new Vector3(...head.userData.lipContact)
  const crease=scalpSurface(Math.asin(contact.x/124),contact.y)
  assert(Math.abs(crease[2]-contact.z)<.1)
  assert(contact.y===-130&&contact.z-z>12&&contact.z-z<15)
  for(const t of times){
    update(t)
    scene.updateMatrixWorld(true)
    const shoulder=world(get('Arm-1')),elbow=world(get('Elbow-1')),hand=world(get('Hand-1'))
    assert(Math.abs(shoulder.distanceTo(elbow)-552)<1e-5)
    assert(Math.abs(elbow.distanceTo(hand)-463)<1e-5)
    const lip=head.localToWorld(new Vector3(x,y,z))
    const start=world(cigarette)
    assert(lip.distanceTo(start)<1e-4,'Filter left the lip at '+t)
    const axis=new Line3(start,cigarette.localToWorld(cigaretteAxis.clone()))
    const seam=head.localToWorld(contact.clone())
    const exit=axis.at(14/cigaretteAxis.length(),new Vector3())
    assert(exit.distanceTo(seam)<1e-4,'Filter missed the mouth crease at '+t)
    const p=new Vector3(),closest=new Vector3()
    for(const [k,{mesh,start,count}] of digits.entries()){
      let nearest=Infinity
      for(let i=start;i<start+count;i++){
        mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld)
        axis.closestPointToPoint(p,true,closest)
        nearest=Math.min(nearest,p.distanceTo(closest))
      }
      // Radius is about 8.8 units. Allow slight compression at both pads.
      if(k===0||k===4)assert(nearest>5 && nearest<9.4,'Lost grip on digit '+k+' at '+t)
      else assert(nearest>10,'A free finger pierced the cigarette')
    }
  }
})

test('only the eyes move in the rig during the twelve-second portrait loop',()=>{
  const {scene,update}=createBoss()
  const boss=scene.children[0],get=name=>boss.getObjectByName(name)
  const iris=get('Iris1')
  const rest=new Vector3().setFromMatrixPosition(iris.matrix)
  const settings={gaze:'idle',cardOrbit:true,animationRhythm:'threes',supportingPortraits:true}
  scene.updateMatrixWorld(true)
  const held=[]
  scene.traverse(o=>{if(o.isBone)held.push([o,o.matrixWorld.clone()])})
  const lids=[-1,1].map(s=>get('Lid'+s).children.find(o=>o.morphTargetInfluences))
  const pose=frame=>{
    update(frame/24,0,settings)
    scene.updateMatrixWorld(true)
    for(const [bone,start] of held)assert(bone.matrixWorld.equals(start),bone.name+' moved at frame '+frame)
    return [...iris.matrix.elements,iris.visible,...lids.map(lid=>lid.morphTargetInfluences[0])]
  }
  const start=pose(0)
  let closed=false,blinks=0
  for(let f=0;f<bossCycle*24;f+=3){
    const drawing=pose(f)
    assert.deepEqual(pose(f+1),drawing)
    assert.deepEqual(pose(f+2),drawing)
    assert(!scene.children[2].getObjectByName('Iris1').visible)
    assert.equal(get('Iris-1').visible,iris.visible)
    if(!iris.visible&&!closed)blinks++
    closed=!iris.visible
    if(f===51||f===96){
      assert(closed)
      assert(lids.every(lid=>lid.morphTargetInfluences[0]>.99))
    }
  }
  assert.equal(blinks,4)
  assert.deepEqual(pose(bossCycle*24),start)
  const glance=pose(105)
  assert(iris.visible&&new Vector3().setFromMatrixPosition(iris.matrix).x>rest.x+8)
  assert.deepEqual(pose(180),start)
  assert.deepEqual(pose(bossCycle*24+105),glance)
  update(4.44,0,{gaze:'still'})
  assert(iris.visible&&rest.distanceTo(new Vector3().setFromMatrixPosition(iris.matrix))<1e-6)
})

test('both hands of all three figures retain connected, deformable fingers',()=>{
  const {scene,update}=createBoss()
  const digits=scene.children.flatMap(actor=>[-1,1].flatMap(s=>fingers(actor,s)))
  for(const {mesh,start,count,bone} of digits){
    const {skinIndex,skinWeight}=mesh.geometry.attributes
    const influences=new Set()
    for(let i=start;i<start+count;i++){
      for(let j=0;j<4;j++){
        if(skinWeight.getComponent(i,j)>.01)influences.add(mesh.skeleton.bones[skinIndex.getComponent(i,j)])
      }
    }
    const tip=bone.children.find(child=>child.name.startsWith('Tip '))
    assert(tip && influences.has(bone.parent) && influences.has(bone) && influences.has(tip),bone.name)
  }
  // The end caps are blended between adjacent bones. Check that the
  // displacement relative to each joint fits inside the next skin ring.
  for(const t of times){
    update(t)
    scene.updateMatrixWorld(true)
    for(const {mesh,start,count,bone,path} of digits){
      const ends=[[start,bone.parent,path[1][3]],[start+count-1,bone.children[0],path.at(-2)[3]]]
      for(const [i,joint,radius] of ends){
        const p=mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld)
        const bind=mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(joint)]
        const rest=new Vector3().fromBufferAttribute(mesh.geometry.attributes.position,i)
          .applyMatrix4(mesh.bindMatrix).applyMatrix4(bind)
        assert(joint.worldToLocal(p).distanceTo(rest)<radius,'Detached '+bone.name+' at '+t)
      }
    }
  }
})

test('two continuous smoke streams stay at the nostrils and loop on twos',()=>{
  const {scene,update}=createBoss()
  const actor=scene.children[0],head=actor.getObjectByName('Head')
  const smoke=actor.getObjectByName('Exhale'),lip=world(actor.getObjectByName('Lips'))
  const sources=[-.286,.286].map(angle=>head.localToWorld(new Vector3(...scalpSurface(angle,-47,1.2))))
  const drawings=smoke.children
  assert.equal(drawings.length,36)
  update(-1/24,0,defaultCharacterTiming)
  assert(drawings.at(-1).visible)
  const p=new Vector3(),q=new Vector3()
  for(let f=0;f<=bossCycle*24;f++){
    update(f/24,0,defaultCharacterTiming)
    scene.updateMatrixWorld(true)
    const held=drawings.filter(pair=>pair.visible)
    assert(smoke.visible)
    assert.equal(held.length,1)
    assert(held[0]===drawings[Math.floor(f/2)%drawings.length],'Wrong smoke cel at frame '+f)
    assert.equal(held[0].children.length,2)
    for(const [side,stream] of held[0].children.entries()){
      assert(stream.visible&&stream.isMesh&&stream.material.transparent&&stream.material.opacity>0)
      assert(world(stream).distanceTo(sources[side])<1e-6)
      if(f%2||f>=drawings.length*2)continue
      // A correct emitter can still read as mouth smoke if the curve
      // crosses the lip or if its mesh starts well away from the nose.
      const points=stream.geometry.attributes.position
      const previous=drawings[(f/2+drawings.length-1)%drawings.length].children[side]
      const last=previous.geometry.attributes.position
      assert.equal(points.count,last.count)
      let distanceSq=0
      for(let i=0;i<points.count;i++){
        p.fromBufferAttribute(points,i)
        distanceSq+=p.distanceToSquared(q.fromBufferAttribute(last,i))
        p.applyMatrix4(stream.matrixWorld)
        if(i===0)assert(p.distanceTo(sources[side])<1e-5,'Smoke detached from the nostril at frame '+f)
        assert(Math.hypot(p.x-lip.x,p.y-lip.y)>12,'Smoke crossed the mouth at frame '+f)
      }
      // Even across the loop seam, RMS travel stays below a cigarette radius.
      const motion=Math.sqrt(distanceSq/points.count)
      assert(motion>0&&motion<8,'Smoke stalled or jumped at frame '+f)
    }
  }
  for(const gaze of ['camera','still','idle']){
    update(7.5,0,{gaze})
    assert(smoke.visible&&drawings[18].visible)
  }
})
