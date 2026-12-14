import { stitch } from './dress-panels.js'
import {cranium,throat} from './dress-neck.js'
import { MathUtils } from 'three'
import { point as V } from './humanoid.js'

const {sin,cos,PI,abs,max}=Math
const {lerp,smoothstep}=MathUtils
const tau=2*PI
const axis=PI/2
const circumference=80
const start=127.5
const half=32

// Draw two openings through the skin of the upper torso. Each is a
// closed loop in angular / vertical coordinates. The loop is also the
// last ring of the arm. Its poles sit in the armpit and on the trapezius.
const height=q=>135.23+5.83*q
function rim(a){
  const q=sin(a),c=cos(a)
  const radius=.63+.152*smoothstep(c,-.31,.31)+.117*q
  return [axis-radius*c,height(q)]
}

// Arrays in a patch are populated before the skeleton is finalized.
// Hold the panel membership until both independent arms have been cut.
export function shoulderChart({patch,skin,body,axial,tint,backPoint,bind,skull}){
  // An abducted upper arm draws the axillary skin up and out from
  // the ribs. The influence fades inside the armhole toward the silk.
  const humerus=[bind('arm-1')()[0],bind('arm1')()[0]]
  const draw=p=>.512*smoothstep(abs(p.x),7.42,9.85)
    *(1-smoothstep(abs(p.z),.51,3.94))
    *smoothstep(p.y,124.38,129.46)*(1-smoothstep(p.y,129.54,134.86))
  const skinBind=p=>{
    const [ids,weights]=axial(p)
    const pull=draw(p)
    if(pull>0){
      for(let i=0;i<3;i++)weights[i]*=1-pull
      ids[3]=humerus[+(p.x>0)]
      weights[3]=pull
    }
    return [ids,weights]
  }
  let torso
  const members=new Set()
  function join(bind,nu,nv,at,wrap,colors){
    torso=patch(bind,skin,nu,nv,at,wrap,colors)
    members.add(torso.counts.length-1)
  }
  const band=(bottom,top,n)=>join(skinBind,4*half,n,
    (u,v)=>body(u*tau,lerp(bottom,top,v)),true,(p,u)=>tint(p,u*tau))
  const jaw=cranium(skull,join,bind('head'),4*half)
  const skullEnd=torso.pts.length/3
  band(backPoint-2,height(-1),82)
  const base=142.43
  band(height(1),base,9)
  const neck=throat({join,body,axial,tint,base,rim:jaw})
  // The first rows at either pole of each armhole are nearly horizontal.
  // Split those cells along the shorter diagonal. The fixed grid split
  // would twist very thin triangles through each other as the skin bends.
  const distance=(i,j)=>{
    const p=torso.pts
    return (p[i*3]-p[j*3])**2+(p[i*3+1]-p[j*3+1])**2+(p[i*3+2]-p[j*3+2])**2
  }
  for(const s of [-1,1])for(const back of [false,true]){
    const domain=(u,v)=>{
      const t=back?PI*(1.5-v):PI*(v-.5)
      const [edge,h]=rim(t)
      const direction=back?s<0:s>0
      return [s*lerp(back?PI:0,edge,direction?u:1-u),h]
    }
    const first=torso.index.length
    join(skinBind,half,circumference/2,(u,v)=>body(...domain(u,v)),false,
      (p,u,v)=>tint(p,domain(u,v)[0]))
    const ids=torso.index
    for(let i=first;i<ids.length;i+=6){
      const a=ids[i],b=ids[i+1],c=ids[i+2],d=ids[i+5]
      if(distance(a,c)<=distance(b,d))continue
      ids[i+2]=d
      ids[i+3]=b
    }
  }

  function arm({s,armSurface,armWash,bind,armJoint,recover,deltoid,m,wrist}){
    const x=m.shoulders*.5
    join(bind,circumference,104,(u,v)=>armSurface(s*tau*u,lerp(wrist,start,v)),true,
      (p,u)=>armWash(p,s*tau*u))

    // Each longitudinal curve passes through the upper arm, outside
    // deltoid and acromion before returning to the chest or scapula.
    // The underside doubles back under the arm to form the axillary fold.
    function section(a){
      const [angle,h]=rim(a)
      const q=sin(a), c=cos(a),top=max(0,q)**2,inside=max(0,-q)**2
      const end=body(s*angle,h)
      const forward=body(s*(angle+.033),h).sub(body(s*(angle-.033),h))
      const vertical=body(s*angle,h+.269).sub(body(s*angle,h-.269))
      const tangent=forward.multiplyScalar(c).addScaledVector(vertical,-q).normalize()
      const delta=(m.arm-1)*3.87
      const curved=(y,w,d,dx,dz)=>V(s*(x+dx+(w+delta)*q),y,dz+(d+delta)*c)
      const near=armSurface(a,start)
      const guide=armSurface(a,start-.45)
      const base=near.clone().sub(guide).normalize().multiplyScalar(3.11+2.49*top-1.92*inside).add(near)
      const room=.82*((m.rib-m.shoulders)*.5+1.6)+delta
      const cap=curved(134.46+3.173*q-1.246*inside,4.97,5.453,
        .41+1.22*top+(3.433+room)*inside,-.139)
      const crown=curved(136.071+4.862*q+1.169*top,4.203,6.274,
        -.58+.28*top+(2.69+room)*inside,-.219)
      // The upper rim sits on the steep neck-to-shoulder transition.
      // Limit how far the tangent extends according to the actual
      // available breadth to avoid two lateral ridges over the dome.
      const reach=max(.585,.553*crown.clone().sub(end).dot(tangent))
      const settle=end.clone().addScaledVector(tangent,lerp(.674+3.821*top,reach,top))
      // A quintic field preserves the tangent of both attached patches
      // and rounds the deltoid continuously over the acromion.
      const getPoint=t=>{
        const r=1-t
        return near.clone().multiplyScalar(r**5)
          .addScaledVector(base,5*t*r**4).addScaledVector(cap,10*t*t*r**3)
          .addScaledVector(crown,10*t**3*r*r)
          .addScaledVector(settle,5*t**4*r).addScaledVector(end,t**5)
      }
      return {getPoint,getTangent:t=>getPoint(t+.002).sub(getPoint(t-.002))}
    }
    const rows=Array.from({length:circumference},(_,i)=>section(s*tau*i/circumference))
    const space=p=>{
      const share=p.shoulder
      const [ids,weights]=axial(p)
      const distal=smoothstep(share,.057,.964)*(1-draw(p))
      const blade=2*distal*(1-distal)*smoothstep(p.y,130.5,134.6)*(1-smoothstep(share,.79,.976))
      const muscle=1-distal-.5*blade
      const trunk=distal-.5*blade
      for(let i=0;i<4;i++)weights[i]*=trunk
      if(blade>0){
        ids[2]=deltoid
        weights[2]=blade
      }
      ids[3]=armJoint
      weights[3]=muscle
      if(blade===0)recover(p,ids,weights,2)
      return [ids,weights]
    }
    const surface=(a,v,d=0)=>{
      const angle=((s*a/tau%1)+1)%1
      const index=angle*circumference
      const curve=abs(index-Math.round(index))<1e-6?rows[Math.round(index)%circumference]:section(a)
      const p=curve.getPoint(v)
      if(d){
        const normal=section(a+.006).getPoint(v).sub(section(a-.006).getPoint(v))
          .cross(curve.getTangent(v)).normalize()
        p.addScaledVector(normal,d*s)
      }
      p.shoulder=v
      return p
    }
    join(space,circumference,42,(u,v)=>surface(s*tau*u,v),true,(p,u,v)=>{
      const a=s*tau*u
      const fold=max(0,-sin(a))**4
      return lerp(armWash(p,a),tint(p,rim(a)[0]),v)+.25*fold*sin(v*PI)
    })
    return {space,surface}
  }
  return {arm,skinBind,join,neck,finish:()=>stitch(torso,members)[skullEnd]}
}
