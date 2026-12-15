import * as T from 'three'
import {group,cyl,ring,text,line,wire,ink,paint,batchHardware,surface} from './drawing-kit.js'
import {randomStream} from './paper.js'

export const paper='#f8f6f8',scale=.00165,shadowZoom=.92
export const lighting=[-42,58,'#6f709c','#ffe5b0',.49,.46,.055]
export const style={
  fisheye:45,horizon:.063,cast:.31,wet:.64,rough:.86,underwash:.69,registration:.37,
  warp:.46,nib:.66,inkTint:.6,breaks:.15,grain:.73,paperPickup:.4,bleed:.52,
  density:1.12,scrawl:1.28,pen:'#281e2d',backwash:.72,brushSize:1.39,pooling:.62
}
const V=(...args)=>new T.Vector3(...args)
const {sin,cos,PI}=Math

// One metre is fifty units. The main lane runs down -Z from the low
// camera, with a narrower side road curving in from the right.
const focal=700,tilt=Math.atan(228/focal)
const eye=V(0,32,720),target=V(0,32+149*Math.tan(tilt),571)
const pen=ink('#291f2e'),faint=ink('#554750'),blueInk=ink('#263158'),whiteInk=ink('#f6efe1')
const coat=(color,shadow,spec=.08,seamInk=.62)=>paint(color,{shadow,spec,seamInk})
// Unpainted stock receives one stroke across adjoining materials.
const wash=(tint,strength=1)=>paint(paper,{wash:tint,washStrength:strength,spec:.02,seamInk:.51})
const pale=wash('#dcdae3'),white=wash('#dcdae3',.72),milk=wash(paper)
const mauve=wash('#afa7b7'),stone=wash('#afa7b7',.89),dust=coat('#9b92a5','#665d73')
const zinc=coat('#b6b6c4','#797688',.34),metal=coat('#79778b','#4a4459',.25),steel=coat('#454253','#222335',.28)
const graphite=coat('#272431','#17151d'),night=coat('#22273f','#16152a')
const blue=coat('#3964a8','#262b5a'),sky=coat('#799fd5','#46639f'),blueGlass=coat('#395189','#26315f',.34)
const navy=wash('#243c69'),shade=coat('#1e2a50','#171629'),cool=wash('#243c69',.89)
const peach=wash('#ef8b45',.84),orange=wash('#ef8b45'),buff=coat('#efc275','#b5774f')
const red=coat('#dc4845','#ae3539'),rust=coat('#b24940','#882e36'),brick=coat('#ce7662','#813937')
const muted=coat('#a46555','#623439'),wood=coat('#b38269','#7a534c'),cream=coat('#f5e5c6','#d1bd9e')
const green=coat('#91b296','#607866'),leaf=coat('#a3b478','#768c58'),pine=coat('#6e9368','#415d51')
const mint=coat('#a1c8ae','#819987'),bottle=coat('#36594f','#293434')
const luminous=color=>paint(color,{region:'light',spec:0,seamInk:.35})
const litRed=luminous('#de4344'),gold=luminous('#ffb14c'),litGreen=luminous('#73c1b0'),litOrange=luminous('#f99c61')

const glyphs=[
  [[[2,6],[29,5]],[[8,1],[10,9]],[[23,0],[22,9]],[[6,13],[28,13]],[[2,20],[32,18]],[[16,10],[16,37]],[[4,26],[29,25]],[[9,26],[8,33],[2,36]],[[23,25],[30,34]]],
  [[[2,14],[30,10]],[[15,1],[16,13],[13,22],[6,36]],[[16,15],[24,27],[32,34]]],
  [[[2,3],[7,6]],[[0,15],[7,15],[5,29],[1,33]],[[5,28],[14,34],[31,35]],[[20,0],[17,7]],[[12,29],[12,7],[29,7],[28,29],[23,28]],[[13,14],[27,14]],[[13,21],[27,21]]],
  [[[1,36],[1,1],[30,1],[29,36],[24,34]],[[2,11],[29,10]],[[10,1],[10,10]],[[21,1],[21,10]],[[10,31],[10,17],[23,17],[22,30]],[[11,23],[22,23]],[[10,29],[22,29]]]
]

function place(parent,x,y,z,yaw=0){
  const o=group(parent,x,y,z)
  o.rotation.y=yaw
  return o
}
function pivot(parent,x,y,z){
  const joint=group(parent,x,y,z)
  joint.userData.animated=true
  return joint
}
function solid(parent,material,x,y,z,w,h,d){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
function round(parent,material,x,y,z,r,h,n=14,foot=r){
  const p=cyl(parent,material,x,y,z,r,h,n,foot)
  p.rotation.x=-PI/2
  return p
}
function beam(parent,m,a,b,r,n=9){
  const A=V(...a),B=V(...b)
  const center=A.clone().lerp(B,.5)
  const p=cyl(parent,m,...center,r,A.distanceTo(B),n)
  p.quaternion.setFromUnitVectors(V(0,0,1),B.sub(A).normalize())
  return p
}
function edge(parent,a,b,r=.52,m=pen){line(parent,[a,b],r,m)}
function loop(parent,x,y,z,w,h,r=.53,m=pen){
  const a=w/2,b=h/2
  line(parent,[[x-a,y-b,z],[x+a,y-b,z],[x+a,y+b,z],[x-a,y+b,z],[x-a,y-b,z]],r,m)
}
function character(parent,index,x,y,z,size,pigment,trim=false){
  const scale=size/36
  for(const a of glyphs[index]){
    const p=a.map(([u,v])=>[x+(u-16)*scale,y+(18-v)*scale,z])
    if(trim)wire(parent,pen,p,3.36*scale)
    wire(parent,pigment,p.map(([x,y,z])=>[x,y,z+1.81*scale]),(trim?2.7:2.1)*scale)
  }
}
function railing(g,w,h,depth=21,m=zinc){
  solid(g,m,0,0,depth/2,w+4,3,depth)
  wire(g,m,[[-w/2,h,0],[-w/2,h,depth],[w/2,h,depth],[w/2,h,0]],1.22)
  for(let x=-w/2;x<=w/2;x+=w/Math.floor(w/8)){
    solid(g,m,x,h/2,depth,1.3,h,1.3)
    edge(g,[x,1,depth+.8],[x,h,depth+.8],.34)
  }
  edge(g,[-w/2,0,depth+1.6],[w/2,0,depth+1.6],.68)
}
function sash(g,x,y,w,h,n,glass=blueGlass,jamb=zinc,rail=false){
  const f=group(g,x,y,0)
  solid(f,steel,0,0,.35,w,h,1)
  solid(f,glass,0,0,1.1,w-4,h-5,1)
  for(let i=0;i<=n;i++)solid(f,jamb,-w/2+i*w/n,0,2,2.6,h,3)
  for(const l of [-1,1])solid(f,jamb,0,h/2*l,3,w+6,3,l>0?6:11)
  loop(f,0,0,4,w,h,.59)
  for(let i=0;i<n;i++)edge(f,[w*(i/n-.5)+2,-h/2,3.6],[w*(i/n-.5)+2,h/2,3.6],.43)
  if(rail)railing(group(f,0,-h/2-4,0),w+7,30,23,jamb)
}
function condenser(g,x,y){
  const body=group(g,x,y,0)
  solid(body,zinc,0,0,9,37,29,18)
  loop(body,0,0,18.3,37,29)
  cyl(body,steel,-4,0,18.3,11,1,20)
  for(let i=1;i<5;i++)ring(body,zinc,-4,0,19.2,2.4*i,.46,18)
  for(let j=-1;j<2;j++)solid(body,metal,12,7*j,18.3,7,.8,1)
  for(const i of [-11,11])solid(body,metal,i,-15,11,3,3,22)
  wire(body,zinc,[[17,-4,9],[25,-5,7],[26,-21,5],[25,-31,0]],1.9,true)
}
function awning(parent,x,y,w,d,fall,color){
  const g=group(parent,x,y,0)
  const pitch=Math.atan2(fall,d),span=Math.hypot(d,fall)
  const ridge=group(g)
  ridge.rotation.x=pitch
  solid(ridge,color,0,0,span/2,w,4,span)
  solid(g,color,0,-fall-5,d,w,11,3)
  for(let i=0;i<7;i++){
    const a=(i/6-.5)*w
    edge(ridge,[a,2.1,0],[a,2.1,span],.45)
    edge(g,[a,-fall,d+2],[a,-fall-10,d+2],.4)
  }
  for(const i of [-1,1]){
    const a=(w/2-2)*i
    beam(g,steel,[a,-fall-6,0],[a,-fall-6,d],1.15)
    beam(g,steel,[a,-fall-25,0],[a,-fall-6,d-4],1.1)
  }
  edge(g,[-w/2,-fall-10,d+1.5],[w/2,-fall-10,d+1.5],.9)
}
function lane(root){
  const asphalt=wash('#262330')
  // The left street ends at the unpainted edge of the study. The main
  // road, turning kerb and sidewalk extend behind the eye.
  const bed=new T.PlaneGeometry(1572,4850,42,132).rotateX(-PI/2)
  bed.translate(337,0,-958)
  root.add(new T.Mesh(bed,asphalt))
  const side=new T.PlaneGeometry(1520,1230,46,21).rotateX(-PI/2)
  side.translate(-1209,0,615)
  const p=side.attributes.position
  for(let i=0;i<p.count;i++){
    p.setZ(i,p.getZ(i)+Math.min(345,Math.max(0,(-449-p.getX(i))*2.36)))
  }
  root.add(new T.Mesh(side,asphalt))
  const alley=group(root,0,.22,-985)
  solid(alley,wash('#afa9b8'),0,0,0,428,.22,1090)
  for(const s of [-1,1])solid(alley,mauve,s*164,2,0,69,4,1111)
  const bend=new T.CatmullRomCurve3([[392,123],[291,249],[209,346],[162,405],[105,508],[83,641],[75,958]].map(([x,z])=>V(x,0,z)))
  const path=bend.getPoints(84)
  function course(material,start,end,level){
    const pts=[],idx=[]
    for(const p of path){
      const j=pts.length
      pts.push(p.clone().add(V(start,level,0)),p.clone().add(V(end,level,0)))
      if(j)idx.push(j-2,j-1,j,j,j-1,j+1)
    }
    surface(root,material,pts,idx)
  }
  course(sky,-23,-16,.42)
  course(navy,0,480,3)
  course(cool,0,5,3.4)
  const wall=path.flatMap(p=>[p,p.clone().setY(3)])
  surface(root,shade,wall,path.slice(1).flatMap((_,i)=>[2*i,2*i+1,2*i+2,2*i+2,2*i+1,2*i+3]))
  line(root,path.map(p=>p.clone().setY(3.35)),.47)
  const lid=group(root,-46,.16,448)
  for(const r of [19,21])ring(lid,ink('#18141e'),0,.1,0,r,.27,42).rotation.x=-PI/2
  for(let i=-3;i<=3;i++){
    const h=Math.sqrt(306-(i*5)**2)
    edge(lid,[-h,.2,5*i],[h,.2,5*i],.18)
  }
  const stud=round(root,litOrange,-151,.49,373,8,.78,14)
  stud.scale.set(1.94,1,.76)
}
function shopWindow(g,x,y,w,h,m){
  solid(g,m,x,y+h/2,2,w,h,4)
  for(let i=0;i<=5;i++)solid(g,steel,x-w/2+i*w/5,y+h/2,5.25,2,h,4)
  for(const k of [0,.38,.87,1])solid(g,steel,x,y+h*k,6,w+4,3,4)
  edge(g,[x+4,y+36,8],[x+4,y+52,8],1.2)
}
function apartment(root,x,z,w,d,h,m,side,rand){
  const b=group(root,x,0,z)
  solid(b,m,0,h/2,-d/2,w,h,d)
  solid(b,m,0,h,-d/2,w+5,6,d+7)
  solid(b,zinc,0,h+4,-d/2,w+8,2,d+10)
  const f=place(b,-side*w/2,0,-d/2,-side*PI/2)
  const n=Math.max(1,Math.round(d/126)),rows=Math.max(1,Math.floor(h/142))
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*d/n
    shopWindow(f,x,0,d/n-15,114,rand()<.5?shade:metal)
    for(let j=1;j<rows;j++){
      sash(f,x,61+142*j,d/n-44,67,3,rand()<.45?blueGlass:steel,m,j===1)
    }
    if(rand()<.45)condenser(f,x-23,149)
  }
  for(let k=0;k<2;k++){
    const x=(k?1:-1)*(d/2-6)
    wire(f,zinc,[[x,0,7],[x,110,7],[x,117,3],[x,h,3],[x,h,0]],2.4)
    for(let y=20;y<h;y+=86)solid(f,metal,x,y,4,8,2.5,9)
  }
  for(let j=1;j<rows;j++)sash(b,0,61+142*j,w*.53,65,3,metal,m)
  if(h>450){
    const cap=group(b,0,h,-d/2)
    solid(cap,m,0,23,0,84,46,75)
    round(cap,metal,0,76,0,1.6,68)
    for(let i=0;i<4;i++)solid(cap,steel,0,91+i*5,0,45-4*i,.86,.86)
  }
  return {b,f}
}
function district(root,rand){
  for(const side of [-1,1]){
    let z=-301
    for(let i=0;i<7;i++){
      const w=178+rand()*44,d=201+rand()*114
      // Leave room for the bakery and for the wider offices after
      // the turn. Both sides maintain a strip of clear pavement.
      const setback=[212,212,226,289,329,675,688][i]
      const x=side*(setback+w/2+rand()*22)
      const h=[314,273,358,306,472,352,542][i]+(side===1&&i===1?341:0)
      const {f,b}=apartment(root,x,z,w,d,h,i>=5?navy:side<0?pale:stone,side,rand)
      if(i<4)awning(f,0,173,d-13,65,48,[buff,muted,red,milk][(i+Number(side===1))%4])
      if(i===2){
        solid(f,metal,-64,177,26,6,6,53)
        solid(f,milk,-64,144,45,14,64,42)
        const board=place(f,-56,144,45,PI/2)
        for(let k=0;k<3;k++)character(board,k,0,20-20*k,0,14,night)
      }
      if(i>3)condenser(b,0,115)
      z-=d+12
    }
  }
  const sideStreet=apartment(root,667,-141,298,189,358,white,1,randomStream(712)).b
  shopWindow(sideStreet,-52,0,102,101,metal)
  awning(sideStreet,-51,149,122,41,28,mauve)
  for(const x of [-132,128])wire(sideStreet,zinc,[[x,0,4],[x,114,4],[x-5,125,4],[x-5,354,4]],1.8)
  // The lane turns past a white gable. Recessed shutters, a lantern,
  // menu board and a blade sign are built on the returning elevation.
  const bakery=place(root,-54,0,-1090,.12)
  const roof=new T.Shape()
  roof.moveTo(-134,0)
  roof.lineTo(134,0)
  roof.lineTo(134,339)
  roof.lineTo(-31,497)
  roof.lineTo(-134,384)
  roof.closePath()
  const shell=new T.ExtrudeGeometry(roof,{depth:289,bevelEnabled:false}).translate(0,0,-289)
  bakery.add(new T.Mesh(shell,pale))
  for(const z of [0,-288]){
    wire(bakery,metal,[[-139,381,z],[-31,499,z],[138,337,z]],5)
    line(bakery,[[-132,365,z+.5],[-31,484,z+.5],[131,329,z+.5]],1.15)
  }
  for(const [x,y,r] of [[-82,441,.83],[51,419,-.76]]){
    const run=group(bakery,x,y,-144)
    run.rotation.z=r
    solid(run,mauve,0,0,0,x<0?159:239,9,316)
    for(let j=0;j<8;j++)edge(run,[-79,4.8,-148+j*39],[79,4.8,-148+j*39],.8)
  }
  solid(bakery,white,0,57,3,223,114,6)
  shopWindow(group(bakery,0,0,7),-23,0,93,114,dust)
  sash(bakery,61,234,69,83,2,metal,dust)
  sash(bakery,-64,232,82,79,3,pale,zinc)
  awning(bakery,0,300,251,24,16,stone)
  awning(bakery,-34,172,214,62,41,red)
  solid(bakery,white,92,53,6,25,106,12)
  edge(bakery,[40,0,8],[41,108,8],.91)
  wire(bakery,metal,[[-113,0,12],[-114,119,12],[-118,143,6],[-118,289,6]],3.4)
  solid(bakery,zinc,-107,258,36,6,7,75)
  solid(bakery,milk,-109,206,53,39,95,13)
  for(let j=0;j<3;j++)character(bakery,j,-109,235-j*27,60,21,steel)
  for(const x of [86,119]){
    wire(bakery,zinc,[[x,0,6],[x,133,6],[x-5,147,4],[x-6,288,4]],2.5)
    for(let j=0;j<6;j++)solid(bakery,metal,x-4,33+j*45,5,9,2,7)
  }
  solid(bakery,metal,113,218,21,20,7,48)
  solid(bakery,milk,116,168,45,29,96,16)
  for(let i=0;i<4;i++)character(bakery,i,116,198-i*21,54,18,blueGlass)
  // Lit paper lantern and individual suspension rings under the red awning.
  solid(bakery,metal,-104,263,52,8,7,108)
  round(bakery,steel,-103,227,102,2,69)
  const lantern=new T.Mesh(new T.SphereGeometry(1,18,13),red)
  lantern.position.set(-103,211,102)
  lantern.scale.set(21,29,21)
  bakery.add(lantern)
  for(let j=-3;j<=3;j++)ring(bakery,j%2?rust:milk,-103,211+j*7,102,21*Math.sqrt(1-(j*7/29)**2),1.1,18).rotation.x=PI/2
  for(const k of [-1,1])round(bakery,steel,-103,211+29*k,102,8,4)
  for(let j=0;j<3;j++){
    const x=14+8*j
    line(bakery,[[x,307,1],[x+2,353,1],[x-6,366,1],[x-11,394,1]],.79,faint)
  }
  wire(bakery,zinc,[[33,0,6],[34,121,6],[41,155,7],[44,202,7]],2.3)
  condenser(bakery,29,321)
  const placard=group(bakery,58,0,69)
  for(const k of [-1,1]){
    const leg=group(placard,0,29,9*k)
    leg.rotation.x=-.29*k
    solid(leg,wood,0,0,0,39,58,5)
    loop(leg,0,2,3,32,44,.97)
    for(let j=0;j<5;j++)edge(leg,[-12,j*6-11,3],[11,j*6-10,3],.84)
  }
  // A staggered row of blue offices finishes the bend.

  for(const [i,x] of [-213,31,275,519].entries()){
    const h=[570,605,1330,873][i]
    const b=group(root,x,0,-1802-i*103)
    solid(b,i===2?sky:navy,0,h/2,-175,234,h,350)
    solid(b,navy,0,Math.min(h,730)/2,0,235,Math.min(730,h),4)
    for(let y=103;y<h-79;y+=101){
      for(const a of [-47,48])sash(group(b,0,0,3),a,y,65,37,2,shade,y>679?cool:navy)
    }
    solid(b,cool,-6,h+56,-105,197,112,196)
    solid(b,shade,22,h+147,-105,3,82,3)
    for(let j=0;j<4;j++)solid(b,metal,0,h+132+j*11,-105,56,2,2)
    shopWindow(group(b,0,0,4),0,0,176,126,shade)
    awning(b,-3,173,218,78,39,i===1?bottle:shade)
    for(let y=232;y<Math.min(712,h);y+=108){
      solid(b,shade,0,y,13,197,12,27)
      edge(b,[-99,y,27],[99,y,27],1.44)
      for(let j=0;j<4;j++)solid(b,blueGlass,-66+44*j,y-27,12,4,47,5)
    }
    const side=place(b,-117,0,-175,-PI/2)
    for(let y=110;y<h-35;y+=117)sash(side,0,y,263,46,8,shade,cool)
  }
}

function bicycle(parent,x,z,angle,frame){
  const g=place(parent,x,0,z,angle)
  // Forks straddle both rims. The front wheel can steer independently.
  for(const side of [-1,1]){
    const w=group(g,side*27,17.5,0)
    if(side===1)w.rotation.y=.17
    ring(w,steel,0,0,0,16.4,1.06,28)
    ring(w,zinc,0,0,0,15.2,.65,28)
    for(let i=0;i<10;i++){
      const a=i*PI*.2
      edge(w,[0,0,i%2?1:-1],[15*cos(a),15*sin(a),0],.22,faint)
    }
    cyl(w,metal,0,0,0,1.3,8,10)
    const guard=Array.from({length:11},(_,i)=>[18*cos(.1+i*.27),18*sin(.1+i*.27),0])
    wire(w,metal,guard,.82)
    for(const t of [-1,1]){
      beam(g,frame,[side*27,17,3*t],[side===1?19:-5,42,0],.94)
      if(side<0)beam(g,frame,[-27,17,3*t],[-1,14,2*t],.77)
    }
  }
  for(const [p,q] of [[[-2,14,0],[-7,47,0]],[[-5,38,0],[18,42,0]],[[-2,14,0],[20,35,0]],[[16,51,0],[20,33,0]]]){
    beam(g,frame,p,q,1.45)
  }
  ring(g,metal,-2,14,3,5.6,.82,18)
  wire(g,steel,[[-27,18,3],[-2,20,3],[1,14,3],[-3,9,3],[-27,16,3]],.5)
  for(const s of [-1,1]){
    beam(g,zinc,[-2,14,3*s],[-2+4*s,14-6*s,s*4],.71)
    solid(g,steel,-2+4*s,14-6*s,s*5,3,1,4)
  }
  solid(g,steel,-9,48,0,12,3,7)
  wire(g,steel,[[9,51,-13],[18,51,-9],[17,50,0],[18,51,9],[9,51,13]],1.1,true)
  wire(g,pen,[[11,51,10],[25,45,7],[22,39,2],[21,30,0]],.44,true)
  solid(g,frame,27,38,0,14,1.5,16)
  for(const dir of [-1,1]){
    beam(g,zinc,[27,38,8*dir],[27,17,4*dir],.65)
    for(let i=0;i<6;i++)edge(g,[20+i*2.6,38,8*dir],[19+i*3,48,9*dir],.44)
  }
  line(g,[[19,48,9],[34,48,9],[34,48,-9],[19,48,-9],[19,48,9]],.78)
}
function dispenser(parent,x,z,yaw=0,redCase=false){
  const g=place(parent,x,0,z,yaw)
  const m=redCase?red:white
  solid(g,m,0,54,0,51,106,36)
  solid(g,steel,0,3,0,48,6,33)
  loop(g,0,54,18.4,50,104)
  solid(g,milk,0,78,19,46,48,3)
  for(let i=0;i<3;i++){
    solid(g,metal,0,59+i*14,21.2,44,1.6,3)
    for(let j=0;j<6;j++){
      const x=-17+6.8*j,y=65+14*i
      round(g,[milk,brick,blue,peach,buff,stone][(i*3+j)%6],x,y,21,2.4,9,7)
      solid(g,zinc,x,y+4.7,21,3.7,1,3.8)
      edge(g,[x-2,y-2,23.5],[x+1,y-1,23.5],.4)
    }
  }
  for(const x of [-12,11])loop(g,x,44,18.6,16,14,.6)
  solid(g,metal,-11,44,19,13,4,1)
  cyl(g,steel,11,44,19,5,1.8,12)
  ring(g,zinc,11,44,20,3.5,.58,14)
  solid(g,steel,-3,18,19.5,31,9,4)
  edge(g,[-16,19,22],[10,19,22],.64,whiteInk)
  for(let i=0;i<5;i++)solid(g,dust,24,11+i*3,0,3,1.3,29)
}
function westCorner(root,rand){
  const b=group(root,-339,0,0)
  const profile=new T.Shape()
  profile.moveTo(-116,0)
  profile.lineTo(116,0)
  profile.lineTo(116,365)
  profile.lineTo(46,391)
  profile.lineTo(-116,323)
  profile.closePath()
  const g=new T.ExtrudeGeometry(profile,{depth:284,bevelEnabled:false}).translate(0,0,-284)
  b.add(new T.Mesh(g,stone))
  for(const z of [0,-284]){
    wire(b,zinc,[[-118,323,z],[46,391,z],[118,365,z]],3.3)
    line(b,[[-117,318,z+.3],[46,386,z+.3],[117,359,z+.3]],.75)
  }
  for(const [x,y,theta,w] of [[-35,357,.396,180],[81,378,-.356,77]]){
    const r=group(b,x,y,-142)
    r.rotation.z=theta
    solid(r,dust,0,0,0,w,6,302)
    for(let i=0;i<9;i++)edge(r,[-w/2,3.1,-140+i*34],[w/2,3.1,-140+i*34])
    for(let i=-1;i<=1;i++){
      solid(r,metal,i*w*.43,-8,145,4,11,7)
      cyl(r,steel,i*w*.43,-11,149,1.9,2,8)
    }
  }
  // Electric meter, panel cover, surface-mounted conduit and render joints.
  solid(b,dust,-43,109,7,32,46,14)
  solid(b,steel,-43,133,10,39,4,23)
  loop(b,-43,109,14.9,25,37)
  for(let j=0;j<5;j++)edge(b,[-50,113+j*3,15],[-37,113+j*3,15],.46)
  solid(b,metal,-38,101,15,4,6,2)
  wire(b,zinc,[[-117,164,2],[-14,164,2],[-11,160,2],[-11,1,2]],1.48)
  line(b,[[-116,162,2],[-14,162,2],[-13,1,2]],.53)
  for(const x of [-16,82])edge(b,[x,0,.22],[x,x<0?357:372,.22],.39,faint)
  line(b,[[114,87,.3],[65,87,.3],[65,84,.3],[56,84,.3],[56,0,.3]],.51)
  loop(b,36,57,.3,13,28,.45)
  edge(b,[30,46,.45],[42,46,.45],.65,ink('#bc7f85'))
  for(let i=0;i<52;i++){
    const x=rand()*227-113,y=5+rand()*307
    line(b,[[x,y,.31],[x+rand()*3,y-rand()*5,.31],[x+1,y-7,.31]],.28+rand()*.34,faint)
  }
  const side=place(b,116,0,-142,PI/2)
  for(const x of [-71,67]){
    sash(side,x,241,93,72,3,blueGlass,zinc,true)
    awning(side,x,292,107,22,11,steel)
  }
  condenser(side,-2,198)
  shopWindow(side,-12,0,116,111,metal)
  sash(side,-114,105,35,48,1,graphite,metal)
  solid(side,zinc,-98,135,11,53,4,22)
  solid(side,metal,-38,116,8,15,12,16)
  cyl(side,steel,-38,116,17,4,4,10)
  wire(side,zinc,[[-136,0,3],[-136,286,3],[-144,297,2],[-144,365,2]],2.21)
  edge(side,[-142,322,.4],[142,322,.4])
  for(let j=0;j<13;j++)solid(side,dust,120,69+j*3,1.2,30,1.3,2)
  // Painted steel braces carry the red billboard and goose-neck lamps.
  const sign=group(b,22,492,-16)
  for(const x of [-85,59]){
    solid(sign,buff,x,-83,0,8,174,8)
    solid(sign,metal,x,-129,-60,8,6,138)
    beam(sign,metal,[x,-150,-127],[x,18,-9],4)
    beam(sign,zinc,[x,-39,6],[x+18,-132,-28],1.8)
    wire(sign,steel,[[x,72,0],[x,121,0],[x,126,25],[x,121,29]],2.2)
    round(sign,metal,x,118,29,3,11,12,8)
    round(sign,gold,x,112,29,6.6,1.8)
  }
  solid(sign,zinc,0,0,0,220,164,26)
  solid(sign,pale,0,0,14,214,158,3)
  loop(sign,0,0,16,212,157,.92)
  for(const x of [-101,101])for(const y of [-73,73])cyl(sign,steel,x,y,16,2,2,8)
  const strokes=[
    [[-96,-44],[-80,10],[-60,24],[-38,29]], [[-74,-38],[-45,11],[-43,-31],[-7,0],[22,9]],
    [[-27,-42],[19,-15],[50,15],[38,-34],[78,13],[68,-42]], [[-93,-47],[78,-47]]
  ]
  for(let j=0;j<strokes.length;j++)wire(sign,red,strokes[j].map(([x,y])=>[x,y,17]),j===3?3.1:7)
  cyl(sign,red,-22,38,17,8,3.7,14)
  text(sign,'HIRO DENTO       K.K.  SHOTEN',0,-64,16.3,6,pen)
  for(let i=0;i<5;i++)edge(sign,[35+i*11,55,16],[39+i*11,56,16],.73)
  for(const x of [-384,-313]){
    solid(root,rust,x,1.5,22,18,3,18)
    round(root,red,x,21,22,1.3,37,13,8)
  }
  bicycle(root,-202,29,.25,zinc)
  bicycle(root,-176,-125,1.14,brick)
  dispenser(root,-167,-211,.44,true)
}
function gate(root){
  const g=group(root,0,343,-261)
  for(const x of [-215,215]){
    solid(g,metal,x,-171,0,14,344,15)
    solid(g,zinc,x,-318,0,18,36,18)
    beam(g,steel,[x,-85,0],[x*.81,-38,0],4)
  }
  solid(g,green,0,0,0,444,89,42)
  solid(g,steel,0,-44,0,445,5,44)
  solid(g,mint,0,44,0,445,3,44)
  loop(g,0,0,21.5,443,87,.74)
  for(let i=0;i<4;i++){
    for(const side of [-1,1]){
      const f=place(g,0,0,side*21,side<0?PI:0)
      character(f,i,-85+i*57,0,3.4,52,cream,true)
    }
    const x=i*73-109
    solid(g,steel,x,-48,5,11,8,15)
    round(g,gold,x,-53,5,4.3,2)
  }
  for(const x of [-159,-111,88,138,195]){
    edge(g,[x,42,21.6],[x+1,19,21.6],.51,faint)
    edge(g,[x,-44,21.6],[x-1,-32,21.6],.47)
  }
}
function curtain(parent,x,y,z,wind){
  solid(parent,steel,x,y,z,114,2.7,3)
  for(let i=0;i<4;i++){
    const pivotX=x-40+i*27
    const cloth=pivot(parent,pivotX,y,z)
    const drop=43+4*sin(2.8*i)
    const pleat=u=>2.7*sin(2*PI*u/25+i)
    const points=[],index=[]
    for(let j=0;j<=4;j++)for(let k=0;k<=12;k++){
      const n=points.length,a=k/12-.5
      const u=a*25
      points.push(V(u,-j*drop*.25+.52*sin(i*5+k*1.1)*j,pleat(u)))
      if(k&&j)index.push(n-14,n-13,n,n-14,n,n-1)
    }
    surface(cloth,milk,points,index)
    line(cloth,points.slice(-13),.64)
    for(let k=0;k<3;k++){
      const u=k*7-10
      line(cloth,[[u,-2,pleat(u)+.4],[u,-6,pleat(u)+.34],[u+.6,-10-k,pleat(u)+.3]],.44,faint)
      edge(cloth,[u-3,-2,pleat(u-3)+.3],[u+2,-2,pleat(u+2)+.3],.48)
    }
    for(const a of [-1,1]){
      line(cloth,[points[6+a*6],points[58+a*6]],.46)
      ring(cloth,zinc,a*8,0,0,2.4,.52,9).rotation.y=PI*.5
    }
    const chars=[
      [[[-8,-10],[2,-13],[-4,-22],[5,-20]],[[-1,-7],[-4,-17]]],
      [[[-9,-14],[8,-11]],[[4,-7],[1,-18],[5,-18],[1,-22],[-5,-20],[-3,-17],[2,-16],[3,-23],[-3,-28]]],
      [[[-6,-16],[6,-13],[2,-18],[-4,-24],[1,-25],[7,-23]],[[-2,-12],[-1,-16],[5,-22],[8,-26]]],
      [[[-7,-9],[2,-10],[6,-13],[-6,-17],[2,-18],[5,-22],[2,-26],[-4,-30]],[[0,-6],[0,-17]],[[6,-5],[9,-9]]]
    ]
    for(const a of chars[i])line(cloth,a.map(([x,y])=>[x,y,pleat(x)+.51]),.96,pen,true)
    wind.push(t=>{
      cloth.rotation.x=-.14+.13*sin(2.26*t-i*.52)+.09*sin(4.04*t+i*.64)
      cloth.rotation.z=.038*cos(t*3.24+i)
    })
  }
}
function eastCorner(root,wind){
  const b=group(root,366,0,-87)
  solid(b,white,0,234,-105,222,468,210)
  solid(b,metal,0,470,-105,235,7,220)
  solid(b,zinc,0,475,-105,236,5,221)
  solid(b,stone,17,541,-118,160,131,156)
  solid(b,metal,12,615,-63,62,20,33)
  round(b,zinc,46,631,-69,1.5,57)
  for(let i=0;i<4;i++)solid(b,steel,46,647+i*4,-69,39-4*i,1,1)
  for(const z of [-63,-115,-165]){
    beam(b,steel,[-79,476,z],[-40,666,z],1.34)
    beam(b,steel,[1,606,z],[-40,666,z],1.27)
  }
  const side=place(b,-111,0,-105,-PI*.5)
  for(const x of [-48,47]){
    sash(side,x,327,72,100,3,wood,metal,true)
    shopWindow(side,x,0,87,115,steel)
  }
  awning(side,0,188,212,66,64,muted)
  solid(side,dust,0,412,11,214,43,22)
  solid(side,metal,0,433,15,215,6,32)
  for(let i=0;i<4;i++)edge(side,[-93,396+i*10,22.2],[99,396+i*10,22.2],.48)
  sash(b,-61,357,49,57,3,wood,zinc)
  sash(b,76,310,70,86,2,litOrange,zinc,true)
  awning(b,76,374,73,23,14,dust)
  for(const x of [-8,109]){
    wire(b,zinc,[[x,0,3],[x,184,3],[x-3,199,6],[x-4,447,5],[x,477,1]],2.8)
    for(let k=0;k<7;k++)solid(b,metal,x-2,56+k*61,5,9,2,8)
  }
  line(b,[[-111,278,1],[-72,278,1],[-68,301,1],[-44,309,1],[-42,326,1],[-20,326,1],[-11,279,1],[-17,221,1]],.71)
  line(b,[[-34,224,1],[43,224,1],[45,227,1],[73,227,1],[74,233,1],[88,231,1]],.53)
  solid(b,orange,-9,84,1,189,168,2)
  shopWindow(group(b,0,0,3),-32,0,128,146,orange)
  shopWindow(group(b,0,0,11),-61,0,40,99,graphite)
  for(let i=0;i<7;i++)solid(b,peach,-17,6+17*i,14,29,15,4)
  for(let i=0;i<6;i++)solid(b,orange,66,8+16*i,13,26,14,10)
  for(let i=0;i<6;i++)edge(b,[-36,9+19*i,18],[-2,9+19*i,18],.87)
  awning(b,-1,208,234,58,43,white)
  // Plaster losses collect at window returns, roof brackets and corners.
  // Every fissure follows the face of the masonry behind the eaves.
  for(const path of [
    [[-47,324],[-57,318],[-63,300],[-69,295],[-70,267],[-85,261],[-87,240],[-84,228],[-96,224],[-102,206]],
    [[-9,437],[-22,418],[-21,386],[-29,369],[-24,357],[-27,310],[-22,307],[-22,286],[-18,282],[-20,273],[-16,252],[-24,231],[-22,203]],
    [[54,461],[48,441],[50,424],[41,405],[44,393],[41,369],[39,348],[44,339],[34,318],[39,315],[35,308],[29,309],[30,283],[12,263],[9,240],[17,230],[31,228],[37,223]],
    [[-115,201],[-87,207],[-45,205],[-21,205],[34,208],[66,207],[91,206],[97,195],[106,197]],
    [[83,230],[90,232],[101,230],[105,234],[110,227],[111,214]],
    [[-97,454],[-85,454],[-74,452],[-48,455],[-21,452],[-15,448],[-9,448]],
    [[-95,354],[-102,343],[-99,331],[-107,328],[-110,307]]
  ])line(b,path.map(([x,y])=>[x,y,.38]),.58,faint)
  for(let i=0;i<5;i++){
    const a=-81+i*9
    edge(b,[a,329,3.6],[a+1,382,3.6],.69)
    solid(b,zinc,43+i*13,262,13,1.4,5,21)
  }
  wire(b,metal,[[-111,470,5],[-64,470,5],[-44,469,5],[-27,469,5],[46,470,5],[113,470,5]],2.1)
  for(let i=0;i<14;i++){
    const x=-111+i*16.9
    solid(b,dust,x,469,5,2,8,9)
    edge(b,[x,471,9.8],[x+1,475,9.8],.66)
  }
  wire(b,zinc,[[63,380,19],[89,315,23],[92,287,21],[90,226,18],[104,197,17]],1.9)
  wire(b,pen,[[45,268,21],[59,256,24],[88,257,26],[104,213,35],[99,198,41]],.86,true)
  cyl(b,steel,99,213,34,6.66,7,16)
  ring(b,milk,99,213,38,5,.88,16)
  beam(b,metal,[99,211,0],[99,213,35],2.1)
  for(let i=0;i<12;i++){
    const x=-115+i*20.5
    edge(b,[x,206,6],[x-1,197,19],.45,faint)
    edge(b,[x+1,180,42],[x,165,58],.53)
    edge(b,[x,157,60],[x+.8,142,60],.64)
    if(i%2===0)solid(b,wood,x,147,59,4,8,6)
  }
  edge(b,[-116,165,60],[114,165,60],.91)
  edge(b,[-116,155,60],[114,155,60],.8)
  edge(b,[-102,143,61],[106,143,61],.65)
  edge(b,[-102,176,44],[-103,160,61],.72)

  solid(b,orange,-3,150,31,214,11,57)
  const clothSign=group(b,-80,0,19)
  solid(clothSign,milk,0,58,0,17,111,2.5)
  loop(clothSign,0,58,1.7,16,110,.46)
  for(let i=0;i<4;i++)character(clothSign,i,0,95-i*20,2,12,steel)
  for(let i=0;i<6;i++)solid(b,wood,-103+i*39,143,30,4,4,55)
  for(const x of [-92,-18])beam(b,wood,[x,144,0],[x,144,65],2.1)
  curtain(b,-55,143,65,wind)
  dispenser(b,26,31)
  dispenser(b,-122,7,-.25)
  condenser(b,56,126)
  for(let i=0;i<4;i++){
    const crate=place(b,75+i,9+18*i,31,i*.076)
    solid(crate,i>2?brick:rust,0,0,0,42,17,32)
    for(const j of [-6,6])solid(crate,brick,0,j,16,43,2,2)
    loop(crate,0,0,16.4,41,16,.82)
    solid(crate,steel,0,2,16,17,4,2)
    edge(crate,[-13,-3,16.8],[11,-4,16.8],.65)
    for(let j=0;j<3;j++){
      const q=-12+j*12
      solid(crate,brick,q,-1,16,1.6,14,2)
      loop(crate,q,-2,17.2,8,5,.34)
    }
    for(const x of [-18,19])edge(crate,[x,-8,17],[x,8,17],.6)
    if(i===3){
      for(let k=0;k<6;k++){
        const j=k%3
        const x=j*12-12,z=k>2?-5:5
        round(crate,bottle,x,10,z,4.5,8,8)
        round(crate,bottle,x,15,z,2.1,8,8)
        round(crate,zinc,x,19,z,2.8,1.6,8)
      }
    }
  }
  solid(b,milk,91,109,6,25,65,3)
  loop(b,91,109,8.1,25,65,.42,faint)
  wire(b,wood,[[112,1,42],[110,26,43],[94,44,21],[94,56,1]],4.1)
  for(const y of [28,49,63])edge(b,[6,y,49.7],[19,y+.9,49.7],.51)
  for(let j=0;j<4;j++){
    line(b,[[52+j*4,10,19],[53+j*4,17,19],[56+j*4,23,18]],.65)
    edge(b,[-42+j*4,24,21],[-42+j*4,43,21],.54)
    edge(b,[-25,27+j*17,17],[-7,28+j*17,17],.53)
  }
  const sideStand=place(b,-142,0,-115,-.7)
  round(sideStand,zinc,0,26,0,1.9,52)
  cyl(sideStand,pale,0,55,0,12,5,11)
  line(sideStand,[[-7,54,3],[5,60,3],[7,56,3],[1,54,3],[5,49,3]],.71)
  for(let j=0;j<3;j++)solid(sideStand,j%2?wood:buff,-19-j*14,12,2,14,24,25)

  for(let i=0;i<6;i++)edge(b,[82,88+i*8,8],[98+sin(i)*2,88+i*8,8],.39)
}

function cornerInShade(root){
  const w=place(root,243,0,356,-PI*.5-.175)
  solid(w,navy,132,233,-97,264,460,194)
  solid(w,cool,132,12,1,266,19,4)
  solid(w,shade,132,463,-96,270,7,209)
  solid(w,navy,132,457,10,266,14,19)
  edge(w,[0,22,3.3],[264,22,3.3],.64)
  for(const x of [0,96,161,229]){
    edge(w,[x,24,1],[x,451,1],.57)
    line(w,[[x,32,.8],[x+3,37,.8],[x-1,51,.8],[x+2,61,.8],[x-3,65,.8]],.46,faint)
  }
  wire(w,cool,[[1,139,1],[23,139,1],[28,145,1],[264,145,1]],1.73)
  wire(w,shade,[[10,3,4],[10,148,4],[8,183,5],[8,450,5]],2.25)
  for(let y=44;y<445;y+=57)solid(w,cool,8,y,2,7,2,7)
  solid(w,shade,43,99,3,29,39,6)
  solid(w,navy,43,110,11,33,18,17)
  loop(w,43,110,19.7,33,17,.51)
  solid(w,shade,43,101,14,34,3,22)
  for(let i=0;i<6;i++)edge(w,[30,103+i*2,20],[56,103+i*2,20],.5)
  solid(w,shade,87,188,1,37,44,2)
  for(let j=0;j<5;j++)solid(w,navy,87,173+7*j,3,35,6,5)
  solid(w,navy,166,159,13,77,20,26)
  solid(w,shade,164,134,3,72,31,6)
  solid(w,shade,97,231,1,119,61,3)
  for(let i=0;i<4;i++){
    const x=55+27*i
    solid(w,i<2?night:litOrange,x,232,3.5,24,52,3)
    loop(w,x,232,5.2,24,52,1.2)
    wire(w,steel,[[x-12,258,4],[x-12,230,11],[x-12,207,12],[x-8,202,12],[x+12,202,12],[x+12,258,6]],1.7,true)
  }
  solid(w,shade,96,264,8,122,5,18)
  for(let y=219;y<322;y+=97)solid(w,steel,19,y,16,4,4,32)
  const sign=place(w,19,264,23,PI/2)
  solid(sign,cool,0,0,0,55,125,9)
  solid(sign,navy,0,0,5,49,119,2.5)
  solid(sign,night,0,45,6.7,38,15,2)
  loop(sign,0,0,6.5,49,119,.77)
  for(let i=0;i<3;i++)character(sign,[2,0,3][i],0,16-i*28,7.7,23,ink('#141121'))
  wire(sign,steel,[[19,-56,3],[22,-72,1],[16,-82,1],[24,-92,1],[14,-84,-8]],1.12,true)
  const end=place(w,0,0,-97,-PI/2)
  for(const y of [114,268,385])sash(end,0,y,128,63,4,shade,cool)
  solid(end,shade,0,164,13,196,7,28)
  for(let i=0;i<7;i++)solid(end,navy,i*29-88,134,4,2,51,8)
  const back=place(w,264,0,-97,PI*.5)
  for(const y of [90,241,371]){
    sash(back,0,y,126,54,4,shade,navy)
    awning(back,0,y+42,135,16,9,navy)
    condenser(back,59,y-52)
    edge(back,[-97,y-68,.5],[91,y-68,.5],.56)
  }
  wire(back,cool,[[83,0,3],[83,201,3],[91,217,4],[91,456,4]],3.1)
  for(let j=0;j<6;j++)solid(back,shade,91,j*68+55,3,10,4,11)
  // Vent flap, cable ties and cover plate sit flush to the plaster.
  for(let j=0;j<5;j++)edge(w,[70,171+j*7,5.7],[105,171+j*7,5.7],.75)
  for(let j=0;j<7;j++){
    const x=24+j*33
    solid(w,shade,x,x<28?139:145,1.8,3,5,5)
  }
  line(w,[[16,73,.6],[21,59,.6],[25,48,.6],[24,41,.6],[30,24,.6],[42,23,.6]],.61)
  line(w,[[79,23,.6],[82,30,.6],[89,36,.6],[92,26,.6],[99,29,.6],[106,23,.6]],.67)
  line(w,[[92,251,14],[94,225,11],[102,209,6],[107,205,3]],.65)
  wire(w,steel,[[32,181,1],[28,197,5],[33,201,7],[35,196,7],[28,186,5],[42,181,2],[46,176,0]],1.3,true)
  // Flakes at the damp foot of the rendered wall.
  for(const [x,y,steps] of [[25,26,15],[66,23,9],[112,21,13],[34,131,5],[129,215,11],[8,279,6]]){
    const run=[]
    for(let j=0;j<steps;j++)run.push([x+j*2+.88*sin(j*3.6),y+2.1*sin(.93*j)+5.5*cos(1.82*j),1])
    line(w,run,.5,blueInk)
  }
  for(const x of [130,175,220]){
    edge(w,[x,150,.8],[x,430,.8],.64)
    loop(w,x,333,.5,26,47,.46)
    for(let j=0;j<6;j++)edge(w,[x-11,316+6*j,.6],[x+11,316+6*j,.6],.5)
  }
}
function traffic(parent,x,y,z,yaw,kind,wind){
  const body=place(parent,x,y,z,yaw)
  const upright=kind!=='gate'
  if(kind==='west')body.rotation.z=.64
  if(kind==='east')body.rotation.z=-.28
  body.rotation.x=kind==='west'?.18:kind==='east'?.12:.02
  const pitch=27
  const r=11
  solid(body,kind==='east'?navy:zinc,0,0,0,upright?30:83,upright?83:30,12)
  solid(body,metal,0,0,-8,upright?21:76,upright?76:21,6)
  const order=kind==='west'?[2,1,0]:[1,2,0]
  for(let i=0;i<3;i++){
    const housing=group(body,upright?0:pitch*(i-1),upright?pitch*(i-1):0,7)
    cyl(housing,steel,0,0,1,r+1,5,22)
    cyl(housing,graphite,0,0,4,r,3,22)
    ring(housing,metal,0,0,5,r,1.08,20)
    const lens=cyl(housing,[litRed,litGreen,gold][order[i]],0,0,5.8,r-1,1,20)
    lens.userData.animated=true
    wind.push(t=>{
      const p=t%17
      const active=kind==='east'?(p<8?1:p<9?2:0):p<1||p>=16?2:p<9?0:1
      lens.visible=active===order[i]||(kind==='gate'&&p<1&&order[i]===0)
    })
    const visor=new T.Mesh(new T.CylinderGeometry(r+.5,r+1,16,18,1,true,-PI*.54,PI*1.08).rotateX(-PI*.5),kind==='east'?shade:graphite)
    visor.position.z=12
    housing.add(visor)
    const rim=[]
    for(let j=0;j<=16;j++){
      const a=PI*1.08*j/16-.04*PI
      rim.push([(r+.5)*cos(a),(r+.5)*sin(a),20])
    }
    line(housing,rim,.61)
  }
}
function utility(root,wind){
  const pole=group(root,-169,0,-61)
  round(pole,zinc,0,349,0,7.6,698,16,10.8)
  for(const y of [38,113,132,193,252,307,339,389,450,458,501,534,592,612,659,673,691]){
    round(pole,metal,0,y,0,10.3,3)
    ring(pole,steel,0,y+1.7,0,10.4,.47,18).rotation.x=PI*.5
    solid(pole,steel,10,y,3,5,3,4)
  }
  // Galvanized crossarms, transformer tank, radiator fins and cutouts.
  for(const y of [650,681]){
    solid(pole,zinc,0,y,8,105,6,7)
    beam(pole,metal,[0,y-48,0],[37,y,8],1.8)
    beam(pole,metal,[0,y-48,0],[-37,y,8],1.8)
    for(const x of [-44,-31,30,44]){
      solid(pole,metal,x,y+9,8,3,16,3)
      for(let j=0;j<3;j++)round(pole,milk,x,y+7+j*4,8,4.5,2.6,9)
    }
  }
  for(const [x,y,r,h] of [[31,570,17,58],[-27,597,10,41]]){
    solid(pole,metal,x/2,y-15,0,Math.abs(x),6,11)
    round(pole,metal,x,y,0,r,h,18)
    for(const j of [-1,1]){
      round(pole,zinc,x,y+j*h/2,0,r+2,4,18)
      ring(pole,pen,x,y+j*h/2,0,r+1.9,.61,20).rotation.x=PI*.5
    }
    for(let i=0;i<18;i++){
      const a=i*PI/9
      beam(pole,steel,[x+r*cos(a),y-h*.4,r*sin(a)],[x+r*cos(a),y+h*.4,r*sin(a)],.87,5)
    }
    for(let j=-1;j<=1;j+=2){
      const u=x+j*7
      round(pole,zinc,u,y+h*.5+8,0,2.6,16)
      for(let k=0;k<3;k++)round(pole,steel,u,y+h*.5+6+k*3,0,4.7,1.6)
      wire(pole,pen,[[u,y+h*.5+16,0],[u+j*10,635,15],[Math.sign(x)*38,661,23],[Math.sign(x)*44,696,8]],.93,true)
    }
  }
  for(const y of [241,405,456,536,613]){
    solid(pole,metal,0,y,-8,44,5,6)
    for(let k=0;k<4;k++){
      const y0=y+k*2.8
      wire(pole,pen,[[-17,y,-8],[-22,y0,10],[2,y0+2,18],[18,y0-2,9],[20,y,-8]],.92,true)
    }
  }
  wire(pole,steel,[[0,343,0],[15,360,2],[66,360,5],[66,333,9]],3)
  traffic(pole,66,335,14,-.15,'gate',wind)
  cyl(pole,red,0,190,12,15,3,22)
  cyl(pole,blue,0,190,14,11,2,22)
  beam(pole,red,[-8,199,16],[8,181,16],2.1)
  solid(pole,milk,0,160,11,14,27,3)
  character(pole,1,0,164,13,9,night)
  character(pole,2,0,154,13,10,red)
  const lamp=group(root,-247,0,68)
  round(lamp,zinc,0,214,0,4.7,428,13,6.7)
  for(let j=0;j<10;j++){
    const y=72+39*j
    round(lamp,metal,0,y,0,6.5,3.6)
    solid(lamp,steel,-7,y,0,8,2.4,4)
  }
  solid(lamp,zinc,-21,240,0,43,4,4)
  solid(lamp,zinc,-21,181,0,43,4,4)
  solid(lamp,white,-24,210,0,23,49,5)
  for(let j=0;j<3;j++)character(lamp,j,-23,225-14*j,3.6,11,blueGlass)
  solid(lamp,steel,-44,211,0,17,46,14)
  for(const j of [-1,1]){
    solid(lamp,j>0?litRed:night,-44,211+10*j,7,11,14,2)
    solid(lamp,shade,-44,220+10*j,12,16,3,14)
  }
  wire(lamp,steel,[[-43,231,0],[-43,241,0],[-5,294,0],[0,294,0]],1.2)
  solid(lamp,buff,0,97,7,9,25,3)
  solid(lamp,metal,0,118,6,10,10,5)
  solid(lamp,zinc,60,310,0,120,4,6)
  beam(lamp,steel,[0,387,0],[119,311,0],1.39)
  const pointer=group(lamp,96,313,4)
  solid(pointer,white,0,0,0,65,33,7)
  loop(pointer,0,0,4,59,28,.71)
  for(let i=0;i<4;i++)character(pointer,i,-20+13*i,5,4,11,navy)
  text(pointer,'MINAMI',0,-7,4,6,blueInk)
  for(const y of [371,386,401]){
    ring(lamp,steel,0,y,0,6,1.06).rotation.x=PI*.5
    wire(lamp,pen,[[0,y,0],[-11,y-6,-8],[-3,y-19,8],[8,y-8,8],[1,y-2,0]],1.2,true)
  }
  // Traffic masts on opposing sidewalks. Aluminium hoods shade the
  // lenses, which are recessed into the individual signal housings.
  const far=group(root,-585,0,365)
  round(far,metal,0,323,0,6.7,646)
  beam(far,zinc,[0,646,0],[327,328,0],7.3)
  beam(far,steel,[0,572,0],[280,374,0],2.9)
  solid(far,steel,327,338,0,19,24,29)
  traffic(far,327,347,17,.965,'west',wind)
  const east=group(root,232,0,349)
  round(east,metal,0,157,0,4.6,314)
  beam(east,navy,[0,280,0],[-38,280,0],4.5)
  traffic(east,-37,280,13,-1.01,'east',wind)
  // Finish both signal brackets with the hinges, conduit and stays.
  for(const [mast,x,y] of [[far,327,335],[east,-37,280],[pole,66,335]]){
    beam(mast,metal,[x,y,0],[x,y,13],4.7)
    for(const k of [-1,1])cyl(mast,steel,x+k*4,y,6,1.42,6,9)
    wire(mast,steel,[[x,y,-2],[x+8,y-6,-4],[x-1,y-13,-5],[x-9,y-5,2],[x,y,4]],1.31,true)
  }
  for(const y of [112,180,262]){
    round(east,shade,0,y,0,5.7,3.7)
    beam(east,steel,[0,y,0],[8,y,38],1.22)
  }
  beam(far,metal,[193,457,0],[212,460,-16],2.8)
  beam(far,metal,[212,460,-16],[237,416,0],2.8)
  wire(far,steel,[[256,391,0],[266,379,17],[278,388,18],[275,400,0]],1.47,true)
  for(let j=0;j<3;j++)round(far,zinc,0,225+j*13,0,8.9,6)
  round(far,metal,0,27,0,12,54)
  solid(far,steel,0,61,8,23,43,12)
  for(let j=0;j<5;j++)edge(far,[-8,62+3*j,14.3],[8,62+3*j,14.3])
  // The endpoints of each span are mechanical joints. Rotate about
  // their chord so only the slack in the middle swings in the breeze.
  function cable(a,b,sag,r,phase){
    const A=V(...a),B=V(...b)
    const axis=B.sub(A),joint=pivot(root,...A),p=[]
    for(let j=0;j<14;j++){
      const t=j/13
      const v=axis.clone().multiplyScalar(t)
      v.y-=4*sag*t*(1-t)
      p.push(v)
    }
    wire(joint,pen,p,r)
    axis.normalize()
    wind.push(t=>joint.quaternion.setFromAxisAngle(axis,.019*sin(t*1.83+phase)+.013*cos(t*3.2-phase)))
  }
  for(let j=0;j<4;j++){
    const x=[-213,-200,-139,-125][j]
    const y=696
    cable([x,y,-53],[x-20,727,910],51+4*j,.78,j)
    cable([x,y,-53],[-153+10*j,557,-958],93,.9,j)
  }
  cable([-247,395,68],[-167,456,-61],17,1,2)
  cable([-247,396,68],[243,443,356],53,.88,3)
  cable([-247,381,68],[-585,477,365],27,.93,2)
  cable([-247,294,68],[-387,728,861],24,1.64,1)
  cable([-169,456,-61],[243,447,356],126,.8,1)
  cable([-169,456,-61],[258,468,-87],56,.7,2)
  cable([-169,456,-61],[355,627,720],53,.95,1)
  cable([232,315,349],[310,476,-91],24,.83,4)
  cable([232,315,349],[182,635,901],25,.86,2)
  cable([-169,534,-61],[243,436,356],84,.69,5)
  cable([-247,387,68],[-169,449,-61],14,.7,2)
  cable([-169,610,-61],[323,473,-87],83,.74,3)
  cable([-585,401,365],[-247,384,68],37,.87,5)
  cable([-585,392,365],[-170,398,-61],26,.7,4)
  for(let i=0;i<5;i++)cable([-223,320-i*11,-259],[240,315-i*7,-246],34+i*5,.91,i)
  for(const x of [-223,240]){
    beam(root,steel,[x,237,-254],[x,343,-254],4)
    for(const y of [257,333])beam(root,metal,[x,y,-254],[x<0?-242:258,y,-256],2.8)
  }
  for(let j=0;j<4;j++)cable([-139,370-j*15,-958],[-235,239+j*6,-524],38,1.1,j)
  solid(root,metal,-237,255,-524,20,44,5)
  solid(root,zinc,-226,250,-524,4,41,7)
  for(let y=220;y<362;y+=32)solid(pole,metal,0,y,0,27,2,3)
  for(let i=0;i<4;i++){
    const h=530+i*27
    wire(pole,pen,[[-20,h,0],[-4,h-11,15],[23,h-8,18],[34,h+9,7]],.73,true)
    wire(pole,metal,[[-7,h+29,-5],[-12,h-7,-12],[-9,h-13,4],[9,h-13,6]],1.11,true)
    edge(pole,[-6,312+i*4,10],[6,311+i*4,10],.37)
  }
  round(root,zinc,-139,279,-958,6.2,558)
  solid(root,metal,-139,557,-958,57,5,9)
  for(let i=0;i<4;i++){
    const x=-153+10*i
    round(root,zinc,x,561,-958,3,9,8)
    wire(root,pen,[[x,557,-958],[x,538,-951],[-139,491,-952]],.76,true)
  }
  // Carry the spans all the way to the masts on the opposite pavement.
  for(const [x,y,z] of [[-387,728,861],[-187,727,910],[355,627,720],[182,635,901]]){
    round(root,metal,x,y*.5,z,6.7,y,13,9.1)
    solid(root,zinc,x,y-3,z,112,6,6)
    for(let i=0;i<4;i++)round(root,milk,x+31-i*20,y+2,z,3.5,7,9)
  }
  for(const [x,z] of [[243,356],[-247,68]]){
    for(let y=371;y<450;y+=28){
      if(x<0&&y>427)break
      ring(root,steel,x,y,z,7.5,1.13,13).rotation.x=PI/2
    }
  }
  for(let j=0;j<3;j++){
    wire(pole,steel,[[6+j*3,590,5],[16+j*2,603,11],[42,610,3],[49,598,6],[46,574,9]],.93,true)
    wire(pole,metal,[[-18,689+3*j,8],[-8,697+4*j,12],[19,692+3*j,7],[26,695,2]],.72,true)
    edge(pole,[-18,660-j*2,12],[14,659-j*2,12],.51)
  }
  for(let k=-1;k<=1;k++){
    beam(pole,zinc,[k*8,345,3],[k*8+12,358,4],1.2)
    line(pole,[[k*7,350,5],[21,349,5],[23,337,10],[27,335,12]],.73)
  }
}
function planter(root,x,y,z,h,wind,rand){
  const pot=group(root,x,y,z)
  solid(pot,wood,0,9,0,36,18,33)
  solid(pot,steel,0,18,0,31,2,28)
  for(const k of [-1,1])solid(pot,wood,k*16,14,0,3,14,35)
  for(let j=0;j<7;j++){
    const b=pivot(pot,(rand()-.5)*14,17,(rand()-.5)*14)
    const a=j*2.4,l=h*(.46+.54*rand())
    const pos=t=>V(13*t*cos(a),l*t,12*t*sin(a))
    beam(b,pine,[0,0,0],pos(1).toArray(),.88,6)
    for(let i=0;i<8;i++){
      const u=a+i*2.1
      const end=V(12*cos(u),3+rand()*10,12*sin(u))
      const s=V(-sin(u),0,cos(u)).multiplyScalar(4.4)
      const o=pos(.2+.1*i)
      const mid=o.clone().addScaledVector(end,.54)
      const tip=o.clone().add(end)
      const rib=mid.clone().add(V(0,2.1,0))
      surface(b,i%2?leaf:pine,[o,mid.clone().add(s),tip,mid.clone().sub(s),rib],[0,1,4,1,2,4,2,3,4,3,0,4])
      if(i%3===0)line(b,[o,rib,tip],.39,faint)
    }
    const seed=rand()*4
    wind.push(t=>{
      b.rotation.z=.081*sin(2.77*t+seed+x*.014)+.04*cos(4.7*t+j)
      b.rotation.x=.09*cos(t*3.05+seed)
    })
  }
}
export default function createCrossing(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(360/PI*Math.atan(408/focal),1456/816,1.6,6400)
  camera.position.copy(eye)
  camera.lookAt(target)
  const root=group(scene)
  const wind=[],rand=randomStream(5247)
  lane(root)
  district(root,rand)
  westCorner(root,rand)
  eastCorner(root,wind)
  gate(root)
  cornerInShade(root)
  utility(root,wind)
  for(const p of [[-144,0,-346,42],[-136,0,-418,55],[156,0,-308,71],[139,0,-362,56],[153,0,-408,42]]){
    planter(root,...p,wind,rand)
  }
  batchHardware(root)
  return {scene,camera,target,maxPolarAngle:PI*.5+tilt+.044,minCameraHeight:8,update(t){for(const move of wind)move(t)}}
}
