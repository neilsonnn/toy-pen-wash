// Large environments can sample all six directions. Studies with a single
// perspective source need headroom before the 180 degree singularity.
export const maxFisheye=settings=>settings.panorama?300:150
export const minimumZoom=settings=>settings.streetLens?.35:Math.max(.35,(settings.fisheye||0)/maxFisheye(settings))

export function lensParameters(settings){
  if(settings.streetLens){
    // Negative angle selects Hillside's original fully bowed projection.
    const barrel=settings.distortion??0
    const scale=1/(settings.framing??1)
    const maxBow=.32+1/9
    const bound=Math.max(.834+Math.max(0,.06+barrel)+1.62*maxBow,.864+.62+.18)
    return {theta:-1,barrel,scale,overscan:Math.ceil(16*bound*scale)/16}
  }
  if(settings.fisheye){
    // Equidistant projection: ray angle = normalized radius * half FOV.
    // Convert the ray back to the rectilinear camera's sensor coordinates.
    const theta=Math.min(maxFisheye(settings),settings.fisheye/(settings.lensZoom??1))*Math.PI/360
    const diagonal=settings.sensorDiagonal??1
    const scale=theta/diagonal
    // For a fisheye the second lens component selects the cube atlas.
    if(theta>75*Math.PI/180)return {theta,barrel:1,scale,overscan:1,cube:true}
    const overscan=Math.max(1,Math.tan(theta)/diagonal)
    return {theta,barrel:0,scale,overscan}
  }
  const barrel=settings.distortion??0
  const scale=1/(settings.framing??1)
  const overscan=Math.max(1,scale+Math.max(barrel*(1+1/8-.2),-barrel*.2))
  return {theta:0,barrel,scale,overscan}
}

function distortion(r2,barrel,scale){
  const excess=Math.max(0,r2-1)
  return scale+barrel*(Math.min(1,r2)+excess/(1+8*excess)-.2)
}

// Arch the horizon around the centre of the fitted sheet. Increasing
// the arch stretches the lower corners and leaves the zenith in place.
function arch(point,{horizon,lensExtentSq=1},aspect,inverse=false){
  if(!horizon)return point
  const diagonal=Math.sqrt((1+aspect*aspect)/lensExtentSq)
  const x=point.x*aspect/diagonal
  const amount=horizon*Math.min(1,x*x)
  const top=Math.min(1,.48*diagonal)
  point.y=inverse?(point.y-amount*top)/(1-amount):point.y+amount*(top-point.y)
  return point
}
function radius(point,aspect){
  return Math.hypot(point.x*aspect,point.y)/Math.hypot(aspect,1)
}

// Unlike a point on a forward perspective plane, a direction can
// represent rays at the horizon and behind the viewer.
export function fisheyeDirection(out,point,theta,aspect){
  const x=point.x*aspect,y=point.y
  const length=Math.hypot(x,y)
  const angle=theta*length/Math.hypot(aspect,1)
  const k=length?Math.sin(angle)/length:0
  return out.set(x*k,y*k,-Math.cos(angle))
}

export function sensorPoint(point,settings,aspect=16/9){
  const {theta,barrel,scale}=lensParameters(settings)
  if(theta<0){
    const p=arch(point.clone(),settings,aspect)
    const inv=Math.sqrt((settings.lensExtentSq??1)/(aspect*aspect+1))
    const x2=Math.min(1,(point.x*aspect*inv)**2)
    const y=-point.y*Math.min(inv,.60)
    const t=(y+.103)**2,extra=Math.max(0,t-.32)
    const bow=Math.min(t,.32)+extra/(1+9*extra)
    p.x*=.834+(.06+barrel)*x2+1.62*bow
    p.y+=point.y*(-.136+.62*y*y/(1+y*y)+.18*x2)
    return p.multiplyScalar(scale)
  }
  if(theta){
    const angle=theta*radius(point,aspect)
    return point.clone().multiplyScalar(angle?scale*Math.tan(angle)/angle:scale)
  }
  const p=arch(point.clone(),settings,aspect)
  return p.multiplyScalar(distortion(radius(p,aspect)**2*(settings.lensExtentSq??1),barrel,scale))
}

export function paperPoint(sensor,settings,aspect=16/9){
  const {theta,barrel,scale}=lensParameters(settings)
  if(theta<0){
    // The two axes have different curvature. Solve for both together
    // so annotations and picks remain attached to the rendered surface.
    const q=sensor.clone(),h=.00001
    const sample=(x,y)=>sensorPoint(q.clone().set(x,y),settings,aspect)
    for(let i=0;i<12;i++){
      const a=sample(q.x,q.y)
      const error=sensor.clone().sub(a)
      if(error.lengthSq()<1e-16)break
      const dx=sample(q.x+h,q.y).sub(a),dy=sample(q.x,q.y+h).sub(a)
      const det=dx.cross(dy)
      q.x+=h*error.cross(dy)/det
      q.y+=h*dx.cross(error)/det
    }
    return q
  }
  const r=radius(sensor,aspect)
  if(theta){
    const angle=Math.atan(r*theta/scale)
    return sensor.clone().multiplyScalar(r?angle/(theta*r):1/scale)
  }
  if(!barrel||!r)return arch(sensor.clone().multiplyScalar(1/scale),settings,aspect,true)
  let a=0,b=1
  for(let i=0;i<22;i++){
    const t=(a+b)*.5
    if(t*distortion(t*t*(settings.lensExtentSq??1),barrel,scale)>r)b=t
    else a=t
  }
  return arch(sensor.clone().multiplyScalar((a+b)*.5/r),settings,aspect,true)
}

// A zero span leaves the traditional page-space brush active.
export function writeStrokeSpace(params,offset,camera,settings){
  if(!settings.surfaceStrokes||settings.strategy!==2){
    params[offset+16]=0
    return
  }
  camera.matrixWorld.toArray(params,offset)
  const m=camera.projectionMatrix.elements
  params.set([2/m[0],-2/m[5],camera.near,camera.far],offset+16)
}
