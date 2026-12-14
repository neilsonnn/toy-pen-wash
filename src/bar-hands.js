import * as T from 'three'
import { profile } from './humanoid.js'
import { V, mix, sat, bell, sin, cos, tau } from './boss-tools.js'
import { pt, skin, pen, soft, white } from './bar-rig.js'
import { markStroke } from './surfaces.js'
import { paint } from './paint.js'

const {smoothstep}=T.MathUtils
const nail=paint('#edb8ad',{region:'detail',shadow:'#d5978a',spec:.13})
const strip=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const world=(w,key)=>w.joints[key].getWorldPosition(V())
// A shallow impression in the fleshy pad underneath the jaw. Use an
// ellipsoid fitted to the actual chin in the rest pose and ease off into
// the surrounding skin so there is no sharp line at the contact patch.
export function chinSeat(p){
  const x=p.x-710,y=p.y-431,z=p.z-77
  const d=Math.hypot(x/37,y/38,z/54)
  if(d<1.14){
    const compression=d<.86?1-d:(1.14-d)**2/.56
    const k=.91*compression/d
    p.x+=x*k
    p.y+=y*k
    p.z+=z*k
  }
  return p
}

// Common neutral lengths (proximal, middle, distal) and pad radii for
// both hands. The thumb starts farther back, at its own saddle joint.
export const digitSize=[
  [29.2,18.3,16.1,7.48],[32.2,19.7,17.1,7.82],[29.6,18.2,16.1,7.26],
  [24.7,14.9,14.8,6.28],[23.5,22.4,19.6,9.11]
]
export const metacarpals=[67.6,65.6,64.6,63.8,45.6]

// The centre of a skin web and the pivot inside a knuckle are different
// landmarks, particularly in the fist. Fit the articulated chain to the
// sculpt, preserving both its neutral segment lengths and fingertip.
function fitJoints(k,wrist,path){
  const lengths=[metacarpals[k],...digitSize[k].slice(0,3)]
  const joints=[wrist.clone(),...path.map(p=>p.clone())]
  const project=(i,j,length)=>joints[i].sub(joints[j]).setLength(length).add(joints[j])
  for(let pass=0;pass<96;pass++){
    joints[4].copy(path[3])
    for(let i=3;i>=0;i--)project(i,i+1,lengths[i])
    joints[0].copy(wrist)
    for(let i=0;i<=3;i++)project(i+1,i,lengths[i])
    if(joints[4].distanceToSquared(path[3])<1e-12)break
  }
  return joints.slice(1)
}

const pads=profile([[0,1.06],[.32,1.035],[.73,.932],[1,1.014],[1.37,.919],
  [1.77,.839],[2,.89],[2.32,.814],[2.6,.774],[2.74,.769]])

// Split the end of the metacarpal surface into four loops. Each pair of
// neighbours shares the same curved web. These are also the first rings
// of skin on the digits, keeping the palm smooth through a finger bend.
function roots(g,raised){
  const {position}=g.attributes
  const n=g.userData.panelWidth-1,h=position.count/(n+1)-1
  const at=(i,j=h)=>V().fromBufferAttribute(position,(n+i)%n+j*(n+1))
  const bridges=Array.from({length:5},(_,i)=>{
    const d=-n/4+i*n/8
    const a=at(d),b=at(n/2-d)
    if(!i||i===4)return [a]
    const axis=raised?V(-.08,1,.02):V(-.28,.02,-.96)
    return strip(8,t=>!t?a:t===1?b:a.clone().lerp(b,t).addScaledVector(axis,3.7*sin(Math.PI*t)))
  })
  const loops=[]
  for(let k=0;k<4;k++){
    const j=raised?k:3-k,s=-n/4+j*n/8
    const upper=strip(n/8,t=>at(s+t*n/8))
    const lower=strip(n/8,t=>at(n/2-s-(1-t)*n/8))
    loops.push([...upper.slice(0,-1),...bridges[j+1].slice(0,-1),
      ...lower.slice(0,-1),...bridges[j].slice(1).reverse()])
  }
  // Open a socket at the base of the thumb, on the radial edge of the
  // hand. Its winding follows the outward normal of this palm patch.
  const i0=raised?40:19,i1=raised?70:37,j0=h-(raised?13:16),j1=h-(raised?4:5)
  const idx=[],original=g.index.array
  for(let i=0;i<original.length;i+=3){
    const a=original[i],b=original[i+1],c=original[i+2]
    const x=Math.min(a%(n+1),b%(n+1),c%(n+1)),y=Math.floor(Math.min(a,b,c)/(n+1))
    if(x>=i0&&x<i1&&y>=j0&&y<j1)continue
    idx.push(a,b,c)
  }
  g.setIndex(idx)
  const thumb=[]
  for(let x=i0;x<i1;x++)thumb.push(at(x,j0))
  for(let y=j0;y<j1;y++)thumb.push(at(i1,y))
  for(let x=i1;x>i0;x--)thumb.push(at(x,j1))
  for(let y=j1;y>j0;y--)thumb.push(at(i0,y))
  loops.push(thumb)
  return loops
}

function pose(k,raised,base){
  const [a,b,c]=digitSize[k]
  const lengths=[a,b,c]
  const thumb=k===4
  let directions
  if(raised){
    // Seen from the little-finger side, a loose fist wraps the index
    // inward, then opposes the thumb across the tips.
    directions=thumb?[V(.152,.971,.716),V(-.93,.46,.517),V(-.96,.083,.454)]:
      [V([.91,.824,.799,.704][k],1,(k-1.5)*.018),V(.704,-.679-.042*k,(k-1.5)*.024),V(-.057-.03*k,-.985,(k-1.5)*.022)]
  }else{
    const spread=thumb?[1.04,.68,.31]:Array(3).fill([-.145,-.26,-.37,-.547][k])
    const heading=spread.map(drift=>V(drift,0,-1).normalize())
    const pitch=thumb?[.25,.37,.21]:[.17,.56,.15]
    // Match fingertip height to the inclined counter without changing
    // the lengths of the phalanges, even for the shorter little finger.
    let lo=-.15,hi=.62
    for(let j=0;j<16;j++){
      const offset=(lo+hi)*.5
      const tip=base.clone()
      directions=pitch.map((p,i)=>{
        const d=heading[i].clone().multiplyScalar(cos(p+offset)).setY(-sin(p+offset))
        tip.addScaledVector(d,lengths[i])
        return d
      })
      if(tip.y>pt(728,665.7,tip.z).y)lo=offset
      else hi=offset
    }
  }
  const path=[base]
  for(let i=0;i<3;i++)path.push(path[i].clone().addScaledVector(directions[i].normalize(),lengths[i]))
  return {path,directions,lengths}
}

// Replace the corner of each phalanx pair by a tangent circular fillet.
// The outer edge rolls over its knuckle and the flexor pad compresses.
function trace(k,raised,base){
  const {path,directions,lengths}=pose(k,raised,base)
  const thumb=k===4,radius=digitSize[k][3]
  const span=raised?(thumb?V(-.18,.98,-.2):V(.06,0,1)):
    (thumb?V(.78,.09,.62):V(.96,.057,-.25))
  const hinges=[1,2].map(j=>{
    const a=directions[j-1],b=directions[j],angle=a.angleTo(b)
    const reach=Math.min(.442*Math.min(lengths[j-1],lengths[j]),radius*1.41*Math.tan(angle/2))
    const r=reach/Math.max(.0001,Math.tan(angle*.5))
    const axis=a.clone().cross(b).normalize()
    const radial=axis.clone().cross(a)
    const origin=path[j].clone().addScaledVector(a,-reach).addScaledVector(radial,r)
    return {a,angle,reach,r,axis,radial,origin,j}
  })
  function frame(t){
    const i=Math.min(2,Math.floor(t))
    const distance=lengths[i]*(t-i)
    let tangent=directions[i],center=path[i].clone().addScaledVector(tangent,distance)
    let clamp=0,inward=V()
    for(const h of hinges){
      const d=distance-(h.j===i?0:lengths[i])
      if(h.j!==i&&h.j!==i+1)continue
      const v=sat(.5+.5*d/h.reach)
      const inside=h.radial.clone().applyAxisAngle(h.axis,h.angle*v)
      const depth=Math.max(0,radius-h.r*.709)*(1-smoothstep(Math.abs(d),h.reach*.73,h.reach+4))
      if(depth>clamp){clamp=depth;inward=inside}
      if(Math.abs(d)>h.reach)continue
      tangent=h.a.clone().applyAxisAngle(h.axis,h.angle*v)
      center=h.origin.clone().addScaledVector(inside,-h.r)
    }
    const dorsal=span.clone().cross(tangent).normalize()
    if(raised&&thumb)dorsal.applyAxisAngle(tangent,-1.61*smoothstep(t,.9,2.2))
    const across=tangent.clone().cross(dorsal)
    const taper=t<2.62?1:Math.sqrt(Math.max(0,1-((t-2.62)/.38)**2))
    const r=radius*pads(t)[0]*taper
    return {center,dorsal,across,r,clamp,inward}
  }
  return {path,frame}
}

// The starting angle is derived from the actual loop, so the ring on
// the back of a knuckle stays continuous with the back of the hand.
function digit(w,side,k,ring,weights){
  const raised=side==='Right',thumb=k===4,n=ring.length
  const origin=ring.reduce((p,v)=>p.add(v),V()).multiplyScalar(1/n)
  const {path,frame}=trace(k,raised,origin)
  const hand=side+' hand',base=side+' finger '+k,middle=side+' middle '+k,tip=side+' tip '+k
  const wrist=world(w,hand)
  const [knuckle,first,last]=fitJoints(k,wrist,path)
  w.joints[base].position.copy(knuckle).sub(wrist)
  w.joint(middle,base,...first.clone().sub(knuckle))
  w.joint(tip,middle,...last.clone().sub(first))
  const chain=[[hand],[base,0,.34],[middle,.68,1.3],[tip,1.67,2.29]]
  const {dorsal,across}=frame(0)
  const rotate=ring.reduce((v,p,i)=>{
    const u=p.clone().sub(origin),angle=Math.atan2(u.dot(across),u.dot(dorsal))-tau*i/n
    return v.add(new T.Vector2(cos(angle),sin(angle)))
  },new T.Vector2())
  const phase=Math.atan2(rotate.y,rotate.x)
  function at(t,a,lift=0,source=null){
    const {center,dorsal,across,r,clamp,inward}=frame(t)
    const h=cos(a),f=sin(a)
    const flat=1-.113*bell(t-2.55,.41)*Math.max(h,0)**4
    const q=dorsal.multiplyScalar(h*(r*flat*(1+.082*f*f)+lift))
      .addScaledVector(across,f*(r*(1+.085*h*h)+lift))
    const contact=Math.max(0,q.dot(inward)/Math.max(.1,r))
    q.addScaledVector(inward,-clamp*contact**2).add(center)
    if(raised)chinSeat(q)
    else q.y=Math.max(q.y,pt(728,669.48,q.z).y)
    // Roll the thumb out of its socket on the tangent of the first
    // fold. A straight loft pinches on the inside of the closed fist.
    if(source&&thumb){
      const reach=raised?.89:.86
      const v=sat(t/reach)
      if(v===1)return q
      const end=at(reach,a,lift)
      q.copy(source).lerp(end,v)
      if(raised){
        const axis=end.clone().sub(source)
        const tangent=at(reach+.04,a,lift).sub(end).multiplyScalar(reach/.04)
        tangent.clampLength(0,axis.length())
        q.addScaledVector(tangent.sub(axis),-.9*v*v*(1-v))
      }
    }else if(source&&t<.63){
      const progress=smoothstep(t,0,.48)
      q.lerp(source.clone().add(center).sub(origin),1-progress)
    }
    return q
  }
  const stations=[]
  w.bind(base)
  const g=w.mesh(skin,n,54,(u,v,i)=>{
    const t=v*3
    stations.push(t)
    return at(t,tau*u+phase,0,ring[i%n]).sub(knuckle)
  })
  weights(w,g,stations,chain)
  for(let i=0;i<=n;i++)g.attributes.position.setXYZ(i,...ring[i%n])
  // The little-finger side carries the pressure of the folded gesture.
  // Let the line lift as the knuckles turn and their other planes appear.
  function accent(points,r){
    const curve=new T.CatmullRomCurve3(points.map(([t,a])=>V(t,a,0)))
    const stations=[],surfaceNormals=[]
    const path=strip((points.length-1)*6,v=>{
      const {x:t,y:a}=curve.getPoint(v),p=at(t,a,.49)
      surfaceNormals.push(p.clone().sub(at(t,a)).normalize())
      for(let i=0;i<7;i++)stations.push(t)
      return p.sub(knuckle)
    })
    const ink=w.sweep(pen,path,[.06,.71*r,.94*r,.87*r,.63*r,.08],6,1)
    weights(w,ink,stations,chain)
    markStroke(ink,pen,6,{seam:true,surfaceNormals})
  }
  if(raised&&!thumb){
    accent([[.7,.13],[1,.205],[1.34,.173],[1.77,.144],[2.34,.202]],k===3?.98:.84)
    if(k===3)accent([[.71,2.88],[1.07,2.84],[1.3,2.94],[1.62,2.97]],.89)
  }
  function stroke(key,points,r=.71,m=pen){
    const curve=new T.CatmullRomCurve3(points.map(([t,a])=>V(t,a,0)))
    const p=world(w,key)
    w.bind(key)
    w.line(strip((points.length-1)*5,v=>{
      const {x,y}=curve.getPoint(v)
      return at(x,y,.31).sub(p)
    }),r,m,1)
  }
  stroke(middle,[[.9,2.62],[.93,3.12],[.9,3.71]],.54,soft)
  stroke(tip,[[1.97,2.56],[1.91,3.19],[1.95,3.72]],.52,soft)
  stroke(middle,[[1.02,-.54],[1.09,-.13],[1.11,.31]],.54,soft)
  stroke(tip,[[2.04,-.36],[2.1,.08],[2.04,.43]],.48,soft)
  w.bind(tip)
  function bed(u,v,l=.37){
    const f=2*u-1
    const t=mix(2.253+.049*f*f+.084*f**6,2.82-.057*f*f-.041*f**6,v)
    return at(t,f*(.554+.058*sin(Math.PI*v)+.017*v),l).sub(last)
  }
  w.mesh(nail,10,9,(u,v)=>bed(u,v))
  w.line(strip(10,t=>bed(t,0,.61)),.44,soft,1)
  w.line(strip(7,t=>bed(0,t,.61)),.36,soft,1)
  w.line(strip(7,t=>bed(1,t,.61)),.4,soft,1)
  w.line(strip(8,t=>bed(t,.98,.64)),.4,white,1)
  return g
}

// Smooth the joins as a single surface, including all shared vertices on
// the webs and thumb socket. Stop before the first interphalangeal fold
// so that changing the knuckle pose does not change the ink or nail beds.
function joinSkin(parts,contact){
  const nodes=new Map()
  for(const [id,g] of parts.entries()){
    const {position}=g.attributes,n=g.userData.panelWidth
    const map=[]
    const first=id?0:n*80,last=id?n*13:position.count
    for(let i=first;i<last;i++){
      const row=Math.floor(i/n)
      const weight=id?1-smoothstep(row,2,11):smoothstep(row,81,94)
      const point=V().fromBufferAttribute(position,i)
      const key=point.toArray().map(x=>Math.round(x*1000)).join('/')
      if(!nodes.has(key))nodes.set(key,{point,next:V(),refs:[],links:new Set(),weight})
      const v=nodes.get(key)
      v.refs.push([g,i])
      map[i]=v
    }
    const index=g.index.array
    for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
      const a=map[index[i+j]],b=map[index[i+(j+1)%3]]
      if(a&&b&&a!==b){a.links.add(b);b.links.add(a)}
    }
  }
  for(let k=0;k<14;k++){
    for(const v of nodes.values()){
      if(!v.weight||!v.links.size)continue
      v.next.set(0,0,0)
      for(const b of v.links)v.next.add(b.point)
      v.next.multiplyScalar(1/v.links.size)
    }
    for(const v of nodes.values())if(v.weight&&v.links.size)v.point.lerp(v.next,.475*v.weight)
  }
  for(const v of nodes.values()){
    // The floor of the jaw rests on the thenar pad, a few millimetres
    // above the heel of the hand. Gently flatten only this contact zone.
    const d=contact?v.point.distanceTo(contact.p):Infinity
    if(d<26)v.point.addScaledVector(contact.normal,.12*bell(d,11))
    for(const [g,i] of v.refs){
      g.attributes.position.setXYZ(i,...v.point)
      if(d>=26)continue
      const {skinWeight,skinIndex}=g.attributes,t=smoothstep(d,11,26)
      skinIndex.setZ(i,contact.id)
      skinWeight.setXYZ(i,skinWeight.getX(i)*t,skinWeight.getY(i)*t,1-t)
    }
  }
  for(const g of parts)g.computeVertexNormals()
  const normal=V()
  for(const v of nodes.values())if(v.refs.length>1){
    v.next.set(0,0,0)
    for(const [g,i] of v.refs)v.next.add(normal.fromBufferAttribute(g.attributes.normal,i))
    v.next.normalize()
    for(const [g,i] of v.refs)g.attributes.normal.setXYZ(i,...v.next)
  }
}

export function attachHand(w,side,palm,weights){
  const rings=roots(palm,side==='Right')
  const parts=[palm,...rings.map((ring,k)=>digit(w,side,k,ring,weights))]
  if(side==='Left')return joinSkin(parts)
  const support=w.joints['Chin support']
  joinSkin(parts,{id:support.userData.id,p:V(696.9,399.7,97.3),normal:V(-.66,-.62,.42).normalize()})
}
