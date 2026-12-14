import * as T from 'three'
import { barTorso } from './bar-anatomy.js'
import { joinNeck } from './bar-neck.js'
import { torsoSkin } from './bar-shoulders.js'
import {profile} from './humanoid.js'
import {layerColors} from './paint.js'
import {V,Q,PI,tau,cos,sin,bell,mix,sat} from './boss-tools.js'
import {D,pt,skin,skinWash,pen,soft,white,shine,brass,linen,navy} from './bar-rig.js'

const {abs}=Math
const ease=T.MathUtils.smoothstep
const silkWash=linen.clone()
const chain=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const torsoColumns=112
const angle=u=>tau*(u-.5)

// The asymmetric slip runs high over the far side and dips under the near
// arm. Skin, rolled piping and the dress all meet on this same curve.
const neckline=profile([
  [-PI,573],[-2.64,551],[-2.27,567],[-1.69,591],[-1.37,568],
  [-.93,546],[-.57,533],[-.19,531],[.09,544],[.26,555],[.48,545],
  [.72,535],[.83,546],[1.13,566],[1.51,586],[1.86,600],[2.27,604],
  [2.51,588],[2.74,557],[PI,573]
])
const cut=a=>neckline(a)[0]
function shell(a,y,h=0){
  const p=barTorso(a,y)
  const k=1-p.z/D,x=728+(p.x-728)/k,py=408+(408-p.y)/k
  const side=bell(2*sin((a-1.7)*.5),.82)+.61*bell(2*sin((a+2.22)*.5),.85)
  const tuck=4*bell(py-631+sin(a-.9)*36,6)-1.7*bell(py-639+sin(a-.9)*36,4)+
    3.4*bell(py-686+sin(a-.9)*55,7)-1.6*bell(py-692+sin(a-.9)*55,6)
  const crumple=1.45*sin(8*a+.036*py)+.73*sin(13*a-.07*py)
  const pull=2.9*bell(x-943,66)*bell(py-615+.55*(x-958),7)
  const fold=(1-ease(y,706,745))*ease(y,cut(a),cut(a)+14)*(side*tuck+crumple+pull)
  return h||fold?barTorso(a,y,h+fold):p
}

// Place a costume crease on the actual near wall of the slip. Recover its
// meridian and station once at build time. Marks then follow the rig.
function locate(x,y){
  const project=(a,h)=>{
    const p=shell(a,h),k=1-p.z/D
    return [728+(p.x-728)/k,408+(408-p.y)/k]
  }
  let h=y-4,a=.79+Math.asin(T.MathUtils.clamp((x-(y>590?856:837))/139,-.966,.985))
  for(let i=0;i<7;i++){
    const [u,v]=project(a,h),[ax,ay]=project(a+.004,h),[hx,hy]=project(a,h+.5)
    const dv=(v-y)/Math.max(.48,2*(hy-v))
    const du=(u-x-2*dv*(hx-u))/Math.max(28,(ax-u)/.004)
    a=T.MathUtils.clamp(a-du,-.64,2.286)
    h=T.MathUtils.clamp(h-dv+(ay-v)*du/.004,cut(a)+1,745)
  }
  return [a,h]
}


// Pigment is carried by the surface itself. Keep the edge guide clean
// where the pale reflected light meets the narrow pool of deep rose.
export function barFabric(actor){
  for(const part of actor.children){
    if(part.material===silkWash)layerColors(part,'#cfb6b3',.87,'#42386d',.93)
    if(part.material===skinWash||part.material===skin){
      if(part.material===skin){
        const names=part.skeleton.bones.map(b=>b.name.split(' ')[0])
        const ids=part.geometry.attributes.skinIndex
        wash(part.geometry,(x,y,z,i)=>armTone(names[ids.getX(i)],x,y,z),limbLight)
      }
      layerColors(part,'#efc4b9',.83,'#d5a7ad',.58)
    }
  }
}
function wash(g,field,glow){
  const p=g.attributes.position
  const color=new Float32Array(p.count),layers=new Float32Array(3*p.count)
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),k=1-z/D
    const x=728+(p.getX(i)-728)/k,y=408+(408-p.getY(i))/k
    color[i]=sat(field(x,y,z,i))
    if(glow)layers.set(glow(x,y,z,i),i*3)
  }
  g.setAttribute('paintLayers',new T.BufferAttribute(layers,3))
  g.setAttribute('undertone',new T.BufferAttribute(color,1))
}
function complexion(x,y,z){
  const edge=482-.66*abs(x-793)+2.1*sin(x*.21)
  const shade=ease(y-edge,-3,2)*(1-ease(y-562+abs(x-761)*.08,-4,2))*bell(x-764,119)
  const arm=(1-ease(.85*y+x-1370,-2,3))*ease(x,832,868)*bell(x-888,75)*bell(y-538,64)
  return .974*shade+.98*arm+.14*bell(y-409,19)*bell(x-811,53)+.19*bell(x-727,21)*bell(y-490,59)
}
function armTone(side,x,y,z){
  if(side==='Left')return .05+.21*bell(y-433,39)*bell(x-903,62)+.12*bell(y-502,54)*bell(x-915,72)
  if(side==='Head')return 0
  const warm=(1-ease(y+.755*x,1041,1053))*(1-ease(z,0,43))
  const back=bell(x-532,27)*bell(y-610,71)
  return .03+1.03*warm+.195*back+.17*bell(x-655,21)*bell(y-407,21)
}
function limbLight(x,y,z){
  const bounce=bell(x-656,46)*bell(y-410,30)
  const lift=ease(y+.755*x,1041,1048)*(1-ease(z,-8,24))*bell(x-658,88)*bell(y-555,63)
  return [.1*bounce+.178*bell(x-573,59)*bell(y-570,81)*ease(z,18,76)+1.17*lift,.08*bounce,.45]
}
// Pool the cool reflected wash on the small far side of the bodice
// tucked under the raised arm. It travels with the silk, not the view.
function armShadow(y,i){
  const a=angle(i%(torsoColumns+1)/torsoColumns)
  const v=(y-551)/91
  const rim=a+.12*v+.018*sin(y*.21)
  return (1-ease(v,.17,1.04))*ease(a,-1.55,-.77)*(1-ease(rim,-.436,-.248))
}
function satin(x,y,z,i=0){
  const wrinkle=sin(y*.29+x*.131)+1.4*sin(x*.081-y*.25)
  const cast=(1-ease(x+.69*y+wrinkle-1298,-3,3))*ease(x-.12*y-677,-4,4)*bell(y-610,132)*ease(z,-54,19)
  const tuck=bell(y-626+.52*(x-956),6)*bell(x-949,45)
  return Math.max(armShadow(y,i),.82*cast+.41*tuck+.13*bell(y-746,48)+.07*ease(y,683,735))
}
function bounce(x,y,z,i=0){
  const fold=bell(y-626+.52*(x-956),6)
  const edge=x+.69*y-1295+1.8*sin(y*.13)+2.6*sin(y*.22)
  const light=bell(y-655,81)*ease(z,-126,-28)
  const deep=armShadow(y,i)
  return [light*(1-.48*fold),.16*fold+1.13*deep,Math.max(edge/10,deep*1.55-.38)]
}
function armLight(x,y,z){
  const edge=x+.85*y-1368+1.7*sin(x*.09)
  const glow=bell(y-571,50)*ease(z,-102,-20)
  const collar=Math.min(x-764-.21*(y-511),y-511+.34*(x-770),535-y-.68*(x-770))
  const reflected=ease(z,7,32)*(1-ease(y,439,465))
  const top=(1-ease(y+abs(x-702)*.26,464,472))*bell(x-700,54)*ease(z,-165,-82)
  return [1.55*top+glow+.96*bell(x-777,29)*bell(y-522,21)+.82*reflected,.18*glow,Math.max(edge,collar,12*reflected,12*top)/9]
}

// From waist to hem each station turns towards the knees. The front
// runs across the lap while the back travels over the seat and under it.
const skirt=profile([
  [0,794,1003,745,745,-141,116,-5],[.1,792,1032,777,773,-141,137,-5],
  [.18,770,1053,792,802,-142,155,-3],[.27,748,1079,802,832,-143,168,-6],
  [.36,730,1084,809,863,-140,176,-5],[.45,714,1081,815,905,-135,180,-7],
  [.54,703,1062,820,940,-129,182,-4],[.62,692,1025,823,969,-123,177,-3],
  [.7,683,964,826,987,-117,168,-2],[.78,676,885,829,991,-115,163,-2],
  [.87,668,800,832,986,-114,157,-1],[.94,661,719,833,975,-112,151,0],
  [1,653,668,835,962,-111,146,0]
])
function train(a,t,h=0){
  const [front,back,left,right,c,d,tilt]=skirt(t)
  const bend=ease(t,0,.52)
  const u=sin(a),v=cos(a)
  const f=.5+.5*u*(1+bend*.41*v*v)
  const ripple=ease(t,0,.18)*(2*sin(8*a+7*t)+1.4*sin(11*a-11*t)+
    4.1*bell(t-.29+.14*u,.041)-2.6*bell(t-.32+.14*u,.027)+
    5.2*bell(t-.51+.09*u,.031)+3.4*bell(t-.8+.12*u,.028))
  const z=c+tilt*u+v*(d+ripple+h)*(1+.42*bend*u*u)
  const bias=1.7*sin(a*6+.4)+3.3*sin(a*3)
  const x=mix(front,back,f)+u*(1-bend)*(h+ripple)+bias*t**4
  const y=mix(left,right,f)+u*bend*(h+ripple)
  const p=pt(x,y,z)
  p.lerp(pt(x,y,c).setZ(z),ease(t,0,.46))
  p.y+=.14*(z-c)*ease(t,.67,1)
  // The skirt turns with the seated pelvis. Its uppermost ring coincides
  // with the torso in the lifted frame before the cloth relaxes.
  return t<.255?p.lerp(barTorso(a,745,h),1-ease(t,.001,.255)):p
}

// The layout coordinate system is used for measurements, not a screen
// projection at runtime. Every stroke, like every panel, is skinned.
function bind(w,name,blend){
  const root=w.joints[name].getWorldPosition(V())
  w.bind(name,blend?((x,y,z)=>blend(408+(408-y-root.y)/(1-(z+root.z)/D),x+root.x,z+root.z)):null)
  return p=>p.sub(root)
}
function mark(w,local,map=false){
  return (path,r=1.15,m=pen)=>{
    const points=[]
    const samples=map?path.map(p=>locate(...p)):path
    for(let i=1;i<samples.length;i++){
      const [a,y]=samples[i-1],[b,z]=samples[i]
      const n=Math.ceil(Math.hypot(120*(a-b),y-z)/3)
      for(let j=0;j<n;j++)points.push(local(shell(mix(a,b,j/n),mix(y,z,j/n),1.36)))
    }
    points.push(local(shell(...samples.at(-1),1.36)))
    w.line(points,r,m,1)
  }
}

function bodice(w,skull){
  const {mesh,line}=w,n=torsoColumns
  const neckBlend=(y,x,z)=>['Chin support',.88*(1-ease(y,412,491))*(1-ease(Math.hypot(x-800,z+14),48,115))]
  const upper=bind(w,'Chest',neckBlend)
  const shoulders=torsoSkin(w,upper,(u,v)=>{
    const a=angle(u)
    return shell(a,v<.8125?mix(363,526,v/.8125):mix(526,cut(a),(v-.8125)/.1875))
  },skinWash)
  const bare=shoulders.g
  shoulders.skin=skinWash
  shoulders.tint=(g,side)=>{
    const along=i=>g.attributes.skinWeight.getZ(i)
    wash(g,(x,y,z,i)=>mix(complexion(x,y,z),armTone(side,x,y,z),along(i)),
      (x,y,z,i)=>{
        const end=limbLight(x,y,z)
        return armLight(x,y,z).map((v,k)=>mix(v,end[k],along(i)))
      })
  }
  wash(bare,complexion,armLight)
  joinNeck(w,skull,bare,n,skinWash,g=>wash(g,complexion,armLight))
  bind(w,'Chest',neckBlend)
  const collar=mark(w,upper)
  collar([[.022,422],[.105,441],[.195,469],[.26,492],[.32,505]],1.67)
  collar([[-.19,465],[-.115,478],[.046,493],[.17,504]],1.31)
  collar([[.17,505],[.23,515],[.29,517],[.42,510],[.61,494]],1.51)
  collar([[.21,512],[.27,520],[.37,515]],2.45,white)
  collar([[-.62,508],[-.51,511],[-.36,517],[-.22,528]],1.65)
  collar([[1.38,540],[1.31,547],[1.29,555],[1.28,558]],1.25)
  collar([[1.27,565],[1.34,573],[1.39,579]],1.22)
  collar([[.52,482],[.569,474],[.61,455]],.8,soft)

  // Narrow self-fabric straps from the two peaks of the neckline,
  // over the trapezius to the back panel.
  for(const path of [
    [[0,-.19,531],[.2,-.056,491],[.31,-.012,465],[.4,-.29,442],[.5,-1.57,424],[.65,-2.61,446],[.85,-2.72,506],[1,-2.64,551]],
    [[0,.72,535],[.16,.658,501],[.31,.636,465],[.42,.75,440],[.52,1.57,425],[.7,2.596,458],[.87,2.629,511],[1,2.74,557]]
  ]){
    const strap=profile(path)
    // Carry the transverse fabric direction through the turn over the
    // shoulder. A constant angular offset would reverse the ribbon on
    // the back and collapse its width at the top.
    const rows=chain(62,t=>{
      const [a,y]=strap(t)
      const along=shell(...strap(Math.min(1,t+.001)),2.1).sub(shell(...strap(Math.max(0,t-.001)),2.1))
      const normal=shell(a+.002,y).sub(shell(a-.002,y)).cross(shell(a,y+.2).sub(shell(a,y-.2)))
      return {p:shell(a,y,2.1),span:normal.cross(along).setLength(1.21)}
    })
    const point=(j,d)=>upper(rows[j].p.clone().addScaledVector(rows[j].span,d))
    mesh(linen,5,rows.length-1,(u,v,i,j)=>point(j,u*2-1))
    for(const d of [-1,1])line(rows.map((_,j)=>point(j,d)),.91,pen,1)
  }
  const torso=bind(w,'Spine',y=>y<675?['Chest',1-ease(y,606,675)]:['Pelvis',ease(y,675,829)])
  const silk=mesh(silkWash,n,56,(u,v)=>{
    const a=angle(u)
    return torso(shell(a,mix(cut(a),745,v)))
  })
  wash(silk,satin,bounce)
  const trim=(a,v)=>torso(shell(a,cut(a)+5*v,1.3+1.6*sin(v*PI)))
  mesh(linen,n,5,(u,v)=>trim(angle(u),v))
  line(chain(144,t=>trim(angle(t),0)),[.65,1.08,.94,1.4,1.12,.99,1.48,.75],pen,1)
  line(chain(32,t=>trim(mix(.1,1.38,t),.96)),1.01,soft,1)
  line(chain(15,t=>trim(mix(.69,1.22,t),.61)),1.45,white,1)
  const seam=mark(w,torso,true)
  seam([[951,610],[969,605],[981,596]],1.56)
  seam([[986,595],[975,605],[946,619],[928,628]],1.54)
  seam([[929,629],[939,627],[958,617],[978,605]],1.35)
  seam([[978,612],[951,628],[935,637]],.97)
  seam([[990,611],[962,630],[918,655],[881,667]],1.61)
  seam([[956,647],[935,650],[916,656],[896,667]],.93)
  seam([[924,636],[907,650],[892,667]],1.57)
  seam([[891,665],[914,653],[938,641],[953,629]],1.23)
  seam([[816,664],[795,654],[779,654],[764,658]],1.02)
  seam([[775,638],[788,648],[804,651],[827,672]],1.08)
  seam([[876,657],[893,663],[903,670]],.94)
  seam([[831,681],[864,693],[881,701],[909,697]],.93,soft)
  seam([[971,667],[935,696],[889,712],[845,732]],1.12)
  seam([[831,716],[854,723],[876,727]],1.45,white)
  seam([[869,728],[861,733],[819,739]],1.02)
  seam([[745,554],[759,574],[767,602],[768,621]],.97,soft)

  const drape=mesh(silkWash,n,90,(u,v)=>torso(train(angle(u),v)))
  wash(drape,(x,y,z)=>mix(satin(x,y,z),
    .11+.22*bell(y-806,37)+.43*ease(y,900,981)+.16*bell(x-786,38),ease(y,745,802)),bounce)
  for(const a of [1.02,-2.65]){
    line(chain(30,t=>torso(shell(a,mix(664,745,t),1.35))),.76,soft,1)
    line(chain(54,t=>torso(train(a,t,1.3))),.84,soft,1)
  }
  for(const [a,b,f,k] of [[.92,-.3,.29,.14],[-.4,-1.64,.3,.14],[.01,-1.32,.39,.12],
    [2.03,3.95,.32,.08],[2.67,3.98,.52,.12],[.43,-1.72,.51,.09],[.16,-.78,.8,.12]]){
    line(chain(28,t=>{
      const h=mix(a,b,t)
      return torso(train(h,f-k*sin(h),1.26))
    }),1.23,pen,1)
  }
  const inside=pt(791,913,-114)
  mesh(navy,n,10,(u,v)=>torso(train(angle(u),1-v*.095,-v*6).lerp(inside,v**3)))
  for(const t of [1,.972])line(chain(n,u=>torso(train(angle(u),t,1))),[.85,1.1,.87,1.01,.9],t===1?pen:soft,1)
  return shoulders
}


// Form the knee in flexion. The section normals turn gradually through
// the bend, from the upper surface of the thigh onto the front of the shin.
// The same sections continue through the instep into a low-cut pump.
function leg(w,side){
  const {joints,mesh,line}=w
  const knee=joints[side+' knee'].getWorldPosition(V())
  const ankle=joints[side+' ankle'].getWorldPosition(V()).sub(knee)
  const near=side==='Left',sign=near?1:-1
  const {x:X,y:Y,z:Z}=ankle
  const form=profile([
    [0,222,near?-3:15,near?-41:-29,.1,.1,0],
    [.08,191,near?-5:16,near?-36:-19,53,61,0],
    [.19,103,near?-2:16,near?-19:-8,54,53,-.04],
    [.245,59,near?2:14,near?-9:-5,49,46,-.11],
    [.289,28,near?-4:4,-3,45,44,-.55],
    [.327,7,near?-24:-19,-1,42,43,-1.06],
    [.371,1,-53,0,38,40,-1.56],
    [.423,5,-78,2,36,37,-1.73],
    [.531,X*.43,Y*.425,Z*.4,42,40,-1.8],
    [.661,X*.74,Y*.68,Z*.77,31,29,-1.76],
    [.748,X*.95,Y*.866,Z*.91,21,21,-1.67],
    [.8,X,Y+9,Z,19,19,-1.57],
    [.82,X,Y,Z,20,20,-1.47],
    [.842,X-2,Y-13,Z,24,22,-1.24],
    [.869,X-13,Y-31,Z,26,20,-.82],
    [.897,X-33,Y-46,Z+sign*2,21,19,-.66],
    [.927,X-57,Y-62,Z+sign*5,16,25,-.44],
    [.95,X-79,Y-72,Z+sign*10,14,31,-.08],
    [.969,X-99,Y-74,Z+sign*14,12,28,.07],
    [.988,X-126,Y-75,Z+sign*18,9,15,.15],
    [1,X-140,Y-73,Z+sign*19,.2,.2,.18]
  ])
  const limb=(a,t,h=0)=>{
    const [x,y,z,r,d,tilt]=form(t)
    const patella=bell(t-.304,.031)*bell(a-PI*.5,.56)
    const shin=bell(t-.56,.136)*bell(a-1.6,.33)
    const bone=bell(t-.814,.011)*cos(a)**8
    const v=(r+4*patella+1.63*shin+h)*sin(a)
    return V(x+v*sin(tilt),y+v*cos(tilt),z+(d+2.5*bone+h)*cos(a))
  }
  w.bind(side+' knee',(x,y)=>y<-147? [side+' ankle',ease(-y,-Y-80,-Y-17)]:
    [side+' hip',ease(x,3,102)])
  const opening=a=>.837+.093*ease(sin(a),-.55,.98)
  const calf=mesh(skinWash,52,86,(u,v)=>{
    const a=angle(u)
    return limb(a,v*opening(a))
  })
  wash(calf,(x,y,z)=>.82*ease(x,604,742)+.4*bell(y-908,31)+.17*bell(y-1168,24))
  const stroke=(t,s,a,b,r,m=soft)=>line(chain(22,v=>limb(mix(a,b,v),mix(t,s,v),1.1)),r,m,1)
  stroke(.287,.317,1.24,.54,.93)
  stroke(.32,.351,.47,.7,1.13)
  stroke(.336,.346,.37,.64,1.03,pen)
  stroke(.432,.558,1.38,1.57,1.33,white)
  stroke(.526,.697,-.4,-.2,.76)
  stroke(.337,.359,2.61,2.38,1.12)
  stroke(.805,.82,2.32,2.75,1.2)

  const trim=(a,v)=>limb(a,mix(opening(a)-.002,1,v),1.6*(1-v**6))
  mesh(navy,52,38,(u,v)=>trim(angle(u),v))
  line(chain(80,u=>trim(angle(u),0)),1.3,pen,1)
  line(chain(23,u=>trim(mix(.45,1.8,u),.53)),1.58,shine,1)
  stroke(.929,.98,-.84,-1.04,1.24,pen)

  // Ankle strap, buckle, tapered heel and heel tip.
  mesh(navy,44,4,(u,v)=>limb(angle(u),.788+v*.015,1.68))
  const face=near?0:PI
  w.bead(brass,limb(face,.795,2),[6.8,5,2.2],Q(),12)
  w.bead(navy,limb(face,.795,4),[4,2.5,1],Q(),12)
  w.bind(side+' ankle')
  w.lathe(navy,[[-32,14,17,0,4],[-48,14,15,0,6],[-57,8,9,0,9],[-63,5,6,0,9],
    [-86,3.7,4,0,10],[-87,0,0,0,10]],22)
  w.lathe(brass,[[-84,4,4.5,0,10],[-88,4.3,4.6,0,10],[-88.3,0,0,0,10]],16)
}

export function barBody(w,skull){
  const shoulders=bodice(w,skull)
  leg(w,'Left')
  leg(w,'Right')
  return shoulders
}
