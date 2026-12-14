import {paint} from './paint.js'
import {Group,Mesh,SphereGeometry} from 'three'
import {batchSurfaces} from './surfaces.js'
import {light} from './last-train-tools.js'

// Seven-row matrices. Columns enter one at a time under a fixed bezel.
// Both boards use the same punches but have different message lengths.
const glyphs={
  ' ':[0,0,0,0,0,0,0],
  '東':[127,8,62,42,62,28,107],
  '京':[8,127,34,62,8,42,73],
  '駅':[119,84,119,84,114,42,85],
  '行':[35,68,16,119,36,36,44],
  'き':[16,126,8,63,4,32,30],
  '最':[60,36,127,85,126,21,26],
  '終':[36,78,53,74,55,90,41],
  '電':[62,8,127,73,62,40,15],
  '車':[127,8,62,42,62,127,8],
  '各':[16,62,34,28,99,62,34],
  '停':[36,79,42,46,49,39,34],
  '・':[0,0,8,28,8,0,0],
}
export function ticker(message){
  const columns=[]
  for(const ch of message){
    for(let i=6;i>=0;i--)columns.push(glyphs[ch].reduce((bits,row)=>bits*2+(row>>i&1),0))
    columns.push(0)
  }
  return columns
}

const punches=new Map()
function dots(mask){
  if(!punches.has(mask)){
    const lamps=[]
    for(let y=0;y<7;y++)if(mask>>y&1){
      lamps.push(new SphereGeometry(1,6,4).scale(.52,.448,.085).translate(0,y-3,0))
    }
    punches.set(mask,batchSurfaces(lamps))
  }
  return punches.get(mask)
}
export function sign(parent,name,point,message,count,pitch=.024){
  const board=new Group()
  board.name=name
  board.position.set(...point)
  board.scale.setScalar(pitch)
  parent.add(board)
  const strip=ticker(message)
  const bulbs=paint('#ff8c52',{region:'light',spec:0,seamInk:0})
  const slots=Array.from({length:count},(_,i)=>{
    const column=new Mesh(dots(1),bulbs)
    column.position.x=i-(count-1)*.5
    board.add(column)
    return column
  })
  const width=count*pitch
  const bloom=light(parent,[point[0],point[1],point[2]+.023],width*2.6,.73,'#ff351b',.38)
  let column=-1
  return t=>{
    // One column per pair of frames. Absolute indexing restores the
    // same lamps when stepping backward or seeking into a shot.
    const tick=Math.floor(t*12+1e-7)
    const first=tick%strip.length
    bloom.material.opacity=.67+.035*Math.sin(5*tick)
    if(first===column)return
    column=first
    for(const [i,lamp] of slots.entries()){
      const bits=strip[(first+i)%strip.length]
      lamp.visible=!!bits
      if(bits)lamp.geometry=dots(bits)
    }
  }
}

// Small enamel plates use the same glyphs. Horizontal painted runs
// join on the sign face, instead of floating between the posts.
export function label(w,map,text,u,v,height,material,d=.01,spacing=1){
  const q=height/7
  for(const ch of text){
    const rows=glyphs[ch]
    for(let j=0;j<7;j++){
      let start=0
      for(let i=0;i<=7;i++){
        if(i<7 && rows[j]>>(6-i)&1)continue
        if(start!==i)w.panel(material,map,u+q*(start+i)*.5,v+(3-j)*q,
          (i-start)*q,q*1.09,d,0,.002)
        start=i+1
      }
    }
    u+=height*spacing
  }
}
