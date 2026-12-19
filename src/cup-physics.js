import {Matrix4,Quaternion,Vector3} from 'three'
import models from './coffee-model.json' with {type:'json'}
import {loadRapier} from './rapier.js'

const timestep=1/120,units=500
// Free motion uses the Cornell grab spring and release damping.
const free={drag:.18,spin:.52,heldSpin:8,spring:22,speed:8,gain:.36,limit:1.2}
const assisted={drag:.65,spin:7,heldSpin:4,spring:32,speed:4.5,gain:.29,limit:.65}
const vertical=new Vector3(0,1,0),zero=new Vector3()
const unitScale=new Vector3(1,1,1)
const shells={
  coffee:{radius:50,parts:[['Cup'],['Cup handle']]},
  water:{radius:62,parts:[['Tumbler']]},
  bottle:{radius:62,parts:[['Bottle',2,175],['Bottle',170,240],['Bottle',238],['Stopper']]},
  // Split the glass at the shoulder and the grip at its bends so the
  // spout and handle don't fill the empty space beneath them.
  pot:{radius:115,parts:[
    ['Pouring pot',2,158],['Pouring pot',156],['Copper lid'],['Finial stem'],['Finial'],
    ['Pot handle',0,120],['Pot handle',105,181],['Pot handle',166]
  ]}
}

// Rapier works in metres. Each vessel's origin is its point of contact
// with the table, while the Blender export stores world-space vertices.
export async function createCupPhysics(vessels,beforeStep){
  const R=await loadRapier()
  const world=new R.World({x:0,y:-9.81,z:0})
  world.timestep=timestep
  world.numSolverIterations=6
  world.maxCcdSubsteps=3
  const shape=name=>models.find(m=>m.name===name)
  const vertices=(m,pivot=zero)=>Float32Array.from(m.positions,(v,i)=>(v-pivot.getComponent(i%3))/units)
  const collider=(desc,body)=>world.createCollider(desc.setFriction(.61).setRestitution(.09),body)

  const low=new Vector3(-565,0,-480),high=new Vector3(565,450,500)
  // Keep the shallow well and raised lip open to the cup's foot. A convex
  // hull would balance the cup across the top of the rim.
  const plate=shape('Saucer')
  const saucer=collider(R.ColliderDesc.trimesh(vertices(plate),new Uint32Array(plate.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES))
  const ray=new R.Ray(new Vector3(),new Vector3())
  function hitsSaucer(from,to){
    ray.origin.copy(from).divideScalar(units)
    ray.dir.subVectors(to,from).divideScalar(units)
    return saucer.intersectsRay(ray,1)
  }

  // Extend the cloth beyond the framing, with stops for hard throws.
  collider(R.ColliderDesc.cuboid(1.6,.1,1.6).setTranslation(0,-.1,0))
  for(const sign of [-1,1]){
    collider(R.ColliderDesc.cuboid(.1,.8,1.6).setTranslation(sign*1.41,.7,0))
    collider(R.ColliderDesc.cuboid(1.6,.8,.1).setTranslation(0,.7,sign*1.27))
  }

  const bodies=vessels.map(({root,fluid,kind})=>{
    const {parts,radius}=shells[kind]
    const pivot=new Vector3(...shape(parts[0][0]).pivot)
    const startPosition=root.position.clone(),startRotation=root.quaternion.clone()
    const start=pivot.clone().applyQuaternion(startRotation).add(startPosition).divideScalar(units)
    const body=world.createRigidBody(R.RigidBodyDesc.dynamic()
      .setTranslation(...start).setRotation(startRotation).setCcdEnabled(true).setSleeping(true)
      .setLinearDamping(free.drag).setAngularDamping(free.spin))
    // A cylindrical foot gives a steady contact manifold on the flat
    // cloth. Let separate hulls describe the curved bowl and grip.
    collider(R.ColliderDesc.cylinder(3/units,radius/units).setTranslation(0,3/units,0),body)
    for(const [name,bottom=2,top=Infinity] of parts){
      const points=vertices(shape(name),pivot)
      const hull=points.filter((_,i)=>{
        const y=points[i-i%3+1]
        return y>bottom/units&&y<=top/units
      })
      collider(R.ColliderDesc.convexHull(hull),body)
    }
    const {x,z}=body.principalInertia()
    const pose={position:startPosition.clone(),quaternion:startRotation.clone(),toDrawing:new Matrix4()}
    return {root,pose,fluid,pivot,start,startPosition,startRotation,body,inertia:(x+z)/2,
      rest:0,last:new Vector3(),attitude:new Quaternion()}
  })

  let held=null,selected=null,lag=0,disposed=false,motion=free,leverage=0
  const anchor=new Vector3(),target=new Vector3(),point=new Vector3(),force=new Vector3()
  const up=new Vector3(),torque=new Vector3(),rotation=new Quaternion()
  const velocity=new Vector3(),omega=new Vector3(),drawingOrigin=new Vector3()
  function damping(body,grabbed){
    body.setLinearDamping(grabbed ? .18 : motion.drag)
    body.setAngularDamping(grabbed ? motion.heldSpin : motion.spin)
  }
  function setKeepUpright(enabled){
    const next=enabled?assisted:free
    if(disposed||motion===next)return
    motion=next
    for(const v of bodies){
      v.rest=0
      damping(v.body,v===held)
      if(enabled)v.body.wakeUp()
    }
  }
  function release(){
    if(held)damping(held.body,false)
    held=selected=null
  }
  function move(p){
    if(held)target.copy(p).clamp(low,high).divideScalar(units)
  }
  function grab(mesh,hit){
    release()
    if(disposed)return false
    for(let child=mesh;child&&!held;child=child.parent){
      held=bodies.find(v=>v.root===child)
    }
    if(!held)return false
    selected=mesh
    const {body}=held
    // A click lands on the last painted pose, even between substeps.
    held.root.worldToLocal(anchor.copy(hit)).sub(held.pivot).divideScalar(units)
    move(hit)
    // Cornell's grab lever is measured from the center of mass. The
    // coffee meshes use the foot of each vessel as their local origin.
    const {x,y,z}=body.principalInertia()
    const armSq=anchor.distanceToSquared(body.localCom())
    leverage=Math.min(.4,1.6*Math.min(x,y,z)/(body.mass()*Math.max(1e-6,armSq)))
    damping(body,true)
    body.wakeUp()
    return true
  }

  function pull(body){
    point.copy(anchor).applyQuaternion(rotation).add(body.translation())
    force.subVectors(target,point).multiplyScalar(motion.spring).clampLength(0,motion.speed)
      .sub(body.velocityAtPoint(point)).multiplyScalar(motion.gain).clampLength(0,motion.limit)
      .multiplyScalar(body.mass())
    point.lerp(body.worldCom(),motion===assisted ? .83 : 1-leverage)
    body.applyImpulseAtPoint(force,point,true)
  }

  function advance(){
    let moving=false
    for(const v of bodies){
      const {body,inertia}=v
      if(body.isSleeping())continue
      moving=true
      rotation.copy(body.rotation())
      if(v===held)pull(body)
      if(motion===free)continue
      // A loose wrist at small angles, then stronger support to keep
      // the free surface upright enough for the shallow-water solver.
      up.copy(vertical).applyQuaternion(rotation)
      const stiffness=(v===held?124:0)+Math.max(0,.93-up.y)*1300
      torque.crossVectors(up,vertical).multiplyScalar(stiffness*inertia*timestep)
      body.applyTorqueImpulse(torque,false)
    }
    if(moving)world.step()
    for(const v of bodies){
      const {body,pose,pivot,fluid}=v
      const origin=body.translation()
      pose.quaternion.copy(body.rotation()).normalize()
      pose.position.copy(pivot).applyQuaternion(pose.quaternion).negate().addScaledVector(origin,units)
      if(body.isSleeping()){
        // A stationary vessel may still have waves running around its rim.
        fluid?.step(timestep,pose,zero,zero,false)
        continue
      }
      velocity.copy(body.velocityAtPoint(origin)).multiplyScalar(units)
      omega.copy(body.angvel())
      fluid?.step(timestep,pose,velocity,omega,false)
      if(motion===free)continue
      // Sub-pixel rocking against the cloth can keep Rapier awake
      // indefinitely. Let the liquid finish settling on its own.
      if(held===v||!v.rest||v.last.distanceToSquared(origin)>.003**2||
          1-Math.abs(v.attitude.dot(pose.quaternion))>.0002){
        v.rest=0
        v.last.copy(origin)
        v.attitude.copy(pose.quaternion)
      }
      v.rest+=timestep
      if(v.rest>.45&&velocity.lengthSq()<25**2&&omega.lengthSq()<.6**2)body.sleep()
    }
  }
  function step(dt,publish=true,liquid=publish,translation=publish){
    if(disposed||dt<0||!Number.isFinite(dt))return
    lag+=Math.min(.1,dt)
    while(lag+Number.EPSILON>=timestep){
      // Advance airborne liquid before a fresh crest can leave the rim.
      beforeStep?.(timestep,hitsSaucer)
      advance()
      lag=Math.max(0,lag-timestep)
    }
    for(const {root,pose,fluid,pivot,body} of bodies){
      if(publish||translation){
        // Translate the physical pivot independently of the painted rotation.
        if(translation)drawingOrigin.copy(body.translation()).multiplyScalar(units)
        else drawingOrigin.copy(pivot).applyQuaternion(root.quaternion).add(root.position)
        if(publish)root.quaternion.copy(pose.quaternion)
        root.position.copy(pivot).applyQuaternion(root.quaternion).negate().add(drawingOrigin)
        root.updateMatrixWorld(true)
      }
      if(fluid){
        if(publish&&translation)pose.toDrawing.identity()
        else if(translation||publish||liquid){
          // Keep the stream attached to the displayed rim between poses.
          pose.toDrawing.compose(pose.position,pose.quaternion,unitScale).invert().premultiply(root.matrixWorld)
        }
        if(liquid)fluid.publish()
      }
    }
  }
  function reset(){
    if(disposed)return
    release()
    lag=0
    for(const v of bodies){
      const {body,start,startPosition,startRotation,root,pose,fluid}=v
      v.rest=0
      body.setTranslation(start,false)
      body.setRotation(startRotation,false)
      body.sleep()
      pose.toDrawing.identity()
      pose.position.copy(startPosition)
      pose.quaternion.copy(startRotation)
      root.position.copy(startPosition)
      root.quaternion.copy(startRotation)
      root.updateMatrixWorld(true)
      fluid?.reset()
    }
  }
  function dispose(){
    if(disposed)return
    release()
    world.free()
    disposed=true
  }
  return {grab,move,release,step,reset,dispose,setKeepUpright,get held(){return selected},
    get active(){return !disposed&&(!!held||bodies.some(v=>!v.body.isSleeping()||v.fluid?.active))}}
}
