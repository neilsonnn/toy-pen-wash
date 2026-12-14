import * as T from 'three'
import {paint,ink} from './paint.js'

const {PI,cos,sin,abs,max,sqrt}=Math, tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t
const clip=x=>Math.min(1,max(0,x))
const smooth=x=>clip(x)**2*(3-2*clip(x))
const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const V=(...a)=>new T.Vector3(...a)
const sepia=ink('#181927'), smoke=ink('#43475f')
const polished=ink('#9099ac'), silver=ink('#97a5bc')
const grey=paint('#5f637b',{region:'hair',shadow:'#41455a',spec:.045,seamInk:.08})
const jet=paint('#222332',{region:'hair',shadow:'#151625',spec:.047,seamInk:.18})

// Each lock is a solid, flattened section swept around a bent spine.
// The cross-section rotates with the flow. Ink and light follow that
// section so a thin glint can disappear behind the mass as it turns.
function lock({grid,line},material,rows,normal,edge=0,spark=0){
  const curve=new T.CatmullRomCurve3(rows.map(p=>V(...p)),false,'catmullrom',.46)
  const count=(rows.length-1)*5
  const N=V(...normal).normalize()
  const rings=sample(count,t=>{
    const tangent=curve.getTangent(t)
    const wide=N.clone().cross(tangent).normalize()
    const depth=tangent.clone().cross(wide)
    const q=t*(rows.length-1),i=Math.min(rows.length-2,Math.floor(q))
    const radius=k=>mix(rows[i][k],rows[i+1][k],q-i)
    return [curve.getPoint(t),wide.multiplyScalar(radius(3)),depth.multiplyScalar(radius(4))]
  })
  const arc=(j,a,offset=1)=>{
    const [p,x,z]=rings[j]
    return p.clone().addScaledVector(x,sin(a)*offset).addScaledVector(z,cos(a)*offset).toArray()
  }
  grid(material,12,count,(u,t,i,j)=>arc(j,u*tau),true)
  if(edge)line(rings.slice(6).map((_,j)=>arc(j+6,edge,1.057)),.078,sepia)
  if(spark){
    const j=Math.floor(count*.44)
    line([arc(j-1,.17,1.075),arc(j,.05,1.08),arc(j+1,-.03,1.073),arc(j+2,-.05,1.065)],.112,spark)
    line([arc(j-1,.51,1.065),arc(j,.37,1.073),arc(j+1,.34,1.065)],.056,spark)
  }
}

// A continuous volume carries the shape at a distance. Only the clumps
// that break a contour or catch light need their own section.
export function hairMass(r,style,hair){
  const {grid,line,ball}=r
  const bun=style==='bob',cap=style==='cap',host=style==='host'
  const yTop=cap?10.94:bun?12.63:11.65
  const low=a=>{
    const f=cos(a),back=1-smooth((f+.85)/1.49)
    const overEar=smooth((.41-abs(f))/.27)
    return mix(bun?5.45:4.12,bun?-8.35:-6.62,back)+overEar*1.12+.19*sin(7*a)+.27*cos(4*a)
  }
  const mass=(a,t,d=0)=>{
    const foot=low(a)
    const latitude=mix(Math.asin(foot/yTop),PI/2,t)
    const y=sin(latitude)*yTop
    const fullness=cap?.41:bun?1.38:1.04
    const comb=sin(a*9+t*1.5)*.079+.104*cos(5*a+.42)
    const s=max(0,cos(latitude))**(bun?.74:.88)
    const w=(8.12+fullness+comb+d)*s,depth=(9.27+fullness+.73*comb+d)*s
    return [w*sin(a),y,-.51+depth*cos(a)]
  }
  grid(hair,84,25,(u,t)=>mass(tau*u,t),true)
  grid(hair,84,3,(u,v)=>mass(tau*u,0,-2.8*v),true)
  if(cap){
    // Cropped sideburn, a folded lock behind each ear and a soft nape.
    for(const s of [-1,1]){
      const path=rows=>rows.map(([x,...tail])=>[s*x,...tail])
      lock(r,hair,path([[5.3,4,2.7,0,0],[7.11,1.1,3.6,1.81,.83],[7.43,-.52,3.46,1.33,.78],[7.63,-2.5,2.67,.87,.55],[7.52,-3.51,2.1,0,0]]),[s,0,.44],.96,smoke)
      lock(r,hair,path([[6,3,-4,0,0],[7.81,0,-4.22,1.47,.78],[7.37,-3.28,-4.92,1.83,.73],[5.95,-5.41,-5.75,1.23,.61],[5.88,-6.32,-5.98,0,0]]),[s,0,-.68],-.78)
      for(const f of [.89,1.06,1.31]){
        line(sample(10,t=>mass(s*(PI-f+.28*t),.316*(1-t),.12)),.076,sepia)
      }
    }
    for(const s of [-1,1]){
      line([[s*6.72,-2.86,-5.5],[s*7.03,-4.38,-5.34],[s*6.96,-5.6,-4.92],[s*6.57,-6.81,-4.47]],.081,sepia)
      line([[s*7.49,.23,3.31],[s*7.64,-.61,3.98],[s*7.21,-2.02,4.4],[s*7.59,-3.38,4.5]],.086,sepia)
    }
    return
  }

  if(bun){
    // Gather the back upward into a knot. The neck stays clear and the
    // short front sections fall in two unequal fans, away from the eyes.
    const knot=(a,t,d=0)=>{
      const v=(t-.5)*PI
      const rope=cos(v)*(.31*cos(7*a+v*2)+.25*sin(3*a+v))
      return [-.81+(5.93+d+rope)*cos(v)*sin(a)+sin(v)*.83,
        8.44+sin(v)*5.64+.53*sin(a)*cos(v),-8.04+(5.12+d+rope)*cos(v)*cos(a)]
    }
    grid(jet,56,23,(u,t)=>knot(u*tau,t),true)
    for(let i=0;i<9;i++){
      const a=i*tau/9
      line(sample(13,t=>knot(a-.82*t,.21+t*.64,.096)),.088,i===4?smoke:sepia)
      if(i===2||i===5||i===6)line(sample(6,t=>knot(a+.1-.81*t*.17,.68+t*.175,.114)),.112,polished)
    }
    for(const s of [-1,1]){
      const path=rows=>rows.map(([x,...tail])=>[s*x,...tail])
      for(let k=0;k<4;k++){
        line(sample(16,u=>mass(s*(1.63+k*.31+.32*u),.085+u*.67,.067)),k%2?.078:.108,k===1?smoke:sepia)
      }
      lock(r,hair,path([[1.14,11.7,2.09,0,0],[3.94,9.3,6.45,3.53,1.53],[6.33,5.95,7.42,2.95,1.25],[7.35,2.24,5.28,1.38,1.11],[7.66,-2,4.1,0,0]]),[s*.69,0,.76],1.22,polished)
      lock(r,hair,path([[5,9,2.3,0,0],[7.68,6.12,4.6,1.94,1.23],[8.22,2.76,4.32,1.77,1.15],[7.94,-1.32,3.68,1.11,.65],[7.01,-4.28,4.53,.59,.39],[7.38,-5.69,4.64,0,0]]),[s,0,.38],-.88)
      lock(r,jet,path([[5.8,6.8,-1.6,0,0],[8.38,1.6,-3.52,2.74,1.24],[8.57,-3.35,-4.17,2.16,1.14],[6.82,-6.46,-4.94,1.57,.9],[5.62,-7.52,-6.19,0,0]]),[s,0,-.36],1.07,smoke)
      lock(r,hair,path([[5.98,3,-3.23,0,0],[7.41,-2.35,-6.66,1.34,.87],[7.46,-5.41,-6.31,.81,.74],[8.16,-7.75,-5.61,.56,.44],[8.97,-8.36,-4.82,0,0]]),[s,0,-.73],1.14)
    }
    // Fine flyaways turn back into the pinned mass.
    line([[4.37,7.41,-8.8],[5.55,9.65,-9.02],[4.01,12.61,-9.21],[1.69,14.03,-8.41],[-.81,13.2,-7.97]],.072,sepia)
    line([[-3,8.2,-11.76],[-2.71,11.02,-12.45],[.25,12.15,-11.84],[1.71,12.29,-10.56]],.091,smoke)
    for(const s of [-1,1]){
      const curl=rows=>rows.map(([x,y,z])=>[x*s,y,z])
      line(curl([[6.3,6.72,5.39],[8.13,4.61,5.14],[9.21,1.18,3.86],[9.23,-.97,3.54],[8.55,-2.81,3.52],[7.6,-4.4,4.66],[7.91,-6.38,4.55]]),.082,sepia)
      line(curl([[5.26,3.8,7.63],[6.44,2.61,7.38],[6.88,1.21,6.57],[6.65,.18,6.66]]),.074,sepia)
      line(curl([[7.11,3.81,6.85],[7.33,3.09,6.18],[7.63,2.3,5.79]]),.073,polished)
    }
    const fringe=(control,edge,glint)=>lock(r,hair,control,[0,.11,1],edge,glint)
    fringe([[1.3,10.02,5,0,0],[.51,8.82,7.52,3.48,1.87],[-2.33,6.03,9.1,2.66,1.11],[-4.96,3.3,8.24,1.54,.93],[-6.33,1.67,7.26,.78,.61],[-6.39,.32,7.49,0,0]],-.92,smoke)
    fringe([[1,11.17,3,0,0],[2.09,8,8.22,1.97,1.17],[1.7,4.85,9.5,1.69,.96],[2,2.91,9.64,.92,.48],[3.16,1.29,9.51,0,0]],1.04,polished)
    fringe([[-.82,8.63,6.1,0,0],[-.15,6.41,8.99,1.41,.96],[-.6,4.4,9.75,.87,.71],[-.45,2.48,9.71,0,0]],.53)
    fringe([[3.21,8,6.02,0,0],[4.07,5.2,8.86,1.37,1.12],[4.38,2.82,8.16,1.12,.83],[5.97,1.24,7.37,0,0]],-.56)
    return
  }
  // Short swept-back silver crop. A few broad changes of plane give the
  // temples, the forelock and the higher crown different light responses.
  const crop=(a,t,d=0)=>{
    const y=.41+.29*smooth((cos(a)+.14)/1.11)+.022*sin(9*a+.42)
    const v=mix(y,1.57,t),s=cos(v)**.78
    const wave=.14*sin(a*7+t*2.5)
    return [(9.45+wave+d)*s*sin(a)-.56*t,12.27*sin(v),-.27+(10.49+wave+d)*s*cos(a)]
  }
  grid(grey,70,22,(u,t)=>crop(u*tau,t),true)
  grid(grey,70,3,(u,t)=>crop(u*tau,0,-3.1*t),true)
  for(let i=0;i<10;i++){
    const a=1.06+i*.463
    line(sample(12,t=>crop(a+.44*t,.044+.67*t,.078)),.086,i%2?smoke:sepia)
    if(i%3===2)line(sample(6,t=>crop(a+.17+.06*t,.25+.11*t,.087)),.108,silver)
  }
  for(const s of [-1,1]){
    const path=rows=>rows.map(([x,...tail])=>[s*x,...tail])
    lock(r,hair,path([[4.3,8.67,3.08,0,0],[7.8,5.8,4.14,2.22,1.44],[8.35,2.21,3.32,1.94,1.01],[7.9,-1,2.16,.91,.51],[7.25,-3.48,2.23,0,0]]),[s,0,.41],.86,smoke)
    lock(r,hair,path([[5.1,7.66,-2,0,0],[8.35,4,-3.95,2.27,1.21],[8.52,.4,-4.36,1.62,.77],[7.31,-3.54,-4.48,0,0]]),[s,0,-.55],-.92)
    line(sample(8,t=>mass(s*(1.23+.19*t),.39-.32*t,.1)),.08,smoke)
  }
  for(const s of [-1,1]){
    for(let k=0;k<3;k++){
      const c=1.43+k*.28
      const strand=path=>path.map(([x,y,z])=>[s*x,y,z])
      line(sample(7,t=>crop(s*(c+.1*t),.21+.31*t,.09)),.082,silver)
      line(strand([[6.9,5-k,-4.72],[7.65,3-k,-5.4],[7.88,.8-k,-5.51],[7.12,-2.12-k,-5.84]]),.073,smoke)
    }
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*3.04,z=8.44-.089*x*x,y=2.82+.45*cos(i*4)
    const points=[[x*.57+1.41,11.02,1.6,.03,.03],[x*.81+1.54,10.53,z*.77,2.41,1.27],[x+.67,7.6,z+.97,2.11,1.42],[x-.31,5.27,z+1.48,1.58,1.19],[x-1.69,y+.61,z+.83,.86,.62],[x-2.46,y,z+.12,0,0]]
    lock(r,i===4?hair:grey,points,[x*.107,.4,1],-.98,i%2?silver:smoke)
  }
}
