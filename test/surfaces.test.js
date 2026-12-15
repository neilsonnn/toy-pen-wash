import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Mesh, OrthographicCamera, Scene, Vector2, Vector3 } from 'three'
import { paint, setPaint } from '../src/paint.js'
import { lift } from '../src/reserve.js'

test('a glaze cannot steal a lift from a surface, world and object coordinates remain distinct',()=>{
  const scene=new Scene()
  const camera=new OrthographicCamera(-1,1,1,-1,1,30)
  camera.position.z=12
  camera.updateMatrixWorld()
  const root=new Mesh(new BoxGeometry(),paint('#ffcaaa',{region:'skin'}))
  root.position.z=3
  const tint=new Mesh(new BoxGeometry(),paint('#a56551',{region:'skin',glaze:true}))
  tint.position.z=3.02
  scene.add(tint,root)
  scene.updateMatrixWorld()
  const settings={radius:22,marks:[]}
  const pick=()=>lift({scene,camera},new Vector2(),settings)
  pick()
  settings.world=true
  pick()
  assert.equal(settings.marks[0].geometry,root.geometry.id)
  assert.equal(settings.marks[0].spot[2],.5)
  assert.equal(settings.marks[1].geometry,-1)
  assert.equal(settings.marks[1].spot[2],3.5)
})

test('the global cut tracks the original frame and the surface controls reach the GPU',()=>{
  const frame=new Float32Array(276)
  const key={angle:0,elevation:0,tint:'#202020',glint:'#ffffcc',edge:.15,shade:1,spec:1}
  const settings={blank:[],marks:[{geometry:-1,spot:[1,2,3,4]}],figure:key,environment:key,
    strategy:2,palette:0,wet:1,rough:1,coverage:1,viewAware:true,lineOnly:false,
    worldCut:.5,slope:90,surfaces:.75,patchSize:2,vignette:.25}
  const origin=new Vector3(-8,35,0)
  setPaint(frame,settings,{paper:'#fffefa',scale:.0017,referencePlane:{height:16,origin}})
  assert(frame.every(Number.isFinite))
  assert.equal(frame[208],-1)
  assert(Math.abs(frame[248]*origin.x+frame[249]*origin.y-frame[250])<1e-6)
  assert.equal(frame[251],1)
  assert.deepEqual([...frame.slice(272)],[.75,2,.25,0])
})
