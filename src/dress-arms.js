import { point as V,profile,bindStroke,world,orient,pointDown } from './humanoid.js'
import { Ray, MathUtils } from 'three'
import { digit,tip,addHand,makeHand } from './dress-hand.js'

const {sin,cos}=Math
const lengths={upper:25.9,lower:22.8}
const top=136.5, bend=top-lengths.upper, cuff=bend-lengths.lower

export function addArm({bone},chest,m,s){
  const clav=bone('clavicle'+s,chest,4*s,7,0)
  const arm=bone('arm'+s,clav,(m.shoulders/2-4)*s,-1.5,0)
  bone('deltoid'+s,arm,0,0,0)
  bone('adductor'+s,arm,0,0,0)
  const elbow=bone('elbow'+s,arm,0,-lengths.upper,0)
  bone('bend'+s,arm,0,-lengths.upper,0)
  const wrist=bone('wrist'+s,elbow,0,-lengths.lower,0)
  addHand(bone,wrist,s)
}

// The deltoid, elbow, forearm, wrist and palm are one continuous loft.
// The elbow has a bisector bone to retain volume on the inside of the bend.
export function makeArm({chain,patch,stroke,bind:joint,line,lightLine,blush,chalk},m,s,shoulders){
  const x=m.shoulders*.5*s
  const chainBind=chain('wrist'+s,[[cuff-1.561,cuff+2.19,'elbow'+s],[bend-6.57,bend-.08,'bend'+s],
    [bend+.086,bend+6.1,'arm'+s]])
  // The medial surface flattens against the rib cage when the arm hangs
  // straight down. On abduction a translating helper returns its volume.
  const armJoint=joint('arm'+s)()[0],adductor=joint('adductor'+s)()[0]
  const compression=p=>MathUtils.clamp((x*s+3.81-p.x*s)/6.89,0,1)
  const recover=(p,ids,weights,slot)=>{
    const i=ids.indexOf(armJoint)
    if(i===-1||weights[i]===0)return
    const relief=weights[i]*compression(p)*(1-MathUtils.smoothstep(p.y,127.5,130.5))
      *(1-MathUtils.smoothstep(p.shoulder??0,.27,.91))
    if(relief===0)return
    // At the lowest edge of the armhole the lumbar ramp still has a
    // small tail. Combine that with the neighbouring spine influence
    // so the pectoral correction keeps a full partition of unity.
    if(weights[slot]){
      weights[1]+=weights[0]
      slot=0
    }
    ids[slot]=adductor
    weights[slot]=relief
    weights[i]-=relief
  }
  function bind(p){
    const [ids,weights]=chainBind(p)
    recover(p,ids,weights,3)
    return [ids,weights]
  }
  const shoulderAllowance=1.32+.47*((m.rib-m.shoulders)*.5+1.6)+3.52*(m.arm-1)
  const elbowAllowance=Math.max(.63,(m.waist-m.shoulders)*.5+3.973+3*(m.arm-1))
  const shape=profile([
    [86.03,2.07,1.42,-s*.17,.1],
    [87.7,2.176,1.565,0,0],[89.6,2.143,1.58,.07*s,0],[93.6,2.29,1.82,.11*s,-.11],
    [99.82,2.946,2.691,.21*s,-.26],[104.4,3.241,3.026,.22*s,-.08],[107.89,2.963,2.869,.12*s,.03],
    [109.64,2.94,2.762,.021*s,0],[110.62,2.944,2.778,.044*s,-.081],[111.63,2.938,2.758,.034*s,-.023],
    [115.47,3.012,2.955,-.09*s,.02],[121.56,3.277,3.216,-.14*s,-.08],[126.44,3.414,3.463,-.09*s,-.19],
    [130.28,3.72,4.102,.08*s,-.11],[135.87,4.12,4.68,.21*s,-.07]
  ])
  function surface(a,y,d=0){
    const [w,r,dx,dz]=shape(y)
    const fullness=1+(m.arm-1)*Math.min(1,Math.max(0,(y-88)/10))
    const flexor=(.303*Math.exp(-(((y-107.3)/2.474)**2))+.334*Math.exp(-(((y-114)/2.199)**2)))*Math.max(0,-sin(a))
    const triceps=.431*Math.exp(-(((y-117.264)/4.386)**2))*Math.max(0,sin(a))**5
    const deltoid=MathUtils.smoothstep(y,114,127)*(.226+.614*Math.max(0,-sin(a))**3)
    const amount=MathUtils.lerp(elbowAllowance,shoulderAllowance,MathUtils.smoothstep(y,114.5,121.7))
    const contour=amount*MathUtils.smoothstep(y,92,108)*(.53-.47*sin(a))
    return V(x+dx+s*(deltoid+contour+(w*fullness+d+flexor+triceps)*sin(a)),y,dz+(r*fullness+d)*cos(a))
  }
  function armWash({y},a){
    const inside=Math.max(0,-sin(a))
    const fold=Math.exp(-(((y-111.23)/2.69)**2))
    const sideLight=Math.max(0,-sin(a+.19))**1.6
    const reflected=MathUtils.smoothstep(y,104.4,118.3)*(1-MathUtils.smoothstep(y,121.6,129.4))
    // A warm return from the ribs sits in the crook of the relaxed arm.
    const angle=Math.atan2(sin(a),cos(a))
    const hue=.369+.062*sin(y*1.39)+.044*(y-120)
    const rim=1/(1+Math.exp((angle-hue)*21))
    const warm=s>0?.867*rim*Math.exp(-(((angle+.589)/1.183)**2))
      *MathUtils.smoothstep(y,106.74,113.941)*(1-MathUtils.smoothstep(y,121.6,126.8)):0
    return Math.min(1,warm+inside**2*(.42*MathUtils.smoothstep(y,112,129)+fold*.22)+sideLight*reflected*.59)
  }
  const shoulder=shoulders.arm({s,armSurface:surface,armWash,bind,
    armJoint,recover,deltoid:joint('deltoid'+s)()[0],m,wrist:cuff})
  const crease=(mat,pts,r=.051,d=.057)=>{
    const path=profile(pts.map(([a,v],i)=>[i,a,v]))
    const center=Array.from({length:3*pts.length-2},(_,i)=>shoulder.surface(...path(i/3),d))
    stroke(bindStroke(center,shoulder.space),mat,center,r)
  }
  // Lay the two highlights directly on the deltoid. Both layers follow
  // the local bend, so an edge-on view never shows a raised stroke.
  const glint=(color,a,b,y,h,width,d)=>{
    patch(shoulder.space,color,8,14,(u,v)=>{
      const spread=width*(.016+Math.sin(v*Math.PI)**.537)
      const angle=MathUtils.lerp(a,b,v)+.008*sin(v*Math.PI)+(u-.5)*spread
      return shoulder.surface(angle,MathUtils.lerp(y,h,v),d)
    })
  }
  // The front fold opens with the raised elbow. Its rear counterpart runs
  // farther down the humerus, then tapers into the hollow of the axilla.
  if(s<0){
    crease(lightLine,[[-.968,.312],[-.829,.352],[-.7,.396],[-.633,.442],[-.599,.499],[-.53,.517]],.116,.019)
    // The front fold crosses the inversion of the axillary hollow.
    // Lay its tapered hook on the chart, keeping it flush through flexion.
    const hook=profile([[.476,-.361],[.52,-.425],[.57,-.554],[.62,-.704],
      [.67,-.837],[.72,-.938],[.78,-1.014],[.85,-1.064],[.976,-1.104]])
    patch(shoulder.space,line,4,36,(u,v)=>{
      const h=MathUtils.lerp(.476,.976,v)
      const width=(.049-.029*v)*(.059+.941*Math.sin(v*Math.PI)**.42)
      const p=shoulder.surface(hook(h)[0]+(u-.5)*width,h)
      p.z+=.033
      return p
    })
    glint(blush,.773,.797,.61,.747,.109,.014)
    glint(chalk,.771,.795,.632,.724,.073,.027)
    glint(chalk,.697,.695,.667,.693,.029,.026)
  }else{
    crease(lightLine,[[-.167,.669],[-.145,.585],[-.178,.45],[-.267,.327]],.093,.111)
    crease(lightLine,[[-2.99,.419],[-2.861,.327],[-2.849,.286],[-2.923,.211],[-3.039,.124],[-3.05,.039]],.076,.101)
    glint(blush,1.734,1.768,.376,.484,.131,.014)
    glint(chalk,1.745,1.771,.393,.466,.078,.027)
    glint(chalk,1.711,1.706,.374,.386,.035,.023)
  }
  const detail=(mat,pts,r=.051,d=.046)=>stroke(bind,mat,pts.map(([a,y])=>surface(a,y,d)),r)
  detail(lightLine,[[.17,111.86],[.016,111.16],[-.18,110.49],[-.31,110.21]],.062)
  detail(lightLine,[[-.29,110.41],[-.4,110.24],[-.59,109.65]],.036)
  detail(lightLine,[[-.462,89.405],[-.813,89.578],[-1.18,89.616]],.073)
  makeHand({s,origin:x,wrist:cuff,join:shoulders.join,arm:surface,bind,joint,patch,stroke,lightLine,chalk})
}

export function poseFingers(b,s,placed){
  for(const [i,id] of digit.entries()){
    const f=b['f'+id+s], end=b['tip'+id+s]
    f.rotation.order='ZXY'
    f.rotation.z=-s*(placed?[.414,-.435,-.702,-1.068,1.439]:[.063,-.011,-.093,-.131,.67])[i]
    f.rotation.x=placed?[.558,.727,.793,.845,.471][i]:i===4?.438:.23
    // Roll the pad around the side of the hip after bending the joint.
    // With a straight nail the outer edge buries itself in the silk.
    end.rotation.order='XZY'
    end.rotation.y=placed?[-.318,-.215,-.081,-.121,0][i]:0
    end.rotation.x=placed?[.368,.33,.294,.408,.198][i]:.18
    end.rotation.z=(placed?[-.716,-.557,-.341,-.407,.007][i]:0)*-s
  }
}

// Both elbows use the same skin-only corrector. As the crease closes,
// shorten the inner fold and return volume along the epicondyles. The
// anatomical chain from shoulder to palm retains its rest dimensions.
export function bendElbow(b,s,upper,lower){
  // Place a helper halfway along the rotation arc, with the same pivot
  // as the arm. Blending toward it restores the dome over a raised arm.
  b['deltoid'+s].quaternion.identity().slerp(b['arm'+s].quaternion,.5).invert()
  const tilt=s*V(0,-1,0).applyQuaternion(b['arm'+s].quaternion).x
  const release=MathUtils.smoothstep(tilt,.242,.67)
  b['adductor'+s].position.x=-s*1.339*release
  const a=V(0,-1,0).applyQuaternion(upper)
  const c=V(0,-1,0).applyQuaternion(lower)
  const flex=MathUtils.smoothstep(1-a.dot(c),.033,.994)
  const helper=b['bend'+s]
  orient(helper,upper.clone().slerp(lower,.5))
  helper.scale.set(1+.216*flex+.195*release,1-.516*flex,1+.037*flex)
  helper.position.x=-s*(.114*flex+.683*release)
}

// Resolve the two-bone chain against a contact point in pelvis space. The
// wrist normal faces out from the hip. The fingertips curl over the fabric.
export function placeHand(b,m) {
  const anchor=b['wrist-1'].userData
  anchor.contactX??=-.4098*m.hips
  solveArm(b,anchor.contactX)
}

function solveArm(b,contactX){
  const shoulder=world(b['arm-1'])
  const wrist=b.pelvis.localToWorld(V(contactX,10.537,4.696))
  const axis=wrist.clone().sub(shoulder)
  const distance=axis.length()
  axis.normalize()
  const pole=V(-1,-.16,-.665)
  pole.addScaledVector(axis,-axis.dot(pole)).normalize()
  const {upper:a,lower:c}=lengths
  const length=(a*a-c*c+distance*distance)/(2*distance)
  const elbow=shoulder.clone().addScaledVector(axis,length).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-length*length)))
  const upper=pointDown(elbow.clone().sub(shoulder),V(0,.03,1))
  const lower=pointDown(wrist.sub(elbow),V(-.53,0,1))
  orient(b['arm-1'],upper)
  orient(b['elbow-1'],lower)
  bendElbow(b,-1,upper,lower)
  orient(b['wrist-1'],pointDown(V(.755,.719,.521),V(-1.069,1.304,1)))
}

// Measure in the pelvis frame. Index only the hip panel and use both
// approach directions. The wrist and thumb meet the side of the hip,
// while the four free fingertips follow the front of the cloth.
function hipSurface(pelvis,garment){
  const inverse=pelvis.matrixWorld.clone().invert()
  const model=inverse.clone().multiply(garment.matrixWorld)
  const {index,attributes:{position}}=garment.geometry
  const points=new Array(position.count),rows=new Map()
  const vertex=i=>points[i]??=garment.getVertexPosition(i,V()).applyMatrix4(model)
  for(let i=0;i<index.count;i+=3){
    const id=index.getX(i)
    const h=position.getY(id)-pelvis.position.y
    if(h<1||h>24||position.getZ(id)<-5)continue
    const a=vertex(id),b=vertex(index.getX(i+1)),c=vertex(index.getX(i+2))
    if(Math.min(a.x,b.x,c.x)>3)continue
    const lo=Math.floor(Math.min(a.y,b.y,c.y)),hi=Math.floor(Math.max(a.y,b.y,c.y))
    for(let y=lo;y<=hi;y++){
      if(!rows.has(y))rows.set(y,[])
      rows.get(y).push([a,b,c])
    }
  }
  const front=new Ray(V(),V(0,0,-1)),side=new Ray(V(),V(1,0,0)),hit=V()
  return (joint,local,flank=false)=>{
    const ray=flank?side:front
    const point=joint.localToWorld(local.clone()).applyMatrix4(inverse)
    ray.origin.copy(point)
    if(flank)ray.origin.x=-32
    else ray.origin.z=32
    let gap=Infinity
    for(const [a,b,c] of rows.get(Math.floor(point.y))??[]){
      if(ray.intersectTriangle(a,b,c,false,hit))gap=Math.min(gap,flank?hit.x-point.x:point.z-hit.z)
    }
    return gap
  }
}

export function fitFingertips(b,garment){
  const contact=hipSurface(b.pelvis,garment)
  const wrist=b['wrist-1']
  const palm=Math.min(contact(wrist,V(0,-.93,-1.45),true),contact(wrist,V(-.166,-.964,-1.43),true))
  if(Number.isFinite(palm)){
    wrist.userData.contactX+=MathUtils.clamp(palm-.185,-.81,.81)
    solveArm(b,wrist.userData.contactX)
  }
  for(const [i,name] of digit.entries()){
    const joint=b['f'+name+'-1'],end=b['tip'+name+'-1']
    const thumb=i===4
    const pad=thumb?V(-.221,-tip[i]*.5+.242,-.477):V(0,-tip[i]*.5+.62,-.55)
    const angle=joint.rotation.x,bend=end.rotation.x
    const clearance=[.057,.089,.085,.094,.106][i]
    const distance=delta=>{
      joint.rotation.x=angle+delta
      if(!thumb)end.rotation.x=bend+.31*delta
      return contact(end,pad,thumb)-clearance
    }
    let offset=0
    for(let step=0;step<6;step++){
      const gap=distance(offset)
      if(!Number.isFinite(gap)||Math.abs(gap)<.003)break
      const derivative=(distance(offset+.004)-gap)/.004
      if(!Number.isFinite(derivative)||Math.abs(derivative)<.03)break
      offset=MathUtils.clamp(offset-MathUtils.clamp(gap/derivative,-.063,.063),-.214,.214)
    }
    distance(offset)
  }
}
