import {BufferGeometry,Float32BufferAttribute,MathUtils,CatmullRomCurve3} from 'three'
import {barTorso} from './bar-anatomy.js'
import {torsoSkin,circumference} from './bar-shoulders.js'
import {headRings} from './bar-portrait.js'
import {profile} from './humanoid.js'
import {headQ,skinWash,skin,pen,soft,white,linen} from './bar-rig.js'
import {layerColors,paintLayers,paint} from './paint.js'
import {V,PI,tau,sin,cos,bell,mix} from './boss-tools.js'
const {abs}=Math
const ease=MathUtils.smoothstep
const linenBack=paint('#765a6a',{region:'cloth',shadow:'#4e3749',spec:.07})
const biasTape=paint('#cbb2b1',{region:'cloth',shadow:'#705261',spec:.15})
const seam=profile([[0,555],[.14,550],[.42,537],[.69,524],[.81,528],[1.07,554],
  [1.38,577],[1.68,584],[2.11,575],[2.54,552],[2.77,559],[PI,571]])
const border=a=>seam(abs(a))[0]+3.4*sin(a)-2.6*sin(2*a)
const curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))

// Sew the neck's two rings per skull meridian down to one per chest
// meridian. The upper boundary has the same bind coordinates and weights
// as the jaw. Pressure around the chin settles before reaching the collar.
function throat(w,face,trunk){
  const m=headRings,n=circumference,rows=22
  if(m!==2*n)throw Error('Expected two axial head samples per shoulder ring')
  const upper=face.attributes,lower=trunk.attributes
  const head=w.joints.Head.getWorldPosition(V()),origin=w.joints['Chin support'].getWorldPosition(V())
  const top=i=>V().fromBufferAttribute(upper.position,i%m).sub(head).applyQuaternion(headQ).add(head)
  const base=i=>V().fromBufferAttribute(lower.position,i%n)
  const coords=[],tri=[]
  const points=Array.from({length:m},(_,i)=>top(i))
  for(let j=0;j<=rows;j++){
    const v=j/rows
    for(let i=0;i<m;i++){
      const k=i+j*m,a=tau*(i/m-.5),l=Math.floor(i*.5)
      const end=base(l).lerp(base(l+1),i%2*.5)
      const p=points[i].clone().lerp(end,v)
      const arch=(1.55+1.46*cos(a))*.5*sin(PI*v)
      p.x-=sin(a-.83)*arch
      p.z-=cos(a-.83)*arch
      coords.push(...p.sub(origin))
      if(j<1)continue
      const z=j*m+(i+1)%m
      if(j===rows){
        if(i%2===0)tri.push(k-m,k,z-m)
        else tri.push(k-m,k-1,z,z,z-m,k-m)
      }else tri.push(k-m,k,z-m,z-m,k,z)
    }
  }
  const patch=new BufferGeometry()
  patch.setAttribute('position',new Float32BufferAttribute(coords,3))
  patch.setIndex(tri)
  w.bind('Chin support')
  w.cut(skinWash,patch)
  const {position,normal,skinIndex,skinWeight}=patch.attributes
  const anchor=w.joints['Chin support'].userData.id
  for(let i=0;i<m;i++){
    const l=i>>1
    const baseWeight=lower.skinWeight.getX(l)
    for(let j=1;j<=rows;j++){
      const vertex=j*m+i,amount=baseWeight*ease(j,0,rows)
      skinIndex.setXY(vertex,anchor,lower.skinIndex.getX(l))
      skinWeight.setXY(vertex,1-amount,amount)
    }
    const v=rows*m+i
    const skull=V().fromBufferAttribute(upper.normal,i)
    normal.setXYZ(i,...skull)
    position.copyAt(i,upper.position,i)
    skinIndex.setX(i,w.joints.Head.userData.id)
    if(i%2===0){
      position.copyAt(v,lower.position,l)
      normal.copyAt(v,lower.normal,l)
    }
  }
}

function surface(a,d,offset=0){
  // The satin gathers along the bias above the waist. The two side seams
  // take the tension, leaving longer, flatter turns across the centre back.
  const side=bell(abs(a)-1.69,.58)
  const fold=bell(d-624-29*sin(a+.45),7)-.66*bell(d-631-29*sin(a+.45),5)
  const pull=bell(d-659+39*cos(a+.59),8)-.46*bell(d-666+39*cos(a+.59),6)
  const rib=bell(d-602+28*sin(a-.7),6)-.53*bell(d-608+28*sin(a-.7),5)
  const wrinkle=.63*sin(7*a-.042*d)+.94*cos(11*a+.021*d)
  const gathers=ease(d,border(a),border(a)+16)*(1-ease(d,714,772))
  const cloth=gathers*((4.4*fold+4.6*pull+3*mirrorFold(a,d)+3.11*rib)*(.26+.81*side)+wrinkle)
  return barTorso(a,d,offset+cloth)
}
function mirrorFold(a,d){
  const k=d-666+43*sin(2*a)
  return bell(k,6)-.43*bell(k-7,4)
}

export function bust(w,face){
  const chest=w.joints.Chest.getWorldPosition(V())
  const local=p=>p.sub(chest)
  const neck=(x,y,z)=>{
    const dx=x+chest.x-797,dz=z+chest.z+9
    const weight=.9*ease(y+chest.y,327,377)*(1-ease(Math.hypot(dx,dz),52,116))
    return ['Chin support',weight]
  }
  const angle=t=>(t-.5)*tau
  w.bind('Chest',neck)
  const panels=torsoSkin(w,local,(u,v)=>{
    const a=angle(u)
    const d=v<=.8125?mix(426,522,(v-.3125)/.5):mix(522,border(a),(v-.8125)/.1875)
    return surface(a,d)
  },skinWash)
  panels.skin=skinWash
  throat(w,face,panels.g)
  w.bind('Chest',neck)
  const stroke=(points,width=1,m=pen)=>{
    const line=new CatmullRomCurve3(points.map(([a,y])=>V(a*100,y,0)))
    w.line(line.getPoints(points.length*5).map(p=>local(surface(p.x/100,p.y,1.31))),width,m,1)
  }
  for(const s of [-1,1]){
    stroke([[.07*s,488],[.22*s,482],[.42*s,477],[.64*s,473],[.78*s,468]],1.05,soft)
    stroke([[s*.67,438],[s*.54,454],[s*.32,475],[s*.18,483]],1.03,soft)
    stroke([[1.21*s,538],[1.26*s,545],[1.23*s,554]],1.01)
    stroke([[1.45*s,552],[1.34*s,566],[1.39*s,574]],.79)
    stroke([[2.61*s,522],[2.54*s,504],[2.35*s,490]],.96,soft)
    const stripe=profile([[0,.65,border(s*.65)+3.3],[.18,.514,491],[.26,.537,466],
      [.35,.734,448],[.41,.966,441],[.51,1.58,434],[.59,2.18,436],
      [.74,2.49,481],[1,2.54,border(2.54*s)+3]])
    const rows=curve(76,t=>{
      const p=u=>{const [a,y]=stripe(u);return surface(s*a,y,1.96)}
      const [a,y]=stripe(t)
      const normal=surface(s*a+.01,y).sub(surface(s*a-.01,y)).cross(surface(s*a,y+1).sub(surface(s*a,y-1))).normalize()
      const edge=normal.cross(p(t+.002).sub(p(t-.002))).setLength(1.87)
      return {center:p(t),edge}
    })
    const at=(j,b)=>local(rows[j].center.clone().addScaledVector(rows[j].edge,b))
    w.mesh(biasTape,4,rows.length-1,(u,v,i,j)=>at(j,2*u-1))
    for(const side of [-1,1])w.line(rows.map((_,j)=>at(j,side)),[.58,.86,.75,.68],pen,1)
  }
  stroke([[-.18,481],[-.08,488],[0,492],[.086,488],[.157,483]],1.04)
  stroke([[-.014,494],[.08,493],[.17,488]],1.24,white)
  stroke([[PI,472],[PI,499],[PI,520]],.77,soft)
  // The slip is its own closed layer with a rolled top edge and a small
  // return at the hem. The finished bust can stand on its own in a viewer.
  w.bind('Chest',(x,y)=>['Spine',1-ease(chest.y+y,78,199)])
  const n=circumference,hem=783
  const silk=w.mesh(linen,n,78,(u,t)=>{
    const a=-angle(u)
    return local(surface(a,mix(border(a),hem,t)))
  })
  paintLayers(silk,(x,y,z,i)=>{
    const a=-angle(i%(n+1)/n),fold=sin(8*a+.02*y)
    const shade=bell(a+.56,.47)*ease(y,120,224)
    return [.32*bell(y-167,60),shade+.09*fold,(-a-.17+.12*fold)*4,.23+.36*shade]
  })
  w.mesh(biasTape,n,5,(u,v)=>{
    const a=-angle(u)
    return local(surface(a,border(a)+5*v,1.88+1.24*sin(PI*v)))
  })
  w.line(curve(n,t=>{const a=angle(t);return local(surface(a,border(a),1.96))}),[1.02,.87,1.12,.91,1.06],pen,1)
  for(const s of [-1,1]){
    stroke([[.62*s,537],[.89*s,558],[1.2*s,578],[1.62*s,589],[2.01*s,585]],.87,soft)
    stroke([[.91*s,602],[1.13*s,611],[1.38*s,620],[1.57*s,620]],1.13)
    stroke([[.71*s,646],[1.09*s,641],[1.49*s,624],[1.87*s,600]],1.2)
    stroke([[1.11*s,647],[1.63*s,625],[1.75*s,619]],.96,soft)
    stroke([[1.69*s,584],[1.6*s,621],[1.51*s,668],[1.54*s,710],[1.5*s,780]],1.08)
    stroke([[1.57*s,724],[1.89*s,702],[2.18*s,692]],1.01,soft)
  }
  stroke([[-.77,581],[-.59,620],[-.15,666],[.14,674],[.32,681]],1.29)
  stroke([[.16,680],[.49,659],[.92,626]],1.02)
  stroke([[-1.42,698],[-.81,668],[-.63,654]],1.42)
  stroke([[-1.29,688],[-1.1,680],[-.77,665]],.86,soft)
  const center=surface(0,hem).lerp(surface(PI,hem),.5)
  w.mesh(linenBack,n,4,(u,v)=>local(surface(angle(u),hem).lerp(center,v)))
  for(const s of [-1,1]){
    stroke([[1.99*s,721],[2.18*s,680],[2.22*s,654],[2.39*s,619]],.79,soft)
    stroke([[1.92*s,660],[2.12*s,648],[2.31*s,643]],1.07,white)
  }
  return panels
}
export function finishBust(actor){
  for(const part of actor.children){
    if(part.material===linenBack)part.name='Mina / slip hem'
    if(part.material===linen)layerColors(part,'#ffe4ce',.55,'#563752',.6)
    if(part.material===skin||part.material===skinWash){
      // One continuous stain on the stitched neck, shoulders and arms.
      // These are bind-space centimetre fields, independent of camera.
      paintLayers(part.geometry,(x,y,z)=>{
        const glow=bell(x-573,33)*bell(y-258,84)
        const right=ease(y,234,329)*(1-ease(z,-66,19))*(1-ease(x,767,824))
        const underChin=bell(x-773,102)*ease(y,251,308)*(1-ease(y,327,390))
        const collar=bell(y-274+sin(.04*x)*8,16)*bell(x-760,37)
        const band=y-306+sin(.041*x)*6+.19*(x-769)
        const shoulder=bell(x-895,46)*bell(y-364,53)
        const rim=ease(y,345,374)*bell(x-851,82)
        const warm=.98*right+.63*underChin+.16*shoulder
        return [.61*collar+.33*glow+.42*rim,.25*bell(y-200,60),(z+34)/16+.28*band/17,warm]
      })
      layerColors(part,'#ffe0ca',.89,'#d0959b',.36)
    }
  }
}
