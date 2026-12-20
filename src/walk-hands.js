import {Matrix4,Quaternion,Vector3} from 'three'

const up=new Vector3(0,1,0)
const v=()=>new Vector3()
const q=()=>new Quaternion()
const basis=new Matrix4(),across=v(),depth=v()
const parent=q(),inverse=q(),swing=q(),current=v(),desired=v(),joint=v()

// Define palm rotation from the direction of the fingers and the face of
// the palm. The Blender and GASP hands have different local bone axes.
function palmFrame(fingers,normal,out){
  depth.crossVectors(normal,fingers).normalize()
  across.crossVectors(fingers,depth)
  return out.setFromRotationMatrix(basis.makeBasis(across,fingers,depth))
}

function aim(bone,end,point){
  bone.getWorldPosition(joint)
  end.getWorldPosition(current).sub(joint).normalize()
  desired.subVectors(point,joint).normalize()
  swing.setFromUnitVectors(current,desired)
  turn(bone,swing)
}

function turn(bone,rotation){
  bone.parent.getWorldQuaternion(parent)
  bone.quaternion.premultiply(inverse.copy(parent).invert().multiply(rotation).multiply(parent))
  bone.updateMatrixWorld(true)
}

function arm(root,left,source){
  const sign=left?1:-1
  const bone=(a,b)=>root.getObjectByName(source?b+(left?'_l':'_r'):a+(left?'L':'R'))
  const upper=bone('Arm','upperarm'),lower=bone('Forearm','lowerarm'),hand=bone('Hand','hand')
  const shoulder=upper.getWorldPosition(v()),elbow=lower.getWorldPosition(v()),wrist=hand.getWorldPosition(v())
  let lengthA,lengthB
  const fingers=source?bone('','middle_01').getWorldPosition(v()).sub(wrist):new Vector3(-.007*sign,-.08,.012)
  const thumb=source?bone('','index_01').getWorldPosition(v()).sub(bone('','pinky_01').getWorldPosition(v())):v().set(0,0,1)
  const grip=source?fingers.length()*.86:.08*root.scale.x
  const normal=thumb.cross(fingers.normalize()).multiplyScalar(-sign).normalize()
  const rest=palmFrame(fingers,normal,q()).invert().multiply(hand.getWorldQuaternion(q()))
  const direction=v(),alongPalm=v(),bend=v(),orientation=q()
  function measure(){
    upper.getWorldPosition(shoulder)
    lower.getWorldPosition(elbow)
    hand.getWorldPosition(wrist)
    lengthA=shoulder.distanceTo(elbow)
    lengthB=elbow.distanceTo(wrist)
  }
  const baseUpper=q(),baseLower=q(),baseHand=q()
  function solve(point,face,forward,weight){
    baseUpper.copy(upper.quaternion)
    baseLower.copy(lower.quaternion)
    baseHand.copy(hand.quaternion)
    // Meet palm to palm, leaving space between wrist centres. Each elbow
    // folds down and back on its own side of the span.
    alongPalm.subVectors(point,shoulder).normalize()
    wrist.copy(point).addScaledVector(face,-.014).addScaledVector(alongPalm,-grip)
    direction.subVectors(wrist,shoulder)
    const length=Math.min(lengthA+lengthB-.0001,Math.max(.001,direction.length()))
    direction.normalize()
    const along=(lengthA*lengthA-lengthB*lengthB+length*length)/(2*length)
    const height=Math.sqrt(Math.max(0,lengthA*lengthA-along*along))
    bend.copy(forward).multiplyScalar(-.75).addScaledVector(up,-.67).projectOnPlane(direction).normalize()
    elbow.copy(shoulder).addScaledVector(direction,along).addScaledVector(bend,height)
    aim(upper,lower,elbow)
    aim(lower,hand,wrist)
    palmFrame(alongPalm,face,orientation).multiply(rest)
    hand.quaternion.copy(lower.getWorldQuaternion(parent).invert()).multiply(orientation)
    if(weight<1){
      upper.quaternion.slerp(baseUpper,1-weight)
      lower.quaternion.slerp(baseLower,1-weight)
      hand.quaternion.slerp(baseHand,1-weight)
      upper.updateMatrixWorld(true)
    }else hand.updateMatrixWorld(true)
  }
  return {left,upper,shoulder,measure,solve,
    get reach(){return (lengthA+lengthB)*.995+grip},
    get folded(){return Math.abs(lengthA-lengthB)+grip+.012}
  }
}

function arms(root,source){
  const left=arm(root,true,source),right=arm(root,false,source)
  const spine=root.getObjectByName(source?'spine_01':'Spine')
  const forward=v(),axis=v(),center=v(),bend=v()
  let choice
  function measure(){
    left.measure()
    right.measure()
    center.lerpVectors(left.shoulder,right.shoulder,.5)
    axis.subVectors(left.shoulder,right.shoulder).normalize()
    forward.crossVectors(axis,up).normalize()
  }
  function near(other,fixed){
    const side=axis.dot(desired.subVectors(other.center,center))
    // Avoid alternating arms on every shoulder swing when he trails behind.
    if(fixed!=null)choice=fixed?left:right
    else if(!choice||Math.abs(side)>.16)choice=side>0?left:right
    return choice
  }
  function lean(active,outward,amount){
    // A final reach on a ledge comes from the waist. The planted feet and
    // the lengths of both arms stay fixed.
    spine.getWorldPosition(joint)
    bend.subVectors(active.shoulder,joint).cross(outward)
    const lever=bend.length()
    if(lever<.01)return
    const angle=Math.max(-.32,Math.min(.32,amount/lever))
    turn(spine,swing.setFromAxisAngle(bend.normalize(),angle))
    measure()
  }
  return {forward,center,measure,near,lean,reset(){choice=null}}
}

// A loose grip hangs below the shoulders. As the pair separate, the same
// shared point rises until both arms pull taut.
export function makeHandhold(a,b,source=false){
  const first=arms(a,source),second=arms(b,source)
  const span=v(),point=v(),normal=v(),sag=v()
  let l,r,strength=0
  function draw(pin,elapsed=0,holding=true){
    first.measure()
    second.measure()
    const lead=first.near(second,pin?.leadLeft),trail=second.near(first,pin?.trailLeft)
    const gap=lead.shoulder.distanceTo(trail.shoulder)
    const reachable=holding&&gap>.01&&gap<=lead.reach+trail.reach+.52
    // Release into the animated pose before reaching with the opposite
    // hands. A ragdoll pin is a physical constraint and must stay locked.
    if(pin||!l){
      l=lead
      r=trail
      strength=pin||reachable?1:0
    }else if(!reachable||lead!==l||trail!==r){
      strength=Math.max(0,strength-elapsed/.25)
    }else strength=Math.min(1,strength+elapsed/.32)
    if(!strength){l=lead;r=trail;return}
    const weight=strength*strength*(3-2*strength)
    span.subVectors(r.shoulder,l.shoulder)
    const length=l.reach+r.reach
    let distance=span.length()
    if(distance<.001){span.set(1,0,0);distance=.001}
    span.normalize()
    if(!pin&&distance>length){
      const reach=(distance-length)*.55*weight
      first.lean(l,span,reach)
      second.lean(r,span,-reach)
      distance=span.subVectors(r.shoulder,l.shoulder).length()
      span.normalize()
    }
    if(pin){
      pin.leadLeft=l.left
      pin.trailLeft=r.left
      // Solver tolerance and the two rigs' different shoulder widths can
      // leave a small gap at full extension. Carry the loose body with its
      // pinned arm instead of scaling either arm or releasing the grip.
      if(distance>length){
        b.position.addScaledVector(span,length-distance)
        b.updateMatrixWorld(true)
        r.upper.getWorldPosition(r.shoulder)
        distance=length
      }
    }
    normal.crossVectors(span,up)
    if(normal.lengthSq()<.01)normal.copy(first.forward).projectOnPlane(span)
    normal.normalize()
    sag.crossVectors(span,normal).normalize()
    const slack=Math.sqrt(Math.max(0,1-(distance/length)**2))
    const extension=Math.min(1,Math.max(0,(distance/length-.45)*3))
    if(pin?.target){
      // Project the joint into the intersection of both arms' reach.
      point.subVectors(pin.target,l.shoulder)
      // Also intersect each folded limit with the opposite arm's reach.
      // Otherwise a wrist near a shoulder can push the other past full span.
      const lo=Math.max(distance-r.reach,(distance**2+l.folded**2-r.reach**2)/(2*distance))
      const hi=Math.min(l.reach,(distance**2+l.reach**2-r.folded**2)/(2*distance))
      const along=Math.max(lo,Math.min(hi,point.dot(span)))
      const a2=along**2,b2=(distance-along)**2
      const radius2=Math.min(l.reach**2-a2,r.reach**2-b2)
      // A palm can't fold all the way back into its own shoulder.
      const min2=Math.max(0,l.folded**2-a2,r.folded**2-b2)
      point.projectOnPlane(span)
      if(point.lengthSq()<1e-8)point.copy(sag).multiplyScalar(.001)
      point.clampLength(Math.sqrt(min2),Math.sqrt(Math.max(0,radius2)))
      normal.crossVectors(span,point)
      if(normal.lengthSq()<1e-12)normal.crossVectors(span,sag)
      normal.normalize().negate()
      point.addScaledVector(span,along).add(l.shoulder)
    }else{
      point.lerpVectors(l.shoulder,r.shoulder,l.reach/length)
        .addScaledVector(sag,(.9+.08*extension)*Math.min(l.reach,r.reach)*slack)
    }
    l.solve(point,normal,first.forward,weight)
    r.solve(point,normal.negate(),second.forward,weight)
    return point
  }
  return {draw,
    get joinedArm(){return strength===1?l.upper:null},
    reset(){l=r=null;strength=0;first.reset();second.reset()}
  }
}
