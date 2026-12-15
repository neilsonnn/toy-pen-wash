import {BufferGeometry,BufferAttribute,DynamicDrawUsage,Vector3,Quaternion} from 'three'

export const gravity=4905
const vessels={
  coffee:{pivot:[-117,0,270],fill:113,rim:146,floor:22,segments:72,meniscus:10,meniscusWidth:13,
    wall:[[22,32],[25,42],[31,52],[40,59],[51,63.5],[65,67.5],[85,71.5],[110,76],[142,81.5],[145,82.5],[146,84]]},
  water:{pivot:[247,0,204],fill:174,rim:211,floor:25,segments:60,meniscus:2,
    base:[[60.6,34],[56.6,27.6],[48,24.4]],
    wall:[[34,60],[207,96],[210,97],[211,99]]},
  pot:{pivot:[-383,0,66],fill:85,rim:208,floor:21,segments:64,sealed:true,meniscus:9,meniscusWidth:15,
    base:[[130.7,21],[129.6,13.8],[121.5,8.4],[107,6.4]],
    wall:[[21,130],[138,107],[156,90],[168,86],[208,86]]}
}
const size=25
const count=size*size,center=(count-1)/2
const cells=[],faces=[]
const faceX=new Int32Array(count).fill(-1),faceZ=faceX.slice()
const column=i=>i%size-(size-1)/2
const row=i=>Math.floor(i/size)-(size-1)/2
const inside=i=>Math.hypot(column(i),row(i))<size/2
for(let i=0;i<count;i++){
  if(!inside(i))continue
  cells.push(i)
  if(i%size<size-1&&inside(i+1))faceX[i]=faces.push([i,i+1])-1
  if(inside(i+size))faceZ[i]=faces.push([i,i+size])-1
}

// Follow the inside of each Blender lathe. A little overlap keeps the
// glass/water interface closed even between adjacent facets.
function wallRadius(wall,h,overlap=.6){
  for(let i=1;i<wall.length;i++){
    const [a,ra]=wall[i-1],[b,rb]=wall[i]
    if(h<=b)return ra+(rb-ra)*(h-a)/(b-a)+overlap
  }
  return wall.at(-1)[1]+overlap
}

// Interpolate the fixed grid onto concentric rings. Renormalize the
// samples that straddle the wall so the meniscus can move up the sides.
const rings=11
function surface(vessel,heights){
  const {segments:n,wall,pivot:[cx,,cz],base,sealed,meniscus,meniscusWidth}=vessel
  const radius=wallRadius(wall,vessel.fill+meniscus)
  const rimHeights=new Float32Array(n)
  const rimRadii=new Float32Array(n)
  // Subdivide only the contact strip. The wave grid and the samples
  // that drive a pour stay at their original resolution.
  const arc=Array.from({length:meniscusWidth?7:0},(_,i)=>{
    const angle=(1-(1-(i+1)/8)**1.5)*Math.PI/2
    return {rise:1-Math.cos(angle),gap:1-Math.sin(angle)}
  })
  const rows=rings+arc.length
  // Include the shoulder bends in the closed pot even when a steep
  // wave climbs into its narrower neck.
  const bends=sealed?wall.slice(1,-1).reverse():[]
  const skirts=(base?.length??0)+bends.length
  const bottom=1+n*(rows+1+skirts)
  const geometry=new BufferGeometry()
  const position=new BufferAttribute(new Float32Array((base?bottom+1:1+n*rows)*3),3)
  geometry.setAttribute('position',position.setUsage(DynamicDrawUsage))
  const index=[],samples=[]
  for(let j=0;j<n;j++){
    const theta=2*Math.PI*j/n,u=Math.cos(theta),v=-Math.sin(theta)
    const column=[]
    const a=j+1,b=(j+1)%n+1
    index.push(0,a,b)
    for(let k=1;k<rows+(base?skirts+1:0);k++){
      const i=(k-1)*n
      index.push(i+a,i+a+n,i+b,i+b,i+a+n,i+b+n)
    }
    if(base){
      index.push(bottom,bottom-n-1+b,bottom-n-1+a)
      for(const [k,[r,h]] of base.entries()){
        position.setXYZ(a+n*(rows+1+bends.length+k),cx+r*u,h,cz+r*v)
      }
    }
    for(let k=rings;k>=1;k--){
      const d=(size-1)/2
      const px=d+d*u*k/rings,pz=d+d*v*k/rings
      const i=Math.floor(px)+size*Math.floor(pz)
      const fx=px%1,fz=pz%1
      const taps=[[i,(1-fx)*(1-fz)],[i+1,fx*(1-fz)],[i+size,(1-fx)*fz],[i+size+1,fx*fz]]
        .filter(([q,w])=>w&&inside(q))
      const total=taps.reduce((s,t)=>s+t[1],0)
      for(const t of taps)t[1]/=total
      column.push(taps)
    }
    samples.push({u,v,column,head:0})
  }
  if(base)position.setXYZ(bottom,cx,base.at(-1)[1],cz)
  geometry.setIndex(index)
  function sampleRim(){
    for(let j=0;j<n;j++){
      let y=meniscus
      for(const [i,w] of samples[j].column[0])y+=heights[i]*w
      rimHeights[j]=y
    }
  }
  function publish(){
    position.setXYZ(0,cx,heights[center],cz)
    for(let j=0;j<n;j++){
      const {u,v,column}=samples[j]
      let reach=0,limit=Infinity
      for(let k=rings;k>=1;k--){
        let h=0
        if(k!==rings){
          for(const [i,w] of column[rings-k])h+=heights[i]*w
        }else{
          // Keep the crest above the lip while it flows out. The
          // outgoing sheet samples precisely this same ring.
          h=rimHeights[j]
          // Let only the very tip enter the porcelain. The overlap used
          // behind clear glass would bury the steep end of the curve.
          const overlap=meniscusWidth&&!sealed&&h<vessel.rim ? .005 : .6
          reach=wallRadius(wall,h,overlap)
          rimRadii[j]=reach
          // Two very close rings separate side and top normals without
          // opening a slit for rays traveling along the glass.
          if(base){
            const r=wallRadius(wall,h-.3)
            position.setXYZ(j+1+n*rows,cx+r*u,h-.3,cz+r*v)
            let y=h-.3
            for(let b=0;b<bends.length;b++){
              y=Math.min(y-.2,bends[b][0])
              const side=wallRadius(wall,y)
              position.setXYZ(j+1+n*(rows+1+b),cx+side*u,y,cz+side*v)
            }
          }
        }
        // Make room for a broad inner curve even when it spans more
        // than one interval of the simulation grid.
        const shoulder=k===rings ? reach : reach-(meniscusWidth ?? reach/rings)
        let radial=k===rings ? reach : shoulder*k/(rings-1)
        if(meniscusWidth&&k===rings-1){
          // The gap to the tapered wall closes quadratically at the
          // contact line. Interpolate the wave at the shoulder first.
          const edgeHeight=rimHeights[j]-meniscus
          let inner=0
          for(const [i,w] of column[2])inner+=heights[i]*w
          h=edgeHeight+(inner-edgeHeight)*Math.min(1,meniscusWidth*rings/(2*reach))
          const wallStart=Math.min(reach,wallRadius(wall,h,0))
          radial=Math.min(limit,radial,wallStart-.1)
          const rise=rimHeights[j]-h
          for(const [i,p] of arc.entries()){
            const y=h+rise*p.rise
            const side=rise>0?wallRadius(wall,y,0):reach
            const x=side-(wallStart-radial)*p.gap
            position.setXYZ(j+1+n*(k+i),cx+x*u,y,cz+x*v)
          }
        }
        const r=Math.min(limit,radial,wallRadius(wall,h))
        const row=k===rings?rows:k
        position.setXYZ(j+1+n*(row-1),cx+r*u,h,cz+r*v)
        limit=r-.1
      }
    }
    position.needsUpdate=true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
  return {geometry,publish,sampleRim,samples,rimHeights,rimRadii,radius}
}

// Linear shallow water on a staggered disk. Each interior face owns one
// horizontal speed. Transfer equal volumes between its neighbors, with
// no through-flow at the wall. Only overflow can lower the mean fill.
export function createCoffeeFluid(onSpill,kind='coffee'){
  const vessel=vessels[kind]
  const pivot=new Vector3(...vessel.pivot)
  const h=new Float64Array(count),speed=new Float64Array(faces.length)
  const {geometry,publish:writeSurface,sampleRim,samples,rimHeights,rimRadii,radius}=surface(vessel,h)
  const visibleRim=rimHeights.slice()
  let pending=false
  function publish(){
    if(!pending)return
    visibleRim.set(rimHeights)
    writeSurface()
    version++
    pending=false
  }
  const {rim,wall,sealed}=vessel
  const spacing=2*radius/size,area=spacing*spacing
  const x=i=>column(i)*spacing,z=i=>row(i)*spacing
  const filtered=new Vector3(),motion=new Vector3(),force=new Vector3(),inverse=new Quaternion()
  const slope=new Vector3(),rest=new Vector3()
  let active=false,version=0,level,still
  function reset(){
    level=vessel.fill
    h.fill(level)
    speed.fill(0)
    filtered.set(0,0,0)
    rest.set(0,0,0)
    still=0
    active=false
    sampleRim()
    pending=true
    publish()
  }

  // The face velocities one ring in still contain the incident wave.
  // At the outermost cell the no-flow wall boundary has already reflected it.
  const lip=wallRadius(wall,rim),span=2*Math.PI*lip/samples.length
  function spill(dt,root,velocity,omega,g){
    const n=samples.length
    // A resting tilted vessel drains the shallow tail of the wave down
    // to the lowest lip. Take this slow part from the mean hydrostatic
    // fill to avoid a permanent sub-cell trickle at the wall.
    const excess=level+radius*slope.length()-rim
    const settling=still>1&&excess>0
    let dry=0,weight=0
    for(const [j,s] of samples.entries()){
      let height=0
      for(const [i,w] of s.column[0])height+=h[i]*w
      if(settling)height=level+radius*(s.u*slope.x+s.v*slope.z)
      s.head=Math.max(0,height-rim)
      if(s.head<.4){s.head=0;dry=j}
      weight+=s.head**1.5
    }
    if(!weight)return false
    const drain=settling?Math.min(excess,dt*(2+excess*3)):0
    if(drain){
      for(const i of cells)h[i]-=drain
      level-=drain
    }
    // Drain each connected arc separately, including one crossing angle zero.
    // Its flux, first moment and second moment set the cross-section of
    // the outgoing sheet. Never average two opposed crests into a single jet.
    let volume=0,along=0,spread=0,radial=0,tangent=0,rise=0
    for(let k=1;k<=n;k++){
      const j=(dry+k)%n,s=samples[j]
      const {head}=s
      if(head){
        const {u,v}=s
        let vx=0,vz=0
        for(const [i,w] of s.column[1]){
          vx+=w*((speed[faceX[i]]??0)+(speed[faceX[i-1]]??0))*.5
          vz+=w*((speed[faceZ[i]]??0)+(speed[faceZ[i-size]]??0))*.5
        }
        // Convert pressure head to kinetic energy at the free edge.
        // Discharge and launch use the same speed and the same time step.
        const out=Math.hypot(Math.max(0,u*vx+v*vz),.62*Math.sqrt(2*g*head))
        const supply=Math.max(0,level-vessel.floor-15)*area*cells.length
        const amount=drain?drain*area*cells.length*head**1.5/weight:
          Math.min(supply,span*head*out*dt,head*area*.64)
        if(!drain){
          for(const [i,w] of s.column[0])h[i]-=w*amount/area
          level-=amount/(area*cells.length)
        }
        volume+=amount
        along+=k*amount
        spread+=k*k*amount
        radial+=out*amount
        tangent+=(v*vx-u*vz)*amount
        const climb=(rim+head+vessel.meniscus-rimHeights[j])/dt
        rise+=Math.min(out*.64,Math.max(0,climb))*amount
      }
      if(!volume||(head&&k<n))continue
      const mean=along/volume,theta=(dry+mean)*2*Math.PI/n
      const u=Math.cos(theta),v=-Math.sin(theta)
      const speedOut=radial/volume
      const width=Math.min(lip*1.24,2*span*Math.sqrt(Math.max(0,spread/volume-mean*mean)+1/12))
      const q=root.quaternion
      const axis=new Vector3(u,0,v).applyQuaternion(q)
      const side=new Vector3(v,0,-u).applyQuaternion(q)
      const section=volume/(speedOut*dt)
      const thickness=section/(Math.PI*width)
      const arm=new Vector3(0,rim+thickness,0).applyQuaternion(q).addScaledVector(axis,lip)
      const point=pivot.clone().applyQuaternion(q).add(root.position).add(arm)
      const jet=new Vector3(0,rise/volume,0).applyQuaternion(q)
        .addScaledVector(axis,speedOut).addScaledVector(side,tangent/volume)
        .add(velocity).add(new Vector3().crossVectors(omega,arm))
      // rimHeights is read only for the attached end after publish().
      onSpill?.(point,jet,volume,{side,axis,lip,width,thickness,spacing:speedOut*dt,
        rimHeights,rim,angle:theta,toDrawing:root.toDrawing})
      volume=along=spread=radial=tangent=rise=0
    }
    return true
  }
  function step(dt,root,velocity,omega,display=true){
    if(!(dt>0&&dt<=.1))return
    // Velocity at the liquid's center includes the lever from the pick
    // pivot. Filter the short impulses from contacts before differentiating.
    inverse.copy(root.quaternion).invert()
    motion.set(0,(level+vessel.floor)*.5,0).applyQuaternion(root.quaternion)
    motion.crossVectors(omega,motion).add(velocity)
    const blend=1-Math.exp(-dt/.045)
    force.subVectors(filtered,motion).multiplyScalar(blend/dt)
    filtered.lerp(motion,blend)
    force.y-=gravity
    force.applyQuaternion(inverse)
    const g=Math.min(1.75*gravity,Math.max(.3*gravity,-force.y))
    force.y=0
    force.clampLength(0,gravity*1.5)
    slope.copy(force).divideScalar(g)
    still=motion.lengthSq()<4&&omega.lengthSq()<.0001?still+dt:0
    if(still>1){
      // Preserve a wet layer at the shallow end of the disk.
      const rise=Math.min(level-vessel.floor-11,(vessel.rim-vessel.floor-11)*.5)
      slope.clampLength(0,rise/radius)
      force.copy(slope).multiplyScalar(g)
    }
    if(!active&&slope.distanceToSquared(rest)<1e-6)return
    const depth=Math.min(49,(level-vessel.floor)*.62)
    const steps=Math.ceil(dt*240),t=dt/steps
    const damping=Math.exp(-3.8*t)
    let fastest=0
    for(let sub=0;sub<steps;sub++){
      for(let j=0;j<faces.length;j++){
        const [a,b]=faces[j]
        const push=b-a===1?force.x:force.z
        speed[j]=damping*(speed[j]+t*(push-g*(h[b]-h[a])/spacing))
      }
      for(let j=0;j<faces.length;j++){
        const [a,b]=faces[j]
        const tilt=b-a===1?slope.x:slope.z
        const transfer=t/spacing*(speed[j]*depth-60*((h[b]-h[a])/spacing-tilt))
        h[a]-=transfer
        h[b]+=transfer
        fastest=Math.max(fastest,Math.abs(speed[j]))
      }
    }
    // A violent throw can run the thin side dry. Reduce wave amplitude
    // around the same mean, preserving the volume remaining in the cup.
    let low=level,high=level,residual=0
    for(const i of cells){
      low=Math.min(low,h[i])
      high=Math.max(high,h[i])
      residual=Math.max(residual,Math.abs(h[i]-level-x(i)*slope.x-z(i)*slope.z))
    }
    const ceiling=sealed?rim-1-vessel.meniscus:rim+22
    const scale=Math.min(1,(level-vessel.floor-10)/(level-low),(ceiling-level)/(high-level))
    if(scale<1){
      for(const i of cells)h[i]=level+(h[i]-level)*scale
      for(let j=0;j<speed.length;j++)speed[j]*=scale
    }
    const spilling=!sealed&&spill(dt,root,velocity,omega,g)
    active=fastest>.5||residual>.1||spilling
    if(!active){
      rest.copy(slope)
      for(const i of cells)h[i]=level+x(i)*slope.x+z(i)*slope.z
      speed.fill(0)
    }
    sampleRim()
    pending=true
    if(display)publish()
  }
  reset()
  return {geometry,rimHeights:visibleRim,rimRadii,step,publish,reset,get level(){return level},get active(){return active},get version(){return version}}
}
