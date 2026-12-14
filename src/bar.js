import { markDelayed } from './orbit-cards.js'
import { characterTime } from './character-time.js'
import * as T from 'three'
import {V} from './boss-tools.js'
import {D} from './bar-rig.js'
import {barStage} from './bar-stage.js'
import {createMina} from './bar-mina.js'

export function createBar(){
  const scene=new T.Scene()
  scene.background=new T.Color('#19192c')
  const camera=new T.PerspectiveCamera(2*Math.atan(408/D)*180/Math.PI,16/9,10,8400)
  const target=V(728,408,0)
  camera.position.set(728,408,D)
  camera.lookAt(target)
  const {actor,pose}=createMina(camera)
  scene.add(markDelayed(actor,actor.getObjectByName('Head')))
  const set=new T.Group()
  set.name='Night shift'
  scene.add(set)
  const pour=barStage(set)
  function update(t,dt,settings,view=camera){
    const {body,hand,eyes}=characterTime(t,settings)
    pose(body,settings?.gaze??'idle',hand,eyes,view)
    pour(t,camera)
  }
  update(0)
  return {scene,camera,target,update}
}
