import * as T from 'three'
import { paint, paintLayers, layerColors, glazeColor } from './paint.js'

const {min,max,sin,cos,abs,sqrt,floor,imul}=Math

// Coherent changes in radius at three scales, without a wave or a
// grid direction appearing on the clay surface.
function hash(x,y,z){
  const n=imul(x,73856093)^imul(y,19349663)^imul(z,83492791)
  const a=imul(n^(n>>>15),0x7feb352d)
  return (a^(a>>>16))/2147483648
}
const blend=(a,b,t)=>a+(b-a)*t
const ease=t=>t*t*(3-2*t)
function texture(x,y,z,scale){
  x/=scale;y/=scale;z/=scale
  const i=floor(x),j=floor(y),k=floor(z)
  const u=ease(x-i),v=ease(y-j)
  const row=(a,b)=>blend(hash(i,a,b),hash(i+1,a,b),u)
  return blend(blend(row(j,k),row(j+1,k),v),blend(row(j,k+1),row(j+1,k+1),v),ease(z-k))
}

// Each bank is one continuous cloud volume. Blend neighbouring thermals
// in a narrow band, so the outline can turn sharply between the towers.
// Sample only the small box each billow occupies.
function bankGeometry(thermals,spacing){
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v)
  for(const puff of thermals)for(let a=0;a<3;a++){
    lo[a]=min(lo[a],puff[a]-puff[a+3]-18)
    hi[a]=max(hi[a],puff[a]+puff[a+3]+18)
  }
  const [w,h,d]=hi.map((v,i)=>Math.ceil((v-lo[i])/spacing)+1)
  const plane=w*h,field=new Float32Array(plane*d).fill(18)
  for(const puff of thermals){
    const [x,y,z,rx,ry,rz]=puff,r=min(rx,ry,rz)
    const a=puff.slice(0,3).map((v,i)=>Math.floor((v-puff[i+3]-17-lo[i])/spacing))
    const b=puff.slice(0,3).map((v,i)=>Math.ceil((v+puff[i+3]+17-lo[i])/spacing))
    for(let k=a[2];k<=b[2];k++){
      const dz=(lo[2]+k*spacing-z)/rz
      for(let j=a[1];j<=b[1];j++){
        const dy=(lo[1]+j*spacing-y)/ry
        const row=dy*dy+dz*dz
        for(let i=a[0],p=k*plane+j*w+i;i<=b[0];i++,p++){
          const dx=(lo[0]+i*spacing-x)/rx
          const f=(sqrt(dx*dx+row)-1)*r
          const join=max(0,1-abs(field[p]-f)/7)
          field[p]=min(f,field[p])-1.75*join*join
        }
      }
    }
  }
  // Fluted ridges and fine, chipped edges. All coordinates are in
  // object space so the cracks pick up light as the mass rotates.
  for(let k=1;k<d-1;k++){
    const z=lo[2]+k*spacing
    for(let j=1;j<h-1;j++){
      const y=lo[1]+j*spacing
      for(let i=1,p=k*plane+j*w+1;i<w-1;i++,p++){
        if(abs(field[p])>12)continue
        const x=lo[0]+i*spacing
        const swell=texture(x,y,z,28)
        const hollow=abs(texture(.72*x+.69*y,.72*y-.69*x,z,14))
        field[p]+=6*swell+4.7*(hollow-.37)+1.87*texture(x,y,z,6)
      }
    }
  }

  // Surface nets. Share a single vertex across every face meeting in
  // one grid cell. The vertex sits at the mean of its edge crossings.
  const corners=[0,1,w,w+1,plane,plane+1,plane+w,plane+w+1]
  const stride=[1,w,plane],index=new Uint32Array(field.length),verts=[],faces=[]
  for(let k=0;k<d-1;k++)for(let j=0;j<h-1;j++){
    for(let i=0,p=k*plane+j*w;i<w-1;i++,p++){
      const inside=field[p]<0
      let different=false
      for(let m=1;m<8;m++)if((field[p+corners[m]]<0)!==inside){different=true;break}
      if(!different)continue
      const offset=[0,0,0]
      let count=0
      for(let m=0;m<8;m++)for(let a=0;a<3;a++){
        if(m&(1<<a))continue
        const start=p+corners[m],u=field[start],v=field[start+stride[a]]
        if((u<0)===(v<0))continue
        offset[0]+=m&1
        offset[1]+=(m>>1)&1
        offset[2]+=m>>2
        offset[a]+=u/(u-v)
        count++
      }
      const v=index[p]=verts.length/3
      verts.push(lo[0]+(i+offset[0]/count)*spacing-728,408-lo[1]-(j+offset[1]/count)*spacing,lo[2]+(k+offset[2]/count)*spacing)
      for(let a=0;a<3;a++){
        if((field[p+stride[a]]<0)===inside)continue
        const u=stride[(a+1)%3],t=stride[(a+2)%3]
        const r=index[p-u],s=index[p-u-t],q=index[p-t]
        if(inside)faces.push(v,q,s,v,s,r)
        else faces.push(v,r,s,v,s,q)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// Bind the surface to the thermals that created it. A puff swells at
// the crown and leans downwind as its neighbour starts to subside.
// Overlapping weights carry the original painted shadows with the mass.
function convection(cloud,puffs){
  const bones=puffs.map(([x,y,z],i)=>{
    const b=new T.Bone()
    b.name='Thermal '+(i+1)
    b.position.set(x-728,408-y,z)
    cloud.add(b)
    return b
  })
  const g=cloud.geometry
  const p=g.attributes.position
  const ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4)
  const distance=new Float64Array(5),nearest=new Uint16Array(5)
  const shade=new Float32Array(puffs.length)
  function bind(i,x,y,z){
    distance.fill(Infinity)
    for(let j=0;j<puffs.length;j++){
      const b=puffs[j]
      const dx=(x+728-b[0])/b[3],dy=(408-y-b[1])/b[4],dz=(z-b[2])/b[5]
      shade[j]=.53*dx+.89*dy-.12*dz
      const d=(dx*dx+dy*dy+dz*dz-1)*min(b[3],b[4],b[5])
      let k=4
      if(d>=distance[k])continue
      while(k>0&&d<distance[k-1]){
        distance[k]=distance[k-1]
        nearest[k]=nearest[k-1]
        k--
      }
      distance[k]=d
      nearest[k]=j
    }
    // Fade the weakest weight to zero at the fifth puff, so the
    // influence can change hands without tearing the silhouette.
    let sum=0
    for(let k=0;k<min(4,puffs.length);k++){
      const w=Math.exp((distance[0]-distance[k])/31)*ease(min(1,(distance[4]-distance[k])/32))
      ids[4*i+k]=nearest[k]
      weights[4*i+k]=w
      sum+=w
    }
    if(sum===0)weights[4*i]=sum=1
    let angle=0
    for(let k=0;k<4;k++){
      weights[4*i+k]/=sum
      angle+=weights[4*i+k]*shade[nearest[k]]
    }
    return blend(shade[nearest[0]],angle,.61)
  }
  function attach(){
    g.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
    cloud.bind(new T.Skeleton(bones))
  }
  function billow(a){
    for(let i=0;i<bones.length;i++){
      const [x,y,z,w,h,d]=puffs[i],b=bones[i]
      const phase=.014*x+.009*y-.007*z
      const lift=sin(a-phase)+sin(phase)
      const drift=cos(a-phase)-cos(phase)
      const curl=sin(2*a+2.4*i)-sin(2.4*i)
      b.position.set(x-728+min(w,62)*(.084*drift+.04*curl),
        408-y+min(h,68)*(.14*lift+.042*curl),z+.082*d*drift)
      b.rotation.set(.09*drift,.07*lift,.105*curl-.065*drift)
      b.scale.set(1+.095*drift-.042*curl,1+.105*lift+.055*curl,1-.089*drift)
    }
  }
  return {bind,attach,billow}
}

export function cumulus(parent,name,puffs,shadow=.3,step=3.5){
  const g=bankGeometry(puffs,step)
  const cloud=new T.SkinnedMesh(g,paint('#fcf8f1',{region:'set',shadow:'#f8f7f4',seamInk:.72,spec:0}))
  cloud.name=name
  const {bind,attach,billow}=convection(cloud,puffs)
  // Place shadows according to the underlying mass. The small
  // ripples that catch the nib should never cast their own shadow.
  const n=g.attributes.normal
  paintLayers(g,(x,y,z,i)=>{
    const angle=bind(i,x,y,z)
    const scratch=.28*texture(x,y,z,21)+.11*texture(x,y,z,8)+.048*n.getX(i)
    const limit=typeof shadow==='function'?shadow(x+728,408-y):shadow
    const edge=angle+scratch-limit
    return [.79+.095*cos(.018*x-.016*y),.13,4.5*edge,.28*max(0,edge+.07)]
  })
  layerColors(cloud,'#bdcee9',1,'#94abdf',.8)
  glazeColor(cloud,'#7191ca')
  attach()
  parent.add(cloud)
  return {cloud,billow}
}
