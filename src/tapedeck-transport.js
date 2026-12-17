import * as T from 'three'
import {group,box,cyl,ring,wire,line,text,screw,paint,ink,pen,arc} from './drawing-kit.js'

// The deck and monitor meters read the same synthetic stereo programme.
export const programme=t=>.46*Math.cos(4.6*t)+.16*Math.cos(11.9*t+.52)+.09*Math.sin(17.2*t)

const enamel=paint('#f5f3e2',{shadow:'#aab7e0',spec:.09})
const ivory=paint('#fbf9ea',{shadow:'#a0acd6',spec:.18})
const nickel=paint('#d9dada',{shadow:'#7d89b4',highlight:'#fffff3',spec:.85})
const alloy=paint('#898d9b',{shadow:'#484960',spec:.68})
const rim=paint('#bfb6a0',{shadow:'#696475',spec:.62})
const dialMetal=paint('#393740',{shadow:'#191929',highlight:'#dac18e',spec:.93})
const walnut=paint('#a19575',{shadow:'#5c5360',spec:.06})
const veneer=paint('#685946',{shadow:'#403745',spec:.06})
const panel=paint('#494b57',{shadow:'#262537',spec:.13})
const bakelite=paint('#24232d',{shadow:'#131224',spec:.34})
const rubber=paint('#181720',{shadow:'#0e0f1b',spec:.035})
const silk=ink('#fcfbf1'),print=ink('#4e4244')
const red=ink('#dc331e')
const meterPaper=paint('#fff1cb',{shadow:'#d0beb8',spec:.03})

// The side cheeks stand proud of the folded metal chassis. Both the
// amplifier and the transport are inset between its two bright lips.
function chassis(p){
  box(p,bakelite,862,-339,-108,346,350,200,3)
  for(const side of [-1,1]){
    const x=862+side*177
    const cheek=box(p,veneer,x,-340,-101,17,352,207,2)
    // Ease the upper corner down over the back of the case.
    const a=cheek.geometry.attributes.position
    for(let i=0;i<a.count;i++){
      if(a.getY(i)>0)a.setY(i,a.getY(i)-.1*Math.max(0,102-a.getZ(i)))
    }
    cheek.geometry.computeVertexNormals()
    box(p,walnut,x,-340,2.5,16,351,3,1)
    box(p,nickel,x-side*9.4,-340,.5,2.6,348,4)
    for(const y of [-180,-495]){
      cyl(p,alloy,x+side*8.5,y,-43,5,1,20).rotation.y=Math.PI/2
      cyl(p,bakelite,x+side*9,y,-43,2.4,2,8).rotation.y=Math.PI/2
    }
    for(const z of [-27,-182]){
      const foot=x-side*(z<-100?9:16)
      cyl(p,alloy,foot,-517,z,13,9,24,17).rotation.x=Math.PI/2
      cyl(p,rubber,foot,-521.4,z,12,2.6,24).rotation.x=Math.PI/2
      line(p,[[foot-5,-515,z+15],[foot-5,-520,z+13]],.6)
    }
  }
  box(p,bakelite,791,-516,-29,34,4,36)
  cyl(p,alloy,791,-520,-29,12,6,16,14).rotation.x=Math.PI/2
  box(p,enamel,862,-303,-4,331,276,8,1.6)
  box(p,nickel,862,-475,-4,332,71,8,1.3)
  box(p,panel,862,-475,0,329,66,2,1)
  box(p,rim,862,-439.5,.6,329,1.6,2)
  line(p,[[697,-439,1.8],[828,-439.5,1.8],[939,-438.9,1.8],[1027,-439.6,1.8]],.55)
  for(const x of [695,1029])line(p,[[x,-261,3],[x,-443,3],[x+.4,-509,3]],.67)
  for(const x of [703,1020])for(const y of [-172,-433])screw(p,x,y,0,1.8,x*.18+y)

  // Removable rear panel, louvres and recessed line input/output bank.
  const back=group(p,862,-339,-208)
  back.rotation.y=Math.PI
  box(back,panel,0,0,0,326,331,4,2)
  for(const x of [-154,154])for(const y of [-154,0,154])screw(back,x,y,2,3,x+y)
  for(const x of [-81,81]){
    box(back,rubber,x,98,2,121,69,1)
    for(let i=0;i<8;i++)box(back,panel,x,70+i*8,4,124,5,6).rotation.x=-.33
  }
  box(back,bakelite,0,-40,3,267,67,3,1)
  for(const [x,label] of [[-102,'LINE IN'],[-38,'LINE OUT'],[26,'MONITOR']]){
    text(back,label,x,-22,5,4,silk)
    for(const d of [-1,1]){
      const u=x+d*12
      cyl(back,d<0?ivory:'#af4437',u,-46,6,9,4,20)
      cyl(back,rubber,u,-46,10,6,8,20)
      ring(back,nickel,u,-46,14,5,1.4,22)
      text(back,d<0?'L':'R',u,-64,5,3.5,silk)
    }
  }
  box(back,rubber,96,-45,6,42,26,8,3)
  text(back,'AC',96,-22,5,4,silk)
  for(const x of [87,105])box(back,nickel,x,-45,11,3,10,5)
}

function badge(p){
  box(p,nickel,858.5,-325,1,56,18,2,1)
  box(p,bakelite,858.5,-325,2.6,53,14,1.5)
  line(p,[[830.5,-333.5,2.5],[830.5,-316,2.5],[886,-316,2.5],[886,-334,2.5],[831,-334,2.5]],.57)
  const sign=group(p,841,-325,3.8)
  // Slanted strokes and a pair of nested chevrons in the name plate.
  for(const pts of [
    [[0,0],[4,3],[5,2],[3,-3]],[[2,0],[9,.7],[10,3],[8,-2],[11,-1]],
    [[13,2],[17,3],[18,1],[16,-3]],[[15,-.3],[21,0],[22,2],[21,-1],[24,0]],
    [[29,3.7],[29,-3.6]],[[32,2.6],[36,.6],[40,2.5]],[[32,.5],[36,-1.5],[40,.4]]
  ])line(sign,pts.map(([x,y])=>[x,y,0]),.69,silk)
}

// Covers are solid castings. The rear shoulder follows the extrusion
// toward the chassis, exposing the lower lip at the front viewing angle.
function casting(p,mat,points,z,depth,dx=0,dy=0){
  const outline=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  const g=new T.ExtrudeGeometry(outline,{depth,bevelSegments:1,bevelSize:.55,bevelThickness:.5})
  const a=g.attributes.position
  for(let i=0;i<a.count;i++){
    const back=1-a.getZ(i)/depth
    a.setXYZ(i,a.getX(i)+dx*back,a.getY(i)+dy*back,a.getZ(i)+z-depth)
  }
  g.computeVertexNormals()
  p.add(new T.Mesh(g,mat))
}

function head(p){
  box(p,panel,842,-381,5,111,39,10,3)
  box(p,panel,787,-365,36,18,10,5,1.5)
  // Erase, record and playback heads sit on the sloping tangent between
  // the take-off roller and the capstan. Leave the underside open.
  for(const x of [806,834,866]){
    const head=group(p,x,-386+(x-776)*.116,17)
    head.rotation.z=.116
    box(head,alloy,0,7,0,16,12,16,2.7)
    box(head,rubber,0,1.1,0,1,.45,14)
  }
  cyl(p,bakelite,797,-370,19,5,19,16)
  cyl(p,bakelite,872,-391,19,5,19,16)
  const lid=[[787,-362],[790,-359],[888.5,-358],[889,-398],[878,-402],
    [862,-407],[848,-409.5],[833,-410],[819,-409],[805,-406],[787,-399]]
  casting(p,bakelite,lid,55,30,9,-6)
  line(p,[...lid,lid[0]].map(([x,y])=>[x,y,55.8]),.92,silk)
  box(p,panel,841,-369.5,56,91,12,1)
  box(p,rubber,841,-369.5,56.7,88,10,.6)
  line(p,[[796,-364,57.5],[885,-364.4,57.5],[885.5,-375,57.5],[796,-375.2,57.5],[796,-364,57.5]],.33,silk)
  for(const x of [810,817,863])line(p,[[x,-364,57.3],[x,-375,57.3]],.41,silk)
  text(p,'4 TRACK',840,-369.5,57.3,4.4,silk)
  text(p,'STEREO',875,-369.5,57.3,3,silk)
  text(p,'II',803,-369.5,57.3,4,silk)
  text(p,'3 HEAD  2 SPEED',848,-381,55.8,3.3,silk)
  line(p,[[875,-381,55.8],[883,-381,55.8]],.4,silk)
  // Offset captive screw under the head cover.
  box(p,nickel,872,-416,49,12,20,5,2).rotation.z=.19
  cyl(p,bakelite,872,-413,52,5.8,4,20)
  screw(p,872,-413,54,4,.38)
  arc(p,872,-413,54.3,4,-2,2.95)
}

// Signed contact radius sets which side the tape runs on. These same
// dimensions drive both the tangent construction and roller velocities.
export const guides=[
  [697,340,3],[741,362,10,5,-8],[775,376,10,2,-4],[904,368,3],
  [921,382,-16,2,-2],[937,364,3],[991,348,8,3,-3]
]
function roller(p,x,y,radius,dx,dy){
  const r=Math.abs(radius),pinch=radius<0
  cyl(p,alloy,x+dx,y+dy,3,r+1,6,28)
  wire(p,nickel,[[x+dx,y+dy,4],[x,y,12]],r*.58)
  arc(p,x+dx,y+dy,6.3,r+.65,2.8,6.15,.62)
  const drum=group(p,x,y,0)
  drum.userData.animated=true
  const cap=pinch?44:38
  cyl(drum,pinch?rubber:alloy,0,0,17,r,12,32)
  cyl(drum,pinch?rubber:alloy,0,0,(cap+22)/2,r-.35,cap-22,32)
  cyl(drum,pinch?rim:nickel,0,0,cap,r+.15,2,32)
  cyl(drum,ivory,0,0,cap+2,r-.7,2.6,32,r-.15)
  arc(drum,0,0,cap+3.6,r-.65,-1.8,3.8,.74)
  arc(drum,0,0,cap+1,r-.05,3.8,5.85,.67,silk)
  return distance=>{drum.rotation.z=distance/radius}
}

function transport(p){
  badge(p)
  const rollers=[]
  for(const [x,v,r,dx,dy] of guides){
    const y=-v
    if(dx!=null){
      rollers.push(roller(p,x,y,r,dx,dy))
      continue
    }
    cyl(p,bakelite,x,y,5,4.5,10,18)
    cyl(p,nickel,x,y,17,r,16,18)
    wire(p,nickel,[[x,y,25],[x+(x===904?3:-.5),y+5,29]],2.8)
    cyl(p,ivory,x+(x===904?3:-.5),y+5,29,3,1,16)
  }
  cyl(p,nickel,1002,-369,4,7.5,8,24)
  arc(p,1002,-369,8.3,7,1.8,6.35,.61)
  wire(p,rim,[[1002,-369,5],[1006,-344,6],[1016,-328,6]],2.6)
  screw(p,1002,-369,10,3.8,1)
  head(p)

  // The tape lifter is a hollow chrome paddle with a black finger pad.
  cyl(p,alloy,968,-379,11,11,21,26)
  const paddle=[[954,-412],[954,-375],[957,-361],[961,-353],[964,-353],
    [966,-359],[967,-409],[965,-414],[956,-414]]
  casting(p,bakelite,paddle,35,12,6,-5)
  line(p,paddle.map(([x,y])=>[x,y,35.8]),1.06,silk)
  line(p,[[963,-356,35.8],[961,-366,35.8],[961,-401,35.8]],.45,print,true)

  text(p,'POWER',714,-404,1,3,print)
  box(p,bakelite,714,-419,3,16,21,6,1.2)
  box(p,panel,713.5,-419,7,11,17,4,1).rotation.x=-.16
  line(p,[[714,-412,10.5],[714,-416,10.5]],.6,silk)
  for(const x of [743,780]){
    const r=x===743?8:6.7
    cyl(p,alloy,x+3,-421,2,r+1,4,24)
    wire(p,nickel,[[x+3,-421,3],[x,-420,13]],r-.5)
    cyl(p,ivory,x,-420,14,r-.45,2,24,r)
    arc(p,x,-420,15.5,r-.34,-3.2,2.71,.71)
    arc(p,x+3,-421,4.5,r+.7,3.7,6.8,.62)
  }
  for(let i=-3;i<=4;i++){
    const a=i*.41
    line(p,[[746+11*Math.sin(a),-421+11*Math.cos(a),.9],
      [746+13.4*Math.sin(a),-421+13.4*Math.cos(a),.9]],.35,print)
  }
  line(p,[[744,-423,15.5],[747,-417,15.5]],.47,print)
  ring(p,rubber,936,-425,1.5,4,1.2,20)
  cyl(p,'#ff6858',936,-425,2.5,3.6,3.6,20,4)
  box(p,bakelite,994,-421,1,11,8,2)
  box(p,ivory,994,-421,4,7,5,5)
  cyl(p,nickel,1013,-414,1.7,5.3,3.4,22)
  cyl(p,ivory,1013,-414,4.6,4.4,3,22)
  arc(p,1013,-414,6.4,4.7,1.15,7.5,.8)
  text(p,'IN',1013,-426,.7,2.3,print)
  line(p,[[1010,-405,.6],[1016,-405,.6]],.45,print)
  return rollers
}

// A recessed scale and a raised bezel leave the pointer free to swing
// behind the sill. The scale markings lie on the same arc as its tip.
function meter(p,x){
  const dial=group(p,x,-474,1)
  box(dial,rubber,0,0,2,58.8,53.5,5,1.6)
  box(dial,meterPaper,0,8.5,4.8,50,27.5,2,1.1)
  box(dial,bakelite,0,24,10,58,5,14,1.4)
  for(const side of [-1,1])box(dial,bakelite,side*26.9,-.5,9,4.6,50.5,13,1)
  box(dial,rubber,0,-15.5,10,55,22,12)
  box(dial,panel,0,-15.5,16,50.5,17.8,1.7)
  cyl(dial,rubber,0,-15.5,17,2.9,2,18)
  screw(dial,0,-15.5,18,1.55,.8)
  arc(dial,0,-15.5,18.5,2.65,0,6.3)
  const point=(a,r)=>[Math.sin(a)*r,-31.5+Math.cos(a)*r,6.45]
  const dots=(a,b,n)=>Array.from({length:n+1},(_,i)=>point(a+(b-a)*i/n,41.5))
  line(dial,dots(-.51,.17,15),.36,print)
  line(dial,dots(.17,.51,7),1.22,red)
  for(let i=0;i<=18;i++){
    const a=-.51+1.02*i/18
    const major=i%3===0
    line(dial,[point(a,major?39:40),point(a,major?44.6:43.1)],major?.34:.24,i>12?red:print)
  }
  for(const [label,a] of [['-20',-.45],['-5',-.13],['0',.17],['3',.42]]){
    const [u,v,z]=point(a,46.3)
    text(dial,label,u,v,z,2.25,a>.17?red:print).rotation.z=-a
  }
  text(dial,'VU',0,.6,6.5,3,print)
  cyl(dial,rubber,0,-5,8,2.1,3,14)
  const pointer=group(dial,0,-31.5,8.7)
  pointer.userData.animated=true
  line(pointer,[[0,23,0],[0,46,0]],.57,pen)
  return pointer
}

function controls(p){
  for(const y of [-461,-488]){
    box(p,rubber,713.5,y,4,21.5,24,7,1)
    box(p,panel,713.5,y,8,16.8,17,5,.9).rotation.x=y===-461?-.16:.16
    cyl(p,bakelite,713.5,y,10.8,2.4,1.5,20)
  }
  text(p,'MONITOR',713.5,-446,1.5,2.3,silk)
  text(p,'VOL',744,-453,1.6,2.7,silk)
  text(p,'MIC',744,-478,1.6,2.7,silk)
  for(const y of [-461,-489]){
    cyl(p,bakelite,744,y,4,5.9,7,20)
    cyl(p,alloy,743.4,y+.4,9,4.9,4,20)
    if(y===-461){
      wire(p,nickel,[[743.4,y+.4,10],[739.6,y+3,20]],2.9)
      cyl(p,bakelite,739.6,y+3,20,3,2,18)
      cyl(p,ivory,739.6,y+3,21.4,1.65,.9,18)
      arc(p,743.4,y+.4,11.4,4.5,3.6,6.25,.81,silk)
    }else{
      box(p,bakelite,741,y,14,9,7,9,1)
      line(p,[[739,y-.6,18.9],[743,y-.6,18.9]],.54,silk)
    }
  }
  box(p,rubber,773,-460,3.5,8.5,9,5)
  box(p,panel,773,-460,6.7,5,6,4)
  text(p,'REC',773,-452,1.5,2.5,silk)
  cyl(p,bakelite,773,-475,2,2.1,3,16)
  cyl(p,bakelite,772,-491,4,5.6,6,20)
  ring(p,alloy,772,-491,7,3.9,.83,18)
  cyl(p,rubber,772,-491,7,2.5,1.2,16)

  // Fluted selector with a brass index stripe and a calibrated arc.
  text(p,'LEVEL',806,-455,1.6,2.8,silk)
  for(let i=-6;i<=6;i++){
    const a=i*.36
    line(p,[[806+17*Math.sin(a),-477+17*Math.cos(a),1.6],
      [806+19.5*Math.sin(a),-477+19.5*Math.cos(a),1.6]],.42,silk)
  }
  cyl(p,bakelite,807,-477,5,15.6,9,40)
  cyl(p,panel,805,-476,12,13.8,12,32,15)
  cyl(p,bakelite,804,-475,19,13.1,5,36,13.9)
  // The shallow cone on the selector catches a fan of light as it turns.
  cyl(p,dialMetal,803.6,-474.8,23.2,.75,3.7,60,12.6)
  line(p,[[805,-463.5,22],[806,-468,23.6]],.75,silk)
  arc(p,803.6,-474.8,21.9,13.1,-3.9,2.3,.8)

  box(p,bakelite,1001,-458,1.8,23,17,1.4)
  box(p,'#777888',1001,-458,3,21,15,1.5)
  text(p,'HX',1001,-458,4.2,6.3,print)
  for(const x of [992,1006]){
    box(p,rubber,x,-486,2.6,x===992?10:6,9,4)
    box(p,x===992?panel:bakelite,x,-486,5.2,x===992?7:4,6.6,2.4)
  }
  text(p,'BIAS',991,-498,1.6,2.5,silk)
  text(p,'II',1006,-495,1.6,2,silk)
}

export function buildTransport(parent){
  const deck=group(parent)
  deck.name='Tape transport'
  chassis(deck)
  const rollers=transport(deck)
  controls(deck)
  const left=meter(deck,869.5),right=meter(deck,941.5)
  // The deck leads the monitor by the small time the tape takes to
  // cross the heads. Both banks sample the same exposed animation time.
  return (seconds,distance)=>{
    for(const rotate of rollers)rotate(distance)
    const beat=programme(seconds+.055)
    left.rotation.z=.02+.62*beat+.074*Math.cos(9*seconds)
    right.rotation.z=.04+.56*beat+.065*Math.cos(8*seconds+.48)
  }
}
