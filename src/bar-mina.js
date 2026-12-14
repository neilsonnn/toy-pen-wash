import * as T from 'three'
import {atelier,V,Q,sin} from './boss-tools.js'
import {pt,headQ,seatedRig} from './bar-rig.js'
import {portrait,finishPortrait} from './bar-portrait.js'
import {bust,finishBust} from './bar-bust.js'
import {barArms} from './bar-arms.js'
import {coiffure} from './bar-coiffure.js'
import {makeLookAt,eyelids} from './look-at.js'
import {hang,rotationInFrame} from './humanoid.js'

// A scene-independent asset. The optional camera only supplies a target
// for the eyes. Neither the mesh nor its pose reads a projection matrix.
export function createMina(camera){
  const actor=new T.Group()
  actor.name='Mina · late shift'
  const w=atelier(actor,'Mina')
  seatedRig(w)
  const b=w.joints
  const {face,direct}=portrait(w)
  const shoulders=bust(w,face)
  barArms(w,shoulders)
  coiffure(w)
  w.finish()
  finishPortrait(actor)
  finishBust(actor)
  // The head is sculpted in a neutral forward frame. Only its bone
  // gives the face the orientation of the opening composition.
  const contact=pt(701,414,88)
  const unpose=headQ.clone().invert()
  const chin=contact.clone().sub(b.Head.getWorldPosition(V())).applyQuaternion(unpose)
  // Shared by the supporting palm and the top edge of the neck. Both
  // are authored in the seated frame, while the skull faces forward.
  b['Chin support'].position.copy(chin)
  b['Chin support'].quaternion.copy(unpose)
  const restHead=b.Head.position.clone()
  const fixed=['Right elbow','Left elbow','Left hand','Right hand'].map(k=>[b[k],b[k].getWorldPosition(V())])
  const sight=makeLookAt({frame:actor,head:b.Head,neck:b.Neck,restHead:headQ,restNeck:Q(),
    eyes:(x,y,open,tracking)=>direct(open,x,y,tracking),follow:.49})
  const point=V(),q=Q()
  function pose(t=0,gaze='idle',hand=t,eyeTime=t,view=camera){
    const breath=sin(1.57*t+.17*sin(t*.69)),drift=sin(.55*t)
    b.Pelvis.rotation.z=.0016*drift
    b.Spine.rotation.z=.0036*breath
    b.Chest.rotation.set(.005*breath,.006*drift,0)
    b.Head.position.copy(restHead)
    sight({time:t,eyeTime,idle:gaze==='idle',point:gaze==='camera'&&view?view.getWorldPosition(point):null,
      open:gaze==='still'?1:eyelids(eyeTime)})
    b.Head.quaternion.multiply(q.setFromEuler(new T.Euler(.006*breath,.014*drift,.006*drift)))
    // Pivot about the supporting hand. The chin remains planted while
    // the eyes move first, the head follows and the neck accommodates.
    point.copy(chin).applyQuaternion(rotationInFrame(b.Head,actor,q)).negate().add(contact)
    b.Head.position.copy(b.Neck.worldToLocal(actor.localToWorld(point)))
    for(const [joint,rest] of fixed){
      joint.position.copy(joint.parent.worldToLocal(actor.localToWorld(point.copy(rest))))
      joint.quaternion.copy(rotationInFrame(joint.parent,actor,q)).invert()
    }
    for(const side of ['Left','Right'])for(let k=0;k<5;k++){
      const bend=sin(.86*hand+.52*k)*(side==='Left'?.014:.006)
      b[side+' finger '+k].rotation.z=bend
      const mid=b[side+' middle '+k],tip=b[side+' tip '+k]
      mid.rotation.z=-.68*bend
      tip.rotation.z=.46*bend
    }
    b.Curls.rotation.z=.023*sin(1.55*t-.81)+.013*drift
    b['Fringe Left'].rotation.z=.009*sin(1.7*t-.38)
    b['Fringe Right'].rotation.z=.012*sin(1.54*t-.63)
    b.Ponytail.rotation.z=.011*sin(1.45*t-.8)
    hang(b.Earring,.053*sin(t*2.93-1.1)+.018*drift,.028*sin(t*2.38),actor)
    hang(b['Earring opposite'],.047*sin(t*2.93-.83)+.018*drift,.031*sin(t*2.38+.37),actor)
  }
  pose()
  actor.updateMatrixWorld(true)
  return {actor,pose}
}
