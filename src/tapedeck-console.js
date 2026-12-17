import {programme} from './tapedeck-transport.js'
import * as T from 'three'
import {group,box,cyl,ring,line,text,screw,pen,paint,ink,arc as penArc} from './drawing-kit.js'

const enamel=(color,shadow='#9eafe2',spec=.16)=>paint(color,{shadow,spec})
const shell=enamel('#d9cda9','#7886ad')
const ivory=enamel('#f7f2dc')
const cream=enamel('#f3eed7')
const white=enamel('#f3f0e6','#879cd9')
const steel=enamel('#b7c3d9','#5c72af',.64)
const nickel=enamel('#eeede3','#7893d2',.58)
const gilt=enamel('#f6db7d','#9e93a9',.59)
const spun=paint('#c9ad68',{shadow:'#7c7658',highlight:'#fff4ae',spec:1.44})
const brass=enamel('#c6af6a','#7e7590',.4)
const graphite=enamel('#444555','#212439')
const socket=enamel('#24232d','#1d1c28')
const ruby=enamel('#c72524','#7a3545')
const amber=enamel('#e8b739','#a27627')
const scaleInk=ink('#574f4e')
const fineInk=ink('#807968')
const carmine=ink('#b02c25')

// The two control surfaces rake back at different angles. Work in their
// own face coordinates so dials, washers and their scales share the slope.
function face(parent,x,y,z,rake,lean){
  const g=group(parent)
  g.matrixAutoUpdate=false
  g.matrix.set(1,lean,0,x, 0,1,rake,-y, 0,-rake,1,z, 0,0,0,1)
  return g
}

// Folded casing. The left rear corner clears the inward-facing speaker.
function housing(parent,left,right,top,bottom,front,rear,rake,lean,rearSpread=0){
  const g=new T.BoxGeometry()
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const back=p.getZ(i)<0
    const h=p.getY(i)>0?bottom-top:0
    const x=p.getX(i)>0?right+(back?rearSpread:0):back?442:left+h*lean
    p.setXYZ(i,x,h-bottom,back?rear:front-rake*h)
  }
  g.computeVertexNormals()
  parent.add(new T.Mesh(g,shell))
  const panel=group(parent,0,0,rear)
  panel.rotation.y=Math.PI
  for(let x=470;x<right-48;x+=115){
    for(let i=0;i<10;i++)box(panel,graphite,-x-5*i,-top-20,.9,2,20,2)
  }
  for(let x=465;x<right-18;x+=24){
    for(const y of [bottom-19,bottom-39]){
      cyl(panel,steel,-x,-y,1.3,6.3,4,16)
      cyl(panel,socket,-x,-y,3.8,4,1.6,16)
    }
  }
  for(const x of [452,right-10])for(const y of [top+9,bottom-9])screw(panel,-x,-y,0)
}

// Lift the pen where the flared skirt or the rolled edge catches light.
function arc(parent,r,z,a,b,width=.54,mat=pen){
  penArc(parent,0,0,z,r,a,b,width,mat)
}

// Radial markings are on the stationary faceplate. The pointer and skirt
// belong to the knob projecting out of it.
function dial(parent,x,y,r,depth,color,setting,graduated=true){
  const base=group(parent,x,y,0)
  if(graduated){
    for(let i=-6;i<=6;i++){
      const a=.39*i
      const p=d=>[Math.sin(a)*d,Math.cos(a)*d,.31]
      line(base,[p(r+2.4),p(r+(i%3===0?5.4:3.9))],i%3===0?.42:.31,scaleInk)
    }
  }
  const k=group(base)
  k.rotation.y=graduated?-.206:depth>28?-.27:-.31
  cyl(k,graphite,0,0,.9,r+1,2.6,24)
  cyl(k,steel,0,0,2.9,r+.3,2.5,28,r+1)
  cyl(k,nickel,0,0,4.9,r*.88,2.5,28,r)
  arc(k,r*.93,6.32,3.38,6.84,.62)
  arc(k,r*.84,8.32,4.1,5.72,.46,scaleInk)
  cyl(k,color,0,0,(depth+6)*.5,r*.72,depth-5,28,r*.83)
  cyl(k,color,0,0,depth+.8,r*.68,1,28,r*.72)
  const cap=group(k,0,0,depth+1.75)
  cap.rotation.z=setting
  arc(cap,r*.7,.1,2.53-setting,7.85-setting,.67)
  arc(cap,r*.72,.1,1.67-setting,2.36-setting,.46,scaleInk)
  line(cap,[[0,.07*r,0],[.12,.71*r,0]],.67,pen)
  line(cap,[[.12,.71*r,0],[.19,.8*r,-1],[.15,.86*r,5-depth]],.41,pen)
}

function jack(parent,x,y,r){
  const jack=group(parent,x,y,0)
  cyl(jack,steel,0,0,1.7,r+1.3,3.8,12)
  cyl(jack,socket,0,0,4.5,r*.91,2.4,20)
  ring(jack,nickel,0,0,5.8,r*.87,r*.091,20)
  arc(jack,r*.81,6.31,1.2,6.39,.49)
  if(r>5){
    ring(jack,graphite,0,0,5.8,r*.61,r*.12,20)
    arc(jack,r*.46,6.22,2.8,5.28,.39,ink('#b1a992'))
  }
}

// Turned brass monitor knobs. The shallow dished face catches a fan of
// light which tracks the viewing direction as the machine turns.
function monitorDial(parent,x,angle){
  const dial=group(parent,x,56,0)
  dial.rotation.y=-.086
  cyl(dial,graphite,0,0,1.8,18.9,3.6,36)
  cyl(dial,nickel,0,0,5,18.3,3,36,18.5)
  cyl(dial,brass,0,0,15,17.8,18,40,17.4)
  const profile=[[0,14],[17.8,14],[17.6,16.1],[16.6,17.3],[15.7,17.5],
    [15.4,17.26],[14.9,17.24],[14.8,17.32],[10.1,16.3],[5,15.24],[1,14.3],[0,14.3]]
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h+10)),52).rotateX(Math.PI/2)
  dial.add(new T.Mesh(g,spun))
  const mark=group(dial,0,0,10)
  mark.rotation.z=angle
  arc(mark,17.22,16.77,3.18-angle,6.78-angle,.62)
  line(mark,[[0,1,15.8],[0,7,16.35],[0,15.7,17.92],[0,17.5,16.4]],.65)
}

function fader(parent,x,y,length,level,cap){
  const height=y+level*length
  box(parent,steel,x,y+length*.5,.62,8,length+1,1.5)
  box(parent,socket,x-.28,y+length*.5,1.45,4.7,length-1,1.5)
  line(parent,[[x+1.15,y+1,2.39],[x+.8,y+length-.9,2.39]],.38,ink('#c2b6a7'))
  for(let i=0;i<11;i++){
    const h=y+i*length*.1
    line(parent,[[x+4,h,.3],[x+(i%5?6.2:9),h,.3]],.33,scaleInk)
  }
  box(parent,graphite,x,height,4,5,7,6)
  cyl(parent,cap,x,height,10,4,9,14,3.3)
  cyl(parent,cap,x-3,height,15,4.5,10,14,4.7).rotation.y=-1.08
  line(parent,[[x-7,height,17.6],[x-.8,height,16.2]],.42,scaleInk)
}

function push(parent,x,y,color,w=14,h=14){
  box(parent,graphite,x,y,1,w+2,h+2,3,1)
  box(parent,steel,x,y,2.7,w+.5,h+.5,1.7)
  box(parent,color,x-.5,y,5,w-1.4,h-1.4,5,1.2)
}

// Four removable channel strips, each with its own fasteners. The first
// pair carries a gain, a pair of filters and the small input selector.
function mixer(parent){
  const rake=.24,lean=16/173
  housing(parent,364,661,351,523,-3,-212,rake,lean)
  const bank=face(parent,364,523,0,rake,lean)
  const divides=[0,68,134,203,275]
  const caps=[-.4,.6,1.2,.5,1.32,.92,-.14,.33,-.24]
  for(let i=0;i<4;i++){
    const x=divides[i],w=divides[i+1]-x
    const channel=group(bank,x,0,0)
    box(channel,i===0||i===3?cream:ivory,w*.5,86,-2,w-.65,172,4)
    line(channel,[[.17,1,.2],[.07,63,.21],[.5,119,.18],[.24,171,.2]],.51)
    for(const s of [5,w-5])for(const h of [12,168])screw(channel,s,h,0,2.25,.7*s+.03*h)
    if(i!==2){
      const c=i===3?31:28
      for(let j=0;j<3;j++){
        const h=[128,88,47][j]
        dial(channel,c,h,10.5,j===0?26:29,white,caps[(i===3?6:3*i)+j])
      }
      text(channel,'MIC '+(i+1),c,144,.36,2.7,scaleInk)
      jack(channel,c+26,105,2.15)
      if(i!==3)jack(channel,c,27,3.8)
      push(channel,c+25,16,i===0?steel:graphite,11,14)
    }else{
      text(channel,'LEVEL',27,161,.36,3.1,scaleInk)
      fader(channel,29,83,70,.21,steel)
      jack(channel,55,120,2.7)
      text(channel,'0',29,76,.36,4)
      fader(channel,31,22,31,.37,nickel)
      push(channel,55,16,steel,8,12)
    }
    box(channel,brass,30,7,2.5,15,12,7,.7)
  }
  push(bank,121,32,steel,12,17)
  const cue=group(bank,139,46,0)
  cyl(cue,steel,0,0,5,4,10,12)
  cyl(cue,nickel,-3,0,10,3.6,9,12).rotation.y=-1.2
  text(bank,'MONITOR',104,167,.31,3.2,ink('#709394'))
  line(bank,[[2,18,.26],[72,18.9,.3],[139,18.1,.28],[214,14,.23],[266,10,.27]],.61,scaleInk)
  // Pair of transport keys in the narrow side cheek.
  box(bank,enamel('#e8d6bd'),286.9,86,-1,22,172,5)
  for(const h of [28,142])fader(bank,287,h-22,44,h<50?.71:.29,graphite)
  for(const x of [278,299])push(bank,x,9,brass,9,5)
}

function meter(parent,x){
  const m=group(parent,x,-4,0)
  const blush=enamel('#f9d9c8','#afa6c8')
  box(m,graphite,0,62,1.8,106,44,5)
  box(m,blush,0,62,4.6,102,42,1.6)
  // Calibrate the dial on an arc about the actual spindle, below the slot.
  const pivot=20.5,r=46
  const polar=(a,d=r)=>[Math.sin(a)*d,pivot+Math.cos(a)*d,5.8]
  const ticks=[-20,-10,-7,-5,-3,-2,-1,0,1,2,3]
  const angle=db=>Math.pow(10,db/20)*1.05-.793
  for(let i=0;i<ticks.length;i++){
    const db=ticks[i],a=angle(db),tone=db>0?carmine:scaleInk
    line(m,[polar(a,r-3),polar(a,r+(i===7?5:3.6))],.49,tone)
    if(i===0||i===1||i===3||i===5||i===7||i===10){
      const [x,y]=polar(a,r+7)
      text(m,String(Math.abs(db)),x,y,5.84,3.25,tone)
    }
    if(i===0)continue
    const start=angle(ticks[i-1])
    const sweep=Array.from({length:5},(_,k)=>polar(start+(a-start)*k/4))
    line(m,sweep,db>0?1.27:.61,tone)
    if(i>6)continue
    for(let j=1;j<4;j++){
      const a=start+(angle(db)-start)*j/4
      line(m,[polar(a,r),polar(a,r+2)],.28,tone)
    }
  }
  text(m,'VU',0,51.5,5.86,4.1,scaleInk)
  const needle=group(m,0,pivot,6.91)
  needle.userData.animated=true
  line(needle,[[0,3,0],[.18,32.5,0],[0,r+5,0]],.47,pen)
  // Set the display into a recess, leaving the scale in the shadow of
  // the upper lip. The lower escutcheon conceals the moving pivot.
  box(m,steel,-50,62,8,4,43,7)
  box(m,nickel,51.8,62,8,3.8,43,7)
  box(m,enamel('#ddd6b9'),0,83,14,105,3,20)
  box(m,ivory,0,33,8,105.8,20,6)
  screw(m,0,33,11,2.25,.9)
  return needle
}

function monitor(parent){
  const desk=face(parent,0,630,110,.18,0)
  housing(parent,293,1050,523,629,107,-219,.18,.14,14)
  box(desk,cream,683,54,-4,720,106,5)
  box(desk,shell,668,.8,-3,748,2.3,5,.7)
  box(desk,nickel,1047,54,-.4,7,104,4,1)
  // A fine pilot-light strip spans both meter windows.
  box(desk,ivory,843,53,-.4,396,105,2.8)
  box(desk,steel,853,25,2,269,16,5)
  for(const [x,w] of [[688,26],[865,292]]){
    box(desk,graphite,x,94,3,w+1.4,5.7,4.6)
    box(desk,nickel,x,94,5.9,w,4.3,1.6)
    for(const h of [91.65,96.35])line(desk,[[x-w/2,h,7.3],[x,h+.12,7.3],[x+w/2,h,7.3]],.44,scaleInk)
  }
  for(const [x,w,mat] of [[726,15,ruby],[797,16,amber],[890,31,amber]]){
    box(desk,mat,x,94,7.35,w,4.7,2.2)
  }
  for(const x of [719,733,789,805,836,861,874,890,905,939,974,1010]){
    line(desk,[[x,91.9,8.68],[x+.05,96,8.68]],.4,scaleInk)
  }
  const needles=[meter(desk,808),meter(desk,914)]
  for(const x of [728,992]){
    monitorDial(desk,x,x>800?-.81:1.67)
    jack(desk,x+(x===992?5:0),26,6.46)
  }
  box(desk,ivory,687,60,1.7,55,91,2.3)
  dial(group(desk,0,0,3),686,58,14,25,gilt,1.37,false)
  text(desk,'LINE',681,86,3.32,3.6,scaleInk)
  for(const x of [672,692]){
    push(desk,x,25,socket,11,8)
    text(desk,x===672?'A':'B',x,29,7.9,2.7,ink('#eeeece'))
  }
  // Left-side monitor controls and the two independent trim handles.
  const strips=group(desk)
  strips.matrixAutoUpdate=false
  strips.matrix.makeShear(0,0,.062,0,0,0)
  const widths=[322,413,525,577,632]
  for(let i=0;i<4;i++){
    const a=widths[i],b=widths[i+1]
    box(strips,i===1?white:ivory,(a+b)*.5,54,-1,b-a-.64,104,4)
    line(strips,[[b-.21,4,1.31],[b+.18,105,1.31]],.46,scaleInk)
  }
  for(const x of [330,405,572,629])for(const y of [17,91])screw(desk,x,y,1,2.65,.05*x+y)
  const board=group(desk,0,0,1.3)
  for(const [x,y,r,mat,a] of [[350,79,13,white,-.87],[394,80,14,white,.46],[391,29,15,white,-.36],
    [441,28,17,ivory,.8],[500,30,17,gilt,-.49],[501,74,9,gilt,1.44]]){
    dial(board,x,y,r,r>10?34:20,mat,a,r===17)
  }
  for(const x of [429,445,463])jack(board,x,x===429?78:86,3)
  for(const y of [16,50,61])line(board,[[420,y,.37],[486,y+.52,.31],[520,y+.28,.4]],.26,fineInk)
  text(board,'STEREO',490,88,.34,3.46,fineInk)
  text(board,'CHANNEL',446,67,.34,2.6,fineInk)
  text(board,'L',483,65,.34,3.4,fineInk)
  text(board,'R',514,65,.34,3.4,fineInk)
  jack(board,348,30,9)
  push(board,350,51,socket,8,12)
  cyl(board,gilt,378,61,2,4.1,4,16)
  // Cable socket on the bottom lip, its axis aligned to the plug.
  const output=group(parent,365,-626.52,110)
  output.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(-.25,-.29,1).normalize())
  cyl(output,graphite,0,0,1.3,6.1,4.2,18)
  cyl(output,nickel,0,0,7.8,4,10,12)
  ring(output,socket,0,0,12,3.8,.77,18)
  for(const x of [553,607]){
    fader(board,x,22,67,.21,gilt)
    dial(board,x+1,85,7.6,20,gilt,.76,false)
  }
  for(const z of [76,-178])for(const [x,w] of [[z>0?347:464,34],[557,19],[688,32],[991,21]]){
    box(parent,nickel,x,-632,z,w,11,27,1.7)
    box(parent,graphite,x,-637.5,z,w+1,1,26)
    if(z>0)line(parent,[[x-w*.5,-628,z+13.72],[x-w*.46,-637,z+13.72],[x+w*.51,-637.35,z+13.72]],.54)
  }
  return needles
}

export function buildConsole(parent){
  mixer(parent)
  const [left,right]=monitor(parent)
  return time=>{
    // A common programme envelope with a slightly different stereo response.
    const beat=programme(time)
    left.rotation.z=.04+.87*beat
    right.rotation.z=.09+.68*beat+.1*Math.sin(8*time)
  }
}
