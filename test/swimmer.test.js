import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {swimmer} from '../src/fish-eye-swimmer.js'

test('swimmer locks flex independently in head space, keep their roots fixed and close the loop',()=>{
  const {actor,update}=swimmer()
  const head=actor.getObjectByName('Head')
  const locks=actor.children.filter(o=>o.isSkinnedMesh&&o.material.userData.region==='hair')
  const samples=[]
  for(const mesh of locks){
    let start=0
    for(const count of mesh.geometry.userData.surfaceCounts){
      samples.push({mesh,root:start,tip:start+count-1})
      start+=count
    }
  }
  assert(samples.length>2)
  function sample(frame){
    update(2*Math.PI*frame/96)
    actor.updateMatrixWorld(true)
    return samples.map(({mesh,root,tip})=>{
      const point=i=>head.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3())))
      return [point(root),point(tip)]
    })
  }
  const first=sample(0)
  let previous=first
  for(let f=1;f<=96;f++){
    const current=sample(f)
    let travel=0
    for(let i=0;i<current.length;i++){
      assert(current[i][0].distanceTo(first[i][0])<1e-5)
      travel+=current[i][1].distanceTo(previous[i][1])
      if(f===96)assert(current[i][1].distanceTo(first[i][1])<1e-5)
    }
    assert(travel>1,'hair stopped between drawings')
    previous=current
  }
})
