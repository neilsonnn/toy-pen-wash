import { Vector2,Vector3 } from 'three'
import { paperPoint } from './lens.js'
import './box-notes.css'

// The labels follow the six tests through camera motion and lens changes.
// The corresponding demonstrations are controlled from the Cornell folder.
export function makeBoxNotes(art,{camera,lab},settings,change){
  const {tall,low,ball}=lab
  const on=(mesh,...xyz)=>()=>mesh.localToWorld(new Vector3(...xyz))
  const effects=[
    ['Linework',()=>new Vector3(-2,3.25,-1.96),{lineOnly:true}],
    ['Underpainting',on(low,.59,.58,.63),{underwash:2.5,registration:2.32}],
    ['On-mesh wash',()=>ball.position.clone().add(new Vector3(-.23,.06,.46)),{strategy:2,brush:'flat',brushSize:1.75}],
    ['Pigment pooling',()=>new Vector3(2,2.96,1),{brush:'flat',pooling:2,brushSize:1.5}],
    ['Unpainted areas',on(tall,.42,.38,.62),{unpaint:1}],
    ['Delayed transforms',on(low,.35,-.32,.63),{orbitHold:'objects',animationRhythm:'fours'}]
  ]
  const layer=document.createElement('div')
  layer.id='boxNotes'
  art.after(layer)
  const names=effects.map(([name])=>name)
  layer.innerHTML='<svg aria-hidden="true">'+'<g><path/><circle r="3.2"/></g>'.repeat(names.length)+'</svg>'+
    names.map(name=>'<span>'+name+'</span>').join('')
  const labels=[...layer.querySelectorAll('span')]
  const controls=document.querySelector('.lil-gui.root.autoPlace')
  const tools=document.querySelector('#tools')
  const leaders=[...layer.querySelectorAll('g')]
  let sample=0,restore=[]
  function revert(){
    for(const [group,key,before,value] of restore)if(group[key]===value)group[key]=before
    restore=[]
    sample=0
  }
  function demo(index){
    revert()
    if(index){
      sample=index
      for(const [path,value] of Object.entries({lineOnly:false,...effects[index-1][2]})){
        const [key,field]=path.split('.')
        const group=field?settings[key]:settings
        restore.push([group,field||key,group[field||key],value])
        group[field||key]=value
      }
    }
    change()
  }
  function refresh(){
    layer.classList.toggle('nightMode',settings.dark&&!settings.lineOnly&&settings.vignette<.17)
    layer.hidden=!settings.notes||settings.topology
    for(const [i,label] of labels.entries()){
      label.classList.toggle('picked',i===sample-1)
      leaders[i].classList.toggle('picked',i===sample-1)
    }
  }
  function draw(){
    if(layer.hidden)return
    const w=art.clientWidth,h=art.clientHeight,portrait=w<=h
    // Leave room on the edge where the toolbar and settings are docked.
    const bar=tools.getBoundingClientRect(),panel=controls?.getBoundingClientRect()
    const below=bar.top>h/2
    const top=below?0:panel?.bottom??0
    const bottom=below?(panel?.top||bar.top):h
    const lastRight=Math.min(bottom-24,Math.max(.79*h,top+24+.17*h))
    const firstRight=Math.min(Math.max(.25*h,top+24),lastRight-.17*h)
    for(const [i,[,target]] of effects.entries()){
      const p=target().project(camera)
      const q=paperPoint(new Vector2(p.x,p.y),settings,w/h)
      const u=Math.round((1+q.x)*w/2),v=Math.round((1-q.y)*h/2)
      const g=leaders[i],label=labels[i]
      const column=[0,1,0,2,1,2][i]
      const row=[0,1,1,0,0,1][i]
      const left=i%2===0
      const slot=[0,1,2,0,1,2][i]
      const x=portrait?w*(column+.5)/3:w*(left?.22:.78)
      const level=left?(.25+.25*slot)*h:firstRight+(lastRight-firstRight)*slot/2
      const y=portrait?(row?Math.min(.87*h,bottom-25):Math.max(.13*h,top+25)):level
      // The global left cut also exposes the paper behind the left labels.
      const onPaper=settings.leftCut>.29 && (portrait?column===0:left)
      label.classList.toggle('onPaper',onPaper)
      g.classList.toggle('onPaper',onPaper)
      const end=u+','+v
      const key=[w,h,u,v,y].join(',')
      if(g.dataset.end===key)continue
      g.dataset.end=key
      label.style.top=y+'px'
      label.style.left=portrait?x+'px':''
      g.style.display=u<8||u>w-8||v<10||v>h-10?'none':''
      const lead=portrait?'M'+x+' '+(y+(row?-18:18))+'V'+(y+(v-y)*.46):'M'+x+' '+y+'H'+(x+(u-x)*.32)
      g.firstChild.setAttribute('d',lead+'L'+end)
      g.lastChild.setAttribute('cx',u)
      g.lastChild.setAttribute('cy',v)
    }
  }
  return {draw,refresh,names,reset:revert,get sample(){return sample},set sample(i){demo(i)},dispose(){revert();layer.remove()}}
}
