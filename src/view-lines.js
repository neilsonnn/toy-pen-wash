// Facial corrections laid out on a front (X,Y) or profile (Z,Y) drawing.
// Project each pen path onto the actual skin once, in head bind space.
// Positive azimuth looks at the character's left cheek. One set of marks
// serves both sides, independently of the pose, scale and camera projection.
import * as T from 'three'
import { brush, ink } from './paint.js'
import { portraitView } from './portrait-view.js'

const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {sin,cos,PI}=Math

function faceSurface(scene,head){
  // The two skin batches include the head in the same space as
  // the rest of the body. Project onto the neutral skull at its pivot.
  const isSkin=o=>o.isMesh && o.material.userData.region==='skin'
  let face
  scene.traverse(o=>{
    if(face||!o.isSkinnedMesh||!isSkin(o))return
    const index=o.skeleton.bones.indexOf(head)
    if(index<0)return
    face=new T.Mesh(o.geometry,o.material)
    face.matrixWorld.multiplyMatrices(o.skeleton.boneInverses[index],o.bindMatrix)
  })
  return face
}

// Every window is one draw call across all its pen lifts. A position morph
// collapses each ring to its centre so the line thins into the next drawing
// without alpha blending or interfering with the pigment ID render target.
function nib(variable=true){
  const pos=[], axis=[], indices=[], rings=[]
  function path(points,radius){
    if(points.length<2)return
    const curve=new T.CatmullRomCurve3(points)
    const steps=4*(points.length-1)
    if(variable)rings.push({start:pos.length/3,count:(steps+1)*5,step:5,sides:5})
    const frame=curve.computeFrenetFrames(steps,false)
    for(let j=0;j<=steps;j++){
      const t=j/steps
      const p=curve.getPointAt(t)
      let size=radius
      if(Array.isArray(radius)){
        const x=t*(radius.length-1),i=Math.min(Math.floor(x),radius.length-2)
        size=T.MathUtils.lerp(radius[i],radius[i+1],x-i)
      }
      const width=size*(.025+.975*Math.pow(sin(PI*t),.62))*(1+.14*sin(11*t+.6))
      const offset=pos.length/3
      for(let k=0;k<5;k++){
        const a=2*PI*k/5
        const q=p.clone().addScaledVector(frame.normals[j],width*cos(a))
          .addScaledVector(frame.binormals[j],width*sin(a))
        axis.push(p.x,p.y,p.z)
        pos.push(q.x,q.y,q.z)
        if(j){
          const i=offset+k, next=offset+(k+1)%5
          indices.push(i-5,next-5,i,i,next-5,next)
        }
      }
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.morphAttributes.position=[new T.Float32BufferAttribute(axis,3)]
    if(variable){
      g.userData.penMorph=true
      g.userData.strokeRings=rings
    }
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  return {path,finish}
}

// Procedurally sculpted heads can draw directly in their own curved
// coordinate chart. The stroke buffers are built once before rig cloning.
export function viewDrawing(head,material,name,window){
  const pen=nib(!window.fixedWidth)
  function path(map,points,width){
    const knots=points.map(([angle,y])=>V(angle,y))
    const curve=new T.CatmullRomCurve3(knots)
    pen.path(curve.getPoints((points.length-1)*4).map(({x,y})=>V(...map(x,y,2.29))),width)
  }
  function finish(){
    const mesh=new T.Mesh(pen.finish(),material)
    mesh.name='View ink / '+name
    mesh.userData.inkWindow=window
    mesh.visible=!!window.defaultOn
    head.add(mesh)
    return mesh
  }
  return {path,finish}
}

function drawings(surface,id){
  const layers=[]
  const ray=new T.Raycaster()
  const unit=id==='suit'?1:.113
  const color=ink(id==='suit'?'#342735':'#623b46')
  for(const side of [1,-1]){
    function sheet(name,from,to,profile=false,variable=true){
      const pen=nib(variable)
      layers.push({name,side,from,to,pen})
      // Author the full stroke in the drawing plane first. The depth sample
      // follows nose breaks and the facets of the lower jaw between knots.
      return (r,...pts)=>{
        const curve=new T.CatmullRomCurve3(pts.map(([u,v])=>V(u,v)))
        const points=[]
        for(const {x:u,y:v} of curve.getPoints((pts.length-1)*2)){
          if(profile){
            ray.ray.origin.set(95*unit*side,v,u)
            ray.ray.direction.set(-side,0,0)
          }else{
            ray.ray.origin.set(u*side,v,110*unit)
            ray.ray.direction.set(0,0,-1)
          }
          const hit=ray.intersectObject(surface,false)[0]
          if(hit)points.push(hit.point.addScaledVector(ray.ray.direction,-unit*.77))
        }
        pen.path(points,unit*r)
      }
    }

    if(id==='suit'){
      const front=sheet('Brow and nose pad',-21,32)
      front(.52,[7.9,-13],[7.2,-17],[5.5,-21])
      front(.54,[5.3,-24.4],[4.8,-26],[4.7,-30])
      front(.43,[12,-39.6],[14.4,-41.8],[15.7,-42.5])
      // The near brow takes the weight of the spectacles on the turn.
      const turn=sheet('Bridge and cheek',17,65)
      turn(.74,[5,-20.4],[4.8,-26.6],[4.05,-30.7],[3.3,-32.6])
      turn(.56,[2.2,-35.1],[3,-36.6],[4.9,-37.2])
      turn(.61,[19,-22.7],[22.3,-21.4],[24.9,-19.3])
      turn(.46,[21.6,-25.2],[23.7,-24.4])
      turn(.48,[18.1,-48.3],[17,-51.1],[15.2,-53.4])
      const cheek=sheet('Malar plane',50,92,true)
      cheek(.58,[32,-23.1],[28.4,-21.7],[26,-19.7])
      cheek(.42,[26.8,-25.5],[24.9,-24.4])
      cheek(.53,[22.4,-36.1],[19.6,-35.2],[17.8,-34.4])
      cheek(.62,[43.1,-39.1],[41,-39.3],[39.5,-38.4])
      const jaw=sheet('Jaw turn',70,118,true)
      jaw(.75,[11.2,-27.4],[10.9,-32],[11.2,-36.4],[12.8,-39.7])
      jaw(.55,[15.8,-44.1],[20.1,-48.9],[23.3,-51.1])
      jaw(.66,[28.4,-56],[31.5,-58.6],[35.2,-61])
      jaw(.46,[18.2,-43.2],[21.5,-45.3])
      jaw(.38,[20.3,-42.7],[22.7,-44.1])
      const ear=sheet('Ear and rear jaw',91,154,true)
      ear(.74,[.3,-11.2],[.9,-15.2],[2.3,-18.2])
      ear(.54,[3.8,-19.3],[5.2,-20.2],[7.2,-20.2])
      ear(.59,[-4.8,-28.4],[-1.3,-31.6],[1,-36.3],[3.1,-38.7])
      ear(.42,[-4.8,-32.2],[-2.3,-35.1])
    }else{
      // Keep the face clear in profile. Only the resting lower lid and
      // nape need reinforcement as they turn away from the light.
      const front=sheet('Lower lid',-8,28,false,false)
      front(.32,[2.88,-2.09],[3.26,-2.11],[3.66,-2.02])
      const turn=sheet('Angle of jaw',56,111,true)
      turn(.44,[1.01,-4.04],[1.34,-4.68],[1.512,-5.08])
      const chin=sheet('Chin return',53,119,true)
      chin(.35,[4.51,-8.88],[3.74,-8.363],[3.04,-7.76],[2.21,-7.085])
      const ear=sheet('Nape',96,155,true)
      ear(.43,[-1.09,-3.29],[-1.09,-3.86],[-.92,-4.13])
    }
  }
  return layers.map(({pen,...window})=>({...window,geometry:pen.finish(),color}))
}

export function viewLines(scene,camera,id){
  const heads=[]
  scene.traverse(o=>{if(o.isBone&&o.name.toLowerCase()==='head')heads.push(o)})
  if(!heads.length)return ()=>{}
  const projected=['dress','suit'].includes(id)
  const layers=projected?drawings(faceSurface(scene,heads[0]),id):[]
  const actors=heads.map(head=>{
    layers.forEach(({geometry,color,name,side,from,to})=>{
      const mesh=new T.Mesh(geometry,color)
      mesh.name='View ink / '+name+(side===1?' L':' R')
      mesh.userData.inkWindow={side,from,to,orbit:name==='Lower lid'}
      head.add(mesh)
    })
    return {head,portrait:portraitView(head,id),strokes:head.children.filter(o=>o.userData.inkWindow)}
  }).filter(a=>a.strokes.length||a.portrait)
  if(!actors.length)return ()=>{}
  const eye=V(), origin=V(), rotation=new T.Quaternion()
  function update(enabled=brush.viewAware.value,view=camera){
    for(const {head,strokes,portrait} of actors){
      if(view.isOrthographicCamera)view.getWorldDirection(eye).negate()
      else view.getWorldPosition(eye).sub(head.getWorldPosition(origin)).normalize()
      eye.applyQuaternion(head.getWorldQuaternion(rotation).invert())
      portrait?.(eye)
      const yaw=Math.atan2(eye.x,eye.z)*180/PI
      const level=1-T.MathUtils.smoothstep(Math.abs(eye.y),.6,.89)
      for(const stroke of strokes){
        const {side,from,to,fade=8,defaultOn=false,pressure:pose=1}=stroke.userData.inkWindow
        const envelope=Math.min(side*yaw-from,to-side*yaw)
        const pressure=enabled?pose*level*T.MathUtils.smoothstep(envelope,0,fade):Number(defaultOn)
        stroke.visible=pressure>.03
        stroke.morphTargetInfluences[0]=1-pressure
      }
    }
  }
  update()
  return update
}
