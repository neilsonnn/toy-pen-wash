import {Box3,Frustum,Matrix4,Vector3} from 'three'

// Large pen batches are in construction order. Keep their vertex and
// index buffers unchanged, but bound short runs of consecutive triangles.
export const block=3*128
export function indexBounds(indices,data,stride,nib){
  const bounds=[],p=new Vector3(),axis=new Vector3()
  let radiusSq=0
  for(let start=0;start<indices.length;start+=block){
    const box=new Box3()
    const end=Math.min(start+block,indices.length)
    for(let i=start;i<end;i++){
      const offset=indices[i]*stride
      p.fromArray(data,offset)
      if(nib){
        // The nib expands from its centreline to at most 2.5 / .72.
        axis.fromArray(data,offset+14)
        box.expandByPoint(axis)
        p.lerp(axis,1-2.5/.72)
        radiusSq=Math.max(radiusSq,p.distanceToSquared(axis))
      }
      box.expandByPoint(p)
    }
    bounds.push(box)
  }
  return {boxes:bounds,radius:Math.sqrt(radiusSq)}
}

export function createRangeDraw(){
  const projection=new Matrix4(),clip=new Matrix4(),frustum=new Frustum(),box=new Box3()
  let warp,bend,aspect,padX,padY,view
  function begin(camera,frame,scissor){
    view=camera
    aspect=frame[33]/frame[32]
    bend=.9*frame[367]/816
    padX=frame[240]*(scissor?scissor[2]/frame[32]:1)+.001
    padY=frame[240]*(scissor?scissor[3]/frame[33]:1)+.001
    warp=.0011*1.422*Math.abs(frame[241]/frame[242])+.0001
  }
  function draw(pass,modelView,{boxes,radius},count){
    // The pen bends in clip space at the centreline's depth. Allow for
    // the depth difference to the warped tip, even at the near plane.
    let shift=bend
    if(radius&&bend&&view.isPerspectiveCamera){
      const m=modelView.elements
      const depth=(radius+Math.sqrt(3)*warp)*Math.hypot(m[2],m[6],m[10])
      shift*=1+depth/view.near
    }
    projection.makeScale(1/(padX+shift*aspect),1/(padY+shift),1).multiply(view.projectionMatrix)
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(projection,modelView))
    let first=0
    for(let start=0;start<count;start+=block){
      if(frustum.intersectsBox(box.copy(boxes[start/block]).expandByScalar(warp)))continue
      // Coalesce neighbouring visible runs, preserving drawing order.
      if(start>first)pass.drawIndexed(start-first,1,first)
      first=start+block
    }
    if(first<count)pass.drawIndexed(count-first,1,first)
  }
  return {begin,draw}
}
