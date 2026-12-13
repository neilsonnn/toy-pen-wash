import { MathUtils, Quaternion, Vector3 } from 'three'
import { facing,orient,world } from './humanoid.js'

const {clamp,smoothstep}=MathUtils
const glance=[
  // onset, hold duration, horizontal and vertical angles, head follow
  [2.64,1.19,.57,-.217,.59],
  [7.36,.78,-.347,.156,.42],
  [12.92,1.76,.726,-.086,.67],
  [18.47,1.14,.243,.264,.51]
]
const duration=24.2
function gesture(t,lag,attack,hold,release){
  return smoothstep(t,lag,lag+attack)*(1-smoothstep(t,hold+lag,hold+lag+release))
}

// The ocular saccade precedes the head. Express the residual aim in the
// moving head frame so the gaze stays on target during the follow-through.
// All timing is a function of the timeline, including reverse stepping.
export function attention(seconds){
  const t=seconds%duration
  for(const [start,hold,x,y,follow] of glance){
    const dt=t-start
    if(dt<0||dt>hold+1.14)continue
    const head=follow*gesture(dt,.093,.52,hold,.84)
    const aim=gesture(dt,0,.103,hold+.055,.28)
    return {yaw:x*aim,pitch:y*aim,headYaw:x*head,headPitch:y*head}
  }
  return {yaw:0,pitch:0,headYaw:0,headPitch:0}
}

export function eyelids(seconds){
  const t=seconds%duration
  let open=1
  for(const blink of [2.51,5.87,9.02,12.77,16.83,17.16,21.45]){
    open-=gesture(t-blink,0,.072,.091,.128)
  }
  return clamp(open,0,1)
}

// +Z is the model's local forward. Targets may be world-space points
// (e.g. a scene partner) or a direction for an orthographic camera.
export function makeLookAt({neck,head,restNeck,restHead,eyes,follow=1}){
  const inverse=restHead.clone().invert()
  const target=new Vector3(), neutral=new Quaternion()
  return function lookAt({time=0,point,direction,idle=false,open=1}={}){
    let {yaw,pitch,headYaw,headPitch}=attention(idle?time:0)
    if(point||direction){
      orient(neck,restNeck)
      if(direction)target.copy(direction)
      else target.copy(point).sub(world(head))
      target.applyQuaternion(inverse).normalize()
      yaw=clamp(Math.atan2(target.x,target.z),-.78,.78)
      pitch=clamp(-Math.asin(clamp(target.y,-1,1)),-.41,.41)
      const reach=1-smoothstep(target.z*-1,.18,.82)
      yaw*=reach
      pitch*=reach
      headYaw=yaw*.67
      headPitch=pitch*.63
    }
    // A supported chin has less reach. The eyes take the remaining aim.
    headYaw*=follow
    headPitch*=follow
    const delta=facing(headYaw,headPitch,-.104*headYaw)
    const nape=neutral.identity().slerp(delta,.19)
    orient(neck,restNeck.clone().multiply(nape))
    orient(head,restHead.clone().multiply(delta))
    target.set(0,0,1).applyQuaternion(facing(yaw,pitch)).applyQuaternion(delta.invert())
    const x=clamp(Math.atan2(target.x,target.z),-.38,.38)
    const y=clamp(-Math.asin(clamp(target.y,-1,1)),-.17,.17)
    eyes(x,y,open,!!(point||direction))
  }
}
