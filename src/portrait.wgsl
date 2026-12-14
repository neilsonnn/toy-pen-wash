// As the far eye foreshortens, carry its outer corner toward the plane of
// the bridge. The crease, iris, lashes and sclera use the very same curve.
// Let the nose fully occlude it once the camera reaches a true profile.
fn rollEye(xy:vec2f,ray:vec3f) -> vec3f {
  let turn=-sign(xy.x)*ray.x;
  let side=smoothstep(.34,.72,turn)*(1.-smoothstep(.76,.936,turn))*
    (1.-.5*smoothstep(-.04,.53,ray.y));
  let x=abs(xy.x);
  let outer=smoothstep(25.,63.,x);
  let socket=smoothstep(-41.,-23.,xy.y)*(1.-smoothstep(4.,18.,xy.y))*
    smoothstep(5.,28.,x)*(1.-smoothstep(64.,79.,x));
  // The far lower lid rises faster than the lash as the socket turns.
  // Ease it all the way back into the cheek at the hem of the skin.
  let along=46.8-x;
  let fold=(x-46.)/11.;
  let rise=.438*max(0.,3.-xy.y)+3.54*outer+.36*along-3.26+2.46*exp(-fold*fold);
  // Turn the far canthus back into the cheek. The forward part of the
  // sweep is strongest over the iris, then dies off before the outer
  // lash can breach the skinned silhouette in three-quarter views.
  let returnDepth=5.9*outer-4.43-.193*along-7.3*outer*outer;
  let slide=vec3f(-sign(xy.x)*(5.68+.156*along),rise,returnDepth);
  let near=smoothstep(.32,.68,-turn)*(1.-smoothstep(.77,.98,-turn));
  let lean=.168*(xy.y+9.)*(1.-outer);
  let tuck=vec3f(sign(xy.x)*(lean-2.67*outer),.56*outer,-.54*lean);
  return (slide*side+tuck*near)*socket;
}

// Change in the height of barCornea over a translation in its chart.
// Using the same paraboloid as the gaze rig keeps the layers nested.
fn capShift(xy:vec2f,delta:vec3f) -> vec3f {
  let u=vec2f(abs(xy.x)-45.,xy.y+10.);
  let step=vec2f(sign(xy.x),1.)*delta.xy;
  let slope=vec2f(.376,.103)+vec2f(.0036,.006)*(2.*u+step);
  return vec3f(delta.xy,delta.z-dot(slope,step));
}

// At three quarters the far inner canthus drops and the far lash
// turns back toward the viewer. In profile the near aperture opens.
// Evaluate this field in the same undeformed eye socket for the head,
// iris, lid, lashes and painted half-tones, including during a blink.
fn eyeArc(p:vec3f,ray:vec3f) -> vec3f {
  let x=abs(p.x);
  let side=sign(p.x);
  let outer=saturate((x-1.79)/3.8);
  let margin=smoothstep(.52,1.77,x)*(1.-smoothstep(5.74,7.15,x));
  let mask=smoothstep(3.8,5.42,p.z)*margin*
    smoothstep(-3.33,-1.89,p.y)*(1.-smoothstep(.16,1.46,p.y));
  let angle=ray.x*side;
  let sideView=smoothstep(.69,.99,angle);
  let farEye=smoothstep(.16,.54,-angle)*(1.-smoothstep(.62,.9,-angle));
  let nearEye=smoothstep(.13,.59,angle)*(1.-sideView);
  let narrow=farEye*(-.57+.84*outer-.19*(p.y+1.));
  let stretch=sideView*(.14*(p.y+1.12)+.11*outer-.13);
  let lift=narrow+stretch-nearEye*(.156*(p.y+1.)+.052);
  let depth=farEye*(1.03*outer-.4);
  let shift=nearEye*.313+farEye*(-.18+.126*outer);
  return vec3f(side*shift,lift,depth)*mask;
}

fn fittedArc(p:vec3f,baseY:f32,ray:vec3f) -> vec3f {
  let origin=vec3f(sign(p.x)*draw.fit.z,-1.25,0.);
  let scale=draw.fit.y;
  let q=(p-vec3f(0.,baseY,0.)-origin)/scale;
  return scale*eyeArc(vec3f(q.x,q.y-1.25,p.z),ray);
}

// Each head supplies the eye ray in its own axes. A turn, the changing
// tilt of the head and a moving camera are equivalent in this space.
// The same paths handle both sides without a choice of camera preset.
fn portraitPose(p:vec3f) -> vec3f {
  let ray=draw.turn.xyz;
  let part=draw.turn.w;
  let gain=draw.fit.w*smoothstep(-.36,.16,ray.z)*(1.-smoothstep(.85,.99,abs(ray.y)));
  let side=draw.fit.x;
  let toward=smoothstep(.22,.81,ray.x*side);
  let away=smoothstep(.22,.81,-ray.x*side);
  // The small white pen taps reflect the window. Slide them a fraction
  // of the iris width along the cornea instead of pinning them to it.
  let glint=smoothstep(.88,.96,draw.base.r)*draw.info.w;

  if(part==REI_ORBIT){
    if(abs(p.y-draw.fit.x)>3.4||p.z<3.8){return p;}
    return p+gain*fittedArc(p,draw.fit.x,ray);
  }
  if(part==REI_IRIS){
    // The ink on Rei's eyes follows a sphere. Broaden the far iris a
    // little in three-quarter view, following the arc under the lid.
    // Every ink and pearl layer retains its exact radial separation.
    let yaw=draw.fit.y;
    let elevation=draw.fit.z;
    let toEye=vec3f(sin(yaw)*cos(elevation),-sin(elevation),cos(yaw)*cos(elevation));
    let grazing=1.-smoothstep(.15,.78,dot(toEye,ray));
    let shift=glint*gain*(ray.xy-toEye.xy)*vec2f(.146,.173);
    let x=p.x*(1.+.28*gain*grazing)+shift.x;
    let y=p.y+shift.y;
    let z=sqrt(max(.001,dot(p,p)-x*x-y*y));
    let roll=side*gain*(.05*toward-.056*away+.025*smoothstep(.65,.99,side*ray.x));
    let c=cos(roll);
    let s=sin(roll);
    let onCap=vec3f(c*x+s*z,y,c*z-s*x);
    let tangent=vec3f(cos(yaw),0.,-sin(yaw));
    let pose=mat3x3f(tangent,cross(toEye,tangent),toEye);
    let socket=vec3f(1.53*side,-1.25,2.12)+pose*onCap;
    return onCap+gain*(transpose(pose)*eyeArc(socket,ray));
  }
  if(part==MINA_IRIS){
    // Mina's steep eyes sit on quadratic caps. The gaze matrix already
    // contains the tangent at the animated pupil centre. Only the change
    // in the two squared terms is needed to stay under the actual eyelid.
    let center=draw.fit.yz;
    let oblique=1.-smoothstep(.06,.77,ray.z+.36*side*ray.x);
    // Where the gaze runs into a corner, use the inner margin to
    // carry the leading pupil. The trailing iris travels further under
    // the compressed eyelid, easing back to neutral at either profile.
    let follow=(47.445-side*center.x)/7.94;
    let leading=toward*smoothstep(.16,.91,follow);
    let trailing=away*smoothstep(.16,.91,-follow);
    // At a grazing angle the bridge hides the inner third of the
    // cornea. Roll the ink up the remaining arc so that even a glance
    // away retains a sliver of pupil underneath the near upper lash.
    let profile=toward*(1.-smoothstep(.06,.53,ray.z));
    let scale=1.+gain*(.48*oblique+.04*toward-.236*leading-.38*away+.46*profile);
    let turn=side*center.x-2.54*toward-2.26*away-4.21*leading-5.39*trailing;
    let x=mix(clamp(turn,33.,57.),46.2-3.7*follow,profile)*side;
    let y=clamp(center.y+.87*toward-1.36*leading-.93*away,-16.,-5.7);
    let shift=glint*(ray.xy-vec2f(side*.34,0.))*vec2f(1.31,2.32);
    let tilt=vec2f(.159*side*away*p.y,0.);
    let dab=p.xy*vec2f(scale,1.)+gain*(vec2f(x,y)-center+shift+tilt);
    let lift=gain*rollEye(center+dab,ray);
    let q=dab+lift.xy;
    return vec3f(q,p.z+dot(vec2f(.0036,.006),p.xy*p.xy-q*q)+lift.z);
  }
  if(part==MINA_LID || part==MINA_ORBIT){
    let rest=select(p,p-draw.fit.xyz,part==MINA_ORBIT);
    if(rest.z<32.||abs(rest.y+11.)>30.){return p;}
    let mask=smoothstep(32.,58.,rest.z);
    let fold=capShift(rest.xy,gain*mask*rollEye(rest.xy,ray));
    // Only the free flick at the end of the loaded nib turns into the
    // socket. Leave the brow and the orbital contour on the skull.
    let far=smoothstep(.54,.76,-sign(rest.x)*ray.x);
    let tip=smoothstep(55.,66.,abs(rest.x))*far*select(0.,1.,part==MINA_LID);
    return p+fold-vec3f(0.,0.,tip*gain*8.6);
  }
  if(part==REI_BROW){
    // An illustrator often completes the near brow across one or two
    // strands. Advance just this pen stroke along the orthographic ray.
    // Its projection stays fixed and it still tests against nearer forms.
    let level=smoothstep(-.035,.17,ray.z)*(1.-smoothstep(.29,.61,abs(ray.y)));
    let arch=smoothstep(.69,1.67,abs(p.x))*(1.-smoothstep(4.16,5.88,abs(p.x)));
    let returnStroke=smoothstep(-.38,.31,side*ray.x);
    let reach=5.15+4.15*smoothstep(.61,.98,side*ray.x);
    return p+gain*fittedArc(p,0.,ray)+ray*(min(1.,gain)*level*arch*returnStroke*reach);
  }
  if(part==REI_LID){
    // Curl only the far lash into the socket as the nose crosses it.
    // The blink and the upper fold keep their full excursion.
    let profile=smoothstep(.69,.96,-ray.x*side)*(1.-smoothstep(.26,.53,ray.z));
    let tip=draw.info.w*(1.-smoothstep(3.27,5.23,abs(p.x)));
    return p+gain*fittedArc(p,0.,ray)-vec3f(0.,0.,.95*profile*tip*gain);
  }
  if(part==REI_TURN){
    // Predict how much of the near eyelid the returning lock would cover.
    // Lift and turn the end, with a soft hinge below the combed root.
    let tip=vec3f(-6.05+draw.fit.x,-1.95*draw.fit.z+draw.fit.y,9.84);
    let delta=tip-vec3f(-3.78,-.94,7.21);
    let across=normalize(vec3f(ray.z+.00001,0.,-ray.x));
    let up=cross(ray,across);
    let cover=smoothstep(-.41,.48,dot(delta,ray))*
      (1.-smoothstep(2.18,4.16,abs(dot(delta,across))));
    let need=(1.52-dot(delta,up))/max(.72,up.y*draw.fit.z);
    let lift=min(5.15,gain*cover*clamp(need,0.,4.94))*(1.-smoothstep(-1.17,9.52,p.y));
    return p+vec3f(-.32,1.,-.16)*lift;
  }
  if(part==REI_FRINGE || part==REI_TEMPLE){
    // When looking down the brow, separate the short tips to keep the
    // eyes readable. The smaller temple lock turns outward in profile.
    let temple=select(0.,1.,part==REI_TEMPLE);
    let lift=smoothstep(.045,.69,ray.y)*(1.-smoothstep(-.32,6.7,p.y));
    let sweep=smoothstep(.28,.99,-ray.x)*(1.-smoothstep(0.,8.4,p.y));
    return p+gain*vec3f(-temple*.49*sweep,1.71*lift+temple*.41*sweep,-.21*lift);
  }
  // The bar fringe lives in the skinned head's rest coordinates. Move
  // it before applying the skeleton so line, specular and wash stay bound.
  let q=p-draw.fit.xyz;
  let weight=(1.-smoothstep(-3.,75.,q.y))*smoothstep(54.,99.,q.z);
  let lift=smoothstep(-.04,.59,ray.y);
  let comb=sign(q.x)*smoothstep(5.,41.,abs(q.x));
  return p+gain*weight*vec3f(comb*lift*5.1,14.*lift,-2.8*lift);
}

// A broken band of reflected light migrates over combed hair. Give the
// marks a fixed direction along the locks and let only their envelope
// follow the eye. This keeps neighbouring short strokes in the same wash.
fn hairLight(rest:vec3f,uv:vec2f,halfway:f32,marks:vec4f) -> f32 {
  let part=draw.turn.w;
  if(part==MINA_TAIL || part==REI_TAIL){
    // Long locks change direction from root to tip. Read Mina's own
    // sweep coordinates and unwind the twist of Rei's tapered bell.
    let bar=part==MINA_TAIL;
    let t=select((3.84-rest.y)*.031,uv.y,bar);
    let twist=.43*sin(.152*rest.y)+.026*rest.y;
    let u=select(atan2(rest.x-1.53,rest.z+3.31)-twist,uv.x*6.283185,bar);
    let a=u+.067*cos(6.*t+2.*u);
    let eddy=.5+.32*sin(19.*a+cos(5.*a))+.18*cos(37.*a+.4);
    let loaded=smoothstep(.47,.79,eddy+.16*marks.g);
    let lay=.36+.11*sin(a-.82)+.044*sin(3.*a+1.48)-.117*draw.turn.y;
    let lift=t-lay+.023*cos(10.*a)+.018*marks.g;
    let run=1.-smoothstep(.018,.043+eddy*.067,abs(lift));
    let mist=1.-smoothstep(.016,.19,abs(lift));
    let sweep=smoothstep(.4,.92,halfway)*(.71+.29*sin(5.*a+.44));
    return sweep*(.036*mist+.29*run*loaded);
  }
  let bar=part==MINA_FRINGE || part==MINA_CROWN;
  var p=select(rest,(rest-draw.fit.xyz)/12.4,bar);
  if(part==REI_TURN){
    p=vec3f(rest.x+draw.fit.x,rest.y*draw.fit.z+draw.fit.y,rest.z);
  }
  let azimuth=atan2(p.x,p.z+.0001);
  let height=atan2((p.y-select(2.,.31,bar))*.84,max(.1,length(p.xz)));
  let flow=azimuth+.064*sin(3.*azimuth+height)+height*.13;
  let bristle=.5+.28*cos(93.*flow+2.2*sin(23.*flow))+.22*cos(171.*flow+2.4);
  let rake=.042*sin(2.*flow)+.091*cos(3.*flow)+.031*sin(7.*flow);
  let arc=height-rake-.52-.42*asin(clamp(draw.turn.y,-1.,1.));
  let envelope=.56*cos(6.*flow-.41)+.28*sin(9.*flow+.62)+.16*cos(17.*flow-.2);
  let comb=arc+.043*sin(34.*flow)+.022*(bristle-.5)+.049*marks.g;
  let edge=.017+.069*bristle+.018*marks.r;
  let streak=(1.-smoothstep(edge,edge+.023,abs(comb)))*
    smoothstep(-.2,.55,envelope)*smoothstep(.18,.74,bristle);
  let ribbon=(1.-smoothstep(.018,.21,abs(arc)))*(.68+.32*envelope);
  let light=smoothstep(.34,.98,halfway);
  let silk=select(1.,.56+.28*smoothstep(.08,.69,-draw.turn.z),bar);
  return silk*light*(.58*streak+.11*ribbon);
}
