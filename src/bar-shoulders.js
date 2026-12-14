import * as T from 'three'
import { trunkFrame } from './bar-anatomy.js'
import { V } from './boss-tools.js'

// Cut matching oval openings in the upper torso chart. A full collar of
// quads connects each cut to its arm. Both ends share the exact vertex
// positions, skin weights and normals of the corresponding boundary.
const radius=14
const apertures={Left:[84,37],Right:[28,37]}
export const circumference=8*radius
export function torsoSkin(w,local,shell,material){
  const n=112,m=64,idx=[],vertices=[],points=[]
  const address=(i,j)=>i+j*(n+1)
  // The first twenty stations are made by the fitted neck panel.
  for(let j=20;j<=m;j++)for(let i=0;i<=n;i++){
    let x=i,y=j,inside=false
    for(const [cx,cy] of Object.values(apertures)){
      const u=(i-cx)/radius,v=(j-cy)/radius
      const r=Math.max(Math.abs(u),Math.abs(v))
      if(r<1){inside=true;break}
      const round=.86*(1-T.MathUtils.smoothstep(r,1,1.38))*(1-r/Math.hypot(u,v))
      x-=round*radius*u
      y-=round*radius*v
    }
    if(inside)continue
    const k=address(i,j)
    points[k]=vertices.length/3
    vertices.push(...local(shell(x/n,y/m)))
    if(i&&j){
      const a=points[k-n-2],b=points[k-n-1],c=points[k-1],d=points[k]
      if([a,b,c,d].every(x=>x!==undefined))idx.push(a,c,b,c,d,b)
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  w.cut(material,g)
  const perimeters={}
  for(const [name,[x,y]] of Object.entries(apertures)){
    perimeters[name]=Array.from({length:circumference},(_,i)=>{
      const t=i/radius+(name==='Left'?0:2)
      const arc=f=>Math.round(radius*T.MathUtils.clamp((Math.abs((f+8)%8-4)-2),-1,1))
      return points[address(x-arc(t),y-arc(t-2))]
    })
  }
  return {g,perimeters}
}

// Fit one shoulder cap to either side. To avoid a twist at the armhole,
// parallel-transport the perimeter normal into the humerus frame and
// choose the closest cyclic correspondence of the two rings.
function deltoid(chest,sleeve,perimeter,rows,{shoulder,upper}){
  const n=perimeter.length,{smoothstep}=T.MathUtils
  const from=perimeter.map(i=>V().fromBufferAttribute(chest.position,i))
  const to=perimeter.map((_,i)=>V().fromBufferAttribute(sleeve.position,i))
  const mean=ring=>ring.reduce((p,q)=>p.add(q),V()).multiplyScalar(1/n)
  const start=mean(from),end=mean(to)
  const normal=from.reduce((p,q,i)=>p.add(q.clone().cross(from[(i+1)%n])),V()).normalize()
  const axis=normal.clone().cross(upper).normalize()
  const outer=axis.clone().cross(normal)
  const inner=axis.clone().cross(upper)
  const bisector=inner.clone().add(outer).normalize()
  const directions=(ring,c,d)=>ring.map(p=>{
    const v=p.clone().sub(c)
    return new T.Vector2(v.dot(d),v.dot(axis)).normalize()
  })
  const a=directions(from,start,outer),b=directions(to,end,inner)
  let best=-Infinity,phase=0
  for(let i=0;i<n;i++){
    const score=b.reduce((sum,v,j)=>sum+v.dot(a[(j+i)%n]),0)
    if(score>best){best=score;phase=i}
  }
  const edge=perimeter.map((_,i)=>perimeter[(i+phase)%n])
  // The humeral head lies in front of the clavicle in this folded pose.
  // Let it lead the back plane into the arm instead of putting the ball
  // directly at the end of the clavicle. Lift the scapular attachments
  // progressively from the lower axilla to the crest.
  const {right,front,center}=trunkFrame(479)
  const sign=Math.sign(shoulder.clone().sub(center).dot(right))
  const acromion=shoulder.clone().addScaledVector(front,24).addScaledVector(right,-sign*11)
  const grid=Array.from({length:rows+1},(_,j)=>{
    const t=j/rows,arc=Math.sin(Math.PI*t)
    return Array.from({length:n},(_,i)=>{
      const p=from[(i+phase)%n],q=to[i]
      const {x,y}=b[i]
      const cap=acromion.clone().addScaledVector(bisector,49*x).addScaledVector(axis,48*y)
      const weight=.93*(1-smoothstep(x,-.33,.46))
      const mid=p.clone().lerp(q,.5)
      const delta=cap.sub(mid)
      return p.clone().lerp(q,t).addScaledVector(delta,weight*arc)
    })
  })
  // Relax the transverse spacing, keeping the two open rings fixed.
  const next=Array.from({length:n*rows},()=>V())
  function relax(){
    for(let j=1;j<rows;j++)for(let i=0;i<n;i++){
      next[j*n+i].addVectors(grid[j][(i+n-1)%n],grid[j][(i+1)%n]).multiplyScalar(.34)
        .addScaledVector(grid[j-1][i],.16).addScaledVector(grid[j+1][i],.16)
    }
    for(let j=1;j<rows;j++)for(let i=0;i<n;i++)grid[j][i].lerp(next[j*n+i],.78)
  }
  for(let i=0;i<n;i++){
    const x=b[i].x,y=b[i].y*sign
    const weight=smoothstep(x-.11*y,-.28,.76)
    const axilla=right.clone().multiplyScalar(sign*(12-3*y)).addScaledVector(front,3.2-16*y)
    axilla.y+=7
    for(let j=1;j<rows;j++){
      const p=grid[j][i],arc=Math.sin(Math.PI*j/rows)
      const upper=smoothstep(p.y-shoulder.y,-15,42)
      const rear=smoothstep(acromion.clone().sub(p).dot(front),4,61)
      p.addScaledVector(axilla,weight*arc)
      p.y+=upper*arc*(6+4*rear)
      p.addScaledVector(front,arc*rear*(8-13*upper))
    }
  }
  for(let k=0;k<80;k++)relax()
  return {grid,edge}
}

export function joinShoulder(w,body,arm,side,chart){
  const n=circumference,rows=32
  const chest=body.g.attributes,sleeve=arm.attributes
  const {grid,edge}=deltoid(chest,sleeve,body.perimeters[side].slice().reverse(),rows,chart)
  const origin=w.joints.Chest.getWorldPosition(V())
  w.bind('Chest')
  const g=w.mesh(body.skin,n,rows,(u,v,i,j)=>grid[j][i%n].clone().sub(origin))
  const {position,skinIndex,skinWeight,normal}=g.attributes
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
    const k=j*(n+1)+i,a=edge[i%n]
    const t=T.MathUtils.smoothstep(j/rows,.04,.88)
    skinIndex.setXYZW(k,chest.skinIndex.getX(a),chest.skinIndex.getY(a),sleeve.skinIndex.getX(i),0)
    // Decay the pull of a head turn before it reaches the axillary
    // fold, even where that side of the shoulder cap is foreshortened.
    const spread=grid[j][i%n].distanceTo(grid[0][i%n])
    const throat=(1-t)*chest.skinWeight.getY(a)*(1-T.MathUtils.smoothstep(spread,0,66))
    skinWeight.setXYZW(k,1-t-throat,throat,t,0)
    if(j>0&&j<rows)continue
    const match=j===0?chest:sleeve,other=j===0?a:i
    // Use the same float on both sides of the boundary, including after
    // resampling shoulder motion on a different exposure from the hand.
    const x=V().fromBufferAttribute(match.position,other)
    position.setXYZ(k,...x)
    const m=V().fromBufferAttribute(match.normal,other)
    const v=V().fromBufferAttribute(normal,k)
    v.addScaledVector(m,v.dot(m)<0?-1:1).normalize()
    normal.setXYZ(k,...v)
    match.normal.setXYZ(other,...v)
  }
  body.tint?.(g,side)
}
