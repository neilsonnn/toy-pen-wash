// Two pools of light in the lane. The first coat and the darker blooms
// share their boundaries across beams and doors in world centimetres.
fn alleyWash(input:Vertex,first:vec3f,colour:vec3f,marks:vec4f,region:u32,lum:f32)->vec3f{
  let p=input.world;
  let uv=vec2f(p.x+.56*p.z,p.y-.34*p.z)*.0038;
  let tide=textureSampleLevel(washMap,washSampler,uv,0.).rg-.5;
  let tea=textureSampleLevel(pigmentMap,washSampler,uv*.79+tide*.12,0.).rb-.5;
  let ink=tide.x+.7*tea.y+.36*tea.x+.18*marks.x;
  let water=frame.style.x*frame.flow.w;
  var c=colour;
  if(region==4u){
    // Keep a luminous, quiet neutral under the darkest sweeps of
    // blue-black. Break their edges up in large, overlapping patches.
    let large=smoothstep(.08,.43,input.span);
    let black=(1.-smoothstep(.108,.193,lum))*large;
    let blue=smoothstep(.028,.105,draw.base.b-draw.base.r);
    let shadow=mix(vec3f(.134,.123,.138),vec3f(.115,.147,.231),blue);
    let stain=ink*vec3f(.057,.078,.119)*water;
    c=mix(c,mix(shadow,first,.18)+stain,.94*black);
    let lintel=smoothstep(205.,257.,p.y);
    c=mix(c,vec3f(.124,.117,.14)+stain*.27,lintel*black*.9);
    let left=1.-smoothstep(-139.,-108.,p.x);
    let wall=left*smoothstep(-222.,-124.,p.z)*large*blue;
    let low=1.-smoothstep(68.,121.,p.y+ink*50.);
    c+=vec3f(.032,.062,.073)*wall*(1.-.83*low)+wall*stain*1.52;
    let sky=smoothstep(188.,257.,p.y)*(1.-smoothstep(-84.,-27.,-p.x))*large;
    let velvet=smoothstep(150.,208.,p.y)*smoothstep(-433.,-381.,p.z)*(1.-smoothstep(0.,54.,abs(p.x+44.)));
    c=mix(c,vec3f(.125,.113,.133)+stain*.39,saturate(velvet+sky)*black);
    let atBar=smoothstep(-228.,-201.,p.z)*smoothstep(-25.,3.,p.x);
    let skirt=atBar*(1.-smoothstep(83.,90.,p.y))*black;
    c=mix(c,vec3f(.139,.124,.15)+stain*.48,skirt);
    // An irregular crescent of exposed paper at the centre of the
    // lantern glow, with a second translucent ring at the mantle.
    let ceiling=length((p-vec3f(82.,215.,-273.))/vec3f(84.,59.,146.));
    let haze=smoothstep(.29,.74,lum)*(1.-smoothstep(.23,1.31,ceiling+.34*ink));
    let mint=mix(vec3f(.41,.66,.68),vec3f(.703,.886,.799),saturate(haze+.37*ink));
    // Drag a broad loaded brush across the eaves. Catch a few pale
    // shoulders between strokes and let the lower edge pool in teal.
    let stroke=(p.x-.54*p.z+.71*p.y)*.018+ink*.36;
    let shoulder=abs(fract(stroke)-.5);
    let dry=smoothstep(.31,.47,shoulder)*smoothstep(-.18,.09,tea.x);
    let ridge=smoothstep(.42,.49,shoulder)*(1.-dry);
    let lampCloth=smoothstep(.108,.177,draw.base.g-draw.base.r)*smoothstep(.49,.74,lum);
    let edge=smoothstep(.38,.74,haze+ink*.48);
    let cold=mix(vec3f(.4,.56,.68),vec3f(.62,.79,.78),edge);
    c=mix(c,cold+ink*vec3f(.22,.14,.075)*water,.63*lampCloth);
    c=mix(c,mint,haze*.61);
    c+=water*haze*(vec3f(.111,.079,.058)*dry-vec3f(.058,.061,.023)*ridge);
    c+=vec3f(.063,.065,.053)*smoothstep(.83,1.04,haze+.65*ink);
    c+=vec3f(.029,.031,.047)*(1.-large)*(1.-smoothstep(.15,.52,lum));
  }else if(region==2u){
    // Broad areas of cloth dry to an even middle value, with a softer
    // shadow than the one on the smaller metal and glass objects.
    let local=mix(draw.base.rgb,draw.dark.rgb,.28);
    let tint=mix(vec3f(.016,.006,.004),vec3f(.016,.023,.041),smoothstep(.27,.67,lum));
    c=mix(c,local+tint,.65)+marks.g*.035*frame.style.x;
    let top=smoothstep(.44,.65,lum);
    c-=vec3f(.006,.009,.013)*top;
    c+=frame.style.x*(marks.r*.08+marks.g*.057+marks.a*.085)*mix(.58,1.,top);
  }else if(region==0u || region==1u){
    // The doorway throws a thin warm edge into otherwise cool portraits.
    let window=smoothstep(98.,129.,p.y)*(1.-smoothstep(-263.,-189.,p.z));
    let light=smoothstep(.16,.86,dot(washDirection(input.N),(draw.view*vec4f(.33,.39,-.86,0.)).xyz));
    c+=vec3f(.084,.054,.023)*light*window;
  }else if(region==5u){
    let sake=1.-smoothstep(-404.,-320.,p.z);
    c+=vec3f(-.023,.008,.067)*sake;
  }
  return c;
}