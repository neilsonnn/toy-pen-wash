import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from 'three'
import {createMina} from '../src/bar-mina.js'
import {linen} from '../src/bar-rig.js'
import {circumference} from '../src/bar-shoulders.js'

test('Mina keeps the same supports, gaze and skinning under a transformed parent without a set',()=>{
  const camera=new PerspectiveCamera()
  const {actor,pose}=createMina(camera)
  assert.equal(actor.parent,null)
  const supports=['Chin support','Left hand','Right hand','Left elbow','Right elbow']
    .map(name=>actor.getObjectByName(name))
  const rest=supports.map(j=>j.getWorldPosition(new Vector3()))
  const garment=actor.children.find(o=>o.material===linen)
  const hem=actor.getObjectByName('Mina / slip hem')
  const frames=[[3.43,'idle'],[7.61,'camera',-872],[14.81,'camera',550]]
  const sample=([time,mode,dx=0])=>{
    camera.position.copy(actor.localToWorld(new Vector3(800+dx,530,1060)))
    pose(time,mode)
    actor.updateMatrixWorld(true)
    supports.forEach((j,i)=>{
      const p=actor.worldToLocal(j.getWorldPosition(new Vector3()))
      assert(p.distanceTo(rest[i])<1e-6,j.name+' slipped')
    })
    const p=new Vector3(),q=new Vector3()
    const last=garment.geometry.attributes.position.count-1
    for(let i=0;i<=circumference;i++){
      garment.getVertexPosition(last-i,p)
      hem.getVertexPosition(i,q)
      assert(p.distanceTo(q)<.001,'open hem')
      garment.getVertexPosition(last-i-circumference-1,q)
      assert(q.y>p.y,'fabric folds through its base')
    }
    const result=new Map()
    actor.traverse(o=>{
      if(o.isBone||o.name.startsWith('Iris'))result.set(o.name,o.matrix.toArray())
    })
    return result
  }
  const expected=frames.map(sample)
  assert.notDeepEqual(expected[1].get('Iris1'),expected[2].get('Iris1'))
  const root=new Group()
  root.position.set(-347,103,882)
  root.rotation.set(.23,-.79,.09)
  root.scale.set(1.8,.76,1.2)
  root.add(actor)
  actor.position.set(54,-92,273)
  actor.rotation.set(-.33,1.2,.82)
  actor.scale.setScalar(.017)
  frames.forEach((frame,i)=>{
    for(const [name,matrix] of sample(frame)){
      const local=expected[i].get(name)
      assert(matrix.every((value,k)=>Math.abs(value-local[k])<1e-6),name+' moved relative to the rig')
    }
  })
})
