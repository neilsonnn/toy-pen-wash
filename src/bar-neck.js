import * as T from 'three'
import { V } from './boss-tools.js'
import { barCranium } from './bar-face.js'
import { headQ } from './bar-rig.js'

// Remove the inferior part of the cranium where it meets the neck. Cut
// whole quads in pairs across the midsagittal plane. The front section,
// jaw and all the facial landmarks retain their original coordinates.
function aperture(head,origin){
  const w=head.userData.panelWidth,n=w-1
  const {position}=head.attributes
  const p=i=>V().fromBufferAttribute(position,i).sub(origin)
  const index=[],rim=new Map(),used=new Set()
  const edge=(a,b)=>{
    const key=Math.min(a,b)*position.count+Math.max(a,b)
    if(!rim.delete(key))rim.set(key,[a,b])
  }
  for(let i=0;i<position.count-w;i++){
    if(i%w===n)continue
    const a=i,b=i+1,c=i+w,d=c+1
    const center=i%w>=.75*n?p(a).add(p(b)).add(p(c)).add(p(d)).multiplyScalar(.25):null
    if(center&&center.y<-25&&(center.x/53)**2+((center.z+15)/66)**2<1){
      edge(a,c);edge(c,d);edge(d,b);edge(b,a)
    }else{
      index.push(a,b,c,c,b,d)
      used.add(a).add(b).add(c).add(d)
    }
  }
  // At each corner turn the diagonal outward. The face of the quad
  // would otherwise fold over when the stepped rim is smoothed.
  const links=new Map(rim.values())
  for(let k=0;k<index.length;k+=6){
    const a=index[k],b=index[k+1],c=index[k+2],d=index[k+5]
    if(links.has(b)&&links.has(c)&&(links.has(a)||links.has(d))){
      index[k+2]=d
      index[k+3]=a
      index[k+4]=d
      index[k+5]=c
    }
  }
  // Walk the rim from the nape, then relax each side equally.
  const top=Math.floor(Math.max(...links.keys())/w)
  const nape=[...links.keys()].filter(i=>Math.floor(i/w)===top)
  const first=Math.floor((Math.min(...nape)+Math.max(...nape))*.5)
  const edgeIds=[]
  for(let i=first;edgeIds.length<links.size;i=links.get(i))edgeIds.push(i)
  const m=edgeIds.length
  const chart=[]
  for(let y=0;y<=top+9;y++)for(let x=n*.75;x<=n;x++)chart[y*w+x]=new T.Vector2(x,y)
  for(let j=0;j<17;j++){
    const ring=edgeIds.map((id,i)=>chart[id].clone().multiplyScalar(.6)
      .addScaledVector(chart[edgeIds[(i+m-1)%m]],.2)
      .addScaledVector(chart[edgeIds[(i+1)%m]],.2))
    for(const [i,k] of edgeIds.entries())chart[k]=ring[i]
  }
  // Carry the small changes in spacing into neighbouring rows. A
  // one-dimensional relaxation would invert the thin triangles just
  // outside the attachment. Re-evaluate on the same skull meridians.
  const active=[...used].filter(i=>i%w>n*.75&&i%w<n&&i>=w&&i<w*(top+9)&&!links.has(i))
  for(let pass=0;pass<18;pass++){
    const next=active.map(i=>chart[i-1].clone().add(chart[i+1]).add(chart[i-w]).add(chart[i+w]).multiplyScalar(.25))
    for(const [j,i] of active.entries())chart[i]=next[j]
  }
  const rows=position.count/w-1
  for(const i of [...active,...edgeIds]){
    const v=chart[i]
    const point=V(...barCranium(v.x/n,v.y/rows))
    position.setXYZ(i,...point.add(origin))
  }

  // Compact the symmetric cut, preserving the attribute order and all
  // skin/mask channels. The new boundary isn't a rectangular UV grid.
  const remap=new Map()
  for(let i=0;i<position.count;i++)if(used.has(i))remap.set(i,remap.size)
  for(const [name,attribute] of Object.entries(head.attributes)){
    const a=new T.BufferAttribute(new attribute.array.constructor(remap.size*attribute.itemSize),attribute.itemSize)
    for(const [old,i] of remap)a.copyAt(i,attribute,old)
    head.setAttribute(name,a)
  }
  head.setIndex(index.map(i=>remap.get(i)))
  delete head.userData.panelWidth
  head.computeVertexNormals()
  return edgeIds.map(i=>remap.get(i))
}

function smoothDirections(ring,passes){
  const n=ring.length
  for(let k=0;k<passes;k++){
    ring=ring.map((p,i)=>p.clone().multiplyScalar(2).add(ring[(i+1)%n]).add(ring[(i+n-1)%n]).normalize())
  }
  return ring
}

// Join the skull to the first full ring of the throat. The upper border
// follows the chin pivot exactly while the lower edge moves with the
// clavicles. All pressure between the two travels through the neck bones.
export function joinNeck(w,head,body,n,material,shade){
  const origin=w.joints.Head.getWorldPosition(V())
  const ids=aperture(head,origin),m=ids.length
  const skull=head.attributes,neck=body.attributes
  const upper=ids.map(i=>V().fromBufferAttribute(skull.position,i).sub(origin).applyQuaternion(headQ))
  const lower=Array.from({length:n},(_,i)=>V().fromBufferAttribute(neck.position,i).sub(origin))
  const arc=[0]
  for(let i=0;i<m;i++)arc.push(arc[i]+upper[i].distanceTo(upper[(i+1)%m]))
  for(let i=0;i<=m;i++)arc[i]/=arc[m]
  const normals=smoothDirections(ids.map(i=>V().fromBufferAttribute(skull.normal,i).applyQuaternion(headQ)),6)
  const center=upper.reduce((p,v)=>p.add(v),V()).divideScalar(m)
  const sample=(values,s)=>{
    const i=arc.findIndex(v=>v>s)-1
    return values[i].clone().lerp(values[(i+1)%m],(s-arc[i])/(arc[i+1]-arc[i]))
  }
  // Hermite tangents turn inward under the jaw, then follow the
  // ascending muscle into the neck without a shelf or a pinched seam.
  const descent=smoothDirections(lower.map((p,i)=>V().fromBufferAttribute(neck.position,i+n+1).sub(origin).sub(p).normalize()),7)
  const rows=22,points=upper.flatMap(p=>p.toArray()),index=[]
  const at=(i,j)=>m+(j-1)*n+i%n
  for(let i=0;i<n;i++){
    const start=sample(upper,i/n),outward=sample(normals,i/n).normalize()
    const direction=lower[i].clone().sub(start),length=direction.length()
    const inward=center.clone().sub(start).projectOnPlane(outward).setLength(.92*length)
    const down=descent[i].clone().setLength(length)
    const change0=inward.sub(direction).multiplyScalar(.87)
    const change1=down.sub(direction).multiplyScalar(.86)
    for(let j=1;j<=rows;j++){
      const t=j/rows
      start.clone().lerp(lower[i],t).addScaledVector(change0,t*(1-t)**2).addScaledVector(change1,-t*t*(1-t)).toArray(points,3*at(i,j))
      if(j===1)continue
      const a=at(i,j-1),b=at(i+1,j-1),c=at(i,j),d=at(i+1,j)
      index.push(a,c,b,c,d,b)
    }
  }
  // Stitch unlike ring counts without a T-junction at the occiput.
  for(let i=0,j=0;i<m||j<n;){
    const a=i%m,b=at(j,1)
    if(i<m&&(j===n||arc[i]+arc[i+1]<(2*j+1)/n)){i++;index.push(a,b,i%m)}
    else{j++;index.push(a,b,at(j,1))}
  }
  const band=new T.BufferGeometry()
  band.setIndex(index)
  band.setAttribute('position',new T.Float32BufferAttribute(points,3))
  w.bind('Chin support')
  band.translate(...origin.clone().sub(w.joints['Chin support'].getWorldPosition(V())))
  w.cut(material,band)
  shade(band)
  const {position,skinIndex,skinWeight,normal}=band.attributes
  const pivot=w.joints['Chin support'].userData.id
  for(let j=1;j<=rows;j++){
    const u=j/rows,t=u*(.45+.55*u)
    for(let i=0;i<n;i++){
      const k=at(i,j),chest=t*neck.skinWeight.getX(i)
      if(j===rows)position.setXYZ(k,...V().fromBufferAttribute(neck.position,i))
      skinIndex.setXY(k,pivot,neck.skinIndex.getX(i))
      skinWeight.setXY(k,1-chest,chest)
    }
  }
  band.computeVertexNormals()
  const unpose=headQ.clone().invert()
  function seam(k,match,i){
    const v=V().fromBufferAttribute(normal,k)
    const other=V().fromBufferAttribute(match.normal,i)
    if(match===skull)other.applyQuaternion(headQ)
    v.add(other).normalize()
    normal.setXYZ(k,...v)
    if(match===skull)v.applyQuaternion(unpose)
    match.normal.setXYZ(i,...v)
  }
  // Match the actual neutral coordinates too. The roughness pass
  // perturbs bind positions before they are transformed by the joints.
  for(let k=0;k<m;k++){
    const id=ids[k]
    seam(k,skull,id)
    position.setXYZ(k,...V().fromBufferAttribute(skull.position,id))
    normal.setXYZ(k,...V().fromBufferAttribute(skull.normal,id))
    skinIndex.setX(k,w.joints.Head.userData.id)
  }
  for(let i=0;i<n;i++)seam(at(i,rows),neck,i)
  neck.normal.setXYZ(n,...V().fromBufferAttribute(neck.normal,0))
}
