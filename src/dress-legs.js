import { Vector3 } from 'three'
import { ink, paint } from './paint.js'

const {sin,cos,PI,abs,exp} = Math
const tau = 2 * PI
const bump = t => exp(-t*t)
const round = (x,n) => Math.sign(x)*abs(x)**n
function ease(t) {
  t=Math.max(0,Math.min(1,t))
  return t*t*(3-2*t)
}

// A cut through an anatomical profile. Flatten the tangent at extrema so
// a tight curve at the ankle or the toe never overshoots its contour.
function section(profile, at) {
  let i=1
  while (i<profile.length-1 && at>profile[i][0]) i++
  const a=profile[i-1], b=profile[i], lo=profile[i-2]||a, hi=profile[i+1]||b
  const span=b[0]-a[0]
  const t=Math.max(0,Math.min(1,(at-a[0])/span))
  return a.slice(1).map((value,k)=>{
    const j=k+1, d=b[j]-value
    const m=d*(value-lo[j])>0 ? (b[j]-lo[j])*span/(b[0]-lo[0]) : 0
    const n=d*(hi[j]-b[j])>0 ? (hi[j]-value)*span/(hi[0]-a[0]) : 0
    return value+t*(m+t*(3*d-2*m-n+t*(m+n-2*d)))
  })
}

export function dressLeg({s,gradient,bind,loft,patch,stroke,skin,lightLine,seam,chalk,calf=1}) {
  const origin=s*7.2
  const point=(x,y,z)=>new Vector3(origin+s*x,y,z)
  const leg=gradient([[10.8,'foot'+s],[16,'knee'+s],[41,'knee'+s],[51,'hip'+s]])
  const foot=bind('foot'+s), toeIndex=bind('toe'+s)()[0], footIndex=foot()[0]
  const shoe=p=>[footIndex,toeIndex,ease((p.z-8.4)/4.6)]
  // Height, half-width, front and back depths, lateral offset. Continue the
  // instep all the way into the leather under the vamp in a single surface.
  const shin=[
    [1.28,0,10.2,10.2,0],[1.68,2.45,13,8.88,.15],[2.4,3.38,13.1,7.9,.21],
    [3,3.35,12.8,6.91,.19],[3.7,3.13,11.35,5.63,.13],[4.5,2.96,9.64,4.06,.1],
    [5.6,2.79,8.02,2,.04],[6.8,2.68,6.82,-.74,.02],[7.9,2.63,5.57,-2.74,0],
    [8.77,2.55,4.47,-3.19,0],[10.09,2.32,3.4,-3.08,0],[11.9,2.17,2.91,-2.59,0],
    [14.25,2.04,2.63,-2.49,.05],[17.6,2.32,2.59,-3.09,.14],
    [21,2.79,2.73,-3.87,.22],[26,3.63,2.96,-5.34,.27],
    [31.4,4.37,3.25,-6.02,.19],[34.1,4.42,3.49,-5.72,.12],
    [38,4.01,3.69,-4.72,.07],[41.6,3.57,3.78,-3.39,0],
    [43.8,3.63,4.12,-3.11,-.15],[46.2,4.04,4.79,-3.08,-.14],
    [47.8,4.12,4.71,-3.22,0],[50,4.24,4.61,-3.81,0],[54,4.77,5.13,-4.95,-.04],
    [61.5,5.8,6.16,-6.37,-.15],[65,5.96,6.41,-6.56,-.2],[66,0,0,0,-.2]
  ]
  function surface(a,y,off=0) {
    const [w,front,back,x]=section(shin,y)
    const c=cos(a), h=sin(a)
    // High medial ankle, low lateral ankle. Break the symmetry of the two
    // calf bellies and give the shin a ridge and a shallow kneecap.
    const ankle=.38*bump((y-11.93+.46*h)/.87)*h**6
    const muscle=.33*bump((y-32.8-2.68*h)/4.35)*Math.max(0,-c)
    const crest=.18*bump((y-31)/9)*bump((h+.22)*4)
    const knee=.47*bump((y-46.2)/2.22)*bump(h*1.96)
    const tendon=.28*bump((y-16)/4.85)*bump(h*3.66)
    const depth=(c>0?knee+crest:muscle+tendon)
    // Fade both radii back to the rig at the shoe opening and the knee.
    const size=1+(calf-1)*ease((y-9.8)/11)*ease((45-y)/8.6)
    return point(x+((w+ankle)*size+off)*h,y,(front+back)/2+(((front-back)/2+depth)*size+off)*c)
  }
  // Leave the ankle free to bend while the forefoot follows the shoe.
  const limb=p=>p.y<10.8 ? shoe(p) : leg(p)
  patch(limb,skin,36,114,(u,v)=>surface(tau*u,1.28+64.72*v))
  function pencil(coords,r=.044,m=lightLine) {
    stroke(leg,m,coords.map(([a,y])=>surface(a,y,.058)),r)
  }
  pencil([[-.42,47.48],[-.29,47.78],[-.08,47.91],[.1,47.87]])
  pencil([[.61,45.1],[.48,44.36],[.14,43.69]])
  pencil([[.44,44.19],[.24,43.91]],.032)
  pencil([[2.67,45.88],[2.91,45],[3.48,44.62],[3.68,44.23]],.052)
  pencil([[3.64,45.97],[3.41,45.04]])
  pencil([[1.15,11.83],[1.08,11.33],[1.18,10.91],[1.39,10.69]])
  pencil([[-1.04,12.79],[-1.08,12.28],[-1.27,11.91]],.039)
  pencil([[-.26,46.62],[-.19,47],[-.16,47.11]],.091,chalk)

  const leather=paint('#24242e',{region:'cloth',shadow:'#10111a',highlight:'#8993aa',spec:.57})
  const sole=paint('#3c222b',{region:'cloth',shadow:'#201a22',highlight:'#84545c',spec:.14})
  const black=paint('#191820',{region:'cloth',shadow:'#0e1015',highlight:'#535362',spec:.29})
  const gleam=ink('#9397ac')

  // Last in longitudinal sections. The vamp rises over the toes, the
  // inside waist arches higher than the outside edge and the almond toe
  // turns just slightly toward the big toe.
  // z, sole, half-width, top of upper, lateral offset
  const last=[
    [-4.38,7.21,0,7.21,0],[-4.21,6.62,.93,8.67,0],[-3.8,6.06,1.87,9.51,0],
    [-3.32,5.74,2.37,9.69,0],[-2.4,5.6,2.81,9.64,0],[-1.36,5.58,3.04,9.24,0],
    [.3,5.4,3.17,8.26,.05],[1.94,4.99,3.05,7.43,.1],[3.94,4.05,2.98,6.44,.18],
    [6.02,2.77,3.14,5.18,.23],[8.18,1.33,3.62,4.31,.3],
    [9.47,.56,3.92,4.13,.34],[10.73,.12,4.08,4.14,.27],
    [12.61,0,4.13,4.33,.09],[14.21,0,3.97,4.14,-.1],[15.96,.06,3.31,3.61,-.34],
    [17.8,.12,2.19,2.85,-.72],[19.09,.22,1.07,2.14,-.98],[19.76,.33,.49,1.46,-1.11],
    [20.04,.53,0,.53,-1.15]
  ]
  function lastPoint(a,z,d=0) {
    const [low,w,hi,x]=section(last,z)
    const h=round(sin(a),.81), c=round(cos(a),.67)
    const arch=.48*bump((z-5.36)/3.95)*Math.max(-h,0)
    const y=low+(hi-low)*(.5+c*.5)+arch+d*c
    return point(x+h*(w+d),y,z)
  }
  const depth=t=>-4.38+24.42*t
  const edgeAngle=2.26
  patch(shoe,leather,36,76,(u,v)=>lastPoint((2*u-1)*edgeAngle,depth(v)))
  // The upper ends at the edge of the welt. Both surfaces share the
  // same outline and station spacing so they meet even in a low shot.
  function edge(z,side,v){
    const [low,w,,x]=section(last,z)
    const raised=.32*bump((z-5.36)/3.95)*Math.max(-side,0)*Math.min(1,w)
    const base=point(x+side*w*.768,low+raised,z)
    return v ? base.lerp(lastPoint(side*edgeAngle,z),v) : base
  }
  const strip=(n,fn)=>Array.from({length:n},(_,k)=>fn(k/(n-1)))
  patch(shoe,sole,12,76,(u,v)=>edge(depth(v),u*2-1,0))

  // Find the actual seam where the instep emerges from the leather.
  // Use the local skin section as an implicit ellipse at each sample.
  function outside(p) {
    const [w,f,b,x]=section(shin,p.y)
    return ((s*(p.x-origin)-x)/w)**2+((2*p.z-f-b)/(f-b))**2-1
  }
  function crossing(a,b,at) {
    for(let i=0;i<13;i++){
      const t=(a+b)/2
      if(outside(at(t))>0)b=t
      else a=t
    }
    return (a+b)/2
  }
  const heelEdge=crossing(0,-4.38,z=>lastPoint(0,z))
  const toeEdge=crossing(0,14,z=>lastPoint(0,z))
  for(const side of [-1,1]){
    patch(shoe,black,3,76,(u,v)=>edge(depth(v),side,u))
    stroke(shoe,seam,strip(30,t=>edge(depth(t),side,.95)),.063,.2)
    stroke(shoe,seam,strip(27,t=>{
      const z=heelEdge+(toeEdge-heelEdge)*(.5-.5*cos(t*PI))
      const a=crossing(0,side*PI/2,v=>lastPoint(v,z))
      return lastPoint(a,z,.019)
    }),.049,.37)
  }
  function shine(m,pts,r) {
    stroke(shoe,m,pts.map(([a,z])=>lastPoint(a,z,.068)),r)
  }
  shine(gleam,[[.56,13.11],[.48,13.86],[.36,14.37],[.38,14.86]],.119)
  shine(chalk,[[.53,13.6],[.46,13.92]],.067)
  shine(gleam,[[.66,14.17],[.57,14.61],[.56,15.36]],.06)
  shine(gleam,[[1.02,-.79],[1.18,-1.48],[1.21,-2.62]],.074)
  // Flared counter flowing into a narrow heel stem and rubber heel tip.
  loft(foot,black,origin,0,[
    [.05,.55,.54,0,-1.69],[.45,.55,.57,0,-1.69],[1.78,.56,.64,0,-1.61],
    [3,.68,.86,0,-1.53],[4.12,1.07,1.39,0,-1.36],[4.81,1.58,2.03,0,-1.14],
    [5.58,2.23,2.71,0,-.85],[6.06,2.34,2.86,0,-.74],[6.37,0,0,0,-.74]
  ],26)
  loft(foot,sole,origin,-1.69,[[0,0,0],[0,.57,.56],[.31,.58,.58],[.32,0,0]],22)
  stroke(foot,gleam,[point(.54,1.16,-1.93),point(.65,2.89,-1.97),point(1.09,4.33,-2.05)],.052)
}
