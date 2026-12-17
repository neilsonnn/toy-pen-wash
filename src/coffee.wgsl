// Light transport on the still-life meshes. All distances are in drawing
// units (one unit projects to one pixel on the original 1456 x 816 sheet).
struct Camera {
  sun:vec3f, ior:f32,
  shadow:vec3f, shadowLoad:f32,
  reflection:f32, caustics:f32, gloss:f32, holding:f32,
  eye:vec3f, refraction:f32, right:vec3f, porcelainSamples:f32,
  up:vec3f, forward:vec3f,
  heldRight:vec3f, heldUp:vec3f, heldForward:vec3f,
  cards:array<vec4f,cardCount>,
  cupInverse:mat4x4f, potInverse:mat4x4f,
  meniscus:array<vec4f,(potSamples+cupSamples)/4u>,
}
@group(0) @binding(2) var<uniform> camera:Camera;
@group(0) @binding(3) var<storage,read_write> flux:array<atomic<u32>>;
@group(0) @binding(4) var developed:texture_storage_2d<rgba8unorm,write>;
@group(0) @binding(5) var illumination:texture_2d<f32>;
@group(0) @binding(6) var linearFilter:sampler;
@group(0) @binding(7) var image:texture_storage_2d<rgba8unorm,write>;

@group(0) @binding(8) var stain:texture_2d<f32>;

const glass=1u;
const water=2u;
const coffee=3u;
const ceramic=4u;
const copper=5u;
const brass=6u;
const cork=7u;
const espresso=8u;
const label=10u;
const paper=vec3f(.984,.978,.955);
const blue=vec3f(.70,.75,.88);
const honey=vec3f(1.,.583,.244);

fn tableDistance(p:vec3f,d:vec3f)->f32 {
  if(d.y<-.00001){return max(0.,-p.y/d.y);}
  return 24000.;
}

struct Path {
  point:vec3f, normal:vec3f, dir:vec3f, material:u32,
  distance:f32, fresnel:f32, turns:f32, throughWater:bool,
}

// The fill slightly overlaps the inside wall. Track both volumes, giving
// the glass priority, so there's one glass/water boundary and no air gap.
fn indexOfRefraction(media:u32)->f32 {
  if((media&glass)!=0u){return camera.ior;}
  return select(1.,1.333,(media&water)!=0u);
}
fn follow(origin:vec3f,direction:vec3f,initial:Hit)->Path {
  var p=origin;
  var d=direction;
  var h=initial;
  var media=0u;
  var depth=0.;
  var loss=0.;
  var turns=0.;
  var wet=false;
  for(var i=0;i<=12;i++){
    p+=d*h.t;
    if(media!=0u){depth+=h.t;}
    if(i==12 || (h.material!=glass && h.material!=water)){break;}
    wet=wet||h.material==water;
    let entering=dot(d,h.normal)<0.;
    let next=select(media&(~h.material),media|h.material,entering);
    if(camera.refraction==0.){
      media=next;
      h=trace(p,d,tableDistance(p,d));
      continue;
    }
    let etaIn=indexOfRefraction(media);
    let etaOut=indexOfRefraction(next);
    let n=select(-h.normal,h.normal,entering);
    let bent=refract(d,n,etaIn/etaOut);
    if(dot(bent,bent)<.1){
      d=reflect(d,n);
      turns+=1.;
    }else{
      if(etaIn!=etaOut){
        let f0=(etaIn-etaOut)/(etaIn+etaOut);
        let f=f0*f0+(1.-f0*f0)*pow(saturate(1.+dot(n,d)),5.);
        loss+=f*(1.-loss);
      }
      d=normalize(bent);
      media=next;
    }
    h=trace(p,d,tableDistance(p,d));
  }
  return Path(p,h.normal,d,h.material,depth,loss,turns,wet);
}

// A parallel beam, indexed by the point it would reach on bare paper.
// The upper bit marks a blocked direct ray. The low bits accumulate
// focused light arriving from other points of the beam.
const blocked=0x80000000u;
// At low elevations cover the longer shadows without growing the buffer.
// Keep the tabletop's center and texel scale identical in both directions.
fn texelSize(grid:vec2u)->f32 {
  let drift=abs(camera.sun.xz)/camera.sun.y;
  let extent=max(vec2f(530.,470.)+drift*40.,vec2f(325.,310.)+drift*220.);
  let bounds=max(extent,vec2f(155.,65.)+drift*345.);
  return (1536./f32(grid.x))*max(1.,max(bounds.x/720.,bounds.y/480.));
}

// A single straight sun ray gives a light shadow under clear glass and
// retains the solid shadow of coffee, even inside the closed press.
@compute @workgroup_size(8,8)
fn directShadows(@builtin(global_invocation_id) id:vec3u){
  let grid=textureDimensions(developed);
  let q=(vec2f(id.xy)+.5-.5*vec2f(grid))*texelSize(grid);
  let t=800./camera.sun.y;
  let p=vec3f(q.x,0.,q.y)+t*camera.sun;
  let empty=Hit(t,vec3f(0.),0u);
  var layers=ClearLayers(empty,empty);
  let h=traceRange(p,-camera.sun,t,0u,arrayLength(&hierarchy),&layers);
  let front=nearestLayer(layers);
  var shade=0.;
  if(h.material!=0u){
    shade=1.;
  }else if(front.material!=0u){
    let grazing=1.-abs(dot(front.normal,camera.sun));
    shade=.26+.24*grazing+select(0.,.16,layers.liquid.t<t);
  }
  textureStore(developed,id.xy,vec4f(shade,0.,0.,1.));
}

@compute @workgroup_size(8,8)
fn emitPhotons(@builtin(global_invocation_id) id:vec3u){
  let grid=textureDimensions(developed);
  let q=(vec2f(id.xy)+.5-.5*vec2f(grid))*texelSize(grid);
  let t=800./camera.sun.y;
  let p=vec3f(q.x,0.,q.y)+t*camera.sun;
  let d=-camera.sun;
  let h=trace(p,d,t);
  if(h.material==0u){return;}
  atomicOr(&flux[id.x+id.y*grid.x],blocked);
  if(h.material!=glass && h.material!=water){return;}
  let path=follow(p,d,h);
  if(path.material!=0u || path.dir.y>=0.){return;}
  let landed=vec2i(floor(path.point.xz/texelSize(grid)+.5*vec2f(grid)));
  if(any(landed<vec2i(0)) || any(landed>=vec2i(grid))){return;}
  let energy=256.*(1.-path.fresnel)*exp(-.001*path.distance);
  atomicAdd(&flux[u32(landed.x)+u32(landed.y)*grid.x],u32(energy));
}

@compute @workgroup_size(8,8)
fn developLight(@builtin(global_invocation_id) id:vec3u){
  let grid=textureDimensions(developed);
  var sum=vec2f(0.);
  for(var j=-3;j<=3;j++){
    for(var i=-3;i<=3;i++){
      let q=clamp(vec2i(id.xy)+vec2i(i,j),vec2i(0),vec2i(grid)-1);
      let bits=atomicLoad(&flux[u32(q.x)+u32(q.y)*grid.x]);
      let weight=f32((4-abs(i))*(4-abs(j)))/256.;
      sum+=weight*vec2f(f32(bits>>31u),f32(bits&(~blocked))/1024.);
    }
  }
  textureStore(developed,id.xy,vec4f(sum,0.,1.));
}

fn hash2(p:vec2f)->f32 {
  var h=fract(p.xyx*vec3f(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);
  return fract((h.x+h.y)*h.z);
}
fn paperNoise(p:vec2f)->f32 {
  let a=floor(p);
  let w=smoothstep(vec2f(0.),vec2f(1.),fract(p));
  let e=vec2f(1.,0.);
  return mix(mix(hash2(a),hash2(a+e),w.x),mix(hash2(a+e.yx),hash2(a+1.),w.x),w.y)-.5;
}
// Pigment dries in place. The advancing damp fringe loads the weave
// with an umber tide line for coffee and a cool bloom for clear water.
fn stained(base:vec3f,xz:vec2f)->vec3f {
  let size=3.*vec2f(textureDimensions(stain));
  let uv=.5+xz/size;
  if(any(uv<=vec2f(0.))||any(uv>=vec2f(1.))){return base;}
  let field=textureSampleLevel(stain,linearFilter,uv,0.);
  if(dot(field,vec4f(1.))<.002){return base;}
  let weave=vec2f(paperNoise(xz*.074),paperNoise(xz.yx*.055));
  let wobble=weave*8.+vec2f(paperNoise(xz*.52),paperNoise(xz*.37))*2.5;
  let wash=textureSampleLevel(stain,linearFilter,uv+wobble/size,0.);
  let dye=wash.xy+wash.zw;
  let mass=dye.x+dye.y;
  let dilution=dye.y/max(.0001,mass);
  let edge=1.-smoothstep(.004,.047,abs(mass-.052));
  let mask=smoothstep(.012,.043,mass);
  let wet=1.-exp(-1.8*(wash.x+wash.y));
  let pulp=.084*weave.x+.047*weave.y+.032*paperNoise(xz*.47);
  // Water darkens the existing fibres, including the cast shadow, with
  // only a trace of cool pigment. Bound coffee stays visible when dry.
  let damp=1.-exp(-.78*dye.y);
  let cloth=base*(1.-vec3f(.195,.171,.139)*(.22+.78*damp));
  let concentration=dye.x/(1.+2.2*dye.y);
  let amber=mix(vec3f(.95,.718,.474),vec3f(.991,.921,.804),dilution);
  let stainColor=mix(amber,vec3f(.234,.103,.061),1.-exp(-.82*concentration));
  let tint=1.-dilution*(1.-smoothstep(.002,.078,concentration));
  let color=mix(cloth,base*stainColor,tint)+pulp*(.38+.62*tint);
  let tide=1.-smoothstep(.015,.12,abs(mass-.31));
  // Both liquids soak into matte cloth. Only the airborne jet glints.
  let density=.21*edge+.073*wet+.05*tide;
  return mix(base,color*(1.-density),mask);
}
fn table(xz:vec2f)->vec3f {
  let rough=vec2f(paperNoise(xz*.035),paperNoise(xz.yx*.038))+
            .39*vec2f(paperNoise(xz*.19),paperNoise(xz*.22+31.));
  let grid=textureDimensions(illumination);
  let uv=.5+(xz+rough*9.)/(vec2f(grid)*texelSize(grid));
  let light=textureSampleLevel(illumination,linearFilter,uv,0.).rg;
  let border=1.-smoothstep(.47,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
  let direct=camera.caustics<=0.;
  let shadow=select(smoothstep(.22,.74,light.x),light.x,direct)*border;
  let edge=select(1.-smoothstep(.02,.32,abs(light.x-.5)),0.,direct);
  let focus=4.*light.y*camera.caustics*border;
  let bright=smoothstep(.89,1.27,focus);
  let amber=smoothstep(.64,.92,focus)*(1.-bright);
  // Window light fades into cool wash at the edge of the cloth.
  let falloff=length((xz+vec2f(298.,480.))*vec2f(.86,.76))+rough.x*28.;
  let sky=mix(vec3f(.951,.954,.937),paper,smoothstep(-290.,300.,xz.y));
  var col=mix(sky,vec3f(.839,.874,.95),smoothstep(976.,1057.,falloff)*.85);
  let shadowColor=mix(camera.shadow,vec3f(.848,.886,.966),smoothstep(.02,.72,focus));
  col=mix(col,shadowColor,saturate(shadow*camera.shadowLoad));
  col=mix(col,mix(vec3f(.439,.47,.668),vec3f(.854,.57,.38),smoothstep(.09,.39,rough.y)),edge*.81*camera.shadowLoad*border);
  col=mix(col,vec3f(1.,.74,.52),amber*.64);
  return stained(mix(col,vec3f(1.),bright),xz);
}

// Sample the same contact ring as the visible wave. The press uses
// its height through the glass and the cup uses its radius from above.
fn rimValue(q:vec2f,offset:u32,count:u32)->f32 {
  let a=fract(atan2(-q.y,q.x)/6.2831853+1.)*f32(count);
  let i=offset+u32(a)%count;
  let j=offset+(u32(a)+1u)%count;
  return mix(camera.meniscus[i/4u][i%4u],camera.meniscus[j/4u][j%4u],fract(a));
}

// The crema floats on the simulated surface, following the current
// contact line. Each patch of foam has its own bubble sizes and pinholes.
fn crema(q:vec2f,grain:f32)->vec3f {
  let tile=q/8.7;
  let cell=floor(tile);
  let seed=hash2(cell);
  let center=.5+.43*(vec2f(hash2(cell+47.),hash2(cell-25.))-.5);
  let p=fract(tile)-center;
  let radius=.053+.274*seed*seed*seed;
  let border=1.-smoothstep(radius-.045,radius+.052,length(p));
  let pin=1.-smoothstep(.018,.08,length(p+radius*.46));
  let foam=mix(vec3f(.924,.574,.26),vec3f(1.,.83,.517),saturate(grain+.6));
  let dark=mix(vec3f(.472,.248,.098),vec3f(.169,.075,.056),seed);
  return mix(mix(foam,dark,border),vec3f(1.,.955,.844),pin*step(.63,seed));
}

fn brew(world:vec3f,n:vec3f,d:vec3f,cup:bool)->vec3f {
  var vessel=camera.potInverse;
  if(cup){vessel=camera.cupInverse;}
  let p=(vessel*vec4f(world,1.)).xyz;
  let center=select(vec2f(-383.,66.),vec2f(-117.,270.),cup);
  let q=p.xz-center;
  let r=length(q);
  let grain=paperNoise(q*.036);
  let coffeeInk=mix(vec3f(.055,.038,.068),vec3f(.155,.133,.197),saturate(grain+.18));
  let normal=(vessel*vec4f(n,0.)).xyz;
  let inward=-dot(normal.xz,q)/max(r,.001);
  let reflected=reflect(d,n);
  let window=smoothstep(.18,.83,dot(reflected,camera.sun)+grain*.035);
  let curved=smoothstep(.10,.34,inward)*smoothstep(.12,.50,normal.y);
  if(!cup){
    let grazing=1.-smoothstep(.12,.25,dot(-d,n));
    let amber=mix(grazing,smoothstep(113.,119.,r+grain*2.),smoothstep(.44,.72,normal.y));
    let wet=clamp(rimValue(q,0u,potSamples)-p.y,0.,12.);
    // The window appears a second time in the curl below the glass contact.
    let strip=smoothstep(1.5,3.2,wet)*(1.-smoothstep(7.,9.4,wet));
    let highlight=curved*strip*smoothstep(77.,104.,r)*(.07+.91*window);
    let amberInk=mix(coffeeInk,vec3f(.955,.445,.125),amber);
    return mix(amberInk,vec3f(1.),saturate(highlight*camera.gloss));
  }
  let distanceToWall=abs(r-rimValue(q,potSamples,cupSamples));
  let contact=smoothstep(.65,.94,inward)*(1.-smoothstep(.65,1.9,distanceToWall));
  let strip=smoothstep(1.5,3.25,distanceToWall)*(1.-smoothstep(7.3,10.5,distanceToWall));
  let reflection=contact*.31+curved*strip*(.18+.80*window);
  let shine=smoothstep(.955,.984,dot(reflected,camera.sun));
  // Trace the optical depth down to the far wall. A shallow wave or
  // near-empty cup transmits more amber than the body of the drink.
  let depth=trace(world,d,185.).t;
  let transmission=exp(-.033*depth);
  let brown=mix(vec3f(.136,.069,.061),vec3f(.595,.247,.079),transmission)+grain*.061;
  let width=12.5+grain*10.+paperNoise(q*.127)*3.1;
  let foam=(1.-smoothstep(width-.94,width+.82,distanceToWall))*smoothstep(.1,.45,normal.y);
  let surface=mix(brown,crema(q,grain),foam);
  let highlight=max(shine,reflection*(1.-.82*foam));
  return mix(surface,vec3f(1.),saturate(highlight*camera.gloss));
}

// Sample a disk around the central ray for soft shadows and rough glaze.
const shadowSamples=7;
fn rayBasis(axis:vec3f)->mat2x3f {
  let up=select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(axis.y)>.90);
  let tangent=normalize(cross(up,axis));
  return mat2x3f(tangent,cross(axis,tangent));
}
fn diskRay(axis:vec3f,basis:mat2x3f,i:i32,count:i32,spread:f32,phase:f32)->vec3f {
  let azimuth=f32(i)*2.399963+phase;
  let radius=spread*sqrt((f32(i)+.5)/f32(count));
  return normalize(axis+basis*(radius*vec2f(cos(azimuth),sin(azimuth))));
}

fn opaque(path:Path,primary:bool)->vec3f {
  let p=path.point;
  let d=path.dir;
  let m=path.material;
  if(m==0u){
    if(d.y<0.){return table(p.xz);}
    return mix(vec3f(.811,.86,.96),paper,smoothstep(.045,.25,d.y));
  }
  if(m==glass || m==water){return blue;}
  let n=path.normal;
  if(m==coffee || m==espresso){return brew(p,n,d,m==espresso);}
  let sun=camera.sun;
  let facing=dot(sun,n);
  let grain=paperNoise((p.xz+p.y*vec2f(.61,-.39))*.051);
  let terminator=facing+grain*.065;
  if(m==label){
    let shade=1.-smoothstep(-.36,.22,terminator);
    return mix(vec3f(.978,.955,.873),vec3f(.817,.827,.877),.71*shade)+grain*.025;
  }
  let eye=saturate(-dot(n,d));
  let shine=dot(reflect(d,n),sun);
  if(m==ceramic){
    let white=vec3f(1.,.99,.962);
    let shadow=mix(vec3f(.983,.932,.862),vec3f(.79,.818,.902),smoothstep(.13,.72,-terminator));
    let shade=1.-smoothstep(-.15,.10,terminator);
    var glaze=mix(white,shadow,.86*shade);
    if(facing>-.24 && camera.shadowLoad>0.){
      let basis=rayBasis(sun);
      let phase=grain*1.4;
      // A reflected saucer needs its own cast shadows. The reflection
      // lobe already filters the secondary hits, so one beam per hit
      // gives the same soft edge without nesting two sample loops.
      let beams=select(1,shadowSamples,primary && !simpleGlass);
      var blocked=0.;
      for(var i=0;i<beams;i++){
        let beam=select(diskRay(sun,basis,i,shadowSamples,.083,phase),sun,simpleGlass);
        let occluder=trace(p+n*.18,beam,1200.);
        if(occluder.material!=0u){
          blocked+=select(1.,.23,occluder.material<=water);
        }
      }
      let penumbra=smoothstep(0.,1.,blocked/f32(beams));
      let lighting=smoothstep(-.24,.23,facing)*saturate(camera.shadowLoad);
      glaze=mix(glaze,vec3f(.767,.787,.888),.87*penumbra*lighting);
    }
    let warm=(1.-smoothstep(.008,.045,abs(terminator)))*.5;
    glaze=mix(glaze,vec3f(.953,.73,.52),warm);
    glaze=mix(glaze,vec3f(.98,.94,.865),.25*(1.-smoothstep(.04,.35,eye)));
    return mix(glaze,vec3f(1.),saturate(.94*smoothstep(.947,.991,shine)*camera.gloss));
  }
  var shade=1.-smoothstep(-.02,.018,terminator);
  if(primary && facing>.0){
    let h=trace(p+n*.18,sun,1200.);
    if(h.material!=0u){
      let mask=select(1.,.27,h.material<=water);
      shade=max(shade,mask*camera.shadowLoad);
    }
  }
  var base=vec3f(.39,.183,.122);
  var low=vec3f(.243,.13,.154);
  if(m==copper){base=vec3f(.996,.585,.272);low=vec3f(.651,.335,.225);}
  if(m==brass){base=vec3f(1.,.767,.283);low=vec3f(.768,.426,.111);}
  if(m==cork){base=vec3f(1.,.431,.223);low=vec3f(.811,.237,.111);}
  var col=mix(base,low,shade*.88);
  if(m==brass && n.y<.6){
    let stripe=sin(atan2(n.x,n.z)*8.+.58);
    col=mix(col,vec3f(.455,.217,.116),smoothstep(.923,.956,stripe)*.88);
  }
  return mix(col,vec3f(1.),smoothstep(.969,.978,shine)*camera.gloss);
}

fn porcelainReflection(base:vec3f,p:vec3f,n:vec3f,r:vec3f,angle:f32)->vec3f {
  let samples=i32(camera.porcelainSamples);
  if(camera.reflection<=0. || samples==0){return base;}
  let basis=rayBasis(r);
  let phase=1.6*paperNoise((p.xz+p.y*vec2f(.23,.79))*.08);
  var reflectedWash=vec3f(0.);
  var reflectedClay=0.;
  var total=0.;
  for(var i=0;i<samples;i++){
    let ray=select(diskRay(r,basis,i,samples,.036,phase),r,samples==1);
    let weight=smoothstep(0.,.16,dot(n,ray));
    total+=weight;
    if(weight<=0.){continue;}
    let start=p+n*.16;
    let hit=trace(start,ray,tableDistance(start,ray));
    let bounced=follow(start,ray,hit);
    let sceneColor=opaque(bounced,false);
    let warm=bounced.material==coffee || (bounced.material>=copper && bounced.material<=espresso);
    let pigment=select(vec3f(.80,.82,.91),vec3f(1.,.85,.70),warm);
    // A thin warm glaze over the white ground picks up a cooler
    // silhouette where the reflected beam reaches the foot's shadow.
    let clay=mix(vec3f(.657,.703,.866),vec3f(.998,.907,.758),smoothstep(.815,.94,sceneColor.r));
    let tint=select(mix(sceneColor,pigment,select(.36,.055,bounced.material==0u)),
                    mix(sceneColor,clay,.66),bounced.material==ceramic);
    reflectedWash+=(tint-base)*weight;
    if(bounced.material==ceramic){reflectedClay+=weight;}
  }
  let strength=saturate(camera.reflection*(.6+.29*pow(1.-angle,4.)));
  let reflection=base+reflectedWash*(strength/max(total,1.));
  // Pool a little ochre where the reflection crosses the saucer edge.
  // The glaze follows the reflected silhouette as the cup moves.
  let coverage=reflectedClay/max(total,1.);
  let edge=4.*coverage*(1.-coverage);
  return mix(reflection,vec3f(.93,.622,.375),.38*strength*edge);
}

fn paintRay(p:vec3f,d:vec3f,h:Hit)->vec4f {
  let path=follow(p,d,h);
  var col=opaque(path,true);
  if(h.material==0u){return vec4f(col,0.);}
  let n=h.normal;
  let r=reflect(d,n);
  let pos=p+d*h.t;
  let angle=saturate(-dot(d,n));
  let transparent=h.material==glass || h.material==water;
  let metal=h.material==brass || h.material==copper;
  var glint=0.;
  if(h.material==ceramic){
    col=porcelainReflection(col,pos,n,r,angle);
  }else if(transparent || metal){
    // Reflection at zero skips the secondary path. The transmitted ray
    // above still reveals the liquid, and white glints use only the normal.
    var sceneColor=paper;
    var object=false;
    var amber=false;
    if(camera.reflection>0.){
      let hit=trace(pos,r,tableDistance(pos,r));
      let reflected=follow(pos,r,hit);
      sceneColor=opaque(reflected,false);
      object=reflected.material!=0u;
      amber=reflected.material==coffee || (reflected.material>=copper && reflected.material<=espresso);
    }
    let eta=select(1.5,indexOfRefraction(h.material),transparent);
    let f0=(eta-1.)/(eta+1.);
    let fresnel=f0*f0+(1.-f0*f0)*pow(1.-angle,5.);
    let facing=dot(r,camera.sun);
    if(transparent){
      let dark=path.material==coffee;
      let density=clamp(path.distance*.00035+.08*path.turns,0.,.3);
      col=mix(col,blue,select(density,.006,dark));
      // Amber transmission at the short, sunward paths along the rolled
      // heel of the carafe and the grazing edges of the dark liquid.
      let side=dot(n.xz,normalize(camera.sun.xz));
      let potHit=(camera.potInverse*vec4f(path.point,1.)).xyz;
      let potPos=(camera.potInverse*vec4f(pos,1.)).xyz;
      let liquidTop=dark && (camera.potInverse*vec4f(path.normal,0.)).y>.7;
      // Look back into the carafe from the tilted coffee meniscus. The
      // brass neck and lid reflect as warm shapes in the black wash.
      if(liquidTop && camera.reflection>0.){
        let bounce=reflect(path.dir,path.normal);
        let next=trace(path.point,bounce,tableDistance(path.point,bounce));
        let beam=trace(path.point+path.normal*.1,camera.sun,150.);
        if(beam.material==glass){
          let shallow=1.-smoothstep(47.,53.,beam.t);
          let amberLight=shallow*(1.-smoothstep(102.,110.,next.t));
          col=mix(col,honey,amberLight*.96);
        }
        let mirror=follow(path.point,bounce,next);
        if(mirror.material==brass || mirror.material==copper){
          let grazing=1.-smoothstep(.08,.58,abs(dot(path.dir,path.normal)));
          col=mix(col,honey,(.069+.64*grazing)*min(1.,camera.reflection));
        }
      }
      if(dark){
        let heel=(1.-smoothstep(18.,22.,potPos.y))*smoothstep(-.31,.03,side);
        let skim=(1.-smoothstep(.34,.39,angle))*smoothstep(-.9,-.7,side);
        let warm=max(skim,heel);
        col=mix(col,honey,warm*.96);
      }
      // Reserve white glints for the window and sun. Compress the other
      // reflections into translucent blue and amber planes of pigment.
      let tint=select(sceneColor,mix(sceneColor,honey,.9),amber);
      let strength=select(select(.014,.37,object),.11,dark&&object)+fresnel*.38;
      col=mix(col,tint,saturate(camera.reflection*strength));
      let window=dot(normalize(r.xz+vec2f(.00001)),normalize(camera.sun.xz));
      let pane=window+.0018*paperNoise(pos.xy*.08);
      let strip=smoothstep(.993,.996,pane)*smoothstep(-.96,-.91,r.y)*(1.-smoothstep(.345,.372,r.y));
      // Split the long image of the window over the liquid level.
      let slash=smoothstep(.18,.42,side)*(1.-smoothstep(.9,.955,side));
      var edge=0.;
      if(dark && !liquidTop){
        edge=1.-smoothstep(.47,1.94,abs(potHit.y-rimValue(potHit.xz-vec2f(-383.,66.),0u,potSamples)));
      }
      let windowLight=strip*select(1.,smoothstep(141.,144.,potPos.y),dark);
      glint=max(windowLight,max(smoothstep(.979,.986,facing),edge*slash));
      let lip=1.-smoothstep(.04,.122,angle);
      col=mix(col,select(blue,honey,dark),.65*lip);
      if(!dark && path.turns>0. && path.throughWater && pos.y<55.){
        col=mix(col,honey,smoothstep(.42,.54,side)*.62);
      }
    }else if(object){
      let loaded=select(mix(sceneColor,vec3f(.76,.796,.91),.43),mix(honey,paper,.36),amber);
      let strength=select(select(.084,.45,amber),.42,metal);
      col=mix(col,loaded,saturate(camera.reflection*(strength+fresnel*.38)));
    }
    glint=max(glint,smoothstep(.989,.993,facing));
  }
  glint=saturate(glint*camera.gloss);
  // Keep the interface class alongside the optical color. The pen can
  // now follow a waterline even when both sides are nearly white.
  let medium=h.material+select(0u,8u,path.throughWater)+select(0u,16u,path.material==coffee);
  return vec4f(mix(col,vec3f(1.),glint),select(f32(medium)/255.,1.,glint>.5));
}

// Direct light only. Paint the visible solid first and lay clear pigment
// over it, with the waterline and glass lip taken from the moving meshes.
fn paintLayers(p:vec3f,d:vec3f,h:Hit,layers:ClearLayers,view:vec3f)->vec4f {
  let path=Path(p+d*h.t,h.normal,d,h.material,0.,0.,0.,false);
  var col=opaque(path,true);
  let front=nearestLayer(layers);
  if(front.material==0u || (h.material!=0u && front.t>=h.t)){
    return vec4f(col,f32(h.material)/255.);
  }
  let wet=layers.liquid.material!=0u && (h.material==0u || layers.liquid.t<h.t);
  let dark=h.material==coffee;
  let normal=front.normal;
  let face=abs(dot(normal,view));
  let lip=1.-smoothstep(.04,.22,face);
  let shade=1.-smoothstep(-.55,.16,dot(normal,camera.sun));
  let halfVector=normalize(camera.sun-view);
  var glint=smoothstep(.994,.998,abs(dot(halfVector,normal)));
  // Stretch the direct sun highlight along the near-vertical glass walls.
  let alignment=dot(normalize(normal.xz+vec2f(.00001)),normalize(halfVector.xz+vec2f(.00001)));
  let streak=smoothstep(.997,.999,alignment)*(1.-smoothstep(.19,.46,abs(normal.y)));
  if(dark){
    let pot=(camera.potInverse*vec4f(path.point,1.)).xyz;
    let heel=(1.-smoothstep(13.,17.,pot.y))*smoothstep(-.22,.07,dot(normal.xz,camera.sun.xz));
    let amber=max(heel,1.-smoothstep(.29,.36,face));
    col=mix(col,honey,amber*.90);
    let level=rimValue(pot.xz-vec2f(-383.,66.),0u,potSamples);
    let contact=1.-smoothstep(.6,2.,abs(pot.y-level));
    glint=max(glint,contact*smoothstep(.09,.37,dot(normal,camera.sun)));
  }else{
    let tint=.026+.14*shade+.51*lip;
    col=mix(col,blue,tint);
    if(wet){
      let surface=smoothstep(.35,.92,layers.liquid.normal.y);
      col=mix(col,blue,.13+.27*surface);
    }
    glint=max(glint,streak);
  }
  glint=saturate(glint*camera.gloss);
  let medium=front.material+select(0u,8u,wet)+select(0u,16u,dark);
  return vec4f(mix(col,vec3f(1.),glint),select(f32(medium)/255.,1.,glint>.5));
}

@compute @workgroup_size(8,8)
fn expose(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(image);
  if(any(id.xy>=size)){return;}
  let uv=(vec2f(id.xy)+.5)/vec2f(size)*2.-1.;
  let origin=camera.eye+uv.x*camera.right-uv.y*camera.up;
  let limit=tableDistance(origin,camera.forward);
  var p=origin;
  var d=camera.forward;
  var h=Hit(limit,vec3f(0.),0u);
  let empty=Hit(24000.,vec3f(0.),0u);
  var layers=ClearLayers(empty,empty);
  if(camera.holding>0.){
    // Keep held silhouettes in front of the live table (see mesh.wgsl).
    // Resolve depth between the assemblies in camera space. From
    // the first hit onward, reflection and refraction stay in the drawing.
    h.t=24000.;
    let offset=uv.x*camera.heldRight-uv.y*camera.heldUp;
    var start=0u;
    for(var i=0u;i<cardCount;i++){
      let card=camera.cards[i];
      let candidate=traceRange(card.xyz+offset,camera.heldForward,h.t,start,u32(card.w),&layers);
      if(candidate.material!=0u){
        p=card.xyz+offset;
        d=camera.heldForward;
        h=candidate;
      }
      start=u32(card.w);
    }
    if(h.material==0u){h.t=limit;}
  }else{
    h=traceRange(p,d,limit,0u,arrayLength(&hierarchy),&layers);
  }
  if(simpleGlass){
    let view=select(camera.forward,camera.heldForward,camera.holding>0.);
    textureStore(image,id.xy,paintLayers(p,d,h,layers,view));
  }else{
    textureStore(image,id.xy,paintRay(p,d,h));
  }
}
