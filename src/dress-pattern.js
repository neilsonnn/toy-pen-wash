import { point as V,profile,bindStroke } from './humanoid.js'
import { stitch } from './dress-panels.js'
import { shoulderChart } from './dress-shoulders.js'
import { ink,paint } from './paint.js'

const {sin,cos,exp,abs,PI}=Math
const mix=(a,b,t)=>a+(b-a)*t
const bell=x=>exp(-x*x)
const points=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)))

// Anatomy and panels use the same circumferential coordinates: a is the
// angle from the sternum, h is height from the sole in the rest pose.
// Positive clearance is measured away from the body. All angular shaping
// uses periodic basis functions, including at the centre-back seam.
export function draft(m){
  const hip=m.hips/2, waist=m.waist/2, rib=m.rib/2, shoulder=m.shoulders/2
  const depth=7.2+.27*(waist-10),seat=11.55+.31*(hip-15)
  // Distribute changes of shoulder span across the entire upper rib cage.
  const spread=shoulder-rib-1.6
  const section=profile([
    // Height, half breadth, anterior and posterior depth, sagittal offset
    [42,hip+1.26,10.5,9.92,0],[57,hip+.51,10.24,9.72,0],
    [70,hip-.31,9.31,9.47,.08],[82,hip-.16,8.49,seat-.9,.02],
    [89,hip,8.32,seat,0],[94,hip-.46,8.55,seat-.26,0],
    [101,mix(waist,hip,.51),8.3,9.29,.29],[107,waist+.52,depth+.56,7.85,.23],
    [111.1,waist,depth,7.32,0],[115,waist+.28,depth-.04,7.21,0],
    [120,rib,7.81,7.64,-.11],[123,rib+.26,8.06,7.92,-.017],
    [126,rib+.45,8.13,8.09,.14],[130,rib+.39+.145*spread,7.83,8.01,.12],
    [133,rib+.41+.411*spread,7.59,7.81,0],
    [136,shoulder-.12-.27*spread,7.04,7.09,-.05],[138.3,shoulder+.20-.073*spread,5.87,6.13,0],
    [139.8,shoulder-.44,5.01,5.84,0],[140.6,shoulder-1.52,4.71,5.35,.12],
    [141.14,shoulder-4.34,4.48,4.66,.16],[141.77,5.51,4.23,4.54,.03],
    [143.29,4.19,4.04,4.32,-.11],[146.9,3.8,3.98,4.42,-.31],
    [149.4,4.06,4.41,4.62,-.2],[151.9,4.41,4.38,4.44,0],
    [153.5,3.31,3.17,3.97,0]
  ])
  // Build on the rib cage rather than scaling the entire torso at the
  // bust. Vertical and transverse sections have independent curvature.
  // The cloth bridges the sternum while the two forms stay distinct.
  const relief=profile([
    [116,0],[118,.133],[119,.472],[120,1.68],[121,3.003],[122,3.904],
    [123,4.525],[124,4.886],[125.26,5.029],[126.62,4.899],[128,4.51],
    [129.4,3.963],[131,3.018],[132.661,1.946],[134.28,1.038],
    [135.53,.558],[137.3,.098],[138,0]
  ])
  const swell=(a,h)=>h>116&&h<138&&a<2.29?relief(h+.71)[0]*1.028:0
  const ease=(x,a,b)=>{
    const t=Math.min(1,Math.max(0,(x-a)/(b-a)))
    return t*t*(3-2*t)
  }
  function body(a,h,clearance=0){
    const [width,f,b,shift]=section(h)
    const x=sin(a),z=cos(a)
    const socket=ease(h,107,120)*(1-ease(h,129.5,135.6))
    const axilla=-(.412*bell((h-128.26)/3.49)+socket*(1.027-.56*spread))*x**6
      -socket*.381*Math.max(0,-spread)*x**4
    const angle=Math.acos(z), fullness=swell(angle,h)
    const lift=(bell((angle-.646)/.551)+bell((angle+.646)/.551))*(1-ease(angle,1.24,1.72))
    const wrap=x*(1.16+.18*z)*(1-ease(angle,1.072,1.562))
    const support=.326-.223*bell((h-120.798)/1.691)+.078*bell((h-125.134)/1.733)
    const lateral=(width+clearance+axilla)*x+fullness*support*wrap
    let depth=shift+(mix(b+1.22*bell((h-128)/5.32),f,ease(z,-.31,.31))+clearance)*z+fullness*lift
    if(z>0){
      depth-=.24*bell((h-139+1.4*abs(x))/.78)*z
    }else{
      const spine=.397*bell(lateral/1.43)*bell((h-125)/17)
      const scapula=.39*bell((abs(lateral)-6.2)/3.32)*bell((h-132.1)/6.15)
      const taper=1.06*bell((abs(lateral)-7.7)/4.75)*bell((h-132.41)/7.079)
      // The posterior deltoid spans the gap between scapula and humerus.
      const shoulderCap=2.92*bell((abs(lateral)-.857*shoulder)/3.37)*bell((h-137.98)/3.53)
      depth+=(spine-scapula)*z*z+(shoulderCap-taper)*z
    }
    return V(lateral,h,depth)
  }
  // A flat pattern described by its two darts and the opening in the back.
  // Four boundary curves meet at the underarm and at the collar.

  const neck=profile([[124.2,1.579],[124.84,1.373],[126.5,1.247],[127.86,1.166],[131,.991],[134,.731],
    [136.9,.559],[138.4,.53],[139.5,.559]])
  const side=profile([[124.2,1.579],[124.63,1.88],[126.21,1.983],[131,2.197],[133,2.293],[135,2.362],
    [137.33,2.441],[138.57,2.489],[139.5,2.499]])
  const opening=profile([[0,PI],[.11,2.94],[.41,2.51],[.72,2.19],[.931,2.059],[1,2.049]])
  const yoke=profile([[121.4,2.049],[122,2.055],[123,2.079],[124,2.113],[125,2.15],
    [127,2.256],[128,2.315],[130,2.396],[131,2.437],[133,2.517],[134,2.583],[135,2.661],
    [137,2.848],[138,2.938],[139,3.053],[139.5,3.089],[140,3.126],[140.3,PI],[141.5,PI]])
  const backPoint=121.4-16.6*m.cut
  const lower=h=>opening((h-backPoint)/(121.4-backPoint))[0]
  const taper=h=>ease(h,124.2,127.2)*(1-ease(h,139.5,141.5))
  // Roll the tape at a controlled breadth over the shoulder. Interpolating
  // just the angle here makes a kink as the trapezius narrows into the neck.
  const crest=section(141.5)[0]+.43
  function tape(h,front){
    const flat=front?neck:side
    if(h<=138){
      const t=Math.max(0,h-124.2)
      return flat(t<1?124.2+Math.sqrt(t)*(.63+.37*t**1.36):h)[0]
    }
    const rise=141.5-h
    const reach=crest+(front?-.121:.398+.022*rise)*rise
    const a=Math.asin(Math.min(1,reach/(section(h)[0]+.43)))
    const f=Math.min(1,(h-138)/1.5)
    return mix(flat(h)[0],front?a:PI-a,f*f*(3-2*f))
  }
  const armhole=h=>tape(h,true)+(m.strap-1)*.30*bell((h-136)/3.51)*taper(h)
  const outer=h=>tape(h,false)-(m.strap-1)*.42*bell((h-133)/5.51)*taper(h)
  const inner=h=>yoke(h)[0]+(m.strap-1)*.16*bell((h-131)/5.7)*ease(h,121.4,124.4)*(1-ease(h,137.3,140.3))
  function fabric(a,h,d=0){
    const x=sin(a),z=cos(a)
    const angle=Math.acos(z)
    const facing=bell((angle-1.614)/.463)
    h+=.328*bell((h-124.418)/1.724)*facing
    const shelf=123.234+.19*bell((angle-.126)/.238)-1.407*bell((angle-.714)/.382)
    // A turned edge has a lip and a hollow in one cross-section. Pinch
    // it locally at the dart or side seam and let it die into the bias.
    const fold=(center,width,amplitude)=>{
      const edge=(h-center)/width
      return Math.abs(edge)>3.6?0:amplitude*(bell(edge)-.76*bell((edge+.958)*1.42))
    }
    const apron=bell((angle-.676)/.511)
    const silk=bell((angle-1.45)/.556), ax=abs(x)
    const folds=apron*fold(shelf,.526,.082)
      +bell((angle-.984)/.228)*fold(119.961+.532*z,.46,.098)
      +silk*(fold(117.63+1.395*z-.61*ax,.596,.109)+fold(112.63-2.59*z+.73*ax,.51,.172)
      +fold(111.22-.679*z-1.04*ax,.475,.156)+fold(108.99+3.982*z+.66*ax,.844,.136))
      +bell((angle-.961)/.389)*fold(102.18-7.18*z+2.82*x,.74,.118)
      +silk*(fold(94.42+1.953*x-3.61*z,.718,.174)+fold(92.86-1.23*x-1.04*z,.63,.13))
    const drape=(.24*cos(10*a+.83*cos(h*.19))+.082*sin(19*a+.14*h))*bell((h-m.hem)/17)
    const clearance=.43+d+m.fold*(folds+drape)+.172*facing*bell((h-121.824)/6.32)
    let p
    if(h>136.8&&z>0){
      // Roll the neckline down in front. Keep the breadth measured on
      // the original yoke and settle the silk against the clavicles.
      const drop=(1.769+.71*x)*bell((angle-.083)/.834)
        *ease(z,0,.32)*ease(h,136.8,142.45)
      const raised=h-drop
      const ratio=(section(h)[0]+clearance)/(section(raised)[0]+clearance)
      p=body(Math.asin(Math.max(-1,Math.min(1,x*ratio))),raised,clearance)
    }else p=body(a,h,clearance)
    // The turned cloth stands up slightly at each shoulder. Keep the
    // binding around the full neckline, including the return to the back.
    const roll=(.452-.199*x)*bell((angle-1.363)/.507)*ease(h,139.92,141.54)
    p.y+=roll
    if(angle<1.01)p.z+=swell(angle,h)*.191*bell(angle/.306)
    return p
  }
  return {body,fabric,backPoint,lower,armhole,outer,inner}
}

export function makeDress({chain,bind,patch,stroke,ball,sides,seam,skin,lightLine,silk,piping},m,skull){
  const {body,fabric,backPoint,lower,armhole,outer,inner}=draft(m)
  const axial=chain('pelvis',[[85,117,'lumbar'],[99,129,'spine'],[109,130,'chest'],
    [140.45,145.2,'neck'],[146.2,153,'head']])
  // Continuous skin across the open back, upper chest and neck. Extend it
  // under each facing so even steep grazing rays see the edge of the silk.
  const tint=({x,y,z},a)=>{
    const angle=Math.acos(cos(a))
    const hollow=.381*bell((angle-1.54)/.461)*bell((y-130)/5.83)
      +.421/(1+exp((1.328-angle)*44))*bell((y-127.18)/3.72)*bell((angle-1.613)/.626)
    const rise=Math.max(0,Math.min(1,(abs(x)-5.74)/5.482))
    const sweep=y-(137.214+2.975*rise**2)
    const collarEdge=bell((y-136.91-2.944*rise**2)/.298)
    const clavicle=(.79/(1+exp(-sweep*5.18))*bell((sweep-.531)/1.828)
      +.65*collarEdge)*bell((z-4.28)/3.194)
    // Wrap cast colour under the chin and behind the ear. The lower
    // boundary rises along the sternomastoid and softens toward the nape.
    const hem=144.857+3.341*bell((angle-1.35)/.701)+.619*bell((angle-2.34)/.575)
    const nape=.868/(1+exp((hem-y)*2.43))
    const flank=.547*bell((angle-2.384-.025*(125-y))/.221)*bell((y-122.9)/6.127)
    return Math.min(1,hollow+clavicle+nape+flank)
  }
  const shoulders=shoulderChart({patch,skin,body,axial,tint,backPoint,bind,skull})
  // Thin washes beneath the bias pulls. These follow the pattern into
  // both poses, without geometry or an extra outline around a dark patch.
  function silkSurface(a,h,d=0){
    const p=fabric(a,h,d)
    const angle=Math.atan2(sin(a),cos(a))
    const flank=abs(angle)
    const neck=.36*bell((h-141.07+.391*bell(angle/.47)+.14*sin(a))/.76)
    const seam=.274*bell((h-122.26-.829*cos(4.98*a+.131))/1.16)*bell(angle/1.124)
    const dart=.363*bell((h-120.58)/1.96)*bell((flank-1.198)/.357)
    const draw=.341+.044*(h-107)+.032*sin(h*1.611)
    const pull=(.729*bell((angle-draw)/.104)+.481*bell((angle-draw-.21)/.196))*bell((h-111.91)/5.033)
    const ribs=.362*bell((angle+1.343)/.298)*bell((h-112.9-.813*sin(a*5))/3.087)
    const hip=.349*bell((angle+.996)/.591)*bell((h-99.1)/5.648)
    const side=.498*bell((angle-1.384)/.289)*bell((h-94.96-2.784*sin(3*a))/3.794)
    const yoke=.16*bell((flank-2.406)/.614)*bell((h-135.417)/5.192)
    p.underwash=Math.min(1,neck+seam+dart+pull+ribs+hip+side+yoke)
    return p
  }
  // The tube divides at the back point and again at each underarm.
  // Opposing edges use identical stations to weld around the shoulders.
  const panels=new Set(), half=44
  let silkBatch
  const panel=(nu,nv,fn,wrap=false)=>{
    silkBatch=patch(axial,silk,nu,nv,fn,wrap,p=>p.underwash)
    panels.add(silkBatch.counts.length-1)
  }
  panel(4*half,105,(u,v)=>silkSurface(2*PI*u,mix(m.hem,backPoint,v)),true)
  patch(axial,silk,104,3,(u,v)=>fabric(2*PI*u,m.hem,.08-.26*v*1.32),true)
  const collar=a=>142.49-.905*bell((Math.acos(cos(a))-PI)/1.176)
  const bottom=[backPoint,121.4,58]
  const band=[121.4,124.2,16]
  const upper=[124.2,140.3,84]
  const strap=[140.3,141.5,16]
  const height=([a,b],v)=>{
    if(a===124.2)v=v*v*(2-v)
    if(b===141.5)v=v*(2-v)
    return mix(a,b,v)
  }
  const carmine=paint('#c34e44',{region:'cloth',glaze:true,shadow:'#983f3d',spec:.12})
  const thread=ink('#100e17')
  const bright=ink('#a9b8cb')
  const inkAt=(fn,mat,a,b,n=24,r=.073)=>stroke(axial,mat,points(n,u=>fn(mix(a,b,u))),r)
  for(const s of sides){
    const side=(cut,innerEdge,outerEdge)=>{
      panel(half,cut[2],(u,v)=>{
        const h=height(cut,v)
        return silkSurface(s*mix(innerEdge(h),outerEdge(h),s>0?u:1-u),h)
      })
    }
    const front=()=>0
    const seamAt=h=>mix(PI/2,armhole(124.2),(h-backPoint)/(121.4-backPoint))
    const join=()=>armhole(124.2)
    side(bottom,front,seamAt)
    side(bottom,seamAt,lower)
    side(band,front,join)
    side(band,join,inner)
    for(const cut of [upper,strap]){
      side(cut,front,armhole)
      side(cut,outer,inner)
    }
    for(const far of [false,true]){
      const split=armhole(141.5)
      const angle=u=>s*mix(far?split:0,far?PI:split,s>0?u:1-u)
      panel(half,8,(u,v)=>{
        const a=angle(u)
        return silkSurface(a,mix(141.5,collar(a),v),.046*v)
      })
      panel(half,4,(u,v)=>{
        const a=angle(u)
        return silkSurface(a,collar(a)+.042*sin(PI*v),.046-.523*v)
      })
    }
    const edge=(fn,cut)=>{
      const [a,b,n]=cut
      const flip=(s<0)!==(fn===outer)
      panel(3,n,(u,v)=>{
        const y=height(cut,v)
        const inset=.52+.184*bell((fn(y)-1.614)/.463)*bell((y-121.824)/6.32)
        const t=flip?1-u:u
        return silkSurface(s*fn(y),y,-inset*t)
      })
      inkAt(h=>fabric(s*fn(h),h,.029),seam,a,b,Math.min(n,52),.081)
    }
    edge(lower,bottom)
    edge(inner,band)
    edge(inner,upper)
    for(const cut of [upper,strap]){
      edge(armhole,cut)
      edge(outer,cut)
    }
    // Turn a short calligraphic path through the same parametric domain as
    // the pattern, so creases, shadows and seams stay seated on the fabric.
    const pen=(coords,r=.061,mat=thread,d=.075)=>{
      const curve=profile(coords.map(([x,y],i)=>[i,x,y]))
      inkAt(t=>{const [a,h]=curve(t);return fabric(s*a,h,d)},mat,0,coords.length-1,4*coords.length,r*1.33)
    }
    const skinLine=(coords,r=.052,mat=lightLine)=>{
      const curve=profile(coords.map(([x,y],i)=>[i,x,y]))
      stroke(shoulders.skinBind,mat,points(4*coords.length,t=>{
        const [a,h]=curve(t*(coords.length-1))
        return body(s*a,h,.067)
      }),r*1.12)
    }
    const neckLine=(coords,r)=>{
      const curve=profile(coords.map(([a,t],i)=>[i,a,t]))
      const {surface,blend}=shoulders.neck
      const path=points(6*coords.length,u=>{
        const [a,t]=curve(u*(coords.length-1))
        return surface(s*a,t,.057)
      })
      stroke(bindStroke(path,blend),lightLine,path,r)
    }
    neckLine([[1.614,.837],[1.61,.659],[1.532,.424],[1.423,.24],[1.228,.071]],.061)
    neckLine([[2.35,.861],[2.41,.758],[2.497,.483],[2.522,.312]],.055)
    skinLine([[1.037,140.467],[.933,140.112],[.796,139.54],[.662,139.359],[.56,139.326]],.072)
    if(s<0){
      skinLine([[1.331,128.044],[1.338,127.621],[1.347,126.993],[1.361,126.156],[1.373,125.483]],.077)
      skinLine([[2.684,129.743],[2.691,128.896],[2.718,128.297],[2.791,127.446],[2.841,127.108]],.055)
    }else{
      skinLine([[2.813,132.416],[2.781,130.864],[2.731,129.366],[2.641,127.013],[2.586,125.56]],.072)
      skinLine([[2.991,131.667],[2.948,130.012]],.063)
      skinLine([[2.937,128.661],[2.922,128.531]],.049)
    }
    // A short lift along the side seam leads into the waist darts.
    pen([[1.51,121.9],[1.398,122.34],[1.213,122.16]],.063)
    pen([[1.53,118.61],[1.48,118.77],[1.4,118.48]],.062)
    pen([[1.53,93.36],[1.55,81.16],[1.54,66.14],[1.51,m.hem+.36]],.048)

    for(const [i,a] of [.21,.47,1.02,1.26,1.72,2.19,2.53,2.96].entries()){
      const h=m.hem
      pen([[a,h+.26],[a+.037,h+5.1],[a+.115,h+11.41],[a+.16,h+14.64+3*sin(3*i)]],.057,i%3?seam:piping)
    }
    inkAt(a=>fabric(s*a,m.hem,.08),thread,0,PI,56,.092)
    inkAt(a=>fabric(s*a,m.hem+.54,.055),seam,0,PI,56,.051)
  }
  // Ink in the long and short pulls of the cloth. The crossed grain and
  // uneven pen pressure follow the pattern around the body through a turn.
  const shading=ink('#27232d')
  const crease=(coords,r=.094,mat=thread,d=.083)=>{
    const curve=profile(coords.map(([a,h],i)=>[i,a,h]))
    inkAt(t=>{
      let [a,h]=curve(t)
      if(h>=124.2&&h<141.5)a=Math.sign(a)*Math.min(abs(a),armhole(h)-.012)
      return fabric(a,h,d)
    },mat,0,coords.length-1,5*coords.length,r)
  }
  // The broadest marks are strokes on the bias. Vary both the pressure
  // and the point of release along the path as in a loaded brush.
  const pressure=(keys,mat=thread)=>{
    const path=profile(keys.map(([a,h,r],i)=>[i,a,h,r]))
    patch(axial,mat,keys.length*5,3,(u,v)=>{
      const [a,h,r]=path(u*(keys.length-1))
      return fabric(a,h+(2*v-1)*r,.041)
    })
  }
  crease([[-1.236,125.389],[-1.161,125.405],[-1.104,125.348]],.082)
  crease([[-1.227,124.86],[-1.178,124.89],[-1.103,124.761]],.067)
  crease([[-1.24,124.22],[-1.073,123.97],[-.986,123.791]],.081)
  crease([[-1.325,123.44],[-1.138,123.16],[-.982,122.693],[-.749,122.237],[-.596,122.48],[-.377,122.937]],.098)
  pressure([[-1.265,123.365,.053],[-1.193,123.293,.218],[-1.091,123.178,.257],
    [-.994,123.003,.095],[-.872,122.834,.013]])
  pressure([[-1.162,122.546,.014],[-1.044,122.497,.129],[-.947,122.327,.022]])
  crease([[-1.123,122.47],[-1.016,122.42],[-.885,122.197]],.076)
  crease([[-1.072,121.92],[-.877,121.824],[-.743,121.503],[-.577,122.169],
    [-.381,122.965],[-.143,123.478],[.028,123.391],[.239,123.152]],.094)
  crease([[-1.067,121.03],[-.881,121.151],[-.72,121.54]],.082)
  crease([[-.934,119.81],[-.846,120.25],[-.767,120.66]],.078)
  crease([[-.792,120.48],[-.773,120.731]],.126)
  pressure([[-.661,122.507,.087],[-.572,122.884,.168],[-.462,123.02,.127],
    [-.33,123.294,.056],[-.291,123.381,.013]])
  crease([[-.486,123.522],[-.382,123.963],[-.294,124.562]],.091)
  crease([[-.334,124.104],[-.287,124.546]],.158)
  crease([[-.511,123.452],[-.342,123.768],[-.186,123.986],[.057,123.886]],.083)
  crease([[-.408,123.165],[-.226,123.531],[.013,123.403],[.214,123.227]],.092)
  crease([[-.364,122.27],[-.22,122.482],[-.021,122.477],[.139,122.42]],.084)
  pressure([[-.281,121.887,.026],[-.181,122.153,.128],[-.09,122.205,.207],
    [.026,121.97,.219],[.087,121.856,.162],[.118,121.975,.018]])
  crease([[-.373,121.189],[-.235,121.559],[-.128,121.502],[-.066,121.25]],.079)
  crease([[-.19,120.98],[-.134,120.808],[-.044,120.944]],.072)
  crease([[-.132,120.544],[-.059,120.381],[-.018,120.215]],.084)
  crease([[-.07,119.799],[-.011,119.761]],.115)
  crease([[.153,122.45],[.284,122.229],[.317,122.105]],.087)
  crease([[.34,122.121],[.427,121.98],[.536,121.734],[.62,121.496]],.091)
  pressure([[.479,121.026,.034],[.58,121.301,.128],[.693,121.44,.186],[.796,121.386,.016]])
  pressure([[.586,120.7,.021],[.687,120.746,.116],[.758,120.702,.022]])
  crease([[.433,120.741],[.506,121.13],[.642,121.19]],.103)
  crease([[.44,120.462],[.527,120.826],[.616,120.736]],.086)
  crease([[.574,120.243],[.667,120.491]],.118)
  crease([[-.812,122.549],[-.793,122.282],[-.752,122.237]],.056,ink('#59545e'))
  crease([[.158,122.28],[.17,122.207]],.061,ink('#57515d'))

  crease([[-1.604,113.941],[-1.521,115.134],[-1.206,116.157]],.133)
  crease([[-1.55,114.956],[-1.384,115.72],[-1.194,116.193]],.172,shading)
  crease([[-1.659,112.45],[-1.485,113.917],[-1.229,115.192]],.215)
  crease([[-1.561,112.06],[-1.38,112.99],[-1.075,113.68],[-.941,113.947]],.093)
  crease([[-1.614,111.816],[-1.343,111.78],[-1.031,111.51]],.093)
  crease([[-1.342,111.761],[-1.155,112.39],[-.975,112.639]],.076)
  crease([[-1.612,110.79],[-1.358,111.055],[-1.102,110.843],[-.972,111.102]],.083)
  crease([[-1.611,110.018],[-1.252,109.776],[-1.047,109.82]],.127)
  crease([[.091,107.394],[.117,106.436],[.141,105.196],[.162,103.936]],.062)
  crease([[.143,104.209],[.19,103.228],[.237,102.073]],.207)
  crease([[.846,115.648],[.614,113.722],[.523,111.756],[.417,109.845],[.345,107.41],[.303,106.237]],.157)
  crease([[.874,114.581],[.723,112.166],[.545,109.823],[.376,107.601],[.386,106.259]],.074)
  crease([[.759,114.54],[.66,112.055],[.48,109.817],[.339,106.391]],.393,shading)
  crease([[.588,108.842],[.519,106.936],[.429,104.715]],.071)
  crease([[-.242,98.951],[-.077,97.489],[.063,95.453]],.092)
  crease([[-.177,98.683],[-.046,97.37],[.056,96.274]],.084)
  crease([[1.079,94.175],[1.259,95.22],[1.407,96.478]],.104)
  crease([[1.212,92.116],[1.34,93.721],[1.45,95.228]],.165)
  // Deliberate breaks in the line along the spine and at the nape.
  const spine=profile([[117.55,2.893],[119.937,2.95],[122,3.018],[125.313,3.097],[128.81,3.047]])
  for(const [start,end] of [[117.573,118.862],[119.19,119.323],[119.699,128.609]]){
    inkAt(h=>body(spine(h)[0],h,.137),lightLine,start,end,22,.069)
  }
  // Keep the rust-red brush fleck flush with the garment through a turn.
  patch(axial,carmine,11,6,(u,v)=>{
    const a=-.688+.118*u
    const width=.986*(.038+Math.sin(PI*(u**.511))**.509)*(1-.504*u)
    return fabric(a+.013*(v-.5),129.623-.28*u+(v-.5)*width,.022)
  })
  // A rolled edge catches only fragments of the paper light. The lower
  // stitching is broken at the centre where the bias gathers into a fan.
  const sheen=ink('#938d98')
  const glimmer=ink('#605e6c')
  inkAt(a=>fabric(a,collar(a),.063),thread,-1.436,.57,43,.093)
  inkAt(a=>fabric(a,collar(a),.051),thread,.462,1.713,23,.089)
  inkAt(a=>fabric(a,collar(a),.084),sheen,1.196,1.45,11,.076)
  inkAt(a=>fabric(a,collar(a)-.111,.089),glimmer,-1.173,-.827,11,.059)
  crease([[-.592,139.927],[-.473,140.063],[-.32,140.275],[-.237,140.154],[-.109,139.65]],.134)
  crease([[-.083,139.768],[-.024,139.421],[.023,139.383],[.197,139.328],[.221,139.648]],.083)
  crease([[-.039,140.151],[.001,140.242],[.067,140.114]],.101)
  crease([[-.082,139.176],[-.059,138.93]],.069)
  crease([[-.018,138.952],[.011,139.003],[.126,138.766]],.138)
  crease([[-.031,138.509],[.023,138.576],[.092,138.646]],.113)
  crease([[.153,140.223],[.231,140.561],[.324,140.584],[.488,140.249],[.536,140.201]],.121)
  crease([[.483,140.684],[.513,140.361],[.526,140.207]],.076,sheen,.094)
  crease([[-.524,140.053],[-.506,139.761],[-.49,139.307]],.085,glimmer,.081)
  for(const h of [139.704,140.673]){
    const c=fabric(PI,h,.12)
    ball(axial,piping,c.x,c.y,c.z,.27,.51,.227)
    stroke(axial,bright,[[.05,h+.351,c.z-.168],[.092,h+.229,c.z-.239],[.04,h-.223,c.z-.234]],.106)
    stroke(axial,seam,[[-.27,h+.34,c.z-.08],[-.36,h,c.z],[-.21,h-.49,c.z-.13]],.064)
  }
  inkAt(h=>fabric(PI,h,.07),seam,m.hem,backPoint,58,.058)
  stitch(silkBatch,panels)
  return shoulders
}
