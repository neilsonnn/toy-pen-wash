import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Mesh,Vector3} from 'three'
import {gravity} from './coffee-fluid.js'

// Each physics tick adds a cross-section of fluid at the moving rim.
// Its centre is a ballistic particle. Sweep the skin over neighbouring
// sections, letting the flat sheet contract into a thread as it falls.
const sides=16
// Surface tension / density in drawing units cubed per second squared.
const cohesion=.072/1000*500**3
const circle=Array.from({length:sides},(_,j)=>{
  const a=j*2*Math.PI/sides
  return [Math.cos(a),Math.sin(a)]
})

function skin(rows){
  const geometry=new BufferGeometry()
  const p=new BufferAttribute(new Float32Array(rows*sides*3),3)
  geometry.setAttribute('position',p.setUsage(DynamicDrawUsage))
  // Pass the local sheet thickness to the wash with the moving vertices.
  geometry.setAttribute('undertone',new BufferAttribute(new Float32Array(rows*sides),1))
  const index=[]
  for(let i=0;i<rows-1;i++){
    for(let j=0;j<sides;j++){
      const a=i*sides+j,b=i*sides+(j+1)%sides
      index.push(a,b,a+sides,b,b+sides,a+sides)
    }
  }
  geometry.setIndex(index)
  return geometry
}

export function createStream(scene,material,impact){
  const mesh=new Mesh(skin(128),material)
  mesh.visible=false
  scene.add(mesh)
  const drops=[]
  const exchange=new Vector3(),gap=new Vector3()
  let tick=0
  function emit(position,velocity,volume,section){
    // Match only across successive ticks and the same part of the rim.
    // A wave can overflow on two sides of a cup at once.
    let older=null,best=.91
    for(let i=drops.length-1;i>=0;i--){
      const other=drops[i]
      if(other.tick<tick-1)break
      if(other.tick===tick||other.newer)continue
      const alignment=section.axis.dot(other.axis)
      if(alignment>best){best=alignment;older=other}
    }
    const d={position,velocity,volume,...section,tick,age:0,neck:0,older,newer:null}
    if(older)older.newer=d
    drops.push(d)
  }
  function detach(d){
    d.older.newer=null
    d.older=null
    d.neck=0
  }
  function step(dt,hitsSaucer){
    tick++
    // Viscosity damps sharp differences between neighbours. Apply the
    // exchange in equal and opposite impulses to preserve momentum.
    for(const d of drops){
      const a=d.older
      if(!a)continue
      exchange.subVectors(a.velocity,d.velocity).multiplyScalar((1-Math.exp(-dt*53))/(a.volume+d.volume))
      // The free ends retract as surface tension pulls on the neck.
      // Bound the impulse so a fine strand cannot reverse in one step.
      const distance=gap.subVectors(a.position,d.position).length()
      if(distance>0&&d.age>.025){
        const radius=Math.sqrt(Math.min(a.volume,d.volume)/(Math.PI*distance))
        const impulse=2*Math.PI*radius*cohesion*dt*(1-d.neck)
        const pull=Math.min(impulse/(a.volume*d.volume*distance),.08/(dt*(a.volume+d.volume)))
        exchange.addScaledVector(gap,pull)
      }
      a.velocity.addScaledVector(exchange,-d.volume)
      d.velocity.addScaledVector(exchange,a.volume)
    }
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i],{position:p,velocity:v}=d
      d.age+=dt
      const landing=(v.y+Math.sqrt(v.y*v.y+2*gravity*Math.max(0,p.y)))/gravity
      const t=Math.min(landing,dt)
      gap.copy(p)
      p.addScaledVector(v,t)
      p.y-=.5*gravity*t*t
      v.y-=gravity*t
      // Porcelain intercepts the stream before it reaches the cloth.
      const blocked=hitsSaucer(gap,p)
      if(blocked||p.y<=.01){
        if(!blocked)impact(d)
        if(d.older)detach(d)
        if(d.newer)detach(d.newer)
        drops.splice(i,1)
      }
    }
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i],a=d.older
      if(!a)continue
      const length=d.position.distanceTo(a.position)
      const volume=Math.min(a.volume,d.volume)
      // Coalesce a retracting tip. Keep both its mass and its momentum.
      if(d.age>.07&&length<.45*Math.cbrt(volume)){
        const fraction=d.volume/(d.volume+a.volume)
        a.position.lerp(d.position,fraction)
        a.velocity.lerp(d.velocity,fraction)
        a.volume+=d.volume
        a.newer=d.newer
        if(d.newer)d.newer.older=a
        drops.splice(i,1)
        continue
      }
      // A thin filament can pinch off either from stretching or from
      // capillary instability. Its characteristic time scales as r^(3/2).
      const radius=Math.sqrt(volume/(Math.PI*length))
      const stretch=length/(2*Math.PI*radius)
      const elapsed=d.age/(3*Math.sqrt(radius**3/cohesion))
      d.neck=Math.min(1,d.age/.044)*Math.min(1,Math.max(stretch,elapsed))**3
      if(d.neck>=1)detach(d)
    }
  }

  const tangent=new Vector3(),side=new Vector3(),up=new Vector3(),point=new Vector3()
  const middle=new Vector3(),forward=new Vector3(),projected=new Vector3()
  let positions,depth,row
  function ring(width,height,offset,curvature=0){
    let index=row*sides
    depth.fill(2*Math.min(width,height),index,index+sides)
    for(const [u,v] of circle){
      const arc=u*width*curvature
      const x=curvature?Math.sin(arc)/curvature:u*width
      const z=curvature?(Math.cos(arc)-1)/curvature:0
      point.copy(middle).addScaledVector(side,x).addScaledVector(up,v*height)
        .addScaledVector(tangent,offset+z)
      positions.setXYZ(index++,point.x,point.y,point.z)
    }
    row++
  }
  // Reattach the open end to the interpolated meniscus each tick. The
  // top follows its actual height and the underside hugs the lip.
  function mouth(d){
    const {rimHeights:h,angle,lip,width,rim,thickness}=d
    let index=row*sides
    depth.fill(thickness,index,index+sides)
    for(const [u,v] of circle){
      const arc=u*width/lip
      const sample=(angle+arc+2*Math.PI)*h.length/(2*Math.PI)
      const j=Math.floor(sample),t=sample-j
      const wave=h[j%h.length]*(1-t)+h[(j+1)%h.length]*t
      const y=(v>=0?Math.max(0,wave-rim):0)-thickness
      point.copy(middle).addScaledVector(side,Math.sin(arc)*(lip-1))
        .addScaledVector(tangent,Math.cos(arc)*(lip-1)-lip)
        .addScaledVector(up,y)
      positions.setXYZ(index++,point.x,point.y,point.z)
    }
    row++
  }
  function draw(){
    mesh.visible=drops.length>0
    if(!mesh.visible)return
    // Each disconnected section needs up to two pairs of rounded caps.
    let rows=drops.length
    for(const d of drops){
      if(!d.newer)rows+=2
      if(!d.older)rows+=2
      else if(d.neck>.1)rows++
    }
    if(rows*sides>mesh.geometry.attributes.position.count){
      mesh.geometry.dispose()
      mesh.geometry=skin(rows*2)
    }
    const geometry=mesh.geometry
    positions=geometry.attributes.position
    depth=geometry.attributes.undertone.array
    row=0
    for(const start of drops){
      if(start.newer)continue
      for(let d=start;d;d=d.older){
        const first=row*sides
        const {newer,older,position:p}=d
        const a=newer?.position??p,b=older?.position??p
        const length=(p.distanceTo(a)+p.distanceTo(b))/(newer&&older?2:1)
        const lone=!newer&&!older
        const spread=Math.exp(-d.age*32)
        const spacing=Math.max(.82*d.spacing,length)
        const volume=newer&&older ? .25*(newer.volume+2*d.volume+older.volume) : d.volume
        const radius=Math.sqrt(volume/(Math.PI*spacing))
        const bead=Math.cbrt(.75*d.volume/Math.PI)
        middle.copy(p)
        if(newer&&older)middle.multiplyScalar(.5).addScaledVector(a,.25).addScaledVector(b,.25)
        // The root follows the curvature of the actual lip. Farther
        // downstream the frame follows the strand's axis, not the
        // particle velocity (which also includes the cup's velocity).
        forward.subVectors(b,a).normalize()
        if(lone)forward.copy(d.velocity).normalize()
        tangent.copy(forward).lerp(d.axis,spread).normalize()
        side.copy(d.side).addScaledVector(tangent,-d.side.dot(tangent)).normalize()
        up.crossVectors(tangent,side).normalize()
        const pinch=Math.max(d.neck,newer?.neck??0)
        const wide=lone?bead:radius+(bead-radius)*pinch
        const width=wide+(d.width-wide)*spread
        const height=lone?bead+(d.thickness-bead)*spread:wide*wide/width
        const bend=spread/d.lip
        const end=lone?bead:Math.min(bead,height)
        // Repeated poles form degenerate triangles across separate jets.
        if(!d.age){
          ring(0,0,-3)
          mouth(d)
          ring(width,d.thickness,.5*d.spacing,bend)
        }else{
          if(!newer){
            ring(0,0,-end)
            ring(width*.76,height*.76,-end*.68,bend)
          }
          ring(width,height,0,bend)
        }
        if(d.neck>.1){
          middle.lerpVectors(p,b,.5)
          const waist=radius*(1-d.neck)
          ring(waist,waist,0)
        }
        if(!older){
          ring(width*.74,height*.74,end*.67,bend)
          ring(0,0,end)
        }
        // Let the attached sheet follow the held drawing, fading back
        // to its world trajectory before it lands. Never move the actual
        // simulated particles or their cloth impacts.
        if(d.toDrawing&&d.age<.16){
          const t=Math.min(1-d.age/.16,Math.max(0,p.y/60))
          const weight=t*t*(3-2*t)
          for(let i=first;i<row*sides;i++){
            point.fromBufferAttribute(positions,i)
            point.lerp(projected.copy(point).applyMatrix4(d.toDrawing),weight)
            positions.setXYZ(i,point.x,point.y,point.z)
          }
        }
      }
    }
    geometry.setDrawRange(0,(row-1)*sides*6)
    positions.needsUpdate=true
    geometry.computeVertexNormals()
  }
  function reset(){
    mesh.visible=false
    drops.length=0
    tick=0
  }
  return {emit,step,draw,reset,get active(){return drops.length>0}}
}
