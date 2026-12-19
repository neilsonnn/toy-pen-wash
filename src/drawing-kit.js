import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {paint,ink} from './paint.js'
import {batchSurfaces,markStroke} from './surfaces.js'

export {paint,ink}
export const pen=ink('#251f2a')
const material=m=>m?.isMaterial?m:paint(m)
function put(parent,obj,x,y,z){
  obj.position.set(x,y,z)
  if(parent.userData.compactStrokes)obj.userData.compactStrokes=true
  parent.add(obj)
  return obj
}
export const group=(parent,x=0,y=0,z=0)=>put(parent,new T.Group(),x,y,z)
function mesh(parent,mat,g,x=0,y=0,z=0){
  return put(parent,new T.Mesh(g,material(mat)),x,y,z)
}
export function surface(parent,mat,points,index){
  const g=new T.BufferGeometry()
  const positions=new Float32Array(points.length*3)
  for(let i=0;i<points.length;i++)points[i].toArray(positions,i*3)
  g.setAttribute('position',new T.BufferAttribute(positions,3))
  g.setIndex(index)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,mat)
  parent.add(mesh)
  return mesh
}

export function box(parent,mat,x,y,z,w,h,d,round=0){
  const g=round?new RoundedBoxGeometry(w,h,d,1,round):
    new T.BoxGeometry(w,h,d,Math.ceil(w/34),Math.ceil(h/34),Math.ceil(d/34))
  return mesh(parent,mat,g,x,y,z)
}
export function cyl(parent,mat,x,y,z,r,depth,segments=32,backRadius=r){
  const g=new T.CylinderGeometry(r,backRadius,depth,segments).rotateX(Math.PI/2)
  return mesh(parent,mat,g,x,y,z)
}
export function ring(parent,mat,x,y,z,r,tube,segments=40){
  return mesh(parent,mat,new T.TorusGeometry(r,tube,6,segments),x,y,z)
}

// Sweep angular leads, curled cords and finer nib marks along their actual
// paths. Parallel transport keeps the cross-section steady around bends.
function sweep(points,radius,smooth,mat,stroke,compact){
  // Preserve the authored bends. Use fewer intermediate rings and
  // fewer faces around each narrow stroke on touch-screen streets.
  let path=points.map(p=>p.isVector3?p.clone():new T.Vector3(...p))
  path=path.filter((p,i)=>!i||p.distanceToSquared(path[i-1])>1e-9)
  if(path.length<2)throw Error('A swept path needs two distinct points')
  if(smooth&&path.length>2){
    const curve=new T.CatmullRomCurve3(path)
    path=curve.getPoints(Math.max((compact?2:4)*path.length,Math.ceil(curve.getLength()/(compact?12:5))))
  }else if(stroke){
    const subdivided=[path[0]]
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],n=Math.ceil(a.distanceTo(b)/(compact?20:8))
      for(let k=1;k<=n;k++)subdivided.push(a.clone().lerp(b,k/n))
    }
    path=subdivided
  }
  const sides=compact ? (stroke?4:radius>1?6:4) : (stroke?5:radius>1?10:6)
  const v=[],indices=[],tangent=new T.Vector3(),across=new T.Vector3(),n=new T.Vector3(0,0,1)
  const normal=new T.Vector3(),previous=new T.Vector3()
  const rotation=new T.Quaternion()
  for(let i=0;i<path.length;i++){
    const p=path[i]
    tangent.subVectors(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]).normalize()
    if(!i&&Math.abs(n.dot(tangent))>.9)n.set(0,1,0)
    if(i)n.applyQuaternion(rotation.setFromUnitVectors(previous,tangent))
    across.crossVectors(n,tangent).normalize()
    n.crossVectors(tangent,across)
    previous.copy(tangent)
    const t=i/(path.length-1)
    const r=radius*(stroke&&path.length>2 ? .68+.33*Math.sin(t*Math.PI)+.07*Math.sin(13*t) : 1)
    for(let j=0;j<sides;j++){
      const a=j*2*Math.PI/sides
      normal.copy(n).multiplyScalar(Math.cos(a)).addScaledVector(across,Math.sin(a))
      v.push(p.x+r*normal.x,p.y+r*normal.y,p.z+r*normal.z)
      if(!i)continue
      const b=i*sides+j,c=i*sides+(j+1)%sides
      indices.push(b-sides,b,c,b-sides,c,c-sides)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return stroke?markStroke(g,mat,sides):g
}
export function wire(parent,mat,points,radius=.6,smooth=false){
  return mesh(parent,mat,sweep(points,radius,smooth,material(mat),false,parent.userData.compactStrokes))
}
export function line(parent,points,radius=.45,mat=pen,smooth=false){
  return mesh(parent,mat,sweep(points,radius,smooth,material(mat),true,parent.userData.compactStrokes))
}

// A partial stroke lifts away from the lip of a dial at both ends.
export function arc(parent,x,y,z,r,start,end,width=.54,mat=pen){
  const n=Math.max(4,Math.ceil(Math.abs(end-start)*Math.sqrt(r)*1.34))
  line(parent,Array.from({length:n+1},(_,i)=>{
    const a=start+(end-start)*i/n
    return [x+r*Math.cos(a),y+r*Math.sin(a),z]
  }),width,mat)
}

const steel=paint('#afa99c',{shadow:'#615c66',spec:.64})
export function screw(parent,x,y,z,r=2.4,angle=0){
  const head=cyl(parent,steel,x,y,z,r,.9,12,r*1.08)
  line(head,[[-r*.78,0,.5],[r*.78,0,.5]],Math.max(.27,r*.13))
  head.rotation.z=angle
  return head
}

// Single-line lettering laid out on a 4 by 6 signwriter's grid. Stroke
// weight has a lower limit for the smallest legends around the VU scales.
const glyph={
  A:'062046 1434',B:'06003041423202 3244453606',C:'4130100105163645',
  D:'06002041452606',E:'40000646 0333',F:'060040 0333',G:'41301001051636454323',
  H:'0006 4046 0343',I:'0040 2026 0646',J:'004045361605',K:'0006 400346',
  L:'000646',M:'0600234046',N:'06004640',O:'103041453616050110',P:'06003041423303',
  Q:'103041453616050110 2446',R:'06003041423303 2346',S:'413010010213334445361605',
  T:'0040 2026',U:'000516364540',V:'002640',W:'0006234640',X:'0046 0640',
  Y:'002340 2326',Z:'00400646','0':'103041453616050110 0531','1':'022026 0646',
  '2':'01103041420646','3':'001040234445361605','4':'3036 300444',
  '5':'40000232434445361605','6':'40300105163645443303','7':'004016',
  '8':'103041423313020110 1304051636454433','9':'0636454130100102133343',
  '+':'0343 2125','-':'0343','/':'0640','.':'2526',':':'2122 2425'
}
export function text(parent,str,x,y,z,height=4,mat=pen,align='center'){
  const label=group(parent,x,y,z)
  const chars=String(str).toUpperCase(),unit=height/6
  const origin=-(chars.length*6-2)*(align==='center'?.5:align==='right'?1:0)
  const width=Math.max(.22,height*.054)
  for(let i=0;i<chars.length;i++){
    const mark=glyph[chars[i]]
    if(!mark)continue
    for(const path of mark.split(' ')){
      const pts=[]
      for(let j=0;j<path.length;j+=2){
        pts.push([(origin+6*i+Number(path[j]))*unit,(3-Number(path[j+1]))*unit,0])
      }
      line(label,pts,width,mat)
    }
  }
  return label
}

// Retain a separate transform for each animated assembly and
// submit the static geometry and its fine strokes in one batch per pigment.
export function batchHardware(root){
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert(),local=new T.Matrix4()
  const batches=new Map(),parts=[],groups=[]
  function collect(o){
    if(o.userData.animated){
      if(!o.isMesh)batchHardware(o)
      return
    }
    if(o.isMesh){
      const g=o.geometry.clone()
      g.applyMatrix4(local.multiplyMatrices(inverse,o.matrixWorld))
      for(const key of Object.keys(g.attributes)){
        if(key!=='position'&&key!=='normal')g.deleteAttribute(key)
      }
      if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
      if(!batches.has(o.material))batches.set(o.material,[])
      batches.get(o.material).push(g)
      parts.push(o)
    }else groups.push(o)
    for(const child of o.children)collect(child)
  }
  for(const child of root.children)collect(child)
  // A static support may itself carry a pivot, for instance a pointer
  // mounted to the face of a tilted meter. Keep its transform in that case.
  for(const part of parts.reverse()){
    if(part.children.length){
      const holder=group(part.parent,...part.position)
      holder.quaternion.copy(part.quaternion)
      holder.scale.copy(part.scale)
      holder.add(...part.children)
    }
    part.removeFromParent()
  }
  for(const g of groups.reverse())if(!g.children.length)g.removeFromParent()
  for(const [mat,geometries] of batches){
    mesh(root,mat,batchSurfaces(geometries))
  }
}
