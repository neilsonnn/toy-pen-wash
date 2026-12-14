import { CatmullRomCurve3, Float32BufferAttribute } from 'three'
import { V, PI, tau, sin, cos, abs, sat, mix, bell } from './boss-tools.js'
import { profile } from './humanoid.js'
import { barScalp } from './bar-face.js'
import { pt, headQ, pen, white, shine, hair, hairLow } from './bar-rig.js'
import { ink, paint } from './paint.js'

const nib=ink('#16101d')
const cherry=paint('#372b37',{region:'hair',shadow:'#211b28',highlight:'#927788',spec:.11})
const reflected=ink('#696583')
const rim=ink('#dedbe3')
const smooth=t=>sat(t)**2*(3-2*sat(t))

export function barHair(w){
  const {bind}=w
  const origin=w.joints.Head.getWorldPosition(V())
  // Batch the bangs separately so the view shader can lift the tips
  // together with their ink and highlights. Keep the crown firmly rooted.
  let bangs=false
  const variants=new Map()
  function pigment(m){
    if(!bangs)return m
    if(!variants.has(m)){
      const strand=m.clone()
      strand.userData.fringeOrigin=origin.toArray()
      variants.set(m,strand)
    }
    return variants.get(m)
  }
  const mesh=(m,...args)=>w.mesh(pigment(m),...args)
  const line=(points,r,m=pen,...args)=>w.line(points,r,pigment(m),...args)
  const intoHead=headQ.clone().invert()
  const offset=V()
  const landmark=([x,y,z])=>pt(x,y,z).sub(origin).applyQuaternion(intoHead).sub(offset)
  // Match the bind frames so a shoulder can support the tip of a curl
  // while the roots move with the neck. The body pivots keep their
  // opening orientation when the head turns to glance across the room.
  for(const [name,parent] of [['Shoulder curl','Left arm'],['Back fall','Chest']]){
    w.joint(name,parent,...origin.clone().sub(w.joints[parent].getWorldPosition(V())))
  }
  const restDirection=(x,y,z)=>V(x,y,z).add(offset).applyQuaternion(headQ)
  const stroke=(rows,r=1.1,m=pen)=>line(rows.map(p=>landmark(p).toArray()),r,m,5)

  // Keep a chart along each gathered lock for the moving brush lights.
  // They share a material batch, but the pen follows each individual
  // spine around its own twist. The crown and bangs have a scalp chart.
  const gathered=new Map()
  let tied=false
  function tailMaterial(m){
    if(!gathered.has(m)){
      const q=m.clone()
      q.userData.tied=true
      gathered.set(m,q)
    }
    return gathered.get(m)
  }

  // Each lock has a spine, two radii and a roll. Ink and glints are
  // sampled on the very same cross sections, before skinning.
  function lock(rows,m=hair,n=18,rolled=false){
    const last=rows.length-1
    const hanging=tied
    const phase=(rows[0][0]+rows[1][1])*.193
    const spine=new CatmullRomCurve3(rows.map(landmark))
    const widths=profile(rows.map((p,i)=>[i,p[3],p[4]??p[3],p[5]??0]))
    const axis=V(0,0,1).applyQuaternion(intoHead)
    function section(t){
      const c=spine.getPoint(t/last),d=spine.getTangent(t/last)
      const [r,b,roll]=widths(t)
      const x=V().crossVectors(axis,d).normalize().applyAxisAngle(d,roll)
      const z=V().crossVectors(d,x)
      if(!rolled&&!hanging)return (a,lift=0)=>c.clone().addScaledVector(x,sin(a)*(r+lift)).addScaledVector(z,cos(a)*(b+lift)).toArray()
      // Let the inside of a tight rolled lock flatten before it can
      // fold through the next section. Its outer volume stays full.
      const lo=sat((t-.168)/last),hi=sat((t+.168)/last)
      const turn=spine.getTangent(hi).sub(spine.getTangent(lo))
        .divideScalar(spine.getPoint(hi).distanceTo(spine.getPoint(lo)))
      return (a,lift=0)=>{
        const fluting=hanging?(.036*cos(6*a+.32*t+phase)+.015*sin(11*a-.29*t))*sin(PI*t/last):0
        const v=x.clone().multiplyScalar(r*sin(a)).addScaledVector(z,b*cos(a)).multiplyScalar(1+fluting)
        const k=Math.max(0,v.dot(turn))
        return v.multiplyScalar(1/(1+(k/.63)**5)**.2)
          .addScaledVector(x,lift*sin(a)).addScaledVector(z,lift*cos(a)).add(c).toArray()
      }
    }
    const count=last*6
    const rings=Array.from({length:count+1},(_,i)=>section(i/6))
    const surface=mesh(hanging?tailMaterial(m):m,n,count,(u,v,i,j)=>rings[j](tau*u))
    if(hanging){
      const uv=[],tone=[]
      for(let j=0;j<=count;j++)for(let i=0;i<=n;i++){
        const u=i/n,v=j/count
        uv.push(u+phase/tau,1-v)
        const gather=.4*bell(v-.132,.204)
        const shadow=.195*(.5+.5*cos(3*tau*u-.4*v+phase))
        tone.push(gather+shadow+.093*sin(tau*u*6+phase)**2)
      }
      surface.setAttribute('uv',new Float32BufferAttribute(uv,2))
      surface.setAttribute('undertone',new Float32BufferAttribute(tone,1))
    }
    return (path,r=1.12,material=nib,lift=.77)=>{
      const pts=[]
      for(let i=1;i<path.length;i++){
        const [t,a]=path[i-1],[t1,a1]=path[i]
        const steps=Math.max(2,Math.ceil(abs(t1-t)*5))
        for(let j=+(i>1);j<=steps;j++)pts.push(section(mix(t,t1,j/steps))(mix(a,a1,j/steps),lift))
      }
      line(pts,r,material,2)
    }
  }

  // Start the part just off-centre. The undercut behind the ear gives
  // way to a continuous pad of hair around the back of the skull.
  bind('Head')
  const front=profile([
    [-PI,-98],[-2.15,-89],[-1.55,-70],[-1.29,-24],[-1.11,-19],[-.94,32],
    [-.66,57],[-.44,61],[.06,68],[.47,80],[.61,72],[.78,57],[1.008,15],
    [1.03,-21],[1.21,-24],[1.31,-23],[1.47,-68],[2.2,-95],[PI,-98]
  ])
  const fullness=profile([[-110,11],[-62,18],[-18,15],[20,13],[56,10],[78,8],[102,5],[110,0]])
  function cap(a,y,lift=0){
    const fall=smooth((abs(a)-1.24)/.93)
    const bottom=front(a)[0]
    const t=smooth((y-bottom)/12)
    const ridge=(1.18*sin(11*a+y*.021)+.67*sin(17*a-.038*y))*smooth((110-y)/20)
    const wave=8*bell(a-.1,.47)*bell(y-95,16)-3.1*bell(a-1.6,.86)*bell(y-92,17)
    const r=mix(-3,fullness(y)[0]+ridge+wave,t)+lift
    const [x,,z]=barScalp(a,mix(y,Math.max(y,9),fall),r)
    const drop=smooth((9-y)/102)*fall
    const apex=smooth((y-53)/57)
    return [x*(1-.109*drop),y+apex*(5.1+2.6*bell(a,.35)*bell(y-95,14))+lift*apex,z+drop*9]
  }
  mesh(hair,136,54,(u,v)=>{
    const a=tau*(u-.5)
    return cap(a,mix(front(a)[0],110,1-(1-v)**1.67))
  })
  // Close the turned-under hairline into the nape. The opening over
  // each ear stays separate from the loose tendrils in front.
  mesh(hairLow,136,6,(u,v)=>{
    const a=tau*(u-.5)
    const [x,y,z]=cap(a,front(a)[0])
    return [x*(1-v),mix(y,-44,v**1.7),mix(z,-27,v)]
  })
  const comb=(p,r=1,m=nib)=>line(p.map(([a,y])=>cap(a,y,1.27)),r,m,5)
  for(const s of [-1,1]){
    comb([[s*1.03,92],[s*1.19,71],[s*1.33,30],[s*1.48,3],[s*1.81,-25],[s*2.35,-53],[s*2.78,-81]],1.15)
    comb([[s*1.71,12],[s*1.91,-14],[s*2.22,-30],[s*2.61,-53],[s*2.78,-68]],.97)
    comb([[s*2.34,103],[s*2.62,68],[s*2.81,33],[s*2.92,6],[s*3,-29],[s*2.99,-71]],1.02)
    comb([[s*1.46,-19],[s*1.53,-44],[s*1.75,-60],[s*2.21,-77]],1.41)
  }
  // Draw into the bound hair at the back, out of sight in the portrait.
  // Separate long drags leave a quiet area between the light and the tie.
  const slate=ink('#514657'),plum=ink('#241c29')
  comb([[-1.23,99],[-1.43,84],[-1.56,51],[-1.64,26],[-1.78,9],[-2.01,-6]],1.01,plum)
  comb([[-1.58,61],[-1.62,45],[-1.67,34],[-1.7,30]],.88,slate)
  comb([[-1.22,59],[-1.27,46],[-1.3,19],[-1.47,-8]],.83,nib)
  comb([[-1.19,37],[-1.24,28],[-1.3,17]],.79,plum)
  comb([[-1.84,41],[-1.97,24],[-2.19,6],[-2.41,-11],[-2.69,-47]],1.31,plum)
  comb([[-1.94,55],[-2.01,30],[-2.08,19],[-2.21,9]],.78,nib)
  comb([[-2.22,28],[-2.29,19],[-2.45,4],[-2.54,-6]],.74,slate)
  comb([[-2.06,86],[-2.19,68],[-2.28,41]],.91,plum)
  comb([[2.04,93],[2.13,75],[2.2,48],[2.42,16],[2.68,-9],[2.91,-54]],1.1,plum)
  comb([[2.55,12],[2.67,0],[2.69,-7]],.84,slate)
  comb([[2.12,4],[2.36,-19],[2.65,-47],[2.76,-63]],1.18,nib)
  comb([[2.24,4],[2.32,-8],[2.41,-16]],.92,plum)
  comb([[-2.42,-25],[-2.48,-32],[-2.76,-67]],1.19,nib)

  // The loose fringe splits in two above the near brow. The little
  // commas in front of the part turn inward to the forehead.
  // A damp wave on the far temple turns under the far ear.
  const hidden=lock([[746,220,10,0],[715,235,-7,10,12],[705,251,-16,9,12],
    [712,282,-36,13,13],[715,310,-53,11,14],[713,330,-55,4],[708,338,-55,0]],cherry)
  hidden([[.14,2.6],[1.31,2.91],[2.88,3.38],[4.16,3.61],[5.8,3.15]],1.32)
  hidden([[2.06,2.52],[3.45,2.77],[4.55,2.84]],.94)
  const loose=lock([[713,248,-22,0],[699,262,-21,6],[701,280,-23,3.1],[702,293,-18,1.4],[703,301,-16,0]])
  loose([[.47,2.18],[1.74,2.77],[2.83,3.18],[4,3.45]],1.17)
  stroke([[716,274,-44],[708,303,-46],[705,317,-34],[704,332,-34],[707,343,-39]],1.19)
  bangs=true
  const far=lock([[760,210,45,0],[730,217,36,11,15],[696,225,29,12,14],[683,248,28,8,12],[682,271,35,3.5,6],[694,287,39,0]])
  far([[1,-.58],[2,-.38],[3,.17],[4,.14],[5,0]],1.22)
  const fringe=lock([[774,213,58,0],[743,214,58,11,14],[716,222,65,14,14],[700,244,71,14,14],
    [694,265,73,6.2,8],[702,284,76,0]],cherry)
  fringe([[1,.2],[2,-.42],[3,-.6],[4,-.54],[5,0]],1.4)
  fringe([[2.2,-1],[3.6,-1.17],[4.8,-.72]],.98)
  const split=lock([[783,215,82,0],[752,214,73,11,10],[729,222,83,12,12],[715,240,88,9,10],
    [712,264,93,4.4,4.2],[718,278,94,0]])
  split([[1.2,.68],[2,.37],[3,-.61],[4.22,-.69],[5,.01]],1.35)
  lock([[729,224,74,0],[709,242,84,6],[705,266,88,3.5],[713,278,92,0]],hairLow)
  const comma=lock([[782,217,90,0],[760,225,95,4.6,5],[741,238,102,4.6,5.2],[730,256,103,3.21,3.72],[730,269,101,.11]])
  comma([[.1,.11],[1.75,-.76],[3,-.72],[4,0]],1.17)
  const hook=lock([[795,211,77,0],[781,224,98,5.7,7.5],[772,244,113,5.3,5.5],[769,262,116,3.8,3.3],[772,277,122,2.4],[778,288,122,0]],hairLow)
  hook([[.6,.01],[2,.49],[3.1,.82],[4.3,.61],[5,.1]],1.1)
  stroke([[781,218,99],[769,229,112],[761,244,118],[762,258,116],[769,270,117]],1.29)
  stroke([[724,221,80],[697,225,62],[673,240,44],[668,258,36],[674,276,42],[696,286,50]],1.71,nib)
  stroke([[712,217,68],[688,227,62],[676,245,48],[682,272,51],[699,287,63]],1.39,nib)
  stroke([[715,231,82],[701,247,86],[699,277,90],[705,284,93],[704,293,93]],1.12,nib)
  stroke([[710,225,80],[707,256,93],[713,270,99],[718,289,101]],1.23,nib)
  stroke([[734,220,59],[713,214,51],[698,211,52],[689,204,58],[686,192,61]],1.68,nib)
  stroke([[737,225,73],[722,214,67],[712,200,71],[707,197,72],[701,198,73]],1.21,nib)
  stroke([[733,222,84],[714,214,75],[700,204,71],[694,190,69]],.77)
  stroke([[737,225,79],[715,214,69],[704,198,63],[706,180,51],[710,173,44]],1.39,nib)
  stroke([[702,286,86],[693,267,73],[694,240,57],[706,227,49]],.85,reflected)
  stroke([[752,226,98],[739,236,103],[729,252,106],[730,268,104]],.99,nib)
  stroke([[704,223,57],[698,217,46],[689,216,31],[681,221,23]],.96)
  stroke([[721,218,68],[740,206,57],[773,201,51],[793,205,56],[817,209,61]],1.56,nib)
  stroke([[757,208,78],[769,207,71],[785,208,71],[821,207,62],[845,202,51]],1.32,nib)
  stroke([[797,211,77],[822,201,60],[838,186,49]],1.12,nib)
  stroke([[804,212,81],[824,200,63],[850,193,48]],.94,nib)
  stroke([[794,208,75],[817,209,63],[831,208,56],[849,204,42]],.81)
  fringe([[1.43,-1.18],[1.51,-1.2]],1.01,rim)
  fringe([[2.15,-1.22],[2.4,-1.14]],.82,rim)
  fringe([[4.76,.11],[4.92,.12]],1.01,rim)
  split([[4.78,-.43],[4.96,-.37]],.74,rim)
  far([[1.58,.12],[1.85,.11],[2.02,.07]],.84,rim)
  comma([[.07,-.38],[.19,-.65]],.93,rim)

  // Turn the long side of the part over the ear.
  const inner=lock([[802,211,63,0],[790,222,102,9,10],[790,244,117,9,11],
    [794,270,124,6.8,7],[801,293,130,4.1,4.1],[813,307,132,0]])
  inner([[.72,-.27],[1.7,-1],[3,-1.12],[4.11,-1],[5,0]],1.37)
  bangs=false
  const temple=lock([[816,294,119,0],[820,318,132,7,7],[818,338,137,6,6],[824,347,136,4,4],[844,340,126,0]],hairLow)
  for(const [off,w] of [[-1,1.38],[-.32,1.31],[.24,.98]])temple([[.44,off],[1.72,off],[2.1,off],[3.24,off],[3.93,off]],w)
  const swept=lock([[783,219,91,0],[799,216,89,12,11],[815,232,107,23,15],[825,269,124,21,14],
    [839,301,130,17,14],[864,330,118,15,16],[887,364,95,17,18],[910,380,53,10,14],[918,388,14,0]],cherry,30)
  swept([[1.15,-.64],[2.18,-.88],[3.44,-.97],[4.52,-1.04],[5.67,-1.1],[6.42,-.98],[7.89,-.2]],1.54)
  swept([[1.79,.88],[2.55,1.07],[3.56,1.25],[4.46,1.11],[5.7,.88],[6.85,.47],[7.89,.27]],1.26)
  swept([[2,.78],[2.78,.83],[3.36,.86]],.94)
  stroke([[816,309,136],[809,321,139],[805,339,138],[807,353,135]],1.1)
  stroke([[810,322,135],[800,333,136],[803,340,136],[814,344,136]],1.02)
  // Cool, broken light from the bottles skims the top of the hair.
  comb([[1.11,87],[1.2,86],[1.26,85],[1.33,84],[1.39,83]], [.51,4.12,2.63,1.51,.14],rim)
  comb([[1.16,89],[1.2,89],[1.3,88]],2.56,white)
  comb([[1.29,85],[1.45,81],[1.57,76],[1.67,72],[1.82,68],[1.92,63]], [.08,1.4,1.18,2.25,3.58,.8],rim)
  comb([[2.01,67],[2.02,58],[2.09,48],[2.16,35]],1.17,rim)
  comb([[2.13,58],[2.17,46],[2.2,39],[2.24,29]],1.1,shine)
  swept([[.85,.12],[1.12,.29]],.71,shine)
  swept([[1.2,.28],[1.27,.29]],.89,shine)
  swept([[1.12,.97],[1.33,1.1]],1.03,shine)
  swept([[6.09,-.17],[6.83,.28],[7.51,.6]],1.05)
  stroke([[847,346,134],[858,370,125],[880,385,104],[896,391,74]],1.47,nib)
  stroke([[852,372,119],[866,388,109],[876,399,110],[890,397,108]],1.33,nib)
  stroke([[849,364,117],[862,390,112],[885,396,107],[903,391,95]],1.28,nib)
  stroke([[816,318,140],[819,333,141],[827,340,140],[841,340,134]],1.27,nib)
  stroke([[815,325,139],[820,339,141],[829,345,140],[841,340,134]],1.39,nib)
  stroke([[817,315,140],[815,334,142],[824,347,143],[837,345,136]],1.29,nib)
  stroke([[812,317,141],[810,331,143],[816,347,143],[824,350,142]],1.09,nib)
  stroke([[823,306,143],[825,327,141],[833,338,138],[844,340,131],[856,335,121]],1.38,nib)
  stroke([[822,311,145],[823,333,143],[834,344,137],[846,342,130]],.86,reflected)
  stroke([[829,309,144],[832,321,143],[844,334,133],[851,335,127]],1.28,nib)

  // A second, rolled lock tucks above the ear. The tapered end
  // crosses its neighbour and leaves the helix uncovered.
  const tuck=lock([[820,292,126,0],[826,312,133,7,6],[829,327,135,9,6],
    [836,336,135,6,5],[846,334,128,4,3],[855,328,116,0]],cherry,18,true)
  tuck([[.86,.25],[1.82,.46],[2.84,.29],[3.55,-.13],[4.54,-.57]],1.17,nib)
  tuck([[1.89,-.51],[2.6,-.47],[3.04,-.53],[3.76,-.88]],.92,reflected)

  // The small moving curl starts over the cheekbone, cross-faded into
  // the head at its root so the pen never detaches on a head turn.
  bind('Head',(_,y)=>['Curls',smooth((-y-23)/48)])
  const tendril=lock([[818,311,133,0],[800,325,140,2],[785,343,145,3.6],[777,369,148,5.3],
    [779,392,147,4.25],[788,409,141,3.58],[801,416,132,0]],hairLow)
  tendril([[0,0],[1.78,-.31],[3,-.42],[4.13,-.55],[5.9,-.32]],1.11)
  tendril([[4.82,-.56],[5.28,-.78],[5.79,-.55]],.9,shine)
  tendril([[2,.25],[3.16,.19],[4.33,.28],[5.16,.22]],1.08,reflected)
  stroke([[815,314,138],[787,331,141],[765,352,144],[759,373,146],[771,390,146],[788,396,143]],1.15)
  stroke([[813,314,137],[792,329,142],[773,351,148],[764,383,150],[766,403,146]],.92)
  stroke([[814,317,135],[795,332,140],[781,355,149],[774,383,150],[779,402,147],[799,418,135]],1.19)
  tendril([[4.34,.71],[4.42,.77]],.94,white)
  stroke([[766,404,146],[775,401,150],[789,395,148],[801,388,140]],1.05)
  stroke([[794,410,136],[788,436,118],[795,456,94],[817,459,81],[858,428,90]],.97)

  // The deep reverse curve resting across the near shoulder.
  bind('Head',(x,y,z)=>{
    const p=restDirection(x,y,z)
    // Free the root with the ear. Only the long return over the
    // shoulder settles on the clavicle as the head turns.
    const release=35+37*(1-smooth((p.x-55)/45))
    return ['Shoulder curl',smooth((-p.y-release)/44)]
  })
  const shoulder=lock([[860,349,84,0],[854,378,83,15,16],[824,407,98,12,14],[831,427,119,10,12],
    [857,420,116,14,17],[890,405,102,10,14],[924,398,101,10,14],[948,413,112,11,14],
    [959,439,128,8,11],[956,475,143,4.8,6],[943,491,152,2.12],[927,485,160,0]],hairLow,24,true)
  shoulder([[1.18,-.53],[2.4,-.24],[3.28,-.21],[4.52,.32],[5.7,.15]],1.44)
  shoulder([[1.55,.08],[2.32,.26],[3,.14],[3.67,.13],[4.34,.07]],1.27,shine)
  shoulder([[4.58,.43],[5,.7],[6,.77],[6.36,.67],[7.69,.21]],1.96,reflected)
  shoulder([[5.82,1.16],[6.18,1.1],[6.49,-.08]],[.13,1.98,1.36,.05],rim)
  shoulder([[6.54,-.95],[7.07,-.81],[8,-.38],[9.2,-.34],[10.6,-.67]],1.4)
  shoulder([[6.12,1.16],[6.36,.97],[6.49,.87]],[.2,1.21,.94,.1],shine)
  shoulder([[6.92,.69],[7.24,.87],[7.56,.7]],.94,shine)
  shoulder([[6.91,1.11],[7.13,1.2]],.7,rim)
  shoulder([[5.44,.53],[6.38,.59],[7.53,.36],[8.63,.31]],1.15)
  lock([[961,428,140,0],[957,451,151,3.8],[951,473,156,2.7],[942,479,158,1.1],[934,472,159,0]],hairLow,18,true)
  stroke([[945,409,114],[963,424,125],[974,449,128],[968,476,137],[960,489,141]],.93)
  stroke([[922,401,116],[946,408,122],[959,432,136],[961,460,142],[954,487,148],[938,492,158],[928,486,163]],1.21,nib)
  stroke([[944,407,105],[961,422,109],[966,450,118],[962,483,121],[974,489,134]],.96,nib)
  stroke([[954,415,108],[969,447,109],[974,472,99],[990,502,77],[1008,537,32],[1004,561,12]],1.03)
  stroke([[956,413,104],[970,444,102],[975,477,97],[1003,520,72],[1014,545,52],[1011,562,32]],.92)
  stroke([[809,390,99],[804,429,91],[814,448,83],[834,453,72],[852,441,69]],1.43)
  stroke([[807,407,97],[805,437,86],[809,465,68],[822,485,57]],.98)

  // A second layer turns behind the bright curl under the earring.
  // Keep it close to the temple, clear of the bare shoulder.
  const underEar=lock([[851,364,65,0],[837,384,75,11,8],[834,399,79,10,9],
    [842,410,81,9,8],[861,408,78,7,6],[881,397,76,0]],cherry,20,true)
  underEar([[1.5,.42],[2.5,.52],[3.52,.08],[4.9,-.44]],1.17,nib)
  underEar([[2.1,-.41],[2.57,-.29],[3.2,-.38]],.74,reflected)
  stroke([[823,390,118],[807,406,125],[807,422,129],[817,437,125],[838,441,122],[854,433,125]],1.03)
  stroke([[818,391,123],[810,417,132],[815,430,131],[829,439,130],[854,430,127]],.72,reflected)

  // A low gather at the nape divides into a fan of rolling waves.
  tied=true
  offset.copy(w.joints.Ponytail.position)
  bind('Ponytail',(x,y,z)=>['Back fall',smooth((-restDirection(x,y,z).y-45)/116)])
  const tail=lock([[844,344,-58,0],[866,371,-83,39,37,.3],[883,405,-130,45,38,.25],[895,442,-163,50,41],
    [925,476,-181,47,45,-.19],[963,516,-176,36,42,.25],[981,564,-146,25,33,.12],[986,597,-123,14,15],[975,626,-108,0]],hair,30)
  tail([[1.3,-1.63],[2,-1.37],[3,-1.24],[4,-1.44],[5,-1.11],[6.21,-.99],[7.9,-.61]],1.24)
  tail([[4.19,1.11],[5.36,1.24],[6.27,1.22],[7.14,1.05],[7.97,.21]],[.1,1.52,3.06,1.37,.1],rim,1.32)
  tail([[2,2.96],[4,2.35],[5,2.36],[6.7,2.97],[7.75,3.17]],1.42)
  const crest=lock([[847,356,-66,0],[853,402,-136,36,35,-.15],[868,442,-191,45,32,-.36],
    [886,491,-220,46,32],[878,535,-236,46,38],[875,569,-242,28,25,-.18],[886,596,-234,14,14],[914,615,-217,0]],cherry,30)
  crest([[1.38,3.21],[2.39,3.56],[3.67,3.87],[4.88,3.41],[5.8,3.13]],1.56)
  crest([[2.51,2.41],[3.55,2.8],[5.51,2.17]],1.14)
  const center=lock([[837,341,-68,0],[830,380,-117,34,27],[816,423,-175,48,31],[801,466,-223,45,33],
    [783,515,-239,47,40,.07],[786,555,-248,43,33,.29],[805,585,-258,33,26,.23],[837,608,-247,18,14],
    [855,628,-231,6,6],[853,641,-222,0]],hair,32)
  center([[.51,2.67],[1.55,2.75],[2.58,3.29],[3.2,3.23],[4,3.08],[5.6,3.1],[6.95,2.78],[8.84,2.37]],1.47)
  center([[1.51,3.18],[2.55,3.61],[3.58,4.28],[4.3,4.1],[5,3.93],[6.2,3.67],[6.95,3.51]],1.14)
  const farTail=lock([[812,340,-73,0],[806,382,-106,38,33],[797,415,-159,35,29],[768,455,-210,28,35],
    [727,508,-240,33,33],[696,555,-215,22,22],[685,593,-184,14,14],[704,621,-169,0]],hairLow,22)
  farTail([[3.4,-.48],[4.3,-.26],[5.3,-.31],[6.22,-.17],[7,-.2]],1.13)
  farTail([[2,-2.38],[3,-2.07],[4.7,-2.51],[6.4,-2.29]],1.13)
  farTail([[1.36,3],[2.45,3.14],[4.54,3.51],[5.7,4.16],[6.6,3.46]],1.21)
  // A twisted section wraps around the gathering point. Several
  // locks then cross over each other and end at different heights.
  const band=lock([[907,353,-53,0],[900,365,-103,15,17],[875,358,-132,17,14],
    [842,359,-137,15,16],[809,367,-140,11,13],[792,381,-142,9,15],[774,401,-116,0]],hairLow,22)
  band([[.42,3.2],[1.26,3.34],[2.63,2.82],[3.92,2.66],[5.33,2.81]],1.51)
  band([[.88,2.71],[1.61,2.43],[2.4,2.32],[3.56,2.18]],1.19)
  band([[1.36,3.24],[1.77,3.47],[2.44,3.66]],1.05,reflected)
  const ribbon=lock([[794,334,-84,0],[804,355,-117,12,12],[830,372,-142,12,16],[863,378,-152,10,11],
    [889,387,-166,9,12],[911,408,-182,5,9],[931,444,-194,0]],hair,18)
  ribbon([[.16,3.14],[1.44,3.29],[2.57,3.69],[3.98,3.69],[5.93,3.34]],1.18)
  const twist=lock([[831,365,-125,0],[847,399,-192,18,17],[851,453,-238,24,25],
    [827,512,-269,34,22],[841,563,-278,29,23],[874,601,-259,19,14],[889,634,-237,9,7],[878,651,-217,0]],hair,27)
  twist([[1.41,2.66],[2.23,2.97],[3.71,3.63],[4.39,3.69],[5.92,3.21],[6.99,3.31]],1.36)
  twist([[2.6,2.57],[3.71,2.11],[4.63,2.43],[5.88,2.82],[6.92,3.13]],1.03)
  twist([[3.09,3.52],[3.51,3.45],[4.33,3.49]],1.03,reflected)
  const veil=lock([[893,386,-134,0],[913,420,-192,16,14],[927,457,-221,22,23],
    [918,514,-246,31,25],[909,555,-248,31,24],[925,589,-235,21,19],
    [953,605,-214,10,9],[961,627,-191,0]],cherry,27)
  veil([[.61,3.16],[1.7,2.54],[3.28,2.66],[4.12,3.36],[5.94,2.77],[6.94,2.89]],1.29)
  veil([[1.41,3.27],[2.33,3.66],[3.83,3.98]],.99)
  const flick=lock([[771,445,-196,0],[734,493,-256,14,17],[727,535,-261,25,19],[745,574,-255,27,20],
    [779,602,-268,17,13],[796,631,-260,8,6],[787,655,-232,0]],hair,29)
  flick([[.26,2.69],[1.62,2.91],[2.85,3.27],[4.88,2.65],[5.95,3.17]],1.24)
  // Pull the small returning lines along the outer ridges. Following
  // the same sections as the curls keeps the tips seated on a turn.
  flick([[2.51,3.74],[3.33,3.87],[4.41,3.55],[5.65,3.12],[6,2.51]],1.18)
  flick([[2.13,2.14],[2.98,2.41],[4.26,2.02],[5.46,2.23]],1.04)
  flick([[3.12,3.04],[3.44,3.07],[3.83,3.31]],[.21,1.36,.4],reflected)
  twist([[3.8,4.21],[4.58,4.04],[5.71,3.67],[6.34,3.42],[6.96,3.03]],1.03)
  center([[4.74,2.68],[5.27,2.86],[5.37,2.96]],.85,reflected)
  veil([[1.87,2.05],[3.21,2.26],[4.32,2.07],[5.57,2.41],[6.96,2.38]],1.14)
  veil([[2.36,1.78],[3.6,1.91],[5.13,2.08],[6.62,2.57]],.82)
  veil([[2.37,3.43],[2.63,3.49],[2.96,3.59]],[.17,1.19,.21],slate)
  farTail([[4.4,-.35],[4.95,-.51],[5.57,-.33],[6.32,-.43],[6.97,-.3]],1.14)
  farTail([[4.41,-.83],[5.24,-.97],[6.39,-.86],[6.65,-.72]],1.14)
  stroke([[718,515,-197],[687,553,-186],[679,596,-171],[702,620,-152]],1.11)
  stroke([[714,527,-201],[694,556,-187],[691,601,-169],[704,618,-152]],1.03)
  tied=false
  offset.set(0,0,0)
  // Behind the far ear the hair sweeps forward under the jaw. A broad
  // loop and a shorter split tip rest just beyond the far clavicle.
  bind('Head',(x,y,z)=>['Back fall',smooth((-restDirection(x,y,z).y-43)/72)])
  const under=lock([[750,347,-68,0],[736,378,-75,16,11],[725,412,-66,15,10],
    [714,434,-28,10,7],[719,448,6,8,5],[731,453,35,4,4],[744,439,52,0]],hairLow,22,true)
  under([[.4,2.7],[1.34,2.85],[2.4,3.13],[3.5,3.43],[4.6,3.36],[5.93,3.18]],1.14)
  under([[1.69,-.38],[2.95,-.37],[4.03,-.29],[5.12,-.43],[5.94,-.7]],1.33)
  under([[3.12,.51],[4,.37],[4.73,.21],[5.44,.15]],.91,shine)
  const turn=lock([[733,369,-49,0],[716,396,-32,6,6],[706,421,-9,6,5],
    [706,442,16,3.9,3.4],[716,453,33,2.92],[733,454,44,0]],hair,18,true)
  turn([[1.41,-.52],[2.56,-.4],[3.47,-.17],[4.18,.21],[4.97,.05]],1.16)
  turn([[2.11,2.48],[2.97,2.72],[3.94,3.07],[4.77,3.15]],.97)
  stroke([[720,399,-41],[703,420,-21],[704,444,-2],[717,459,18],[736,458,43],[747,447,51]],1.05)
  stroke([[723,398,-48],[714,436,-19],[719,450,4],[730,453,38]],.91,reflected)
}

export function poseBarHair(w,t){
  const {joints}=w
  joints['Shoulder curl'].quaternion.copy(headQ)
  joints['Back fall'].quaternion.copy(headQ)
  joints['Back fall'].rotateY(.013*sin(t*1.21-.2))
}
