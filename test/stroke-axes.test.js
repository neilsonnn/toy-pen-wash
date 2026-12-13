import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry, Float32BufferAttribute, Group, Vector3} from 'three'
import {ink,paint} from '../src/paint.js'
import {batchSurfaces,markStroke,writeStrokeAxes} from '../src/surfaces.js'
import {figureBuilder} from '../src/humanoid.js'
import {viewDrawing} from '../src/view-lines.js'

const pen=ink('#171320')
const points=vertices=>new BufferGeometry().setAttribute('position',new Float32BufferAttribute(vertices,3))

test('only authored nib rings collapse, in transformed bind space and without bias from the seam',()=>{
  const glyph=points([1,1,1,2,4,8,3,6,9])
  const line=markStroke(points([
     2,0,0, 0,2,0, -2,0,0, 0,-2,0, 2,0,0,
     1,0,6, 0,1,6, -1,0,6, 0,-1,6, 1,0,6
  ]),pen,4,{seam:true})
  const nib=markStroke(points([1,0,0,-.5,1,0,-.5,-1,0]),pen,3)
  const batch=batchSurfaces([glyph,line,nib,glyph])
  batch.scale(3,.8,2).rotateY(Math.PI/2).translate(8,9,10)
  const {position}=batch.attributes
  const values=new Float32Array(position.count*26).fill(-42)
  assert(writeStrokeAxes(batch,values,14,26))
  for(let i=0;i<position.count;i++){
    const offset=26*i+14
    const axis=new Vector3().fromArray(values,offset)
    if(i<3||i>=16)assert(axis.equals(new Vector3().fromBufferAttribute(position,i)))
    else assert(axis.distanceTo(new Vector3(i>=8&&i<13?20:8,9,10))<1e-5)
    assert.equal(values[offset-1],-42)
    assert.equal(values[offset+3],-42)
  }
})

test('fixed eye details, bright glints and solid paint retain the authored width',()=>{
  const tools=figureBuilder('Face')
  const head=tools.bone('Head',tools.base,0,0,0)
  const path=[[0,0,0],[1,.6,0],[2,1,.2]]
  tools.fixedStroke(head,pen,path)
  tools.stroke(head,pen,path)
  tools.stroke(head,ink('#ffebbc'),path)
  tools.stroke(head,paint('#111111'),path)
  tools.finish()
  assert.equal(head.children.length,3)
  for(const {material,geometry:g} of head.children){
    const p=g.attributes.position
    const data=new Float32Array(p.count*3).fill(-1)
    assert.equal(writeStrokeAxes(g,data,0,3),material===pen)
    if(material===pen){
      const first=g.userData.surfaceCounts[0]*3
      assert.deepEqual(data.slice(0,first),p.array.slice(0,first))
      assert.notDeepEqual(data.slice(first),p.array.slice(first))
    }else assert(data.every(v=>v===-1))
  }
})

test('view-specific pen morphs reuse their existing axes without affecting blinks or lashes',()=>{
  const parent=new Group()
  for(const fixedWidth of [false,true]){
    const nib=viewDrawing(parent,pen,'Contour',{side:1,from:0,to:45,fixedWidth})
    nib.path((x,y,d)=>[x,y,d],[[0,0],[1,1],[3,1]],.5)
    nib.finish()
    const g=parent.children.at(-1).geometry
    const axis=g.morphAttributes.position[0].array
    const data=axis.slice()
    assert.equal(writeStrokeAxes(g,data,0,3),!fixedWidth)
    assert.deepEqual(data,axis)
  }
  const blink=markStroke(points([0,0,0,2,0,0,1,1,1]),pen,3)
  blink.morphAttributes.position=[blink.attributes.position.clone()]
  const data=new Float32Array(9).fill(.25)
  assert.equal(writeStrokeAxes(blink,data,0,3),false)
  assert(data.every(v=>v===.25))
})
