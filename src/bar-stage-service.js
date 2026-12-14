import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {ink,paint} from './paint.js'
import {D,pt,white,pen} from './bar-rig.js'
import {V,topAt,tau} from './bar-stage-solids.js'

const {PI,sin,cos}=Math
const {lerp}=T.MathUtils
const metal=(base,shadow,spec=.29)=>paint(base,{region:'set',shadow,spec,seamInk:.42})
const brass=metal('#c6874d','#885039',.25)
const pale=metal('#e4af68','#aa6738',.34)
const brassy=metal('#9e673e','#58332a',.26)
const coal=metal('#342434','#201925',.09)
const cream=metal('#ddd9df','#b8afc1',.15)
const blue=metal('#adb8d4','#656788',.17)
const pewter=metal('#81849c','#595773',.25)
const slate=metal('#485076','#2a2d47',.27)
const wine=metal('#b32836','#66172c',.13)
const ivory=metal('#f1efe9','#beb7c6',.13)
const gold=ink('#ffd48e'),honey=ink('#ffe7af')
const smoke=ink('#9ea2b9'),silver=ink('#cdd1e6'),brown=ink('#613729'),black=ink('#1c1724')

function fitting(tools,x,z,yaw){
  const {add,nib}=tools
  const yAxis=V(0,1,-262/D).normalize()
  const xAxis=V(cos(yaw),-sin(yaw)*262/D,-sin(yaw)).normalize()
  const zAxis=V().crossVectors(xAxis,yAxis)
  const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(xAxis,yAxis,zAxis))
  const root=pt(x,670,z)
  const p=(a,b,c)=>V(a,b,c).applyQuaternion(rotation).add(root)
  function box(a,b,c,w,h,d,r,m,lean=0){
    const g=new RoundedBoxGeometry(w,h,d,1,r)
    if(lean)g.rotateX(lean)
    add(g.applyQuaternion(rotation).translate(...p(a,b,c)),m)
  }
  const line=(path,r=1,m=pen)=>nib(path.map(q=>p(...q)),r,m,3)
  return {p,rotation,box,line}
}

export function beerEngine({grid,nib,beam,oval,vessel,arc,add}){
  // The pillar enters the base flange, stepped collar and horizontal
  // valve chamber. Each course shares its metal edge with the next.
  const base=vessel(164,[
    [447,144,20],[466,144,25],[474,143,24],[478,141,25],[509,139,26],[518,139,27],
    [522,139,31],[526,138,34],[530,138,34],[542,138,33],[548,137,32],[551,136,24],
    [559,136,22],[625,134,21],[646,133,23],[651,133,27],[658,133,31,.53],
    [662,133,33,.75],[668,133,33,1],[670,133,32,1]
  ],36)
  base.skin(brass)
  base.disk(brass,670)
  base.skin(pale,523,527,.68)
  base.skin(brassy,544,551,.38)
  base.skin(brassy,569,651,.25)
  base.skin(pale,660,664,.49)
  for(const y of [477,518,523,531,546,551,650,662,668]){
    base.ring(brown,y,.74,[.78,1.04,.88,.91,.76])
  }
  for(const [path,r,m] of [
    [[[113,523],[127,521],[140,520],[163,524]],1.24,black],
    [[[112,548],[123,548],[150,547],[168,544]],1.11,black],
    [[[116,553],[116,577],[119,605],[117,624],[122,665]],1.24,brown],
    [[[131,476],[126,488],[123,508],[123,517]],2.37,white],
    [[[124,480],[120,493],[118,510],[121,520]],1.1,brown],
    [[[125,521],[137,517],[144,521],[154,519]],.87,pen],
    [[[131,524],[139,527],[156,524]],.93,brown],
    [[[111,527],[109,536],[111,544]],2.34,white],
    [[[125,528],[122,539],[123,549],[129,555]],1.23,brown],
    [[[158,525],[164,526],[166,533],[167,545]],1.74,silver],
    [[[145,551],[145,571],[150,592]],1.6,gold]
  ])base.stroke(path,r,m)
  base.trace(honey,[[2.64,478],[2.53,496],[2.41,519]],2.73)
  base.trace(black,[[-2.46,547],[-2.23,558],[-2.55,624],[-2.4,645]],1.29)

  // Lathe the horizontal casting along the spindle axis. Recessed end
  // cap, washers and a raised front medallion break the reflection.
  const profile=[
    [102,451,2],[104,451,15],[108,451,19],[113,451,21],[118,451,22],
    [119,451,18],[123,451,19],[126,450,24],[139,448,27],[151,447,28],
    [162,447,27],[180,449,24],[184,450,21],[186,450,24],[191,450,23],
    [193,450,17],[204,451,15],[207,451,17],[212,451,17],[215,451,13],
    [222,451,12],[242,451,11],[262,451,10],[274,451,10],[279,451,7],[280,451,1]
  ]
  const k=1-164/D
  function shaft(x,a,d=0){
    let i=1
    while(i<profile.length-1&&x>profile[i][0])i++
    const [lo,y0,r0]=profile[i-1],[hi,y1,r1]=profile[i],t=(x-lo)/(hi-lo)
    const p=pt(x,lerp(y0,y1,t),164)
    const r=k*(lerp(r0,r1,t)+d)
    return p.add(V(0,r*sin(a),r*cos(a)))
  }
  function casing(m,start,end){
    grid(32,end-start,m,(u,v)=>shaft(profile[start+Math.round((end-start)*v)][0],tau*u))
  }
  casing(brass,0,2)
  casing(pale,2,5)
  casing(brassy,5,7)
  casing(brass,7,12)
  casing(pale,12,14)
  casing(brass,14,17)
  casing(pale,17,19)
  casing(brass,19,25)
  for(const x of [108,117,121,126,184,190,208,213,275]){
    nib(arc(a=>shaft(x,a,.62),0,tau,26),[.85,1.35,1.09,.83,1.16],pen,1)
  }
  function glaze(x0,x1,a,r,m,slip=0){
    nib(arc(t=>shaft(lerp(x0,x1,t),a+slip*t+.054*sin(t*8),.93),0,1,20),r,m,1)
  }
  glaze(107,119,.45,2.45,white,-.92)
  glaze(122,178,-.73,1.44,brown,-.01)
  glaze(124,167,.97,2.99,silver,.08)
  glaze(125,177,-1.1,1.34,black,.39)
  glaze(189,211,.91,2.21,silver,-.33)
  glaze(189,208,-.56,1.14,gold,-.12)
  glaze(209,273,.2,1.28,brown,-.17)
  glaze(212,256,.72,1.02,honey,.31)
  glaze(212,269,-.73,1.37,black,-.14)
  glaze(125,167,2.45,2.22,gold,-.13)
  glaze(186,237,3.36,1.52,honey,.21)
  const medallion=pt(155,438,187)
  oval(medallion,17.4,14.51,7.52,pale,null,26)
  const front=(angle,pad=0)=>medallion.clone().add(V((17.2+pad)*cos(angle),(14.6+pad)*sin(angle),1.65))
  nib(arc(front,-3.04,.46,18),[.72,1.35,1.44,.83,.14],brown,1)
  nib(arc(front,.72,2.62,11),1.05,black,1)
  nib([V(-11,4,5.3),V(-5,7,6.1),V(-1,4.6,7.68),V(4,5,7.26),V(10,6,5.8)].map(v=>v.add(medallion)),[.2,3.27,3.12,2.11,.2],white,4)
  nib([V(-12,-1,5.71),V(-7,-5,7.34),V(1,-9,6.43),V(12,-5,5.24)].map(v=>v.add(medallion)),1.4,brown)
  for(const [x,y,z] of [[238,385,170],[271,347,162]]){
    const h=435-y
    const handle=vessel(z,[[y,x,.7],[y+1.1,x,4],[y+4,x,7.32],
      [y+8,x,8.9],[y+15,x-.61,8.72],[y+h*.58,x-2.61,6.61],[432,x-4,4.76],
      [434,x-4,6.25],[437,x-4,8.34],[441,x-4,8.76],[444,x-4,6.59],[451,x-4,6.64]],24)
    handle.skin(pale,y,432)
    handle.disk(brass,y)
    handle.skin(brass,432,451)
    handle.skin(brassy,435,437,.51)
    handle.trace(white,[[-.45,y+3],[-.32,y+6],[-.53,y+14],[-.66,y+23]],3.43)
    handle.trace(white,[[-1.01,y+3],[-.88,y+8],[-1.08,y+20]],2.13)
    handle.trace(honey,[[2.41,y+5],[2.23,y+11],[2.42,y+27]],2.03)
    handle.trace(black,[[-1.18,y+3],[-1.14,y+9],[-1.08,y+24],[-1.13,428],[-1.14,435]],.98)
    handle.trace(black,[[1.49,y+3],[1.28,y+7],[1.23,y+21],[1.2,431]],.97)
    for(const curve of [433,438,444])handle.ring(pen,curve,.59,[.57,.89,.71,.56])
    handle.ring(silver,439,.67,1.57,-.57,1.27)
    handle.ring(brown,411,.42,.97,-1.2,1.43)
    handle.stroke([[x-10,437],[x-6,440],[x-2,441],[x+3,439]],1.71,white)
    const spout=[[x-19,450,z],[x-18,464,z],[x-14,472,z+2],[x-5,487,z+6],[x+2,499,z+9]].map(p=>pt(...p))
    nib(spout,[8.81,8.08,7.3,6.05,5.22],brass,6,24)
    const end=spout.at(-1),axis=end.clone().sub(spout.at(-2)).normalize()
    const edge=(side,depth)=>spout.map((p,i)=>p.clone().add(V(side*(1.34-.09*i),0,depth*(1.38-.11*i))))
    nib(edge(2.31,5.12),1.15,brown)
    nib(edge(-2.06,5.68),1.59,gold)
    nib(edge(-3.88,4.2),1.09,pen)
    beam(end.clone().addScaledVector(axis,-3),end.clone().addScaledVector(axis,.55),6.01,pale,5.95,20)
    beam(end,end.clone().addScaledVector(axis,1.14),4.66,coal,4.17,20)
    const N=V().crossVectors(axis,V(0,0,1)).normalize(),B=V().crossVectors(N,axis)
    nib(arc(a=>end.clone().addScaledVector(N,5.9*sin(a)).addScaledVector(B,5.9*cos(a)),0,tau,20),[.65,.71,.72],brown,1)
  }
  // The slotted tray is inset behind the till, under both taps.
  const tray=fitting({nib,add},242,167,.292)
  tray.box(0,3,0,97,5.8,57,2,pewter)
  for(let i=0;i<10;i++)tray.box(-37+i*8.2,6.08,0,3.8,1.2,43,1.51,slate)
}

// Cast-iron register. The patron sees the change drawer and its handle.
// The reverse view exposes the stepped keypad, roller and receipt paper.
export function register(tools){
  const {grid,beam,oval,nib}=tools
  const {p,box,line,rotation}=fitting(tools,195,312,.31)
  box(0,3,0,124,6,96,2.4,pewter)
  box(-1,20,1,119,33,93,4.8,cream)
  box(-4,41,17,112,65,58,6.3,blue)
  box(-2,20,48,112,26,6,2.21,cream)
  box(-2,19,51,79,17,4,1.43,pewter)
  box(-1,19,53,74,16,2.6,1.14,cream)
  box(-1,10,52,107,5.66,7,2.1,ivory)
  line([[-58,4,47],[-57,4,51],[-26,3,51],[12,4,51],[52,3,52],[61,5,47]],1.17)
  line([[-51,22,50],[-47,31,51],[-41,34,51],[-12,33.5,51],[28,33.6,51],[48,32,51]],1.03)
  line([[-42,11,54],[-39,25,54],[-34,27,54],[-6,27,54],[25,26,54],[36,26,54],[36,12,54]],1.18)
  line([[-39,14,55],[-28,13,55],[-14,13.6,55],[1,12,55],[4,14,55],[29,14,55],[34,11,55]],1.04)
  line([[-59,29,39],[-59,53,42],[-58,68,42],[-54,73,42],[-22,73,43],[-13,72,43],[36,72,44]],1.09)
  line([[-57,61,46],[-37,62,46],[-5,63,46],[17,62.5,46]],.97,smoke)
  line([[-51,36,46],[-34,36,46],[4,35.6,47],[26,36.5,47]],.91)
  line([[0,43,46],[3,61,46],[25,61,46],[39,60,46]],.91,smoke)
  line([[-49,71,45],[-28,71.2,45],[-15,70.2,45]],1.11,white)
  // Duplex ticket stay crossing the front at a shallow angle.
  beam(p(-10,38,51),p(39,70,50),2.04,ivory)
  beam(p(-9,37,50),p(37,67,49),1.06,pewter)
  box(43,53,48,9,37,10,2,cream)
  box(48,50,43,8,31,7,1.62,blue)
  line([[-9,36,52],[-3,41,53],[17,54,53],[35,67,53],[38,72,52]],1.04)
  line([[-12,39,52],[12,55,52],[37,71,52]],.92)
  line([[37,69,52],[41,68,53],[44,72,53],[48,69,53],[47,56,53],[48,39,53],[42,36,53],[39,38,53],[39,53,53]],1.1)
  oval(p(45,68,53),1.66,1.5,1.02,pewter,rotation)
  // Paper slips in a folded metal holder on the cashier's right.
  box(62,6,12,21,9,53,1.38,blue)
  box(69,14,12,4,26,51,1.31,cream)
  for(let i=0;i<5;i++){
    const a=54.8+i*3.3,b=56.1+i*4.63,h=52-i*2.19
    const sheet=(u,v)=>p(lerp(a,b,v)+.67*sin(v*4.92+i*.41),lerp(7,h,v)+u*4.2,lerp(-8,42,u)+v*2.45)
    grid(3,5,i%2?cream:ivory,sheet,false)
    nib([sheet(0,1),sheet(.64,1),sheet(1,1),sheet(1,.54),sheet(1,0)],.69,pen,4)
  }
  box(1,34,-24,102,13,46,3.1,slate,.33)
  for(let r=0;r<4;r++){
    for(let i=0;i<9;i++){
      const x=-41+10.4*i
      box(x,35+3.43*r,-41+10.1*r,8.1,4.62,8.1,1.36,(i===8&&r===2)?wine:i<6?ivory:blue,.33)
    }
  }
  box(-22,59,-13,59,20,14,3.23,cream)
  beam(p(-47,62,-21),p(5,62,-21),7.5,pewter)
  beam(p(-40,62,-21),p(-5,62,-21),8.16,ivory)
  const paper=(u,v)=>p(-38+31*u,63+15*v+.89*sin(u*11)*v,-29+4.15*v*v)
  grid(11,4,cream,paper,false)
  nib([paper(0,0),paper(0,1),paper(.34,1),paper(.59,1),paper(1,1),paper(1,0)],.54,pen)
  for(let i=0;i<3;i++)nib([paper(.13,.2+i*.19),paper(.56,.2+i*.19),paper(.78,.2+i*.19)],.47,smoke)
  box(29,58,-15,39,19,9,1.72,pewter)
  box(29,59,-20,32,13,3,1.1,coal)
  for(let i=0;i<4;i++){
    const x=15+7.3*i
    line([[x,58,-22],[x+.5,63,-22],[x+4,63,-22],[x+4,56,-22],[x+1,56,-22]],.87,gold)
  }
}

// Napkin caddy, folded slips and wax pencils to the left of the tap.
export function sideService(tools){
  const {grid,beam,oval,nib}=tools
  const {p,box,line}=fitting(tools,77,262,.27)
  box(0,3,0,73,6,69,2.31,coal)
  box(0,18,-19,70,32,24,2.73,slate)
  box(-8,21,21,53,40,13,2.4,pewter)
  for(let i=0;i<3;i++){
    const a=-32+i*13,b=-23+i*18,h=106-i*4
    const page=(u,v)=>p(a+27*u+(b-a)*v,h*v+2*sin(6*u)*v-5.3*u,22-i*7.5+5*sin(PI*v)-2.4*cos(PI*u*2))
    grid(9,10,i===0?cream:ivory,page,false)
    nib([page(0,.27),page(0,.73),page(0,.96),page(.17,1),page(.6,1),page(1,1),page(1,.76),page(1,.33)],.96,black,4)
    const back=(u,v)=>page(u,1).add(V(7*v,-v*49,-22*v))
    grid(9,4,cream,back,false)
    nib([back(1,0),back(1,.45),back(1,1),back(.38,1),back(0,1)],.91,brown,3)
  }
  box(-42,22,27,25,43,24,3.13,blue)
  box(-42,43,27,21,1,20,.54,coal)
  for(let i=0;i<4;i++){
    const c=p(-50+i*5,28,26+i*2),tip=p(-63+i*9,65+11*sin(i*2.4),21+i*4)
    beam(c,tip,2.86,wine,2.49,8)
    const n=tip.clone().sub(c).normalize()
    beam(tip,tip.clone().addScaledVector(n,4.63),2.41,pale,.54,7)
    oval(tip.clone().addScaledVector(n,4.7),.64,.74,.56,black)
  }
  line([[-51,34,39],[-47,41,39],[-39,42,39],[-32,41,39]],.94)
  box(-39,8,41,13,15,5,1.49,wine)
  line([[-46,5,44],[-45,12,44],[-41,13,44],[-34,13,44]],.96)
}
