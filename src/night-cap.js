import {paint,ink} from './paint.js'

const {PI,sin,cos,abs,sqrt}=Math
const tau=PI*2
const wool=paint('#344878',{region:'cloth',shadow:'#24355e',spec:.065})
const underside=paint('#253759',{region:'cloth',shadow:'#18253e',spec:.04})
const thread=ink('#202136'), welt=ink('#475577'), light=ink('#94abc0')
const strap=paint('#9e6352',{shadow:'#674034',spec:.06})
const metal=paint('#9b8067',{shadow:'#493a3a',spec:.32})
const path=(n,sample)=>Array.from({length:n+1},(_,i)=>sample(i/n))

// Hat coordinates follow the head. The cloth crown fits a 60 cm band.
// The rear cutout, closure and visor are all parts of that same ellipse.
export function baseball({grid,line,ball}){
  const hole=a=>sqrt(Math.max(0,1-((a-PI)/.473)**2))
  const seam=a=>1.57+1.09*cos(a)
  const crown=(a,v,lift=0)=>{
    const t=v*PI/2
    const hem=seam(a)+5.01*hole(a)
    const tension=sin(t*2)
    const panel=.105*(1-cos(6*a))-.079*cos(12*a+.51)
    const radial=cos(t)**.85
    const w=9.04+.1*cos(a)+lift+tension*(panel+.34)
    const d=10.19+lift+tension*(panel+.31+.25*cos(a))
    return [w*radial*sin(a),hem+(12.36-hem)*sin(t)+lift*sin(t)-.16*tension*(1-cos(6*a)),
      -.42-.68*sin(t)+radial*d*cos(a)]
  }
  grid(wool,120,30,(u,v)=>crown(u*tau,v),true)
  grid(underside,120,2,(u,v)=>crown(u*tau,0,-.27*v),true)
  grid(underside,120,13,(u,v)=>crown(u*tau,v,-.27),true)
  for(let i=0;i<6;i++){
    const a=i*PI/3
    line(path(20,t=>crown(a,.015+.94*t,.047)),.088,thread)
    line(path(14,t=>crown(a+.032,.07+.69*t,.046)),.038,welt)
    const e=a+PI/6
    const port=t=>crown(e+.033*cos(t),.373+.023*sin(t),.059)
    line(path(14,t=>port(t*tau)),.087,thread)
    line(path(6,t=>port(PI*(1+t))),.052,welt)
    ball(underside,crown(e,.373,.018),[.25,.23,.24])
    if(i===1||i===4){
      line(path(7,u=>crown(e-.19-.039*u,.71+.101*u,.08)),.083,light)
      line(path(5,u=>crown(e-.14-.029*u,.728+.056*u,.08)),.048,welt)
    }
  }
  ball(underside,[0,12.32,-1.09],[1.05,.47,1.06],undefined,24)
  ball(wool,[0,12.61,-1.09],[.93,.39,.93])
  line([[-.71,12.81,-1.46],[-.42,12.98,-1.35],[-.19,13,-1.31]],.107,light)
  line(path(144,t=>crown(t*tau,0,.062)),.103,thread)
  const back=(u,v,offset=0)=>{
    const a=PI+.561*u
    return [(9.06+offset)*sin(a),seam(a)+1.31*v,-.42+(10.27+offset)*cos(a)]
  }
  grid(strap,36,4,(u,v)=>back(2*u-1,v))
  grid(underside,36,4,(u,v)=>back(2*u-1,v,-.28))
  for(const v of [0,1]){
    grid(strap,36,1,(u,t)=>back(2*u-1,v,-.29*t))
    line(path(24,t=>back(2*t-1,v,.048)),.085,thread)
  }
  for(let i=-3;i<=2;i++)ball(thread,back(i*.132,.54,.061),[.145,.144,.119])
  grid(metal,8,4,(u,v)=>back(.56+.154*u,v*1.09-.045,.126))
  line(path(6,t=>back(.59,.1+t*.85,.176)),.078,light)
  // Laminate the bill between two bent surfaces. Its rear edge is
  // embedded in the band, the front rolls down over the eyebrows.
  const visor=(u,t,h=0)=>{
    const x=sin((u-.5)*PI)
    const a=Math.asin(.964*x)
    const back=9.87*cos(a)-.42
    const front=4.16+12.69*Math.pow(Math.max(0,1-x**4),.49)
    const y=seam(a)+.13-(1.18+1.35*x*x)*t+.19*t*t
    return [8.79*x,y+h,back+(front-back)*t]
  }
  grid(wool,68,9,(u,t)=>visor(1-u,t))
  grid(underside,68,9,(u,t)=>visor(u,t,-.43))
  for(const end of [0,1]){
    grid(underside,68,2,(u,t)=>visor(u,end,-.43*t))
    grid(underside,8,2,(u,t)=>visor(end,u,-.43*t))
    line(path(7,t=>visor(end,t,-.18)),.07,thread)
  }
  line(path(64,u=>visor(u,1,-.09)),.107,thread)
  for(const row of [.77,.87,.966])line(path(47,u=>visor(u,row,.052)),.047,welt)
  line(path(12,t=>visor(.04+.25*t,.969,.067)),.079,light)
  line(path(7,t=>visor(.7+.11*t,.961,.063)),.054,light)
}
