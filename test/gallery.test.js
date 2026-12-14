import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {studies,loadStudy} from '../src/studies.js'

test('picker, scene catalog and reference images match the gallery',()=>{
  const ids=studies.map(s=>s.id)
  assert.ok(!ids.includes('walk'))
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  assert.deepEqual([...html.matchAll(/data-scene="([^"]+)"/g)].map(m=>m[1]),ids)
  const files=studies.filter(s=>s.ref).map(s=>new URL(s.ref).pathname.split('/').pop())
  // Local experiments can keep ignored references beside the public set.
  const rules=readFileSync(new URL('../.gitignore',import.meta.url),'utf8')
  const publicFiles=[...rules.matchAll(/^!\/reference\/(.+)$/gm)].map(m=>m[1])
  assert.deepEqual(publicFiles.sort(),files.toSorted())
  for(const file of files)assert.ok(existsSync(new URL('../reference/'+file,import.meta.url)),file)
})

test('Cornell can start without either portrait module',async()=>{
  const {studies:catalog}=await import('../src/studies.js?cold')
  assert.equal(typeof catalog[0].create,'function')
  for(const portrait of catalog.slice(1))assert.equal(portrait.create,undefined)
  await loadStudy(catalog[1])
  assert.equal(typeof catalog[1].create,'function')
  assert.equal(catalog[2].create,undefined)
})
