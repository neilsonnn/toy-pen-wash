import {mobile} from './mobile.js'
import * as T from 'three'
import {planting} from './hillside-trees.js'
import {batchHardware} from './drawing-kit.js'
import {V,group,resetSeed,paint} from './hillside-kit.js'
import {city,market,car,downhill} from './hillside-block.js'
import {street,retaining,network} from './hillside-street.js'

export const paper='#faf6f1'
export const scale=.00182
export const shadowZoom=1.1
export const lighting=[-44,68,'#6478a2','#fff9e3',.74,.47,.11]
export const style={
  surfaceStrokes:true,streetLens:true,horizon:.271,distortion:.12,fisheye:190,cast:.27,wet:.82,rough:.79,underwash:.66,registration:.36,
  warp:.62,nib:.67,inkTint:.8,breaks:0,grain:.95,paperPickup:.40,bleed:.52,density:1.15,
  scrawl:1.68,pen:'#292331',backwash:.69,brushSize:1.67,pooling:.56
}

export default function createHillside(){
  resetSeed()
  const focal=560,pitch=Math.atan(223/focal),eye=V(0,18,360)
  const scene=new T.Scene(),target=V(0,eye.y+171*Math.tan(pitch),eye.z-171)
  const camera=new T.PerspectiveCamera(360/Math.PI*Math.atan(408/focal),1456/816,1.5,7600)
  camera.position.copy(eye)
  camera.lookAt(target)
  scene.add(new T.Mesh(new T.SphereGeometry(4050,48,32),paint('#5284bd',{region:'light',spec:0,ink:false})))
  const root=group(scene)
  root.userData.compactStrokes=mobile
  street(root)
  const left=retaining(root,-1)
  const right=retaining(root,1)
  const terminal=city(root)
  market(root)
  car(root)
  network(root,terminal,left,right)
  const update=planting(root,right)
  downhill(root)
  batchHardware(root)
  // Leave room for the uphill pitch and the wide lens at the top of a
  // portrait frame. Fitting the full street width can look past the zenith.
  return {scene,camera,target,update,maxVerticalFov:131,minCameraHeight:8,maxPolarAngle:Math.PI*.5+pitch+.07}
}
