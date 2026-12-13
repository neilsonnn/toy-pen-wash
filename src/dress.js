import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { paint, ink } from './paint.js'
import { figureBuilder, facing, point as V, world, orient } from './humanoid.js'
import { makeLookAt,eyelids } from './look-at.js'
import { dressFace,updateEyes } from './dress-face.js'
import { dressHair,poseTail } from './dress-hair.js'
import { dressLeg } from './dress-legs.js'
import { addArm,makeArm,placeHand,poseFingers,fitFingertips } from './dress-arms.js'
import { makeDress } from './dress-pattern.js'
import { pattern } from './dress-measures.js'
import { replaceFigures,sameMeasurements } from './figure-fit.js'

const sides=[-1,1], {sin,cos,PI}=Math
const pixels=816/77

export function dressCharacter(values={}){
  const m=pattern(values)
  const tools=figureBuilder('Rei')
  const {base,bone,patch}=tools
  const pelvis=bone('pelvis',base,0,91,0)
  const lumbar=bone('lumbar',pelvis,0,11,0)
  const spine=bone('spine',lumbar,0,16,0)
  const chest=bone('chest',spine,0,13,0)
  const neck=bone('neck',chest,0,10,0)
  const head=bone('head',neck,0,11,0)
  const tail=bone('tail',head,1,6.52,-9.8)
  for(const s of sides){
    const thigh=bone('hip'+s,pelvis,s*7.2,-3,0)
    const shin=bone('knee'+s,thigh,0,-42,1)
    const foot=bone('foot'+s,shin,0,-41,-1)
    bone('toe'+s,foot,0,-2,11)
    addArm(tools,chest,m,s)
  }
  function loft(space,material,x,z,rows,n=24){
    patch(space,material,n,rows.length-1,(u,v)=>{
      const [y,w,d,dx=0,dz=0]=rows[Math.round(v*(rows.length-1))]
      return V(x+dx+w*sin(2*PI*u),y,z+dz+d*cos(2*PI*u))
    },true)
  }
  const atelier={
    ...tools,sides,head,tail,loft,
    line:ink('#211b26'),lightLine:ink('#63373a'),seam:ink('#17151e'),chalk:ink('#fff8f4'),
    skin:paint('#ffc6ac',{region:'skin',shadow:'#ed9077',highlight:'#fff5ed',spec:.113}),
    blush:paint('#ef907b',{glaze:true,region:'skin',shadow:'#db7565',highlight:'#ffc8aa',spec:.08}),
    silk:paint('#39343b',{region:'cloth',shadow:'#21212b',highlight:'#797988',spec:.12}),
    piping:paint('#494453',{region:'cloth',shadow:'#262432',highlight:'#8c8092',spec:.18})
  }
  const {iris,shape}=dressFace({...atelier,face:m})
  dressHair({...atelier,shape},m)
  makeDress(atelier,m)
  for(const s of sides){
    makeArm(atelier,m,s)
    dressLeg({...atelier,s,calf:m.calf})
  }
  tools.finish()
  base.traverse(o=>{
    if(o.material===iris)o.name='iris'
    if(o.material===atelier.skin)o.userData.wash='skin'
    if(o.material===atelier.silk)o.userData.wash='silk'
  })
  return base
}

function pose(figure,back,m){
  const b={}
  figure.traverse(o=>{
    if(o.isBone)b[o.name]=o
    if(back && o.userData.wash==='skin'){
      o.material=paint('#f2bca6',{region:'skin',shadow:o.parent===b.head?'#f4ab93':'#ee917a',highlight:'#fff5ed',spec:.1})
    }
    if(back && o.userData.wash==='silk'){
      o.material=paint('#363945',{region:'cloth',shadow:'#242631',highlight:'#737d92',spec:.14})
    }
    if(o.name==='iris' && back)o.material=paint('#77b4c8',{region:'detail',shadow:'#496c82',spec:.08})
  })
  figure.scale.setScalar(back?1.61:1)
  figure.position.z=back?-18:6
  b.head.position.y=back?13.74:12.994
  b.head.scale.setScalar(12.05/pixels)
  b.tail.scale.set(1,back?.871:.79,1)
  if(!back)b['wrist-1'].scale.setScalar(.958)
  b.pelvis.rotation.y=back?-2.17:0
  // Preserve segment length as the lower spine leans from the pelvis.
  const lean=back?.07:4.51
  b.lumbar.position.set(lean,Math.sqrt(121-lean*lean),0)
  b.lumbar.rotation.set(0,back?-.321:.605,back?-.101:-.531,'YXZ')
  const bend=back?.523:.589
  b.spine.rotation.z=bend
  b.chest.rotation.order='YXZ'
  b.neck.position.x=back?-1.42:.025
  b.chest.rotation.y=back?.237:-.214
  b.chest.rotation.z=back?-.31:-.115
  for(const s of sides){
    poseFingers(b,s,!back && s===-1)
    b['knee'+s].rotation.x=s<0?.063:.017
    b['hip'+s].rotation.z=-s*.047
    b['hip'+s].rotation.x=s<0?-.088:.05
    orient(b['foot'+s],b.pelvis.getWorldQuaternion(new T.Quaternion()).multiply(facing(s*.12,0,0)))
  }
  const restHead=back?facing(-1.375,.179,.188):facing(-.555,.113,.487)
  const restNeck=back?facing(-1.915,.192,-.03):facing(-.13,.066,.358)
  b.chest.rotation.x=back?-.059:-.127
  orient(b.neck,restNeck)
  orient(b.head,restHead)
  // Locate the head pivot of each performance in the original orthographic frame.
  const frame=back?V(1002-728,408-176,0):V(390-728,408-176,0)
  const origin=world(b.head)
  frame.multiplyScalar(1/pixels)
  frame.z=origin.z
  figure.position.add(frame.sub(origin))
  const lookAt=makeLookAt({neck:b.neck,head:b.head,restHead,restNeck,
    eyes:(yaw,pitch,open,tracking)=>updateEyes(figure,yaw,pitch,open,tracking)})
  return (t,gaze,target)=>{
    const phase=t*(back?.91:1)
    const inhale=sin(phase*1.69)
    const turn=sin(phase*.77)
    b.chest.rotation.x=.009*inhale+(back?-.059:-.127)
    b.spine.rotation.x=.005*inhale
    b.spine.rotation.z=bend+.003*sin(phase*1.09)
    lookAt({time:t,idle:!back&&gaze==='idle',direction:!back&&gaze==='camera'?target:null,
      open:gaze==='still'?1:eyelids(phase+(back?1.39:0))})
    poseTail(b.tail,back,t,orient,facing)
    for(const s of sides){
      b['clavicle'+s].rotation.z=s*(.009*inhale+(back?.039:-.026))
      if(!back && s===-1)placeHand(b,m)
      else {
        const arm=b['arm'+s]
        const upper=back?facing(-2.17,s>0?.069:-.267,s>0?.213:.005):
          facing(.31,.02+.013*sin(phase*1.4),-.033)
        const lower=back?facing(-2.17,(s>0?-.164:-.134)+.012*turn,s>0?.188:-.123):
          facing(.46,-.17+.01*turn,-.091)
        orient(arm,upper)
        orient(b['elbow'+s],lower)
        orient(b['bend'+s],upper.clone().slerp(lower,.5))
        orient(b['wrist'+s],facing((back?-2.17:.22)+.96*s,-.014-.03*sin(phase*1.41),.14*s))
      }
    }
  }
}

export function createDress(values={}){
  const scene=new T.Scene(),target=V()
  const camera=new T.OrthographicCamera(-77*8/9,77*8/9,38.5,-38.5,.1,900)
  camera.position.set(0,0,380)
  camera.lookAt(target)
  const direction=V()
  let measurements, left, right
  function update(t,dt,settings){
    const gaze=settings?.gaze??'idle'
    left(t,gaze,camera.getWorldDirection(direction).negate())
    right(t,gaze)
  }
  function refit(values,marks=[]){
    const m=pattern(values)
    if(sameMeasurements(measurements,m))return false
    const front=dressCharacter(m), rear=clone(front)
    // SkeletonUtils remaps each skinned batch. Keep one palette per pose.
    let rearRig
    rear.traverse(mesh=>{
      if(!mesh.isSkinnedMesh)return
      rearRig??=mesh.skeleton
      mesh.skeleton=rearRig
    })
    front.name='Rei · hand on hip'
    rear.name='Rei · over shoulder'
    replaceFigures(scene,[front,rear],marks)
    measurements=m
    left=pose(front,false,m)
    right=pose(rear,true,m)
    update(0)
    front.updateMatrixWorld(true)
    const silk=front.children.find(o=>o.userData.wash==='silk')
    fitFingertips(Object.fromEntries(silk.skeleton.bones.map(b=>[b.name,b])),silk)
    return true
  }
  refit(values)
  return {scene,camera,target,update,refit,get measurements(){return measurements}}
}
