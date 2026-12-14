import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createBar} from '../src/bar.js'
import {D,pt,skin} from '../src/bar-rig.js'

const position=o=>o.getWorldPosition(new Vector3())

test('the bar pose holds chin, wrists and elbows in place while the gaze moves',()=>{
  const {scene,update,camera}=createBar()
  const actor=scene.children[0]
  const bone=name=>actor.getObjectByName(name)
  const head=bone('Head')
  const pivot=pt(701,414,88)
  const contact=head.worldToLocal(pivot.clone())
  const joints=['Left hand','Right hand','Left elbow','Right elbow'].map(bone)
  const rest=joints.map(position)
  const arm=actor.children.find(o=>o.isSkinnedMesh&&o.material===skin)
  const {skinIndex}=arm.geometry.attributes
  const sides=arm.skeleton.bones.map(b=>/^(Left|Right) (elbow|arm|hand|finger|middle|tip)/.exec(b.name)?.[1])
  const iris=bone('Iris1')
  const still=iris.matrix.clone()
  const p=new Vector3()
  for(const [t,gaze] of [[0,'still'],[2.59,'idle'],[3.43,'idle'],[7.76,'idle'],[13.7,'idle'],[18.8,'camera']]){
    if(gaze==='camera')camera.position.x+=600
    update(t,1/24,{gaze})
    scene.updateMatrixWorld(true)
    assert(head.localToWorld(contact.clone()).distanceTo(pivot)<1e-5)
    joints.forEach((o,i)=>assert(position(o).distanceTo(rest[i])<1e-5))
    for(const joint of [bone('Earring'),bone('Earring opposite')]){
      const axis=new Vector3().fromArray(joint.userData.hangingAxis).transformDirection(joint.matrixWorld)
      assert(axis.y<-.996,'pendant followed the head tilt')
    }
    const furthest={Left:0,Right:0}
    for(let i=0;i<skinIndex.count;i++){
      const side=sides[skinIndex.getX(i)]
      if(!side)continue
      arm.getVertexPosition(i,p)
      // The counter is the plane through drawing height 670 at all depths.
      const y=408+(408-p.y)/(1-p.z/D)
      furthest[side]=Math.max(furthest[side],y)
    }
    for(const y of Object.values(furthest))assert(y>669.5&&y<=670.01,'Counter contact '+y)
    if(t===2.59)assert(!iris.visible)
    if(t===3.43)assert(iris.visible&&!iris.matrix.equals(still))
  }
})
