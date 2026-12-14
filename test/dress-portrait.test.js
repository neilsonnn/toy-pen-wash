import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Triangle, Vector3 } from 'three'
import { createDress } from '../src/dress.js'
import { portraitMeasures } from '../src/dress-measures.js'

function portrait(figure) {
  const head=figure.getObjectByName('head')
  const mesh=figure.children.find(o=>o.geometry?.userData.headCount)
  const skin=mesh.geometry.attributes.position
  const inverse=mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(head)]
  const section=new Box3(), p=new Vector3()
  function slice(y) {
    section.makeEmpty()
    for(let i=0;i<mesh.geometry.userData.headCount;i++){
      p.fromBufferAttribute(skin,i).applyMatrix4(inverse)
      if(Math.abs(p.y-y)<.2 && p.z>2) section.expandByPoint(p)
    }
    return section.max.clone()
  }
  function hair(name) {
    const box=new Box3()
    for(const m of figure.getObjectByName(name).children){
      if(m.material?.userData.region==='hair')box.union(new Box3().setFromBufferAttribute(m.geometry.attributes.position))
    }
    return box.getSize(new Vector3())
  }
  const fringe=hair('Fringe · underturn'),tail=hair('tail')
  const eye=head.getObjectByName('Gaze 1')
  return {jaw:slice(-7.2).x,cheek:slice(-3.1).x,nose:slice(-4.5).z,eyes:eye.scale.x,spacing:eye.position.x,
    fringeLength:fringe.y,fringeWidth:fringe.x,crownVolume:hair('head').y,tailLength:tail.y,tailVolume:tail.x}
}

test('refitting both portraits changes the face and hair in head space',()=>{
  const dress=createDress()
  const neutral=dress.scene.children.map(portrait)
  function fit(index){
    dress.refit(Object.fromEntries(portraitMeasures.map(row=>[row[0],row[index]])))
    return dress.scene.children.map(portrait)
  }
  const small=fit(3), large=fit(4)
  for(const i of [0,1])for(const [key] of portraitMeasures){
    assert(small[i][key]<neutral[i][key] && neutral[i][key]<large[i][key],key)
  }
  assert.deepEqual(fit(2),neutral)
})

test('independent lids, eye lead, head follow, camera tracking and rewind',()=>{
  const {scene,camera,update}=createDress()
  const [front,rear]=scene.children
  function sample(time,gaze='idle'){
    update(time,0,{gaze})
    return scene.children.map(actor=>{
      const head=actor.getObjectByName('head')
      const eyes=[-1,1].map(s=>head.getObjectByName('Gaze '+s))
      const lids=[-1,1].map(s=>head.getObjectByName('Lid '+s).children[0].morphTargetInfluences[0])
      assert.equal(lids[0],lids[1])
      for(const eye of eyes)assert.equal(eye.visible,lids[0]<.935)
      return {x:+head.getWorldDirection(new Vector3()).x.toFixed(6),yaw:eyes.map(e=>e.rotation.y),blink:lids[0]}
    })
  }
  assert.equal(front.getObjectByName('iris').geometry,rear.getObjectByName('iris').geometry)
  const rest=sample(0)
  assert.deepEqual(sample(1.32).map(a=>a.blink),[0,1])
  assert.deepEqual(sample(2.59).map(a=>a.blink),[1,0])
  assert.deepEqual(sample(2.59,'still'),rest)
  const [lead]=sample(2.7)
  assert.equal(lead.x,rest[0].x)
  assert(lead.yaw.every((y,i)=>y>rest[0].yaw[i]))
  const glance=sample(3.4)
  assert(glance[0].x>rest[0].x)
  assert.deepEqual(glance[1],rest[1])
  const tracking=sample(0,'camera')
  camera.position.set(-300,0,120)
  camera.lookAt(0,0,0)
  const turned=sample(0,'camera')
  assert(turned[0].x<rest[0].x && rest[0].x<tracking[0].x)
  assert(turned[0].yaw.every((y,i)=>y<tracking[0].yaw[i]))
  assert.deepEqual(turned[1],rest[1])
  assert.deepEqual(sample(3.4),glance)
  assert.deepEqual(sample(0),rest)
})

// A closed mesh can still buckle during a head turn. Compare the
// triangles on either side of the jaw seam and down to the clavicles
// after applying all joint weights, including the over-shoulder pose.
function neckInspector(actor){
  const skin=actor.children.find(o=>o.geometry?.userData.headCount)
  const {userData,index,attributes:{position}}=skin.geometry
  const {headCount,surfaceCounts:[count]}=userData
  const points=new Map(),edges=new Map(),faces=[],pairs=[],rim=new Set()
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i)
    if(a>=count||position.getY(a)<141||position.getY(a)>151)continue
    const ids=[a,index.getX(i+1),index.getX(i+2)]
    if(a<headCount&&position.getZ(a)>5)continue
    const normal=new Vector3()
    for(let j=0;j<3;j++){
      const p=ids[j],q=ids[(j+1)%3]
      if(!points.has(p))points.set(p,new Vector3())
      if(p<headCount&&q>=headCount)rim.add(p)
      const edge=Math.min(p,q)*count+Math.max(p,q)
      if(edges.has(edge))pairs.push([normal,edges.get(edge)])
      else edges.set(edge,normal)
    }
    faces.push([new Triangle(...ids.map(id=>points.get(id))),normal])
  }
  assert.equal(rim.size,128,'the throat must share the complete rim of the jaw')
  return ()=>{
    for(const [id,p] of points)skin.getVertexPosition(id,p)
    for(const [f,n] of faces)f.getNormal(n)
    for(const [a,b] of pairs)assert(a.dot(b)>0,'a triangle folded back on the neck')
  }
}

test('the inclined head clears the high shoulder as the eyes track a low camera',()=>{
  const {scene,camera,update}=createDress()
  const inspect=scene.children.map(neckInspector)
  const head=scene.children[0].getObjectByName('head')
  for(const [x,y,z] of [[-300,-370,160],[-300,0,80],[0,-280,340],[320,-250,240],[90,380,110]]){
    camera.position.set(x,y,z)
    camera.lookAt(0,0,0)
    for(const time of [0,1.4]){
      update(time,1/24,{gaze:'camera'})
      scene.updateMatrixWorld(true)
      assert(head.getWorldDirection(new Vector3()).y>=-.21,'chin crossed the collar limit')
      for(const check of inspect)check()
    }
  }
})
