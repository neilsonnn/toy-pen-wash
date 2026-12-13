import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Vector2 } from 'three'
import { studies,initial } from './studies.js'
import { makeRenderer } from './renderer.js'
import { timelineFps } from './wash-cycle.js'
import { makeViews } from './views.js'
import { makeStudio } from './studio.js'
import { viewLines } from './view-lines.js'
import { lift } from './reserve.js'
import GUI from 'three/addons/libs/lil-gui.module.min.js'
import { grabControls } from './box-controls.js'
import { makeBoxNotes } from './box-notes.js'
import './style.css'

const $=q=>document.querySelector(q)
const divider=$('#divider')
const referenceAspect=1456/816
const art=$('#art'), compare=$('#comparison'), original=$('#original')
let renderer,current,settings,scene,orbit,refresh,views,gui
let dirty=true,playing=true,lifting=false,portrait=false,failed=false
let grab,notes,step=0,time=0,previous=0,split=50

// Commands shared by lil-gui and keyboard shortcuts. Model, lens and paint
// values are bound directly to the active scene's settings in the GUI.
const ui={
  get scene(){return studies.indexOf(current)},
  set scene(i){switchStudy(i)},
  get playing(){return playing},
  set playing(active){playing=active;previous=0},
  get view(){return views.active},
  set view(i){frameView(i)},
  get portrait(){return portrait},
  set portrait(active){frameView(views.active,active)},
  get spin(){return orbit.autoRotate},
  set spin(active){orbit.autoRotate=active},
  get lifting(){return lifting},
  set lifting(active){
    if(active)settings.lineOnly=false
    setLifting(active)
    change()
  },
  get edge(){return !settings.vignette?0:settings.surfaces?2:1},
  set edge(mode){
    settings.vignette=mode?(settings.vignette||.28):0
    if(mode)settings.surfaces=mode===1?0:.89
    change()
  },
  get split(){return compare.hidden?0:split},
  set split(value){
    if(value===0){setCompare(false);return}
    moveDivider(value)
    if(compare.hidden)setCompare(true)
  },
  resetCamera,resetBodies,resetStudy,stepFrame
}

function fail(error) {
  if(failed)return
  failed=true
  console.error(error)
  const message=$('#loading')
  message.hidden=false
  message.setAttribute('role','alert')
  message.textContent=error.message||'WebGPU could not initialize.'
}

function change(){
  if(!settings)return
  if(settings.lineOnly || settings.marks.length>=32)setLifting(false)
  if(scene.refit && scene.refit(settings.shape,settings.marks)){
    scene.lines=viewLines(scene.scene,scene.camera,current.id)
  }
  renderer.apply(settings,current)
  notes?.refresh()
  refresh()
  dirty=true
}

function frameView(i,closeup=false){
  // Frame the asset in its native lens, then make room for the width
  // of the head or body in narrow portrait windows.
  if(i&&!views.list[i-1][2])project(true)
  views.set(i,closeup)
  portrait=views.solo&&closeup
  project()
  refresh?.()
  dirty=true
}
function resetCamera(){
  grab?.end()
  frameView(0)
}

function project(native=false){
  const {width,height}=art.getBoundingClientRect()
  if(!width||!height)return
  const aspect=width/height
  const {camera}=scene
  // Enlarge the sensor around the reference without dollying the camera.
  // A solo inspection uses its own head/body framing on narrow displays.
  const fit=Math.max(1,referenceAspect/aspect)
  const minWidth=views?.solo?(portrait?.75:.53):scene.lab?1.16:referenceAspect
  const scale=native?1:Math.max(1,minWidth/aspect)
  const span=current.span*scale
  if(camera.isOrthographicCamera){
    camera.left=-span*aspect/2
    camera.right=-camera.left
    camera.top=span/2
    camera.bottom=-camera.top
  }else{
    camera.fov=360/Math.PI*Math.atan(span/2)
    camera.aspect=aspect
    // The platform's shifted lens is specified in the original frame.
    if(current.shift){
      camera.view.offsetX=current.shift.offsetX*referenceAspect/(scale*aspect)
      camera.view.offsetY=current.shift.offsetY/scale
    }
  }
  camera.updateProjectionMatrix()
  if(native)return
  settings.penScale=1/scale
  compare.style.width=height*referenceAspect/fit+'px'
  compare.style.height=height/fit+'px'
  // Keep the lens's unit radius pinned to the original corners, including
  // when they fall well inside a phone or ultrawide display.
  settings.lensExtentSq=current.ref&&!views?.solo?
    fit*fit*(aspect*aspect+1)/(referenceAspect*referenceAspect+1):1
  dirty=true
}

function resize(){
  project()
  renderer.resize(art.clientWidth,art.clientHeight)
}

function switchStudy(i) {
  if(!renderer || i<0 || i>=studies.length || current===studies[i])return
  if(orbit){
    grab?.dispose()
    notes?.dispose()
    grab=notes=null
    setLifting(false)
    resetCamera()
    orbit.dispose()
    refresh=null
  }
  const previous=settings
  current=studies[i]
  if(!current.live){
    current.live=current.create()
    const {scene,camera,target}=current.live
    const range=camera.isOrthographicCamera?1:camera.position.distanceTo(target)
    current.homeDistance=range
    current.span=2/camera.projectionMatrix.elements[5]
    if(camera.view?.enabled)current.shift={...camera.view}
    if(camera.isOrthographicCamera)current.span=(camera.right-camera.left)/referenceAspect
    current.referencePlane={origin:target.clone(),height:current.span*range}
    current.live.lines=viewLines(scene,camera,current.id)
    current.settings=initial(current)
  }
  settings=current.settings
  if(previous){
    settings.strategy=previous.strategy
    settings.redraw=previous.redraw
    settings.linkPaper=previous.linkPaper
    if(previous.linkPaper){
      for(const k of ['vignette','surfaces','patchSize','torn','softness','keepInk','worldCut','slope','bottomCut','clipSpace','clipRoll','clipTilt','clipRough','clipModels','clipProfile'])settings[k]=previous[k]
    }
  }else{
    const edge=Number(new URLSearchParams(location.search).get('edge'))
    if(edge>0&&edge<=1)settings.vignette=edge
  }
  scene=current.live
  const box=!!scene.lab
  art.classList.toggle('boxStudy',box)
  if(box)compare.hidden=true
  portrait=false
  resize()
  art.setAttribute('aria-label',box?'Drag a solid to grab it. Scroll while holding for depth. Drag elsewhere to orbit.':'Drag to orbit the scene. Scroll to zoom. Double-click to reset.')
  if(!previous&&box&&new URLSearchParams(location.search).get('light')==='dark')settings.dark=true
  orbit=new OrbitControls(scene.camera,art)
  // OrbitControls installs an inline "auto" cursor. The drawing surface
  // owns its pointer, grab and paint-lifting states.
  art.style.removeProperty('cursor')
  orbit.target.copy(scene.target)
  orbit.rotateSpeed=.4
  orbit.minZoom=.35
  orbit.maxZoom=5
  orbit.minDistance=orbit.getDistance()*.18
  orbit.maxDistance=orbit.getDistance()*2.1
  orbit.minPolarAngle=.25
  orbit.maxPolarAngle=Math.PI-.25
  if(box){
    orbit.minAzimuthAngle=-.655
    orbit.maxAzimuthAngle=.655
    orbit.minPolarAngle=1.09
    orbit.maxPolarAngle=1.91
    orbit.minDistance=3.85
    orbit.maxDistance=11.2
    orbit.rotateSpeed=.23
    grab=grabControls(art,scene,settings,orbit,()=>!lifting&&compare.hidden)
    notes=makeBoxNotes(art,scene,settings,change)
    const start=scene
    scene.ready.then(()=>{if(scene===start)dirty=true},fail)
  }
  if(current.id==='platform'){
    orbit.minAzimuthAngle=-.28
    orbit.maxAzimuthAngle=.36
    orbit.minPolarAngle=1.41
    orbit.maxPolarAngle=1.76
    orbit.minDistance=3.25
    orbit.maxDistance=9.6
    orbit.rotateSpeed=.115
  }
  orbit.update()
  orbit.saveState()
  orbit.autoRotateSpeed=2.4
  views=makeViews(scene,current.id,orbit)
  if(current.id==='night')orbit.rotateSpeed=.23
  if(views.list.length)views.set(0)
  orbit.addEventListener('change',()=>{dirty=true})
  orbit.enabled=!lifting
  refresh=makeStudio(gui,settings,current,{scene,views,notes,ui,change})
  if(!compare.hidden)setCompare(true)
  document.title=current.title+' · Pen & Wash'
  if(location.hash!=='#'+current.id)history.replaceState(null,'','#'+current.id)
  change()
}

function setLifting(active){
  if(active){
    grab?.end()
    setCompare(false)
  }
  lifting=active
  if(orbit)orbit.enabled=!active
  art.classList.toggle('lifting',active)
  refresh?.()
}
function setCompare(show){
  if(show){
    if(!current.ref)return
    if(lifting)setLifting(false)
    if(!split)moveDivider(50)
    original.src=current.ref
    original.alt=current.title+' reference'
  }
  compare.hidden=!show
  refresh?.()
}
function resetStudy(){
  setLifting(false)
  setCompare(false)
  notes?.reset()
  resetBodies()
  const next=initial(current)
  // Preserve object identities bound to the lighting and fit controllers.
  for(const key of ['figure','environment','shape']){
    if(next[key])next[key]=Object.assign(settings[key],next[key])
  }
  Object.assign(settings,next)
  resetCamera()
  change()
}
function togglePlay(){
  ui.playing=!playing
  refresh()
}
function resetBodies(){
  grab?.end()
  scene?.lab?.physics?.reset()
  dirty=true
}
function stepFrame(delta){
  if(scene?.lab)step=delta>0?1/timelineFps:0
  if(playing)togglePlay()
  time=Math.max(0,Math.round(time*timelineFps)+delta)/timelineFps
  dirty=true
}
art.addEventListener('dblclick',()=>{if(!lifting)resetCamera()})
function moveDivider(value){
  split=Math.min(100,Math.max(0,value))
  compare.style.setProperty('--split',split+'%')
  divider.setAttribute('aria-valuenow',split)
}
// This narrow handle is a sibling of OrbitControls' event surface.
// The reference itself is transparent to mouse, touch and wheel events.
divider.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  divider.setPointerCapture(e.pointerId)
})
divider.addEventListener('pointermove',e=>{
  if(!divider.hasPointerCapture(e.pointerId))return
  const {left,width}=compare.getBoundingClientRect()
  moveDivider(Math.round((e.clientX-left)*100/width))
  refresh()
})
divider.addEventListener('lostpointercapture',()=>{if(!split)setCompare(false)})
divider.addEventListener('keydown',e=>{
  const step=e.shiftKey?10:1
  const value={ArrowLeft:split-step,ArrowRight:split+step,Home:0,End:100}[e.key]
  if(value==null)return
  e.stopPropagation()
  e.preventDefault()
  ui.split=Math.max(0,value)
  refresh()
})
art.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!lifting)return
  const {left,top,width,height}=art.getBoundingClientRect()
  const point=new Vector2(2*(e.clientX-left)/width-1,1-2*(e.clientY-top)/height)
  lift(scene,point,settings)
  change()
})

window.addEventListener('keydown',e=>{
  if(!scene||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='Escape'){
    if(scene.lab?.physics?.held)grab.end()
    else if(lifting)setLifting(false)
    else if(!compare.hidden)setCompare(false)
    else if(gui.domElement.style.display==='none')gui.show()
    else gui.close()
    return
  }
  if(e.target.matches('input,select,textarea'))return
  if(e.key===' '&&e.target.matches('button:focus-visible'))return
  const key=e.key.toLowerCase()
  const i=studies.indexOf(current)
  const toggle=()=>gui.show(gui.domElement.style.display==='none')
  const controls={
    ' ':togglePlay,'0':resetCamera,f:toggle,s:toggle,h:toggle,
    t:()=>{settings.topology=!settings.topology;change()},
    l:()=>{settings.lineOnly=!settings.lineOnly;change()},
    r:()=>{if(notes){settings.notes=!settings.notes;change()}else setCompare(compare.hidden)},
    arrowleft:()=>switchStudy((i+studies.length-1)%studies.length),arrowright:()=>switchStudy((i+1)%studies.length),
    b:()=>{if(notes)resetBodies()},d:()=>{if(notes){settings.dark=!settings.dark;change()}},
    g:()=>{settings.vignette=settings.vignette?0:.28;change()},
    v:()=>frameView((views.active+1)%(views.list.length+1)),
    o:()=>{if(views.list.length){ui.spin=!ui.spin;refresh()}},
    ',':()=>stepFrame(-1),'.':()=>stepFrame(1),
    '[':()=>orbit.rotateLeft(Math.PI/12), ']':()=>orbit.rotateLeft(-Math.PI/12),
  }
  if(controls[key]){e.preventDefault();controls[key]()}
  if(/^[1-9]$/.test(key))switchStudy(Number(key)-1)
})

function animate(now){
  if(failed)return
  const elapsed=previous?Math.min((now-previous)/1000,.1):0
  if(orbit.autoRotate&&!lifting)orbit.update(elapsed)
  if(playing)time+=elapsed
  previous=now
  const held=scene.lab?.physics?.held
  if(playing||dirty||held){
    scene.update(time,(playing||held)?elapsed:step,settings)
    step=0
    scene.lines()
    // Orthographic orbit zooms the lens. Perspective orbit dollies.
    const zoom=scene.camera.isOrthographicCamera?scene.camera.zoom:current.homeDistance/orbit.getDistance()
    renderer.render(scene,time,settings,views.solo,zoom)
    grab?.draw()
    notes?.draw()
    dirty=false
  }
  requestAnimationFrame(animate)
}
function fromHash(){
  switchStudy(Math.max(0,studies.findIndex(s=>s.id===location.hash.slice(1))))
}
async function start(){
  renderer=await makeRenderer($('#gpu'),fail)
  gui=new GUI({width:252})
  gui.open()
  fromHash()
  window.addEventListener('hashchange',fromHash)
  document.addEventListener('visibilitychange',()=>{previous=0;dirty=true})
  new ResizeObserver(resize).observe(art)
  if(!failed)$('#loading').hidden=true
  document.body.classList.add('ready')
  animate(performance.now())
}
start().catch(fail)
