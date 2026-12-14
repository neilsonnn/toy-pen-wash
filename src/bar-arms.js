import * as T from 'three'
import { profile } from './humanoid.js'
import { attachHand,chinSeat } from './bar-hands.js'
import { armSection,trunkFrame } from './bar-anatomy.js'
import { circumference,joinShoulder } from './bar-shoulders.js'
import { V, mix, bell, sin, cos, tau } from './boss-tools.js'
import { pt, skin, skinWarm, pen, soft, white, shine, glass } from './bar-rig.js'
import { markStroke } from './surfaces.js'
import { paint } from './paint.js'

const { smoothstep }=T.MathUtils
const pearl=paint('#f4e9ef',{region:'skin',shadow:'#d59888',spec:.27,glaze:true})
const strip=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const world=(w,key)=>w.joints[key].getWorldPosition(V())

function sample(rows,t){
  const i=Math.min(rows.length-2,Math.floor(t)),u=t-i
  const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)]
  return b.map((x,k)=>x+.5*u*(c[k]-a[k]+u*(2*a[k]-5*x+4*c[k]-d[k]+u*(3*(x-c[k])+d[k]-a[k]))))
}

// Transfer spline weights to the surface and its painted borders alike.
// A crease can fold through a joint without jumping to the neighbouring digit.
function weights(w,g,chart,chain){
  if(chain.length<2)return
  const {skinIndex,skinWeight}=g.attributes
  const keys=chain.map(([name])=>w.joints[name].userData.id)
  for(let i=0;i<chart.length;i++){
    const t=chart[i]
    let j=1
    while(j<chain.length-1&&t>chain[j][2])j++
    const a=smoothstep(t,chain[j][1],chain[j][2])
    skinIndex.setXY(i,keys[j-1],keys[j])
    skinWeight.setXY(i,1-a,a)
  }
}
// The section frame travels along the two long bones. B is the hinge
// axis, the other radius follows the bend of the elbow. This keeps the
// skin continuous at the crook even in the closed, weight-bearing pose.
function armChart(w,side){
  const raised=side==='Right'
  const shoulder=world(w,side+' arm'),elbow=world(w,side+' elbow'),wrist=world(w,side+' hand')
  const upper=elbow.clone().sub(shoulder),lower=wrist.clone().sub(elbow)
  const upperLength=upper.length(),lowerLength=lower.length()
  upper.normalize()
  lower.normalize()
  const hinge=upper.clone().cross(lower).normalize()
  const inward=hinge.clone().cross(upper)
  const {right,center}=trunkFrame(479)
  const sign=Math.sign(shoulder.clone().sub(center).dot(right))
  const crossing=smoothstep(-upper.dot(right)*sign,.045,.41)
  const bulge=mix(14,-14,crossing)
  const radial=hinge.clone().cross(lower)
  const bisector=inward.clone().add(radial).normalize()
  const angle=upper.angleTo(lower)
  const bendRadius=38.5
  const reach=bendRadius*Math.tan(angle*.5)
  const pivot=bendRadius/cos(angle*.5)
  const dorsal=raised?V(-lower.y,lower.x,0).normalize():V(0,1,0).addScaledVector(lower,-lower.y).normalize()
  const across=lower.clone().cross(dorsal)
  const phase=Math.atan2(dorsal.dot(hinge),dorsal.dot(radial))
  // Rest around the wrist joint, then roll outward into the metacarpals.
  // Both poses carry the same radial profile, with distinct arches for
  // the supporting thenar pad and the relaxed hand on the counter.
  const palm=raised?profile([
    [13,0,0,0,0],[13.5,3.9,8.6,.3,.06],[14.1,4.1,19.7,.1,.136],
    [14.98,-.4,31.3,-1.81,.198],[15.8,-9.87,42.5,-2.18,.233],
    [16.4,-17.4,48.3,-1.78,.27],[17,-22.6,54.9,-1.33,.29]
  ]):null

  function hand(t,a,r,d,lift=0){
    a-=.29*sin(2*a)*smoothstep(t,15.03,16.95)
    const f=cos(a),g=sin(a),k=smoothstep(t,13,14.19)
    const [x,y,z,twist]=raised?palm(t):[0,0,0,0]
    const direction=V(-.276,.048,-.961)
    const top=dorsal.clone().lerp(raised?V(-1,0,0):V(0,1,0),k).normalize()
    const span=across.clone().lerp(raised?V(-.126,sin(twist),cos(twist)):V(.961,0,-.276),k).normalize()
    const c=wrist.clone()
    if(raised)c.add(V(x,y,z))
    else{
      const roll=2.38*g-3.94*g*g
      c.addScaledVector(lower,13.6*(t-13)*(1-k))
        .addScaledVector(direction,15.8*(t-13)*k+roll*smoothstep(t,15.84,17))
    }
    const heel=bell(t-15.18,.91)
    const pad=raised?31.4*bell(t-14.93,t<14.93?1.32:1.64)*smoothstep(t,13,13.64)*Math.max(0,-f)**1.57:0
    const arch=smoothstep(t,16.02,17)
    const plane=raised?-.86*heel+2*bell(t-16.62,.94):-.61*heel
    const extensor=.92*arch*Math.max(f,0)**2*cos(12*g+1.56)
    if(raised){
      const roll=smoothstep(g,-.58,.84)
      c.x-=5.41*heel*smoothstep(f,-.26,.77)+6.12*arch*roll
      c.y-=4.24*heel*smoothstep(f,-.28,.78)
      c.y+=arch*(3.9+6.45*roll+5*smoothstep(f,-.66,.08))
      c.y+=6*bell(t-16,.74)*Math.max(0,-f)**2*smoothstep(g,-.51,.35)
    }
    const radius=f*(r+lift)*(1+.145*g*g)+extensor+plane-pad
    return c.addScaledVector(top,radius).addScaledVector(span,g*(d+lift)*(1+.103*f*f))
  }

  function surface(t,a,lift=0){
    const [r,d]=armSection(t)
    let p
    if(t>13)p=hand(t,a,r,d,lift)
    else{
      const b=a+phase,h=cos(b),f=sin(b)
      let out
      if(t<4){
        const travel=mix(94,upperLength-reach,t/4)
        p=shoulder.clone().addScaledVector(upper,travel)
        p.addScaledVector(inward,bulge*(1-smoothstep(t,-.12,3.71)))
        out=inward
      }else if(t<=8){
        const v=(t-4)/4
        out=inward.clone().applyAxisAngle(hinge,v*angle)
        // The flexor crease runs on a short arc, while the olecranon
        // remains over the joint and presses against the counter.
        const cap=(pivot-bendRadius)*(1-(2*v-1)**2)**2
        p=elbow.clone().addScaledVector(bisector,pivot-.5*(1-h)*cap).addScaledVector(out,-bendRadius)
      }else{
        p=elbow.clone().addScaledVector(lower,mix(reach,lowerLength,(t-8)/5))
        out=radial
      }
      const biceps=3.02*bell(t-1.58,1.24)*Math.max(h,0)
      const triceps=1.81*bell(t-1.06,1.38)*Math.max(-h,0)
      const ulna=1.37*bell(t-9.48,2.59)*bell(h+.67,.21)
      const flexor=1.62*bell(t-8.38,.97)*Math.max(f,0)
      const carpal=1.86*bell(t-12.54,.31)*Math.pow(f,6)
      p.addScaledVector(out,h*(r+biceps+triceps+lift)+ulna)
        .addScaledVector(hinge,f*(d+carpal+flexor+lift))
    }
    if(raised&&t>13)chinSeat(p)
    const table=pt(728,669.96,p.z).y
    if(t>3&&p.y<table+6)p.y=Math.max(table,p.y-.41*(table+6-p.y))
    return p
  }
  return {surface,shoulder,upper,elbow,wrist,lower,dorsal,across,phase}
}

// Use the same chain and station numbers for ink, pigment and anatomy.
function arm(w,shoulders,side){
  const chart=armChart(w,side)
  const {surface,shoulder}=chart
  const key=side+' arm',elbow=side+' elbow',hand=side+' hand'
  const chain=[[key],[elbow,3.07,6.83],[hand,11.39,13.14]]
  function build(m,n,k,fn){
    w.bind(key)
    const stations=[]
    const g=w.mesh(m,n,k,(u,v)=>{
      const params=fn(u,v)
      const p=surface(...params),t=params[0]
      // The compressed elbow pad stays with the planted joint, even as
      // a breath turns the chest and changes the angle of the upper arm.
      const contact=smoothstep(p.y-pt(728,669.96,p.z).y,0,14)
      stations.push(t>3&&t<7?mix(6.86,t,contact):t)
      return p.sub(shoulder)
    })
    weights(w,g,stations,chain)
    return g
  }
  const g=build(skin,circumference,102,(u,v)=>[v*17,u*tau])
  attachHand(w,side,g,weights)
  joinShoulder(w,shoulders,g,side,chart)
  // Interpolate the finished hand or arm surface, after knuckle
  // smoothing. The nib receives the same deforming station as the skin.
  function stroke(points,r,m=pen,contour=false){
    w.bind(key)
    const {position,normal}=g.attributes,n=circumference
    const stations=[],lift=r>.8?.7:.5
    const surfaceNormals=contour?[]:undefined
    const path=strip((points.length-1)*6,v=>{
      const [t,a]=sample(points,v*(points.length-1))
      const col=n*((1+a/tau)%1),row=Math.min(102,t*6)
      const x=Math.floor(col),y=Math.floor(row)
      const p=V(),nn=V(),v0=V()
      for(let i=0;i<2;i++)for(let j=0;j<2;j++){
        const k=(n+1)*Math.min(102,y+j)+(x+i)%n
        const weight=(i?col-x:1-col+x)*(j?row-y:1-row+y)
        p.addScaledVector(v0.fromBufferAttribute(position,k),weight)
        nn.addScaledVector(v0.fromBufferAttribute(normal,k),weight)
      }
      const h=smoothstep(p.y-pt(728,669.96,p.z).y,0,14)
      for(let i=0;i<7;i++)stations.push(t>3&&t<7?mix(6.86,t,h):t)
      nn.normalize()
      surfaceNormals?.push(nn)
      return p.addScaledVector(nn,lift).sub(shoulder)
    })
    const ink=w.sweep(m,path,[.078,r*.79,r*.89,r*.844,r*.68,r*.536,.058],6,1)
    weights(w,ink,stations,chain)
    markStroke(ink,m,6,{seam:true,surfaceNormals})
  }
  const contour=(points,r)=>stroke(points,r,pen,true)
  function wash(rows,m){
    build(m,9,(rows.length-1)*5,(u,v)=>{
      const [t,a,b]=sample(rows,v*(rows.length-1))
      return [t,mix(a,b,u),.54]
    })
  }
  if(side==='Right'){
    contour([[.12,2.69],[1.3,2.54],[2.2,2.545],[3.45,2.53],[4,2.58]],1.32)
    contour([[6.07,2.46],[6.46,2.64],[7.32,2.98],[8.22,3.07],[9.66,3.04],
      [10.32,3.08],[11.23,3.05],[12.22,3.03],[12.89,3.02]],1.73)
    contour([[6.16,2.44],[6.57,2.68],[7.23,2.91],[7.47,3.06]],1.48)
    contour([[7.05,.56],[8,.27],[9,.23],[10,.25],[11,.24],[12,.25],[12.97,.26]],1.12)
    wash([[6.789,.52,.535],[6.96,.454,.641],[7.11,.404,.75],[7.43,.26,.78],
      [7.81,.141,.655],[8.35,.033,.719],[8.68,.107,.605],[9.15,.14,.53],[9.65,.25,.272]],pearl)
    wash([[6.847,.717,.729],[7.18,.729,.867],[7.47,.759,.872],[7.83,.65,.728],[8.11,.73,.753]],skinWarm)
    // Radial folds at the bracelet and the short diagonal at the heel.
    stroke([[13.63,1.97],[13.98,2.04],[14.32,2.19],[14.81,2.34]],1.16)
    stroke([[13.59,2.085],[13.94,2.17],[14.21,2.27]],.93)
    stroke([[13.77,.31],[14.14,.71],[14.54,1.21],[14.85,1.32]],1.08)
    stroke([[16.13,.46],[15.98,.79],[15.83,1.12]],.98)
    stroke([[14.34,2.99],[14.62,3.08],[14.83,3.14]],1.01)
    stroke([[14.18,2.68],[14.46,2.81],[14.7,2.86]],.87)
    bangle(w,chart)
  }else{
    contour([[.012,5.71],[1.3,5.66],[2.24,5.73],[3.21,5.71],[4,5.65],[5,5.62]],1.21)
    contour([[0,3.034],[.92,3.08],[2.46,3.03],[3.45,3.024],[4.28,2.9]],1.48)
    contour([[7.73,-.08],[8.58,-.064],[9.4,-.05],[10.17,-.13],[11.29,-.04]],1.11)
    stroke([[6.09,5.49],[6.39,5.18],[6.74,5.04]],1.23)
    wash([[6.96,-.254,-.22],[7.52,-.67,.034],[8.55,-.61,.09],[9.35,-.36,.042],[10.14,-.11,-.04]],pearl)
    stroke([[13.73,.68],[14.51,.55],[15.73,.58]],.75,soft)
    stroke([[14.11,-.97],[15.15,-.85],[16.35,-.81]],.72,soft)
  }
}

function bangle(w,{lower,dorsal,across}){
  w.bind('Right hand')
  const center=lower.clone().multiplyScalar(-1.18)
  const axis=dorsal.clone().multiplyScalar(cos(.307)).addScaledVector(lower,-sin(.307))
  const up=lower.clone().multiplyScalar(cos(.307)).addScaledVector(dorsal,sin(.307))
  function ring(a,b,r=2.65){
    const d=cos(b)*r
    return center.clone().addScaledVector(axis,(28.7+d)*cos(a))
      .addScaledVector(across,(27.8+d)*sin(a)).addScaledVector(up,r*sin(b)+4.77*sin(a))
  }
  w.mesh(glass,68,12,(u,v)=>ring(tau*u,tau*v))
  for(const angle of [-1.26,1.22]){
    w.line(strip(72,t=>ring(-.43+t*tau,angle,3.16)),[.33,.96,1.09,.88,.97,.73,.89,.62,.33],pen,1)
  }
  w.line(strip(32,t=>ring(.31+t*2.59,-.54,3.02)),1.09,white,1)
  w.line(strip(15,t=>ring(3.61+t*1.95,-.66,3)),.8,shine,1)
}

export function barArms(w,shoulders){
  for(const side of ['Left','Right'])arm(w,shoulders,side)
}
