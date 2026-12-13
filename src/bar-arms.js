import * as T from 'three'
import { V, mix, sat, bell, sin, cos, tau } from './boss-tools.js'
import { pt, skin, skinWarm, pen, soft, white, shine, glass } from './bar-rig.js'
import { paint } from './paint.js'

const { smoothstep }=T.MathUtils
const pearl=paint('#ffe9d8',{region:'skin',shadow:'#d59888',spec:.27,glaze:true})
const nail=paint('#f9c6bb',{region:'detail',shadow:'#d28f82',spec:.19})
const strip=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const world=(w,key)=>w.joints[key].getWorldPosition(V())

// A shallow impression in the fleshy pad underneath the jaw. Use an
// ellipsoid fitted to the actual chin in the rest pose and ease off into
// the surrounding skin so there is no sharp line at the contact patch.
function chinSeat(p){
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

// A section runs from one anatomical edge to the other. The last columns
// are the depth, depth radius and twist across the arm. The side resting on
// the counter is flattened before projection to keep contact at every depth.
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
function loft(w,rows,chain,dir=-1,flatten=false){
  const offset=world(w,chain[0][0]),n=rows.length-1
  w.bind(chain[0][0])
  function surface(t,a,lift=0){
    const [x,y,X,Y,z,d,tilt]=sample(rows,t)
    const h=cos(a),f=sin(a)
    const u=.5-.5*h
    let py=mix(y,Y,u)
    if(flatten&&py>662)py=Math.min(669.96,py+(py-662)*.45)
    const p=pt(mix(x,X,u),py,z+d*f+tilt*h)
    if(lift){
      const center=pt(.5*(x+X),.5*(y+Y),z)
      p.addScaledVector(p.clone().sub(center).normalize(),lift)
    }
    if(chain[0][0].startsWith('Right'))chinSeat(p)
    return p.sub(offset)
  }
  const build=(m,nu,nv,fn)=>{
    w.bind(chain[0][0])
    const chart=[]
    const g=w.mesh(m,nu,nv,(u,v)=>{
      const params=fn(u,v)
      chart.push(params[0])
      return surface(...params)
    })
    weights(w,g,chart,chain)
    return g
  }
  build(skin,44,n*5,(u,v)=>[n*v,dir*tau*u])
  return {
    surface,
    wash(rows,m=skinWarm){
      build(m,12,(rows.length-1)*5,(u,v)=>{
        const [t,a,b]=sample(rows,v*(rows.length-1))
        return [t,mix(a,b,u),.71]
      })
    },
    edge(key,points,width=1,m=pen){
      w.bind(key)
      const shift=offset.clone().sub(world(w,key))
      w.line(strip((points.length-1)*6,v=>{
        const [t,a]=sample(points,v*(points.length-1))
        return surface(t,a,.84).add(shift)
      }),width,m,1)
    }
  }
}

// The near deltoid, triceps and palm share a single continuous envelope.
// The elbow is resting almost flat and the wrist turns toward the tumbler.
function nearArm(w){
  const arm='Left arm',elbow='Left elbow',hand='Left hand'
  const shell=loft(w,[
    [939,415,939,415, 71, 0,0],
    [915,407,954,433, 77,29,1],
    [896,406,958,456, 84,43,3],
    [879,412,951,479, 89,51,4],
    [867,423,931,498, 94,53,3],
    [854,446,912,508,103,49,1],
    [838,477,894,530,117,44,2],
    [804,511,865,558,134,39,2],
    [766,545,827,588,152,36,1],
    [732,577,792,625,170,34,1],
    [710,605,764,650,187,33,1],
    [700,618,741,666,194,32,0],
    [679,615,715,670,197,32,0],
    [656,619,673,669,198,30,0],
    [633,627,636,668,199,25,0],
    [609,635,606,668,199,22,0],
    [584,638,586,668,200,22,0],
    [567,636,568,668,201,26,1],
    [548,634,548,668,201,30,2],
    [533,636,534,665,201,31,3],
    [525,641,524,660,201,27,2],
    [520,650,520,650,201, 0,0]
  ],[[arm],[elbow,8.4,10.9],[hand,14.2,16.3]],-1,true)
  shell.edge(arm,[[3,.18],[4,.13],[5,.09],[6,.15],[7,.14],[8,.1],[9,.14],[10,.09]],1.19)
  shell.edge(arm,[[4,2.95],[5,3.04],[6,3.01],[7,3.05],[8,3.02],[9,3.02],[10,3.05]],1.25)
  shell.edge(arm,[[1,.1],[2,.18],[3,.24],[4,.25]],1.42,white)
  shell.edge(elbow,[[10.4,.2],[11,.1],[12,.1],[13,.08],[14,.11]],1.04)
  shell.edge(elbow,[[12.78,1.83],[12.53,1.62],[12.23,1.51]],.97)
  shell.wash([[10.75,.04,.19],[11,.02,.87],[12,-.3,1.03],[13,.12,.89],[14,.45,.49]],pearl)
  shell.wash([[2.12,.21,.24],[3,.09,.79],[4,.08,.91],[5,.34,.5],[5.7,.38,.39]])
  shell.edge(hand,[[17.8,1.48],[18.65,1.34],[19.25,1.46]],.62,soft)
  shell.edge(hand,[[18.5,3.91],[18.24,4.7],[18.71,5.33]],.79,soft)
}

function farArm(w){
  const arm='Right arm',elbow='Right elbow',hand='Right hand'
  const upper=loft(w,[
    [731,490,731,490,-141, 0,0],
    [718,464,736,523,-140,33,0],
    [689,455,719,543,-135,48,0],
    [663,462,692,525,-126,45,1],
    [639,478,665,559,-107,40,3],
    [602,513,638,596, -78,38,1],
    [567,551,613,634, -37,35,2],
    [544,590,593,662,   3,34,4],
    [522,618,575,670,  33,31,1],
    [518,645,554,669,  45,22,0],
    [532,660,532,660,  49, 0,0]
  ],[[arm],[elbow,5.5,7.42]],-1,true)
  upper.wash([[1.51,1.45,1.5],[2,-.16,2.1],[3,-.18,2.13],[4,-.2,2.14],
    [5,.12,2.11],[6,.38,1.94],[6.6,.68,.73]])
  upper.edge(arm,[[3.11,3.08],[4,3.05],[5,3.05],[6,3.03],[7,3.09]],1.16)
  const forearm=loft(w,[
    [535,660,535,660, 47, 0,0],
    [520,659,562,666, 49,23,0],
    [514,645,570,660, 54,34,2],
    [514,616,582,641, 58,36,2],
    [520,596,600,617, 63,37,1],
    [541,565,614,582, 70,36,0],
    [565,535,632,542, 79,32,1],
    [591,504,652,507, 87,28,2],
    [615,474,669,473, 96,26,1],
    [630,453,676,458,103,24,0],
    [640,436,688,445,106,23,1],
    [647,422,693,432,104,24,2],
    [652,409,692,410,102,23,1],
    [670,395,670,395,101, 0,0]
  ],[[elbow],[hand,6.55,8.65]],1,true)
  forearm.edge(elbow,[[2,3.04],[3,3.01],[4,3.04],[5,3.05],[6,3.07],[7,3.02],[8,3.08]],1.23)
  forearm.edge(elbow,[[3,.15],[4,.13],[5,.18],[6,.12],[7,.1],[8,.07]],1.1)
  forearm.wash([[2.88,.01,.08],[3.22,-.12,.83],[3.83,-.23,.74],[4.27,-.09,.66],[5,-.1,.54],[5.73,.02,.07]],pearl)
  forearm.wash([[3.35,.68,.73],[4,.66,.98],[4.91,.54,.98],[5.77,.38,.7],[6.8,.19,.2]])
  forearm.edge(hand,[[9.51,2.14],[10.19,2.32],[10.83,2.51],[11.27,2.68]],1.15)
  forearm.edge(hand,[[9.56,2.48],[10.13,2.61],[10.53,2.63]],.97,soft)
  forearm.edge(hand,[[9.72,.19],[10.54,.52],[11.14,.69]],1.12)
  bangle(w)
}

function bangle(w){
  w.bind('Right hand')
  const origin=world(w,'Right hand')
  function ring(a,b,r=2.84){
    const d=cos(b)*r
    return pt(648+(28.9+d)*cos(a),458+4.4*cos(a)-6.2*sin(a)+r*sin(b),
      101+(27.9+d)*sin(a)).sub(origin)
  }
  w.mesh(glass,64,12,(u,v)=>ring(tau*u,tau*v))
  for(const angle of [-1.26,1.22]){
    w.line(strip(46,t=>ring(-.43+t*3.97,angle,3.01)),1.07,pen,1)
  }
  w.line(strip(32,t=>ring(.31+t*2.59,-.54,3.12)),1.14,white,1)
  w.line(strip(15,t=>ring(3.61+t*1.95,-.66,3)),.8,shine,1)
}

// The heel of the hand carries the chin, leaving a small hollow where the
// fingers curve inside the palm. The opposed thumb overlaps the folded tips.
function palm(w){
  const hand='Right hand'
  const pad=loft(w,[
    [642,430,642,430,104,0,0],
    [628,421,667,429,102,15,1],
    [616,418,686,426,100,24,2],
    [611,410,687,410,100,29,2],
    [608,398,680,396, 99,33,0],
    [610,383,658,383, 99,33,1],
    [612,376,639,376, 99,29,1],
    [627,373,627,373, 99, 0,0]
  ],[[hand]],1)
  pad.edge(hand,[[4.04,.08],[3.8,.47],[3.48,.83]],1.06)
  pad.edge(hand,[[2,.35],[1,.23],[.42,.22]],1)
  pad.edge(hand,[[2.7,4.33],[3.5,4.05],[4.1,4.09],[5,4.4]],.8,soft)
  const heel=loft(w,[
    [689,444,689,444, 90,0,0],
    [676,440,699,440, 89,10,0],
    [673,430,707,433, 88,15,1],
    [674,419,708,423, 88,17,2],
    [681,410,701,414, 88,12,0],
    [692,408,692,408, 88,0,0]
  ],[[hand]],1)
  heel.edge(hand,[[1,3.04],[2,3.04],[3,3.06],[4,3.05],[4.84,3]],1.14)
}

// Each row follows the bone through the pad, the first and second hinges,
// the nail bed and the rounded tip. The index is closest to the lens.
const folded=[
  [[626,401,117,0],[621,394,121,10.3],[618,385,124,9.7],[617,373,125,9.1],
   [616,360,125,8.4],[623,354,125,8.1],[633,348,124,8.2],[638,354,123,7.3],
   [641,362,122,7.2],[640,369,121,6.7],[639,375,120,5],[639,378,119,0]],
  [[627,405,105,0],[621,396,106,11],[622,384,106,10.5],[623,372,106,9.5],
   [625,361,106,8.9],[634,356,106,8.4],[646,354,106,8.1],[650,358,105,7.8],
   [653,365,104,7.4],[653,372,104,6.8],[650,378,104,5],[649,381,104,0]],
  [[629,406,89,0],[624,398,89,10],[626,387,89,9.7],[629,375,89,9],
   [635,366,89,8.4],[644,364,89,8],[653,364,89,7.6],[657,368,89,7.1],
   [660,374,89,7],[659,379,89,6.5],[657,384,89,4.7],[655,387,89,0]],
  [[634,406,74,0],[632,401,74,8],[633,392,74,8.4],[636,382,74,7.4],
   [640,375,74,7.1],[647,374,74,6.6],[655,374,74,6.6],[659,377,74,6.1],
   [661,382,74,5.9],[661,387,74,5.2],[659,391,74,4.5],[658,394,74,0]],
  [[662,428,107,0],[674,417,111,18],[678,408,117,16],[677,400,123,14],
   [672,394,127,12.7],[665,391,129,11.4],[657,389,130,10.6],[650,387,131,9.9],
   [644,385,131,9.2],[639,382,131,8.6],[636,378,131,6.5],[636,374,131,0]]
]

// In the resting hand the webbing fans out in depth. The fingertips
// gently compress against the plane, the thumb lies just behind them.
function resting(k){
  if(k===4)return [[570,655,190,0],[568,654,181,12],[563,652,174,10.6],[557,652,168,9.5],
    [552,653,164,9.3],[547,655,161,9],[541,657,158,8.3],[536,659,156,8],
    [531,660,155,7.6],[526,661,155,7],[521,662,156,5],[519,662,157,0]]
  const x=[479,473,480,492][k],y=[645,643,647,650][k],z=178+15*k
  const end=z+[-5,-2,3,8][k]
  const r=[7,7.4,6.8,5.9][k]
  return [[557,y+6,z,0],[546,y+2,z,r+3],[537,y,z,r+2],[524,y+.4,z,r+.8],
    [mix(525,x,.36),y+3,mix(z,end,.43),r+.6],[mix(525,x,.5),y+6,mix(z,end,.5),r],
    [mix(525,x,.6),y+10,mix(z,end,.65),r-.5],[mix(525,x,.66),y+12,mix(z,end,.8),r-.3],
    [x+11,660,end,r-.6],[x+7,663,end,r-.65],[x+3,664,end,r-1.8],[x,664,end,0]]
}

function finger(w,side,k){
  const raised=side==='Right',thumb=k===4
  const rows=raised?folded[k]:resting(k)
  const path=rows.map(p=>pt(...p))
  const hand=side+' hand',base=side+' finger '+k,middle=side+' middle '+k,tip=side+' tip '+k
  w.joints[base].position.copy(path[2]).sub(world(w,hand))
  w.joint(middle,base,...path[4].clone().sub(path[2]))
  w.joint(tip,middle,...path[7].clone().sub(path[4]))
  const center=new T.CatmullRomCurve3(path)
  const out=raised?(thumb?V(0,0,1):V(.05,0,1)):V(0,1,thumb?-.48:.22)
  const chain=[[hand],[base,.25,2.4],[middle,3.2,4.75],[tip,6.21,7.8]]
  function at(t,a,lift=0){
    const u=sat(t/11)
    const tangent=center.getTangent(u)
    const across=tangent.clone().cross(out).normalize()
    const top=across.clone().cross(tangent).normalize()
    const r=t<10?sample(rows,t)[3]:rows[10][3]*Math.sqrt(11-t)
    const h=cos(a),f=sin(a)
    const flatten=1-.12*bell(t-8.89,1.34)*Math.max(h,0)**4
    const q=center.getPoint(u)
      .addScaledVector(top,h*(r*flatten*(1+.06*f*f)+lift))
      .addScaledVector(across,f*(r*(1+.05*h*h)+lift))
    if(raised)chinSeat(q)
    else q.y=Math.max(q.y,pt(728,669.1,q.z).y)
    return q
  }
  w.bind(base)
  const chart=[]
  const g=w.mesh(skin,22,55,(u,v)=>{
    chart.push(v*11)
    return at(v*11,u*tau).sub(path[2])
  })
  weights(w,g,chart,chain)
  // A single brush touches the compressed face of a joint. Keep the
  // other side quiet on the wide camera and visible from above.
  function stroke(key,points,r=.76,m=pen){
    w.bind(key)
    const p=world(w,key)
    w.line(strip((points.length-1)*5,v=>at(...sample(points,v*(points.length-1)),.55).sub(p)),r,m,1)
  }
  if(raised){
    if(!thumb){
      stroke(middle,[[3.86,1.3],[4.47,1.12],[5.32,1.19],[6,1.12],[6.74,1.19],[7.6,1.23]],1.1)
      stroke(middle,[[4.6,-.23],[4.54,.27],[4.29,.71],[3.98,1.09]],1.01)
      stroke(tip,[[6.06,.08],[6.78,.29],[7.41,.62],[7.96,1.02]],.96)
    }else{
      stroke(base,[[1.73,1.07],[2,1.34],[2.72,1.28],[3.34,1.29]],1.07)
      stroke(middle,[[3.14,1.23],[4.18,1.24],[5.16,1.17],[6.83,1.33]],1.17)
      stroke(tip,[[6.7,1.22],[7.74,1.19],[8.72,1.13],[9.6,1.19],[10.4,1.15]],1.05)
      stroke(middle,[[4.43,.75],[5.58,.81],[6.51,.74]],1.49,white)
    }
  }else{
    stroke(middle,[[3.92,-.38],[4.13,.06],[4.22,.55]],.72,soft)
    stroke(tip,[[6.88,.13],[7.08,.42],[7.04,.92]],.66,soft)
  }
  stroke(middle,[[3.76,2.26],[3.93,2.92],[3.9,3.76]],.73,soft)
  stroke(tip,[[7,2.58],[6.83,3.29],[7,3.83]],.68,soft)
  w.bind(tip)
  function bed(u,v,l=.4){
    const f=2*u-1
    const t=mix(7.92+.39*f*f,9.69-.22*f**4,v)
    const angle=raised?(thumb?-1.73:-1.47):.26
    return at(t,angle+f*(.58+.07*v),l).sub(path[7])
  }
  w.mesh(nail,10,9,(u,v)=>bed(u,v))
  w.line(strip(8,t=>bed(t,0,.69)),.73,soft,1)
  w.line(strip(7,t=>bed(0,t,.72)),.66,soft,1)
  w.line(strip(7,t=>bed(1,t,.72)),.74,pen,1)
  w.line(strip(8,t=>bed(t,1,.74)),.61,white,1)
}

export function barArms(w){
  nearArm(w)
  farArm(w)
  palm(w)
  for(const side of ['Left','Right'])for(let k=0;k<5;k++)finger(w,side,k)
}
