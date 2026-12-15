// RG is mobile coffee and water. BA holds bound pigment and damp fiber.
// Each edge transfers the same amount out of one cell and into the next.
struct Impacts {
  count:f32, dt:f32, pad:vec2f,
  drops:array<vec4f,64>,
}
@group(0) @binding(0) var cloth:texture_2d<f32>;
@group(0) @binding(1) var next:texture_storage_2d<rgba16float,write>;
@group(0) @binding(2) var<uniform> impacts:Impacts;

fn fiber(p:vec2i)->f32 {
  let seed=dot(vec2u(p),vec2u(1812433253,1103515245));
  return f32((seed^(seed>>13u))*2654435761u)/4294967296.;
}

@compute @workgroup_size(8,8)
fn wick(@builtin(global_invocation_id) id:vec3u){
  let p=vec2i(id.xy);
  let size=vec2i(textureDimensions(cloth));
  let xz=(vec2f(p)+.5-.5*vec2f(size))*3.;
  let old=textureLoad(cloth,p,0);
  let weave=fiber(p);
  var flow=vec2f(0.);
  let offsets=array<vec2i,4>(vec2i(-1,0),vec2i(1,0),vec2i(0,-1),vec2i(0,1));
  for(var i=0;i<4;i++){
    let q=clamp(p+offsets[i],vec2i(0),size-1);
    let amount=textureLoad(cloth,q,0).xy;
    // The expanding water front carries pigment out to a tide line.
    // Limit upstream diffusion so neither cell can export more than
    // its usual share, even at a sharp boundary between wet and dry.
    let water=amount.y-old.y;
    let drift=4.*water/(.2+amount.y+old.y);
    let coffee=amount.x*saturate(1.+drift)-old.x*saturate(1.-drift);
    flow+=vec2f(coffee,water)*(.085+.067*(weave+fiber(q)))*select(.88,1.,i<2);
  }
  var mobile=old.xy+flow*min(1.1,impacts.dt);
  for(var i=0u;i<u32(impacts.count);i++){
    let drop=impacts.drops[i];
    let d=distance(xz,drop.xy);
    let volume=abs(drop.w)*(1.-smoothstep(.58,1.15,d/max(2.4,drop.z)+.15*(weave-.5)));
    mobile+=select(vec2f(0.,volume),vec2f(volume,0.),drop.w>0.);
  }
  // A fresh splash lifts dried coffee. As the water sinks in, the
  // dissolved pigment binds to the fibers again in its new position.
  let wet=smoothstep(.02,.24,mobile.y);
  let lifted=old.z*.14*wet*impacts.dt;
  mobile.x+=lifted;
  let fringe=1.-smoothstep(.01,.32,mobile.x+mobile.y);
  let absorb=mobile*(.021+.025*weave+.024*fringe)*impacts.dt*vec2f(1.-.83*wet,1.);
  // Round before storing. Truncating every half-float transfer can lose
  // several percent of the pigment over the lifetime of a splash.
  let bound=old.zw-vec2f(lifted,0.)+absorb;
  textureStore(next,p,quantizeToF16(vec4f(mobile-absorb,bound)));
}
