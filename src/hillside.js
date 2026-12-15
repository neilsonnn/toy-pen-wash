import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {batchHardware} from './drawing-kit.js'
import {
  V,tau,group,pipe,nib,surface,random,jitter,resetSeed,
  paint,wash,pen,pine,sunLeaf,shadowLeaf
} from './hillside-kit.js'
import {city,market,car,downhill} from './hillside-block.js'
import {street,retaining,network} from './hillside-street.js'

export const paper='#faf6f1'
export const scale=.00182
export const shadowZoom=1.1
export const lighting=[-44,68,'#6478a2','#fff9e3',.74,.47,.11]
export const style={
  fisheye:65,horizon:.257,distortion:.19,cast:.43,wet:.82,rough:.79,underwash:.66,registration:.36,
  warp:.51,nib:.71,inkTint:.76,breaks:.13,grain:.95,paperPickup:.40,bleed:.52,density:1.13,
  scrawl:1.29,pen:'#292331',backwash:.69,brushSize:1.67,pooling:.56
}
const {sin,cos}=Math
const bark=wash('#ae947a',.83),sunBark=wash('#e5d3b2',.84)
const mint=wash('#88b696',.99),teal=wash('#6fa184',.97)
const deep=wash('#212537',.98)

function planting(root,right){
  const wind=[],litTwigs=[]
  function pivot(point,amount=.034){
    const o=group(root,...point)
    o.userData.animated=true
    wind.push([o,random()*tau,amount])
    return o
  }
  // A leaf is folded around its midrib. The root stays at the stem
  // and the tip is carried by the branch, even in the reverse view.
  function leaf(parent,p,axis,r,m){
    const u=axis.clone().normalize()
    const v=u.clone().cross(V(.24,.79,.16)).normalize().multiplyScalar(r*.34)
    const a=p.clone().addScaledVector(u,r*.43),b=p.clone().addScaledVector(u,r)
    const q=a.clone().add(v),s=a.clone().sub(v)
    a.y+=r*.11
    surface(parent,m,[p,q,a,s,b],[0,1,2,0,2,3,1,4,2,2,4,3])
    if(random()<.41)nib(parent,[q,b,s],.32,pen)
  }
  const globe=mergeVertices(new T.IcosahedronGeometry(1,2).deleteAttribute('normal').deleteAttribute('uv'))
  const sphere=globe.attributes.position
  function tuft(parent,o,w,h,d,m){
    const seed=random()*6
    function lobe(u){
      const r=1+.16*sin(7*u.x+2*u.y+seed)+.16*cos(14*u.y-8*u.z)+.12*sin(9*u.x+11*u.z)
      return V(r*w*u.x,r*h*u.y,r*d*u.z).add(o)
    }
    const pts=[]
    for(let i=0;i<sphere.count;i++){
      pts.push(lobe(V().fromBufferAttribute(sphere,i)))
    }
    surface(parent,m,pts,globe.index)
    const count=w<9?7:19
    for(let i=0;i<count;i++){
      const u=V(jitter(1),jitter(1),jitter(1)).normalize()
      const q=lobe(u)
      q.lerp(o,.14)
      for(let j=0;j<2;j++){
        const axis=u.clone().add(V(jitter(.47),jitter(.39),jitter(.51)))
        leaf(parent,q,axis,(.19+random()*.32)*Math.min(w,h,d),m)
      }
    }
  }
  function tree(x,y,z,reach,rise,span){
    const base=V(x,y,z)
    const bend=V(x+reach*.15,y+rise*.36,z+16)
    const fork=V(x+reach*.46,y+rise*.65,z-12)
    pipe(root,[base,bend,fork],9,bark,true)
    for(let i=1;i<=3;i++){
      const t=i/4
      const twig=bend.clone().lerp(fork,t)
      const cluster=pivot(twig,.029)
      const tip=V(-34+jitter(18),12+jitter(24),31+jitter(18))
      pipe(cluster,[V(),tip.clone().multiplyScalar(.45).add(V(4,9,4)),tip],3.2,sunBark,true)
      tuft(cluster,tip,31,19,30,deep)
      tuft(cluster,tip.clone().add(V(-11,6,21)),23,12,20,x<0?deep:mint)
    }
    for(let i=0;i<5;i++){
      const angle=i*tau/5,delta=V(9*cos(angle),-3,9*sin(angle))
      nib(root,[base.clone().add(delta),bend.clone().add(delta),fork.clone().add(delta)],.82,pen,true)
    }
    for(let j=0;j<7;j++){
      const a=j/6
      const tip=V(x+reach*(.52+.41*sin(a*Math.PI)),y+rise+jitter(22),z+(a-.5)*span)
      const branch=pivot(fork,.025)
      const end=tip.clone().sub(fork)
      const crook=end.clone().multiplyScalar(.61).add(V(jitter(15),jitter(14),jitter(20)))
      pipe(branch,[V(),crook,end],j<3?4.4:3.6,j%2?bark:sunBark,true)
      nib(branch,[V(1,0,3),crook.clone().add(V(1,0,4)),end.clone().add(V(0,-1,4))],.86)
      for(let k=0;k<3;k++){
        const point=end.clone().add(V(jitter(42),jitter(22),jitter(44)))
        pipe(branch,[end,point],1.9,sunBark)
        tuft(branch,point,46+jitter(11),28+jitter(7),46+jitter(9),k===0?shadowLeaf:deep)
        if(k===0)pipe(branch,[crook,crook.clone().lerp(point,.47).add(V(16,-14,0)),point],2.7,sunBark)
        if(x>0){
          const sunward=point.clone().add(V(jitter(17),k===0?-22:k===1?-14:6,31+jitter(7)))
          tuft(branch,sunward,53,19,36,k!==2?mint:teal)
          if(k===0&&j%2===0)litTwigs.push([branch,sunward])
        }else if(k!==0)tuft(branch,point.clone().add(V(jitter(22),29,29+jitter(18))),54,29,45,teal)
      }
    }
  }
  tree(-281,443,52,139,89,204)
  tree(276,435,99,-286,112,158)
  tree(278,435,-83,-101,123,185)
  tree(-289,443,584,244,96,264)
  tree(298,435,644,-217,118,248)
  // Virginia creeper hangs over the masonry. The runners are rooted in
  // the soil beyond the fence and fall to different heights down the wall.
  for(let i=0;i<13;i++){
    const z=-459+i*19,length=81+260*(1-i/13)+jitter(48)
    const runner=pivot(right.p(z,436,-28),.022)
    pipe(runner,[[0,0,0],[-28,6,0],[-40,-12,3],[-43,-length,0]],2.32,pine,true)
    for(let y=6;y<length;y+=26){
      const p=V(-42,-y,jitter(9))
      tuft(runner,p,23,33,27,deep)
      const offset=5+jitter(10)+(.78+sin(y*.048+z*.011))*7
      tuft(runner,p.clone().add(V(-offset,-6,2)),22,31,27,random()<.78?mint:teal)
      if(y<70||random()<.13)tuft(runner,p.clone().add(V(-17,-4,13)),13,22,17,deep)
    }
  }
  for(const z of [-138,-96,78,138,193,252]){
    const plant=pivot(right.p(z,right.crackHeight(z),.12),.09)
    for(let i=0;i<17;i++){
      const v=V(-.3-random(),jitter(1),jitter(1))
      leaf(plant,V(),v,4.2+random()*9.2,sunLeaf)
    }
  }
  const clumps=[
    [-230,4,78],[-232,4,9],[-229,4,-33],[238,4,-104],[239,4,43],[240,4,136]
  ]
  for(const [x,y,z] of clumps){
    const plant=pivot(V(x,y,z),.054)
    const m=x<0?pine:z<0?sunLeaf:shadowLeaf
    const h=x<0?14:7.6
    for(let i=0;i<8;i++){
      const end=V(-Math.sign(x)*(random()*11+3),h*(.44+random()),jitter(12))
      pipe(plant,[V(),end],.54,pine)
      tuft(plant,end,5.6,h*.57,5.1,m)
    }
  }
  for(let i=0;i<13;i++){
    const z=-550-i*29
    const hedge=pivot(V(191,269,z),.064)
    tuft(hedge,V(0,10,0),15,18,23,i%3?teal:mint)
  }
  for(const [x,z] of [[-237,531],[-231,560],[-217,850],[234,713],[222,536]]){
    const plant=pivot(V(x,4,z),.061)
    for(let i=0;i<5;i++)tuft(plant,V(jitter(6),11,jitter(12)),11,19,14,pine)
  }
  const climber=pivot(V(-242,5,62),.018)
  pipe(climber,[[0,0,0],[7,30,3],[5,60,-1],[4,105,5]],1.8,pine)
  for(let i=0;i<16;i++)tuft(climber,V(5,i*6,jitter(3)),4,7,5,pine)
  // A few thinner fans dip under the darker scaffold of branches.
  for(const [branch,origin] of litTwigs){
    const tip=origin.clone().add(V(-17,-16,12))
    pipe(branch,[origin,tip],1.6,sunBark)
    tuft(branch,tip,46,16,29,mint)
    for(let i=0;i<3;i++){
      const leaf=tip.clone().add(V(jitter(29),-4+jitter(5),jitter(17)))
      tuft(branch,leaf,19,8,13,teal)
    }
  }
  globe.dispose()
  return time=>{
    const gust=sin(time*1.67)+.37*sin(time*3.08)
    for(const [o,phase,amount] of wind){
      const wave=sin(2.5*time+.015*o.position.x+.005*o.position.z)
      o.rotation.z=amount*(gust+.64*wave+sin(phase+time*4.14))
      o.rotation.x=.62*amount*sin(phase+time*1.88)
    }
  }
}

export default function createHillside(){
  resetSeed()
  const focal=560,pitch=Math.atan(224/focal),eye=V(0,28,360)
  const scene=new T.Scene(),target=V(0,eye.y+171*Math.tan(pitch),eye.z-171)
  const camera=new T.PerspectiveCamera(360/Math.PI*Math.atan(408/focal),1456/816,3.5,7600)
  camera.position.copy(eye)
  camera.lookAt(target)
  scene.add(new T.Mesh(new T.SphereGeometry(4050,48,32),paint('#477eb5',{region:'light',spec:0,ink:false})))
  const root=group(scene)
  street(root)
  const left=retaining(root,-1)
  const right=retaining(root,1)
  const terminal=city(root)
  market(root)
  car(root)
  network(root,terminal,left,right)
  const update=planting(root,right)
  downhill(root)
  batchHardware(root)
  return {scene,camera,target,update,minCameraHeight:8,maxPolarAngle:Math.PI*.5+pitch+.07}
}
