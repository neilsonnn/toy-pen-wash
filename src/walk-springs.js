import {Quaternion,Vector3} from 'three'

// Frequency (Hz), damping ratio, response to support acceleration (rad/m),
// maximum deflection (radians), and how strongly the rest axis hangs down.
const tuning={
  HoopL:[3.45,.35,13,.66,.78], HoopR:[3.55,.36,13,.66,.78],
  Pony:[2.25,.51,5.2,.39], PonyTip:[2.68,.45,5.7,.48],
  FringeL:[4.35,.68,1.8,.085], FringeR:[4.65,.69,2.1,.085],
  ShirtFront:[3.55,.68,4.2,.14], ShirtBack:[3.35,.64,3.5,.13],
  CollarL:[4.55,.5,7,.18], CollarR:[4.7,.48,7,.18],
}
const down=new Vector3(0,-1,0)

// Track a direction on a sphere about each pivot. An impulse comes from
// the change in the pivot's velocity, so constant travel causes no drag.
// The ponytail tip inherits the simulated rotation of the tie.
export function accessories(root,links){
  const parts=[],scale=root.scale.x
  const chain=new Map(links)
  root.traverse(bone=>{
    const params=tuning[bone.name]
    if(!params||!bone.isBone)return
    const [hz,damping,response,limit,gravity=0]=params
    const part={
      bone,parent:chain.get(bone.parent),bind:bone.quaternion.clone(),
      offset:bone.position.clone().multiplyScalar(scale),
      position:new Vector3(),world:new Quaternion(),local:new Quaternion(),
      axis:new Vector3(),velocity:new Vector3(),previous:new Vector3(),
      omega:Math.PI*2*hz,damping,response,gravity,limit:Math.tan(limit)
    }
    chain.set(bone,part)
    parts.push(part)
  })
  const pin=new Vector3(),delta=new Vector3(),aim=new Vector3(),rest=new Vector3()
  const swing=new Quaternion()
  function step(dt,reset){
    for(const part of parts){
      const {parent,offset,bind,position,world,local,axis,velocity,previous,
        omega,damping,response,gravity,limit}=part
      pin.copy(offset).applyQuaternion(parent.world).add(parent.position)
      world.multiplyQuaternions(parent.world,bind)
      rest.set(0,1,0).applyQuaternion(world)
      aim.copy(rest).lerp(down,gravity).normalize()
      if(reset){
        axis.copy(aim)
        velocity.setScalar(0)
        previous.setScalar(0)
      }else{
        delta.subVectors(pin,position).divideScalar(dt)
        velocity.addScaledVector(previous.sub(delta).clampLength(0,.65),response)
        previous.copy(delta)
        // Semi-implicit integration in the plane tangent to the free tip.
        velocity.addScaledVector(aim,omega*omega*dt)
        velocity.addScaledVector(axis,-velocity.dot(axis))
        velocity.multiplyScalar(1/(1+2*damping*omega*dt))
        axis.addScaledVector(velocity,dt).normalize()
        // Limit the cone before a lock can swing into the cheek or collar.
        const cos=axis.dot(rest)
        if(cos<1/Math.sqrt(1+limit*limit)){
          axis.addScaledVector(rest,-cos).setLength(limit).add(rest).normalize()
          velocity.multiplyScalar(.35)
        }
      }
      position.copy(pin)
      world.premultiply(swing.setFromUnitVectors(rest,axis))
      local.copy(parent.world).invert().multiply(world)
    }
  }
  function draw(){
    for(const part of parts)part.bone.quaternion.copy(part.local)
  }
  return {step,draw}
}
