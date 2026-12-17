// Depth alone can't describe clear glass. Add the material boundaries,
// liquid levels and sharp folds that are missing from the silhouette.
@group(0) @binding(0) var optics:texture_2d<f32>;
@group(0) @binding(1) var surface:texture_2d<f32>;
@group(0) @binding(2) var painting:texture_2d<f32>;

@vertex fn page(@builtin(vertex_index) id:u32)->@builtin(position) vec4f {
  return vec4f(f32((id<<1u)&2u)*2.-1.,f32(id&2u)*2.-1.,0.,1.);
}

// Alpha encodes material IDs. Read the nearest texel without blending
// IDs, while keeping pen width and surface normals in screen pixels.
fn opticalAt(p:vec2i)->vec4f {
  let size=vec2i(textureDimensions(surface));
  let pixel=clamp(p,vec2i(0),size-1);
  let scale=vec2f(textureDimensions(optics))/vec2f(size);
  return textureLoad(optics,vec2i((vec2f(pixel)+.5)*scale),0);
}
fn crease(p:vec2i,medium:f32,n:vec2f,glass:bool)->f32 {
  let neighbor=opticalAt(p).a;
  if(neighbor==0.){return select(0.,.68,glass);}
  if(neighbor>.5){return 0.;}
  let fold=distance(n,textureLoad(surface,p,0).rg);
  let boundary=select(0.,.72,medium!=neighbor)*select(1.,.60,glass);
  return max(boundary,.8*smoothstep(.032,.096,fold));
}
struct Mark { @location(0) color:vec4f, @location(1) fill:f32 }
@fragment fn ink(@builtin(position) pos:vec4f)->Mark {
  let p=vec2i(pos.xy);
  let c=opticalAt(p);
  if(c.a==0.||c.a>.5){discard;}
  // Use the visible mesh's overlap pressure, including during a grab.
  // Flying drops only need their silhouette, never an optical line
  // copied from the glass or cup behind them.
  let pressure=saturate((textureLoad(painting,p,0).a-.125)/.375);
  if(pressure<.5){discard;}
  let load=min(1.,pressure/.86);
  let n=textureLoad(surface,p,0).rg;
  let glass=(u32(round(c.a*255.))&7u)==1u;
  let dx=vec2i(1,0);
  let edge=max(max(crease(p+dx,c.a,n,glass),crease(p-dx,c.a,n,glass)),
               max(crease(p+dx.yx,c.a,n,glass),crease(p-dx.yx,c.a,n,glass)));
  let weight=edge*load*smoothstep(0.,.86*(1.-load)+.001,edge);
  let warm=c.r>c.b+.16 || u32(round(c.a*255.))==4u;
  let pen=select(vec3f(.134,.105,.168),vec3f(.63,.285,.111),warm);
  return Mark(vec4f(pen*weight,weight),0.);
}
