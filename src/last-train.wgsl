// Reflect a row of fluorescent tubes through the side glazing. Intersect
// the reflected eye ray with the fixture plane, then paint a broken dry
// stroke over a broader, cooler pool. Dimensions match the two canopies.
fn tubeReflection(p:vec3f,ray:vec3f,origin:vec3f,pitch:f32,count:f32,wet:vec2f) -> vec2f {
  let hit=p.yz+ray.yz*((origin.x-p.x)/max(.015,ray.x))-origin.yz;
  let z=hit.y/pitch+.08*wet.x;
  let d=abs(hit.x+.17*wet.y);
  let ends=smoothstep(-.7,0.,z)*(1.-smoothstep(count-1.,count-.3,z));
  let band=1.-smoothstep(.31,.47,abs(fract(z+.5)-.5));
  let hair=1.-smoothstep(.05,.14,d);
  return vec2f(hair*band,1.-smoothstep(.1,.68,d))*ends;
}

// Wet edges cross the seams between paving slabs. Sample in metres so a
// camera move never drags this cold spill across the platform or the stairs.
fn nightStation(input:Vertex, coat:vec3f, painted:vec3f, lum:f32) -> vec3f {
  let p=input.world;
  let uv=vec2f(p.x+.22*p.z,p.y-.48*p.z)*.103;
  let wet=textureSampleLevel(pigmentMap,washSampler,uv,0.).rg-.5;
  let black=1.-smoothstep(.084,.188,lum);
  let stain=(.042*wet.x+.021*wet.y)*frame.style.x*frame.flow.w;
  let vault=1.-smoothstep(1.5,4.9,p.y);
  var col=mix(painted,coat+vec3f(.009,.013,.009)+stain+.009*vault,.91*black);
  // The track bed and distant rolling stock emerge from one pooled wash.
  let depth=smoothstep(14.,39.,-p.z)*(1.-smoothstep(-.3,.4,p.x));
  col=mix(col,vec3f(.064,.061,.075)+stain,.94*depth);
  // Along the track the warm pools stay fixed to the station as each
  // enamel panel moves through them. The vestibule faces stay in shade.
  if(p.x<-.4 && p.x>-.55 && p.y>.1 && p.y<2.3 && abs(input.axis.x)>.9){
    let across=p.z+.38*p.y+.23*wet.x;
    let pool=smoothstep(-.55,.65,cos(1.18*across-.56));
    col*=mix(vec3f(.83,.89,.98),vec3f(1.02,1.,.95),pool);
    if(draw.bright.w>=.12 && draw.base.b>draw.base.r+.08){
      let eye=(vec4f(input.view,0.)*frame.view).xyz;
      let ray=washDirection(eye*vec3f(1.,-1.,-1.));
      let near=tubeReflection(p,ray,vec3f(3.365,3.098,-8.635),1.274,12.,wet);
      let far=tubeReflection(p,ray,vec3f(1.115,2.411,-13.161),-.779,14.,wet);
      let glow=max(near,far)*smoothstep(.025,.085,ray.x)*min(1.,frame.fillGlint.w*12.);
      col=mix(col,vec3f(.69,.85,.94),.29*glow.y);
      col=mix(col,vec3f(1.,.944,.753),.82*glow.x);
    }
  }
  if(p.x>-.38 && p.x<4.7 && abs(p.y)<.04){
    let edge=p.x+.071*wet.x+.027*wet.y;
    let shadow=1.-smoothstep(1.29,1.42,edge);
    let cool=1.-smoothstep(3.6,9.6,-p.z+wet.x*1.1);
    let tile=smoothstep(.519,.552,p.x)*(1.-smoothstep(.99,1.026,p.x));
    let spill=mix(vec3f(.9,.98,.97),vec3f(.76,.8,.79),tile);
    col*=mix(vec3f(1.),spill,shadow);
    // The cool pools follow the same two fluorescent tubes across the
    // granite and the warning strip, interrupted by a warmer dry band.
    let z=p.z+.31*p.x+.27*wet.y;
    let pool=1.-smoothstep(.16,.61,abs(z+4.36));
    let end=smoothstep(-3.65,-3.13,z);
    let gain=mix(.55,1.36,tile);
    let cyan=vec3f(.029,.082,.107)*cool*(.44+pool+end)*shadow*gain;
    let distant=smoothstep(10.,12.,-p.z);
    let chalk=vec3f(.115,.102,.113)*distant*shadow;
    col+=cyan+chalk+stain-(1.-shadow)*vec3f(.047,.033,.033);
  }
  let stair=smoothstep(1.7,2.37,p.x)*(1.-smoothstep(4.08,4.57,p.x))*
    smoothstep(8.6,9.3,-p.z+wet.y*.38)*(1.-smoothstep(14.6,15.5,-p.z))*
    (1.-smoothstep(3.3,3.92,p.y));
  return col*mix(vec3f(1.),vec3f(.815,.815,.86),stair);
}
