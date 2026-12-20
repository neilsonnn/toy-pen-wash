// Reuse the existing depth texture during camera moves and ink redraws.
// Compare the inputs to lightMesh in draw order, before camera projection.
export function createShadowCache(fromLight){
  const previous=[]
  return function needsShadow(objects,warp,scale,force){
    // Moving cut planes, following lights and skeletons have additional
    // transforms. Keep rendering those shadows on every exposure.
    if(force||objects.some(o=>o.isSkinnedMesh)){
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
    for(const o of objects){
      if(o.material.userData.region==='light')continue
      const g=o.geometry
      check(g.id)
      check(g.drawRange.count)
      check(g.attributes.position.version)
      check(o.morphTargetInfluences?.[0]??0)
      for(const value of o.matrixWorld.elements)check(value)
    }
    // Losing the last caster still requires clearing its old silhouette.
    if(previous.length!==index){
      previous.length=index
      changed=true
    }
    return changed
  }
}
