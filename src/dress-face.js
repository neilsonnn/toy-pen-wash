import * as T from 'three'
import { ink, paint } from './paint.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {sin,cos,abs,exp,sqrt,PI}=Math
const mix=T.MathUtils.lerp, clamp=T.MathUtils.clamp
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const gauss=(x,r)=>exp(-(x*x)/(r*r))

// Sagittal sections. A small turn under the lip, a narrow nose and a
// forward point on the chin distinguish the profile from a simple egg.
const skull=[
  [-9.32,0,6.17,6.17,0],[-9.21,.34,6.38,5.81,0],[-8.99,.81,6.54,5.05,0],
  [-8.37,1.94,6.83,3.66,0],[-7.84,2.97,7.04,2.54,0],[-7.19,3.96,7.27,1.33,0],
  [-6.9,4.26,7.42,.97,.04],[-6.74,4.56,7.47,.73,.04],[-6.52,4.88,7.54,.39,.06],
  [-6.34,5.09,7.61,.09,.14],[-6.05,5.46,7.69,-.32,.29],[-5.74,5.77,7.77,-.91,.32],
  [-5.1,6.28,7.9,-2.09,.62],[-4.81,6.52,7.93,-2.74,1.04],[-4.61,6.66,7.95,-3.21,1.42],
  [-4.46,6.75,7.95,-3.58,2.02],[-4.24,6.86,7.96,-4.16,1.49],[-3.7,7.05,7.97,-5.63,1.08],
  [-3.14,7.26,7.97,-6.95,.80],[-2.45,7.4,8,-7.79,.55],[-1.64,7.5,8.03,-8.1,.26],
  [-.7,7.54,8.02,-8.38,.04],[.25,7.56,8.1,-8.61,0],[1.3,7.59,8.23,-8.9,0],
  [3.6,7.5,8.18,-9.1,0],[6.2,7.06,7.4,-8.8,0],[8.2,6.2,6.2,-7.4,0],
  [10.4,3.8,3.6,-5.1,0],[11.5,0,-.81,-.81,0]
]

function section(y){
  let i=1
  while(i<skull.length-1&&skull[i][0]<y)i++
  const a=skull[i-1],b=skull[i]
  const t=clamp((y-a[0])/(b[0]-a[0]),0,1)
  return [1,2,3,4].map(j=>mix(a[j],b[j],t))
}

// The cornea is spherical. Its centre is also the rotation pivot for the
// pupil, iris and reflections. Both eyes share a common line of sight.
const ox=1.53,oy=-1.25,oz=2.12,r=5.66
const x0=1.87,x1=5.57
const cornea=(x,y)=>oz+sqrt(Math.max(.001,r*r-(abs(x)-ox)**2-(y-oy)**2))
function lid(x,upper){
  const u=clamp((abs(x)-x0)/(x1-x0),0,1)
  const arc=4*u*(1-u)
  return mix(-1.35,-.625,u)+arc*(upper?.599+.106*(u-.5):-.65-.19*(u-.5))
}
function depth(x,y,row=section(y)){
  const [w,f,b,n]=row
  const X=abs(x), t=X/Math.max(w,1e-6)
  const dome=sqrt(Math.max(0,1-t**2.47))
  const lip=.301*gauss(y+6.439,.264)+.279*gauss(y+6.877,.203)
  const base=(b+f)*.5+(f-b)*.5*dome + n*gauss(x,.56) + lip*gauss(x,.91)
    + .17*gauss(X-4.6,1.65)*gauss(y+3.1,1.5)*dome
  const dist=Math.max(x0-X,X-x1,y-lid(X,true),lid(X,false)-y)
  if(dist>1.83||X<.56||X>6.82)return base
  // The socket returns over the eye white and the limbal edge. Keep the
  // lip very shallow so the paper pass sees a smooth plane below the lash.
  const lens=cornea(X,y)
  const socket=lens+mix(-.12,.191,smooth(dist,-.078,.103))
  // Preserve enough skin to mask the iris even when looking sideways.
  const support=smooth(X,.56,1.65)*(1-smooth(X,6.08,6.82))*(1-smooth(dist,1.27,1.83))
  const surround=base+support*Math.max(0,lens+.174-base)
  return mix(socket,surround,smooth(dist,.16,.84))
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

export function dressFace({head,patch,stroke,fixedStroke,ball,sides,line,lightLine,skin,blush,chalk,face={}}){
  const {shape,orbit,size,dx}=proportions(face)
  const pen=ink('#171620'), sepia=ink('#6f3b3e'), wine=ink('#a45151')
  const milk=paint('#e8ddea',{region:'detail',shadow:'#beb7ce',spec:0})
  const edge=paint('#282338',{region:'detail',shadow:'#19172a',spec:0})
  const iris=paint('#926ab0',{region:'detail',shadow:'#745598',spec:0})
  const rose=paint('#ecadb6',{region:'detail',shadow:'#e699b1',spec:0})
  const liner=ink('#505675'), storm=ink('#51435c')
  const lilac=ink('#ddd2ea')
  const rows=[]
  for(let i=0;i<skull.length-1;i++){
    const y=skull[i][0],end=skull[i+1][0]
    const steps=Math.max(1,Math.ceil((end-y)/(y<-5.73&&y>-6.91?.06:(y<.25&&y>-3.7)?.086:.7)))
    for(let j=0;j<steps;j++)rows.push(mix(y,end,j/steps))
  }
  rows.push(skull.at(-1)[0])
  const profile=rows.map(section)
  // Concentrate the loops in the front half, especially at the sockets.
  patch(head,skin,220,rows.length-1,(u,v)=>{
    const i=Math.round(v*(rows.length-1))
    const y=rows[i], row=profile[i]
    const [w,f,b]=row
    const a=u<.8?PI*(u/.8-.5):PI*(.5+(u-.8)/.2), x=w*sin(a)
    return shape(V(x,y,u<.8?depth(x,y,row):(f+b)*.5+(f-b)*.5*cos(a)))
  },true,({x,y,z})=>{
    const cheek=gauss(abs(x)-4.46,2.86)*gauss(y+2.57,1.87)
    const temple=gauss(abs(x)-5.8,1.76)*gauss(y-.13,1.48)
    const nose=gauss(x,.75)*gauss(y+4.41,.75)
    return (.316*cheek+.22*temple+.16*nose)*smooth(z,.3,4.5)
  })
  const fp=(x,y,d=.035)=>shape(V(x,y,depth(x,y)+d))
  const mark=(m,pts,width,offset=.046)=>stroke(head,m,pts.map(([x,y])=>fp(x,y,offset)),width)
  mark(lightLine,[[-.37,-3.41],[-.29,-3.7],[-.26,-4.03],[-.24,-4.32]],.054)
  mark(sepia,[[.14,-4.83],[.29,-4.88],[.46,-4.86]],.042)
  // The mouth line turns around the lip so it breaks at the silhouette.
  mark(wine,[[-.29,-6.6],[.11,-6.68],[.48,-6.715],[.9,-6.63]],.083,.052)
  mark(chalk,[[.02,-6.558],[.46,-6.553],[.83,-6.561],[.99,-6.54]],.067,.061)
  mark(pen,[[-.5,-6.394],[-.12,-6.43],[.1,-6.47],[.43,-6.47],[.91,-6.53],[1.049,-6.523]],.079,.035)
  mark(sepia,[[.52,-6.74],[.76,-6.693],[.959,-6.56]],.048,.043)
  for(const s of sides){
    const side=(m,pts,width,d=.046)=>fixedStroke(head,m,pts.map(([x,y])=>fp(s*x,y,d)),width)
    const eye=new T.Group(),fold=new T.Group()
    eye.name='Gaze '+s
    fold.name='Lid '+s
    head.add(eye,fold)
    orbit(eye.position.set(s*ox,oy,oz),s)
    eye.scale.setScalar(size)
    fold.userData.orbit={size,dx}
    // The white tucks under the skin at both corners.
    patch(head,milk,64,19,(u,v)=>{
      const x=mix(x0-.24,x1+.24,u)
      const y=mix(lid(x,false)-.21,lid(x,true)+.21,v)
      return orbit(V(s*x,y,cornea(x,y)),s)
    })
    // A crescent of warm wash under the upper lashes remains beneath the
    // iris as it turns, ending in a tiny broken shadow at the outer canthus.
    patch(head,rose,60,5,(u,v)=>{
      const x=mix(x0+.01,x1-.09,u)
      const y=lid(x,true)-v*(.51-.24*u)*sin(PI*u)**.61
      return orbit(V(s*x,y,cornea(x,y)+.008),s)
    })
    const lens=(x,y,d)=>V(x,y,sqrt((r+d)**2-x*x-y*y))
    function oval(m,cx,cy,w,h,d){
      patch(eye,m,38,7,(u,v)=>lens(cx+v*w*cos(2*PI*u),cy+v*h*sin(2*PI*u),d),true)
    }
    oval(edge,0,0,.959,.992,.017)
    oval(iris,0,0,.864,.864,.032)
    oval(pen,0,.057,.227,.273,.052)
    oval(chalk,-.244,.225,.114,.125,.084)
    oval(chalk,.54,.14,.096,.103,.077)
    const fleck=(m,p,w)=>fixedStroke(eye,m,p.map(([x,y])=>lens(x,y,.064)),w)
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
    lash(line,[[1.92,.13],[2.29,.206],[3.32,.241],[4.33,.22],[5.29,.211]],.034,.302)
    for(let i=0;i<6;i++){
      const x=3.88+i*.284
      lash(pen,[[x,-.024],[x+.119,.114],[x+.266+.033*sin(i),.241-.012*i],[x+.38,.453-.025*i]],.045+(i%2)*.019,.391)
    }
    // Swept tips stand clear of the cornea and keep their curl in profile.
    for(let j=0;j<3;j++){
      const x=2.19+j*.48,y=lid(x,true)
      fixedStroke(fold,pen,[[0,.02,.28],[.041,.018,.47],[.047,.076,.667],[.037,.248,.763+.055*j]]
        .map(([dx,dy,d])=>lip(x+dx,y+dy,d)),.051+j*.005)
    }
    lash(pen,[[5.14,.04],[5.54,.044],[5.78,.009],[6.02,.072]],.056,.364)
    for(let i=0;i<5;i++){
      const x=3.73+i*.329
      side(pen,[[x,lid(x,false)-.014],[x+.084,lid(x,false)-.186-.052*sin(i)]],.042,.071)
    }
    side(lightLine,[[2.49,-1.721],[2.86,-1.806],[3.31,-1.829]],.037,.044)
    side(lightLine,[[1.96,-.81],[2.67,-.39],[3.67,-.07],[4.59,-.012],[5.36,-.13]],.054)
    side(pen,[[1.21,.309],[2.22,.64],[3.51,.895],[4.68,.99],[5.58,.84]],.108)
    side(line,[[1.51,.42],[2.33,.68],[3.53,.95]],.067)
    // A tiny lift in pressure separates the corners of the lower lid.
    side(sepia,[[4.93,lid(4.93,false)-.017],[5.28,lid(5.28,false)-.027],[5.45,lid(5.45,false)-.043]],.039,.051)
    // Ear rim and inset concha are visible on both sides of the head.
    const ear=(m,pts,w)=>stroke(head,m,pts.map(([x,y,z])=>V(s*x,y-.21,z+.45)),w)
    const bowl=(u,v,d=0)=>{
      const a=2*PI*u, t=v*sin(a),q=v*cos(a)
      const lip=.29*gauss(v-.78,.18)
      const z=.90+t*1.43+.26*q
      return V(s*(7.74-.46*t+.37*q-.47*v**4+lip+d),-1.54+q*2.2,z)
    }
    patch(head,skin,52,13,bowl,true)
    patch(head,blush,42,9,(u,v)=>bowl(u,.54*v,.018),true)
    ball(head,skin,7.045*s,-1.53,.98,.79,2.07,1.29)
    stroke(head,line,Array.from({length:19},(_,i)=>bowl(.846-i*.02,.914,.054)),.054)
    stroke(head,lightLine,Array.from({length:9},(_,i)=>bowl(.433-i*.013,.82,.036)),.052)
    ear(line,[[7.5,.03,1.57],[7.95,.45,1.14],[8.24,.3,.57],[8.3,-.22,.02],[8.18,-1.35,-.48],[7.77,-2.48,-.23],[7.42,-2.92,.08]],.06)
    ear(sepia,[[7.94,-.12,.73],[7.91,-.54,.71],[7.87,-1.04,.94],[7.8,-1.4,1.43]],.062)
    ear(line,[[7.55,-1.31,1.68],[7.71,-1.54,1.32],[7.82,-1.94,.9],[7.68,-2.38,.93],[7.66,-2.59,1.03],[7.69,-2.63,.83],[7.75,-2.31,.38]],.066)
    ear(line,[[7.62,-.62,1.6],[7.45,-1.05,1.75],[7.25,-1.31,1.88]],.049)
    const ring=Array.from({length:22},(_,j)=>{
      const a=2*PI*j/21
      return [7.33+.178*cos(a),-3.47+.422*sin(a),.39+.22*cos(a)]
    })
    ear(pen,ring,.106)
    ear(pen,[[7.52,-3.59,.63],[7.47,-3.96,.83],[7.39,-4.35,.99]],.063)
    ear(lilac,ring.slice(6,20).map(([x,y,z])=>[x+.078,y,z+.07]),.057)
  }
  return {iris,shape}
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
  const offset=tracking?0:profile?.902:1.01
  const horizontal=.219*Math.tanh(offset+(tracking?2.8:4.4)*yaw)
  const vertical=oy+(tracking?0:profile?.32:.063)-pitch*2.34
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
