// The crown, facial planes, jaw and throat are successive sections of
// one head. The first ring turns under the chin to meet the throat.
// All measurements here are head local with the gaze along positive Z.
import {MathUtils,CatmullRomCurve3} from 'three'
import {profile} from './humanoid.js'
import {barEyes,barCornea} from './bar-eyes.js'
import {viewDrawing} from './view-lines.js'
import {pen,soft,white,brass} from './bar-rig.js'
import {paint,ink,paintLayers,layerColors} from './paint.js'
import {V,Q,PI,tau,mix,sin,cos,abs,bell} from './boss-tools.js'

const ease=MathUtils.smoothstep
const glaze=paint('#e9beb1',{region:'skin',shadow:'#d39c98',highlight:'#fff0de',seamInk:.045,spec:.05})
const lashes=ink('#241522'),rose=ink('#9b5257')
const earSkin=paint('#edb39f',{region:'skin',shadow:'#d78f7e',seamInk:.26,spec:.045})
const bright=ink('#f6b658')
const stations=[
  // station, half breadth, anterior, side depth, posterior, heights (front, jaw, back)
  [0,44,51,-12,-71,-89,-72,-54],
  [1,53,70,-10,-81,-106,-79,-53],
  [2,59,97,-8,-91,-122.4,-80,-51],
  [3,64,110.85,-4,-100,-118.6,-77,-48],
  [4,72,115.6,1,-108,-104,-72,-45],
  [5,77,115.8,4,-114,-86,-67,-42],
  [6,82,113.7,4,-118,-72,-61,-39],
  [7,89,115,3,-122,-59,-53,-36],
  [8,93,114,1,-125,-43,-41,-33],
  [9,96,112,-1,-128,-32,-32,-29],
  [10,98,108,-2,-130,-19,-19,-19],
  [11,98,106,-4,-132,-5,-5,-5],
  [12,98.5,107,-5,-133,12,12,12],
  [13,99,108,-7,-131,29,29,29],
  [14,98,106,-8,-127,47,47,47],
  [15,94,100,-9,-119,66,66,66],
  [16,86,89,-11,-106,83,83,83],
  [17,72,71,-13,-91,98,98,98],
  [18,53,46,-15,-71,109,109,109],
  [19,29,15,-16,-45,115,115,115],
  [20,0,-17,-17,-17,117,117,117]
]
const section=profile(stations)
const lip=x=>-61.5-.005*x*x+.77*bell(abs(x)-6,4.5)
function front(x,y,w,nose,side){
  const f=abs(x)/w
  const a=abs(x),cheek=bell(a-54,22)
  const round=2.22+.32*bell(y+17,32)
  const plane=side+(nose-side)*Math.sqrt(Math.max(0,1-f**round))
  // Planes of the brow, inset orbital rim, zygoma and lower cheek.
  const supra=2.6*bell(y-18-3*bell(a-31,19),12)*bell(a-42,27)
  const temple=-2.65*bell(a-83,10)*bell(y-7,28)
  const mound=2.2*cheek*bell(y+33,20)-2.6*bell(a-58,18)*bell(y+62,22)
  const nasal=9.18*bell(x,12.4)*bell(y+17,23)
    +9.41*bell(x,9.7)*bell(y+28.1,8.2)+4.7*bell(a-10.2,5.6)*bell(y+32,5.7)
    -2.4*bell(a-7.8,3.6)*bell(y+35.6,1.83)+3.8*bell(x,3.8)*bell(y+34.9,4.1)
    -1.13*bell(x,2.36)*bell(y+45,7.1)
  const h=y-lip(x)
  const mouth=bell(x,23)*(2.77*bell(h,15)+3.3*bell(h-3,4.2)+4.1*bell(h+4,4.9)
    -2.5*bell(h,1.77)-2.9*bell(h+13,5.39))-1.9*bell(a-21,3.2)*bell(h,3)
  const chin=2.63*bell(x,22)*bell(y+95,14)-2.3*bell(a-37,17)*bell(y+86,26)
  const base=plane+(supra+temple+mound+nasal+mouth+chin)*(1-f**6)*ease(y,-119,-108)
  const bed=ease(a,10,29)*(1-ease(a,64,82))*ease(y,-48,-24)*(1-ease(y,4,23))
  return mix(base,barCornea(x,y),bed)
}
export const headRings=224
function skull(a,t){
  const [w,nose,side,back,hy,jy,by]=section(t)
  if(!w)return [0,hy,side]
  const x=w*sin(a),f=cos(a)
  if(f<0)return [x,mix(jy,by,-f),mix(side,back,-f)]
  const y=mix(jy,hy,f**1.62)+bell(t-2.5,1.65)*3.4*bell(abs(x)-31,14)
  const z=front(x,y,w,nose,side)
  return [x,y,z]
}
function facePoint(x,y,lift=0){
  // Invert the ascending facial sections, keeping the pen anchored on
  // the turned cheek as it passes from mouth to nose.
  let low=3,high=18,p
  for(let i=0;i<17;i++){
    const t=.5*(low+high)
    const w=section(t)[0]
    p=skull(Math.asin(MathUtils.clamp(x/w,-1,1)),t)
    if(y>p[1])low=t
    else high=t
  }
  return [x,y,p[2]+lift]
}
function powder(x,y,z){
  const a=abs(x),cheek=bell(a-49,22)
  const edge=-30-17*bell(a-48,32)+2.7*cos(x*.117)+.87*sin(x*.193+y*.082)
  const mask=ease(z,20,76)*(1-ease(y,63,99))
  const pigment=.72+.18*cheek*bell(y+28,13)+.09*bell(x,21)*bell(y+12,24)
  const lid=.27*bell(a-46,22)*bell(y-1,13)
  return [mask*pigment,mask*lid,(y-edge)/10]
}
export function finishPortrait(actor){
  actor.traverse(m=>{
    if(m.material!==glaze)return
    layerColors(m,'#ec8066',.89,'#80547e',.5)
    if(m.isSkinnedMesh)m.userData.orbit=true
  })
}
export function portrait(w){
  const head=w.joints.Head,origin=head.getWorldPosition(V())
  head.userData.headOrigin=origin.toArray()
  w.bind('Head')
  const face=w.mesh(glaze,headRings,156,(u,v)=>skull(tau*(u-.5),v*20))
  paintLayers(face,(x,y,z)=>powder(x-origin.x,y-origin.y,z-origin.z))
  const eyes=barEyes({head,skin:glaze,field:powder,depth:(x,y)=>facePoint(x,y)[2]})
  const draw=(points,nib,m=pen,d=1.13)=>{
    const q=new CatmullRomCurve3(points.map(([x,y])=>V(x,y,0)))
    w.line(q.getPoints(points.length*5).map(({x,y})=>facePoint(x,y,d)),nib,m,1)
  }
  for(const s of [-1,1]){
    const stroke=(path,...rest)=>draw(path.map(([x,y])=>[s*x,y]),...rest)
    stroke([[23,22.7],[33,27.7],[45,29.8],[55,28.2],[68,22.2],[74,16.4]],
      [.16,2.28,2.72,2.48,1.73,.73,.04],lashes,1.83)
    stroke([[26,24.9],[34,28.6],[40,29.4]],.89,soft)
    stroke([[30,6.2],[38,9.8],[47,9.9],[56,6.6],[66,-2.2]],1.08,soft,2.3)
    const nose=viewDrawing(head,soft,'Alar groove '+s,{side:s,from:-6,to:49,fade:15,fixedWidth:true})
    nose.path((x,y)=>facePoint(s*x,y,1.08),[[5.8,-35.7],[8.7,-35.4],[10.6,-35.9]],1.02)
    nose.path((x,y)=>facePoint(s*x,y,.98),[[12.7,-31.4],[13.8,-33.8],[13.1,-35.2]],.63)
    nose.finish()
    const tip=viewDrawing(head,pen,'Underside '+s,{side:s,from:26,to:91,fade:18,fixedWidth:true})
    tip.path((x,y)=>facePoint(s*x,y,.95),[[6.6,-35.5],[7.8,-35.3],[9.4,-35.9]],1.25)
    tip.finish()
    const crease=viewDrawing(head,soft,'Lower socket '+s,{side:s,from:25,to:96,fade:16,fixedWidth:true})
    crease.path((x,y)=>facePoint(s*x,y,1.32),[[51,-25.5],[54,-24.4],[57,-22.4]],.84)
    crease.finish().userData.orbit=true
  }
  const line=x=>lip(x)+.44*sin(.21*x)-.041*x
  draw([-21,-19,-16,-12,-6,0,6,12,17,21].map(x=>[x,line(x)]),[.13,1.04,1.23,1.11,1.06,.76,.05],pen,1.64)
  draw([[-6,-68.5],[-3,-69.1],[4,-68.7]],.77,rose,.97)
  draw([[-14.4,-51.2],[-14.8,-52],[-14.7,-52.7]],1.45,pen,1.31)
  ears(w)
  return {face,direct(open,x,y,tracking){
    const shift=tracking?Math.tanh(2.39*x):MathUtils.clamp(-.73+x*3.5,-1,1)
    eyes(open,shift,tracking?-17*y:1.5-12*y)
  }}
}

function ears(w){
  const outline=new CatmullRomCurve3([[-15,-5],[-13,13],[-8,22],[4,26],[13,21],[18,10],[16,-2],[10,-14],[0,-22],[-9,-24],[-14,-18]].map(([x,y])=>V(x,y,0)),true)
  for(const s of [-1,1]){
    w.bind('Head')
    const tilt=Q(s*1.24,-.14,-s*.06)
    const at=(x,y,z)=>V(x*s,y,z).applyQuaternion(tilt).add(V(s*94,-39,9))
    const pin=at(-7,-18.6,5.8)
    const ear=w.mesh(earSkin,52,30,(u,v)=>{
      const p=outline.getPoint(u%1).multiplyScalar(sin(PI*v))
      const {x,y}=p
      const rim=3.7*bell(v-.318,.053)*ease(y,-21,-6)
      const hollow=-4.4*bell(x,5.4)*bell(y+2,7.8)
      const fold=3.6*bell(x-5+.4*y,3)*bell(y-7,9.2)
      return at(x,y,cos(PI*v)*(v<.5?8.6:18.1)+(v<.5?rim+hollow+fold:0))
    })
    const draw=w.relief(ear,V(0,0,1).applyQuaternion(tilt))
    for(const [a,width] of [
      [[[-11,11],[-4,19],[5,21],[10,17],[12,12],[11,7],[8,6]],1.15],
      [[[7,15],[3,11],[2,6],[-2,3],[-6,1],[-6,-4],[-3,-7],[2,-8]],1.42],
      [[[-2,2],[3,2],[5,-2]],.86],[[[6,-10],[9,-7],[12,-3]],1.06]
    ])draw(a.map(([x,y])=>at(x,y,3).toArray()),width,pen,1)
    const key=s>0?'Earring':'Earring opposite'
    const e=w.joints[key]
    e.position.copy(pin)
    e.userData.hangingAxis=[0,-1,0]
    w.bind(key)
    w.sweep(brass,[[0,0,-3],[0,1,1],[1,-8,2],[0,-21,2]],[1.04,.85,.81,.63])
    for(let i=0;i<3;i++){
      const c=V(s*(i===1?2.8:.42),-8.23*i,2),r=[3.7,4.29,5.23][i]
      const petal=(a,b)=>V(cos(a),sin(a),0).multiplyScalar((r+1.03*sin(4*a+.79*i))*sin(PI*b)).add(V(0,0,r*.72*cos(PI*b))).add(c)
      w.mesh(brass,28,7,(u,v)=>petal(u*tau,v))
      w.line(Array.from({length:26},(_,j)=>petal(j*tau/25,.5)),[.65,1.03,.88,.56],pen,1)
      w.bead(bright,c.clone().add(V(0,0,r*.68)),[1.72,1.77,.92])
      w.line([petal(1.74,.39),petal(1.97,.26),petal(2.19,.21)],1.17,white)
    }
  }
}
