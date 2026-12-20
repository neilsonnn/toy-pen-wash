// Six overlapping square camera views, laid out in two rows of three.
// The incoming direction uses screen Y (down) and positive forward Z.
fn cubeUV(d:vec3f)->vec2f {
  let a=abs(d);
  var tile=vec2f(0.);
  var p=vec2f(0.);
  if(a.z>=max(a.x,a.y)){
    if(d.z<0.){tile=vec2f(2.,1.);}
    p=vec2f(sign(d.z)*d.x,d.y)/a.z;
  }else if(a.x>=a.y){
    tile=vec2f(select(2.,1.,d.x>0.),0.);
    p=vec2f(-sign(d.x)*d.z,d.y)/a.x;
  }else{
    tile=vec2f(select(0.,1.,d.y>0.),1.);
    p=vec2f(d.x,-sign(d.y)*d.z)/a.y;
  }
  return (tile+.5+.475*p)/vec2f(3.,2.);
}

// Recover the visible point from the same depth sample used by the pen.
// The wash front and nib share one continuous field across neighbouring walls.
struct StrokeSpace {
  camera: mat4x4f,
  span: vec2f,
  clip: vec2f,
}
fn strokeUV(uv:vec2f,lens:vec4f,space:StrokeSpace,depth:f32)->vec2f {
  var ray=vec3f((uv-.5)*space.span*lens.w,-1.);
  if(lens.x>0. && lens.y>0.){
    let tile=uv*vec2f(3.,2.);
    let p=(fract(tile)-.5)*vec2f(1.,-1.)/.475;
    switch u32(tile.x)+3u*u32(tile.y){
      case 1u:{ray=vec3f(1.,p.y,p.x);}
      case 2u:{ray=vec3f(-1.,p.y,-p.x);}
      case 3u:{ray=vec3f(p.x,1.,p.y);}
      case 4u:{ray=vec3f(p.x,-1.,-p.y);}
      case 5u:{ray=vec3f(-p.x,p.y,1.);}
      default:{ray=vec3f(p,-1.);}
    }
  }
  var world=vec3f(0.);
  if(depth<0.){
    // Bend a silhouette continuously, even where a wire meets the sky.
    // Intersect the ray with a fixed sphere around the street block.
    let center=vec3f(0.,85.,190.);
    let eye=space.camera[3].xyz-center;
    let dir=normalize((space.camera*vec4f(ray,0.)).xyz);
    let b=dot(eye,dir);
    let t=sqrt(max(0.,b*b+480.*480.-dot(eye,eye)))-b;
    world=eye+dir*max(t,120.);
    return vec2f(world.x+.45*world.z,-world.y+.37*world.z)*.0021;
  }
  let z=space.clip.x/(1.-depth+depth*space.clip.x/space.clip.y);
  world=(space.camera*vec4f(ray*z,1.)).xyz;
  return vec2f(world.x+.73*world.z,-world.y+.46*world.z)*.0024;
}

// Map a pixel on the paper to its ray in the overscanned camera. The guide
// and pigment must use the same optics.
fn sensorUV(uv:vec2f, size:vec2f, extentSq:f32, lens:vec4f, horizon:f32) -> vec2f {
  var delta=uv-.5;
  if(lens.x>0.){
    // Equidistant lens, measured in physical pixels across the full diagonal.
    let angle=lens.x*2.*length(delta*size)/length(size);
    if(lens.y>0.){
      let xy=delta*size;
      return cubeUV(vec3f(xy*(sin(angle)/max(length(xy),1e-6)),cos(angle)));
    }
    let ratio=select(1.,tan(angle)/max(angle,1e-6),angle>1e-6);
    return .5+delta*(lens.z*ratio/lens.w);
  }
  if(horizon>0.){
    let diagonal=sqrt(dot(size,size)/extentSq);
    let x=2.*delta.x*size.x/diagonal;
    let top=min(.5,.24*diagonal/size.y);
    delta.y-=horizon*min(1.,x*x)*(delta.y+top);
  }
  if(lens.x==0. && lens.y==0.){return .5+delta*(lens.z/lens.w);}
  if(lens.x<0.){
    // Hillside bends the walls sideways independently of the road arch.
    let offset=uv-.5;
    let axis=size*sqrt(extentSq/dot(size,size));
    let q=offset*2.*vec2f(axis.x,min(axis.y,.60));
    let x2=min(1.,q.x*q.x);
    let t=(q.y+.103)*(q.y+.103);
    let extra=max(0.,t-.32);
    let bow=min(t,.32)+extra/(1.+9.*extra);
    let kx=.834+(.06+lens.y)*x2+1.62*bow;
    let ky=.864+.62*q.y*q.y/(1.+q.y*q.y)+.18*x2;
    return .5+vec2f(offset.x*kx,offset.y*ky+delta.y-offset.y)*lens.z/lens.w;
  }
  let radial=delta*size;
  // Same bounded radial extension as lens.js. The reference retains
  // its exact rays and the added field has no foldover at the corners.
  let radius=4.*dot(radial,radial)*extentSq/dot(size,size);
  let excess=max(radius-1.,0.);
  let r2=min(radius,1.)+excess/(1.+8.*excess);
  return .5+delta*((lens.z+lens.y*(r2-.2))/lens.w);
}
