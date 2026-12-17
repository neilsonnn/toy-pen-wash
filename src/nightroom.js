import * as T from 'three'
import {group,box,cyl,wire,line,ink,paint,ring,text,screw,batchHardware} from './drawing-kit.js'
import {glazeColor} from './paint.js'
import {televisionLight} from './nightroom-light.js'
import {city} from './nightroom-city.js'

export const scale=.00155,paper='#1f1d21',shadowZoom=1.62
export const lighting=[-156,31,'#343752','#ffe5b1',.76,.55,.11]
export const style={cast:.52,grain:.51,wet:.5,backwash:.39,brush:'flat',brushSize:1.34,
  rough:.95,scrawl:1.17,warp:.52,nib:.84,density:.97,inkTint:.77,breaks:.124,
  bleed:.64,underwash:.68,registration:.49,pen:'#18131a',paperPickup:.21}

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
const linen=shade('#898a75','#373438','#d9d5ac')
const moss=shade('#506352','#25212c','#8cb694')
const paperStack=shade('#8a8ba0','#292431','#ffe4c2')
const blue=shade('#50668c','#24212b','#e4dab0',0,'#242226',0.24)
const gray=shade('#53627c','#29242b','#6d6461',0,'#242226',0.44)
const rust=shade('#863c3a','#37242b','#e87f55')
const mapLight={screen:'#d7d1a8',sky:'#4d6f9a',shade:'#354e6f'}
const windowBlue={sky:'#4568a1',shade:'#242225'}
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

function drape(scene,left,animate){
  const curtain=group(scene)
  const cloth=paint(left?'#353039':'#38313a',{region:'set',shadow:left?'#29232e':'#282227',spec:0,wash:'#292629',washStrength:.44})
  const top=left?[-317,-158,367]:[190,288,366]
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
    const amount=Float32Array.from({length:p.count},(_,i)=>{
      const x=p.getX(i),y=p.getY(i)
      return .79*(1-T.MathUtils.smoothstep(y+.12*x+2*sin(x*.19),82,88))
    })
    drape.geometry.setAttribute('undertone',new T.BufferAttribute(amount,1))
    glazeColor(drape,'#8b9ec1')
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
  const shadow=paint('#242324',{region:'set',wash:'#201f21',spec:0,ink:false})
  const wood=shade('#534d49','#4b4440',{sky:'#504845',shade:'#413c38'},0,'#514a46',.72)
  box(set,wall,0,457,-14,697,172,28)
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
    const layer=box(set,i===0?wall:charcoal,-13,374-i*9,37,601,11,47)
    if(i===2)draw(layer,[[-294,-5,24],[-121,-4.6,24],[77,-5.2,24],[213,-5,24],[298,-5,24]],.83,blueSteel)
  }
  // Slender channel of the sliding windows, with a dry reflected edge.
  box(set,wall,0,368,-4,650,32,23)
  box(set,ash,0,354,-4,625,5,18)
  draw(set,[[-287,351,6],[-175,351,6],[-66,351.4,6],[86,351,6],[289,351,6]],.8)
  draw(set,[[-146,353.1,6],[-97,353,6],[-25,353.6,6],[67,353,6],[160,353,6]],.64,blueSteel)
  for(const x of [-296,-259,-221,-184,-159,196,227,252,278]){
    ring(set,black,x,349,31,7,1.84,14)
    draw(set,[[x-7,351,33],[x-6,356,33],[x-2,357,33]],.64,silver,true)
  }
  box(set,charcoal,293,144,41,28,849,96)
  box(set,wall,354,123,-10,75,750,22)
  box(set,wall,323,77,6,47,673,19)
  box(set,wall,348,137,-6,35,635,36)
  panel(room,shade('#456493','#354d68',mapLight),-326,107,182,11,594,364,8)
  // Vary the spacing across a single plaster face. A denser grid at the
  // height of the articulated lamp keeps its long cast shadow connected.
  const spacing=(segments)=>{
    const out=[segments[0][0]]
    for(const [a,b,n] of segments)for(let i=1;i<=n;i++)out.push(a+(b-a)*i/n)
    return out
  }
  const rows=spacing([[-190,-110,10],[-110,144,91],[144,404,22]])
  const columns=spacing([[-7,317,47],[317,756,157],[756,1013,22]])
  surface(room,shade('#5574a4','#354f7f',windowBlue),columns.length-1,rows.length-1,
    (u,v)=>[373,rows[Math.round((1-v)*(rows.length-1))],columns[Math.round(u*(columns.length-1))]])
  box(set,black,10,436,492,856,68,1040)
  // The worktop cuts the cool light below the wall cabinets.
  box(set,charcoal,362,-90,317,19,162,236)
  // Return wall carrying a ceiling track and a heavy curtain, tied back
  // where the entrance opens into the sitting area.
  box(set,shadow,-381,111,438,95,578,27)
  box(set,shadow,-355,85,389,68,540,45)
  box(set,charcoal,-241,395,422,223,14,32)
  surface(set,shadow,43,37,(u,v)=>{
    const y=392-v*397
    const edge=-168-124*v+1.8*sin(15*v)
    return [T.MathUtils.lerp(-353,edge,u),y,427+4*cos(12*PI*u+3*v)-6*T.MathUtils.smoothstep(v,.935,1)]
  })
  const floor=shade('#6178a2','#36343c',{sky:'#637ba3',shade:'#2c2b31'})
  panel(room,floor,0,-184,503,755,11,1020,9)
  for(let x=-350;x<363;x+=24){
    draw(set,[[x,-178,1],[x+.24,-178,380],[x,-178,1006]],.43)
    for(let z=31+(x*117+9200)%174;z<985;z+=179)draw(set,[[x,-178,z],[x+24,-178,z]],.38)
  }
  for(const x of [-150,-106,-63,22,71,143]){
    for(const z of [14,204,392]){
      draw(set,[[x,-178,z],[x+.3,-178,z+17],[x-.5,-178,z+31],[x+.6,-178,z+46]],.32,blueSteel)
    }
  }
  const rug=shade('#31313d','#1f1e23',{sky:'#2d2b34',shade:'#242224'})
  panel(room,rug,64,-177,352,392,2,338)
  for(let x=-120;x<260;x+=22){
    draw(set,[[x,-175.7,184],[x+.7,-175.7,288],[x-.8,-175.7,405],[x,-175.7,518]],.32,ink('#4d4d60'))
  }
  for(const x of [-318,350])box(set,charcoal,x,-166,276,6,23,550)
  box(set,shadow,-352,90,726,44,751,558)
  for(const z of [531,698,863]){
    box(set,shadow,-329,32,z,4,399,160,1)
    draw(set,[[-326,-163,z-80],[-326,204,z-80],[-326,230,z-80],[-326,230,z+78]],.42,ink('#242224'))
    const rail=box(set,black,-325,1,z+60,5,48,9,2)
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
  box(set,wall,-309,416,526,227,40,774)
  // The indoor air conditioner above the map.
  const ac=group(set,1,37,-47)
  box(ac,charcoal,-280,345,96,66,86,168,5)
  box(ac,shade('#435984','#2d4275'),-279,300,96,55,8,151)
  for(let i=0;i<4;i++)box(ac,black,-249,318+3*i,108,6,2,118)
  draw(ac,[[-304,323,181],[-304,386,181],[-252,386,181],[-252,300,181],[-304,300,181],[-304,323,181]],.7)
  draw(ac,[[-302,302,181],[-302,309,181],[-295,309,181],[-295,302,181]],.7)
  draw(ac,[[-247,310,54],[-247,331,54],[-247,332,155],[-247,310,155],[-247,310,54]],.94)
  for(let j=0;j<5;j++)draw(ac,[[-246,313,69+j*19],[-246,328,69+j*19]],.57)
  for(let n=0;n<3;n++)draw(ac,[[-245,313+n*4,39],[-245,313+n*4,173]],.49,blueSteel)
  draw(ac,[[-302,307,181],[-302,356,181],[-299,381,181],[-285,383,181]],.55,blueSteel)
  draw(ac,[[-278,301,181],[-279,336,181],[-278,387,181]],.54)
  draw(ac,[[-249,301,173],[-246,301,171],[-246,302,44],[-249,304,18]],.75)
  draw(ac,[[-245,308,161],[-245,310,125],[-246,310,54]],.9)
  for(const part of [...set.children]){
    if(part.material?.userData.region!=='set'&&receivers.has(part.material))room.add(part)
  }
  batchHardware(set)
  drape(scene,true,animate)
  drape(scene,false,animate)
}

// Bentwood case, convex phosphor screen and two stacked channel selectors.
function tv(scene,set,animate){
  const cabinet=shade('#645750','#3f3c41',{screen:'#90745b',sky:'#535257',shade:'#3b3737'})
  const stand=group(set,190,-94,129)
  const bin=group(set,131,-178,30)
  lift(bin,charcoal,0,27,0,19,55,14)
  lift(bin,rust,0,54,0,20,2)
  ellipse(bin,0,56,0,20,20,dark,.93)
  ellipse(bin,0,46,0,18,18,rust,.75)
  draw(bin,[[-18,50,2],[-16,36,4],[-13,14,6]],.66,bronze)
  stand.rotation.y=-.65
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
  for(const z of [-1,1]){
    draw(stand,[[-54,-9,z],[-53,-24,z],[-52.7,-32,z]],.73,bronze)
    draw(stand,[[53,-9,z],[12,-9,z],[-51,-9,z]],.45,blueSteel)
  }
  draw(stand,[[2,-26,-1],[8,-26,-1],[10,-25,-1],[16,-25,-1]],.62,bronze)
  draw(stand,[[-53,-36,1],[-12,-36.2,1],[24,-36,1],[54,-36,1]],.58,bronze)
  draw(stand,[[61,0,3],[61.5,0,-50],[62,0,-80]],.75,silver)
  const rand=seed(53),cases=[ash,pine,gray,charcoal,rust,moss,maple]
  for(let j=0;j<17;j++){
    const h=25+rand()*11
    const book=box(stand,cases[j%cases.length],-50+j*6.1,-73+h/2,-20-rand()*6,4.8,h,38,.6)
    book.rotation.z=.13*sin(j)-.18
    draw(book,[[-1.7,-h*.37,19.2],[-2,h*.48,19.2]],.57)
    if(j%3!==1)draw(book,[[1.8,-h*.31,19.3],[1.8,h*.45,19.3]],.46,bronze)
  }
  draw(stand,[[-63,1.5,3],[4,1.9,3],[65,1.4,3]],1.11,light)
  draw(stand,[[-64,-1,4.8],[-45,-1,4.85],[22,-1.3,4.8],[62,-1.1,4.8]],.62,bronze)
  draw(stand,[[62,-5,4],[62,-48,4],[62,-76,4]],.53,silver)
  draw(stand,[[60,-5,3],[60.6,-39,3.3],[60,-68,3]],.7,bronze)
  const tube=group(scene)
  tube.rotation.copy(stand.rotation)
  tube.position.copy(stand.position).add(V(0,52,3).applyQuaternion(stand.quaternion))
  const amber=emit('#e3a178'),beech=emit('#f1b688')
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
    ring(tube,dark,43,y,10,7.6,.55)
    const grip=box(tube,beech,43,y,12,4.6,16,3,.84)
    grip.rotation.z=-a
    draw(grip,[[-2,-7,1.7],[-2.2,6,1.7],[-1.6,8,1.7],[1.8,8,1.7],[2,6,1.7],[2,-7,1.7]],.54)
    draw(grip,[[-1.2,6,1.82],[-1.2,-6,1.82]],.53,light)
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
  draw(tube,[[-54,45,5],[-48,43,5],[-44,41,5],[-38,38,6]],.79)
  draw(tube,[[-54,45.5,5],[11,45.2,5],[32,45.5,5],[53,45,6]],.92,light)
  draw(tube,[[-52,36,5],[-52.5,9,5],[-52,-19,5],[-52,-41,5]],.67,light)
  draw(tube,[[-54,-46,5],[-46,-45.9,5],[-2,-46.3,5],[31,-46.1,5]],.73,light)
  for(const sign of [-1,1]){
    const end=[5+sign*40,92,-36]
    wire(tube,metal,[[4+sign*10,47,-36],end],1.25)
    draw(tube,[[4+sign*10,47,-34],[end[0],end[1],-34]],.41,bronze)
    cyl(tube,black,...end,1.8,3)
  }
  batchHardware(tube)
  // Scatter just past the convex tube, with depth testing against the
  // bezel and any passing foreground objects. Light follows the old CRT.
  const size=64,data=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    const x=Math.abs((i%size+.5)/size-.5),y=Math.abs((Math.floor(i/size)+.5)/size-.5)
    const d=(x**6+y**6)**(1/6)
    const scatter=Math.max(0,d-.20)
    data.set([255,255,255,255*Math.exp(-scatter*scatter*91)],4*i)
  }
  const map=new T.DataTexture(data,size,size)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const phosphor=new T.MeshBasicMaterial({map,color:0xffb367,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const scatter=new T.Mesh(new T.PlaneGeometry(173,174,10,10),phosphor)
  scatter.position.set(-9,-1,12.1)
  tube.add(scatter)
  const white=tube.children.find(m=>m.material===screen.material)
  white.userData.pigment=white.material.userData.pigment.slice()
  animate.push((t,level)=>{
    phosphor.opacity=.17*level*level
    white.userData.pigment[1]=.79+.27*level
    white.userData.pigment[2]=.65+.37*level
  })
  return tube
}

function sofa(room){
  const seat=group(room,-239,0,249)
  seat.rotation.y=-.143
  const cushion=(p,x,y,z,w,h,d,mat=linen,r=2.7)=>{
    const s=group(p,x,y,z)
    const g=new T.SphereGeometry(1,40,24)
    const a=g.attributes.position
    function bulge(n){return Math.sign(n)*Math.pow(Math.abs(n),1/r)}
    // The cut panels gather along the seam, especially at each corner.
    function fabric(u,v,t,lift=0){
      const gather=sin(t*15+u*5)*cos(v*11+t*3)
      return [(w*.5+lift)*u+.9*sin(7*t)+.61*gather*u,
              (h*.5+lift)*v+.76*cos(6*t+u*3)+.58*gather*v,
              (d*.5+lift)*t+.44*sin(u*13+v*5)*t]
    }
    for(let i=0;i<a.count;i++){
      const [u,v,t]=[a.getX(i),a.getY(i),a.getZ(i)].map(bulge)
      a.setXYZ(i,...fabric(u,v,t))
    }
    g.computeVertexNormals()
    s.add(new T.Mesh(g,mat))
    // Seat piping hugs each cushion. Project the stitch onto the same
    // superellipsoid and give the welt a small rise above the cloth.
    s.welt=(pts,size=.7,ink=dark)=>{
      const arc=new T.CatmullRomCurve3(pts.map(([u,v,t])=>V(u,v,t)))
      const seam=arc.getPoints(pts.length*4).map(({x,y,z})=>{
        const power=2*r
        const scale=(Math.abs(x)**power+Math.abs(y)**power+Math.abs(z)**power)**(-1/power)
        const u=x*scale,v=y*scale,t=z*scale
        return fabric(u,v,t,.37)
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
    const back=cushion(seat,-53,-48,z,59,84,107,linen,2.15)
    back.rotation.z=.27
    back.rotation.y=.04*sin(j)
    back.welt([[-.1,1,.97],[.65,1,.95],[1,.67,.92],[1,.13,.9],[1,-.26,.91],[1,-.72,.93],[.8,-1,.88]],.66)
    back.welt([[.03,1,-.99],[.13,1,.1],[.05,1,.95]],.66)
    back.welt([[1,-.84,-.78],[1,-.77,-.61],[1,-.71,.18],[1,-.67,.67],[1,-.82,.74]],.94)
    back.welt([[1,-.61,-.63],[1,-.75,-.62],[1,-.95,-.68]],.6)
    back.welt([[.96,-.64,.77],[1,-.42,.86],[.96,-.36,.84]],.62)
    if(j===0)back.welt([[.72,.94,-.92],[.96,.83,-.93],[1,.2,-.92],[1,-.6,-.95]],.66)
    const pad=cushion(seat,10,-98,z,134,36,104,linen,2.45)
    pad.welt([[1,.82,-1],[1,.68,-.45],[1,.69,.66],[1,.8,1],[.53,.76,1],[-.2,.9,1]],.75)
    pad.welt([[1,-.96,-.88],[1,-.98,-.52],[1,-.88,.4],[1,-.96,.72],[.95,-.92,1]],1.4)
    pad.welt([[1,-.71,.67],[1,-.31,.61],[1,.06,.62]],.83)
    pad.welt([[1,-.79,-.33],[1,-.52,-.29],[1,-.25,-.3]],.59)
    pad.welt([[1,-.68,-.36],[1,-.4,-.34]],.54)
    const roll=cushion(seat,-22,-76,z,46,24,105,linen,3.1)
    roll.welt([[1,.63,-1],[1,.8,-.4],[1,.75,.7],[.9,1,1],[1,-.19,1],[.7,-.81,1]],.62)
    pad.welt([[1,-.77,.82],[1,-.2,.77],[1,.1,.61]],.76)
    draw(seat,[[73,-136,z+27],[73.2,-131,z+26],[73.3,-128,z+27]],.49)
  }
  for(const s of [-1,1]){
    if(s===1){
      const arm=cushion(seat,-17,-105,153,157,88,39,black,4.7)
      arm.welt([[.98,.88,.78],[1,.82,.86],[1,.59,.85],[1,-.36,.91],[1,-.97,.83]],1.12)
      arm.welt([[1,.83,.95],[.95,.97,.8],[1,.92,-.78]],.65,silver)
      arm.welt([[1,.52,.78],[1,.63,.92],[.96,.75,.96]],.79)
      const piping=cushion(seat,64,-105,153,11,84,36,moss,4)
      piping.welt([[1,-.95,.54],[1,-.42,.47],[1,.35,.55],[1,.92,.35]],.65)
      piping.welt([[1,-.43,.43],[1,-.22,-.12],[1,-.18,-.72]],1.4)
      const trim=cushion(seat,-17,-67,154,161,13,42,charcoal,4.3)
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
  const pillow=cushion(seat,-55,-39,145,49,68,64,moss,2.84)
  pillow.rotation.z=.41
  pillow.rotation.x=.1
  pillow.welt([[-.9,1,.83],[.48,1,.9],[.98,.89,.84],[1,.37,.83],[1,-.9,.79]],.84)
  pillow.welt([[.67,-.45,1],[.83,-.51,1],[.84,-.77,1]],.72)
  pillow.welt([[-.6,.91,1],[.08,.79,1],[.37,.43,1]],.65)
  pillow.welt([[-.81,.81,1],[-.89,.93,.97],[-.69,.99,.89],[-.48,.98,.94]],.56,light)
  pillow.welt([[.55,-.43,1],[.78,-.56,1],[.94,-.57,1]],.63)
  pillow.welt([[.34,.96,.77],[.75,.94,.86],[.91,.38,.87],[.82,-.38,.96]],.83)
  const loose=cushion(seat,-9,-65,109,74,27,71,moss,1.7)
  loose.rotation.z=-.34
  loose.welt([[-1,1,.45],[-.7,1,.41],[.4,1,.45],[1,.55,.43],[1,.12,.51]],.76)
  loose.welt([[-.99,.2,1],[-.7,.02,1],[-.5,-.43,1]],.57)
  loose.welt([[-.85,.62,.49],[-.71,.52,.58],[-.53,.26,.63]],.72)
  draw(seat,[[74,-112,144],[74,-112,89],[74,-111,0],[74,-108,-149]],1.1)
}

function table(room){
  const top=group(room,-20,-100,277)
  const oak=shade('#965730','#3a2d31','#e28957')
  panel(top,oak,0,-3,0,151,6,178,2.7)
  box(top,charcoal,0,-7,0,151,3,178)
  draw(top,[[-76,-1,90],[75,-1,90]],.53,light)
  draw(top,[[-76,-6,90],[75,-6,90]],.88,dark)
  for(const x of [-65,65])for(const z of [-70,61]){
    lift(top,metal,x,-42,z,4,70,2).rotation.z=.00099*x
    draw(top,[[x+2,-11,z+3],[x+4,-74,z+2]],.44,light)
  }
  draw(top,[[-75.5,0,-89],[75,0,-89],[76,0,89],[-76,-.3,89],[-75.5,0,-89]],1.05)
  const mug=group(top,-22,0,-54)
  lift(mug,shade('#d06b3d','#934a37','#ffa361'),0,10.5,0,8.2,21.5,7)
  lift(mug,black,0,21.5,0,6.5,1)
  ellipse(mug,0,21.5,0,7.8,7.8,dark,.81)
  ring(mug,shade('#eca676','#955c4d','#fff1be'),7.3,11,0,5.3,1.55)
  draw(mug,[[6,16,1.8],[11.8,14,1.8],[13,11,1.8],[12,7,1.8]],.59,light,true)
  draw(mug,[[2,5,7],[5,4,5.4],[7,6,3]],.77,light)
  draw(mug,[[-6,15,5.4],[-5,12,6.2],[-6,7,5]],.63)
  draw(mug,[[6,15,5.8],[3,13,8],[3,9,8],[6,8,5.7]],.89,glint,true)
  ellipse(mug,0,.4,0,7.1,7,dark,.57)
  ellipse(mug,0,21.92,0,7.48,7.48,light,.45,.02,1.5)
  draw(mug,[[4,15,7.2],[3,14,7.9],[1,12,8.2],[2,8,7.9],[5,6,6.6]],.46,light,true)
  // Remote control with a ribbed end.
  const remote=group(top,-44,3,26)
  remote.rotation.y=-.035
  box(remote,charcoal,0,0,0,34,5.5,19,2)
  for(const x of [-11,-8,-5,0,3,6])box(remote,ash,x,3,-1,1.2,.7,12)
  box(remote,metal,15,1,0,3,5,16,1)
  draw(remote,[[12,2,9.6],[15,2.5,9.6],[16.9,.4,8.7],[15,-1.9,9.3]],.62,light,true)
  draw(remote,[[-16,.5,9.9],[.6,.28,9.8],[14,.45,9.9]],.58)
  const letters=group(top,6,1,32)
  letters.rotation.y=-.23
  for(const x of [-7,7]){
    box(letters,shade('#c77954','#543830','#ffac7e'),x,0,0,13.6,1.6,27)
    draw(letters,[[x-7,1,-14],[x-7,1,14],[x+7,1,14],[x+7,1,-14]],.53)
  }
  for(let i=-3;i<4;i++)draw(letters,[[.5,1,i*3],[11,1,i*3]],.42)
  box(letters,linen,11,2,-14,12,1,19)
  for(const row of [1.6,3,8])draw(letters,[[-10,1.45,row-1],[-5,1.62,row],[-2,1.6,row-.4]],.55)
  draw(letters,[[.2,2,-14],[.1,1.1,1],[.3,1.24,13]],.74)
  draw(letters,[[6,2.7,-7],[7,2.76,-9],[12,2.74,-10],[15,2.8,-9]],.49)
  box(top,moss,40,2,32,38,4,44)
  draw(top,[[22,4,52],[58,4.3,52],[58,4,24]],.77,light)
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
  const keys=group(room,-181,-75,321)
  keys.rotation.y=.44
  box(keys,shade('#aaa591','#6b707d',{screen:'#c8bba5',sky:'#a29995',shade:'#88837e'}),0,0,0,43,7,14,1.5)
  keys.rotation.x=.085
  keys.rotation.z=.05
  draw(keys,[[-21,3.6,7.3],[21,3.6,7.3]],.57)
  draw(keys,[[-13,-3,7.3],[-13,3.5,7.3]],.56)
  for(let i=-3;i<=3;i++)box(keys,black,6*i,3.8,0,3,1,7)
  const lead=[V(21,1,0).applyQuaternion(keys.quaternion).add(keys.position).toArray(),
    [-144,-77,304],[-134,-96,284],[-128,-143,230],[-108,-174,137],[-45,-176,164]]
  wire(room,metal,lead,1.42,true)
  draw(room,lead.map(([x,y,z])=>[x-.62,y+.39,z+1.23]),.46,silver,true)
  wire(room,metal,[[-45,-176,164],[55,-176,165],[112,-175,159],[132,-164,137],[158,-119,139]],.92,true)
}

function desk(room){
  const rand=seed(16)
  const bureau=group(room,286,-5,232)
  bureau.rotation.y=-PI/2
  const navy=shade('#395a9a','#222637','#3b4154')
  box(bureau,charcoal,123,-4,-40,249,8,80,1.8)
  box(bureau,black,207,-86,-39,78,164,74)
  box(bureau,shade('#455570','#303146',null,0,'#37445e',.75),83,-15,-40,165,15,79)
  box(bureau,black,2,-87,-66,6,168,7)
  box(bureau,charcoal,0,-84,-65,6,139,19)
  box(bureau,charcoal,121,-86,-72,242,132,3)
  box(bureau,shade('#46414a','#26242a',{sky:'#3e3b41',shade:'#2e2b30'}),39,-85,-48,4,129,37)
  for(let y=-25;y>=-149;y-=43){
    const drawer=box(bureau,black,207,y,0,77,41,3)
    cyl(bureau,ash,203,y+8,2,2.5,4)
    draw(drawer,[[-38,20,2],[-38,-20,2],[5,-20.1,2],[38,-20,2]],.58)
  }
  cyl(bureau,metal,105,-15,0,3.3,5)
  draw(bureau,[[0,0,0],[85,-.4,.5],[247,0,.4]],.97,silver)
  draw(bureau,[[168,-6,1],[168,-70,1],[168,-138,1]],.63,silver)
  draw(bureau,[[1,-171,-63],[1,-132,-63],[1,-61,-63],[1,-7,-63]],.57,blueSteel)
  wire(bureau,black,[[4,-5,-65],[3,-130,-47],[14,-157,-61],[83,-162,-68]],1.45,true)
  wire(bureau,black,[[11,-8,-64],[9,-144,-55],[21,-150,-56],[71,-172,-63]],1.24,true)
  draw(bureau,[[102,-16,3],[104,-13,3],[106,-12,3]],.52,light,true)
  draw(bureau,[[1,-8,.8],[1,-23,.8],[91,-23,.8],[165,-23.5,.8],[165,-8,.8]],.72)
  // Open shelves bolted into the wall, with a narrow blue return at the back.
  const rack=group(room,334,-5,348)
  rack.rotation.y=-PI/2
  const enamel=ink('#4d6ba6')
  box(rack,navy,-91,79,-19,3,158,40)
  box(rack,charcoal,91,130,-19,3,55,40)
  for(const y of [0,49,91,119,158])box(rack,navy,y<158?-45:0,y,-19,y<158?91:183,3,40)
  box(rack,navy,46,104,-19,92,3,40)
  box(rack,blue,-45,79,-33,91,158,1)
  box(rack,navy,0,79,-20,3,158,41)
  const bindings=['#485474','#434852','#57383e','#695348','#686553','#2d3341','#424b68','#535c64','#563d33']
    .map((shadeColor,i)=>shade(shadeColor,'#242126',{sky:shadeColor,shade:new T.Color(shadeColor).multiplyScalar(i%3===0?.43:.53)}))
  for(const [y,left,right,books] of [[2,-89,-3,43],[51,-89,-4,38],[93,-88,-3,23],[121,-87,-2,33],[106,4,90,48]]){
    for(let x=left;x<right-2;){
      const w=Math.min(right-x,2.9+rand()*5.3),h=books*(.74+rand()*.26)
      const book=group(rack,x+w/2,y+h/2,-11-rand()*3)
      book.rotation.z=rand()<.17?.13:0
      box(book,bindings[Math.floor(rand()*bindings.length)],0,0,0,w-.42,h,27)
      const title=rand()
      draw(book,[[-w*.43,-h*.49,13.74],[-w*.44,h*.08,13.78],[-w*.42,h*.5,13.74],[w*.38,h*.5,13.74]],.48)
      if(title<.47){
        draw(book,[[-w*.43,h*.26,13.9],[w*.41,h*.26,13.9]],.44,blueSteel)
        draw(book,[[-w*.43,-h*.34,13.9],[w*.41,-h*.34,13.9]],.38,bronze)
      }
      if(title>.58)for(let j=0;j<4;j++){
        const row=h*(.32-j*.068)
        draw(book,[[w*.03,row,13.83],[-w*.12,row-1,13.83],[w*.18,row-1.3,13.83]],.38,j===2?bronze:blueSteel)
      }
      x+=w
    }
  }
  for(const h of [49,91,119,158])draw(rack,[[-91,h,1],[h===158?91:0,h,1]],.74,enamel)
  for(const x of [-92,-1,1,91]){
    const h=x>0?104:3
    draw(rack,[[x,h,2],[x+.36,(h+158)/2,2.5],[x,158,2]],.96)
    draw(rack,[[x-1,h+2,2.45],[x-1,h+29,2.45],[x-.82,158,2.45]],.45,enamel)
  }
  draw(rack,[[92,104,-38],[92,104,1],[92,159,1],[92,159,-37]],.81)
  draw(rack,[[0,104,2],[37,104,2],[91,104,2],[91,158,2],[-1,158,2],[-90,158,2],[-91,91,2]],1.06,enamel)
  for(const h of [91,104,119,158]){
    const x=h===104?4:-88
    draw(rack,[[x,h+1,2.6],[x+27,h+1,2.6],[x+51,h+1.27,2.6]],.39,blueSteel)
  }
  draw(rack,[[2,102,1],[2,99,1],[24,99,1],[52,99,1],[57,102,1]],.66)
  for(const [x,y] of [[14,102],[25,96],[10,83],[21,74],[32,80],[8,65],[29,61],[23,50],[36,46],[17,36],[28,28]]){
    const w=11+4*rand(),h=14+6*rand()
    const memo=box(rack,shade('#5175a4','#31456a',null,0,'#426696',.83),x,y*.855,-6+rand()*4,w,h,1)
    memo.rotation.z=(rand()-.5)*.45
    draw(memo,[[-w/2,h/2,.7],[-w/2,-h/2,.7],[w/2,-h/2,.7],[w/2,h/2,.7],[-w/2,h/2,.7]],.62)
    cyl(memo,metal,0,6,1,1,1,10)
    if(y%2)for(const row of [3,1,-1])draw(memo,[[-w*.38,row,1],[w*.22,row-.2,1]],.35,blueSteel)
  }
  for(let i=0;i<4;i++)box(rack,navy,-50,161+3*i,-12,44,2.5,24).rotation.y=.04*i
  for(const x of [-29,5]){
    lift(rack,metal,x,174,-11,5,15,1)
    lift(rack,ash,x,167,-11,2,6,4)
    lift(rack,black,x,182,-11,1,4,4)
    draw(rack,[[x-3,179,-7],[x-1,175,-7],[x-1,170,-9]],.58,silver)
    draw(rack,[[x-4,184,-10],[x,184,-7],[x+1,182,-7]],.78,light)
  }
  for(const [y,z,h] of [[116,41,39],[128,105,39],[74,83,21]]){
    box(room,gray,372,y,z,1,h,37)
    draw(room,[[371,y+h/2,z-18],[371,y-h/2,z-18],[371,y-h/2,z+18],[371,y+h/2,z+18],[371,y+h/2,z-18]],.63)
  }
  // Desk accessories, pens, telephone and jointed reading lamp.
  for(let j=0;j<3;j++)box(bureau,volumes[j],23,3+j*5,-32,37,5,34)
  box(bureau,metal,95,2.8,-27,37,6,25,2)
  wire(bureau,metal,[[78,6,-18],[81,8,-18],[98,9,-18],[109,7,-18],[111,4,-18]],2.8,true)
  for(const x of [76,114])lift(bureau,metal,x,4,-20,2,8)
  lift(bureau,linen,210,9,-28,9,18)
  for(let i=0;i<6;i++){
    wire(bureau,volumes[i],[[206+i,10,-28+i],[200+4*i,28+7*rand(),-29+i]],1.33)
  }
  ellipse(bureau,210,18,-28,9.35,9.35,dark,.84)
  draw(bureau,[[202,17,-24],[201,10,-25],[201,2,-25]],.64,light)
  for(let i=0;i<4;i++){
    const a=202+i*4
    draw(bureau,[[208+i,16,-22],[a,27+i,-22],[a+.2,28+i,-22]],.47,i%2?light:blueSteel)
  }
  draw(bureau,[[200,11,-26],[201,16,-26],[204,18,-22],[210,18,-19]],.64,light,true)
  draw(bureau,[[205,2,-19],[205,9,-19],[205,16,-20]],.49,bronze,true)
  const clock=group(room,327,15,478)
  box(clock,ash,0,-18,0,27,8,12)
  lift(clock,metal,0,-12,0,2,9)
  cyl(clock,charcoal,0,0,0,9,4)
  ring(clock,metal,0,0,2,8,1)
  draw(clock,[[1,5,3],[0,0,3],[4,1,3]],.45,light)
  for(let j=0;j<12;j++){
    const a=j*PI/6
    draw(clock,[[6*cos(a),6*sin(a),2.2],[7*cos(a),7*sin(a),2.2]],.38,silver)
  }
  const phone=group(room,299,-5,406)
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
  // Hinged reading lamp. Roll the reflector lip back over the enamel
  // and follow it with broken strokes on the edge nearest the television.
  const spring=(start,end,radius)=>{
    const a=V(...start),b=V(...end),axis=b.clone().sub(a).normalize()
    const side=V(0,0,1).cross(axis).normalize(),front=axis.clone().cross(side)
    const coil=Array.from({length:81},(_,i)=>{
      const angle=i*PI*.25
      return a.clone().lerp(b,i/80).addScaledVector(side,radius*cos(angle)).addScaledVector(front,radius*sin(angle))
    })
    wire(room,metal,coil,.45)
  }
  spring([318,7,457],[326,25,456],1.63)
  spring([316,75,465],[327,66,461],1.19)
  const hood=group(room,303,67,460)
  hood.rotation.set(.19,.13,-.79)
  const brass=shade('#83835a','#625d47',{screen:'#ac9d72',sky:'#706d4d',shade:'#514e37'})
  const profile=[[3,19],[5.5,17],[6,14],[7,12],[11,10],[14,6],[16,1],[16.7,-5],[17.1,-7],[17.8,-7.6],[17.4,-8.4],[16.5,-8.6],[15.9,-8],[15.4,-5],[14,.5],[12,4],[8,8],[2,10]]
  const shell=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),44)
  hood.add(new T.Mesh(shell,brass))
  lift(hood,metal,0,19,0,3.5,13)
  lift(hood,ash,0,14,0,6.4,2)
  ellipse(hood,0,-8,0,17.65,17.65,dark,.81)
  ellipse(hood,0,-8.82,0,17.8,17.8,glint,.67,.02,2.73)
  ellipse(hood,0,-8.93,0,17.8,17.8,silver,.62,3.01,5.97)
  ellipse(hood,0,16.4,0,6.2,6.2,dark,.63)
  ellipse(hood,0,12.3,0,7,7,bronze,.52,.35,2.2)
  draw(hood,[[3.7,25,1],[3.75,19,1],[5,17,2],[5,13,4]],.64,dark)
  draw(hood,[[-3.2,24,3],[-3.6,19,3],[-5,17,4],[-5,12,5]],.62,light,true)
  draw(hood,[[-12,-6,12],[-11,-2,12],[-9,5,11.7],[-7,8,10.6]],.70,silver,true)
  draw(hood,[[-11,-5,13],[-10,-1,13],[-9,2,13]],.39,light)
  ellipse(hood,0,-8.82,0,17.8,17.8,light,.64,2.88,4.46)
  ellipse(hood,0,-8.9,0,16.3,16.3,bronze,.44,2.16,5.32)
  for(const angle of [1.92,2.18,2.44,2.69])draw(hood,[[6*cos(angle),15,6*sin(angle)],[9*cos(angle),11,9*sin(angle)]],.45)
  wire(hood,metal,[[0,23,0],[-2,21,-2],[-5,17,-5]],1.22)
  wire(room,metal,[head,hood.localToWorld(V(0,22,0))],2.46)
  wire(room,black,[base,[309,-4,463],[292,-8,475],[282,-75,466],[283,-175,428],[274,-176,384]],1.41,true)
}

function chair(room){
  const swivel=group(room,330,-76,132)
  swivel.rotation.y=.51
  const steel=shade('#8b8c90','#373436',{screen:'#a39670',sky:'#55534d',shade:'#383635'},.46)
  const leather=shade('#71684d','#3e3830',{screen:'#b4a76c',sky:'#706a51',shade:'#554e3b'})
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
  for(const y of [-33,-35,-58]){
    ellipse(base,0,y,0,6.2,6.2,dark,.8)
    ellipse(base,0,y+.7,0,6.3,6.3,silver,.44,.47,2.68)
  }
  draw(base,[[2,-58,6],[1,-51,6],[2,-37,6]],.49,light)
  draw(swivel,[[-3,-16,3.6],[-3,-28-extension,3.6]],.61,light)
  for(let i=0;i<5;i++){
    const leg=group(base)
    leg.rotation.y=2*PI*i/5-.49
    wire(leg,steel,[[0,-55,0],[32,-62,0],[48,-64,0]],3.84,true)
    draw(leg,[[2,-51,0],[24,-56,0],[46,-60,0]],.73,silver)
    draw(leg,[[2,-58,4],[24,-63,4],[46,-66,4]],.57,dark)
    cyl(leg,black,48,-69,3,7,7)
    cyl(leg,black,48,-69,-3,7,7)
    ring(leg,bronze,48,-69,-7,3.8,.62,16)
    draw(leg,[[48,-62,-6],[46,-62,-6],[45,-63,-6]],.54,light,true)
    screw(leg,48,-70,7)
    draw(leg,[[42,-65,6],[45,-62,6],[49,-62,6],[51,-64,6]],.62,silver,true)
    ring(leg,silver,48,-69,7,3.8,.6,16)
  }
  wire(swivel,steel,[[1,-9,4],[-32,-14,20],[-51,-11,18],[-62,49,6]],4.1,true)
  draw(swivel,[[-53,-9,21],[-58,13,18],[-65,49,9]],.85,light,true)
  const back=group(swivel,-1,-3,-11)
  const edge=shade('#ada06b','#73542f',{screen:'#fada91',sky:'#aa905e',shade:'#a18150'})
  box(back,edge,-48,61,3,15,55,81,7).rotation.z=.21
  const pad=box(back,shade('#463d3c','#292527',null,0,'#362f2b',.74),-50,61,11,17,57,74,8)
  pad.rotation.z=.21
  draw(pad,[[-8,18,-34],[-8,26,-31],[-8.5,27,-10],[-8.5,27,28],[-8,18,35]],.88,dark,true)
  draw(pad,[[-8,24,-31],[-8,19,-33],[-8.5,3,-33],[-8,-17,-34],[-7,-25,-32]],1.12,light,true)
  draw(pad,[[-8,23,-30],[-8.8,15,-30],[-9,-9,-30],[-8,-18,-31],[-8,-26,-29]],2.42,ink('#c5a46d'),true)
  draw(pad,[[-4,24,-36],[-5,14,-36],[-5,-9,-36],[-3,-22,-36]],2.65,bronze,true)
  draw(pad,[[-3,25,-36],[-4,16,-37],[-4,0,-37],[-2,-18,-37]],.84,light,true)
  draw(pad,[[-7,26,-33],[-9.3,14,-32],[-10.4,1,-31],[-9.7,-17,-30],[-7,-24,-32]],.79,light,true)
  draw(pad,[[-8,25,-27],[-9,11,-26],[-9,-8,-24],[-8.2,-22,-22]],2.3,bronze,true)
  draw(pad,[[-8.5,22,26],[-8.5,12,26],[-8.5,-17,28],[-8,-26,23]],.55,dark,true)
  wire(swivel,steel,[[-20,-7,15],[-20,-12,31],[-8,-18,36],[4,-18,46]],1.49)
  wire(swivel,black,[[-2,-18,42],[4,-18,46]],2.08)
  draw(swivel,[[-8,-17,37],[-3,-16.5,43],[4,-16.5,47]],.49,silver)
  draw(swivel,[[-33,3,-32],[-41,1,-30],[-42,-2,-29]],.55,light,true)
}
function cityMap(p){
  const map=group(p,-316,0,202)
  map.rotation.y=PI/2
  panel(map,shade('#58749e','#435779',mapLight),-35,85,0,304,246,3,5)
  draw(map,[[-187,-37,2],[114,-37,2],[114,208,2],[-187,208,2],[-187,-37,2]],1)
  const plan=([x,y])=>[(x-295)*1.12-14,(485-y)*.84,2.35]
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
  for(const [x,y,length] of [[281,356,18],[264,382,17],[292,394,16],[329,424,11],[248,431,15],[276,312,12],[263,303,21],[307,293,16],[333,287,12],[303,347,18]]){
    const [a,b]=plan([x,y])
    ring(map,road,a,b,2.67,1.87,.63,9)
    for(let j=3;j<length;j+=2.85){
      draw(map,[[a+j,b+.7,2.78],[a+j-.4,b-1,2.78],[a+j+1,b-1.2+rand()*.8,2.78]],.46,j>8?lane:rail)
    }
  }
  const parks=ink('#316036')
  for(const [x,y,s] of [[360,310,29],[340,304,16],[277,259,13],[325,330,11],[202,415,9],[300,277,6]]){
    for(let j=0;j<9;j++)draw(map,Array.from({length:13},(_,i)=>{
      const dx=(i/6-1)*(1-j*.04)
      const dy=.28*dx+.4*sin(i*1.5+j*.27)+.24*rand()
      return plan([x+s*dx+rand()*2,y+s*(j*.07-.48+dy)])
    }),.85,parks)
  }
  draw(map,[[33,81,2.5],[34,99,2.5],[93,99,2.5],[93,81,2.5],[32,81,2.5]],.62,alley)
  text(map,'TOKYO',59,91,2,4)
  text(map,'METRO',59,84,2,4)
  for(let j=0;j<5;j++)for(let i=0;i<7;i++){
    draw(map,[[-40+i*13,32+j*6.5,2],[-36+i*13,32+j*6.5,2]],1.13,road)
  }
  const lamp=group(p,-252,109,67)
  const stand=shade('#78745a','#615639','#b1ab7e')
  lift(lamp,black,0,-284,0,18,6)
  lift(lamp,stand,0,-155,0,4.4,255)
  draw(lamp,[[2,-228,4],[3,-148,4],[3,-31,4]],.83,light)
  wire(lamp,stand,[[0,-33,0],[0,-14,4],[0,-8,28],[0,47,33]],3.8,true)
  const shadeTop=group(lamp,0,0,33)
  // The seam sits at the join between indigo cloth and the window-facing panel.
  const canvas=paint('#45618c',{wash:'#3c5476',spec:0})
  const facing=paint('#2c303d',{wash:'#292832',spec:0})
  const cone=(u,v)=>[(49-26*v)*cos(u*2*PI),-3+73*v,(49-26*v)*sin(u*2*PI)]
  surface(shadeTop,canvas,34,10,(u,v)=>cone(.25*u-.013*v,v))
  surface(shadeTop,facing,44,10,(u,v)=>cone(.25+.75*u-.013*v,v))
  lift(shadeTop,shade('#394976','#28324a',null,0,'#3b4a75'),0,-3,0,48,2)
  for(const u of [.07,.29,.38]){
    draw(shadeTop,Array.from({length:16},(_,i)=>{
      const [x,y,z]=cone(u,i/15)
      return [x*1.012,y,z*1.012]
    }),.47,blueSteel)
  }
  ellipse(shadeTop,0,-4,0,50,49,dark,.94)
  ellipse(shadeTop,0,-3.8,0,50.2,49.5,light,.59,1.74,3.38)
  ellipse(shadeTop,0,69.5,0,23.4,23.4,dark,.91)
  draw(shadeTop,[[-23,68,0],[-32,45,2],[-48,-1,10]],.76,silver)
  draw(shadeTop,[[22,69,7],[29,50,9],[43,10,11],[47,-3,12]],.87,dark)
  draw(shadeTop,[[2,-4,46],[2,-4,2],[9,-4,-38]],.72,dark)
  ellipse(shadeTop,0,-4.7,0,9,7,dark,.80)
  draw(shadeTop,[[-28,-4,1],[-28,-12,1],[-27,-45,2]],.58,dark)
  wire(shadeTop,metal,[[-27,-2,0],[-27,-46,1]],1.23)
  lift(shadeTop,metal,-27,-46,1,1.95,8)
}
function blanket(scene){
  const quilt=paint('#272425',{region:'set',spec:0,wash:'#222123'})
  const top=paint('#292629',{region:'set',spec:0,wash:'#262426'})
  const creases=[[.22,.47,.86,.216],[.392,.54,1.8,.186],[.69,.52,3.35,.218],[.758,.68,4.2,.148],[.912,.27,2.6,.083]]
  const pleat=(u,v)=>u+v*(1.19-u*.56)+.006*sin(v*27+u*8)+.003*cos(v*51-u*14)
  function fold(u,v){
    const x=-18+u*349-42*v+sin(v*34+u*28)*2
    const z=521+311*v+3*sin(u*23)+6*cos(u*6.5)-15*u
    let h=-93-27*v-6*Math.exp(-u*7)+1.2*cos(23*u-2*v)+1.1*sin(15*u+4*v)+3.5*sin(48*u+v*14)*v
      -2*Math.exp(-((u-.424)**2)*48)-2.8*Math.exp(-((u-.527)**2)*119)+14*T.MathUtils.smoothstep(u,.5,.97)
    for(const [start,width,height] of creases){
      const wave=(u-pleat(start,v))/(.02+v*.013)
      h+=height*Math.exp(-wave*wave-v/width)
    }
    return [x,h,z]
  }
  const bed=group(scene)
  box(bed,black,149,-156,669,348,48,304,8)
  box(bed,quilt,149,-125,669,348,28,304,9)
  // Load only the crests that face the window. Let the pigment catch
  // on a fold's shoulder, then break into a narrow line near its end.
  const cols=196,rows=98
  const cover=surface(scene,top,cols,rows,fold)
  const edgeLoad=Float32Array.from({length:cover.geometry.attributes.position.count},(_,i)=>{
    const u=(i%(cols+1))/cols,v=Math.floor(i/(cols+1))/rows
    const rag=.0028*sin(u*81+v*36)+.0019*cos(u*169-v*54)
    const rim=.039+.013*cos(u*26)-.022*u
    let amount=v+rag<rim?.78+.12*sin(u*21):0
    for(const [start,,,end] of creases){
      const delta=u-pleat(start,v)+rag*(1+v)
      const band=.007+.021*(v/end)
      if(v<end&&delta>-.002&&delta<band)amount=Math.max(amount,.63+.14*sin(v*43))
      if(v<end*.68&&delta<-.002&&delta>-.024)amount*=.18
    }
    return amount
  })
  cover.geometry.setAttribute('undertone',new T.BufferAttribute(edgeLoad,1))
  glazeColor(cover,'#627398')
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
    return [x,y+.46,z]
  }),.4,light,true)
  for(const [start,,,end] of creases){
    draw(bed,Array.from({length:25},(_,i)=>{
      const v=end*i/24
      const [x,y,z]=fold(pleat(start,v)-.002,v)
      return [x,y+.5,z]
    }),.36,silver,true)
    draw(bed,Array.from({length:11},(_,i)=>{
      const v=end*(.02+i/20)
      const [x,y,z]=fold(pleat(start,v)-.003,v)
      return [x,y+.68,z]
    }),.4,light,true)
    draw(bed,Array.from({length:12},(_,i)=>{
      const v=end*i/25
      const [x,y,z]=fold(pleat(start,v)+.021,v)
      return [x,y+.77,z]
    }),.36,dark,true)
  }
  for(const [start,,,end] of creases.slice(0,3)){
    for(const side of [0,.006]){
      draw(bed,Array.from({length:13},(_,i)=>{
        const v=end*(.27+i*.036)
        const [x,y,z]=fold(pleat(start,v)+side+.0013*sin(i*.8),v)
        return [x,y+.52,z]
      }),side?.29:.42,side?blueSteel:glint)
    }
  }
  draw(bed,Array.from({length:32},(_,i)=>{
    const [x,y,z]=fold(.001,i/110)
    return [x-.5,y+.24,z]
  }),.45,silver)
  draw(bed,Array.from({length:20},(_,i)=>{
    const [x,y,z]=fold(.006+.009*sin(i*.39),.031+i/167)
    return [x-.14,y+.6,z]
  }),.39,light)
  for(const u of [.067,.126,.31,.532,.563,.83]){
    draw(bed,Array.from({length:6},(_,i)=>{
      const [x,y,z]=fold(u+.0019*i,.095+.021*cos(68*u)+.0013*i)
      return [x,y+.34,z]
    }),.57,ink('#454450'))
  }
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
