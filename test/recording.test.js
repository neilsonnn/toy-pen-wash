import test from 'node:test'
import assert from 'node:assert/strict'
import { loopFrame, makeRecording, reelFrame, reelScenes, shotSeconds, scrub, wipe } from '../src/recording.js'
import { timelineFps } from '../src/wash-cycle.js'

function coverage(view){
  const parts=[view.reference,view.watercolor,view.clay].map(Math.abs)
  assert.equal(parts.reduce((a,b)=>a+b),1)
  assert(parts.filter(Boolean).length<=2)
  assert.notEqual(view.left,view.right)
}

test('manual reveals scrub from either side and can switch to a third plate',()=>{
  let view=wipe('watercolor','reference',1)
  for(const key of ['reference','watercolor','clay','reference','clay','watercolor']){
    for(const value of [0,33,56,100,87,49,0]){
      view=scrub(view,key,value)
      coverage(view)
      assert(Math.abs(Math.abs(view[key])*100-value)<1e-6)
    }
  }
})

test('a full animation cycle fits in the default single-study recording',()=>{
  assert.equal(makeRecording({study:{id:'last-train',live:{loopSeconds:24}}}).seconds,24)
  assert.equal(makeRecording({study:{id:'boss'}}).seconds,12)
})

test('Cornell playback and manual clay inspection leave the artist’s world masks alone',()=>{
  const settings={unpaint:.42,leftCut:.6}
  const element=()=>({style:{setProperty(){}},classList:{add(){},toggle(){},remove(){}}})
  const recording=makeRecording({
    frame:element(),comparison:element(),study:{id:'cornell'},aspect:16/9,settings,
    begin(){},changed(){},manual(){}
  })
  recording.loop=true
  recording.tick(recording.seconds/2)
  assert.equal(settings.unpaint,.42)
  assert.equal(settings.leftCut,.6)
  settings.unpaint=.67
  recording.tick(0)
  recording.clay=60
  recording.tick(0)
  assert.equal(recording.loop,false)
  assert.equal(recording.clay,60)
  assert.equal(recording.watercolor,40)
  assert.equal(settings.clay,.6)
  assert.equal(settings.unpaint,.67)
  assert.equal(settings.leftCut,.6)
  recording.exit()
  assert.equal(settings.clay,0)
})

function automatic(view,cornell){
  coverage(view)
  assert.equal(view.clay,0)
  assert.equal(view.unpaint,undefined)
  if(cornell)assert.equal(view.watercolor,1)
}

test('single-study loops restore the reference or the current Cornell box without clay',()=>{
  for(const duration of [4,12,30]){
    for(const cornell of [false,true]){
      const at=time=>loopFrame(time,duration,cornell)
      for(let i=0;i<duration*timelineFps;i++)automatic(at(i/timelineFps),cornell)
      if(cornell)continue
      const progress=time=>Math.abs(at(time).watercolor)
      assert.equal(progress(0),0)
      assert.equal(progress(duration/2),1)
      assert.equal(progress(duration-1/timelineFps),0)
      assert.deepEqual(at(duration),at(0))
    }
  }
})

test('the reel holds Cornell, reveals the two portraits and holds the opening pose for six frames',()=>{
  assert.deepEqual(reelScenes,['cornell','blue-boss','boss'])
  assert.equal(shotSeconds,8)
  const count=shotSeconds*timelineFps*reelScenes.length
  for(let i=0;i<count-6;i++){
    const {frame,id}=reelFrame(i/timelineFps)
    assert.equal(id,reelScenes[Math.floor(i/timelineFps/shotSeconds)])
    automatic(frame,id==='cornell')
  }
  for(const [index,id] of reelScenes.entries()){
    if(id==='cornell')continue
    function progress(seconds){
      const {frame}=reelFrame(index*shotSeconds+seconds)
      return frame.watercolor
    }
    assert.equal(progress(0),0)
    assert(progress(2.5)>0&&progress(2.5)<1)
    assert.equal(progress(5),1)
  }
  for(let i=count-6;i<=count;i++){
    assert.deepEqual(reelFrame(i/timelineFps),reelFrame(0))
  }
})
