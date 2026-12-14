import { markDelayed } from './orbit-cards.js'
import { characterTime } from './character-time.js'
import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { paint, ink, paintLayers, layerColors } from './paint.js'
import { figureBuilder, facing, point as V, world, orient } from './humanoid.js'
import { makeLookAt,eyelids } from './look-at.js'
import { settleHoops } from './dress-ear.js'
import { dressFace,updateEyes } from './dress-face.js'
import { dressHair,poseTail,coolerHair } from './dress-hair.js'
import { hairContact } from './dress-hair-contact.js'
import { dressLeg } from './dress-legs.js'
import { addArm,makeArm,placeHand,poseFingers,fitFingertips,bendElbow } from './dress-arms.js'
import { makeDress } from './dress-pattern.js'
import { pattern } from './dress-measures.js'
import { replaceFigures,sameMeasurements } from './figure-fit.js'

const sides=[-1,1], {sin,cos,PI}=Math
const pixels=816/77

// A second pass of burnt sienna behind the ear and down the arm that
// falls under the ponytail. Use the rig weights to carry it across the
// shoulder panels. Only the cooler, over-shoulder drawing takes this wash.
function complexion(mesh){
  const {skinIndex,skinWeight}=mesh.geometry.attributes
  const far=mesh.skeleton.bones.map(b=>/^(arm|elbow|bend|adductor|deltoid)-1$/.test(b.name))
  const {smoothstep}=T.MathUtils
  paintLayers(mesh.geometry,(x,y,z,i)=>{
    let arm=0
    for(let j=0;j<4;j++)if(far[skinIndex.getComponent(i,j)])arm+=skinWeight.getComponent(i,j)
    const returnLight=(.79+.11*cos(z*.91+.12*y))*arm*smoothstep(y,91,109)
    const nape=.67*smoothstep(y,142.9,146.35)*(1-smoothstep(y,148.95,151.4))
      *(1-smoothstep(z,-2.6,1.27))
    const blade=.23*(1-smoothstep(z,-6,-2.4))*smoothstep(y,104,118)*(1-smoothstep(y,132,143))
    const cheek=.21*smoothstep(z,4.7,7.05)*Math.exp(-(((Math.abs(x)-4.1)/1.96)**2+((y-152)/1.61)**2))
    const edge=Math.max(arm-.31,nape-.17,blade-.04,cheek-.06)
    return [returnLight+nape+blade+cheek,.14*blade,edge*4.3]
  })
}

export function dressCharacter(values={}){
  const m=pattern(values)
  const tools=figureBuilder('Rei')
  const {base,bone,patch}=tools
  const pelvis=bone('pelvis',base,0,91,0)
  const lumbar=bone('lumbar',pelvis,0,11,0)
  const spine=bone('spine',lumbar,0,16,0)
  const chest=bone('chest',spine,0,13,0)
  const neck=bone('neck',chest,0,10,0)
  const head=bone('head',neck,0,13.6,0)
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
    skin:paint('#ffcab2',{region:'skin',shadow:'#ed947d',highlight:'#fff5ed',spec:.113}),
    blush:paint('#ef907b',{glaze:true,region:'skin',shadow:'#db7565',highlight:'#ffc8aa',spec:.08}),
    silk:paint('#353135',{region:'cloth',shadow:'#201d25',highlight:'#797988',spec:.12}),
    piping:paint('#494453',{region:'cloth',shadow:'#262432',highlight:'#8c8092',spec:.18})
  }
  const {iris,shape,cranium}=dressFace({...atelier,face:m})
  dressHair({...atelier,shape},m)
  const shoulders=makeDress(atelier,m,cranium)
  for(const s of sides){
    makeArm(atelier,m,s,shoulders)
    dressLeg({...atelier,s,calf:m.calf})
  }
  const headCount=shoulders.finish()
  tools.finish()
  base.traverse(o=>{
    if(o.material===iris)o.name='iris'
    if(o.material===atelier.skin){
      o.userData.wash='skin'
      if(o.isSkinnedMesh){
        o.geometry.userData.headCount=headCount
        complexion(o)
      }
    }
    if(o.material===atelier.silk)o.userData.wash='silk'
  })
  return base
}

function pose(figure,back,m){
  const b={}
  figure.traverse(o=>{
    if(o.isBone)b[o.name]=o
    if(back && coolerHair.has(o.material))o.material=coolerHair.get(o.material)
    if(back && o.userData.wash==='skin'){
      o.material=paint('#f4c0ad',{region:'skin',shadow:o.parent===b.head?'#f6ad98':'#ec917d',highlight:'#fff5ed',spec:.1})
      if(o.isSkinnedMesh)layerColors(o,'#e98568',.84,'#985347',.62)
    }
    if(back && o.userData.wash==='silk'){
      o.material=paint('#363945',{region:'cloth',shadow:'#242631',highlight:'#737d92',spec:.14})
    }
    if(o.name==='iris' && back)o.material=paint('#719fbb',{region:'detail',shadow:'#425f7d',spec:.08})
  })
  figure.scale.setScalar(back?1.61:1)
  figure.position.z=back?-18:6

  b.head.scale.setScalar(12.05/pixels)
  b.tail.scale.set(1,back?.911:.77,1)
  b.pelvis.rotation.y=back?-2.17:0
  // Preserve segment length as the lower spine leans from the pelvis.
  const lean=back?.07:4.51
  b.lumbar.position.set(lean,Math.sqrt(121-lean*lean),0)
  b.lumbar.rotation.set(0,back?-.321:.605,back?-.101:-.531,'YXZ')
  const bend=back?.644:.589
  b.spine.rotation.z=bend
  b.chest.rotation.order='YXZ'
  const shift=back?-1.68:.025
  b.neck.position.set(shift,Math.sqrt(100-shift*shift),0)
  b.chest.rotation.y=back?.313:-.214
  b.chest.rotation.z=back?-.438:-.115
  for(const s of sides){
    poseFingers(b,s,!back && s===-1)
    b['knee'+s].rotation.x=s<0?.063:.017
    b['hip'+s].rotation.z=-s*.047
    b['hip'+s].rotation.x=s<0?-.088:.05
    orient(b['foot'+s],b.pelvis.getWorldQuaternion(new T.Quaternion()).multiply(facing(s*.12,0,0)))
  }
  const restHead=back?facing(-1.375,.179,.206):facing(-.53,.136,.433)
  const restNeck=back?facing(-1.915,.244,.025):facing(-.13,.066,.358)
  // The open hand falls below the crop but still has to clear the
  // skirt on a full turn. Allow for the difference in hip and shoulder
  // breadth over the forearm, including the inward turn of the thumb.
  const drape=.416+Math.atan((m.hips-m.shoulders-3.8)/42)
  b.chest.rotation.x=back?-.059:-.127
  orient(b.neck,restNeck)
  orient(b.head,restHead)
  // Locate the head pivot of each performance in the original orthographic frame.
  const frame=back?V(1002-728,408-176,0):V(390-728,408-176,0)
  const origin=world(b.head)
  frame.multiplyScalar(1/pixels)
  frame.z=origin.z
  figure.position.add(frame.sub(origin))
  const settleTail=hairContact(b.tail,b.chest)
  const lookAt=makeLookAt({neck:b.neck,head:b.head,restHead,restNeck,downLimit:.206,
    eyes:(yaw,pitch,open,tracking)=>updateEyes(figure,yaw,pitch,open,tracking)})
  return (t,gaze,target,hand,eyeTime)=>{
    const phase=t*(back?.91:1)
    const inhale=sin(phase*1.69)
    const armPhase=hand*(back?.91:1)
    const turn=sin(armPhase*.77)
    b.chest.rotation.x=.009*inhale+(back?-.059:-.127)
    b.spine.rotation.x=.005*inhale
    b.spine.rotation.z=bend+.003*sin(phase*1.09)
    lookAt({time:t,eyeTime,idle:!back&&gaze==='idle',direction:!back&&gaze==='camera'?target:null,
      open:gaze==='still'?1:eyelids(back?eyeTime*.91+1.39:eyeTime)})
    poseTail(b.tail,back,t,orient,facing)
    settleTail()
    settleHoops(b.head,t)
    for(const s of sides){
      b['clavicle'+s].rotation.z=s*(.009*inhale+(back?.039:-.026))
      if(!back && s===-1)placeHand(b,m)
      else {
        const arm=b['arm'+s]
        const upper=back?facing(-2.17,s>0?.084:-.189,s>0?.224:.037):
          facing(.31,.02+.013*sin(armPhase*1.4),-.017)
        const lower=back?facing(-2.17,(s>0?-.164:-.134)+.012*turn,s>0?drape:-.123):
          facing(.46,-.17+.01*turn,-.051)
        orient(arm,upper)
        orient(b['elbow'+s],lower)
        bendElbow(b,s,upper,lower)
        orient(b['wrist'+s],facing((back?-2.17:.22)+.96*s,-.014-.03*sin(armPhase*1.41),.14*s))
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
  function update(t,dt,settings,view=camera){
    const gaze=settings?.gaze??'idle'
    const {body,hand,eyes}=characterTime(t,settings)
    left(body,gaze,view.getWorldDirection(direction).negate(),hand,eyes)
    right(body,gaze,null,hand,eyes)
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
    for(const actor of [front,rear])markDelayed(actor,actor.getObjectByName('head'))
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
