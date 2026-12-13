import test from 'node:test'
import assert from 'node:assert/strict'
import { Line3, Vector3 } from 'three'
import { createBoss } from '../src/boss.js'
import { cigaretteStart, digitPaths, inHand } from '../src/boss-hand.js'

const world=bone=>bone.getWorldPosition(new Vector3())
const times=[0,.81,2.13,3.35,4.44,5.72,7.99,8.21,12.75,17.41,19.98,0]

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

test('the raised wrist follows the lip through the two-link arm and keeps the cigarette pinched',()=>{
  const {scene,update}=createBoss()
  const actor=scene.children[0],get=name=>actor.getObjectByName(name)
  const digits=fingers(actor,-1)
  const cigarette=get('Cigarette')
  const end=inHand(-1,[512,420,435]).sub(cigaretteStart)
  const first=world(cigarette)
  let travel=0
  for(const t of times){
    update(t)
    scene.updateMatrixWorld(true)
    const shoulder=world(get('Arm-1')),elbow=world(get('Elbow-1')),hand=world(get('Hand-1'))
    assert(Math.abs(shoulder.distanceTo(elbow)-552)<1e-5)
    assert(Math.abs(elbow.distanceTo(hand)-463)<1e-5)
    const lip=get('Head').localToWorld(new Vector3(-9,-128,164))
    const start=world(cigarette)
    assert(lip.distanceTo(start)<1e-4,'Filter left the lip at '+t)
    travel=Math.max(travel,start.distanceTo(first))
    const axis=new Line3(start,cigarette.localToWorld(end.clone()))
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
  assert(travel>1,'Exercise a moving pose')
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
