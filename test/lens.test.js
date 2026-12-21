import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector2,Vector3 } from 'three'
import { fisheyeDirection, lensParameters, lensScissor, paperPoint, sensorPoint } from '../src/lens.js'

test('the sensor crop keeps curved rays, displaced ink and the full wet border',()=>{
  const base={horizon:.271,distortion:.12,penScale:1,rough:1,scrawl:2.5,
    bleed:3,registration:3,underwash:2.5}
  for(const [w,h] of [[975,2110],[1920,1080]]){
    for(const style of [{streetLens:true,lensExtentSq:.36},{fisheye:136,lensZoom:3,sensorDiagonal:1.2}]){
      const settings={...base,...style}
      const lens=lensParameters(settings)
      const target={width:Math.ceil(w*1.25),height:Math.ceil(h*1.25)}
      const [left,top]=lensScissor(settings,lens,[w,h],target)
      assert(left+top>0)
      // Sweep the perimeter beyond the last visible pixel. The maximum
      // scrawl travels 7.655 drawing pixels and wet samples reach 19.1.
      const d=2*7.655*h/816
      for(let i=-30;i<=30;i++)for(const side of [-1,1]){
        for(const [x,y] of [[i/30,side],[side,i/30]]){
          const p=new Vector2(x*(1+d/w),y*(1+d/h))
          const uv=sensorPoint(p,settings,w/h).divideScalar(lens.overscan)
          const wet=19.1*h/(816*lens.overscan)
          assert(((1-Math.abs(uv.x))/2-wet/w)*target.width>=left+1)
          assert(((1-Math.abs(uv.y))/2-wet/h)*target.height>=top+1)
        }
      }
      assert.equal(lensScissor({...settings,clay:.1},lens,[w,h],target),undefined)
      assert.equal(lensScissor({...settings,contactWash:.1},lens,[w,h],target),undefined)
    }
  }
})

test('a flat lens is the identity and the optical center and reference ray stay fixed',()=>{
  const p=new Vector2(.91,-.63)
  const result=sensorPoint(p,{})
  assert.notEqual(result,p)
  assert.deepEqual(result,new Vector2(.91,-.63))
  assert.equal(lensParameters({}).overscan,1)
  const radius=Math.sqrt(.2)
  for(const settings of [{distortion:.035},{distortion:.42},{distortion:-.2}]){
    for(const v of [new Vector2(),new Vector2(radius,-radius)]){
      assert(sensorPoint(v,settings).distanceTo(v)<1e-10)
    }
  }
})

test('fisheye expands peripheral rays and preserves equal physical radii',()=>{
  const lens={fisheye:140,sensorDiagonal:1.5}
  const aspect=16/9
  const {theta}=lensParameters({fisheye:300,panorama:true})
  const axis=new Vector3(0,0,-1)
  for(const r of [.25,.5,.75,1]){
    const ray=fisheyeDirection(new Vector3(),new Vector2(r,r),theta,aspect)
    assert(Math.abs(ray.angleTo(axis)-r*150*Math.PI/180)<1e-10)
  }
  const top=sensorPoint(new Vector2(0,1),lens,aspect)
  const side=sensorPoint(new Vector2(1/aspect,0),lens,aspect)
  assert(Math.abs(top.y-side.x*aspect)<1e-10)
  assert(sensorPoint(new Vector2(1,1),lens).x>1.4)
  assert(sensorPoint(new Vector2(.1,0),lens).x<.1)
  assert.deepEqual(sensorPoint(new Vector2(.75,.3),{framing:1.5}),new Vector2(.5,.3/1.5))
})

test('a larger sensor keeps the original rays and extends smoothly past its corners',()=>{
  const reference=1456/816
  for(const aspect of [393/852,1,1812/627,4]){
    // Fractions of the viewport covered by the centered original.
    const fraction=new Vector2(Math.min(1,reference/aspect),Math.min(1,aspect/reference))
    const lensExtentSq=(aspect**2+1)/((aspect*fraction.x)**2+fraction.y**2)
    for(const style of [{distortion:.035},{distortion:.42},{distortion:-.2,framing:1.55},
      {distortion:.33,framing:1.015,horizon:.145},{horizon:.32}]){
      const extended={...style,lensExtentSq}
      const {overscan}=lensParameters(extended)
      for(const p of [new Vector2(1,1),new Vector2(-.68,.41),new Vector2(0,-1)]){
        const ray=sensorPoint(p.clone().multiply(fraction),extended,aspect)
        assert(ray.divide(fraction).distanceTo(sensorPoint(p,style,reference))<1e-10)
      }
      let last=0
      for(let i=1;i<=64;i++){
        const p=new Vector2(i/64,i/64)
        const ray=sensorPoint(p,extended,aspect)
        assert(ray.x>last && ray.x<=overscan,'No foldover or clamped border in the extra field')
        assert(paperPoint(ray,extended,aspect).distanceTo(p)<1e-6)
        last=ray.x
      }
    }
  }
})

test('overscan contains the entire sensor perimeter, including negative distortion at wide framing',()=>{
  for(const fisheye of [0,25,40,65])for(const distortion of [-.2,0,.42])for(const framing of [.8,1,1.55]){
    const settings={fisheye,distortion,framing}
    const {overscan}=lensParameters(settings)
    assert(Number.isFinite(overscan) && overscan>=1)
    for(let i=-16;i<=16;i++)for(const side of [-1,1]){
      for(const v of [new Vector2(side,i/16),new Vector2(i/16,side)]){
        const ray=sensorPoint(v,settings)
        const extent=Math.max(Math.abs(ray.x),Math.abs(ray.y))
        assert(extent<=overscan+1e-10,`Ray at ${v.toArray()} exceeds overscan for ${JSON.stringify(settings)}`)
      }
    }
  }
})

test('paper coordinates round trip through distorted projections',()=>{
  for(const settings of [{},{fisheye:52,distortion:.07},{distortion:-.2,framing:1.55},{fisheye:65,distortion:.42,framing:.8}]){
    for(const p of [new Vector2(0,0),new Vector2(.86,-.71),new Vector2(-.22,.5),new Vector2(1,1)]){
      const q=sensorPoint(p,settings)
      assert(paperPoint(q,settings).distanceTo(p)<.00001)
    }
  }
})
