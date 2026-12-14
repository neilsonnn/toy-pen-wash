import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Ray, Vector3 } from 'three'
import { createDress } from '../src/dress.js'

// A landmark at the centre of a pad can be in the right place even if
// its edge crosses the cloth. Test the actual deformed triangles, outside
// the contact solver and without relying on any camera projection.
function triangles(mesh,include){
  const {index,attributes:{position},userData}=mesh.geometry
  const points=[]
  for(let i=0;i<position.count;i++){
    if(include(position,i,userData))points[i]=mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld)
  }
  const faces=[]
  for(let i=0;i<index.count;i+=3){
    const a=points[index.getX(i)],b=points[index.getX(i+1)],c=points[index.getX(i+2)]
    if(!a||!b||!c)continue
    const corners=[a,b,c]
    faces.push({corners,bounds:new Box3().setFromPoints(corners)})
  }
  assert(faces.length,'empty contact surface')
  return faces
}

function checkClear(free,fixed,message){
  const ray=new Ray(),hit=new Vector3()
  function pierces(edge,face){
    for(let i=0;i<3;i++){
      ray.origin.copy(edge[i])
      ray.direction.subVectors(edge[(i+1)%3],ray.origin)
      const length=ray.direction.length()
      if(length<1e-6)continue
      ray.direction.normalize()
      if(!ray.intersectTriangle(...face,false,hit))continue
      const distance=hit.distanceTo(ray.origin)
      if(distance>1e-5&&distance<length-1e-5)return true
    }
    return false
  }
  // Unit cells in the posed scene. Each pair needs at most one exact
  // test even if a long triangle overlaps several neighbouring cells.
  const cells=new Map()
  function visit({min,max},fn){
    for(let x=Math.floor(min.x);x<=max.x;x++)
      for(let y=Math.floor(min.y);y<=max.y;y++)
        for(let z=Math.floor(min.z);z<=max.z;z++)fn((x*1024+y)*1024+z)
  }
  const box=free.reduce((b,t)=>b.union(t.bounds),new Box3())
  for(const f of fixed)if(box.intersectsBox(f.bounds))visit(f.bounds,key=>{
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push(f)
  })
  for(const a of free)visit(a.bounds,key=>{
    for(const b of cells.get(key)??[]){
      if(b.checked===a)continue
      b.checked=a
      if(!a.bounds.intersectsBox(b.bounds))continue
      if(pierces(a.corners,b.corners)||pierces(b.corners,a.corners))assert.fail(message+' at '+hit.toArray())
    }
  })
}

test('the swinging ponytail clears both shoulders, and the planted hand stays outside the silk',()=>{
  const dress=createDress()
  for(const fit of [{},{tailLength:1.35,tailVolume:1.2,hips:28.8,waist:22}]){
    dress.refit(fit)
    const turns=[]
    for(const t of [3.4,0,8,3.4]){
      dress.update(t,0)
      dress.scene.updateMatrixWorld(true)
      for(const figure of dress.scene.children){
        const skin=figure.children.find(o=>o.userData.wash==='skin')
        const silk=figure.children.find(o=>o.userData.wash==='silk')
        const tail=figure.getObjectByName('tail')
        if(t===3.4){
          turns.push(tail.quaternion.toArray())
          if(turns.length>2)continue
        }
        const upper=triangles(skin,(p,i,g)=>i>=g.headCount&&i<g.surfaceCounts[0]&&p.getY(i)>99)
        const cloth=triangles(silk,(p,i)=>p.getY(i)>80)
        const fall=tail.children.flatMap(m=>triangles(m,(p,i)=>p.getY(i)<-6))
        checkClear(fall,upper.concat(cloth),figure.name+' hair crosses a shoulder')
        if(figure===dress.scene.children[0]&&t===0){
          const hand=triangles(skin,(p,i,g)=>i<g.surfaceCounts[0]&&p.getX(i)<-6&&p.getY(i)<99)
          checkClear(hand,cloth,'hand crosses the hip')
        }
      }
    }
    assert.deepEqual(turns.slice(0,2),turns.slice(2),'seeking changes the swing')
  }
})
