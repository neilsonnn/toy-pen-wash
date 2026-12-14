import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {blueBoss} from '../src/blue-boss.js'

test('Blue boss has a weighted neck and a full blink in both eyes',()=>{
  const {scene,update}=blueBoss()
  const actor=scene.getObjectByName('Blue boss')
  const chest=actor.getObjectByName('Chest')
  const head=actor.getObjectByName('Head')
  assert.equal(head.parent,chest)
  const gaze=[-1,1].map(side=>actor.getObjectByName('Iris'+side))
  assert(gaze.every(iris=>iris.visible))
  update(1.5,1/24,{headFrames:2,eyeFrames:2})
  assert(gaze.every(iris=>!iris.visible))
  for(const side of [-1,1]){
    const lids=actor.getObjectByName('Lid'+side).children
    assert(lids.some(m=>m.morphTargetInfluences?.[0]>.99))
  }
  update(1.75,1/24,{headFrames:2,eyeFrames:2})
  assert(gaze.every(iris=>iris.visible))
  scene.updateMatrixWorld(true)
  const weights=[]
  for(const mesh of actor.children){
    if(!mesh.isSkinnedMesh||mesh.material.userData.region!=='skin')continue
    const w=mesh.geometry.getAttribute('skinWeight')
    for(let i=0;i<w.count;i++)if(w.getY(i)>0&&w.getY(i)<1)weights.push(w.getY(i))
  }
  assert(weights.some(t=>t<.5)&&weights.some(t=>t>.5))
})

test('Blue boss holds his pose through side glances and blinks on threes',()=>{
  const {scene,update,loopSeconds}=blueBoss()
  assert.equal(loopSeconds,12)
  const settings={cardOrbit:true,cardRhythm:'threes'}
  const head=scene.getObjectByName('Head'),chest=scene.getObjectByName('Chest')
  const irises=[-1,1].map(s=>head.getObjectByName('Iris'+s))
  const lids=[-1,1].map(s=>head.getObjectByName('Lid'+s).children.find(m=>m.morphTargetInfluences))
  function pose(frame){
    update(frame/24,0,settings)
    scene.updateMatrixWorld(true)
    return [...chest.matrix.elements,...head.matrix.elements,...irises.flatMap(o=>o.matrix.elements),
      ...lids.map(m=>m.morphTargetInfluences[0]),...irises.map(o=>Number(o.visible))]
  }
  const first=pose(0)
  const stillHead=head.matrixWorld.clone(),stillChest=chest.matrixWorld.clone()
  const gaze=[]
  let blinks=0,closed=false
  for(let frame=0;frame<24*loopSeconds;frame+=3){
    const drawing=pose(frame)
    assert(head.matrixWorld.equals(stillHead),'head moved at frame '+frame)
    assert(chest.matrixWorld.equals(stillChest),'chest moved at frame '+frame)
    for(const [i,lid] of lids.entries()){
      const closure=lid.morphTargetInfluences[0]
      if(closure<.9)assert(irises[i].visible,'open lid lost its pupil')
      if(closure>.99)assert(!irises[i].visible,'pupil visible through closed lid')
    }
    const shut=lids.every(m=>m.morphTargetInfluences[0]>.99)
    if(!closed&&shut)blinks++
    closed=shut
    if(irises.every(o=>o.visible)){
      const [left,right]=irises.map(o=>o.matrix.elements[12])
      // Compare local travel so a head turn cannot substitute for a glance.
      if(gaze.length)assert(Math.abs((left-gaze[0][0])-(right-gaze[0][1]))<1e-5)
      gaze.push([left,right])
    }
    assert.deepEqual(pose(frame+2),drawing)
  }
  assert(blinks>=3)
  const xs=gaze.map(([x])=>x)
  assert(Math.max(...xs)-Math.min(...xs)>5)
  pose(24*loopSeconds).forEach((v,i)=>assert(Math.abs(v-first[i])<1e-6,'loop seam'))
})

test('the shirt and jacket share an unbroken seam from one collar point around the nape to the other',()=>{
  const {scene}=blueBoss()
  const cloth=scene.getObjectByName('Blue boss').children.filter(o=>o.material?.userData.region==='cloth')
  assert.equal(cloth.length,2)
  // Match positions in the bind pose across the two material batches.
  const [a,b]=cloth.map(({geometry})=>{
    const p=geometry.attributes.position,index=geometry.index.array
    const id=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)].join(','))
    const edges=new Map()
    for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
      const x=id[index[i+j]],y=id[index[i+(j+1)%3]]
      if(!edges.has(x))edges.set(x,new Set())
      edges.get(x).add(y)
    }
    return edges
  })
  const seam=new Map()
  for(const [x,adjacent] of a)for(const y of adjacent){
    if(!b.get(y)?.has(x))continue
    if(!seam.has(x))seam.set(x,[])
    if(!seam.has(y))seam.set(y,[])
    seam.get(x).push(y)
    seam.get(y).push(x)
  }
  const start=[...seam.keys()].find(key=>{
    const [x,y,z]=key.split(',').map(Number)
    return x<0&&y<0&&z>250
  })
  assert.ok(start)
  const connected=new Set([start])
  for(const key of connected)for(const next of seam.get(key))connected.add(next)
  const points=[...connected].map(key=>key.split(',').map(Number))
  assert(points.some(([,y,z])=>y>150&&z<0),'missing seam behind neck')
  assert(points.some(([x,y,z])=>x>0&&y<0&&z>250),'seam stops before near point')
})

test('shirt and jacket shadows stay solid through animated pen lifts',()=>{
  const actor=blueBoss().scene.getObjectByName('Blue boss')
  const folds=actor.getObjectByName('Blue boss / Cloth shadows')
  assert.equal(folds.userData.inkFill,true)
  assert.equal(folds.geometry.userData.surfaceCounts.length,4)
  assert.equal(folds.geometry.userData.strokeRings,undefined)
  assert.ok(actor.children.some(o=>o.geometry?.userData.strokeRings && !o.userData.inkFill))
})

test('Blue boss pen and pigment fit the renderer and stay finite after posing',()=>{
  const {scene,update}=blueBoss()
  update(2,1/24)
  scene.updateMatrixWorld(true)
  const point=new Vector3()
  scene.traverse(o=>{
    if(!o.isMesh)return
    const {position,paintLayers}=o.geometry.attributes
    // Repeated pen paths must fit the default WebGPU
    // storage buffer limit at 104 bytes per vertex.
    assert(position.count*104<128*1024**2,o.name)
    if(paintLayers)assert(paintLayers.array.every(Number.isFinite),o.name)
    for(let i=0;i<position.count;i++){
      o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld)
      assert(Number.isFinite(point.lengthSq()),o.name)
    }
  })
})
