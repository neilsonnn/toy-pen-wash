import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {initial,studies} from '../src/studies.js'
import {createCupPhysics} from '../src/cup-physics.js'

test('the tumbler can tip freely or stay upright during the same base grab',async t=>{
  const root=new Group()
  const physics=await createCupPhysics([{root,kind:'water'}])
  t.after(()=>physics.dispose())
  function lift(){
    physics.reset()
    assert(physics.grab(root,new Vector3(247,10,204)))
    physics.move(new Vector3(30,400,180))
    for(let i=0;i<75;i++)physics.step(1/60)
    physics.release()
    return new Vector3(0,1,0).applyQuaternion(root.quaternion).y
  }
  const defaults=initial(studies.find(study=>study.id==='coffee'))
  physics.setKeepUpright(defaults.keepUpright)
  assert(lift()>.9)
  physics.setKeepUpright(false)
  assert(lift()<0)
  for(let i=0;i<300;i++)physics.step(1/60)
  assert(Math.abs(root.matrixWorld.elements[5])<.5)
  physics.setKeepUpright(true)
  assert(lift()>.9)
})
