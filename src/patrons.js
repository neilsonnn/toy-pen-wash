// The izakaya cast shares one set of body measurements and the same joint
// hierarchy. Each character is tailored around a different relaxed bind
// pose. Distances are centimetres, +Z faces forward, Y is up.
import * as T from 'three'
import { dinerHead } from './night-diners.js'
import { counterPortrait } from './night-portrait.js'
import { nightSeconds } from './character-time.js'
import { markDelayed } from './orbit-cards.js'
import { batchSurfaces, markStroke } from './surfaces.js'
import { paint, ink } from './paint.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const {sin,cos,PI}=Math, tau=PI*2
const sat=n=>Math.max(0,Math.min(1,n))
const lerp=(a,b,u)=>a+(b-a)*u
const smooth=u=>sat(u)**2*(3-2*sat(u))
const sides=[-1,1]
const pen=ink('#1b1c2c'), dry=ink('#454357'), sky=ink('#a0bfda'), white=ink('#fff7e4')
const detail=(base,shadow,spec=.14)=>paint(base,{region:'detail',shadow,spec})
const cloth=(base,shadow)=>paint(base,{region:'cloth',shadow,spec:.085})
const rubber=detail('#38323d','#191a28')
const red=detail('#ff473b','#dc2636'), cream=detail('#efe3cf','#9da2ba')
const bottle=detail('#568c75','#1d3d44',.38), blueGlass=detail('#779ab1','#364b6b',.5)
const amber=detail('#efb359','#975837',.34), beerHead=detail('#faedd3','#c7c7bf',.34)
const porcelain=detail('#babfce','#727e9d',.14), wood=detail('#954e37','#4c2a24')

const spl=(pts)=>new T.CatmullRomCurve3(pts.map(p=>V(...p)))
function interpolate(rows,t){
  const i=Math.max(0,Math.min(rows.length-2,Math.floor(t)))
  return rows[i].map((n,k)=>lerp(n,rows[i+1][k],sat(t-i)))
}

function atelier(name){
  const root=new T.Group(), bones=[], joints={}, anchors={}, parts=new Map()
  root.name=name
  function joint(id,parent,p){
    const b=new T.Bone()
    b.name=id
    b.position.copy(V(...p))
    if(parent)b.position.sub(anchors[parent])
    anchors[id]=V(...p)
    joints[id]=b
    b.userData.index=bones.length
    bones.push(b)
    ;(parent?joints[parent]:root).add(b)
    return id
  }
  let weights, origin=V(), turn=Q()
  function at(s,p=[0,0,0],q=Q()){
    weights=s
    origin=V(...p)
    turn=q
  }
  function add(material,g){
    g.deleteAttribute('uv')
    if(!g.attributes.normal)g.computeVertexNormals()
    g.applyQuaternion(turn).translate(...origin)
    if(weights){
      const p=g.attributes.position, count=p.count, indexes=new Uint16Array(count*4), values=new Float32Array(count*4)
      const pt=V()
      for(let k=0;k<count;k++){
        pt.fromBufferAttribute(p,k)
        const pair=typeof weights==='string'?[weights,weights,0]:weights(pt)
        const [a,b=a,w=0]=pair
        indexes[k*4]=joints[a].userData.index
        indexes[k*4+1]=joints[b].userData.index
        values[k*4]=1-sat(w)
        values[k*4+1]=sat(w)
      }
      g.setAttribute('skinIndex',new T.BufferAttribute(indexes,4))
      g.setAttribute('skinWeight',new T.BufferAttribute(values,4))
    }
    if(!parts.has(material))parts.set(material,[])
    parts.get(material).push(g)
  }
  function grid(m,n,h,evaluate,loop=false){
    const positions=[],indices=[],w=loop?n:n+1
    for(let j=0;j<=h;j++)for(let i=0;i<w;i++){
      positions.push(...evaluate(i/n,j/h,i,j))
      if(j<h&&i<n){
        const a=w*j+i,b=w*j+(i+1)%w
        indices.push(a,b,b+w,a,b+w,a+w)
      }
    }
    const g=new T.BufferGeometry()
    g.setIndex(indices)
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    add(m,g)
    return g
  }
  function ball(m,p,r,rot=Q(),n=14){
    add(m,new T.SphereGeometry(1,n,Math.round(n*.61)).scale(...r).applyQuaternion(rot).translate(...p))
  }
  function loft(m,rows,n=24,evalPoint=oval){
    grid(m,n,rows.length-1,(u,v,i,j)=>evalPoint(rows[j],u*tau,j),true)
  }
  // Sample every knot, even when a cuff is less than a centimetre from
  // the next fold. Parallel transport keeps the section continuous at bends.
  function tube(m,rows,width=.11,n=5,steps=3,table=-Infinity) {
    const c=spl(rows), count=steps*(rows.length-1)
    const radii=rows.map(row=>[row[3]??width])
    const tangent=V(),prev=c.getTangent(0),w=V(1,0,0),v=V(),point=V(),rotation=Q()
    if(Math.abs(prev.x)>.8)w.set(0,1,0)
    w.cross(prev).normalize()
    const g=grid(m,n,count+2,(u,_,i,j)=>{
      const t=sat((j-1)/count)
      if(i===0){
        c.getPoint(t,point)
        c.getTangent(t,tangent)
        rotation.setFromUnitVectors(prev,tangent)
        w.applyQuaternion(rotation).normalize()
        v.crossVectors(tangent,w)
        prev.copy(tangent)
      }
      const radius=j&&j<count+2?interpolate(radii,t*(rows.length-1))[0]:.001
      const p=point.clone().addScaledVector(w,cos(u*tau)*radius).addScaledVector(v,sin(u*tau)*radius)
      // A soft contact patch compresses the bottom of a resting sleeve.
      if(p.y<table+4){
        const d=p.y-table
        p.y=table+.5*(d+Math.sqrt(d*d+.49))
      }
      return p
    },true)
    // Interpolate directly on the swept surface so the garment strokes
    // adhere to the bends even when different characters share a pattern.
    if(n<18)return g
    const verts=g.attributes.position
    return (side,reference)=>{
      const ring=Math.round(reference*steps)+1
      let offset=0
      for(let i=1;i<n;i++)if(side*verts.getX(ring*n+i)>side*verts.getX(ring*n+offset))offset=i
      const atRing=(j,i)=>V().fromBufferAttribute(verts,j*n+(i+n)%n)
      return (t,a)=>{
        const j=1+t*steps,row=Math.floor(j),k=offset+a*side,i=Math.floor(k)
        const arc=r=>atRing(r,i).lerp(atRing(r,i+1),k-i)
        return arc(row).lerp(arc(row+1),j-row).toArray()
      }
    }
  }
  function line(pts,r=.142,m=pen){
    const rows=pts.map((p,i)=>[...p,p[3]??r*(i===0?.38:i===pts.length-1?.07:1)])
    const g=tube(m,rows,r,4,2)
    if(typeof weights!=='string'||!joints[weights].userData.lid)markStroke(g,m,4)
  }
  function finish(scene) {
    root.updateMatrixWorld(true)
    const skeleton=bones.length?new T.Skeleton(bones):null
    for(const [m,gs] of parts) {
      const g=batchSurfaces(gs)
      const surface=skeleton?new T.SkinnedMesh(g,m):new T.Mesh(g,m)
      if(skeleton){surface.bind(skeleton);surface.frustumCulled=false}
      surface.name=name+' / '+m.name
      root.add(surface)
    }
    parts.clear()
    scene.add(root)
    return root
  }
  return {root,joints,joint,at,grid,ball,loft,tube,line,finish}
}

function oval([y,w,d,z=0,x=0],a){return [x+w*sin(a),y,z+d*cos(a)]}

const tailoring={
  cap:{shirt:['#a4b8d0','#99abbf'],leg:['#637996','#526580'],skin:['#636074','#4c4a60'],hair:'#292839',lean:18.4,shoulder:54.9,heft:1.05,head:66,headOffset:[-5.67,8.83],yaw:-.67,scale:1},
  bob:{shirt:['#2a3951','#202d43'],leg:['#64768c','#4e607c'],skin:['#966e67','#62565d'],hair:'#252432',lean:14.6,shoulder:40,heft:.91,head:52.4,headOffset:[-2.9,6.8],yaw:-.344,scale:.84},
  host:{shirt:['#e5c8b1','#989bb0'],leg:['#494559','#2e2d3f'],skin:['#6a6772','#41465d'],hair:'#37394d',lean:16,shoulder:41,heft:.99,head:57,headOffset:[-3,5.6],yaw:.27,scale:.965},
  diner:{shirt:['#8f9aae','#767488'],leg:['#949bb3','#67738a'],skin:['#db916e','#8c5d54'],hair:'#292637',lean:8.6,shoulder:41.6,heft:.75,head:56.4,headOffset:[1.5,6.27],yaw:1.465,scale:.61},
  walker:{shirt:['#655c76','#494558'],leg:['#6c6b81','#40455b'],skin:['#bd8267','#805046'],hair:'#4e3838',lean:3,shoulder:49,heft:.97,head:69,headOffset:[0,4.1],yaw:-.05,scale:.55},
}

function wardrobe(style){
  const c=tailoring[style]
  return {
    ...c,
    shirt:cloth(...c.shirt),cuff:cloth(c.shirt[0],c.shirt[1]),
    inset:cloth(c.shirt[1],'#363d58'),leg:cloth(...c.leg),
    skin:paint(c.skin[0],{region:'skin',shadow:c.skin[1],spec:.088}),
    hair:paint(c.hair,{region:'hair',shadow:'#171627',spec:.093}),
    flare:ink(style==='host'?'#64677e':'#434254')
  }
}

// Trace the pen in the cloth's own two coordinates. Ease into the
// downstroke, vary pressure through the bend, then lift to a fine tip.
function garmentPen(line,onCloth){
  return (path,width=.145,color=pen)=>{
    const curve=spl(path),n=(path.length-1)*4
    line(Array.from({length:n+1},(_,i)=>{
      const t=i/n,p=curve.getPoint(t)
      const pressure=(.14+.86*smooth(t*5))*(1-.94*smooth((t-.72)/.28))
      return [...onCloth(p.x,p.y),width*pressure*(.92+.08*sin(t*10))]
    }),width,color)
  }
}

function jacket(r,c,style){
  const {ball,loft,grid,tube,line,at,joint}=r
  const {lean:z,shoulder:y,heft:h,shirt,skin}=c
  joint('Pelvis',null,[0,0,0])
  joint('Spine','Pelvis',[0,y*.29,z*.24])
  joint('Chest','Spine',[0,y*.73,z*.74])
  joint('Neck','Chest',[0,y+3,z+1])
  const head=[c.headOffset[0],c.head,z+c.headOffset[1]]
  joint('Head','Neck',head)
  const spine=p=>p.y<y*.49?['Pelvis','Spine',smooth((p.y+4)/(y*.5))]:['Spine','Chest',smooth((p.y/y-.49)*3.7)]
  const steps=[
    [-7,13,10,-.26],[-5,17.88,12,-.16],[-2,18.64,12.38,-.09],
    [y*.08,18.82,13.68,.004],[y*.17,18.11,14.3,.076],[y*.22,18.74,14.77,.145],
    [y*.267,17.11,13.46,.207],[y*.398,17.76,14.36,.334],[y*.523,18.19,14.58,.48],
    [y*.66,19.78,14.26,.64],[y*.74,20.2,13.55,.74],[y*.87,21.1,11.25,.854],
    [y*.956,21.2,9.36,.951],[y+.89,17.88,8.42,1],[y+3.48,8.41,7.52,1.069],[y+5.11,4.74,5.34,1.11]]
  function form(row,a,offset=0){
    const [height,w,d,l]=row
    const v=height/y
    const freq=.41*cos(a*9.2+v*2)+.27*sin(6*a+v*6)+.18*sin(16*a-v*4)
    const drop=style==='cap'?Math.max(0,height-y-.89)*.67*sat(cos(a)+.14):0
    const seat=style==='cap'?1-smooth((v-.05)/.63):0
    const cap=style==='cap',shoulder=cap?smooth((v-.49)/.49):0
    const pull=cap?Math.exp(-((v-.277)**2)/.0037):0
    const pinch=cap?Math.exp(-((v-.405)**2)/.0187):0
    if(style==='bob'){
      // Ease the jacket over the seat rather than pulling a narrow tube
      // down the back. The two darts draw the waist in, then release it
      // across the raised knee. The side seam lifts toward the lap.
      const lap=smooth(.56-.68*sin(a))
      const spread=1-smooth((height-13)/15)
      const waist=Math.exp(-((height-17)**2)/13)
      const hem=smooth((8-height)/11)
      const hip=sin(a)*(w*h+freq+offset+4.02*spread+2.24*lap*spread)
      const drop=height+hem*(6.57*lap+.91*cos(a)+2.39)+.31*sin(5*a+v*6)
      // Compensate for the lean of the upper spine at the hem.
      const pull=smooth((drop+4)/20)*spread
      return [hip-9.4*pull,drop,
        l*z+4.42*spread-2.35*pull+(d*h+freq+offset+1.46*spread+1.01*lap*spread-2.24*waist)*cos(a)]
    }
    return [(w*h+freq+offset+2.91*seat-3.1*shoulder+2.52*pull-1.98*pinch)*sin(a),
      height-drop+.39*sin(6*a+v*3)+.24*sin(3*a+v*7)-10.28*shoulder*sat(.92*sin(a))**2,
      l*z+(d*h+freq+offset+3.97*seat+2.12*pull-.79*pinch)*cos(a)]
  }
  const cut=(a,t,p=.17)=>form(interpolate(steps,t),a,p)
  at(spine)
  loft(shirt,steps,52,(row,a)=>form(row,a))
  const seam=(points,w=.16,ink=pen)=>line(Array.from({length:2*points.length-1},(_,i)=>cut(...interpolate(points,i*.5),.235)),w,ink)
  if(style==='cap'){
    const draw=garmentPen(line,(a,t)=>cut(a,t,.17))
    // Back yoke, with a short dart under each armhole. Leave the field of
    // the back clear between the shoulder pulls and the gathered shirttail.
    draw([[1.7,11.84],[1.99,11.96],[2.34,12.02],[2.53,12.26],[2.92,12.45],[3.37,12.38],[3.68,12.44],[4.06,12.01],[4.28,11.87],[4.54,11.59]],.185)
    draw([[2.51,12.26],[2.45,11.91],[2.43,11.59],[2.34,11.07],[2.32,10.47],[2.25,9.81]],.147)
    draw([[2.43,11.69],[2.36,11.41],[2.3,11.08]],.094,dry)
    draw([[3.58,12.38],[3.57,12.13],[3.61,11.91],[3.62,11.58],[3.7,11.08],[3.68,10.56]],.147)
    draw([[3.58,12.34],[3.57,12.01],[3.62,11.81],[3.69,11.93]],.133)
    draw([[4.33,11.88],[4.13,11.62],[4.05,11.16],[4.07,10.77],[3.97,10.1],[3.84,9.27],[3.88,8.84]],.18)
    draw([[4.41,9.63],[4.19,9.04],[4.15,8.64],[4.02,8.06],[3.98,7.34],[3.87,7.18]],.159)
    draw([[4.31,8.91],[4.19,8.54],[4.16,8.21]],.104,dry)
    draw([[4.16,7.21],[3.94,7.07],[3.59,7.1],[3.28,6.77],[2.97,6.51],[2.74,6.22],[2.73,6.13],[2.78,5.39],[2.8,5.34],[3.02,5.85],[3.15,6.04],[3.33,6.49],[3.54,6.79],[3.81,6.86]],.148)
    draw([[3.71,7.04],[3.85,6.82],[3.83,6.41],[3.91,5.97],[3.87,5.33],[3.98,4.53],[4.01,3.12],[4.19,2.58]],.173)
    draw([[4.05,6.11],[4.23,5.8],[4.22,5.44]],.119)
    draw([[2.01,6.16],[2.16,5.69],[2.12,5.04],[2.21,4.63]],.13)
    draw([[2.49,1.43],[2.78,1.32],[3.31,1.51],[3.62,1.69],[3.92,2.03]],.123)
    // Uneven pull at the left shoulder, another pair of darts let into the seat.
    draw([[2.61,12.1],[2.66,11.68],[2.64,11.43],[2.51,10.76],[2.4,10.16]],.143)
    draw([[2.66,11.75],[2.79,11.27],[2.71,10.91],[2.67,10.29]],.128)
    draw([[3.69,11.35],[3.76,11.16],[3.78,10.62]],.105)
    draw([[2.21,5.67],[2.28,5.28],[2.34,4.39],[2.28,3.5],[2.33,2.12],[2.28,1.8]],.154)
    draw([[2.23,4.61],[2.35,4.23],[2.39,3.81],[2.41,3.43]],.109)
    draw([[3.88,6.24],[3.92,5.71],[3.99,5.22],[4.01,4.67],[4.08,4.16]],.111)
    draw([[4.06,8.08],[3.92,7.62],[3.84,7.33],[3.95,7.18],[3.99,7.03],[3.72,7.13]],.161)
  }else if(style==='bob'){
    // Few long shadows in the indigo, interrupted where the sleeve
    // folds back on itself over the edge of the bar.
    const draw=garmentPen(line,(a,t)=>cut(a,t,.23))
    draw([[1.81,11.11],[2.94,12.05],[3.66,12.08],[4.37,11.66],[4.58,11.4]],.211)
    draw([[4.91,11.36],[4.69,10.39],[4.59,9.76],[4.51,9.53],[4.52,8.38]],.197)
    draw([[4.08,7.56],[4.17,7.96],[4.44,8.31],[4.76,8.26],[4.91,8.43]],.179)
    draw([[4.16,8.88],[4.41,8.67],[4.71,8.73],[4.96,8.53]],.134)
    draw([[4.04,3.43],[4.33,4.16],[4.54,4.77],[4.71,5.1]],.131)
    draw([[3.67,.59],[4.08,.38],[4.64,.39],[4.97,.34],[5.34,.35]],.177)
  }else{
    // Double yoke, long wandering folds, tuck and drag at the shirt tail.
    seam([[1.73,11.1],[1.97,11.38],[2.45,11.7],[2.9,11.52],[3.17,11.66],[3.7,11.39],[4.16,11.26],[4.45,10.9]],.19)
    seam([[2.03,10.58],[2.33,11.21],[2.94,11.46],[3.08,11.36]],.091,dry)
    seam([[4.12,11.18],[3.95,10.54],[3.91,9.94],[3.95,9.51],[3.82,8.39]],.188)
    seam([[3.9,10.3],[4.013,9.9],[4.035,9.6]],.1)
    seam([[2.39,11.31],[2.56,10.73],[2.6,9.95],[2.72,9.36],[2.76,8.98]],.174)
    seam([[3.88,5.37],[3.75,5.55],[3.44,5.48],[3.13,5.09],[2.77,4.8]],.212)
    seam([[3.89,5.03],[3.54,4.76],[3.18,4.12],[2.96,3.86],[2.82,4.15],[2.73,4.74]],.141)
    seam([[4.62,7.74],[4.35,6.82],[4.29,6.06],[4.12,5.65],[4.01,5.47]],.159)
    seam([[2.2,7.1],[2.51,6.02],[2.8,5.43]],.144)
    seam([[4.17,5.09],[4,4.5],[4.18,3.77],[4.21,2.49],[4.38,2.17]],.22)
    seam([[3.21,2.12],[3.29,1.98],[3.89,2.18],[4.25,2.44]],.124)
    seam([[3.77,11.46],[3.74,10.92],[3.78,10.52],[3.73,10.11],[3.77,9.54]],.154)
    seam([[2.07,11.91],[2.14,11.57],[2.32,10.62],[2.54,10.41],[2.74,9.78]],.184)
    seam([[2.21,11.02],[2.39,10.63],[2.46,10.25],[2.42,9.61]],.113)
    seam([[2.74,4.82],[2.87,4.95],[3.03,5.22],[3.44,5.54],[3.86,5.31],[4.04,5.64]],.167)
    seam([[2.36,4.83],[2.41,4.63],[2.57,4.71],[2.68,4.53]],.137)
    seam([[3.19,4.09],[3.46,4.45],[3.64,4.71],[3.81,4.86]],.105)
    seam([[4.25,8.08],[4.23,7.7],[3.92,6.58],[3.85,6.16],[3.91,5.51]],.194)
    seam([[4.33,8.01],[4.26,7.2],[4.12,6.83]],.109)
    seam([[4.11,4.91],[4.21,4.41],[4.34,4.24],[4.31,3.52]],.168)
    seam([[2.8,1.52],[2.84,1.31],[3.15,1.1],[3.27,1.17],[3.42,1.08]],.12)
    seam([[2.94,9.66],[3,9.58],[3.14,8.87]],.102,dry)
  }
  // Placket with buttons and a breast pocket, seen across the bar.
  seam([[-.054,.7],[-.096,3.2],[-.052,5],[-.066,8],[-.034,10.6],[-.09,13.68]],.16)
  for(const t of [3.4,6.5,8.4,10.28,12.94])ball(c.inset,cut(.024,t,.28),[.44,.43,.19])
  seam([[.29,10.65],[.59,10.65],[.87,10.57],[.84,8.44],[.58,8.09],[.32,8.36],[.29,10.65]])
  for(const s of sides){
    seam([[s*1.21,6.81],[s*.86,5.75],[s*.61,5.39],[s*.32,5.5]],.191)
    seam([[s*1.01,5.41],[s*.73,4.91],[s*.43,4.48]],.12)
    seam([[s*.56,13.38],[s*.62,12.43],[s*.86,11.96]],.19)
  }

  at(p=>['Chest','Neck',smooth((p.y-y)/8)])
  // Use horizontal sections from the opening of the collar to the skull
  // base. The nape runs longer than the throat under a raised chin.
  const neck=(style==='bob'?.87:style==='host'?1.06:1)*h
  grid(skin,38,16,(u,t)=>{
    const a=u*tau,lift=smooth(t),w=(4.57+.79*cos(t*tau))*neck
    const front=cos(a),side=sin(a),sinew=.26*Math.exp(-(((Math.abs(side)-.61-.19*t)/.1)**2))
    const x=lerp(0,head[0],lift)*.81+(w+sinew)*side
    const height=lerp(y-2,head[1]-.95,t)-smooth(t)*1.03*front
    const depth=lerp(z,head[2]-1.55,lift)+(w+.38+.24*t)*front
    return [x,height,depth]
  },true)
  at('Chest')
  const collar=style==='cap'||style==='walker'||style==='host'||style==='bob'
  if(collar){
    const collarPoint=(a,t)=>{
      const yoke=.3+.7*t
      return [(6.38+(1-t)*2.84)*h*sin(a)+head[0]*.42*yoke,
        y+lerp(.64,5.3,t)-2.01*cos(a)+.27*sin(5*a),
        z+1+(6.49+(1-t)*2.76)*h*cos(a)+(head[2]-z-3)*yoke*.41]
    }
    grid(style==='bob'?cloth('#8698ac','#5b769c'):shirt,42,5,(u,t)=>collarPoint(.135+u*(tau-.27),t))
    if(style==='cap'){
      const fold=garmentPen(line,(a,t)=>{
        const [x,y,z]=collarPoint(a,t)
        return [x+.105*sin(a),y+.07,z+.105*cos(a)]
      })
      fold([[.14,0],[.94,.02],[1.92,0],[2.51,.02],[3,.01],[3.7,.035],[4.49,.01],[5.18,.02],[6.14,0]],.19)
      fold([[1.67,.97],[2.28,.96],[2.93,.95],[3.65,.98],[4.38,.97],[4.67,.95]],.151)
      fold([[2.21,.38],[2.44,.55],[2.74,.59],[3,.75],[3.3,.82]],.153)
      fold([[3.89,.76],[3.95,.51],[4.14,.29],[4.32,.26]],.115)
    }else{
      line(Array.from({length:27},(_,i)=>collarPoint(.135+i*(tau-.27)/26,.01)),.157)
      line([collarPoint(2.13,.89),collarPoint(2.41,.71),collarPoint(2.76,.69),collarPoint(3.08,.76)],.091)
      line([collarPoint(3.81,.47),collarPoint(4.14,.33),collarPoint(4.23,.19)],.153)
    }
    for(const s of sides){
      const lapel=(u,v)=>{
        const a=s*(.093+1.2*u)
        const shoulder=collarPoint(a,1)
        const edge=style==='cap'?cut(s*(.34+u*.7),10.94+u*2.42,.46):cut(s*(.48+u*.81),11.46+u*1.95,.35)
        return edge.map((x,i)=>lerp(x,shoulder[i],v)+(i===2?sin(v*PI)*2.51:0))
      }
      grid(shirt,10,5,lapel)
      if(style==='cap'){
        const trace=garmentPen(line,lapel)
        trace([[1,0],[.78,0],[.58,0],[.34,0],[.19,0],[0,0]],.133)
        trace([[0,0],[0,.26],[0,.69],[0,1]],.124)
      }else line([lapel(1,0),lapel(.38,0),lapel(.05,0),lapel(0,.5),lapel(0,1)],.195)
    }
  }
  const rot=Q(style==='cap'?-.191:style==='bob'?-.046:.025,c.yaw,style==='cap'?.134:.04)
  r.joints.Head.userData.forward=V(0,0,1).applyQuaternion(rot)
  const portrait=style==='diner'||style==='walker'?dinerHead:counterPortrait
  portrait(r,style,head,rot,c)
  r.lip=V(0,-6.07,8.32).applyQuaternion(rot)
}

function leg(r,c,s,style){
  const {at,ball,tube,line,joint}=r
  const seated=style!=='walker', back=style==='diner'
  const pelvis=[s*8,0,1.2],knee=seated?[s*12.6,-7.3,39.8]:[s*10.3,-41,s*4]
  const ankle=seated?[s*11.36,back?-67.52:style==='host'?-42.31:-45.21,back?28:style==='host'?19:13.2]:[s*11.25,-84,-s*8.3]
  if(style==='bob'){
    knee[0]=s*13-2
    knee[2]=s<0?34:42
    ankle[0]=s*13+2
  }
  if(style==='cap'&&s<0){
    knee[0]=-32.46
    knee[1]=-12.95
    knee[2]=39.6
    ankle[0]=-31.5
    ankle[2]=27
  }
  joint('Thigh'+s,'Pelvis',pelvis)
  joint('Knee'+s,'Thigh'+s,knee)
  joint('Foot'+s,'Knee'+s,ankle)
  const thigh='Thigh'+s,shin='Knee'+s
  at(p=>[thigh,shin,smooth((knee[1]-p.y+(seated?1.3:6.8))/12)])
  const pts=[
    [s*7,1,-9,.54],[s*7.7,.06,-5.1,9.14],[...pelvis,10.9],
    [s*9,seated?-.96:-16,seated?17:1.1,9.14],
    [s*11.1,seated?-2.9:-31,seated?32:s*2,8.59],
    [...knee,7.98],
    [s*(seated?12.34:10.36),knee[1]-6.84,seated?39.82:s*3.2,7.36],
    [s*11.98,lerp(knee[1],ankle[1],.54),lerp(knee[2],ankle[2],.48),7.44],
    [s*11.4,ankle[1]+8.17,ankle[2]+(seated?4.3:1.11),6.23],
    [ankle[0],ankle[1]+3.14,ankle[2]+1.62,6.77],
    [...ankle,6.52],[ankle[0],ankle[1]-.46,ankle[2],3.37]]
  if(back){
    pts[4][1]-=2
    pts[6][2]=40
    pts[7][2]=35
  }
  const slim=style==='bob'?.94:style==='diner'?.78:style==='cap'?1.01:.865
  if(style==='cap'&&s<0){
    pts[3][0]=-15
    pts[4][0]=-26
    pts[4][1]=-8.19
    pts[6][0]=-32
    pts[7][0]=-32
    pts[8][0]=-31
  }
  if(style==='bob'&&s<0){
    pts[3][0]=-9.8;pts[3][2]=14
    pts[4][0]=-14.1;pts[4][2]=28
    pts[6][0]=-15;pts[6][2]=33.92
    pts[7][0]=-12.5
    pts[8][0]=-11
    for(let i=2;i<=5;i++)pts[i][1]+=i===2?1:4.6
  }
  const legSurface=tube(c.leg,pts.map(([x,y,z,d],i)=>[x,y,z,d*(i<3?.928:slim)]),8,18,3)
  if(back){
    // Broad fabric over the raised knee and a broken hem down to the ankle.
    const flare=c.shirt
    at(thigh)
    tube(flare,[[s*6.4,8,-7,7.22],[s*7.14,1.75,2,11.69],[s*8.3,.54,16,11.75],[s*9.1,-2.15,29,11.56],[s*10.86,-8.3,37,10.15],[s*11.6,-18,38,9.66],[s*11.1,-24,36,9.14]],8,15)
    at(shin)
    tube(flare,[[s*10.11,-15,37,7.51],[s*11.5,-26,36,9.89],[s*10.87,-42,32,9.01],[s*10,-58,27,8.96],[s*10.4,-59,27,4.6]],7,15)
  }
  at(p=>[thigh,shin,smooth((knee[1]-p.y+(seated?1.3:6.8))/12)])
  const hem=legSurface(s,5.14)
  line([hem(2.52,.21),hem(3.11,.33),hem(3.81,.19),hem(4.87,.32),hem(5.43,.17)],.18)
  line([hem(5.23,1.06),hem(5.62,.61),hem(5.7,.18)],.13)
  line([hem(5.67,1.61),hem(5.88,.89),hem(6.1,.65),hem(6.29,-.52)],.156)
  line([hem(7.75,-.82),hem(8.06,-.19),hem(8.29,.92),hem(8.59,1.49)],.18)
  line([hem(8.48,-.61),hem(8.71,.25),hem(8.96,1.2)],.13)
  at('Foot'+s,ankle,Q(0,s*.17,0))
  ball(rubber,[0,-1.94,5.44],[5.28,4.68,12.78])
  ball(c.inset,[0,-5.45,6.44],[5.4,1.16,12.79])
  ball(rubber,[0,-2.48,12.78],[5.21,3.46,6.31])
  for(let k=0;k<4;k++){
    const z=4.46+k*1.62
    line([[-3.61,1.38,z],[-.72,2.89,z+.09],[3.54,1.16,z+.44]],.21,sky)
  }
  line([[s*4.65,-4.7,-1.13],[s*5.52,-4.65,5.78],[s*4.95,-4.74,11.46],[s*4.42,-4.84,14.47]],.21)
}

// Vessels have actual lip and wall thickness. Glass is represented by painted
// bands, long white glints and broken, shorter dabs on the reflected side.
function drink(r,type,scale=1){
  const {loft,line,tube,ball,grid}=r
  const S=a=>a.map(v=>v*scale)
  const ring=(mat,y,h,d)=>loft(mat,[[y-h,d-.2,d-.2],[y-h,d,d],[y+h,d,d],[y+h,d-.2,d-.2]].map(S),24)
  const reflection=paint('#fff7e4',{region:'light',glaze:true})
  const shine=(a,pairs,width=.13)=>line(pairs.map(([y,rad])=>S([sin(a+.014*y)*rad,y,cos(a+.014*y)*rad])),width,reflection)
  // The lip and foot carry short, tapering arcs drawn around the glass.
  // They survive a paint lift, while reflected light leaves with the wash.
  function lip(y,rad,width) {
    for(const start of [-1.34,1.49,3.1]){
      const span=start<0?2.75:start<2?1.44:1.72
      line(Array.from({length:14},(_,i)=>{
        const a=start+i/13*span
        return S([sin(a)*rad,y+.055*sin(a*3),cos(a)*rad])
      }),width*scale,pen)
    }
  }
  if(type==='stein'){
    // A thick pressed foot, dark liquid meniscus and two broken caustics.
    const gold=paint('#ffc661',{region:'light',glaze:true})
    const glassEdge=ink('#67514a')
    loft(amber,[[0,0,0],[.04,4.32,4.32],[5,4.17,4.17],[13,4.13,4.13],[13,.01,.01]].map(S))
    loft(beerHead,[[12.44,4.14,4.14],[17.98,4.15,4.15],[18.32,3.85,3.85],[18.22,.01,.01]].map(S))
    for(let i=0;i<7;i++){
      const a=i*.89
      ball(beerHead,S([3*sin(a),18.27,2.94*cos(a)]),S([1.09,.66,1.13]))
    }
    ring(blueGlass,.64,.54,4.57)
    ring(cream,17.88,.24,4.28)
    ring(detail('#825032','#563643'),12.49,.24,4.22)
    lip(12.37,4.35,.137)
    for(const a of [-.19,.87,2.12,3.42]){
      line([[a,1.12],[a+.03,2.6],[a-.04,5],[a+.025,10.6],[a,12.5]].map(([angle,y])=>
        S([4.42*sin(angle),y,4.42*cos(angle)])),.105*scale,glassEdge)
      grid(gold,2,10,(u,v)=>{
        const angle=a+(.14+.6*u)*sin(.4+v*2.7)+.064*v
        return S([4.275*sin(angle),1.29+10.89*v,4.275*cos(angle)])
      })
    }
    lip(18.1,4.3,.132)
    lip(.21,4.58,.14)
    lip(1.08,4.57,.085)
    tube(porcelain,[[3.86,14,0],[6.44,13.98,0],[7.62,13,0],[7.64,5.16,0],[6.7,3.75,0],[3.94,3.74,0]].map(S),.63*scale,7)
    for(const a of [-.93,.76,2.42,3.87]){
      shine(a,[[1.04,4.39],[3.42,4.41],[11.19,4.25],[16.71,4.24]],.57*scale)
      shine(a+.1,[[2.87,4.41],[4.76,4.32],[7.18,4.34]],.26*scale)
    }
    for(const a of [-2.6,-.44,.92,2.11]){
      shine(a,[[13.71,4.19],[16.81,4.22],[17.63,4.26]],.5*scale)
      shine(a+.047,[[14.33,4.19],[16.88,4.21]],.71*scale)
    }
    for(let i=0;i<9;i++)ball(cream,S([sin(i*2.1)*4.21,3.1+sin(i*4)*2+i*.77,cos(i*2.1)*4.21]),S([.113,.19,.108]))
    return
  }
  if(type==='bottle'){
    loft(bottle,[[.02,0,0],[.04,3.53,3.53],[.71,3.94,3.94],[14.76,3.87,3.87],[16.8,3.41,3.41],[18.45,2.01,2.01],[19.62,1.67,1.67],[26.6,1.52,1.52],[26.61,1.18,1.18],[24.68,1.16,1.16],[24.62,.01,.01]].map(S))
    ring(bottle,26.41,.38,1.7)
    ring(cream,25.43,.23,1.62)
    ring(cream,8.75,3.66,4.02)
    lip(26.63,1.74,.11)
    lip(.77,3.96,.106)
    const sash=detail('#91b5bf','#627884')
    for(const a of [0,PI]){
      const wrap=(u,v,r=4.18)=>S([sin(a+u)*r,v,cos(a+u)*r])
      grid(sash,18,5,(u,v)=>wrap((u-.5)*1.83,5.17+7.32*v+.26*sin(u*3.14),4.09))
      const brush=(path,width=.148)=>line(path.map(([u,y])=>wrap(u,y)),width*scale,pen)
      brush([[-.84,11.86],[-.89,8.53],[-.82,5.26],[0,5.31],[.86,5.22],[.91,9.68],[.89,12.39],[.26,12.81],[-.49,12.52],[-.83,12.18]])
      brush([[-.68,9.81],[-.22,10.61],[.19,10.73],[.62,9.94]])
      brush([[-.66,8.56],[-.35,9.33],[.015,9.16],[.28,8.36],[.59,8.43]],.22)
      brush([[-.49,7.61],[-.32,8.01],[.25,8.17],[.38,7.27],[-.31,7.06],[-.39,7.84]],.21)
      brush([[-.64,6.47],[-.08,6.21],[.57,6.54]])
    }
    ring(detail('#143a3d','#1f2a3c'),24.56,.31,1.72)
    lip(18.8,1.98,.118)
    lip(24.22,1.8,.107)
    line([S([-1.54,1.24,3.75]),S([-1.78,3.14,3.62]),S([-1.76,5.2,3.71])],.121*scale,pen)
    for(const a of [-.99,-.44,1.94,3.87]){
      shine(a,[[13,4.12],[15.48,4],[17.04,3.48],[18.62,2.1],[19.98,1.82]],.263*scale)
      shine(a,[[20.16,1.81],[22.1,1.86],[25.44,1.66]],.225*scale)
      shine(a,[[.82,3.96],[2.61,4.06],[5,4.08]],.19)
    }
    return
  }
  const outer=type==='red'?red:blueGlass
  loft(outer,[[0,.04,.04],[.02,2.93,2.93],[.47,3.16,3.16],[9.12,3.53,3.53],[10.31,3.62,3.62],[10.41,3.3,3.3],[8,3.18,3.18],[7.9,.04,.04]].map(S))
  ring(cream,10.21,.32,3.7)
  ring(cream,.3,.41,3.27)
  lip(10.42,3.71,.118)
  lip(.24,3.29,.092)
  ring(type==='red'?cream:sky,8.94,.13,3.56)
  ball(type==='red'?wood:pen,S([0,8.87,0]),S([3.37,.07,3.37]))
  if(type==='red'){
    shine(-1.84,[[.58,3.25],[.91,3.21],[2.39,3.32],[3.28,3.31]],.27*scale)
    shine(-2.82,[[3.47,3.47],[5.27,3.38],[9.47,3.74]],.22*scale)
  }
  shine(.78,[[1.16,3.37],[4.26,3.49],[7.81,3.52],[9.57,3.66]],.32)
  shine(2.4,[[2.87,3.34],[6.11,3.53],[9.41,3.71]],.22)
}

function grip(r,c,s,wrist,elbow,style){
  const {at,joint,tube,ball,line,loft}=r
  const hand='Wrist'+s
  const {skin}=c
  const held=style==='host'?'blue':'red'
  const twist=style==='cap'?Q(-.853,-.526,-.082):style==='host'?Q(.071,-1.827,-2.401):Q(-.18,-.06,-.42)
  // Turn the far rim away from the bridge of the nose as the wrist rolls in.
  r.turnIn=style==='cap'?.357:.067
  const size=style==='bob'?.91:1
  r.rim=V(-s*5.24,1.21+10.42*size,2.33).applyQuaternion(twist)
  r.cupAxis=V(0,1,0).applyQuaternion(twist)
  r.radius=3.64*size
  const toJoint=point=>V(...point).applyQuaternion(twist).add(V(...wrist)).toArray()
  at(hand,wrist,twist)
  ball(skin,[s*.08,3.38,1.1],[2.49,5.34,3.78],Q(.24,0,-s*.06))
  if(style==='cap'){
    // The raised metacarpals break the broad plane on the back of his hand.
    for(let j=0;j<4;j++){
      const y=7.21-j*1.63
      tube(skin,[[s*.36,y-1.36,.36,1.06],[s*.87,y-.67,1.27,1.19],[s*.99,y-.18,2.31,1.11],[s*.61,y+.1,2.99,.87],[s*.03,y+.1,3.53,.13]],1,10)
      line([[s*1.31,y-.67,-1.43],[s*1.87,y-.49,-.61],[s*2.29,y-.59,.18]],.117)
    }
  }
  at(hand,toJoint([-s*5.24,1.21,2.33]),twist)
  const vessel=style==='host'?{
    ...r,loft(m,...args){loft(m===blueGlass?detail('#446795','#273559',.26):m,...args)}
  }:r
  drink(vessel,held,size)
  for(let i=0;i<5;i++){
    const y=(style==='cap'?7.61:7.27)-i*1.68
    const rows=i===4?
      [[-.68*s,4.91,-.44,1.28],[-2.18*s,6.34,-1.32,1.13],[-4.67*s,7.86,-1.78,1.02],[-6.07*s,7.71,-1.61,.79],[-6.45*s,7.46,-1.56,.14]]:
      [[.85*s,y-.49,2.02,1.04],[-1.08*s,y,3.68,.94],[-2.54*s,y+.72,5.82,.83],[-5.32*s,y+.93,6.63,.71],[-(7.13-.28*i)*s,y+.67,6.28,.61],[-(7.32-.28*i)*s,y+.51,6.11,.06]]
    // Radial contact with the tapered vessel wall. A small overlap with
    // the finger pad keeps the silhouette connected throughout the sip.
    for(const row of rows.slice(1)){
      const dx=row[0]+s*5.24, dz=row[2]-2.33
      const radius=3.16*size+sat((row[1]-1.21)/10)*.44*size
      const ratio=(radius+.78*row[3])/Math.hypot(dx,dz)
      row[0]=-s*5.24+dx*ratio
      row[2]=2.33+dz*ratio
    }
    if(style==='cap'&&i===0){
      // An index finger lifts from the tumbler before the next sip.
      rows.splice(1,5,[-1.72,8.47,2.64,1.08],[-2.48,9.62,3.11,1.05],[-2.69,11.57,3.4,.92],[-2.17,12.47,3.54,.79],[-1.52,12.97,3.69,.11])
    }
    const digit=joint('Digit'+s+'_'+i,hand,toJoint(rows[0]))
    const tip=joint('Tip'+s+'_'+i,digit,toJoint(rows[2]))
    const start=V(...toJoint(rows[1]))
    at(p=>[digit,tip,smooth((p.distanceTo(start)-1.2)/1.74)],wrist,twist)
    tube(skin,rows,.69,7,3)
    if(i===0&&style==='cap'){
      line([[-2.71,9.87,2.22],[-1.96,9.58,2.14],[-1.48,9.67,2.8]],.091,dry)
    }else if(i<4){
      const x=-(6.12-.28*i)*s
      const depth=6.61-i*.071-(1-size)*3.46
      line([[x-.61*s,y+1.26,depth],[x+.11*s,y+1.41,depth+.11],[x+.39*s,y+.92,depth+.22],[x+.14*s,y+.43,depth+.09],[x-.51*s,y+.34,depth-.04]],.056,dry)
      line([[-3.98*s,y+.46,depth+.05],[-4.14*s,y+.91,depth+.23],[-4.07*s,y+1.28,depth+.21]],.075,dry)
      line([[-2.38*s,y+.09,5.86],[-2.58*s,y+.79,6.23],[-3.22*s,y+1.26,6.44]],.1)
    }
  }
  at(hand,wrist,twist)
  line([[2.35*s,5.2,1.23],[2.52*s,4.02,2.46],[2.09*s,2.21,2.86]],.11)
  if(style==='cap'||style==='host'){
    // Keep the bracelet on the forearm when the tumbler tilts.
    const q=Q().setFromUnitVectors(V(0,1,0),V(...wrist).sub(V(...elbow)).normalize())
    const bead=detail('#745247','#493848',.27), trim=detail('#b4875f','#725345',.26)
    const host=style==='host'
    // Match the skinning of the underlying forearm at the band centre.
    const bandWeight=smooth((1-2/V(...wrist).distanceTo(V(...elbow))-.58)/.42)
    at(()=>['Elbow'+s,'Wrist'+s,bandWeight],wrist,q)
    const radius=host?3.49:3.84,thick=host?1.59:2.73
    loft(bead,[[-2-thick*.5,2.63,2.63],[-2-thick*.5,radius,radius],[-2+thick*.5,radius,radius],[-2+thick*.5,2.57,2.57]])
    for(let i=0;i<17;i++){
      const a=tau*i/17
      ball(i%3?bead:trim,[radius*sin(a),-2,radius*cos(a)],[.57,thick*.54,.43],Q(0,a,.073*sin(4*a)))
      line([-.93,.07,.97].map(k=>[(radius+.23)*sin(a+.171),-2+thick*.5*k,(radius+.23)*cos(a+.171)]),.126)
    }
    for(const y of [-2-thick*.5,-2+thick*.5])line(Array.from({length:24},(_,i)=>{
      const a=tau*i/23
      return [radius*sin(a),y,radius*cos(a)]
    }),.16)
    if(!host){
      ball(trim,[0,-1.93,-3.51],[1.86,1.94,.68])
      ball(pen,[0,-1.82,-3.91],[1.51,1.63,.51])
      line([[1.12,-1.28,-4.12],[0,-1.86,-4.42],[.21,-2.87,-4.21]],.13,white)
    }
  }
}

function looseHand(r,c,s,wrist,rot,style){
  const {at,joint,tube,ball,line}=r
  const hand='Wrist'+s
  const {skin}=c
  const hanging=style==='bob'
  const scale=hanging?.71:1
  const local=p=>V(...p).applyQuaternion(rot).add(V(...wrist)).toArray()
  at(hand,wrist,rot)
  ball(skin,[0,.03,3.21*scale],[3.76*scale,1.86*scale,5.16*scale])
  for(let i=0;i<5;i++){
    const x=(2.63-1.72*i)*s
    const tipZ=[13.6,14.11,13.47,12.67,10.31][i]
    const rows=i===4?
      [[-2.06*s,.06,2.01,1.3],[-4.01*s,-.25,3.42,1.24],[-5.27*s,-.61,5.31,1.1],[-5.62*s,-1.1,7.17,.79],[-5.59*s,-1.11,7.64,.12]]:
      [[x*.91,.19,5.56,1.14],[x,.37,7.61,1.023],[x*1.08,.21,9.52,.89],[x*1.16,-.41,tipZ-1.64,.77],[x*1.21,-1,tipZ-.51,.66],[x*1.23,-1.24,tipZ,.12]]
    if(hanging){
      for(const [j,row] of rows.entries()){
        row[0]*=scale
        row[1]=scale*row[1]-.218*j*j
        row[2]*=scale
        row[3]*=scale
      }
    }
    const digit=joint('Digit'+s+'_'+i,hand,local(rows[0]))
    const tip=joint('Tip'+s+'_'+i,digit,local(rows[2]))
    const start=V(...local(rows[0]))
    at(p=>[digit,tip,smooth((p.distanceTo(start)-2.56)/1.7)],wrist,rot)
    tube(skin,rows,.69,7,3)
    if(i<4&&!hanging)line([[x+.39,1.13,8.14],[x+.04,1.181,8.23],[x-.39,1.09,8.1]],.13)
  }
}

function arm(r,c,s,style){
  const {at,ball,tube,line,joint}=r
  const {lean:z,shoulder:y,heft:h,shirt,skin}=c
  const start=[17.25*h*s,y-5.45,z-.51]
  const seated=style!=='walker'
  const hold=(style==='host'?s>0:s<0)&&seated&&style!=='diner'
  let elbow,wrist,rot
  if(style==='cap'){
    start[0]=hold?-14.45:14.52
    start[1]=hold?47.95:39.62
    elbow=hold?[-14.32,27,48.64]:[18,26.6,44.24]
    wrist=hold?[-20.91,55.19,49.41]:[7,23.3,64.23]
    rot=Q(0,-.87,.04)
  }else if(style==='bob'){
    start[1]+=2.8
    elbow=hold?[-20.7,30.27,22.43]:[2,30.24,20.5]
    wrist=hold?[-9.44,38.98,32.58]:[-32.8,25.92,17.02]
    rot=Q(1.35,-.32,.96)
  }else if(style==='host'){
    elbow=hold?[32.98,35.07,26.61]:[-23.66,13,13.31]
    wrist=hold?[24.8,49.68,47.12]:[-11.8,16.7,33.19]
    rot=Q(.4,.38,.18)
  }else if(style==='diner'){
    elbow=[s*15-1,22.45,32.68]
    wrist=[s*13-6,20.58,50.32]
    rot=Q(.014,-s*.41,.13)
  }else{
    elbow=[s*21.15,18.87,4]
    wrist=[s*19.66,-6.32,8.34]
    rot=Q(1.43,0,.93*s)
  }
  const arm=joint('Arm'+s,'Chest',start),lower=joint('Elbow'+s,arm,elbow)
  joint('Wrist'+s,lower,wrist)
  const interpolateP=(a,b,v)=>a.map((x,i)=>lerp(x,b[i],v))
  const lerpArm=v=>interpolateP(start,elbow,v)
  const lerpWrist=v=>interpolateP(elbow,wrist,v)
  const bump=(p,x,y,z)=>[p[0]+s*x,p[1]+y,p[2]+z]
  const fore=V(...wrist).sub(V(...elbow)).normalize()
  const above=V(...start).sub(V(...elbow)).normalize()
  const axis=fore.clone().sub(above).normalize()
  const pivot=V(...elbow)
  const along=p=>[arm,lower,smooth((p.clone().sub(pivot).dot(axis)+5.4)/11.1)]
  at(along)
  const end=hold?(style==='host'?.30:style==='cap'?.47:.39):.67
  const surface=seated&&!(style==='host'&&!hold)?({diner:55.5,host:97,bob:97,cap:97}[style]-r.floor)/c.scale+.38:-Infinity
  const sleeve=[
    [...bump(start,-4.92,1.73,-.57),1.04],
    [...bump(start,-2.21,1.19,-.31),4.83*h],
    [...start,6.62*h],
    [...bump(lerpArm(.28),.42,.12,-1.44),7.17*h],
    [...bump(lerpArm(.49),.32,-.45,-1.03),7.37*h],
    [...bump(lerpArm(.62),.52,.11,-.74),7.01*h],
    [...lerpArm(.69),6.87*h],
    [...bump(lerpArm(.81),.14,-.36,-.71),7.49*h],
    [...elbow,6.91*h],
    [...lerpWrist(.17),6.57*h],
    [...lerpWrist(end-.095),6.41*h],
    [...lerpWrist(end-.046),6.93*h],
    [...lerpWrist(end),6.72*h],
    [...lerpWrist(end+.022),4.94*h],
    [...lerpWrist(end+.029),.09]]
  if(!seated){
    sleeve.splice(10,sleeve.length-10,[...lerpWrist(.58),6.71],[...lerpWrist(.88),6.01],[...lerpWrist(.96),4.76],[...lerpWrist(.981),.05])
  }
  if(style==='bob'&&hold){
    sleeve[3][3]*=1.34
    sleeve[4][3]*=1.23
    sleeve[5][3]*=1.32
    sleeve[8][3]*=1.12
  }
  if(style==='cap'){
    if(hold){
      for(let i=3;i<10;i++)sleeve[i][0]+=3.64*sin((i-2)/7*PI)
      sleeve[4][0]+=1.14
      sleeve[5][3]*=1.11
      sleeve[6][3]*=.94
      sleeve[7][3]*=1.13
      sleeve[9][3]*=.93
    }
  }
  const sleeveSurface=tube(shirt,sleeve,7,19,3,surface)
  const foreLength=Math.max(1,V(...wrist).distanceTo(pivot))
  at(hold?p=>[lower,'Wrist'+s,smooth((p.clone().sub(pivot).dot(fore)/foreLength-.58)/.42)]:lower)
  tube(skin,[[...lerpWrist(.18),.4],[...lerpWrist(.32),4.61*h],[...lerpWrist(.56),4.17*h],[...lerpWrist(.87),3.01*h],[...wrist,2.78*h],[...bump(wrist,0,hold?2.4:0,hold?0:1.93),1.81*h]],3,14,3,surface)
  at(lower)
  if(seated){
    const rolled=tube(shirt,[[...lerpWrist(end-.18),5.49*h],[...lerpWrist(end-.08),6.83*h],[...lerpWrist(end+.021),6.91*h],[...lerpWrist(end+.042),4.77*h]],6,18,3,surface)
    if(style==='cap'){
      const roll=garmentPen(line,rolled(s,1.75))
      roll([[2.02,-8],[1.98,-4],[1.95,-1],[1.99,3],[1.95,7],[2.02,11]],.148)
      roll([[1.23,-4],[1.14,-1.2],[1.25,.02],[1.08,2.5],[1.16,5]],.117)
    }else{
      tube(pen,[[...lerpWrist(end+.021),6.98*h],[...lerpWrist(end+.029),6.95*h]],6,19,3,surface)
    }
  }
  at(along)
  const cuff=sleeveSurface(s,5.41)
  if(style==='cap'){
    const draw=garmentPen(line,cuff)
    draw([[2.47,-3.7],[2.93,-2.92],[3.16,-1.52],[3.28,-1.19],[3.31,-.39],[3.59,.98],[3.67,2.04]],.16)
    draw([[3.51,-1.02],[4.13,-1.06],[4.61,-.81],[5.2,-1.32],[5.64,-1.35]],.137)
    draw([[4.54,2.62],[4.89,1.84],[5.46,1.05],[5.68,.21],[6.09,-.23]],.171)
    draw([[5.81,1.67],[6.24,1.12],[6.21,.63],[6.55,.45]],.11)
    draw([[6.51,-2.41],[6.99,-1.95],[7.09,-.81],[7.35,-.39],[7.85,.27],[8.33,.3]],.158)
    draw([[3.18,-3.44],[3.54,-3.17],[4.43,-2.56],[4.59,-1.98],[5.05,-1.32],[5.36,-1.15]],.151)
    draw([[4.75,.83],[5.26,1.29],[5.81,1.14],[6.18,1.21],[6.67,1.69]],.133)
    draw([[7.73,-4.33],[7.96,-3.92],[8.4,-3.61],[8.9,-2.17],[8.82,-1.77]],.166)
    draw([[8.06,2.66],[8.49,2.35],[8.86,1.04],[9.52,.51],[9.88,-.67]],.131)
  }else{
    line([cuff(2.14,-1.76),cuff(3.22,-1.54),cuff(3.71,-.98),cuff(4.62,-1.18)],.185)
    line([cuff(4.92,1.14),cuff(5.41,.85),cuff(5.98,.16),cuff(6.28,-.66)],.179)
    line([cuff(5.36,2.91),cuff(5.65,1.48),cuff(6.28,1.02),cuff(6.46,.58)],.122)
    line([cuff(6.66,1.57),cuff(6.84,.87),cuff(6.98,.41),cuff(7.41,-.71)],.16)
    line([cuff(6.87,-1.26),cuff(7.2,-.67),cuff(7.58,.28),cuff(8.05,.59)],.184)
    line([cuff(8.37,1.76),cuff(8.8,1.47),cuff(9.32,.85),cuff(9.77,-.64)],.145)
  }
  if(hold)grip(r,c,s,wrist,elbow,style)
  else looseHand(r,c,s,wrist,rot,style)
  if(style==='walker'&&s>0){
    at('Wrist1',wrist)
    const canvas=cloth('#8a8190','#5f5b69')
    for(const z of [-3,3])tube(pen,[[-6,-10,z],[-4,-6,z],[1,-3,z+.5],[6,-6,z],[8,-11,z]],.85)
    r.loft(canvas,[[-23,.1,.2,1,4],[-21,7.2,4.1,1.5,4],[-16,9.6,5.1,1,4],[-12,8.6,5,1,4],[-9,6.6,4.1,1,4],[-8,5.66,3.72,1,4],[-8,.01,.01,1,4]])
    line([[-2,-12,-3],[1,-14,-4.18],[6,-13,-4.18],[8,-11,-3]],.53)
  }
}

// The whole exchange lasts 96 held poses at 24 fps on threes. Each gesture
// has a preparation, a shorter accent and a rest. Here times are seconds
// to allow the studio to step the eyes, body and fingers separately.
const wrap=t=>T.MathUtils.euclideanModulo(t,nightSeconds)
function gesture(t,a,b,c,d) {
  return smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)))
}
// Key the shut lid on a drawing. Between two drawings it would never
// quite close on threes, especially during a quick double blink.
const blinkDrawings={
  cap:[7,26,52,55,82],
  bob:[4,19,46,73],
  host:[11,28,61,78,81],
  diner:[3,39,65,90],
  walker:[12,32,59,88]
}

// Solve the wrist in upper-arm space. The rolled elbow stays on the
// countertop while the tumbler rim finds the lips under a changing nod.
// The fingers, nails and drink all inherit the same wrist transform.
function sipRig(r,s){
  const b=r.joints, arm=b['Arm'+s], elbow=b['Elbow'+s], wrist=b['Wrist'+s]
  const rest=wrist.position.clone(),axis=rest.clone().normalize()
  const goal=V(),rim=V(),normal=V(),contact=V(),tilt=Q()
  const angles=new T.Euler(0,0,0,'YXZ')
  return (sip,tip,lower)=>{
    tilt.setFromEuler(angles.set(-tip+.13*lower,r.turnIn*sip,s*.079*sip))
    b.Head.localToWorld(goal.copy(r.lip))
    arm.worldToLocal(goal).sub(elbow.position)
    rim.copy(r.rim).applyQuaternion(tilt)
    normal.copy(r.cupAxis).applyQuaternion(tilt)
    contact.copy(goal).sub(rim).sub(rest).projectOnPlane(normal).normalize()
    goal.sub(rim).addScaledVector(contact,-r.radius)
    goal.lerpVectors(rest,goal,sip)
    goal.z+=lower*(s<0?6.2:3.1)
    goal.y-=lower*2.16
    const length=goal.length()
    elbow.quaternion.setFromUnitVectors(axis,goal.normalize())
    wrist.position.copy(axis).multiplyScalar(length)
    wrist.quaternion.copy(elbow.quaternion).invert().multiply(tilt)
  }
}

function performance(r,style,phase){
  const b=r.joints, cap=style==='cap', bob=style==='bob',host=style==='host'
  // The Regular perches diagonally. Ease the spine toward the corner
  // of the counter and keep the hip planted on the turned stool.
  if(bob)b.Spine.position.add(V(12.24,0,2.97))
  // The diner's legs face the stool rail, with a counterturn through
  // the waist to glance out of the doorway.
  const swivel=style==='diner'?.84:0
  b.Pelvis.rotation.y=-swivel
  const sip=cap||bob?sipRig(r,-1):null
  const wristRest=b.Wrist1.position.clone()
  return (body,hand,eyes)=>{
    const t=wrap(body),h=wrap(hand),e=wrap(eyes)
    const beat=(n,u=t,delay=0)=>sin(u*tau*n/nightSeconds+phase+delay)
    const breath=beat(3), swaying=beat(1)
    const close=Math.max(...blinkDrawings[style].map(i=>1-smooth(Math.abs(e-i/8)/.174)))
    b.Spine.rotation.set(.009*breath,.007*swaying+swivel,0)
    b.Chest.rotation.set(.008*breath,.009*beat(2),-.007*swaying)
    b.Neck.rotation.y=.027*beat(2)
    b.Head.rotation.set(.021*breath,.042*swaying,-.017*beat(2))
    for(const s of sides){
      b['Lid'+s].scale.y=1-.971*close
      b['Arm'+s].rotation.set(-.011*beat(3,h),0,0)
      b['Elbow'+s].rotation.set(.01*beat(2,h),0,0)
      b['Wrist'+s].rotation.set(0,0,.022*beat(2,h))
      b['Foot'+s].rotation.x=.018*beat(2,t,.61*s)
      for(let i=0;i<5;i++) {
        const loose=!(sip&&s<0||host&&s>0)
        b['Digit'+s+'_'+i].rotation.x=(loose?.042:.007)*beat(2,h,.821*i)
        b['Tip'+s+'_'+i].rotation.x=(loose?.062:.009)*beat(3,h,.44*i)
      }
    }
    if(cap){
      // A short drink. Lower the hand, listen to the bartender, then
      // return to the opening silhouette without another immediate sip.
      const raise=gesture(h,.62,1.48,3.41,4.27)
      const tip=gesture(h,1.48,2.31,2.83,3.41)
      const listen=gesture(t,4.28,5.13,7.16,8.52)
      const nod=gesture(t,6.24,6.61,6.74,7.09)
      b.Head.rotation.x+=.115*nod-.126*tip+.028*raise
      b.Head.rotation.y+=.25*listen
      b.Head.rotation.z+=.067*listen
      b.Neck.rotation.y+=.072*listen
      b.Chest.rotation.z-=.018*listen
      b['Digit-1_0'].rotation.x=.19*raise
      sip(raise,.175*raise+.23*tip,gesture(h,3.55,4.88,8.68,11.34))
    }else if(bob){
      // A toast, a quiet response and a later sip, with the free hand
      // dangling over the edge and idly curling against the fascia.
      const laugh=gesture(t,2.16,2.61,3.07,3.88)
      const reply=gesture(t,4.02,4.55,5.43,5.94)
      const raise=gesture(h,6.17,6.94,8.92,9.62)
      const tip=gesture(h,6.95,7.71,8.31,8.85)
      b.Head.rotation.y+=.15*reply+.054*laugh
      b.Head.rotation.x+=-.131*laugh+.119*reply-.144*tip
      b.Head.rotation.z-=.061*laugh
      b.Chest.rotation.x+=.014*beat(6,t)*laugh
      b.Wrist1.rotation.z+=.075*beat(2,h)
      for(let i=0;i<4;i++)b['Tip1_'+i].rotation.x+=.29*gesture(h,3+i*.055,4,4.75,5.31+i*.08)
      sip(raise,.26*raise+.415*tip,-.49*gesture(h,.12,.54,1.43,2.06))
    }else if(host){
      const offer=gesture(h,.35,.83,1.68,2.62)
      const answer=gesture(t,4.83,5.5,7.52,8.87)
      const nod=gesture(t,1.24,1.54,1.73,2.16)+gesture(t,5.41,5.74,5.94,6.62)
      b.Head.rotation.y-=.39*answer
      b.Head.rotation.x+=.125*nod-.083*answer
      b.Neck.rotation.y-=.135*answer
      b.Chest.rotation.y-=.063*answer
      b.Elbow1.rotation.x=-.147*offer+.09*gesture(h,3.12,4.52,9.41,11.35)
      b.Wrist1.rotation.z-=.166*offer+.084*answer
      b.Wrist1.position.copy(wristRest)
      b.Wrist1.position.z+=1.19*offer
    }else if(style==='diner'){
      const glance=gesture(t,1.81,2.87,4.81,5.73)
      const nod=gesture(t,6.81,7.85,8.41,9.25)
      b.Head.rotation.y-=.465*glance
      b.Neck.rotation.y+=.11-.19*glance
      b.Head.rotation.x+=.23*nod
      b['Elbow-1'].rotation.x-=.28*gesture(h,.85,1.72,2.13,2.76)
      b.Foot1.rotation.x+=.116*gesture(t,5.86,6.41,7.11,7.77)
    }else{
      const shift=gesture(t,1.33,3.26,8.52,10.73)
      const look=gesture(t,7.53,8.36,9.99,11.24)
      b.Spine.rotation.z+=.047*shift
      b.Head.rotation.y+=.461*look
      b.Neck.rotation.y+=.133*look
      b.Chest.rotation.y+=.094*look
      b.Arm1.rotation.x+=.13*beat(2,h)
      b.Elbow1.rotation.z+=.078*beat(3,h,.59)
      b['Arm-1'].rotation.x-=.191*shift
      b['Elbow-1'].rotation.x-=.266*shift
    }
  }
}

function character(scene,name,position,yaw,style,phase){
  const r=atelier(name), c=wardrobe(style)
  r.floor=position[1]
  jacket(r,c,style)
  for(const s of sides) {
    leg(r,c,s,style)
    arm(r,c,s,style)
  }
  const root=r.finish(scene)
  root.position.set(...position)
  root.rotation.y=yaw
  root.scale.setScalar(c.scale)
  markDelayed(root,r.joints.Head)
  return performance(r,style,phase)
}

function onCounter(scene){
  const glassware=new T.Group()
  glassware.name='Glassware'
  scene.add(glassware)
  // Keep the original bind coordinates for the wash. Each item pivots
  // where its foot meets the counter, including its ink and contact glaze.
  function barItem(name,x,z,draw,angle=0){
    const r=atelier(name),base=V(x,97,z)
    r.at(null,base,Q(0,angle))
    draw(r)
    markDelayed(r.finish(glassware),base)
  }
  function vessel(r,type,scale){
    drink(r,type,scale)
    r.ball(paint('#434153',{glaze:true,region:'set',spec:0}),[0,.043,0],[4.57*scale,.082,3.98*scale])
  }
  function place(type,x,z,scale,angle){
    barItem(type==='stein'?'Beer stein':'Bottle',x,z,r=>vessel(r,type,scale),angle)
  }
  place('stein',4.43,-161.9,.682,.21)
  place('bottle',10.36,-161.35,.552,-.52)
  place('bottle',13.79,-166.16,.631,.37)
  place('stein',18.9,-161.41,.717,.33)
  place('stein',97.8,-151,1.136,2.87)
  place('bottle',136.73,-145.6,1.24,-.71)
  place('bottle',211,-170.91,1,-.34)
  place('stein',245.87,-181.87,1,.23)
  // Drinks at the distant noodle stand stay with the alley.
  const stand=atelier('Noodle stand drinks')
  stand.at(null,[-121,55.5,-475],Q(0,.26))
  vessel(stand,'bottle',.56)
  stand.at(null,[-114,55.5,-470],Q(0,-.13))
  vessel(stand,'red',.46)
  stand.finish(glassware)

  function canister({loft,tube,line},plain){
    loft(porcelain,[[0,.05,.05],[0,3.51,3.51],[8.97,3.87,3.87],[8.93,3.4,3.4],[7.04,3.38,3.38],[7.01,.04,.04]])
    loft(blueGlass,[[8.63,3.85,3.85],[8.69,4.17,4.17],[9.45,4.18,4.18],[9.55,3.79,3.79]])
    for(let i=0;i<14;i++){
      const a=i*2.4,b=2.13+.72*sin(4*i)
      const end=[b*sin(a)*1.38,15.2+1.55*sin(i),b*cos(a)*1.31]
      tube(plain?cream:i%3===0?wood:red,[[b*sin(a),7,b*cos(a)],end],.41,6)
      line([[b*sin(a)-.37,9.68,b*cos(a)+.29],[end[0]-.34,end[1]-.42,end[2]+.2],[end[0]+.05,end[1]+.06,end[2]]],.154)
    }
    for(const y of [.29,8.75,9.51])line(Array.from({length:22},(_,i)=>{
      const a=i*.29
      return [sin(a)*(y>1?4.19:3.6),y,cos(a)*(y>1?4.19:3.6)]
    }),.16)
    line([[-3.11,.81,1.4],[-3.03,3.4,2.46],[-2.28,8.68,3.26]],.27,white)
  }
  barItem('Chopstick holder',111.13,-149.73,r=>canister(r,false))
  barItem('Condiment pot',106.53,-144.17,({loft,ball})=>{
    loft(wood,[[0,0,0],[.07,2.48,2.48],[4.07,2.64,2.64],[4.91,2.05,2.05],[5.6,0,0]])
    loft(blueGlass,[[4.37,2.74,2.74],[5.34,2.71,2.71],[5.77,.31,.31]])
    ball(pen,[0,5.91,0],[.81,.72,.89])
  })
  barItem('Chopstick holder',109.1,-160.8,r=>canister(r,true))
}

export function addPatrons(scene){
  const actors=[
    character(scene,'Last round',[35.5,78,-121],2.42,'cap',.1),
    character(scene,'Regular',[-29,76,-162],1.815,'bob',3.55),
    character(scene,'Bartender',[60,65,-237],-1.383,'host',5.49),
    character(scene,'Late supper',[-155.9,45.87,-432],-2.57,'diner',3.18),
    character(scene,'Arrival',[-105,50.44,-422],PI-.09,'walker',6.15),
  ]
  onCounter(scene)
  function update(t,hand=t,eyes=t){
    for(const actor of actors)actor(t,hand,eyes)
  }
  update(0)
  return update
}
