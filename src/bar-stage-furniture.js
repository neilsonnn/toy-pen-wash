import * as T from 'three'
import {ink,paint} from './paint.js'
import {pt,pen,white} from './bar-rig.js'
import {V,topAt,tau} from './bar-stage-solids.js'

const {sin,cos,abs,sign,PI}=Math
const {lerp,smoothstep}=T.MathUtils
const tone=(fill,shadow,spec=.16)=>paint(fill,{region:'set',shadow,spec})
const rosewood=tone('#42313b','#251b27',.1)
const topWood=tone('#925a48','#37222e',.19)
const oak=tone('#bd8250','#794233',.21)
const cedar=tone('#aa693f','#65372c',.18)
const dark=tone('#221821','#160f19',.07)
const bronze=tone('#b07544','#633728',.32)
const nickel=tone('#8585a4','#3a3b51',.36)
const lead=tone('#48485a','#1f1b2b',.31)
const claret=tone('#683341','#341b2d',.18)
const graphite=ink('#251a24'),burnt=ink('#633928'),dove=ink('#c6c9de'),warm=ink('#fed6a1')
const floorY=-555

// The supporting arm extends behind the usual back of the counter. Follow
// it with a broad return and leave a scalloped recess for the seated waist.
export function backEdge(x){
  if(x<600)return -228
  if(x<743)return lerp(-228,29,smoothstep(x,600,743))
  if(x<967)return 29
  if(x<1105)return lerp(29,-72,smoothstep(x,967,1105))
  return -72
}

function stain(g,shading){
  const p=g.attributes.position
  const tone=new Float32Array(p.count)
  for(let i=0;i<p.count;i++)tone[i]=shading(p.getX(i),p.getZ(i))
  g.setAttribute('undertone',new T.BufferAttribute(tone,1))
}

export function worktop({grid,nib,arc,block,beam,oval}){
  const left=-329,right=1791,front=483
  const surface=(x,z,h=0)=>V(x,topAt(z)+h,z)
  const deck=(u,v,h=0)=>{
    const x=lerp(left,right,u)
    return surface(x,lerp(backEdge(x),front,v),h)
  }
  // The upper face carries the shadows in its pigment channel, with
  // no extra surfaces for the ink pass to outline.
  const casts=[
    [70,102,34,37],[135,160,49,43],[194,312,88,62],[77,262,42,43],[351,251,25,23],[442,293,36,39],
    [574,-137,79,45],[618,-45,61,84],[559,49,66,54],[679,95,97,64],[724,147,57,42],
    [1005,78,21,24],[1085,73,38,40],[1044,129,25,29],[1101,145,30,34],[1171,236,69,64],
    [1316,161,32,29],[1349,134,29,32],[1433,212,113,51]
  ].map(([x,z,w,d])=>[pt(x,670,z).x,z,w,d])
  const top=grid(184,64,topWood,(u,v)=>deck(u,v),false)
  stain(top,(x,z)=>{
    let shadow=0
    for(const [a,b,w,d] of casts){
      const u=(x-a)/w,v=(z-b)/d
      if(abs(u)>2.45||abs(v)>1.72)continue
      const dist=(u+.13-.07*sin(v*9))**2+(v-.04*cos(u*7))**2
      const pool=1-smoothstep(dist,.45,1.48)
      const falloff=Math.max(0,1-.25*((u+.57)**2+1.59*v*v))
      shadow=Math.max(shadow,.48*pool+.33*falloff)
    }
    return Math.min(1,shadow+.037*(1+sin(.158*z+.65*sin(.007*x)))+.06*cos(.024*z+.002*x)**2)
  })
  grid(80,2,rosewood,(u,v)=>deck(u,v,-54),false)
  for(const edge of [0,1]){
    grid(184,2,rosewood,(u,v)=>deck(u,edge,-54*v),false)
    grid(24,2,rosewood,(u,v)=>deck(edge,u,-54*v),false)
  }
  const strip=(distance,height)=>u=>{
    const x=lerp(left,right,u)
    return surface(x,backEdge(x)+distance,height)
  }
  for(const [d,y,w,m] of [[2,.71,1.21,graphite],[7,.54,.73,warm],[0,-6,1.48,burnt]]){
    nib(arc(strip(d,y),0,1,156),w,m,1)
  }
  for(const z of [27,154,314,447]){
    const start=z<28?.177:.061,end=z<28?.454:.95
    nib(arc(u=>{
      const x=lerp(left,right,u)
      return surface(x,z+1.23*sin(.024*x),.57)
    },start,end,58),.71,burnt,1)
  }
  // Under-counter cabinet with a continuous toe rail and floor plinth.
  const baseY=topAt(411)-43
  block(V(731,(baseY+floorY)/2,336),2108,baseY-floorY,151,dark)
  block(V(731,floorY+27,349),2122,55,144,rosewood)
  block(V(731,baseY-8,411),2112,24,11,dark)
  for(const x of [-242,122,489,903,1304,1693]){
    block(V(x,-211,412),14,643,6,dark)
    beam(V(x,-324,406),V(x,-324,541),9,bronze)
    beam(V(x,-403,410),V(x,-330,523),7,lead)
    oval(V(x,-324,535),12,12,10,bronze)
  }
  beam(V(-251,-322,535),V(1704,-322,535),8.9,bronze)
  // A low two-level footboard meets the two heels at their actual
  // elevations, keeping her crossed feet clear of the bar support.
  for(const [z,h] of [[-140,-519],[-25,-476]]){
    block(V(592,(floorY+h)/2,z),257,h-floorY,110,rosewood)
    block(V(592,h-3,z),261,6,111,cedar)
    for(const x of [482,538,594,650,706]){
      nib([V(x,h+.21,z-49),V(x+.5,h+.39,z),V(x,h+.21,z+49)],.89,burnt)
    }
    beam(V(462,h-5,z+55),V(722,h-5,z+55),4.86,bronze)
  }
}

// A rolled rail and its splats share the same explicit ring sweep. The
// pigment marks and lacquer highlights sample the actual cross-section.
function bentwood({grid,nib,arc,oval},centers,radii,m,shape=.79){
  const curve=new T.CatmullRomCurve3(centers)
  const count=centers.length-1
  const point=(u,a,pad=0)=>{
    const t=u*count,i=Math.min(Math.floor(t),count-1)
    const p=curve.getPoint(u),d=curve.getTangent(u)
    const width=V(-d.y,d.x,0).normalize()
    const depth=V().crossVectors(d,width).normalize()
    const round=c=>sign(c)*abs(c)**shape
    const r=k=>(lerp(radii[i][k],radii[i+1][k],t-i)+pad)
    return p.addScaledVector(width,round(cos(a))*r(0)).addScaledVector(depth,round(sin(a))*r(1))
  }
  grid(18,count*7,m,(u,v)=>point(v,tau*u))
  const stripe=(start,end,a,w,m,slant=0)=>{
    const n=Math.max(5,Math.ceil((end-start)*count*7))
    const pts=arc(t=>point(lerp(start,end,t),a+.041*sin(t*9)+slant*t,.7),0,1,n)
    nib(pts,w,m,1)
  }
  return {point,stripe}
}

export function chairs(tools){
  const {grid,nib,arc,oval,beam}=tools
  function turned(x,z,rows,m){
    grid(44,rows.length-1,m,(u,v)=>{
      const [y,r,d=r]=rows[Math.round((rows.length-1)*v)]
      return V(x+r*sin(tau*u),y,z+d*cos(tau*u))
    })
  }
  function hoop(x,y,z,r,d,w,m){
    const p=a=>V(x+r*sin(a),y,z+d*cos(a))
    nib(arc(p,0,tau,44),[w,w,w,w],m,1,10)
  }
  function chair(x,y,z,w){
    const width=w*(1-z/1840),cx=pt(x,y,z).x
    const seatZ=z-75
    const seatY=pt(x,y+w*.553,z).y
    const radius=.522*width
    const rail=[
      [-.446,.55,.033],[-.497,.312,.041],[-.489,.175,.049],[-.411,.082,.057],
      [-.241,.017,.067],[.012,0,.071],[.238,.021,.066],[.403,.09,.059],
      [.488,.186,.052],[.501,.326,.042],[.449,.543,.034]
    ]
    const section=(a,b)=>{
      const depth=z+68-366*a*a
      return pt(x+a*w,y+b*w,depth)
    }
    const crown=bentwood(tools,rail.map(([a,b],i)=>{
      const p=section(a,b)
      if(i===0||i===rail.length-1)p.y=seatY-7
      return p
    }),rail.map(([a,b,r])=>[r*width,width*(.052+.008*abs(a))]),oak,.83)
    const {stripe}=crown
    stripe(.199,.56,.73,[.24,2.83,2.12,2.97,2.25,1.01,.07],dove,.09)
    stripe(.259,.451,.56,[.1,.84,1.04,.91,.06],white)
    stripe(.585,.793,.84,[.15,1.38,2.33,2.91,3.76,1.08,.13],dove,-.17)
    stripe(.609,.688,1.04,1.26,warm)
    stripe(.198,.704,.21,.81,graphite,-.07)
    stripe(.255,.706,2.69,[.15,.61,.76,.49,.67,.84,.03],graphite)
    stripe(.23,.413,2.36,.71,burnt,.24)
    stripe(.62,.788,2.61,.74,burnt,-.15)
    stripe(.692,.878,1.31,.74,burnt,-.46)
    stripe(.207,.334,4.37,1.14,warm)
    stripe(.503,.803,5.49,.81,burnt)
    for(let i=0;i<14;i++){
      const t=.29+.41*Math.abs(sin(i*291.72))
      const p=crown.point(t,1.46+.49*cos(i*19.4),.36)
      oval(p,.49+.47*abs(sin(i)),.38,.51,i%4?burnt:warm,null,7)
    }
    for(const i of [-1,0,1]){
      const a=i*.226
      const coords=[[a,.021],[a-.012,.119],[a-.027,.261],[a-.029,.394],[a-.016,.536]].map(([u,b],j)=>{
        const p=section(u,b)
        p.z-=j*4-3.9*sin(j*PI/2)
        if(j===4)p.y=seatY
        return p
      })
      const slat=bentwood(tools,coords,[[.041,.029],[.064,.031],[.054,.031],[.051,.028],[.047,.027]].map(r=>r.map(v=>v*width)),oak,.5)
      slat.stripe(.081,.932,.58,.73,graphite,.18)
      slat.stripe(.171,.792,2.57,.79,burnt)
      slat.stripe(.132,.381,1.24,1.3,warm,-.18)
      slat.stripe(.268,.661,4.86,.74,burnt)
    }
    turned(cx,seatZ,[[seatY+6,.01],[seatY+5,radius*.56],[seatY+12,radius*.9],[seatY+10,radius*.985],
      [seatY+1,radius],[seatY-16,radius*.968],[seatY-23,radius*.892],[seatY-24,.01]],cedar)
    hoop(cx,seatY-4,seatZ,radius,radius,2.9,oak)
    hoop(cx,seatY-17,seatZ,radius*.939,radius*.939,1.21,burnt)
    // Four slightly splayed, tapered legs. The stretchers meet each leg
    // at its actual position rather than stopping inside the seat.
    const leg=(u,v,t)=>V(cx+u*radius*(.59+.14*t),lerp(seatY-11,floorY,t),seatZ+v*radius*(.59+.14*t))
    for(const u of [-1,1])for(const v of [-1,1]){
      beam(leg(u,v,1),leg(u,v,0),10.1,oak,15.7)
      beam(leg(u,v,1),leg(u,v,.965),10.7,lead,10.8)
      beam(leg(u,v,.13),leg(u,v,.17),15.42,cedar,15.1)
      const t=v===1?.531:.649
      if(u===-1)beam(leg(u,v,t),leg(1,v,t),7.16,cedar)
      if(v===-1)beam(leg(u,v,.525),leg(u,1,.525),7.21,oak)
    }
  }
  chair(29,742,707,411)
  chair(728,760,672,486)
  // The sitter's stool is lower than the guest chairs. Its upholstery
  // has a shallow saddle under the drape and a rolled, piped perimeter.
  turned(900,-138,[[-213,.01],[-213,74],[-211,138],[-207,164],[-211,181],[-224,187],[-242,184],[-249,177],[-251,.01]],claret)
  hoop(900,-221,-138,186,186,2.6,rosewood)
  hoop(900,-243,-138,184,184,1.34,burnt)
  turned(900,-138,[[-244,168],[-252,171],[-263,166],[-271,89],[-279,48],[-285,42]],rosewood)
  turned(900,-138,[[-276,43],[-288,48],[-297,41],[-308,27],[-433,27],[-436,35],[-498,35],
    [-504,42],[-515,52],[-532,125],[-542,151],[-552,155],[-555,145],[-555,.01]],nickel)
  hoop(900,-440,-138,34,34,3.76,lead)
  hoop(900,-550,-138,155,155,3.3,lead)
  beam(V(900,-284,-138),V(968,-296,-34),3.85,lead)
  oval(V(970,-296,-31),11,7,15,dark)
}

export function floor({grid,nib}){
  const boards=tone('#292534','#131422',.089)
  const joints=ink('#1f1925')
  const g=grid(98,94,boards,(u,v)=>V(lerp(-1800,2890,u),floorY,lerp(-2510,2360,v)),false)
  stain(g,(x,z)=>{
    const dist=(x0,z0,w,d)=>(x-x0)**2/(w*w)+(z-z0)**2/(d*d)
    const seat=dist(900,-138,365,280),bar=dist(800,291,1686,264)
    const foot=Math.min(dist(728,630,261,272),dist(298,672,225,221))
    return Math.max(0,1-Math.min(seat,bar,foot))
  })
  for(let i=0;i<29;i++){
    const x=-900+i*121
    nib([V(x,floorY+.39,-2220),V(x+1,floorY+.49,570),V(x,floorY+.39,1990)],1.28,joints,2)
  }
}
