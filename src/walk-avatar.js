import {Float32BufferAttribute,Group,MathUtils,Quaternion,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'
import {MannequinAvatar,mannequinCapsuleHeight} from './gasp/mannequin/avatar.ts'
import {IKPass} from './gasp/animation/ik.ts'
import {paint,ink,glazeColor} from './paint.js'
import {markDelayed} from './orbit-cards.js'
import {accessories} from './walk-springs.js'

const skin=new Set(['#ffdfba','#efab89','#f8c8a9','#fff3df','#d2c7c2','#dfac8e','#b7b8c3'])
const hair=new Set(['#201f2d','#484658','#ffe3a6','#fff3ba','#f7d28e','#495476'])
const shadows={
  '#ffdfba':'#eea482','#fff3df':'#e4c6b9','#ffe3a6':'#b38870',
  '#f8924d':'#bf5539','#fcfaf7':'#c7bdc7','#f3e7ce':'#c8ae91','#b7c6e5':'#716e82'
}

function pigment(name){
  if(name.startsWith('ink#'))return ink(name.slice(3))
  const region=skin.has(name)?'skin':hair.has(name)?'hair':'cloth'
  return paint(name,{region,shadow:shadows[name],spec:region==='hair'?.38:.13,seamInk:.56})
}

// At full closure the two eye layers meet along the arc authored in portrait.py.
// The iris sinks behind the skin only in the final part of the stroke.
function eyelids(root){
  const layers=[]
  for(const [name,travel] of [['LidUpper',-.022],['LidLower',.008],['Lash',-.020]]){
    const bone=root.getObjectByName(name)
    if(bone)layers.push({bone,travel,start:bone.position.clone()})
  }
  return time=>{
    if(!layers.length)return
    const t=time%12.4
    const phase=t-(t<6.8?2.45:t<9.9?6.8:9.9)
    const blink=MathUtils.smoothstep(phase,0,.066)-MathUtils.smoothstep(phase,.115,.235)
    for(const {bone,travel,start} of layers){
      bone.position.copy(start)
      bone.position.y+=travel*blink
      if(bone.name!=='Lash')bone.position.z-=.008*MathUtils.smoothstep(blink,.68,1)
    }
  }
}

// Sample the low edge of each modeled shoe once, including the toe bend.
// The sandals and loafers have different soles from the source mannequin.
function shoeSoles(root){
  const soles={L:new Map(),R:new Map()}
  const point=new Vector3()
  root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return
    const positions=mesh.geometry.attributes.position
    for(let i=0;i<positions.count;i++){
      point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld)
      if(point.y>.02)continue
      const sole=point.x>0?soles.L:soles.R
      const key=Math.round(point.x*100)*100+Math.round(point.z*100)
      if((sole.get(key)?.height??Infinity)>point.y)sole.set(key,{mesh,i,height:point.y})
    }
  })
  return soles
}

// Each frame, transfer the mannequin's *posed* segment orientations. Its
// five spine bones, clavicles and twist joints have no 1:1 local equivalent.
// Computing in world space preserves the motion of all intervening joints.
function bindPose(actor,root,probe){
  actor.object.updateMatrixWorld(true)
  root.updateMatrixWorld(true)
  const links=new Map()
  function joint(name,source,end){
    const bone=root.getObjectByName(name)
    const rest=bone.getWorldQuaternion(new Quaternion())
    const src=actor.boneMatrix(source)
    if(!src)throw Error('Missing GASP joint '+source)
    const basis=new Quaternion()
    src.decompose(new Vector3(),basis,new Vector3())
    if(end){
      // The mannequin begins in a wide A-pose, the Blender arms are down.
      const along=new Vector3(0,1,0).applyQuaternion(rest)
      const toward=new Vector3().setFromMatrixPosition(actor.boneMatrix(end))
        .sub(new Vector3().setFromMatrixPosition(src)).normalize()
      rest.premultiply(new Quaternion().setFromUnitVectors(along,toward))
    }
    const link={bone,src,parent:links.get(bone.parent),world:new Quaternion(),
      position:new Vector3(),offset:basis.invert().multiply(rest)}
    links.set(bone,link)
    return link
  }
  const hips=joint('Hips','pelvis')
  joint('Spine','spine_02')
  joint('Chest','spine_05')
  joint('Neck','neck_01')
  joint('Head','head')
  const ik=new IKPass(root,{leftFoot:['ThighL','ShinL','FootL'],rightFoot:['ThighR','ShinR','FootR']})
  const scale=root.scale.x
  const hipDrop=hips.src.elements[13]/scale-hips.bone.position.y
  const soles=shoeSoles(root)
  const feet=[]
  for(const [side,s,goal] of [['L','_l',ik.goals.leftFoot],['R','_r',ik.goals.rightFoot]]){
    joint('Arm'+side,'upperarm'+s,'lowerarm'+s)
    joint('Forearm'+side,'lowerarm'+s,'hand'+s)
    joint('Hand'+side,'hand'+s,'middle_01'+s)
    joint('Thigh'+side,'thigh'+s,'calf'+s)
    joint('Shin'+side,'calf'+s,'foot'+s)
    const foot=joint('Foot'+side,'foot'+s)
    joint('Toe'+side,'ball'+s)
    goal.positionWeight=1
    const drop=foot.src.elements[13]-foot.bone.getWorldPosition(new Vector3()).y
    feet.push({foot,drop,goal,sole:Array.from(soles[side].values()),contact:'contact'+s})
  }
  const p=new Vector3(),size=new Vector3()
  const springs=accessories(root,links)
  // Sample motion at the physics rate. The renderer exposes whole poses
  // on the chosen drawing rhythm without adding jolts to the spring input.
  function step(dt,reset,loose=false){
    actor.object.updateMatrixWorld(true)
    for(const {bone,src,parent,world,offset,position} of links.values()){
      src.decompose(p,world,size)
      world.multiply(offset)
      if(parent){
        position.copy(bone.position).multiplyScalar(scale).applyQuaternion(parent.world).add(parent.position)
      }else{
        position.copy(p)
        // The standing offset matches shoe heights. A tumbling pelvis
        // follows its collision volume, whatever direction he's facing.
        if(!loose)position.y-=hipDrop*scale
      }
    }
    springs.step(dt,reset)
  }
  function draw(grounded){
    for(const {bone,parent,world} of links.values()){
      if(parent)bone.quaternion.copy(parent.world).invert().multiply(world)
      else bone.quaternion.copy(world)
    }
    hips.bone.position.subVectors(hips.position,root.position).divideScalar(scale)
    springs.draw()
    root.updateMatrixWorld(true)
    // Keep the authored leg swing when jumping or pulling over a ledge.
    if(actor.graph.montagePlaying||!grounded)return
    // Test each shoe independently. The two feet can be on different steps.
    for(const {foot,drop,goal,sole,contact} of feet){
      goal.position.setFromMatrixPosition(foot.src)
      goal.position.y-=drop
      p.copy(goal.position).y=root.position.y+.46
      const hit=probe.castDown(p,1)
      goal.positionWeight=hit?1:0
      if(!hit)continue
      const surface=p.y-hit.distance
      let low=Infinity
      for(const {mesh,i} of sole){
        mesh.getVertexPosition(i,p)
        low=Math.min(low,p.applyMatrix4(mesh.matrixWorld).y)
      }
      // IK keeps both the foot angle and toe curl. Raise the ankle just
      // enough to clear the ground and let planted shoes meet the sheet.
      const floor=foot.bone.matrixWorld.elements[13]-low+surface
      const plant=actor.graph.motionMatching.curve(contact)
      const gap=Math.max(0,goal.position.y-floor)
      goal.position.y=floor+gap-Math.min(.03,gap)*MathUtils.smoothstep(plant,.65,1)
    }
    ik.solve()
  }
  return {step,draw}
}

// The driving skeleton keeps moving at 60 Hz. Hold a copy of its pose for
// the same interval as the clothes, including when swapping while paused.
function mannequinView(source,color){
  const model=cloneRig(source),joints=[]
  model.visible=false
  model.traverse(node=>{
    if(node.isBone)joints.push([node,source.getObjectByName(node.name)])
    if(!node.isMesh)return
    node.material=paint(color,{region:'cloth',spec:.38})
    // Keep the shell and the darker rubber joints from GASP's vertex mask.
    const g=node.geometry
    if(!g.attributes.undertone&&g.attributes.color){
      const mask=g.attributes.color
      const joint=Float32Array.from({length:mask.count},(_,i)=>1-mask.getX(i))
      g.setAttribute('undertone',new Float32BufferAttribute(joint,1))
    }
    glazeColor(node,'#242634')
  })
  markDelayed(model,model.getObjectByName('pelvis'))
  function draw(){
    model.quaternion.copy(source.quaternion)
    for(const [to,from] of joints){
      to.position.copy(from.position)
      to.quaternion.copy(from.quaternion)
      to.scale.copy(from.scale)
    }
  }
  return {model,draw}
}

export async function loadWalker(url,pack,height,idle,probe){
  const [{scene:root},assets]=await Promise.all([new GLTFLoader().loadAsync(url),pack])
  root.scale.setScalar(height/mannequinCapsuleHeight)
  root.traverse(o=>{
    if(o.isMesh)o.material=pigment(o.material.name)
  })
  markDelayed(root,root.getObjectByName('Hips'))
  // The source armature stays outside the rendered scene. Both controllers
  // share one decoded database and keep independent searches and histories.
  const actor=new MannequinAvatar(new Group(),{height,radius:.275,color:'#ffffff'},assets)
  const mannequin=mannequinView(actor.object,idle==='neutral'?'#f6f2e8':'#e7a16e')
  const transfer=bindPose(actor,root,probe)
  const blink=eyelids(root)
  actor.overlays.setIdle(idle)
  actor.overlays.setBreathing(.5)
  const interval=idle==='neutral'?9:13
  const eye=new Vector3()
  const breaks=actor.overlays.idleBreakCount(false)
  let held=0,variation=0,time=0,grounded=true
  function advance(body,dt,partner,reset=false){
    time=reset?0:time+dt
    held=body.velocity.lengthSq()<.0025?held+dt:0
    const glance=idle==='neutral'?3.5:2.5
    actor.lookTarget=null
    if(partner&&held>glance&&held<glance+2.1){
      actor.lookTarget=eye.copy(partner.position).setY(partner.position.y+partner.height*.91)
    }else if(held>.6&&held<glance){
      // Look up from the pavement before glancing across at the other walker.
      actor.lookTarget=eye.copy(body.position).setY(body.position.y+height*.91+(idle==='neutral'?.68:.27))
      eye.x-=4*Math.sin(body.facing)
      eye.z-=4*Math.cos(body.facing)
    }
    actor.update(body,dt,probe)
    grounded=!body.falling
    transfer.step(dt,reset)
    if(held>interval&&breaks){
      actor.overlays.playIdleBreak(variation++%breaks,false)
      held=-4
    }
  }
  function draw(){
    // A planted shoe is stationary in world space. Holding just the
    // rotations would carry it along with the live physics capsule.
    root.position.copy(actor.object.position)
    mannequin.model.position.copy(actor.object.position)
    mannequin.draw()
    blink(time)
    transfer.draw(grounded)
  }
  function reset(body){
    actor.graph.clearMontage()
    actor.reset()
    held=1
    variation=0
    advance(body,1/60,null,true)
    draw()
  }
  // A physical pose on the live mannequin uses the exact same retargeting
  // and secondary animation, with no locomotion search or foot planting.
  function tumble(dt){
    time+=dt
    grounded=false
    transfer.step(dt,false,true)
  }
  return {root,mannequin:mannequin.model,driver:actor.object,advance,tumble,draw,reset}
}
