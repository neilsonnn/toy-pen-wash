import test from 'node:test'
import assert from 'node:assert/strict'
import { washExposure } from '../src/wash-cycle.js'

test('the default holds each drawing for 12 frames at 24 fps across display refresh rates', () => {
  for (const hz of [24, 60, 120, 144]) {
    const samples = Array.from({ length: hz }, (_, i) => washExposure(i / hz))
    assert.deepEqual([...new Set(samples)], [0, 1])
    for (let i = 0; i < hz; i++) assert.equal(samples[i], Math.floor(i * 2 / hz))
  }
})

test('stepping backward recovers the wash and crossing a second never restarts it', () => {
  const frames = [0, 1, 11, 12, 22, 23, 24, 25, 26, 25, 24, 23, 1, 0]
  assert.deepEqual(frames.map(i => washExposure(i / 24)), [0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 2, 1, 0, 0])
  let clock = 0
  for (let i = 0; i < 24 * 60; i++) {
    assert.equal(washExposure(clock), Math.floor(i / 12))
    assert.equal(washExposure(clock, 2), Math.floor(i / 2))
    clock += 1 / 24
  }
})

test('switching redraw off holds the last wash and ink until re-enabled', () => {
  const last = washExposure(1.25)
  assert.equal(washExposure(10, 0, last), last)
  assert.equal(washExposure(10, 12, last), 20)
  assert.equal(washExposure(10, 2, last), 120)
})
