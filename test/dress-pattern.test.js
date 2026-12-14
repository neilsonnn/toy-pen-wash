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

test('four planted fingers and the thumb meet the front and side of the silk after refitting',()=>{
  const dress=createDress()
  const ray=new Raycaster(new Vector3(),new Vector3(0,0,-1))
  // Hip and waist are independent. The thumb wraps farther around the
  // side when the two measurements move in opposite directions.
  const opposite=[{...fits[1],hips:fits[2].hips},{...fits[2],hips:fits[1].hips}]
  for(const fit of [...fits,...opposite]){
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
    const thumb=front.getObjectByName('tipThumb-1')
    const pad=thumb.localToWorld(new Vector3(-.221,thumb.position.y+.242,-.477))
    const side=new Raycaster(new Vector3(-90,pad.y,pad.z),new Vector3(1,0,0))
    const hit=side.intersectObject(silk,false)[0]
    assert(hit,'thumb misses the hip')
    const gap=hit.point.x-pad.x
    assert(gap>=0&&gap<=.15,'thumb clearance '+gap+' cm at hip width '+fit.hips)
  }
})

function checkArmDimensions(figure,skeleton){
  const finger=['Index','Middle','Ring','Little','Thumb']
  const bones=new Map(skeleton.bones.map((joint,i)=>[joint.name,{
    joint,bind:new Vector3().setFromMatrixPosition(skeleton.boneInverses[i].clone().invert())
  }]))
  const segments=['clavicle','arm','elbow','wrist',...finger.flatMap(name=>['f'+name,'tip'+name])]
  for(const segment of ['head','neck']){
    const {bind,joint}=bones.get(segment)
    const neutral=bind.distanceTo(bones.get(joint.parent.name).bind)
    assert(Math.abs(joint.position.length()-neutral)<1e-5,segment+' changed length during posing')
  }
  for(const stem of segments){
    const pair=[bones.get(stem+'-1'),bones.get(stem+'1')]
    const [left,right]=pair
    const reflected=left.bind.clone()
    reflected.x*=-1
    assert(reflected.distanceTo(right.bind)<1e-6,stem+' bind positions differ')
    for(const {joint} of pair){
      assert(joint.scale.distanceToSquared(new Vector3(1,1,1))<1e-12,
        figure.name+' has a scaled '+joint.name)
    }
    const span=({joint})=>joint.getWorldPosition(new Vector3()).distanceTo(joint.parent.getWorldPosition(new Vector3()))
    assert(Math.abs(span(left)-span(right))<1e-5,stem+' changed length under articulation')
  }
}

test('the neutral torso, shoulders and fingertips mirror through the sternum at every fit',()=>{
  const dress=createDress()
  for(const fit of fits){
    dress.refit(fit)
    for(const t of [0,1.319,3.37]){
      dress.update(t)
      dress.scene.updateMatrixWorld(true)
      for(const actor of dress.scene.children){
        checkArmDimensions(actor,actor.children.find(m=>m.userData.wash==='skin').skeleton)
      }
    }
    const mesh=dress.scene.children[0].children.find(o=>o.userData.wash==='skin')
    const {geometry:g,skeleton:{bones}}=mesh
    const {position:p,skinIndex:joint,skinWeight:weight}=g.attributes
    const key=(i,side=1)=>[p.getX(i)*side,p.getY(i),p.getZ(i)].map(n=>Math.round(n*1e4)).join(',')
    const pairs=new Map()
    for(let i=0;i<p.count;i++)pairs.set(key(i),i)
    const mirror=name=>name.replace(/-?1$/,n=>n==='1'?'-1':'1')
    for(let i=0;i<p.count;i++){
      if(p.getY(i)<65)continue
      const j=pairs.get(key(i,-1))
      assert.notEqual(j,undefined,'unpaired neutral vertex at '+key(i))
      for(let k=i*4;k<i*4+4;k++){
        if(weight.array[k]<1e-5)continue
        let w=0
        for(let q=i*4;q<i*4+4;q++)if(joint.array[q]===joint.array[k])w+=weight.array[q]
        const other=mirror(bones[joint.array[k]].name)
        let reflected=0
        for(let q=j*4;q<j*4+4;q++)if(bones[joint.array[q]].name===other)reflected+=weight.array[q]
        assert(Math.abs(w-reflected)<1e-4,'uneven weight for '+other+' at '+key(i))
      }
    }
  }
})

function boundaryLoops(g){
  const n=g.userData.surfaceCounts[0],p=g.attributes.position
  const edges=new Map()
  function edge(a,b){
    const k=a<b?a*n+b:b*n+a
    const signed=edges.get(k)||0
    assert(a!==b && signed!==2,'overlapping or degenerate edge')
    const sign=a<b?1:-1
    assert.notEqual(signed,sign,'inconsistent winding')
    edges.set(k,signed?2:sign)
  }
  for(let i=0;i<g.index.count;i+=3){
    const a=g.index.getX(i)
    if(a>=n)continue
    const b=g.index.getX(i+1),c=g.index.getX(i+2)
    edge(a,b)
    edge(b,c)
    edge(c,a)
  }
  const boundary=new Map(),loops=[]
  for(const [k,v] of edges)if(v!==2){
    const a=Math.floor(k/n),b=k%n
    const from=v===1?a:b,to=v===1?b:a
    assert(!boundary.has(from),'branched boundary')
    boundary.set(from,to)
  }
  for(const start of boundary.keys()){
    let i=start
    const heights=[]
    do {
      assert(boundary.has(i),'open seam')
      const next=boundary.get(i)
      boundary.delete(i)
      heights.push(p.getY(i))
      i=next
    } while(i!==start)
    loops.push([Math.min(...heights),Math.max(...heights)].map(y=>+y.toFixed(3)))
  }
  return loops.sort(([a],[b])=>a-b)
}

test('all fingertip poles, webs, wrists, armholes and cloth panels meet without extra openings',()=>{
  const dress=createDress()
  for(const fit of fits){
    dress.refit(fit)
    const front=dress.scene.children[0]
    const {backPoint:point,fabric,armhole,outer}=draft(fit)
    const loops=kind=>boundaryLoops(front.children.find(m=>m.userData.wash===kind).geometry)
    const base=+(point-2).toFixed(3)
    assert.deepEqual(loops('skin'),[[base,base]],'Only the lower torso can be open beneath the dress')
    // Compare the physical edges, including the turned-up outer
    // shoulders and the scoop at the front of the rolled collar.
    const rounded=y=>+Math.fround(y).toFixed(3)
    const crest=Array.from({length:17},(_,i)=>141.5-1.2*(i/16)**2)
    const openings=[-1,1].map(s=>{
      const ends=crest.flatMap(h=>[armhole(h),outer(h)].map(a=>fabric(s*a,h).y))
      return [rounded(fabric(s*armhole(124.2),124.2).y),rounded(Math.max(...ends))]
    })
    assert.deepEqual(loops('silk'),[
      [fit.hem,fit.hem],[+point.toFixed(3),140.3],...openings,[140.618,142.987]
    ])
  }
})
