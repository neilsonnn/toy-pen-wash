import { markDelayed } from './orbit-cards.js'
import { characterTime } from './character-time.js'
// Figure 01. Coordinates in drawing units (the standing figure is ~900 units high).
// The tailor works in bind space. Batch all the little cuts, hatching, etc. by
// pigment, then share the resulting skin buffers across both performances.
import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { batchSurfaces, markStroke } from './surfaces.js'
import { paint, ink } from './paint.js'

const V = (x=0,y=0,z=0)=> new T.Vector3(x,y,z)
const Q = (y=0,x=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const {sin,cos,PI} = Math
const tau=2*PI
const sat=x=>Math.max(0,Math.min(1,x))
const blend=(a,b,t)=>a+(b-a)*t
const sides=[-1,1]
function ring(rows,y) {
  let j=1
  while(j<rows.length-1&&rows[j][0]<y)j++
  const a=rows[j-1], b=rows[j]
  return a.map((n,i)=>blend(n,b[i],sat((y-a[0])/(b[0]-a[0]))))
}
function oval([y,w,d,z=0,x=0],a) {return [x+w*sin(a),y,z+d*cos(a)]}

// Each primitive is weighted to the current joint, optionally with a transition
// function returning the second joint and its influence in local coordinates.
function workshop(parent) {
  const bones=[], cuts=new Map(), joints={}
  let origin=V(), bone=null, transition
  function joint(name,par,x=0,y=0,z=0) {
    const b=new T.Bone()
    b.name=name
    b.position.set(x,y,z)
    const anchor=par?joints[par]:parent
    anchor.add(b)
    b.userData.index=bones.length
    bones.push(b)
    joints[name]=b
    return b
  }
  function at(name,fn) {
    bone=joints[name]
    origin=bone?bone.getWorldPosition(V()):V()
    transition=fn
  }
  function put(m,g) {
    if(!g.getAttribute('normal'))g.computeVertexNormals()
    g.deleteAttribute('uv')
    if(bone) {
      const pos=g.attributes.position, weights=[], ids=[]
      for(let i=0;i<pos.count;i++){
        const alt=transition?.(pos.getX(i),pos.getY(i),pos.getZ(i))
        const b2=alt?joints[alt[0]]:bone,w=alt?sat(alt[1]):0
        ids.push(bone.userData.index,b2.userData.index,0,0)
        weights.push(1-w,w,0,0)
      }
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
      g.translate(origin.x,origin.y,origin.z)
    }
    if(!cuts.has(m))cuts.set(m,[])
    cuts.get(m).push(g)
  }
  function surface(m,n,k,f) {
    const p=[], idx=[]
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      p.push(...f(i/n,j/k,i,j))
      if(i<n&&j<k){
        const l=j*(n+1)+i
        idx.push(l,l+1,l+n+1,l+1,l+n+2,l+n+1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(idx)
    put(m,g)
  }
  function loft(m,rows,n=24,evaluate=oval) {
    surface(m,n,rows.length-1,(u,v,i,j)=>evaluate(rows[j],(u-.5)*tau))
  }
  function patch(m,pts) {
    const g=new T.BufferGeometry(),idx=[]
    for(let i=2;i<pts.length;i++)idx.push(0,i-1,i)
    g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3))
    g.setIndex(idx)
    put(m,g)
  }
  function ellipse(m,p,r,rot=[0,0,0]) {
    const g=new T.SphereGeometry(1,14,10)
    g.scale(...r)
    g.applyQuaternion(Q(rot[1],rot[0],rot[2]))
    g.translate(...p)
    put(m,g)
  }
  // A nib line or tapered spindle along a spline. Radius may vary by knot.
  function stroke(m,pts,r=.58,steps=4,segments=5){
    const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
    const n=steps*(pts.length-1)
    const g=new T.TubeGeometry(c,n,1,segments,false)
    const pos=g.attributes.position, normal=g.attributes.normal
    const radii=Array.isArray(r)?r:null
    for(let j=0;j<=n;j++){
      const s=j/n
      const t=radii?s*(radii.length-1):0, a=Math.floor(t)
      const width=radii?blend(radii[a],radii[Math.min(a+1,radii.length-1)],t-a):r
      const p=c.getPointAt(s)
      for(let i=0;i<=segments;i++){
        const k=j*(segments+1)+i
        pos.setXYZ(k,p.x+width*normal.getX(k),p.y+width*normal.getY(k),p.z+width*normal.getZ(k))
      }
    }
    // Radius profiles are pen strokes. Constant-width tubes are also
    // used for the spectacle frames, chair rails and feet.
    if(radii && !bone?.userData.lid)markStroke(g,m,segments,{seam:true})
    put(m,g)
  }
  function finish(){
    parent.updateMatrixWorld(true)
    const skeleton=bones.length?new T.Skeleton(bones):null
    for(const [m,gs] of cuts){
      const g=batchSurfaces(gs)
      const o=skeleton?new T.SkinnedMesh(g,m):new T.Mesh(g,m)
      o.name=m.name
      if(skeleton) {
        o.bind(skeleton)
        o.frustumCulled=false
      }
      parent.add(o)
    }
  }
  return {joint, at, put, patch, ellipse, stroke, surface, loft, finish}
}

function colors(){
  const c=(region,base,shadow,highlight,spec,seed)=>paint(base,{region,shadow,highlight,spec,seed})
  return {
    pen:ink('#18141d'), black:ink('#100f16'), soft:ink('#353040'),
    skin:c('skin','#e5a48d','#9e9dc8','#ffe9da',.09,4),
    cool:paint('#b7b5d1',{region:'skin',shadow:'#9294b8',highlight:'#e7d5e1',spec:.09,seed:6,glaze:true}),
    warm:paint('#c78271',{region:'skin',shadow:'#956876',highlight:'#f5bead',spec:.05,seed:7,glaze:true}),
    hair:c('hair','#22202c','#14131c','#5c6179',.29,2),
    lock:c('hair','#2b2938','#191927','#62667d',.26,3),
    blue:ink('#56576e'),
    wool:c('cloth','#322e38','#1d1b28','#58556b',.13,3),
    lapel:c('cloth','#393443','#23202c','#646078',.15,6),
    pants:c('cloth','#302d39','#201d29','#49495f',.14,5),
    crease:c('cloth','#23212d','#171521','#49445b',.09,9),
    silk:c('detail','#babfe1','#929bc8','#edeef5',.39,4),
    shoe:c('cloth','#211e28','#13121c','#535669',.42,7),
    rim:c('detail','#858e80','#465468','#e4e1b0',.72,2),
    white:c('detail','#f4e6d9','#d1c7d4','#fff7ef',.45,8),
    shine:ink('#efeadc'),
  }
}

function head(w,m) {
  const {at,ellipse,stroke,patch,loft,surface}=w
  at('Head')
  // Sections are measured from the ear pivot. Narrow angular muzzle, flat
  // cheekbones, slight notch below the lip. The nose is integral to the face.
  const jaw=[
    [-67.25,.03,38,38,38,0],[-67,3,40,38,36,0],[-65,9,43,34,28,0],[-58,17,43,25,12,0],
    [-54,20,41.5,19,6,0],[-49,23,44,14,-3,0],[-47,24,45.5,12,-7,0],
    [-45,25,44.5,10,-10,0],[-39,29,44,6,-21,0],[-37,30,44,5,-25,5],
    [-35,31,44,5,-29,10],[-31,33,45,5,-34,6],[-23,37,46,5,-39,1.5],
    [-16,38,45,5,-42,0],[-8,38,44,5,-44,0],[1,39,46,5,-47,0],
    [15,40,47,5,-48,0],[31,41,43,3,-47,0],[48,34,32,1,-37,0],[57,2,2,0,-2,0],
  ]
  function face([y,width,front,side,back,nose],a,push=0){
    const t=cos(a), u=sin(a)
    const z=t>0?side+(front-side)*t**.8+nose*Math.exp(-u*u*34):side+(side-back)*t
    return [(width+push)*u,y,z+t*push]
  }
  loft(m.skin,jaw,48,face)
  const fp=(a,y,r=.7)=>face(ring(jaw,y),a,r)
  const line=(pts,r,col=m.pen)=>stroke(col,pts.map(([x,y])=>fp(x,y,1.02)),r)
  for(const s of sides){
    // Blue shadow cut under the cheekbone, deliberate white reserve at the eye.
    const side=[
      [-61,.76,1.51],[-56,.75,1.83],[-48,.83,2],[-38,.74,2.14],[-32,.71,2.23],
      [-27,.84,2.28],[-23,.91,2.18],[-17,.94,2],[-8,.95,1.83],[7,.78,1.64],[18,1,1.1]
    ]
    surface(m.cool,10,side.length-1,(u,v,i,j)=>{
      const [y,a,b]=side[j]
      return fp(s*blend(a,b,u),y,.45)
    })
    line([[s*.85,-60],[s*1.07,-52],[s*1.29,-46]],[.08,.48,.1])
    line([[s*.68,-31],[s*.72,-29],[s*.83,-28]],[.14,.51,.05])
    line([[s*.75,-25],[s*.88,-24]],[.45,.06])
    line([[s*.08,-37],[s*.17,-36],[s*.27,-37]],[.16,.58,.08])
    // A separate pivot for each blink. Eye paint follows the curvature of the skull.
    at('Lid'+s)
    const eye=(x,y,d)=>fp(s*x,y,d).map((a,i)=>a+(i===1?11:0))
    const eyeLine=(p,r,k=m.black)=>stroke(k,p.map(([x,y])=>eye(x,y,1.85)),r)
    patch(m.white,[[.31,-9],[.54,-5.5],[.78,-6],[.91,-10],[.56,-19],[.42,-17]].map(([a,y])=>eye(a,y,1.2)))
    ellipse(m.black,eye(.44,-11,1.75),[2.7,6.1,1.25],[0,.52*s,0])
    ellipse(m.shine,eye(.46,-9,3),[.64,1.2,.66])
    eyeLine([[.265,-10],[.4,-6.6],[.65,-5.1],[.85,-6.1],[1.01,-9]],[.19,1.3,1.08,.27])
    eyeLine([[.46,-18],[.57,-19],[.73,-16]],[.38,.66,.06])
    at('Head')
    line([[s*.23,-2],[s*.35,1],[s*.65,9],[s*.85,12],[s*.93,11]],[1.1,1.85,1.29,.1],m.black)
    // Auricle, folded cartilage and sideburn.
    ellipse(m.skin,[39*s,-10,4],[6,15,8],[.24,0,0])
    stroke(m.warm,[[44*s,-17,4],[45*s,-8,1],[44*s,-3,3],[43*s,-6,8]],[.2,2.4,1.25,.1])
    stroke(m.pen,[[44*s,-17,6],[45*s,-13,3],[45*s,-5,1],[44*s,-3,5],[44*s,-7,8]],[.06,.64,.86,.1])
    stroke(m.black,[[42*s,-23,6],[42*s,-18,9],[42*s,-8,11],[42*s,-4,10]],[.23,.68,1,.1])
    // Wire glasses. Draw dark contour beneath the finer pewter stroke.
    const lens=(a)=>[s*(20+17*cos(a)),-14+14.5*sin(a),53+1.6*cos(a)+2*sin(a)]
    const wire=Array.from({length:24},(_,i)=>lens(tau*i/23))
    stroke(m.pen,wire,1.25,1)
    stroke(m.rim,wire.map(([x,y,z])=>[x+.55*s,y+.22,z+.35]),.76,1)
    const arm=[[s*38,-8,55],[s*42,-7,39],[s*44,-3,17],[s*44,2,-4],[s*43,-7,-19]]
    stroke(m.pen,arm,1.68)
    stroke(m.rim,arm.map(([x,y,z])=>[x+.95*s,y+.53,z]),1.06)
    ellipse(m.rim,[s*38,-8,55],[2.4,2.1,2.5])
    stroke(m.shine,[[s*36,-12,55],[s*36,-9,56],[s*34,-6,56]],[.06,.65,.12])
    stroke(m.pen,[[s*28,-15,35],[s*29,-18,34]],[.52,.01])
  }
  stroke(m.pen,[[-5,-9,52],[0,-7.5,52],[5,-9,52]],1.3)
  stroke(m.rim,[[-5,-8.5,53],[0,-7,53],[5,-8.5,53]],.72)
  line([[-.44,-48],[-.17,-46.5],[0,-46.5],[.2,-46.7],[.45,-48]],[.06,.78,.89,.7,.1],m.black)
  line([[-.14,-51],[0,-51.2],[.19,-51.3]],[.05,.48,.05])
  hair(w,m)
}

function hair(w,m){
  const {stroke,surface}=w
  w.at('Head')
  // The hairline tilts around the cranium from high temple to low nape.
  surface(m.hair,48,16,(u,v)=>{
    const a=(u-.5)*tau
    const lower=blend(-.87,.44,sat(.52+.75*cos(a)))+.046*sin(a*9)+.034*sin(16*a)
    const t=blend(lower,PI/2,v)
    const r=cos(t)*(1+.025*sin(6*a+5*t)+.019*sin(13*a-t*3)+.012*cos(8*a+11*t))
    return [56*r*sin(a),5+66*sin(t),-3+(62-6*cos(a))*r*cos(a)]
  })
  const lock=(p,w,c=m.hair)=>stroke(c,p,w,5,9)
  lock([[3,59,-2],[8,59,25],[15,47,44],[16,21,49],[15,4,48]],[10,15,18,10,.14])
  lock([[-19,49,29],[-13,38,50],[-11,27,57],[-5,16,54]],[13,14,9,.09])
  lock([[3,50,31],[6,45,53],[12,62,60],[13,76,56]],[9,10,5,.1])
  lock([[8,38,51],[11,48,61],[17,60,66],[18,68,65]],[4,3,1.6,.08],m.lock)
  lock([[-4,48,46],[3,39,57],[7,37,70],[7,31,81]],[11,9,4,.1])
  lock([[-6,41,45],[-5,31,55],[1,24,69],[6,15,78]],[13,12,5,.14],m.lock)
  lock([[-14,40,37],[-16,27,47],[-15,15,55],[-11,7,62]],[13,10,8,.12])
  lock([[15,35,45],[26,29,49],[24,18,52],[21,7,51]],[10,7,3,.05])
  stroke(m.black,[[25,12,52],[25,24,53],[22,35,52],[20,42,50]],[.18,.87,.52,.04])
  for(const s of sides){
    const curl=(path,widths,material)=>lock(path.map(([x,y,z])=>[x*s,y,z]),widths,material)
    curl([[25,48,32],[33,36,29],[42,24,20],[48,12,-1],[46,-6,-22]],[10,14,13,11,.13])
    curl([[19,44,29],[31,29,27],[34,17,26],[38,12,27]],[9,8,4,.08],m.lock)
    curl([[41,34,17],[48,19,12],[43,5,12],[41,-11,12]],[7,8,4,.14])
    curl([[30,41,-27],[35,47,-39],[30,59,-46],[20,63,-40]],[13,9,5,.08])
    curl([[37,31,-26],[39,25,-38],[36,17,-53],[27,18,-68]],[11,10,5,.18],m.lock)
    curl([[29,9,-33],[31,7,-50],[25,-6,-64],[20,-7,-78]],[15,12,6,.16])
    curl([[22,2,-54],[26,-3,-62],[20,-2,-71],[15,-5,-84]],[5,3.3,1.6,.13])
    curl([[42,7,-7],[43,-4,-18],[35,-17,-31],[31,-26,-42]],[9,9,8,.04])
    curl([[35,-5,-25],[33,-16,-30],[27,-30,-24],[26,-37,-13]],[8,8,4,.05],m.lock)
    curl([[34,-13,-31],[33,-27,-36],[29,-37,-30],[25,-43,-22]],[9,7,3,.05])
    curl([[24,-14,-39],[27,-25,-45],[23,-33,-55],[18,-30,-62]],[11,7,4,.08])
    curl([[19,-19,-50],[19,-31,-50],[16,-44,-56],[12,-49,-60]],[7,8,5,.14],m.lock)
    for(let i=0;i<4;i++){
      const x=s*(51-i*1.6)
      stroke(m.blue,[[x,25+i*2,-4],[x+1*s,24+i*2,3],[x-2*s,27+i*2,12]],[.03,.42+.12*sin(i*3),.1])
    }
    stroke(m.black,[[s*40,-8,-9],[s*39,-14,-17],[s*36,-21,-23]],[.89,1.6,.07])
  }
  for(let i=-2;i<=2;i++){
    const x=i*6.4
    lock([[x,-12,-46],[x+4,-30,-50],[x-1,-46+sin(i*4)*6,-49],[x-6,-52+cos(i*2)*4,-49+i*3]],[9,9,4,.09])
  }
}

function tailor(w,m){
  const {at,stroke,surface,ellipse,loft,patch}=w
  // Interpolate over the waist and rib cage, leaving the lapel tip free.
  const coat=(x,y)=>y<65?['Pelvis',1-(y+5)/70]:['Chest',(y-85)/107]
  at('Spine',coat)
  const torso=[
    [-15,60,28,-12],[-5,100,54,-5],[29,102,64,-5],[48,95,65,-5],
    [80,84,59,-4],[94,86,61,-4],[110,83,58,-4],[134,90,60,-2],
    [147,91,58,-1],[167,96,64,0],[201,108,68,0],[228,119,64,-3],
    [247,115,57,-4],[259,104,50,-5],[265,76,47,-6],[279,44,41,-6],[285,30,31,-6],
  ]
  loft(m.wool,torso,40)
  const project=(x,y,h=1,back=false)=>{
    const [,w,d,z]=ring(torso,y)
    return [x,y,z+(back?-1:1)*(d*Math.sqrt(Math.max(0,1-(x/w)**2))+h)]
  }
  function seam(pts,r,back=false,col=m.pen,h=2) {
    stroke(col,pts.map(([x,y])=>project(x,y,h,back)),r)
  }
  function cloth(mat,rows,h=2,n=8,back=false){
    surface(mat,n,rows.length-1,(u,v,i,j)=>{
      const [y,l,r]=rows[j]
      return project(blend(l,r,u),y,h,back)
    })
  }
  function edged(mat,rows,h=2,n=8,back=false){
    cloth(mat,rows,h,n,back)
    for(const i of [1,2])
      seam(rows.map(r=>[r[i],r[0]]),[.48,1,.64,.96,.52],back,m.black,h+.1)
  }
  // Tucked shirt, severe high collar and a single ice-blue tie.
  edged(m.crease,[[126,1,2],[147,-12,13],[167,-22,23],[201,-35,37],[228,-40,43],[247,-36,42],[259,-31,39],[269,-24,24],[278,-18,18]],2)
  edged(m.silk,[[133,-2,1],[151,-15,15],[162,-14,15],[177,-13,13],[201,-10,10],[228,-6,6],[244,-4,4]],4)
  edged(m.silk,[[239,-4,4],[244,-6,7],[253,-10,12],[259,-7,8],[262,1,2]],5)
  for(const s of sides) {
    const sym=rows=>rows.map(([y,a,b])=>[y,s*a,s*b])
    const draw=(pts,r,col=m.black,h=3)=>seam(pts.map(([x,y])=>[s*x,y]),r,false,col,h)
    edged(m.crease,sym([[229,17,18],[246,7,25],[265,1,36],[277,15,38],[280,23,32]]),6)
    const lap=sym([[128,0,1],[148,13,22],[167,21,38],[202,31,54],[216,34,64],[222,35,48],[230,36,58],[247,38,51],[266,33,40],[275,30,32]])
    edged(m.lapel,lap,5)
    draw([[45,223],[51,222],[63,216]],[.6,.89,.27],m.black,5)
    draw([[5,127],[19,145],[38,158],[58,170]],[.1,.93,.15])
    draw([[9,119],[22,133],[56,150],[86,168]],[.1,1.07,.53,.1])
    draw([[92,212],[89,201],[81,180],[81,172],[86,166]],[.6,.81,.18])
    draw([[82,163],[63,155],[51,140]],[.26,.69,.18])
    draw([[33,78],[68,72],[73,65],[38,70]],[.29,1,.64,.45])
    draw([[50,68],[59,63],[73,60]],[.66,.18])
    draw([[80,98],[61,104],[50,99]],[.79,.87,.06])
    draw([[78,95],[60,99],[53,98]],[.23,.51,.17])
    // Shoulder yoke and sculpted darts, visible in the rear portrait.
    const rear=(p,r,h)=>seam(p.map(([x,y])=>[s*x,y]),r,true,m.black,h)
    rear([[8,271],[39,267],[66,260],[92,257],[106,252]],[.1,.55,.85,.14],2.2)
    rear([[97,252],[89,242],[86,223],[82,202],[71,168],[64,159]],[.25,.75,.66,.22],2)
    rear([[53,244],[51,214],[49,194],[46,182]],[.08,.62,.48,.11],1.2)
    rear([[28,229],[41,204],[57,179],[72,161]],[.1,.57,.65,.06],1.7)
    rear([[35,206],[56,178],[63,171]],[.43,.6,.16],1.8)
    rear([[11,254],[18,258],[21,256]],[.27,.89,.17],1.6)
    rear([[13,257],[15,260],[22,261]],[.45,.69,.11],1.2)
    // Split jacket tails flare behind the seated figure.
    at('Pelvis')
    const base= [ [-84,2,1,-81,85],[-58,15,6,-76,76],[-24,28,12,-67,66],[10,39,26,-48,58],[38,44,32,-40,47],[68,22,21,-40,46] ]
    loft(m.wool,base.map(([y,width,d,z,x])=>[y,width,d,z,s*x]),18)
    stroke(m.pen,[[s*85,-84,-81],[s*65,-53,-76],[s*48,-29,-63],[s*23,9,-63]],[.39,1,.16])
    at('Spine',coat)
  }
  seam([[-3,273],[-3,265],[0,258],[-1,247],[1,224],[2,192],[2,168],[0,114]], [.14,.76,.63,.17],true)
  seam([[1,132],[-14,115],[-21,92],[-19,62],[-13,37],[-4,23]],[.5,.94,.62,.16])
  seam([[-22,91],[-35,79],[-38,76]],[.2,.61,.04])
  seam([[37,218],[66,221],[76,222],[76,216],[36,213]],[.5,1.14,.6,.8],false,m.black,5.3)
  for(const y of [115,79]){
    const p=project(-9,y,4)
    ellipse(m.black,p,[5,5,2.8])
    ellipse(m.lapel,[p[0],p[1],p[2]+1.6],[3.8,3.7,2])
  }
  // Folded collar surrounding the lower part of the neck.
  at('Neck',(x,y)=>y>38?['Head',(y-38)/40]:['Chest',(21-y)/29])
  loft(m.skin,[[-17,28,24,1],[2,28,26,0],[25,25,23,0],[49,25,23,2],[64,28,22,1],[70,17,18,0]],28)
  for(const s of sides){
    patch(m.cool,[[s*24,53,11],[s*28,42,4],[s*24,17,-8],[s*9,9,-26],[s*15,42,-22]])
    stroke(m.pen,[[s*21,17,13],[s*23,28,10],[s*24,43,8]],[.96,.68,.07])
  }
  at('Neck',(x,y)=>['Chest',(.5-y*.02)])
  loft(m.crease,[[-21,46,41,-7],[-10,43,37,-4],[9,35,33,-2],[15,34,32,-2],[16,28,26,0]],32)
  loft(m.lapel,[[-18,55,48,-7],[-7,49,44,-7],[1,43,40,-5],[3,42,39,-5],[3,35,32,-4]],32)
  for(const [r,y] of [[54,-17],[42,2],[34,15]]){
    const dots=Array.from({length:33},(_,i)=>{
      const a=tau*i/32
      return [r*sin(a),y+sin(3*a),-r*.12+(r-2.7)*cos(a)]
    })
    stroke(m.black,dots,.69,1)
  }
}

function limbs(w,m,s) {
  const {at,stroke,loft,ellipse,patch}=w
  // Creases wrap around the limb, so the same drawing works from behind.
  function fold(rows,p,r=[.07,.93,.45,.06],col=m.black,h=1.2) {
    stroke(col,p.map(([y,a])=>{
      const row=ring(rows,y)
      row[1]+=h
      row[2]+=h
      return oval(row,a*s)
    }),r)
  }
  at('Upper arm'+s,(x,y)=>['Forearm'+s,(-y-137)/64*.54])
  const jacket=[
    [-197,10,9,-5],[-189,31,24,-7],[-174,40,37,-4],[-162,39,39,0],[-148,37,42,2],
    [-136,39,43,-1],[-127,40,38,-2],[-119,36,33,-3],[-102,34,37,0],
    [-90,35,36,-1],[-84,40,39,0],[-77,39,41,1],[-73,32,34,0],
    [-62,34,35,1],[-50,39,39,-1],[-28,41,42,-2],[-7,41,44,0],[9,39,46,-1],
    [24,35,40,-2],[31,24,27,-2],[34,5,9,-2],[35,.1,.1,-2]
  ]
  loft(m.wool,jacket,24)
  fold(jacket,[[-14,.21],[-33,.4],[-56,.3],[-78,.17],[-91,.44],[-117,.3]],[.11,1,.63,.97,.24])
  fold(jacket,[[-75,1.6],[-71,1.25],[-64,1.1],[-61,.81]])
  fold(jacket,[[-87,2.7],[-87,2.3],[-94,2.1],[-99,1.74]])
  fold(jacket,[[-112,.29],[-116,.68],[-119,.9],[-114,1.22],[-109,1.36]],[.28,.84,1.27,.68,.07])
  fold(jacket,[[-111,.82],[-117,1.29],[-119,1.53],[-114,1.84]])
  fold(jacket,[[-123,.63],[-125,1.26],[-128,1.46],[-134,1.72]])
  fold(jacket,[[-134,.27],[-137,.9],[-143,1.44],[-150,1.78],[-163,2.09]])
  fold(jacket,[[-146,1.13],[-142,1.47],[-141,1.74],[-137,1.99]])
  fold(jacket,[[-12,2.6],[-33,2.55],[-62,2.69],[-77,2.95],[-86,2.78]], [.18,.78,.64,.16])
  at('Forearm'+s,(x,y)=>y>-49?['Upper arm'+s,(y+49)/94*.63]:['Wrist'+s,(-y-118)/61*.37])
  const sleeve=[
    [-145,31,34,0],[-142,35,36,0],[-133,35,37,0],[-101,34,35,0],[-76,37,35,0],
    [-47,38,34,0],[-35,39,37,0],[-25,40,37,0],[-5,38,35,-2],[15,33,30,-1],[25,15,14,0]
  ]
  loft(m.wool,sleeve)
  loft(m.crease,[[-146,17,18,0],[-145,32,34,0],[-143,32,34,0]])
  loft(m.silk,[[-155,14,14,0],[-153,18,17,0],[-140,22,21,0],[-134,21,21,0]])
  fold(sleeve,[[-139,1.94],[-113,1.97],[-94,2.02],[-45,1.96],[-19,2.08]],[.48,.84,.68,.11])
  fold(sleeve,[[-125,.45],[-101,.64],[-78,.73],[-60,1.06],[-57,1.18]])
  fold(sleeve,[[-87,.93],[-69,1.03],[-57,1.07],[-37,.91]])
  fold(sleeve,[[-62,.84],[-58,1.04],[-44,1.19],[-38,1.19]])
  for(const y of [-128,-116,-104]){
    const p=oval([y,36,36,0],2.15*s)
    ellipse(m.black,p,[4.5,3.4,3.8])
    ellipse(m.lapel,[p[0]+1.7*s,p[1]+.3,p[2]-1],[3.2,2.2,2.6])
  }
  at('Wrist'+s)
  loft(m.skin,[[-46,10,4,1],[-43,16,6,1],[-35,17,8,0],[-24,16,9,0],[-15,13,9,-1],[0,12,10,-2],[11,12,11,0]],16)
  stroke(m.warm,[[-12*s,-36,6],[-9*s,-26,7],[-7*s,-15,7]],[.04,1.27,.09])
  stroke(m.pen,[[13*s,-30,3],[10*s,-24,6],[8*s,-20,7]],[.14,.51,.06])
  // Five independently posable rays. The thumb folds across the palm.
  for(let i=0;i<5;i++){
    const thumb=i===4
    const l=[32,37,33,27,25][i], a=thumb?5.5:4.35-.24*i
    at('Digit'+s+'_'+i,(x,y)=>y>-4?['Wrist'+s,(y+4)/11]:['Tip'+s+'_'+i,(-y/l-.33)/.41])
    loft(m.skin,[[-l*.56,a*.87,a*.93],[-l*.49,a,a],[-l*.15,a*.95,a],[0,a,a],[5,a*.78,a*.78]],10)
    at('Tip'+s+'_'+i,(x,y)=>['Digit'+s+'_'+i,y/7])
    loft(m.skin,[[-l*.52,.7,.7,-2],[-l*.46,a*.61,a*.6,-1.4],[-l*.26,a*.9,a*.93,0],[0,a*.91,a*.96,0],[4,a*.78,a*.79,0]],10)
    stroke(m.pen,[[-a*.7,0,a*.72],[0,-.4,a],[a*.55,-1,a*.8]],[.09,.59,.04])
    stroke(m.warm,[[0,-l*.24,a*.88],[0,-l*.34,a*.75],[0,-l*.4,a*.44]],[.11,1.22,.12])
  }

  at('Thigh'+s,(x,y)=>y>-50?['Pelvis',(y+50)/114]:['Shin'+s,(-y-211)/70*.42])
  const thigh=[
    [-274,22,18,-4],[-264,42,38,1],[-244,49,51,2],[-223,52,53,1],[-208,50,50,0],
    [-197,53,52,-1],[-179,49,53,0],[-150,48,54,0],[-103,48,56,1],[-65,51,59,0],
    [-44,53,61,0],[-9,55,63,0],[14,54,55,0],[39,43,43,-2],[53,20,20,-2],[55,.1,.1,0]
  ]
  loft(m.pants,thigh)
  fold(thigh,[[-48,1.63],[-95,1.64],[-150,1.75],[-196,1.74],[-227,1.91]],[.05,.97,.47,.6,.08])
  fold(thigh,[[-95,1.29],[-131,1.33],[-167,1.51],[-190,1.6]])
  fold(thigh,[[-88,1.04],[-102,.72],[-111,.28],[-109,.19]])
  fold(thigh,[[-122,1.23],[-127,1.04],[-132,.67],[-132,.46]])
  fold(thigh,[[-162,1.1],[-188,1.22],[-196,1.38],[-190,1.63],[-179,1.77]])
  fold(thigh,[[-185,.4],[-203,.69],[-205,.83],[-201,1.13]])
  fold(thigh,[[-224,.21],[-212,.69],[-207,1.13],[-215,1.29]])
  at('Shin'+s,(x,y)=>['Thigh'+s,(y+37)/74*.38])
  const shin=[
    [-243,42,47,1],[-239,47,49,0],[-214,45,49,0],[-161,42,48,-1],
    [-86,43,47,-3],[-64,44,48,-3],[-47,43,48,-2],[-34,47,46,0],[-27,43,46,1],
    [-16,44,48,0],[1,45,48,0],[21,39,42,0],[35,24,26,-2],[39,.1,.1,0]
  ]
  loft(m.pants,shin)
  fold(shin,[[-3,.24],[-38,.21],[-104,.19],[-186,.27],[-239,.32]],[.35,1,.78,.53])
  fold(shin,[[-37,1.56],[-77,1.64],[-173,1.56],[-233,1.59]],[.1,.89,.55,.12])
  fold(shin,[[-4,.95],[-29,1.23],[-49,1.43],[-72,1.49]])
  fold(shin,[[-16,1.6],[-28,1.75],[-56,1.92],[-85,1.97]])
  fold(shin,[[-38,2.1],[-26,1.93],[-17,1.67],[-7,1.24]])
  fold(shin,[[-208,.17],[-215,.38],[-225,.46],[-235,.46]])
  loft(m.crease,[[-244,22,20,0],[-243,42,47,0]])
  loft(m.crease,[[-271,18,17,1],[-258,19,19,0],[-214,23,22,0]],16)
  at('Ankle'+s)
  // Welt, stacked heel and a narrow pointed toe.
  loft(m.shoe,[[-44,22,62,42],[-40,24,67,43],[-31,24,68,43],[-27,24,63,39],[-23,23,51,27],[-18,22,40,17],[-9,21,29,5],[5,20,22,0],[14,18,20,0]])
  loft(m.black,[[-50.1,.01,.01,-3],[-50,20,19,-3],[-48,22,23,-3],[-37,22,23,-3]])
  loft(m.black,[[-46.1,.01,.01,44],[-46,20,59,44],[-43,24,68,43],[-39,24,68,43]])
  stroke(m.soft,[[22*s,-39,-3],[24*s,-38,37],[20*s,-36,79],[12*s,-34,94],[0,-33,104]],[.8,.72,.5,.13])
  for(let i=0;i<4;i++){
    const y=-9-i*3.4,z=34+i*5.4
    stroke(m.pen,[[-16,y-5,z],[0,y+2,z],[16,y-4,z-.3]],[.45,1.6,.6])
  }
}

function makeSuit(m){
  const model=new T.Group()
  const w=workshop(model), b=w.joint
  b('Pelvis')
  b('Spine','Pelvis')
  b('Chest','Spine',0,135)
  b('Neck','Chest',0,145,1)
  b('Head','Neck',0,89,0)
  for(const s of sides){
    b('Lid'+s,'Head',0,-11,0).userData.lid=true
    b('Upper arm'+s,'Chest',s*106,117)
    b('Forearm'+s,'Upper arm'+s,0,-166)
    b('Wrist'+s,'Forearm'+s,0,-150)
    for(let i=0;i<5;i++){
      const d='Digit'+s+'_'+i
      b(d,'Wrist'+s,i===4?-14*s:(i-1.5)*7.7*s,i===4?-21:-39,i===4?-1:1)
      b('Tip'+s+'_'+i,d,0,-[32,37,33,27,25][i]*.5)
    }
    b('Thigh'+s,'Pelvis',s*50,0)
    b('Shin'+s,'Thigh'+s,0,-248)
    b('Ankle'+s,'Shin'+s,0,-257)
  }
  head(w,m)
  tailor(w,m)
  for(const s of sides)limbs(w,m,s)
  w.finish()
  return model
}

function pose(model,portrait){
  const bones={}
  model.traverse(o=>{if(o.isBone)bones[o.name]=o})
  // Independent target directions for each segment, in the drawing's axes.
  // Do all the posing before placing (and scaling) the actor in the scene.
  function orient(name,q) {
    const b=bones[name]
    b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q))
  }
  function aim(name,direction,hint){
    const Y=V(...direction).normalize().negate()
    const X=V().crossVectors(Y,V(...hint)).normalize()
    const Z=V().crossVectors(X,Y)
    orient(name,new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)))
  }
  const forward=[-.78,0,.63], up=[0,1,0]
  orient('Pelvis',Q(portrait?-2.68:-1.27))
  orient('Spine',portrait?Q(-2.77,.06,.015):Q(-.76,-.32,.065))
  orient('Chest',portrait?Q(-2.86,.04,.013):Q(-.73,-.27,.121))
  orient('Neck',portrait?Q(-2.04,.31):Q(-1.22,.255))
  orient('Head',portrait?Q(-1.701,.017,.015):Q(-1.339,.087,-.018))
  for(const s of sides){
    const near=s===1
    const arm='Upper arm'+s, hand='Wrist'+s, fore='Forearm'+s
    const hip='Thigh'+s, leg='Shin'+s, foot='Ankle'+s
    if(portrait){
      aim(arm,near?[-.42,-.88,.28]:[.18,-.97,-.16],[-.2,0,-1])
      aim(fore,[-.06,-.89,-.47],[-.1,0,-1])
      orient(hand,Q(-2.5,.46))
      orient(hip,Q(-2.71,.09*s,-.13*s))
      orient(leg,Q(-2.72,-.04,-.06*s))
      orient(foot,Q(-2.67+.19*s))
    }else{
      aim(arm,near?[61,-108,108]:[-32,-87,138],forward)
      aim(fore,near?[-113,-15,98]:[-65,-47,127],up)
      orient(hand,near?Q(-.37,-.13,-.51):Q(-.82,-.32,-.62))
      aim(hip,near?[-200,71,128]:[-205,18,138],up)
      aim(leg,near?[61,-246,32]:[19,-256,12],forward)
      orient(foot,near?Q(-1.03,.418):Q(-.994,.03))
    }
    for(let i=0;i<5;i++){
      const a=i===4
      bones['Digit'+s+'_'+i].quaternion.copy(Q(0,a?.37:.18+i*.085,a?-.41*s:s*(.14*i-.18)))
      bones['Tip'+s+'_'+i].quaternion.copy(Q(0,a?.3:.59+i*.09,a?.52*s:.18*s))
    }
  }
  if(portrait){
    model.name='Suit · looking back'
    model.position.set(1017,-246,-490)
    model.scale.setScalar(2.096)
  }else{
    model.name='Suit · seated'
    model.position.set(442,357,0)
  }
  const rests={}
  for(const [name,b] of Object.entries(bones))rests[name]=b.quaternion.clone()
  const move=(name,y=0,x=0,z=0)=>bones[name].quaternion.copy(rests[name]).multiply(Q(y,x,z))
  return (t,hand,eyes)=>{
    const eye=eyes+(portrait?2.51:0)
    const ti=t+(portrait?2.51:0)
    const wrist=hand+(portrait?2.51:0)
    const arm=sin(wrist*1.67)+.2*sin(wrist*3.34)
    const inhale=sin(ti*1.67)+.2*sin(ti*3.34)
    const turn=sin(.67*ti)*.047+sin(1.37*ti)*.023
    const blink=1-.966*Math.exp(-1 * (((eye%4.17)-1.02)/.073)**2) - .94*Math.exp(-1 * (((eye%8.34)-7.51)/.078)**2)
    move('Chest',.005*sin(.79*ti),-.008*inhale,.003*sin(1.2*ti))
    move('Neck',.24*turn,.009*inhale)
    move('Head',turn,.015*sin(ti*1.36)+.011*sin(ti*.64),.012*sin(ti*.57))
    for(const s of sides) {
      bones['Lid'+s].scale.y=blink
      move('Upper arm'+s,0,.007*arm,-s*.006*arm)
      move('Wrist'+s,.036*sin(1.24*wrist),.032*sin(1.39*wrist))
      for(let i=0;i<4;i++)move('Tip'+s+'_'+i,0,.063*sin(wrist*1.47+.34*i))
    }
    if(!portrait)move('Ankle1',0,.062*sin(ti*2.06)+.022*sin(ti*4.12))
  }
}

function foldingChair(m){
  const group=new T.Group()
  group.name='Steel folding chair'
  const w=workshop(group)
  const {stroke,ellipse,patch}=w
  const steel=paint('#a7b1d7',{region:'set',shadow:'#53608b',highlight:'#f0efea',spec:.58,seed:4})
  const seat=paint('#444d68',{region:'set',shadow:'#252838',highlight:'#8997ca',spec:.34,seed:2})
  const glint=ink('#d9ddf1')
  function rail(a,b,r=5.2) {
    stroke(m.pen,[a,b],r+1.1,1,12)
    stroke(steel,[a,b].map(([x,y,z])=>[x,y,z+2.1]),r,1,10)
  }
  for(const i of [0,1]){
    const p=(x,y,z)=>[x-174*i,y,z-168*i]
    rail(p(515,62,36),p(395,296,180),5.3)
    rail(p(402,62,170),p(637,528,-95))
    rail(p(395,298,180),p(521,298,35))
    for(const [x,y,z] of [[520,297,37],[459,174,107],[603,461,-54]]){
      ellipse(m.pen,p(x,y,z+7),[4.1,4.8,3])
      ellipse(steel,p(x,y,z+9),[2.4,3.1,2.6])
    }
    stroke(glint,[p(424,104,155),p(469,194,103),p(504,264,63)],[.09,.79,.17])
    for(const [x,z] of [[402,170],[515,36]])stroke(m.pen,[p(x,61,z),p(x+4,69,z-5)],7.5)
  }
  rail([221,297,12],[395,297,180],6.1)
  patch(seat,[[221,305,12],[395,305,180],[521,305,35],[347,305,-133]])
  patch(seat,[[412,427,-206],[586,427,-38],[637,528,-95],[463,528,-263]])
  rail([463,528,-263],[637,528,-95],6.6)
  stroke(m.pen,[[221,306,12],[302,306,90],[395,306,180]],[.72,1.1,1])
  // Dry brush shadow on the paper under the shoes and feet.
  for(let j=0;j<6;j++){
    const marks=[], radii=[]
    for(let i=0;i<33;i++){
      const t=i/32
      marks.push([143+419*t+4*sin(i*j),58+cos(i*.95+j*.6)*2+sin(i*3+j*6)*3.6,20*j-9*i])
      radii.push((.66+.3*cos(i*.53+j*.97))*(1+3*sin(PI*t))*(1-t*.41))
    }
    stroke(m.pen,marks,radii,2,4)
  }
  w.finish()
  return group
}

export function createSuit(){
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-728,728,409.5,-409.5,10,5200)
  const target=V(728,408,0)
  camera.position.set(728,408,2350)
  camera.lookAt(target)
  const m=colors()
  const seated=makeSuit(m)
  const standing=clone(seated)
  // All the swatches on a figure can use one bone texture.
  const skeleton=standing.children.find(o=>o.isSkinnedMesh).skeleton
  standing.traverse(o=>{if(o.isSkinnedMesh)o.skeleton=skeleton})
  const sit=pose(seated,false)
  const turn=pose(standing,true)
  for(const actor of [seated,standing])markDelayed(actor,actor.getObjectByName('Head'))
  scene.add(seated,standing,foldingChair(m))
  return {scene,camera,target,update(t,dt,settings){
    const {body,hand,eyes}=characterTime(t,settings)
    sit(body,hand,eyes)
    turn(body,hand,eyes)
  }}
}
