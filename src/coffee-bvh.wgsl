struct BVHNode {
  low:vec3f, first:u32,
  high:vec3f, count:u32,
}
struct Facet {
  a:vec3f, material:u32,
  ab:vec3f, na:u32,
  ac:vec3f, nb:u32,
  plane:vec3f, nc:u32,
}
struct Hit {
  t:f32, normal:vec3f, material:u32,
}
// In the mobile drawing the glass and water are transparent washes over
// the nearest solid. Both are collected during the same visibility query.
struct ClearLayers {
  pane:Hit, liquid:Hit,
}
fn nearestLayer(layers:ClearLayers)->Hit {
  if(layers.liquid.t<layers.pane.t){return layers.liquid;}
  return layers.pane;
}
@group(0) @binding(0) var<storage,read> hierarchy:array<BVHNode>;
@group(0) @binding(1) var<storage,read> facets:array<Facet>;

fn octNormal(bits:u32)->vec3f {
  let p=unpack2x16snorm(bits);
  let z=1.-abs(p.x)-abs(p.y);
  let fold=select(vec2f(-1.),vec2f(1.),p>=vec2f(0.))*min(z,0.);
  return normalize(vec3f(p+fold,z));
}

fn surfaceHit(t:f32,tri:Facet,w:vec3f)->Hit {
  let n=octNormal(tri.na)*w.x+octNormal(tri.nb)*w.y+octNormal(tri.nc)*w.z;
  return Hit(t,normalize(n),tri.material);
}

// Traverse without a per-ray stack. On a slab miss the skip link takes
// us directly to the next sibling, possibly several levels up.
fn traceRange(origin:vec3f,direction:vec3f,limit:f32,start:u32,end:u32,layers:ptr<function,ClearLayers>)->Hit {
  let inv=1./select(direction,vec3f(1e-9),abs(direction)<vec3f(1e-9));
  var closest=limit;
  var index=0u;
  var weights=vec3f(0.);
  var i=start;
  while(i<end){
    let node=hierarchy[i];
    let a=(node.low-origin)*inv;
    let b=(node.high-origin)*inv;
    let lo=min(a,b);
    let hi=max(a,b);
    i++;
    if(max(max(lo.x,lo.y),max(lo.z,.025))>min(min(hi.x,hi.y),min(hi.z,closest))){
      if(node.count==0u){i=node.first;}
      continue;
    }
    // Double-sided. Keep normals oriented as modeled so an exit can
    // be distinguished from an entry at the next optical interface.
    for(var j=node.first;j<node.first+node.count;j++){
      let tri=facets[j];
      let det=-dot(direction,tri.plane);
      if(abs(det)<1e-8){continue;}
      let offset=origin-tri.a;
      let t=dot(offset,tri.plane)/det;
      if(t<.025||t>=closest){continue;}
      let crossRay=cross(offset,direction);
      let uv=vec2f(dot(crossRay,tri.ac),-dot(crossRay,tri.ab))/det;
      let w=vec3f(1.-uv.x-uv.y,uv);
      if(all(w>=vec3f(-1e-6))){
        if(simpleGlass && tri.material==glass){
          if(t<(*layers).pane.t){(*layers).pane=surfaceHit(t,tri,w);}
          continue;
        }
        if(simpleGlass && tri.material==water){
          if(t<(*layers).liquid.t){(*layers).liquid=surfaceHit(t,tri,w);}
          continue;
        }
        closest=t;
        index=j;
        weights=w;
      }
    }
  }
  if(closest==limit){return Hit(limit,vec3f(0.),0u);}
  return surfaceHit(closest,facets[index],weights);
}

fn trace(origin:vec3f,direction:vec3f,limit:f32)->Hit {
  var unused:ClearLayers;
  return traceRange(origin,direction,limit,0u,arrayLength(&hierarchy),&unused);
}
