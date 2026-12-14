import {Matrix4, Quaternion, Vector3} from 'three'

// The outline of a slice is the only part that can meet a shoulder.
// Keep its supports in eight directions, including the fine outer locks.
// Sample once per fit. The two performances share the resulting points.
const shapes=new WeakMap()
function envelope(tail){
  const key=tail.children[0].geometry
  if(shapes.has(key))return shapes.get(key)
  const directions=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)])
  const rings=[]
  for(const child of tail.children){
    const {position}=child.geometry.attributes
    for(let i=0;i<position.count;i++){
      const y=position.getY(i)
      if(y>-7)continue
      const x=position.getX(i),z=position.getZ(i)
      const ring=rings[Math.floor(-2*y)]??=[]
      for(let j=0;j<directions.length;j++){
        const [a,b]=directions[j]
        const depth=x*a+z*b
        if(!ring[j]||depth>ring[j].depth)ring[j]={depth,p:new Vector3(x,y,z)}
      }
    }
  }
  const points=rings.flat().map(({p})=>p)
  shapes.set(key,points)
  return points
}

// Piecewise-linear back, scapula and trapezius in the chest's sagittal
// plane. The distances include the thickness of the dress. As the tail
// turns about the local X axis each support sweeps a circle in this plane.
const slopes=[[8.34,.057],[8.94,.254],[14.57,.913]].map(([d,m])=>({
  d,m,angle:Math.atan(m),length:Math.hypot(1,m)
}))
export function hairContact(tail,chest){
  const sample=envelope(tail)
  const local=new Matrix4(),pivot=new Vector3(),v=new Vector3()
  const rotation=new Quaternion(),chestQ=new Quaternion(),x=new Vector3(1,0,0)
  return ()=>{
    tail.updateWorldMatrix(true,false)
    local.copy(chest.matrixWorld).invert().multiply(tail.matrixWorld)
    pivot.setFromMatrixPosition(local)
    local.setPosition(0,0,0)
    let lift=0
    for(const p of sample){
      v.copy(p).applyMatrix4(local)
      const y=pivot.y+v.y,z=pivot.z+v.z
      if(y>=13||z< -8.9)continue
      const radius=Math.hypot(v.y,v.z)
      if(radius<=pivot.y-13)continue
      let limit=Math.acos((pivot.y-13)/radius)
      for(const {d,m,angle,length} of slopes){
        if(z+d<=m*y){limit=-Infinity;break}
        // Solve z + d = m*y for the angle from the downward vertical.
        const t=(d+pivot.z-m*pivot.y)/(length*radius)
        if(t<1)limit=Math.min(limit,angle+Math.asin(Math.max(-1,t)))
      }
      lift=Math.max(lift,limit-Math.atan2(-v.z,-v.y))
    }
    if(!lift)return
    // Apply the smallest swing at the knot. No accumulated simulation
    // state, so a seek, reverse playback and a repeated cel agree.
    chest.getWorldQuaternion(chestQ)
    tail.parent.getWorldQuaternion(rotation).invert().multiply(chestQ)
    x.set(1,0,0).applyQuaternion(rotation)
    tail.quaternion.premultiply(rotation.setFromAxisAngle(x,lift))
  }
}
