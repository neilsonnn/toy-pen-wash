import * as T from 'three'
import {paint,ink} from './paint.js'
import {batchSurfaces,markStroke} from './surfaces.js'

export const wash=(hex,shadow=hex,spec=.03,options={})=>paint(hex,{region:'set',shadow,spec,...options})
export const lamp=hex=>paint(hex,{region:'light',spec:0})
export const pen=ink('#1b1924'), sooty=ink('#342e36'), scratch=ink('#56525c')
export const iron=wash('#343645','#20212c'), black=wash('#191922','#15141b')
export const steel=wash('#909493','#45495a',.29), sand=wash('#c7bdab','#949287')
export const brass=wash('#b79867','#85623d',.15), chalk=ink('#ede5d6')
export const vec=(...p)=>new T.Vector3(...p)

// Build a plate in local coordinates. The same die can stamp the end of
// a car, the side of a vending machine or a sign on the station wall.
export const wall=(x,y,z,s=-1)=>(u,v,d=0)=>[x+s*d,y+v,z-s*u]
export const face=(x,y,z)=>(u,v,d=0)=>[x+u,y+v,z+d]
export const ground=(x,y,z)=>(u,v,d=0)=>[x+u,y+d,z-v]
export function rect(x,y,w,h,r=0,n=4){
  const a=w/2, b=h/2
  if(!r)return [[x-a,y-b],[x+a,y-b],[x+a,y+b],[x-a,y+b]]
  const corners=[]
  r=Math.min(a,b,r)
  for(let i=0;i<4;i++)for(let j=0;j<=n;j++){
    const t=(i+j/n)*Math.PI*.5
    corners.push([x+(i===0||i===3?a-r:r-a)+r*Math.cos(t),y+(i<2?b-r:r-b)+r*Math.sin(t)])
  }
  return corners
}

function halo(){
  const data=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++){
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
    data[4*i+3]=255*Math.max(0,1-r)**2.76
  }
  const map=new T.DataTexture(data,64,64)
  map.needsUpdate=true
  return map
}
const glowMap=halo()
export function light(parent,point,w,h,color,opacity,flat=false){
  const settings={map:glowMap,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity}
  const m=flat?new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(settings)):
    new T.Sprite(new T.SpriteMaterial(settings))
  if(flat){
    m.rotation.x=-Math.PI/2
    // Named pigment also makes the flat light legible in mesh inspection.
    m.material.userData.pigment=lamp(color).userData.pigment
  }
  m.position.set(...point)
  m.scale.set(w,h,1)
  parent.add(m)
  return m
}

export function workshop(parent,name){
  const batches=new Map()
  function add(mat,g){
    if(!batches.has(mat))batches.set(mat,[])
    if(!g.attributes.normal)g.computeVertexNormals()
    g.deleteAttribute('uv')
    batches.get(mat).push(g)
    return g
  }
  function box(m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const g=new T.BoxGeometry(w,h,d)
    if(rx)g.rotateX(rx)
    if(ry)g.rotateY(ry)
    if(rz)g.rotateZ(rz)
    return add(m,g.translate(x,y,z))
  }
  function rod(m,a,b,r,sides=9){
    const direction=vec(...b).sub(vec(...a))
    const length=direction.length()
    const center=vec(...a).addScaledVector(direction,.5)
    const q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),direction.normalize())
    return add(m,new T.CylinderGeometry(r,r,length,sides)
      .applyQuaternion(q).translate(...center))
  }
  function ball(m,xyz,r,y=r,z=r,n=12){
    return add(m,new T.SphereGeometry(1,n,Math.ceil(n*.65)).scale(r,y,z).translate(...xyz))
  }
  function line(m,r,pts,steps=3,taper=true){
    const curve=new T.CatmullRomCurve3(pts.map(p=>vec(...p)))
    const count=Math.max(2,steps*(pts.length-1))
    const g=new T.TubeGeometry(curve,count,r,5)
    if(taper){
      const {position:p,normal:q}=g.attributes
      for(let i=0;i<p.count;i++){
        const t=Math.floor(i/6)/count
        const d=r*(.101*Math.sin(13*t+pts[0][2])-.82*(2*t-1)**6)
        p.setXYZ(i,p.getX(i)+q.getX(i)*d,p.getY(i)+q.getY(i)*d,p.getZ(i)+q.getZ(i)*d)
      }
    }
    markStroke(g,m,5,{seam:true})
    return add(m,g)
  }
  function trace(m,r,map,pts,d=.004,steps=2,taper=true){
    return line(m,r,pts.map(([x,y])=>map(x,y,d)),steps,taper)
  }
  // Variable cross sections, closed at both ends. Split the caps from
  // the sidewall so that the lighting never rounds off a cut edge.
  function shell(m,outline,sections){
    const n=outline.length, p=[], idx=[]
    const triangles=T.ShapeUtils.triangulateShape(outline.map(([x,y])=>new T.Vector2(x,y)),[])
    for(const [j,map] of sections.entries()){
      for(const [i,[x,y]] of outline.entries()){
        p.push(...map(x,y))
        if(j===0)continue
        const k=j*n+i, next=j*n+(i+1)%n
        idx.push(k-n,next-n,next,k-n,next,k)
      }
    }
    for(const j of [0,sections.length-1]){
      const start=p.length/3
      p.push(...p.slice(3*n*j,3*n*(j+1)))
      for(const [a,b,c] of triangles)idx.push(start+(j?a:c),start+b,start+(j?c:a))
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(idx)
    return add(m,g)
  }
  function plate(m,map,pts,d=.005,t=.012){
    return shell(m,pts,[d-t,d].map(z=>(x,y)=>map(x,y,z)))
  }
  function panel(m,map,x,y,w,h,d=.005,r=.01,t=.012){
    return plate(m,map,rect(x,y,w,h,r),d,t)
  }
  function finish(){
    for(const [m,gs] of batches){
      const mesh=new T.Mesh(batchSurfaces(gs),m)
      mesh.name=name+' · '+m.name
      parent.add(mesh)
    }
    batches.clear()
  }
  return {add,box,rod,ball,line,trace,shell,plate,panel,finish}
}
