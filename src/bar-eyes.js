import * as T from 'three'
import { figureBuilder,profile } from './humanoid.js'
import { ink,paint,paintLayers } from './paint.js'
import { V,mix,sin,cos,tau,bell,sat } from './boss-tools.js'
import { viewDrawing } from './view-lines.js'

const {clamp,smoothstep}=T.MathUtils
const sclera=paint('#dad9e8',{region:'detail',shadow:'#b1aecd',spec:.025,seamInk:.18})
sclera.userData.sclera=true
const lash=ink('#251924'),irisColor=ink('#34273a')
const glare=ink('#fffdfd'),shade=ink('#736987'),pupil=ink('#190f1e')

// Both orbits turn away from the bridge. A quadratic cap lets a moving
// pupil follow the exact front surface with a single affine transform.
export function barCornea(x,y){
  const u=Math.abs(x)-45,h=y+10
  return 96.45-.376*u-.103*h-.0036*u*u-.006*h*h
}

const corner=29.61,span=33.71
const aperture=profile([
  [0,-16.1,-16.1],[.039,-19.1,-9.6],[.107,-21.8,-1.1],[.182,-22.67,1.44],
  [.314,-23.06,1.96],[.512,-21.53,1.17],[.726,-18.8,-1.36],
  [.884,-14.9,-4.39],[.965,-10.69,-7.06],[1,-8.58,-8.58]
])
function lid(t,upper,shut){
  const [lo,hi]=aperture(t)
  return shut?lo+.076*(hi-lo):upper?hi:lo
}
export function barEyes({head,skin,field,depth}){
  const {patch,finish}=figureBuilder('Mina eyes')
  const poses=[],eyes=[]
  for(const s of [-1,1]){
    const upper=head.getObjectByName('Lid'+s)
    const iris=new T.Group(),lower=new T.Group()
    iris.name='Iris'+s
    iris.userData.inkFill=true
    lower.name='Rim'+s
    iris.matrixAutoUpdate=false
    head.add(iris,lower)
    eyes.push({s,iris})
    const point=(t,y,d)=>{
      const x=s*(corner+span*t)
      return V(x,y,depth(x,y)+d)
    }
    // A single stroke bears down at the far corner in three-quarter
    // views, then disappears as the silhouette crosses the bridge.
    const accent=viewDrawing(head,lash,'Lower sweep '+s,{side:-s,from:21,to:70,fade:17})
    // At the far corner the pen doubles back from the upper lash
    // around the canthus. Leave the outer third almost dry.
    accent.path((t,y)=>point(t,y,3.61).toArray(),
      [[.25,2.76],[.146,2.38],[.082,-.78],[.034,-6.71],[.011,-12.44],
       [.014,-16.9],[.054,-21.03],[.155,-23.87],[.33,-24.1],[.56,-22.35],[.77,-17.75],[.965,-10.72]],
      [.46,2.19,2.44,2.12,1.64,1.42,1.11,.69,.29])
    const cornerInk=accent.finish()
    cornerInk.userData.orbit=true
    eyes.at(-1).cornerInk=cornerInk
    patch(head,sclera,60,16,(u,v)=>point(u,mix(...aperture(u),v),1.12),
      false,(_,u,v)=>.72*smoothstep(v,.76-.22*bell(u-.23,.26),.9)+.25*bell(u-.045,.08))
    // Upper and lower folds return into the cheek and brow. Their inner
    // rims travel to a common seam when blinking. Only the liner follows
    // the full arc, keeping the white of the eye free of a lower outline.
    for(const top of [false,true]){
      const root=top?upper:lower,sign=top?1:-1
      const closed=new Map()
      function fold(m,n,h,at){
        if(!closed.has(m))closed.set(m,[])
        const target=closed.get(m)
        patch(root,m,n,h,(u,v)=>{
          target.push(...at(u,v,true))
          return at(u,v,false)
        })
      }
      fold(skin,64,10,(u,v,shut)=>{
        const t=u*1.55-.275
        const atEdge=lid(t,top,shut)
        const away=lid(t,top,false)+sign*(top?16.1:11.82)
        const y=mix(atEdge-sign*.12,away,v)
        const ends=smoothstep(Math.min(u,1-u),.046,.19)
        // Hold the moving lid in front of the sclera all the way to
        // the original lash line. A deeper roll on the closed drawing
        // compensates the linear morph's chord over the convex cornea.
        const edge=sign*(y-lid(t,top,false))
        const turn=smoothstep(edge,-.6,top?15:11.6)
        const height=(top?2.42:1.87)+(shut&&top?1.23:0)+.029*sin(v*Math.PI)
        const lift=height*ends*(1-turn)-.21*turn-.29*(1-ends)
        return point(t,y,lift)
      })
      poses.push({root,closed})
      if(!top){
        // Fasten the short tear-duct mark to the moving lower margin.
        fold(lash,15,3,(u,v,shut)=>{
          const t=.038+.191*u
          const w=sin(Math.PI*u)**.68
          const press=lid(.146,false,shut)-.41-(1.51-1.12*shut)*(1-u)**4
          return point(t,press+.43*u+(v-.54)*w*2.06,3.1)
        })
        continue
      }
      // A loaded nib presses just inside the arch and flicks past the
      // outer corner. Its width relaxes a little on a closed eye.
      const line=profile([[-.023,0,.02],[.039,.62,2.18],[.146,.56,5.85],[.29,.63,5.01],
        [.53,.43,3.96],[.8,.06,3.41],[.955,-.29,3.38],[1,-.58,2.68],[1.05,-.61,1.67],[1.101,.91,.02]])
      fold(lash,76,4,(u,v,shut)=>{
        const t=mix(-.023,1.101,u)
        const [lift,r]=line(t)
        const y=lid(t,true,shut)+lift+(v-.45)*r*(shut?.72:1)
        return point(t,y,3.06+.43*sin(Math.PI*v)+(shut?1.16:0))
      })
      // Three short individual taps and a lifted tail. Vary both the
      // curvature and pressure instead of repeating a comb of lashes.
      for(const [t,x,dy,w] of [[.096,-4.3,4.73,1.22],[.157,-3.45,6.07,1.6],
        [.231,-2.03,5.1,1.12],[.954,3.41,2.26,1.03],[1.015,1.51,3.17,1.09]]){
        fold(lash,11,2,(u,v,shut)=>{
          const h=.42+.58*u
          const a=t+(x*u*(1.48-.48*u)+w*(2*v-1)*(1-u*u))/span
          const y=lid(t,true,shut)+dy*u*h*(shut?.37:1)
          return point(a,y,3.6+1.38*u+(shut?1.16:0))
        })
      }
    }
    // Keep the pupil round under the closing lid. The upper part is
    // hidden by the actual fold, including in profile and during a blink.
    const dab=(m,dx,dy,rx,ry,d)=>{
      patch(iris,m,30,5,(u,v)=>{
        const y=dy+ry*v*sin(tau*u)
        const x=dx+rx*v*cos(tau*u)*(1-.13*smoothstep(-y,2,12))
        return V(x,y,d-.0036*x*x-.006*y*y)
      },true)
    }
    dab(lash,0,0,5.88,13.55,1.33)
    dab(irisColor,0,-.5,4.67,11.42,1.54)
    dab(pupil,0,1.74,3.16,8.07,1.76)
    dab(shade,-1.37,-7.29,.93,1.69,1.92)
    dab(glare,1.27,.88,1.4,1.92,2.03)
  }
  finish()
  const folds=[]
  for(const {root,closed} of poses)for(const mesh of root.children){
    const g=mesh.geometry
    if(mesh.material===skin)paintLayers(g,field)
    g.morphAttributes.position=[new T.Float32BufferAttribute(closed.get(mesh.material),3)]
    mesh.updateMorphTargets()
    folds.push(mesh)
  }
  return (open,side,lift)=>{
    const shut=sat(1-open)
    for(const mesh of folds)mesh.morphTargetInfluences[0]=shut
    for(const {s,iris,cornerInk} of eyes){
      cornerInk.userData.inkWindow.pressure=smoothstep(open,.27,.94)
      const x=s*(corner+span*.5)+clamp(side,-1,1)*7.94
      const y=-8.4+lift
      const z=barCornea(x,y)-.52*shut
      const dx=-s*(.376+.0072*(Math.abs(x)-45)),dy=-.103-.012*(y+10)
      iris.matrix.set(1,0,0,x,0,1,0,y,dx,dy,1,z,0,0,0,1)
      iris.matrixWorldNeedsUpdate=true
      iris.visible=open>.042
    }
  }
}
