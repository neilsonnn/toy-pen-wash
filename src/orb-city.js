import * as T from 'three'
import {paint,ink} from './paint.js'
import {randomStream} from './paper.js'
import {markStroke} from './surfaces.js'

// A waterfront district laid out on land parcels. Its buildings use
// the same survey units as the machine, independent of the optics.
const ground=-128,bedLevel=-336
// One dilute wash across the entire waterfront. The line and the
// paper do the drawing, including the windows and penthouses.
const porcelain=paint('#f8f6f5',{wash:'#f8f5f4',spec:0,seamInk:.5})
const back=paint('#181628',{wash:'#17162c',spec:0,seamInk:.12})
const umber=ink('#2c1921'), sepia=ink('#593533')

// A packed architectural drawing, with a separate centreline for every
// ledge, mullion and window. Avoid a scene node per pen lift or floor.
class Batch {
  constructor(mat){
    this.mat=mat
    this.p=[]
    this.tris=[]
    this.spans=[]
    this.counts=[]
    this.pen=randomStream(308)
  }
  vertex(p){
    const n=this.p.length/3
    this.p.push(p.x,p.y,p.z)
    return n
  }
  quad(a,b,c,d){
    const n=this.vertex(a)
    this.vertex(b)
    this.vertex(c)
    this.vertex(d)
    this.tris.push(n,n+1,n+2,n,n+2,n+3)
  }
  stroke(a,b,r){
    const dir=b.clone().sub(a)
    if(dir.lengthSq()<1e-7)return
    const length=dir.length()
    const splits=Math.max(1,Math.ceil(length/13))
    const u=new T.Vector3(0,1,0)
    dir.normalize()
    if(Math.abs(u.dot(dir))>.95)u.set(1,0,0)
    u.cross(dir).normalize().multiplyScalar(r)
    const v=u.clone().cross(dir),c=new T.Vector3()
    const start=this.p.length/3
    const bow=1.6*this.pen()-.8,shift=1.3*this.pen()-.65
    const off=.5*this.pen()
    const over=Math.min(length*.16,1.03)
    for(let i=0;i<=splits;i++){
      const t=i/splits
      const arc=Math.sin(t*Math.PI)
      const w=.61+.38*this.pen()+.32*arc+(t-.5)*(off-.25)
      c.lerpVectors(a,b,t)
      // A pen stroke bows slightly between its two surveyed corners.
      // The turn of the hand leaves a little tail over the joint.
      c.addScaledVector(u,bow*arc+.93*this.pen()-.465)
      c.addScaledVector(v,shift*arc+.78*this.pen()-.39)
      if(!i||i===splits)c.addScaledVector(dir,over*(this.pen()-.21)*(i?1:-1))
      const n=this.vertex(c.clone().addScaledVector(u,w))
      this.vertex(c.clone().addScaledVector(v,w))
      this.vertex(c.clone().addScaledVector(u,-w))
      this.vertex(c.clone().addScaledVector(v,-w))
      if(i>0)for(let j=0;j<4;j++){
        const k=n+j,l=n+(j+1)%4
        this.tris.push(k-4,l-4,k,k,l-4,l)
      }
    }
    this.spans.push(start,4*(splits+1))
  }
  finish(parent){
    if(!this.p.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setIndex(this.tris)
    g.computeVertexNormals()
    for(let i=0;i<this.spans.length;i+=2){
      markStroke(g,this.mat,4,{start:this.spans[i],count:this.spans[i+1]})
    }
    if(this.counts.length)g.userData.surfaceCounts=this.counts
    parent.add(new T.Mesh(g,this.mat))
  }
}

export function city(parent){
  const batches=new Map()
  function batch(mat){
    if(!batches.has(mat))batches.set(mat,new Batch(mat))
    return batches.get(mat)
  }
  function block(x,z,top,w,d,yaw,type,rank,foundation=ground){
    const rand=randomStream((Math.floor(x*817+z*53)+6197)|0)
    const pen=randomStream((Math.floor(x*721+z*331)-523)|0)
    const details=randomStream((Math.floor(x*2701+z*253)+317)|0)
    const center=new T.Vector3(x,top,z)
    const edge=(Math.abs(x)>393&&type!=='fluted')||rank===0
    const h=top-foundation
    const scale=.54,width=w/scale
    const tone=rank<0?back:porcelain
    const cos=Math.cos(yaw),sin=Math.sin(yaw)
    const p=(u,v,r)=>new T.Vector3(x+u*cos+r*sin,top+v,z+r*cos-u*sin)
    const nib=batch(rand()<.26?sepia:umber)
    const base=(.33+rand()*.14)*(edge ? .79 : 1)
    function stroke(a,b,width=1){
      nib.stroke(a,b,width*base)
    }
    function cuboid(u,v,z,b,f,l,m=tone,outline=true){
      const walls=batch(m)
      const points=(y)=>[p(u-b/2,y,z-l/2),p(u-b/2,y,z+l/2),p(u+b/2,y,z+l/2),p(u+b/2,y,z-l/2)]
      const t=points(v),q=points(v-f)
      walls.quad(...t)
      walls.quad(...q.reverse())
      q.reverse()
      for(let j=0;j<4;j++){
        const i=(j+1)%4
        walls.quad(t[i],t[j],q[j],q[i])
        if(outline&&rank>=0){
          stroke(t[j],t[i],1.02)
          stroke(t[i],q[i],.82)
          if(f>33&&pen()<.35){
            const inset=t[j].clone().sub(t[i]).normalize()
            const point=a=>t[i].clone().lerp(q[i],a).addScaledVector(inset,.65+.3*pen())
            stroke(point(.01),point(.21*pen()+.09),.61)
          }
        }
      }
      walls.counts.push(24)
    }
    function rim(u,v,z,b,f,l,m=tone){
      cuboid(u,v,z,b,f,l,m)
      const c=p(u-b*.43,v+.16*scale,z-l*.41)
      stroke(c,p(u-b*.43,v+.16*scale,z+l*.42),.7)
      stroke(c,p(u+b*.43,v+.16*scale,z-l*.41),.7)
    }
    function setback(vertices){
      const wall=batch(tone)
      const top=vertices.map(([u,z])=>p(u*w,0,z*d))
      const bottom=vertices.map(([u,z])=>p(u*w,-h,z*d))
      for(let i=0;i<top.length;i++){
        const j=(i+1)%top.length
        wall.quad(top[j],top[i],bottom[i],bottom[j])
        wall.quad(top[i],top[j],center,center)
        stroke(top[i],top[j])
        if(i%2===0)stroke(top[i],bottom[i],.7)
      }
      wall.counts.push(top.length*8)
    }
    if(type==='crown'){
      // A ribbed, rounded corner at the street junction.
      const path=[]
      for(let i=0;i<24;i++){
        const a=-Math.PI*i/12
        const c=Math.cos(a),s=Math.sin(a)
        path.push([.5*Math.sign(c)*Math.pow(Math.abs(c),.54),.5*Math.sign(s)*Math.pow(Math.abs(s),.54)])
      }
      setback(path)
      for(let i=0;i<24;i++){
        const [u,z]=path[i],[v,f]=path[(i+1)%24]
        const point=y=>p(w*u,y,d*z)
        if(i%2)stroke(point(0),point(-Math.min(h,w*2.2)),.75)
        stroke(point(-2.1),p(w*v,-2.1,d*f),.82)
      }
      rim(0,2,0,w*.47,2,d*.39)
      for(let i=0;i<3;i++){
        const u=w*(i*.15-.15)
        cuboid(u,4,0,w*.13,2,d*.29)
        for(let j=-1;j<=1;j++)stroke(p(u+j*.77,4.1,-d*.1),p(u+j*.77,4.1,d*.1),.5)
      }
      return
    }
    if(type==='cap'||type==='arch'){
      setback([[-.44,-.5],[-.5,-.41],[-.5,.4],[-.47,.48],[-.394,.5],[.405,.5],
        [.47,.47],[.5,.39],[.5,-.4],[.44,-.5]])
    }else if(type==='bank'){
      setback([[-.48,-.49],[-.51,-.18],[-.48,.36],[-.34,.41],[.45,.35],[.5,.02],[.485,-.49]])
    }else cuboid(0,0,0,w,h,d)
    if(rank<0)return
    if(rank>0&&width>=14&&!edge&&!(rank===1&&w>27)&&!['base','cap','needle','spire','mast','bank'].includes(type)){
      const step=scale*(2+details()*4),f=d*.18,b=w*.26
      const offset=(details()-.5)*w*.205
      // Parapet returns, roof vents and small aerials break the clean
      // line of a large building. The service deck sits on actual posts.
      if(details()<.71){
        const y=Math.min(5,Math.max(3,rank))*scale
        for(const z of [-d*.41,d*.41]){
          stroke(p(-w*.4,y,z),p(w*.4,y,z),.63)
          for(let i=-1;i<2;i++)stroke(p(i*w*.4,0,z),p(i*w*.4,y,z),.68)
        }
      }
      if(details()<.76){
        const z=d*.13
        cuboid(offset,step,z,b,step,f)
        stroke(p(offset-b*.4,step+scale*.3,z),p(offset+b*.4,step+scale*.3,z),.57)
        if(width>32)for(let i=0;i<4;i++){
          const a=offset+b*(i*.18-.34)
          stroke(p(a,step+scale*.4,z-f*.46),p(a,step+scale*.4,z+f*.46),.73)
        }
        if(details()>.7)stroke(p(offset,step,z),p(offset,step+9*scale,z),.73)
      }
      if(details()<.54&&rank>2&&width<=24){
        const z=-d*.30
        cuboid(.16*w,5*scale,z,w*.34,5*scale,.23*d)
        for(const x of [.02,.3]){
          stroke(p(x*w,5*scale,z-.08*d),p(x*w,8*scale,z-.08*d),.88)
          stroke(p(x*w,8*scale,z-.08*d),p(x*w,8*scale,z+.08*d),.83)
        }
      }
    }
    // Shorter windows, setbacks and parapets in the distant city.
    const intensity=edge ? .08 : rank<2 ? .52 : 1
    if(type==='needle'||type==='mast'||type==='spire'){
      cuboid(0,3*scale,0,w*.74,3*scale,d*.78)
      cuboid(.07*w,6*scale,0,w*.51,3*scale,d*.46)
      const height=scale*(type==='needle'?26:type==='mast'?12:6)
      stroke(p(0,6*scale,0),p(0,6*scale+height,0),1.18)
      if(type==='needle')stroke(p(0,6*scale+height,0),p(.22*w,5*scale,0),.54)
    }
    if(!edge&&(type==='steps'||type==='glass'||type==='terrace'||type==='base')){
      const pitch=scale*(type==='glass'?11:type==='terrace'?7:rank<2?3.55:5.7)
      const count=Math.min(21,Math.floor(Math.min(h,w*3)/pitch))
      for(let i=0;i<count;i++){
        const y=-pitch*(i+.45+.14*pen()),offset=scale*.26
        const f=p(-w/2,y,d/2+offset),g=p(w/2,y,d/2+offset)
        if(pen()<.22){
          stroke(f,f.clone().lerp(g,.54),.86)
          stroke(f.clone().lerp(g,.56),g,.69)
        }else stroke(f,g,i%4===0?1:.74)
        stroke(f,p(-w/2-offset,y,-d/2),.68)
        stroke(g,p(w/2+offset,y,-d/2),.65)
        if(type==='terrace'&&i%3===0)cuboid(0,y,0,w*1.08,scale*2,d*1.08)
      }
      if(type==='base'){
        cuboid(0,w*.39,0,w*.76,w*.4,d*.8)
        rim(0,w*.43,0,w*.77,w*.06,d*.83)
        rim(-.21*w,.45*w,-d*.24,w*.27,.047*w,.24*d)
        cuboid(.2*w,.52*w,d*.07,w*.18,.10*w,.23*d)
        for(let i=0;i<4;i++){
          const x=(i-1.5)*w*.14
          cuboid(x,w*.34,.405*d,w*.08,w*.07,w*.02)
        }
      }
    }
    if(!edge&&type!=='cap'&&type!=='bank'&&(type==='fluted'||type==='glass'||type==='spire'||type==='steps'||rand()<intensity*.37)){
      const count=Math.min(14,Math.floor(width/(type==='glass'?6:4)))
      const bottom=-Math.min(h,Math.max(w*1.75,70*scale))
      for(let i=1;i<count;i++){
        const u=((i+.12*pen())/count-.5)*w
        if(type!=='steps'||rand()<.16)stroke(p(u,0,d*.5+.26*scale),p(u,bottom*(.81+.19*pen()),d*.5+.26*scale),.63)
        if(type==='steps'||type==='glass'){
          const z=(i/count-.5)*d
          for(const side of [-1,1]){
            const x=side*(w/2+.25*scale)
            stroke(p(x,0,z),p(x,bottom,z),.56)
          }
        }
      }
    }else if(type!=='bank'&&type!=='cap'&&rand()<intensity*.44&&rank>1&&h>w*1.3){
      for(let j=0;j<3;j++)for(let i=0;i<2;i++){
        const x=(i-.5)*.35*w,y=-(j+.85)*w*.34
        cuboid(x,y,.51*d,w*.19,w*.20,.035*d)
      }
    }
    if(type==='cap'||type==='arch'||type==='bank'){
      if(type!=='bank')for(let i=0;i<3;i++){
        const t=(-.38+.31*i)*w
        stroke(p(t,-3*scale,d*.502),p(t+.16*w,-3*scale,d*.502),.74)
      }
      if(type==='bank'){
        // Striated concrete fins on the cantilever above the avenue.
        for(let i=0;i<5;i++){
          const k=i*.17-.32
          const a=p(k*w,-w*.08,(.388-.076*k)*d)
          const b=p(k*w,-w*.44,(.388-.076*k)*d)
          const c=p(k*w,-w*1.8,(.388-.076*k)*d)
          stroke(a,b,.7)
          stroke(b,c,.77)
        }
        for(let j=0;j<8;j++)stroke(p(.499*w,-w*j/14,.015*d),p(.488*w,-w*j/14,-.42*d),.85)
        for(let i=0;i<3;i++){
          const x=(.22-.075*i)*w
          stroke(p(x,.1,d*.38),p(x,.1,d*.22),.79)
          stroke(p(x,.1,d*.22),p(x+.038*w,.1,d*.22),.66)
        }
        for(let i=0;i<4;i++){
          const x=.39*w-i*.08*w
          cuboid(x,-w*.08,d*.366,w*.045,w*.12,d*.058)
          stroke(p(x,-w*.1,d*.404),p(x,-w*.17,d*.404),.92)
        }
      }
      if(type==='cap'){
        cuboid(0,7*scale,0,w*.31,7*scale,d*.18)
        cuboid(.11*w,5*scale,-.13*d,w*.1,scale*5,d*.08)
        for(const side of [-1,1]){
          stroke(p(-w*.39,-1,side*d*.5),p(w*.39,-1,side*d*.5),.85)
          stroke(p(side*w*.5,-1,-d*.39),p(side*w*.5,-1,d*.37),.92)
        }
        stroke(p(-w*.5,-w*.35,d*.4),p(-w*.5,-w*.35,-d*.42),.88)
        stroke(p(-w*.45,-w*.35,d*.5),p(w*.45,-w*.35,d*.5),.86)
      }
      return
    }
    if(rank===1&&w>27){
      rim(0,d*.13,0,w*.86,d*.13,d*.9)
      rim(-.07*w,d*.24,0,w*.61,d*.11,d*.67)
      for(let i=0;i<4;i++){
        const u=w*(.12-.12*i)
        stroke(p(u,d*.24,-d*.16),p(u,d*.24,d*.15),.69)
        cuboid(u,d*.10,.451*d,w*.045,d*.06,d*.018)
      }
      const tip=p(.22*w,d*.24+5,0)
      stroke(tip,p(.22*w,d*.24,0),.97)
      return
    }
    if(rank<1||edge||type==='base'||type==='spire'||type==='needle'||type==='mast')return
    // Rooftop equipment varies with the available plant room footprint.
    if(width>=24&&rand()<.68)rim(0,.3*scale,0,w*.99,2*scale,d)
    if(width>24&&(rand()<.83||type==='plant')){
      const side=rand()<.5?-1:1
      const h=scale*(2+rand()*6)
      cuboid(side*w*.24,h,-.16*d,w*.27,h,d*.37)
      // Elevator housings, condensers, braced aerials and conduit
      // returns grouped around the service walk rather than the roof centre.
      if(pen()<.6){
        const u=side*w*.24
        const c=p(u+.09*w,h+.12,0)
        stroke(c,p(u+.09*w,h+.12,-.31*d),.7)
        stroke(c,p(u-.09*w,h+.12,0),.77)
        if(pen()<.17){
          const apex=p(u,h+3+pen()*8,-.1*d)
          stroke(apex,p(u,h,-.1*d),1.07)
          stroke(apex,p(u+.12*w,h,-.1*d),.59)
        }
      }
      const count=type==='plant'?4:1+Math.floor(rand()*2)
      if(width>25)for(let i=0;i<count;i++){
        const x=-side*w*.335,z=d*(-.28+i*.182)
        const size=Math.min(11*scale,w*.15,d*.16)
        cuboid(x,3*scale,z,size,scale*4,size)
        const r=.31*size
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3
          stroke(p(x+r*Math.sin(a),3.3*scale,z+r*Math.cos(a)),
            p(x+r*Math.sin(a+Math.PI/3),3.3*scale,z+r*Math.cos(a+Math.PI/3)),.65)
        }
      }
    }
  }
  // The quays surround a deep central basin. Buildings sit on common
  // foundations, set back from the water. All walls are plumb.
  function quay(x,z,w,d,top=ground){
    const land=new T.Mesh(new T.BoxGeometry(w,top-bedLevel,d),porcelain)
    land.position.set(x,(top+bedLevel)/2,z)
    parent.add(land)
  }
  const waterfront=[[984,410,320],[914,450,410],[806,486,450],[698,576,486],[425,656,576]]
  for(const [width,front,rear] of waterfront)quay(0,(front+rear)/2,width,front-rear)
  // Walkways and caissons surround the circular well housing the
  // machine. The four piers terminate on a single bed below the rim.
  for(const [width,front,rear] of [[1160,320,-552],...waterfront]){
    const bed=new T.Mesh(new T.BoxGeometry(width,23,front-rear),porcelain)
    bed.position.set(0,-347.5,(front+rear)/2)
    parent.add(bed)
  }
  const rand=randomStream(11777)
  const styles=['steps','glass','terrace','spire','plant','fluted','base','cap','tower','tower','crown']
  // Retain a walking alley around every parcel, including its balconies.
  // Test each pair of oriented footprints along the four edge normals.
  const lots=[]
  function place(x,z,top,w,d,yaw,style,rank){
    const a=Math.cos(yaw),b=Math.sin(yaw)
    const lot={x,z,w:w*.54,d:d*.54,axes:[[a,-b],[b,a]]}
    const extent=(l,u,v)=>l.w*Math.abs(l.axes[0][0]*u+l.axes[0][1]*v)+
      l.d*Math.abs(l.axes[1][0]*u+l.axes[1][1]*v)
    const dx=extent(lot,1,0),dz=extent(lot,0,1)
    if(z-dz<320||z+dz>656)return
    if(waterfront.some(([width,,rear])=>z+dz>rear&&Math.abs(x)+dx>width/2))return
    for(const other of lots){
      if(Math.abs(x-other.x)>90||Math.abs(z-other.z)>90)continue
      const separate=([u,v])=>Math.abs((x-other.x)*u+(z-other.z)*v)>extent(lot,u,v)+extent(other,u,v)+.9
      if(!other.axes.some(separate)&&!lot.axes.some(separate))return
    }
    lots.push(lot)
    block(x,z,top,w,d,yaw,style,rank)
  }
  // The older, wider lots reserved for the landmarks and department
  // stores predate the tighter street grid of the rest of the town.
  for(const [x,z,y,w,d,a,type] of [
    [-452,383,112,33,31,-.38,'arch'],[-324,355,115,37,26,-.38,'steps'],
    [-236,361,96,18,24,.27,'fluted'],[23,344,108,18,17,-.09,'steps'],
    [294,354,106,23,23,-.32,'needle'],[421,367,119,32,25,-.36,'fluted'],
    [-241,454,42,44,35,-.51,'base'],[-155,468,76,43,24,.28,'steps'],
    [-75,485,61,42,37,.21,'glass'],[-12,499,32,54,20,.54,'steps'],
    [151,467,54,45,23,-.21,'glass'],[291,454,79,47,28,-.51,'glass'],
    [-272,531,72,72,46,.54,'bank'],[-118,547,56,50,59,.41,'plant'],
    [31,552,51,36,34,.77,'crown'],[184,530,50,39,35,.13,'terrace'],
    [264,538,22,82,49,-.26,'cap'],[124,589,37,60,42,.52,'base']
  ])place(x,z,y,w,d,a,type,z>400?6:1)
  // Frontage, depth and height vary by lot. A wider boulevard and
  // fire corridors cut through the otherwise continuous street grid.
  for(let row=0;row<10;row++){
    const z=337+row*32+(row>4?10:0)
    for(let lot=-17;lot<=17;lot++){
      const x=lot*32+Math.sign(lot)*Math.floor(Math.abs(lot)/5)*6
      const yaw=.27*Math.sin(lot*.51+row*.29)+.55*(rand()-.5)
      const w=15+rand()*10,d=13+rand()*10
      let top=18+56*rand()
      let cap=styles[Math.floor(styles.length*rand())]
      if(row===0&&[-13,-7,-5,1,7,14].includes(lot)){cap='needle';top=87+14*rand()}
      if(row<3&&Math.abs(Math.abs(lot)-6)<3)top-=50
      if(row<2&&Math.abs(lot)<4)top+=15
      if(Math.abs(lot)>(z<486?13:z<576?8:5))continue
      place(x,z,top,w,d,yaw,cap,row+1)
    }
  }
  // The freight district descends toward the outer harbor in six
  // terraces. Keep the background wash continuous behind the water.
  for(const side of [-1,1]){
    for(let j=0;j<15;j++){
      const z=300.5-j*39
      const level=ground-Math.floor(j/3)*39
      quay(470*side,z,220,39,level)
      for(let k=0;k<7;k++){
        const x=(376+k*31)*side
        const dark=j>=4&&j<=9
        if(rand()<.19)continue
        const h=19+rand()*(dark?138:86)
        block(x,z,level+h,15+rand()*9,23,.08*side,'tower',dark?-1:0,level)
      }
    }
  }
  const level=-317
  quay(0,-408.5,1160,287,level)
  for(let z=-290;z>=-531;z-=38){
    for(let x=-554;x<565;x+=36){
      if(rand()<.2)continue
      const depot=Math.abs(x)>330
      block(x,z,level+17+rand()*(depot?42:80),20+rand()*6,18+rand()*7,Math.PI+.15*rand(),
        styles[Math.floor(styles.length*rand())],1,level)
    }
  }
  // Concentric expansion joints and service tracks on the basin floor.
  // Keep the rails below the surface of the spherical machine.
  const rails=batch(sepia)
  for(const r of [183,191,248,251]){
    const point=(i,y=.18)=>new T.Vector3(r*Math.cos(i*Math.PI/58),bedLevel+y,r*Math.sin(i*Math.PI/58))
    for(let i=58;i<116;i++){
      rails.stroke(point(i),point(i+1),.39)
      if(r===248&&i%3===0){
        rails.stroke(point(i),point(i,4.6),.43)
        rails.stroke(point(i,4.6),point(i+3,4.6),.4)
      }
    }
  }
  for(const b of batches.values())b.finish(parent)
}
