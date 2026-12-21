import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,OrthographicCamera} from 'three'
import {block,createRangeDraw,indexBounds} from '../src/visible-ranges.js'

// Each block references a single position, optionally with a pen centreline.
function draw(xs,{axes,overscan=1,warp=0,bend=0,count=xs.length*block,z=-2}={}){
  const data=new Float32Array(xs.length*26)
  const indices=new Uint16Array(xs.length*block)
  xs.forEach((x,i)=>{
    data[i*26]=x
    if(axes)data[i*26+14]=axes[i]
    indices.fill(i,i*block,(i+1)*block)
  })
  const ranges=createRangeDraw()
  const calls=[]
  const pass={drawIndexed(...args){calls.push(args)}}
  ranges.begin(new OrthographicCamera(-1,1,1,-1,.1,10),
    {32:400,33:800,240:overscan,241:warp,242:.01,367:bend})
  ranges.draw(pass,new Matrix4().makeTranslation(0,0,z),indexBounds(indices,data,26,!!axes),count)
  return calls
}

test('cull offscreen blocks and merge adjacent runs up to the requested index count',()=>{
  assert.deepEqual(draw([-2,2]),[])
  assert.deepEqual(draw([0],{z:2}),[])
  assert.deepEqual(draw([-2,0,.5,2,-.5,0,0],{count:5*block+3}),[
    [2*block,1,block],[block+3,1,4*block]
  ])
})

test('overscan, object-space warp and portrait pen bend preserve edge geometry',()=>{
  assert.deepEqual(draw([1.15,1.011]),[])
  assert.deepEqual(draw([1.15,1.3],{overscan:1.2}),[[block,1,0]])
  assert.deepEqual(draw([1.15,1.3],{warp:1}),[[block,1,0]])
  assert.deepEqual(draw([1.011,1.02],{bend:6}),[[block,1,0]])
})

test('nib bounds include both the centreline and the maximum extrusion',()=>{
  const xs=[1.2,1.125,1.2]
  assert.deepEqual(draw(xs),[])
  assert.deepEqual(draw(xs,{axes:[.99,1.18,1.21]}),[[2*block,1,0]])
})
