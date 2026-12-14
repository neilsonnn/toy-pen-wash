import { Quaternion, Vector3 } from 'three'
import { loadRapier } from './rapier.js'
import { makeRoutes } from './walk-route.js'
import { CharacterController, gaspMovement, ragdollGroups, collisionBits } from './gasp/character-controller.ts'

const dt=1/60
const radius=.275
const up=new Vector3(0,1,0)
const down=new Vector3(0,-1,0)
const reactionSteps=6

// Both GASP actors query the same fixed geometry. Feet, ledge detection and
// the trajectory predictor must never treat the other walker as a platform.
function levelProbe(R,world){
  const rotation=new Quaternion(),fixed=R.QueryFilterFlags.ONLY_FIXED
  const foot=new R.Ball(radius-.015),start=new Vector3(),travel=new Vector3()
  function rayHit(origin,direction,length){
    const hit=world.castRayAndGetNormal(new R.Ray(origin,direction),length,true,fixed)
    if(hit)return {distance:hit.timeOfImpact,normal:new Vector3().copy(hit.normal)}
  }
  return {
    rayHit,
    clearFloor(a,b){
      start.copy(a).y=radius+.01
      travel.subVectors(b,a).y=0
      return !world.castShape(start,rotation,travel,foot,0,1,false,fixed)
    },
    castDown:(origin,length)=>rayHit(origin,down,length),
    sweepCapsule(center,direction,length,r,halfHeight){
      const capsule=new R.Capsule(Math.max(0,halfHeight-r),r)
      return world.castShape(center,rotation,direction,capsule,0,length,true,fixed)?.time_of_impact
    }
  }
}

export async function walkPhysics(blocks,balls=[]){
  const R=await loadRapier()
  const world=new R.World({x:0,y:-9.81,z:0})
  world.timestep=dt
  // GASP forbids stepping on other characters. Rapier's default membership
  // includes the character and ragdoll bits too, so tag scenery explicitly.
  const scenery=0x0001ffff
  world.createCollider(new R.ColliderDesc(new R.HalfSpace(up)).setCollisionGroups(scenery))
  for(const {x,z,width,depth,height} of blocks){
    world.createCollider(R.ColliderDesc.cuboid(width/2,height/2,depth/2).setTranslation(x,height/2,z).setCollisionGroups(scenery))
  }

  const rolling=balls.map(({mesh,radius})=>{
    const start=mesh.position.clone()
    const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...start)
      .setCcdEnabled(true).setLinearDamping(.58).setAngularDamping(.9))
    world.createCollider(R.ColliderDesc.ball(radius).setMass(5).setFriction(.6)
      .setRestitution(.55).setCollisionGroups(scenery),body)
    return {body,mesh,start}
  })
  function drawBalls(){
    for(const {body,mesh} of rolling){
      mesh.position.copy(body.translation())
      mesh.quaternion.copy(body.rotation())
    }
  }
  const lead={position:new Vector3(.55,0,-.32),yaw:.5-Math.PI,height:1.72,radius,model:'unreal'}
  const companion={position:new Vector3(-.37,0,-.52),yaw:.74-Math.PI,height:1.81,radius,model:'unreal'}
  const player=new CharacterController(R,world,lead)
  const follower=new CharacterController(R,world,companion)
  const walkSpeed=gaspMovement.walk[0]*follower.scale/100
  const minWalk=gaspMovement.minAnalogWalkSpeed*follower.scale/100
  const runSpeed=gaspMovement.run[0]*follower.scale/100
  const sprintSpeed=gaspMovement.sprint[0]*follower.scale/100
  const stepHeight=gaspMovement.maxStepHeight*follower.scale/100
  const probe=levelProbe(R,world)
  world.step()

  const nav=makeRoutes(blocks,probe.clearFloor)
  // He reacts to the movement he saw a moment ago, including one-shot
  // inputs. A fixed-step history keeps this independent of frame rate.
  const history=Array.from({length:reactionSteps+1},()=>({
    position:player.position.clone(),velocity:new Vector3(),inputAcceleration:new Vector3(),
    facing:player.facing,jump:false
  }))
  let cursor=0,seen=history[0]
  function observe(jump){
    const frame=history[cursor]
    frame.position.copy(player.position)
    frame.velocity.copy(player.velocity)
    frame.inputAcceleration.copy(player.inputAcceleration)
    frame.facing=player.facing
    frame.climbing=player.rootMotion.active
    frame.airborne=player.falling
    frame.jump=jump
    cursor=(cursor+1)%history.length
    seen=history[cursor]
  }
  const delta=new Vector3(),sidePoint=new Vector3(),goal=new Vector3()
  let following=false,jogging=false,path=[],crossing,avoid,timeout=0
  function steer(target,run=false){
    delta.subVectors(target,follower.position).setY(0).normalize()
    follower.setMoveDirection(delta.x,delta.z,run?'run':'walk')
  }
  // If she doubles back, take a short step to the nearest clear side
  // before the two capsules can block each other head-on.
  function yieldPath(){
    const {x,z}=seen.inputAcceleration
    const intent=Math.hypot(x,z)
    if(intent<.1)return false
    const a=follower.position,b=seen.position
    const ahead=((a.x-b.x)*x+(a.z-b.z)*z)/intent
    const side=((a.x-b.x)*z-(a.z-b.z)*x)/intent
    if(ahead<=0||ahead>1.75||Math.abs(side)>.73)return false
    for(const sign of [side<0?-1:1,side<0?1:-1]){
      const offset=.86*sign-side
      sidePoint.set(a.x+z*offset/intent,a.y,a.z-x*offset/intent)
      if(nav.surface(sidePoint)!==nav.surface(a)||!nav.clear(a,sidePoint,nav.surface(a)))continue
      const scale=Math.min(3.5,Math.abs(offset)*7)/runSpeed
      follower.setMoveDirection(sign*z*scale/intent,-sign*x*scale/intent,'run')
      return true
    }
    return false
  }
  const pull=new Vector3()
  let flank=1,linked=false
  function closeFollow(gap,jump){
    const a=follower.position,b=seen.position,v=seen.velocity
    const speed=Math.hypot(v.x,v.z)
    const x=-Math.sin(seen.facing),z=-Math.cos(seen.facing)
    const side=(a.z-b.z)*x-(a.x-b.x)*z
    if(Math.abs(side)>.24)flank=Math.sign(side)
    if(jump){
      // Match her takeoff direction after his reaction delay.
      follower.velocity.x=v.x
      follower.velocity.z=v.z
      follower.setMoveDirection(x,z,speed>2.4?'run':'walk')
      return
    }
    if(speed<.12){
      if(gap<1.04&&gap>.68){
        follower.setMoveDirection(0,0,'walk')
        return
      }
      delta.subVectors(b,a).setY(0).setLength(gap<.68?-walkSpeed:walkSpeed)
    }else{
      // Leave him most of a stride behind her. A little lateral space
      // keeps the joined arms clear without putting them abreast.
      const ahead=(a.x-b.x)*x+(a.z-b.z)*z
      const offset=flank*(ahead>-.29?.68:.33)
      const back=.78-Math.min(.29,.055*speed)
      sidePoint.set(b.x-z*offset-x*back,b.y,b.z+x*offset-z*back)
      delta.subVectors(sidePoint,a).setY(0).multiplyScalar(6).add(v).setY(0)
      if(ahead>-.29&&Math.abs(side)<.58){
        // Step out of her path before falling in behind on a reversal.
        delta.set(-z*flank,0,x*flank).multiplyScalar(3)
      }
    }
    const pace=delta.length()
    // His longer stride gives him a slightly higher minimum analog speed.
    // Take up the difference before acceleration so at her slowest walk he
    // can stay a stride back without repeatedly speeding up and braking.
    const velocity=follower.velocity
    if(follower.grounded&&pace<minWalk&&delta.dot(velocity)>0){
      const gain=follower.movement.maxAcceleration*dt/walkSpeed
      const speed=Math.hypot(velocity.x,velocity.z)
      const scale=Math.max(.8,pace*(1-gain)/speed)
      if(scale<1){
        velocity.x*=scale
        velocity.z*=scale
      }
    }
    const gait=pace>runSpeed?'sprint':pace>walkSpeed?'run':'walk'
    delta.divideScalar(gait==='sprint'?sprintSpeed:gait==='run'?runSpeed:walkSpeed)
    follower.setMoveDirection(delta.x,delta.z,gait)
  }
  // Pull only along the line joining the walkers. Keep his lateral momentum
  // and let Rapier resolve the whole requested step against the scenery.
  function tug(){
    pull.subVectors(player.position,follower.position)
    if(follower.rootMotion.active){
      // Both clips warp to the same lip. Keep their landings separated
      // along the edge while retaining the climb's height and timing.
      const m=follower.rootMotion
      const angle=follower.facing+m.yaw
      const x=Math.cos(angle),z=-Math.sin(angle)
      pull.addScaledVector(player.velocity,dt)
      const side=(m.x-pull.x)*x+(m.z-pull.z)*z
      let sign=Math.abs(side)>.1?Math.sign(side):flank
      // Leave room for the capsule at a corner. Traversal clips bypass
      // collisions and cannot correct a landing beyond the edge.
      const p=player.position,deck=nav.surface(p)
      sidePoint.set(p.x+x*sign*.66,p.y,p.z+z*sign*.66)
      if(!nav.room(sidePoint,deck))sign=-sign
      const shift=sign*Math.min(2.5*dt,Math.max(0,.66-sign*side))
      follower.pushRootMotion(x*shift,0,z*shift,0)
      // His delayed clip can reach a different point on the ledge.
      // Only rein it in once both arms are fully extended.
      pull.x-=m.x
      pull.y-=m.y
      pull.z-=m.z
      const length=pull.length()
      if(length>1.07){
        pull.setLength(length-1.07)
        follower.pushRootMotion(pull.x,pull.y,pull.z,0)
      }
      return
    }
    // A delayed jump carries its own vertical momentum. Pull upward only
    // when she has cleared a ledge, or downward if he trails over a drop.
    const descending=pull.y<-.18&&follower.velocity.y<=0&&!player.rootMotion.active
    if(descending&&!follower.grounded){
      follower.velocity.y=Math.min(follower.velocity.y,Math.max(-6,pull.y*10))
    }
    if(Math.abs(pull.y)<.25||(pull.y<0&&follower.grounded))pull.y=0
    const length=descending?Math.max(.63,1.04-(follower.position.y-player.position.y)*.75):1.04
    const d=pull.length()
    if(d<length-.05)return
    pull.divideScalar(d)
    const rate=pull.dot(player.velocity)-pull.dot(follower.velocity)
    const speed=Math.min(6,rate+(d-length)*24)
    if(speed>0)follower.velocity.addScaledVector(pull,speed)
  }
  function follow(){
    if(follower.rootMotion.active)return
    const a=follower.position,b=seen.position
    if(follower.falling){
      // Keep facing the wall he needs to catch, even if she has turned
      // on top of it while he was in the air.
      if(linked&&!seen.airborne&&b.y>a.y+.25)steer(b)
      return
    }
    const from=nav.surface(a),to=nav.surface(b)
    if(linked){
      crossing=null
      path.length=0
      if(from.height>to.height+stepHeight){
        steer(b,true)
        return
      }
      if(!seen.airborne&&b.y-a.y>stepHeight&&to.height>from.height+stepHeight){
        // Aim for the same edge she just used while the grip is engaged.
        steer(b)
        return follower.grounded
      }
      closeFollow(a.distanceTo(b),seen.jump)
      return
    }
    // Commit to the crossing, including the walk off a drop. Let GASP
    // finish its own montage before asking where to go next.
    if(crossing){
      // A falling catch can take him directly across a gap. Plan from
      // the ledge he actually landed on instead of returning to the gap.
      const clearOfLip=delta.subVectors(a,crossing.point).setY(0).length()<.30
      if(from!==path[0].deck&&(from!==crossing.deck||clearOfLip)){
        avoid=null
      }else if((timeout-=dt)>0){
        steer(crossing.point)
        return
      }else avoid=path[0]
      path=[]
      crossing=null
    }
    if(from!==to||!nav.clear(a,b,from)){
      if(!path.length||path[0].deck!==from||path.at(-1).deck!==to||goal.distanceTo(b)>1){
        path=nav.route(a,from,b,to,avoid)
        goal.copy(b)
      }
      while(path.length>1&&path[0].deck===path[1].deck&&a.distanceTo(path[0].point)<.24)path.shift()
      const [next,across]=path
      if(next){
        const remaining=delta.subVectors(next.point,a).setY(0).length()
        if(across&&across.deck!==from&&remaining<.16&&follower.grounded){
          crossing=across
          timeout=1.5
          steer(across.point)
          return across.deck.height-from.height>stepHeight
        }
        steer(next.point,remaining>1.6)
        return
      }
    }
    path.length=0
    avoid=null
    const gap=a.distanceTo(b)
    if(gap<2&&from===to&&yieldPath())return
    // The traversal montage can put him down very close to her. Step
    // clear while the two capsules are still separating after the grab.
    if(from===to&&gap<.65){
      delta.subVectors(a,b).setY(0)
      if(delta.lengthSq()<.0001)delta.set(1,0,0)
      sidePoint.copy(a).add(delta.normalize().multiplyScalar(.36))
      if(nav.surface(sidePoint)===from&&nav.clear(a,sidePoint,from)){
        steer(sidePoint)
        return
      }
    }
    const speed=Math.hypot(follower.velocity.x,follower.velocity.z)
    const stop=speed?speed*speed/(2*follower.movement.brakingDeceleration):0
    following=gap>(following?1.12+stop:1.45)
    if(!following){
      jogging=false
      follower.setMoveDirection(0,0,'walk')
      return
    }
    jogging=gap>(jogging?1.62:1.93)
    const limit=jogging?runSpeed:walkSpeed
    delta.subVectors(b,a).setY(0).setLength(Math.min(1,(gap-1)*4.5/limit))
    follower.setMoveDirection(delta.x,delta.z,jogging?'run':'walk')
  }

  function step(forward,right,heading,run,jump,held,hold=false,doll=null,moveSpeed=1){
    // Analog movement sets GASP's horizontal speed target. The animation
    // search sees the actual velocity, and time always advances at 1×.
    player.setInput(forward*moveSpeed,right*moveSpeed,run?'run':'walk',heading)
    player.step(dt)
    observe(jump&&hold&&!doll)
    const followJump=!doll&&stepCompanion(hold)
    if(doll)doll.integrate(dt)
    else world.step()
    player.sync(1,dt)
    if(doll)doll.afterStep(dt)
    else follower.sync(1,dt)
    // Resolve the input heading before GASP probes in front of the body.
    if(jump)player.jump()
    else if(held)player.jumpHeld()
    if(!doll){
      if(followJump)follower.jump()
      else if(follower.falling&&seen.position.y>follower.position.y&&
        (seen.climbing||(!seen.airborne&&nav.surface(seen.position).height>follower.position.y)))follower.jumpHeld()
    }
  }
  function stepCompanion(hold){
    const gap=follower.position.distanceTo(player.position)
    linked=hold&&(linked||gap<1.35)&&gap<2.1
    const jump=follow()||(seen.jump&&linked)
    if(linked)tug()
    if(gap<2*radius||(linked&&follower.position.y-player.position.y>stepHeight)){
      // Traversal root motion can land inside her capsule. Allow him to
      // clear the lip and walk out of contact before restoring collision.
      follower.passThrough([player.collider])
      follower.releasePassThrough()
    }
    follower.step(dt)
    return jump
  }
  function resetFollow(){
    flank=1
    linked=false
    path.length=0
    crossing=avoid=null
    following=jogging=false
    for(let i=0;i<history.length;i++)observe(false)
  }
  function reset(){
    for(const {body,start} of rolling){
      body.setTranslation(start,true)
      body.setRotation(new Quaternion(),true)
      body.setLinvel(new Vector3(),true)
      body.setAngvel(new Vector3(),true)
    }
    for(const [body,spawn] of [[player,lead],[follower,companion]]){
      body.endRootMotion(false)
      Object.assign(body.rootMotion,{x:0,y:0,z:0,yaw:0,place:false})
      body.setInput(0,0,'walk',spawn.yaw)
      body.teleport(spawn)
    }
    player.inputAcceleration.set(0,0,0)
    resetFollow()
    world.step()
  }
  function standUp(pelvis){
    // Find room for his full-height capsule beside her, preferring the
    // spot where he fell. No need to reset the player or the camera.
    const center=player.position
    const angle=Math.atan2(pelvis.z-center.z,pelvis.x-center.x)
    const h=nav.surface(center).height
    for(let i=0;i<16;i++){
      const yaw=angle+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/8
      sidePoint.set(center.x+.9*Math.cos(yaw),h,center.z+.9*Math.sin(yaw))
      if(nav.surface(sidePoint).height===h&&nav.room(sidePoint,{height:h}))break
    }
    follower.endRootMotion(false)
    follower.setMoveDirection(0,0,'walk')
    follower.teleport({position:sidePoint,yaw:player.facing})
    follower.setCollision(true)
    resetFollow()
  }
  function dispose(){
    player.dispose()
    follower.dispose()
    world.free()
  }
  // With a single ragdoll, non-neighbouring limbs can collide with one
  // another without affecting either walker's capsule or ledge queries.
  const physics={engine:R,world,ragdollGroups:ragdollGroups|collisionBits.ragdoll,beforeStep:new Set()}
  return {player,follower,probe,physics,step,drawBalls,standUp,reset,dispose}
}
