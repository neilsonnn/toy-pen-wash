// The first depth discontinuity alone can't describe clear glass. Follow
// material changes, folds and the sharp internal images of other vessels.
// Deposit on the existing pen sheet so these strokes get the same wobble,
// lift, color pickup and lens treatment as the silhouette.
@group(0) @binding(0) var optics:texture_2d<f32>;
@group(0) @binding(1) var surface:texture_2d<f32>;
@group(0) @binding(2) var painting:texture_2d<f32>;

@vertex fn page(@builtin(vertex_index) id:u32)->@builtin(position) vec4f {
  return vec4f(f32((id<<1u)&2u)*2.-1.,f32(id&2u)*2.-1.,0.,1.);
}

fn crease(p:vec2i,c:vec4f,n:vec2f)->f32 {
  let a=textureLoad(optics,p,0);
  // Catch the clear edge where it touches the cloth. Ease up on
  // secondary reflections inside the glass, especially at the foot.
  let glass=(u32(round(c.a*255.))&7u)==1u;
  if(a.a==0.){return select(0.,.68,glass);}
  if(a.a>.5){return 0.;}
  let fold=distance(n,textureLoad(surface,p,0).rg);
  let boundary=select(0.,.72,c.a!=a.a);
  let glaze=u32(round(c.a*255.))==4u;
  let change=length(a.rgb-c.rgb);
  let pigment=select(smoothstep(.092,.28,change)*.5,smoothstep(.065,.19,change)*.75,glaze);
  let reflected=max(boundary,pigment)*select(1.,.60,glass);
  return max(reflected,.8*smoothstep(.032,.096,fold));
}
struct Mark { @location(0) color:vec4f, @location(1) fill:f32 }
@fragment fn ink(@builtin(position) pos:vec4f)->Mark {
  let p=vec2i(pos.xy);
  let c=textureLoad(optics,p,0);
  if(c.a==0.||c.a>.5){discard;}
  // Use the visible mesh's overlap pressure, including during a grab.
  // Flying drops only need their silhouette, never an optical line
  // copied from the glass or cup behind them.
  let pressure=saturate((textureLoad(painting,p,0).a-.125)/.375);
  if(pressure<.5){discard;}
  let load=min(1.,pressure/.86);
  let n=textureLoad(surface,p,0).rg;
  let dx=vec2i(1,0);
  let edge=max(max(crease(p+dx,c,n),crease(p-dx,c,n)),
               max(crease(p+dx.yx,c,n),crease(p-dx.yx,c,n)));
  // Reserve the stronger marks for a rim or waterline. Let low-contrast
  // reflections and shadow boundaries read through the wash alone.
  let weight=edge*load*smoothstep(0.,.86*(1.-load)+.001,edge);
  let warm=c.r>c.b+.16 || u32(round(c.a*255.))==4u;
  let pen=select(vec3f(.134,.105,.168),vec3f(.63,.285,.111),warm);
  return Mark(vec4f(pen*weight,weight),0.);
}
