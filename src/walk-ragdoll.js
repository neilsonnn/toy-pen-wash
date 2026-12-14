import {Quaternion,Vector3} from 'three'
import {Ragdoll} from './gasp/mannequin/ragdoll.ts'

// Own the GASP ragdoll directly so he stays down until the mode is released.
// The only joint anchored to the world is the hand she picked up.
export function dragCompanion(sim,woman,man,sizes,grip){
  const {physics,player,follower}=sim
  const {engine:R,world}=physics
  const pin={}
  const contact=grip.draw(pin)
  pin.target=contact.clone()

  // Start in the actual held pose, including the arm IK. Drive the live
  // skeleton from the bodies, leaving the displayed copy on the drawing rhythm.
  const root=man.driver,nodes=[]
  root.position.copy(man.mannequin.position)
  root.quaternion.copy(man.mannequin.quaternion)
  root.traverse(node=>{
    if(!node.isBone)return
    const held=man.mannequin.getObjectByName(node.name)
    node.position.copy(held.position)
    node.quaternion.copy(held.quaternion)
    nodes.push(node)
  })
  root.updateMatrixWorld(true)
  const names=nodes.map(node=>node.name)
  const parents=Int16Array.from(nodes,node=>nodes.indexOf(node.parent))
  follower.setCollision(false)
  // Give his hair and loose clothing room outside the mannequin's skin.
  const padded={...sizes}
  for(const [name,extra] of Object.entries({head:.021,pelvis:.016,thigh_l:.013,thigh_r:.013,
    calf_l:.009,calf_r:.009,upperarm_l:.018,upperarm_r:.018})){
    if(sizes?.[name])padded[name]={...sizes[name],radius:sizes[name].radius+extra}
  }
  const puppet=new Ragdoll(physics,names,parents,padded,follower.scale,
    i=>nodes[i].matrixWorld,()=>undefined,0,
    (i,out)=>nodes[i].getWorldQuaternion(out),
    {torso:.27,head:.15,arms:.045,legs:.075})
  const skid=new Vector3().subVectors(root.position,woman.driver.position).setY(0).normalize()
  const initial=new Vector3()
  for(const {def,rigid} of puppet.bodies){
    // Protect the silhouette without forcing the overlapping chest, hip
    // and head capsules apart. Arms and legs still meet the whole body.
    if(def.limb==='torso'||def.limb==='head'){
      rigid.collider(0).setSolverGroups(0x00020001) // group 2, solves against group 1
    }
    // Substep the chain instead of sweeping each fast limb independently.
    // Per-limb CCD can stop one side of a joint while the other keeps going.
    rigid.enableCcd(false)
    rigid.setAdditionalSolverIterations(5)
    rigid.setLinearDamping(.32)
    // Let his feet slide out while the hand holds his upper body.
    const kick=def.limb==='legs'?2.3:def.bone==='pelvis'?1.1:0
    for(let i=0;i<rigid.numColliders();i++)rigid.collider(i).setFriction(kick?.28:.5)
    rigid.setLinvel(initial.copy(follower.velocity).addScaledVector(skid,kick),true)
  }

  const lead=woman.driver.getObjectByName(pin.leadLeft?'upperarm_l':'upperarm_r')
  const side=pin.trailLeft?'_l':'_r'
  const arm=puppet.bodyOf(names.indexOf('upperarm'+side)).rigid
  const forearm=puppet.bodyOf(names.indexOf('lowerarm'+side)).rigid
  const anchor=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()
    .setTranslation(contact.x,contact.y,contact.z))
  const rotation=new Quaternion(),inverse=new Quaternion()
  const socket=contact.clone().sub(forearm.translation())
    .applyQuaternion(inverse.copy(forearm.rotation()).invert())
  world.createImpulseJoint(R.JointData.spherical({x:0,y:0,z:0},socket),anchor,forearm,true)

  const shoulder=new Vector3(),reach=new Vector3(),pelvis=new Vector3(),speed=new Vector3()
  const start=new Vector3(),next=new Vector3()
  function limitImpulse(rigid){
    // A hand pulled over a sharp edge can put a large impulse into a
    // light limb. Keep a single impact from feeding back into the chain.
    if(speed.copy(rigid.linvel()).lengthSq()>18**2)rigid.setLinvel(speed.setLength(18),true)
    if(speed.copy(rigid.angvel()).lengthSq()>28**2)rigid.setAngvel(speed.setLength(28),true)
  }
  function integrate(dt){
    // Her arm trails the weight, then lifts as the joint goes taut. The
    // kinematic target moves continuously, independent of the drawing rate.
    lead.getWorldPosition(shoulder).addScaledVector(player.velocity,dt)
    reach.copy(arm.translation()).sub(shoulder)
    reach.y-=.42
    reach.setLength(.56).add(shoulder)
    pin.target.lerp(reach,1-Math.exp(-15*dt)).sub(shoulder).clampLength(0,.59).add(shoulder)
    // Keep the walker at GASP's native rate. Three small constraint solves
    // along the hand path keep the elbow stable even during a running jump.
    const steps=3
    start.copy(anchor.translation())
    world.timestep=dt/steps
    for(let i=1;i<=steps;i++){
      anchor.setNextKinematicTranslation(next.lerpVectors(start,pin.target,i/steps))
      for(const drive of physics.beforeStep)drive(dt/steps)
      world.step()
      for(const {rigid} of puppet.bodies)limitImpulse(rigid)
    }
    world.timestep=dt
  }
  function afterStep(dt){
    // Convert each body's absolute orientation back into its joint frame.
    // Only the pelvis translates. The skeleton keeps its bone lengths.
    pelvis.copy(puppet.bodies[0].rigid.translation())
    root.position.copy(pelvis).y-=.9
    root.updateMatrixWorld(true)
    for(const {bone,rigid,parent} of puppet.bodies){
      const node=nodes[bone]
      if(parent<0)node.parent.worldToLocal(node.position.copy(pelvis))
      node.parent.getWorldQuaternion(inverse).invert()
      node.quaternion.multiplyQuaternions(inverse,rotation.copy(rigid.rotation()))
      node.updateMatrixWorld(true)
    }
    follower.position.copy(root.position)
    man.tumble(dt)
  }
  function release(){
    pelvis.copy(puppet.bodies[0].rigid.translation())
    puppet.dispose()
    world.removeRigidBody(anchor)
    sim.standUp(pelvis)
    man.reset(follower)
  }
  return {pin,integrate,afterStep,release}
}
