import * as T from 'three'
import {group,box,cyl,wire,line,ink,paint,ring,text,screw,batchHardware} from './drawing-kit.js'
import {glazeColor} from './paint.js'
import {televisionLight} from './nightroom-light.js'

export const scale=.00155,paper='#1f1d21',shadowZoom=1.62
export const lighting=[-156,31,'#343752','#ffe5b1',.76,.55,.11]
export const style={cast:.52,grain:.51,wet:.5,backwash:.39,brush:'flat',brushSize:1.34,
  rough:.95,scrawl:.74,warp:.52,nib:.79,density:.97,inkTint:.77,breaks:.124,
  bleed:.64,underwash:.68,registration:.49,pen:'#18131a',paperPickup:.17}

const {sin,cos,PI}=Math
const f=920
const V=(...a)=>new T.Vector3(...a)
const dark=ink('#171419'),light=ink('#f6eacc'),silver=ink('#9bacbf')
const blueSteel=ink('#596484'),bronze=ink('#91795a'),glint=ink('#fffedf')
const receivers=new WeakMap()
function shade(color,shadow,lit,spec=.08,wash,washStrength=1){
  const m=paint(color,{shadow,spec,wash,washStrength})
  if(lit)receivers.set(m,lit)
  return m
}
const emit=color=>paint(color,{region:'light',spec:0,ink:false})
const ash=shade('#414963','#302b30','#695344',0,'#242226',0.58)
const charcoal=shade('#2c2b34','#201e24','#343031',0,'#242226',0.95)
const black=shade('#22212a','#17171a','#242225',0,'#201f21',1)
const metal=shade('#606975','#27232a','#edcc95',.62)
const pine=shade('#745446','#302c31','#efa66f',0,'#242226',0.42)
const maple=shade('#524042','#342e2f','#f7c495')
const linen=shade('#898a75','#373438','#e9edc0')
const moss=shade('#506352','#25212c','#8cb694')
const paperStack=shade('#8a8ba0','#292431','#ffe4c2')
const blue=shade('#50668c','#24212b','#e4dab0',0,'#242226',0.24)
const gray=shade('#53627c','#29242b','#6d6461',0,'#242226',0.44)
const rust=shade('#863c3a','#37242b','#e87f55')
const volumes=[moss,blue,ash,pine,rust,paperStack,charcoal,metal]

const lift=(p,m,x,y,z,r,h,b=r)=>{const body=cyl(p,m,x,y,z,r,h,28,b);body.rotation.x=-PI/2;return body}
const draw=(p,points,r=.53,m=dark,smooth=false)=>line(p,points,r,m,smooth)
function ellipse(p,x,y,z,rx,rz,mat=dark,r=.57,a=0,b=2*PI){
  return draw(p,Array.from({length:33},(_,i)=>{
    const t=a+(b-a)*i/32
    return [x+rx*cos(t),y,z+rz*sin(t)]
  }),r,mat)
}
function panel(p,mat,x,y,z,w,h,d,step=10){
  const g=new T.BoxGeometry(w,h,d,...[w,h,d].map(t=>Math.max(1,Math.ceil(t/step))))
  const m=new T.Mesh(g,mat)
  m.position.set(x,y,z)
  p.add(m)
  return m
}
function surface(p,mat,u,v,point){
  const verts=[],index=[]
  for(let i=0;i<=v;i++)for(let j=0;j<=u;j++){
    verts.push(...point(j/u,i/v))
    const n=i*(u+1)+j
    if(i&&j)index.push(n-u-2,n-1,n,n-u-2,n,n-u-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setIndex(index)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,mat)
  p.add(mesh)
  return mesh
}
function seed(n){
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}

// Blocks beyond the apartment. Each storey has the same rise across
// the entire skyline. The two intersecting streets leave the spire clear.
function city(scene,animate){
  const sky=surface(scene,emit('#2f4587'),72,40,(u,v)=>{
    const a=(u-.5)*PI
    return [4840*sin(a),v*4450-1320,-4840*cos(a)]
  })
  const attr=sky.geometry.attributes.position
  const weights=Float32Array.from({length:attr.count},(_,i)=>.64*Math.exp(-Math.pow((attr.getY(i)-145-37*sin(attr.getX(i)/238))/420,2)))
  sky.geometry.setAttribute('undertone',new T.BufferAttribute(weights,1))
  glazeColor(sky,'#69649d')
  const rand=seed(72),city=group(scene),beacons=group(scene)
  const office=paint('#292733',{region:'light',spec:0,seamInk:.42,wash:'#292932'})
  const light=['#e9ffcb','#abfc88','#ffff91','#ffc848','#ffe49e','#ffaf53','#fffcec'].map(emit)
  const flash=emit('#ff3020'),pulse=emit('#fff6be')
  const ground=-326,rise=11.6
  function tower(x,z,w,d,levels,hue=2,feature=''){
    const h=levels*rise
    const roof=ground+h
    const t=group(city,x,roof,z)
    box(t,office,0,-h/2,-d/2,w,h,d)
    box(t,office,w*.21,3,-d*.39,w*.32,6,d*.51)
    const tall=feature==='green',hotel=feature==='hotel'
    const amber=z>-800
    draw(t,[[-w*.5,-86,1],[-w*.5,.7,1],[-w*.26,1,1],[w*.5,.7,1],[w*.5,-105,1]],1.14,dark)
    if(hotel||tall||!amber&&sin(x)>.24){
      const glass=ink(tall?'#8cc477':'#c4ced0')
      draw(t,[[-w*.5+2,-65,1],[-w*.5+1,0,1],[-w*.14,-.3,1]],1.25,glass)
      draw(t,[[w*.48,-6,1],[w*.48,-29,1],[w*.48,-82,1]],1.15,glass)
      if(!tall)for(let k=0;k<3;k++){
        draw(t,[[-w*.38+k*4,-3,2],[-w*.39+k*4,-26,2],[-w*.38+k*4,-38+8*k,2]],1.32,glass)
      }
    }
    if(rand()<.5||hotel){
      lift(t,office,-w*.22,10,-d*.3,1,20)
      draw(t,[[-w*.23,2,-d*.3],[-w*.22,21,-d*.3]],.7)
    }
    // Strips of glass sit between the piers, on the end walls as
    // well as the street elevations.
    if(tall){
      for(const u of [-.34,-.14,.06,.32]){
        box(t,office,u*w,-h/2,1,5,h,3)
        draw(t,[[u*w,0,3.1],[u*w+.9,-144,3.1],[u*w,-360,3.1]],.85)
      }
      for(let j=0;j<28;j++){
        const y=-rise*j-6
        box(t,j%6===1?light[2]:light[0],-.38*w,y,2,23+6*sin(j*2.3),3.8,1.5)
        if(j<14||j%5===2)box(t,light[1],.29*w,y+2,2,22+7*cos(j*.4),3.9,1.5)
        if(j%3===1)draw(t,[[-w*.43,y+1,4],[-w*.36,y+1.4,4],[-w*.33,y+1,4]],1.84,glint)
        if(j%3===0&&j<10)box(t,light[6],.02*w,y-2,2,22,4.5,2)
      }
    }
    for(let i=0;i<levels;i++){
      const y=-(6+i*rise)
      if(roof+y<-139)break
      if(hotel&&i<6){
        box(t,light[6],-13,y,2,32-i*2,4.8,2)
        box(t,light[5],16,y-4,2,16,4.6,2)
        draw(t,[[-30,y+1,3],[-19,y+1.6,3],[-5,y-.8,3]],1.8,glint)
        continue
      }
      if(amber&&i%3===1){
        for(let k=0;k<3;k++){
          const x=(k-1)*w*.285
          if(cos(x*.3+i)>-.47)box(t,light[k===1?5:3],x,y+cos(k*4),2,11+4*sin(i+k),4.3,2)
        }
      }
      for(let j=0;j<Math.floor(w/10.8);j++){
        if(rand()<(tall?.36:.68)&&!(tall&&j%4===0))continue
        const u=w*(.5-(j+.55)/Math.floor(w/10.8))
        const colour=light[rand()<.095?6:hue+(rand()<.45?1:0)]
        const window=box(t,colour,u,y+rand()-.5,.6,rand()*5+5.1,3.15+rand()*2,1.6)
        window.rotation.z=(rand()-.5)*.17
        if(tall&&i>=14&&u>0)window.scale.x=.52
      }
      for(const s of [-1,1])for(let j=7;j<d-4;j+=12){
        if(rand()>.28)continue
        box(t,light[hue],s*w/2,y,-j,1.7,3,6)
      }
    }
    if(tall||hotel||rand()<(amber?.13:.52)){
      for(const bias of tall?[-.46,-.14,.46]:[-.37,.35]){
        const u=bias*w
        lift(t,office,u,3,-3,1.7,7)
        const lamp=cyl(beacons,flash,x+u,roof+7,z-3,tall?6.1:4.55,4,10)
        cyl(lamp,pulse,0,.58,2.1,tall?2.65:2.05,1.3,9)
      }
    }
  }
  for(let x=-1530;x<1510;){
    const w=51+rand()*61
    tower(x+w/2,-1910-rand()*160,w,w*.85,35+Math.floor(rand()*8),rand()<.5?4:2)
    x+=w+9
  }
  for(const [x,w,levels,kind] of [[-555,64,34],[-463,52,36],[-401,43,37],[-191,77,40,'hotel'],
    [-101,42,39],[-31,58,37],[53,67,39],[336,78,35],[476,113,39],[630,86,36]]){
    tower(x,-1240,w,57,levels,2,kind)
  }
  tower(155,-919,151,109,50,0,'green')
  for(let x=-950;x<870;){
    const w=42+rand()*74
    const storeys=26+Math.floor(rand()*7)
    tower(x+w/2,-642-rand()*137,w,68,Math.abs(x+w/2-132)<69?22:storeys,3)
    x+=w+14+rand()*9
  }
  const spire=group(city,-304,38,-978)
  box(spire,office,0,-182,0,38,364,34)
  lift(spire,light[3],0,41,0,1.2,84,9)
  lift(spire,light[6],0,34,0,5,36)
  for(const y of [14,24,51])lift(spire,light[6],0,y,0,7,3.8)
  draw(spire,[[1,13,9],[1,24,7],[.7,58,5],[0,85,2]],1.6,glint)
  lift(spire,flash,0,88,0,.4,18,2)
  batchHardware(city)
  batchHardware(beacons)
  const lamps=beacons.children.find(m=>m.material===flash)
  lamps.userData.pigment=flash.userData.pigment.slice()
  animate.push(t=>{
    lamps.userData.pigment[0]=.48+.52*Math.pow(.5+.5*cos(t*4.7),2)
  })
}

function drape(scene,left,animate){
  const curtain=group(scene)
  const cloth=paint(left?'#353039':'#38313a',{region:'set',shadow:left?'#29232e':'#282227',spec:0,wash:'#292629',washStrength:.44})
  const top=left?[-317,-158,350]:[190,288,350]
  const waist=left?[-289,-252,193]:[244,283,164]
  const hem=left?[-302,-222,-150]:[186,281,-150]
  function clothPoint(u,v){
    const upper=v<.34
    const a=upper?top:waist,b=upper?waist:hem,h=upper?v/.34:(v-.34)/.66
    const ease=h+.092*sin(PI*h*2)
    const x=T.MathUtils.lerp(a[0],b[0],ease)*(1-u)+T.MathUtils.lerp(a[1],b[1],ease)*u
    const roll=cos(8*PI*u+.75*sin(v*7))
    return [x+2.8*sin(v*12+u)+1.6*roll,a[2]+(b[2]-a[2])*h-3*roll,29-roll*(13-7*sin(v*PI))]
  }
  surface(curtain,cloth,44,36,clothPoint)
  for(const u of [0,.13,.27,.53,.79,.97,1]){
    const pts=Array.from({length:34},(_,i)=>{
      const [x,y,z]=clothPoint(u,i/33)
      return [x,y,z+.72]
    })
    draw(curtain,pts,u===1||u===0?1.18:.58,u===(left?1:0)?silver:dark)
  }
  for(const u of [.19,.41,.65,.94]){
    const pts=Array.from({length:17},(_,i)=>{
      const v=.33+i*(u>.45?.028:-.018)
      const [x,y,z]=clothPoint(u+.022*sin(v*18),v)
      return [x,y,z+.8]
    })
    draw(curtain,pts,.76,dark)
  }
  const tie=box(curtain,charcoal,(waist[0]+waist[1])/2,waist[2],36,45,26,19,5)
  tie.rotation.z=left?-.16:.12
  draw(tie,[[-21,-9,10],[-19,6,10],[-12,12,11],[9,12.5,10],[21,10,9]],1.04,dark,true)
  draw(tie,[[-20,-10,10],[-4,-8,11],[16,-10,10],[22,-9,9]],.96,dark,true)
  batchHardware(curtain)
  const sections=curtain.children.map(o=>{
    const g=o.geometry,p=g.attributes.position
    p.setUsage(T.DynamicDrawUsage)
    return {p,origin:p.array.slice(),g,ink:o.material!==cloth}
  })
  if(left){
    const drape=curtain.children.find(o=>o.material===cloth)
    const p=drape.geometry.attributes.position
    const amount=Float32Array.from({length:p.count},(_,i)=>1-T.MathUtils.smoothstep(p.getY(i),-40,176))
    drape.geometry.setAttribute('undertone',new T.BufferAttribute(amount,1))
    glazeColor(drape,'#7689ae')
  }
  animate.push(t=>{
    for(const {p,origin,g,ink} of sections){
      for(let i=0;i<p.count;i++){
        const x=origin[i*3],y=origin[i*3+1],z=origin[i*3+2]
        const swing=T.MathUtils.smoothstep(174-y,0,300)
        const phase=x*.032+y*.016+t*1.45
        const breeze=swing*(sin(phase)+.59*sin(phase*.66+t*.55))
        p.setXYZ(i,x+3.9*breeze,y+.74*breeze,z+10*breeze)
      }
      p.needsUpdate=true
      if(!ink)g.computeVertexNormals()
    }
  })
}

function shell(scene,room,animate){
  const set=group(scene)
  const wall=paint('#292630',{region:'set',wash:'#262424',spec:0})
  const wood=shade('#534d49','#4b4440','#795746',0,'#514a46',.72)
  box(set,wall,0,457,-14,697,154,28)
  panel(set,wood,0,-113,-16,693,153,31)
  box(set,black,0,-32,8,659,9,26)
  draw(set,[[-310,-36,21],[-151,-34.8,21],[194,-35,21],[303,-35,21]],.64,silver)
  draw(set,[[-302,-27,21],[-191,-27,21],[-89,-27.8,21],[206,-27,21],[284,-28,21]],.73,dark)
  draw(set,[[-185,-30,22],[-76,-30.6,22],[94,-30,22],[147,-31,22]],.48,bronze)
  box(set,charcoal,0,-166,4,672,19,9)
  draw(set,[[-322,-156,9],[12,-156,9],[119,-157,9],[306,-156,9]],.88,dark)
  for(const [x,w] of [[-322,33],[330,63],[-177,9],[145,11]]){
    box(set,charcoal,x,156,-4,w,392,17)
    draw(set,[[x-w*.5,-36,5],[x-w*.5,350,5]],.76)
    draw(set,[[x+w*.5,-36,5],[x+w*.5,350,5]],.46,silver)
    for(const h of [120,301]){
      const latch=box(set,black,x-4,h,6,7,26,4)
      draw(latch,[[-5,7,2],[-4,12,2],[2,13,3],[3,-13,2],[-4,-12,2],[-5,7,2]],.87)
      draw(latch,[[-2,6,2.6],[-2,-7,2.6]],.53,blueSteel)
      for(const a of [-10,10])cyl(latch,metal,-1,a,3,1.31,1.4)
    }
  }
  for(let i=0;i<3;i++){
    const layer=box(set,i===0?wall:charcoal,-13,363-i*9,37,601,11,47)
    if(i===2)draw(layer,[[-294,-5,24],[-121,-4.6,24],[77,-5.2,24],[213,-5,24],[298,-5,24]],.83,blueSteel)
  }
  for(const x of [-296,-259,-221,-184,-159,196,227,252,278]){
    ring(set,black,x,337,31,7,1.84,14)
    draw(set,[[x-7,339,33],[x-6,344,33],[x-2,345,33]],.64,silver,true)
  }
  box(set,charcoal,293,144,41,28,849,96)
  box(set,wall,354,123,-10,75,750,22)
  box(set,wall,353,77,5,45,673,19)
  panel(set,shade('#456493','#354d68','#d9deba'),-326,107,225,11,594,450,8)
  const rightWall=panel(scene,shade('#5574a4','#354f7f'),380,107,503,14,594,1020,6)
  const p=rightWall.geometry.attributes.position
  const exposure=Float32Array.from({length:p.count},(_,i)=>{
    const h=p.getY(i)+107
    return Math.max(1-T.MathUtils.smoothstep(h,-21,-5),T.MathUtils.smoothstep(h+sin(p.getZ(i)*.05),95,99))
  })
  rightWall.geometry.setAttribute('undertone',new T.BufferAttribute(exposure,1))
  glazeColor(rightWall,'#201e21')
  box(set,black,10,436,492,856,68,1040)
  // The worktop cuts the cool light below the wall cabinets.
  box(set,charcoal,362,-90,317,19,162,236)
  // Return wall carrying a ceiling track and a heavy curtain, tied back
  // where the entrance opens into the sitting area.
  box(set,wall,-327,111,475,66,578,27)
  box(set,charcoal,-246,395,451,176,14,32)
  surface(set,wall,43,37,(u,v)=>{
    const y=392-v*566
    const edge=-143-174*sin(1.97*v)
    return [T.MathUtils.lerp(-333,edge,u),y,450+8*cos(12*PI*u+3*v)]
  })
  const floor=shade('#6178a2','#36343c')
  panel(set,floor,0,-184,503,755,11,1020,20)
  for(let x=-350;x<363;x+=24){
    draw(set,[[x,-178,1],[x+.24,-178,380],[x,-178,1006]],.43)
    for(let z=31+(x*117+9200)%174;z<985;z+=179)draw(set,[[x,-178,z],[x+24,-178,z]],.38)
  }
  for(const x of [-150,-106,-63,22,71,143]){
    for(const z of [14,204,392]){
      draw(set,[[x,-178,z],[x+.3,-178,z+17],[x-.5,-178,z+31],[x+.6,-178,z+46]],.32,blueSteel)
    }
  }
  panel(set,black,64,-177,352,392,2,338)
  for(const x of [-318,350])box(set,charcoal,x,-166,276,6,23,550)
  box(set,wall,-342,90,726,44,751,558)
  for(const z of [531,698,863]){
    box(set,charcoal,-319,32,z,4,399,160,1)
    draw(set,[[-315,-163,z-80],[-315,204,z-80],[-315,230,z-80],[-315,230,z+78]],.93)
    const rail=box(set,black,-316,1,z+60,5,48,9,2)
    draw(rail,[[2.6,-23,-2],[2.8,-17,-4],[2.4,22,-4]],.73,blueSteel)
  }
  const socket=group(set,372,-98,541)
  socket.rotation.y=-PI/2
  box(socket,ash,0,0,0,14,22,3,1.7)
  for(const y of [-4,4])for(const x of [-2,2])box(socket,black,x,y,1.8,1.2,4,1)
  box(socket,black,0,-4,4,8,8,6,2)
  wire(socket,black,[[0,-4,6],[0,-9,10],[-8,-43,10],[-27,-68,11],[-64,-69,18],[-65,77,13],[-85,94,25],[-86,97,52]],1.5,true)
  box(set,wall,20,112,1009,740,594,18)
  box(set,black,-241,12,997,139,382,12)
  box(set,ash,-241,11,991,127,374,7)
  box(set,wall,-240,53,987,103,239,3)
  cyl(set,metal,-198,-1,981,6,12)
  for(const x of [-310,-172]){
    draw(set,[[x,-175,988],[x,207,988]],.8)
    for(const y of [-151,17,176])box(set,metal,x,y,992,6,17,6,1)
  }
  for(const x of [-317,369])box(set,charcoal,x,-166,772,7,23,454)
  box(set,charcoal,95,-167,996,540,20,11)
  box(set,wall,-354,121,50,61,700,27)
  box(set,wall,-377,-183,423,32,11,876)
  box(set,wall,-297,416,526,227,40,774)
  // The indoor air conditioner above the map.
  box(set,charcoal,-280,345,96,66,86,168,5)
  box(set,shade('#435984','#2d4275'),-279,300,96,55,8,151)
  for(let i=0;i<4;i++)box(set,black,-249,318+3*i,108,6,2,118)
  draw(set,[[-304,323,181],[-304,386,181],[-252,386,181],[-252,300,181],[-304,300,181],[-304,323,181]],.7)
  draw(set,[[-302,302,181],[-302,309,181],[-295,309,181],[-295,302,181]],.7)
  draw(set,[[-247,310,54],[-247,331,54],[-247,332,155],[-247,310,155],[-247,310,54]],.94)
  for(let j=0;j<5;j++)draw(set,[[-246,313,69+j*19],[-246,328,69+j*19]],.57)
  for(let n=0;n<3;n++)draw(set,[[-245,313+n*4,39],[-245,313+n*4,173]],.59,silver)
  for(const part of [...set.children]){
    if(part.material?.userData.region!=='set'&&receivers.has(part.material))room.add(part)
  }
  batchHardware(set)
  drape(scene,true,animate)
  drape(scene,false,animate)
}

// Bentwood case, convex phosphor screen and two stacked channel selectors.
function tv(scene,set,animate){
  const cabinet=shade('#645750','#3f3c41','#6b453a')
  const stand=group(set,184,-93,134)
  const bin=group(set,107,-178,65)
  lift(bin,charcoal,0,27,0,19,55,14)
  lift(bin,rust,0,54,0,20,3)
  ellipse(bin,0,56,0,20,20,dark,.93)
  ellipse(bin,0,46,0,18,18,rust,.75)
  stand.rotation.y=-.495
  box(stand,cabinet,0,-3,-48,127,8,105,1.4)
  box(stand,charcoal,0,-82,-46,118,6,76)
  box(stand,charcoal,0,-77,-49,123,7,98)
  for(const x of [-58,58]){
    box(stand,cabinet,x,-42,-49,6,76,98)
    draw(stand,[[x-2,-77,1],[x-2,-9,1]],.78,light)
    draw(stand,[[x+2,-78,1],[x+2,-44,1],[x+2,-6,1]],.72,dark)
  }

  box(stand,ash,0,-34,-49,112,5,92)
  box(stand,cabinet,0,-19,-40,107,21,72,2)
  draw(stand,[[-55,-35,-2],[12,-35,-2],[54,-35,-2],[54,-8,-2],[-54,-8,-2],[-54,-35,-2]],.77)
  draw(stand,[[62,-4,-106],[62,-5,-65],[62,-4,-2],[62,-80,-3],[62,-80,-93]],.61,silver)
  box(stand,metal,-22,-21,-3,48,5,2)
  draw(stand,[[-48,-23,-.8],[-48,-16,-.8],[0,-16,-.8],[0,-23,-.8],[-48,-23,-.8]],.68)
  draw(stand,[[-44,-20,-.75],[-5,-20,-.75]],.74)
  for(let j=0;j<6;j++){
    box(stand,ash,12+j*6,-26,-2,4,2.5,3)
    draw(stand,[[10+j*6,-25,0],[13+j*6,-25.4,0]],.48,silver)
  }
  for(let i=0;i<3;i++)cyl(stand,metal,16+i*10,-19,-3,2,3)
  const rand=seed(53)
  for(let j=0;j<17;j++){
    const h=25+rand()*11
    const book=box(stand,volumes[j%7],-50+j*6.1,-73+h/2,-20-rand()*6,4.8,h,38,.6)
    book.rotation.z=.13*sin(j)-.18
    draw(book,[[-1.7,-h*.37,19.2],[-2,h*.48,19.2]],.57)
    if(j%4===1)draw(book,[[1.8,-h*.31,19.3],[1.8,h*.45,19.3]],.46,bronze)
  }
  draw(stand,[[-63,1.5,3],[4,1.9,3],[65,1.4,3]],1.11,light)
  const tube=group(scene)
  tube.rotation.copy(stand.rotation)
  tube.position.copy(stand.position).add(V(0,52,3).applyQuaternion(stand.quaternion))
  const amber=emit('#e5ab7c'),beech=emit('#f9c698')
  box(tube,shade('#6e5e55','#504b47'),0,-1,-52,114,100,104,6)
  box(tube,amber,0,-1,-1,114,100,8,3.4)
  draw(tube,[[56,-48,-1],[56,48,-1],[56,48,-100],[56,-47,-100],[56,-47,-2]],.99,silver)
  draw(tube,[[57,46,-10],[57,45,-99]],.55,light)
  for(let i=0;i<6;i++)draw(tube,[[57.2,30,-28-8*i],[57.2,-27,-28-8*i]],.64)
  box(tube,beech,-9,-1,2,84,90,4,3)
  box(tube,beech,43,-.6,3,20,91,5,1.8)

  function contour(t){
    const f=x=>Math.sign(x)*Math.pow(Math.abs(x),.21)
    return [-9+35.9*f(cos(t)),36.6*f(sin(t))-1]
  }
  const point=(u,v)=>{
    const [x,y]=contour(u*PI*2)
    return [(x+9)*v-9,(y+1)*v-1,5+7*(1-v*v)]
  }
  const screen=surface(tube,emit('#fffefa'),92,12,point)
  for(const [r,m,l] of [[1,dark,.67],[1.064,light,1.12],[1.127,dark,.49]]){
    draw(tube,Array.from({length:97},(_,i)=>{
      const [x,y]=point(i/96,r)
      return [x,y,5.7]
    }),l,m,true)
  }
  for(const [y,a] of [[30,.37],[9,-.61]]){
    cyl(tube,black,43,y,6,9.7,4)
    cyl(tube,amber,43,y,8,8.3,3,25)
    draw(tube,[[43-7*sin(a),y-7*cos(a),15],[43+7*sin(a),y+7*cos(a),15]],.77,dark)
    ring(tube,dark,43,y,10,7.6,.55)
    box(tube,beech,43,y,12,4,15,4,1).rotation.z=a
    for(let i=0;i<9;i++){
      const t=i*.52
      draw(tube,[[43+8.6*cos(t),y+8.6*sin(t),8],[43+10*cos(t),y+10*sin(t),8]],.46)
    }
  }
  for(let i=0;i<16;i++){
    box(tube,i===8?beech:amber,43,-5-2.4*i,6.5,14,1.6,2,.4)
    draw(tube,[[36,-5-2.4*i,7.6],[50,-5.4-2.4*i,7.6]],.34)
  }
  for(const [x,y,z,w,h] of [[0,-1,4,112,98],[43,-1,6,19,91],[43,-23,8,15,39],[-9,0,5,83,87]]){
    draw(tube,[[x-w/2,y-h/2,z],[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],[x-w/2,y-h/2,z]],.64)
  }
  for(const sign of [-1,1]){
    const end=[5+sign*40,95,-36]
    wire(tube,metal,[[4+sign*10,47,-36],end],1.25)
    draw(tube,[[4+sign*10,47,-34],[end[0],end[1],-34]],.41,silver)
    cyl(tube,black,...end,1.8,3)
  }
  batchHardware(tube)
  const white=tube.children.find(m=>m.material===screen.material)
  white.userData.pigment=white.material.userData.pigment.slice()
  animate.push((t,level)=>{
    white.userData.pigment[1]=.79+.27*level
    white.userData.pigment[2]=.65+.37*level
  })
  return tube
}

function sofa(room){
  const seat=group(room,-232,0,260)
  seat.rotation.y=-.03
  const cushion=(p,x,y,z,w,h,d,mat=linen,r=2.7)=>{
    const s=group(p,x,y,z)
    const g=new T.SphereGeometry(1,40,24)
    const a=g.attributes.position
    function bulge(n){return Math.sign(n)*Math.pow(Math.abs(n),1/r)}
    for(let i=0;i<a.count;i++){
      const [u,v,t]=[a.getX(i),a.getY(i),a.getZ(i)].map(bulge)
      a.setXYZ(i,w*.5*u+.9*sin(7*t),h*.5*v+.76*cos(6*t+u*3),d*.5*t)
    }
    g.computeVertexNormals()
    s.add(new T.Mesh(g,mat))
    // Seat piping hugs each cushion. Project the stitch onto the same
    // superellipsoid and give the welt a small rise above the cloth.
    s.welt=(pts,size=.7,ink=dark)=>{
      const arc=new T.CatmullRomCurve3(pts.map(([u,v,t])=>V(u,v,t)))
      const seam=arc.getPoints(pts.length*4).map(({x,y,z})=>{
        const scale=(Math.abs(x)**r+Math.abs(y)**r+Math.abs(z)**r)**(-1/r)
        const u=x*scale,v=y*scale,t=z*scale
        return [(w*.5+.44)*u+.9*sin(7*t),(h*.5+.44)*v+.76*cos(6*t+u*3),(d*.5+.44)*t]
      })
      draw(s,seam,size,ink)
    }
    return s
  }
  for(const x of [-57,62])for(const z of [-152,155]){
    lift(seat,ash,x,-161,z,6,34,3)
    draw(seat,[[x+2,-177,z+3],[x+4,-148,z+4]],.49,light)
  }
  panel(seat,linen,0,-132,0,145,36,327,8)
  draw(seat,[[72.96,-139,161],[73,-142,37],[72.96,-140,-60],[73,-142,-161]],.79)
  draw(seat,[[73,-115,138],[72.98,-117,25],[73,-116,-74],[73,-116,-131]],1.28)
  panel(seat,black,0,-111,0,145,7,320)
  panel(seat,charcoal,-55,-74,0,35,98,322)
  for(let j=0;j<3;j++){
    const z=-99+j*99
    const back=cushion(seat,-53,-49,z,55,81,105,linen,3.03)
    back.rotation.z=.193
    back.rotation.y=.04*sin(j)
    back.welt([[-.1,1,.97],[.65,1,.95],[1,.67,.92],[1,.1,.9],[1,-.7,.92],[.8,-1,.88]],.86)
    back.welt([[.03,1,-.99],[.13,1,.1],[.05,1,.95]],.66)
    back.welt([[1,-.84,-.78],[1,-.77,-.61],[1,-.71,.18],[1,-.67,.67],[1,-.82,.74]],.94)
    back.welt([[1,-.61,-.63],[1,-.75,-.62],[1,-.95,-.68]],.6)
    const pad=cushion(seat,10,-98,z,134,36,104,linen,3.24)
    pad.welt([[1,.82,-1],[1,.68,-.45],[1,.69,.66],[1,.8,1],[.53,.76,1],[-.2,.9,1]],.75)
    pad.welt([[1,-.96,-.88],[1,-.98,-.52],[1,-.88,.4],[1,-.96,.72],[.95,-.92,1]],1.4)
    pad.welt([[1,-.71,.67],[1,-.31,.61],[1,.06,.62]],.83)
    const roll=cushion(seat,-22,-76,z,46,24,105,linen,3.1)
    roll.welt([[1,.63,-1],[1,.8,-.4],[1,.75,.7],[.9,1,1],[1,-.19,1],[.7,-.81,1]],.62)
    pad.welt([[1,-.77,.82],[1,-.2,.77],[1,.1,.61]],.76)
    draw(seat,[[73,-136,z+27],[73.2,-131,z+26],[73.3,-128,z+27]],.49)
  }
  for(const s of [-1,1]){
    if(s===1){
      const arm=cushion(seat,-11,-108,153,145,89,39,black,7)
      arm.welt([[.98,.88,.78],[1,.82,.86],[1,.59,.85],[1,-.36,.91],[1,-.97,.83]],1.12)
      arm.welt([[1,.83,.95],[.95,.97,.8],[1,.92,-.78]],.65,silver)
      arm.welt([[1,.52,.78],[1,.63,.92],[.96,.75,.96]],.79)
      const piping=cushion(seat,62,-105,153,8,78,34,moss,4)
      piping.welt([[1,-.95,.54],[1,-.42,.47],[1,.35,.55],[1,.92,.35]],.65)
      piping.welt([[1,-.43,.43],[1,-.22,-.12],[1,-.18,-.72]],1.4)
      const trim=cushion(seat,-11,-70,154,149,12,42,charcoal,5.7)
      trim.welt([[-1,.22,1],[-.37,.14,1],[.72,.18,1],[1,.17,1],[1,.1,-.8]],.98)
      trim.welt([[.75,.88,1],[.9,1,.9],[1,.9,.4]],.52,silver)
    }else{
      const arm=cushion(seat,-6,-108,-155,153,88,32,linen,6)
      arm.welt([[-.8,.94,1],[.1,.94,1],[.85,.93,1],[1,.92,1],[1,.62,1]],.94)
      const trim=cushion(seat,-4,-71,-155,153,13,37,linen,5.7)
      trim.welt([[-.65,1,-.8],[.41,1,-.7],[1,.97,-.9],[1,.8,.7],[1,-.7,1]],.78)
      trim.welt([[.75,1,.97],[.82,.86,1],[.85,-.2,1]],.64)
    }
  }
  const pillow=cushion(seat,-45,-45,143,43,62,64,moss,3.6)
  pillow.rotation.z=.29
  pillow.rotation.x=.12
  pillow.welt([[-.9,1,.83],[.48,1,.9],[.98,.89,.84],[1,.37,.83],[1,-.9,.79]],.84)
  pillow.welt([[.67,-.45,1],[.83,-.51,1],[.84,-.77,1]],.72)
  pillow.welt([[-.6,.91,1],[.08,.79,1],[.37,.43,1]],.65)
  pillow.welt([[.34,.96,.77],[.75,.94,.86],[.91,.38,.87],[.82,-.38,.96]],.83)
  const loose=cushion(seat,-5,-64,109,73,28,71,moss,2)
  loose.rotation.z=-.34
  loose.welt([[-1,1,.45],[-.7,1,.41],[.4,1,.45],[1,.55,.43],[1,.12,.51]],.76)
  loose.welt([[-.99,.2,1],[-.7,.02,1],[-.5,-.43,1]],.57)
  loose.welt([[-.77,.89,.49],[.01,.83,.54],[.44,.77,.56],[.9,.44,.46]],.72)
  draw(seat,[[74,-112,144],[74,-112,89],[74,-111,0],[74,-108,-149]],1.1)
}

function table(room){
  const top=group(room,-20,-100,277)
  const oak=shade('#965730','#3a2d31','#e49771')
  panel(top,oak,0,-3,0,151,6,178,7)
  box(top,charcoal,0,-7,0,151,3,178)
  draw(top,[[-76,-1,90],[75,-1,90]],.53,light)
  draw(top,[[-76,-6,90],[75,-6,90]],.88,dark)
  for(const x of [-65,65])for(const z of [-70,61]){
    lift(top,metal,x,-42,z,4,70,2).rotation.z=.00099*x
    draw(top,[[x+2,-11,z+3],[x+4,-74,z+2]],.44,light)
  }
  draw(top,[[-75.5,0,-89],[75,0,-89],[76,0,89],[-76,-.3,89],[-75.5,0,-89]],1.05)
  const mug=group(top,-22,0,-48)
  lift(mug,shade('#d06b3d','#934a37','#ffa361'),0,10.5,0,8.2,21.5,7)
  lift(mug,black,0,21.5,0,6.5,1)
  ellipse(mug,0,21.5,0,7.8,7.8,dark,.81)
  ring(mug,shade('#eca676','#955c4d','#fff1be'),7.3,11,0,5.3,1.55)
  draw(mug,[[6,16,1.8],[11.8,14,1.8],[13,11,1.8],[12,7,1.8]],.59,light,true)
  draw(mug,[[2,5,7],[5,4,5.4],[7,6,3]],.77,light)
  draw(mug,[[-6,15,5.4],[-5,12,6.2],[-6,7,5]],.63)
  draw(mug,[[6,15,5.8],[3,13,8],[3,9,8],[6,8,5.7]],.89,glint,true)
  ellipse(mug,0,.4,0,7.1,7,dark,.57)
  // Remote control with a ribbed end.
  const remote=group(top,-43,3,24)
  box(remote,charcoal,0,0,0,34,5.5,19,2)
  for(const x of [-11,-8,-5,0,3,6])box(remote,ash,x,3,-1,1.2,.7,12)
  box(remote,metal,15,1,0,3,5,16,1)
  draw(remote,[[12,2,9.6],[15,2.5,9.6],[16.9,.4,8.7],[15,-1.9,9.3]],.62,light,true)
  draw(remote,[[-16,.5,9.9],[.6,.28,9.8],[14,.45,9.9]],.58)
  const letters=group(top,7,1,28)
  letters.rotation.y=-.23
  for(const x of [-7,7]){
    box(letters,rust,x,0,0,13.6,1.6,27)
    draw(letters,[[x-7,1,-14],[x-7,1,14],[x+7,1,14],[x+7,1,-14]],.53)
  }
  for(let i=-3;i<4;i++)draw(letters,[[.5,1,i*3],[11,1,i*3]],.42)
  box(letters,linen,11,2,-14,12,1,19)
  box(top,moss,40,2,32,38,4,44)
  box(top,shade('#637985','#43455f','#836f51'),40,5,32,36,2,43)
  for(let i=0;i<4;i++){
    const volume=group(top,37+1.4*sin(i*1.22),3+4*i,-33)
    volume.rotation.set(.03*i,.22*sin(i*3.6),.027*i)
    box(volume,i%2?pine:maple,0,0,0,31,4,32,.8)
    box(volume,shade('#d8af92','#9d7964','#eed6bf'),0,0,.3,30.6,2.6,32.4)
    draw(volume,[[-15,1.56,16.3],[6,1.7,16.42],[15.33,1.52,16.3]],.68)
    draw(volume,[[15.5,-1.35,16.3],[9,-1.2,16.3],[-15,-1.43,16.3],[-15,1.56,16.3]],.43)
    if(i%2)draw(volume,[[1,.27,16.55],[15,.29,16.55]],.46,light)
  }
  const mouse=box(top,shade('#d59154','#c17a49','#eeb358'),44,9,38,22,6,20,3)
  draw(mouse,[[-9,1,10],[-4,3,10],[5,3,10],[8,1,9]],.71,dark,true)
  draw(mouse,[[-9,-2,10],[-1,-2.4,10],[9,-2,10],[10,.2,9]],.52)
  draw(mouse,[[2,3,-6],[3,3,.5],[2,2.95,5]],.56)
  for(let j=0;j<4;j++)draw(mouse,[[j*1.6,1,10],[j*1.6+1,-1,10]],.3)
  const keys=group(room,-186,-76,307)
  keys.rotation.y=-.24
  box(keys,shade('#aaa591','#6b707d','#bbb5a1'),0,0,0,43,7,14,1.5)
  keys.rotation.x=.28
  keys.rotation.z=.05
  draw(keys,[[-21,3.6,7.3],[21,3.6,7.3]],.57)
  draw(keys,[[-13,-3,7.3],[-13,3.5,7.3]],.56)
  for(let i=-3;i<=3;i++)box(keys,black,6*i,3.8,0,3,1,7)
  wire(room,metal,[[21,1,0].map((x,i)=>x+keys.position.getComponent(i)),
    [-152,-80,297],[-137,-103,271],[-126,-169,240],[-88,-176,209],[-45,-176,164]],1.33,true)
  draw(room,[[-165,-76,310],[-152,-79,298],[-136,-103,272],[-125,-169,241],[-88,-175,209]],.58,silver,true)
  wire(room,metal,[[-45,-176,164],[55,-176,165],[112,-175,159],[132,-164,137],[158,-119,139]],.92,true)
}

function desk(room){
  const rand=seed(16)
  const bureau=group(room,293,-7,243)
  bureau.rotation.y=-PI/2
  const navy=shade('#395a9a','#222637','#3b4154')
  box(bureau,charcoal,123,-4,-40,249,8,80,1.8)
  box(bureau,black,207,-86,-39,78,164,74)
  box(bureau,shade('#455570','#303146',null,0,'#37445e',.75),83,-15,-40,165,15,79)
  box(bureau,black,2,-87,-45,4,168,64)
  box(bureau,black,121,-99,-63,242,156,3)
  for(let y=-25;y>=-149;y-=43){
    const drawer=box(bureau,black,207,y,0,77,41,3)
    cyl(bureau,ash,203,y+8,2,2.5,4)
    draw(drawer,[[-38,20,2],[-38,-20,2],[5,-20.1,2],[38,-20,2]],.58)
  }
  cyl(bureau,metal,105,-15,0,3.3,5)
  draw(bureau,[[0,0,0],[85,-.4,.5],[247,0,.4]],.97,silver)
  draw(bureau,[[168,-6,1],[168,-70,1],[168,-138,1]],.63,silver)
  draw(bureau,[[1,-171,-14],[1,-132,-14],[1,-61,-14],[1,-7,-14]],.67,silver)
  draw(bureau,[[1,-8,.8],[1,-23,.8],[91,-23,.8],[165,-23.5,.8],[165,-8,.8]],.72)
  // Open shelves bolted into the wall, with a narrow blue return at the back.
  const rack=group(room,336,-6,345)
  rack.rotation.y=-PI/2
  box(rack,navy,-91,78,-19,3,156,40)
  box(rack,charcoal,91,139,-19,3,34,40)
  for(const y of [0,49,96,121,155])box(rack,navy,y<121?-45:0,y,-19,y<121?91:183,3,40)
  box(rack,blue,-29,76,-33,115,156,1)
  box(rack,navy,0,78,-20,3,156,41)
  draw(rack,[[0,0,1],[0,157,1],[93,157,1],[93,121,1]],.98,ink('#485e9e'))
  for(const y of [2,51,98,123]){
    const books=y>100?28:y>90?19:37
    for(let x=-89;x<(y>120?89:-5);){
      const w=3+rand()*5,h=books*(.79+rand()*.22)
      const book=group(rack,x+w/2,y+h/2,-8-rand()*4)
      book.rotation.z=rand()<.09?.11:0
      box(book,volumes[Math.floor(rand()*volumes.length)],0,0,0,w-.7,h,28)
      const title=rand()
      draw(book,[[-w*.43,-h*.49,14.3],[-w*.44,h*.08,14.4],[-w*.42,h*.5,14.3],[w*.38,h*.5,14.3]],.53)
      if(title<.4){
        draw(book,[[-w*.43,h*.26,14.5],[w*.41,h*.26,14.5]],.45,silver)
        draw(book,[[-w*.43,-h*.34,14.5],[w*.41,-h*.34,14.5]],.41,bronze)
      }
      if(title>.74)draw(book,[[w*.02,h*.32,14.6],[w*.02,.2,14.6],[w*.11,-h*.14,14.6]],.51,blueSteel)
      x+=w
    }
  }
  for(const h of [49,96,121,155])draw(rack,[[-91,h,1],[h>=121?91:0,h,1]],.64,ink('#546fa9'))
  for(const x of [-92,-1,1,91]){
    const h=x>0?122:3
    draw(rack,[[x,h,2],[x+.36,(h+156)/2,2.5],[x,156,2]],.96)
  }
  draw(rack,[[92,121,-38],[92,121,1],[92,156,1],[92,157,-37]],.81)
  draw(rack,[[2,120,1],[2,117,1],[24,117,1],[52,117,1],[57,120,1]],.8)
  for(const [x,y] of [[14,102],[25,96],[10,83],[21,74],[32,80],[8,65],[29,61],[23,50],[36,46],[17,36],[28,28]]){
    const w=11+4*rand(),h=14+6*rand()
    const memo=box(rack,shade('#5175a4','#31456a',null,0,'#426696',.83),x,y,-6+rand()*4,w,h,1)
    memo.rotation.z=(rand()-.5)*.45
    draw(memo,[[-w/2,h/2,.7],[-w/2,-h/2,.7],[w/2,-h/2,.7],[w/2,h/2,.7],[-w/2,h/2,.7]],.62)
    cyl(memo,metal,0,6,1,1,1,10)
    if(y%2)for(const row of [3,1,-1])draw(memo,[[-w*.38,row,1],[w*.22,row-.2,1]],.35,blueSteel)
  }
  for(let i=0;i<4;i++)box(rack,ash,-50,159+3*i,-12,44,2.5,24).rotation.y=.04*i
  for(const x of [-29,5]){
    lift(rack,metal,x,174,-11,5,15,1)
    lift(rack,ash,x,167,-11,2,6,4)
    lift(rack,black,x,182,-11,1,4,4)
    draw(rack,[[x-3,179,-7],[x-1,175,-7],[x-1,170,-9]],.58,silver)
    draw(rack,[[x-4,184,-10],[x,184,-7],[x+1,182,-7]],.78,light)
  }
  for(const [y,z,h] of [[116,46,39],[128,117,39],[74,83,21]]){
    box(room,gray,372,y,z,1,h,37)
    draw(room,[[371,y+h/2,z-18],[371,y-h/2,z-18],[371,y-h/2,z+18],[371,y+h/2,z+18],[371,y+h/2,z-18]],.63)
  }
  // Desk accessories, pens, telephone and jointed reading lamp.
  for(let j=0;j<3;j++)box(bureau,volumes[j],23,3+j*5,-32,37,5,34)
  box(bureau,metal,95,2.8,-27,37,6,25,2)
  wire(bureau,metal,[[78,6,-18],[81,8,-18],[98,9,-18],[109,7,-18],[111,4,-18]],2.8,true)
  for(const x of [76,114])lift(bureau,metal,x,4,-20,2,8)
  lift(bureau,linen,210,9,-18,9,18)
  for(let i=0;i<6;i++){
    wire(bureau,volumes[i],[[206+i,10,-18+i],[200+4*i,28+7*rand(),-19+i]],1.33)
  }
  ellipse(bureau,210,18,-18,9.35,9.35,dark,.84)
  draw(bureau,[[202,17,-14],[201,10,-15],[201,2,-15]],.64,light)
  const clock=group(room,323,15,478)
  box(clock,ash,0,-18,0,27,8,12)
  lift(clock,metal,0,-12,0,2,9)
  cyl(clock,charcoal,0,0,0,9,4)
  ring(clock,metal,0,0,2,8,1)
  draw(clock,[[1,5,3],[0,0,3],[4,1,3]],.45,light)
  for(let j=0;j<12;j++){
    const a=j*PI/6
    draw(clock,[[6*cos(a),6*sin(a),2.2],[7*cos(a),7*sin(a),2.2]],.38,silver)
  }
  const phone=group(room,307,-6,405)
  box(phone,metal,0,1,0,36,4,18,1.9)
  wire(phone,paperStack,[[-15,3,5],[-11,6,6],[10,6,6],[15,3,5]],1.7,true)
  draw(phone,[[-14,3,8],[-11,7.5,8],[9,7,8],[15,2,8]],.46,light,true)
  const hinge=[342,54,451],head=[310,83,460],base=[315,-4,453]
  wire(room,metal,[base,hinge,head],3.1)
  wire(room,black,[base,hinge,head].map(([x,y,z])=>[x+4,y,z]),1.65)
  wire(room,metal,[base,[hinge[0]-6,hinge[1]-1,hinge[2]+3],head],1.25)
  draw(room,[base.map((n,i)=>n+(i===2?5:0)),[hinge[0]-5,hinge[1]-5,hinge[2]+5]],.77,silver)
  draw(room,[[hinge[0]-4,54,454],[331,61,457],[313,79,464]],.66,light)
  for(const p of [base,hinge,head]){
    cyl(room,metal,...p,5,8)
    screw(room,p[0],p[1],p[2]+4.5)
    ring(room,dark,p[0],p[1],p[2]+4.5,4.4,.6,16)
    draw(room,[[p[0]-4,p[1],p[2]+4],[p[0]-3,p[1]+4,p[2]+4],[p[0],p[1]+5,p[2]+4]],.62,light,true)
  }
  const hood=group(room,298,67,463)
  hood.rotation.set(.36,0,-.65)
  lift(hood,shade('#83835a','#625d47',null,.28,'#837b57',.49),0,4,0,6,25,18)
  ellipse(hood,0,-9,0,19,19,light,.68)
  ellipse(hood,0,-9.5,0,18,18,dark,.49,1.45,4.81)
  lift(hood,metal,0,18,0,4,16)
  draw(hood,[[4,26,1],[4,17,0],[4,8,0]],.58,dark)
  ellipse(hood,0,16.4,0,6.2,6.2,dark,.69)
  draw(hood,[[-4,19,3],[-4,12,5],[-7,8,6]],.75,light,true)
  draw(hood,[[-13,-5,9],[-9,4,6],[-5,8,7]],.71,light)
  wire(room,black,[base,[309,-4,463],[292,-8,475],[282,-75,466],[283,-175,428],[274,-176,384]],1.41,true)
}

function chair(room){
  const swivel=group(room,316,-75,144)
  swivel.rotation.y=.55
  const steel=shade('#8b8c90','#373436','#ddce91',.46)
  const leather=shade('#71684d','#3e3830','#b4a76c',0,'#554e3b',.55)
  const seat=box(swivel,leather,0,0,0,87,12,67,5)
  draw(seat,[[-44,1,28],[-41,5,34],[-28,6.2,34],[-13,5,34]],.75,light,true)
  draw(seat,[[-40,-5,33],[-21,-6,34],[30,-6,34],[43,-3,32]],.54,silver,true)
  draw(seat,[[-43,1,-29],[-44,3,-18],[-44,2,9],[-44,-1,28]],.82,light,true)
  draw(seat,[[-43,-1,-26],[-44,-2,6],[-42,-2,31],[-11,-2,34],[38,-2,33]],.81,dark,true)
  box(swivel,black,0,-8,0,63,5,39,2)
  const extension=178+swivel.position.y-76
  const base=group(swivel,0,-extension,0)
  lift(swivel,metal,0,-37-extension/2,0,4.5,54+extension)
  lift(base,steel,0,-46,0,6,31)
  draw(swivel,[[-3,-16,3.6],[-3,-28-extension,3.6]],.61,light)
  for(let i=0;i<5;i++){
    const leg=group(base)
    leg.rotation.y=2*PI*i/5+.3
    wire(leg,metal,[[0,-59,0],[32,-66,0],[48,-66,0]],4,true)
    draw(leg,[[2,-55,0],[24,-60,0],[46,-62,0]],.78,silver)
    draw(leg,[[2,-58,4],[24,-63,4],[46,-66,4]],.57,dark)
    cyl(leg,black,48,-69,3,7,7)
    screw(leg,48,-70,7)
    ring(leg,silver,48,-69,7,3.8,.6,16)
  }
  wire(swivel,steel,[[1,-9,4],[-32,-14,20],[-51,-11,18],[-62,49,6]],4.1,true)
  draw(swivel,[[-53,-9,21],[-58,13,18],[-65,49,9]],.85,light,true)
  const back=group(swivel,0,-2,-9)
  box(back,linen,-47,63,7,16,55,77,7).rotation.z=.24
  const pad=box(back,shade('#463d3c','#292527',null,0,'#362f2b',.74),-49,63,9,17,57,75,7)
  pad.rotation.z=.24
  draw(pad,[[-8,18,-34],[-8,26,-31],[-8.5,27,-10],[-8.5,27,28],[-8,18,35]],.88,dark,true)
  draw(pad,[[-8,24,-31],[-8,19,-33],[-8.5,3,-33],[-8,-17,-34],[-7,-25,-32]],1.12,light,true)
  draw(pad,[[-8,23,-30],[-8.8,15,-30],[-9,-9,-30],[-8,-18,-31],[-8,-26,-29]],1.87,bronze,true)
  draw(pad,[[-4,24,-36],[-5,14,-36],[-5,-9,-36],[-3,-22,-36]],2.65,bronze,true)
  draw(pad,[[-3,25,-36],[-4,16,-37],[-4,0,-37],[-2,-18,-37]],.84,light,true)
  draw(pad,[[-7,26,-33],[-8.6,14,-32],[-8.8,1,-30],[-8.7,-17,-28],[-7,-24,-32]],1.12,light,true)
  draw(pad,[[-8,25,-27],[-9,11,-26],[-9,-8,-24],[-8.2,-22,-22]],2.3,bronze,true)
  draw(pad,[[-8.5,22,26],[-8.5,12,26],[-8.5,-17,28],[-8,-26,23]],.55,dark,true)
  wire(swivel,metal,[[-20,-12,31],[-8,-18,36],[4,-18,46]],1.68)
  draw(swivel,[[-33,3,-32],[-41,1,-30],[-42,-2,-29]],.55,light,true)
}
function cityMap(p){
  const map=group(p,-316,0,202)
  map.rotation.y=PI/2
  panel(map,shade('#58749e','#435779','#e5e4b9'),-47,85,0,328,246,3,5)
  draw(map,[[-210,-37,2],[114,-37,2],[114,208,2],[-210,208,2],[-210,-37,2]],1)
  const plan=([x,y])=>[(x-295)*1.38-42,(485-y)*.84,2.35]
  const river=ink('#3f749b'),road=ink('#c25237'),alley=ink('#6f5641')
  const lane=ink('#a18d69'),rail=ink('#9d4b2d')
  const streets=[
    [river,[[186,440],[259,406],[264,399],[279,399],[296,379],[297,361],[321,356],[329,340],[365,328]]],
    [road,[[171,457],[240,419],[273,409],[293,394],[300,374],[326,364],[347,362],[357,349]]],
    [road,[[223,310],[247,314],[269,335],[286,342],[297,326],[315,347],[335,342]]],
    [river,[[221,387],[267,410],[309,404],[347,409],[375,419]]],
    [alley,[[252,425],[282,407],[311,400],[319,402],[340,377],[367,374]]],
    [alley,[[240,333],[289,291],[302,300],[301,315],[311,315],[316,289],[348,262]]],
    [road,[[268,273],[291,261],[303,280],[315,288],[317,309],[350,318]]],
    [river,[[313,403],[331,405],[353,406],[360,433],[355,445],[360,477]]],
    [alley,[[365,266],[346,312],[345,347],[339,404],[345,429],[368,441]]],
    [lane,[[261,249],[249,273],[246,306],[255,313],[245,351],[248,406],[232,421],[227,446]]],
    [road,[[182,339],[212,331],[241,339],[247,350],[242,363],[219,370],[204,394],[190,397]]],
    [river,[[336,228],[324,263],[301,282],[297,298],[293,308],[295,329],[310,329],[335,305],[362,306]]],
    [lane,[[190,278],[230,273],[253,289],[275,296],[285,293],[292,264],[305,256],[325,262],[326,283]]],
    [lane,[[259,301],[266,305],[265,320],[283,316],[298,320],[301,345],[323,349]]],
    [alley,[[275,238],[292,267],[299,264],[312,283],[327,295],[349,283],[358,288]]],
    [lane,[[373,289],[366,318],[334,342],[331,352],[338,373],[336,384],[334,406]]],
    [road,[[264,331],[271,317],[304,311],[326,289],[357,277]]],
    [lane,[[168,400],[181,394],[202,405],[240,393],[244,410],[279,396],[310,398]]],
    [rail,[[264,414],[274,425],[293,423],[331,399],[347,408],[352,423],[377,425]]],
    [river,[[250,418],[279,405],[296,394],[303,366],[318,364],[330,359],[359,334]]]
  ]
  const rand=seed(210)
  for(const [mat,pts] of streets){
    const path=[]
    for(let i=0;i<pts.length-1;i++){
      const [x,y]=pts[i],[a,b]=pts[i+1]
      const n=Math.ceil(Math.hypot(a-x,b-y)/4)
      for(let j=0;j<n;j++)path.push(plan([x+(a-x)*j/n+rand()*.92,y+(b-y)*j/n+rand()*1.48]))
    }
    path.push(plan(pts.at(-1)))
    draw(map,path,mat===lane?.43:mat===river?.7:.58,mat)
    if(mat===road||mat===alley)for(const [x,y] of pts.slice(2,-1)){
      if(rand()<.31){
        const [a,b]=plan([x,y])
        ring(map,rail,a,b,2.73,1.62,.62,10)
        draw(map,[[a+2,b+2,2.7],[a+6,b+2,2.7]],.67,rail)
      }
    }
  }
  const parks=ink('#435f42')
  for(const [x,y,s] of [[358,301,17],[271,250,9],[321,341,10],[224,403,7],[290,278,6]]){
    for(let j=0;j<9;j++)draw(map,Array.from({length:13},(_,i)=>{
      const dx=(i/6-1)*(1-j*.04)
      const dy=.28*dx+.4*sin(i*1.5+j*.27)+.24*rand()
      return plan([x+s*dx+rand()*2,y+s*(j*.07-.48+dy)])
    }),.59,parks)
  }
  draw(map,[[33,81,2.5],[34,99,2.5],[93,99,2.5],[93,81,2.5],[32,81,2.5]],.62,alley)
  text(map,'TOKYO',59,91,2,4)
  text(map,'METRO',59,84,2,4)
  for(let j=0;j<5;j++)for(let i=0;i<7;i++){
    draw(map,[[-40+i*13,32+j*6.5,2],[-36+i*13,32+j*6.5,2]],1.13,road)
  }
  const lamp=group(p,-251,109,67)
  lift(lamp,black,0,-284,0,18,6)
  lift(lamp,metal,0,-157,0,3.8,255)
  draw(lamp,[[2,-228,3],[3,-148,3],[3,-31,3]],.83,silver)
  wire(lamp,metal,[[0,-33,0],[0,-14,4],[0,-8,28],[0,47,33]],3.8,true)
  const shadeTop=group(lamp,0,0,33)
  lift(shadeTop,shade('#506991','#28324a'),0,33,0,23,73,49)
  lift(shadeTop,black,0,-3,0,48,2)
  ellipse(shadeTop,0,-4,0,50,49,dark,.94)
  ellipse(shadeTop,0,-3.8,0,50.2,49.5,light,.59,1.74,3.38)
  ellipse(shadeTop,0,69.5,0,23.4,23.4,dark,.91)
  draw(shadeTop,[[-23,68,0],[-32,45,2],[-48,-1,10]],.76,silver)
  draw(shadeTop,[[22,69,7],[29,50,9],[43,10,11],[47,-3,12]],.87,dark)
  draw(shadeTop,[[2,-4,46],[2,-4,2],[9,-4,-38]],.72,dark)
  wire(shadeTop,metal,[[-27,-2,0],[-27,-46,1]],1.23)
  lift(shadeTop,metal,-27,-46,1,1.95,8)
}
function blanket(scene){
  const quilt=paint('#272425',{region:'set',shadow:'#1b191d',spec:.05,wash:'#242224',washStrength:.89})
  const top=paint('#292629',{region:'set',shadow:'#1b191d',spec:.03,wash:'#262527',washStrength:.83})
  const creases=[[.22,.47,3.2,.21],[.43,.54,2.2,.17],[.70,.52,4.9,.23],[.79,.68,3.2,.14],[.91,.27,3.6,.18]]
  const pleat=(u,v)=>u+v*.66+.009*sin(v*28+u*8)+.005*cos(v*51-u*14)
  function fold(u,v){
    const x=-12+u*343-36*v+sin(v*34+u*28)*2
    const z=521+311*v+3*sin(u*23)+6*cos(u*6.5)-15*u
    let h=-93-26*v-6*Math.exp(-u*7)+1.2*cos(23*u-2*v)+1.1*sin(15*u+4*v)+8*Math.sin(48*u+v*14)*v
      -2*Math.exp(-((u-.424)**2)*48)+14*T.MathUtils.smoothstep(u,.5,.97)
    for(const [start,width,height] of creases){
      const wave=(u-pleat(start,v))/(.02+v*.013)
      h+=height*Math.exp(-wave*wave-v/width)
    }
    return [x,h,z]
  }
  const bed=group(scene)
  box(bed,black,149,-156,669,348,48,304,8)
  box(bed,quilt,149,-125,669,348,28,304,9)
  const cover=surface(scene,top,164,60,fold)
  const edgeLoad=Float32Array.from({length:cover.geometry.attributes.position.count},(_,i)=>{
    const u=(i%165)/164,v=Math.floor(i/165)/60
    let amount=.79*Math.exp(-v*50)*(.82+.18*cos(u*32))
    for(const [start,,,end] of creases){
      const delta=(u-pleat(start,v))/.011
      amount+=.73*Math.exp(-delta*delta)*(1-T.MathUtils.smoothstep(v,end*.28,end))
    }
    return Math.min(1,amount)
  })
  cover.geometry.setAttribute('undertone',new T.BufferAttribute(edgeLoad,1))
  glazeColor(cover,'#7385ae')
  for(const side of [0,1])surface(bed,quilt,32,6,(u,v)=>{
    const [x,y,z]=fold(side,u)
    return [x+7*sin(v*PI)*(side*2-1),y-v*41,z]
  })
  for(const end of [0,1])surface(bed,quilt,164,7,(u,v)=>{
    const [x,y,z]=fold(u,end)
    return [x,y-v*53,z+(end?1:-1)*7*sin(v*PI)]
  })
  draw(bed,Array.from({length:72},(_,i)=>{
    const [x,y,z]=fold(i/71,.004)
    return [x,y+.6,z]
  }),.38,light,true)
  for(const [start,,,end] of creases){
    draw(bed,Array.from({length:25},(_,i)=>{
      const v=end*i/24
      const [x,y,z]=fold(pleat(start,v)-.005,v)
      return [x,y+.5,z]
    }),.36,silver,true)
    draw(bed,Array.from({length:11},(_,i)=>{
      const v=end*(.12+i/35)
      const [x,y,z]=fold(pleat(start,v)-.007,v)
      return [x,y+.68,z]
    }),.39,light,true)
    draw(bed,Array.from({length:12},(_,i)=>{
      const v=end*i/25
      const [x,y,z]=fold(pleat(start,v)+.021,v)
      return [x,y+.77,z]
    }),.48,dark,true)
  }
  draw(bed,Array.from({length:32},(_,i)=>{
    const [x,y,z]=fold(.001,i/110)
    return [x-.5,y+.24,z]
  }),.45,silver)
  draw(bed,Array.from({length:20},(_,i)=>{
    const [x,y,z]=fold(.006+.009*sin(i*.39),.031+i/167)
    return [x-.14,y+.6,z]
  }),.39,light)
  batchHardware(bed)
}

export default function createNightroom(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(2*Math.atan(408/f)*180/PI,1456/816,1.2,7600)
  camera.position.z=f
  const target=V(0,25,640)
  camera.lookAt(target)
  const animate=[]
  city(scene,animate)
  const room=group(scene)
  shell(scene,room,animate)
  const tube=tv(scene,room,animate)
  sofa(room)
  table(room)
  desk(room)
  chair(room)
  cityMap(room)
  blanket(scene)
  batchHardware(room)
  const expose=televisionLight(room,tube,receivers)
  const update=t=>{
    const level=.965+.044*sin(t*6.9)+.035*cos(t*13+.33)+.024*sin(t*23.17)
    expose(level)
    for(const motion of animate)motion(t,level)
  }
  update(0)
  const cameraBounds=new T.Box3(V(-296,-70,66),V(354,366,967))
  return {scene,camera,target,update,cameraBounds}
}
