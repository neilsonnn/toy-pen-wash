import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createBoss,bossCycle } from '../src/boss.js'
import { eyeControls } from '../src/portrait-eyes.js'
import { complexion,scalpSurface } from '../src/boss-face.js'

const local=object=>new Vector3().setFromMatrixPosition(object.matrix)
const sides=[-1,1]

test('unequal lid widths share a forward gaze and matching pupil travel through a blink',()=>{
  const {scene,update}=createBoss()
  const [actor,profile,asleep]=scene.children
  const head=actor.getObjectByName('Head')
  const control=eyeControls(head)
  const irises=sides.map(s=>head.getObjectByName('Iris'+s))
  const rest=irises.map(local)
  assert(Math.abs(rest[0].x+rest[1].x)<5,'Far pupil wanders to the temple')
  const distance=rest[1].x-rest[0].x
  for(const side of [-1,-.55,0,.42,1]){
    let previous
    for(const open of [1,.8,.5,.25,0]){
      control(open,side)
      const pair=irises.map(local)
      assert(Math.abs(pair[1].x-pair[0].x-distance)<1e-6)
      for(const [k,s] of sides.entries()){
        const lid=head.getObjectByName('Lid'+s).children.find(o=>o.material===complexion)
        assert.equal(lid.morphTargetInfluences[0],1-open)
        assert.equal(irises[k].visible,open!==0)
        if(previous)assert(pair[k].y<previous[k].y)
        // Interpolate the actual inner edge of the upper skin fold at the
        // moving pupil. It should bisect the iris throughout its travel.
        const vertex=i=>lid.getVertexPosition(i,new Vector3())
        let i=1
        while(s*vertex(i).x<s*pair[k].x)i++
        const a=vertex(i-1),b=vertex(i)
        const edge=a.lerp(b,(pair[k].x-a.x)/(b.x-a.x))
        assert(Math.abs(edge.y-pair[k].y)<.45,'Pupil separated from moving lid')
      }
      previous=pair
    }
  }
  update(2.13)
  assert(!irises[1].visible)
  assert(profile.getObjectByName('Iris1').visible)
  assert(!asleep.getObjectByName('Iris1').visible)
  update(4.44)
  assert(local(irises[1]).x>rest[1].x+3)
  update(4.44,0,{gaze:'still'})
  assert(local(irises[1]).distanceTo(rest[1])<1e-6)
})

test('a refit preserves paint placement and isolated view while sharing only the geometry',()=>{
  const model=createBoss()
  const {scene,refit}=model
  const skin=root=>root.children.find(o=>o.material===complexion)
  const previous=skin(scene.children[0])
  model.update(5.75)
  const smoke=scene.children[0].getObjectByName('Exhale')
  const drawings=smoke.children.flatMap(pair=>pair.children.map(mesh=>mesh.geometry))
  assert.equal(new Set(drawings).size,72)
  const held=smoke.children.findIndex(pair=>pair.visible)
  assert(held>0)
  for(const g of drawings){
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    assert(max.z>min.z && max.x>min.x && max.y>min.y)
    assert(g.attributes.normal.array.every(Number.isFinite))
  }
  const marks=[{geometry:previous.geometry.id},{geometry:-1}]
  // Isolate the normally hidden left portrait before rebuilding the model.
  scene.children[0].visible=false
  scene.children[1].visible=true
  assert.equal(refit(model.measurements),false)
  assert.equal(refit({eyes:1.13,brow:.97,flush:.5,nose:1.15,bridge:1.1},marks),true)
  const [front,profile]=scene.children.map(skin)
  assert.notEqual(front.geometry,previous.geometry)
  assert.equal(front.geometry,profile.geometry)
  assert.notEqual(front.skeleton,profile.skeleton)
  assert.notDeepEqual(front.userData.layers,profile.userData.layers)
  assert.equal(front.userData.washSlot,Math.abs(previous.id-scene.id))
  assert.notEqual(front.userData.washSlot,profile.userData.washSlot)
  assert.equal(marks[0].geometry,front.geometry.id)
  assert.equal(marks[1].geometry,-1)
  assert.deepEqual(scene.children.map(o=>o.visible),[false,true,false])
  assert(front.userData.layers.every(Number.isFinite))
  assert(front.geometry.attributes.paintLayers.count===front.geometry.attributes.position.count)
  const glaze=front.geometry.attributes.undertone
  assert.equal(glaze.count,front.geometry.attributes.position.count)
  assert(glaze.array.every(Number.isFinite))
  assert(glaze.array.some(x=>x>.1)&&glaze.array.some(x=>x<-.05))
  assert.equal(front.userData.glaze[3],.5)
  assert.equal(profile.userData.glaze[3],0)
  assert.equal(scene.children[2].children.find(o=>o.material===complexion).userData.glaze[3],0)
  for(const actor of scene.children){
    for(const s of [-1,1])assert.equal(actor.getObjectByName('Iris'+s).userData.inkFill,true)
  }
  const fitted=scene.children[0].getObjectByName('Exhale')
  assert(fitted.visible&&fitted.children[0].visible)
  assert(fitted.children.flatMap(pair=>pair.children).every((mesh,i)=>mesh.geometry===drawings[i]))
  assert.notEqual(fitted.children[0].children[0].material,smoke.children[0].children[0].material)
  // The smoke drawings can be reused, but the fitted nose moves their anchors.
  const head=scene.children[0].getObjectByName('Head')
  const sources=head.userData.nostrils.map(p=>head.localToWorld(new Vector3(...p)))
  for(const t of [7,2,5.75+bossCycle,5.75]){
    model.update(t,0,{supportingPortraits:false},model.camera,true)
    assert.deepEqual(scene.children.map(o=>o.visible),[false,true,false])
    const streams=fitted.children.find(o=>o.visible).children
    for(const [i,m] of streams.entries())assert(m.getWorldPosition(new Vector3()).distanceTo(sources[i])<1e-5)
  }
  assert(fitted.children[held].visible)
  for(const actor of scene.children.slice(1))assert(!actor.getObjectByName('Exhale'))
})

test('the central boss is alone by default and both supporting portraits remain available',()=>{
  const {scene,update}=createBoss()
  const visibility=()=>scene.children.map(actor=>actor.visible)
  assert.deepEqual(visibility(),[true,false,false])
  update(4.5)
  assert.deepEqual(visibility(),[true,false,false])
  update(6,0,{supportingPortraits:true})
  assert.deepEqual(visibility(),[true,true,true])
  update(7,0,{supportingPortraits:false})
  assert.deepEqual(visibility(),[true,false,false])
})

test('the three-quarter folds yield to the shorter profile drawing on the same rig',async()=>{
  const {viewLines}=await import('../src/view-lines.js')
  const {scene,camera,update}=createBoss()
  const lines=viewLines(scene,camera,'boss')
  const boss=scene.children[0]
  const arc=boss.getObjectByName('View ink / Jowl 1')
  const profile=boss.getObjectByName('View ink / Profile 1')
  assert(arc.visible&&!profile.visible)
  assert.equal(arc.geometry,scene.children[1].getObjectByName(arc.name).geometry)
  assert(scene.children[1].getObjectByName(profile.name).visible)
  const head=boss.getObjectByName('Head')
  const eye=camera.position.clone()
  for(let angle=30;angle<=88;angle++){
    eye.setFromSphericalCoords(7200,Math.PI/2,angle*Math.PI/180)
    camera.position.copy(eye.applyQuaternion(head.getWorldQuaternion(head.quaternion.clone())))
    camera.lookAt(new Vector3())
    lines(true)
    assert(arc.visible||profile.visible,'Both cheek drawings disappeared')
  }
  assert(profile.visible&&!arc.visible)
  lines(false)
  assert(!profile.visible&&arc.visible)
  scene.updateMatrixWorld(true)
  const held=['Head','Neck','Chest','Hand-1','Cigarette'].map(name=>boss.getObjectByName(name))
  const rest=held.map(bone=>bone.matrixWorld.clone())
  for(let i=0;i<72;i++){
    camera.position.setFromSphericalCoords(7200,Math.PI/2+.72*Math.sin(i/4),i*Math.PI/36)
    camera.lookAt(new Vector3())
    update(i/12,1/12,{gaze:'camera'})
    scene.updateMatrixWorld(true)
    held.forEach((bone,k)=>assert(bone.matrixWorld.equals(rest[k]),bone.name+' moved with the camera'))
    const mouth=head.localToWorld(new Vector3(...head.userData.bite))
    assert(mouth.distanceTo(boss.getObjectByName('Cigarette').getWorldPosition(eye))<1e-5)
  }
})

test('the lower lip turns into a recessed fold, jutting chin and separate jaw angles',()=>{
  const [,lipY,lip]=scalpSurface(0,-146)
  const [,foldY,groove]=scalpSurface(0,-157)
  const [,chinY,chin]=scalpSurface(0,-202)
  const [,tipY,tip]=scalpSurface(0,-229)
  assert(lipY>foldY&&foldY>chinY&&chinY>tipY)
  assert(lip-groove>10&&chin-groove>12&&chin-tip>25)
  for(const sign of [-1,1]){
    const [,notch]=scalpSurface(sign*1.3,-202)
    const [,jaw]=scalpSurface(sign*1.7,-202)
    assert(notch-jaw>6&&jaw-tipY>15)
  }
})

test('profile holds a side view and a cooler complexion through the whole idle cycle',()=>{
  const {scene,update}=createBoss()
  const [hero,left]=scene.children
  const skin=actor=>actor.children.find(o=>o.material===complexion)
  assert.equal(skin(hero).geometry,skin(left).geometry)
  const rose=skin(left).userData.pigment
  assert(rose[2]>complexion.userData.pigment[2])
  assert.equal(skin(hero).userData.pigment,undefined)
  const lids=left.getObjectByName('Lid1').children.find(o=>o.material===complexion)
  assert.deepEqual(lids.userData.pigment,rose)
  for(let i=0;i<bossCycle*9;i++){
    update(i/9)
    for(const bone of ['Head','Chest']){
      const direction=left.getObjectByName(bone).getWorldDirection(new Vector3())
      assert(direction.x<-.93 && Math.abs(direction.z)<1e-5,bone+' turned off profile')
    }
  }
})
