import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Triangle,Vector3} from 'three'
import {createBar} from '../src/bar.js'
import {barTrunk,barTorso,trunkFrame} from '../src/bar-anatomy.js'
import {digitSize,metacarpals} from '../src/bar-hands.js'
import {skin} from '../src/bar-rig.js'

test('the same neutral trunk section is posed on either side of the spine',()=>{
  for(let y=363;y<=745;y+=2){
    const {center,right,front,up}=trunkFrame(y)
    for(let i=0;i<=40;i++){
      const a=Math.PI*i/40
      const neutral=barTrunk(a,y)
      const left=barTorso(a,y).sub(center),rightSide=barTorso(-a,y).sub(center)
      assert(Math.abs(left.dot(right)-neutral.x)<1e-7)
      assert(Math.abs(rightSide.dot(right)+neutral.x)<1e-7)
      for(const p of [left,rightSide]){
        assert(Math.abs(p.dot(front)-neutral.z)<1e-7)
        assert(Math.abs(p.dot(up))<1e-7)
      }
    }
  }
})

// Recover the open indexed edges on a set of batched skin patches. Two
// halves of a cut may have independent vertex indices, but both positions
// on every edge must still be coincident when the skeleton moves.
function skinJoins(actor){
  const edges=new Map(),point=new Vector3()
  let throat
  for(const o of actor.children){
    if(!o.isSkinnedMesh||o.material.userData.region!=='skin'||o.material.userData.glaze)continue
    const {attributes:g,index}=o.geometry
    const ids=o.skeleton.bones.map(b=>b.name)
    // The top of the throat shares the neutral skull's bind space.
    // The rest of the band is authored around the supported chin.
    let start=0
    for(const n of o.geometry.userData.surfaceCounts){
      if(ids[g.skinIndex.getX(start)]==='Head'&&ids[g.skinIndex.getX(start+n-1)]==='Chin support'){
        assert(!throat)
        throat={o,start,end:start+n}
      }
      start+=n
    }
    const boundary=new Map()
    for(let i=0;i<index.count;i+=3)for(let k=0;k<3;k++){
      const a=index.getX(i+k),b=index.getX(i+(k+1)%3)
      const key=Math.min(a,b)*g.position.count+Math.max(a,b)
      if(!boundary.delete(key))boundary.set(key,[a,b])
    }
    const pos=i=>point.fromBufferAttribute(g.position,i).toArray().map(v=>Math.round(v*1000)).join(',')
    for(let [a,b] of boundary.values()){
      let x=pos(a),y=pos(b)
      if(x===y)continue
      if(x>y){[x,y]=[y,x];[a,b]=[b,a]}
      const key=x+' '+y
      // Include the chest ends of the shoulder panels, which blend into
      // their respective arm on the third skin channel.
      const arm=[0,1,2].some(j=>/^(Left|Right) (arm|elbow|hand|finger|middle|tip)/.test(ids[g.skinIndex.getComponent(a,j)]))
      if(!edges.has(key))edges.set(key,[])
      edges.get(key).push({o,a,b,arm})
    }
  }
  assert(throat)
  const attached=v=>v.o===throat.o&&v.a>=throat.start&&v.a<throat.end
  const neck=[...edges.values()].filter(e=>e.some(attached))
  assert(neck.length>250)
  const joins=[...edges.values()].filter(e=>e.some(v=>v.arm||attached(v)))
  assert(joins.length>900)
  assert.equal(joins.filter(e=>e.length!==2).length,0,'open or multiply joined skin edge')
  return {joins,throat}
}

function checkThroat({o,start,end}){
  const {index}=o.geometry
  const points=Array.from({length:end-start},()=>new Vector3())
  const triangles=[],edges=new Map(),pairs=[]
  for(let i=0;i<index.count;i+=3){
    if(index.getX(i)<start||index.getX(i)>=end)continue
    const ids=[0,1,2].map(j=>index.getX(i+j)-start)
    const normal=new Vector3()
    triangles.push({p:ids.map(j=>points[j]),normal})
    for(let j=0;j<3;j++){
      const a=ids[j],b=ids[(j+1)%3]
      const key=Math.min(a,b)*points.length+Math.max(a,b)
      const previous=edges.get(key)
      if(previous)pairs.push([normal,previous])
      else edges.set(key,normal)
    }
  }
  assert(triangles.length>0)
  const v=new Vector3()
  return ()=>{
    points.forEach((p,i)=>o.getVertexPosition(i+start,p))
    for(const {p:[a,b,c],normal} of triangles)normal.subVectors(b,a).cross(v.subVectors(c,a)).normalize()
    for(const [a,b] of pairs)assert(a.dot(b)>.65,'The neck folded during the turn')
  }
}

// Inspect the actual distance to the jaw as well as the fixed pivot.
// The pressure pad could otherwise follow the chin from a distance.
function jawContact(actor,anchor,points){
  const skull=actor.children.find(o=>o.isSkinnedMesh&&o.material.userData.region==='skin'&&
    o.skeleton.bones[o.geometry.attributes.skinIndex.getX(0)]===anchor)
  const {index,attributes}=skull.geometry
  const p=new Vector3(),triangle=new Triangle()
  const inverse=skull.skeleton.boneInverses[skull.skeleton.bones.indexOf(anchor)]
  const read=(v,i)=>v.fromBufferAttribute(attributes.position,index.getX(i)).applyMatrix4(inverse)
  const nearby=new Box3().setFromPoints(points).expandByScalar(9)
  let gap=Infinity
  for(let i=0;i<index.count;i+=3){
    if(!nearby.containsPoint(read(triangle.a,i)))continue
    read(triangle.b,i+1)
    read(triangle.c,i+2)
    for(const v of points)gap=Math.min(gap,v.distanceTo(triangle.closestPointToPoint(v,p)))
  }
  assert(gap<.5,'Raised hand is '+gap+' units clear of the chin')
}

test('palms, finger webs, shoulders and the jaw remain stitched through the performance',()=>{
  const {scene,update,camera,target}=createBar(),actor=scene.children[0]
  const hand=actor.children.find(o=>o.material===skin)
  const bones=hand.skeleton.bones
  const anchor=actor.getObjectByName('Head')
  const p=new Vector3(),q=new Vector3(),r=new Vector3()
  const {joins,throat}=skinJoins(actor)
  const inspect=checkThroat(throat)
  const {skinIndex,skinWeight}=hand.geometry.attributes
  const pad=bones.findIndex(b=>b.name==='Chin support')
  const samples=[]
  for(let i=0;i<skinIndex.count;i++)if(skinIndex.getZ(i)===pad&&skinWeight.getZ(i)>.99999)samples.push(i)
  assert(samples.length>20)
  const rest=new Map()
  const frames=[[0,'still'],[2.6,'idle'],[3.37,'idle'],[7.67,'idle'],[13.7,'idle']]
  for(const az of [-120,-45,20])for(const up of [-64,0,64])frames.push([2.2,'camera',az,up])
  for(const [time,gaze,az,up] of frames){
    if(gaze==='camera')camera.position.setFromSphericalCoords(1840,(90-up)*Math.PI/180,az*Math.PI/180).add(target)
    update(time,1/24,{gaze})
    scene.updateMatrixWorld(true)
    inspect()
    let offset=0
    for(const [a,b] of joins)for(const key of ['a','b']){
      a.o.getVertexPosition(a[key],p)
      b.o.getVertexPosition(b[key],q)
      offset=Math.max(offset,p.distanceTo(q))
    }
    assert(offset<.001,'skin seam opened by '+offset)
    for(const i of samples){
      hand.getVertexPosition(i,p)
      anchor.worldToLocal(p)
      if(!time)rest.set(i,p.clone())
      else assert(p.distanceTo(rest.get(i))<.001,'the hand slipped off the chin')
    }
    if(!time)jawContact(actor,anchor,[...rest.values()])
    // Check the distal length on the actual skinned tip as well as the
    // first two joint spacings. Both hands use identical phalanges.
    let count=0,end=-1
    for(const n of hand.geometry.userData.surfaceCounts){
      end+=n
      const tip=bones[skinIndex.getY(end)]
      const match=/^(Left|Right) tip (\d)$/.exec(tip.name)
      if(!match)continue
      const [proximal,middle,distal]=digitSize[+match[2]]
      assert(Math.abs(tip.parent.parent.position.length()-metacarpals[+match[2]])<1e-5)
      assert(Math.abs(tip.parent.position.length()-proximal)<1e-5)
      assert(Math.abs(tip.position.length()-middle)<1e-5)
      hand.getVertexPosition(end,p)
      assert(Math.abs(p.distanceTo(tip.getWorldPosition(r))-distal)<.001)
      count++
    }
    assert.equal(count,10)
  }
})
