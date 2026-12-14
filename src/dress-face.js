import * as T from 'three'
import { ink, paint } from './paint.js'
import { earStudy } from './dress-ear.js'
import { profile } from './humanoid.js'
import { viewDrawing } from './view-lines.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {sin,cos,abs,exp,sqrt,PI}=Math
const mix=T.MathUtils.lerp, clamp=T.MathUtils.clamp
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const gauss=(x,r)=>exp(-(x*x)/(r*r))

// Inferior jaw, chin, mouth and bridge use their own cross sections.
// Stations are in head space. The same shell, ink and glazes serve both
// portraits. Smooth tangents keep the short nose loops off the cheeks.
const skull=[
  // height, breadth, front, back, nose projection
  [-9.36,0,6.11,6.11,0],[-9.31,.49,6.42,5.34,0],[-9.16,.98,6.6,4.58,0],
  [-8.88,1.65,6.85,3.68,0],[-8.4,2.38,7.04,2.64,0],[-7.96,3.15,7.22,1.86,0],
  [-7.46,3.97,7.29,.92,-.052],[-7.3,4.15,7.335,.73,.084],[-7.097,4.421,7.389,.451,.316],
  [-6.93,4.576,7.434,.226,.231],[-6.772,4.817,7.497,-.012,.276],
  [-6.59,5.01,7.55,-.23,.556],[-6.29,5.39,7.65,-.66,.969],[-6.03,5.74,7.72,-1.18,.918],
  [-5.61,6.12,7.81,-1.93,1.105],[-5.08,6.46,7.87,-2.92,1.501],
  [-4.66,6.693,7.94,-3.87,1.792],[-4.46,6.77,7.95,-4.28,1.989],
  [-4.353,6.8,7.96,-4.53,1.88],
  [-4.19,6.88,7.97,-4.99,1.61],[-3.7,7.06,7.98,-5.99,1.21],
  [-3.14,7.29,7.98,-6.98,.84],[-2.45,7.43,7.95,-7.8,.54],[-1.64,7.46,7.99,-8.1,.29],
  [-.7,7.51,8.02,-8.38,.1],[.25,7.56,8.1,-8.61,.05],[1.3,7.59,8.23,-8.9,0],
  [3.6,7.5,8.18,-9.1,0],[6.2,7.06,7.4,-8.8,0],[8.2,6.2,6.2,-7.4,0],
  [10.4,3.8,3.6,-5.1,0],[11.5,0,-.81,-.81,0]
]
// Width and side planes follow a coarser curve through the mandible.
// Tiny changes in the vermilion border must never ring the whole cheek.
const sag=profile(skull)
const mandible=profile([
  [-9.36,0,6.11,6.11],[-9.31,.28,5.84,6.41],[-9.16,.59,5.57,6.58],
  [-8.88,1.061,5.15,6.83],[-8.31,1.926,4.756,7.126],
  [-7.44,3.374,4.02,7.326],[-6.,5.067,3.11,7.736],[-4.48,6.391,1.78,7.94],
  [-3.08,7.234,.516,7.98],[-1.67,7.468,-.101,7.99],[-.7,7.51,-.18,8.02],
  [.25,7.56,-.255,8.1]
])
function section(y){
  const row=sag(y)
  const [w,f,b,n]=row
  if(y>=.25)return [w,f,b,n,(f+b)*.5]
  const [width,side,front]=mandible(y)
  return [width,front,b,n+f-front,side]
}

// The cornea is spherical. Its centre is also the rotation pivot for the
// pupil, iris and reflections. Both eyes share a common line of sight.
const ox=1.53,oy=-1.25,oz=2.12,r=5.66
const x0=1.87,x1=5.57
const cornea=(x,y)=>oz+sqrt(Math.max(.001,r*r-(abs(x)-ox)**2-(y-oy)**2))
// Tilt is carried by the brow and the outer corner. The top of the
// aperture has a short, almost flat shelf under a full upper eyelid.
const eyelid=profile([
  [0,-1.28,-1.28],[.053,-1.38,-1.11],[.131,-1.515,-.87],
  [.263,-1.625,-.538],[.47,-1.608,-.322],[.63,-1.536,-.221],
  [.787,-1.352,-.242],[.927,-1.032,-.43],[1,-.648,-.648]
])
function lid(x,upper){
  return eyelid((abs(x)-x0)/(x1-x0))[upper?1:0]
}
function depth(x,y,row=section(y)){
  const [w,f,,n,side]=row
  const X=abs(x), t=X/Math.max(w,1e-6)
  const dome=sqrt(Math.max(0,1-t**2.41))
  const bridge=.588+.292*gauss(y+4.35,.61)+.601*gauss(y+6.509,1.133)+.3*gauss(y+1.15,1.2)
  const alar=.218*gauss(X-.694,.363)*gauss(y+4.849,.315)
  const lip=.229*gauss(X-.667,.43)*gauss(y+6.515,.146)
  const chin=.094*gauss(y+7.89,.67)*gauss(x,1.914)
  const cheek=.418*gauss(X-4.89,1.724)*gauss(y+3.21,1.131)
  const hollow=.277*gauss(X-4.33,1.648)*gauss(y+4.906,1.319)
  const brow=.19*gauss(y-.61,.78)*gauss(X-3.64,1.81)
  const plane=brow+cheek-hollow+chin+lip+n*gauss(x,bridge)+alar
  const base=side+(f-side+plane)*dome
  const corner=(a,b)=>Math.max(a,b)+.028*Math.max(0,1-abs(a-b)/.112)**2
  const dist=corner(Math.max(x0-X,X-x1),corner(y-lid(X,true),lid(X,false)-y))
  if(dist>1.91||X<.79||X>6.95)return base
  // Blend a cut in the skin around the spherical cornea. Keep the
  // lashes proud of the margin while the fold closes over the iris.
  const lens=cornea(X,y)
  const socket=lens+mix(-.126,.187,smooth(dist,-.124,.148))
  const support=smooth(X,.79,1.584)*(1-smooth(X,6.09,6.95))*(1-smooth(dist,1.21,1.91))
  const gap=lens+.167-base
  const surround=base+support*.5*(gap+sqrt(gap*gap+.034))
  return mix(socket,surround,smooth(dist,.176,1.114))
}

// Change proportions at build time. In the orbit of each eye the warp
// is a similarity transform, so the iris still pivots on a true sphere.
// Outside that region it falls off into the nose, cheek, brow and temple.
function proportions(face){
  const dial=(key,min,max)=>clamp(face[key]??1,min,max)
  const jaw=dial('jaw',.84,1.16)-1
  const cheek=dial('cheek',.94,1.06)-1
  const nose=dial('nose',.65,1.35)-1
  const size=dial('eyes',.88,1.1)
  const span=(dial('spacing',.92,1.08)-1)*3.72
  const dx=span+(1-size)*3.72, dz=-.43*span+(1-size)*7.41
  const orbit=(p,s)=>p.set(size*p.x+s*dx,oy+(p.y-oy)*size,size*p.z+dz)
  if(!jaw&&!cheek&&!nose&&!span&&size===1)return {shape:p=>p,orbit,size,dx}
  function shape(p){
    const {x,y,z}=p, X=abs(x)
    const eye=smooth(X,.62,1.48)*(1-smooth(X,6.11,7.47))
      *(1-smooth(abs(y-oy),1.65,2.66))*smooth(z,3.86,5.23)
    const j=smooth(-y,3.44,7.31)
    const c=gauss(y+3.15,2.7)*smooth(X,3.7,6.68)*smooth(z,-2,2)
    const n=gauss(X,.62)*gauss(y+4.42,1.05)*1.46*smooth(z,4.,6.)
    p.x+=eye*((size-1)*x+Math.sign(x)*dx)+(1-eye)*x*(jaw*j+cheek*c)
    p.y+=eye*(size-1)*(y-oy)
    p.z+=eye*((size-1)*z+dz)+(1-eye)*nose*n
    return p
  }
  return {shape,orbit,size,dx}
}

export function dressFace({head,patch,stroke,fixedStroke,sides,line,lightLine,skin,blush,chalk,face={}}){
  const {shape,orbit,size,dx}=proportions(face)
  const pen=ink('#171620'),sumi=ink('#0e0c14'), sepia=ink('#6f3b3e'), wine=ink('#a45151')
  const milk=paint('#e6d9e1',{region:'detail',shadow:'#beb7ce',spec:0,seamInk:.12})
  const edge=paint('#282338',{region:'detail',shadow:'#19172a',spec:0})
  const iris=paint('#9168a5',{region:'detail',shadow:'#573567',spec:0})
  const rose=paint('#ecadb6',{region:'detail',shadow:'#e699b1',spec:0})
  const liner=ink('#505675'), storm=ink('#51435c')
  const lilac=ink('#ddd2ea')
  // Share 64 rows with each half of the throat, concentrating extra
  // loops at the short upper lip and the tip of the nose.
  const divisions=[6,7,3,4,3,3,3,5,4,6,6,6,2,2,4]
  const begin=skull.findIndex(row=>row[0]===-8.4)
  const rows=[]
  for(let i=0;i<skull.length-1;i++){
    const y=skull[i][0],end=skull[i+1][0]
    const steps=divisions[i-begin]??Math.max(1,Math.ceil((end-y)/(y<.8&&y>-8?.074:.36)))
    for(let j=0;j<steps;j++)rows.push(mix(y,end,j/steps))
  }
  rows.push(skull.at(-1)[0])
  const tone=(x,y,z)=>{
    const cheek=gauss(abs(x)-4.46,2.86)*gauss(y+2.57,1.87)
    const temple=gauss(abs(x)-5.8,1.76)*gauss(y-.13,1.48)
    const nose=gauss(x,.75)*gauss(y+4.41,.75)
    const orbital=.32*gauss(abs(x)-3.52,2.52)*gauss(y-lid(x,true),.37)
    const jaw=.26*smooth(-y,4.1,7.51)*(1-smooth(z,1.75,7.13))
    return jaw+(.41*cheek+.24*temple+.16*nose+orbital)*smooth(z,.3,4.5)
  }
  const fp=(x,y,d=.035)=>shape(V(x,y,depth(x,y)+d))
  const center=(m,pts,width,offset)=>{
    const ink=viewDrawing(head,m,'Lip center',{side:1,from:-71,to:71,fade:27,defaultOn:true})
    ink.path((x,y)=>fp(x,y,offset),pts,width)
    ink.finish()
  }
  // A single short indication on the far plane of the nose. Lift the
  // pen before changing sides, then let the physical profile take over.
  for(const s of sides){
    const window={side:s,from:s===1?-12:12,to:56,fade:12}
    const stroke=viewDrawing(head,line,'Bridge '+s,window)
    stroke.path((x,y)=>fp(-s*x,y,.079),[[.53,-3.25],[.47,-3.51],[.44,-3.94],[.39,-4.293]],.06)
    stroke.finish()
    const tip=viewDrawing(head,sepia,'Nose tip '+s,window)
    tip.path((x,y)=>fp(-s*x,y,.078),[[.403,-4.646],[.257,-4.84],[.069,-4.897]],.055)
    tip.finish()
  }
  // The short central stroke turns out of sight at the lip. Continue
  // around the near side with two ink taps and a slip of white paper.
  center(pen,[[-.478,-6.341],[-.189,-6.437],[.091,-6.511],[.284,-6.578],[.54,-6.704]],.079,.084)
  center(wine,[[-.23,-6.593],[-.053,-6.66],[.241,-6.72],[.43,-6.77]],.05,.059)
  for(const s of sides){
    const extend=(m,name,path,w,d)=>{
      const ink=viewDrawing(head,m,name+' '+s,{side:s,from:39,to:116,fade:24,fixedWidth:true})
      ink.path((x,y)=>fp(s*x,y,d),path,w)
      ink.finish()
    }
    extend(pen,'Lip turn',[[.58,-6.602],[.881,-6.567],[1.14,-6.546],[1.43,-6.484],[1.31,-6.718]],.06,.072)
    extend(chalk,'Lip light',[[.744,-6.667],[1.047,-6.696],[1.283,-6.608]],.065,.068)
    extend(wine,'Lip return',[[.628,-6.723],[.882,-6.794],[1.16,-6.812],[1.308,-6.699]],.049,.058)
  }
  for(const s of sides){
    const margin=new T.Group()
    margin.name='Eye rim '+s
    const side=(m,pts,width,d=.046)=>fixedStroke(margin,m,pts.map(([x,y])=>fp(s*x,y,d)),width)
    const eye=new T.Group(),fold=new T.Group(),brow=new T.Group()
    eye.name='Gaze '+s
    eye.userData.inkFill=true
    fold.name='Lid '+s
    brow.name='Brow '+s
    head.add(eye,fold,brow,margin)
    orbit(eye.position.set(s*ox,oy,oz),s)
    eye.scale.setScalar(size)
    fold.userData.orbit={size,dx}
    // The white tucks under the skin at both corners.
    patch(margin,milk,64,19,(u,v)=>{
      const x=mix(x0-.24,x1+.24,u)
      const y=mix(lid(x,false)-.21,lid(x,true)+.21,v)
      return orbit(V(s*x,y,cornea(x,y)),s)
    })
    // A crescent of warm wash under the upper lashes remains beneath the
    // iris as it turns, ending in a tiny broken shadow at the outer canthus.
    patch(margin,rose,60,5,(u,v)=>{
      const x=mix(x0+.01,x1-.09,u)
      const y=lid(x,true)-v*(.51-.24*u)*sin(PI*u)**.61
      return orbit(V(s*x,y,cornea(x,y)+.008),s)
    })
    const lens=(x,y,d)=>V(x,y,sqrt((r+d)**2-x*x-y*y))
    function oval(m,cx,cy,w,h,d,tone){
      patch(eye,m,38,7,(u,v)=>lens(cx+v*w*cos(2*PI*u),cy+v*h*sin(2*PI*u),d),true,tone)
    }
    oval(edge,0,0,.963,1.041,.018)
    oval(iris,0,0,.867,.917,.034,({x,y},u,v)=>
      .58*smooth(y+.083*x,.04,.49)+.16*v+.12*smooth(v,.49,.86)*sin(11*u*PI)**2)
    oval(pen,0,.057,.143,.219,.052)
    oval(chalk,-.4,.037,.062,.118,.077)
    oval(chalk,.53,.284,.055,.06,.077)
    const fleck=(m,p,w)=>fixedStroke(eye,m,p.map(([x,y])=>lens(x,y,.064)),w)
    fleck(pen,[[-.624,.377],[-.687,.148],[-.596,-.076]],.048)
    fleck(pen,[[-.423,.153],[-.47,-.114],[-.416,-.254]],.039)
    fleck(lilac,[[-.57,-.34],[-.36,-.61],[-.18,-.64]],.05)
    fleck(storm,[[-.76,.26],[-.46,.52],[-.12,.6],[.31,.52],[.66,.27]],.08)
    fleck(pen,[[-.66,-.1],[-.68,-.22],[-.57,-.45]],.04)
    fleck(pen,[[.45,-.43],[.54,-.59]],.036)
    fleck(storm,[[-.37,-.43],[-.35,-.56],[-.27,-.74]],.039)
    fleck(pen,[[.23,-.53],[.28,-.72]],.031)
    fleck(lilac,[[.31,-.24],[.47,-.38],[.54,-.41]],.049)
    // Upper eyelid with lash, liner, and a fine warm reflection.
    const lip=(x,y,d)=>orbit(V(x*s,y,cornea(x,y)+d),s)
    patch(fold,skin,50,10,(u,v)=>{
      const x=mix(x0-.15,x1+.14,u)
      return lip(x,lid(x,true)+v*.24,.207)
    })
    const lash=(m,pts,w,d=.26)=>fixedStroke(fold,m,pts.map(([x,y])=>lip(x,lid(x,true)+y,d)),w)
    lash(blush,[[1.87,.11],[2.32,.09],[3,.11],[3.9,.12],[4.64,.1],[5.5,.09]],.127,.222)
    lash(pen,[[1.61,-.13],[1.95,.01],[2.48,.015],[3.4,.02],[4.4,.01],[5.1,0],[5.58,.03],[5.94,.1]],.089)
    lash(line,[[2.56,.03],[3.45,.081],[4.3,.093],[5.1,.076],[5.5,.097],[5.88,.167]],.085,.279)
    lash(liner,[[1.88,-.02],[2.33,-.027],[3.41,.017],[4.3,.037],[4.92,.023],[5.6,.073]],.057,.353)
    // Build up weight at the outer third in two groups. Each pulled lash
    // leaves the dark margin at its own angle and tapers into open paper.
    for(const [x,reach,rise,w] of [[3.61,.163,.214,.034],[4.13,.34,.283,.042],
      [4.37,.411,.428,.057],[4.68,.308,.321,.039],[5.071,.467,.284,.061],[5.25,.56,.26,.048]]){
      lash(pen,[[x,-.021],[x+.21*reach,.34*rise],[x+.71*reach,.64*rise],[x+reach,rise]],w,.37)
    }
    // Swept tips stand clear of the cornea and keep their curl in profile.
    for(let j=0;j<3;j++){
      const x=2.19+j*.48,y=lid(x,true)
      const tip=.067+.086*(j===1)
      fixedStroke(fold,pen,[[0,.02,.28],[-.019,.012,.401],[-.06,.026,.6],[-.019,tip,.737+.056*j]]
        .map(([dx,dy,d])=>lip(x+dx,y+dy,d)),.039+j*.004)
    }
    lash(pen,[[5.14,.04],[5.54,.044],[5.78,.009],[6.02,.072]],.056,.364)
    for(const [x,h,dx,w] of [[3.89,.192,.028,.046],[4.23,.154,.061,.037],
      [4.412,.205,.123,.045],[4.758,.138,.139,.051],[5.08,.16,.16,.054]]){
      const y=lid(x,false)
      side(pen,[[x,y-.026],[x+dx*.64,y-.44*h],[x+dx,y-h]],w,.085)
    }
    side(lightLine,[[2.41,-1.689],[2.79,-1.766],[3.06,-1.768]],.03,.044)
    side(line,[[1.84,-.684],[2.56,-.271],[3.49,.069],[4.31,.16],[5.04,.135]],.045,.103)
    const arch=(m,pts,w)=>fixedStroke(brow,m,pts.map(([x,y])=>fp(s*x,y,.058)),w)
    arch(sumi,[[1.14,.532],[1.57,.648],[2.12,.832],[3.47,1.093],[4.63,1.172],[5.55,1.001]],.104)
    arch(sumi,[[1.34,.604],[2.31,.879],[3.62,1.166]],.064)
    // A tiny lift in pressure separates the corners of the lower lid.
    side(sepia,[[4.93,lid(4.93,false)-.017],[5.28,lid(5.28,false)-.027],[5.45,lid(5.45,false)-.043]],.039,.051)
    earStudy({head,skin,pen,sepia,blush,lilac,patch,stroke,s})
  }
  return {iris,shape,cranium:{rows,section,shape,depth,tone,origin:head.getWorldPosition(V())}}
}

// Set up the blink once per shared lid mesh. The skin stretches around the
// cornea and the lashes sweep down to the lower lid, preserving lash width.
const actors=new WeakMap()
function receptors(figure){
  return [-1,1].map(s=>{
    const iris=figure.getObjectByName('Gaze '+s)
    const lidGroup=figure.getObjectByName('Lid '+s)
    const {size,dx}=lidGroup.userData.orbit
    for(const mesh of lidGroup.children){
      const g=mesh.geometry
      if(!g.morphAttributes.position){
        const p=g.attributes.position.clone()
        const isLid=mesh.material.userData.region==='skin'&&!mesh.material.userData.glaze
        for(let i=0;i<p.count;i++){
          const x=(p.getX(i)-s*dx)/size,y=oy+(p.getY(i)-oy)/size,z=p.getZ(i)
          const w=isLid?1-g.attributes.uv.getY(i):1
          const closedY=y-(lid(x,true)-lid(x,false)+.19)*w
          p.setXYZ(i,p.getX(i),oy+(closedY-oy)*size,z+size*(cornea(x,closedY)-cornea(x,y)+.057*w))
        }
        g.morphAttributes.position=[p]
      }
      mesh.updateMorphTargets()
    }
    return {iris,s,lids:lidGroup.children}
  })
}

export function updateEyes(figure,yaw=0,pitch=0,open=1,tracking=false){
  if(!actors.has(figure))actors.set(figure,receptors(figure))
  // The illustrated pose already looks to the side. When tracking a
  // target, centre both eyes before adding the requested direction.
  const profile=figure.name.includes('shoulder')
  const offset=tracking?0:profile?.71:.865
  const horizontal=.186*Math.tanh(offset+(tracking?2.52:4.62)*yaw)
  const vertical=oy+(tracking?0:profile?.487:.216)-pitch*2.34
  for(const {iris,s,lids} of actors.get(figure)){
    const azimuth=s*.399+horizontal
    // Account for the upward slant of each lid. Close to either corner
    // compress the vertical excursion to keep the pupil in the aperture.
    const x=s*ox+r*sin(azimuth)
    const top=lid(x,true), bottom=lid(x,false)
    const center=.5*(top+bottom)
    const reach=Math.max(.04,.5*(top-bottom)-.175)
    const pupil=center+reach*Math.tanh((vertical-center)/reach)
    const elevation=Math.asin((oy+.057-pupil)/r)
    iris.visible=open>.065
    iris.rotation.set(elevation,azimuth,0,'YXZ')
    for(const mesh of lids)mesh.morphTargetInfluences[0]=1-clamp(open,0,1)
  }
}
