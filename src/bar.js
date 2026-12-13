import * as T from 'three'
import {atelier,V,Q,sin} from './boss-tools.js'
import {D,pt,headQ,seatedRig} from './bar-rig.js'
import {barStage} from './bar-stage.js'
import {barFace,barComplexion} from './bar-face.js'
import {barBody,barFabric} from './bar-body.js'
import {barArms} from './bar-arms.js'
import {barHair,poseBarHair} from './bar-hair.js'
import {makeLookAt,eyelids} from './look-at.js'

function seatedActor(camera){
  const actor=new T.Group()
  actor.name='Mina · late shift'
  const w=atelier(actor,'Mina')
  seatedRig(w)
  const b=w.joints
  const eyes=barFace(w)
  barBody(w)
  barArms(w)
  barHair(w)
  w.finish()
  barComplexion(actor)
  barFabric(actor)
  // The head is sculpted in a neutral forward frame. Only its bone
  // gives the face the orientation of the opening composition.
  const contact=pt(701,414,88)
  const chin=contact.clone().sub(b.Head.getWorldPosition(V())).applyQuaternion(headQ.clone().invert())
  const restHead=b.Head.position.clone()
  const fixed=['Right elbow','Left elbow','Left hand','Right hand'].map(k=>[b[k],b[k].getWorldPosition(V())])
  const sight=makeLookAt({head:b.Head,neck:b.Neck,restHead:headQ,restNeck:Q(),
    eyes:(x,y,open)=>eyes(open,x,y),follow:.49})
  const point=V(),q=Q()
  function pose(t,gaze){
    const breath=sin(1.57*t+.17*sin(t*.69)),drift=sin(.55*t)
    b.Pelvis.rotation.z=.0016*drift
    b.Spine.rotation.z=.0036*breath
    b.Chest.rotation.set(.005*breath,.006*drift,0)
    b.Head.position.copy(restHead)
    sight({time:t,idle:gaze==='idle',point:gaze==='camera'?camera.getWorldPosition(point):null,
      open:gaze==='still'?1:eyelids(t)})
    b.Head.quaternion.multiply(q.setFromEuler(new T.Euler(.006*breath,.014*drift,.006*drift)))
    // Pivot about the supporting hand. The chin remains planted while
    // the eyes move first, the head follows and the neck accommodates.
    point.copy(chin).applyQuaternion(b.Head.getWorldQuaternion(q)).negate().add(contact)
    b.Head.position.copy(b.Neck.worldToLocal(point))
    for(const [joint,rest] of fixed){
      joint.position.copy(joint.parent.worldToLocal(point.copy(rest)))
      joint.quaternion.copy(joint.parent.getWorldQuaternion(q)).invert()
    }
    for(const side of ['Left','Right'])for(let k=0;k<5;k++){
      const bend=sin(.86*t+.52*k)*(side==='Left'?.014:.006)
      b[side+' finger '+k].rotation.z=bend
      const mid=b[side+' middle '+k],tip=b[side+' tip '+k]
      mid.rotation.z=-.68*bend
      tip.rotation.z=.46*bend
    }
    b.Curls.rotation.z=.023*sin(1.55*t-.81)+.013*drift
    b.Ponytail.rotation.z=.011*sin(1.45*t-.8)
    b.Earring.rotation.z=.053*sin(t*2.93-1.1)+.018*drift
    b.Earring.rotation.x=.028*sin(t*2.38)
    poseBarHair(w,t)
  }
  return {actor,pose}
}

export function createBar(){
  const scene=new T.Scene()
  scene.background=new T.Color('#19192c')
  const camera=new T.PerspectiveCamera(2*Math.atan(408/D)*180/Math.PI,16/9,10,8400)
  const target=V(728,408,0)
  camera.position.set(728,408,D)
  camera.lookAt(target)
  const {actor,pose}=seatedActor(camera)
  scene.add(actor)
  const set=new T.Group()
  set.name='Night shift'
  scene.add(set)
  const pour=barStage(set)
  function update(t,dt,settings){
    pose(t,settings?.gaze??'idle')
    pour(t)
  }
  update(0)
  return {scene,camera,target,update}
}
