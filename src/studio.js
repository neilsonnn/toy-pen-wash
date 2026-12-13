import { brushes } from './brushes.js'
import { studies } from './studies.js'

const scenes=Object.fromEntries(studies.map(({title},i)=>[title,i]))
const brushesByName=Object.fromEntries(Object.entries(brushes).map(([id,b])=>[b.name,id]))
const materials={skin:'Skin',cloth:'Clothing',hair:'Hair',detail:'Details',light:'Lights',set:'Set'}
const solids={cloth:'Sphere',detail:'Blocks',set:'Room',light:'Lamp'}

export function makeStudio(gui,settings,study,{scene,views,notes,ui,change}){
  // Keep the same lil-gui root (and its visibility) across scene switches.
  for(const child of [...gui.children])child.destroy()
  const add=(panel,key,title,...args)=>panel.add(settings,key,...args).name(title).onChange(change)
  const range=(panel,key,title,min=0,max=2,step=.01)=>add(panel,key,title,min,max,step)
  const folder=title=>gui.addFolder(title).close()
  const action=(panel,title,fn)=>panel.add({run:fn},'run').name(title)
  const choices=list=>Object.fromEntries(list.map((title,i)=>[title,i]))

  // Keep the comparison controls on one line, outside the
  // collapsible settings list but in the same lil-gui controller tree.
  const quick=gui.addFolder('Study')
  quick.domElement.classList.add('quick')
  gui.domElement.prepend(quick.domElement)
  quick.add(ui,'scene',scenes).name('Scene')
  add(quick,'topology','Topology')
  if(study.ref)quick.add(ui,'split',0,100,1).name('Reference')
  quick.add(ui,'resetCamera').name('Reset view')
  if(views.list.length)gui.add(ui,'view',choices(['Reference',...views.list.map(([name,,aim])=>aim?name:'Model · '+name)])).name('View')
  gui.add(ui,'playing').name('Play')

  if(notes){
    const room=folder('Cornell box')
    add(room,'dark','Dark room')
    add(room,'notes','Shader labels')
    room.add(notes,'sample',choices(['None',...notes.names])).name('Demonstrate')
    range(room,'power','Ceiling light')
    range(room,'sourceSize','Soft shadows',.05,1.8)
    range(room,'bounce','Color bounce',0,2.3)
    room.add(ui,'resetBodies').name('Reset objects')
  }

  const camera=folder('Camera')
  const portrait=views.list.some(([, ,aim])=>!aim)&&camera.add(ui,'portrait').name('Portrait')
  if(settings.gaze)add(camera,'gaze','Gaze',{'Idle glances':'idle','Look at camera':'camera','Reference':'still'})
  if(views.list.length)camera.add(ui,'spin').name('Turntable')
  range(camera,'fisheye','Fisheye',0,65,1)
  range(camera,'distortion','Distortion',-.2,.42)
  range(camera,'framing','Framing',.8,1.55)
  function lens(style){
    const {fisheye=0,distortion=0,framing=1}=style
    Object.assign(settings,{fisheye,distortion,framing})
    change()
  }
  action(camera,'Straight lens',()=>lens({}))
  action(camera,'Study lens',()=>lens(study.style))

  for(const [title,rows] of study.sections??[]){
    const fit=folder(title)
    // Rebuild skinned geometry once per gesture.
    for(const [key,label,,min,max,step=.01] of rows)
      fit.add(settings.shape,key,min,max,step).name(label).onFinishChange(change)
    action(fit,'Reset '+title.toLowerCase(),()=>{
      for(const [key,,value] of rows)settings.shape[key]=value
      change()
    })
  }

  const timing=folder('Animation')
  add(timing,'redraw','Redraw',{'12 frames':12,'2 frames':2,Off:0})
  action(timing,'Previous frame',()=>ui.stepFrame(-1))
  action(timing,'Next frame',()=>ui.stepFrame(1))

  const water=folder('Watercolor')
  add(water,'strategy','Mapping',choices(['Static wash','Per pigment','On mesh']))
  add(water,'brush','Brush',brushesByName)
  range(water,'brushSize','Brush size',.3,3)
  range(water,'pooling','Pooling')
  const bands=range(water,'wetBands','Drying bands')
  const bristles=range(water,'bristles','Bristles')
  add(water,'palette','Palette',choices(['Original','Indigo','Plum','Graphite']))
  range(water,'coverage','Pigment load',0,1)
  range(water,'wet','Granulation',0,2.3)
  if(study.environment&&!notes)range(water,'backwash','Background wash')
  if(settings.salt!=null)range(water,'salt','Fine pigment',0,2.15)
  range(water,'underwash','Underpainting',0,2.5)
  range(water,'registration','Ink offset',0,3)
  range(water,'bleed','Overpaint',0,3)
  range(water,'grain','Paper texture',0,2.5)

  const pen=folder('Ink')
  add(pen,'lineOnly','Line art only')
  if(study.figure)add(pen,'viewAware','View-aware ink')
  if(study.style.cast!=null)range(pen,'cast','Cast shadows',0,1.5)
  range(pen,'nib','Outline width',0,2.5)
  range(pen,'detailWidth','Detail width',0,1.75)
  range(pen,'inkTint','Pigment tint',0,1)
  range(pen,'breaks','Pen lifts',0,1)
  range(pen,'scrawl','Scribble',0,2.5)
  range(pen,'warp','Mesh irregularity',0,1.75)
  range(pen,'rough','Roughness')
  range(pen,'density','Ink density',0,1.65)
  pen.addColor(settings,'pen').name('Contour color').onChange(change)

  const cut=folder('Cut paint & ink')
  add(cut,'clipSpace','Space',{Off:'off',World:'world',Object:'object',Screen:'screen'})
  range(cut,'bottomCut','Height',-4,1.5,.005)
  range(cut,'clipRoll','Angle',-180,180,1)
  const tilt=range(cut,'clipTilt','Depth tilt',-90,90,1)
  range(cut,'clipRough','Rough edge',0,2)
  if(study.lowerEdge)add(cut,'clipProfile','Shaped edge')
  if(views.list.some(([, ,aim])=>!aim))add(cut,'clipModels','Clip model views')
  const edge=folder('Paper edge')
  edge.add(ui,'edge',choices(['Off','Paper only','By surface'])).name('Vignette')
  range(edge,'vignette','Unpainted area',0,1)
  range(edge,'surfaces','Follow surfaces',0,1)
  range(edge,'patchSize','Patch size',.3,3)
  range(edge,'torn','Broken edge')
  range(edge,'softness','Feather',0,1)
  add(edge,'keepInk','Keep ink at edges')
  range(edge,'worldCut','World cut',0,1)
  range(edge,'slope','Cut angle',-180,180,1)
  add(edge,'linkPaper','Sync across scenes')

  const lift=folder('Unpainted areas')
  add(lift,'authored','Authored reserves')
  if(study.id==='boss')range(lift,'cut','Jacket cut',-600,310,1)
  const regions=new Set()
  scene.scene.traverse(o=>regions.add(o.material?.userData.region))
  const labels=notes?solids:materials
  const blank={}
  for(const key of Object.keys(labels).filter(key=>regions.has(key))){
    blank[key]=settings.blank.includes(key)
    lift.add(blank,key).name(labels[key]).onChange(value=>{
      settings.lineOnly=false
      settings.blank=settings.blank.filter(region=>region!==key)
      if(value)settings.blank.push(key)
      change()
    })
  }
  const brush=lift.add(ui,'lifting').name('Lift paint')
  add(lift,'world','World space')
  range(lift,'radius','Lift radius',5,125,1)
  const undo=action(lift,'Undo lift',()=>{settings.marks.pop();change()})
  const clear=action(lift,'Clear lifted paint',()=>{settings.marks.length=0;change()})

  function light(key,title){
    const panel=folder(title)
    const data=settings[key]
    if(!notes){
      panel.add(data,'angle',-180,180,1).name('Azimuth').onChange(change)
      panel.add(data,'elevation',-80,85,1).name('Elevation').onChange(change)
    }
    panel.add(data,'edge',-.85,.85,.01).name('Shadow edge').onChange(change)
    panel.add(data,'shade',0,2,.01).name('Shadow depth').onChange(change)
    panel.add(data,'spec',0,3,.01).name('Highlights').onChange(change)
    panel.addColor(data,'tint').name('Shadow').onChange(change)
    panel.addColor(data,'glint').name('Glint').onChange(change)
  }
  if(study.figure)light('figure',notes?'Object lighting':'Character lighting')
  if(study.environment)light('environment',notes?'Room lighting':'Environment lighting')
  gui.add(ui,'resetStudy').name('Reset scene')

  const controllers=gui.controllersRecursive()
  return function refresh(){
    if(portrait)portrait.enable(views.solo)
    bands.show(settings.brush==='filbert')
    bristles.show(settings.brush==='filbert')
    tilt.enable(settings.clipSpace!=='screen')
    for(const key of Object.keys(blank))blank[key]=settings.blank.includes(key)
    const n=settings.marks.length
    brush.enable(n<32)
    undo.enable(n>0)
    clear.enable(n>0)
    for(const controller of controllers)controller.updateDisplay()
  }
}
