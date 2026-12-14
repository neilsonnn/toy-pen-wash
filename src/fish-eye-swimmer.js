import * as T from 'three'
import { figureBuilder, profile, point as P } from './humanoid.js'
import { paint, ink, paintLayers, layerColors, glazeColor } from './paint.js'
import { markDelayed } from './orbit-cards.js'

const {sin,cos,sqrt,PI,abs,exp}=Math,tau=2*PI
const ease=T.MathUtils.smoothstep
const wash=(color,shadow,region='cloth',seamInk=.75)=>paint(color,{shadow,region,seamInk,spec:.06})
const silk=wash('#fffdf5','#c2d3e5')
const sleeveWash=wash('#fffdf5','#c7d6e9')
const legWash=wash('#fffdf5','#c7d6e9')
const pearl=wash('#fffef9','#c4dbed','cloth',.1)
const face=wash('#fffdf7','#c6d9e9','skin')
const fringe=wash('#a2bfe1','#6884af','hair',.57)
const darkHair=wash('#4a5d7e','#313e58','hair')
const blue=wash('#88a9d6','#6481ad','hair',.6)
const blueDark=wash('#7795be','#496e94','hair')
const gold=wash('#ffc01c','#e89712','light',.2)
const amber=wash('#bf620a','#783900','detail',.12)
const fleck=ink('#fffef3')
const honey=wash('#ffef6c','#ffaf13','light',0)
const pen=ink('#252039'),iris=ink('#351a18'),faint=ink('#534967')

// Coordinates local to the head, before the whole figure lists in the current.
function portrait(tools,head){
  const {patch,ball,stroke,fixedStroke,bone}=tools
  const skull=profile([[-58,0,23,22],[-55,10,32,14],[-46,21,39,9],[-32,31,43,-3],[-10,41,45,-24],
    [12,47,45,-42],[34,46,36,-41],[51,35,27,-31],[60,0,-4,-5]])
  function skin(x,y,z=0){
    const [w,f,b]=skull(y)
    const base=(f+b)/2
    const ridge=3.6*exp(-((x/3)**2+((y+16)/5)**2))
    return P(x,y,base+(f-base)*sqrt(Math.max(0,1-(x/(w||1))**2))+ridge+z)
  }
  patch(head,face,72,52,(u,v)=>{
    const y=118*v-58,[w,f,b]=skull(y),x=w*sin(tau*u)
    return cos(tau*u)>0?skin(x,y):P(x,y,(b+f)/2+(f-b)/2*cos(tau*u))
  },true)
  const line=(pts,w=.61,m=pen)=>stroke(head,m,pts.map(([x,y])=>skin(x,y,1.2)),w)
  line([[-38,-14],[-32,-26],[-26,-37],[-16,-50],[-2,-57],[14,-52],[24,-41],[31,-29]],.78)
  line([[1,-11],[.4,-14],[2,-16]],.79)
  line([[3,-18],[3.8,-19],[2,-21]],.6)
  line([[-2,-31],[.2,-30.7],[2,-31.4]],.7)
  line([[-6,-29],[-5,-29.4]],.54)
  const lids=[],pupils=[],pendants=[],closed=[]
  for(const s of [-1,1]){
    ball(head,face,42*s,-10,9,6,12,6)
    stroke(head,pen,[[40*s,-4,13],[46*s,-5,13],[45*s,-13,14],[42*s,-16,13]],.69)
    stroke(head,faint,[[41*s,-6,15],[43*s,-8,15],[41*s,-11,15]],.66)
    const earring=bone('Pendant '+s,head,33*s,-17,29)
    pendants.push(earring)
    stroke(head,faint,[[32*s,-12,28],[35*s,-15,30],[33*s,-18,30]],.75)
    ball(earring,gold,0,0,1,1.64,1.9,1.73)
    stroke(earring,pen,[[0,1,2],[-s,-1,2],[-s,-6,3],[-2*s,-11,4]],.85)
    ball(earring,pearl,-2*s,-12,4,2.3,4.45,2.3)
    stroke(earring,faint,[[-2*s,-8,5],[-4*s,-11,4],[-3.4*s,-15,4],[-2*s,-16,5]],.69)
    const lid=bone('Eyelid '+s,head,22*s,-2,0)
    const shut=bone('Closed lashes '+s,head,0,0,0)
    closed.push(shut)
    const lashLine=pts=>pts.map(([x,y])=>skin(s*(22+x),y,1.8))
    fixedStroke(shut,pen,lashLine([[-12,-2],[-7,-4],[0,-6],[8,-5],[14,-2],[17,1]]),1.02)
    fixedStroke(shut,pen,lashLine([[7,-5],[12,-5.5],[16,-4]]),.72)
    const pupil=bone('Iris '+s,lid,0,0,0)
    lids.push(lid)
    pupils.push(pupil)
    const eye=(x,y,z=0)=>{
      const p=skin(s*(22+x),-2+y,2+z)
      return p.sub(lid.position)
    }
    function lens(parent,m,rx,ry,dz,offset=0){
      patch(parent,m,36,7,(u,v)=>eye(rx*v*sin(u*tau),offset+ry*v*cos(u*tau),dz+1-v*v),true)
    }
    lens(lid,pearl,10.6,9.45,.24)
    lens(pupil,amber,8.55,9.5,1.2)
    lens(pupil,gold,7.75,8.67,2,-.4)
    lens(pupil,honey,6.19,4.54,3.3,-3.35)
    lens(pupil,iris,1.75,2.39,4.4,1.27)
    ball(pupil,fleck,...eye(-1.73*s,3.36,6).toArray(),.81,.84,.83)
    ball(pupil,fleck,...eye(3.3,-4.68,4.7).toArray(),.6,1.18,.61)
    const lash=(pts,r=.77,m=pen)=>fixedStroke(lid,m,pts.map(([x,y])=>eye(x,y,3)),r)
    lash([[-11,0],[-9,5],[-5,9],[2,10.3],[8,8.8],[12,5],[14,5.1]],1.11)
    lash([[-9,4],[-5,10],[2,11.5],[9,10],[12,7.6]],1.21)
    lash([[-12,3],[-8,10.1],[-2,13.2],[4,13.3]],.62,faint)
    lash([[-5,-9],[1,-9.7],[8,-7],[11,-3]],.7)
    lash([[-12,-.2],[-12,5],[-9,8]],.64,faint)
    for(const [x,y,dx,dy] of [[-2,10,1,5],[1,10,2,7],[4,10,4,6],[7,9,4,5],[9,8,6,5],[11,6,7,3],[12,4,5,2]]){
      lash([[x,y],[x+.54*dx,y+.3*dy],[x+dx,y+dy]],.74)
    }
    lash([[9,-5],[13,-6],[15,-4]],.83)
    lash([[7,-8],[11,-9],[14,-7]],.64)
    line([[10*s,15],[19*s,18],[29*s,19],[36*s,16]],.86)
  }
  // Keep the bob blue all the way around. The green light is on the cornea.
  ball(head,darkHair,2,15,-19,51,51,40,58)
  patch(head,fringe,80,34,(u,v)=>{
    const a=tau*u
    const edge=1.92-.81*ease(1-cos(a),.19,.69)
    const theta=PI+(edge-PI)*v
    return P(53*sin(a)*sin(theta),11-58*cos(theta),-4+55*cos(a)*sin(theta))
  },true)
  // Weighted locks and the pen contours along them share the same
  // roots. The stiffness falls off towards each tip. Two currents
  // travel in different directions, giving each wisp its own delayed arc.
  const origin=head.getWorldPosition(P())
  const rigid=tools.bind(head.name)()[0]
  const locks=[]
  function lock(m,path,r,swing=.1,edge=0,accent=false){
    const points=path.map(([x,y,z])=>{
      // Curl the blue fan down from the crown with a softer lower edge.
      const drift=m===fringe?0:ease(-x,45,86)
      return P(x-5*drift,y-11*drift,z)
    })
    const first=points[0],tip=points.at(-1)
    const label='Lock '+locks.length
    const root=bone(label,head,...first.toArray())
    const current=tools.bind(label)()[0]
    const axis=tip.clone().sub(first)
    axis.divideScalar(axis.lengthSq())
    const spline=new T.CatmullRomCurve3(points)
    const bind=p=>{
      const t=p.clone().sub(origin).sub(first).dot(axis)
      return [rigid,current,ease(t,.14,1)]
    }
    locks.push({root,swing,phase:tip.y*.058-tip.x*.027,blue:m===blue||m===blueDark})
    const point=(u,v)=>{
      const p=spline.getPoint(v),t=spline.getTangent(v)
      const side=P(-t.y,t.x,0).normalize(),deep=t.cross(side)
      const size=r*(.005+sin(PI*v)**.67*(1.09-.28*v))
      return p.addScaledVector(side,size*cos(u*tau)).addScaledVector(deep,size*.57*sin(u*tau)).add(origin)
    }
    patch(bind,m,16,27,point,true)
    function strand(a,start,end,w,mat){
      const path=Array.from({length:13},(_,i)=>{
        const t=start+(end-start)*i/12
        return point(a+.024*sin(t*PI),t).add(P(0,0,.67))
      })
      stroke(bind,mat,path,w)
    }
    strand(edge,.17,1,r>6?.66:.48,m===fringe?pen:faint)
    if(accent)strand(.32,.53,.99,.54,pen)
    if(m!==fringe&&r>7)strand(.23,.38,.88,.56,faint)
    if(edge>.3&&r>6)strand(.21,.3,.56,.47,fleck)
  }
  // Broad shapes carry the silhouette, with a second sweep of strands
  // moving across the ear. Leave dark wedges between the split ends.
  ball(head,blue,-45,17,-9,34,41,29,38)
  const train=[
    [[1,59,-4],[-27,66,1],[-63,52,6],[-91,41,7],[-100,49,12]],
    [[0,56,2],[-34,57,5],[-61,49,11],[-78,50,12],[-86,58,15]],
    [[-4,53,3],[-42,52,12],[-80,40,11],[-102,23,16],[-102,8,18]],
    [[-3,56,5],[-40,54,16],[-72,34,21],[-94,17,15],[-96,-1,14]],
    [[-17,49,-3],[-38,41,22],[-63,29,23],[-84,7,11],[-84,-12,8]],
    [[-29,37,-2],[-45,30,20],[-62,16,21],[-74,0,17],[-69,-17,14]],
    [[-35,30,-1],[-43,23,18],[-57,4,20],[-62,-14,13],[-54,-25,8]],
    [[-33,12,-8],[-49,9,9],[-61,-10,15],[-52,-21,20],[-42,-13,20]],
    [[-2,64,4],[-39,53,21],[-52,19,25],[-44,-3,23],[-34,-11,24]],
    [[-42,31,8],[-47,9,26],[-46,-6,22],[-37,-21,27],[-46,-33,26]],
  ]
  train.forEach((p,i)=>lock(i===6?blueDark:blue,p,[7,6,12,14,15,13,11,6,11,4][i],.084+.021*(i%3),i%3?.14:.34,i===6))
  lock(blue,[[-30,52,3],[-67,49,14],[-90,60,12],[-89,68,11],[-77,71,13]],1.57,.17)
  lock(blue,[[-62,42,8],[-97,33,13],[-110,17,15],[-99,4,20]],2.1,.21)
  lock(blue,[[-18,41,18],[-56,19,24],[-59,-2,22],[-48,-17,24],[-43,-19,24]],9,.118,.08)
  lock(blue,[[-38,20,14],[-47,4,23],[-50,-13,25],[-38,-19,22],[-33,-13,23]],3.4,.123,.15)
  lock(blue,[[-37,23,11],[-53,6,25],[-57,-16,29],[-50,-17,28],[-49,-12,24]],3.4,.113,.38)
  lock(blue,[[-17,45,21],[-49,32,24],[-66,13,25],[-74,2,22],[-77,-16,18]],7.2,.081,.38)
  lock(blue,[[-38,48,21],[-60,39,25],[-78,24,23],[-90,6,18]],5,.106,.14)
  lock(blue,[[-45,-4,21],[-53,-20,16],[-40,-28,20],[-43,-35,22]],2.1,.15)
  // Interrupted bangs end at slightly different heights above the eyes.
  // Use asymmetric tapered cuts and leave slivers of forehead exposed.
  for(const [x,y,w,dx,phase] of [[-41,10,7,4,.41],[-31,15,7,2,.05],
    [-16,12,8,-4,.41],[-9,13,6,-3,.04],[4,9,10,3,.36],[13,15,5,6,.42],
    [20,16,7,6,.09],[31,16,8,5,.34],[38,7,6,5,.08],[36,-14,6,11,.08]]){
    const d=53*sqrt(1-(x/54)**2)
    lock(fringe,[[1,67,15],[x*.62,51,44-abs(x)*.23],[x+dx,28,d+2],[x,y,d+1]],
      w,.054+.01*(x%3),phase,w>7)
  }
  lock(fringe,[[2,64,17],[-10,45,45],[-5,26,54],[1,13,53]],4.6,.048,.15)
  lock(fringe,[[9,56,30],[26,46,40],[24,23,50],[17,14,49]],4.5,.08,.27)
  lock(fringe,[[27,52,9],[46,35,23],[51,12,19],[45,-5,23],[36,-10,25]],8,.082,.11,true)
  lock(fringe,[[37,40,13],[53,22,10],[56,6,12],[51,-7,19]],5,.109,.38)
  lock(fringe,[[41,14,16],[44,0,25],[41,-10,27],[33,-14,29]],5.4,.15,.27)
  lock(fringe,[[46,9,9],[49,-8,14],[43,-16,20],[37,-17,22]],4,.13,.38)
  lock(blue,[[-22,47,28],[-43,22,29],[-39,4,27],[-33,-2,25]],5,.105,.18)
  return t=>{
    for(const {root,swing,phase,blue} of locks){
      const pulse=sin(2*t+phase)+.39*sin(5*t+1.46*phase)
      root.rotation.z=swing*pulse
      root.rotation.y=swing*.54*cos(3*t+phase)
      root.rotation.x=(blue?.078:.031)*sin(3*t+phase+1)
    }
    pendants.forEach((n,i)=>n.rotation.z=.19+.15*sin(3*t+.41*i))
    const blink=1-ease(abs(((t*2+1.3)%PI)-PI/2),.052,.146)
    lids.forEach((n,i)=>{
      n.scale.y=.955-.7*blink
      n.visible=blink<.6
      closed[i].visible=!n.visible
    })
    pupils.forEach((n,i)=>{
      n.position.x=.85*sin(t*2)+.38-.52*i
      n.visible=blink<.6
    })
  }
}

export function swimmer(){
  const tools=figureBuilder('Swimmer')
  const {bone,base,patch,stroke,finish,gradient}=tools
  const hips=bone('Hips',base,-22,-223,0)
  const spine=bone('Spine',hips,-9,71,0)
  const chest=bone('Chest',spine,5,50,0)
  const neck=bone('Neck',chest,9,34,0)
  const head=bone('Head',neck,18,68,0)
  const animateHead=portrait(tools,head)
  const body=gradient([[-239,'Hips'],[-161,'Spine'],[-106,'Chest'],[-67,'Neck'],[-43,'Head']])
  function shell(rows,space,ranges,material=silk){
    const n=40
    const fit=profile(rows)
    patch(space,material,n,rows.length*5,(u,v)=>{
      const y=T.MathUtils.lerp(rows[0][0],rows.at(-1)[0],v)
      const [x,z,w,d]=fit(y)
      return P(x+w*sin(u*tau),y,z+d*cos(u*tau))
    },true)
    // Keep the side marks near the grazing edge of each ring. Their
    // endpoints and control points travel in the same weights as the suit.
    for(const [s,lo,hi,column] of ranges){
      const path=Array.from({length:16},(_,i)=>{
        const y=T.MathUtils.lerp(lo,hi,i/15),[x,z,w,d]=fit(y)
        return [x+s*w*column,y,z+d*sqrt(1-column*column)+1.1]
      })
      stroke(space,pen,path,.84)
    }
  }
  shell([[-251,-18,-5,0,0],[-243,-21,0,29,19],[-225,-23,0,44,26],[-196,-29,0,36,22],
    [-179,-32,0,34,23],[-149,-33,0,42,29],[-130,-29,2,49,33],[-108,-29,0,51,26],
    [-87,-24,-2,50,22],[-78,-20,-2,38,16],[-69,-17,-1,23,15],[-51,-13,-2,17,15],[-27,-8,-4,12,10],[-19,-6,-6,0,0]],body,[[-1,-228,-153,.96],[1,-218,-125,.976],[1,-131,-79,.88],[-1,-93,-66,.91]])
  const limbs=[]
  for(const s of [-1,1]){
    const pos=(i,w)=>i+w*s
    const name=String(s)
    const arm=bone('Arm'+name,chest,s*48,3,-1)
    const elbow=bone('Elbow'+name,arm,s*1,-87,-3)
    const hand=bone('Hand'+name,elbow,-2*s,-84,0)
    const thigh=bone('Thigh'+name,hips,s*20,-9,0)
    const knee=bone('Knee'+name,thigh,5*s,-118,4)
    const ankle=bone('Ankle'+name,knee,0,-121,-24)
    limbs.push({s,arm,elbow,hand,thigh,knee,ankle})
    const sleeve=gradient([[-275,hand.name],[-243,elbow.name],[-202,elbow.name],[-168,arm.name],[-124,arm.name],[-80,'Chest']])
    const cover=(rows,strokes=[])=>shell(rows,sleeve,strokes,sleeveWash)
    cover([[-296,pos(-20,49),4,0,0],[-289,pos(-22,49),2,8,4],[-282,pos(-23,48),2,9,6],
      [-266,pos(-26,48),0,7,7],[-226,pos(-31,49),-2,12,12],[-187,pos(-32,52),-4,11,12],
      [-138,pos(-32,52),-4,14,16],[-101,pos(-26,47),-1,17,18],[-87,pos(-27,40),-1,13,13],[-81,pos(-27,38),-1,0,0]],[[s,-250,-99,.976],[-s,-184,-127,.993],[-s,-265,-210,.965]])
    // A softened turn at the wrist. Each successive finger curls
    // farther towards the leg and has a shorter last joint.
    const cuff=(u,y,z)=>[pos(-22,49+u),y,z]
    stroke(sleeve,faint,[cuff(-6,-271,5),cuff(0,-273,8),cuff(5,-272,6)],.63)
    for(let finger=0;finger<4;finger++){
      const x=pos(-22,49+(finger-1.5)*4.15)
      const y=-310+[2,0,3,6][finger],curl=5.1+.66*finger
      cover([[y,x-curl*s,8,0,0],[y+2,x-(curl-.6)*s,7,1.46,1.53],
        [y+6,x-(curl-2)*s,5,1.87,1.83],[-294,x-s,3,2.1,2.1],
        [-287,x,2,2.35,2.4],[-281,x,2,0,0]])
      stroke(sleeve,pen,[[x-1.7*s,-286,5],[x-2.9*s,-295,5],[x-curl*s,y+3,8]],.58)
    }
    cover([[-294,pos(-22,35),7,0,0],[-291,pos(-22,36),6,2.3,2],[-283,pos(-22,38),4,2.9,3],
      [-278,pos(-22,42),4,4,4],[-271,pos(-22,45),2,0,0]])
    stroke(sleeve,faint,[cuff(-4,-275,7),cuff(-9,-282,8),cuff(-10,-289,7)],.62)
    const leg=gradient([[-477,ankle.name],[-431,knee.name],[-368,knee.name],[-334,thigh.name],[-251,thigh.name],[-211,'Hips']])
    shell([[-486,pos(-12,24),-44,0,0],[-472,pos(-14,24),-33,10,24],[-449,pos(-15,24),-22,9,11],[-391,pos(-15,24),-4,15,16],[-352,pos(-14,24),3,14,16],[-296,pos(-16,21),1,19,20],[-249,pos(-20,20),0,23,25],[-228,pos(-22,19),0,20,17],[-217,pos(-22,18),0,0,0]],leg,[[s,-338,-244,.933],[-s,-330,-239,.972]],legWash)
    if(s<0){
      stroke(leg,pen,[[-33,-249,25],[-31,-269,22],[-25,-281,19],[-21,-299,19]],.71)
      stroke(leg,faint,[[-23,-322,19],[-28,-326,19],[-28,-331,19]],.61)
    }
    const line=pts=>stroke(body,faint,pts.map(([x,y,z])=>[-24+x*s,y,z]),.62)
    line([[7,-98,25],[12,-91,23],[28,-88,21],[39,-88,15]])
    line([[16,-158,28],[24,-157,25],[29,-154,23]])
    line([[29,-180,19],[29,-192,19],[32,-199,16]])
  }
  stroke(body,pen,[[-23,-201,26],[-24,-205,26],[-26,-206,26]],.7)
  stroke(body,pen,[[-34,-71,11],[-23,-77,16],[-10,-75,15],[1,-70,9]],.7)
  stroke(body,faint,[[-4,-231,24],[-12,-238,24],[-23,-241,22],[-34,-238,23]],.7)
  stroke(body,faint,[[-9,-179,20],[-6,-175,21],[-8,-169,20],[-12,-170,21],[-9,-179,20]],.6)
  stroke(body,pen,[[-12,-118,31],[-12,-126,34],[-14,-132,35]],.55)
  // Scalloped neck ring of the white suit.
  for(const s of [-1,1]){
    stroke(body,faint,[[-17+s*14,-67,11],[-17+s*19,-77,14],[-17+s*13,-80,19],[-17+s*11,-84,20],[-17,-84,23]],.79)
    stroke(body,faint,[[-22+s*30,-97,22],[-20+s*35,-100,21],[-20+s*38,-107,21]],.68)
    stroke(body,faint,[[-25+s*32,-119,25],[-26+s*34,-127,24],[-26+s*33,-133,23]],.64)
  }
  stroke(body,pen,[[-48,-77,9],[-48,-84,15],[-51,-91,19],[-51,-94,19],[-48,-92,19],[-46,-84,16],[-47,-78,10]],.73)
  stroke(body,faint,[[-44,-85,19],[-40,-86,21],[-35,-89,22]],.64)
  const actor=markDelayed(finish(),head)
  actor.traverse(o=>{
    if(o.material===face){
      paintLayers(o.geometry,(x,y,z)=>{
        const cool=ease(-x+.18*(32-z)+2*sin(y*.18),30,34)
        return [0,0,0,cool]
      })
      glazeColor(o,'#93b5d9',.98)
    }
    if(o.material===sleeveWash||o.material===legWash){
      // Let the same cool shadow turn around the outside of the
      // sleeve and over the hip even as the arm leaves the body.
      paintLayers(o.geometry,(x,y,z,i)=>{
        const a=tau*o.geometry.attributes.uv.getX(i)
        const spread=o.material===sleeveWash?.23+.56*ease(y,-255,-174):.58
        const light=sin(a)*.8+cos(a)*.74
        const edge=(spread-light+.08*sin(y*.25)+.077*sin(y*.5))/.38
        const fold=o.material===legWash?1-ease(y,-287,-242):0
        const whiteSide=-cos(a)-.28+fold*1.36
        return [1,0,x< -20?edge:whiteSide]
      })
      layerColors(o,'#9cbbd7',.96,'#bedcea',0)
    }
    if(!o.isSkinnedMesh||o.material!==silk)return
    paintLayers(o.geometry,(x,y,z)=>{
      const neck=ease(y,-100,-60)
      const side=-59+4*sin(y*.023)+3*sin(y*.063)-.69*z+neck*66
      const edge=Math.max((side-x)/3,(-.96*z+1.8)/2,(-y-204-x*2.85-187)/8)
      return [1,0,edge]
    })
    layerColors(o,'#9ebddc',.97,'#bedcea',0)
  })
  function update(t){
    actor.position.set(50+3*sin(t),18+5*sin(2*t),0)
    actor.rotation.z=-.734+.016*sin(t)
    neck.rotation.y=.085*sin(t*2)
    chest.rotation.y=.19
    head.rotation.y=.081
    head.rotation.z=-.14+.04*sin(3*t)
    head.rotation.x=.054*sin(t*2)
    // A bowed torso leads into the foreshortened thighs. The hip
    // rolls away from the viewer while the chin stays above the chest.
    hips.position.set(-39,-234,0)
    spine.position.set(1,79,0)
    chest.position.set(12,53,0)
    spine.rotation.z=.025*sin(t)
    for(const {s,arm,elbow,hand,thigh,knee,ankle} of limbs){
      arm.rotation.z=(s<0?-.191:-.184)+.019*sin(2*t)
      arm.rotation.x=s<0?-.026:.264
      elbow.rotation.z=(s<0?.397:.252)+.035*sin(2*t)
      hand.rotation.x=-.03+.125*sin(t*3)
      hand.rotation.z=-s*(.15+.029*sin(t*2))
      thigh.rotation.z=(s<0?.923:.706)+.04*sin(t)
      thigh.rotation.x=s<0?-.116:.435
      knee.rotation.x=(s<0?1.16:.76)+.1*sin(t*2)
      ankle.rotation.x=.21*sin(t*2)
    }
    animateHead(t)
  }
  return {actor,update}
}
