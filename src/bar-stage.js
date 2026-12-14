import * as T from 'three'
import {batchSurfaces,markStroke} from './surfaces.js'
import {paint,ink} from './paint.js'
import {D,pt,white,pen} from './bar-rig.js'
import {backWall,ceiling,underCeiling,washRoom,diningRoom} from './bar-stage-room.js'
import {stageSolids} from './bar-stage-solids.js'
import {barDrinks} from './bar-stage-drinks.js'
import {cabinet,seeShelves} from './bar-stage-shelves.js'
import {worktop,chairs,floor} from './bar-stage-furniture.js'
import {tableCard,condiments,sideBottles} from './bar-stage-table.js'
import {beerEngine,register,sideService} from './bar-stage-service.js'
const {PI:pi}=Math
const {lerp}=T.MathUtils
function sample(rows, t) {
  const i = Math.min(rows.length - 2, Math.max(0, Math.floor(t))), f = t - i
  const a = rows[Math.max(i-1,0)], b = rows[i], c = rows[i+1], d = rows[Math.min(i+2,rows.length-1)]
  return b.map((v,k) => v+.5*f*(c[k]-a[k]+f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*(v-c[k])+d[k]-a[k]))))
}

export function barStage(scene){
  let seed = 7571
  const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const batches=new Map()
  // Architectural units can be inspected and hidden without moving any
  // of the counter props. Keep paint batches together within each unit.
  function finishPart(name){
    const group=new T.Group()
    group.name=name
    for(const [material,parts] of batches){
      const mesh=new T.Mesh(batchSurfaces(parts),material)
      mesh.name=name+' / '+material.name
      group.add(mesh)
      for(const g of parts)g.dispose()
    }
    scene.add(group)
    batches.clear()
    return group
  }
  function add(g,m) {
    if (!g.index) g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    if (!g.attributes.normal) g.computeVertexNormals()
    for (const key of Object.keys(g.attributes)) if (key!=='position' && key!=='normal') g.deleteAttribute(key)
    if(!batches.has(m))batches.set(m,[])
    batches.get(m).push(g)
  }
  function grid(n,h,m,fn,wrap=true) {
    const pos=[], idx=[], w=wrap?n:n+1
    for (let j=0;j<=h;j++) for (let i=0;i<w;i++) {
      const v=fn(i/n,j/h)
      pos.push(v.x,v.y,v.z)
      if (j<h && i<n) {
        const a = j*w+i, b=j*w+((i+1)%w)
        idx.push(a,b,a+w,b,b+w,a+w)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(idx)
    add(g,m)
    return g
  }
  // Sweep an elliptical section around a tapered spline.
  function stroke(rows,m,n=12,steps=4) {
    rows=rows.map(([x,y,z,w,d=w])=>[x,y,z,w,d])
    const last = rows.length-1
    return grid(n,last*steps,m,(u,v)=>{
      const t=v*last, p=sample(rows,t), a=sample(rows,Math.max(0,t-.02)), b=sample(rows,Math.min(last,t+.02))
      const dx=b[0]-a[0],dy=b[1]-a[1], l=Math.hypot(dx,dy)||1
      const r=Math.cos(2*pi*u)*Math.max(.05,p[3])
      return pt(p[0]+r*dy/l,p[1]-r*dx/l,p[2]+Math.max(.05,p[4]??p[3])*Math.sin(2*pi*u))
    })
  }
  // Keep the original handwriting on posters and bottle labels.
  function writing(rows,w=1.04,m=pen) {
    return stroke(rows.map(([x,y,z,r],i)=>[x,y,z,r??w*(i===0?.48:i===rows.length-1?.16:1)]),m,6,3)
  }
  function line(rows,w=1.04,m=pen) {
    markStroke(writing(rows,w,m),m,6)
  }
  function ball(x,y,z,a,b,d,m,angle=0) {
    const k=1-z/D,p=pt(x,y,z)
    add(new T.SphereGeometry(1,16,12).scale(a*k,b*k,d).rotateZ(angle).translate(p.x,p.y,p.z),m)
  }
  function box(x,y,z,w,h,d,m,a=0) {
    const k=1-z/D,p=pt(x,y,z)
    add(new T.BoxGeometry(w*k,h*k,d).rotateZ(a).translate(p.x,p.y,p.z),m)
  }
  // Set carpentry. Build quadrilateral solids from perspective layout corners,
  // then run a fine, slightly off-register pen stroke along selected edges.
  const set=(base,shadow,spec=.12,extra={})=>paint(base,{region:'set',shadow,spec,...extra})
  const ultramarine=set('#1d1927','#15131f',.025)
  const night=set('#231a26','#18111a',.03)
  const pane=set('#28243a','#1c1b28',.04)
  const denim=set('#2a3562','#191f40',.08)
  const marine=set('#40558b','#24305e')
  const walnut=set('#412d37','#261a23',.14)
  const oak=set('#975c4d','#5d3b3c',.3)
  const cider=set('#bc8258','#835236',.48)
  const steel=set('#697397','#3b405d',.4)
  const crystal=set('#a6afd6','#5c648b',.6)
  const bottleBlue=set('#7986af','#454e76',.45)
  const porcelain=set('#d7d5df','#9d96ab',.25)
  const slate=set('#b0b1ce','#7e819e',.25)
  const paper=set('#d5cdd6','#a799aa',.06)
  const wine=set('#6d283c','#451d32',.32)
  const green=set('#46845c','#275640',.34)
  const teal=set('#346157','#20453c',.36)
  const amber=set('#bc6e3a','#7c412d',.46)
  const gold=set('#c69052','#835036',.74)
  const silver=ink('#cacde8')
  const sepia=ink('#3c2833'), midnight=ink('#171424'), lamp=ink('#fbce9c')
  const sky=ink('#929cc5'),sunken=ink('#282034')
  function plank(points,m,thick=2) {
    const p = points.map(q=>pt(...q))
    const b = p.map(v=>v.clone().add(new T.Vector3(0,0,-thick)))
    const faces = [[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]]
    const verts=[...p,...b], g=new T.BufferGeometry(), out=[]
    for(const [i,j,k,l] of faces) for(const a of [i,j,k,i,k,l]) out.push(...verts[a].toArray())
    g.setAttribute('position',new T.Float32BufferAttribute(out,3))
    add(g,m)
  }
  const lift=(p,d)=>[p[0],p[1],p[2]+d]
  function panel(p,m,thick=2,w=.95,strokeMat=pen) {
    plank(p,m,thick)
    if(w) {
      const path = p.map(q=>lift(q,3))
      for(let i=0;i<4;i++) {
        const a=path[i],b=path[(i+1)%4]
        line([a,[(a[0]+b[0])/2+rng()*2-1,(a[1]+b[1])/2+rng()*1.6-.8,(a[2]+b[2])/2+3],b],w,strokeMat)
      }
    }
  }
  function poster(x,y,w,h,z,m,slant=-.21,rules=6,strokeMat=pen) {
    const d=slant*w
    const depth=typeof z==='function'?z:()=>z
    const onBoard=(u,v,r=0)=>[u,v,depth(u)+r]
    const corner=(u,v)=>{
      const r=4*Math.sin(pi*v)*Math.sin(pi*u)+4.4*u*u*v
      return onBoard(x+w*u-3*v+1.34*Math.sin(4*v+u),y+d*u+h*v+1.36*Math.sin(8*u)*v,r)
    }
    grid(10,7,m,(u,v)=>pt(...corner(u,v)),false)
    for(const s of [0,1]){
      line(Array.from({length:8},(_,i)=>lift(corner(s,i/7),1.4)),1.04)
      line(Array.from({length:9},(_,i)=>lift(corner(i/8,s),1.4)),1.21)
    }
    ball(...onBoard(x+w*.59,y+d*.59+9,4),2.51,2.94,3.1,strokeMat)
    const written=(p,r)=>writing(p.map(([a,b])=>onBoard(x+w*a,y+d*a+h*b,8)),r,strokeMat)
    written([[.046,.142],[.198,.102],[.362,.116],[.514,.093]],1.19)
    written([[.232,.14],[.308,.162],[.387,.143]],1.31)
    written([[.218,.193],[.283,.185],[.353,.194]],1.02)
    written([[.563,.148],[.594,.119],[.642,.148],[.599,.158],[.551,.15]],.93)
    for(let i=0;i<rules;i++){
      const v=.234+.694*i/rules,s=.13+rng()*.19,u=.085+rng()*.114
      written([[u,v],[u+.17*s,v+.005],[u+.48*s,v-.004],[u+s,v-.013]],i===0?1.27:1.05)
      if(i%4===1)continue
      const a=u+s+.023+.12*rng(),b=Math.min(.91,a+.15+rng()*.29)
      written([[a,v+.002],[a*.57+b*.43,v-.008],[b,v+.004]],.99)
      if(rng()>.59)written([[a+.01,v+.043],[a+.081,v+.034],[b-.043,v+.036]],.78)
    }
  }
  const solids=stageSolids({grid,add})
  const tools={...solids,grid,add}
  ceiling(tools)
  const overhead=finishPart('Ceiling')
  washRoom(overhead)
  const sideCutaways=diningRoom(tools,finishPart)
  backWall(tools)
  const depth=x=>D-1/lerp(1/(D+2220),1/(D+1728),(x-549)/121)
  panel([[549,316,depth(549)],[670,256,depth(670)],[670,964,depth(670)],[549,979,depth(549)]],denim,31)
  panel([[338,376,-2112],[545,397,-2112],[524,715,-2112],[304,708,-2112]],night,52,1.6)
  panel([[349,392,-2093],[521,408,-2093],[497,709,-2093],[324,697,-2093]],ultramarine,22,1.62)
  for(const [x,y,w] of [[342,396,55],[403,401,63],[472,410,32]]){
    panel([[x,y,-2050],[x+w,y+4,-2050],[x+w-3,y+12,-2050],[x+1,y+9,-2050]],night,11,1.12)
    line([[x+1,y+3,-2045],[x+w*.6,y+5,-2045],[x+w-4,y+7,-2045]],1.47,ink('#353355'))
  }
  for(const p of [
    [[392,411],[375,444],[356,455],[346,451],[360,448],[381,423]],
    [[397,408],[405,436],[419,462],[436,450],[450,427]],
    [[362,404],[389,400],[394,397],[473,404],[519,413]],
    [[318,546],[329,445],[335,382],[347,373],[393,378],[504,388],[542,397],[540,441],[524,504]],
    [[354,375],[354,383],[397,383],[464,391],[525,396],[528,402]],
    [[527,406],[534,410],[535,444],[511,546]],
    [[418,371],[398,372],[395,344],[390,344],[390,373],[383,377]]
  ])line(p.map(([x,y])=>[x,y,-2044]),1.16,midnight)
  panel([[402,333,-2081],[516,346,-2081],[510,389,-2081],[396,376,-2081]],set('#40242a','#231621'),12,1.58)
  panel([[410,341,-2076],[507,351,-2076],[503,380,-2076],[404,370,-2076]],night,4,.95)
  for(const p of [
    [[413,365],[424,355],[432,365],[424,353],[420,361],[439,367]],
    [[437,353],[451,356],[447,361],[452,368],[464,358],[451,363]],
    [[458,370],[468,362],[473,358],[483,360],[474,372],[485,362],[491,369]],
    [[464,373],[492,376],[493,363],[498,355]]
  ])writing(p.map(([x,y])=>[x,y,-2067]),2,ink('#4f242a'))
  box(49,365,-2171,182,9,92,night,-.08)
  box(49,374,-2178,175,8,76,pane,-.08)
  poster(166,372,91,140,-2213,marine,.14,8)
  poster(233,473,75,106,-2206,denim,.14)
  poster(147,545,104,84,-2201,wine,.08,4)
  poster(571,472,67,104,x=>depth(x)+17,bottleBlue,-.56,4)
  poster(590,451,72,114,x=>depth(x)+33,slate,-.51,6)

  const service=finishPart('Service door')
  washRoom(service)
  cabinet(tools)
  const rackUnit=finishPart('Back bar')
  // The stockroom notices are pinned loosely. Curl each leaf at the
  // corners and draw its lettering and torn edges at the same depth.
  panel([[1238,-77,-115],[1670,-430,-115],[1670,1316,-115],[1227,1316,-115]],walnut,65,1.15)
  plank([[1253,551,-113],[1370,537,-113],[1371,562,-113],[1254,591,-113]],night,4)
  for(const [x,y,z,r] of [[1251,122,-102,2],[1328,83,-103,2.2],[1255,354,-93,2.1],[1325,180,-86,1.9],[1337,471,-96,2.9]]){
    solids.beam(pt(x,y,-118),pt(x,y,z),r,steel)
    if(x!==1251&&x!==1337)ball(x,y,z,2.62,2.32,1.62,midnight)
  }
  function notice(z,rows,m,marks,edge=pen){
    const curl=(x,y)=>z+1.06*Math.sin(.054*x+.021*y)+.84*Math.sin(.114*y-.047*x)
    const corner=(u,v)=>{
      const [l,t,r,b]=sample(rows,v*(rows.length-1))
      const x=lerp(l,r,u),y=lerp(t,b,u)+Math.sin(pi*u)*Math.sin(7*u+v)*2.4
      return [x,y,curl(x,y)]
    }
    const steps=4*(rows.length-1)
    grid(18,steps,m,(u,v)=>pt(...corner(u,v)),false)
    for(const side of [0,1]){
      line(Array.from({length:19},(_,i)=>lift(corner(i/18,side),1.8)),1.17,edge)
      line(Array.from({length:steps+1},(_,i)=>lift(corner(side,i/steps),1.8)),side?1.43:1.1,edge)
    }
    for(const path of marks)writing(path.map(([x,y,r])=>[x,y,curl(x,y)+2.3,r]),.96,edge)
  }
  const faded=set('#b6bed8','#9699b9',.11,{seamInk:.04})
  const placard=set('#ded9e1','#bfb5c6',.07,{seamInk:.28})
  notice(-111,[[1206,93,1424,-27],[1208,126,1416,24],[1203,181,1408,87],
    [1197,225,1406,141],[1196,249,1398,152],[1223,258,1392,158]],marine,[
    [[1218,233],[1236,228],[1256,214]],[[1213,247],[1231,238],[1239,242],[1245,237]],
    [[1221,171],[1225,164],[1241,160],[1250,148]],[[1219,184],[1233,182],[1253,165]],
    [[1228,110],[1239,101],[1267,92],[1271,95],[1288,88]],
    [[1234,112],[1239,107],[1258,105]],[[1296,62],[1319,47],[1368,19]],
    [[1291,48],[1305,43],[1344,19],[1355,14]],[[1274,61],[1289,61],[1294,75],[1289,96]]
  ],midnight)
  notice(-106,[[1246,119,1347,71],[1248,143,1345,103],[1246,173,1343,139],
    [1243,203,1340,158],[1236,213,1340,165]],marine,[
    [[1238,120],[1254,117],[1265,112],[1274,112],[1286,117]],
    [[1259,139],[1268,137],[1283,132]],[[1265,147],[1273,145],[1278,139]],
    [[1295,127],[1301,124],[1314,119]],[[1264,160],[1283,153],[1296,144],[1317,139]],
    [[1327,81],[1334,86],[1338,82],[1335,76],[1327,81]]
  ],midnight)
  ball(1251,122,-102,3.5,4,3,midnight)
  ball(1252,120,-101,1,1.5,1,sky)
  notice(-101,[[1248,160,1347,139],[1246,190,1352,158],[1242,210,1357,164]],faded,[])
  notice(-96,[[1173,356,1272,330],[1177,379,1269,366],[1181,405,1271,399],[1185,486,1266,454]],placard,[
    [[1197,399],[1218,391],[1243,384],[1262,381],[1255,389],[1235,396],[1211,405],[1202,403]],
    [[1208,395],[1228,388],[1253,382]],[[1215,379],[1223,373],[1229,373]]
  ])
  notice(-91,[[1247,208,1359,160],[1246,247,1353,208],[1239,266,1348,239],
    [1230,304,1346,261],[1225,350,1351,297],[1227,370,1354,328]],placard,[
    [[1268,234],[1283,228],[1306,214],[1326,205],[1324,209],[1304,215]],
    [[1270,245],[1278,240],[1287,242],[1303,234],[1309,228]],
    [[1266,264],[1276,256],[1305,243],[1328,233],[1318,238]],
    [[1257,291],[1263,284],[1271,282]],[[1274,284],[1281,278],[1286,280],[1294,276]],
    [[1257,308],[1271,302],[1262,300],[1264,303],[1293,291]],
    [[1274,331],[1265,335],[1254,337],[1251,333],[1256,329],[1316,303],[1324,302]],
    [[1259,350],[1256,357],[1260,363],[1264,360],[1262,357],[1255,358]]
  ])
  grid(24,6,faded,(u,v)=>{
    const x=1237+109*u+6*(1-v)
    const y=260-27*u+42*v+2.6*Math.sin(13*u)+1.35*Math.cos(51*u)
    return pt(x,y,-86)
  },false)
  for(const path of [
    [[1264,289],[1274,281],[1286,279]],[[1258,289],[1260,285],[1266,283]],
    [[1266,262],[1283,252],[1300,246],[1328,232]],[[1270,257],[1279,258],[1299,248]]
  ])writing(path.map(([x,y])=>[x,y,-82]),.89)
  line([[1252,209,-84],[1271,199,-84],[1278,201,-84],[1291,195,-84],[1326,183,-84],[1353,166,-84]],3.8,ink('#74748a'))
  line([[1241,214,-80],[1257,204,-80],[1274,196,-80],[1282,192,-80],[1292,192,-80],[1338,170,-80],[1357,167,-80]],1.03)
  line([[1223,372,-81],[1229,329,-81],[1235,305,-81],[1235,286,-81],[1243,267,-81]],1.19)
  notice(-102,[[1327,381,1386,371],[1321,393,1387,388],[1315,402,1381,403],
    [1308,412,1372,417],[1319,416,1364,420]],placard,[])
  notice(-103,[[1272,468,1374,441],[1270,485,1379,472],[1263,504,1372,498],
    [1265,541,1369,534],[1261,573,1366,556]],placard,[
    [[1273,480],[1277,485],[1298,484],[1317,482],[1331,479],[1348,478]],
    [[1377,465],[1370,455],[1368,443],[1376,450],[1384,469]]
  ])
  line([[1263,568,-99],[1279,563,-99],[1291,560,-99],[1297,562,-99],[1307,557,-99],
    [1322,556,-99],[1335,554,-99],[1353,554,-99],[1366,550,-99]],5.9,ink('#837988'))
  line([[1259,574,-96],[1294,571,-96],[1313,567,-96],[1336,560,-96],[1368,554,-96]],1.61)
  function clip(x,y,w,h,tilt) {
    const m=set('#bd6335','#883831',.31)
    solids.beam(pt(x,y,-117),pt(x,y,-84),w*.54,steel)
    solids.beam(pt(x,y,-100),pt(x+tilt,y+h-6,-91),w*.46,amber)
    panel([[x-w,y,-81],[x+w,y-4,-81],[x+w+tilt,y+h-6,-81],[x+tilt,y+h,-81]],m,6,1.12)
    panel([[x-w,y,-79],[x,y+3,-79],[x+tilt,y+h,-79],[x+tilt-6,y+h-9,-79]],cider,5,.87)
    line([[x-w,y,-76],[x+2,y+4,-76],[x+tilt+1,y+h-5,-76]],.95)
    line([[x-w*.77,y+4,-75],[x-w*.19,y+h*.66,-75],[x+tilt,y+h-2,-75]],1.14,sepia)
  }
  clip(1357,358,10,30,2)
  clip(1319,418,7,45,3)
  ball(1337,471,-96,4,6,3,amber,.55)
  line([[1331,478,-93],[1337,468,-93],[1342,467,-93],[1340,474,-93],[1336,474,-93]],1)
  panel([[1421,-52,-86],[1549,-27,-86],[1520,286,-86],[1377,253,-86]],cider,31,1.32)
  panel([[1427,-52,-81],[1549,-27,-81],[1520,280,-81],[1384,246,-81]],slate,4,1.03)
  const redInk=ink('#ab3331')
  for(const [x,y,w,h] of [[1438,66,32,15],[1413,118,45,34],[1417,163,45,43],[1415,217,35,34]]){
    const glyph=(points,r=1.1,m=pen)=>writing(points.map(([u,v])=>[x+u*w,y+v*h,-76]),r,m)
    glyph([[0,.45],[.38,.22],[.66,.11],[.08,.75],[.49,.57],[.92,.48]],2.57,redInk)
    glyph([[.13,.93],[.37,.29],[.53,0],[.38,.57],[.24,.58],[.08,.69],[.52,.55],[.84,.32]])
    glyph([[.47,.96],[.87,.54],[.78,.49],[.65,.68],[.92,.18],[1,.29]],1.85,redInk)
    glyph([[.64,.89],[.83,.39],[.74,.64],[1,.32],[.79,.72],[.62,.76],[.69,.48]])
  }
  writing([[1434,51,-76],[1437,24,-76],[1451,10,-76],[1440,36,-76],[1454,16,-76],[1447,35,-76],[1461,31,-76]],1.21)
  line([[1389,245,-73],[1400,242,-73],[1417,253,-73],[1439,259,-73],[1463,262,-73]],1.08)
  line([[1381,245,-78],[1392,141,-78],[1412,49,-78],[1420,-9,-78]],1.8,silver)

  const pinboard=finishPart('Pinned orders')
  sideBottles(tools)
  beerEngine(tools)
  register(tools)
  sideService(tools)
  const highball=barDrinks(tools)
  // The foreground bottle is painted around the glass. An irregular
  // arched label and its two green bands turn with the body on orbit.
  function houseBottle(){
    const z=236
    // The long shoulder is slightly off-axis. The two steps in the
    // stopper and recessed punt under the base are part of the profile.
    const profile=[
      [293,1181,11],[294,1181,14],[297,1181,17.1],[300,1181,17.3],[303,1181,15.6],
      [310,1180,15.3],[315,1180,16],[317,1180,15.3],[351,1179,15.1],
      [355,1179,16.5],[357,1179,15.5],[364,1179,16.4],[368,1178,17.3],
      [370,1178,16.8],[374,1178,15.3],[379,1178,14.7],[412,1176,17],
      [418,1176,18],[423,1176,20.5],[431,1176,27],[446,1174,41],
      [455,1173,49],[464,1173,54],[478,1173,57],[488,1173,57.4],[511,1173,57.5],
      [574,1172,56.2],[640,1171,55.3,.26],[655,1171,55,.56],[664,1171,53,.91],
      [669,1171,48,1],[670,1171,45,1]
    ]
    const bottle=solids.vessel(z,profile,52)
    const amberGlass=set('#bc7045','#78402c',.21)
    const foil=set('#3b724e','#20402e',.25)
    const faceAngle=-Math.atan((1173-728)/D)
    const A=a=>a+faceAngle
    bottle.skin(foil,293,370)
    bottle.disk(foil,293,0,.71)
    bottle.skin(crystal,370,527)
    bottle.skin(amberGlass,527,670)
    bottle.disk(amberGlass,670,0,6.5)
    bottle.ring(steel,669,.42,.73)
    for(const y of [296,304,315,356,361,366,372]){
      bottle.ring(y===296||y===366?sky:midnight,y,.39,.92,1.12,5.03)
    }
    function wash(rows,m,d){
      bottle.wash(m,rows.map(([y,a,b])=>[y,A(a),A(b)]),d,Math.max(6,Math.ceil(Math.abs(rows[1][1]-rows[1][2])*9)))
    }
    function trace(rows,width=1.1,m=pen){
      bottle.trace(m,rows.map(([y,a])=>[A(a),y]),width,2.84)
    }
    // The back strip, wet edge and seam wrap around the shoulder.
    // The label's two corners are hand cut, with a narrow folded lap.
    wash([[307,1.98,2.33],[334,1.86,2.08],[362,1.96,2.26]],teal,.58)
    wash([[373,2.45,3.5],[412,2.48,3.31],[436,2.21,2.9],[466,1.94,2.47],
      [509,1.97,2.38],[534,2.26,2.34]],steel,.67)
    wash([[369,-2.31,-1.88],[407,-2.36,-1.95],[434,-2.5,-2.23],[464,-2.46,-2.11],
      [500,-2.53,-1.9],[636,-2.22,-1.81],[659,-2.09,-1.98]],porcelain,.71)
    wash([[506,2.37,3.82],[511,2.28,3.92],[585,2.24,3.94],[614,2.29,3.92],[617,2.38,3.84]],paper,1.21)
    wash([[513,2.35,3.84],[519,2.35,3.87],[523,2.39,3.85]],green,1.56)
    for(const [i,h] of [532,538,545,558,573,583,588,598].entries()){
      trace([[h,2.43],[h-.2,2.63],[h-.8,3.09],[h,3.75-.27*(i%3)]],i===3?1.63:.8,sepia)
    }
    trace([[513,3.9],[510,2.78],[511,2.33],[552,2.27],[609,2.31],[615,2.42],[615,3.81]],1.06)
    trace([[375,2.67],[419,2.48],[447,2.16],[467,2.1],[503,2.02]],1.82,silver)
    trace([[391,-2.12],[418,-2.27],[430,-2.24],[455,-2.34],[474,-2.12]],1.47,white)
    trace([[571,1.97],[617,1.94],[649,2.04],[657,2.19],[658,2.39]],1.34,lamp)
    trace([[627,2.17],[644,2.28],[647,2.97],[642,4.26]],1.06,sepia)
    wash([[307,-1.52,-.37],[346,-1.5,-.43],[373,-1.48,-.31],[409,-1.51,-.45],[424,-1.53,-.67],[452,-1.54,-1.36]],steel,.8)
    wash([[367,.56,1.5],[410,.6,1.52],[428,.65,1.55],[474,.84,1.57],[532,.75,1.5],[645,.96,1.53],[659,1,1.2]],porcelain,.86)
    wash([[426,-1.5,-1.1],[450,-1.58,-.6],[478,-1.6,-.24],[531,-1.52,-.73],[600,-1.54,-1.17],[645,-1.43,-1.25]],walnut,.88)
    wash([[529,.84,1.27],[543,.75,1.2],[595,.7,1.17],[656,.8,1.11]],gold,1.19)
    wash([[512,-1.57,1.27],[529,-1.57,1.35],[537,-1.42,1.26],[542,-1.29,1.12]],crystal,1.35)
    wash([[354,-1.25,-.88],[394,-1.3,-.86],[420,-1.31,-1.15],[431,-1.22,-1.17]],porcelain,1.36)
    wash([[427,-.43,.1],[441,-.42,.19],[451,-.33,.41],[466,-.36,.35],[498,-.66,.56]],steel,1.48)
    wash([[543,-1.46,-1.09],[584,-1.45,-1.19],[619,-1.41,-1.01],[656,-1.19,-.93]],porcelain,1.51)
    wash([[467,-.28,-.24],[471,-.61,.21],[482,-.87,.5],[501,-.96,.56],[536,-1,.55],[541,-.86,.43]],paper,1.72)
    wash([[472,-.49,-.19],[483,-.8,.37],[490,-.71,.48],[495,-.23,.49],[501,-.1,.49],[507,.08,.54],[514,.24,.5],[526,.32,.46]],slate,1.9)
    wash([[486,-.91,-.71],[499,-.98,-.78],[508,-.94,-.62],[517,-.98,-.83],[536,-.96,-.66]],bottleBlue,2.03)
    wash([[537,-1.07,.56],[548,-1.17,.54],[571,-1.15,.49],[577,-.93,.45]],green,2.1)
    wash([[593,-1.06,.46],[607,-1.08,.53],[625,-1,.44]],green,2.1)
    for(const y of [295,301,315,323,355,361,366,371,419]){
      trace([[y+1,-1.57],[y-1,-.73],[y-.7,.21],[y+2,1.44]],1.11)
      if(y===301||y===315||y===355)trace([[y+3,-1.34],[y+2,-.22],[y+3,.64]],1.69,white)
    }
    trace([[299,-.76],[348,-.82],[386,-.65],[414,-.81],[424,-1],[448,-1.16],[475,-1.31]],1.34)
    trace([[332,-.46],[358,-.56],[384,-.44],[414,-.55],[438,-.73],[454,-.98]],2.69,white)
    trace([[371,.73],[417,.66],[428,.8],[456,.97],[482,1.08],[526,1.02]],1.17)
    trace([[405,1.05],[437,1.16],[469,1.19],[534,1.08],[589,1.22],[652,1.32]],2.71,white)
    trace([[575,-1.14],[537,-1.1],[486,-.94],[471,-.54],[467,-.23],[473,.18],[486,.49],[537,.56],[576,.47]],1.24)
    for(const y of [538,578,593,607,626,643]){
      trace([[y-2,-1.08],[y,-.69],[y-1,-.15],[y+1,.51]],1.06)
    }
    trace([[554,-.71],[556,-.51],[556,.13]],1.57,sky)
    trace([[557,-.72],[559,-.49],[558,-.16],[558,.03]],.98)
    trace([[298,-1.18],[295,-.71],[294,.18],[295,.84],[302,.86]],1.12,silver)
    trace([[302,-1.53],[312,-1.21],[314,-.74],[310,-.51],[311,.25],[315,.82],[321,.71]],1.23)
    trace([[325,-1.05],[322,-.56],[325,.13],[324,.9],[341,.94],[351,.73]],1.18)
    trace([[355,-1.36],[352,-.94],[354,-.41],[355,.48],[358,.89]],1.22)
    trace([[361,-1.16],[359,-.1],[362,.74],[365,.59],[368,-.22],[371,-.66],[376,-.72]],1.04)
    trace([[375,-.74],[409,-.61],[416,-.72],[418,-.34],[419,.11],[416,.37]],1.2)
    trace([[425,-.63],[423,-.44],[424,.03],[427,.49],[433,.58]],1.17)
    trace([[422,.99],[449,.88],[477,.95],[514,.97],[535,.91],[546,.84]],1.2)
    trace([[448,-.89],[457,-.94],[461,-.83],[470,-.72],[476,-.88]],2.52,silver)
    trace([[444,-1.14],[459,-1.17],[470,-1.12],[474,-.95],[479,-.93]],1.02)
    trace([[430,-1.52],[452,-1.33],[476,-1.28],[504,-1.36],[543,-1.25],[584,-1.33],[644,-1.32],[660,-1.14]],1.39,midnight)
    trace([[538,.32],[536,.6],[535,.78],[540,1.03],[544,.99],[588,.89],[648,.98],[658,.9]],1.3)
    trace([[547,-1.25],[564,-1.16],[568,-1.26],[581,-1.18],[596,-1.2],[616,-1.15],[640,-1.09]],1.04)
    trace([[545,-.76],[546,-.23],[544,-.04],[542,.32],[544,.53]],1.42,silver)
    trace([[575,-.8],[578,-.44],[576,.26],[575,.42],[581,.44]],1.37,sky)
    trace([[581,-1.01],[580,-.74],[581,-.39],[581,.24],[584,.54]],1.25,white)
    trace([[593,-1.07],[597,-.71],[594,-.16],[596,.27],[595,.47]],1.06,silver)
    trace([[600,-.87],[600,-.46],[602,-.26],[601,.19]],1.16,sunken)
    trace([[617,-.95],[616,-.68],[616,-.16]],1.06)
    trace([[631,-1.12],[630,-.77],[628,-.29],[628,.31],[624,.53]],1.28,white)
    trace([[637,-.51],[634,-.16],[636,.15],[639,.08],[641,-.25]],1.39,sky)
    trace([[640,-.98],[644,-.83],[642,-.46],[646,-.22],[644,.05],[646,.44]],1.27)
    trace([[654,-.96],[658,-.78],[657,-.64],[655,-.54],[656,-.34]],1.18,sky)
    trace([[565,-.74],[563,-.51],[562,-.17],[560,.21]],1)
    trace([[643,-.66],[636,-.38],[638,-.17],[637,.19],[642,.28],[644,-.22],[641,-.59]],1.65,white)
    trace([[652,-.94],[652,-.49],[650,.08],[651,.52]],.95,sepia)
    // Calligraphic touches on the curved paper, open to the right.
    for(const path of [
      [[489,-.52],[486,-.69],[492,-.82],[504,-.78],[502,-.61],[496,-.53]],
      [[507,-.59],[486,-.44],[494,-.32],[486,-.19],[499,-.23],[501,-.09],[494,-.05]],
      [[490,-.12],[494,.08],[493,.23],[501,.29],[508,.22],[505,.08]],
      [[515,-.78],[512,-.62],[516,-.48],[531,-.57],[534,-.83],[529,-.76]],
      [[511,-.41],[531,-.37],[522,-.25],[516,-.21],[527,-.15],[517,-.03],[524,.08]],
      [[517,-.19],[514,.02],[518,.15],[519,.31],[526,.26],[529,.42]],
      [[533,-.3],[530,-.08],[531,.14],[530,.34]]
    ])trace(path,.95,sunken)
    for(const path of [
      [[489,-.88],[488,-.71],[492,-.62],[496,-.65],[505,-.62],[506,-.52]],
      [[501,-.63],[503,-.78],[509,-.7],[507,-.56],[498,-.55]],
      [[486,-.42],[493,-.34],[492,-.26],[490,-.21],[495,-.23]],
      [[500,.01],[497,.14],[499,.26],[503,.19],[507,.26],[508,.17]],
      [[514,-.86],[516,-.71],[524,-.68],[532,-.81],[527,-.6],[534,-.54]],
      [[510,-.38],[512,-.25],[512,-.07],[511,.04],[515,.05]],
      [[528,-.03],[524,.04],[532,.01],[527,.16],[529,.26],[527,.37]]
    ])trace(path,.83,sepia)
  }
  houseBottle()
  condiments(tools)
  tableCard(tools)
  finishPart('Counter service')
  worktop(tools)
  plank([[-710,674,486],[2174,661,486],[2156,677,486],[-703,691,486]],oak,8)
  // Reflected wood grain drifts over the underside of the bevel.
  const grain=(rows,m,z)=>grid(5,(rows.length-1)*5,m,(u,v)=>{
    const [x,y,b]=sample(rows,v*(rows.length-1))
    return pt(x,lerp(y,b,u),z)
  },false)
  grain([[-120,685,694],[136,686,706],[317,689,697],[568,690,704],[814,684,699],
    [954,683,717],[1173,687,702],[1458,685,718],[1685,682,711]],set('#33232c','#1c1923',.08,{seamInk:0}),485)
  grain([[180,733,735],[240,725,733],[317,720,738],[412,721,737],[594,716,735],
    [779,726,730],[1019,708,736],[1230,721,739],[1538,722,742]],set('#413339','#322329',.07,{seamInk:0}),485)
  line([[-20,675,486],[115,674,486],[291,672,486],[503,672,486],[616,670,486],[733,670,486],[1119,664,486],[1490,662,486]],2.05,silver)
  line([[28,676,487],[182,674,487],[343,673,487],[470,675,487]],.96,white)
  line([[512,671,488],[566,672,488],[649,672,488],[709,670,488],[787,669,488],[950,669,488],[1020,667,488]],1.13,midnight)
  line([[987,668,488],[1051,665,488],[1182,666,488],[1331,664,488],[1433,666,488]],1.51,silver)
  line([[386,666,488],[442,670,488],[495,668,488]],1.29,midnight)
  line([[94,684,489],[157,687,489],[273,685,489],[336,687,489]],.91,sepia)
  line([[339,690,488],[351,693,488],[433,691,488],[507,691,488],[575,690,488],[613,687,488]],1.83,silver)
  line([[410,708,488],[461,705,488],[486,700,488],[578,697,488]],1.29,midnight)
  line([[463,704,488],[512,698,488],[573,697,488],[611,693,488]],1.63,silver)
  line([[184,735,488],[300,733,488],[453,741,488],[576,737,488]],1.27)
  line([[0,688,488],[274,687,489],[436,688,489],[762,685,489],[1186,687,489],[1479,691,489]],1.38,midnight)
  line([[31,736,489],[136,738,489],[327,733,489],[442,740,489],[640,731,489],[878,732,489],[1124,738,489],[1487,747,489]],2.05,ink('#80636a'))
  line([[241,705,490],[328,700,490],[410,701,490],[477,700,490],[505,697,490]],1.28,sepia)
  line([[342,692,491],[354,698,491],[354,704,491],[359,706,491]],1.56,sky)
  line([[601,690,491],[615,689,491],[620,681,491],[624,686,491],[635,689,491]],1.27,silver)
  const gleam=ink('#9d94ac')
  for(const [path,r,m] of [
    [[[464,690],[498,693],[520,692],[594,690]],2,sepia],
    [[[353,701],[349,706],[357,707],[355,711]],1.78,silver],
    [[[434,692],[454,690],[474,692]],1.66,sepia],
    [[[470,706],[534,704],[593,698],[612,693]],.89,gleam],
    [[[178,708],[277,700],[315,700],[341,703]],1.31,sepia],
    [[[215,729],[317,737],[373,734],[396,740],[494,739],[488,728]],1.12,midnight],
    [[[471,721],[498,727],[530,726],[575,717]],1.29,pen],
    [[[219,683],[243,682],[254,686],[299,684]],1.03,gleam],
    [[[593,697],[625,695],[637,686],[667,686]],1.6,pen],
    [[[615,687],[620,682],[626,683],[630,689],[621,694]],2.17,ink('#504653')],
    [[[657,690],[757,685],[814,686],[855,688],[892,687]],1.14,pen],
    [[[904,687],[957,684],[1056,688],[1131,686]],1.44,gleam],
    [[[1012,723],[1098,733],[1220,736],[1304,743],[1476,750]],2.1,ink('#605059')],
    [[[1201,715],[1308,728],[1377,727],[1470,708]],1.11,sepia],
    [[[1068,687],[1130,684],[1183,688],[1367,683],[1432,685]],1.27,silver]
  ])line(path.map(([x,y])=>[x,y,492]),r,m)
  for(let i=0;i<49;i++){
    const x=321+rng()*1114,y=684+4*rng()+(x<600?3:0)
    ball(x,y,494,.3+rng()*1.56,.34+rng()*.67,.7,i%3===0?silver:sepia)
  }
  for(let i=0;i<35;i++) {
    const x=rng()*1500,y=685+rng()*48
    line([[x,y,489],[x+rng()*32+8,y+rng()*2,489],[x+40+rng()*38,y-1,489]],.4+rng()*.76,i%5===0?ink('#a2726d'):sepia)
  }
  finishPart('Counter')
  chairs(tools)
  finishPart('Seating')
  floor(tools)
  const flooring=finishPart('Floor')
  const bubble = new T.SphereGeometry(1,8,6)
  const bubbles = Array.from({length:8},()=>{
    const bead = new T.Mesh(bubble,lamp)
    bead.name='Highball • carbonation'
    scene.add(bead)
    return bead
  })
  return (t,camera)=>{
    // Looking through a wall from outside the room is an architectural
    // cutaway. All furniture, props and the character retain true depth.
    const {z}=camera.position
    sideCutaways(camera.position)
    overhead.visible=underCeiling(camera.position)
    rackUnit.visible=seeShelves(camera.position)
    pinboard.visible=z> -115
    service.visible=z> -2010
    flooring.visible=camera.position.y> -555
    for(let i=0;i<bubbles.length;i++){
      const phase=(t*(.23+.07*(i%3))+.1761*i)%1
      bubbles[i].position.copy(highball.chart(421+((i*11)%39)+Math.sin(i+t*3),654-62*phase,1.9))
      bubbles[i].scale.setScalar((.65+.26*(i%4))*Math.sin(phase*pi))
    }
  }
}
