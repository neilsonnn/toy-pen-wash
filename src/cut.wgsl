// A clipping edge is a physical cut through paint, depth and all ink.
// All frequencies and the sixteen optional offsets live in the cut frame.
fn edgeOffset(t:f32, heights:array<vec4f,4>) -> f32 {
  let x=clamp(t,0.,1.)*15.;
  let i=min(14u,u32(x));
  let a=heights[i/4u][i%4u];
  let b=heights[(i+1u)/4u][(i+1u)%4u];
  return mix(a,b,smoothstep(0.,1.,x-f32(i)));
}
