// Zoom the lens from the current viewpoint. OrbitControls normally moves
// a perspective camera through the scene and pans during two-finger zoom.
export function installLensZoom(art,orbit,endGrab){
  const controller=new AbortController()
  const capture={capture:true,signal:controller.signal}
  const fingers=new Map()
  orbit.touches.TWO=null
  function zoom(factor){
    const camera=orbit.object
    const next=Math.min(orbit.maxZoom,Math.max(orbit.minZoom,camera.zoom*factor))
    if(next===camera.zoom)return
    camera.zoom=next
    camera.updateProjectionMatrix()
    orbit.dispatchEvent({type:'change'})
  }
  function span(){
    const [a,b]=fingers.values()
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  }
  art.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return
    fingers.set(e.pointerId,e)
    if(fingers.size!==2)return
    if(endGrab()){
      // The first finger was intercepted by the grab, so keep both
      // pointers out of the orbit gesture until the pinch finishes.
      for(const id of fingers.keys())art.setPointerCapture(id)
      e.stopImmediatePropagation()
    }
    orbit.dispatchEvent({type:'start'})
  },capture)
  art.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId))return
    const previous=fingers.size===2?span():0
    fingers.set(e.pointerId,e)
    if(previous>0&&orbit.enabled)zoom(span()/previous)
  },capture)
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    art.addEventListener(type,e=>fingers.delete(e.pointerId),capture)
  }
  // WebKit trackpads can report magnification as a gesture instead of
  // ctrl-wheel. Touchscreen pinches already have two tracked pointers.
  let magnification=0
  const gestureOptions={...capture,passive:false}
  art.addEventListener('gesturestart',e=>{
    if(!orbit.enabled||fingers.size)return
    e.preventDefault()
    magnification=e.scale||1
    orbit.dispatchEvent({type:'start'})
  },gestureOptions)
  art.addEventListener('gesturechange',e=>{
    if(!magnification||!orbit.enabled||fingers.size||!(e.scale>0))return
    e.preventDefault()
    zoom(e.scale/magnification)
    magnification=e.scale
  },gestureOptions)
  art.addEventListener('gestureend',()=>{magnification=0},capture)
  art.addEventListener('wheel',e=>{
    if(magnification&&e.ctrlKey){e.preventDefault();return}
    // Ordinary scrolling still changes depth while holding a solid.
    if(!orbit.enabled&&!e.ctrlKey)return
    e.preventDefault()
    e.stopImmediatePropagation()
    orbit.dispatchEvent({type:'start'})
    const unit=e.deltaMode===1?16:e.deltaMode===2?100:1
    zoom(Math.pow(.95,e.deltaY*unit*(e.ctrlKey?.1:.01)))
  },{...capture,passive:false})
  return ()=>controller.abort()
}
