import { defaultInkRedraw, defaultRedraw, frameAt, timelineFps, washExposure, washTiming } from './wash-cycle.js'

export const defaultCharacterTiming={headFrames:2,handFrames:3,eyeFrames:2}
export const defaultPlayback={
  ...defaultCharacterTiming,animationRhythm:'threes',rotationOnly:true,orbitHold:'objects',
  repaintAll:0,cameraReink:'fours',cameraRewash:0,washRedraw:defaultRedraw,inkRedraw:defaultInkRedraw,
  repaintMotion:false,redrawOffset:6,registration:.54,inkVariation:1
}

// Each entry is the duration of one drawing. Repeating a pattern advances
// the pose by its actual duration, so changing rhythm never changes speed.
export const rhythms={ones:[1],twos:[2],threes:[3],fours:[4],stutter:[2,2,5,3]}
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
  // VSync samples every displayed view, even between 24 fps timeline
  // frames. A stationary camera still keeps its last ink and wash.
  const index=rhythm==='vsync'?'vsync':exposureAt(seconds,rhythm).index
  if(!force&&index!=='vsync'&&index===state.index){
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

export function createPlayback(){
  let lastTime,inkId=0,washId=0
  const held={},inkView={},washView={}
  let line=0,sheet,paintCel,paintTime
  return {
    get pending(){return !!(held.pending||inkView.pending||washView.pending)},
    sample(seconds,settings,{force=false,moved=false,viewSeconds=seconds,camera}={}){
      const {animationRhythm,orbitHold,cameraReink,cameraRewash,washRedraw,inkRedraw}=settings
      const pose=animationRhythm?exposureAt(seconds,animationRhythm):null
      const time=pose?.time??seconds
      const holdView=!!(animationRhythm&&orbitHold)
      const holdCamera=holdView&&orbitHold==='camera'
      const stepped=sampleView(held,holdView&&animationRhythm,viewSeconds,camera,moved,force)
      const publishCamera=force||lastTime==null||(holdCamera?stepped:moved)
      const visible=holdCamera?held.view:camera
      const reink=sampleView(inkView,cameraReink,viewSeconds,visible,holdCamera?stepped:moved,force)
      const rewash=sampleView(washView,cameraRewash,viewSeconds,visible,holdCamera?stepped:moved,force)
      if(reink)inkId++
      if(rewash)washId++
      const redraw=!animationRhythm||force||lastTime==null||(holdView?stepped:reink||rewash)
      // A new camera drawing can fall between poses. Do not publish
      // a new simulated transform just because the view changed.
      const poseChanged=force||time!==lastTime
      const update=redraw||poseChanged||(!holdView&&moved)
      lastTime=time
      const view=holdView?held.view:camera
      // Only change pigment and ink seeds. The renderer uses redraw to
      // capture a held camera, so a new wash must never set that flag.
      if(settings.repaintAll){
        const cel=settings.repaintAll==='vsync'
          ? (paintCel??0)+Number(seconds!==paintTime)
          : Math.floor(seconds*settings.repaintAll+1e-8)
        const present=update||publishCamera||cel!==paintCel
        paintTime=seconds
        paintCel=cel
        return {time,poseChanged,update,redraw,present,ink:cel%4096,
          wash:{cel,base:cel,motion:cel},view,publishCamera}
      }
      paintCel=paintTime=undefined
      // Sample both timers on the 24 fps timeline, even between held poses.
      // Camera redraws add an exposure without restarting either timer.
      const nextLine=washExposure(seconds,inkRedraw,line)
      const nextSheet=washTiming(seconds,washRedraw,settings.repaintMotion,sheet,settings.motionFrames)
      const present=reink||rewash||update||publishCamera||line!==nextLine||sheet?.motion!==nextSheet.motion||sheet?.base!==nextSheet.base
      line=nextLine
      sheet=nextSheet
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
  const rotationOnly=!!settings.animationRhythm&&settings.rotationOnly
  const continuous=rotation||rotationOnly
  const active=rig.active!==false
  if(active||rotation)rig.physics.step(active?dt:0,rotation,continuous,continuous)
  if(continuous)rig.drawFluids?.()
  return inspect||active&&(rotationOnly||!!(rig.drawFluids&&continuous))
}

// The pen has its own clock. A new pen drawing can reuse the last full-size
// surface buffers when neither the view, the pose nor the paint changed.
export function createPaintSchedule(){
  let previous,settled=false
  return function schedule(drawing,asleep,force){
    const samePose=!drawing.update||(settled&&asleep)
    const reuse=!force&&samePose&&!drawing.publishCamera&&!drawing.redraw&&
      drawing.wash.base===previous?.wash.base&&drawing.wash.motion===previous?.wash.motion
    // A body can fall asleep between pose beats. Publish its last rotation
    // once before treating subsequent pose ticks as duplicates.
    settled=asleep&&(drawing.poseChanged||settled)
    const duplicate=reuse&&drawing.ink===previous.ink
    previous=drawing
    return duplicate?'hold':reuse?'ink':'all'
  }
}

// Absolute exposure boundaries give the same drawing on a seek or a dropped
// display frame. An unbound rig or a zero hold samples continuous motion.
export function characterTime(seconds,settings){
  if(settings?.animationRhythm){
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
