import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {bindCorrectives,bindHandClearance} from '../src/walk-correctives.js'

async function loadWoman(){
  const bytes=readFileSync(new URL('../src/walkers/woman.glb',import.meta.url))
  const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)
  const {scene}=await new GLTFLoader().parseAsync(data,'')
  scene.updateMatrixWorld(true)
  return scene
}

test('the female walker exports finite geometry and normalized four-slot skin weights',async()=>{
  const scene=await loadWoman()
  let vertices=0
  scene.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return
    const {position,normal,skinWeight,skinIndex}=mesh.geometry.attributes
    vertices+=position.count
    assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
    for(const attr of [skinWeight,skinIndex]){
      assert.equal(attr.itemSize,4)
      assert.equal(attr.count,position.count)
    }
    for(let i=0;i<position.count;i++){
      let sum=0
      for(let j=0;j<4;j++){
        const w=skinWeight.getComponent(i,j)
        const joint=skinIndex.getComponent(i,j)
        assert.ok(w>=0&&w<=1&&joint>=0&&joint<mesh.skeleton.bones.length)
        sum+=w
      }
      assert.ok(Math.abs(sum-1)<1e-5)
    }
  })
  assert.ok(vertices>0)
})

test('joint helpers follow the final pose without moving the planted foot or accumulating bends',async()=>{
  const scene=await loadWoman()
  const correct=bindCorrectives(scene)
  const bone=name=>scene.getObjectByName(name)
  const shin=bone('ShinL'),knee=bone('KneeL'),foot=bone('FootL')
  const calf=bone('CalfL'),ham=bone('HamstringL')
  const rest=[calf,ham,bone('CalfR')].map(b=>b.position.clone())
  const start=shin.quaternion.clone(),neutral=knee.quaternion.clone()
  shin.rotateX(2.5)
  scene.updateMatrixWorld(true)
  const planted=foot.getWorldPosition(new Vector3())
  for(let i=0;i<2;i++){
    correct()
    assert.ok(Math.abs(knee.quaternion.angleTo(neutral)-1.25)<1e-5)
    assert.ok(Math.abs(calf.position.distanceTo(rest[0])-.024)<1e-6)
    assert.ok(Math.abs(ham.position.distanceTo(rest[1])-.036)<1e-6)
    assert.ok(bone('CalfR').position.equals(rest[2]))
    assert.ok(foot.getWorldPosition(new Vector3()).distanceTo(planted)<1e-7)
  }
  shin.quaternion.copy(start)
  correct()
  assert.ok(calf.position.equals(rest[0])&&ham.position.equals(rest[1]))
  assert.ok(knee.quaternion.angleTo(neutral)<.001)
})

test('passing cuffs give way and settle without shifting either foot',async()=>{
  const scene=await loadWoman()
  const correct=bindCorrectives(scene)
  const pair=name=>['L','R'].map(side=>scene.getObjectByName(name+side))
  const cuffs=pair('Cuff'),thighs=pair('Thigh'),feet=pair('Foot')
  const rest=cuffs.map(c=>c.position.clone())
  const stance=thighs.map(t=>t.position.clone())
  const world=bone=>bone.getWorldPosition(new Vector3())
  thighs.forEach((t,i)=>{
    const closer=world(t)
    closer.x+=i===0?-.055:.055
    t.position.copy(t.parent.worldToLocal(closer))
  })
  scene.updateMatrixWorld(true)
  const planted=feet.map(world)
  const gap=()=>world(cuffs[0]).distanceTo(world(cuffs[1]))
  const before=gap()
  correct()
  assert.ok(gap()>before+.02)
  feet.forEach((f,i)=>assert.ok(world(f).distanceTo(planted[i])<1e-7))
  thighs.forEach((t,i)=>t.position.copy(stance[i]))
  scene.updateMatrixWorld(true)
  correct()
  cuffs.forEach((c,i)=>assert.ok(c.position.equals(rest[i])))
})

test('the relaxed fingers swing clear of the trousers even when the walker turns',async()=>{
  const scene=await loadWoman()
  const clear=bindHandClearance(scene)
  const hand=scene.getObjectByName('HandL')
  const tip=hand.worldToLocal(new Vector3(.16,.68,.033))
  scene.position.set(3,0,-4)
  scene.rotateY(1.2)
  scene.updateMatrixWorld(true)
  const elbow=hand.parent.getWorldPosition(new Vector3())
  clear()
  const point=scene.worldToLocal(hand.localToWorld(tip))
  assert.ok(point.x>.19&&point.x<.21)
  assert.ok(hand.parent.getWorldPosition(new Vector3()).distanceTo(elbow)<1e-7)
})
