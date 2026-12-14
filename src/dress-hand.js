import { MathUtils } from 'three'
import { point as V,profile,bindStroke } from './humanoid.js'
import { ink,paint } from './paint.js'

const {sin,cos,abs,PI}=Math
const {lerp,smoothstep}=MathUtils
const tau=2*PI
export const digit=['Index','Middle','Ring','Little','Thumb']
export const tip=[7.841,8.174,7.32,5.704,5.73]
const radius=[.761,.773,.716,.636,.915]
const x=[2.146,.603,-.894,-2.394,2.245]
const depth=[7.081,7.104,6.151,4.973,3.135]
const z=[-.076,.066,.024,-.147,-.438]
const thumbSpread=.807,thumbFold=.347

export function addHand(bone,wrist,s){
  for(const [i,name] of digit.entries()){
    const finger=bone('f'+name+s,wrist,-s*x[i],-depth[i],z[i])
    if(i===4)finger.rotation.set(thumbFold,0,-s*thumbSpread,'ZXY')
    bone('tip'+name+s,finger,0,-tip[i]*.5,0)
  }
}

// The hand is a continuation of the arm, from the wrist ring to the
// fingertip poles. Its dorsal and palmar arcs divide into four smaller
// rings that share their interdigital webs. A fifth branches from the palm.
export function makeHand({s,origin,wrist,join,arm,bind,joint,patch,stroke,lightLine,chalk}){
  const direct=name=>joint(name+s)()[0]
  const metacarpal=direct('wrist')
  const roots=digit.map(name=>direct('f'+name))
  const ends=digit.map(name=>direct('tip'+name))
  const at=(u,d,w)=>V(origin-s*u,wrist-d,w)
  const local=p=>-s*(p.x-origin)
  const bone=p=>p.hand??bind(p)
  const weight=(p,i,t,other=i,f=0)=>{
    p.hand=[[metacarpal,roots[i],roots[other],0],[1-t,t*(1-f),t*f,0]]
    return p
  }
  const knuckle=[-3.136,-1.654,-.151,1.377,2.933]
  // Webbing sits slightly farther down the palm than the knuckles. Equal
  // weights on the common edge keep each web intact when the fingers fan.
  const web=(b,t)=>{
    const i=Math.max(0,3-b),j=Math.min(3,4-b)
    const side=b===4?1:b===0?-1:0
    const round=sin(PI*t)
    const d=.5*(depth[i]+depth[j])+.332+.23*t+(.333-.21*abs(side))*round
    const w=.5*(z[i]+z[j])+lerp(.618,-.673,t)
    return weight(at(knuckle[b]+side*.198*round,d,w),i,.264+.137*round,j,.5)
  }
  const start=(i,j)=>{
    const b=3-i
    if(j>=8&&j<=16)return web(b+1,(j-8)/8)
    if(j>=24)return web(b,(32-j)/8)
    const front=j<=8,t=front?j/8:(24-j)/8
    const a=web(b,front?0:1),c=web(b+1,front?0:1)
    const lobe=sin(PI*t)**1.4
    const p=a.lerp(c,t)
    p.y=lerp(p.y,wrist-depth[i]-(front?.144:.473),lobe)
    p.z=lerp(p.z,z[i]+(front?.982:-.951)*(i===3?.857:1),lobe)
    const next=MathUtils.clamp(i+(t>.5?-1:1),0,3)
    return weight(p,i,.264+.178*lobe,next,abs(t-.5))
  }
  // The circumference is the sum of eight arcs and the two outer sides.
  const endOfPalm=q=>{
    if(q<32)return start(3-Math.floor(q/8),q%8)
    if(q<40)return start(0,q-24)
    if(q<72)return start(Math.floor((q-40)/8),16+q%8)
    return start(3,q-48)
  }
  const palm=(q,t)=>{
    const a=(q-16)*tau/80
    const root=arm(-a,wrist)
    const end=endOfPalm(q)
    const f=1-t,u=sin(a),v=cos(a),d=wrist-end.y
    const first=at(2.254*u+.036,.312*d,1.495*v-.019)
    const second=at(lerp(3.453*u,local(end),.24),.797*d,1.112*v+.101+.255*end.z)
    const p=root.multiplyScalar(f**3).addScaledVector(first,3*t*f*f)
      .addScaledVector(second,3*t*t*f).addScaledVector(end,t**3)
    const thenar=sin(PI*t)**2*Math.exp(-(((q-44)/7.187)**2)-(((t-.441)/.251)**2))
    p.z-=.451*thenar
    p.x-=s*.311*thenar
    const heel=sin(PI*t)**1.2*Math.exp(-(((t-.671)/.34)**2)-4.5*(1+sin(a)))
    p.x+=s*.846*heel
    p.y+=.591*heel
    p.z+=.293*heel
    if(t>.623){
      const [ids,w]=end.hand
      const pull=smoothstep(t,.623,1)
      p.hand=[ids,[1-(w[1]+w[2])*pull,w[1]*pull,w[2]*pull,0]]
    }
    return p
  }
  // Open an oblique, oval thumb socket in the radial side of the palm.
  const socket=(a,r=1)=>[38-10*cos(a)*r,.485-.31*sin(a)*r]
  const band=(lo,hi,n)=>join(bone,80,n,(u,v)=>palm(s<0?80*u:80*(1-u),lerp(hi,lo,v)),true)
  band(0,.175,6)
  band(.795,1,9)
  for(const outside of [false,true]){
    join(bone,outside?42:38,16,(u,v)=>{
      const a=outside?PI*(1.5-v):PI*(v-.5)
      const [edge,t]=socket(a)
      const forward=outside?s>0:s<0
      return palm(lerp(outside?80:0,edge,forward?u:1-u),t)
    })
  }
  // A short fold can cross three joint fields. Carry the same interpolation
  // out to the nib instead of pinning the entire stroke to one finger.
  function mark(points,color,width){
    stroke(bindStroke(points,bone),color,points,width)
  }
  const polish=paint('#f59882',{region:'skin',shadow:'#ce6457',highlight:'#ffd4c0',spec:.075,glaze:true})
  const sienna=ink('#a2524b')
  const pen=ink('#37232d')
  const dorsalFold=([q,t])=>palm(q,t).add(V(-s*.045*sin((q-16)*tau/80),0,.067))
  mark([[12.6,.075],[17.9,.084],[21.5,.109]].map(dorsalFold),pen,.059)

  for(const [i,name] of digit.entries()){
    const thumb=i===4,l=tip[i],w=radius[i]
    const curve=profile([
      [0,1.02,.995,0],[.226,.921,.903,.02],[.391,.884,.8,.038],
      [.475,.953,.857,.027],[.537,.885,.785,.012],[.651,.779,.709,-.003],
      [.729,.826,.735,-.011],[.791,.779,.669,-.019],[.875,.737,.631,-.053],
      [.946,.613,.508,-.087],[.987,.301,.264,-.118],[1,0,0,-.145]
    ])
    const base=at(x[i],depth[i],z[i])
    const r=thumb?thumbSpread:0,k=thumb?thumbFold:0
    const axis=V(-s*sin(r)*cos(k),-cos(r)*cos(k),-sin(k))
    const transverse=V(-s*cos(r),sin(r),0)
    const dorsal=V(s*sin(r)*sin(k),cos(r)*sin(k),cos(k))
    const distance=p=>(p.x-base.x)*axis.x+(p.y-base.y)*axis.y+(p.z-base.z)*axis.z
    const finger=p=>{
      const t=distance(p)/l,flex=smoothstep(t,.361,.623),curl=smoothstep(t,.015,.273)
      return [[metacarpal,roots[i],ends[i],0],[1-curl,curl-flex,flex,0]]
    }
    const surface=(a,t,d=0)=>{
      const [width,h,offset]=curve(t)
      const flesh=[.001,.049,.081,.106,.016][i]*Math.exp(-(((t-.879)/.114)**2))
      const pad=(.043*sin(t*PI)+flesh)*Math.max(0,-cos(a))*(1-smoothstep(t,.928,1))
      const nail=smoothstep(t,.733,.897)*(1-smoothstep(t,.953,.991))
      const plane=lerp(cos(a),Math.min(.89,cos(a)),nail)
      const baseWidth=(i===3?.131:.056)*(1-smoothstep(t,.242,.685))
      // Keep the contact plane of the pad while rounding the sides of
      // each joint. Broader at the bend, flat where the nail ends.
      const breadth=thumb?0:(.123+.047*Math.exp(-(((t-.475)/.102)**2)))*smoothstep(t,.21,.46)
      return base.clone().addScaledVector(axis,t*l)
        .addScaledVector(transverse,(w*width*(1+breadth)+d+baseWidth)*sin(a)+.088*smoothstep(t,.77,1)*(i===0?-1:1))
        .addScaledVector(dorsal,offset+(w*h+pad+d+.67*baseWidth)*plane)
    }
    // Blend the root ring into the first phalanx before the first bend.
    const jointAt=thumb?.354:.221
    const ring=(a,j)=>{
      const p=thumb?palm(...socket(a)):start(i,j)
      const target=surface(a,jointAt)
      const guide=thumb?palm(...socket(a,.661)):p.clone().addScaledVector(axis,.497)
      const last=target.clone().addScaledVector(axis,thumb?-.515:-.398)
      return t=>{
        const f=1-t
        const v=p.clone().multiplyScalar(f**3).addScaledVector(guide,3*t*f*f)
          .addScaledVector(last,3*t*t*f).addScaledVector(target,t**3)
        if(t===0)return p
        const [ids,weights]=p.hand??[[metacarpal,roots[i],roots[i],0],[1,0,0,0]]
        const u=smoothstep(t,0,1),influence=smoothstep(jointAt,.015,.273)
        v.hand=[[metacarpal,roots[i],ids[1],ids[2]],
          [lerp(weights[0],1-influence,u),influence*u,weights[1]*(1-u),weights[2]*(1-u)]]
        return v
      }
    }
    const rings=Array.from({length:32},(_,j)=>ring((j-4)*tau/32,j))
    join(bone,32,10,(u,v)=>rings[(-s*Math.round(32*u)+32)%32](1-v),true)
    join(finger,32,31,(u,v)=>surface(tau*(-s*u-.125),lerp(1,jointAt,v)),true)
    if(i<4){
      const edge=(j,t)=>{
        const p=rings[(j+32)%32](t),a=(j-4)*tau/32
        p.x-=s*.064*sin(a)
        p.z+=.076*cos(a)
        return p
      }
      const path=i===3?[edge(31,.061),edge(30,.153),edge(29,.481)]:
        [dorsalFold([(3-i)*8+.53,.934]),edge(0,.012),edge(-1,.251),edge(-2,.534)]
      mark(path,pen,i===0?.114:.095)
    }
    // The lacquer sits over a flattened nail bed under a narrow cuticle.
    const nail=(a,r,d)=>surface(.779*sin(a)*r,1-(.992-.635*r*cos(a))/l,d)
    patch(finger,polish,24,6,(u,v)=>nail(tau*u,v,.034),true)
    stroke(finger,sienna,[nail(2.34,1,.055),nail(3.031,1,.057),nail(3.84,1,.053)],.027)
    stroke(finger,chalk,[nail(.6,.51,.061),nail(1.84,.56,.063)],.026)
    stroke(finger,lightLine,[surface(-.84,.489,.04),surface(-.39,.461,.046),surface(.153,.477,.05)],.037)
    if(name!=='Little')stroke(finger,sienna,[surface(.197,.742,.025),surface(.684,.768,.025)],.034)
  }
}
