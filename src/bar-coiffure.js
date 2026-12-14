import {CatmullRomCurve3,MathUtils} from 'three'
import {V,sin,cos,PI,tau,bell} from './boss-tools.js'
import {hair,hairLow,pen,shine,white} from './bar-rig.js'
import {paint,ink} from './paint.js'
import {profile} from './humanoid.js'

const graphite=ink('#171520'),plum=ink('#493640')
const sidelight=ink('#8892bc')
const ease=MathUtils.smoothstep
const front=profile([[0,59],[.28,61],[.63,46],[.83,29],[1.16,1],[1.39,-14],[1.78,-20],
  [1.98,-52],[2.27,-80],[2.69,-92],[PI,-92]])
function cap(a,v,raise=0){
  const angle=Math.acos(cos(a))
  const low=front(angle)[0]+1.7*sin(9*a+.23)
  const b=MathUtils.lerp(Math.asin(low/141),PI*.5,v)
  const sweep=2.4*cos(9*a+1.51*v)+1.3*cos(16*a+1.02*v)+.8*sin(23*a+.07*v)
  const radius=raise+sweep*(1-v)+6.4*bell(v-.46,.26)
  const crown=1.6*sin(7*a+v*5.4)*sin(PI*v)
  return V((110+radius)*sin(a)*cos(b),139*sin(b)+crown-3.4*bell(a-.07,.28)*sin(PI*v),
    -13+(145+radius)*cos(a)*cos(b))
}

// A lock is a closed, tapered, lenticular solid. Its wide direction
// follows the tangent plane of the skull at the root, then unwinds over
// the cheek. The same chart carries a broken contour and a wet glint.
function lock(w,mat,offset,rows,up,inkWidth=1.15,glint=false){
  const path=new CatmullRomCurve3(rows.map(([x,y,z])=>V(x,y,z)))
  const scale=profile(rows.map(([, , ,r,d],i)=>[i/(rows.length-1),r,d]))
  const steps=6*(rows.length-1),side=V(),normal=V(...up).normalize()
  const frames=[]
  for(let j=0;j<=steps;j++){
    const v=j/steps,t=path.getTangent(v)
    side.crossVectors(t,normal).normalize()
    normal.crossVectors(side,t).normalize()
    const [r,d]=scale(v)
    const center=path.getPoint(v).sub(offset)
    const across=side.clone().multiplyScalar(r),deep=normal.clone().multiplyScalar(d)
    frames.push((a,b=1)=>center.clone().addScaledVector(across,b*sin(a)).addScaledVector(deep,b*cos(a)))
  }
  w.mesh(mat,18,steps,(u,v,i,j)=>frames[j](tau*u))
  if(inkWidth){
    const line=frames.map((p,j)=>p(1.27+.31*cos(j*.12),1.035))
    w.line(line,[.12,.86*inkWidth,inkWidth,.89*inkWidth,.72*inkWidth,.08],graphite,1)
  }
  if(glint)w.line(frames.slice(3,Math.floor(steps*.46)).map((p,i)=>p(-.24+.12*sin(i*.14),1.055)),[.08,1.14,.44,.05],shine,1)
}

export function coiffure(w){
  const zero=V(),head=w.joints.Head
  const bangs=hair.clone()
  bangs.userData.fringeOrigin=head.userData.headOrigin
  const tail=paint('#241f30',{region:'hair',shadow:'#16121e',highlight:'#8d8ef2',spec:.13,seed:27.58})
  tail.userData.tied=true
  w.bind('Head')
  w.mesh(hair,104,44,(u,v)=>cap((u-.5)*tau,v))
  w.mesh(hairLow,104,6,(u,v)=>{
    const a=(u-.5)*tau
    return cap(a,0,-21*v).add(V(0,1.8*v,0))
  })
  for(const s of [-1,1]){
    for(let i=0;i<7;i++){
      const start=i*.31+.75
      const line=Array.from({length:31},(_,j)=>{
        const t=j/30
        return cap(s*(start+.47*Math.pow(t,1.35)),.84-.82*t,1.01)
      })
      w.line(line,[.07,.73,1.11,.97,.19],i%3===0?plum:graphite,1)
    }
    for(let i=0;i<4;i++){
      const a=(1.35+i*.025)*s
      const pts=Array.from({length:16},(_,j)=>cap(a+.085*sin(j*.07),.48+j*.018-i*.021,1.53))
      w.line(pts,[.08,.75,i===1?2.72:1.23,.04],i===1?white:shine,1)
    }
    // The temples sweep around the helical rim into the low knot.
    lock(w,hair,zero,[[s*37,102,54,8,5],[s*71,76,77,24,12],[s*91,39,66,26,13],
      [s*98,7,38,17,10],[s*106,-12,0,12,7],[s*101,-23,-37,13,7],
      [s*80,-56,-78,16,12],[s*51,-72,-116,6,3],[s*15,-76,-121,0,0]],[s,.1,.07],1.3)
    lock(w,hairLow,zero,[[s*85,7,60,6,4],[s*89,-17,51,9,6],[s*88,-28,42,7,6],
      [s*87,-33,32,2,2],[s*87,-29,28,0,0]],[s,0,.4],.9)
    lock(w,hairLow,zero,[[s*84,48,-56,0,0],[s*89,17,-42,13,8],[s*96,-15,-38,18,13],[s*96,-42,-26,15,9],
      [s*93,-66,-38,13,7],[s*72,-81,-78,11,8],[s*43,-80,-114,0,0]],[s,0,0],1.42,true)
    lock(w,hair,zero,[[s*74,31,-58,0,0],[s*90,-4,-54,12,7],[s*94,-51,-52,14,11],[s*82,-76,-64,14,10],
      [s*74,-88,-45,10,7],[s*72,-88,-27,5,3],[s*77,-78,-18,0,0]],[s,0,0],1.02)
  }
  // Off-centre part. Large masses first, followed by two isolated tips.
  const bangsPaths=[
    [[18,115,46,0,0],[-3,101,89,12,6],[-18,77,112,11,5],[-24,57,118,6,3],[-22,41,119,2,1],[-17,37,117,0,0]],
    [[3,113,41,0,0],[-27,96,88,16,7],[-44,69,108,14,6],[-52,43,104,6,4],[-49,15,105,0,0]],
    [[-6,113,41,0,0],[-41,98,81,19,9],[-64,73,94,17,8],[-73,47,94,10,6],[-68,33,96,4,3],[-60,31,97,0,0]],
    [[-24,98,52,0,0],[-70,86,75,11,7],[-91,57,76,15,8],[-85,25,85,9,5],[-73,5,92,0,0]],
    [[23,117,40,0,0],[29,97,88,9,6],[24,70,110,9,5],[25,54,118,5,4],[32,35,116,2,1],[39,25,112,0,0]],
    [[28,107,50,0,0],[47,92,90,14,8],[57,69,105,13,10],[61,37,104,8,7],[76,12,87,5,5],[91,1,71,0,0]],
    [[33,104,48,0,0],[64,88,82,16,10],[80,58,87,17,9],[90,25,76,9,5],[90,5,63,4,4],[98,-5,52,0,0]]
  ]
  w.joint('Fringe Left','Head',38,92,82)
  w.joint('Fringe Right','Head',-29,92,82)
  for(const [i,points] of bangsPaths.entries()){
    w.bind('Head',(x,y)=>[i<4?'Fringe Right':'Fringe Left',1-ease(y,24,89)])
    lock(w,bangs,zero,points,[0,.36,1],1.23,i===2||i===5)
  }
  w.bind('Head')
  for(const s of [-1,1]){
    // A pair of low, wide ridges turns the crown and tucks behind the ear.
    // Keep their outlines short so the dark mass still reads as one wash.
    for(let k=0;k<4;k++){
      const path=Array.from({length:8},(_,i)=>{
        const t=i/7,a=s*(.52+.43*k+.83*t+.22*t*t)
        const p=cap(a,.89-.88*t,-4.3)
        return [...p,23*sin(t*PI),9*sin(t*PI)]
      })
      lock(w,hair,zero,path,[s*.55,.84,0],k%2?.8:0)
    }
    for(let k=0;k<6;k++){
      const a=s*(1.21+.22*k+.011*sin(k*2.59))
      const r=.4+.063*sin(k*2.45)
      w.line(Array.from({length:13},(_,i)=>cap(a+.17*s*i/12,r+.19*i/12,4.7)),[.08,.95,1.26,.48,.04],k===2?white:shine,1)
    }
  }
  w.line([[-30,81,110],[-57,90,100],[-74,101,90],[-78,115,78],[-72,123,74]],1.16,graphite)
  w.line([[-64,88,86],[-83,92,83],[-94,101,75],[-94,110,70]],1.08,graphite)
  w.line([[23,120,67],[33,132,53],[52,140,33],[65,139,23],[73,134,19]],[.16,.93,1.3,.77,.08],graphite)
  w.line([[64,75,96],[66,48,98],[75,20,92],[89,-5,72]],1.17,graphite)
  w.line([[-27,98,90],[-47,80,105],[-62,57,105],[-63,26,107],[-57,16,109]],1.01,graphite)
  w.line([[16,102,83],[19,88,96],[18,67,113],[20,41,116],[30,30,115]],1.11,graphite)
  const curl=w.joints.Curls.position
  w.bind('Curls')
  lock(w,hairLow,curl,[[91,28,46,0,0],[98,-7,50,5,4],[93,-32,64,4,3],
    [92,-53,68,3.6,2.6],[100,-72,60,3.1,2],[105,-80,43,2,2],[102,-83,29,0,0]],[1,0,.2],1.3)
  for(const path of [
    [[95,-4,61],[93,-22,68],[88,-39,74],[90,-60,72],[99,-74,58],[104,-84,60]],
    [[93,-11,48],[94,-36,54],[91,-68,55],[93,-103,42],[82,-118,21],[68,-117,27]],
    [[94,-19,52],[89,-32,64],[87,-53,69],[80,-71,67],[68,-72,78]]
  ])w.line(path.map(p=>V(...p).sub(curl)),1.29,graphite)
  const start=V(13,-69,-115)
  w.joints.Ponytail.position.copy(start)
  w.bind('Ponytail')
  lock(w,tail,start,[[6,-60,-99,32,18],[13,-80,-127,47,36],[33,-109,-140,68,47],
    [61,-149,-148,63,44],[71,-204,-150,50,39],[58,-251,-167,30,23],
    [43,-287,-148,12,8],[52,-299,-127,0,0]],[0,0,-1],1.21)
  for(let i=-2;i<=2;i++){
    const x=21*i
    lock(w,tail,start,[[12+x*.4,-74,-128,5,5],[33+x,-113,-168,14,14],[63+x,-153,-180,17,12],
      [74+x,-201,-173,15,12],[69+x,-241,-182,11,7],[66+x,-261,-183,6,4],
      [78+x,-275+i*3,-173,0,0]],[0,0,-1],1.09,i===-1||i===1)
  }
  lock(w,tail,start,[[45,-98,-124,10,5],[95,-107,-125,17,10],[126,-109,-109,14,8],
    [158,-117,-83,7,5],[169,-146,-72,5,3],[164,-162,-61,2,2],[146,-171,-57,0,0]],[1,0,.4],1.4,true)
  w.line([[48,-87,-127],[109,-113,-116],[147,-112,-106],[183,-138,-84],[196,-172,-67],
    [198,-197,-71],[186,-225,-98]].map(p=>V(...p).sub(start)),[.21,1.16,1.09,.83,.14],sidelight)
}
