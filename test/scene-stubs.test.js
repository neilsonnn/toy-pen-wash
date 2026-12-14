import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3, Vector3} from 'three'
import {lastTrain} from '../src/last-train.js'
import {blueBoss} from '../src/blue-boss.js'
import {commando} from '../src/commando.js'
import {blueHour} from '../src/blue-hour.js'
import {curbside} from '../src/curbside.js'

const landscape=1456/816
for(const [create,aspect] of [
  [lastTrain,landscape], [blueBoss,landscape], [commando,731/1004],
  [blueHour,landscape], [curbside,landscape]
]){
  test(create.name+' frames a live, painted 3D scene at the reference aspect',()=>{
    const {scene,camera,target,update}=create()
    camera.updateMatrixWorld()
    const projection=camera.projectionMatrix.elements
    assert(Math.abs(projection[5]/projection[0]-aspect)<1e-6)
    const frame=new Box3(new Vector3(-1,-1,-1),new Vector3(1,1,1))
    assert(frame.containsPoint(target.clone().project(camera)),'Orbit target in frame')

    const initial=new Map()
    let animated=false
    for(const t of [0,1.7]){
      update(t,1/24,{})
      scene.updateMatrixWorld(true)
      const visible=new Box3(), point=new Vector3(), clip=new Vector3()
      scene.traverseVisible(o=>{
        assert(o.matrixWorld.elements.every(Number.isFinite),o.name+' world transform')
        if(t===0)initial.set(o,[o.matrixWorld.clone(),o.material?.opacity])
        else {
          const start=initial.get(o)
          if(start&&(!o.matrixWorld.equals(start[0])||o.material?.opacity!==start[1]))animated=true
        }
        if(!o.isMesh)return
        const pigment=o.material.userData.pigment
        assert(pigment?.length>=20&&pigment.every(Number.isFinite),o.name+' pigment')
        // Measure visible geometry in camera space, including deformed vertices.
        // A distant backdrop outside the shot should not count toward depth.
        const count=o.geometry.attributes.position.count
        for(let i=0;i<count;i+=Math.max(1,Math.floor(count/128))){
          o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
          assert(Number.isFinite(point.lengthSq()),o.name+' posed vertex')
          if(frame.containsPoint(clip.copy(point).applyMatrix4(camera.projectionMatrix)))visible.expandByPoint(point)
        }
      })
      const span=visible.getSize(new Vector3())
      assert(span.x>0&&span.y>0&&span.z>.05*span.y,'Visible painted surfaces span real depth')
    }
    assert(animated,'An idle pose or lighting cue should change')
  })
}
