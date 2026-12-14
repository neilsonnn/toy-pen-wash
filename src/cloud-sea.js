import * as T from 'three'
import { ink, paint, paintLayers, layerColors, glazeColor } from './paint.js'
import { markStroke, batchSurfaces } from './surfaces.js'
import { markDelayed } from './orbit-cards.js'
import { characterTime } from './character-time.js'
import { cumulus } from './cloud-sea-banks.js'

const {sin,cos,PI,abs,pow,max,min}=Math, tau=2*PI
const P=(x,y,z)=>new T.Vector3(x-728,408-y,z)
const pen=ink('#202438'),foam=ink('#fff6df')
const pigment=(hex,seamInk=.86)=>paint(hex,{region:'set',shadow:hex,spec:0,seamInk})
function mesh(parent,name,g,m){
  const o=new T.Mesh(g,m)
  o.name=name
  parent.add(o)
  return o
}
function ball(parent,name,m,x,y,z,w,h,d){
  const o=mesh(parent,name,new T.SphereGeometry(1,48,28).scale(w,h,d),m)
  o.position.copy(P(x,y,z))
  return o
}
function line(parent,knots,r=.69,m=pen){
  const path=new T.CatmullRomCurve3(knots.map(p=>P(...p)))
  const steps=max(8,knots.length*4)
  const g=new T.TubeGeometry(path,steps,r,5)
  const v=g.attributes.position
  const point=new T.Vector3()
  for(let i=0;i<=steps;i++){
    const middle=path.getPointAt(i/steps)
    const load=.18+.82*pow(max(0,sin(PI*i/steps)),.32)
    for(let k=6*i;k<6*i+6;k++){
      point.fromBufferAttribute(v,k).lerp(middle,1-load)
      v.setXYZ(k,point.x,point.y,point.z)
    }
  }
  markStroke(g,m,5,{seam:true})
  return mesh(parent,'Brushline',g,m)
}
// A closed globe with an irregular equator. The meridians converge to
// poles on opposite sides of the relief, leaving the daylit face convex.
function globe(parent,name,m,[cx,cy,z],depth,rim){
  const path=new T.CatmullRomCurve3(rim.map(([x,y])=>P(x,y,z)),true)
  const center=P(cx,cy,z)
  const g=new T.SphereGeometry(1,240,84)
  const p=g.attributes.position
  const ring=path.getSpacedPoints(240)
  for(let i=0;i<p.count;i++){
    const a=ring[i%241],v=Math.floor(i/241)/84*PI
    p.setXYZ(i,center.x+(a.x-center.x)*sin(v),center.y+(a.y-center.y)*sin(v),z+depth*cos(v))
  }
  g.computeVertexNormals()
  return mesh(parent,name,g,m)
}
function sky(parent,disc){
  const vault=globe(parent,'Deep sky',paint('#214a86',{region:'cloth',spec:0,shadow:'#123872'}),[843,275,-738],317,[
    [198,491],[222,378],[281,245],[378,84],[502,-1],[810,-180],[1298,-219],[1614,-44],
    [1670,184],[1476,353],[1062,525],[740,628],[518,708],[320,722],[259,692],[212,614]
  ])
  paintLayers(vault.geometry,(x,y,z)=>{
    const d=Math.hypot((x+361)*.97,y-228)
    const blueBand=.15*cos(.021*y+sin(x*.008))+.08*sin(x*.009)
    return [.75,.07,.006*(139-y+x*.08)+blueBand,1.14*Math.exp(-((d/27)**2))]
  })
  layerColors(vault,'#7399da',.93,'#465aa6',.55)
  glazeColor(vault,'#fff5e7')
  const sea=globe(disc,'Skyward sea',paint('#5489df',{region:'cloth',shadow:'#567fcb',spec:0}),[730,381,-285],184,[
    [432,442],[459,361],[501,299],[564,240],[668,191],[787,168],[920,194],[1032,222],
    [1103,282],[1060,394],[979,500],[832,576],[685,610],[559,578],[475,551],[438,494]
  ])
  paintLayers(sea.geometry,(x,y,z)=>{
    const r=abs(z+285)/184
    const bright=.48+.52*Math.max(0,y/213)
    const edge=bright*pow(1-min(1,r),1.7)
    return [.7,.025,1,1.13*edge]
  })
  layerColors(sea,'#4875c6',.18,'#6387cc',.22)
  glazeColor(sea,'#ffffed')
  return {vault,sea}
}
function towers(scene){
  const distant=cumulus(scene,'Western thermals',[
    [488,115,-380,36,45,32],[568,136,-390,52,51,49],[516,165,-369,49,76,52],
    [598,124,-391,28,51,25],[468,212,-384,43,67,42],[547,209,-400,95,66,56],
    [649,173,-366,22,29,29],[434,264,-389,22,31,33],[410,325,-382,31,53,28],[388,420,-375,62,107,58],
    [351,355,-400,23,24,25],[334,390,-370,59,44,48],[305,382,-375,30,51,33],[334,478,-366,30,54,25],
    [384,552,-381,25,61,46],[242,519,-525,21,27,20],[263,517,-518,15,26,15],[257,538,-505,16,38,19],
    [510,78,-373,13,14,15],[543,104,-347,18,25,19],[558,132,-342,32,41,27],[476,171,-331,28,28,32],
    [589,101,-390,33,27,36],[403,297,-355,26,27,24],[369,325,-366,16,14,22],[303,418,-369,24,18,24]
  ],.045)
  const crown=cumulus(scene,'Noon light',[
    [836,162,-380,51,57,46],[858,163,-341,24,34,23],[955,166,-381,67,51,43],[1002,136,-387,55,44,38],[1085,197,-328,73,60,51],
    [1070,176,-339,81,47,42],[1174,129,-360,56,75,50],[1127,175,-377,46,70,36],
    [1241,204,-378,47,62,45],[1189,86,-368,48,32,42],[1307,208,-382,38,44,30],[1204,211,-391,27,27,37],[1198,272,-333,120,88,62],[1142,191,-374,35,34,43],
    [1334,371,-329,135,65,72],[1425,369,-317,66,84,52],[1136,382,-340,134,110,74],
    [806,145,-384,22,25,24],[871,125,-369,16,16,18],[963,155,-331,43,28,23],
    [1031,106,-357,31,25,34],[1077,166,-301,47,36,27],[1140,136,-317,23,35,30],
    [1231,177,-339,59,31,49],[1308,194,-376,41,23,36],[1386,366,-280,46,55,41],
    [1301,278,-311,21,27,23],[1471,382,-281,44,53,31]
  ],(x,y)=>.21+.54*Math.exp(-(((y-335)/75)**2)))
  const wind=cumulus(scene,'Trade wind',[
    [354,589,26,61,55,54],[387,623,6,82,50,63],[324,495,-31,29,41,33],[369,500,-86,19,81,39],[340,446,-49,31,24,26],
    [606,620,18,52,37,41],[657,605,21,61,79,67],[715,611,31,46,62,41],[766,624,29,50,61,52],
    [809,546,44,40,50,42],[838,604,33,86,72,66],[920,611,-5,64,82,58],
    [1014,516,-39,86,107,89],[1026,591,-5,84,56,46],[1123,421,-9,76,138,91],[1196,399,-3,63,45,57],
    [1160,338,1,56,55,66],[1113,333,8,48,52,61],[1198,442,8,59,73,54],[1238,399,32,32,55,39],
    [1249,411,-34,65,19,33],[1286,431,0,40,31,38],[1370,383,-271,116,43,54],
    [1401,357,-268,48,49,36],[1318,347,-289,34,28,31],[1452,369,-269,38,44,32],
    [350,564,65,30,28,30],[324,565,33,23,30,37],[342,625,45,39,34,31],
    [305,478,-16,12,21,20],[319,440,-33,23,22,26],[799,544,67,29,36,37],
    [829,512,55,13,17,19],[772,571,50,24,30,35],[611,589,34,18,26,18],[673,549,32,26,24,29],
    [1052,447,31,46,32,33],[1081,374,19,29,45,36],[1158,441,32,58,38,43],
    [1164,481,20,54,52,51],[1226,480,18,32,29,34],[1194,367,34,32,40,35],[1282,461,1,22,23,31]
  ],(x,y)=>{
    // Save the paper behind the tiny head. Drop a second band of
    // periwinkle in the hollow under the large eastern shoulder.
    const gap=.67*Math.exp(-(((x-700)/208)**4))
    const hollow=.74*Math.exp(-(((x-1210)/108)**2+((y-416)/85)**2))
    return .26+gap-hollow+.73*T.MathUtils.smoothstep(x,1285,1368)
  })
  return [distant,crown,wind]
}

// Two splines frame the shoulders of each ridge. The section closes
// underneath, with a domed, broken surface on the sunlit side.
function ridge(parent,name,m,z,thickness,left,right,rough=1){
  const curve=points=>new T.CatmullRomCurve3(points.map(([x,y,d=z])=>P(x,y,d)))
  const a=curve(left),b=curve(right)
  const n=Math.max(20,Math.max(left.length,right.length)*8),sides=20
  const g=new T.SphereGeometry(1,sides,n)
  const p=g.attributes.position
  for(let i=0;i<=n;i++){
    const t=i/n
    const u=a.getPointAt(t),v=b.getPointAt(t)
    const envelope=pow(sin(PI*t),.37)
    for(let j=0;j<=sides;j++){
      const angle=j*tau/sides
      const k=u.clone().lerp(v,.5-.5*cos(angle))
      const chip=sin(.14*k.x-.31*k.y)+.7*cos(.49*k.x+.53*k.y)
      k.x+=rough*envelope*(chip+.65*sin(k.y))
      k.y+=rough*envelope*(.65*cos(k.x)+chip)
      p.setXYZ(i*(sides+1)+j,k.x,k.y,k.z+envelope*sin(angle)*(thickness+rough*chip))
    }
  }
  g.computeVertexNormals()
  return mesh(parent,name,g,m)
}

function coast(scene,sea){
  const cut=(name,colour,z,w,points,rough=1)=>{
    const side=[points[0],...points.slice(1,-1).map(([x,y])=>[x,y]),points.at(-1)]
    return ridge(scene,name,pigment(colour),z,w,side,
      [points[0],...points.slice(1,-1).map(([, ,x,y])=>[x,y]),points.at(-1)],rough)
  }
  const shore=cut('Tidal shelf','#d6e9c1',-163,62,[
    [680,194],[632,212,656,210],[541,255,596,243],[435,333,538,287],[380,442,491,355],
    [373,527,463,435],[424,611,512,470],[532,663,489,520],[608,670,541,566],[630,665,611,572],[701,654]
  ],1.15)
  paintLayers(shore.geometry,(x,y,z)=>[1,.18,(-y-114)/71+.12*sin(x*.06+y*.05),max(0,(y-49)/106)])
  layerColors(shore,'#a9ddbf',1,'#80ac9c',.8)
  glazeColor(shore,'#ffdbb2')
  cut('Forest shadow','#2a5459',-118,26,[
    [519,272],[455,311,466,313],[390,414,419,382],[374,482,397,454],[380,536]
  ])
  cut('Sand bar','#ffcaa6',-103,18,[
    [492,516],[490,539,519,546],[524,568,548,570],[558,586,600,570],[612,575,620,585],[629,584]
  ])
  cut('Dune','#fff2ce',-123,18,[
    [470,345],[489,313,522,307],[553,262,595,243],[630,214,658,207],[682,197]
  ],.65)
  cut('Marsh','#688765',-100,6,[[461,347],[472,323,484,322],[507,294]],.37)
  cut('River mouth','#f2f5ef',-102,6,[[405,539],[423,579,446,568],[461,604,466,590],[502,616]],.66)
  cut('Cliffs','#222646',-189,38,[[380,523],[382,587,477,644],[410,695,546,661],[565,672,620,627],[683,657]])
  cut('Bluff','#347d76',-76,13,[[394,567],[414,603,452,625],[476,662,497,647],[570,669]])
  cut('High pasture','#bddf9d',-94,6,[[443,498],[460,487,459,496],[473,465,488,495],[497,474,504,486],[514,470]],.58)
  cut('Watercourse','#f4edc1',-101,7,[[470,434],[462,442,460,447],[440,448,442,451],[408,468]],.49)
  cut('Outcrop','#c1dce1',-63,10,[[507,617],[526,614,524,626],[544,635]],.81)
  cut('Foothill','#293859',75,16,[[577,655],[608,642,608,657],[634,637,635,652],[663,649]],1.28)
  cut('Blue shadows','#352c55',-58,8,[[390,645],[418,653,413,669],[459,641,465,660],[485,678]],1.18)
  cut('Bluff cap','#8fcea5',-42,12,[[449,656],[466,649,475,677],[518,663]],1.31)
  cut('Shore break','#f7f8ec',-65,6,[[456,633],[480,647,481,646],[504,666,522,658],[562,664]],1.14)
  for(const p of [[[399,473],[414,463],[431,449],[459,438],[465,431]],
    [[433,565],[443,539],[454,534],[466,507],[494,492],[505,486]],
    [[478,604],[514,574],[539,576]],[[407,518],[402,507],[409,510],[409,516]],
    [[455,541],[451,531],[459,538]],[[456,421],[469,392],[481,367]],[[410,478],[402,494],[398,518]]])
    line(scene,p.map(([x,y])=>[x,y,-79]),.77)
  // A narrow pier vanishes into the sea, breaking up into white marks.
  const water=surface(sea)
  const rails=[[],[]]
  for(let i=0;i<22;i++){
    const t=i/21
    const x=509+72*t,y=325+44*t+5*sin(t*PI)
    const z=water(x,y,7),w=9-6*t
    if(i===14||i===19)continue
    line(scene,[[x-w*.57,y+w,z],[x+w*.57,y-w,z]],i>10?1.34:1.18,foam)
    if(i<11){
      line(scene,[[x-w*.56-1.3,y+w,z+1],[x+w*.58-1.3,y-w,z+1]],.76,ink('#6b3523'))
      rails[0].push([x-w*.57,y+w,z+2])
      rails[1].push([x+w*.57,y-w,z+2])
    }
  }
  for(const p of rails)line(scene,p,.84,ink('#9c3e29'))

  const rim=cut('Cirrus crown','#f1f0f4',-221,39,[
    [375,553],[359,460,383,447],[391,339,434,332],[479,263,527,259],[587,204,619,220],[622,191,659,194],
    [710,161,701,190],[750,156,740,188],[854,158,813,183],[965,170,924,193],[1059,220,1012,211],[1110,280]
  ],1.77)
  paintLayers(rim.geometry,(x,y,z)=>[.9,0,(abs(x)-218)/60+sin(.038*x+.021*y)*.75])
  layerColors(rim,'#b0bde9',1,'#effaff',0)
  for(const p of [
    [[369,530],[368,474],[388,409],[417,352],[443,318]],[[390,352],[455,274],[526,222],[567,198]],
    [[478,265],[539,217],[594,184],[631,163]],[[568,221],[605,195],[641,185]],
    [[620,197],[724,169],[809,163],[875,170]],[[705,182],[747,179],[784,177]],
    [[729,161],[792,154],[836,158]],[[854,164],[944,174],[1016,201],[1059,228]],
    [[925,190],[952,198],[986,210]],[[1072,237],[1094,255],[1104,271]]
  ])line(scene,p.map(([x,y])=>[x,y,-177]),.73)
  // Broken runs of foam on the inner and outer shoulders of the arc.
  for(const [a,b,c,d,e,f,g,h] of [
    [360,458,366,425,372,438,386,400],[381,384,400,349,413,356,430,308],
    [429,352,430,338,435,330,438,317],[454,308,482,276,502,267,523,246],
    [536,233,581,201,573,215,607,190],[577,218,587,209,596,209,606,198],
    [629,187,682,160,683,175,716,161],[673,194,697,182,707,184,747,177],
    [723,166,744,158,751,162,809,160],[806,173,831,168,846,172,863,169],
    [911,171,937,171,937,177,962,177],[968,193,990,193,992,203,1020,211],
    [1040,221,1058,224,1061,235,1082,249]
  ])cut('Cirrus filament','#faf6f0',-163,4,[[a,b],[c,d,e,f],[g,h]],.66)
  cut('Downwind','#fffdf4',-82,5,[[857,519],[890,499,915,494],[962,441]],.6)
  cut('Breaker','#e4ebff',-71,8,[[1021,436],[1065,310,1057,392],[1061,272]],.9)
}

function hilltop(scene){
  const ground=paint('#faf7f1',{region:'set',unink:1,seamInk:.08})
  const rear=mesh(scene,'Meadow',new T.SphereGeometry(1,120,144).scale(936,1070,320),ground)
  rear.position.copy(P(731,1720,177))
  const ridge=mesh(scene,'Ridgeline',new T.SphereGeometry(1,104,144).scale(1160,1150,220),
    paint('#faf7f1',{region:'set',unink:1}))
  ridge.position.copy(P(760,1819,326))
  const height=x=>1720-1070*Math.sqrt(1-((x-731)/936)**2)
  // A few blades interrupt the bare line between the two swells.
  const grass=new T.Group()
  grass.name='Timothy grass'
  scene.add(grass)
  let seed=23
  const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
  for(let i=0;i<180;i++){
    const x=393+717*random()
    if(abs(x-732)<14||random()>.86)continue
    const y=height(x)+random()**4*17+1
    const h=1.45+random()**2*5.2
    const z=177+320*Math.sqrt(max(0,1-((x-731)/936)**2-((y-1720)/1070)**2))
    const dx=random()*3.5
    line(grass,[[x,y,z],[x-dx*.54,y-h*.74,z+.34],[x-dx,y-h,z+.48]],.4+random()*.36)
  }

  // The narrow blades share one material and one draw call.
  const twigs=batchSurfaces(grass.children.map(blade=>blade.geometry))
  grass.clear()
  mesh(grass,'Grass strokes',twigs,pen)

  // A jointed figure at the hill crest, looking away towards the bay.
  const ivory=paint('#fffaf4',{region:'cloth',unink:1})
  const joint=(parent,name,x=0,y=0,z=0)=>{
    const bone=new T.Bone()
    bone.name=name
    bone.position.set(x,y,z)
    parent.add(bone)
    return bone
  }
  const observer=joint(scene,'Observer',4,-244.1,236)
  const spine=joint(observer,'Spine')
  const head=joint(spine,'Head',-.5,18.8)
  markDelayed(observer,head)
  function part(parent,name,x,y,z,wide,tall,deep){
    const o=mesh(parent,name,new T.SphereGeometry(1,15,12).scale(wide,tall,deep),ivory)
    o.position.set(x,y,z)
    return o
  }
  function segment(parent,name,length,top,hem,depth){
    const g=new T.CylinderGeometry(top,hem,length,12).scale(1,1,depth)
    g.translate(0,-length*.5,0)
    return mesh(parent,name,g,ivory)
  }
  part(head,'Crown',0,4.5,0,4.7,5.7,5.1)
  part(head,'Neck',0,-.4,0,1.9,3,2)
  part(head,'Ear',4.5,3.4,0,.77,1.23,.91)
  part(spine,'Shoulders',0,14.2,0,5.7,3,3.7)
  const coat=segment(spine,'Shirt',13.6,5.15,5.83,.72)
  coat.position.y=14.6
  part(observer,'Seat',0,.22,0,5.6,2.3,3.9)
  // Wrap the collar and hem over the shoulders and waist.
  for(const [y,r,z] of [[16.4,2.7,3.15],[1.1,5.9,4.3]]){
    const path=[0,.26,.49,.74,1].map(t=>new T.Vector3(r*cos(t*PI),y-.46*sin(PI*t),z*sin(PI*t)))
    const seam=new T.CatmullRomCurve3(path)
    const g=new T.TubeGeometry(seam,16,.59,5)
    mesh(spine,'Tailoring',markStroke(g,pen,5,{seam:true}),pen)
  }
  const elbows=[]
  for(const side of [-1,1]){
    const arm=joint(spine,side===1?'Right sleeve':'Left sleeve',5.1*side,14.4,0)
    arm.rotation.z=.23*side
    segment(arm,'Sleeve',8.3,1.45,1.56,.98)
    const elbow=joint(arm,'Elbow',0,-7.6,0)
    elbows.push(elbow)
    segment(elbow,'Forearm',7.3,1.03,.85,1)
    part(elbow,'Hand',0,-7.7,0,1,1.95,1.25)
    const hip=joint(observer,'Hip',2.4*side,0,0)
    hip.rotation.z=side*(side>0?.10:.32)
    segment(hip,'Trousers',8.6,2.74,2.21,1.22)
    const knee=joint(hip,'Knee',0,-8.3,0)
    segment(knee,'Calf',8.4,2.22,1.65,1.3)
    part(knee,'Loafer',.36*side,-8.56,-.5,2.04,.95,3.4)
  }
  return a=>{
    spine.rotation.z=.028*sin(a)
    head.rotation.z=.11*sin(a+.1)
    head.rotation.y=.46*sin(a*2-.4)
    elbows[0].rotation.z=.13+.19*sin(a*2)
    elbows[1].rotation.z=-.22+.15*sin(a*2+.4)
  }
}

// Map the wind streaks and whitecaps to the actual curvature of each
// globe, so that their parallax and occlusion agree from the sides too.
function surface(body){
  const ray=new T.Raycaster()
  body.updateMatrixWorld(true)
  return (x,y,offset=1.3)=>{
    ray.set(P(x,y,1000),new T.Vector3(0,0,-1))
    const hits=ray.intersectObject(body,false)
    return (hits[0]?.point.z??-264)+offset
  }
}

function windMarks(scene,disc,vault,sea){
  const air=surface(vault),water=surface(sea)
  const sunDepth=air(367,180,18)
  ball(scene,'Daystar',paint('#fff8f3',{region:'light',seamInk:0}),367,180,sunDepth,23,23,23)
  for(const [s,e,r,colour] of [[3.4,4.65,21,'#fea8b4'],[4.99,6.04,20.3,'#c43e62'],
    [.17,1.1,21.4,'#e97d85'],[1.64,2.75,21,'#c8747f'],[.06,.39,34,'#fff1eb']]){
    const p=Array.from({length:12},(_,i)=>{
      const a=s+(e-s)*i/11
      return [367+r*cos(a),180+r*sin(a),sunDepth+12.2]
    })
    line(scene,p,.89,ink(colour))
  }
  for(const [r,p] of [
    [.76,[[307,278],[319,249],[338,218],[356,193]]],
    [1.12,[[324,348],[351,304],[382,270],[414,244],[436,229]]],
    [2.61,[[377,275],[389,263],[405,251]]],
    [1.06,[[500,218],[542,201],[588,180],[616,168]]],
    [1.24,[[638,116],[669,104],[705,94],[714,89]]],
    [1,[[730,85],[748,81],[772,74]]],
    [1.07,[[686,114],[739,94],[787,80],[842,68],[915,57]]],
    [1.32,[[962,66],[1009,70],[1039,77]]],
    [.91,[[661,149],[692,139],[717,129]]],
    [1.25,[[268,578],[266,535],[271,482],[279,460]]],
    [3.31,[[277,464],[283,450],[294,439]]],
    [1.38,[[266,581],[269,608],[277,642],[291,664]]],
    [2.5,[[283,649],[280,641],[275,633]]],
    [1.22,[[294,635],[288,618],[290,610]]],
    [1.62,[[304,667],[313,694],[319,705]]],
    [1.69,[[206,455],[211,430],[222,407],[234,389]]],
    [2.73,[[362,675],[368,694],[381,708]]],
    [1.1,[[357,664],[362,679],[366,688]]],
    [2.02,[[247,556],[248,568],[255,578]]],
    [1.18,[[262,534],[262,552],[268,573]]],
    [1.45,[[287,442],[293,436],[302,426]]],
  ]){
    const path=new T.CatmullRomCurve3(p.map(([x,y])=>new T.Vector3(x,y,0)))
    const points=path.getSpacedPoints(Math.ceil(path.getLength()/11)).map(({x,y})=>[x,y,air(x,y,2)])
    line(scene,points,r,foam)
    line(scene,points.map(([x,y,z])=>[x-r*.42,y+r,z+.34]),.77)
  }
  // Small wavelets fan out from the curved horizon.
  const glints=[]
  for(const [x,y,w,h,s] of [[758,472,14,3,-.48],[801,437,16,2,-.43],[825,439,4,.8,-.19],
    [874,475,5,1,-.92],[928,445,5,1,-.68],[942,433,4,1,-1.1],[936,387,6,1,-.92],
    [962,381,10,2,-.82],[927,312,4,1,-1.2],[1006,384,11,4,-.93],[1008,333,27,8,-1.11],
    [979,259,10,3,.64],[983,222,18,2,.43],[920,226,14,2,.43],[846,207,9,1.7,.19],
    [1021,239,13,4,.75],[1038,255,9,4,.61]]){
    const at=(a,b)=>[x+w*a*cos(s)-h*b*sin(s),y+w*a*sin(s)+h*b*cos(s)]
    const tip=at(-1,0),end=at(1,0),z=water(x,y,6)
    const o=ridge(disc,'Spindrift',pigment('#f9f6f1'),z,2.6,
      [tip,at(-.41,-.6),at(-.09,-1.13),at(.13,-.62),at(.54,-.9),end],
      [tip,at(-.55,.54),at(.09,.71),at(.51,.41),end],.75)
    glints.push([o,s])
  }
  return a=>glints.forEach(([o,s],i)=>{
    const d=1.5*(sin(2*a+i)-sin(i))
    o.position.set(d*cos(s),-d*sin(s),.4*sin(a))
  })
}

export function cloudSea(){
  const scene=new T.Scene(),target=new T.Vector3()
  const camera=new T.OrthographicCamera(-728,728,408,-408,1,14000)
  camera.position.z=5800
  camera.lookAt(target)
  function group(name,parent){
    const g=new T.Group()
    g.name=name
    parent.add(g)
    return g
  }
  const frame=group('Sky and hill',scene)
  const air=group('Distant air',frame)
  const meadow=group('Foreland',frame)
  const pivot=group('Bay orbit',frame)
  const disc=group('Bay and weather',pivot)
  const {vault,sea}=sky(air,disc)
  const banks=towers(disc)
  coast(disc,sea)
  const breeze=windMarks(air,disc,vault,sea)
  const observe=hilltop(meadow)
  pivot.position.copy(P(730,381,-285))
  disc.position.copy(pivot.position).negate()
  const direction=new T.Vector3()
  // In the illustration view the pasture and deep blue stay facing the
  // lens. One lap of the camera turns the bay once around its centre.
  // Tilt the relief too, for parallax between the headlands and clouds.
  function beforeRender(view,settings){
    if(settings?.billboardSky===false){
      frame.quaternion.identity()
      air.position.z=meadow.position.z=0
      pivot.quaternion.identity()
      return
    }
    view.getWorldDirection(direction).negate()
    frame.quaternion.copy(view.quaternion)
    // Separate the near and far planes in depth so that the extremes
    // of the rotating cloud banks cannot pass in front of the observer.
    air.position.z=-620
    meadow.position.z=490
    const yaw=Math.atan2(direction.x,direction.z)
    pivot.rotation.set(.58*direction.y,-.61*direction.x,-yaw+.71*sin(yaw),'ZXY')
  }
  const loopSeconds=12
  function update(time,dt,settings){
    const a=characterTime(time,settings).body*tau/loopSeconds
    observe(a)
    breeze(a)
    banks.forEach(({cloud,billow},i)=>{
      cloud.position.x=(4+2*i)*sin(i)+(9+4*i)*(sin(a+i)-sin(i))
      cloud.position.y=4*(cos(a+i)-cos(i))
      billow(a)
    })
  }
  update(0)
  return {scene,camera,target,update,beforeRender,loopSeconds}
}
