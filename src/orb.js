import * as T from 'three'
import {group,box,cyl,ring,line,arc,paint,ink,batchHardware} from './drawing-kit.js'
import {paintLayers,glazeColor} from './paint.js'
import {city} from './orb-city.js'
import {randomStream} from './paper.js'

export const paper='#eeedef',scale=.00195,shadowZoom=1.36
export const style={
  fisheye:51,horizon:.23,distortion:.105,framing:.92,
  cast:.195,nib:.575,density:1.04,inkTint:.28,pen:'#352329',
  grain:.68,paperPickup:.35,wet:.63,rough:1.02,scrawl:1.12,warp:.37,
  breaks:.12,bleed:.54,underwash:.56,registration:.42,
  pooling:.65,backwash:1.42,brushSize:1.3
}
export const lighting=[-36,52,'#e7ccce','#fffcf5',.67,.48,.045]

const V=(...v)=>new T.Vector3(...v)
const tau=2*Math.PI
const focal=527,tilt=.368,range=820
const axis=new T.Quaternion().setFromAxisAngle(V(1,0,0),-tilt)
const origin=V(0,0,range).applyQuaternion(axis)
const shell=paint('#8fa6d1',{wash:'#9bb1d9',washStrength:.66,shadow:'#7880a2',highlight:'#d5d5f2',spec:.045,seamInk:.7})
const enamel=paint('#f9b451',{shadow:'#e9834a',spec:.77,highlight:'#ffffff'})
const rim=paint('#fac7a2',{shadow:'#d47c65',spec:.9,highlight:'#fff9dd'})
const graphite=paint('#797776',{shadow:'#5e5359',spec:.3})
const collar=paint('#acaba0',{shadow:'#65585b',spec:.21})
const armor=paint('#b6b4a5',{wash:'#b0ada3',washStrength:.6,shadow:'#857777',spec:.12})
const red=paint('#f31320',{shadow:'#b50211',spec:.43})
const rubber=paint('#584e53',{shadow:'#413640',spec:.12})
const white=paint('#fffefa',{region:'light',ink:false})
const dark=ink('#29202a'),rust=ink('#62535b')

function globe(parent,m,x,y,z,rx,ry=rx,rz=rx,n=24){
  const ball=new T.Mesh(new T.SphereGeometry(1,n,Math.floor(n*.62)),m)
  ball.position.set(x,y,z)
  ball.scale.set(rx,ry,rz)
  parent.add(ball)
  return ball
}

// Draw clouds on a curved canopy, running each wash from its upper
// sweep to its own scalloped lower front. The translucent fringes have
// different depths and wind speeds from the banks casting them.
function weather(scene){
  const wind=[]
  function stroke(hex,top,bottom,depth,edge,drift){
    const spline=points=>new T.CatmullRomCurve3(points.map(([x,y])=>V(x,y,0)))
    const upper=spline(top),lower=spline(bottom)
    const g=new T.BufferGeometry(),verts=[],faces=[],layers=[]
    const w=Math.max(12,Math.floor(lower.getLength()/5))
    const h=edge>5?41:5
    for(let i=0;i<=w;i++){
      const u=i/w
      const a=upper.getPointAt(u),b=lower.getPointAt(u)
      for(let j=0;j<=h;j++){
        const v=j/h
        const p=a.clone().lerp(b,v)
        const wave=.45*Math.cos(19*u+8*v)+.35*Math.sin(141*u+27*v)+.24*Math.sin(341*u-12*v)
        p.y+=edge*wave
        p.x+=edge*(.53*Math.sin(14*v+64*u)+.14*Math.cos(163*u-37*v))
        const swirl=.42*Math.sin(16*u+4*v)+.31*Math.cos(31*v-18*u)+.17*Math.sin(74*v+8*u)
        layers.push(Math.max(0,.32+swirl*.56+.12*wave+.2*v))
        // Irregular cloud banks wrap the district at different radii.
        const azimuth=(p.x-707)*.00173,elevation=(277-p.y)*.00221+.118*azimuth*azimuth
        const distance=1.35*depth+1100+56*wave+120*swirl
        const r=distance*Math.cos(elevation)
        verts.push(r*Math.sin(azimuth),distance*Math.sin(elevation),-r*Math.cos(azimuth))
        if(i*j){
          const k=(h+1)*i+j
          faces.push(k,k-h-1,k-1,k-1,k-h-1,k-h-2)
        }
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.setIndex(faces)
    g.computeVertexNormals()
    const m=new T.Mesh(g,paint(hex,{region:'light',ink:false}))
    paintLayers(g,(_x,_y,_z,i)=>[0,0,0,layers[i]])
    glazeColor(m,depth===1620?'#1b2769':'#4276df',depth===1620 ? .24 : .13)
    scene.add(m)
    wind.push([m,drift])
  }
  const high=[[202,-96],[521,-170],[1051,-150],[1461,-96]]
  const low=[[45,619],[113,594],[243,578],[316,562],[498,532],[812,564],[1048,536],[1204,511],[1219,454],[1269,445],[1297,412]]
  stroke('#225ee0',[[91,418],[213,93],[655,50],[1346,141],[1245,260]],low,2540,12,3)
  stroke('#1c3999',[[70,285],[99,198],[184,62],[1459,-80]],[[102,330],[224,370],[393,402],[561,412],[897,381],[1064,419],[1256,403],[1333,301]],2300,12,8)
  stroke('#255cd9',[[66,374],[90,373],[194,346],[262,365],[304,367],[412,389],[541,417]],
    [[72,452],[116,475],[162,462],[205,432],[268,449],[367,417],[537,436]],2030,9,4)
  stroke('#2849cb',[[49,306],[192,162],[653,121],[1362,230]],
    [[100,337],[202,311],[311,353],[442,383],[751,420],[927,428],[1153,390],[1274,365],[1323,331]],2060,14,7)
  stroke('#192350',high,[[68,231],[95,278],[162,307],[333,327],[554,327],[867,348],[1115,328],[1360,172]],1840,11,5)
  stroke('#221c22',[[204,-97],[514,-155],[976,-136],[1356,-31]],[[69,337],[184,352],[237,337],[311,362],[343,380],[440,364],[515,395],[749,354],[1027,342],[1145,305],[1253,285],[1312,239],[1296,203],[1386,133]],1620,15,3)
  stroke('#1c192c',[[23,390],[59,355],[157,326],[221,343],[262,336],[293,344],[446,363],[611,380]],
    [[23,390],[29,398],[58,382],[96,382],[132,364],[172,383],[228,402],[307,375],[385,383],[457,366],[530,402],[611,380]],1490,9,9)
  stroke('#20204a',[[985,360],[1044,341],[1069,344],[1121,321],[1176,328]],
    [[985,360],[1026,360],[1081,347],[1114,353],[1176,328]],1490,7,14)
  stroke('#20203d',[[165,369],[208,347],[319,345],[446,344],[512,356]],
    [[165,369],[222,384],[278,364],[344,378],[436,365],[512,356]],1450,6,4)
  stroke('#2460d8',[[268,352],[307,342],[365,351]],
    [[268,352],[312,357],[365,351]],1430,5,4)
  stroke('#1c2463',[[1153,399],[1225,370],[1276,364],[1301,389]],
    [[1153,399],[1228,400],[1257,395],[1301,389]],1485,6,15)
  stroke('#1d213e',[[324,370],[395,357],[421,367],[463,390],[524,388],[565,379]],
    [[322,374],[391,377],[371,394],[432,405],[485,408],[569,379]],1450,8,11)
  stroke('#252860',[[227,404],[260,383],[300,390],[370,394],[492,404]],
    [[227,404],[272,401],[324,411],[358,402],[424,417],[492,404]],1560,7,15)
  stroke('#1d1a27',[[956,383],[1056,339],[1119,345],[1138,326]],
    [[956,383],[1038,356],[1096,359],[1138,326]],1460,5,9)
  stroke('#2658dc',[[52,352],[81,333],[118,328],[144,331],[181,340]],
    [[52,352],[79,344],[109,340],[148,339],[181,340]],1490,5,5)
  stroke('#2349bc',[[1264,332],[1297,312],[1343,325]],[[1264,332],[1292,352],[1343,325]],1850,5,7)
  // Last narrow passes of a split brush at the cloud breaks.
  for(const [x,y,dx,dy,w,c] of [
    [36,285,102,-167,20,'#253678'],[40,326,65,-147,15,'#274190'],
    [1267,298,98,-68,10,'#194fc0'],[1314,169,123,-170,17,'#1d3995'],
    [1237,320,87,-24,19,'#2a61cf'],[1290,210,72,-82,23,'#18285d'],
    [73,337,39,-185,8,'#19244c'],[49,306,51,-184,11,'#203069'],
    [1210,309,134,-48,14,'#225dda'],[1190,372,139,-79,9,'#2661e7'],
    [1127,372,126,-34,6,'#1c3879'],[128,158,77,-157,14,'#183889']
  ]){
    stroke(c,[[x,y],[x+.5*dx-w,y+.5*dy],[x+dx,y+dy]],
      [[x,y],[x+.46*dx+w,y+.45*dy+3],[x+dx,y+dy]],1870,3,5)
    for(let i=0;i<5;i++){
      const ox=x-.31*w+i*3,oy=y+5*Math.sin(i*6.7)
      stroke(c,[[ox,oy],[ox+dx*.56,oy+dy*.54]],
        [[ox+1,oy+.75],[ox+dx*.56+2,oy+dy*.54]],1873,1,5)
    }
  }
  return t=>wind.forEach(([m,s],i)=>{
    m.position.x=s*(Math.sin(.32*t+.84*i)-Math.sin(.84*i))
    m.position.y=.35*s*Math.sin(.47*t)
  })
}

// Gaussian falloff, for the flare around the tiny red projector. Native
// additive light sprites depth-test against the metal bezel and city.
function halo(parent){
  const n=96,data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)/n-.5,y=(Math.floor(i/n)+.5)/n-.5
    const r=x*x+y*y
    data.set([255,43,29,255*(.71*Math.exp(-42*r)+.29*Math.exp(-15*r))],4*i)
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  const m=new T.SpriteMaterial({color:0xff1d08,map,blending:T.AdditiveBlending,depthWrite:false})
  const glow=new T.Sprite(m)
  glow.position.set(-1,-4,21)
  glow.scale.setScalar(123)
  parent.add(glow)
  return glow
}

function cameraEye(parent){
  cyl(parent,graphite,0,0,-2,44,8,64,46)
  cyl(parent,rim,0,0,2,42,3,64,44)
  ring(parent,dark,0,0,3.7,41.8,.72,72)
  globe(parent,rim,0,0,2,41.4,41.4,9,56)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    const x=46.6*Math.cos(a),y=46.6*Math.sin(a)
    cyl(parent,graphite,x,y,-2,1.95,3.4,10)
    ring(parent,dark,x,y,-.23,1.9,.57,12)
    line(parent,[[x-.78,y-.21,.25],[x+.61,y+.56,.25]],.55)
  }
  const iris=group(parent,17,-3,9)
  iris.userData.animated=true
  cyl(iris,rim,0,0,-2,19,5,36,22)
  ring(iris,ink('#a73e3a'),0,0,1.4,18.6,.83)
  ring(iris,paint('#ff8e78'),0,0,2,17.3,1.38)
  globe(iris,red,0,0,2,15.5,15.5,13,36)
  arc(iris,0,0,5,16.7,3.4,5.8,.76,ink('#ff9f83'))
  globe(iris,white,-6,8,13,5,5.6,2)
  globe(iris,white,7,14,8,4,6.7,1.7).rotation.z=.33
  const sheen=ink('#fff8ee')
  for(let j=0;j<8;j++){
    const x=-35+3.48*j
    const h=j>3?3+1.5*Math.sin(j*9):8-j*.97
    const z=2+9*Math.sqrt(1-(x/41.4)**2)
    line(parent,[[x-1,h-3,z+.27],[x-.15,-4,z+.35],[x+1,-h-6,z+.31]],1.37,sheen)
  }
  return iris
}

// Each articulated conduit runs from a rotating socket to a planted foot.
// Bend the elbow and re-seat each overlapping sleeve between adjacent
// joints as the hull rises and turns. The piers stay on the basin floor.
function armature(scene,ankle,socket,r,side,rand){
  const count=12,links=[],up=V(0,0,1)
  const foot=group(scene,...ankle)
  for(const [y,rad,h,m] of [[-111,39,214,graphite],[-9,42,9,collar],[1,29,16,armor],[9,23,7,rubber]]){
    cyl(foot,m,0,y,0,rad,h,32).rotation.x=-Math.PI/2
  }
  batchHardware(foot)
  for(let j=0;j<count;j++){
    const width=r*(1-.34*j/count)*(1+.04*Math.cos(j*2.4))
    const joint=group(scene)
    const h=20
    cyl(joint,rubber,0,0,h*.54,width*.91,h*1.41,28,width*.97)
    cyl(joint,j%3?armor:collar,0,0,h*.48,width*.96,h*.94,36,width*1.03)
    cyl(joint,collar,0,0,h*.8,width*1.055,h*.22,36)
    ring(joint,dark,0,0,h*.92,width*1.05,.52,32)
    if(j%2===0)for(let i=0;i<9;i++){
      const a=i*tau/9
      line(joint,[[width*1.08*Math.cos(a),width*1.08*Math.sin(a),h*.58],
        [width*1.09*Math.cos(a+.07),width*1.09*Math.sin(a+.07),h*.75],
        [width*1.06*Math.cos(a+.05),width*1.06*Math.sin(a+.05),h*.92]],.64,dark)
    }
    if(!j){
      cyl(joint,armor,0,0,-.5,width*1.24,13,44)
      ring(joint,graphite,0,0,6.5,width*1.2,1.7,44)
    }
    arc(joint,0,0,h*.65,width*1.07,.55+j*.36,4.24+j*.36,.71,rust)
    arc(joint,0,0,h*.26,width*1.01,3.03+j*.18,4.92+j*.26,.57,rust)
    for(let k=0;k<7;k++){
      const angle=k*tau/7+.14*rand()
      const lug=group(joint,width*Math.cos(angle),width*Math.sin(angle),.45*h)
      lug.rotation.z=angle
      box(lug,graphite,.45,0,0,2.7,3.3,5.1)
      line(lug,[[1.1,-1,1.8],[1.1,-1,-3]],.56)
    }
    batchHardware(joint)
    links.push(joint)
  }
  const curve=new T.CubicBezierCurve3(V(),V(),V(),ankle)
  const delta=V(),next=V()
  return body=>{
    curve.v0.copy(socket).applyQuaternion(body.quaternion).add(body.position)
    curve.v1.copy(curve.v0).addScaledVector(V(side,.39,.68),r*3.14)
    curve.v2.copy(ankle).add(V(side*6,92,22))
    curve.updateArcLengths()
    for(const [j,joint] of links.entries()){
      curve.getPointAt(j/count,joint.position)
      curve.getPointAt((j+1)/count,next)
      delta.subVectors(next,joint.position)
      joint.scale.z=delta.length()/20
      joint.quaternion.setFromUnitVectors(up,delta.normalize())
    }
  }
}

// Panel locations are longitude and latitude measured from the front
// of the shell. Every seam, port and access hatch follows that shell.
const rad=Math.PI/180,radius=293
function skin(longitude,latitude,lift=0){
  const a=longitude*rad,b=latitude*rad,r=radius+lift
  return V(Math.sin(a)*Math.cos(b)*r,Math.sin(b)*r,Math.cos(a)*Math.cos(b)*r)
}
function machine(scene,rand){
  const body=group(scene,9,21,-8)
  function orient(t){
    body.rotation.set(-.342+.014*Math.sin(t),.039*Math.sin(.69*t),.006*Math.sin(.54*t))
    body.position.y=21+4.8*Math.sin(t*.86)
  }
  orient(0)
  globe(body,shell,0,0,0,radius,radius,radius,116)
  function panel(a,b,lift=0){
    const g=group(body,...skin(a,b,lift))
    g.quaternion.setFromUnitVectors(V(0,0,1),g.position.clone().normalize())
    return g
  }
  function seam(path,w=.66,mat=dark){
    const c=new T.CatmullRomCurve3(path.map(([a,b])=>V(a,b,0)))
    const nodes=c.getPoints(Math.max(4,Math.ceil(c.getLength()*1.66)))
    line(body,nodes.map(({x,y})=>skin(x,y,.52)),w,mat)
  }
  // Joined steel plates interrupted by the lens housing.
  for(const [a,b] of [[-174,-93],[-91,-18],[4,48],[48.6,105],[105.4,177]]){
    seam([[a,8.5],[a+(b-a)*.34,8.9],[a+(b-a)*.71,8.6],[b,8.5]],.79)
  }
  for(const [a,b] of [[-71,-16],[4,15],[21,74],[84,165],[-170,-90]]){
    seam([[a,5.9],[(a+b)/2,5.1],[b,3.6]],.63)
  }
  for(const [a,b,c,d] of [[-31,-27,-27,-36],[4,13,14,16],[81,44,49,-15],
    [-72,-61,-57,-80],[113,98,96,108],[-147,-136,-133,-150],[156,141,152,163]]){
    seam([[a,84],[b,35],[c,7]],.73)
    seam([[c,5],[c*.97,-14],[d,-80]],.55)
  }
  for(const a of [-61,-21,-4,30,52,74,125,-118]){
    seam([[a,5.9],[a-.32,-2.4],[a+.27,-17.1]],.56)
  }
  for(const [x,y,w,h] of [[-38,8,1.4,2.2],[-34,10,2.1,3.1],[-30,8,1.8,2.5],[-24,9,1.2,4.1],
    [-20,10,1.4,2],[-18,4,1.6,1.7],[3,3.6,1.9,1.4],[5,9,4,.8],[11,8.6,1.6,1.3],[16,7,1.2,2.8],
    [20,10,1,2.8],[26,9,1,.9],[40,5,3,2],[1,21,1.1,1],[-1,-8,1.1,2.3]]){
    seam([[x,y-h],[x,y],[x+w,y-.1],[x+w,y-h],[x+.1,y-h]],.59)
  }
  // Paired tie-down plates, saddle clips, witness marks and the little
  // interrupted seams running along the equatorial cable trunk.
  for(const a of [-43,-36,-27,-19,9,18,20,31,37,48,58,64,71,96,119,146,-153,-91]){
    const clip=panel(a,8.5)
    box(clip,graphite,0,.3,.6,2.4,6.4,1.7)
    box(clip,shell,0,.2,1.8,1.8,4.7,1.3)
    for(const y of [-2.25,2.25])cyl(clip,dark,0,y,2.5,.65,.7,8)
    seam([[a+.6,8.2],[a+1.7,8.8],[a+1.9,10.1]],.61)
  }
  for(const a of [-40,-27,-24,-20,1,6,13,24,32,44,52]){
    seam([[a,4.9],[a+1.8,5.1],[a+2,5.4]],.76,rust)
    seam([[a-.14,4.5],[a+.08,4.2],[a-.05,3.9]],.55)
  }
  for(const [a,b] of [[-17,1.5],[-9,20],[-3,16],[4,3],[12,-11],[33,-4],[21,15],[-24,28]]){
    const port=panel(a,b)
    ring(port,dark,0,0,.25,2.2,.52,12)
    cyl(port,graphite,.8,-.22,.55,.88,1,8)
  }
  seam([[-14,-6],[-13.6,-9],[-11,-10],[-7.5,-9.6]],.69)
  seam([[-14.6,-8],[-13,-9.7],[-9,-10.1]],.49,rust)
  for(let j=0;j<410;j++){
    const a=rand()*360-180,b=j<235?3+rand()*8:rand()*66-36
    if(Math.hypot(a+5,b-7)<10)continue
    const g=panel(a,b,.38),r=.42+rand()*1.02
    if(j%3===0){
      ring(g,dark,0,0,.2,r,.53,9)
      line(g,[[-r*.6,.2,.73],[r*.6,-.2,.73]],.36,rust)
    }else line(g,[[0,0,.2],[rand()*1.22,r,.25]],.7)
  }
  for(const [a,b,r] of [[-59,37,52],[53,40,52],[-69,-3,28],[69,2,30],[118,17,27],[-118,17,27]]){
    const hatch=panel(a,b,-10)
    cyl(hatch,graphite,0,0,2,r+1,9,44)
    globe(hatch,enamel,0,0,6,r,r,r*.55,44)
    ring(hatch,dark,0,0,8,r,.91,56)
    globe(hatch,white,.19*r,.29*r,.51*r+5,.18*r,.14*r,.06*r)
    globe(hatch,white,-Math.sign(a)*.24*r,.01*r,.54*r+5,.084*r,.177*r,.047*r).rotation.z=.31
    ring(hatch,ink('#ab6534'),0,0,17,r*.91,.74,48)
  }
  const iris=cameraEye(panel(-6.4,6.7))
  for(const sign of [-1,1]){
    for(const [a,b] of [[35,8],[22,-4],[41,11],[15,8],[28,27],[55,7]]){
      const x=sign*a
      seam([[x,b],[x+.07,b+.9],[x+sign*.54,b+1.11]],.58)
      seam([[x+sign*.18,b-.5],[x+sign*.41,b-.31]],.76,rust)
    }
  }
  const legs=[]
  for(const sign of [-1,1]){
    for(const outside of [false,true]){
      const ankle=outside?V(sign*313,-117,89):V(sign*203,-117,274)
      const a=sign*(outside?61:27),b=outside?-10:-11,r=outside?21:27
      const socket=skin(a,b,-9),flange=panel(a,b)
      cyl(flange,armor,0,0,-1,r*1.35,4,44)
      ring(flange,rust,0,0,1,r*1.35,.65,48)
      for(let i=0;i<15;i++){
        const u=i*tau/15
        cyl(flange,graphite,Math.cos(u)*r*1.25,Math.sin(u)*r*1.25,1,1.25,1.9,9)
      }
      legs.push(armature(scene,ankle,socket,r,sign,rand))
    }
  }
  // Service access at the back of the shell.
  const tail=group(body,0,0,-radius)
  tail.rotation.y=Math.PI
  cyl(tail,graphite,0,0,-12,85,11,60)
  cyl(tail,shell,0,0,-3,71,14,52)
  for(let i=-4;i<=4;i++){
    box(tail,rubber,0,i*11,5,94-3*i*i,4,4)
    box(tail,graphite,0,i*11+1,7,94-3*i*i,2,3)
  }
  ring(tail,dark,0,0,4.1,66,.69,72)
  for(let i=0;i<24;i++){
    const u=tau*i/24
    cyl(tail,graphite,61*Math.cos(u),61*Math.sin(u),4,1.35,2.2,8)
  }
  for(const a of [.2,1.52,2.55,3.43,4.6,5.45]){
    const meridian=[]
    for(let i=0;i<=27;i++){
      const t=.294+i*.053
      meridian.push([radius*Math.sin(t)*Math.cos(a),radius*Math.sin(t)*Math.sin(a),-radius*Math.cos(t)])
    }
    line(body,meridian,1.1,dark)
  }
  const crown=group(body,0,radius-2,0)
  crown.rotation.x=-Math.PI/2
  cyl(crown,graphite,0,0,0,36,4,52)
  cyl(crown,shell,0,0,2,32,3,56)
  ring(crown,dark,0,0,3.8,24,.84,48)
  for(let i=0;i<12;i++)cyl(crown,graphite,29*Math.cos(i*tau/12),29*Math.sin(i*tau/12),4,1.8,1,10)
  batchHardware(body)
  const flare=halo(iris)
  return t=>{
    orient(t)
    for(const pose of legs)pose(body)
    iris.position.x=18-23*(.5-.5*Math.cos(t*1.4))
    iris.position.y=-2+4.1*Math.sin(t*2.2)
    flare.material.opacity=.53+.07*Math.sin(4*t)
    flare.scale.setScalar(104+10*Math.sin(t*3.2))
  }
}

export default function createOrb(){
  const scene=new T.Scene(),rand=randomStream(47117)
  const camera=new T.PerspectiveCamera(360/Math.PI*Math.atan(408/focal),1456/816,1,6000)
  const target=V(0,0,0)
  camera.position.copy(origin)
  camera.lookAt(target)
  const sky=weather(scene),robot=machine(scene,rand)
  city(scene)
  return {scene,camera,target,update(t){sky(t);robot(t)}}
}
