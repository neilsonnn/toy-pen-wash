import penColor from './pen.wgsl?raw'

// The source is a packed, shader-readable GPUTexture. Its upper half is the
// finished wash, its lower half encodes the depth and stroke guides.
// Size the nib against the fitted reference, including on tall screens.
const common = penColor + /* wgsl */ `
struct Pen {
  dimensions: vec2f,
  exposure: f32,
  thickness: f32,
  density: f32,
  roughness: f32,
  breaks: f32,
  scrawl: f32,
  color: vec3f,
  tint: f32,
  light: vec2f,
  scale: f32,
  zoom: f32,
};
@group(0) @binding(0) var source: texture_2d<f32>;
@group(0) @binding(1) var<uniform> pen: Pen;

@vertex
fn page(@builtin(vertex_index) id: u32) -> @builtin(position) vec4f {
  let x = f32((id << 1u) & 2u);
  let y = f32(id & 2u);
  return vec4f(x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0);
}
`

const contour = /* wgsl */ `
fn guide(at: vec2i) -> vec2f {
  let size = vec2i(pen.dimensions);
  let p = clamp(at, vec2i(0), size - vec2i(1)) + vec2i(0, size.y);
  let code = textureLoad(source, p, 0);
  let depth = dot(round(code.rgb * 255.0), vec3f(4096.0, 16.0, 0.0625));
  return vec2f(depth, code.a);
}

fn axisResponse(a: vec2f, c: vec2f, b: vec2f, pixel: f32) -> f32 {
  // Authored hatching, eyelashes and lettering already have their own nib.
  if (min(a.y, b.y) < 0.065) { return 0.0; }
  // Test true occlusion against a local linear depth prediction. A
  // continuous steep slope (such as the side of a nose) is still one face.
  let d = abs(vec2f(a.x,b.x) - vec2f(c.x));
  let jump = max(d.x,d.y) - 1.45*min(d.x,d.y);
  let edge = smoothstep(max(1.8, 2.75*pixel), max(4.8, 6.2*pixel), jump);
  // Lift a seam only where BOTH surfaces request it. A change of
  // pressure can never generate a stroke. Preserve the outer silhouette.
  let across = select(a.y,b.y,d.y>d.x);
  let seam = saturate((max(c.y,across)-.125)/.375);
  let rim = (c.y>.75)!=(a.y>.75) || (c.y>.75)!=(b.y>.75);
  return select(edge*seam,1.,rim);
}

fn slope(a: vec2f, b: vec2f, pixel: f32) -> f32 {
  if (min(a.y, b.y) < 0.065) { return 0.0; }
  let diff = b.x - a.x;
  let polarity = sign(diff) * smoothstep(pixel * 0.6, pixel * 3.5, abs(diff));
  let ids = step(.75,b.y)-step(.75,a.y);
  return mix(ids, polarity, abs(polarity));
}

@fragment
fn contourField(@builtin(position) here: vec4f) -> @location(0) vec4f {
  let p = vec2i(here.xy);
  let c = guide(p);
  // A is a stencil for manual strokes. RGBA8 stores the two components
  // of the contour normal in GB, premultiplied by edge confidence.
  if (c.y < 0.065) { return vec4f(0.0, 0.5, 0.5, 1.0); }
  let px = 816.0 / pen.dimensions.y;
  let l = guide(p + vec2i(-1, 0));
  let r = guide(p + vec2i( 1, 0));
  let t = guide(p + vec2i( 0,-1));
  let b = guide(p + vec2i( 0, 1));
  let x = axisResponse(l, c, r, px);
  let y = axisResponse(t, c, b, px);
  let confidence = max(x,y);
  if (confidence < 0.001) { return vec4f(0.0, 0.5, 0.5, 0.0); }
  // A Sobel direction on the depth guide, independent of lighting
  // and water marks. It stays continuous across both sides of a silhouette.
  let tl = guide(p + vec2i(-1,-1));
  let tr = guide(p + vec2i( 1,-1));
  let bl = guide(p + vec2i(-1, 1));
  let br = guide(p + vec2i( 1, 1));
  let grad = vec2f(
    slope(tl,tr,px) + 2.0*slope(l,r,px) + slope(bl,br,px),
    slope(tl,bl,px) + 2.0*slope(t,b,px) + slope(tr,br,px)
  );
  let normal = select(vec2f(x,y), grad, dot(grad,grad) > 0.002);
  return vec4f(confidence, vec2f(0.5) + 0.5 * confidence * normalize(normal), 0.0);
}
`

const inking = /* wgsl */ `
@group(0) @binding(2) var field: texture_2d<f32>;
@group(0) @binding(3) var linearFilter: sampler;

fn readField(coord: vec2f) -> vec4f {
  return textureSampleLevel(field, linearFilter, coord / pen.dimensions, 0.0);
}

fn hash(cell: vec2f) -> f32 {
  var h = fract(cell.xyx * vec3f(0.1031, 0.11369, 0.13787));
  h = h + vec3f(dot(h, h.yzx + vec3f(19.19)));
  return fract((h.x + h.y) * h.z);
}

fn noise(point: vec2f) -> f32 {
  let p = floor(point);
  let t = fract(point);
  let w = t*t*(vec2f(3.0) - 2.0*t);
  return mix(
    mix(hash(p), hash(p + vec2f(1.0,0.0)), w.x),
    mix(hash(p + vec2f(0.0,1.0)), hash(p + vec2f(1.0,1.0)), w.x), w.y
  );
}

// Dilate or erode the two-pixel confidence band along its normal. Fractional
// bilinear offsets make the width continuous as the drawing scales.
fn stroke(coord: vec2f, n: vec2f, radius: f32) -> f32 {
  let nativeWidth = max(abs(n.x), abs(n.y));
  let extent = radius - nativeWidth;
  let delta = extent * n;
  let a = readField(coord + delta).r;
  let b = readField(coord - delta).r;
  let c = readField(coord).r;
  if (extent <= 0.0) {
    // At subpixel widths preserve coverage along oblique arcs. Eroding
    // both sides all the way to zero breaks a fine line into dots.
    let fine = c * radius / nativeWidth;
    return mix(fine, min(c, min(a,b)), smoothstep(.38,.86,radius));
  }
  var strength = max(c, max(a,b));
  if (extent > 1.25) {
    strength = max(strength, max(readField(coord + delta*0.5).r, readField(coord - delta*0.5).r));
  }
  return strength;
}

@fragment
fn trace(@builtin(position) here: vec4f) -> @location(0) vec4f {
  let coord = here.xy;
  let at = vec2i(coord);
  let sampleColor=textureLoad(source,at,0);
  let wash=vec4f(sampleColor.rgb,1.);
  let center = textureLoad(field, at, 0);
  if (center.a > 0.5 || pen.thickness < 0.001 || pen.density < 0.001) { return wash; }
  let scale = pen.scale;
  let radius = pen.thickness * scale * pen.zoom;

  // Reconstruct a smooth local normal away from the seed pixels too. This
  // lets a dry second stroke fall a few paper pixels outside the first.
  let reach = clamp(1.39 * max(0.91*scale, radius), 1.17, 2.42);
  let dx = vec2f(reach,0.0);
  let dy = dx.yx;
  let l = readField(coord - dx);
  let r = readField(coord + dx);
  let t = readField(coord - dy);
  let b = readField(coord + dy);
  var sum = l + r + t + b + center * 2.0;
  if (reach > 1.85) {
    sum = sum + readField(coord + dx + dy) + readField(coord + dx - dy)
              + readField(coord - dx + dy) + readField(coord - dx - dy);
  }
  if (sum.r < 0.007) { return wash; }
  let count = select(6.0, 10.0, reach > 1.85);
  var axis = sum.gb - vec2f(count * (128.0/255.0));
  if (dot(axis,axis) < 0.0005) { axis = vec2f(r.r-l.r, b.r-t.r); }
  if (dot(axis,axis) < 0.0005) { axis = vec2f(1.0, 0.0); }
  let n = normalize(axis);
  let tangent = vec2f(-n.y, n.x);
  let p = coord / scale;
  let fresh = p + vec2f(131.17, 37.38) * pen.exposure;
  let drift = noise(fresh*0.073) - 0.5;
  let chatter = noise(fresh*0.493) - 0.5;
  let tooth = hash(floor(p*1.83));
  let grain = hash(floor(fresh*1.47));
  // Fresh wrist motion on every held drawing, and a fine static paper tooth.
  let wander = pen.roughness * (drift*.59 + chatter*.16 + (tooth-.5)*.08);
  // Long pen gestures laid across several surface edges and smaller,
  // faster course corrections. Anchor the dominant arc across exposures.
  let roll=noise(p*.046+vec2f(47.9,18.3))-.5;
  let bend=noise(p*.13+vec2f(5.7,92.))-.5;
  let sweep=pen.scrawl*(1.24*roll+.49*bend+drift*.42);
  let path = coord + scale * n * (wander+sweep);
  let daylight = dot(n, pen.light);
  let angle = dot(n, vec2f(0.866,0.50));
  let squeeze = noise(p * 0.068 + vec2f(23.4,7.1)) - 0.5;
  let pressure = clamp(0.912 - 0.102*daylight + 0.108*(angle*angle - 0.5)
    + pen.roughness*(0.58*squeeze + 0.17*chatter), 0.29, 1.65);

  // Interruptions happen on a longer interval than the tooth. Vary width
  // and pigment together at each lift, tapering back into the next mark.
  let supply = 0.55*noise(p*0.038) + 0.31*noise(p*0.075 + vec2f(83.1))
             + 0.10*noise(fresh*0.21 + vec2f(5.0)) + 0.04*grain;
  let threshold = 0.08 + 0.56*pen.breaks;
  let lift = mix(1.0, smoothstep(threshold-0.057, threshold+0.076, supply),
                 smoothstep(0.0,0.18,pen.breaks));
  let width = max(0.0, radius * pressure * mix(0.24,1.0,lift));
  let drag = stroke(path, n, width);
  let fibers = clamp(1.02 + pen.roughness*(0.19*(grain-0.5) + 0.205*(tooth-0.5)), 0.51, 1.0);
  let body = drag * lift * fibers * clamp(0.96 - 0.072*daylight,0.76,1.0);
  let echoAmount = smoothstep(0.53,0.84,noise(fresh*0.087+vec2f(12.03,0.58)));
  var echo = 0.0;
  if (echoAmount > 0.01 && pen.roughness > 0.01) {
    let offset = n * (1.58 + 0.75*drift + 0.34*pen.thickness) + tangent * chatter*1.5;
    let broken = smoothstep(0.21,0.68,0.64*grain+0.36*tooth);
    echo = stroke(path - scale * offset, n, 0.42 * radius) *
           echoAmount * broken * min(pen.roughness*pen.scrawl,1.75) * .21;
  }
  if(pen.scrawl>.01){
    // The return stroke rejoins at either end of a loose arc.
    let separation=(roll*6.+squeeze*1.98+.72*chatter)*pen.scrawl;
    let scratch=stroke(path+n*separation*scale,tangent*.04+n,.46*radius);
    let flow=smoothstep(.23,.7,noise(p*.064+vec2f(18.,2.48))+drift*.33);
    echo+=scratch*flow*min(pen.scrawl*pen.scrawl*.21,.84)*smoothstep(.08,.46,grain);
  }
  let absorb=sampleColor.a*clamp((body+echo*(1.-body))*pen.density,0.,1.);
  if (absorb<.001) { return wash; }
  // The signed depth normal points out of the foreground. Sample the
  // painted side of the nib even for fragments just outside the silhouette.
  let inset = max(1.65,width+1.12*scale);
  let limit = vec2i(pen.dimensions)-1;
  let inner = textureLoad(source,clamp(vec2i(path-n*inset),vec2i(0),limit),0).rgb;
  let deep = textureLoad(source,clamp(vec2i(path-n*(inset+1.43*scale)),vec2i(0),limit),0).rgb;
  let hue = penStain(pen.color, mix(inner,deep,.43), pen.tint);
  let ink = hue * (.91+.18*supply+.09*(tooth-.5));
  let dark = min(wash.rgb*.78,ink);
  return vec4f(mix(wash.rgb, dark, absorb), 1.0);
}
`

async function makePipeline(device, fragment, entryPoint, format) {
  const module = device.createShaderModule({ label: entryPoint, code: common + fragment })
  return device.createRenderPipelineAsync({
    label: entryPoint,
    layout: 'auto',
    vertex: { module, entryPoint: 'page' },
    fragment: { module, entryPoint, targets: [{ format }] },
    primitive: { topology: 'triangle-list' },
  })
}

function pass(encoder, attachment, pipeline, group) {
  const commands = encoder.beginRenderPass({
    colorAttachments: [{
      view: attachment, loadOp: 'clear', storeOp: 'store',
      clearValue: { r: 0, g: 0, b: 0, a: 1 },
    }],
  })
  commands.setPipeline(pipeline)
  commands.setBindGroup(0, group)
  commands.draw(3)
  commands.end()
}

export async function createGpuInk(canvas, onLoss, device) {
  const gpu = globalThis.navigator?.gpu
  if (!gpu) throw new Error('WebGPU is unavailable in this browser or context.')
  if (!device) throw new Error('The ink pass needs a WebGPU device.')
  const context = canvas.getContext('webgpu')
  if (!context) throw new Error('Could not create the WebGPU drawing surface.')
  const format = gpu.getPreferredCanvasFormat()
  const params = new Float32Array(16)
  let image, field, uniforms, fieldView, contourGroup, strokeGroup
  let width = 0, height = 0, disposed = false

  function dispose() {
    if (disposed) return
    disposed = true
    device.removeEventListener('uncapturederror', handleError)
    context.unconfigure()
    image = null
    field?.destroy()
    uniforms?.destroy()
  }

  function fail(error) {
    if (disposed) return
    dispose()
    onLoss?.(error)
  }
  function handleError(event) {
    fail(new Error(event.error.message))
  }

  try {
    const [contours, strokes] = await Promise.all([
      makePipeline(device, contour, 'contourField', 'rgba8unorm'),
      makePipeline(device, inking, 'trace', format),
    ])
    context.configure({ device, format, alphaMode: 'opaque' })
    uniforms = device.createBuffer({
      label: 'Ink settings', size: params.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    const filter = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    device.addEventListener('uncapturederror', handleError)
    device.lost.then(info => fail(new Error(info.message || 'WebGPU device lost')))

    // Neither the input texture nor the shared device belongs to this pass.
    // A producer can swap textures without changing dimensions.
    function bind(source) {
      if (source === image) return
      const w = source.width, h = source.height / 2
      if (!Number.isInteger(h)) throw new Error('Invalid packed guide height.')
      if (width !== w || height !== h) {
        field?.destroy()
        width = canvas.width = w
        height = canvas.height = h
        field = device.createTexture({
          label: 'Contour confidence, direction and stroke stencil', size: [w, h],
          format: 'rgba8unorm',
          usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
        })
        fieldView = field.createView()
      }
      image = source
      const entries = [
        { binding: 0, resource: image.createView() },
        { binding: 1, resource: { buffer: uniforms } },
      ]
      contourGroup = device.createBindGroup({
        layout: contours.getBindGroupLayout(0), entries,
      })
      strokeGroup = device.createBindGroup({
        layout: strokes.getBindGroupLayout(0),
        entries: [...entries, { binding: 2, resource: fieldView }, { binding: 3, resource: filter }],
      })
    }

    function draw(source, settings, cel, zoom) {
      if (disposed || !source.width || !source.height) return
      try {
        bind(source)
        const angle = (settings.figure?.angle ?? -38) * Math.PI / 180
        const elevation = (settings.figure?.elevation ?? 38) * Math.PI / 180
        const color = Number.parseInt((settings.pen ?? '#292530').slice(1), 16)
        params.set([
          width, height, cel, settings.nib,
          settings.density, settings.rough, settings.breaks ?? 0.38, settings.scrawl,
          (color >>> 16) / 255, ((color >>> 8) & 255) / 255, (color & 255) / 255, settings.inkTint,
          Math.sin(angle) * Math.cos(elevation), -Math.sin(elevation),
          height/816*settings.penScale, Math.min(1,zoom**.66),
        ])
        device.queue.writeBuffer(uniforms, 0, params)
        const encoder = device.createCommandEncoder({ label: 'Ink drawing' })
        pass(encoder, fieldView, contours, contourGroup)
        pass(encoder, context.getCurrentTexture().createView(), strokes, strokeGroup)
        device.queue.submit([encoder.finish()])
      } catch (error) {
        fail(error)
      }
    }

    return { draw, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}
