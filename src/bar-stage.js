import * as T from 'three'
import {batchSurfaces,markStroke} from './surfaces.js'
import {paint,ink} from './paint.js'
import {D,pt,white,pen} from './bar-rig.js'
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
  // [height, left, right, depth of center, sagittal radius]
  function lathe(rows,m,n=36,steps=3) {
    grid(n,(rows.length-1)*steps,m,(u,v)=>{
      const [y,a,b,z,r] = steps===1 ? rows[Math.round(v*(rows.length-1))] : sample(rows,v*(rows.length-1))
      return pt(lerp(a,b,0.5+0.5*Math.cos(2*pi*u)),y,z+r*Math.sin(2*pi*u))
    })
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
  const contour = (rows,x,y) => {
    let i = 1
    while(i<rows.length-1 && y>rows[i][0]) i++
    const [ya,la,ra,za,da] = rows[i-1], [yb,lb,rb,zb,db]=rows[i]
    const k = T.MathUtils.clamp((y-ya)/(yb-ya),0,1),a=lerp(la,lb,k),b=lerp(ra,rb,k)
    return lerp(za,zb,k)+lerp(da,db,k)*Math.sqrt(Math.max(0,1-((x-(a+b)/2)/((b-a)/2))**2))
  }
  // Keep construction lines and gathering attached when orbiting the model.
  function onSurface(surface,points,w,m=pen) {
    const path=[]
    for(let i=0;i<=3*(points.length-1);i++){
      const [x,y]=sample(points,i/3)
      path.push([x,y,surface(x,y)+3.5])
    }
    line(path,w,m)
  }
  // Set carpentry. Build quadrilateral solids from perspective layout corners,
  // then run a fine, slightly off-register pen stroke along selected edges.
  const set=(base,shadow,spec=.12,extra={})=>paint(base,{region:'set',shadow,spec,...extra})
  const ultramarine=set('#1c1d34','#151321',.025)
  const night=set('#211826','#170f19',.03)
  const wall=set('#242440','#1c192b',.035)
  const pane=set('#302941','#231d2d',.05)
  const denim=set('#2c3860','#191f40',.08)
  const marine=set('#40558b','#24305e')
  const walnut=set('#483039','#2a1c25',.17)
  const oak=set('#975c4d','#5d3b3c',.3)
  const edge=set('#704946','#40292f',.14)
  const cider=set('#bc8258','#835236',.48)
  const cork=set('#dfb469','#916039',.54)
  const steel=set('#697397','#3b405d',.4)
  const crystal=set('#a6afd6','#5c648b',.6)
  const bottleBlue=set('#7986af','#454e76',.45)
  const porcelain=set('#d7d5df','#9d96ab',.25)
  const slate=set('#b0b1ce','#7e819e',.25)
  const paper=set('#d5cdd6','#a799aa',.06)
  const reserve=set('#e6e0e3','#c7bfd1',.1,{unink:1})
  const vermilion=set('#b52e36','#711f30',.44)
  const wine=set('#6d283c','#451d32',.32)
  const green=set('#46845c','#275640',.34)
  const teal=set('#346157','#20453c',.36)
  const amber=set('#bc6e3a','#7c412d',.46)
  const gold=set('#c69052','#835036',.74)
  const topaz=ink('#ffc97d'), silver=ink('#cacde8')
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
    panel([[x,y,z],[x+w,y+d,z],[x+w*1.03,y+h+d,z],[x-2,y+h,z]],m,2,1.1)
    ball(x+w*.48,y+d*.45+10,z+4,3,4,2,strokeMat)
    for(let i=0;i<rules;i++) {
      const u=x+w*(.1+rng()*.11), v=y+h*(.17+.74*i/rules),s=w*(.31+rng()*.48)
      writing([[u,v,z+5],[u+.23*s,v+.23*s*slant+rng()*2,z+5],
        [u+.42*s,v+.42*s*slant-2,z+5],[u+.69*s,v+.69*s*slant+1,z+5],[u+s,v+s*slant-2,z+5]],i===0?1.9:.96,strokeMat)
      if (rng()>.61) writing([[u-5,v+6,z+6],[u+11,v+2,z+6],[u+s*.58,v+3+s*.58*slant,z+6]],.82,strokeMat)
    }
  }
  // Ceiling and the service door at the far end.
  box(728,450,-2975,3900,2200,60,night)
  panel([[-560,-780,-2450],[2170,-630,-2380],[680,331,-2280],[-560,219,-2290]],ultramarine,28,0)
  panel([[-670,181,-2230],[649,326,-2230],[651,1102,-2230],[-640,1091,-2230]],wall,40)
  panel([[560,351,-2202],[860,178,-1500],[845,981,-1500],[554,978,-2202]],denim,32)
  for(let i=0;i<18;i++) {
    const x=i*46-210, y=260+x*.1,z=-2222
    panel([[x,y,z],[x+45,y+4.6,z],[x+45,906,z],[x,906,z]],i%4===1?pane:wall,10,.7,midnight)
    line([[x+4,y+7,z+8],[x+5,y+52,z+8],[x+4,y+170+rng()*80,z+8]],.76)
  }
  line([[-30,253,-2208],[118,265,-2208],[336,287,-2208],[586,315,-2208],[647,323,-2208]],2.5)
  line([[132,269,-2204],[290,285,-2204],[412,302,-2204],[602,323,-2204]],1.08)
  panel([[338,376,-2112],[545,397,-2112],[524,715,-2112],[304,708,-2112]],night,52,1.6)
  panel([[349,392,-2093],[521,408,-2093],[497,709,-2093],[324,697,-2093]],ultramarine,22,1.62)
  panel([[353,396,-2088],[513,412,-2088],[491,678,-2088],[333,670,-2088]],denim,8,1.28)
  for (let i=0;i<8;i++) {
    const x=355+i*21
    line([[x,397+(x-352)*.1,-2070],[x+2+rng()*7,447,-2070],[x-17,535,-2070],[x+7,611,-2070]],.87,i%2?midnight:ink('#202444'))
  }
  for(let i=0;i<3;i++) box(375+i*56,401+i*5.5,-2055,40,6,8,night,-.1)
  panel([[402,333,-2081],[516,346,-2081],[510,389,-2081],[396,376,-2081]],walnut,12,1.58)
  panel([[410,341,-2076],[507,351,-2076],[503,380,-2076],[404,370,-2076]],night,4,.95)
  for(let i=0;i<5;i++) {
    const x=416+16*i,y=352+i*1.6
    writing([[x,y+8,-2067],[x+6,y,-2067],[x+10,y+12,-2067],[x+15,y+3,-2067]],2.5,ink('#672d30'))
  }
  box(49,365,-1821,182,9,62,night,-.08)
  box(49,374,-1830,175,8,51,pane,-.08)
  for(let i=0;i<4;i++) {
    const x=24+i*28
    line([[x-30,352,-1881],[x-40,307,-1881],[x-27,278,-1881],[x,284,-1881],[x+5,327,-1881],[x-12,354,-1881]],1.5)
  }
  ball(511,278,-1910,22,12,6,night,.17)
  ball(511,277,-1903,18,8,4,pane,.17)
  poster(166,372,91,140,-1981,marine,.14,8)
  poster(233,473,75,106,-1930,denim,.14)
  poster(147,545,104,84,-1920,wine,.08,4)
  poster(571,472,67,104,-1550,bottleBlue,-.56,4)
  poster(590,451,72,114,-1510,slate,-.51,6)

  // Side wall and bottle shelves. Each course gets progressively larger,
  // with closer bottles projecting in front of the far ones.
  panel([[598,357,-2050],[1900,-590,-55],[1900,1180,-55],[598,963,-2050]],walnut,95,1.3)
  panel([[653,351,-1930],[1300,-90,-292],[1303,840,-292],[653,861,-1930]],night,80,1.5)
  function rack(x1,y1,z1,x2,y2,z2,h) {
    panel([[x1,y1,z1],[x2,y2,z2],[x2,y2+h,z2],[x1,y1+h,z1]],edge,98,1.2)
    panel([[x1,y1+h,z1],[x2,y2+h,z2],[x2+31,y2+h+12,z2-95],[x1+20,y1+h+5,z1-95]],night,18,.93)
    line([[x1,y1+1,z1+5],[(x1+x2)/2,(y1+y2)/2,(z1+z2)/2+6],[x2,y2+1,z2+4]],1.39,ink('#b38a85'))
  }
  rack(610,343,-1850,1240,-97,-185,36)
  // Glass feet catch the oblique ceiling light just above the cornice.
  for(let i=0;i<11;i++){
    const x=878+i*29,y=343-(x-610)*440/630,z=-1850+(x-610)*1665/630-48
    line([[x-8,y+1,z],[x-5,y-28,z],[x+2,y-47,z],[x+7,y-44,z],[x+11,y-16,z]],1.21,midnight)
    line([[x-4,y-6,z],[x+4,y-15,z],[x+12,y-18,z]],.9,sunken)
  }
  rack(684,432,-1710,1222,220,-186,18)
  rack(647,582,-1740,1240,442,-154,20)
  rack(705,656,-1605,1270,618,-183,31)
  // Glass is built as opaque painted sections, preserving the irregular light
  // shapes and bands through the neck, shoulder and label even in line mode.
  function bottle(x,y,z,w,h,bodyMat,label,capMat,kind=0,shelved=false) {
    const nw=kind===1?.135:kind===2?.212:.159
    const neckEnd=kind===1?.32:kind===2?.22:.35
    const sx=u=>x+u*w, sy=v=>y-h+v*h
    const ring=(t,r)=>[sy(t),sx(-r),sx(r),z,w*r]
    const profile=[ring(0,.001),ring(.005,nw*1.05),ring(.024,nw),ring(neckEnd-.045,nw*.9),ring(neckEnd,nw*1.06),
      ring(neckEnd+.042,.34),ring(neckEnd+.107,.492),ring(neckEnd+.158,.5),ring(.92,.487),
      ring(.978,.47),ring(.996,.42),ring(1,.018)]
    const front=(u,v,d=3)=>[sx(u),sy(v),contour(profile,sx(u),sy(v))+d]
    const stripe=(pts,t,m,draw=line)=>draw(pts.map(([u,v,r])=>[...front(u,v,5),r]),t,m)
    const band=(start,end,width,m,d=1.8)=>{
      grid(16,4,m,(u,v)=>{
        const t=lerp(start,end,v)+.006*Math.sin(3.1*u),a=(.5-u)*width*pi
        const r=contour(profile,x,sy(t))-z
        return pt(x+(r+d)*Math.sin(a),sy(t),z+(r+d)*Math.cos(a))
      })
    }
    lathe(profile,bodyMat,18,1)
    lathe([ring(.003,nw*1.1),ring(.013,nw*1.15),ring(.05,nw*1.09),ring(.056,nw*1.15),ring(.094,nw*1.1),ring(.1,nw)],capMat,14,1)
    band(.117,.15,1.5,capMat)
    band(.571,.811,.87,label)
    band(.841,.9,.75,label)
    const rim=shelved?sky:white
    stripe([[-nw*.75,.022],[-nw*.74,.056],[-nw*.66,.085]],w*.025,rim)
    stripe([[-nw*.6,.121],[-nw*.61,.177],[-nw*.72,.27]],w*.036,rim)
    stripe([[-.23,neckEnd+.045],[-.32,neckEnd+.073],[-.4,neckEnd+.109],[-.415,neckEnd+.153]],w*.035,rim)
    stripe([[.22,neckEnd+.048],[.38,neckEnd+.112],[.42,.555],[.433,.724]],w*.03,rim)
    stripe([[-.41,.58],[-.43,.701],[-.44,.927]],w*.021,rim)
    stripe([[-.34,.94],[-.22,.966],[.07,.97],[.21,.96]],w*.02,silver)
    stripe([[-.34,.604],[-.21,.593],[.023,.599],[.34,.591]],w*.022,sepia)
    stripe([[-.28,.758],[-.17,.766],[.14,.755],[.2,.76]],w*.022,sepia)
    if(kind===1)band(.505,.537,.89,cork)
    if(kind===2)band(.176,.246,1.1,label)
    const sigil=[
      [[-.29,.636],[-.06,.638],[.22,.671],[-.18,.66],[-.32,.71]],
      [[-.31,.666],[-.11,.696],[.07,.643],[.23,.665],[.07,.712]],
      [[-.25,.69],[.14,.644],[.24,.653],[.02,.687],[-.08,.717]]
    ]
    stripe(sigil[kind],w*.05,kind===1?midnight:ink('#872f38'),writing)
    if(shelved){
      stripe([[-.14,.031],[-.11,.29],[-.42,neckEnd+.09],[-.49,.555],[-.47,.884]],1,midnight)
      stripe([[.12,.144],[.16,neckEnd],[.49,neckEnd+.12],[.465,.679]],.99,midnight)
    }
  }
  const bodies=[bottleBlue,teal,steel,amber,denim,wine,steel]
  const labels=[steel,bottleBlue,slate,bottleBlue,wall]
  const caps=[gold,wine,steel,teal,night]
  for(let r=0;r<2;r++) {
    const low=r===1, end=low?1240:1222, start=low?647:684
    let x=685, k=0
    while(x<end-9) {
      const u=(x-start)/(end-start), w=lerp(18,49,u)*(.84+.37*rng()),h=lerp(49,143,u)*(.76+.35*rng())
      const y=lerp(low?582:432,low?442:220,u),z=lerp(low?-1740:-1710,low?-154:-186,u)-25
      bottle(x,y+4,z,w,h,bodies[(k+5*r)%7],labels[(k+2*r)%5],caps[(3*k+r)%5],k%3,true)
      x+=w*(.82+.24*rng())
      k++
    }
  }
  for (const [x,y,z,dx,dy,dz] of [[742,383,-1431,1209,197,-121],[759,542,-1462,1215,408,-97]]) {
    panel([[x,y,z],[dx,dy,dz],[dx,dy+7,dz],[x,y+4,z]],cork,8,1.13)
    for(let i=0;i<5;i++) {
      const u=i*.218
      box(lerp(x,dx,u),lerp(y,dy,u)+17,lerp(z,dz,u)+6,5,38,6,gold)
    }
  }

  // Handbills behind the bottles; a few unpainted slips of paper.
  panel([[1238,-77,-123],[1670,-430,-121],[1670,888,-121],[1227,799,-123]],walnut,65,1.15)
  poster(1217,89,184,169,-101,marine,-.56,7,ink('#181934'))
  poster(1260,128,95,110,-96,marine,-.46,5)
  poster(1179,338,97,142,-96,paper,-.44,6)
  poster(1242,218,106,159,-85,porcelain,-.46,7)
  poster(1262,460,117,111,-81,paper,-.22,4)
  poster(1412,-53,116,306,-70,slate,.36,8,ink('#442a37'))
  panel([[1284,478,-61],[1373,460,-61],[1362,542,-61],[1272,555,-61]],reserve,3,1.01)
  line([[1279,564,-54],[1308,558,-54],[1368,545,-54]],1.67)
  for(let i=0;i<4;i++) {
    const x=1431+4*i,y=21+i*55
    writing([[x,y+12,-64],[x+14,y,-64],[x+18,y+13,-64],[x+30,y+4,-64],[x+13,y+25,-64],[x+57,y+8,-64]],2.7,ink('#a13639'))
  }
  panel([[1318,377,-67],[1382,354,-67],[1397,411,-67],[1305,424,-67]],porcelain,2,1.06)
  line([[1268,568,-52],[1303,563,-52],[1334,557,-52],[1351,555,-52]],5.42,ink('#766973'))
  line([[1253,213,-75],[1289,201,-74],[1322,185,-74],[1346,176,-74]],3.1,ink('#77788c'))
  line([[1248,224,-73],[1254,208,-73],[1267,206,-73],[1280,193,-73]],1.18)
  line([[1397,217,-43],[1432,224,-43],[1506,241,-43]],3.05,ink('#9f684b'))
  box(1359,369,-59,15,33,5,cider,.16)
  box(1324,437,-56,10,39,4,cider,.19)

  // Polished brass, porcelain handles and the drip tray.
  const pipe=(rows,m=gold)=>stroke(rows,m,16,3)
  bottle(70,674,102,60,195,teal,paper,vermilion,1)
  bottle(173,669,128,46,134,amber,porcelain,night,2)
  lathe([[457,130,163,160,20],[471,119,169,160,25],[501,115,167,160,25],[523,111,165,160,26],
    [526,103,173,160,34],[544,102,170,160,34],[552,115,161,160,22],[633,110,156,160,22],[654,103,162,160,31],[670,101,164,160,31]],gold,32,1)
  lathe([[520,108,171,160,32],[526,100,174,160,36],[532,103,174,160,36]],cork,22,1)
  pipe([[104,451,163,2],[114,452,163,21],[144,449,163,28],[174,447,163,26],[190,450,163,20],[210,451,163,14],[220,451,163,2]])
  pipe([[185,453,160,11],[221,450,163,12],[263,452,164,9],[277,451,166,7],[281,451,166,1]])
  ball(155,445,185,20,23,15,cider)
  line([[119,473,202],[162,476,202],[186,472,202],[187,432,202],[178,424,202]],1.18)
  line([[207,435,195],[211,443,196],[208,467,195]],1.13)
  line([[114,431,191],[108,440,195],[108,456,194],[115,470,194]],3.1,white)
  line([[124,466,202],[117,451,202],[123,433,202],[143,423,202]],1.76)
  line([[138,433,205],[147,427,206],[162,428,206],[169,437,206]],3.69,white)
  line([[142,443,205],[151,451,206],[167,447,206],[173,437,206]],1.67,sepia)
  line([[130,486,193],[124,493,193],[122,514,193]],2.4,lamp)
  line([[126,528,198],[144,533,198],[160,534,198]],.84,sepia)
  line([[116,475,190],[116,503,190],[112,519,190],[124,522,190],[150,521,190],[164,524,190]],1.24)
  line([[113,519,191],[131,516,191],[146,520,191],[162,517,191]],.91,sepia)
  line([[126,478,191],[125,496,191],[122,518,191]],1.18,sepia)
  line([[131,463,201],[151,469,203],[180,466,201],[187,461,201]],1.15)
  line([[141,425,205],[135,434,205],[136,440,205],[141,450,205],[154,454,205],[170,449,205]],1.22,sepia)
  line([[186,433,199],[203,438,199],[206,456,199],[203,465,199],[184,469,199]],1.28,sepia)
  line([[185,455,199],[204,456,199],[209,451,199]],1.05)
  line([[211,438,199],[223,447,199],[231,450,199],[249,451,199],[266,449,199]],1.02,sepia)
  for (const [x,y,z] of [[237,385,163],[271,347,162]]) {
    pipe([[x-19,451,z,8],[x-17,466,z,10],[x-9,481,z,8],[x,497,z,6],[x+3,502,z,1]])
    pipe([[x-3,454,z,6],[x-3,440,z,7],[x-4,y+24,z,5],[x,y+5,z,4]])
    pipe([[x-4,440,z+4,5],[x-4,433,z+4,8],[x-3,y+32,z+4,7],[x,y+8,z+4,9],[x+1,y,z+4,2]],cider)
    line([[x+3,y+2,z+17],[x-2,y+6,z+17],[x-5,y+21,z+17],[x-4,y+31,z+17]],3.6,white)
    line([[x-8,433,z+16],[x-4,435,z+16],[x+2,434,z+16]],1.7,white)
    line([[x-17,467,z+13],[x-12,477,z+13],[x+3,499,z+13]],1.51,topaz)
    line([[x-19,457,z+14],[x-9,464,z+14],[x-4,480,z+14],[x+4,493,z+14]],.98,sepia)
  }
  // Napkin caddy and cash drawer. Loose paper corners catch the light.
  panel([[29,574,205],[48,542,205],[87,553,205],[58,674,205]],porcelain,23,1.28)
  panel([[80,559,209],[104,551,209],[119,620,209],[73,610,209]],reserve,10,1.16)
  box(35,641,196,54,63,37,steel)
  box(18,628,219,5,74,7,vermilion,.39)
  box(26,626,221,4,64,8,vermilion,.27)
  line([[6,661,247],[13,654,247],[21,656,247],[29,648,247]],1.27)
  panel([[120,671,239],[129,577,239],[251,582,239],[284,669,239]],slate,85,1.47)
  panel([[131,671,247],[151,623,247],[260,618,247],[280,666,247]],porcelain,37,1.15)
  panel([[150,631,255],[234,631,255],[231,657,255],[145,655,255]],paper,12,1.08)
  panel([[183,620,257],[245,581,257],[252,584,257],[190,622,257]],porcelain,8,1.04)
  line([[138,651,262],[152,649,262],[183,654,262],[230,654,262]],1.06)
  line([[187,611,263],[218,594,263],[245,582,263]],1.18)
  line([[141,586,255],[159,584,255],[203,588,255],[227,586,255]],.99,sepia)
  line([[197,611,255],[196,593,255],[203,590,255],[232,591,255]],1.12)
  line([[249,583,266],[254,587,266],[251,627,266],[263,626,266],[265,605,266]],1.13)
  line([[151,636,266],[156,634,266],[160,641,266]],1.01,sepia)
  line([[46,560,246],[40,593,246],[42,613,246],[36,672,246]],1.28)
  line([[59,556,246],[78,563,246],[79,572,246],[74,575,246],[73,592,246]],1.11,sepia)
  line([[128,667,259],[168,664,259],[203,665,259],[238,661,259],[287,666,259]],1.19)
  for(let i=0;i<5;i++) box(267+i*6,637,239-i,5,51-i*4,4,i%2?paper:slate,-.09-.035*i)
  // Orange slice and coupe.
  ball(321,588,221,22,19,6,cork,.53)
  ball(322,589,227,18,16,4,porcelain,.53)
  for (const t of [-2.7,-1.97,-1.27,-.6,.17,.94,1.62,2.37]) {
    line([[322,589,233],[322+8*Math.cos(t),589+7*Math.sin(t),233],[322+17*Math.cos(t),589+15*Math.sin(t),233]],.97,topaz)
  }
  ball(351,667,259,22,3,18,steel)
  pipe([[350,667,263,4],[350,654,263,2.1],[350,632,263,2.7],[350,625,263,6]],crystal)
  // Treat the liquid, ice, straw and highlights as painted facets of the
  // same turned vessel. Sample its surface at every stroke subdivision.
  function glassWall(rows){
    const point=(x,y,d=2)=>[x,y,contour(rows,x,y)+d]
    function highlight(path,r=1.04,m=pen,d=2){
      const count=(path.length-1)*6
      line(Array.from({length:count+1},(_,i)=>point(...sample(path,i/6),d)),r,m)
    }
    function facet([a,b,c,d],m){
      grid(12,6,m,(u,v)=>{
        const coord=j=>lerp(lerp(a[j],b[j],u),lerp(d[j],c[j],u),v)
        return pt(...point(coord(0),coord(1),1.05))
      },false)
      highlight([a,b,c,d,a],.91,sepia)
    }
    const [,left,right,z,depth]=rows[0]
    const center=(left+right)*.5
    const lip=t=>[center+.5*(right-left)*Math.cos(t),rows[0][0]+2.6*Math.sin(t),z+depth*Math.sin(t)]
    line(Array.from({length:49},(_,i)=>lip(i*pi/24)),1.06)
    line(Array.from({length:21},(_,i)=>lip(1.7+i*.052)),1.13,silver)
    return {point,highlight,facet}
  }
  const coupe=[[589,316,387,259,35],[596,317,388,259,35],[600,321,384,259,31],
    [615,334,370,259,18],[627,345,359,259,7],[634,351,352,259,1]]
  lathe(coupe.slice(0,3),crystal,32,1)
  lathe(coupe.slice(2,5),cider,32,1)
  lathe(coupe.slice(4),crystal,32,1)
  const bowl=glassWall(coupe)
  bowl.highlight([[323,593],[331,604],[343,617],[352,615],[359,621]],1.23,white)
  bowl.highlight([[327,603],[342,604],[347,603],[363,605],[380,602]],1.04,sepia)
  bowl.highlight([[343,610],[354,612],[361,619]],1.97,lamp)
  bowl.highlight([[319,596],[332,600],[357,598],[381,597]],1.55,ink('#84a56f'))
  bowl.highlight([[321,593],[340,613],[352,627]],1.12)
  ball(373,595,284,8,8,6,vermilion)
  line([[372,595,291],[375,589,291],[381,586,290]],.98)
  line([[372,598,291],[369,594,291],[371,591,291]],1.65,white)
  line([[350,656,269],[350,666,269],[366,667,269]],1.41,white)

  const tumbler=[[543,399,487,293,42],[550,399,487,293,42],[587,404,482,293,37],
    [612,407,478,293,34],[645,410,475,293,31],[663,411,473,293,30],[670,412,471,293,29]]
  lathe(tumbler.slice(0,3),steel,36,1)
  lathe(tumbler.slice(2,4),set('#d58a60','#a3604a',.47),36,1)
  lathe(tumbler.slice(3,6),set('#ab6042','#733932',.28),36,1)
  lathe(tumbler.slice(5),steel,36,1)
  const {point:glassPoint,highlight,facet}=glassWall(tumbler)
  highlight([[434,546],[431,559],[436,583]],1.25,midnight)
  highlight([[468,546],[463,575],[456,590],[452,593]],1.16,midnight)
  highlight([[458,584],[457,572],[465,562],[467,546]],.95,sky)
  highlight([[484,547],[481,559],[479,584]],2.13,silver)
  highlight([[414,594],[420,604],[421,613],[423,656]],5.75,amber)
  highlight([[463,605],[466,624],[466,647],[463,663]],5.82,sky)
  highlight([[469,604],[472,622],[468,663]],1.09,midnight)
  highlight([[437,610],[445,623],[454,624],[464,621]],.92,sepia)
  highlight([[449,634],[458,641],[457,656]],1.08,sepia)
  facet([[419,592],[442,585],[445,607],[426,613]],paper)
  facet([[446,587],[472,593],[468,609],[441,604]],slate)
  facet([[456,606],[472,602],[464,621],[451,615]],porcelain)
  highlight([[406,589],[426,583],[453,585],[480,588]],1.06)
  highlight([[403,549],[409,584],[415,658]],2.56,silver)
  highlight([[474,547],[475,564],[472,586]],2.76,white)
  highlight([[417,598],[420,608],[421,647]],2.37,white)
  highlight([[465,609],[466,634],[461,662]],2.78,silver)
  highlight([[417,665],[446,666],[469,665]],1.8,white)
  highlight([[405,592],[415,602],[418,615],[434,613],[448,615],[453,606]],1.12)
  highlight([[463,618],[466,606],[470,601],[474,614],[472,628]],1.18)
  highlight([[425,610],[430,602],[438,602],[444,607]],2.06,white)
  highlight([[412,662],[426,664],[444,663],[464,665],[472,663]],1.03,sepia)
  pipe([[376,520,322,2.1],[394,514,324,2.8],[408,510,326,3],[413,517,328,2.9],
    ...[[419,550,2.7],[425,584,2.6],[435,616,2.3],[440,653,1.8]].map(([x,y,r])=>[...glassPoint(x,y,3.6),r])],vermilion)
  line([[377,519,325],[404,510,329],[411,512,331],[417,544,336]],.98,ink('#fa7361'))
  // Tumblers, overturned goblets and the large foreground bottle.
  function goblet(x,y,z,w,h) {
    const row=(u,v)=>[y-h+h*u,x-w*v,x+w*v,z,w*v]
    lathe([row(0,.4),row(.035,.48),row(.074,.38),row(.119,.082),row(.48,.057),row(.551,.196),row(.614,.359),row(.75,.488),row(1,.499)],bottleBlue,20,1)
    const brush=(points,r,m)=>line(points.map(([u,v])=>[x+w*u,y-h+h*v,z+w*.52]),r,m)
    brush([[-.49,.036],[-.31,-.007],[.12,-.017],[.4,0],[.5,.05],[.29,.093],[-.21,.084],[-.43,.06]],1.08,midnight)
    brush([[-.23,.063],[-.046,.12],[-.083,.45],[-.31,.61],[-.45,.82],[-.42,.99]],.95,sunken)
    brush([[.25,.07],[.071,.14],[.05,.48],[.33,.63],[.47,.85]],.98)
    brush([[-.34,.71],[-.13,.59],[.08,.61],[.21,.69]],2.82,silver)
    brush([[-.39,.83],[-.18,.85],[-.06,.91],[.17,.87]],3.14,sky)
    line([[x-w*.32,y-h*.98,z+w*.51],[x-w*.44,y-h*.937,z+w*.51],[x-w*.05,y-h*.894,z+w*.51],[x+w*.12,y-h*.903,z+w*.51]],1.77,silver)
    line([[x-3,y-h*.89,z+w*.49],[x-4,y-h*.527,z+w*.49],[x-w*.27,y-h*.409,z+w*.49]],1.9,white)
    line([[x+w*.31,y-h*.38,z+w*.5],[x+w*.41,y-h*.28,z+w*.5],[x+w*.425,y-h*.11,z+w*.5]],1.76,silver)
    line([[x-w*.38,y-h*.05,z+w*.51],[x-w*.16,y-h*.02,z+w*.51],[x+w*.35,y-h*.032,z+w*.51]],1.55,white)
  }
  goblet(1085,666,-7,71,136)
  goblet(1044,666,25,40,60)
  goblet(1101,666,45,56,79)
  goblet(1005,666,7,34,37)
  // The foreground bottle is painted around the glass. An irregular
  // arched label and its two green bands turn with the body on orbit.
  function houseBottle(){
    const z=236
    const profile=[
      [293,1181,.1],[294,1181,14],[299,1181,17],[304,1181,16],
      [357,1179,15],[369,1178,17],[374,1178,15],[415,1176,18],
      [425,1176,21],[447,1174,43],[464,1173,54],[478,1173,58],
      [512,1173,59],[581,1172,57],[644,1171,56],[658,1171,54],
      [663,1171,49],[665,1171,.1]
    ]
    function glassPoint(y,a,d=0){
      let j=1
      while(j<profile.length-1&&profile[j][0]<y)j++
      const [u,x,r]=profile[j-1],[v,X,R]=profile[j],t=(y-u)/(v-u)
      const radius=lerp(r,R,t)+d
      return [lerp(x,X,t)+radius*Math.sin(a),y,z+.89*radius*Math.cos(a)]
    }
    const shell=(lo,hi,m)=>{
      grid(48,hi-lo,m,(u,v)=>pt(...glassPoint(profile[Math.round(lerp(lo,hi,v))][0],2*pi*u)))
    }
    shell(0,5,green)
    shell(5,12,crystal)
    shell(12,17,amber)
    function wash(rows,m,d){
      grid(28,4*(rows.length-1),m,(u,v)=>{
        const [y,a,b]=sample(rows,v*(rows.length-1))
        return pt(...glassPoint(y,lerp(a,b,u),d))
      },false)
    }
    function trace(rows,width=1.1,m=pen,draw=line){
      const path=[]
      for(let i=0;i<=(rows.length-1)*6;i++){
        const [y,a]=sample(rows,i/6)
        path.push(glassPoint(y,a,3.25))
      }
      draw(path,width,m)
    }
    wash([[307,-1.52,-.37],[346,-1.5,-.43],[373,-1.48,-.31],[409,-1.51,-.45],[424,-1.53,-.67],[452,-1.54,-1.36]],steel,.8)
    wash([[367,.56,1.5],[410,.6,1.52],[428,.65,1.55],[474,.84,1.57],[532,.75,1.5],[645,.96,1.53],[659,1,1.2]],porcelain,.86)
    wash([[426,-1.5,-1.1],[450,-1.58,-.6],[478,-1.6,-.24],[531,-1.52,-.73],[600,-1.54,-1.17],[645,-1.43,-1.25]],walnut,.88)
    wash([[513,.8,1.27],[543,.75,1.2],[595,.7,1.17],[656,.8,1.11]],gold,1.19)
    wash([[467,-.28,-.24],[471,-.61,.21],[482,-.87,.5],[501,-.96,.56],[536,-1,.55],[541,-.86,.43]],paper,1.72)
    wash([[484,-.63,.47],[493,-.58,.49],[501,-.49,.43],[514,.16,.5],[526,.32,.46]],slate,1.9)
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
    trace([[554,-.71],[556,-.51],[556,.13]],2.25,white)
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
    ])trace(path,1.14,sunken,writing)
  }
  houseBottle()
  bottle(1316,670,161,47,68,amber,oak,cork,2)
  bottle(1349,668,134,37,82,cider,cider,walnut,2)
  panel([[1392,426,235],[1581,447,235],[1556,673,235],[1343,664,235]],porcelain,54,1.15)
  line([[1350,660,246],[1363,609,246],[1390,582,246],[1426,565,246]],1.1)
  line([[1373,657,246],[1377,628,246],[1396,618,246],[1423,617,246],[1451,646,246]],1.08)
  line([[1390,621,246],[1422,615,246],[1449,628,246]],1.16)
  // One closed slab. The back edge and front nosing nearly coincide
  // in this low view of the counter. Extruding the front fascia along
  // camera Z would put the rear edge through the elbows.
  const fall=262/D
  const tilt=-Math.atan(fall)
  const topAt=z=>408-262*(1-z/D)
  const depth=470*Math.hypot(1,fall)
  function slab(y,h,m){
    const p=new T.Vector3(0,y,0).applyAxisAngle(new T.Vector3(1,0,0),tilt)
    add(new T.BoxGeometry(2620,h,depth).rotateX(tilt)
      .translate(728,topAt(241)+p.y,241+p.z),m)
  }
  slab(-3,6,edge)
  slab(-30,48,walnut)
  plank([[-710,674,486],[2174,661,486],[2156,677,486],[-703,691,486]],oak,8)
  panel([[-715,744,411],[2127,733,411],[2130,1401,411],[-723,1401,411]],night,72,1.4)
  line([[-20,675,486],[115,674,486],[291,672,486],[503,672,486],[616,670,486],[733,670,486],[1119,664,486],[1490,662,486]],2.05,silver)
  line([[28,676,487],[182,674,487],[343,673,487],[470,675,487]],.96,white)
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
  for(let i=0;i<35;i++) {
    const x=rng()*1500,y=685+rng()*48
    line([[x,y,489],[x+rng()*32+8,y+rng()*2,489],[x+40+rng()*38,y-1,489]],.4+rng()*.76,i%5===0?ink('#a2726d'):sepia)
  }
  // Stools in front and a tall seat behind the bar.
  function chair(x,y,z,w) {
    const P=(a,b,r)=>[x+a*w,y+b*w,z, r*w]
    stroke([P(-.52,.54,.026),P(-.522,.26,.054),P(-.431,.087,.061),P(-.247,.012,.064),P(.035,.002,.066),
      P(.27,.029,.061),P(.441,.113,.069),P(.519,.3,.054),P(.504,.56,.044)],cider,22,4)
    for (const i of [-1,0,1]) stroke([P(i*.223,.02,.025),P(i*.234,.172,.051),P(i*.222,.519,.043),P(i*.219,.62,.031)],cider,14,3)
    const Z=z+w*.067
    const draw=(p,width,m)=>line(p.map(([a,b])=>[x+w*a,y+w*b,Z]),width,m)
    draw([[-.519,.223],[-.436,.067],[-.274,-.013],[-.086,-.051],[.107,-.053],[.2,-.035]],3.86,silver)
    draw([[.21,-.03],[.344,.011],[.432,.067],[.493,.141],[.53,.234]],3.33,white)
    draw([[-.48,.19],[-.375,.091],[-.18,.069],[.04,.061],[.271,.091],[.421,.154]],1.32,sepia)
    draw([[-.272,.078],[-.265,.143],[-.27,.25]],1.28)
    draw([[.175,.068],[.18,.152],[.166,.233]],1.06)
    draw([[.389,.021],[.462,.077],[.497,.142]],1.1,sepia)
  }
  chair(41,747,707,381)
  chair(732,759,672,452)
  ball(932,1022,-144,189,40,184,walnut)
  box(931,1174,-153,42,280,56,steel)
  ball(930,1315,-151,145,17,166,steel)
  for(const [material,parts] of batches){
    const mesh=new T.Mesh(batchSurfaces(parts),material)
    mesh.name='Interior / '+material.name
    scene.add(mesh)
    for(const g of parts)g.dispose()
  }
  batches.clear()
  const bubble = new T.SphereGeometry(1,8,6)
  const bubbles = Array.from({length:8},()=>{
    const bead = new T.Mesh(bubble,lamp)
    bead.name='Highball • carbonation'
    scene.add(bead)
    return bead
  })
  return t=>{
    for(let i=0;i<bubbles.length;i++){
      const phase=(t*(.23+.07*(i%3))+.1761*i)%1
      bubbles[i].position.copy(pt(...glassPoint(421+((i*11)%39)+Math.sin(i+t*3),654-62*phase,3)))
      bubbles[i].scale.setScalar((.65+.26*(i%4))*Math.sin(phase*pi))
    }
  }
}
