import { Vector2,Vector3 } from 'three'
import { paperPoint } from './lens.js'
import './box-notes.css'

// The labels follow the six tests through camera motion and lens changes.
// The corresponding demonstrations are controlled from the Cornell folder.
export function makeBoxNotes(art,{camera,lab},settings,change){
  const {tall,low,ball}=lab
  const on=(mesh,...xyz)=>()=>mesh.localToWorld(new Vector3(...xyz))
  const effects=[
    ['Linework',()=>new Vector3(-2.09,3.25,2),{lineOnly:true}],
    ['Underpainting',on(tall,-.593,.53,.615),{underwash:2.5,registration:2.32}],
    ['Highlights',()=>ball.position.clone().add(new Vector3(.1,.38,.33)),{'figure.spec':3}],
    ['Granulation',()=>new Vector3(2,2.96,1),{wet:2.3}],
    ['Unpainted areas',on(low,.34,.34,.635),{authored:true}],
    ['Cast shadows',()=>new Vector3(Math.min(1.8,low.position.x*1.21),.01,Math.min(1.88,low.position.z*1.79+.25)),{cast:1.48,sourceSize:.08}]
  ]
  const layer=document.createElement('div')
  layer.id='boxNotes'
  art.after(layer)
  const names=effects.map(([name])=>name)
  layer.innerHTML='<svg aria-hidden="true">'+'<g><path/><circle r="3.2"/></g>'.repeat(names.length)+'</svg>'+
    names.map(name=>'<span>'+name+'</span>').join('')
  const labels=[...layer.querySelectorAll('span')]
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
    for(const [i,[,target]] of effects.entries()){
      const p=target().project(camera)
      const q=paperPoint(new Vector2(p.x,p.y),settings,w/h)
      const u=Math.round((1+q.x)*w/2),v=Math.round((1-q.y)*h/2)
      const g=leaders[i],label=labels[i]
      const column=[0,0,1,2,1,2][i]
      const row=[0,1,0,0,1,1][i]
      const x=portrait?w*(column+.5)/3:w*(i<3?.22:.78)
      const y=portrait?h*(row?.87:.13):h*(.25+.25*(i%3))
      const end=u+','+v
      const key=[w,h,u,v].join(',')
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
