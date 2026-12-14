// A transparent skin over the iris. Store one optical field for pigment,
// pen and the depth guide, so a ripple never pulls them apart. The skin
// tests against the scene, without writing an opaque depth of its own.
@fragment fn waterSurface(v:Vertex) -> @location(0) vec4f {
  let p=2.*v.uv-1.;
  let edge=length(p);
  // The clear interface ends where the cornea meets the iris. The
  // rear hemisphere encloses the water but never casts a second halo.
  let fade=smoothstep(.54,.625,v.axis.z)*smoothstep(0.,.006,cutDistance(v));
  let eye=select(washDirection(v.view),vec3f(0.,0.,1.),frame.blank[1].w>.5);
  let n=washDirection(v.N);
  let phase=frame.water.w;

  // Circular ripples from two rising bubbles and one travelling swell.
  // Integer harmonics meet exactly at the loop seam. Reduce the slope
  // near the centre where the swimmer's features are only a few pixels.
  let a=p-frame.springs.xy;
  let b=p-frame.springs.zw;
  let r=length(a);
  let s=length(b);
  let crest=vec3f(66.*r-3.*phase,71.*s-4.*phase,dot(p,vec2f(7.,15.))+2.*phase);
  let weight=vec3f(.26*exp(-7.2*r),.22*exp(-7.*s),.13);
  let swell=cos(crest)*weight*frame.water.y;
  let slope=swell.x*a/max(.023,r)+swell.y*b/max(.02,s)+swell.z*vec2f(.32,.95);
  // Transport the slope through the projected UV chart. A tilted ripple
  // refracts along its new screen normal as the observer orbits.
  let dx=dpdx(p);
  let dy=dpdy(p);
  let screenSlope=vec2f(dot(slope,dx),dot(slope,dy))/max(.000001,max(length(dx),length(dy)));
  let flow=screenSlope*(.35+.65*smoothstep(.1,.57,edge));
  // The liquid bends rays toward the axis at the deep pupil, then
  // compresses the narrow painted band near the limbus.
  let radial=n.xy*vec2f(1.,-1.);
  let bend=(radial*mix(-.66,1.28,smoothstep(.65,.79,edge))+flow)*fade*frame.water.x;

  // Broad blue reflection under the lid. Break a handful of specular
  // crescents with the same wet pickup used on the rest of the sheet.
  let pigment=textureSampleLevel(pigmentMap,washSampler,p*.73,0.);
  let scatter=dot(pigment.rb-.5,vec2f(.24,.15));
  let skim=1.-saturate(dot(n,eye));
  let crown=1.-smoothstep(-.76,-.12,p.y+flow.y*.15+scatter);
  // Reflect a small irregular window in the world. Its image slides
  // over the cornea at half the viewing angle, even in an orthographic view.
  let ray=(vec4f(reflect(-eye,n),0.)*frame.view).xyz;
  // A nearby round light gives the mint reflection more parallax
  // than the distant window. Measure the reflected ray's miss distance
  // in globe radii. This sphere's local normal is also its unit position.
  let light=vec3f(.402,.185,1.318)-normalize(v.axis);
  let contact=ray*dot(light,ray)-light;
  let miss=length(contact)+.037*scatter+.012*flow.x;
  let facing=step(0.,dot(light,ray));
  let arcLight=dot(contact.xy,vec2f(-.52,.85));
  let mint=(1.-smoothstep(.303,.316,miss))*facing*(.74+.28*scatter+.26*arcLight);
  // A dark return along the lower arc and a short broken glint at the top.
  let returnEdge=(1.-smoothstep(.001,.009,abs(miss-.311)))*facing;
  let accent=smoothstep(.247,.30,arcLight+.6*scatter)*facing;
  let lipLight=.32*accent*(1.-smoothstep(.002,.009,abs(miss-.286)));
  let returnLight=lipLight-returnEdge*(.48-.74*arcLight+scatter);
  let lightDir=normalize(vec3f(.951,.052,.306));
  let right=normalize(cross(vec3f(0.,1.,0.),lightDir));
  let up=cross(lightDir,right);
  let spot=vec2f(dot(ray,right),dot(ray,up));
  let q=vec2f(spot.x+.15*spot.y,spot.y-.05*spot.x)/vec2f(.147,.098);
  let box=pow(dot(q*q,q*q),.25)+.65*scatter+.034*sin(6.*q.y);
  let lit=smoothstep(.80,.97,dot(ray,lightDir));
  let pane=(1.-smoothstep(.94,1.06,box))*lit;
  let trim=(1.-smoothstep(.03,.115,abs(box-1.21)))*lit*step(.1,q.y-q.x);
  // Grazing light greens the lip of the lens. Keep a hairline of
  // mint between the blue iris and the dark ink at the pupil.
  let lensEdge=abs(edge-.765+.006*flow.x+.018*scatter);
  let lip=1.-smoothstep(.008,.038,lensEdge);
  let seaGlass=lip*(.37+.19*n.x+.11*sin(5.*p.y+phase))+.25*skim*skim;
  let skylight=.14*smoothstep(.07,.42,ray.y)*smoothstep(.32,.85,ray.x);
  let reflection=seaGlass+mint;
  let focus=dot(sin(crest),weight)*frame.water.y;
  // Retain just the broken, sun-facing edge of a travelling wave.
  // The small gap around its origin keeps the bubble highlight crisp.
  let wave=sin(crest.xy);
  let lobe=vec2f(dot(a,vec2f(-.56,.83))/max(.02,r),dot(b,vec2f(.8,-.6))/max(.02,s));
  let arc=smoothstep(vec2f(.865),vec2f(.99),wave+1.4*scatter)*smoothstep(vec2f(.18),vec2f(.93),lobe+scatter);
  let spread=vec2f(r,s);
  let envelope=smoothstep(vec2f(.03),vec2f(.05),spread)*(1.-smoothstep(vec2f(.065),vec2f(.245),spread));
  let shine=.07*dot(arc,envelope)*frame.water.y;
  let rim=smoothstep(.79,.94,edge)*smoothstep(.16,.32,flow.y-p.x*.24+scatter);
  let sky=.024*crown+.48*skylight+.04*max(0.,focus);
  let glints=vec2f(reflection,sky+shine+.27*rim+pane+.35*trim+returnLight)*fade*frame.water.z;
  return vec4f(128./255.+bend*.23,glints.x,(128.+127.*glints.y)/255.);
}
