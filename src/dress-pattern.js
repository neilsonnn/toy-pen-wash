import { point as V,profile } from './humanoid.js'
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
  const section=profile([
    // Height, half breadth, anterior and posterior depth, sagittal offset
    [42,hip+1.26,10.5,9.92,0],[57,hip+.51,10.24,9.72,0],
    [70,hip-.31,9.31,9.47,.08],[82,hip-.16,8.49,seat-.9,.02],
    [89,hip,8.32,seat,0],[94,hip-.46,8.55,seat-.26,0],
    [101,mix(waist,hip,.51),8.3,9.29,.29],[107,waist+.52,depth+.56,7.85,.23],
    [111.1,waist,depth,7.32,0],[115,waist+.28,depth-.04,7.21,0],
    [120,rib,7.71,7.64,-.11],[122.36,rib+.67,11.09,7.97,.22],
    [125.05,rib+2.06,11.99,8.07,.48],[126.98,rib+1.69,11.48,8.05,.59],
    [130,rib+.57,9.49,8.01,.23],[133,rib+.4,8.06,7.81,0],
    [136,shoulder-.12,6.87,7.09,-.05],[138.3,shoulder+.20,5.87,6.13,0],
    [139.8,shoulder-.44,5.01,5.84,0],[140.6,shoulder-1.52,4.71,5.35,.12],
    [141.14,shoulder-4.34,4.48,4.66,.16],[141.77,5.51,4.23,4.54,.03],
    [143.29,4.19,4.04,4.32,-.11],[146.9,3.8,3.98,4.42,-.31],
    [149.4,4.06,4.41,4.62,-.2],[151.9,4.41,4.38,4.44,0],
    [153.5,3.31,3.17,3.97,0]
  ])
  function body(a,h,clearance=0){
    const [width,f,b,shift]=section(h)
    const x=sin(a),z=cos(a)
    const axilla=2.44*bell((h-129.85)/2.59)*x**6
    const lateral=(width+clearance+axilla)*x
    let depth=shift+((z>0?f:b)+clearance)*z
    if(z>0){
      // Rounded side plane, a quiet centre, and a shallow collarbone.
      depth+=bell((h-124.67)/5.37)*z*(12.5*x*x*z*z-.19*bell(x/.18))
      depth-=.24*bell((h-139+1.4*abs(x))/.78)*z
    }else{
      const spine=.397*bell(lateral/1.43)*bell((h-125)/17)
      const scapula=.49*bell((abs(lateral)-6.2)/3.32)*bell((h-132.1)/6.15)
      // The posterior deltoid spans the gap between scapula and humerus.
      const shoulderCap=3.32*bell((abs(lateral)-.857*shoulder)/3.37)*bell((h-137.98)/3.53)
      depth+=(spine-scapula)*z*z+shoulderCap*z
    }
    return V(lateral,h,depth)
  }
  // A flat pattern described by its two darts and the opening in the back.
  // Four boundary curves meet at the underarm and at the collar.
  const neck=profile([[124.2,1.52],[124.65,1.3],[125.7,1.25],[127.4,1.12],[131,.952],[134,.722],
    [137.4,.513],[139,.5],[140.41,.56],[141,.84],[141.5,1.49]])
  const side=profile([[124.2,1.52],[124.65,1.73],[126,1.91],[131,2.162],[135,2.315],
    [137.9,2.449],[139.5,2.51],[141,2.23],[141.5,1.49]])
  const opening=profile([[0,PI],[.11,2.94],[.41,2.51],[.72,2.19],[1,2.049]])
  const yoke=profile([[121.4,2.049],[124,2.24],[127,2.34],[131,2.401],[135,2.646],[138,2.989],[140.3,PI],[141.5,PI]])
  const backPoint=121.4-16.6*m.cut
  const lower=h=>opening((h-backPoint)/(121.4-backPoint))[0]
  const taper=h=>Math.max(0,Math.min(1,(h-124.2)/3,(141.5-h)/2))
  const armhole=h=>neck(h)[0]+(m.strap-1)*.30*bell((h-136)/3.51)*taper(h)
  const outer=h=>side(h)[0]-(m.strap-1)*.42*bell((h-133)/5.51)*taper(h)
  const inner=h=>yoke(h)[0]+(m.strap-1)*.16*bell((h-131)/5.7)*Math.max(0,Math.min(1,(h-121.4)/3,(140.3-h)/3))
  function fabric(a,h,d=0){
    const x=sin(a),z=cos(a)
    const under=bell((h-121.36-.68*sin(a*4.)) / 2.52)
    const pull=bell((h-111.6-2.8*sin(a*2))/5.04)
    const dart=bell((h-94.4-3.99*x)/4.85)
    const folds=under*(.12*sin(3.28*h-2*cos(a*5))+.045*cos(7.61*h))*Math.max(0,z)
      +pull*(.19*sin(2.97*h+3.3*x+2.4*z)+.048*cos(5.1*h))*x**4
      +dart*.135*sin(2.22*h+6.3*x+4*z)*x**2
    const drape=(.24*cos(10*a+.83*cos(h*.19))+.082*sin(19*a+.14*h))*bell((h-m.hem)/17)
    return body(a,h,.43+d+m.fold*(folds+drape))
  }
  return {body,fabric,backPoint,lower,armhole,outer,inner}
}

export function makeDress({chain,patch,stroke,ball,sides,seam,skin,blush,lightLine,silk,piping,chalk},m){
  const {body,fabric,backPoint,lower,armhole,outer,inner}=draft(m)
  const axial=chain('pelvis',[[85,117,'lumbar'],[99,131,'spine'],[109,133,'chest'],
    [140.45,145.2,'neck'],[146.2,153,'head']])
  const ring=(material,n,start,end,fn,tint)=>patch(axial,material,104,n,(u,v)=>fn(2*PI*u,mix(start,end,v)),true,tint)
  // Continuous skin across the open back, upper chest and neck. Extend it
  // under each facing so even steep grazing rays see the edge of the silk.
  ring(skin,157,backPoint-2,153.5,body,({x,y,z},u)=>{
    const angle=PI*(1-abs(2*u-1))
    const hollow=.79*bell((angle-1.54)/.413)*bell((y-130)/5.83)
    const clavicle=.33*bell((y-139.1+abs(x)*.15)/.81)*bell((z-4.6)/2.4)
    // Wrap cast colour under the chin and behind the ear. The lower
    // boundary rises along the sternomastoid and softens toward the nape.
    const hem=145.02+2.29*bell((angle-1.86)/.721)-.43*sin(angle*3)
    const nape=.73/(1+exp((hem-y)*1.94))
    const flank=.7*bell((angle-2.23)/.307)*bell((y-120.7)/9.2)
    return Math.min(1,hollow+clavicle+nape+flank)
  })
  ring(silk,105,m.hem,backPoint,fabric)
  ring(silk,3,m.hem,m.hem+.26,(a,h)=>fabric(a,m.hem,.08-(h-m.hem)*1.32))
  ring(silk,8,141.5,142.53,(a,h)=>fabric(a,h,.037))
  const carmine=paint('#c34e44',{region:'cloth',glaze:true,shadow:'#983f3d',spec:.12})
  const thread=ink('#100e17'), threadLight=ink('#514a58')
  const bright=ink('#9cabc1')
  const inkAt=(fn,mat,a,b,n=24,r=.073)=>stroke(axial,mat,points(n,u=>fn(mix(a,b,u))),r)
  const edge=(s,fn,a,b)=>{
    patch(axial,silk,3,56,(u,v)=>{
      const y=mix(a,b,v)
      return fabric(s*fn(y),y,-.52*u)
    })
    inkAt(h=>fabric(s*fn(h),h,.029),seam,a,b,52,.081)
  }
  for(const s of sides){
    function panel(min,max,a,b,nu,nv){
      patch(axial,silk,nu,nv,(u,v)=>{
        const y=mix(a,b,v)
        return fabric(s*mix(min(y),max(y),u),y)
      })
    }
    panel(()=>0,lower,backPoint,121.4,64,58)
    panel(()=>0,inner,121.4,124.2,51,16)
    panel(()=>0,armhole,124.2,141.5,42,91)
    panel(outer,inner,124.2,141.5,32,91)
    edge(s,lower,backPoint,121.4)
    edge(s,armhole,124.2,141.5)
    edge(s,outer,124.2,141.5)
    edge(s,inner,121.4,140.3)
    // Turn a short calligraphic path through the same parametric domain as
    // the pattern, so creases, shadows and seams stay seated on the fabric.
    const path=(map,mat,coords,r,d)=>{
      const curve=profile(coords.map(([x,y],i)=>{
        const gather=map===fabric?1.44*bell((y-121.4)/2.56):0
        return [i,x,y+gather]
      }))
      inkAt(t=>{const [a,h]=curve(t);return map(s*a,h,d)},mat,0,coords.length-1,4*coords.length,r)
    }
    const pen=(coords,r=.061,mat=thread,d=.075)=>path(fabric,mat,coords,r*1.33,d)
    const skinLine=(coords,r=.052,mat=lightLine)=>path(body,mat,coords,r*1.12,.064)
    skinLine([[1.58,146.35],[1.56,145.23],[1.48,143.79],[1.29,142.82]],.061)
    skinLine([[1.33,140.57],[1.15,140.39],[.93,140.34],[.752,140.16]])
    skinLine([[1.5,131.78],[1.4,132.31],[1.27,132.6],[1.206,132.35],[1.158,131.89],[1.126,131.04]],.081)
    skinLine([[2.808,133.32],[2.812,131.42],[2.756,129.11],[2.705,126.17]],.068)

    skinLine([[3.01,131.64],[2.98,130.02]],.052)
    skinLine([[1.18,128.03],[1.126,126.98],[1.2,125.8]],.072)
    skinLine([[2.32,147.22],[2.36,146.17],[2.37,145.14],[2.45,144.15]],.057)
    skinLine([[2.687,125.82],[2.673,125.47],[2.669,125.34]],.046)
    // Folds pull in towards the side seam beneath the ribs. Short pen
    // lifts between paths let the eye continue each fold.
    pen([[.03,122.01],[.24,121.51],[.49,121.55],[.84,122.11],[1.03,122.01]],.081)
    pen([[.13,121.83],[.35,121.65],[.59,121.84]],.055)
    pen([[.53,121.08],[.73,121.31],[.91,121.64],[1.14,121.58]],.098)
    pen([[.04,121.63],[.21,121.06],[.44,120.93]],.051)
    pen([[.18,120.49],[.31,120.32],[.4,120.07]],.047)
    pen([[.34,119.57],[.39,119.5],[.43,119.35]],.074)
    pen([[.08,121.87],[.172,122.01],[.49,122.28],[.78,122.32]],.067)
    pen([[.31,121.41],[.514,121.58],[.73,121.71],[1.05,121.68]],.054)
    pen([[.28,120.76],[.47,120.88],[.68,120.68]],.08)
    pen([[.33,120.27],[.41,120.04],[.52,119.96]],.062)
    pen([[.49,118.91],[.53,118.83],[.56,118.69]],.046)
    pen([[1.57,119.84],[1.44,120.4],[1.14,120.77],[.95,120.66]],.086)
    pen([[1.54,115.3],[1.29,114.86],[1.03,113.83]],.087)
    pen([[1.59,114.75],[1.34,114.27],[1.24,113.8]],.17)
    pen([[1.55,113.16],[1.23,113.62],[.98,113.14],[.78,112.94]],.054)
    pen([[1.54,112.79],[1.29,112.38],[1.2,112.24]],.11)
    pen([[1.72,110.96],[1.27,111.83],[.84,111.96]],.086)
    pen([[1.66,108.11],[1.49,109.07],[1.23,109.52]],.074)
    pen([[1.42,115.3],[1.32,114.61],[.927,113.87]],.071)
    pen([[1.5,116.35],[1.14,115.58],[.953,114.71]],.052)
    pen([[1.59,102.65],[1.32,102.2],[1.03,100.3],[.84,98.74]],.076)
    pen([[1.61,101.72],[1.22,100.09],[1.06,98.94]],.128)
    pen([[1.07,106.1],[.94,104.75],[.89,103.83],[.81,102.33]],.109)
    pen([[.98,104.61],[.904,103.36],[.78,102.02]],.076)
    pen([[1.42,107.84],[1.25,105.96],[1.14,104.31],[1.117,102.23]],.064,threadLight)
    pen([[.58,104.5],[.52,103.16],[.51,102.45],[.485,100.79]],.126)
    pen([[.56,102.21],[.485,100.91],[.47,99.79]],.061)
    pen([[1.43,102.34],[1.21,101.31],[1.14,100.31]],.064)
    pen([[1.63,96.42],[1.31,95.57],[.97,94.69],[.57,93.5]],.066)
    pen([[1.53,95.71],[1.22,94.62],[.98,94.12]],.107)
    pen([[1.63,95.07],[1.48,93.9],[1.01,93.37]],.073)
    pen([[1.45,92.48],[1.19,91.95],[1.06,91.63]],.052,threadLight)
    pen([[1.53,93.36],[1.55,81.16],[1.54,66.14],[1.51,m.hem+.36]],.048)
    pen([[.07,141.71],[.31,141.53],[.94,141.52],[1.42,141.59]],.062)
    for(const [i,a] of [.21,.47,1.02,1.26,1.72,2.19,2.53,2.96].entries()){
      const h=m.hem
      pen([[a,h+.26],[a+.037,h+5.1],[a+.115,h+11.41],[a+.16,h+14.64+3*sin(3*i)]],.057,i%3?seam:piping)
    }
    inkAt(a=>fabric(s*a,m.hem,.08),thread,0,PI,56,.092)
    inkAt(a=>fabric(s*a,m.hem+.54,.055),seam,0,PI,56,.051)
  }
  // Deliberate breaks in the line along the spine and at the nape.
  for(const [start,end] of [[118.5,119.4],[120,125.8],[128.47,129.73]]){
    inkAt(h=>body(PI+.029*sin(h*.92),h,.068),lightLine,start,end,16,.05)
  }
  inkAt(t=>fabric(-.76+.09*t,129.93-.29*t,.082),carmine,0,1,6,.305)
  inkAt(t=>fabric(-.768+.063*t,129.92-.27*t,.16),blush,0,1,5,.092)
  for(const h of [141.03,141.26,141.5]){
    inkAt(a=>fabric(a,h-.27*sin(a*7.),.085),thread,-.55,.32,15,.092)
  }
  for(const h of [141.98,142.33])inkAt(a=>fabric(a,h,.1),thread,-1.2,1.19,23,.067)
  for(const h of [139.66,141.03]){
    const c=fabric(PI,h,.12)
    ball(axial,piping,c.x,c.y,c.z,.33,.703,.21)
    stroke(axial,bright,[[.05,h+.42,c.z-.17],[.092,h+.27,c.z-.22],[.04,h-.21,c.z-.22]],.063)
    stroke(axial,seam,[[-.27,h+.34,c.z-.08],[-.36,h,c.z],[-.21,h-.49,c.z-.13]],.064)
  }
  inkAt(h=>fabric(PI,h,.07),seam,m.hem,backPoint,58,.058)
}
