struct MeshVertex {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
  @location(3) weights: vec4f,
  @location(4) joints: vec4u,
  @location(5) axis: vec3f,
  @location(6) piece: vec4f,
  @location(7) undertone: f32,
  @location(8) layers: vec3f,
  @location(9) span: f32,
}

fn deform(v: MeshVertex) -> Vertex {
  // A continuous bend field in drawing space. The same coordinate always
  // receives the same displacement, including duplicate vertices on UV seams.
  let rest=mix(v.position,v.axis,draw.params.y);
  let p=rest*frame.optics.z;
  let bow=sin(27.*p.yzx+sin(p.zxy*34.))*0.79 + cos(p.zxy*57.+sin(85.*p.xyz))*.39;
  let rake=sin(149.*p.yzx+.74*cos(p.zxy*94.))*.18 + cos(314.*p.xyz)*.062;
  let warp=frame.optics.y*.0011/frame.optics.z;
  var pos=vec4f(rest+(bow+rake)*warp,1.);
  var anchor=vec4f(v.piece.xyz,1.);
  var normal=vec4f(v.normal,0.);
  var front=vec4f(0.,0.,1.,0.);
  if(draw.params.x>0.5) {
    let skin=bones[v.joints.x]*v.weights.x + bones[v.joints.y]*v.weights.y
             + bones[v.joints.z]*v.weights.z + bones[v.joints.w]*v.weights.w;
    pos=skin*pos;
    anchor=skin*anchor;
    normal=skin*normal;
    front=skin*front;
  }
  let world=draw.model*pos;
  var eye=frame.view*world;
  if(draw.params.z>.5) {
    let center=frame.view*draw.model[3];
    eye=center+vec4f(pos.x*length(draw.model[0].xyz),pos.y*length(draw.model[1].xyz),0.,0.);
  }
  let clip=frame.projection*eye;
  var result: Vertex;
  // Three's default camera projects clip depth to [-w, w]. WebGPU uses [0, w].
  result.pos=vec4f(clip.xy/frame.optics.x,(clip.z+clip.w)*.5,clip.w);
  result.N=(draw.normalView*normal).xyz;
  result.forward=(draw.normalView*front).xyz;
  result.view=-eye.xyz;
  // Carry the anchor through the same joints as each point on the
  // garment. A bent elbow therefore pulls its patch around the arm.
  let origin=frame.projection*frame.view*draw.model*anchor;
  result.anchor=vec4f(origin.xy,origin.w,v.piece.w);
  result.undertone=v.undertone;
  result.layers=v.layers;
  result.span=v.span*frame.mode.w;
  result.center=v.piece.xyz;
  result.rest=v.position;
  result.axis=v.normal;
  result.world=world.xyz;
  result.uv=vec2f(v.uv.x,1.-v.uv.y);
  return result;
}

@vertex fn mesh(v:MeshVertex) -> Vertex {return deform(v);}

// clipFromWorld maps a world point into the fixed scene frame or a
// frame attached to this actor. Use the fixed paper texture here. A new
// pigment exposure or a different camera must not move the cut.
fn cutDistance(v:Vertex) -> f32 {
  if(frame.clip.x==0.){return 1.;}
  let p=(draw.clipFromWorld*vec4f(v.world,1.)).xyz;
  // Sweep the same bristle path through the depth of the figure so the
  // reverse side of a sleeve cannot peek through the white cut.
  let uv=p.xy+vec2f(.124,.31)*p.x;
  let dry=textureSampleLevel(washMap,washSampler,uv*2.27,0.)-.5;
  let tooth=textureSampleLevel(washMap,washSampler,uv*.91,0.)-.5;
  let rag=frame.clip.z*(dry.g*8.+dry.b*14.+tooth.r*22.+dry.a*6.);
  let drift=frame.clip.w*edgeOffset(.5+p.x*(816./1456.),frame.edge);
  return p.y+.5-frame.clip.y+(rag+drift)/816.;
}

@group(2) @binding(0) var decal: texture_2d<f32>;
@group(2) @binding(1) var decalSampler: sampler;
@fragment fn lettering(v:Vertex) -> @location(0) vec4f {
  let print=textureSample(decal,decalSampler,v.uv);
  if(print.a<.27 || cutDistance(v)<0.){ discard; }
  return vec4f(print.rgb,1.);
}
@fragment fn lightSprite(v:Vertex) -> @location(0) vec4f {
  let strength=textureSample(decal,decalSampler,v.uv).a*draw.params.w;
  if(cutDistance(v)<0.){discard;}
  return vec4f(draw.base.rgb*strength,0.);
}

@fragment fn drawing(v:Vertex) -> @location(0) vec4f {
  if(cutDistance(v)<0.){discard;}
  return vec4f(draw.base.rgb,1.);
}

// Render the same bent vertices, weighted bones and view-independent
// silhouettes into the key light's depth buffer.
@vertex fn lightMesh(v:MeshVertex) -> Vertex {
  var result=deform(v);
  let p=frame.fromLight*vec4f(result.world,1.);
  result.pos=vec4f(p.xy,(p.z+p.w)*.5,p.w);
  return result;
}
@fragment fn shadowCut(v:Vertex) {
  if(cutDistance(v)<0.){discard;}
}
