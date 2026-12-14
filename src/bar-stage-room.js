import {MathUtils} from 'three'
import {ink,paint,paintLayers,layerColors} from './paint.js'
import {D,pt} from './bar-rig.js'
import {V,tau} from './bar-stage-solids.js'

const {lerp}=MathUtils
const {sin,cos,exp,max}=Math
const wallZ=-2220
const tint=(base,shadow,spec=.019)=>paint(base,{region:'set',shadow,spec,seamInk:.28})
const plaster=tint('#1f1821','#1b151e')
const timber=tint('#2c2533','#251e29')
const timberDark=tint('#261f2b','#211b26')
const curtain=tint('#1e1f41','#191b38',.03)
const lantern=tint('#312c42','#201d2d',.019)
const lens=tint('#333855','#262848',.032)
const crease=ink('#110e17')
const worn=ink('#373048')
const stain=ink('#242034')

// The back wall, raked ceiling and all their marks meet at one cornice.
const ceilingY=(x,z)=>573-.11*(x-728)+.205*(z-wallZ)
export const underCeiling=p=>p.y<ceilingY(p.x,p.z)
const wallX=x=>pt(x,408,wallZ).x
const wall=(x,t,d=0)=>V(wallX(x),lerp(ceilingY(wallX(x),wallZ),-639,t),wallZ+d)

// Author a few connected, irregular strokes. The fields are baked once
// into the vertices of the boards and plaster in their rest position.
// Crossing the coving bends one stroke across both surfaces.
function nightWash(x,y,z){
  const k=1-Math.min(0,z)/D
  const a=728+(x-728)/k,b=408+(408-y)/k
  const u=a+5*sin(.059*a+.024*b)+3*cos(.112*a-.047*b)
  const v=b+4*sin(.075*b+.024*a)+3*cos(.093*b+.054*a)
  const pool=(cx,cy,w,h,slope=0)=>{
    const f=(v-cy)/h,g=(u-cx-slope*f)/w
    return exp(-g*g-f*f)
  }
  const spill=pool(505,268,77,102,-52)
  const halo=pool(532,312,44,145,-15)
  const front=pool(172,72,68,107,12)
  const cross=pool(369,-21,143,98,49)
  const upper=pool(55,-42,89,96,-43)
  const side=pool(225,351,88,114,7)
  const dim=pool(270,221,84,198,-60)+pool(22,364,142,176,32)
  const strength=max(spill*.72,halo*.68,front*.4,cross*.56,upper*.53,side*.42,
    .29*pool(314,183,52,171,-31),.32*pool(328,550,125,138,29))
  const drag=.043*sin(.105*u+.011*v)+.036*cos(.034*u-.023*v)+.038*sin(.071*u+.036*v)
  return [strength*(1+drag),.12*dim+.29*front,.05+.67*strength-.14*dim+drag]
}

export function washRoom(group){
  for(const mesh of group.children){
    const m=mesh.material
    if(m===plaster||m===timber||m===timberDark){
      paintLayers(mesh.geometry,nightWash)
      layerColors(mesh,m===plaster?'#344270':'#38487d',.84,'#354eaa',.64)
    }else if(m===curtain){
      paintLayers(mesh.geometry,(x,y,z)=>{
        const t=(x-51)/337,h=(y+121)/583
        const edge=.54*sin(5*t-3.5*h)-h+.51
        const light=exp(-((t-.53)**2*6.3+(h-.17)**2*4.7))
        return [.19+.48*light,.74*(.5+.5*cos(21*t+1.9*h-.003*z)),edge]
      })
      layerColors(mesh,'#333f70',.45,'#1d2249',.52)
    }
  }
}

export function ceiling({grid,nib,arc,beam}){
  const surface=(x,z,drop=0)=>V(x,ceilingY(x,z)-drop,z)
  grid(128,112,plaster,(u,v)=>surface(lerp(-1820,2910,u),lerp(wallZ-7,2360,v)),false)
  // A recessed lens and two low, broken strokes around the ferrule.
  const x=280,z=-1958
  const ring=(a,r,h)=>surface(x+cos(a)*r,z+sin(a)*r*1.52,h)
  grid(38,3,lantern,(u,v)=>ring(u*tau,lerp(45,42,v),v*7),true)
  grid(38,2,lens,(u,v)=>ring(u*tau,42*v,6.6),true)
  beam(surface(x,z),surface(x,z,3),39,lantern,43,32)
  nib(arc(a=>ring(a,41,7.45),-.2,6.81,44),[1,3.1,2.5,3.3,.13],crease,1)
  nib(arc(a=>ring(a,35,7.54),.34,3.86,27),2.19,stain,1)
  nib(arc(a=>ring(a,38,7.8),-1.69,.28,14),1.66,worn,1)
}

export function backWall({grid,arc,nib,beam,block}){
  grid(85,33,timberDark,(u,v)=>wall(lerp(-430,1711,u),v,-11),false)
  for(let i=0;i<22;i++){
    const a=i*46-262,b=a+46
    const surface=(u,v,d=0)=>wall(lerp(a,b,u),v,d-.83*sin(13*v+i*.9))
    grid(4,31,i%6===1?timberDark:timber,(u,v)=>surface(u,v),false)
    nib(arc(t=>surface(.017,t,2.1),.001,.89,16),[1.46,2.19,1.86,.96,.09],crease,1)
    if(i%5===0)continue
    if(i===8||i===9||i===17)nib(arc(t=>surface(.94+.025*cos(28*t),t,3),.004,.33,13),2.14,crease,1)
    nib(arc(t=>surface(.088+.017*cos(37*t+i),t,1.6),.018,.13+.037*(i%3),8),1.08,stain,1)
    if(i%3===1)nib(arc(t=>surface(.966+.012*sin(40*t+i),t,1.8),.02,.28,11),1.19,worn,1)
  }
  const sill=(t,d,h)=>wall(lerp(-416,705,t),0,d).add(V(0,-h,0))
  beam(sill(0,1,6),sill(1,1,6),7.4,timberDark)
  for(const [a,b,d,h,w,m] of [
    [.18,.96,8,4,3.08,crease],[.49,.92,7,11,1.72,stain],
    [.38,.72,12,9,1.15,worn],[.68,.93,8,7,1.83,crease]
  ]){
    nib(arc(t=>sill(t,d,h+1.3*sin(21*t)),a,b,22),w,m,1)
  }
  // Recessed backing for the lintel, curtain and plaque.
  block(pt(426,554,-2169),458,700,102,lantern)
  block(pt(455,355,-2152),227,79,146,timberDark)
  const fold=(u,v)=>{
    const x=343+181*u-19*v+2.9*sin(5*u+v*8)
    const y=391+16*u+v*290+sin(u*5)*3
    const z=-2064+10*sin(22*u+2*v)+8*sin(15*u-5*v)
    return pt(x,y,z)
  }
  grid(42,24,curtain,fold,false)
  for(const [u,v,w] of [[.081,.43,1.13],[.282,.34,.96],[.311,.24,.78],[.67,.31,.96],[.951,.69,1.45],[.921,.41,1.24]]){
    nib(arc(t=>fold(u+(.048*sin(5.46*t)-.117*t)*v,t*v).add(V(0,0,5)),0,1,16),w*2.1,crease,1)
  }
  // Closer, slack nib strokes around the frame and cloth seams.
  for(const path of [
    [[345,380],[368,381],[413,381],[435,384],[486,389],[535,396]],
    [[345,389],[380,393],[391,390],[420,392],[489,403],[526,405]],
    [[344,394],[339,412],[337,443],[330,483],[323,536]],
    [[352,396],[359,423],[357,453],[352,471]],
    [[396,399],[391,442],[385,472],[382,528]],
    [[440,457],[451,433],[455,424],[463,410]],
    [[523,407],[521,427],[516,444],[512,493],[506,544],[496,615]],
    [[526,404],[531,427],[525,468],[516,539],[509,610]]
  ]){
    nib(path.map(([x,y])=>pt(x,y,-2041)),2.35,crease,3)
  }
  // Wire fan guard set just proud of the left paneling.
  const axle=pt(14,304,wallZ+40)
  const hoop=(a,r,d)=>axle.clone().add(V(r*cos(a),r*sin(a),d))
  beam(axle.clone().add(V(0,0,-41)),axle,56,timberDark,62,26)
  for(const r of [16,41,57,64]){
    nib(arc(a=>hoop(a,r,8-r*.073),-.12,6.53,44),[2.6,1.42,2.4,1.74],crease,1)
  }
  for(let i=0;i<8;i++){
    const a=tau*i/8
    nib([hoop(a,12,8),hoop(a+.031,33,6),hoop(a+.016,62,4)],1.65,stain)
  }
}

// Quiet, cool reflected colour in the rest of the room. Each wall is a
// separate cutaway, so an exterior camera never looks into its back.
export function diningRoom({grid,nib,beam},finish){
  const ends=[V(-1800,0,wallZ),V(-1800,0,2360),V(2890,0,2360),V(2890,0,wallZ)]
  const midnight=tint('#1c1927','#151321')
  const varnish=tint('#241b28','#191321')
  const sides=[]
  for(let j=0;j<3;j++){
    const edge=(u,v)=>{
      const p=ends[j].clone().lerp(ends[j+1],u)
      p.y=lerp(-555,ceilingY(p.x,p.z),v)
      return p
    }
    const normal=V(0,1,0).cross(ends[j+1].clone().sub(ends[j])).normalize()
    grid(79,42,midnight,edge,false)
    for(const h of [-492,-79,-46]){
      const point=u=>edge(u,0).addScaledVector(normal,4).add(V(0,555+h,0))
      beam(point(0),point(1),h===-79?19:11,varnish)
      nib([point(0),point(.42),point(.71),point(1)].map(p=>p.addScaledVector(normal,18)),2.81,crease,3)
    }
    const side=finish('Dining room '+(j+1))
    const mesh=side.children[0]
    paintLayers(mesh.geometry,(x,y,z)=>{
      const s=(j===1?x:z)+720*j
      const w=s+93*sin(.0029*y-.0067*s)+19*cos(.018*s+.009*y)
      const a=.65+.35*sin(.0043*w+.00067*y)
      const b=.48+.35*sin(.007*y-.0007*s)+.15*cos(.019*s+.002*y)
      const t=exp(-((y-350)**2)/619000)
      return [.84*t*a*b,.7-.46*b,.01+.25*a+.19*t]
    })
    layerColors(mesh,'#344879',.72,'#392944',.45)
    sides.push(p=>{side.visible=p.clone().sub(ends[j]).dot(normal)>0})
  }
  return eye=>{for(const cut of sides)cut(eye)}
}
