import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createBoss} from '../src/boss.js'

// Reconnect the colour batches in bind space. The raised collar is an annulus
// whose outside edge meets the jacket, whose inner edge meets the throat, and
// whose only exposed mesh boundary lies inside the skull.
function neckline(actor){
  const parts=actor.children.filter(m=>m.isSkinnedMesh&&m.material.userData.region)
  const vertices=new Map(),edges=new Map()
  const id=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*100)).join()
  let top=-Infinity,bottom=Infinity
  for(const m of parts){
    const {position:p,skinIndex}=m.geometry.attributes
    const neck=m.skeleton.bones.findIndex(b=>b.name==='Neck')
    for(let i=0;i<p.count;i++){
      if(skinIndex.getX(i)!==neck)continue
      top=Math.max(top,p.getY(i))
      bottom=Math.min(bottom,p.getY(i))
    }
  }
  assert(top>bottom)
  for(const m of parts){
    const {attributes:{position:p,skinIndex},index}=m.geometry
    const used=new Map()
    for(let i=0;i<p.count;i++){
      const name=m.skeleton.bones[skinIndex.getX(i)].name
      if(name!=='Neck'&&!(name==='Spine'&&p.getY(i)===bottom))continue
      const key=id(p,i)
      used.set(i,key)
      if(!vertices.has(key))vertices.set(key,[])
      vertices.get(key).push([m,i])
    }
    if(!used.size)continue
    for(let i=0;i<index.count;i+=3){
      const tri=[0,1,2].map(j=>used.get(index.getX(i+j)))
      if(new Set(tri).size<3)continue
      for(let j=0;j<3;j++){
        const a=tri[j],b=tri[(j+1)%3]
        if(!a||!b)continue
        const key=a<b?a+'|'+b:b+'|'+a
        const edge=edges.get(key)??{count:0,balance:0}
        edge.count++
        edge.balance+=a<b?1:-1
        edges.set(key,edge)
      }
    }
  }
  const height=key=>{
    const [m,i]=vertices.get(key)[0]
    return m.geometry.attributes.position.getY(i)
  }
  let sewn=0
  for(const [edge,{count,balance}] of edges){
    const [a,b]=edge.split('|')
    if(height(a)===bottom&&height(b)===bottom)sewn++
    const terminal=height(a)===top&&height(b)===top
    assert.equal(count,terminal?1:2,'Unpaired or folded edge at '+edge)
    if(!terminal)assert.equal(balance,0,'Inside-out facing at '+edge)
  }
  assert(sewn>24)
  return [...vertices.values()].filter(v=>v.length>1)
}

test('jacket, collar and throat meet all around the neck through a turn',()=>{
  const {scene,update,camera}=createBoss({build:1.075,shoulders:1.06})
  const seams=scene.children.map(neckline)
  const a=new Vector3(),b=new Vector3()
  // Measure the skin-to-cotton seam in each rig's local units. Leaning
  // into the jacket drops the front and raises the back on the same mesh.
  const rise=joins=>{
    const throat=joins.filter(group=>['skin','detail'].every(region=>
      group.some(([m])=>m.material.userData.region===region)))
    assert(throat.length>100,'The collar must wrap all the way around the throat')
    const heights=throat.map(([[mesh,index]])=>mesh.getVertexPosition(index,a).y)
    return Math.max(...heights)-Math.min(...heights)
  }
  scene.updateMatrixWorld(true)
  const [middle,profile,closed]=seams.map(rise)
  assert(profile>180,'The tie should drop as the profile leans forward')
  assert(middle<85&&closed<85,'The upright stand should stay beneath the jaw')
  for(let i=0;i<12;i++){
    camera.position.setFromSphericalCoords(7200,1.48+.31*Math.sin(i),Math.PI*i/6)
    camera.lookAt(0,0,0)
    update(i*.73,1/12,{gaze:i%2?'camera':'idle'})
    scene.updateMatrixWorld(true)
    for(const joins of seams){
      for(const [[mesh,index],...others] of joins){
        mesh.getVertexPosition(index,a).applyMatrix4(mesh.matrixWorld)
        for(const [m,j] of others){
          m.getVertexPosition(j,b).applyMatrix4(m.matrixWorld)
          assert(a.distanceTo(b)<.001,'Collar separated from '+m.name)
        }
      }
    }
  }
})
