import * as T from 'three'
import {glazeColor} from './paint.js'

// Bake visibility once for the static room. Perspective depth catches the
// real props, including unpainted blockers and the overhang of the shelves.
function exposure(groups,source,axis,spreadX,spreadY){
  const side=832,depth=new Float32Array(side*side)
  const inverse=new T.Quaternion().setFromUnitVectors(axis.normalize(),new T.Vector3(0,0,1))
  const v=new T.Vector3()
  const project=(p,i,matrix)=>{
    v.fromBufferAttribute(p,i)
    if(matrix)v.applyMatrix4(matrix)
    v.sub(source).applyQuaternion(inverse)
    return v.set(side*(.5+spreadX*v.x/v.z),side*(.5+spreadY*v.y/v.z),1/v.z)
  }
  for(const group of groups)for(const {geometry:g,material} of group.children){
    const region=material?.userData.region
    if(!region||region==='light')continue
    const p=g.attributes.position,idx=g.index.array
    const points=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++)project(p,i,group.matrixWorld).toArray(points,3*i)
    for(let i=0;i<idx.length;i+=3){
      // Order the corners top to bottom. Thin wires cover a tiny part
      // of their bounds, so rasterize only the span inside each row.
      let l=3*idx[i],m=3*idx[i+1],r=3*idx[i+2]
      if(points[l+1]>points[m+1]){const t=l;l=m;m=t}
      if(points[r+1]<points[m+1]){const t=r;r=m;m=t}
      if(points[l+1]>points[m+1]){const t=l;l=m;m=t}
      const x=points[l],y=points[l+1],z=points[l+2]
      const a=points[m],b=points[m+1],c=points[m+2]
      const u=points[r],w=points[r+1],h=points[r+2]
      if(w<0||y>=side||Math.min(c,h,z)<=0||Math.max(c,h,z)>.14)continue
      const det=(a-x)*(w-y)-(u-x)*(b-y)
      if(Math.abs(det)<.001)continue
      const rise=((c-z)*(w-y)-(h-z)*(b-y))/det
      const minY=Math.max(0,Math.ceil(y)),maxY=Math.min(side-1,w)
      for(let j=minY;j<=maxY;j++){
        const t=(j-y)/(w-y),left=x+(u-x)*t
        const right=j<b||b===w?x+(a-x)*(j-y)/(b-y):a+(u-a)*(j-b)/(w-b)
        const start=Math.max(0,Math.ceil(Math.min(left,right)))
        const end=Math.min(side-1,Math.max(left,right))
        let d=z+(h-z)*t+(start-left)*rise
        for(let k=start;k<=end;k++,d+=rise){
          const at=j*side+k
          depth[at]=Math.max(depth[at],d)
        }
      }
    }
  }
  return (p,i)=>{
    const {x,y,z}=project(p,i)
    if(z<=0)return 0
    let open=0
    const bias=z/(.993-1.3*z)
    // A tent filter keeps slim shadows such as the lamp arm connected.
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
      const ix=Math.round(x)+k,iy=Math.round(y)+j
      if(ix<0||iy<0||ix>=side||iy>=side||depth[iy*side+ix]<bias)open+=(k===0?2:1)*(j===0?2:1)
    }
    return open/16
  }
}

// The tube, its hood and the opening over the sill describe two planes of
// light across the set. Preserve their signed distances through interpolation
// so a coarse cushion and a finely tessellated wall take the same sharp wash.
export function televisionLight(room,tube,receivers){
  const source=tube.localToWorld(new T.Vector3(-9,-1,13))
  const inverse=tube.quaternion.clone().invert()
  const sky=new T.Vector3(-115,228,-31)
  // The top of the phosphor lights the tabletop. The cabinet itself
  // occludes the window, casting a shadow over the tapes underneath.
  const crt=exposure([room],tube.localToWorld(new T.Vector3(-21,28,13)),new T.Vector3(-.83,0,.54),.21,.21)
  const windowLight=exposure([room,tube],sky,new T.Vector3(.38,-.48,.82),.285,.295)
  const surfaces=room.children.filter(o=>o.isMesh&&receivers.has(o.material))
  const v=new T.Vector3(),n=new T.Vector3()
  const rgb=hex=>new T.Color(hex).convertLinearToSRGB().toArray()
  for(const mesh of surfaces){
    const g=mesh.geometry,{position:p,normal}=g.attributes
    const field=new Float32Array(p.count*3),hood=new Float32Array(p.count)
    const swatch=receivers.get(mesh.material)
    const {screen,sky:skyTint,shade}=typeof swatch==='string'?{screen:swatch}:swatch
    const [r,green,b,,dr,dg,db]=mesh.material.userData.pigment
    const dark=shade?rgb(shade):[.065+.62*dr,.053+.56*dg,.05+.51*db]
    const moon=skyTint?rgb(skyTint):[r*.73,green*.85,b*.96]
    glazeColor(mesh,screen??shade)
    // Negative return strength selects the two-source wash in the painter.
    mesh.userData.layers=[...dark,screen?1:0,...moon,-1]
    for(let i=0;i<p.count;i++){
      n.fromBufferAttribute(normal,i)
      v.fromBufferAttribute(p,i).sub(source)
      const range=v.length()
      const rise=-.324*v.x-.022*v.z-v.y
      const facing=n.dot(v)<.04*range
      v.applyQuaternion(inverse)
      hood[i]=Math.min(rise,v.z-.13*range)
      if(screen&&facing&&hood[i]>-12)field[i*3]=crt(p,i)/(1+.00000069*range*range)

      // The face of the set and the lit upholstery return a second, much
      // softer exposure. Let it carry through the direct cast shadows.
      if(screen){
        const near=.34/(1+range*range*.000014)
        const spill=T.MathUtils.smoothstep(-p.getX(i),104,200)
        field[i*3+1]=near*(facing?.78:.34)+spill*(facing?.59:.018)
      }

      v.fromBufferAttribute(p,i).sub(sky)
      const through=sky.x-sky.z*v.x/v.z
      const spill=T.MathUtils.smoothstep(365-Math.abs(through),0,142)
      const side=T.MathUtils.smoothstep(n.x*n.x,.83,.98)
      const open=n.dot(v)<0?windowLight(p,i)*(.74+.26*spill):0
      const bleed=side*(1-T.MathUtils.smoothstep(p.getZ(i),121,235))
      field[i*3+2]=Math.min(114-p.getY(i)-.03*p.getZ(i),30*(Math.max(open,bleed)-.33))
    }
    g.setAttribute('undertone',new T.BufferAttribute(hood,1))
    g.setAttribute('paintLayers',new T.BufferAttribute(field,3))
  }
  return strength=>{
    for(const mesh of surfaces)mesh.userData.glaze[3]=strength
  }
}
