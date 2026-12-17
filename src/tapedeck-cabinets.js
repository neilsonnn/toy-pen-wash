import * as T from 'three'
import {group,box,cyl,ring,wire,line,text,screw,pen,paint,ink} from './drawing-kit.js'

const grille=paint('#222033',{region:'set',shadow:'#171628',spec:.03})
const veneer=paint('#8494d8',{shadow:'#7383cb',spec:.065})
const trim=paint('#64677d',{shadow:'#363952',spec:.26})
const rubber=paint('#242334',{shadow:'#181723',spec:.065})
const leather=paint('#393b51',{shadow:'#1b192d',spec:.16})
const silver=paint('#e1e4dd',{shadow:'#8596d5',spec:.74})
const nickel=paint('#a7aec0',{shadow:'#5368a2',spec:.44})
const linen=paint('#fff6dc',{shadow:'#b9b59c',spec:.14})
const red=paint('#ed6849',{shadow:'#b44139',spec:.17})
const blueBlack=ink('#151524')
const sanguine=ink('#772d22')

// The left monitor is turned inwards. The small rake in the cabinets
// carries through the joints between the cloth frame and the side panels.
function monitor(parent,left){
  const root=group(parent,left?327:1263,-638,left?-26:-21)
  root.rotation.y=left?-.492:-.066
  const w=left?214:202,h=left?372:380,d=264
  const panel=(mat,x,y,z,width,height,depth,bevel)=>{
    const m=box(root,mat,x,y,z,width,height,depth,bevel)
    const g=m.geometry
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const u=(p.getX(i)+x)/w,v=(p.getY(i)+y)/h,s=-(p.getZ(i)+z)/d
      const inset=left?16*u-24*s:1.9*u-18*s
      p.setXYZ(i,p.getX(i)+(left?4:2)*v,p.getY(i)+v*inset,p.getZ(i))
    }
    g.computeVertexNormals()
  }
  panel(veneer,-w/2,h/2+2,-d/2-3,w,h-4,d-6,3.2)
  panel(trim,-w/2,h/2+2,-6,w-.3,h-5,5,1.4)
  panel(grille,-w/2,h/2+3,-2,w-3,h-8,6,2)
  panel(trim,-w/2,3,-d/2,w-2,2.5,d-4,.8)
  // Seams between the grille, its reveal and the corner of the shell.
  const rake=left?4:2
  line(root,[[-2,6,1.36],[-1,h*.21,1.6],[-1.4+rake*.64,h*.66,1.52],
    [-2+rake,h-1.5,1.3]],.76,blueBlack,true)
  line(root,[[.5,3,-8],[.32+rake*.26,h*.25,-8.7],[rake+.4,h-3,-8.5]],.7,blueBlack,true)
  line(root,[[-w+3,5.8,1.3],[-w*.68,6.8,1.34],[-w*.29,6.4,1.39],[-1.3,6.3,1.4]],.61,blueBlack)
  line(root,[[-w+1,3,1.38],[-w+13,2.4,1.25],[-w*.52,3.2,1.4]],.52,blueBlack)
  line(root,[[rake-.2,h-1,-7],[rake,h-4.1,-36],[rake+.3,h-(left?24:18),-d+3]],.5,pen)
  if(left){
    line(root,[[4.6,h-5,-15],[4.6,h-12,-102],[4.63,h-11,-109]],.31,pen)
    line(root,[[.8,68,-8],[1.3,88,-9],[1.75,128,-10]],.52,pen)
  }
  for(const x of [-w+18,-18]){
    for(const z of [-22,-d+23])box(root,rubber,x,2,z,24,4,23,1)
  }

  const back=group(root,-w/2,0,-d)
  back.rotation.y=Math.PI
  box(back,trim,0,74,1,74,52,4,2)
  box(back,rubber,0,75,3,66,44,3,1)
  for(const i of [-1,1]){
    for(const j of [-1,1])screw(back,33*i,74+22*j,3,1.7,i*j)
    cyl(back,trim,16*i,73,6,10,4,24)
    cyl(back,i===1?red:leather,16*i,73,12,7,11,10)
    cyl(back,rubber,16*i,73,18,3,1,16)
    text(back,i===1?'+':'-',16*i,89,4.7,5,silver)
  }
  for(const x of [-w*.4,w*.4]){
    for(const y of [24,h-57])screw(back,x,y,0,2.5,x)
  }
}

function receiver(parent){
  const body=group(parent,1133,-242.7,-105)
  box(body,trim,0,-.8,-17,136,31,132,2.7)
  box(body,paint('#b0b9bb',{shadow:'#8289aa',spec:.3}),0,.5,50,135,31,5,2.4)
  for(const s of [-1,1]){
    screw(body,58*s,7,52.5,2.1,.65)
    for(const z of [30,-68])box(body,rubber,53*s,-16,z,16,5,14,.7)
  }
  cyl(body,trim,-31,-1,54,8,4)
  cyl(body,nickel,-32,0,59,6.3,9)
  cyl(body,silver,-33,1,64,6.2,1.3)
  ring(body,blueBlack,-33,1,64.65,6.2,.62,24)
  line(body,[[-65,-14.8,52.9],[33,-14.3,52.9],[63,-14.66,52.9]],.53)
  line(body,[[65,14,52.8],[65.7,12,52.8],[65.2,-14.8,52.8]],.42)
  line(body,[[-36,6,64.8],[-33,1,64.8]],.67)
}

// Turned profiles of the pads and the aluminium cups, on the local Z axis.
function turn(parent,mat,profile){
  const section=profile.map(([r,z])=>new T.Vector2(r,z))
  const g=new T.LatheGeometry(section,40).rotateX(Math.PI/2)
  const m=new T.Mesh(g,mat)
  m.scale.x=.91
  parent.add(m)
}
function earpiece(parent,left){
  const cup=left?group(parent,187,-233.5,-153):group(parent,295,-226,-89)
  if(left)cup.scale.y=1.064
  else cup.scale.x=1.086
  cup.rotation.set(0,left?-1.57:.919,left?.016:-.118,'ZXY')
  const rim=(mat,r,z,t=1)=>{ring(cup,mat,0,0,z,r,t).scale.x=.91}

  turn(cup,leather,[
    [20,-3],[20,-17],[21,-23],[25,-27],[32,-28],[39,-26],
    [44,-21],[46,-13],[46.5,-4],[45,-.5],[41,1],[20,1],[20,-3]
  ])
  rim(rubber,45.5,-2,1.2)
  rim(trim,40,-25,.66)
  rim(blueBlack,46.25,-8,.5)
  rim(blueBlack,46.1,-1,.68)
  rim(blueBlack,42,-23,.63)
  cyl(cup,rubber,0,0,-5,22,8)
  turn(cup,trim,[[0,-1],[43,-1],[45,1],[44,6],[41,8],[0,8]])
  rim(silver,44,3,.88)
  rim(pen,44.5,4.2,.55)
  turn(cup,nickel,[[0,7],[41,7],[39,12],[37,14],[0,14]])
  rim(rubber,40,9,.87)
  turn(cup,silver,[[0,12],[39,12],[36,19],[32,24],[27,26],[0,26]])
  rim(nickel,37,16,.89)
  rim(blueBlack,38.1,14.1,.64)
  rim(pen,35.1,20.6,.47)
  box(cup,nickel,0,0,26,63,67,14,6.4)
  box(cup,left?silver:trim,0,0,33,54,60,3.5,1.6)
  box(cup,left?silver:nickel,0,0,35,51.5,57.5,2,.92)
  line(cup,[[-22,29,36],[22,29,36],[26,26,36],[26,-24,36],[23,-29,36],
    [-22,-28,36],[-26,-25,36],[-26,25,36],[-22,29,36]],.55)
  line(cup,[[-25,29,36],[6,30,36],[21,29.5,36]],.38)
  line(cup,[[-16,6.8,36.4],[-16,-6.8,36.4],[15,-6.8,36.4],[16,6.8,36.4],[-16,6.8,36.4]],.43)
  text(cup,'TEC',0,0,36.3,9.7,pen)
  for(const i of [-1,1]){
    cyl(cup,trim,0,i*37,16,3,6,16)
    screw(cup,0,i*37,19,2.5,i*.8)
  }
  if(left){
    const tab=group(cup,39,8,-6)
    tab.rotation.y=Math.PI/2
    box(tab,trim,0,0,0,17,25,4,1.7)
    screw(tab,0,-4,2,1.9,.4)
  }
}

// The headband lies behind both ear pads. Sweep the cap, stitched edges
// and metal strip around one arc, keeping the sides of each cross-section vertical.
function headband(parent){
  const path=new T.CatmullRomCurve3([
    [171,-233,-181],[201,-245,-222],[232,-252,-245],
    [297,-257,-250],[354,-254,-225],[380,-248,-174],[381,-240,-94]
  ].map(v=>new T.Vector3(...v)))
  function strap(mat,start,end,w,h){
    const perimeter=[[-w,-h+1],[-w+1,-h],[w-1,-h],[w,-h+1],
      [w,h-1],[w-1,h],[-w+1,h],[-w,h-1]]
    const p=[],index=[],steps=32
    for(let i=0;i<=steps;i++){
      const t=T.MathUtils.lerp(start,end,i/steps)
      const {x,y,z}=path.getPoint(t),axis=path.getTangent(t)
      for(const [dx,dy] of perimeter)p.push(x+axis.z*dx,y+dy,z-axis.x*dx)
      for(let j=0;j<8&&i<steps;j++){
        const a=8*i+j,b=8*i+(j+1)%8
        index.push(a,b,a+8,b,b+8,a+8)
      }
    }
    for(let i=1;i<7;i++)for(const o of [0,steps*8])index.push(o,o+i,o+i+1)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(index)
    g.computeVertexNormals()
    parent.add(new T.Mesh(g,mat))
  }
  strap(nickel,0,1,2,11)
  strap(leather,.23,.86,8.5,16)
  for(const u of [.2,.85])strap(trim,u,u+.04,10,17)
  const hinge=group(parent,370,-237,-99)
  hinge.rotation.z=-.102
  box(hinge,trim,-21,0,0,36,22,17,3)
  box(hinge,nickel,-18,1,9,14,21,3,1)
  box(hinge,nickel,-9,0,0,11,27,21,2)
  box(hinge,silver,1,0,0,11,36,26,2)
  box(hinge,trim,13,-4,-5,11,37,17,2)
  box(hinge,nickel,14,-4,4,6,25,2,.8)
  screw(hinge,3,-1,13.4,3.4,.9)
  screw(hinge,14,-6,5,1.9,-.1)
  line(hinge,[[-24,11,11],[-14,10.4,11],[-12,9,11],[-12,-10,11],[-25,-11,11]],.74)
  line(hinge,[[-9,13,11],[-8,0,11],[-9,-9,11],[-6,-12,11]],.56)
  line(hinge,[[-4,15,13.5],[-3,-12,13.5],[5,-17,13.5],[7,-8,13.5],[7,14,13.5],[-4,16,13.5]],.56)
  line(hinge,[[11,11,6],[11,-16,6],[17,-16,6]],.63)
  wire(hinge,rubber,[[9,-9,-7],[17,-13,-6],[19,-24,-6],[11,-32,-10],[2,-32,-13]],1.5,true)
  box(parent,trim,170,-233,-185,8,22,25,2)
  screw(parent,171,-234,-171,2.6,.15)
}

function plug(parent,mat,x,y,z,dir){
  // Lathed jack, threaded collar and three strain relief ribs.
  const p=group(parent,x,y,z)
  p.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...dir).normalize())
  cyl(p,nickel,0,0,1,4.8,6,16)
  cyl(p,mat,0,0,6,6,6,16)
  cyl(p,mat,0,0,16,7.2,14,24,6.5)
  cyl(p,trim,0,0,23.6,6,1.7,16)
  cyl(p,mat,0,0,29,4.3,11,18,5.5)
  for(const z of [26,29,32])ring(p,pen,0,0,z,5.5-(z-25)*.12,.57,16)
  for(const z of [8,22])ring(p,pen,0,0,z,7,.61,20)
  ring(p,pen,0,0,2,6.4,.58,20)
}

function patchBox(parent){
  const housing=group(parent,837,-668.4,312)
  housing.rotation.set(.078,.55,.034,'ZXY')
  box(housing,red,0,0,0,70,26,64,2.2)
  box(housing,red,0,0,32.4,65,22,2,.8)
  box(housing,red,0,13,0,68,2,62,.86)
  line(housing,[[-34,13,32.6],[-34,-12,32.7]],.8,sanguine)
  line(housing,[[-32,-10,33.7],[-32,10,33.8],[-5,10,33.95],[31,10,33.8],
    [32,-9,33.8],[31,-11,33.7]],.65,sanguine)
  line(housing,[[-35.5,-12,-26],[-35.4,11,-27],[-35.5,11,25],[-35.5,-10,25]],.58,sanguine)
  line(housing,[[-32,14.2,-27],[-11,14.25,-26],[31,14.24,-29],[32,14.35,23]],.53,sanguine)
  plug(housing,linen,-35,-4.5,-15,[-1,0,0])
  plug(housing,linen,35,-1.5,18,[1,0,0])
}

function cords(parent){
  const cable=(mat,r,points)=>wire(parent,mat,points.map(([x,y,z])=>[x,-y,z]),r,true)

  // Coiled lead leaving the near ear cup, then the two dark return
  // leads. Stagger the loops in depth at each crossing.
  cyl(parent,nickel,182,-255,-120,3.2,5,16)
  ring(parent,pen,182,-255,-117,3.2,.53,16)
  cable(leather,2.88,[
    [182,254,-121],[183,270,-101],[181,292,-96],[174,324,-96],[168,366,-99],
    [170,396,-101],[174,426,-100],[182,481,-90],[181,512,-88],[172,540,-82],
    [150,566,-58],[120,581,-7],[78,590,63],[49,604,115],[38,620,152],
    [42,635,173],[65,645,191],[120,657,210]
  ])
  cable(rubber,2.29,[
    [120,657,210],[141,662,222],[161,671,242],[177,670,248],[205,663,255],
    [234,662,269],[277,665,285],[320,658,276],[345,647,218],[354,640,156]
  ])
  const end=group(parent,362,-630,122)
  end.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(-.25,-.29,1).normalize())
  cyl(end,red,0,0,5,3.7,9,14)
  cyl(end,trim,0,0,20,5,23,18,6)
  cyl(end,rubber,0,0,34,3,9,16)
  for(const z of [10,24,29])ring(end,pen,0,0,z,5.65,.63,18)
  wire(parent,rubber,[[224,-662,262],[234,-662,269],[240,-663,273]],3.6,true)
  cable(paint('#a8783d',{shadow:'#35283b'}),2.36,[
    [385,515,-9],[365,512,16],[335,514,41],[311,518,70],[297,525,93],
    [274,551,124],[236,601,162],[204,630,194],[178,649,234],
    [188,653,251],[218,653,262],[229,657,266],[234,662,269]
  ])

  // The ivory signal lead crosses in front of the darker cords.
  cable(nickel,2.3,[
    [365,497,-18],[338,501,3],[301,508,32],[285,521,62],
    [268,550,100],[251,604,146],[247,642,206],[255,653,250],[245,661,287]
  ])
  cable(linen,2.1,[
    [245,661,287],[245,676,312],[261,683,342],[286,683,363],[305,685,372],
    [332,690,395],[354,686,406],[387,675,412],[427,670,411],[454,671,406],
    [503,666,385],[532,665,374],[562,667,362],[596,664,350],[637,667,343],
    [673,667,338],[689,670,338],[707,678,340],[733,679,346],[772,677,334]
  ])
  cable(linen,2.04,[
    [903,665,293],[921,666,274],[936,668,282],[962,678,309],[992,681,331],
    [1037,688,350],[1056,688,361],[1111,678,373],[1181,669,381],
    [1233,664,377],[1266,665,359],[1286,659,326],[1304,652,284],
    [1308,644,236],[1303,636,191],[1291,629,112],[1286,626,41],[1288,624,-130],
    [1286,624,-260],[1284,623,-294],[1240,610,-317],[1190,586,-328],[1165,565,-307]
  ])
  patchBox(parent)
}

export function buildCabinets(parent){
  monitor(parent,true)
  monitor(parent,false)
  receiver(parent)
  headband(parent)
  earpiece(parent,true)
  earpiece(parent,false)
  cords(parent)
}
