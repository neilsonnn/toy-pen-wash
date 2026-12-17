import * as T from 'three'
import { sensorPoint, lensParameters, fisheyeDirection } from './lens.js'

const ray=new T.Raycaster()
export function lift(study,pointer,settings) {
  if(settings.marks.length>=32)return
  const {camera}=study
  const projection=camera.projectionMatrix.elements
  const aspect=projection[5]/projection[0]
  const {theta}=lensParameters(settings)
  let radiusPerPixel
  if(theta>0 && camera.isPerspectiveCamera){
    ray.ray.origin.setFromMatrixPosition(camera.matrixWorld)
    fisheyeDirection(ray.ray.direction,pointer,theta,aspect).transformDirection(camera.matrixWorld)
    radiusPerPixel=2*theta/(816*Math.hypot(aspect,1))
  }else{
    const sensor=sensorPoint(pointer,settings,aspect)
    ray.setFromCamera(sensor,camera)
    const magnification=pointer.length()>1e-6?sensor.length()/pointer.length():1
    radiusPerPixel=2*magnification/(816*projection[5])
  }
  const surfaces=[]
  study.scene.traverseVisible(o=>{
    if(o.isMesh && o.material.userData.region && !o.material.userData.glaze && !o.isInstancedMesh)surfaces.push(o)
  })
  const hit=ray.intersectObjects(surfaces,false)[0]
  if(!hit)return
  const {object,face:{a,b,c},barycoord}=hit
  const position=object.geometry.attributes.position
  const distance=camera.isOrthographicCamera?1:theta>0?hit.distance:-hit.point.clone().applyMatrix4(camera.matrixWorldInverse).z
  const r=distance*settings.radius*radiusPerPixel
  if(settings.world){
    // A world-space mark can cross seams, material boundaries and actors.
    settings.marks.push({geometry:-1,spot:[...hit.point,r]})
  }else{
    // Barycentric coordinates locate the same point before morphs and skinning.
    const p=T.Triangle.getInterpolatedAttribute(position,a,b,c,barycoord,new T.Vector3())
    settings.marks.push({geometry:object.geometry.id,spot:[...p,r/object.matrixWorld.getMaxScaleOnAxis()]})
  }
}

// The bottom of the painted figure is a plane in the original stage.
// Encode the plane in the reserve slot with a negative type marker.
export function figureReserve({figureEdge,referencePlane,homeDistance,live}){
  if(figureEdge==null)return null
  const {origin,height}=referencePlane
  const down=(figureEdge-.5)*height
  const slope=live.camera.isOrthographicCamera?0:down/homeDistance
  return [origin.y-down-slope*origin.z,slope,height/816,-1]
}
