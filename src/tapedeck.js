import * as T from 'three'
import {exposureAt} from './character-time.js'
import {markDelayed} from './orbit-cards.js'
import {group,box,cyl,ring,line,arc,screw,paint,ink,batchHardware} from './drawing-kit.js'
import {buildConsole} from './tapedeck-console.js'
import {buildCabinets} from './tapedeck-cabinets.js'
import {buildTransport,guides} from './tapedeck-transport.js'

const tau=2*Math.PI
const champagne=paint('#e4c58c',{shadow:'#7ab962',highlight:'#fff6ca',spec:.38})
const black=paint('#201e29',{shadow:'#141320',spec:.09})
const steel=paint('#454655',{shadow:'#202431',spec:.6})
const oxide=paint('#555045',{shadow:'#302c2c',spec:.12})
const rimInk=ink('#211a23')
const chrome=paint('#757385',{shadow:'#373439',highlight:'#fffef9',spec:1.25})
const edge=ink('#9895aa')
const supply=[745,236,43.5],takeup=[969,233,87]

// Two stamped flanges with radiused cutouts. Looking through a window
// reveals the pack of tape, the opposite flange and the deck itself.
function flange(radius){
  const face=new T.Shape()
  face.absarc(0,0,radius,0,tau,false)
  for(let i=0;i<3;i++){
    const slot=new T.Path(),a=i*tau/3
    const p=(u,v)=>[Math.cos(a)*u-Math.sin(a)*v,Math.sin(a)*u+Math.cos(a)*v]
    slot.moveTo(...p(50,-13))
    slot.quadraticCurveTo(...p(50,-16),...p(54,-16.5))
    slot.lineTo(...p(90,-20.5))
    slot.quadraticCurveTo(...p(94,-21),...p(94.6,-17))
    slot.quadraticCurveTo(...p(97,0),...p(94.6,17.7))
    slot.quadraticCurveTo(...p(94,21),...p(91,20.5))
    slot.lineTo(...p(53,16.5))
    slot.quadraticCurveTo(...p(50,16),...p(50,13))
    slot.closePath()
    face.holes.push(slot)
  }
  // The rear face is a second stamping, registered with the front.
  return new T.ExtrudeGeometry(face,{depth:2.5,bevelSize:.54,bevelThickness:.31,bevelSegments:1,curveSegments:24})
}

function reel(parent,[x,y,r],radius,phase,hasCounter){
  const mount=group(parent,x,-y,0)
  cyl(mount,steel,0,0,3,35,6,48,40)
  cyl(mount,black,0,0,7,29,4)
  const rotor=group(mount)
  rotor.userData.animated=true
  const disc=flange(radius)
  for(const z of [8.5,23]){
    const plate=new T.Mesh(disc,champagne)
    plate.position.z=z
    rotor.add(plate)
  }
  // The rolled lip rarely takes a full second pass of the pen.
  for(const [start,end] of [[.71,1.62],[2.44,2.85],[3.49,3.96],[4.7,5.53]]){
    arc(rotor,0,0,25.9,radius-.72,start,end,.41,rimInk)
  }
  cyl(rotor,oxide,0,0,17,r,11.15,96)
  // Concentric layers around the take-up drum catch the light at its edge.
  for(let layer=48;layer<r;layer+=12){
    ring(rotor,ink('#393331'),0,0,22.65,layer,.25,80)
  }
  if(hasCounter){
    const tab=group(rotor,71*Math.cos(-tau/6),71*Math.sin(-tau/6),26)
    tab.rotation.z=-tau/6
    box(tab,black,0,0,1,20,33,2,1)
    box(tab,steel,0,0,2.2,13,26,1)
    box(tab,black,0,0,3,11,23,1)
    box(tab,'#6db249',0,3,4,6,6,1)
  }
  // Spring-loaded spindle clamp, six mounting points and a recessed lock.
  const lock=group(rotor,0,0,26)
  cyl(lock,steel,0,0,1,34,3,64)
  cyl(lock,black,0,0,7,33.1,9,64,34)
  for(let i=0;i<6;i++){
    const a=tau*(i+.33)/6
    const p=group(lock,37*Math.cos(a),37*Math.sin(a),0)
    p.rotation.z=a
    cyl(p,black,0,0,1,2.9,1.9,16)
    screw(p,0,0,2,1.72,.7*i)
  }
  cyl(lock,black,0,0,24,27,30,64,31)
  ring(lock,steel,0,0,38,26.7,1.3,56)
  ring(lock,rimInk,0,0,40,24.7,.82,64)
  for(const [r,z,a,b] of [[26.7,39.4,.55,2.35],[31.6,12,3.24,4.2],[28,37,5.82,6.2]]){
    arc(lock,0,0,z,r,a,b,.5,edge)
  }
  cyl(lock,paint('#292532',{shadow:'#181526',spec:.18}),0,0,39,24.5,1.5,56)
  const grip=group(lock,0,0,40)
  grip.rotation.z=.7
  for(let i=0;i<3;i++){
    const lug=group(grip)
    lug.rotation.z=i*tau/3
    box(lug,black,0,12,1.2,8.8,18,4,1.8)
    box(lug,steel,2,12,2.8,3,12,1.4,.6).rotation.y=.42
    line(lug,[[-3,19,3.4],[-3.5,14,3.4],[-3,9,3.4]],.6,rimInk)
  }
  cyl(lock,chrome,0,0,44,3.8,5,16,6.7)
  screw(lock,0,0,46,2.7,.4)
  return distance=>{rotor.rotation.z=phase+distance/r}
}

// Common tangents between signed radii select the top or bottom of each
// guide. Wrap the tape around the arc between the incoming and outgoing
// tangencies. It has a thin edge and the full width of the head gap.
function thread(parent){
  const route=[supply,...guides,takeup]
  const trace=[]
  let incoming
  for(let i=0;i<route.length-1;i++){
    const [x,y,r]=route[i],[u,v,s]=route[i+1]
    const next=Math.atan2(v-y,u-x)+Math.acos((r-s)/Math.hypot(u-x,v-y))
    const start=incoming??next
    const arc=Math.atan2(Math.sin(next-start),Math.cos(next-start))
    const count=i===0?0:Math.ceil(Math.abs(arc)*9)
    for(let k=0;k<=count;k++){
      const a=start+arc*k/(count||1)
      trace.push([x+r*Math.cos(a),-y-r*Math.sin(a)])
    }
    if(i===route.length-2)trace.push([u+s*Math.cos(next),-v-s*Math.sin(next)])
    incoming=next
  }
  // Sweep a rectangular strip with its long side along each roller axle.
  const vertices=[],indices=[]
  trace.forEach(([x,y],i)=>{
    const a=trace[Math.max(0,i-1)],b=trace[Math.min(i+1,trace.length-1)]
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    for(const [w,z] of [[-.9,12],[.9,12],[.9,22],[-.9,22]]){
      vertices.push(x-w*Math.sin(angle),y+w*Math.cos(angle),z)
    }
    if(i)for(let j=0;j<4;j++){
      const c=i*4+j,d=i*4+(j+1)%4
      indices.push(c-4,c,d,c-4,d,d-4)
    }
  })
  const tape=new T.BufferGeometry()
  tape.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  tape.setIndex(indices)
  tape.computeVertexNormals()
  parent.add(new T.Mesh(tape,oxide))
}

export function createTapedeck(){
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-728,728,408,-408,1,6200)
  camera.position.z=3000
  const target=new T.Vector3()
  const rig=markDelayed(group(scene,-728,408,0),new T.Vector3(728,-408,0))
  buildCabinets(rig)
  const monitor=buildConsole(rig)
  // Turn the complete deck on the console, keeping the spindles, tape
  // heads and guide rollers on a single plane of motion.
  const chassis=group(rig,862,-340,0)
  chassis.rotation.y=-.078
  const transport=group(chassis,-862,340,0)
  const deck=buildTransport(transport)
  const feed=reel(transport,supply,110,-.114,false)
  const wind=reel(transport,takeup,110,.811,true)
  thread(transport)
  batchHardware(rig)
  // Hold only the machinery on threes. Slow physics already samples
  // the incoming time when a pose rhythm is explicitly enabled.
  function update(seconds,dt,settings){
    const time=settings?.globalSync||settings?.cardOrbit?seconds:exposureAt(seconds,'threes').time
    const distance=tau*takeup[2]*time/8
    feed(distance)
    wind(distance)
    monitor(time)
    deck(time,distance)
  }
  update(0)
  return {scene,camera,target,update}
}
