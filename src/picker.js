// Keep the drawing controls alive when a scene replaces its lil-gui settings.
export function makePicker(gui,ui){
  const tools=document.querySelector('#tools')
  const choices=tools.querySelectorAll('[data-scene]')
  const menu=tools.querySelector('#scene-menu select')
  menu.onchange=()=>{ui.scene=menu.value}
  const slider=tools.querySelector('#reveal')
  const settings=tools.querySelector('#settings')
  gui.domElement.id='studio'
  for(const label of choices){
    menu.add(new Option(label.getAttribute('aria-label'),label.dataset.scene))
  }
  const reset=tools.querySelector('#reset-view')
  slider.oninput=()=>{ui.split=slider.valueAsNumber}
  function panel(open){
    gui.show(open)
    settings.setAttribute('aria-expanded',String(open))
    if(!open&&gui.domElement.contains(document.activeElement))settings.focus()
  }
  function show(visible){
    if(!visible)panel(false)
    if(!visible&&tools.contains(document.activeElement))document.querySelector('#art').focus({preventScroll:true})
    tools.hidden=!visible
  }
  function togglePanel(){
    show(true)
    panel(settings.getAttribute('aria-expanded')!=='true')
  }
  function setSplit(value){
    if(slider.valueAsNumber!==value)slider.value=value
    slider.setAttribute('aria-valuetext',value+'%')
    slider.parentElement.style.setProperty('--reveal',value+'%')
  }
  settings.onclick=togglePanel
  panel(false)
  show(true)
  return {
    show,togglePanel,setSplit,
    toggle:()=>show(tools.hidden),
    get hidden(){return tools.hidden},
    get expanded(){return settings.getAttribute('aria-expanded')==='true'},
    refresh(study,style){
      const interaction=study.live.interaction
      const label=interaction?'Reset view and vessels, refill and clear spills':'Reset view'
      reset.onclick=()=>{
        if(interaction)ui.resetBodies()
        ui.resetCamera()
      }
      reset.title=label+(interaction?' · B to refill and clean without moving the camera':' (0)')
      reset.setAttribute('aria-label',label)
      settings.title=study.live.keydown?'Settings':'Settings (S)'
      menu.value=study.id
      tools.querySelector('#scene-menu span').dataset.caption=menu.value?'':study.title
      for(const name of choices)name.classList.toggle('active',name.dataset.scene===study.id)
      const bg=study.live.scene.background
      // Full-bleed skies and canopies can cross the picker as we orbit.
      // Reverse the ink over them just as we do in a dark room.
      const adaptive=study.darkSky||style.dark||(bg?.isColor&&Math.max(bg.r,bg.g,bg.b)<.18)
      tools.classList.toggle('dark',!!adaptive&&!style.topology&&!style.lineOnly)
      slider.setAttribute('aria-label',study.ref?'Reference':'Linework')
      setSplit(ui.split)
    }
  }
}
