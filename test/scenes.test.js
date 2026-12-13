import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createSuit } from '../src/suit.js'
import { createDress } from '../src/dress.js'
import { createBar } from '../src/bar.js'
import { viewLines } from '../src/view-lines.js'
import { setPaint, ink, paint } from '../src/paint.js'
import { compileWash } from '../shaders/tsl.js'

for(const [id,create,numRigs,numBones] of [
  ['suit',createSuit,2,39],['dress',createDress,2,45],['bar',createBar,1,56]
]){
  test(id+' rig, poses and drawing layers',()=>{
    const {scene,camera,update,target}=create()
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
    for(const a of [-1.37,-.6,0,.48,1.27,2.4]){
      camera.position.copy(v).applyAxisAngle(new Vector3(0,1,0),a).add(target)
      camera.lookAt(target)
      pose(1)
      shots.add(accents.map(o=>Number(o.visible)).join(''))
    }
    assert(shots.size>=2,'Orbit changes the active ink drawing')
    if(numRigs===2){
      keys(false)
      assert(accents.every(o=>!o.visible))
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
