import { Group,MathUtils,Quaternion,Vector3 } from 'three'
import { profile } from './humanoid.js'
import { ink, paint } from './paint.js'

const { sin, cos, PI, abs, pow } = Math
const tau=PI*2
const V=(...args)=>new Vector3(...args)
const mix=(a,b,t)=>a+(b-a)*t
const samples=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)))

export const hairDefaults=Object.freeze({fringeLength:1,fringeWidth:1,crownVolume:1,tailLength:1,tailVolume:1})

// The crown is fluted along the direction of the comb. Its complex hairline
// lifts over the ears and returns down to the nape behind the ear cartilage.
export function dressHair({head,tail,patch,stroke,ball,sides,seam,shape}, options={}) {
  const {fringeLength,fringeWidth,crownVolume,tailLength,tailVolume}={...hairDefaults,...options}
  const tint=(color,shadow,highlight,spec=.13)=>paint(color,{region:'hair',shadow,highlight,spec})
  const crown=tint('#343a43','#222732','#606e86')
  const black=tint('#1c1d23','#121217','#3c4059')
  const jet=tint('#17171b','#0e0f14','#4b4b55')
  const fringe=tint('#24232a','#181920','#444750')
  const blue=tint('#7c8cb0','#697895','#b2bcdc',.18)
  const highlight=ink('#737e9a'),inkBlue=ink('#3f4759'),umber=ink('#18171f')
  const strand=(space,m,pts,w=.052)=>stroke(space,m,pts,w)
  const rim=a=>{
    const t=abs(a)
    return 1.31+.666*Math.exp(-(((t-1.17)/.308)**2))+
      .12*Math.exp(-(((t-1.54)/.24)**2))+.921/(1+Math.exp((1.68-t)*17))+.038*sin(24*t)*Math.exp(-(((t-2.2)/.52)**2))
  }
  function cap(a,b,d=0){
    const q=sin(b), r=(crownVolume-1)*7+.134*sin(a*8+.14*sin(9*b))*q+d
    const temple=.14*sin(11*a+.26*cos(8*b))*Math.sin(b*2.31)
    return V((9.05+r+temple)*sin(a)*q,3.08+(11.17+r)*cos(b),-.31+(9.65+r)*cos(a)*q)
  }
  patch(head,crown,132,36,(u,v)=>{
    const a=tau*(u-.5)
    return cap(a,rim(a)*v)
  },true)
  // A seam from the crown part into the high knot and sparse comb
  // strokes over the top. These are carried by the skull in every pose.
  for(const side of sides){
    for(let k=0;k<4;k++){
      const a=side*(2.51+.14*k)
      strand(head,k===2?inkBlue:umber,samples(16,t=>cap(a-.38*sin(t*PI)*side,.117+.97*t+.051*k,.055)),k%2?.057:.041)
    }
    for(let j=0;j<4;j++){
      const origin=side*(.63+.21*j)
      const base=.34+.027*sin(j*2.8)
      strand(head,inkBlue,[cap(origin,base,.077),cap(origin+.056,base+.034,.093),cap(origin+.1,base+.037,.097)],.055)
    }
  }
  // The outer section hangs freely beneath its combed root. Keep the
  // blue return, hand drawn edges and flyaways attached to this same lock.
  const loose=new Group()
  loose.name='Fringe · underturn'
  head.add(loose)
  // Each lock curls under at the ends. The exposed blue return is a
  // separate surface and only shows at the turned silhouette.
  // Fringe section laid out from the far temple to the part. Each row
  // locates one cutting point (order, X, Z) around the sweep of the brow.
  const bank=profile([
    [-1.38,-8.58,2.85],[-1.18,-9.02,5.05],[-1.0,-8.67,7.6],[-.87,-8.43,9.75],
    [-.76,-7.85,11.51],[-.63,-7.34,12.97],[-.51,-6.69,13.36],
    [-.41,-5.14,12.28],[-.32,-4.01,10.77],[-.2,-2.73,9.92],
    [0,0,9.27],[.21,2.2,9.07],[.47,4.47,8.11],[.63,5.52,7.28],[.82,6.47,6.31]
  ])
  const ends=[
    [-1.35,-1.16,1.34],[-1.19,-.997,.23],[-1.04,-.89,.18],
    [-.94,-.736,-.46],[-.754,-.628,-.24],[-.646,-.535,-.83],
    [-.558,-.493,-1.79],[-.501,-.413,-1.18],[-.412,-.36,-.54],
    [-.264,-.24,.64],[-.242,-.22,.67],[-.107,.006,.95],
    [-.008,.024,.87],[.141,.175,.52],[.187,.335,.89],[.326,.458,.89],
    [.463,.52,.94],[.599,.667,.75],[.686,.732,.77],[.752,.813,.74]
  ]
  // Shorten at the tip only. This leaves the attachment to the scalp
  // undisturbed and keeps the undersides continuous as length changes.
  const edgeY=(y,t)=>y+(1-fringeLength)*6.9*t*t
  const arch=(e,t,d,y)=>{
    const a=mix(e*.32+.12,e,Math.min(1,pow(t,.8)*1.03))-.054*sin(PI*t)
    const [x,z]=bank(a)
    const b=mix(.207,Math.acos((y-3.03)/11.16),t)
    const h=sin(b)
    const width=1+(fringeWidth-1)*h*t
    const press=.32*sin(t*PI)-.23*pow(t,8)
    const far=Math.min(1,Math.max(0,-a*2.41))
    const fold=Math.pow(t,3.4)
    const tuck=Math.exp(-(((t-.491)/.21)**2))
    const low=Math.exp(-(((t-.944)/.19)**2))
    const sweep=1-far*(.121*(1-fold)+.114*tuck-.026*low)
    // The combed root follows crown growth while the cut stays above the eyes.
    d+=(crownVolume-1)*8*(1-MathUtils.smoothstep(t,.54,.93))
    return V((x*(1-far*(.145*(1-fold)+.098*tuck))+(press+d)*sin(a))*h*width+.32*(1-t),
      edgeY(3.03+(11.16+d)*cos(b),t),
      -1.15+(z+1.27+press+.14*sin(PI*t)+d*cos(a))*h*sweep)
  }
  for(const [i,[lo,hi,y]] of ends.entries()){
    const group=i<9?loose:head
    function lock(u,t,d=0){
      const edge=mix(lo,hi,u)
      const offset=.061*sin(u*PI)+.097*sin(i*3.64)
      return arch(edge,t,d+offset,y+.43*sin(i*7.5)*(u-.5)+.062*cos(u*PI*2.37))
    }
    patch(group,i%4===1?black:fringe,6,24,(u,t)=>lock(u,t))
    const lining=i<9?blue:black
    patch(group,lining,6,15,(u,t)=>lock(u,1-.61*t,-.92))
    patch(group,lining,6,2,(u,t)=>lock(u,1,-.92*t))
    for(const e of [0,1])patch(group,black,3,24,(u,t)=>lock(e,t,-.92*u))
    strand(group,umber,samples(12,t=>lock(.02,.39+.61*t,.046)),.061)
    strand(group,umber,samples(5,t=>lock(t,1,.047)),.059)
    if(i%3===1)strand(group,umber,[lock(.67,.77,.044),lock(.62,.922,.043),lock(.59,1,.04)],.042)
    if((i>1&&i<8)||(i>11&&i<15)){
      for(let j=0;j<(i===3?5:3);j++){
        const u=.14+j*(i===3?.145:.27)
        const k=.343+.025*cos(i*.75)+j*.005
        const l=(i===3?.073:.024)+.035*sin(i*2+j)**2
        strand(group,highlight,[lock(u,k,.09),lock(u+.005,k+l*.53,.11),lock(u-.13,k+l,.112)],.071+(i===3?.041:0))
      }
    }
  }
  // Thin, tapered breaks at the ends of the fringe. Most of the lower
  // edge is blunt, with two separate tapered wisps on the long side.
  for(const [a,end,length,bend,w] of [[-.742,-.96,.71,-.019,.098],[-.651,-.76,.57,-.011,.086],[-.523,-.72,.69,-.034,.075],
    [-.423,-.37,.72,-.042,.14],[-.371,.027,.67,.009,.069],[-.275,.41,.72,.017,.071],[.014,.71,.66,-.011,.058],
    [.148,.31,.57,-.014,.081],[.359,.64,.51,.03,.077],[.468,.42,.43,-.023,.053],[.581,.67,.39,-.019,.067]]){
    strand(a<-.349?loose:head,umber,samples(13,u=>arch(a+bend*u,1-length*(1-u),.12,end)),w)
  }
  for(let i=0;i<3;i++){
    const off=.17+i*.05
    strand(loose,black,samples(14,t=>arch(-.97+i*.21+.021*sin(t*PI),.33+.672*t,off+.046*sin(PI*t),-.34-i*.27)),.04+i*.03)
  }
  for(const [a,t,r] of [[-.729,.38,.13],[-.61,.36,.127],[-.492,.36,.08],[-.435,.39,.073],[-.362,.35,.072],
    [-.275,.348,.066],[-.21,.346,.069],[.017,.298,.059],[.1,.26,.072],[.139,.308,.071],[.24,.274,.11]]){
    const l=.046+.043*Math.abs(sin(a*6.3))
    strand(a<-.349?loose:head,highlight,[arch(a+.019,t,.29,.11),arch(a,t+l*.45,.26,.11),arch(a-.014,t+l,.254,.11)],r)
  }
  // Indigo lining revealed where the long, far section curls back in
  // toward the brow. The rolled edge follows the fringe parameters.
  const curl=(u,t,d=0)=>{
    const a=tau*u
    const p=Math.pow(t,1.6)
    const arc=sin(PI*t)**.45
    const sx=1+(fringeWidth-1)*.83
    return V((-6.09+(1.13*arc+d)*sin(a)+.58*p)*sx,
      edgeY(mix(4.65,-2.24,t)+.16*sin(a)*t,t),
      9.56+((2.66+.91*t)*arc+d)*cos(a)-.75*sin(t*PI)+.21*t**5)
  }
  patch(loose,blue,42,30,(u,t)=>curl(u,t),true)
  strand(loose,umber,samples(11,t=>curl(.106+.061*t,.585+.17*t,.044)),.047)
  strand(loose,umber,samples(11,t=>curl(.29+.053*t,.43+.311*t,.053)),.052)
  strand(loose,umber,samples(11,t=>curl(.317+.052*t,.49+.228*t,.046)),.046)
  strand(loose,umber,samples(8,t=>curl(.32+.081*t,.68+.157*t,.064)),.06)
  strand(loose,umber,samples(8,t=>curl(.332+.084*t,.68+.137*t,.064)),.052)
  strand(loose,umber,samples(8,t=>curl(.303+.037*t,.69+.151*t,.064)),.047)
  strand(loose,umber,samples(10,t=>curl(.112+.102*t,.55+.264*t,.067)),.065)
  strand(loose,umber,samples(9,t=>curl(.115+.07*t,.624+.262*t,.076)),.062)
  strand(loose,umber,samples(7,t=>curl(.295+.061*t,.81+.086*t,.07)),.055)
  for(const [a,depth,y,w] of [[-.638,.15,-.64,.17],[-.513,.17,-1.67,.098],[-.539,.14,-1.50,.115],
    [-.483,.19,-.53,.081],[-.415,.09,-1.29,.125],[-.391,.08,-.88,.111],[-.358,.19,-.96,.091],[-.346,.12,-.69,.057]]){
    strand(loose,black,samples(14,t=>arch(a-.031*sin(PI*t),.56+.44*t,depth+.031*t,y)),w)
  }
  strand(loose,umber,samples(13,t=>arch(-.844+.167*t,.39+.54*t,.18,-.16)),.038)
  strand(loose,black,samples(15,t=>arch(-.851+.146*t,.48+.5*t,.39,-.099)),.051)
  for(const s of sides){
    const sweep=(u,t,d=0)=>{
      const angle=s*(.64+2.38*u)
      const fall=Math.min(1,7*u,6*(1-u),5*(1-t))
      return cap(angle,mix(1.19+.662*sin(u*PI*1.54),.29+.74*u,t),d*fall-.18+fall*(.38+.23*sin(PI*t)))
    }
    patch(head,crown,49,17,(u,t)=>sweep(u,t))
    for(const [m,pos,len,t,width] of [[seam,.018,.27,.005,.084],[seam,.36,.513,.09,.075],[seam,.16,.121,.071,.048],[inkBlue,.205,.184,.152,.052],[inkBlue,.023,.191,.325,.063],[umber,.023,.115,.349,.044],[seam,.47,.256,.593,.052],[seam,.74,.19,.64,.063]]) {
      strand(head,m,samples(14,u=>sweep(pos+u*len,t+.032*sin(5*u),.051)),width)
    }
    // Broken glints follow the crown's brush direction in short,
    // uneven runs. The dark edge closer to the ear carries more weight.
    for(const [u,t,l,w] of [[.139,.52,.034,.091],[.152,.421,.044,.1],[.174,.399,.077,.095],[.198,.37,.054,.073],
      [.214,.331,.079,.083],[.225,.318,.081,.096],[.226,.306,.045,.056],[.229,.086,.079,.071]]){
      strand(head,highlight,[sweep(u,t,.112),sweep(u+.009,t+.026,.104),sweep(u+.021,t-l,.091)],w)
    }
    // Flat chisel-tip glints cross the temple. Each footprint has a
    // blunter start and sliced end. Small gaps reveal the ink below.
    const chisel=(u,v,w,h,skew,m)=>{
      patch(head,m,5,6,(a,b)=>{
        const x=a*2-1
        const y=b*2-1
        return sweep(u+w*x*(1-.38*b)+.002*sin(PI*b),
          v+h*(y+.2*x-.15*x*x)+x*skew,.082+.032*sin(PI*b))
      })
    }
    const slate=ink('#414e60')
    chisel(.196,.349,.012,.019,.012,highlight)
    chisel(.212,.308,.013,.022,.018,highlight)
    chisel(.242,.315,.009,.015,.019,highlight)
    chisel(.273,.302,.011,.009,.007,highlight)
    chisel(.305,.344,.024,.025,.007,slate)
    chisel(.302,.266,.024,.012,.001,slate)
    chisel(.309,.245,.025,.015,.001,slate)
    chisel(.331,.224,.016,.011,-.003,slate)
    chisel(.321,.211,.021,.009,-.005,slate)
    chisel(.29,.323,.014,.009,.001,inkBlue)
    chisel(.35,.306,.027,.014,-.007,inkBlue)
    for(let k=0;k<8;k++){
      const x=.197+.032*k
      const y=.267+.032*sin(k*1.217)
      strand(head,k%3?inkBlue:slate,samples(8,t=>sweep(x+.089*t,y-.003*sin(t*3.5),.067)),k%3?.044:.061)
    }
    // Shallow, short flecks break the edge of the painted specular.
    for(const [a,b] of [[.08,.517],[.127,.426],[.163,.36],[.183,.367],[.193,.327]]){
      strand(head,highlight,[sweep(a,b,.095),sweep(a+.004,b+.022,.105),sweep(a+.013,b-.014,.102)],.095)
    }
    const cheek=(u,t,d=0)=>cap(s*(.778+.536*u),1.23+.57*t+.09*u,d+.094+.34*sin(PI*u)+.08*t)
    patch(head,crown,19,22,(u,t)=>cheek(u,t*(.81+.204*sin(u*PI))))
    for(let i=0;i<5;i++){
      const begin=.19+.042*i
      strand(head,i===3?inkBlue:umber,samples(11,t=>cheek(begin+.73*t,.46+.106*i+.14*sin(t*PI),.087)),i===4?.087:.055)
    }
    const p=[[4.43,9.3,6.9],[5.93,5.5,7.84],[6.34,1.1,6.68],[6.57,-2.1,6.08],
      [5.82,-5.15,4.98],[4.21,-8.40,4.66],[2.72,-10.56,5.34]]
    const near=s===1
    // Refit the tendrils to the cheek and jaw while keeping their free tips.
    const hairPath=arr=>arr.map(([x,y,z])=>{
      const p=near?V(x,y,z):V(-x-.61,y-.84,z-.48)
      const fit=shape(p.clone())
      const follow=MathUtils.smoothstep(p.y,-10,-6.9)
      p.x+=s*follow*Math.max(0,s*(fit.x-p.x))
      return p.toArray()
    })
    strand(head,umber,hairPath(p),.18)
    strand(head,inkBlue,hairPath(p).map(([x,y,z])=>[x+.068*s,y,z+.088]),.101)
    strand(head,umber,hairPath([[5.84,6.75,7.69],[6.48,2.99,7.03],[6.58,.08,6.39],[6.71,-2.77,5.89],[6.04,-5.26,4.99]]),.053)
    strand(head,black,hairPath([[5.83,6.35,7.9],[6.24,3.35,7.38],[6.64,-.37,6.08],[7.07,-4.12,3.55],[7.15,-7.3,1.19],[6.71,-8.26,.17]]),.092)
    strand(head,black,[[6.6*s,.54,-4.48],[6.8*s,-2.94,-4.57],[5*s,-5.97,-4.49],[5.11*s,-8,-5.37]],.088)
    // Short temple hairs tuck behind the helix and converge into the
    // bound mass below the ponytail. A few fine strands leave the nape.
    for(let i=0;i<8;i++){
      const a=1.69+i*.039
      strand(head,umber,samples(8,t=>cap(s*(a+t*.397),rim(a)+.043-.192*t,.11)),.054+.025*sin(i*4.151))
    }
    for(let k=0;k<4;k++){
      const start=1.76+k*.163
      const nape=(u,t,d=0)=>{
        const a=start+(.44+u*.475)*t+.207*u
        const y=mix(rim(a)-.024,1.59-.13*u,t)+.125*sin(PI*t)
        const lift=Math.min(1,6*(1-t),5*u,6*(1-u))
        return cap(s*a,y,-.037+lift*(.153+.23*sin(PI*t))+d*lift)
      }
      patch(head,k%2===0?black:jet,13,20,(u,t)=>nape(u,t))
      strand(head,k===1?inkBlue:umber,samples(13,t=>nape(.3+.17*sin(t*PI),t,.056)),.061)
    }
    for(let j=0;j<2;j++){
      const q=.458*j
      strand(head,black,[[5.9*s,-2.74,-4.49],[5.24*s,-4.56-q,-5.48],
        [4.16*s,-5.53-1.23*q,-7.62],[3.84*s,-5.26-q,-9.21],[3.11*s,-2.35+q,-10.25]],.033+.009*j)
    }
    for(let j=0;j<5;j++){
      const a=1.73+j*.13
      strand(head,j===2?inkBlue:umber,samples(15,u=>cap(s*(a+u*.71),mix(rim(a)-.04,1.1-.12*j,u),.074)),.052)
    }
  }
  ball(head,black,0,5.57,-8.6,4.1,4.05,4.3)
  ball(tail,jet,0,.4,-1.35,3.1,2.95,2.64)
  // The pony sits in its own inertial frame. Twist the pencil work
  // around the bell of the lower section, then sweep the tips inward.
  const pony=profile([
    [-29,.001,.001,1.65,-2.87],[-28.59,.98,1.14,1.98,-2.87],[-27.1,2.49,2.56,2.23,-2.99],
    [-25,3.64,3.83,2.18,-3.51],[-21,4.27,4.61,1.82,-3.64],[-16,4.17,4.74,1.56,-3.91],
    [-11,3.81,3.83,1.31,-4.16],[-6.5,3.56,2.98,1.42,-3.17],[-3.5,3.41,2.28,1.09,-2.74],
    [.2,3.31,2.14,1.06,-1.98],[2.66,2.31,1.84,.71,-1.81],[3.47,.98,.91,0,-2.21],[3.81,.012,.012,0,-2.37]
  ])
  function fall(a,y,d=0){
    const [w,h,x,z]=pony(y)
    const twist=.43*sin(.152*y)+.026*y
    const flute=(.1*sin(7*a)+.056*sin(11*a+.7)) * Math.min(1,w*.7)
    const t=a+twist
    return V(x+((w+flute)*tailVolume+d)*sin(t),y<0?y*.98*tailLength:y,z+((h+flute)*tailVolume+d)*cos(t))
  }
  patch(tail,jet,62,78,(u,v)=>fall(tau*u,mix(-29,3.81,v)),true)
  for(let i=0;i<21;i++){
    const a=i*tau/21
    const top=2.7-6*sin(i*1.77)**2
    const end=-28.86+3.5*sin(i*2.26)**2
    strand(tail,i%6===0?inkBlue:umber,samples(15,t=>fall(a+.127*sin(t*PI),mix(top,end,t),.071)),i%3===0?.071:.052)
  }
  // The last broad lock peels away from the bell and folds back at
  // the point. It has an actual return face even when seen from below.
  function blade(u,v,d=0){
    const path=.72+.08*sin(v*PI)
    const a=path+.45*sin(PI*v)+.35*(u-.5)*sin(v*PI)**.56
    const y=mix(-9,-27.87,v)
    const lift=(.83+.32*sin(PI*u))*sin(PI*v)
    return fall(a,y,lift+d)
  }
  patch(tail,black,9,28,(u,t)=>blade(u,t))
  patch(tail,jet,9,28,(u,t)=>blade(u,t,-.43))
  for(const s of [0,1]){
    patch(tail,jet,2,28,(u,t)=>blade(s,t,-.43*u))
    strand(tail,umber,samples(12,t=>blade(s,t,.04)),.056)
  }
  strand(tail,inkBlue,samples(12,t=>blade(.22,.1+.58*t,.051)),.048)
  strand(tail,black,samples(14,t=>fall(.48+.66*t,-7-20*t,.17+.87*sin(t*PI))),.109)
  strand(tail,black,samples(14,t=>fall(.67+.43*t,-11-17*t,.06+.43*sin(t*PI))),.082)
  const outside=(m,positions,w)=>strand(tail,m,positions.map(([x,y,z])=>[x*tailVolume,y*tailLength,z*tailVolume]),w)
  outside(inkBlue,[[3.1,-5,-4.12],[5.39,-14,-5.91],[6.6,-21.3,-5.7],[5.91,-26,-4.4],[3.44,-28.64,-4.69]],.194)
  outside(black,[[-1.8,-6,-4.93],[-3.6,-16,-4.68],[-3.46,-23,-4.62],[-2.82,-25.34,-4.63]],.098)
  outside(inkBlue,[[1,1,-3.7],[2,-8,-6.53],[3.15,-16,-8.46],[3.33,-24.18,-8.15],[2.72,-27.2,-7.65],[2.11,-28.62,-6.39]],.35)
  outside(seam,[[.98,1,-3.64],[1.83,-6,-6.04],[2.25,-14.55,-8.98],[3.43,-21.98,-9.36],[3.34,-24.05,-8.97]],.062)
}
// Roll moves the weight of the fringe relative to the brow. The end
// slides out on the tilt and drops down again as the head straightens.
// Only the head's orientation to world gravity contributes here.
const vertical=V(),forward=V(),rotation=new Quaternion()
export function poseTail(tail,back,t,orient,facing){
  const root=tail.parent
  root.getWorldQuaternion(rotation)
  forward.set(0,0,1).applyQuaternion(rotation)
  vertical.set(0,1,0).applyQuaternion(rotation.invert())
  const drop=1-MathUtils.smoothstep(abs(vertical.x),.08,.51)
  const lock=root.getObjectByName('Fringe · underturn')
  lock.scale.y=.935+.171*drop
  lock.position.y=(1-lock.scale.y)*10.75
  lock.position.x=.116*(drop-.51)
  const yaw=Math.atan2(forward.x,forward.z)
  const phase=t+(back?1.97:0)
  const carry=.49*(yaw-(back?-1.36:-.54))
  orient(tail,facing((back?-1.33:-.58)+carry+.031*sin(phase*.77-.5),
    (back?-.017:.091)+.018*cos(phase*1.69-.41),
    (back?.019:.086)+.033*sin(phase*1.09-.81)-.24*carry))
}
