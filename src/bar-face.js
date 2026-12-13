import {profile} from './humanoid.js'
import {V,PI,sin,cos,abs,bell,Q,tau} from './boss-tools.js'
import * as T from 'three'
import {skin,pen,soft,brass,white} from './bar-rig.js'
import {ink,paint,paintLayers,layerColors} from './paint.js'
import {drawEyes,eyeControls} from './portrait-eyes.js'
import {viewDrawing} from './view-lines.js'

// Head-local coronal sections. Keep the front plane broad at eye height,
// turn in below the ear and carry the chin out beyond the throat.
const skull=profile([
  [-124,.02,101,101,101],[-122,16,111,94,72],[-118,32,117,81,41],
  [-112,44,122,66,22],[-103,55,127,52,2],[-95,63,130,43,-22],[-83,76,129,26,-39],
  [-75,80,125,22,-47],[-69,83,127,19,-53],[-63,86,130,18,-58],
  [-59,88,129,17,-62],[-55,91,130,15,-69],[-49,93,125,12,-76],[-42,96,121,8,-85],[-33,98,118,3,-93],
  [-22,99,113,0,-102],[-11,100,109,-2,-111],[0,100,108,-4,-118],
  [17,100,110,-5,-122],[34,99,109,-5,-122],[60,94,102,-6,-112],
  [78,83,87,-7,-98],[90,68,73,-8,-80],[101,44,46,-9,-58],[107,22,21,-9,-41],
  [110,.02,-9,-9,-9]
])
function depth(x,y){
  const [w,front,side]=skull(y)
  const t=Math.min(1,abs(x)/w)
  const root=side+(front-side)*Math.sqrt(1-t**2.43)
  // Flatten each orbital plane toward the temple. This keeps the far
  // cornea broad enough to turn around the bridge in three-quarter views.
  const temple=bell(abs(x)-63,19)*bell(y,22)
  const orbit=bell(abs(x)-29,17)*bell(y,19)
  return root+6.9*temple-3.5*orbit+(1-t**6)*(13.2*bell(x,10)*bell(y+28,8.9)+
    7*bell(x,12)*bell(y+14,22)-2*bell(abs(x)-41,25)*bell(y+4,19)
    +2.45*bell(abs(x)-59,28)*bell(y+23,21))
}
export function barScalp(a,y,d=0){
  const [w,,side,back]=skull(y),x=w*sin(a)
  const z=cos(a)>=0?depth(x,y):side+(side-back)*cos(a)
  const jaw=9*T.MathUtils.smoothstep(-y,80,120)*(1-T.MathUtils.smoothstep(z,46,111))
  return [x+d*sin(a),y+jaw,z+d*cos(a)]
}


const complexion=paint('#f0c1ba',{region:'skin',shadow:'#eba38e',highlight:'#ffe9db',spec:.059})
const sclera=paint('#e1dfeb',{region:'detail',shadow:'#c2c4d7',spec:.06})
const lash=ink('#231925')

function blush(x,y,z){
  const a=abs(x)
  const fall=-24-25*bell(a-48,34)-1.6*sin(x*.081)
  const edge=Math.min(y-fall,89-y,z-36)
  const heat=(.95+.05*cos(x*.115))*T.MathUtils.smoothstep(z,36,62)
  return [heat,.26*bell(a-84,24),edge/6.3]
}

export function barComplexion(actor){
  actor.traverse(o=>{
    if(o.material===complexion)layerColors(o,'#ee8065',.811,'#75649b',.64)
  })
}

function ears(w){
  for(const s of [-1,1]){
    const q=Q(s*1.135,-.23,-s*.162)
    const ear=(x,y,z)=>V(s*x,y,z).applyQuaternion(q).add(V(98*s,-55,46)).toArray()
    const loop=new T.CatmullRomCurve3([[-16,2],[-12,13],[-5,21],[9,21],[19,14],[22,2],[16,-13],
      [2,-21],[-12,-24],[-20,-18]].map(([x,y])=>V(x,y,0)),true)
    const shape=w.mesh(skin,46,22,(u,v)=>{
      const {x,y}=loop.getPoint(u%1),r=sin(v*PI)
      const bowl=v<.5?2.04*bell(r-.82,.158)-3.21*bell(x*r+5,6)*bell(y*r,9):0
      return ear(x*r,y*r,10*cos(v*PI)+bowl)
    })
    const draw=w.relief(shape,V(0,0,1).applyQuaternion(q))
    const stroke=(p,r)=>draw(p.map(([x,y])=>ear(x,y,6)),r,pen,1.61)
    stroke([[-13,4],[-7,9],[0,16],[9,18],[17,10],[16,4],[13,2],[7,7],[5,12]],1.41)
    stroke([[1,8],[-2,6],[-8,6],[-9,0],[-15,-2],[-13,-11],[-6,-15],[2,-12]],1.27)
    stroke([[-9,3],[-3,4],[1,1],[1,-4],[-3,-5]],1.06)
    stroke([[8,-7],[14,-5],[17,0]],1.02)
    w.line([ear(-16,-23,4),ear(-21,-25,3),ear(-27,-29,0)],1.08,pen)
  }
  const gem=ink('#f8c35f')
  const anchor=V(87,-78,65)
  w.joints.Earring.position.copy(anchor)
  w.bind('Earring')
  const e=Q(1.19,-.167,-.239)
  const local=(x,y,z)=>V(x,y,z).applyQuaternion(e).toArray()
  w.sweep(brass,[local(1,7,-3),local(0,0,1),local(1,-15,0),local(-1,-24,0)],[1.3,1.1,1.4,.78])
  for(const [x,y,r] of [[0,1,3.92],[-2,-6,2.56],[4,-9,3.5],[-3,-13,3.47],[1,-18,4.31],[4,-23,3.24]]){
    w.bead(brass,local(x,y,2),[r*.87,r*1.18,r*.83],e)
    w.bead(gem,local(x-.67,y+.6,r*.74+2),[r*.49,r*.61,.68],e)
    w.bead(white,local(x-1,y+1.5,r*.78+2.68),[.72,.87,.34],e)
    w.line(Array.from({length:12},(_,i)=>local(x+r*.96*cos(tau*i/11),y+r*1.14*sin(tau*i/11),2.85)),.988,pen)
  }
}

export function barFace(w){
  w.bind('Head')
  const head=w.joints.Head,origin=head.getWorldPosition(V())
  const face=w.mesh(complexion,192,160,(u,v)=>barScalp((u-.5)*PI*2,-124+234*v))
  paintLayers(face,(x,y,z)=>blush(x-origin.x,y-origin.y,z-origin.z))
  const fp=(x,y,d=0)=>[x,y,depth(x,y)+d]
  // Both lids are the same cut. The cheek plane foreshortens the
  // farther opening as the head turns relative to the viewer.
  const aperture=profile([[0,-12,-7],[.067,-19.3,-1.06],[.20,-22.3,2.4],[.39,-22.1,3.32],
    [.595,-19.6,1.37],[.816,-15,-2.26],[.96,-10.72,-5.91],[1,-6.52,-6.52]])
  drawEyes({head,skin:complexion,field:blush,white:sclera,pen:lash,eyes:ink('#373040'),
    span:s=>s<0?[28,62]:[32.7,62.3],pupil:[5.27,12.1],
    forward:()=>44.16,travel:6.72,irisDrop:9.54,depth:(x,y)=>depth(x,y)+1.68,
    limits:(s,u)=>{
      const [lo,hi]=aperture(u)
      const pinch=s<0?1.45+1.47*sin(PI*u):0
      return [lo+pinch,hi+pinch*.46]
    },weight:.97,liner:2.11,rim:0,lashes:true})
  function draw(path,width=1.06,mat=pen,d=2.15,detail=true){
    const curve=new T.CatmullRomCurve3(path.map(([x,y])=>V(x,y,0)))
    w.line(curve.getPoints((path.length-1)*4).map(({x,y})=>fp(x,y,d)),width,mat,1,detail)
  }
  for(const s of [-1,1]){
    const l=(p,...args)=>draw(p.map(([x,y])=>[x*s,y]),...args)
    l([[26,25],[34,28],[44,29],[56,27.8],[66,24],[73,18]],[.39,2.49,2.6,2.02,1.47,.15],lash,4,false)
    l([[29,26],[38,30.41],[46,30.2],[56,28.8]],1.32,pen,3.83,false)
    l([[35,10],[43,11.6],[52,8],[59,3],[64,-3]],1.06,pen,3.2,false)
    if(s>0)l([[34,-23.7],[36,-22.4],[39,-22.6]],1.07,pen,2.4,false)
    l([[11,-31.7],[12,-33],[12,-34]],1.14)

    const cheek=viewDrawing(head,soft,'Lashes '+s,{side:s,from:53,to:122,fade:23,fixedWidth:true})
    cheek.path((x,y,d)=>fp(s*x,y,d),[[47,-31],[48,-28],[49,-26]],.63)
    cheek.path((x,y,d)=>fp(s*x,y,d),[[51,-30],[52,-27],[53,-25]],.77)
    cheek.finish()
  }
  draw([[-26,-64],[-21,-62.1],[-12,-61.4],[-3,-61.5],[7,-62.3],[15,-65.1]],
    [.16,1.35,1.18,1.07,1.45,.2],pen,2.8)
  draw([[-10,-71],[-4,-71.6],[2,-72.6]],.83,soft)
  draw([[-1,-28],[0,-29]],1.16,soft,1.67)
  ears(w)
  const direct=eyeControls(head)
  return (open,x,y)=>direct(open,T.MathUtils.clamp(-.7+4.54*x,-1,1),-12*y)
}
