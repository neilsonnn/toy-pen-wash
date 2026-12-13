import { Box3, Vector3 } from 'three'

const presets={
  dress:[
    ['Hand on hip','Rei · hand on hip'],['Over shoulder','Rei · over shoulder']
  ],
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
    ['Down the alley',[-103,138,-204],[-117,128,-462]],
    ['Man in cap','Last round'],['Regular','Regular'],['Bartender','Bartender'],
    ['Back table','Late supper'],['At the entrance','Arrival']
  ]
}

export function makeViews({scene,camera},id,orbit){
  const list=presets[id]||[]
  const background=scene.background
  const visible=scene.children.map(c=>c.visible)
  const distance=orbit.getDistance()
  let active=0
  function set(i=0,portrait=false){
    active=i
    scene.children.forEach((c,j)=>c.visible=visible[j])
    scene.background=background
    orbit.autoRotate=false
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
      const height=portrait?size.y*(id==='night'?.39:id==='boss'?.24:id==='bar'?.36:.34):size.y*1.16
      const focus=bounds.getCenter(orbit.target)
      if(portrait && head){
        head.getWorldPosition(focus)
        focus.y-=height*.11
      }
      const axis=new Vector3(0,0,1)
      if(head && id!=='bar' && id!=='dress' && (id!=='boss'||!portrait))head.getWorldDirection(axis)
      axis.setY(0).normalize()
      let d=distance
      if(camera.isOrthographicCamera){
        camera.zoom=(camera.top-camera.bottom)/height
        camera.updateProjectionMatrix()
      }else d=height*.5*camera.projectionMatrix.elements[5]+(id==='bar'?130:0)
      camera.position.copy(focus).addScaledVector(axis,d)
    }
    orbit.update()
  }
  return {list,set,get active(){return active},get solo(){return !!active&&!list[active-1][2]}}
}
