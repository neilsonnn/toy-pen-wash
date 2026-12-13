import * as T from 'three'
import {profile} from './humanoid.js'
import {layerColors} from './paint.js'
import {V,Q,PI,tau,cos,sin,bell,mix,sat} from './boss-tools.js'
import {D,pt,headQ,skin,pen,soft,white,shine,brass,linen,navy} from './bar-rig.js'

const {abs,asin}=Math
const ease=T.MathUtils.smoothstep
const skinWash=skin.clone(),silkWash=linen.clone()
const chain=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const angle=u=>tau*(u-.5)

// Stations specify the two silhouettes, axis depth, breadth and shoulder
// twist. The axis rolls from the raised shoulder into the seated pelvis.
const block=profile([
  [363,776,815,3,21,1],[383,755,838,-3,42,2],[403,740,846,-9,51,4],
  [423,742,852,-16,57,7],[439,747,867,-25,63,14],[450,741,885,-36,72,27],
  [464,696,923,-52,82,65],[486,674,945,-51,94,84],[512,682,959,-51,105,76],
  [530,697,968,-58,111,60],[549,710,974,-61,117,45],[565,703,979,-62,126,24],
  [584,695,982,-65,135,-6],[610,695,987,-77,140,-15],[637,703,990,-100,131,-21],
  [656,718,991,-121,120,-19],[670,749,990,-131,113,-17],[701,772,988,-139,108,-11],
  [725,787,991,-141,111,-8],[745,794,1003,-141,116,-5]
])

// The asymmetric slip runs high over the far side and dips under the near
// arm. Skin, rolled piping and the dress all meet on this same curve.
const neckline=profile([
  [-PI,562],[-2.73,566],[-2.16,582],[-1.71,570],[-1.35,557],
  [-1.04,548],[-.84,562],[-.62,575],[-.39,568],[-.10,544],
  [.07,549],[.19,567],[.42,590],[.66,598],[.88,600],
  [1.14,597],[1.44,585],[1.77,566],[2.24,557],[2.86,560],[PI,562]
])
const cut=a=>neckline(a)[0]
function seamAngle(x,y){
  const [l,r]=block(y)
  return asin(Math.max(-.998,Math.min(.998,(2*x-l-r)/(r-l))))
}
function shell(a,y,h=0){
  const [l,r,z,d,k]=block(y)
  const u=sin(a),v=cos(a)
  const x=mix(l,r,.5+.5*u)
  const front=bell(y-587,49)*bell(a+.56,.89)
  const bust=13*front*(1-.79*bell(a+.79,.21))
  const collar=1.9*bell(y-517+abs(x-776)*.47,8)*bell(a+.38,.72)
  const side=bell(a-.82,.87)+.61*bell(a+2.56,.67)
  const tuck=4*bell(y-631+u*36,6)-1.7*bell(y-639+u*36,4)+
    3.4*bell(y-686+u*55,7)-1.6*bell(y-692+u*55,6)
  const crumple=1.45*sin(8*a+.036*y)+.73*sin(13*a-.07*y)
  const release=ease(y,706,745)
  const fold=h+(1-release)*(bust+collar+ease(y,576,608)*(side*tuck+crumple))
  return pt(x+fold*u,y,z+u*k+(d+fold)*v)
}

// Pigment is carried by the surface itself. Keep the edge guide clean
// where the pale reflected light meets the narrow pool of deep rose.
export function barFabric(actor){
  for(const part of actor.children){
    if(part.material===silkWash)layerColors(part,'#ecd4cb',.95,'#bd8993',.84)
    if(part.material===skinWash)layerColors(part,'#f7cabb',.74,'#edb2bb',.58)
  }
}
function wash(g,field,glow){
  const p=g.attributes.position
  const color=new Float32Array(p.count),layers=new Float32Array(3*p.count)
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),k=1-z/D
    const x=728+(p.getX(i)-728)/k,y=408+(408-p.getY(i))/k
    color[i]=sat(field(x,y,z))
    if(glow)layers.set(glow(x,y,z),i*3)
  }
  g.setAttribute('paintLayers',new T.BufferAttribute(layers,3))
  g.setAttribute('undertone',new T.BufferAttribute(color,1))
}
function complexion(x,y,z){
  const edge=482-.48*abs(x-793)+2.1*sin(x*.21)
  const shade=ease(y-edge,-3,2)*(1-ease(y-562+abs(x-761)*.08,-4,2))*bell(x-764,119)
  const arm=(1-ease(.85*y+x-1370,-2,3))*ease(x,832,868)*bell(x-888,75)*bell(y-538,64)
  return .87*shade+.98*arm+.35*bell(y-409,19)*bell(x-811,53)+.39*bell(x-727,21)*bell(y-490,59)
}
function satin(x,y,z){
  const wrinkle=sin(y*.29+x*.131)+1.4*sin(x*.081-y*.25)
  const cast=(1-ease(x+.69*y+wrinkle-1298,-3,3))*ease(x-.12*y-677,-4,4)*bell(y-610,132)*ease(z,-54,19)
  const tuck=bell(y-626+.52*(x-956),6)*bell(x-949,45)
  return .82*cast+.41*tuck+.13*bell(y-746,48)+.07*ease(y,683,735)
}
function bounce(x,y,z){
  const fold=bell(y-626+.52*(x-956),6)
  const edge=x+.69*y-1295+1.8*sin(y*.13)+2.6*sin(y*.22)
  const light=bell(y-655,81)*ease(z,-126,-28)
  return [light*(1-.48*fold),.29*fold,edge/10]
}
function armLight(x,y,z){
  const edge=x+.85*y-1368+1.7*sin(x*.09)
  const glow=bell(y-571,50)*ease(z,-102,-20)
  const collar=Math.min(x-764-.21*(y-511),y-511+.34*(x-770),535-y-.68*(x-770))
  return [glow+.96*bell(x-777,29)*bell(y-522,21),.18*glow,Math.max(edge,collar)/9]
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
  return p
}

// The layout coordinate system is used for measurements, not a screen
// projection at runtime. Every stroke, like every panel, is skinned.
function bind(w,name,blend){
  const root=w.joints[name].getWorldPosition(V())
  w.bind(name,blend?((x,y,z)=>blend(408+(408-y-root.y)/(1-(z+root.z)/D))):null)
  return p=>p.sub(root)
}
function mark(w,local){
  return (path,r=1.15,m=pen)=>{
    const points=[]
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v]=path[i]
      const n=Math.ceil(Math.hypot(u-x,v-y)/6)
      for(let k=0;k<n;k++){
        const h=mix(y,v,k/n)
        points.push(local(shell(seamAngle(mix(x,u,k/n),h),h,1.36)))
      }
    }
    points.push(local(shell(seamAngle(...path.at(-1)),path.at(-1)[1],1.36)))
    w.line(points,r,m,1)
  }
}

function bodice(w){
  const {mesh,line}=w,n=112
  const upper=bind(w,'Neck',y=>y<430?['Head',1-ease(y,377,430)]:['Chest',ease(y,430,479)])
  const bare=mesh(skinWash,n,63,(u,v)=>{
    const a=angle(u)
    return upper(shell(a,mix(363,cut(a),v)))
  })
  wash(bare,complexion,armLight)
  // The head was authored looking forward. Invert its rest rotation in
  // the attachment band so the throat inserts under the posed jaw.
  const anchor=w.joints.Head.getWorldPosition(V()),p=V()
  const {position,skinWeight}=bare.attributes
  const rotation=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(headQ))
  const basis=new T.Matrix3()
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i)
    if(bare.attributes.skinIndex.getY(i)!==w.joints.Head.userData.id)continue
    const t=skinWeight.getY(i)
    basis.identity()
    for(let j=0;j<9;j++)basis.elements[j]=mix(basis.elements[j],rotation.elements[j],t)
    p.sub(anchor).applyMatrix3(basis.invert()).add(anchor)
    position.setXYZ(i,p.x,p.y,p.z)
  }
  bare.computeVertexNormals()
  const collar=mark(w,upper)
  collar([[741,421],[746,447],[752,460],[769,483],[780,506]],1.36)
  collar([[720,471],[738,493],[755,506],[764,510]],1.03,soft)
  collar([[764,511],[770,522],[777,524],[795,512],[828,489]],1.28)
  collar([[768,518],[773,527],[784,523]],2.45,white)
  collar([[692,521],[702,524],[712,530],[722,544]],1.65)
  collar([[918,532],[914,540],[910,553],[906,557]],1.25)
  collar([[906,574],[914,582],[921,598]],1.22)
  collar([[812,483],[819,478],[829,459]],.8,soft)
  collar([[747,481],[756,495],[760,497]],.72,soft)

  // Narrow self-fabric straps run across the shoulders, into the back.
  for(const [i,path] of [
    [[0,-1.04,548],[.18,-.5,502],[.3,-.49,475],[.4,-.78,456],[.5,-1.57,449],[.66,-2.31,472],[.85,-2.69,516],[1,-2.9,cut(-2.9)]],
    [[0,.05,cut(.05)],[.14,.14,502],[.29,.38,469],[.51,.95,439],[.59,1.57,434],[.7,2.02,452],[.87,2.46,512],[1,2.73,cut(2.73)]]
  ].entries()){
    const strap=profile(path)
    const point=(t,d)=>{
      let [a,y]=strap(t)
      if(i===0&&t<.5)a=mix(seamAngle(727+19*((548-y)/98)**2,y),a,ease(t,.41,.5))
      return upper(shell(a+d*.022,y,2.1))
    }
    mesh(linen,5,52,(u,v)=>point(v,u*2-1))
    for(const d of [-1,1])line(chain(52,t=>point(t,d)),1.07,pen,1)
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
  const seam=mark(w,torso)
  seam([[951,610],[969,605],[981,596]],1.34)
  seam([[986,595],[975,605],[946,619],[928,628]],1.32)
  seam([[978,612],[951,628],[935,637]],.97)
  seam([[990,611],[962,630],[918,655],[881,667]],1.61)
  seam([[956,647],[935,650],[916,656],[896,667]],.93)
  seam([[924,636],[907,650],[892,667]],1.44)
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

export function barBody(w){
  bodice(w)
  leg(w,'Left')
  leg(w,'Right')
}
