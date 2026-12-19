import {mobile} from './mobile.js'
import * as T from 'three'
import {group,box,cyl,ring,wire,line,paint,ink,batchHardware,surface} from './drawing-kit.js'
import {paintLayers,glazeColor} from './paint.js'

// A street in metres (40 drawing units per metre), Y up, north along -Z.
// Shops meet the pavement at X ±8.2 m. All details use local dimensions
// on their wall or sign. Only the gallery camera bends the drawing.
export const paper='#eeedf1',scale=.0018,shadowZoom=.92
export const lighting=[-28,52,'#7e7393','#fff1d0',.57,.42,.04]
export const style={
  fisheye:136,cast:.32,
  nib:.72,density:1.07,inkTint:.56,breaks:.133,pen:'#241b29',
  rough:.87,warp:.46,scrawl:1.61,grain:.83,paperPickup:.31,wet:.68,
  bleed:.57,underwash:.58,registration:.42,pooling:.61,backwash:.54,brushSize:1.32
}
const {sin,cos,PI}=Math
const V=(...args)=>new T.Vector3(...args)
const black=ink('#241a25'),iron=ink('#393042'),indigo=ink('#1c1a37'),chalk=ink('#fff4e5'),wine=ink('#85383b')
const coat=(wash,washStrength=.98)=>paint(paper,{wash,washStrength,spec:0,seamInk:.48})
const lit=(hex,shadow,spec=.09)=>paint(hex,{shadow,spec,seamInk:.51})
const lamp=hex=>paint(hex,{region:'light',spec:0,seamInk:.42})
const white=coat('#ece7e9'),fog=coat('#d8d3df'),violet=coat('#b0b1c6')
const slate=coat('#9097ae'),grey=coat('#7788a9'),blue=coat('#4d73a8')
const deep=coat('#36334c'),coal=coat('#211d28'),navy=coat('#2c3557')
const sage=coat('#569c84'),mint=coat('#78ac99'),sea=coat('#6f9ca3')
const rust=coat('#ba6159'),blush=coat('#eba189'),sand=coat('#efc6a9')
const steel=lit('#abb9cc','#697794',.41),lilac=lit('#aba2b2','#767287')
const crimson=lamp('#cb5051'),opal=lamp('#f2e7e1'),cream=lamp('#f7c29e')
const sun=lamp('#ffecb0'),sapphire=lamp('#6286be'),soot=lit('#423443','#231e2a')
const windy=(phase,t)=>sin(t*1.2+phase)+.38*sin(t*2.93+phase*1.8)+.22*sin(t*5.7+1.3*phase)
const unpack=coords=>Array.from({length:coords.length/2},(_,i)=>coords.slice(2*i,2*i+2))
function nib(parent,coords,z,r=.63,m=black,smooth=false){
  line(parent,unpack(coords).map(([x,y])=>[x,y,z]),r,m,smooth)
}
// A ruler stroke followed by two lighter, broken returns. They touch
// the endpoints of the measured joint and wander across its width.
function returnStroke(parent,x,y,X,Y,z,w,m=black){
  const dx=X-x,dy=Y-y,len=Math.hypot(dx,dy)
  if(len<18)return
  const seed=dx*.155+dy*.121+x*.1531+y*.1471+z*.113
  const wav=1.31*w
  const point=(u,i)=>{
    const step=wav*(.43+.83*sin(seed+i*2.8)+.92*sin(seed*.613+u*PI*4.7))
    return [x+u*dx-step*dy/len,y+u*dy+step*dx/len,z]
  }
  const start=.11+.11*sin(seed)
  const end=.70+.22*cos(seed)
  line(parent,[point(start,0),point(start+.063,1),point(.24,2),point(.38+.09*sin(seed),3)],w*.82,m)
  line(parent,[point(end,5),point(end+.04,6),point(.975,7),point(1+.017*cos(seed),8)],w*.8,m)
}
function outline(parent,x,y,z,w,h,r=.6,m=black){
  const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2
  nib(parent,[a,c,b,c,b,d,a,d,a,c],z,r,m)
  if(w<600&&h<510){
    returnStroke(parent,a,c,b,c,z+.08,r,m)
    returnStroke(parent,b,c,b,d,z+.08,r,m)
    if(w*h>5000){
      returnStroke(parent,b,d,a,d,z+.07,r,m)
      returnStroke(parent,a,d,a,c,z+.07,r,m)
    }
  }
}
function panel(parent,m,x,y,z,w,h,d=1.5,r=.61){
  const o=box(parent,m,x,y,z+d/2,w,h,d)
  if(r)outline(parent,x,y,z+d+.08,w,h,r)
  return o
}
function axis(parent,x,y,z,yaw=0){
  const a=group(parent,x,y,z)
  a.rotation.y=yaw
  return a
}
function bolt(parent,x,y,z,r=1.55){
  cyl(parent,steel,x,y,z+.6,r,1.3,6)
  nib(parent,[x-r*.7,y+.2*r,x+r*.7,y-.2*r],z+1.29,r*.21)
}
function ribs(parent,x,y,z,h,n,length,w=.6){
  for(let i=0;i<n;i++){
    const row=y+i*h
    nib(parent,[x,row,x+length,row],z,w)
  }
}
function spandrel(parent,x,y,z,w,h,n,m=grey,pressure=.7){
  const g=group(parent,x,y,z)
  panel(g,m,0,0,0,w,h,1,pressure)
  for(const yy of [-h/2,h/2]){
    box(g,steel,0,yy,2,w+5,3.8,5)
    nib(g,[-w/2,yy+1,w/2,yy+1],4.58,pressure)
    returnStroke(g,-w/2,yy-1,w/2,yy-1,4.53,pressure)
  }
  for(let i=0;i<=n;i++){
    const xx=w*(i/n-.5)
    box(g,slate,xx,0,2.1,2.5,h,2.4)
    nib(g,[xx-.92,-h/2,xx-.92,h/2],3.34,pressure)
    if(i%2===1)returnStroke(g,xx+.7,-h/2,xx+.7,h/2,3.37,pressure)
  }
  return g
}
// Centred extruded artwork on the local XY face of a lightbox.
function enamel(parent,polygon,m=crimson,z=.3,t=1.35,r=.54){
  const ps=unpack(polygon).map(([x,y])=>new T.Vector2(x,y))
  const shape=new T.Shape(ps)
  const geo=new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false})
  const piece=new T.Mesh(geo,m)
  piece.position.z=z
  parent.add(piece)
  if(r)nib(parent,[...polygon,...polygon.slice(0,2)],z+t+.08,r)
  return piece
}
function casework(parent,x,y,z,w,h,depth,m=opal,edge=fog){
  const g=group(parent,x,y,z+depth)
  box(g,edge,0,0,-depth/2,w,h,depth)
  outline(g,0,0,.13,w,h,.69)
  outline(g,0,0,-depth*.68,w,h,.49,iron)
  panel(g,m,0,0,0,w-6,h-6,1.2,.55)
  for(const s of [-1,1])for(const t of [-1,1])bolt(g,s*(w/2-2.2),t*(h/2-2.2),0,1)
  return group(g,0,0,1.2)
}
// A suspended blade projects out from two welded brackets. The face on
// each side has its own enamel, the steel straps bolt to both wall and can.
function blade(parent,x,y,w,h,d,fill,draw,swing){
  const set=group(parent,x,y,0)
  const reach=w+19
  wire(set,iron,[[0,-h*.16,0],[0,-h*.16-4,6],[0,h*.22,9],[0,h*.32,14]],.8,true)
  for(const t of swing?[1]:[-1,1]){
    const yy=t*(h/2+4)
    panel(set,steel,0,yy,0,d+7,17,2,.59)
    for(const k of [-1,1])bolt(set,k*(d/2+1),yy-3,2,1.8)
    box(set,steel,0,yy,reach/2,4,4,reach)
    wire(set,steel,[[0,yy-17*t,0],[0,yy,23]],1.8)
  }
  const pivot=group(set,0,h/2+4,w/2+12)
  if(swing){
    pivot.userData.animated=true
    swing.push(t=>pivot.rotation.x=.045*windy(x,t))
  }
  for(const k of [-1,1])wire(pivot,steel,[[0,0,w*.39*k],[0,-6,w*.39*k]],1.3)
  const sign=axis(pivot,0,-h/2-4,0,PI/2)
  box(sign,slate,0,0,0,w,h,d)
  for(const k of [-1,1]){
    line(sign,[[k*w/2,-h/2,-d/2],[k*w/2,h/2,-d/2],[k*w/2,h/2,d/2],[k*w/2,-h/2,d/2],[k*w/2,-h/2,-d/2]],.57)
    line(sign,[[k*w/2,-h/2,-1],[k*w/2,h/2,-1]],.52,iron)
    returnStroke(sign,k*w/2,-h/2,k*w/2,h/2,.1+d/2,.77)
  }
  for(const t of [-1,1]){
    const board=axis(sign,0,0,t*d/2,t===1?0:PI)
    panel(board,fill,0,0,0,w-3,h-3,1,.53)
    draw?.(group(board,0,0,1.18),w-5,h-5)
  }
  return set
}
// The ink glyphs are written in individual signwriter's cells.
const kana=[
  [[.13,.1,.84,.12,.78,.86,.18,.89],[.21,.46,.74,.45]],
  [[.16,.17,.82,.09,.7,.54,.44,.88],[.35,.18,.39,.72],[.64,.56,.86,.93]],
  [[.25,.05,.64,.1,.42,.27],[.17,.32,.82,.36,.68,.81,.38,.93],[.34,.07,.44,.90]],
  [[.19,.11,.24,.5],[.78,.06,.65,.61,.33,.9]],
  [[.26,.02,.23,.89],[.28,.34,.66,.63],[.65,.02,.68,.2],[.8,.03,.86,.21]],
  [[.2,.08,.8,.12,.54,.52,.25,.85],[.51,.49,.79,.91]],
  [[.22,.29,.75,.3,.49,.86],[.51,.1,.46,.75]],
  [[.21,.26,.82,.11,.76,.42],[.34,.1,.36,.78,.81,.81]]
]
function label(parent,w,h,m=black,n=4,k=0,vertical=false,r=.12){
  const span=(vertical?h:w)/n
  const side=Math.min(span*.94,(vertical?w:h)*.79)
  for(let i=0;i<n;i++){
    const u=(i-(n-1)/2)*span
    for(const stroke of kana[(i+k)%kana.length]){
      const pts=unpack(stroke).map(([x,y])=>[(vertical?0:u)+(x-.5)*side,(vertical?-u:0)+(.5-y)*side,side*r*.5])
      if(m.userData.pigment[15])line(parent,pts,r*side,m)
      else wire(parent,m,pts,r*side)
    }
  }
}

// Each tower has a complete floor slab, parapet and roof plant. Front
// groups refer to the centre of the wall at street level, +Z faces out.
function building(parent,x,z,yaw,w,h,d,material){
  const wall=axis(parent,x,0,z,yaw)
  box(wall,material,0,h/2,-d/2,w,h,d)
  for(const k of [-1,1]){
    box(wall,material,k*(w/2-3),h+6,-d/2,6,12,d)
    box(wall,material,0,h+6,-d/2+k*(d/2-3),w,12,6)
    line(wall,[[k*w/2,0,.12],[k*w/2,h+12,.12],[k*w/2,h+12,-d]],.83)
  }
  panel(wall,material,0,h-4,0,w,9,5,.8)
  const plant=group(wall,-w*.21,h,-d*.35)
  box(plant,slate,0,23,0,59,46,48)
  panel(plant,steel,0,23,24,44,35,2,.8)
  ribs(plant,-18,10,26,4,7,36,.61)
  wire(plant,steel,[[26,21,0],[43,21,0],[43,6,0],[90,6,0]],4)
  return wall
}
function tower(root,side,south,north,h,d,m){
  return building(root,side*328,(south+north)/2,-side*PI/2,north-south,h,d,m)
}
function canopy(parent,x,y,w,d,m){
  const g=group(parent,x,y,0)
  box(g,m,0,0,d/2,w,9,d)
  box(g,m,0,-10,d-3,w,17,6)
  nib(g,[-w/2,-16,w/2,-16],d+.07,.62)
  for(const k of [-1,1]){
    const p=k*(w/2-10)
    wire(g,steel,[[p,-41,0],[p,-7,d-8],[p,-7,0]],2.2)
  }
  return g
}
// A rolled sheet-metal fascia on the west corner. Each ribbon follows
// the same bent channel. A folded return seats it against the building.
function marquee(wall){
  const run=548,bend=85,start=137
  const point=(l,y,d=0)=>{
    if(l<start)return V(l,y,d+40)
    const a=(l-start)/bend
    return V(start+(bend+d)*sin(a),y,40-bend+(bend+d)*cos(a))
  }
  const left=-run/2,right=start+bend*Math.acos((bend-40)/bend)
  function sweep(y1,d1,y2,d2,m,outline){
    const vertices=[],faces=[],outlinePath=[]
    for(let i=0;i<=36;i++){
      const x=i<=14?left+(start-left)*i/14:start+(right-start)*(i-14)/22
      const a=point(x,y1,d1),b=point(x,y2,d2)
      vertices.push(a,b)
      outlinePath.push(point(x,y1,d1+.2))
      const j=2*i
      if(i)faces.push(j-2,j-1,j,j-1,j,j+1)
    }
    surface(wall,m,vertices,faces)
    if(outline)line(wall,outlinePath,outline,black)
  }
  sweep(406,0,539,0,sage,.79)
  sweep(539,0,542,4,white,.67)
  sweep(542,4,553,4,mint,.62)
  sweep(553,4,553,-40,slate,.81)
  sweep(406,0,401,1,grey,.51)
  sweep(401,1,399,-40,deep,.67)
  sweep(414,1,417,1,mint,.4)
  panel(wall,slate,left,477,0,4,154,40,.55)
  for(const x of [-229,-159,-86,-14,58,130,174,202]){
    const front=axis(wall,...point(x,442,.3),Math.max(0,(x-start)/bend))
    panel(front,steel,0,0,0,8,12,3,.58)
    cyl(front,opal,0,0,4,3,3,12)
    ring(front,iron,0,0,5.6,3.1,.51,12)
    wire(front,steel,[[1,-6,2],[1,-11,2],[5,-14,1],[6,-14,-.5]],.72,true)
    for(const y of [-30,92])bolt(front,1,y,0,1.15)
  }
  for(const y of [407,539,552]){
    returnStroke(wall,-210,y,116,y,41,.86)
    for(const x of [132,169,182,204]){
      line(wall,[point(x,y+.2,1),point(x+5,y-.4,1),point(x+12,y-.9,.84)],.46,iron)
    }
  }
}

function west(root,animate){
  const block=tower(root,-1,-154,442,750,414,slate)
  const dark=group(block,126,183,0)
  box(dark,coal,0,-4,42,343,20,84)
  box(dark,grey,0,8,82,343,9,9)
  line(dark,[[-165,4,87],[165,4,87],[165,12,87]],.71)
  for(let i=0;i<4;i++)box(dark,coal,-157+i*105,-96,78,6,169,6)
  spandrel(block,-85,654,0,288,68,6,slate)
  spandrel(block,171,664,0,212,121,2,deep)
  panel(block,coal,-54,214,0,406,387,4,.71)
  marquee(block)
  canopy(block,-5,597,522,9,slate)
  spandrel(block,233,376,0,123,224,4,cream)
  panel(block,fog,218,355,4,91,162,4,.82)
  wire(block,steel,[[158,365,4],[151,386,7],[160,396,8],[189,397,12],[199,400,5]],1.43,true)
  nib(block,[153,378,151,392,157,398,164,397],8.3,.61)
  returnStroke(block,127,217,147,216,5,.65)
  const entrance=casework(block,190,314,9,33,114,15,sea,grey)
  const figure=group(entrance,0,0,2)
  figure.rotation.z=PI/2
  figure.scale.set(.48,.48,.82)
  enamel(figure,[-26,23,-14,23,-8,13,2,3,12,-5,40,-19,34,-23,8,-17,-6,-8,-25,-20,-38,-17,-28,-11,-12,-2,-18,13],opal,0,1,.61)
  panel(entrance,white,0,42,1,27,15,2,.66)
  for(let i=0;i<2;i++)panel(entrance,sea,0,-44+i*7,1,24,4,3,.56)
  const board=axis(block,225,314,0);board.scale.set(.41,.49,.69)
  const ad=casework(board,0,0,0,73,146,22,blue)
  for(const t of [-1,1]){
    panel(ad,opal,0,t*23,.3,58,42,2,.71)
    for(let j=0;j<2;j++)label(group(ad,0,t*23-10+j*18,2.5),52,15,j?black:wine,4,1+j+2*t+2)
    for(let j=0;j<3;j++)panel(ad,[sun,sage,crimson][j],j*16-16,t*56,0,12,12,3,.47)
  }
  panel(block,rust,258,315,1,34,116,7,.49)
  for(let j=0;j<3;j++){
    const s=group(block,259,287+j*33,8)
    panel(s,[lilac,mint,steel][j],0,0,0,21,28,4,.57)
    label(group(s,0,0,4.18),17,24,iron,2,j+1,true,.075)
  }
  facadePipes(block,116,136,323)
  const back=axis(block,298,0,0,PI/2)
  spandrel(back,135,532,0,211,159,3,deep)
  spandrel(back,119,312,0,186,170,4,grey)
  const next=tower(root,-1,-384,-160,450,445,white)
  const awning=group(next,0,171,0)
  box(awning,coal,0,-9,47,238,28,94)
  box(awning,coal,-107,-2,48,31,24,92)
  box(awning,grey,0,9,92,238,9,8)
  nib(awning,[-119,6,-54,6,2,5,54,6,119,7],96.24,.64)
  returnStroke(awning,-119,7,117,7,96.2,.55)
  box(awning,coal,108,-86,89,8,164,8)
  panel(next,violet,0,415,1,230,35,3,.78)
  canopy(next,0,233,236,38,fog)
  panel(next,fog,-35,307,1,62,112,7,.66)
  facadePipes(next,16,216,209)
  canopy(next,0,372,207,16,white)
  spandrel(next,67,301,1,83,102,3,fog)
  panel(next,coal,0,82,0,224,145,4,0)
  const boxEnd=axis(next,-115,0,0,-PI/2)
  spandrel(boxEnd,-160,299,0,240,98,4,grey)
  const billboard=casework(next,-64,286,0,67,26,8,white)
  label(billboard,58,24,iron,5,0)
  blade(next,-84,431,84,25,12,mint,(p,w,h)=>{
    panel(p,opal,-18,0,.1,37,h-4,1,.51)
    nib(p,[8,3,13,9,34,9,44,3,38,-5],1,.87)
  })
  box(next,slate,-84,403,1,13,62,4)
  // Circular enamel clock. It hangs on a two-link yoke with one shared
  // pivot. Both faces and the minute hands sway with it.
  const clock=group(next,-56,433,0)
  box(clock,steel,0,0,48,4,4,96)
  panel(clock,slate,0,0,0,12,28,4)
  box(clock,slate,0,-23,2,12,62,6)
  wire(clock,steel,[[0,-32,0],[0,-2,43]],2)
  const clockCase=axis(clock,0,0,78,PI/2+.43)
  clockCase.scale.setScalar(.84)
  clockCase.rotation.x=-.39
  clockCase.userData.animated=true
  animate.push(t=>clockCase.rotation.z=.064*windy(.81,t))
  for(const k of [-1,1])box(clockCase,steel,k*10,-6,0,2,13,3)
  cyl(clockCase,steel,0,-34,0,23,14)
  for(const k of [-1,1]){
    const face=axis(clockCase,0,-34,7*k,k<0?PI:0)
    cyl(face,crimson,0,0,1,19.5,2)
    ring(face,iron,0,0,2.2,19.8,.77)
    nib(face,[-9,8,0,0,8,3],2.7,1.13,chalk)
  }
  // Four exposed rods below the green cornice, each with an independent
  // hinge, steel shade and visible lampholder.
  for(let i=0;i<4;i++){
    const support=group(block,272-i*10,430+i*52,0)
    panel(support,grey,0,0,0,8,17,4,.4)
    wire(support,steel,[[0,-9,2],[0,0,21]],1.1)
    const arm=group(support,0,0,4)
    arm.userData.animated=true
    animate.push(t=>arm.rotation.x=.023*windy(i*.53,t))
    wire(arm,steel,[[0,0,0],[21,13,63],[21,4,63]],1.5)
    line(arm,[[1,0,0],[22,13,63],[22,4,63]],.53)
    const shade=group(arm,21,3,63)
    shade.rotation.x=2.2
    shade.rotation.z=.89
    cyl(shade,lilac,0,0,0,9,7,12,3)
    ring(shade,black,0,0,3.6,9,.61,14)
    cyl(shade,sun,0,0,4,8.3,1,16)
  }
  const farther=tower(root,-1,-788,-395,584,552,white)
  for(let i=0;i<4;i++)panel(farther,sand,65+i*35,522,0,12,13,5,.67)
  facadePipes(farther,150,78,509)
  spandrel(farther,100,185,0,159,189,3,slate)
  panel(farther,white,22,388,2,331,82,11,.87)
  spandrel(farther,-74,113,2,129,172,3,violet)
  const upper=group(farther,-80,282,0)
  panel(upper,white,0,0,1,143,45,9,.53)
  for(let i=0;i<8;i++){
    panel(upper,[sand,fog,white][i%3],-58+i*16,0,11,14,34,3,.64)
    if(i%3===1)nib(upper,[-62+i*16,-13,-61+i*16,-1,-55+i*16,5,-60+i*16,7],14.5,.61)
  }
  const high=axis(farther,-196.5,0,0,-PI/2)
  panel(high,fog,-177,382,0,229,18,11,.91)
  spandrel(high,-113,97,0,186,155,3,grey)
  canopy(high,-92,222,179,34,white)
  for(let i=0;i<4;i++)panel(high,sand,-58-25*i,519,0,12,13,4,.72)
  nib(high,[-182,540,-150,539,-90,540,-38,537],1,.86)
  returnStroke(high,-179,540,-33,540,1,.83)
  wire(high,steel,[[-55,320,3],[-55,271,7],[-40,265,7],[-40,227,7]],2.1)
  facadePipes(high,-193,256,240)
  blade(farther,-5,473,41,43,16,sand,(p,w,h)=>label(p,w,h,iron,2))
  canopy(farther,13,319,292,38,white)
}
// Large enamel mark on the east cornice. The faces have raised ivory
// keylines. Spotlights attach to the lintel above the sign.
function highSign(block){
  const sign=casework(block,-127,422,2,268,115,19,opal,slate)
  panel(sign,cream,0,0,0,262,101,1.1,.58)
  const letters=group(sign,0,0,1.2)
  letters.rotation.z=-PI/2
  letters.scale.set(.93,.93,.53)
  const shapes=[
    [-24,123,-16,128,16,126,27,119,27,105,21,94,11,95,12,108,-25,109],
    [-25,90,-11,92,20,90,24,82,22,74,-26,77],
    [-37,13,-35,26,-30,27,-27,36,-17,37,-16,31,-1,26,6,36,19,37,23,31,32,29,34,21,21,13,22,0,18,-11,7,-12,6,-5,-9,-14,-19,-12,-19,-5,-14,0,3,6,-5,12,-15,13,-17,4,-26,-7,-32,-5,-30,8],
    [-25,-51,-12,-51,-10,-75,2,-67,10,-69,12,-77,5,-85,-2,-85,16,-97,11,-110,-10,-95,-11,-116,-27,-115,-30,-108,-26,-103],
    [14,-63,23,-60,32,-72,28,-81,20,-81,17,-77]
  ]
  for(const ps of shapes){
    const border=[...ps,...ps.slice(0,2)]
    nib(letters,border,1,4.07,iron)
    wire(letters,opal,unpack(border).map(([x,y])=>[x,y,2]),3.45)
    enamel(letters,ps,crimson,3.5,3.3,.83)
  }
  nib(letters,[-35,-119,-32,-123,18,-123,26,-119,27,-112],3.64,.58)
  nib(letters,[23,-118,4,-119,-24,-119],3.55,.63)
  for(let i=-2;i<=2;i++)flood(sign,i*55,56,45)
}
function flood(parent,x,y,length){
  const g=group(parent,x,y,0)
  panel(g,steel,0,0,-4,9,7,4,.41)
  for(const s of [-1,1])bolt(g,s*3,0,0,1.25)
  wire(g,steel,[[0,0,0],[0,5,5],[0,7,length-5],[0,5,length]],1.32)
  line(g,[[1.1,4,4],[1.1,6,length-5],[1.1,5,length]],.49,black)
  const lamp=group(g,0,1,length)
  lamp.rotation.x=2.17
  cyl(lamp,soot,0,0,-5,3.4,4,9)
  cyl(lamp,slate,0,0,0,8.8,7,18,4.1)
  ring(lamp,steel,0,0,3.4,8.7,1.05,20)
  cyl(lamp,sun,0,0,3.3,8.35,.9,20)
  ring(lamp,black,0,0,4.1,8.25,.54,20)
}
function fanSign(parent){
  const g=casework(parent,77,566,2,141,201,16,mint)
  const art=group(g,0,0,.35)
  art.rotation.z=-PI/2
  panel(art,cream,-50,0,0,90,141,.6,0)
  enamel(art,[-17,66,86,66,96,-39,67,-42,37,-7,-17,-21],blush,.68,.81,0)
  enamel(art,[-44,28,-35,44,-14,54,16,58,48,50,74,21,82,0,80,-29,75,-38,64,-23,50,4,33,24,6,34,-18,34],crimson,2,1.75,.76)
  enamel(art,[-38,-26,-18,-29,14,-42,31,-56,46,-64,3,-58,-13,-46,-36,-41],opal,2,1.2,.6)
  enamel(art,[-57,-41,-40,-31,-28,-36,-4,-55,-10,-61,-29,-49,-44,-44],crimson,3,1.6,.7)
  for(const [z,r,m] of [[4,40,rust],[7,32,soot],[9,23,coal],[11,16,deep]]){
    cyl(art,m,2,1,z,r,3,34)
    ring(art,black,2,1,z+1.52,r,.78,36)
  }
  const copy=group(art,-67,0,1.5)
  label(copy,33,133,black,5,3,true,.081)
  for(let i=0;i<3;i++)flood(g,-60+i*60,97,31)
}
function facadePipes(wall,x,y,h){
  for(const [i,dx] of [0,6.5].entries()){
    const coords=[[x+dx,y,4],[x+dx,y+h*.32,4],[x+dx+6,y+h*.32+12,6],[x+dx+6,y+h,6]]
    wire(wall,grey,coords,2.25)
    line(wall,coords.map(([x,y,z])=>[x+1.2,y,z+1.8]),.42,iron)
    if(i)for(let j=0;j<=3;j++){
      const p=x+(j>1?9:3)
      box(wall,lilac,p,y+h*(.07+.27*j),4,17,2.3,9)
      bolt(wall,p-7,y+h*(.07+.27*j),8,1.1)
    }
  }
  panel(wall,slate,x+8,y+h*.61,0,26,32,12,.82)
  nib(wall,[x+3,y+h*.61-9,x+14,y+h*.61-9,x+14,y+h*.61+3],12.2,.61)
}
function east(root,animate){
  const corner=tower(root,1,-104,396,545,430,grey)
  panel(corner,blue,-53,307,0,382,77,2,.68)
  panel(corner,slate,-32,513,0,425,47,2,.52)
  panel(corner,blue,-221,324,4,44,71,4,.67)
  spandrel(corner,-40,245,0,393,60,5,blue)
  panel(corner,coal,-68,226,6,196,105,2,.68)
  panel(corner,blue,52,233,6,39,104,3,.65)
  returnStroke(corner,40,264,39,201,9.2,.67)
  panel(corner,navy,-83,309,3,218,18,4,.65)
  spandrel(corner,-22,99,0,426,147,7,grey)
  canopy(corner,-47,192,394,47,blue)
  facadePipes(corner,-243,34,368)
  highSign(corner)
  const returnWall=axis(corner,-250,0,0,-PI/2)
  for(const h of [125,327,477])spandrel(returnWall,-190,h,0,310,76,5,slate)
  const wall=tower(root,1,-440,-109,719,410,violet)
  panel(wall,slate,0,667,0,324,94,2,.39)
  panel(wall,fog,0,178,0,324,349,1,.6)
  spandrel(wall,0,111,2,317,158,7,fog)
  canopy(wall,-10,209,300,55,white)
  panel(wall,blush,93,260,2,120,76,5,.72)
  enamel(wall,[60,298,147,298,153,262,129,274,108,284],sand,7.15,.5,.26)
  panel(wall,white,88,301,2,151,9,12,.69)
  facadePipes(wall,-13,12,276)
  panel(wall,white,43,275,7,12,49,11,.69)
  for(const x of [45,105,136]){
    panel(wall,steel,x,298,13,7,12,3,.48)
    bolt(wall,x,298,16,1.03)
  }
  spandrel(wall,72,357,0,163,86,4,grey)
  for(let j=0;j<4;j++)ribs(wall,78,314+j*12,5,3,2,78,.39)
  panel(wall,steel,38,333,5,23,41,5,.81)
  wire(wall,steel,[[48,321,4],[54,321,6],[57,351,7],[60,357,4]],1.17)
  spandrel(wall,-82,345,0,129,174,5,slate)
  facadePipes(wall,150,312,379)
  facadePipes(wall,-155,218,429)
  const top=axis(wall,165.5,0,0,PI/2)
  spandrel(top,180,630,0,302,138,11,slate)
  for(let i=0;i<19;i++)nib(top,[328,566+i*7.3,299,566+i*7.3],4,.62)
  fanSign(wall)
  const warm=casework(wall,54,430,2,112,61,19,cream)
  const words=group(warm,0,0,.33);words.rotation.z=-PI/2
  label(words,40,127,black,4,2,true,.07)
  for(let i=0;i<4;i++)ring(warm,opal,-41+i*27,17,1.1,5,1.05,14)
  blade(wall,68,354,65,19,11,opal,(p,w,h)=>label(p,w,h,blush,5,0))
  blade(wall,-45,527,44,178,10,white,(p,w,h)=>label(p,w,h,crimson,7,0,true,.077))
  blade(wall,-54,373,42,97,16,deep,(p,w,h)=>label(p,w,h,wine,6,2,true,.091))
  blade(wall,-87,291,41,56,11,crimson,(p,w,h)=>label(p,w,h,black,4,1,true,.067),animate)
  const blades=[violet,mint,blush,sand,sage,sea]
  for(let j=0;j<6;j++)blade(wall,-128,260+j*44,42,32,8,blades[j],(p,w,h)=>label(p,w,h,iron,2,j,false,.09))
  const deepBay=tower(root,1,-775,-446,900,550,slate)
  panel(deepBay,violet,0,656,0,327,470,6,.71)
  for(let y=85;y<660;y+=130)spandrel(deepBay,-14,y,0,273,72,4,slate)
  const vertical=casework(deepBay,100,746,6,98,259,19,cream)
  label(vertical,93,244,iron,4,5,true,.075)
  blade(deepBay,106,781,73,148,13,sand,(p,w,h)=>label(p,w,h,wine,4,4,true))
  for(const y of [588,780,878])flood(deepBay,149,y,49)
  for(let i=0;i<10;i++){
    blade(deepBay,136,357+39*i,61,31,10,[opal,sand,lilac,fog,blush,sage,rust,blush,lilac,cream][i],(p,w,h)=>{if(i%3===1)label(p,w,h,wine,2,i)})
    if(i<7)blade(deepBay,89,372+i*52,50,41,14,[sun,lilac,steel,blush,sand][i%5],(p,w,h)=>{if(i%4===0)label(p,w,h,iron,3,i)})
  }
}
function aerial(parent,x,y,z,h){
  box(parent,slate,x,y+5,z,10,10,10)
  wire(parent,steel,[[x,y,z],[x,y+h,z]],4.65)
  line(parent,[[x+3,y,z+2],[x+3,y+h,z+2]],1.53)
  cyl(parent,opal,x,y+h,z,4,4,10)
}
function distant(root){
  const towerBlock=building(root,-425,-931,0,477,1867,518,fog)
  const face=axis(towerBlock,238.5,0,0,PI/2)
  const crown=building(towerBlock,113,-68,0,240,2590,293,fog)
  spandrel(crown,0,2234,0,223,641,3,violet,1.47)
  ribs(crown,-117,1920,5,105,7,237,1.61)
  panel(face,white,187,1441,0,351,749,4,.89)
  const cladding=group(towerBlock,-23,0,0)
  panel(cladding,slate,0,816,0,423,1630,1,.92)
  for(let i=0;i<11;i++){
    const y=213+i*134
    if(i>2){
      const e=211.5
      line(cladding,[[-e,y+56,3],[-e+48,y+59,4],[-e+110,y+58,4],[-e+279,y+56,4],[e,y+58,4]],1.37,iron)
      if(i%3===0)line(cladding,[[-e,y+37,5],[-e+27,y+44,5],[-e+114,y+43,4]],1.19,iron)
      for(let j=0;j<9;j++){
        const x=39*j-167
        if((i+3*j)%5===0)line(cladding,[[x,y-19,4],[x+8,y+10,4],[x+8.6,y+16,4]],1.21,iron)
      }
    }
    const storey=spandrel(cladding,0,y,1,423,108,10,i%3?slate:grey,1.38)
    panel(storey,violet,0,-52,4,428,17,8,1.37)
    box(storey,slate,210,-52,-62,8,17,126)
    line(storey,[[210,-46,12],[215,-46,7],[215,-46,-119]],1.26)
    if(i<7)spandrel(face,192,y,0,350,93,4,slate,1.22)
  }
  panel(cladding,violet,0,1701,0,411,156,8,.9)
  for(let j=0;j<3;j++)panel(cladding,lilac,189,1641+57*j,8,30,48,3,1.44)
  for(const x of [-116,-38])box(cladding,steel,x,1638,5,8,94,9)
  const ad=casework(cladding,-81,1661,9,171,102,24,white)
  for(const i of [-1,1])label(group(ad,0,i*20,1),146,41,i>0?black:wine,5,i+2,false,.126)
  const distant=building(root,10,-1241,0,254,1630,438,fog)
  for(let i=0;i<3;i++)aerial(distant,-93+92*i,1632,-11,136+i%2*92)
  for(let i=0;i<5;i++)panel(distant,white,0,280+i*197,0,254,185,4,.71)
  panel(distant,sand,0,1368,0,254,123,9,1.28)
  label(group(distant,0,1368,9),242,88,iron,5,3)
  nib(distant,[-121,1382,-105,1390,-109,1406,-96,1399],11,1.74)
  for(let j=0;j<4;j++)ribs(distant,-96,1257+9*j,10,3,2,48,1.46)
  const sign=casework(distant,0,1501,0,254,132,13,white)
  label(sign,256,110,black,4,1,false,.106)
  panel(distant,sand,-49,1010,4,91,101,6,1.47)
  panel(distant,white,52,749,12,43,83,11,1.95)
  nib(distant,[40,727,64,747,43,788,68,788],24,2.6)
  panel(distant,blush,61,984,0,108,362,11,.96)
  const lower=building(root,-119,-997,0,122,818,210,fog)
  spandrel(lower,0,635,0,117,96,3,slate)
  const sideWing=building(root,241,-1187,0,206,522,248,white)
  spandrel(sideWing,0,372,0,163,111,4,violet)
  const shop=building(root,-286,-802,0,306,705,115,violet)
  const lowerCorner=group(shop,-97,0,0)
  panel(lowerCorner,rust,36,595,0,178,182,12,1.29)
  spandrel(lowerCorner,33,611,12,148,72,3,lilac,1.17)
  for(const k of [1,2])wire(lowerCorner,iron,[[k*52-77,564,14],[k*52-74,598,16],[k*52-63,601,15],[k*52-59,666,15]],1.04,true)
  facadePipes(lowerCorner,118,448,228)
  panel(lowerCorner,sand,115,629,21,42,53,13,.9)
  ribs(lowerCorner,-49,661,15,4,8,109,1.22)
  wire(lowerCorner,iron,[[-46,587,16],[-33,575,16],[99,574,16],[99,628,16]],1.89)
  for(let i=0;i<4;i++)spandrel(shop,0,56+125*i,0,266,92,5,grey)
  for(let i=0;i<5;i++){
    const ad=casework(shop,16+i*30,557+i%2*21,0,30,121,9,[blush,fog,mint,sapphire,cream][i])
    label(ad,27,96,iron,3,i,true,.09)
  }
  const low=building(root,553,-1272,0,399,602,415,fog)
  for(let i=0;i<4;i++)spandrel(low,-12,135+i*113,0,366,73,6,violet)
  for(const side of [-1,1]){
    const end=tower(root,side,448,954,570,432,slate)
    for(let i=0;i<4;i++)spandrel(end,0,99+122*i,0,471,82,7,grey)
  }
}
function road(root){
  box(root,deep,0,-18,-326,830,34,3290)
  for(const side of [-1,1]){
    box(root,slate,side*275,0,-267,106,9,3120)
    box(root,fog,side*223,2,-267,7,10,3120)
  }
  // Arch above a pedestrian lane, with U-bends and clamped conduit.
  const gate=group(root,32,0,-208)
  const ps=[[-152,0,0],[-152,116,0],[-142,142,0],[-130,159,0],[-99,174,0],[0,179,0],[99,173,0],[133,159,0],[149,139,0],[152,111,0],[152,0,0]]
  wire(gate,white,ps,9.8,true)
  wire(gate,iron,ps.map(([x,y,z])=>[x,y-6,z+8.1]),.33,true)
  wire(gate,iron,[[-135,153,8.1],[-121,161,8],[-95,168,8.22],[-50,172,8.21],[-24,173,8.4]],.21,true)
  wire(gate,iron,[[14,173,8.4],[49,171,8.4],[107,165,8.21],[123,159,8.2]],.28,true)
  for(const side of [-1,1]){
    box(gate,grey,side*152,12,0,29,26,29)
    for(const y of [31,104])wire(gate,steel,[[152*side,y,0],[152*side,y+4,0]],11)
  }
  wire(gate,fog,[[-75,176,0],[-59,177.4,0]],10.5)
  for(const x of [-75,-59])ring(gate,black,x,176+(75+x)*.086,0,10.56,.37,22).rotation.y=PI/2
  ring(gate,steel,-54,177,0,10.4,.97,24).rotation.y=PI/2
  bolt(gate,-70,174,10,1.8)
  bolt(gate,-62,174,10,1.5)
  box(gate,blush,-55,177,9,5,5,4)
  const step=group(root,-177,1,-16)
  box(step,slate,0,-1,0,97,9,150,4)
  box(step,fog,44,0,0,8,10,150,3)
  for(let i=0;i<6;i++)line(step,[[-44,3.54,-72+i*28],[41,3.54,-72+i*28]],.5,iron)
  for(let j=0;j<7;j++)box(root,fog,0,-.87,-531+j*23,405,.32,11)
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const z=-398-i*90
    line(root,[[side*225,4.65,z],[side*328,4.65,z]],.53,iron)
    box(root,white,side*205,-.69,z,5,.68,37)
  }
}
function mast(root,animate){
  const pole=group(root,-146,0,-15)
  const shaft=new T.Mesh(new T.CylinderGeometry(3.5,5.9,604,20,36),steel)
  shaft.position.y=302
  pole.add(shaft)
  line(pole,[[4.1,0,-4.25],[2.47,604,-2.5]],.56)
  line(pole,[[3.1,0,5.13],[1.95,604,2.93]],.42,iron)
  wire(pole,soot,[[2.5,293,1],[5,300,1],[8,347,3],[5,394,1],[4,417,1],[5,499,0]],.72,true)
  for(const y of [293,410,441,493,553,566]){
    const collar=axis(pole,3.4,y,-.7,PI/2)
    panel(collar,steel,0,0,0,5.3,7.2,1.6,.46)
    bolt(collar,0,.6,1.71,1.18)
    wire(collar,iron,[[0,1,2],[-3,-3,3],[-3,-10,3],[0,-14,2],[3,-9,1]],.65,true)
  }
  for(const y of [113,180,219,224,307,492,535,565,583,601]){
    const radius=6.5-y*.004
    wire(pole,slate,[[0,y-1.4,0],[0,y+1.4,0]],radius)
    ring(pole,black,0,y,0,radius,.54,16).rotation.x=PI/2
  }
  for(const [y,k] of [[306,-1],[395,1]]){
    wire(pole,steel,[[0,y-22,0],[16,y,24*k],[0,y,0]],1.75)
    const hood=group(pole,16,y,k*24)
    hood.rotation.x=2.27
    hood.rotation.z=.53*k
    cyl(hood,steel,0,0,0,11,8,24,6.2)
    cyl(hood,k>0?cream:opal,0,0,4.1,10.2,.9,25)
    ring(hood,black,0,0,4.6,10.6,.67,22)
    nib(hood,[-9,-1,9,1],4.3,.55)
  }
  wire(pole,steel,[[0,217,0],[0,218,23],[-11,218,29]],2)
  box(pole,steel,-5,224,13,12,14,14)
  outline(pole,-5,224,5.99,12,14,.48)
  const lid=axis(pole,1,224,13,PI/2)
  panel(lid,slate,0,0,0,11,11,1.1,.47)
  ribs(lid,-3.7,-3,1.5,1.8,4,7.4,.31)
  bolt(lid,0,4,1.12,.89)
  wire(pole,iron,[[0,221,7],[-2,216,4],[-4,213,1],[-1,211,-4],[4,215,-3]],.57,true)
  panel(pole,steel,-5,222,19,11,8,3,.5)
  line(pole,[[3,214,5],[9,214,12],[7,228,12],[4,232,4],[3,224,0]],.55,iron,true)
  wire(pole,steel,[[0,493,0],[12,498,4],[14,502,19],[12,536,19],[6,542,4],[0,542,0]],1.64)
  wire(pole,soot,[[0,540,3],[9,512,22],[15,521,26],[6,550,24],[2,571,4]],1.4,true)
  for(let i=0;i<6;i++){
    const c=group(pole,6,520+i*4,18)
    cyl(c,i%2?steel:slate,0,0,0,11,3.5,15).rotation.x=PI/2
    ring(c,black,0,0,0,11.2,.67,16).rotation.x=PI/2
  }
  for(let i=0;i<4;i++){
    const dx=-32+i*19,h=571+i%2*8
    wire(pole,steel,[[0,h,0],[dx,h,-4],[dx,h+11,-4]],2.9)
    wire(pole,soot,[[dx,h+6,-4],[dx,h+21,-4]],5.2)
    for(let k=0;k<3;k++)ring(pole,lilac,dx,h+9+k*4.5,-4,5.9,1,12).rotation.x=PI/2
    wire(pole,soot,[[0,551,-3],[dx*.63,h-6,-17],[dx,h+18,-5]],1.52,true)
  }
  // Each span swings around the line between its two insulators so
  // neither end slides off the crossarm when a gust reaches it.
  for(const [z,height] of [[-758,677],[651,524]]){
    const far=group(root,-285,0,z)
    const post=new T.Mesh(new T.CylinderGeometry(5,7,height+9,14,22),steel)
    post.position.y=(height+9)*.5
    far.add(post)
    for(let i=0;i<4;i++){
      const hh=height+i%2*8,dx=-32+i*21
      wire(far,steel,[[0,hh-18,0],[dx,hh-18,0],[dx,hh,0]],3.7)
      wire(far,soot,[[dx,hh-7,0],[dx,hh+4,0]],5)
      const a=V(-32+i*19,589+i%2*8,-4).add(pole.position)
      const b=V(dx,hh,0).add(far.position)
      const delta=b.sub(a),axis=delta.clone().normalize()
      const cable=group(root,...a)
      wire(cable,indigo,Array.from({length:19},(_,j)=>{
        const u=j/18
        const p=delta.clone().multiplyScalar(u)
        p.y-=(42+i*4)*4*u*(1-u)
        return p
      }),1.09)
      cable.userData.animated=true
      animate.push(t=>cable.quaternion.setFromAxisAngle(axis,.033*windy(i*.42,t)))
    }
  }
  line(pole,[[0,568,0],[15,567,13],[4,533,22],[-1,535,15],[8,563,12]],.89,black,true)
}
function sky(scene,animate){
  const geometry=new T.SphereGeometry(5300,336,166)
  const dome=new T.Mesh(geometry,lamp('#1c1928'))
  paintLayers(geometry,(x,y,z)=>{
    const ripple=sin(x*.002+z*.0009)+.46*sin(x*.005+z*.0023)+.29*cos(x*.012+y*.006)
    const wave=.32*sin(x*.002+2*sin(z*.0013))+.14*sin(x*.004+z*.0015)+.06*sin(x*.017-z*.005)
    const distance=Math.min(1,Math.abs(x)*.0003)
    const horizon=Math.max(0,-z*.00019)
    const softness=.29+.12*ripple+.24*wave+.09*cos(x*.002+z*.0012)
    return [0,0,0,Math.max(.035,.08+.46*horizon+(.94-distance)*softness+.086*wave)]
  })
  glazeColor(dome,'#254a93',.82)
  scene.add(dome)
  animate.push(t=>dome.rotation.y=.034*sin(t*.074)+.014*sin(t*.163))
  const stars=[[380,725,1.18],[568,620,1.05],[884,633,1.36],[894,581,.66],[610,319,.84],[-109,-147,1.24],[120,-495,.68],[-830,536,.57],[1098,1299,.7],[964,-173,.57],[1285,-99,.53],[314,-836,.4],[-710,-414,.6],[-1012,1441,.8],[604,-1337,.41]]
  for(const [i,[x,z,r]] of stars.entries()){
    const star=new T.Mesh(new T.SphereGeometry(1,8,5),paint(i%3?'#ffffff':'#d4e3ff',{region:'light',ink:false}))
    star.position.set(x,2990,z)
    scene.add(star)
    animate.push(t=>star.scale.setScalar(r*6.3*(1.04+.31*sin(t*(1.4+i%4)+i*5.3))))
  }
}
export default function createNeon(){
  const scene=new T.Scene(),animate=[]
  const camera=new T.PerspectiveCamera(360/PI*Math.atan(408/490),1456/816,3,8200)
  const pitch=64*PI/180
  camera.position.set(0,64,0)
  const target=V(0,64+256*sin(pitch),-256*cos(pitch))
  camera.lookAt(target)
  sky(scene,animate)
  const root=group(scene)
  root.userData.compactStrokes=mobile
  road(root)
  distant(root)
  west(root,animate)
  east(root,animate)
  mast(root,animate)
  batchHardware(root)
  return {scene,camera,target,minCameraHeight:7,minPolarAngle:.06,update(t){for(const fn of animate)fn(t)}}
}
