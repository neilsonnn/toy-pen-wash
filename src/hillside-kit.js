// Local modelling grid. The lane runs towards -Z. One metre is 46 units.
// The architectural pen works in real distances on each object's face.
import * as T from 'three'
import {group,box,cyl,ring,wire,line,ink,paint,surface} from './drawing-kit.js'
export {group,box,cyl,ring,paint,ink,surface}
export const V=(...p)=>new T.Vector3(...p)
export const tau=2*Math.PI
export const mix=(a,b,t)=>a+(b-a)*t
export const lerp=(a,b,t)=>a.clone().lerp(b,t)
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const curve=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}

export const pen=ink('#352838'),thin=ink('#524152'),slate=ink('#26304a'),light=ink('#f2e2d3')
export const skin=(c,shadow='#8795b3',spec=.08,seamInk=.57)=>paint(c,{shadow,spec,seamInk})
export const wash=(color,strength=.92)=>paint('#faf7f1',{wash:color,washStrength:strength,spec:0,seamInk:.42})
export const plaster=wash('#fcf5eb',.99),ivory=wash('#f9eadd')
export const buff=skin('#f8d9b9','#cfb5ac'),peach=skin('#f3b38a','#bd9087'),terracotta=skin('#d37951','#ac503c')
export const steel=skin('#e4daca','#7d8396',.36),metal=skin('#9998a7','#4d5266',.33)
export const dark=skin('#454057','#32344f'),windowLight=skin('#d5e4ea','#b5bcc8',.33)
export const red=skin('#e24d3a','#b63531'),blue=skin('#326eb6','#415082'),black=skin('#282333','#151426')
export const sunLeaf=skin('#9bc799','#679c79',.03,.2),pine=skin('#5a866b','#2d5150',.03,.16)
export const shadowLeaf=skin('#2b2a36','#1c1b2a',.02,.16)
let seed
export function resetSeed(){seed=57787}
export const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const pick=a=>a[Math.floor(random()*a.length)]
export const jitter=r=>(2*random()-1)*r
export const nib=(parent,pts,r=.46,m=pen,smooth=false)=>line(parent,pts,r,m,smooth)
export const pipe=(parent,pts,r=1.7,m=steel,smooth=false)=>wire(parent,m,pts,r,smooth)
export function vertical(parent,m,x,y,z,r,h,segments=24,foot=r){
  return cyl(parent,m,x,y,z,r,h,segments,foot).rotateX(-Math.PI*.5)
}
export function band(parent,m,x,y,z,r,w,segments=24){
  return ring(parent,m,x,y,z,r,w,segments).rotateX(-Math.PI*.5)
}
export function fabric(parent,m,n,k,sample){
  const a=[],idx=[]
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
    const h=a.length
    a.push(sample(i/n,j/k))
    if(i&&j)idx.push(h-n-2,h-n-1,h,h,h-1,h-n-2)
  }
  return surface(parent,m,a,idx)
}

// The origin is the upper left corner. Positive depth projects from
// the wall. Solid components extend back to their mounting surface.
export function face(parent,x,y,z,yaw=0){
  const node=group(parent,x,y,z)
  node.rotation.y=yaw
  const f=(x,down,depth=0)=>V(x,-down,depth)
  f.node=node
  f.world=(...p)=>node.localToWorld(f(...p))
  f.path=(p,r=.45,m=pen,smooth=false)=>nib(node,p.map(q=>f(...q)),r,m,smooth)
  f.pipe=(p,r=1.1,m=steel,smooth=false)=>pipe(node,p.map(q=>f(...q)),r,m,smooth)
  f.tile=(x,y,w,h,depth,m,lip=.36,r=.45)=>{
    const o=box(node,m,x+w*.5,-y-h*.5,depth-lip*.5,w,h,lip)
    if(r){
      const s=depth+.14
      f.path([[x,y,s],[x+w,y,s],[x+w,y+h,s],[x,y+h,s],[x,y,s]],r)
    }
    return o
  }
  return f
}
export function cable(parent,a,b,sag,r=.57,m=pen){
  const axis=b.clone().sub(a)
  const n=Math.max(5,Math.ceil(axis.length()/17))
  const weight=1/(Math.cosh(1)-1)
  const pts=Array.from({length:n+1},(_,i)=>{
    const t=i/n
    const p=lerp(a,b,t)
    p.y-=sag*weight*(Math.cosh(1)-Math.cosh(2*t-1))
    return p
  })
  return nib(parent,pts,r,m)
}
