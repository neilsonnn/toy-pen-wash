import test from 'node:test'
import assert from 'node:assert/strict'
import { createWashCycle } from '../src/wash-cycle.js'

test('GPU washes recycle expired tiles while retaining stopped exposures unchanged', async () => {
  globalThis.GPUTextureUsage = { STORAGE_BINDING: 1, TEXTURE_BINDING: 2 }
  globalThis.GPUBufferUsage = { UNIFORM: 1, COPY_DST: 2 }
  let created = 0, destroyed = 0
  const dispatched = []
  const device = {
    createShaderModule: () => ({}),
    createComputePipelineAsync: async () => ({ getBindGroupLayout() {} }),
    createTexture: () => {
      const id = ++created
      return { createView: () => id, destroy: () => destroyed++ }
    },
    createBuffer: () => ({ destroy() {} }),
    createBindGroup: ({ entries }) => entries[0].resource.buffer,
    queue: { writeBuffer(buffer, offset, seed) { buffer.seed = seed[0] } },
  }
  const encoder = {
    beginComputePass: () => ({
      setPipeline() {}, end() {},
      setBindGroup(slot, buffer) { this.buffer = buffer },
      dispatchWorkgroups() { dispatched.push(this.buffer.seed) },
    }),
  }
  try {
    const cycle = await createWashCycle(device, '', view => view)
    const frame = (...jobs) => cycle.prepare(encoder, new Set(jobs))
    frame(0, 1, 1)
    const set = cycle.get(0)
    const object = cycle.get(1)
    frame(0, 1)
    frame(0, 1, 2)
    frame(0, 1, 3)
    assert.equal(cycle.get(0), set)
    assert.equal(cycle.get(1), object)
    assert.equal(created, 3)
    assert.deepEqual(dispatched, [0, 1, 2, 3])
    frame(0)
    assert.equal(destroyed, 2)
    // Switching brushes while paused should replace the paint exactly
    // once without reallocating the resting object's texture.
    cycle.prepare(encoder, new Set([0]), 1)
    cycle.prepare(encoder, new Set([0]), 1)
    cycle.prepare(encoder, new Set([0]), 3)
    assert.deepEqual(dispatched, [0, 1, 2, 3, 0, 0])
    assert.equal(created, 3)
    frame()
    assert.equal(destroyed, 3)
  } finally {
    delete globalThis.GPUTextureUsage
    delete globalThis.GPUBufferUsage
  }
})
