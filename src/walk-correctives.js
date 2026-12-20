import {MathUtils, Quaternion, Vector3} from 'three'

// Let each loose hem give way to the passing shin. Measure in the
// opposite shin's rest frame so neither planted foot has to move.
function bindCuffs(root){
  const cuffs=['L','R'].map(side=>{
    const bone=root.getObjectByName('Cuff'+side)
    const shin=bone.parent
    const rest=bone.position.clone()
    const axis=new Vector3(0,1,0).applyQuaternion(bone.quaternion)
    return {bone,shin,rest,axis,sign:side==='L'?1:-1}
  })
  const tip=new Vector3(),gap=new Vector3(),axis=new Vector3(),inverse=new Quaternion()
  return ()=>{
    let closest=.17
    for(let i=0;i<2;i++){
      const {rest,shin}=cuffs[i],other=cuffs[1-i]
      // Project the cuff onto the other lower leg, up to mid-calf.
      tip.copy(rest).applyMatrix4(shin.matrixWorld)
      other.shin.worldToLocal(tip).sub(other.rest)
      tip.addScaledVector(other.axis,-MathUtils.clamp(tip.dot(other.axis),0,.174))
      const distance=tip.length()
      if(distance>=closest)continue
      closest=distance
      gap.copy(tip).applyQuaternion(other.shin.getWorldQuaternion(inverse))
      if(i===1)gap.negate()
    }
    gap.setLength(.49*(.17-closest))
    for(const {bone,shin,rest,sign} of cuffs){
      axis.copy(gap).applyQuaternion(shin.getWorldQuaternion(inverse).invert())
      bone.position.copy(rest).addScaledVector(axis,sign)
      bone.updateMatrixWorld(true)
    }
  }
}

// Bind-local rotation helpers preserve the silhouette of bent joints.
// The matching Blender constraints have the same rest axes as their
// drivers. Evaluate last, after foot planting and the shared hand target.
export function bindCorrectives(root){
  const pairs=[],folds=[]
  const settleCuffs=bindCuffs(root)
  for(const side of ['L','R']){
    for(const [helper,driver] of [['Deltoid','Arm'],['Elbow','Forearm'],['Wrist','Hand'],['HipFold','Thigh'],['Knee','Shin']]){
      const bone=root.getObjectByName(helper+side)
      if(!bone)continue
      const target=root.getObjectByName(driver+side)
      const bind=bone.quaternion.clone()
      pairs.push({bone,target,bind})
      if(helper==='Knee'){
        for(const [name,travel] of [['Hamstring',.036],['Calf',.024]]){
          const panel=root.getObjectByName(name+side)
          const direction=new Vector3(0,0,travel).applyQuaternion(panel.parent.getWorldQuaternion(new Quaternion()).invert())
          folds.push({panel,rest:panel.position.clone(),direction,target,bind})
        }
      }
    }
  }
  return ()=>{
    settleCuffs()
    for(const {panel,rest,direction,target,bind} of folds){
      const compression=MathUtils.smoothstep(bind.angleTo(target.quaternion),1.76,2.41)
      panel.position.copy(rest).addScaledVector(direction,compression)
      panel.updateMatrixWorld(true)
    }
    for(const {bone,target,bind} of pairs){
      bone.quaternion.copy(bind).slerp(target.quaternion,.5)
      bone.updateMatrixWorld(true)
    }
  }
}

// Clear the trouser leg during a swing or hand switch.
// Work in the thigh's bind space so turning and lifting the leg moves
// its envelope too. A joined hand stays pinned to its partner.
export function bindHandClearance(root){
  const arms=[]
  root.updateMatrixWorld(true)
  for(const side of ['L','R']){
    const s=side==='L'?1:-1
    const hand=root.getObjectByName('Hand'+side)
    const thigh=root.getObjectByName('Thigh'+side)
    // The thumb can turn inward against the pocket as the grip releases.
    const fingers=hand.worldToLocal(new Vector3(s*.153,.695,.048))
    const thumb=hand.worldToLocal(new Vector3(s*.16,.727,.095))
    const probes=[[fingers,.129,.162],[thumb,.103,.137]]
    arms.push({s,hand,thigh,probes,bind:thigh.matrixWorld.clone(),inverse:thigh.getWorldQuaternion(new Quaternion()).invert()})
  }
  const point=new Vector3(),pivot=new Vector3(),aim=new Vector3(),turn=new Quaternion()
  return joinedArm=>{
    for(const {s,hand,thigh,probes,bind,inverse} of arms){
      if(hand.parent.parent===joinedArm)continue
      const arm=hand.parent
      pivot.copy(arm.position)
      for(const [tip,width,depth] of probes){
        aim.copy(tip).applyMatrix4(hand.matrixWorld)
        thigh.worldToLocal(point.copy(aim)).applyMatrix4(bind)
        const x=point.x-s*.1,z=point.z-.006
        const r=Math.hypot(x/width,z/depth)
        if(r>=1||r<.001)continue
        const near=MathUtils.smoothstep(point.y,.4,.5)*(1-MathUtils.smoothstep(point.y,.75,.86))
        if(!near)continue
        arm.parent.worldToLocal(aim).sub(pivot)
        // In a deep landing the rising knee meets the fingers lower on
        // the thigh. Allow more clearance there than at the resting hip.
        const limit=.044+.032*(1-MathUtils.smoothstep(point.y,.61,.69))
        point.set(x,0,z).multiplyScalar(near*(1/r-1)).clampLength(0,limit)
        point.applyQuaternion(thigh.getWorldQuaternion(turn).multiply(inverse))
        point.applyQuaternion(arm.parent.getWorldQuaternion(turn).invert()).add(aim)
        arm.quaternion.premultiply(turn.setFromUnitVectors(aim.normalize(),point.normalize()))
        arm.updateMatrixWorld(true)
      }
    }
  }
}
