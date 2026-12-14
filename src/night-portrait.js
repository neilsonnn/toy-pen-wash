import * as T from 'three'
import {profile} from './humanoid.js'
import {ink,paint} from './paint.js'
import {baseball} from './night-cap.js'
import {hairMass} from './night-hair.js'

const {PI,sin,cos,abs,exp,max,min,sqrt}=Math,tau=2*PI
const V=(...a)=>new T.Vector3(...a)
const mix=(a,b,t)=>a+(b-a)*t
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const gauss=(v,r)=>exp(-((v/r)**2))
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const pen=ink('#1b1828'),soft=ink('#392d40'),lip=ink('#723e46')
const light=ink('#9593a7'), silver=ink('#7f869f')
const pearl=paint('#ded6cd',{shadow:'#99a4bb',spec:.05,seamInk:.05})
const iris=paint('#343046',{shadow:'#191927',spec:0,seamInk:.1})
const glint=ink('#fff6e2')
const stud=paint('#f6c06a',{shadow:'#b27948',spec:.26})

// One closed section from chin to crown. At each height the jaw, face
// plane, back of skull and nasal projection can change independently.
function headForm(style){
  const bob=style==='bob',host=style==='host'
  const chin=bob?5.93:host?6.44:6.25
  const skull=profile([
    [-10.2,.01,chin,chin,0],[-10.02,bob?1.2:2.01,chin+.87,chin-1.27,0],
    [-9.57,bob?2.11:3.47,7.41,2.24,0],[-8.58,bob?3.64:4.86,7.92,-.72,0],
    [-7.47,bob?4.75:5.88,7.72,-3.53,0],[-6.63,bob?5.44:6.47,7.88,-5.51,0],
    [-6.05,bob?5.91:6.78,7.88,-6.46,0],[-5.37,bob?6.27:7.04,7.97,-7.47,.027],
    [-4.74,bob?6.63:7.21,7.93,-8.19,.19],[-4.14,bob?6.93:7.33,7.99,-8.57,bob?.88:host?1.94:1.56],
    [-3.71,7.21,8,-8.69,bob?1.14:host?2.02:1.63],[-3.22,7.46,7.99,-8.91,bob?.62:1.58],
    [-2.02,7.61,7.97,-9.11,bob?.33:1.01],[-.92,7.57,7.89,-9.27,bob?.16:.61],
    [.16,7.69,8.13,-9.41,.24],[1.38,7.87,8.45,-9.52,0],[3.86,8,8.28,-9.13,0],
    [6.21,7.38,7.69,-8.74,0],[8.36,5.63,6.24,-7.25,0],[9.92,3.31,3.48,-4.3,0],
    [10.67,.01,-.59,-.59,0]
  ])
  const section=y=>{
    const [width,front,back,tip]=skull(y)
    const w=width*(1+(host?.063:bob?-.035:0)*gauss(y+5,6.3))
    return [w,front,back,tip]
  }
  const face=(x,y)=>{
    const [w,f,b,nose]=section(y)
    const a=abs(x),u=min(1,a/w)
    const cheek=(bob?.47:.33)*gauss(a-4.45,2.34)*gauss(y+2.69,1.57)
    const hollow=(bob?.22:.46)*gauss(a-3.74,2)*gauss(y+.88,1.12)
    const brow=(host?.61:.28)*gauss(a-3.71,2.45)*gauss(y-.85,.76)
    const mouth=(.36*gauss(y+5.85,.255)+.28*gauss(y+6.48,.34)-.23*gauss(y+7.06,.39))*gauss(a,2.03)
    const wing=(bob?.205:host?.63:.45)*gauss(a-1.02,.52)*gauss(y+4.26,.47)
    const bridge=nose*gauss(x,(bob?.76:1.04)+.19*gauss(y+4.02,.53))
    return (b+f)/2+(f-b)*.5*sqrt(max(0,1-u**2.32))+(cheek-hollow+brow+bridge+wing+mouth)*(1-ease(u,.83,1))
  }
  const point=(x,y,d=.065)=>[x,y,face(x,y)+d]
  const hull=(a,y,d=0)=>{
    const [w,f,b]=section(y),x=w*sin(a)
    const z=cos(a)>=0?face(x,y):(f+b)*.5+(f-b)*.5*cos(a)
    return [x+d*sin(a),y,z+d*cos(a)]
  }
  return {point,hull}
}

// Cartilage wraps around a shallow concha. Lower the ridge toward
// the lobe and sink the forward edge into the cheek.
function ear({grid,line,ball},s,skin,bob){
  const section=profile([[0,.02],[.31,-.11],[.58,.27],[.81,.69],[.9,.61],[1,.24],[1.13,-1.11]])
  const form=(a,r,d=0)=>{
    const y=2.61*cos(a)*r,x=1.44*sin(a)*r*(1+.23*cos(a))
    const out=section(r)[0]+d
    return [s*(7.91+.106*y+.91*out-.37*x),-2.14+y,-.68+.91*x+.43*out-.216*y]
  }
  grid(skin,34,16,(u,t)=>form(u*tau,1.13*t),true)
  line(path(23,t=>form(-1.77+4.36*t,.73,.09)),.093,soft)
  line(path(9,t=>form(-.67+2.79*t,.44,.089)),.089,pen)
  line([form(.55,.7,.07),form(.83,.53,.13),form(1.4,.46,.08)],.069,soft)
  if(bob){
    ball(stud,form(2.86,.87,.11),[.38,.44,.38])
    line([form(2.88,.92,.41),form(2.92,.88,.48),form(2.99,.85,.37)],.072,glint)
  }
}

function eye(r,style,s,center,orientation,point){
  const {at,joint,grid,line}=r,bob=style==='bob',host=style==='host'
  const blink=joint('Lid'+s,'Head',V(...point(s*3.78,-.94)).applyQuaternion(orientation).add(V(...center)).toArray())
  // Compress in the head's own vertical axis, including on a tilted head.
  r.joints[blink].userData.lid=true
  r.joints[blink].quaternion.copy(orientation)
  at(blink,center,orientation)
  const height=bob?2.07:host?.99:1.43
  const eyeX=u=>1.44+4.47*u
  const lid=(u,v,p=.058)=>{
    const arc=max(0,sin(u*PI))**.72
    const y=-1.13+(bob?.47:host?.05:.29)*u+height*(v-.47)*arc
    return point(eyeX(u)*s,y,p+.295*arc*max(0,sin(PI*v)))
  }
  grid(pearl,30,9,(u,v)=>lid(u,v))
  // Clip each iris at the actual lid curves. The top edge disappears
  // under the lash even when a glance is turned toward either corner.
  const focus=.493+s*(bob?-.075:host?.052:.019)
  const radius=bob?.194:host?.123:.143
  const disc=(u,v,d=.042)=>{
    const span=sqrt(max(0,1-u*u))
    const y=.635+(v-.5)*span*(bob?1.21:1.66)
    return lid(focus+u*radius,min(1,max(.004,y)),.088+d)
  }
  grid(iris,16,10,(u,v)=>disc(u*2-1,v))
  grid(paint('#191a28',{shadow:'#151622',spec:0,seamInk:0}),13,8,(u,v)=>disc((u-.5)*1.04,.26+v*.67,.076))
  line([disc(-s*.31,.46,.132),disc(-s*.36,.534,.142),disc(-s*.38,.60,.137)],bob?.123:.105,glint)
  const extension=bob?.36:.14
  line(path(22,t=>{
    if(t>.93){
      const [x,y,z]=lid(1,1,.132)
      return [x+s*extension,y+.34,z-.37]
    }
    const u=t/.93
    return [...lid(u,1,.117),.064+(bob?.161:.114)*sin(u*2.62)]
  }),.13,pen)
  line(path(10,t=>lid(.09+.51*t,0,.094)),.082,soft)
  if(bob)for(const u of [.81,.91]){
    const [x,y,z]=lid(u,1,.126)
    line([[x,y,z],[x+.27*s,y+.23,z-.08],[x+.41*s,y+.58,z-.18]],.116,pen)
  }
}

function beard(r,form,hair){
  const {grid,tube,line}=r
  const {point,hull}=form
  // Hair grows from the cheek plane and continues around the jaw.
  // The short return under the chin closes the lower rim.
  for(const s of [-1,1]){
    const boundary=profile([[0,-7.39],[.19,-7.64],[.49,-8.09],[.71,-7.39],[1.04,-5.24],[1.23,-3.34],[1.33,-2.03],[1.53,-4.5],[1.86,-5.57],[2.22,-5.76]])
    const shape=(a,t,d=0)=>{
      const top=boundary(a)[0],base=-10.01+4.14*(a/2.22)**2
      const y=mix(top,base,t)
      const p=hull(a*s,y,.15+.74*sin(t*PI)*(.87+.14*cos(14*a))+.18*t+d)
      p[1]-=.79*t*t
      return p
    }
    grid(hair,42,12,(u,v)=>shape(2.22*u,v))
    grid(hair,42,4,(u,v)=>{
      const p=shape(2.22*u,1)
      return [p[0]*(1-v),p[1]+v*3.4,mix(p[2],.31,v)]
    })
    tube(hair,[[s*.02,-5.19,8.24,.38],[s*1.31,-5.16,8.28,.53],[s*2.45,-5.38,8.06,.49],[s*3.39,-5.83,7.58,.38],[s*3.72,-6.46,7.14,.06]],.7,10)
    for(let k=0;k<7;k++){
      const x=.16+k*.47
      line([point(s*x,-4.93-.093*x,.56),point(s*(x+.24),-5.26-.11*x,.73),point(s*(x+.52),-5.73-.13*x,.51)],.065,k%3?pen:silver)
      const a=.08+.163*k,y=.12+.05*sin(k*2)
      line([shape(a,y,.051),shape(a+.012,y+.15,.064),shape(a+.085,y+.28,.087)],.094,k===4?silver:pen)
    }
    line(path(17,u=>shape(.11+1.37*u,.017,.04)),.095,pen)
  }
}

export function counterPortrait(r,style,center,orientation,{skin,hair}){
  const {at,line,grid}=r
  const bob=style==='bob',host=style==='host'
  const form=headForm(style),{point,hull}=form
  at('Head',center,orientation)
  grid(skin,92,84,(u,v)=>hull(u*tau,mix(-10.2,10.67,v)),true)
  const mark=(rows,r=.091,m=soft)=>{
    const spline=new T.CatmullRomCurve3(rows.map(([x,y,z=.071])=>V(x,y,z)))
    line(spline.getPoints(rows.length*3).map(p=>point(p.x,p.y,p.z)),r,m)
  }
  for(const s of [-1,1]){
    ear(r,s,skin,bob)
    eye(r,style,s,center,orientation,point)
    at('Head',center,orientation)
    const trace=(rows,w,m)=>mark(rows.map(([x,y,z])=>[s*x,y,z]),w,m)
    const brow=u=>host?.6+.95*u+.23*sin(PI*u):bob?1.03+.86*sin(2.87*u):.85+.62*u+.34*sin(u*PI)
    grid(pen,21,3,(u,v)=>{
      const x=1.42+4.88*u
      const thickness=(host?.82:bob?.27:.56)*(.13+.87*sin(PI*u)**.39)*(1-.52*u)
      return point(s*x,brow(u)+thickness*(v-.38),.088)
    })
    trace([[1.84,.073],[3.04,bob?.48:.24],[4.29,bob?.54:.41],[5.55,.15]],.063)
    trace([[.53,-4.52],[.84,-4.41],[1.18,-4.49]],.083,pen)
    if(host){
      trace([[2.02,-1.97],[3.4,-2.25],[4.49,-2.16],[5.57,-1.82]],.09)
      trace([[4.6,-2.62],[5.16,-2.21],[5.62,-2.09]],.061)
      trace([[5.64,-.97],[6.38,-.79],[6.73,-.83]],.073)
      trace([[1.54,-4.22],[2.16,-4.57],[3.21,-5.81]],.082)
    }
    if(bob)for(let k=0;k<3;k++)trace([[3.38+k*.47,-2.29],[3.59+k*.46,-2.65],[3.73+k*.45,-2.84]],.047,lip)
  }
  mark([[-.56,-2.55],[-.54,-3.22],[-.68,-3.87],[-.23,-4.25]],.073)
  mark([[.31,-3.71],[.18,-3.61],[-.12,-3.68]],.074,light)
  mark([[-2.48,-5.96],[-1.97,-6.05],[-.55,-6.13],[.02,-6.06],[.57,-6.12],[1.65,-6.03],[2.5,host?-5.65:-6.04]],bob?.107:.094,pen)
  mark([[-1.31,-6.5],[-.16,-6.61],[1.31,-6.49]],bob?.121:.079,bob?lip:soft)
  if(host)beard(r,form,hair)
  hairMass(r,style,hair)
  if(style==='cap')baseball(r)
}
