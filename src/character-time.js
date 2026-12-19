import { defaultInkRedraw, defaultRedraw, frameAt, timelineFps, washExposure, washTiming } from './wash-cycle.js'

export const defaultCharacterTiming={headFrames:2,handFrames:3,eyeFrames:2}
export const defaultPlayback={
  ...defaultCharacterTiming,globalSync:0,cardOrbit:true,rotationOnly:true,cardLock:false,animationRhythm:'threes',
  holdCamera:false,holdObjects:true,cameraReink:'fours',cameraRewash:0,washRedraw:defaultRedraw,inkRedraw:defaultInkRedraw,redrawOffset:6
}

// Each entry is the duration of one drawing. Repeating a pattern advances
// the pose by its actual duration, so changing rhythm never changes speed.
export const rhythms={twos:[2],threes:[3],fours:[4],stutter:[2,2,5,3]}
export function exposureAt(seconds,rhythm='threes'){
  const holds=rhythms[rhythm]
  const period=holds.reduce((sum,n)=>sum+n,0)
  const frame=frameAt(seconds)
  const repeat=Math.floor(frame/period)
  let start=repeat*period,index=repeat*holds.length
  for(const n of holds){
    if(frame<start+n)break
    start+=n
    index++
  }
  return {time:start/timelineFps,index}
}

// Orbit controls can emit several changes and return to the same view
// within a hold. Only a different sampled transform gets a new drawing.
function cameraChanged(a,b){
  return a.position.distanceToSquared(b.position)>1e-14 ||
    1-Math.abs(a.quaternion.dot(b.quaternion))>1e-14 ||
    !a.projectionMatrix.equals(b.projectionMatrix)
}

// A pose can change inside a held camera angle. Keep that angle available
// to the gaze and facial strokes as well as to the GPU's marked meshes.
// Each layer compares against its own last camera sample. Keep a short
// drag pending until every enabled layer has sampled the final view.
function sampleView(state,rhythm,seconds,camera,moved,force){
  if(!rhythm){
    state.pending=false
    state.index=null
    return false
  }
  const index=exposureAt(seconds,rhythm).index
  if(!force&&index===state.index){
    state.pending||=moved
    return false
  }
  const changed=state.index!=null&&(camera&&state.view?
    cameraChanged(camera,state.view):state.pending||moved)
  state.pending=false
  state.index=index
  if(camera){
    if(!state.view)state.view=camera.clone(false)
    else state.view.copy(camera,false)
  }
  return changed
}

// Keep the fractional remainder across display callbacks. Dropping it
// would turn 24 fps into 20 fps on a 60 Hz screen.
export function createFrameClock(){
  let previous,carry=0
  return {
    reset(){previous=undefined;carry=0},
    tick(now,globalSync){
      const elapsed=previous==null?0:Math.min((now-previous)/1000,.1)
      const first=previous==null
      previous=now
      if(!globalSync||first){carry=0;return elapsed}
      carry+=elapsed
      const frames=Math.floor(carry*globalSync+1e-8)
      if(!frames)return null
      const dt=frames/globalSync
      carry-=dt
      return dt
    }
  }
}

export function createPlayback(){
  let lastTime,inkId=0,washId=0
  const held={},inkView={},washView={}
  let line=0,sheet
  return {
    get pending(){return !!(held.pending||inkView.pending||washView.pending)},
    sample(seconds,settings,{force=false,moved=false,viewSeconds=seconds,camera}={}){
      if(settings.globalSync){
        // One drawing for every layer, including transforms and camera.
        const cel=Math.floor(seconds*settings.globalSync+1e-8)
        const time=cel/settings.globalSync
        const changed=force||lastTime!==time
        lastTime=time
        held.pending=inkView.pending=washView.pending=false
        return {time,poseChanged:changed,update:changed||moved,redraw:true,present:changed||moved,
          ink:cel%4096,wash:{cel,base:cel,motion:cel},view:camera,publishCamera:changed||moved}
      }
      const {cardOrbit,animationRhythm,holdCamera=false,cameraReink,cameraRewash,washRedraw,inkRedraw}=settings
      const pose=cardOrbit?exposureAt(seconds,animationRhythm):null
      const time=pose?.time??seconds
      const holdView=holdCamera||(cardOrbit&&settings.holdObjects)
      const stepped=sampleView(held,holdView&&animationRhythm,viewSeconds,camera,moved,force)
      const publishCamera=force||lastTime==null||(holdCamera?stepped:moved)
      const visible=holdCamera?held.view:camera
      const reink=sampleView(inkView,cameraReink,viewSeconds,visible,holdCamera?stepped:moved,force)
      const rewash=sampleView(washView,cameraRewash,viewSeconds,visible,holdCamera?stepped:moved,force)
      if(reink)inkId++
      if(rewash)washId++
      const redraw=!cardOrbit||force||lastTime==null||(holdView?stepped:reink||rewash)
      // A new camera drawing can fall between poses. Do not publish
      // a new simulated transform just because the view changed.
      const poseChanged=force||time!==lastTime
      const update=redraw||poseChanged||(!holdView&&moved)
      lastTime=time
      // Sample both timers on the 24 fps timeline, even between held poses.
      // Camera redraws add an exposure without restarting either timer.
      const nextLine=washExposure(seconds,inkRedraw,line)
      const nextSheet=washTiming(seconds,washRedraw,settings.repaintMotion,sheet,settings.motionFrames)
      const present=reink||rewash||update||publishCamera||line!==nextLine||sheet?.motion!==nextSheet.motion||sheet?.base!==nextSheet.base
      line=nextLine
      sheet=nextSheet
      const view=holdView?held.view:camera
      const offset=washId*251
      const ink=(inkId*251+line)%4096
      const wash={cel:sheet.cel,base:offset+sheet.base,motion:offset+sheet.motion}
      return {time,poseChanged,update,redraw,present,ink,wash,view,publishCamera}
    }
  }
}

// Advance every physics world at full rate. Publish rotations on the
// pose beat. Rotation-only mode publishes position and liquid between beats.
export function advancePhysics(rig,dt,drawing,settings,inspect=false){
  if(!rig?.physics)return false
  const rotation=drawing.poseChanged||inspect
  const rotationOnly=!settings.globalSync&&settings.cardOrbit&&settings.rotationOnly
  const continuous=rotation||rotationOnly
  const active=rig.active!==false
  // The solvers cap each submission at 100 ms. At low display rates,
  // simulate the full interval and publish only the final pose.
  if(active&&settings.globalSync){
    while(dt>.1){
      rig.physics.step(.1,false,false,false)
      dt-=.1
    }
  }
  if(active||rotation)rig.physics.step(active?dt:0,rotation,continuous,continuous)
  if(continuous)rig.drawFluids?.()
  return inspect||active&&(rotationOnly||!!(rig.drawFluids&&continuous))
}

// Absolute exposure boundaries give the same drawing on a seek or a dropped
// display frame. An unbound rig or a zero hold samples continuous motion.
export function characterTime(seconds,settings){
  if(settings?.globalSync)return {body:seconds,hand:seconds,eyes:seconds}
  if(settings?.cardOrbit){
    const {time}=exposureAt(seconds,settings.animationRhythm)
    return {body:time,hand:time,eyes:time}
  }
  const {headFrames,handFrames,eyeFrames}=settings??{}
  const frame=frameAt(seconds)
  const held=(n,offset=0)=>n?(Math.floor((frame-offset)/n)*n+offset)/timelineFps:seconds
  // When both are on twos, use odd drawings for the hand so it follows
  // the head by one frame, including across the loop seam.
  const stagger=headFrames===2&&handFrames===2
  return {body:held(headFrames),hand:held(handFrames,stagger?1:0),eyes:held(eyeFrames)}
}
