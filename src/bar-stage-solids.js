import * as T from 'three'
import { markStroke } from './surfaces.js'
import { D,pt,pen } from './bar-rig.js'

const {PI,sin,cos}=Math
const {lerp,clamp}=T.MathUtils
export const tau=2*PI
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const topAt=z=>146+(262/D)*z

// Layout coordinates select the centre of a vessel at each station.
// Sweep circular world-space sections around those centres. Re-projecting
// every vertex independently would shear a bottle as wide as its neck.
export function stageSolids({grid,add}){
  function nib(points,width=1,color=pen,steps=2,sides=6){
    const curve=new T.CatmullRomCurve3(points)
    const count=(points.length-1)*steps
    const {normals,binormals}=curve.computeFrenetFrames(count,false)
    const widths=Array.isArray(width)?width:[.07,width*.92,width,width*.76,.06]
    const path=curve.getSpacedPoints(count)
    const g=grid(sides,count,color,(u,v)=>{
      const j=Math.round(v*count),f=v*(widths.length-1)
      const k=Math.min(widths.length-2,Math.floor(f))
      const r=lerp(widths[k],widths[k+1],f-k)
      return path[j].clone().addScaledVector(normals[j],r*cos(tau*u)).addScaledVector(binormals[j],r*sin(tau*u))
    })
    if(color.userData.pigment?.[15])markStroke(g,color,sides)
    return g
  }
  function arc(fn,lo,hi,n=28){
    return Array.from({length:n+1},(_,i)=>fn(lerp(lo,hi,i/n)))
  }
  function beam(a,b,r,m,top=r,n=14){
    const axis=b.clone().sub(a)
    const rotation=new T.Quaternion().setFromUnitVectors(V(0,1),axis.clone().normalize())
    const center=a.clone().lerp(b,.5)
    add(new T.CylinderGeometry(top,r,axis.length(),n).applyQuaternion(rotation).translate(...center),m)
  }
  function oval(p,rx,ry,rz,m,rot=null,n=18){
    const g=new T.SphereGeometry(1,n,Math.ceil(n*.64)).scale(rx,ry,rz)
    if(rot)g.applyQuaternion(rot)
    add(g.translate(...p),m)
  }
  function block(p,w,h,d,m,rot=null){
    const g=new T.BoxGeometry(w,h,d)
    if(rot)g.applyQuaternion(rot)
    add(g.translate(...p),m)
  }
  function vessel(z,rows,facets=40,rise=(dx,dz)=>262*dz/D){
    const k=1-z/D
    const first=rows[0][0],last=rows.at(-1)[0]
    const station=y=>{
      let i=1
      while(i<rows.length-1&&y>rows[i][0])i++
      const [lo,a,r,t=0]=rows[i-1],[hi,b,s,v=0]=rows[i]
      const u=clamp((y-lo)/(hi-lo),0,1)
      return [lerp(a,b,u),lerp(r,s,u),lerp(t,v,u)]
    }
    // The foot follows the bar plane. Set the rim and liquid meniscus
    // independently, then build the actual inner wall inside the lip.
    const point=(a,y,pad=0)=>{
      const [cx,r,tilt]=station(y),p=pt(cx,y,z),radius=k*(r+pad),dz=radius*cos(a)
      const dx=radius*sin(a)
      p.x+=dx
      p.z+=dz
      p.y+=tilt*rise(dx,dz)
      return p
    }
    const skin=(m,lo=first,hi=last,pad=0)=>{
      const rings=[lo,...rows.map(r=>r[0]).filter(y=>y>lo&&y<hi),hi]
      grid(facets,rings.length-1,m,(u,v)=>point(tau*u,rings[Math.round(v*(rings.length-1))],pad))
    }
    const step=(m,y1,y2,r1=0,r2=0)=>{
      grid(facets,1,m,(u,v)=>point(tau*u,v?y2:y1,v?r2:r1))
    }
    const disk=(m,y,pad=0,rise=0)=>{
      const center=pt(station(y)[0],y,z)
      center.y+=rise
      grid(facets,1,m,(u,v)=>center.clone().lerp(point(tau*u,y,pad),v))
    }
    const ring=(m,y,pad=0,width=.87,a0=0,a1=tau)=>{
      nib(arc(a=>point(a,y,pad),a0,a1,Math.max(7,Math.ceil(Math.abs(a1-a0)*facets/tau))),width,m,1)
    }
    // Convert a painted mark into angles on the turned surface, taking
    // account of perspective on both axes. Only the input is in pixels.
    const chart=(x,y,d=0)=>{
      let h=y,a=0
      const t=(x-728)/D
      for(let i=0;i<4;i++){
        const [cx,r,tilt]=station(h)
        a=Math.asin(clamp((x-cx)/((r+d)*Math.hypot(1,t)),-.996,.996))-Math.atan(t)
        h=y+(tilt*rise(sin(a),cos(a))+(408-y)/D*cos(a))*(r+d)
      }
      return point(a,h,d)
    }
    function stroke(coords,w=1,m=pen,d=1.2){
      const curve=new T.CatmullRomCurve3(coords.map(([x,y])=>V(x,y)))
      nib(curve.getPoints((coords.length-1)*4).map(({x,y})=>chart(x,y,d)),w*k,m,1)
    }
    const wash=(m,path,pad=.7,n=8)=>{
      const curve=new T.CatmullRomCurve3(path.map(([y,l,r])=>V(y,l,r)))
      grid(n,3*(path.length-1),m,(u,v)=>{
        const p=curve.getPoint(v)
        return point(lerp(p.y,p.z,u),p.x,pad)
      },false)
    }
    const trace=(m,path,w=1,pad=1.45)=>{
      const curve=new T.CatmullRomCurve3(path.map(([a,y])=>V(a,y)))
      nib(curve.getPoints((path.length-1)*5).map(({x,y})=>point(x,y,pad)),w*k,m,1)
    }
    return {point,skin,step,disk,ring,chart,stroke,wash,trace,station,k}
  }
  return {nib,arc,beam,oval,block,vessel}
}
