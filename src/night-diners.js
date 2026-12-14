// The counter at the far end of the arcade. All marks are in the head's
// local centimetres, +Z forward. The same section evaluator drives the
// actual skin, the sockets and the penwork seated on them.
import { Vector3, Quaternion, Euler } from 'three'
import { paint, ink } from './paint.js'

const {sin,cos,PI,abs,exp,sqrt,pow}=Math
const tau=PI*2
const V=(...v)=>new Vector3(...v)
const Q=(...v)=>new Quaternion().setFromEuler(new Euler(...v,'YXZ'))
const lerp=(a,b,u)=>a+(b-a)*u
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const bell=(x,s)=>exp(-((x/s)**2))
const pen=ink('#221b29'),warm=ink('#7d4340'),brow=ink('#392434')
const glint=ink('#ffefd9'),white=paint('#f8e6d2',{region:'detail',shadow:'#cf9c84',spec:0})
const iris=ink('#61403c')
const lip=paint('#c26b59',{region:'skin',shadow:'#8b454a',seamInk:0,spec:.04})
const darkHair=paint('#121f39',{region:'hair',shadow:'#061528',spec:.044})
const gold=paint('#ecb169',{shadow:'#b56b3c',spec:.42})

// Cubic interpolation of the horizontal sections, with limited slopes at
// the extremes of the skull so the chin and crown close without dimpling.
function profile(rows,h){
  let k=1
  while(k<rows.length-1&&rows[k][0]<h)k++
  const a=rows[k-1],b=rows[k],l=rows[Math.max(0,k-2)],r=rows[Math.min(rows.length-1,k+1)]
  const d=b[0]-a[0],u=clamp((h-a[0])/d)
  return a.map((n,i)=>{
    const da=(b[i]-l[i])*d/(b[0]-l[0]),db=(r[i]-a[i])*d/(r[0]-a[0])
    return lerp(n,b[i],ease(u))+u*(1-u)*(da*(1-u)-db*u)
  })
}

function sculpt(r,skin,woman){
  // Elevation, jaw half width, facial plane, occiput. The mental eminence
  // and lower lip are local relief so neither extends around the cheeks.
  const rows=[
    [-10.73,0,6.18,6.18],[-10.46,1.71,7.08,4.34],[-9.89,2.98,7.48,1.86],
    [-8.94,4.53,7.47,-1.24],[-7.41,5.91,7.24,-4.13],[-6.14,6.63,7.66,-6.27],
    [-4.32,7.08,7.95,-7.82],[-2.84,7.47,7.89,-8.69],[-1.12,7.64,7.92,-9.2],
    [.45,7.66,8.3,-9.54],[2.74,7.73,8.39,-9.72],[4.82,7.52,7.92,-9.29],
    [6.93,6.66,6.84,-8.31],[8.52,5.4,5.38,-6.74],[9.95,3.03,2.88,-4.08],[10.56,0,-.36,-.36]]
  const section=y=>{
    const [h,w,f,b]=profile(rows,y)
    const jaw=ease((-h-4.35)/3.91)
    return [h,w*(woman?1:1.035+.084*jaw),f+(woman?0:jaw*.18),b]
  }
  function face(x,y,d=.055,row=section(y)){
    const [h,w,f,b]=row,u=abs(x)
    const span=Math.min(1,u/Math.max(.001,w))
    const curvature=sqrt(Math.max(0,1-pow(span,2.28)))
    const eye=bell(u-3.63,2.09)
    const socket=eye*(.25*bell(h-.21,.57)-.59*bell(h+1.26,.94))
    const cheek=bell(h+3.28,1.74)*bell(u-4.3,2.35)*.39
    const bridge=bell(u,.89)*(1.18*bell(h+2.48,2.43)+1.19*bell(h+3.83,.88))
    const wing=.72*bell(u-1.18,.59)*bell(h+4.21,.56)
    const philtrum=.12*bell(h+5.27,.68)*bell(u-.38,.25)
    const mouth=bell(u,2.09)*(.55*bell(h+6.09,.48)+.49*bell(h+6.93,.52)-.16*bell(h+7.72,.29))
    const relief=socket+cheek+(bridge+wing)*(woman?.88:1.025)+philtrum+mouth
    return [x,h,(b+f)*.5+(f-b)*.5*curvature+relief*ease((1-span)*4)*ease(w/2.6)+d]
  }
  // Additional meridians around the small radius of the bridge and alae.
  const ys=rows.slice(0,-1).flatMap(([y],i)=>{
    const n=Math.ceil((rows[i+1][0]-y)/(y<-2&&y>-8?.23:.65))
    return Array.from({length:n},(_,j)=>lerp(y,rows[i+1][0],j/n))
  }).concat(10.56).map(section)
  r.grid(skin,80,ys.length-1,(u,v,i,j)=>{
    const [h,w,f,b]=ys[j]
    const a=u*tau-.58*sin(u*tau),x=w*sin(a)
    return cos(a)>0?face(x,h,0,ys[j]):[x,h,(b+f)*.5+(f-b)*.5*cos(a)]
  },true)
  return face
}

function eyes(r,s,woman,face,center,rotation){
  const anchor=V(...face(3.65*s,-1.28)).applyQuaternion(rotation).add(V(...center))
  const lid=r.joint('Lid'+s,'Head',anchor.toArray())
  r.joints[lid].userData.lid=true
  r.joints[lid].quaternion.copy(rotation)
  const xy=(u,v,d=.08)=>{
    const x=lerp(1.5,5.93,u)
    const open=pow(Math.max(0,sin(PI*u)),.76)
    const y=-1.53+u*.53+open*((woman?1.45:1.12)*v-.54)
    return face(s*x,y,d+.079*open*sin(PI*v))
  }
  const path=(fn,radius,m=pen)=>r.line(Array.from({length:11},(_,i)=>{
    const t=i*.1
    return [...fn(t),radius*(.11+.89*sin(t*PI)**.6)]
  }),radius,m)
  r.at(lid,center,rotation)
  r.grid(white,22,7,(u,v)=>xy(u,v))
  const eye=woman?.523+s*.064:.521-s*.047
  // Limit the iris to the opening rather than letting a sphere poke
  // through the lids, especially when the eyelids meet at the blink.
  const disc=(x,y,d)=>{
    const h=sqrt(Math.max(0,1-x*x))
    return xy(eye+x*(woman?.149:.128),clamp(.636+y*h*(woman?.632:.66)),d)
  }
  r.grid(iris,14,6,(u,v)=>disc(2*u-1,2*v-1,.122))
  r.grid(pen,12,5,(u,v)=>disc((2*u-1)*.67,(2*v-1)*.63,.155))
  r.grid(glint,10,3,(u,v)=>disc(v*cos(u*tau)*.21-.32*s,v*sin(u*tau)*.138+.11,.186),true)
  path(t=>xy(t,.986,.157),woman?.165:.131)
  path(t=>xy(.21+.72*t,.004,.106),.068,warm)
  path(t=>xy(.07+.82*t,1.31,.172),.054,warm)
  if(woman){
    r.line([xy(.78,1,.134),xy(.87,1,.152),face(5.67*s,-.17,.059)],.086)
    r.line([xy(.85,1,.13),xy(.99,1,.125),face(6.2*s,-.63,.05)],.11)
  }
  r.at('Head',center,rotation)
  const arch=t=>[s*(1.49+4.76*t),.58+(woman?.31:.15)*sin(t*PI)+t*(woman?.04:.24)+s*(woman?.067:.041)*sin((.15+t)*PI)-.24*ease((t-.69)/.31)]
  r.grid(brow,15,2,(t,v)=>{
    const [x,y]=arch(t)
    return face(x,y+(v-.5)*(.026+(woman?.37:.59)*sin(PI*t)**.69),.089)
  })
  path(t=>face(...arch(t),.114),woman?.095:.172,brow)
  path(t=>face(s*(3.94+1.49*t),-2.36+.36*t,.082),.038,warm)
  if(!woman)path(t=>face(s*(5.39+.81*t),-1.51+.04*t,.082),.04,warm)
}

function ear(r,s,skin,woman){
  // A folded rim around a recessed concha. Lean the helix back and flare
  // the lobe a little forward so both rear and profile views read.
  const section=(a,t,d=0)=>{
    const rim=t<.82?t:.82-.48*ease((t-.82)/.18)
    const h=2.73*rim*cos(a)
    const z=1.84*rim*sin(a)*(1+.12*h)-.28*h
    const relief=.63*bell(t-.74,.134)+.23*bell(t-.38,.11)-1.27*ease((t-.82)/.17)
    return [s*(7.72+relief+.16*z+d),-2.12+h,-.06+z]
  }
  r.grid(skin,24,10,(u,v)=>section(tau*u,v),true)
  r.ball(skin,[s*7.29,-2.14,-.15],[.53,2.17,1.22],Q(-.33,.08*s,0))
  r.line([.53,.2,-.41,-1.36,-2.03,-2.36].map(a=>section(a,.72,.062)),.081,warm)
  r.line([section(.34,.43,.11),section(-.84,.44,.11),section(-1.74,.43,.13),section(-2.6,.49,.12)],.096,warm)
  r.line([section(1.41,.47,.13),section(1.72,.47,.14),section(2.31,.36,.11)],.089,pen)
  if(woman){
    r.ball(gold,[s*7.96,-4.04,.76],[.29,.32,.32])
    r.ball(glint,[s*8.14,-3.96,.94],[.091,.114,.073],Q(0,0,0),8)
  }
}

function features(r,face,woman){
  const mouth=t=>{
    const x=(t-.5)*(woman?4.47:5.13)
    return [x,-6.48+.15*x*x*.25+.057*cos(x*3.38)+(woman?.048:-.034)*x]
  }
  if(woman)r.grid(lip,18,5,(u,v)=>{
    const [x,y]=mouth(u)
    return face(x,y+(.32-.71*v)*sin(u*PI),.064)
  })
  r.line(Array.from({length:13},(_,i)=>[...face(...mouth(i/12),.126),.026+.068*sin(i*PI/12)]),.095,pen)
  r.line([face(-1.06,-7.62),face(-.35,-7.68),face(.69,-7.64)],.061,warm)
  if(woman)r.line([face(-.32,-6.76,.116),face(.06,-6.82,.124),face(.67,-6.79,.093)],.059,glint)
  for(const s of [-1,1]){
    r.line([face(.71*s,-4.53,.079),face(1.02*s,-4.49,.077),face(1.39*s,-4.47,.081)],.084,pen)
    r.line([face(1.56*s,-4.38,.087),face(1.67*s,-4.11,.085),face(1.53*s,-3.88,.08)],.058,warm)
    if(!woman)r.line([face(2.37*s,-6.38),face(2.72*s,-6.31),face(2.88*s,-6.39)],.052,warm)
  }
  r.line([face(-.61,-2.26),face(-.66,-2.77),face(-.89,-3.44),face(-.75,-3.63)],.061,warm)
}

export function dinerHead(r,style,center,rotation,colors){
  const woman=style==='diner'
  r.at('Head',center,rotation)
  const face=sculpt(r,colors.skin,woman)
  for(const s of [-1,1]){
    eyes(r,s,woman,face,center,rotation)
    ear(r,s,colors.skin,woman)
  }
  features(r,face,woman)
  coiffure(r,woman,center,rotation)
}

const strand=ink('#201b29'),reflection=ink('#bfa998')
const auburn=paint('#523c39',{region:'hair',shadow:'#302134',spec:.09})
const night=paint('#0c2749',{region:'hair',shadow:'#071833',spec:.066})

// Sweep an asymmetric, lenticular section along a lock. A few broken
// catches of light belong to the ridge, rather than the outline of a lock.
function locks(r,hair){
  return (control,n,bevel=0,shine=0,material=hair)=>{
    const rows=control.map((p,i)=>[i,...p])
    const N=(control.length-1)*4
    const path=t=>profile(rows,t*(control.length-1))
    const pos=t=>V(...path(t).slice(1,4))
    function frame(t){
      const [_,x,y,z,w,d]=path(t)
      const tangent=pos(t+.015).sub(pos(t-.015)).normalize()
      const width=V(...n).cross(tangent).normalize()
      const normal=tangent.cross(width)
      return [V(x,y,z),width.multiplyScalar(Math.max(.001,w)),normal.multiplyScalar(Math.max(.001,d))]
    }
    const f=Array.from({length:N+1},(_,i)=>frame(i/N))
    const point=([p,w,d],a,lift=0)=>p.clone().addScaledVector(w,sin(a)).addScaledVector(d,cos(a)*(1+lift+.16*sin(a*2))).toArray()
    r.grid(material,10,N,(u,v,i,j)=>point(f[j],u*tau),true)
    function ridge(from,to,angle,radius,color){
      r.line(Array.from({length:8},(_,i)=>{
        const t=i/7
        return [...point(frame(lerp(from,to,t)),angle+.179*t,.029),radius*(.06+.94*sin(t*PI)**.77)]
      }),radius,color)
    }
    if(bevel)ridge(.24,.96,bevel,.072,strand)
    if(shine){
      ridge(.286,.467,.19,.126*shine,reflection)
      if(shine>.79)ridge(.36,.475,-.12,.067,reflection)
    }
  }
}

// Hair grows toward the low tie on the woman and out from a high
// side part on the man. Keep each group of strands on the same envelope
// as the scalp, with one broken amber reflection aimed toward the kiosk.
function crownMarks(r,crown,woman){
  function trace(points,width=.069,color=strand){
    const rows=points.map(([a,t],i)=>[i,a,t])
    r.line(Array.from({length:13},(_,i)=>{
      const u=i/12,[,a,t]=profile(rows,(rows.length-1)*u)
      return [...crown(a,t,.065),width*(.022+.978*sin(PI*u)**.77)]
    }),width,color)
  }
  const catches=ink(woman?'#ddb684':'#d99c6b')
  const cold=ink(woman?'#728398':'#957570')
  const middle=ink(woman?'#354962':'#635250')
  if(woman){
    trace([[-.39,.25],[-.41,.58],[-.61,.82],[-1.24,.94],[-1.89,.96]],.082)
    trace([[.14,.41],[.77,.69],[1.34,.72],[1.81,.59],[2.11,.41]])
    trace([[.68,.39],[1.13,.53],[1.71,.54],[2.08,.43],[2.59,.16]])
    trace([[.9,.33],[1.43,.39],[1.84,.39],[2.19,.34],[2.56,.21]],.083)
    trace([[1.35,.67],[1.66,.62],[2.02,.48]],.056,cold)
    trace([[.34,.66],[.66,.66],[1.12,.58],[1.39,.55]],.26,catches)
    trace([[.76,.6],[1.02,.56],[1.15,.54]],.127,catches)
    trace([[1.21,.57],[1.34,.54],[1.39,.54]],.064,catches)
    trace([[1.14,.73],[1.51,.61],[1.62,.55]],.125,cold)
    trace([[1.79,.42],[2.03,.41],[2.14,.39]],.214,middle)
    for(const s of [-1,1]){
      trace([[2.13*s,.56],[2.59*s,.44],[2.96*s,.26],[3.08*s,.12]],.097)
      trace([[2.23*s,.28],[2.66*s,.18],[2.92*s,.12]],.071)
      trace([[2.31*s,.81],[2.61*s,.64],[2.91*s,.37],[2.94*s,.29]],.128,middle)
      trace([[1.97*s,.67],[2.31*s,.49],[2.71*s,.34]],.082)
    }
    trace([[-.34,.57],[-.68,.61],[-1.21,.54],[-1.74,.42],[-2.36,.25]],.084)
    trace([[-.43,.68],[-1,.69],[-1.88,.48]],.174,cold)
    trace([[-.58,.74],[-.93,.71],[-1.28,.63]],.08,cold)
    trace([[2.81,.81],[3.08,.59],[3.17,.31],[3.16,.22]],.073)
  }else{
    trace([[.64,.42],[.81,.67],[1.48,.87],[2.46,.79],[2.67,.62]],.089)
    trace([[.56,.53],[.38,.77],[-.48,.86],[-1.54,.72],[-1.98,.58]],.082)
    trace([[.53,.67],[.26,.84],[-.68,.9],[-1.67,.81]],.064)
    trace([[.58,.84],[.28,.91],[-.34,.93],[-1.37,.87]],.13,cold)
    trace([[2.16,.76],[2.38,.74],[2.73,.62],[2.91,.57]],.183,catches)
    trace([[2.18,.81],[2.49,.72],[2.68,.65]],.117,catches)
    trace([[2.77,.59],[2.93,.55],[3.08,.47]],.083,cold)
    trace([[2.09,.46],[2.37,.51],[2.68,.51],[3.16,.34]],.086)
    trace([[2.56,.79],[2.85,.69],[3.31,.52],[3.47,.35]],.118)
    trace([[2.89,.86],[3.1,.78],[3.42,.65],[3.72,.42]],.114)
    for(const s of [-1,1]){
      trace([[s*2.18,.51],[s*2.37,.4],[s*2.42,.31]],.117,middle)
      trace([[s*2.22,.56],[s*2.39,.47],[s*2.57,.32]],.073)
      trace([[s*2.71,.44],[s*2.97,.29],[s*3.02,.23]],.068)
    }
  }
}

function coiffure(r,woman,center,rotation){
  const hair=woman?night:auburn
  // Short sideburns and a high temple reveal. Draw the root under the
  // shell, then let the volume turn continuously around the occiput.
  const crown=(a,v,d=0)=>{
    const c=cos(a),s=sin(a)
    const nape=woman?-5.73:-6.83+1.62*(1+c)+.34*sin(8*a)+.16*sin(13*a)
    const root=lerp(nape,-.21,ease((c+.51)/.27))+(woman?4.67:4.98)*ease((c-.03)/.61)
    const t=lerp(Math.asin(root/12.36),PI*.5,Math.max(0,v))
    const body=cos(t),h=sin(t)
    const lift=(woman?.21:.19)*sin(4*a)*body+.14*sin(8*a+v*2)
    const sheaf=woman?5*a-3.36*v:6*a-1.37*v
    const roll=body*sin(PI*v)*(.37+.34*sin(sheaf)+.19*sin(2*sheaf))
    const w=(woman?9.22:8.84)+lift
    const tuck=v<0?.71:1
    return [(w+d+roll)*s*body*tuck,(12.36+d+roll)*h-v*.03,-.69+(10.8+d+roll)*c*body*tuck]
  }
  r.grid(woman?night:darkHair,76,24,(u,v,i,j)=>crown(u*tau,(j-1)/23),true)
  const lock=locks(r,hair)
  if(woman){
    // Heavy side part; two long curved clumps peel away at the temple.
    lock([[-3.6,9.72,4.12,.04,.02],[-1.87,8.22,7.12,2.67,.91],[1.73,5.71,8.22,2.12,1.01],[3.67,3.86,8.19,.82,.48],[4.12,2.27,7.42,.02,.01]],[0,.4,1],-.76,1.1)
    lock([[-2.1,9.1,5.4,.14,.05],[-1.34,6.41,8.56,1.67,.88],[.17,3.55,9.01,1.55,.65],[2.34,2.02,8.46,.55,.34],[2.9,.83,8.22,.01,.01]],[0,.35,1],.83)
    lock([[-2.8,7.3,6.2,.06,.07],[-2.14,5.5,8.57,1.26,.59],[-.88,3.6,9.24,.77,.43],[-.37,1.79,8.89,.33,.24],[-.69,.56,8.34,.01,.01]],[0,.32,1],-.51)
    lock([[-3.33,9.02,4.18,.02,.03],[-4.8,6.42,6.72,1.95,1.16],[-5.6,3.18,6.98,1.68,.84],[-5.47,1.68,6.95,.64,.45],[-4.31,.45,7.27,.02,.01]],[-.27,.26,1],.91,.81)
    lock([[-3.42,8.52,4.87,.08,.02],[-3.98,5.89,7.19,1.11,.86],[-3.12,3.32,8.14,.61,.44],[-2.74,1.16,8.01,.02,.01]],[-.38,.29,1],-.65)
    lock([[-.79,9.63,5.13,.07,.03],[3.54,7.29,6.62,2.13,1.55],[5.92,4.49,6.19,1.91,1.22],[6.81,2.21,5.08,.71,.46],[6.15,-.17,5.39,.01,.01]],[.5,.38,1],-.39,.6)
    for(const s of [-1,1]){
      lock([[4.36*s,8.12,4.51,.02,.02],[6.87*s,5.73,4.64,1.81,1.12],[7.53*s,1.35,4.16,1.68,1.04],[7.21*s,-1.87,3.73,.77,.71],[7.32*s,-4.29,3.12,.01,.01]],[s,.2,.44],.68,s>0?.82:.31)
      lock([[6.22*s,5.07,4.06,.01,.01],[7.01*s,2.39,5.63,.77,.64],[7.25*s,-.12,5.36,.62,.49],[6.86*s,-2.39,4.86,.32,.27],[6.12*s,-3.61,5.23,.01,.01]],[s,.09,.82],-.67)
      lock([[6.4*s,6.09,1.46,.01,.04],[8.06*s,3.78,-.25,2.34,1.1],[8.34*s,1.26,-2.94,1.61,.82],[6.45*s,-2.84,-6.79,1.24,.57],[2.82*s,-4.27,-9.61,.04,.03]],[s,.4,-.13],.74,.67)
      lock([[7.27*s,3.31,-1.57,.04,.01],[7.83*s,-.35,-3.91,1.47,.83],[6.21*s,-3.56,-5.97,1.32,.57],[3.91*s,-6.91,-7.46,.04,.01]],[s,.13,-.38],-.41)
    }
    // Two lighter wisps break the straight curtain beside her cheek.
    lock([[6.47,4.51,4.61,.01,.01],[7.63,2.41,5.21,.44,.29],[7.94,-.38,4.63,.31,.24],[7.81,-2.1,4.15,.17,.14],[7.01,-3.21,4.11,.02,.01]],[1,.21,.66],-.69)
    lock([[-4.98,4.61,6.88,.02,.01],[-5.6,2.44,7.33,.47,.31],[-5.22,.82,7.03,.31,.22],[-4.72,.19,6.75,.02,.01]],[-.7,.24,1],-.39)
    crownMarks(r,crown,true)
    tiedHair(r,center,rotation)
  }else{
    // A close dark nape, with the chestnut wave combed back off the face.
    const hairline=a=>.21+.04*sin(3*a)+.016*sin(11*a+.41)
    const depth=(a,v)=>.43+.39*sin(6*a+1.73*v)*sin(PI*v)
    r.grid(hair,76,18,(u,v,i,j)=>{
      const a=u*tau,t=(j-1)/17
      return crown(a,lerp(hairline(a),1,Math.max(0,t)),j===0?-.17:depth(a,t))
    },true)
    crownMarks(r,(a,t,offset)=>crown(a,t,offset+depth(a,clamp((t-hairline(a))/(1-hairline(a))))),false)
    lock([[4.03,6.67,5.52,.08,.04],[1.37,8.17,7.12,2.68,1.61],[-2.67,7.13,7.68,2.41,1.41],[-5.27,4.71,7.12,1.31,.83],[-5.76,1.99,6.19,.01,.01]],[-.26,.71,.84],.68,1.1)
    lock([[4.36,5.97,5.29,.14,.04],[1.69,6.21,8.06,1.91,1.24],[-.43,4.81,8.79,1.52,1.09],[-2.55,4.36,8.61,.93,.63],[-3.61,2.32,7.92,.01,.01]],[-.49,.54,.86],-.61,.69)
    lock([[3.81,5.82,6.82,.01,.01],[1.83,4.84,8.24,.97,.71],[.94,3.17,8.67,.61,.53],[1.11,1.73,8.59,.01,.01]],[.39,.24,1],.56)
    lock([[3.44,8.27,5.66,.11,.02],[5.11,6.06,7.13,1.67,1.17],[6.09,4.82,6.12,1.06,.67],[6.37,2.31,5.46,.02,.01]], [.52,.44,.91],-.44,.66)
    lock([[2.26,8.43,6.06,.09,.08],[3.29,7.9,7.06,1.31,1.22],[3.57,6.33,8.06,.96,.73],[2.78,4.14,8.27,.62,.49],[2.48,3.67,8.17,.01,.01]],[.34,.26,1],.79)
    lock([[-.69,5.84,8.03,.02,.04],[-1.83,4.93,8.74,.96,.71],[-2.97,3.63,8.13,.64,.54],[-3.42,2.09,7.48,.27,.23],[-3.27,1.38,7.42,.04,.01]],[-.51,.37,1],-.66)
    for(const s of [-1,1]){
      lock([[4.7*s,8.61,5.27,.06,.02],[7.02*s,6.12,4.6,2.51,1.32],[8.14*s,4.49,1.76,2.21,1.27],[8.36*s,3.21,-2.49,1.59,1.16],[7.44*s,1.22,-5.66,.02,.01]],[s,.38,0],.71,s>0?.73:1.1)
      lock([[5.29*s,6.38,4.71,.01,.01],[7.61*s,3.93,4.11,1.46,.74],[8.07*s,1.13,2.73,1.13,.51],[7.67*s,-1.97,2.37,.02,.01]],[s,.36,.43],-.83,0,darkHair)
      lock([[7.76*s,3.54,.35,.02,.02],[8.36*s,2.57,-2.51,1.81,.82],[7.82*s,1.46,-4.73,1.61,.66],[6.27*s,-1.25,-6.97,.01,.01]],[s,.32,-.38],.64)
      lock([[4.63*s,8.71,-3.93,.06,.01],[5.87*s,6.46,-6.81,1.67,1.33],[5.18*s,3.49,-8.97,1.24,.97],[3.72*s,.64,-10.42,.01,.01]],[s*.59,.31,-1],.57,.66)
      lock([[1.38*s,7.48,-7.98,.06,.06],[2.36*s,5.52,-9.51,1.51,.96],[2.02*s,3.13,-10.04,1.42,.84],[.54*s,.78,-11.03,.02,.02]],[.21*s,.19,-1],-.77,.38)
      lock([[6.73*s,2.31,-5.01,.07,.02],[6.82*s,-.27,-6.69,1.11,.81],[5.13*s,-2.37,-8.61,.87,.56],[4.12*s,-5.32,-8.6,.01,.01]],[s,.2,-1],-.62,0,darkHair)
      lock([[6.44*s,4.21,4.01,.01,.01],[7.39*s,2.33,4.31,.87,.69],[7.42*s,.58,3.61,.55,.39],[7.21*s,-.97,3.43,.01,.01]],[s,.28,.47],.63,0,darkHair)
      lock([[1.12*s,-2.73,-9.12,.04,.01],[1.33*s,-4.17,-10.31,1.61,.59],[1.33*s,-5.99,-9.76,1.27,.56],[.97*s,-7.67,-7.22,.02,.01]],[s*.11,.01,-1],-.59,0,darkHair)
    }
  }
}

function tiedHair(r,center,rotation){
  // The low knot follows the skull. Blend into the chest as the hair
  // comes to rest on the near shoulder so it doesn't swing through it.
  r.ball(night,[.36,-2.7,-9.44],[4.42,3.93,3.21])
  r.ball(darkHair,[1.88,-5.06,-11.21],[3.56,2.21,2.73],Q(.4,.16,.34))
  r.at(p=>['Head','Chest',ease((center[1]-p.y-4.04)/13.5)],center,rotation)
  const lock=locks(r,night)
  lock([[1.3,-3.73,-10.56,.1,.1],[4.31,-6.43,-11.36,4.23,3.52],[10.5,-10.46,-11.89,5.67,3.96],[15.47,-17.22,-11.71,5.12,3.84],[18.13,-27.56,-10.39,3.82,2.36],[18.23,-34.62,-9.64,.07,.03]],[1,.23,-.24],.62,.57)
  lock([[1.35,-4.47,-11.31,.03,.04],[5.41,-6.58,-13.52,2.46,1.77],[11.88,-10.83,-14.03,2.61,2.04],[16.28,-17.81,-15.22,2.18,1.78],[18.1,-24.11,-14.12,1.58,1.24],[18.3,-32.61,-11.48,.02,.02]],[1,.21,-.77],-.81,.79)
  lock([[2.11,-4.76,-9.44,.03,.07],[7.61,-7.97,-7.57,2.21,1.51],[12.26,-12.16,-7.55,2.72,1.51],[16.84,-18.16,-6.75,2.38,1.18],[18.44,-25.71,-6.45,1.51,.98],[18.77,-31.72,-5.78,.04,.01]],[1,.19,.67],.32)
}
