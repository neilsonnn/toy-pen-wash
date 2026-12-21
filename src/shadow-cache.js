// Reuse the existing depth texture during camera moves and ink redraws.
// Compare the inputs to lightMesh in draw order, before camera projection.
export function createShadowCache(fromLight,clipProfile,skinData){
  const previous=[]
  const uncut=[0,0,0,0]
  return function needsShadow(objects,{warp,scale,skinScale,worldCut,authored,force}){
    // Object-attached cuts and following lights have moving reference frames.
    if(force){
      previous.length=0
      return true
    }
    let index=0,changed=false
    function check(value){
      if(previous[index]!==value){
        previous[index]=value
        changed=true
      }
      index++
    }
    for(const value of fromLight)check(value)
    check(warp)
    check(scale)
    check(skinScale)
    check(!!worldCut)
    if(worldCut){
      for(const value of worldCut.elements)check(value)
      for(const value of clipProfile)check(value)
      check(authored)
    }
    let lastPose
    for(const o of objects){
      if(o.material.userData.region==='light')continue
      const g=o.geometry
      check(g.id)
      check(g.drawRange.count)
      check(g.attributes.position.version)
      check(o.morphTargetInfluences?.[0]??0)
      for(const value of o.matrixWorld.elements)check(value)
      if(worldCut)for(const value of o.userData.restCut??uncut)check(value)
      // One character shares a joint palette across its many painted parts.
      // Compare the actual GPU matrices once, including bind corrections.
      check(!!o.isSkinnedMesh)
      if(o.isSkinnedMesh){
        const pose=skinData(o)
        check(pose===lastPose?0:pose.length)
        if(pose!==lastPose)for(const value of pose)check(value)
        lastPose=pose
      }
    }
    // Losing the last caster still requires clearing its old silhouette.
    if(previous.length!==index){
      previous.length=index
      changed=true
    }
    return changed
  }
}
