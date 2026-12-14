import {profile} from './humanoid.js'
import {V,PI,sin,cos,abs,bell,Q,tau} from './boss-tools.js'
import * as T from 'three'
import {skin,pen,soft,brass,white} from './bar-rig.js'
import {ink,paint,paintLayers,layerColors} from './paint.js'
import {barEyes,barCornea} from './bar-eyes.js'
import {viewDrawing} from './view-lines.js'

// Head-local coronal sections. Keep the front plane broad at eye height,
// turn in below the ear and carry the chin out beyond the throat.
const skull=profile([
  [-124,.02,98,98,98],[-122,16,108,93,76],[-118,30,113,79,45],
  [-112,41,117,63,21],[-103,51,121,46,0],[-95,59,123,35,-21],[-83,70,124,22,-41],
  [-75,77,123.8,17,-52],[-63,85,123.6,13,-64],[-55,88,122.7,11,-73],
  [-49,91,121.3,10,-80],[-42,94,119.7,7,-88],[-33,96,116.6,2,-98],
  [-22,98,113,0,-107],[-11,99,109,-2,-114],[0,99,108,-4,-118],
  [17,99,110,-5,-122],[34,99,109,-5,-122],[60,94,102,-6,-112],
  [78,83,87,-7,-98],[90,68,73,-8,-80],[101,44,46,-9,-58],[107,22,21,-9,-41],
  [110,.02,-9,-9,-9]
])
const ease=T.MathUtils.smoothstep
const mouthY=x=>-61.87-.0021*x*x
const lipLine=x=>mouthY(x)-.174*x-3.72*bell(x+22,3)
function depth(x,y){
  const [w,front,side]=skull(y)
  const a=abs(x),t=Math.min(1,a/w)
  const plane=side+(front-side)*Math.sqrt(1-t**(2.47+.22*bell(y+86,36)))
  // The eye sits under the orbital rim. Each cornea has its own convex
  // section, with a gentle return into the inner and outer corners.
  const temple=4.2*bell(a-62,19)*bell(y,23)
  const orbit=-10.7*bell(a-39,29)*bell(y+6,23)
  const cornea=5.9*bell(a-43,18)*bell(y+10,13)
  const brow=3.6*bell(a-38,31)*bell(y-19,10)
  const cheek=3.2*bell(a-55,25)*bell(y+28,22)-2.6*bell(a-56,24)*bell(y+61,21)
  // Separate the tiny alar wings from the bridge. The underside rolls
  // back in under the tip before the centre of the upper lip.
  const bridge=7.94*bell(x,15)*bell(y+12,24)
  const nose=12.3*bell(x,9.6)*bell(y+26.3,8.41)+4.6*bell(a-9.2,5.6)*bell(y+31,6.1)
    +4*bell(x,5.4)*bell(y+33.1,4)-1.7*bell(a-7,3.1)*bell(y+35.6,2.8)
  const v=y-mouthY(x)
  const lips=bell(x,21)*(5.3*bell(v-4.3,5.7)+4.8*bell(v+4.5,4.2)-1.94*bell(v,2.32))
  const muzzle=2.2*bell(x,29)*bell(y+58,19)-2.86*bell(x,25)*bell(y+76,6.1)
  const chin=2.67*bell(x,25)*bell(y+96,14)+5.8*bell(a-32,18)*bell(y+84,24)
  const base=plane+(1-t**6)*(temple+orbit+cornea+brow+cheek+bridge+nose+lips+muzzle+chin)
  const blend=ease(a,13,28)*(1-ease(a,62,80))*ease(y,-41,-23)*(1-ease(y,4,19))
  return base+(barCornea(x,y)-base)*blend
}
export function barScalp(a,y,d=0){
  const [w,,side,back]=skull(y),x=w*sin(a)
  const z=cos(a)>=0?depth(x,y):side+(side-back)*cos(a)
  const jaw=15*ease(-y,73,119)*(1-ease(z,40,107))
  return [x+d*sin(a),y+jaw,z+d*cos(a)]
}

// Keep the reflected pink flowing from the jaw into the neck. The
// overlapping hand and the ear retain their own full-strength outline.
// The sliding eyelids share the skin ground. Keep their interior return
// quiet even where, in profile, the bridge crosses the far socket.
const complexion=paint('#ddb5b4',{region:'skin',shadow:'#d6c1c7',highlight:'#fce2d6',spec:.059,seamInk:.04})
const lash=ink('#231925')

function blush(x,y,z){
  const a=abs(x)
  // Let the wet edge lose pigment as it wraps the cheek. A few shallow
  // scallops, then a narrow rose deposit on the high side of each cheek.
  const fall=-29-20*bell(a-44,37)+2.8*bell(x+20,26)+6.9*bell(x-76,26)
    +1.45*sin(.096*x+.6)+.44*sin(.32*x)
  const rim=bell(y-fall-2.6,4.1)
  const hot=.13*bell(a-46,22)*bell(y+29,21)+.11*bell(x,22)*bell(y+16,14)
  const temple=ease(z,13,76)
  const heat=(.727+hot+.076*rim+.091*sin(x*.053+y*.042)+.035*sin(x*.11-y*.18))*temple*ease(y,-91,-56)
  const edge=Math.min(y-fall,85-y,z-22)
  const accent=.21*bell(a-80,23)+.31*bell(a-43,24)*bell(y+1,18)+.11*rim
  return [heat,accent*temple,edge/(7+11*bell(x+55,44))]
}

export function barComplexion(actor){
  actor.traverse(o=>{
    if(o.material!==complexion)return
    layerColors(o,'#ed846e',.795,'#75649b',.61)
    if(o.isSkinnedMesh)o.userData.orbit=true
  })
}

function ears(w){
  const studs=[]
  for(const s of [-1,1]){
    // The concha extends into the temporal plane. Its front edge turns
    // under at the tragus and the lobule leans toward the jaw.
    const q=Q(s*1.146,-.128,-s*.025)
    const ear=(x,y,z)=>{
      const lobe=ease(-y,2,21)
      return V(s*(x-3.86*lobe),y-4.82*lobe,z).applyQuaternion(q).add(V(91.6*s,-58,40.5)).toArray()
    }
    const loop=new T.CatmullRomCurve3([[-16,0],[-17,13],[-11,21],[-1,26],[11,25],[18,19],
      [21,11],[20,1],[17,-8],[10,-15],[-2,-20],[-12,-24],[-19,-23],[-21,-18],[-19,-7]]
      .map(([x,y])=>V(x,y,0)),true)
    const shape=w.mesh(skin,68,38,(u,v)=>{
      const p=loop.getPoint(u%1),r=sin(v*PI)
      const x=p.x*r,y=p.y*r
      const rim=4.65*bell(r-.825,.123)*ease(y,-21,-6)
      const cup=-4.79*bell(x+4,7.3)*bell(y+2,9)
      const fold=2.85*bell(x-3.2+.27*y,3.52)*bell(y-6,12)
      const lift=rim+cup+fold+2.61*bell(x+11,4.36)*bell(y+4,4.21)
      return ear(x,y,cos(v*PI)*(v<.5?10.7:21.3)+(v<.5?lift:0))
    })
    const draw=w.relief(shape,V(0,0,1).applyQuaternion(q))
    const stroke=(p,r,m=pen)=>draw(p.map(([x,y])=>ear(x,y,6)),r,m,1.23)
    // One decisive line through the concha, separate softer folds above.
    stroke([[-9,12],[-3,17],[6,20],[13,17],[16,12],[15,7],[11,7],[6,11]],1.36)
    stroke([[10,10],[5,13],[-1,9],[-5,7],[-5.8,2],[-11,.6],[-11.3,-5],[-6,-9],[2,-8]],1.79)
    stroke([[-4,6],[2,5],[3,2],[1,-.7],[-1,-1.94]],1.37)
    stroke([[7,-8],[13,-5],[16,-.1]],1.28)
    stroke([[10,17],[12,14],[14,13]],.91,soft)
    studs.push([s,V(...ear(-16.2,-19.3,6.5))])
  }
  // Keep both lobes on the skull. Each hanging cluster has a pivot
  // at its own piercing, including the one hidden in the opening shot.
  for(const [side,stud] of studs)pendant(w,side,stud)
}
function pendant(w,s,stud){
  const joint=s>0?'Earring':'Earring opposite'
  w.joints[joint].position.copy(stud)
  w.bind(joint)
  const q=Q(s*1.135,-.12,-s*.082)
  const local=(x,y,z)=>V(s*x,y,z).applyQuaternion(q).toArray()
  w.joints[joint].userData.hangingAxis=local(0,-1,0)
  const honey=ink('#f8be62'),copper=ink('#714736')
  w.sweep(brass,[local(0,0,-4),local(0,0,2),local(1,-6,2),local(1,-23,1)],[1,1.25,.81,.96])
  w.bead(pen,local(0,0,2),[3.93,4.2,2.79],q)
  w.bead(brass,local(0,0,3.2),[2.91,3.15,2.6],q)
  w.bead(white,local(-.71,1.1,5.43),[.91,.94,.37],q)
  for(const [x,y,k,phase] of [[1,-7.8,.69,-.12],[3,-15,1.12,.37],[-1,-23.4,1.06,.13]]){
    const petal=(a,v,back=false)=>{
      const r=k*(4.82+1.44*cos(4*a+.28)+.28*sin(3*a))*v
      return local(x+r*cos(a+phase),y+r*sin(a+phase),1+(back?-1:1)*k*(3.71-3.5*v))
    }
    for(const back of [true,false])w.mesh(brass,40,5,(u,v)=>petal(tau*u,v,back))
    w.line(Array.from({length:33},(_,i)=>petal(tau*i/32,1)),[1.21,.94,1.18,.88,1.17],pen,1)
    w.bead(honey,local(x-.42,y+.33,1+3*k),[1.88*k,2.06*k,1.22*k],q)
    w.line([petal(.51,.91),petal(.51,.49),petal(.51,.28)],1.32,white)
    w.line([petal(4.63,.94),petal(4.63,.67),petal(4.63,.41)],1.22,copper)
  }
}

export const barCranium=(u,v)=>barScalp(PI*(u<=.75?u/.75-.5:4*u-2.5),-124+234*v)

export function barFace(w,setScalp){
  w.bind('Head')
  const head=w.joints.Head,origin=head.getWorldPosition(V())
  head.userData.headOrigin=origin.toArray()
  const face=w.mesh(complexion,236,184,barCranium)
  setScalp(face)
  paintLayers(face,(x,y,z)=>blush(x-origin.x,y-origin.y,z-origin.z))
  const fp=(x,y,d=0)=>[x,y,depth(x,y)+d]
  const direct=barEyes({head,skin:complexion,field:blush,depth})
  function draw(path,width=1.06,mat=pen,d=2.15,detail=true){
    const curve=new T.CatmullRomCurve3(path.map(([x,y])=>V(x,y,0)))
    w.line(curve.getPoints((path.length-1)*4).map(({x,y})=>fp(x,y,d)),width,mat,1,detail)
  }
  for(const s of [-1,1]){
    const l=(p,...args)=>draw(p.map(([x,y])=>[x*s,y]),...args)
    l([[31,23],[36,26.8],[44,29],[56,27.8],[66,24],[73,18]],[.39,2.49,2.6,2.02,1.47,.15],lash,4,false)
    l([[29,26],[38,30.41],[46,30.2],[56,28.8]],1.32,pen,3.83,false)
    l([[35,9],[43,11.6],[52,8],[59,3],[64,-3]],1.18,pen,3.2,false)
    const nose=viewDrawing(head,soft,'Nasal plane '+s,{side:s,from:-12,to:44,fade:18,fixedWidth:true})
    nose.path((x,y,d)=>fp(s*x,y,d*.48),[[5.8,-35.8],[8.4,-34.66],[10.67,-34.57],[11.93,-35.4]],.96)
    nose.path((x,y,d)=>fp(s*x,y,d*.55),[[6.7,-7.3],[7.4,-17.5],[8.61,-23.11]],[.46,.64,.37])
    nose.path((x,y,d)=>fp(s*x,y,d*.48),[[12.3,-29.16],[13.32,-33.25],[11.63,-36.49]],.69)
    nose.finish()
    const point=viewDrawing(head,pen,'Nostril '+s,{side:s,from:24,to:90,fade:14,fixedWidth:true})
    point.path((x,y,d)=>fp(s*x,y,d*.48),[[7.11,-36.18],[8.32,-35.73],[9.21,-35.96]],1.17)
    point.finish()
    // A short return of the pen under the far eye while the two
    // contours almost coincide. Tie it to the same orbit as the lids.
    const edge=viewDrawing(head,pen,'Cheek return '+s,{side:s,from:36,to:58,fade:8,fixedWidth:true})
    edge.path((x,y,d)=>fp(-s*x,y,.67*d),[[65,-12.25],[63.5,-16],[62,-21],[59.5,-26],[55.3,-32],[43.1,-37.86]],
      [.15,1.24,1.46,1.31,.95,.46])
    edge.finish().userData.orbit=true

    const cheek=viewDrawing(head,soft,'Lashes '+s,{side:s,from:53,to:122,fade:23,fixedWidth:true})
    cheek.path((x,y,d)=>fp(s*x,y,d),[[47,-31],[48,-28],[49,-26]],.63)
    cheek.path((x,y,d)=>fp(s*x,y,d),[[51,-30],[52,-27],[53,-25]],.77)
    cheek.finish()
  }
  draw([-22,-21,-19,-17,-15,-11,-7,-1,5,10,13,16].map(x=>[x,lipLine(x)-1.47]),
    [.37,1.31,1.11,.99,1.24,.21],pen,1.27)
  draw([[-14,-53],[-13,-53.7],[-12,-54.37]],1.11,pen,1.35)
  ears(w)
  return (open,x,y,tracking)=>{
    // The long side glance belongs to the resting expression. When
    // following a target the chin stays on the hand, so ease the extra
    // yaw into the sockets instead of pinning the irises to the corners.
    const turn=tracking?.764*Math.tanh(2.735*x):T.MathUtils.clamp(-.87+4.27*x,-1,1)
    direct(open,turn,(tracking?-18.72:-12)*y)
  }
}
