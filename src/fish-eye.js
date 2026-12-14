import * as T from 'three'
import {figureBuilder,point as P,profile} from './humanoid.js'
import {characterTime} from './character-time.js'
import {paint,ink,paintLayers,layerColors,glazeColor} from './paint.js'
import {swimmer} from './fish-eye-swimmer.js'

const {sin,cos,PI,sqrt}=Math,tau=PI*2
const mix=T.MathUtils.lerp
const wash=(hex,shadow=hex,seamInk=.49)=>paint(hex,{region:'set',shadow,seamInk,spec:0})
const paper=wash('#fcf9f7','#e3e5ee')
const silvery=wash('#eff0fb','#bfc8df')
const haze=wash('#c3d1ed','#a9bfde')
const indigo=wash('#7d91d4','#7075b2')
const lid=wash('#757b97','#5a5569')
const coral=wash('#eeb797','#d28a76')
const abyss=wash('#292533','#110f1a')
const brine=wash('#a0c9db','#8fc1da',.16)
const pen=ink('#231f30'),fine=ink('#4d4250')
const pixel=([x,y,z])=>P(x-728,408-y,z)
const curve=pts=>new T.CatmullRomCurve3(pts.map(pixel))

function eye(scene){
  const {base,patch,stroke,finish}=figureBuilder('Eyelids')
  const line=(pts,r=.92,m=pen)=>stroke(base,m,pts.map(pixel),r)
  function strip(m,one,two,bow=0,n=42){
    const a=curve(one),b=curve(two)
    patch(base,m,n,9,(u,v)=>{
      const p=a.getPoint(u).lerp(b.getPoint(u),v)
      p.z+=sin(v*PI)*bow
      return p
    })
  }
  // The pupil is a deep, hollow bowl. The inner lip of the iris
  // occludes the diving figure where she recedes into the current.
  const rim=(a,k,z)=>P(-8+sin(a)*(268+143*k),-18+cos(a)*(268+56*k)-k*10*cos(2*a)+k*12*Math.max(0,-cos(a)),z)
  // Let the lower wall flare behind the iris to enclose the bent knees
  // and feet. The upper wall stays shallow enough to hide behind the lid.
  // All three brush shapes follow this same bowl through a camera turn.
  function well(a,r,lift=0){
    const depth=sqrt(1-r*r)
    const lower=T.MathUtils.smoothstep(-cos(a),.36,.78)
    const radius=r*(268+lower*depth*(54+297*depth))
    const reach=245+65*lower*T.MathUtils.smoothstep(r,0,.59)
    return P(-8+radius*sin(a),-18+radius*cos(a),68-reach*depth+lift)
  }
  patch(base,abyss,170,64,(u,v)=>well(u*tau,v),true)
  // Broken overhead reflection. The edge of the dark mass follows
  // the curvature of the well, with long ragged brush returns.
  patch(base,wash('#0e0e18','#0f111c',0),170,18,(u,v)=>{
    const a=-1.78+u*2.18
    const tooth=.019*sin(221*u)+.012*sin(387*u)
    const start=.61+.14*sin(u*14)+.053*cos(38*u)+tooth+.23*(sq((1-u)*PI/2)**48+u**24)
    return well(a,mix(Math.min(.989,start),.99,v),9)
  })
  patch(base,wash('#151421','#12111b',0),150,10,(u,v)=>{
    const a=1.26+u*2.77,r=mix(.946+.023*sin(u*16)+.008*sin(u*124),.999,v)
    return well(a,r,12)
  })
  // A second, cool reflection wraps from the outer limbus into the well.
  patch(base,wash('#8195be','#6879a3',0),90,10,(u,v)=>{
    const a=.17+u*1.32
    const inner=1-(.17+.013*sin(51*u)+.028*sin(77*u)+.018*sin(182*u))*sin(PI*u)**.65
    const r=mix(inner,1,v)
    return well(a,r,15)
  })
  patch(base,indigo,170,32,(u,v)=>rim(u*tau,v,68-44*v*v),true)
  stroke(base,pen,Array.from({length:125},(_,i)=>{
    const a=i/124*tau
    return rim(a,-.072*Math.exp(-(((a-3.79)/.27)**2)),72)
  }),1.82)
  stroke(base,pen,Array.from({length:27},(_,i)=>rim(-1.66+1.97*i/26,.027*sq(i*.189),73)),1.4)
  line([[520,594,76],[547,619,76],[541,625,76],[561,638,76],[559,645,76],[595,663,76],[607,663,76],[625,679,76]],.87)
  line([[573,652,77],[578,660,77],[588,662,77],[591,666,77],[617,671,77]],.78)
  line([[525,606,78],[551,631,78],[561,634,78]],.69,fine)
  patch(base,coral,170,20,(u,v)=>{
    const p=rim(u*tau,1,24)
    const f=1+v*(.04+.42*Math.max(0,cos(u*tau)))
    return P(f*(p.x+8)-8,f*(p.y+18)-18,p.z-44*v)
  },true)
  // A pale shell joins the iris to the back of the eye.
  // The lower lid rolls under the swimmer before turning up at the back.
  patch(base,paper,170,44,(u,v)=>{
    const a=u*tau,lower=T.MathUtils.smoothstep(-cos(a),-.3,.8)
    const p=rim(a,1,24),t=v*PI/2
    const lip=sqrt(Math.max(0,1-sin(t)**10))
    const k=mix(cos(t),lip,lower)
    const reach=212+84*lower*T.MathUtils.smoothstep(k,0,.7)
    return P(-8+(p.x+8)*k,-18+(p.y+18)*k-7*lower*sin(2*t),24-reach*sin(t))
  },true)
  // Cloud reflections travel over the steep outer ring.
  function washArc(m,a,b,inner,outer,z){
    patch(base,m,64,10,(u,v)=>{
      const t=mix(a,b,u),r=mix(inner(u)+.011*sin(u*47),outer(u)+.009*sin(u*37)+.006*sin(83*u),v)
      return rim(t,r,z-44*r*r)
    })
  }
  washArc(haze,3.20,4.69,u=>.04*sin(PI*u),u=>.99*sin(PI*u)**.23,70)
  washArc(silvery,3.48,4.62,u=>.085+.14*sin(PI*u),u=>.94*sin(PI*u)**.21,71)
  washArc(haze,1.68,2.86,u=>.25*sin(PI*u),u=>.85*sin(PI*u)**.36,70)
  washArc(haze,.18,1.22,u=>.04,u=>.72*sin(PI*u)**.54,71)
  washArc(silvery,.86,1.21,u=>.21+.16*u,u=>.35+.34*sin(PI*u),72)
  const top=[[313,472,32],[354,285,33],[511,161,37],[680,107,37],[820,114,38],[991,189,35],[1110,338,35],[1127,474,30]]
  const band=top.map(([x,y,z],i)=>[x+5*(i-3),y-(i===0?3:13),z-1])
  strip(lid,top,band,5,86)
  strip(lid,top,top.map(([x,y])=>[x,y,23]),0,86)
  strip(coral,band,band.map(([x,y])=>[x,y,-16]),0,86)
  line(top,1.94)
  line(band,1.25)
  line([[321,444,51],[407,253,67],[575,136,69],[700,110,78],[880,132,73],[1017,224,80]],1.2)
  for(const [x,y,r] of [[410,234,-1],[474,173,-1],[665,99,1],[717,90,1],[873,123,1],[945,160,1],[1045,240,1],[1096,311,1],[1126,371,1],[1137,411,1]]){
    for(let j=0;j<3;j++){
      line([[x+j*6,y+j*6,39],[x+r*27+j*3,y-6+j*9,51],[x+r*57,y-30+j*13,66]],1.48-j*.24)
    }
  }
  line([[297,520,41],[331,586,39],[430,669,41],[568,721,39],[708,746,35],[859,728,37],[1011,653,36],[1123,521,35]],1.08)
  for(let i=0;i<28;i++){
    const a=2.44+i*.038,x=719+416*sin(a),y=426-331*cos(a)
    line([[x,y-3,39],[x+5,y+1,43],[x+5+9*sq(i),y+8+12*sq(i*4.7),48]],.78)
  }
  // Uneven groups of bleached bangs. Model both faces of a lock,
  // with a blue inner edge and an interrupted sweep of fine pen.
  const fringe=figureBuilder('Fringe'),locks=[]
  const crown=fringe.bone('Crown',fringe.base,0,0,0)
  function lock(path,width,depth=28){
    // Vary width along the lower edge and split individual tufts into wisps.
    const spline=curve(path)
    const root=spline.getPoint(.18),joint=spline.getPoint(.6)
    const id=locks.length
    const flex=fringe.bone('Lock '+id,crown,...root)
    const tip=fringe.bone('Tip '+id,flex,...joint.sub(root))
    const along=fringe.chain('Crown',[[.06,.33,flex.name],[.46,.84,tip.name]])
    const tether=p=>along({y:(408-path[0][1]-p.y)/(path.at(-1)[1]-path[0][1])})
    locks.push({flex,tip,phase:path.at(-1)[0]*.0067,lever:300/spline.getLength()})
    const point=(u,v)=>{
      const p=spline.getPoint(v),axis=spline.getTangent(v)
      const shape=1-v
      const blunt=width<100?.18*T.MathUtils.smoothstep(v,.61,.95)*T.MathUtils.smoothstep(shape,0,.055):0
      const w=width*(shape**.82+blunt)*(1+.062*sin(v*12)+.048*sin(v*31))
      const side=P(-axis.y,axis.x,0).normalize()
      p.addScaledVector(side,w*cos(u*tau))
      p.z+=depth*sin(u*tau)*(1-v)**.45
      return p
    }
    fringe.patch(tether,paper,22,42,point,true)
    for(const phase of [.83,.94]){
      const end=point(0,phase),tip=point(0,1),delta=tip.clone().sub(end)
      const sweep=end.clone().lerp(tip,.83).add(P(-7,3,3))
      const wiggle=phase===.83?-11:7
      const edge=tip.clone().addScaledVector(delta,.1).add(P(wiggle,wiggle+5,.9))
      const q=new T.CatmullRomCurve3([end,sweep,edge])
      fringe.patch(tether,paper,8,15,(u,v)=>{
        const p=q.getPoint(v)
        return p.add(P(cos(u*tau)*6*(1-v),0,4*sin(u*tau)*(1-v)))
      },true)
      fringe.stroke(tether,pen,[end,sweep,edge],.97)
    }
    for(const a of [.012,.485]){
      fringe.stroke(tether,pen,Array.from({length:43},(_,j)=>point(a,j/42).add(P(0,0,.61))),a>.4?.85:1.2)
    }
  }
  lock([[548,-266,73],[501,3,68],[375,224,74],[276,404,72]],132)
  lock([[512,-290,85],[430,38,117],[302,224,130],[226,287,126]],90)
  lock([[576,-285,72],[466,102,103],[294,359,99],[247,496,97]],107)
  lock([[592,-160,112],[492,44,148],[381,146,151]],67)
  lock([[700,-140,160],[632,35,166],[598,103,173],[582,166,163]],51)
  lock([[762,-101,122],[672,66,134],[619,161,164]],60)
  lock([[851,-95,135],[800,67,166],[744,141,172]],52)
  lock([[923,-136,175],[848,36,182],[775,139,185]],59)
  lock([[957,-173,162],[892,72,165],[825,155,191]],41)
  lock([[1129,-166,176],[1035,70,199],[940,196,183]],97)
  lock([[1222,-104,139],[1092,126,146],[1010,245,199]],93)
  lock([[1300,-92,102],[1177,167,113],[1080,288,158]],102)
  lock([[1429,-88,53],[1247,184,129],[1129,342,141]],104)
  lock([[1397,-81,165],[1246,214,180],[1165,339,176]],115)
  lock([[1319,-175,157],[1169,108,185],[1132,218,189],[1032,257,202]],83)
  lock([[1439,-58,26],[1247,419,60],[1085,605,99],[832,855,107]],109)
  base.add(fringe.finish())
  // A breeze travels across the bangs. The tips turn later than the
  // upper sections, carrying the same ink and paper with them.
  base.userData.flutter=t=>{
    for(const {flex,tip,phase,lever} of locks){
      const wave=(n,p)=>sin(n*t-p)-sin(-p)
      flex.rotation.z=lever*(.017*wave(2,phase)+.005*wave(5,phase*1.7))
      flex.rotation.x=lever*.009*wave(2,phase+.9)
      tip.rotation.z=lever*(.026*wave(2,phase+.89)+.013*wave(5,phase*1.7+1.1))
      tip.rotation.x=lever*.021*wave(3,phase+1.4)
    }
  }
  line([[462,26,154],[423,84,150],[348,144,143],[324,183,129]],.93)
  line([[1020,94,181],[980,141,193],[935,167,217],[859,157,201]],1.24)
  line([[1169,255,76],[1143,302,84],[1086,319,91],[1054,310,103]],1.37)
  line([[1211,246,99],[1163,304,92],[1105,323,93]],.92)
  line([[456,165,77],[520,136,67],[582,97,86],[662,80,78]],.82)
  line([[262,526,72],[287,551,75],[324,585,74],[353,617,67]],1.01,fine)
  line([[527,118,79],[593,86,83],[653,76,75],[750,66,77],[841,80,87],[944,138,79]],.97)
  line([[499,154,98],[561,131,98],[676,97,81],[816,101,92],[918,146,82]],1.12)
  line([[505,36,45],[371,231,88],[262,440,108],[251,529,99]],.89)
  line([[604,72,59],[416,128,63],[323,212,78]],.81)
  scene.add(finish())
  // The pupil is an opening in the painted iris. The swimmer and the
  // koi occupy the volume behind the front surface of this sphere.
  const radius=348
  const globe=new T.SphereGeometry(radius,160,96)
  const {position,uv}=globe.attributes
  for(let i=0;i<position.count;i++){
    uv.setXY(i,.5+.5*position.getX(i)/radius,.5+.5*position.getY(i)/radius)
  }
  const water=new T.Mesh(globe,paint('#badfff',{water:true}))
  water.name='Cornea'
  water.position.set(-8,-18,-145)
  scene.add(water)
  return base.userData.flutter
}

// The lower edge wets the lid and stays fixed. Only the upper meniscus
// trembles. Widthwise sections give the left and right pools different
// shoulders and keep the short centre pool flattened against the lash line.
function tearFilm(scene){
  const glints=[ink('#fffffb'),ink('#fffefa'),ink('#fffdfb')]
  const pools=[
    [468,677,54,.51,[[-89,-10,-10],[-84,-26,2],[-73,-31,10],[-64,-35,26],
      [-48,-38,27],[-18,-40,21],[14,-37,19],[39,-32,23],[65,-16,17],[87,0,9],[92,5,5]]],
    [920,702,56,-.47,[[-71,5,5],[-61,-7,8],[-37,-19,18],[-15,-24,21],
      [12,-25,20],[33,-23,17],[46,-17,9],[63,-10,8],[71,0,0]]],
    [741,747,47,-.02,[[-46,1,1],[-41,-4,5],[-22,-12,6],[9,-14,9],[27,-11,8],[43,-4,5],[46,2,2]]]
  ]
  const motion=pools.map(([x,y,z,angle,rows],i)=>{
    const {base,patch,stroke,bone,finish}=figureBuilder('Tear pool '+i)
    const section=profile(rows),left=rows[0][0],right=rows.at(-1)[0]
    const pt=(u,v,lift=0,side=1)=>{
      const p=mix(left,right,u),[lo,hi]=section(p)
      return P(p,mix(lo,hi,v),side*.64*(hi-lo)*sqrt(v*(1-v))+lift)
    }
    bone('Contact',base,0,0,0)
    const crests=Array.from({length:5},(_,j)=>bone('Crest '+j,base,0,0,0))
    const wet=p=>{
      const u=T.MathUtils.clamp((p.x-left)/(right-left),0,1)
      const [lo,hi]=section(p.x)
      const k=4*u,j=Math.min(3,Math.floor(k)),f=T.MathUtils.smoothstep(k-j,0,1)
      const free=sin(PI*u)*T.MathUtils.smoothstep(p.y-lo,1,Math.max(2,.9*(hi-lo)))
      return [[0,j+1,j+2,0],[1-free,free*(1-f),free*f,0]]
    }
    // The translucent blue return, warm reflection and pen all use the
    // same skin weights so the contour never parts from the water.
    for(const side of [1,-1])patch(wet,haze,64,20,(u,v)=>pt(u,v,0,side))
    const seam=u=>.57+.042*sin(7*u+i)+.024*sin(27*u)
    patch(wet,wash('#dbbdc1','#bba7b0'),56,8,(u,v)=>pt(u,mix(.14+.084*sin(8*u),seam(u),v),.74))
    patch(wet,silvery,56,8,(u,v)=>pt(u,mix(.83+.058*cos(13*u)+.035*sin(39*u),.99,v),.8))
    const draw=(a,b,f,width,m=pen,h=1.55)=>{
      const n=Math.ceil(52*(b-a))
      stroke(wet,m,Array.from({length:n+1},(_,j)=>{
        const u=mix(a,b,j/n)
        return pt(u,f(u),h)
      }),width)
    }
    draw(0,1,()=>1,1.3)
    draw(0,1,()=>0,1.17)
    draw(.055,.52,seam,.82,fine)
    draw(.67,.98,seam,.63)
    draw(.06,.32,u=>.82+.086*sin(19*u),1.93,glints[0],2.3)
    draw(.44,.87,u=>.73+.069*sin(21*u),2.4,glints[1],2.5)
    draw(.57,.69,u=>.56+.058*sin(49*u),1.44,glints[2],2.6)
    draw(.72,.96,u=>.19+.027*sin(34*u),1.3,glints[0],2.6)
    const pool=finish()
    pool.rotation.z=-angle
    pool.position.set(x-728,408-y,z)
    scene.add(pool)
    const lights=glints.map(m=>{
      const mark=pool.children.find(o=>o.material===m)
      mark.userData.inkFill=true
      return mark.userData.pigment=m.userData.pigment.slice()
    })
    return t=>{
      const a=5*t+i*2.1,b=9*t+i
      crests.forEach((joint,j)=>{
        const roll=sin(a-1.93*j)+.43*sin(b+2.3*j)
        joint.position.y=(i===2?1.05:2.35)*roll
        joint.position.z=.75*cos(a-1.93*j)
      })
      // Broken reflections brighten independently without moving their
      // footprints along the rim.
      lights.forEach((pigment,j)=>{
        const flash=.5+.5*sin(b+2.2*j+.8*sin(a-j))
        pigment[0]=.73+.27*flash
        pigment[1]=.79+.21*flash
        pigment[2]=.91+.09*flash
      })
    }
  })
  return t=>motion.forEach(fn=>fn(t))
}

const sq=i=>sin(i)*sin(i)
// One continuous flank carries the orange and black patches. Only the
// eyes, gill plates and fins break the silhouette as the fish turns.
function koi(scene){
  const {base,ball,stroke,patch,finish,bone,chain}=figureBuilder('Koi')
  const milk=wash('#fff9ec','#b6d0dd',.8)
  const slate=wash('#91b4e3','#456a94',.7)
  const flank=profile([[-46,0,0,0],[-42,0,8,4],[-31,0,10,7],[-18,2,18,14],[-3,1,24,20],
    [13,-1,21,18],[25,-4,17,14],[34,-6,13,10],[43,-10,5,4],[45,-10,0,0]])
  const spine=bone('Spine',base,0,0,0)
  const flex=bone('Peduncle',spine,-11,0,0)
  const tail=bone('Tail',flex,-28,0,0),fins=[]
  const bend=chain('Spine',[[-5,32,'Peduncle']])
  const flexion=p=>bend({y:-p.x})
  const side=(x,a,off=0)=>{
    const [y,h,d]=flank(x)
    return P(x,y+(h+off)*sin(a),(d+off)*cos(a))
  }
  const coat=wash('#e6eff9','#86aacc',.86)
  patch(flexion,coat,86,124,(u,v)=>side(-46+v*91,tau*u),true)
  function fan(parent,edge,material,root,tip,count=9){
    const q=new T.CatmullRomCurve3(tip.map(a=>P(...a)))
    const ray=(u,v)=>P(...root).lerp(q.getPoint(v),u).add(P(0,1.5*sin(u*PI),1.6*sin(u*PI)*cos(v*6)))
    patch(parent,material,12,42,ray)
    stroke(parent,pen,q.getPoints(35),edge)
    for(let i=0;i<count;i++){
      const v=(i+.5)/count
      stroke(parent,fine,[ray(.09,v),ray(.5,v),ray(.94,v)].map(p=>p.add(P(0,0,.7))),.49)
    }
  }
  fan(tail,.89,slate,[2,0,0],[[0,8,0],[-8,19,1],[-28,31,1],[-27,16,3],[-23,8,4],[-34,8,2],
    [-27,-4,4],[-31,-19,1],[-43,-34,-3],[-22,-24,-3],[-8,-16,-2],[0,-7,0]],18)
  fan(spine,.7,haze,[14,18,0],[[-31,9,0],[-32,15,0],[-21,22,-2],[-22,26,-2],[-13,26,0],[0,30,0],[15,16,0]])
  for(const s of [-1,1]){
    ball(spine,milk,25,-2,13*s,5.4,5,2.6)
    ball(spine,pen,26,-2,15*s,2.8,3,1.2)
    ball(spine,paper,27,-1,16.4*s,1.1,1.1,.6)
    const arc=pts=>stroke(spine,pen,pts.map(([x,y,z])=>[x,y,z*s]),.89)
    arc([[17,4,17],[12,-1,20],[14,-11,17],[19,-17,12],[27,-18,8]])
    arc([[45,-10,1],[40,-12,7],[36,-10,11],[32,-11,13]])
    arc([[40,-11,6],[41,-13,7],[38,-16,7],[36,-18,7]])
    const fin=bone('Pectoral '+s,spine,6,-2,19*s)
    fins.push({fin,s})
    fan(fin,.57,haze,[0,0,0],[[-12,-1,3*s],[-25,-10,0],[-17,-12,4*s],[-15,-15,2*s],[-2,-11,s]],8)
    fan(spine,.6,slate,[-2,-12,12*s],[[-2,-18,13*s],[-19,-28,16*s],[-8,-19,15*s]],6)
  }
  for(const sign of [-1,1]){
    stroke(flexion,pen,Array.from({length:32},(_,i)=>side(-45+90*i/31,sign*PI/2,1.04)),.9)
  }
  const fish=finish()
  fish.traverse(o=>{
    if(o.material!==coat)return
    paintLayers(o.geometry,(x,y,z)=>{
      const patch=(cx,cy,w,h)=>1-((x-cx)/w)**2-((y-cy)/h)**2
      const orange=Math.max(patch(20,12,19,13),patch(-7,16,9,14),patch(-28,1,4,5),
        patch(9,-9,8,9),patch(35,-1,8,6),patch(3,-18,7,5))
      const black=Math.max(patch(-19,11,10,11),patch(-1,1,7,7),patch(18,3,4,3),patch(6,17,5,8))
      const rip=.22*sin(x*.79)+.16*sin(z*1.47+y)+.09*sin(y*2.1-z)
      return [1,0,3*(orange+rip),T.MathUtils.smoothstep(black+rip,.04,.32)]
    })
    layerColors(o,'#fb520c',1,'#bc7442',0)
    glazeColor(o,'#15121b')
  })
  scene.add(fish)
  return t=>{
    // A tilted orbit clears the face and threads behind the swimmer on
    // the far leg. Look along the tangent, rolling gently into each turn.
    const a=.68+t-.27*sin(t)+.067*sin(2*t)
    const dx=200*cos(a),dy=-172*sin(a)+40*cos(2*a),dz=-56*sin(a)+36*sin(2*a)
    base.position.set(-8+200*sin(a),-6+172*cos(a)+20*sin(2*a),16+56*cos(a)-18*cos(2*a))
    const beat=9*t-.71*sin(2*t)
    base.scale.set(1.21,1.14,1.07)
    base.rotation.set(.12*sin(2*a),Math.atan2(-dz,dx)+.064*sin(beat),
      Math.atan2(dy,Math.hypot(dx,dz))+.047*sin(3*t)+.19*Math.max(0,cos(t))**7,'YZX')
    flex.rotation.y=.2*sin(beat-.85)
    tail.rotation.y=.49*sin(beat-1.94)
    tail.rotation.z=.094*cos(beat-1.14)
    for(const {fin,s} of fins){
      fin.rotation.y=s*(.34+.26*sin(6*t+.45*s))
      fin.rotation.z=.11*cos(6*t+.45*s)
    }
  }
}

export function fishEye(){
  const scene=new T.Scene(),target=P()
  const camera=new T.OrthographicCamera(-728,728,408,-408,1,24000)
  camera.position.z=6900
  const swimmerRig=swimmer()
  scene.add(swimmerRig.actor)
  const flutter=eye(scene)
  const pool=tearFilm(scene)
  const fish=koi(scene)
  const bubbles=[]
  for(const [x,y,r] of [[668,346,11],[684,567,7],[688,541,3],[735,556,7],[895,221,8],[899,198,5],[764,469,3],[789,461,2],[669,308,3]]){
    const {base,ball,stroke,finish}=figureBuilder('Bubble')
    for(const [a,b,m] of [[-.15,3.47,pen],[2.66,5.8,ink('#fffef9')]]){
      stroke(base,m,Array.from({length:12},(_,i)=>{const t=mix(a,b,i/11);return [r*.92*cos(t),r*1.42*sin(t),r*.43]}),Math.min(1.26,r*.2))
    }
    ball(base,wash('#304278','#1d2a3e'),0,0,0,r,r*1.47,r)
    ball(base,brine,-.13*r,-r*.46,.84*r,r*.67,r*.79,r*.35)
    ball(base,abyss,-.16*r,-r*.01,1.1*r,r*.52,.54*r,r*.13)
    ball(base,paper,r*.41,-r*.4,r*1.09,r*.28,r*.61,r*.31)
    ball(base,paper,-.39*r,-r*.67,r*1.09,r*.17,r*.21,r*.12)
    ball(base,paper,r*-.21,r*.7,r*.77,r*.22,r*.28,r*.26)
    if(r===11)base.userData.ripple=0
    if(r===8)base.userData.ripple=1
    base.rotation.z=-.36
    scene.add(finish())
    bubbles.push(t=>base.position.set(x-728+3*sin(t*3+r),408-y+6*sin(t*2+r),63))
  }
  function update(seconds,dt,settings){
    const {body}=characterTime(seconds,settings)
    const t=body*tau/12
    flutter(t)
    pool(t)
    swimmerRig.update(t)
    fish(t)
    for(const bubble of bubbles)bubble(t)
  }
  update(0)
  // Retain the depth of the bleached roots so the backs of the locks
  // cannot show through where the pen and wash end.
  return {scene,camera,target,update,loopSeconds:12,sealCut:true}
}
