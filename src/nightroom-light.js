import * as T from 'three'
import {glazeColor} from './paint.js'

// The set is static, so expose its vertices from the CRT once at setup.
// A small inverse-depth image looking out from the phosphor catches the
// shadows of the table, its props, the cushions and their piping.
export function televisionLight(room,tube,receivers){
  const side=384,depth=new Float32Array(side*side)
  const forward=new T.Vector3(0,0,1).applyQuaternion(tube.quaternion)
  const source=tube.position.clone().addScaledVector(forward,4)
  const inverse=tube.quaternion.clone().invert()
  const v=new T.Vector3(),n=new T.Vector3()
  const project=(p,i)=>{
    v.fromBufferAttribute(p,i).sub(source).applyQuaternion(inverse)
    return [side*(.5+.106*v.x/v.z),side*(.5+.16*v.y/v.z),1/v.z]
  }
  const surfaces=room.children.filter(o=>o.isMesh&&receivers.has(o.material))
  for(const {geometry:g} of surfaces){
    const p=g.attributes.position,idx=g.index.array
    const points=Array.from({length:p.count},(_,i)=>project(p,i))
    for(let i=0;i<idx.length;i+=3){
      const [x,y,z]=points[idx[i]],[a,b,c]=points[idx[i+1]],[u,w,h]=points[idx[i+2]]
      if(Math.min(c,h,z)<=0||Math.max(c,h,z)>.14)continue
      const det=(a-x)*(w-y)-(u-x)*(b-y)
      if(Math.abs(det)<.01)continue
      const minX=Math.max(0,Math.ceil(Math.min(x,a,u))),maxX=Math.min(side-1,Math.max(x,a,u))
      const minY=Math.max(0,Math.ceil(Math.min(y,b,w))),maxY=Math.min(side-1,Math.max(y,b,w))
      for(let j=minY;j<=maxY;j++)for(let k=minX;k<=maxX;k++){
        const s=((k-x)*(w-y)-(j-y)*(u-x))/det
        const t=((j-y)*(a-x)-(k-x)*(b-y))/det
        if(s<0||t<0||s+t>1)continue
        const at=j*side+k
        depth[at]=Math.max(depth[at],z+(c-z)*s+(h-z)*t)
      }
    }
  }
  const smooth=T.MathUtils.smoothstep
  for(const mesh of surfaces){
    const g=mesh.geometry,{position:p,normal}=g.attributes
    const heat=new Float32Array(p.count)
    for(let i=0;i<p.count;i++){
      const [x,y,z]=project(p,i)
      if(z<=0)continue
      const distance=v.length()
      const incidence=v.z/distance
      if(incidence<.15)continue
      let visible=0
      const bias=1/(1/z-17)
      for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
        const ix=Math.round(x)+k,iy=Math.round(y)+j
        if(ix<0||iy<0||ix>=side||iy>=side||depth[iy*side+ix]<bias)visible++
      }
      n.fromBufferAttribute(normal,i).applyQuaternion(inverse)
      const diffuse=-n.dot(v)/distance
      const facing=smooth(diffuse,-.18,.48)
      const angle=smooth(incidence,.2,.51)*(1-smooth(v.y/distance,.294,.322))
      const falloff=1/(1+.0000024*distance*distance)
      heat[i]=Math.min(1,angle*(.045+.955*visible/9)*(.06+.94*facing)*falloff*1.65)
    }
    g.setAttribute('undertone',new T.BufferAttribute(heat,1))
    glazeColor(mesh,receivers.get(mesh.material))
  }
  return strength=>{
    for(const mesh of surfaces)mesh.userData.glaze[3]=strength
  }
}
