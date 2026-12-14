import test from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Vector3} from 'three'
import {createBar} from '../src/bar.js'
import {skin} from '../src/bar-rig.js'
import {backEdge} from '../src/bar-stage-furniture.js'
import {topAt} from '../src/bar-stage-solids.js'

test('At the Bar set and seated actor share the same physical space',async t=>{
  const {scene,update,camera,target}=createBar()
  const [actor,set]=scene.children
  const counter=set.getObjectByName('Counter')
  const p=new Vector3()
  const ray=new Raycaster()

  await t.test('the counter carries the elbows and fingers and clears the slip',()=>{
    const meshes=actor.children.filter(o=>o.isSkinnedMesh&&
      (o.material===skin||o.material.userData.region==='cloth'))
    const down=new Vector3(0,-1,0)
    for(const time of [0,3.43,7.76,13.7]){
      update(time,1/24,{gaze:'idle'})
      scene.updateMatrixWorld(true)
      const support=new Map()
      for(const o of meshes){
        const index=o.geometry.attributes.skinIndex
        const limbs=o.skeleton.bones.map(b=>/^(Left|Right) (arm|elbow|hand|finger|middle|tip)/.exec(b.name))
        for(let i=0;i<index.count;i++){
          const joint=limbs[index.getX(i)]
          if(o.material===skin&&!joint)continue
          o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld)
          const gap=p.y-topAt(p.z)
          const margin=p.z-backEdge(p.x)
          if(o.material!==skin){
            if(gap<-.6&&gap>-54&&p.z<483)assert(margin<=.6,'The slip passes through the bar')
            continue
          }
          if(gap>3)continue
          assert(margin>0,'A contact lies behind the return')
          const part=['hand','finger','middle','tip'].includes(joint[2])?'fingers':joint[1]
          const old=support.get(part)
          if(!old||p.z<old.z)support.set(part,p.clone())
        }
      }
      // Check the actual triangles under the most distant point in
      // each contact patch. Merely matching the projected height of
      // the counter would also pass for a hand hanging in mid-air.
      for(const key of ['Left','Right','fingers']){
        const point=support.get(key)
        assert(point,'Missing '+key+' contact')
        ray.set(p.copy(point).addScaledVector(down,-12),down)
        const hit=ray.intersectObject(counter,true)[0]
        assert(hit&&Math.abs(hit.point.y-topAt(point.z))<1,'No support under '+key)
      }
    }
  })

  await t.test('cutaway walls keep the head visible across a full orbit',()=>{
    const architecture=set.children.filter(o=>/^(Ceiling|Dining room|Service door|Back bar|Pinned orders)/.test(o.name))
    const head=actor.getObjectByName('Head')
    assert(architecture.length>=5)
    for(const elevation of [0,25,55]){
      for(let angle=-180;angle<180;angle+=15){
        camera.position.setFromSphericalCoords(1840,(90-elevation)*Math.PI/180,angle*Math.PI/180).add(target)
        update(0,1/24,{gaze:'still'})
        const aim=head.getWorldPosition(p).sub(camera.position)
        ray.far=aim.length()-30
        ray.set(camera.position,aim.normalize())
        const hit=ray.intersectObjects(architecture.filter(o=>o.visible),true)[0]
        assert(!hit,`${hit?.object.name} obscures the head at ${angle}°, ${elevation}°`)
        assert(counter.visible&&set.getObjectByName('Counter service').visible)
      }
    }
  })
})
