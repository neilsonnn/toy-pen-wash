import { CatmullRomCurve3,Group,MathUtils,Quaternion,Vector3 } from 'three'
import { profile } from './humanoid.js'
import { ink, paint } from './paint.js'

const { sin, cos, PI, abs, pow } = Math
const tau=PI*2
const V=(...args)=>new Vector3(...args)
const mix=(a,b,t)=>a+(b-a)*t
const bell=(x,w)=>Math.exp(-((x/w)**2))
const tint=(color,shadow,highlight,spec=.13)=>paint(color,{region:'hair',shadow,highlight,spec})
const crown=tint('#24232a','#15161b','#524f60')
const fringe=tint('#23222a','#16161d','#494753')
const black=tint('#1c1d23','#121217','#3c4059')
const jet=tint('#17171b','#0e0f14','#4b4b55')
const highlight=ink('#757fa1'),inkBlue=ink('#3f4759'),umber=ink('#18171f')
// Both portraits share the same meshes. The light in the over-shoulder
// painting is cooler across the combed part, fading to black in the tail.
export const coolerHair=new Map([
  [crown,tint('#353d4b','#252835','#697791')],
  [fringe,tint('#303847','#1d2330','#60718e')],
  [highlight,ink('#58627b')]
])

const samples=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)))

export const hairDefaults=Object.freeze({fringeLength:1,fringeWidth:1,crownVolume:1,tailLength:1,tailVolume:1})

// The crown is fluted along the direction of the comb. Its complex hairline
// lifts over the ears and returns down to the nape behind the ear cartilage.
export function dressHair({head,tail,patch,stroke,sides,seam,shape}, options={}) {
  const {fringeLength,fringeWidth,crownVolume,tailLength,tailVolume}={...hairDefaults,...options}
  const blue=tint('#7c8cb0','#697895','#b2bcdc',.18)
  const strand=(space,m,pts,w=.052)=>stroke(space,m,pts,w)
  const rim=a=>{
    const t=abs(a)
    return 1.31+.094*bell(t-.193,.26) +.196*bell(t-.857,.213)+.42*bell(t-1.181,.299)+
      .113*bell(t-1.51,.22)+.918/(1+Math.exp((1.69-t)*21))+
      .073*bell(t-2.28,.342)+.012*sin(21*t)*bell(t-2.2,.52)
  }
  function cap(a,b,d=0){
    const q=sin(b)
    const part=.372*bell(sin(a-.44)*q,.095)*bell(b-.45,.49)
    const roll=.245*bell((a+.18)*q,.419)*bell(b-.55,.377)
    const r=(crownVolume-1)*7+.134*sin(a*8+.14*sin(9*b))*q+d+roll-part
    const temple=.14*sin(11*a+.26*cos(8*b))*Math.sin(b*2.31)
    return V((9.05+r+temple)*sin(a)*q,3.08+(11.17+r)*cos(b),-.31+(9.65+r)*cos(a)*q)
  }
  patch(head,crown,132,36,(u,v)=>{
    const a=tau*(u-.5)
    return cap(a,rim(a)*v)
  },true,(p,u,v)=>MathUtils.smoothstep(abs(u-.5),.231,.388)*MathUtils.smoothstep(v,.61,.97)*.74)
  // Round the cap into the scalp rather than leaving a cut edge at the
  // temple. A small turn of the root remains visible beneath the bangs.
  patch(head,black,132,9,(u,v)=>{
    const a=tau*(u-.5)
    return cap(a,rim(a)+.035*sin(v*PI),-2.87*v)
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
  const brow=new Group(), templeLock=new Group()
  brow.name='Fringe · brow'
  templeLock.name='Fringe · temple'
  head.add(loose,brow,templeLock)
  // Each lock curls under at the ends. The exposed blue return is a
  // separate surface and only shows at the turned silhouette.
  // Fringe section laid out from the far temple to the part. Each row
  // locates one cutting point (order, X, Z) around the sweep of the brow.
  const bank=profile([
    [-1.38,-8.51,2.85],[-1.18,-9.29,4.68],[-1.0,-9.62,6.81],[-.87,-9.37,8.637],
    [-.76,-8.669,10.123],[-.63,-7.93,11.305],[-.51,-6.742,11.586],
    [-.41,-5.42,11.25],[-.32,-4.09,10.28],[-.2,-2.73,9.72],
    [0,0,9.29],[.21,2.2,9.07],[.47,4.47,8.11],[.63,5.52,7.28],[.82,6.47,6.31]
  ])
  const ends=[
    [-1.35,-1.125,-.31],[-1.18,-.994,-.926],[-1.057,-.87,-.457],
    [-.91,-.746,-.496],[-.765,-.624,-.706],[-.65,-.553,-.991],
    [-.572,-.494,-.592],[-.527,-.413,-.47],[-.422,-.362,-.317],
    [-.328,-.255,.61],[-.274,-.23,.821],[-.146,.011,.684],
    [-.012,.032,.917],[.11,.165,.623],[.166,.335,.846],[.306,.454,.884],
    [.419,.542,.961],[.566,.66,.749],[.69,.749,.841],[.721,.802,.732]
  ]
  // Shorten at the tip only. This leaves the attachment to the scalp
  // undisturbed and keeps the undersides continuous as length changes.
  const edgeY=(y,t)=>y+(1-fringeLength)*6.9*t*t
  const arch=(e,t,d,y)=>{
    const a=mix(e*.496+.102,e,Math.min(1,pow(t,.84)*1.02))+.035*sin(PI*t)
      +.017*sin(e*12.59+1.134)*sin(t*PI)
    const [x,z]=bank(a)
    const b=mix(.207,Math.acos((y-3.03)/11.16),t)
    const h=sin(b)
    const width=1+(fringeWidth-1)*h*t
    const press=.32*sin(t*PI)-.35*pow(t,8)
    const far=Math.min(1,Math.max(0,-a*2.41))
    const fold=Math.pow(t,3.4)
    const tuck=Math.exp(-(((t-.491)/.21)**2))
    const low=Math.exp(-(((t-.944)/.19)**2))
    const sweep=1-far*(.091*(1-fold)+.104*tuck-.038*low)
    const under=bell(a+.55,.286)*(.692*bell(t-.79,.141)-.17*pow(t,9))
    // The combed root follows crown growth while the cut stays above the eyes.
    d+=(crownVolume-1)*8*(1-MathUtils.smoothstep(t,.54,.93))
    return V((x*(1-far*(.181*(1-fold)+.122*tuck))+(press+d)*sin(a))*h*width+.32*(1-t),
      edgeY(3.03+(11.16+d)*cos(b),t),
      -1.15+under+(z+1.27+press+.14*sin(PI*t)+d*cos(a))*h*sweep)
  }
  for(const [i,[lo,hi,y]] of ends.entries()){
    const group=i<9?loose:brow
    const split=[0,4,5,7,10,11,13,17].includes(i)
    const width=hi-lo
    const thickness=.34+Math.min(1,width*5)*.44
    function lock(u,t,d=0){
      const tip=MathUtils.smoothstep(t,.615,1)
      const gather=split?.166*tip:.021*tip
      const cut=(u-.5)*(.597*sin(i*7.5)-.28)
      const edge=mix(lo,hi,gather+(1-2*gather)*u)
        +.017*sin(4.21*t+2.77*i)*tip+.033*sin(PI*t)*cos(i*.814)
      const offset=.141*sin(u*PI)+.097*sin(i*3.64)-.26*abs(2*u-1)**3*width
      const nick=.067*cos(u*PI*2.37+i*.27)+.037*sin(i+u*14)
      return arch(edge,t,d+offset,y+cut+nick)
    }
    patch(group,i%5===1?black:fringe,8,32,(u,t)=>lock(u,t))
    const lining=i<9?blue:black
    // A lock has a painted face, a narrower lining, a rolled cut and
    // both side walls. The lock tapers through its last few centimeters.
    const shell=(u,t,v)=>{
      const roll=sin(v*PI)*.008
      return lock(mix(u,.5,.17*v),t+roll*t**4,-thickness*v*(1-.55*t**4))
    }
    patch(group,lining,8,32,(u,t)=>shell(u,1-t,1))
    patch(group,lining,8,5,(u,t)=>shell(u,1,t))
    patch(group,black,8,2,(u,t)=>shell(u,0,t))
    for(const e of [0,1])patch(group,black,4,32,(u,t)=>shell(e,t,u))
    for(let k=0;k<(split?3:1);k++){
      const x=.12+.323*k+.06*cos(i+k)
      const length=(.14+.397*sin(i*.743+k)**2)
      const tip=1+.012*sin(1.62*i+2.1*k)**2
      strand(group,k===1&&i%3===0?inkBlue:umber,samples(10,t=>
        lock(x+.037*sin(t*PI*1.63+i+k),tip-length*(1-t),.056)),k===1?.045:.059)
    }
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
  // These secondary clumps arc over the part. Each tapers to an
  // irregular point, allowing a few fine slivers of skin at the brow.
  for(const [center,width,y,bend] of [
    [-.314,.124,.582,.047],[-.188,.069,1.47,-.016],[-.113,.053,.387,.069],
    [-.026,.068,.491,.045],[.054,.047,1.68,.042],[.124,.064,.421,-.026],
    [.195,.087,.526,.027],[.228,.078,.699,.037],[.263,.057,.538,.041],
    [.368,.097,.912,.044],[.497,.066,.599,.067],[.624,.071,.63,.097],
    [.715,.094,.714,.044],[.759,.129,.091,-.032]
  ]){
    const wisp=(a,v,d=0)=>{
      const t=.31+.693*v
      const r=.024+.976*Math.sin(v*PI)**.52
      const edge=center+width*r*.5*sin(a)+bend*sin(v*PI)
      const lift=.108+.134*sin(PI*v)*cos(a)+d
      return arch(edge,t,lift,y+.123*sin(a)*r)
    }
    patch(brow,fringe,10,22,(u,t)=>wisp(tau*u,t),true)
    strand(brow,umber,samples(11,t=>wisp(1.32,.36+.64*t,.018)),.047)
  }
  // A smaller lock turns down beside the temple. Its base follows
  // the hairline behind the loose sweep, leaving the eye clear in profile.
  const temple=profile([
    [0,-5.416,10.748,3.29,.01,.01],[.33,-8.212,6.53,5.198,.781,1.801],
    [.598,-9.282,3.194,6.321,1.152,2.162],[.781,-9.278,1.32,6.181,.926,2.148],
    [.919,-8.57,.261,5.807,.633,1.419],[1,-7.869,-.39,4.843,.02,.05]
  ])
  const outer=(u,v,d=0)=>{
    const a=tau*u, [x,y,z,w,h]=temple(v)
    const swing=(.081*sin(4*a+v)+.073*cos(6*a-.27))*v*w
    return V((x+(w+d+swing)*sin(a)-.311*h*cos(a))*(.72+.28*fringeWidth),
      edgeY(y-.087*sin(a*5)*v,v),z+(h+d+swing)*cos(a))
  }
  patch(templeLock,fringe,32,32,(u,v)=>outer(u,v),true)
  patch(templeLock,blue,15,16,(u,v)=>outer(.105+.564*u,.61+.39*v,.029))
  for(const [u,w] of [[.69,.069],[.803,.087],[.907,.054],[.921,.039],[.118,.056],[.437,.064]]){
    strand(templeLock,umber,samples(15,t=>outer(u+.056*sin(PI*t),.36+.64*t,.078)),w)
  }
  for(const [i,offset] of [-.107,-.356,-.67].entries()){
    const curl=t=>{
      const p=outer(.805+.062*i,.369+.599*t,.086)
      p.x+=offset*sin(PI*t)**2
      p.y-=.433*t*t+.296*i*t
      p.z-=.45*sin(PI*t)
      return p
    }
    strand(templeLock,i===1?black:umber,samples(19,curl),[.162,.084,.051][i])
  }
  // Thin, tapered breaks at the ends of the fringe. Most of the lower
  // edge is blunt, with two separate tapered wisps on the long side.
  for(const [a,end,length,bend,w] of [[-.742,-.96,.71,-.019,.098],[-.651,-.76,.57,-.011,.086],[-.523,-.72,.69,-.034,.075],
    [-.423,-.37,.72,-.042,.14],[-.371,.027,.67,.009,.069],[-.275,.41,.72,.017,.071],[.014,.71,.66,-.011,.058],
    [.148,.31,.57,-.014,.081],[.359,.64,.51,.03,.077],[.468,.42,.43,-.023,.053],[.581,.67,.39,-.019,.067]]){
    strand(a<-.349?loose:brow,umber,samples(13,u=>arch(a+bend*u,1-length*(1-u),.12,end)),w)
  }
  for(let i=0;i<3;i++){
    const off=.17+i*.05
    strand(loose,black,samples(14,t=>arch(-.97+i*.21+.021*sin(t*PI),.33+.672*t,off+.046*sin(PI*t),-.34-i*.27)),.04+i*.03)
  }
  for(const [a,t,r] of [[-.729,.38,.13],[-.61,.36,.127],[-.492,.36,.08],[-.435,.39,.073],[-.362,.35,.072],
    [-.275,.348,.066],[-.21,.346,.069],[.017,.298,.059],[.1,.26,.072],[.139,.308,.071],[.24,.274,.11]]){
    const l=.046+.043*Math.abs(sin(a*6.3))
    strand(a<-.349?loose:brow,highlight,[arch(a+.019,t,.29,.11),arch(a,t+l*.45,.26,.11),arch(a-.014,t+l,.254,.11)],r)
  }
  // The blue underside is a single folded band inside the nine locks.
  // Sections start and end embedded in the fringe. The bundle turns
  // inwards along the brow, with narrow raised tracks left by the comb.
  const turn=profile([
    [0,.856,0,0],[.18,.97,.012,.06],[.31,1,.128,.64],
    [.405,1,.382,1.26],[.486,1,.897,1.75],[.545,1,1.413,1.8],
    [.606,1,1.873,1.48],[.69,1,2.227,.67],[.76,.997,2.22,-.137],
    [.878,.937,1.379,-.188],[.961,.872,.312,0],[1,.856,0,0]
  ])
  function curl(t,u,extra=0){
    const [root,inset,drop]=turn(t)
    const a=mix(-1.176,-.353,u)
    const end=MathUtils.smoothstep(Math.min(u,1-u),0,.147)
    const roll=(.31+.862*bell(a+.593,.29))*end
    const fringe=.12*cos(53*a)+.059*sin(121*a-.29)+.029*cos(a*249)
    const comb=fringe*roll*MathUtils.smoothstep(t,.174,.45)
    const p=arch(a,mix(.856,root,end),-.31,-.543+fringe)
    const cut=roll*inset+.061*comb
    const bend=sin(tau*(t-.25))
    p.x-=sin(a)*cut*1.09
    p.z-=cos(a)*cut
    p.y-=drop*(roll+.28*comb)
    p.y-=(extra+comb*.29)*bend
    p.z-=(extra+comb*.29)*cos(tau*t-PI*1.5)
    return p
  }
  patch(loose,blue,48,102,(u,v)=>curl(u,v),true)
  for(let i=0;i<15;i++){
    const u=.107+.056*i,from=.212+sin(i*3.1)**2*.171
    const extent=.193+cos(i*2.701)**2*.296
    strand(loose,i%4===2?inkBlue:umber,samples(18,v=>
      curl(from+v*extent,u+.024*sin(v*PI*.6+i*2.),.05)),.034+.019*(i%3===0))
  }
  for(const [u,v,t] of [[.127,.36,.448],[.324,.536,.52],[.685,.849,.538]]){
    strand(loose,umber,samples(14,x=>curl(t+.031*sin(PI*x),mix(u,v,x),.068)),.045)
  }
  for(const [a,depth,y,w] of [[-.638,.15,-.64,.17],[-.513,.17,-1.19,.098],[-.539,.14,-1.35,.115],
    [-.483,.19,-.53,.081],[-.415,.09,-1.29,.125],[-.391,.08,-.88,.111],[-.358,.19,-.96,.091],[-.346,.12,-.69,.057]]){
    strand(loose,black,samples(14,t=>arch(a-.031*sin(PI*t),.56+.44*t,depth+.031*t,y)),w)
  }
  strand(loose,umber,samples(13,t=>arch(-.844+.167*t,.39+.54*t,.18,-.16)),.038)
  strand(loose,black,samples(15,t=>arch(-.851+.146*t,.48+.5*t,.39,-.099)),.051)
  for(const s of sides){
    const sweep=(u,t,d=0)=>{
      const angle=s*(.64+2.38*u)
      const fall=Math.min(1,7*u,6*(1-u),5*(1-t))
      return cap(angle,mix(1.19+.581*sin(u*PI*1.54),.29+.74*u,t),d*fall-.18+fall*(.38+.23*sin(PI*t)))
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
    // Over the ear, a flattened ribbon rolls back on itself. The
    // wider sections lie almost horizontal across the temple. The last
    // millimetres swing forward and hook back above the lobe.
    const lock=profile([
      // t, lateral, height, depth, thickness, breadth, slope, skew
      [0,6.63,7.9,4.6,.08,.1,.11,.68],
      [.196,7.84,5.39,4.28,.71,1.66,.19,.59],
      [.348,8.28,3.61,3.89,.782,2.47,.31,.48],
      [.48,8.56,1.94,3.35,.735,2.37,.245,.411],
      [.597,8.563,.823,2.941,.64,2.364,.198,.325],
      [.69,8.39,-.102,2.664,.471,2.24,.286,.244],
      [.776,8.16,-.802,2.854,.316,1.615,.352,.221],
      [.859,7.91,-1.405,3.164,.186,.798,.241,.133],
      [.913,7.813,-1.891,2.938,.092,.264,.048,.097],
      [.978,7.761,-2.247,2.317,.045,.154,-.12,.049],
      [1,7.839,-2.253,1.803,0,0,-.153,.041]
    ])
    const sideburn=(a,t,d=0)=>{
      const [x,y,z,h,w,slope,skew]=lock(t)
      const fold=(.016*cos(11*a)+.022*sin(5*a+.7*t))*sin(PI*t)
      const front=w*sin(a)
      const edge=(h+fold)*cos(a)+d
      const loft=(crownVolume-1)*7*(1-MathUtils.smoothstep(t,.46,.904))
      return V(s*(x+skew*front+edge-.084*front*front+loft),y+slope*front+.217*edge,
        z-front+.403*edge+.236*loft)
    }
    patch(head,crown,36,53,(u,t)=>sideburn(tau*u,t),true,
      (p,u,t)=>.168+.27*t+.12*cos(tau*u))
    for(const [a,start,end,weight,m] of [[-1.22,.21,.718,.059,umber],[-.79,.22,.814,.057,seam],
      [-.52,.368,.839,.049,inkBlue],[-.27,.702,.994,.067,umber],[.28,.274,.81,.04,inkBlue],
      [.89,.2,.996,.065,seam],[1.09,.43,.812,.068,black]]){
      strand(head,m,samples(20,t=>sideburn(a+.137*sin(t*PI),mix(start,end,t),.055)),weight)
    }
    for(let i=0;i<4;i++){
      const a=1.321-.124*i
      strand(head,i===1?highlight:umber,samples(13,t=>sideburn(a-1.23*t,.57+.072*i+.143*t,.068)),.043+.007*i)
    }
    // These fine parallel strokes follow the comb above the tapered end.
    for(let j=0;j<5;j++){
      const y=.503+.064*j
      strand(head,j===2||j===4?inkBlue:umber,samples(17,t=>
        sideburn(mix(-1.12,.85,t),y+.062*sin(PI*t)-.022*t,.059)),j===4?.052:.041)
    }
    const long=s===1
    const tendril=nodes=>nodes.map(([x,y,z])=>{
      const p=V(s*x,y,z)
      const fit=shape(p.clone())
      const follow=MathUtils.smoothstep(y,-10,-6.9)
      p.x+=s*follow*Math.max(0,s*(fit.x-p.x))
      return p.toArray()
    })
    const p=tendril(long?
      [[4.43,9.3,6.9],[6.32,5.5,7.59],[7.021,1.1,6.31],[6.91,-2.1,5.741],
       [5.94,-5.15,4.786],[4.82,-8.25,4.51],[3.126,-9.743,5.081]]:
      [[6.23,6.61,5.1],[8.05,1.56,2.931],[8.41,-1.81,2.23],[8.17,-4.78,2.16],
       [8.38,-6.74,2.514],[8.732,-8.46,2.338]])
    const glint=(path,w,d)=>strand(head,inkBlue,path.map(([x,y,z])=>[x+.063*s,y+.012,z+d]),w)
    strand(head,umber,p,long?.174:.122)
    glint(p,long?.108:.072,.083)
    const wisp=tendril(long?
      [[6.11,6.35,7.72],[6.89,3.35,7.018],[7.2,-.37,6.061],[6.69,-4.066,4.253],
       [5.852,-6.39,2.726],[5.41,-7.76,1.103],[4.77,-8.236,.147]]:
      [[6.262,6.33,5.51],[8.32,.744,2.691],[8.47,-2.443,2.227],
       [8.06,-4.28,2.136],[7.902,-6.74,2.18],[7.03,-8.365,1.942]])
    // The free lock has a broad painted face and a fine return edge.
    // Its elliptical section reads as a hairline straight on and opens
    // into a ribbon on the turn. All angles see the same twisting hair.
    const path=new CatmullRomCurve3(wisp.map(p=>V(...p)))
    const ribbon=(a,t,d=0)=>{
      const tangent=path.getTangent(t)
      const axis=V(s*(.39+.16*sin(PI*t)),.014,1).projectOnPlane(tangent).normalize()
      const normal=tangent.clone().cross(axis).multiplyScalar(-s)
      const weight=.03+.97*sin(PI*t)**.49
      return path.getPoint(t)
        .addScaledVector(axis,weight*cos(a)*(long?.142:.088))
        .addScaledVector(normal,weight*(sin(a)*.047+d))
    }
    patch(head,umber,10,42,(u,t)=>ribbon(tau*u,t),true)
    patch(head,inkBlue,6,35,(u,t)=>ribbon(.863+u*1.536,t,.016))
    if(long)strand(head,black,[[5.52,-7.48,1.42],[5.29,-7.96,.71],[4.762,-8.35,.043],[4.64,-8.473,-.359]],.049)
    if(long){
      strand(head,umber,tendril([[5.94,6.75,7.49],[6.94,2.99,6.79],[7.33,.08,6.03],
        [6.91,-2.77,5.89],[6.04,-5.26,4.99]]),.051)
      strand(head,umber,tendril([[4.72,-8.233,4.581],[4.452,-8.85,4.67],
        [4.124,-9.376,4.43],[3.563,-9.823,4.439]]),.048)
    }
    strand(head,black,[[6.6*s,.54,-4.48],[6.8*s,-2.94,-4.57],[5*s,-5.97,-4.49],[5.11*s,-8,-5.37]],.088)
    // Short temple hairs tuck behind the helix and converge into the
    // bound mass below the ponytail. A few fine strands leave the nape.
    for(let i=0;i<7;i++){
      const a=1.712+i*.039
      const k=.04+.068*cos(i*.93)**2
      strand(head,umber,samples(9,t=>cap(s*(a+t*.34),rim(a)-.056+k*sin(t*PI)-.214*t*t,.109)),.054+.025*sin(i*4.151))
    }
    // A lock begins just behind the ear, fans out around the occiput
    // and disappears under the band. Sink its two edges into the cap.
    for(let k=0;k<5;k++){
      const start=1.716+k*.161
      const nape=(u,t,d=0)=>{
        const a=mix(start+.203*u,2.88+.108*u,t)+.104*u*sin(t*PI)
        const radius=sin(PI*u)**.58
        const f=sin(PI*t)
        const y=mix(rim(a)-.022,1.21-.118*u,t**1.63)
          +(.094-.038*k-.18*u)*f+.034*radius*f
        const lift=radius*f**.59
        return cap(s*a,y,-.083+lift*(.275+.223*sin(PI*t))+d*lift)
      }
      patch(head,k%2===0?black:jet,12,29,(u,t)=>nape(u,t),false,(_,u,t)=>.5*(1-t)*(1-u))
      strand(head,k===2?inkBlue:umber,samples(16,t=>nape(.32+.151*sin(t*PI),.034+.88*t,.072)),.061)
      if(k===1||k===4)strand(head,inkBlue,samples(12,t=>nape(.62-.26*t,.194+.297*t,.091)),.062)
    }
    for(let j=0;j<2;j++){
      const q=.458*j
      strand(head,black,[[5.9*s,-2.74,-4.49],[5.24*s,-4.56-q,-5.48],
        [4.16*s,-5.53-1.23*q,-7.62],[3.84*s,-5.26-q,-9.21],[3.11*s,-2.35+q,-10.25]],.033+.009*j)
    }
    for(let j=0;j<5;j++){
      const a=1.41+.12*j
      const b=rim(a)-.12-.066*j
      strand(head,j===2?inkBlue:umber,samples(18,t=>cap(s*mix(a,2.88,t),
        mix(b,.99+.046*j,t)+.184*sin(PI*t),.096)),j===1?.066:.045)
    }
  }
  // The short hair at the nape rolls back up into the tie. Follow the
  // bend from behind each ear, including the concave underside which
  // comes into view as the raised shoulder clears the face.
  const tuck=profile([
    [0,6.34,-1.45,-2.1,.14,.11],[.129,6.424,-2.739,-2.72,.77,.64],
    [.256,5.724,-3.743,-3.762,1.38,.74],[.397,4.89,-3.946,-5.99,1.84,1.04],
    [.538,3.62,-3.27,-7.74,2.32,1.25],[.656,2.91,-2.66,-8.82,2.49,1.27],
    [.827,1.71,.13,-9.28,2.57,1.18],[1,.62,5.98,-8.71,1.97,.174]
  ])
  for(const s of sides){
    const rolled=(a,t,lift=0)=>{
      const [x,y,z,w,h]=tuck(t)
      const [,dy,dz]=tuck(Math.min(t+.003,1))
      const [,py,pz]=tuck(Math.max(0,t-.003))
      const length=Math.hypot(dz-pz,dy-py)
      const v=a-.28*sin(PI*t)
      const comb=(.064*sin(7*a+.245*t)+.037*sin(11*a))*sin(PI*t)
      const r=(h+comb+lift)*cos(v)
      const inside=MathUtils.smoothstep(t,.159,.385)*(1-MathUtils.smoothstep(t,.739,.94))
      const width=mix(w,Math.max(x+.12,w),inside*Math.max(0,-sin(v)))
      return V(s*(x+(width+comb+lift)*sin(v)),y+r*(dz-pz)/length,z+r*(py-dy)/length)
    }
    patch(head,black,36,48,(u,v)=>rolled(tau*u,v),true,(_,u,t)=>
      .76*MathUtils.smoothstep(t,.19,.465)+.19*(1-cos(tau*u)))
    for(const [a,b,e,m,width] of [[.28,.06,.53,seam,.08],[.51,.18,.594,inkBlue,.056],
      [.78,.16,.72,umber,.089],[.91,.35,.86,inkBlue,.048],[1.22,.11,.55,seam,.061],
      [1.49,.154,.47,seam,.083],[1.29,.212,.464,inkBlue,.048],[1.71,.207,.395,umber,.103]]){
      strand(head,m,samples(16,t=>rolled(a+.11*sin(t*PI),mix(b,e,t),.082)),width)
    }
  }
  // The gathered roots follow the head. Narrow the bundle where it
  // goes under a pair of wrapped cords, then open it into the moving tail.
  const gathered=profile([
    [0,2.8,3.13,0,5.7,-6.41],[.25,3.91,3.64,.34,5.53,-7.98],
    [.51,3.61,3.38,.71,5.89,-9.23],[.71,3.11,2.92,.95,6.23,-10.23],
    [.86,2.61,2.45,1.07,6.35,-11.31],[1,.01,.01,1.13,6.21,-12.94]
  ])
  const root=(a,t,d=0)=>{
    const [w,h,x,y,z]=gathered(t)
    const curl=a+.34*t+.039*sin(7*a+.9)
    const r=(.074*sin(9*a)+.104*cos(6*a-.46))*sin(PI*t)+d
    return V(x+(w+r)*sin(curl),y+(h+r)*cos(curl),z)
  }
  patch(head,black,58,22,(u,v)=>root(tau*u,v),true)
  for(let j=0;j<16;j++){
    const a=tau*j/16
    strand(head,j%6===1?inkBlue:umber,samples(15,t=>root(a,.078+.72*t,.058)),j%4===1?.071:.051)
  }
  const band=tint('#26212d','#121018','#393548',.07)
  for(const t of [.659,.72]){
    const cord=(a,u,d=0)=>{
      const t0=t+.029*sin(a+.7)+.008*sin(5*a)
      return root(a,t0+.043*sin(u),.092+.175*cos(u)+d)
    }
    patch(head,band,60,10,(u,v)=>cord(tau*u,tau*v),true)
    strand(head,seam,samples(57,u=>cord(tau*u,.71,.069)),.067)
    for(const a of [1.04,4.49,5.29])strand(head,inkBlue,samples(9,u=>cord(a+.34*u,.071,.048)),.062)
  }
  // The pony sits in its own inertial frame. Twist the pencil work
  // around the bell of the lower section, then sweep the tips inward.
  const pony=profile([
    [-29,.001,.001,1.46,-2.83],[-28.59,.89,1.04,1.87,-2.87],[-27.1,2.37,2.41,2.29,-3.01],
    [-25,3.48,3.67,2.18,-3.59],[-21,4.21,4.49,1.84,-3.62],[-16,4.12,4.71,1.56,-3.91],
    [-11,3.81,3.83,1.31,-4.16],[-6.5,3.56,2.98,1.42,-3.17],[-3.5,3.41,2.28,1.09,-2.74],
    [.2,3.31,2.14,1.06,-1.98],[2.66,2.31,1.84,.71,-1.81],[3.47,.98,.91,0,-2.21],[3.81,.012,.012,0,-2.37]
  ])
  function fall(a,y,d=0){
    const [w,h,x,z]=pony(y)
    const twist=.43*sin(.152*y)+.026*y
    const flute=(.149*sin(7*a-.067*y)+.066*sin(11*a+.7))*Math.min(1,w*.7)
    const t=a+twist
    // Leave a little air under the tie. The shoulder side rolls away
    // from the falling ends, keeping the outer contour full.
    const roll=bell(y+10,6.4)*MathUtils.smoothstep(-y,0,6)
    const hook=bell(y+22.3,6.7)
    return V(x+((w+flute)*tailVolume+d)*sin(t),y<0?y*.98*tailLength:y,
      z-.59*roll-.97*hook+((h+flute-.79*roll-.84*hook)*tailVolume+d)*cos(t))
  }
  patch(tail,jet,78,80,(u,v)=>fall(tau*u,mix(-29,3.81,v)),true,
    (_,u,v)=>.061+.24*(1-v)*sin(tau*u*5+v)**2+.23*bell(u-.053,.229))
  for(let i=0;i<21;i++){
    const a=i*tau/21
    const top=2.7-6*sin(i*1.77)**2
    const end=-28.86+3.5*sin(i*2.26)**2
    strand(tail,i%6===0?inkBlue:umber,samples(19,t=>fall(a+.127*sin(t*PI),mix(top,end,t),.071)),i%3===0?.062:.043)
  }
  // Taper smaller bundles over the main fall. They share its twisting
  // frame but release at different heights. Use an elliptical section
  // so that the dark reverse is also a solid lock on the turn.
  const pewter=ink('#343a4b')
  const lead=tint('#22232c','#11111a','#3c4051',.056)
  function tress(m,angle,from,to,sweep,volume,latitude,light){
    const point=(a,t,d=0)=>{
      const sway=sin(t*PI)
      const gather=Math.max(0,sway)**.66
      const y=mix(from,to,t)
      const path=angle+sweep*sway+.14*sin(2.9*t+.71)
      const u=path+latitude*gather*sin(a)
      const separation=volume*sway*(.54+.86*t)-.19
      return fall(u,y,separation+gather*.48*cos(a)+d)
    }
    patch(tail,m,16,39,(u,t)=>point(tau*u,t),true,
      (_,u,t)=>.53*sin(PI*u)**2+.13*t)
    strand(tail,seam,samples(22,t=>point(1.09,.053+.914*t,.045)),.062)
    strand(tail,pewter,samples(24,t=>point(-.71+.19*t,.19+.732*t,.053)),.047)
    if(!light)return
    for(const [offset,len,w] of [[.28,.082,.074],[.36,.143,.049],[.51,.044,.085]]){
      strand(tail,inkBlue,samples(9,t=>point(offset,light+t*len,.053)),w)
    }
  }
  tress(black,-1.54,2.92,-28.43,-.47,.51,.39,.33)
  tress(jet,1.91,2.21,-28.81,.27,.57,.283,.26)
  tress(lead,3.18,3.13,-28.62,-.39,.327,.279,.149)
  tress(jet,-2.62,-1.74,-28.46,.43,.684,.237,0)
  tress(black,-.38,-6.89,-28.91,-.42,.35,.28,0)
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
  // A separated pair at the inside of the turn. Their sections rotate
  // from edge-on at the root to broad wedges over the shoulder.
  function tip(material,rows,tilt){
    const path=profile(rows)
    const lock=(a,t,d=0)=>{
      const [x,y,z,w,h]=path(t)
      const angle=tilt*sin(PI*t)
      const u=(w+d)*sin(a),v=(h+d)*cos(a)
      return V((x+u*cos(angle)-v*sin(angle))*tailVolume,y*tailLength,
        (z+v*cos(angle)+u*sin(angle))*tailVolume)
    }
    patch(tail,material,16,32,(u,v)=>lock(tau*u,v),true)
    strand(tail,umber,samples(16,t=>lock(1.05,t,.035)),.057)
    strand(tail,pewter,samples(18,t=>lock(-.69,.11+.79*t,.036)),.043)
  }
  tip(jet,[[0,1.04,-6.4,-3.11,.014,.013],[.27,1.47,-12,-1.88,.95,.71],
    [.55,1.46,-18,.16,1.07,.49],[.82,1.64,-22.36,.85,.64,.52],
    [1,1.91,-25.13,.42,.012,.018]],-.54)
  tip(black,[[0,3.01,-8.32,-3.6,.012,.015],[.37,3.33,-15.4,-1.44,1.2,.62],
    [.66,3.37,-20.07,-.23,1.09,.56],[.89,3.47,-24.44,-.19,.72,.51],
    [1,3.21,-26.84,-1.16,.02,.008]],.45)
  tip(lead,[[0,2.29,-10.35,-6.24,.018,.015],[.32,2.92,-17.34,-8.06,.78,.35],
    [.63,3.51,-23.36,-8.65,.79,.31],[.86,3.66,-27.41,-7.82,.54,.26],
    [1,3.53,-29.45,-6.28,.017,.014]],-.206)
  const outside=(m,positions,w)=>strand(tail,m,positions.map(([x,y,z])=>[x*tailVolume,y*tailLength,z*tailVolume]),w)
  outside(inkBlue,[[3.1,-5,-4.12],[5.39,-14,-5.91],[6.6,-21.3,-5.7],[5.91,-26,-4.4],[3.44,-28.64,-4.69]],.147)
  outside(black,[[-1.8,-6,-4.93],[-3.6,-16,-4.68],[-3.46,-23,-4.62],[-2.82,-25.34,-4.63]],.098)
  outside(pewter,[[1,1,-3.7],[2,-8,-6.53],[3.15,-16,-8.46],[3.33,-24.18,-8.74],[3.59,-27.2,-7.93],[3.57,-29.54,-6.31]],.201)
  outside(black,[[3.06,-11,-6.87],[4.26,-16.83,-8.59],[4.62,-22.13,-9.48],[4.22,-24.35,-9.49],[3.67,-25.55,-9.11]],.055)
  outside(inkBlue,[[2.68,-16,-8.46],[3.14,-20.78,-8.54],[3.28,-24.18,-8.21],[2.75,-26.61,-7.78]],.136)
  outside(seam,[[2.2,-9.2,-6.16],[3.26,-15.68,-8.17],[3.63,-19.6,-8.79],[3.83,-23.2,-8.55],[3.38,-25.43,-8.11]],.053)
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
  lock.scale.y=.673+.481*drop-.024*Math.max(0,forward.y)
  lock.position.y=(1-lock.scale.y)*10.75
  lock.position.x=.17*(drop-.63)+.632
  const yaw=Math.atan2(forward.x,forward.z)
  const phase=t+(back?1.97:0)
  const carry=.49*(yaw-(back?-1.36:-.54))
  orient(tail,facing((back?-1.45:-.58)+carry+.031*sin(phase*.77-.5),
    (back?-.04:.091)+.018*cos(phase*1.69-.41),
    (back?.26:.086)+.033*sin(phase*1.09-.81)-.24*carry))
}
