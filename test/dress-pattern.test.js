import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { measures, pattern } from '../src/dress-measures.js'
import { draft } from '../src/dress-pattern.js'
import { createDress } from '../src/dress.js'

const fits=[2,3,4].map(i=>pattern(Object.fromEntries(measures.map(row=>[row[0],row[i]]))))

test('body and silk contours meet at the seams without pinching the straps',()=>{
  for(const m of fits){
    const {body,fabric,backPoint,lower,inner,outer,armhole}=draft(m)
    const join=(h,a,b)=>{
      assert(fabric(a,h).distanceTo(fabric(b,h))<1e-5,`open seam at ${h} cm, strap ${m.strap}`)
    }
    join(backPoint,lower(backPoint),Math.PI)
    join(121.4,lower(121.4),inner(121.4))
    join(124.2,armhole(124.2),outer(124.2))
    join(141.5,armhole(141.5),outer(141.5))
    join(140.3,inner(140.3),Math.PI)
    for(let i=0;i<=128;i++){
      const h=m.hem+(142.5-m.hem)*i/128
      for(const surface of [body,fabric]){
        assert(surface(-Math.PI,h).distanceTo(surface(Math.PI,h))<1e-5)
        for(const side of [-Math.PI/2,Math.PI/2]){
          assert(surface(side-1e-6,h).distanceTo(surface(side+1e-6,h))<1e-3)
        }
      }
      const y=124.2+(141.5-124.2)*i/128
      assert(inner(y)>outer(y),`strap crosses itself at ${y} cm, strap ${m.strap}`)
      if(i>0&&i<128)assert(outer(y)>armhole(y),`armhole closes at ${y} cm, strap ${m.strap}`)
    }
  }
})

test('four planted finger pads stay just above the posed silk after refitting',()=>{
  const dress=createDress()
  const ray=new Raycaster(new Vector3(),new Vector3(0,0,-1))
  for(const fit of fits){
    dress.refit(fit)
    dress.scene.updateMatrixWorld(true)
    const front=dress.scene.children[0]
    const silk=front.children.find(mesh=>mesh.userData.wash==='silk')
    for(const finger of ['Index','Middle','Ring','Little']){
      const tip=front.getObjectByName('tip'+finger+'-1')
      const pad=tip.localToWorld(new Vector3(0,tip.position.y+.62,-.55))
      ray.ray.origin.set(pad.x,pad.y,90)
      const hit=ray.intersectObject(silk,false)[0]
      assert(hit,`${finger} misses the dress at hip width ${fit.hips}`)
      const gap=pad.z-hit.point.z
      assert(gap>=0&&gap<=.15,`${finger} clearance ${gap} cm at hip width ${fit.hips}`)
    }
  }
})
