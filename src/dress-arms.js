import { point as V,profile,world,orient,pointDown } from './humanoid.js'
import { Ray, MathUtils } from 'three'
import { ink,paint } from './paint.js'

const {sin,cos,PI}=Math
const tau=PI*2
const digit=['Index','Middle','Ring','Little','Thumb']
const tip=[7.5,8.04,7.29,5.96,5.72]
const radius=[.78,.82,.782,.681,.95]
const lengths={upper:25.9,lower:22.8,palm:7.03}
const top=136.5, bend=top-lengths.upper, cuff=bend-lengths.lower
const baseX=i=>i===4?2.46:2.26-1.51*i
const baseY=i=>i===4?3.05:lengths.palm+[.04,.45,.17,-.66][i]

export function addArm({bone},chest,m,s){
  const clav=bone('clavicle'+s,chest,4*s,7,0)
  const arm=bone('arm'+s,clav,(m.shoulders/2-4)*s,-1.5,0)
  const elbow=bone('elbow'+s,arm,0,-lengths.upper,0)
  bone('bend'+s,arm,0,-lengths.upper,0)
  const wrist=bone('wrist'+s,elbow,0,-lengths.lower,0)
  for(let i=0;i<5;i++){
    const finger=bone('f'+digit[i]+s,wrist,-s*baseX(i),-baseY(i),0)
    bone('tip'+digit[i]+s,finger,0,-tip[i]*.5,0)
  }
}

// The deltoid, elbow, forearm, wrist and palm are one continuous loft.
// The elbow has a bisector bone to retain volume on the inside of the bend.
export function makeArm({chain,gradient,patch,stroke,ball,skin,lightLine,blush,chalk},m,s){
  const x=m.shoulders*.5*s
  const bind=chain('wrist'+s,[[cuff-1.6,cuff+3.31,'elbow'+s],[bend-6.57,bend-.08,'bend'+s],
    [bend+.086,bend+6.1,'arm'+s]])
  const shape=profile([
    [79.27,1.45,.29,-s*.71,-.11],[79.97,2.91,.98,-s*.21,-.03],
    [81.14,3.08,1.29,0,0],[83.43,2.94,1.48,-s*.07,.03],[86.03,2.07,1.42,-s*.17,.1],
    [87.7,1.99,1.45,0,0],[89.6,2.02,1.5,.07*s,0],[93.6,2.29,1.82,.11*s,-.11],
    [99.82,3.11,2.74,.21*s,-.26],[104.4,3.31,3.06,.22*s,-.08],[107.89,2.97,2.91,.12*s,.03],
    [109.64,2.9,2.75,0,0],[110.62,2.99,2.8,.06*s,-.08],[111.63,2.92,2.76,.03*s,-.01],
    [115.47,3.05,2.98,-.09*s,.02],[121.56,3.4,3.32,-.14*s,-.08],[126.44,3.52,3.59,-.09*s,-.19],
    [130.28,3.83,4.21,.08*s,-.11],[135.87,4.12,4.68,.21*s,-.07],[137.81,3.92,4.51,.135*s,-.02],
    [139.33,3.19,3.85,.009*s,0],[140.69,1.88,2.1,-.34*s,0],[141.04,1.18,1.25,-.51*s,0],
    [141.23,0,0,-.64*s,0]
  ])
  function surface(a,y,d=0){
    const [w,r,dx,dz]=shape(y)
    const fullness=1+(m.arm-1)*Math.min(1,Math.max(0,(y-88)/10))
    const flexor=(.49*Math.exp(-(((y-107.3)/2.18)**2))+.47*Math.exp(-(((y-114)/2.09)**2)))*Math.max(0,-sin(a))
    return V(x+dx+s*(w*fullness+d+flexor)*sin(a),y,dz+(r*fullness+d)*cos(a))
  }
  patch(bind,skin,40,143,(u,v)=>surface(u*tau,79.27+61.96*v),true,({y},u)=>{
    const inside=Math.max(0,-sin(tau*u))
    const fold=Math.exp(-(((y-111.23)/2.69)**2))
    return inside**2*(.51*MathUtils.smoothstep(y,112,129)+fold*.32)
  })
  const detail=(mat,pts,r=.051,d=.046)=>stroke(bind,mat,pts.map(([a,y])=>surface(a,y,d)),r)
  detail(lightLine,[[3.24,132.02],[3.23,130.95],[3.12,129.94],[3.11,129.05]],.068)
  detail(lightLine,[[-.83,131.71],[-.77,130.51],[-.74,129.42]],.046)
  detail(lightLine,[[.17,111.86],[.016,111.16],[-.18,110.49],[-.31,110.21]],.062)
  detail(lightLine,[[-.29,110.41],[-.4,110.24],[-.59,109.65]],.036)
  detail(lightLine,[[1.36,88.12],[1.17,87.83],[.68,87.41]],.043)
  detail(blush,[[.48,137.89],[.52,138.32],[.55,138.55]],.211)
  detail(chalk,[[.48,137.89],[.52,138.32],[.55,138.55]],.099,.094)
  detail(blush,[[1.81,136.64],[1.86,137.28],[1.93,137.94]],.27)
  detail(chalk,[[1.85,136.78],[1.87,137.22],[1.921,137.9]],.141,.116)
  const polish=paint('#fa9587',{region:'skin',shadow:'#cc5c59',highlight:'#ffd6b6',spec:.13,glaze:true})
  const sienna=ink('#9b5351')
  for(let i=0;i<5;i++){
    const name=digit[i]+s, l=tip[i], w=radius[i]
    const xx=x-s*baseX(i), y=cuff-baseY(i)
    const finger=gradient([[y-l*.63,'tip'+name],[y-l*.37,'f'+name],[y-.37,'f'+name],[y+1.46,'wrist'+s]])
    const curve=profile([
      [-1.43,.76,.78,0],[-.14,1.04,.84,0],[.44,1,.87,0],[l*.33,.885,.77,.024],
      [l*.48,.933,.731,0],[l*.61,.83,.645,0],[l*.79,.799,.613,0],
      [l*.92,.71,.534,-.069],[l*.984,.38,.314,-.128],[l,0,0,-.16]
    ])
    function at(a,t,d=0){
      const [r,h,z]=curve(t)
      return V(xx+(w*r+d)*sin(a),y-t,z+(h+d)*cos(a))
    }
    patch(finger,skin,18,27,(u,v)=>at(u*tau,(l+1.43)*v-1.43),true)
    // Nail glaze follows the curvature of the last phalanx.
    patch(finger,polish,16,6,(u,v)=>at(.704*sin(tau*u)*v,l-.985+.654*v*cos(tau*u),.045),true)
    stroke(finger,sienna,[at(-.49,l-1.35,.064),at(-.11,l-1.59,.065),at(.41,l-1.51,.066)],.035)
    stroke(finger,chalk,[at(.32,l-1.14,.076),at(.26,l-.89,.072)],.048)
    stroke(finger,lightLine,[at(-.78,l*.48,.04),at(-.34,l*.461,.046),at(.11,l*.466,.05)],.034)
    if(i<4)stroke(finger,lightLine,[at(.17,.06,.033),at(.52,.28,.04),at(.72,.43,.036)],.041)
  }
}

export function poseFingers(b,s,placed){
  for(const [i,id] of digit.entries()){
    const f=b['f'+id+s], end=b['tip'+id+s]
    f.rotation.order='ZXY'
    f.rotation.z=-s*(placed?[-.072,-.638,-.991,-1.302,.29]:[.063,-.011,-.093,-.131,.54])[i]
    f.rotation.x=placed?[.556,.293,.242,.18,.855][i]:.23
    end.rotation.x=placed?[.348,.37,.33,.18,.33][i]:.18
    end.rotation.z=placed?[-.31,-.49,-.35,-.25,-.19][i]:0
  }
}

// Resolve the two-bone chain against a contact point in pelvis space. The
// wrist normal faces out from the hip. The fingertips curl over the fabric.
export function placeHand(b,m) {
  const shoulder=world(b['arm-1'])
  const wrist=b.pelvis.localToWorld(V(-.403*m.hips,11.05,5.04))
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
  orient(b['bend-1'],upper.clone().slerp(lower,.5))
  b['bend-1'].scale.set(1.24,.48,1.045)
  b['bend-1'].position.x=.19
  orient(b['wrist-1'],pointDown(V(.758,.436,.486),V(-.61,.16,1)))
}

// Seat the four finger pads on the deformed garment after a refit.
// The ray is aligned to the pelvis, independent of the study camera. The
// IK wrist stays planted during breathing, so solve only once per fitting.
export function fitFingertips(b,garment) {
  const normal=b.pelvis.getWorldDirection(V())
  const ray=new Ray(V(),normal.clone().negate()),hit=V()
  // Skin the hip panel just once for all fingers and solver iterations.
  const {index,attributes:{position}}=garment.geometry
  const points=new Array(position.count), triangles=[]
  const vertex=i=>points[i]??=garment.getVertexPosition(i,V()).applyMatrix4(garment.matrixWorld)
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i)
    const y=position.getY(a)-b.pelvis.position.y
    if(y<-5||y>26||position.getZ(a)<-2)continue
    triangles.push(vertex(a),vertex(index.getX(i+1)),vertex(index.getX(i+2)))
  }
  for(let i=0;i<4;i++){
    const joint=b['f'+digit[i]+'-1'], end=b['tip'+digit[i]+'-1']
    for(let step=0;step<3;step++){
      const pad=end.localToWorld(V(0,-tip[i]*.5+.62,-.55))
      ray.origin.copy(pad).addScaledVector(normal,6)
      let distance=Infinity
      for(let j=0;j<triangles.length;j+=3){
        if(ray.intersectTriangle(triangles[j],triangles[j+1],triangles[j+2],false,hit))
          distance=Math.min(distance,ray.origin.distanceTo(hit))
      }
      if(!Number.isFinite(distance))break
      const gap=distance-6-.073
      if(Math.abs(gap)<.032)break
      const curl=MathUtils.clamp(gap/(1.22*tip[i]),-.08,.08)
      joint.rotation.x+=curl
      end.rotation.x+=curl*.31
    }
  }
}
