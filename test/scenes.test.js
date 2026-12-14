import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createSuit } from '../src/suit.js'
import { createDress } from '../src/dress.js'
import { createBar } from '../src/bar.js'
import { viewLines } from '../src/view-lines.js'
import { parts } from '../src/portrait-view.js'
import { setPaint, ink, paint } from '../src/paint.js'
import { compileWash } from '../shaders/tsl.js'

// Test the actual batched facial surface in the head's neutral coordinates.
// The drawing, parting, expression and orientation can differ between poses.
function checkFaceSymmetry(actor){
  const head=actor.getObjectByName('head')||actor.getObjectByName('Head')
  let face,count=0
  actor.traverse(o=>{
    if(!o.isMesh||o.material.userData.region!=='skin'||o.material.userData.glaze)return
    const n=o.geometry.userData.headCount??o.geometry.userData.surfaceCounts?.[0]
    if(!(n>count))return
    const bone=o.isSkinnedMesh?o.skeleton.bones[o.geometry.attributes.skinIndex.getX(0)]:o.parent
    if(bone===head){face=o;count=n}
  })
  assert(face&&count>0,'Expected a head surface')
  const inverse=face.skeleton?.boneInverses[face.skeleton.bones.indexOf(head)]
  const rows=new Map(),p=new Vector3()
  for(let i=0;i<count;i++){
    p.fromBufferAttribute(face.geometry.attributes.position,i)
    if(inverse)p.applyMatrix4(face.bindMatrix).applyMatrix4(inverse)
    const key=[Math.round(p.y*1000),Math.round(p.z*1000)].join(',')
    if(!rows.has(key))rows.set(key,[])
    rows.get(key).push(p.x)
  }
  for(const [yz,row] of rows){
    for(const x of row)assert(row.some(other=>Math.abs(x+other)<1e-4),
      'Missing mirrored facial vertex at '+[x,yz].join(','))
  }
}

// Joint space removes the different staging scales and foreshortening.
// Mina's elbows stay on the counter as her shoulders rise during a breath.
function checkArmLengths(actor,id){
  const pairs=id==='bar'?[['Left elbow','Right elbow'],['Left hand','Right hand']]:
    [['elbow-1','elbow1'],['wrist-1','wrist1']]
  const tolerance=id==='bar'?.013:1e-5
  for(const names of pairs){
    const [a,b]=names.map(name=>actor.getObjectByName(name).position.length())
    assert(Math.abs(a-b)<tolerance*Math.max(a,b),actor.name+' mismatched lengths at '+names.join(' and '))
  }
}

// The eyes have an authored sideways glance. A camera directly in front
// of the resting skull should cancel it on both sides. The viewing ray
// must reach each paint and ink pass, even while view ink is disabled.
function checkPortrait({scene,camera,update,keys},id){
  const bar=id==='bar',hero=scene.children[0]
  const head=hero.getObjectByName(bar?'Head':'head')
  const eyes=[-1,1].map(s=>head.getObjectByName((bar?'Iris':'Gaze ')+s))
  const drawings=new Set()
  hero.traverse(o=>{if(o.userData.portrait)drawings.add(o.userData.portrait)})
  const expected=bar?[parts.MINA_IRIS,parts.MINA_LID,parts.MINA_ORBIT,parts.MINA_FRINGE,parts.MINA_CROWN,parts.MINA_TAIL]:
    [parts.REI_IRIS,parts.REI_ORBIT,parts.REI_BROW,parts.REI_LID,parts.REI_TURN,parts.REI_FRINGE,parts.REI_TEMPLE,parts.REI_CROWN,parts.REI_TAIL]
  assert.deepEqual(new Set([...drawings].map(x=>x[3])),new Set(expected))
  for(const eye of eyes){
    const first=eye.children[0].userData.portrait
    assert(eye.children.every(o=>o.userData.portrait===first))
  }
  if(!bar){
    scene.children[1].traverse(o=>{
      if(o.userData.portrait)assert(!drawings.has(o.userData.portrait),'Poses need independent view data')
    })
  }
  function look(gaze,t=0){
    update(t,0,{gaze})
    scene.updateMatrixWorld(true)
    keys(false)
    return eyes.reduce((sum,o)=>sum+(bar?o.matrix.elements[12]:o.rotation.y),0)
  }
  assert(Math.abs(look('still'))>.1)
  const p=head.getWorldPosition(new Vector3())
  camera.position.copy(p).addScaledVector(head.getWorldDirection(new Vector3()),1800)
  camera.lookAt(p)
  assert(Math.abs(look('camera'))<1e-6)
  for(const data of drawings){
    assert(data.every(Number.isFinite))
    assert(Math.abs(data[2]-1)<1e-6)
    assert.equal(data[7],1)
  }
  look('idle',2.58)
  assert(eyes.every(o=>!o.visible))
  if(bar)for(const data of drawings){
    if([parts.MINA_LID,parts.MINA_IRIS,parts.MINA_ORBIT].includes(data[3]))assert(data[7]<.2)
  }
  if(bar)for(const side of [-1,1]){
    const window=head.getObjectByName('View ink / Lower sweep '+side).userData.inkWindow
    assert.equal(window.pressure,0,'the inner corner should lift during a blink')
  }
}

for(const [id,create,numRigs,numBones] of [
  ['suit',createSuit,2,39],['dress',createDress,2,49],['bar',createBar,1,58]
]){
  test(id+' rig, poses and drawing layers',()=>{
    const {scene,camera,update,target}=create()
    if(id==='bar'||id==='dress')checkFaceSymmetry(scene.children[0])
    const keys=viewLines(scene,camera,id)
    const rigs=new Set(), geometry=new Map(), accents=[]
    scene.traverse(o=>{
      if(o.name.startsWith('View ink /')) accents.push(o)
      if(!o.isSkinnedMesh)return
      const {skeleton:s,geometry:g}=o
      rigs.add(s)
      if(geometry.has(g)){geometry.get(g).add(s);return}
      geometry.set(g,new Set([s]))
      const {skinIndex,skinWeight,position}=g.attributes
      for(let i=0;i<position.count;i++){
        let sum=0
        for(let j=0;j<4;j++){
          const weight=skinWeight.getComponent(i,j)
          assert(weight>=0 && skinIndex.getComponent(i,j)<s.bones.length)
          sum+=weight
        }
        assert(Math.abs(sum-1)<1e-5)
      }
    })
    assert.equal(rigs.size,numRigs)
    assert([...geometry.values()].every(s=>s.size===numRigs),'Every pose must share mesh data')
    const bones=[...rigs].flatMap(s=>s.bones)
    assert.equal(new Set(bones).size,numRigs*numBones)
    const pose=t=>{
      update(t);scene.updateMatrixWorld(true);keys()
      if(id==='bar'||id==='dress'){
        for(const actor of scene.children.slice(0,numRigs))checkArmLengths(actor,id)
      }
      return bones.flatMap(b=>b.matrixWorld.elements)
    }
    const start=pose(0)
    for(const t of [1.4,2.31,6.73,18]) {
      const frame=pose(t)
      assert(frame.every(Number.isFinite))
      assert.notDeepEqual(frame,start)
    }
    const shots=new Set()
    const v=camera.position.clone().sub(target)
    const held=pose(3.4)
    for(const [a,elevation] of [[-2.64,.53],[-1.37,-.38],[-.6,0],[0,.18],[.48,-.09],[1.27,0],[2.4,.44],[Math.PI,-.34]]){
      camera.position.copy(v).applyAxisAngle(new Vector3(1,0,0),elevation)
        .applyAxisAngle(new Vector3(0,1,0),a).add(target)
      camera.lookAt(target)
      const frame=pose(3.4)
      if(id==='bar'||id==='dress'){
        assert(frame.every((x,i)=>Math.abs(x-held[i])<1e-6),'The camera must not reshape the idle pose')
      }
      shots.add(accents.map(o=>Number(o.visible)).join(''))
    }
    assert(shots.size>=2,'Orbit changes the active ink drawing')
    if(id==='dress'||id==='bar')checkPortrait({scene,camera,update,keys},id)
    if(numRigs===2){
      keys(false)
      assert(accents.every(o=>o.visible===!!o.userData.inkWindow.defaultOn))
    }
  })
}

test('display RGB, ink ID and reserve coordinates agree with the shader bindings',()=>{
  const stroke=ink().userData.pigment
  assert.equal(stroke.length,20)
  assert.equal(stroke[15],1)
  assert(stroke[3]<.065)
  const m=paint('#526379',{region:'cloth',reserve:[1,2,3,4]}).userData.pigment
  assert.equal(m.length,20)
  assert.equal(m[7],2)
  assert.equal(m[3],.5)
  const seam=paint('#526379',{region:'cloth',unink:1,seamInk:0}).userData.pigment
  assert(seam[3]>.065&&seam[3]<m[3])
  assert.deepEqual(m.slice(16),[1,2,3,4])
  const data=new Float32Array(240)
  const key={angle:0,elevation:0,tint:'#202020',glint:'#ffffcc',edge:.15,shade:1,spec:1}
  setPaint(data,{strategy:1,palette:0,wet:1,rough:1,coverage:1,viewAware:true,lineOnly:false,
    figure:key,environment:key,blank:['hair'],marks:[{geometry:123,spot:[4,3,2,1]}]},
    {id:'suit',scale:.002,paper:'#f0f0f0'})
  assert(data.every(Number.isFinite))
  assert.equal(data[73],1)
  assert.equal(data[78],1)
  assert.equal(data[208],123)
  assert.deepEqual([...data.slice(80,84)],[4,3,2,1])
})

test('TSL builds the functions required by the native shader',()=>{
  const shader=compileWash()
  assert.match(shader,/fn pigmentLoad\(/)
  assert.match(shader,/fn washGrade\(/)
  assert.match(shader,/fn washTerminator\(/)
})
