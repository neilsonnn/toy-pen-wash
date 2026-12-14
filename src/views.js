import { Box3, Vector3 } from 'three'

const presets={
  'fish-eye':[['Swimmer','Swimmer']],
  dress:[
    ['Hand on hip','Rei · hand on hip'],['Over shoulder','Rei · over shoulder']
  ],
  'blue-boss':[['Blue boss','Blue boss']],
  boss:[
    ['The boss','Boss · central'],['Left portrait','Boss · profile'],['Right portrait','Boss · eyes closed'],
  ],
  bar:[
    ['At the counter','Mina · late shift'],
    ['From the stools',[71,422,1232],[789,382,40]],
    ['From the taps',[1417,641,750],[675,440,68]],
  ],
  night:[
    ['Along the counter',[-93,145,-92],[12,126,-196]],
    ['Behind the bar',[19,166,-227],[9,120,-146]],
    ['Down the alley',[-88,108,-235],[-132,72,-450]],
    ['Man in cap','Last round'],['Regular','Regular'],['Bartender','Bartender'],
    ['Back table','Late supper'],['At the entrance','Arrival']
  ]
}

// A little figure eight with a secondary bounce. Always sample relative
// to the opening angle so the loop closes even after a dropped frame.
export function makeTurnaround(orbit){
  const yaw=orbit.getAzimuthalAngle(),pitch=orbit.getPolarAngle()
  const radius=orbit.getDistance()
  let seconds=0
  return elapsed=>{
    seconds=(seconds+elapsed)%6
    const phase=seconds*Math.PI/3
    const sweep=.25*Math.sin(phase)+.018*Math.sin(2*phase)+.012*Math.sin(4*phase)
    const bob=.064*Math.sin(2*phase)-.013*Math.sin(5*phase)
    orbit.object.position.setFromSphericalCoords(radius,pitch-bob,yaw-sweep).add(orbit.target)
    orbit.update()
  }
}

export function makeViews({scene,camera},id,orbit){
  const list=presets[id]||[]
  const background=scene.background
  const visible=scene.children.map(c=>c.visible)
  const distance=orbit.getDistance()
  let active=0,minAspect=0
  function set(i=0,portrait=false,reserve=null){
    active=i
    minAspect=0
    scene.children.forEach((c,j)=>c.visible=visible[j])
    scene.background=background
    if(!list.length){orbit.reset();return}
    orbit.minZoom=id==='boss'||id==='dress'?.12:.35
    orbit.maxZoom=id==='boss'||id==='dress'?12:5
    orbit.minDistance=id==='night'?10:id==='bar'?155:distance*.18
    orbit.maxDistance=id==='night'?550:distance*2.1
    orbit.reset()
    if(!i)return
    const [,where,aim]=list[i-1]
    if(aim){
      orbit.target.fromArray(aim)
      camera.position.fromArray(where)
    }else{
      const root=scene.getObjectByName(where)
      if(!root)return
      scene.background=null
      for(const child of scene.children)child.visible=child===root
      const bounds=new Box3().setFromObject(root,true)
      const head=root.getObjectByName(id==='dress'?'head':'Head')
      const size=bounds.getSize(new Vector3())
      let height=portrait?size.y*(id==='night'?.46:id==='boss'?.24:.34):size.y*1.16
      const focus=bounds.getCenter(orbit.target)
      if(reserve){
        // Keep the entire painted region centered while circling the model.
        // The paper boundary and focal point stay put through the rotation.
        const bottom=reserve[0]+reserve[1]*focus.z
        height=(bounds.max.y-bottom)*1.09
        focus.y=(bounds.max.y+bottom)/2
        minAspect=Math.max(size.x,size.z)*1.1/height
      }else if(portrait && head){
        head.getWorldPosition(focus)
        if(id==='bar')height=2.72*(bounds.max.y-focus.y)
        if(id==='blue-boss')height=510
        focus.y-=id==='blue-boss'?16:height*.11
      }
      const axis=new Vector3(0,0,1)
      if(head?.userData.forward)axis.copy(head.userData.forward).transformDirection(head.matrixWorld)
      else if(head && id!=='dress' && (id!=='boss'||!portrait))head.getWorldDirection(axis)
      axis.setY(0).normalize()
      if(id==='night'&&portrait){
        // Keep the lane's wide lens for the set. Back up for a portrait
        // so a raised glass or hand doesn't dwarf the head.
        camera.zoom=2.25
        camera.updateProjectionMatrix()
        if(where==='Last round')axis.applyAxisAngle(camera.up,.77)
        axis.y=.12
        axis.normalize()
      }
      let d=distance
      if(camera.isOrthographicCamera){
        camera.zoom=(camera.top-camera.bottom)/height
        camera.updateProjectionMatrix()
      }else if(id==='bar'&&!portrait){
        // The hands extend beyond the torso. Frame the horizontal sweep
        // of the whole asset so the elbows also clear a narrow viewport
        // when the camera moves from the face to the back.
        const radius=.5*Math.hypot(size.x,size.z)
        const focal=camera.projectionMatrix.elements[5]
        d=.54*size.y*focal+radius
        minAspect=1.1*focal*radius/Math.sqrt(d*d-radius*radius)
      }else d=height*.5*camera.projectionMatrix.elements[5]+(reserve?size.z*.41:id==='bar'?130:0)
      camera.position.copy(focus).addScaledVector(axis,d)
    }
    orbit.update()
  }
  return {list,set,get active(){return active},get minAspect(){return minAspect},get solo(){return !!active&&!list[active-1][2]}}
}
