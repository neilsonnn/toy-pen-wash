import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {studies,initial,loadStudy} from '../src/studies.js'

test('picker, scene catalog and reference images match the gallery',()=>{
  const ids=['cornell','blue-boss','smoker']
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  assert.deepEqual(studies.map(s=>s.id),ids)
  assert.deepEqual([...html.matchAll(/data-scene="([^"]+)"/g)].map(m=>m[1]),ids)
  const files=studies.filter(s=>s.ref).map(s=>new URL(s.ref).pathname.split('/').pop())
  assert.deepEqual(files,['blue-boss.jpg','mob-boss.jpg'])
  assert.deepEqual(readdirSync(new URL('../reference/',import.meta.url)).filter(f=>!f.startsWith('.')).sort(),files)
})

test('Smoker starts with both side portraits and can isolate the central figure',async()=>{
  const study=await loadStudy(studies.find(s=>s.id==='smoker'))
  assert.equal(study.title,'Smoker')
  const settings=initial(study)
  const {scene,update}=study.create()
  update(0,0,settings)
  assert.deepEqual(scene.children.map(c=>c.visible),[true,true,true])
  settings.supportingPortraits=false
  update(0,0,settings)
  assert.deepEqual(scene.children.map(c=>c.visible),[true,false,false])
})

test('Cornell can start without either portrait module',async()=>{
  const {studies:catalog}=await import('../src/studies.js?cold')
  assert.equal(typeof catalog[0].create,'function')
  for(const portrait of catalog.slice(1))assert.equal(portrait.create,undefined)
  await loadStudy(catalog[1])
  assert.equal(typeof catalog[1].create,'function')
  assert.equal(catalog[2].create,undefined)
})
