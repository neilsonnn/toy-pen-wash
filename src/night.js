import { characterTime, nightSeconds, nightTiming } from './character-time.js'
// The bar and the other end of the alley are built in centimetres. Everything
// opaque is batched by paint, including the bent metal, pen strokes and trim.
import * as T from 'three'
import { batchSurfaces, markStroke } from './surfaces.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { paint, ink } from './paint.js'
import { randomStream } from './paper.js'
import { icebox,service } from './night-kitchen.js'
import { noodleStand,serviceAlley,utilityBay } from './night-street.js'
import { addPatrons } from './patrons.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {PI,cos,sin,min,max}=Math, HALF=PI/2
const surface=(color,spec=.07,shadow,highlight)=>paint(color,{region:'set',shadow,highlight,spec})
const light=color=>paint(color,{region:'light',spec:0})
const nib=ink('#171725'), pencil=ink('#272336'), dryBlue=ink('#526e91'), pale=ink('#c2cfdb')
const voidBlue=surface('#1c1b28',0,'#12121d'), night=surface('#1e2337',0,'#151525')
const charcoal=surface('#343147',.05), stone=surface('#414a65'), blue=surface('#375580')
const blueBlack=surface('#222e4d',.04), lapis=surface('#253855',.07), petrol=surface('#2f5369')
const teal=surface('#456381'), cobalt=surface('#3c4a8d'), grey=surface('#65748e',.14)
const ice=surface('#98b4ce',.14), mint=surface('#8ccdc4',.08,'#6793ac')
const glass=surface('#96d7c5',.34,'#3b8f94'), chrome=surface('#8ea3bc',.52,'#405475')
const birch=surface('#d09a68'), oak=surface('#835441'), rouge=surface('#8f4d40')
const red=light('#ff4c42'), honey=light('#ffbb7a'), fire=light('#f39059'), salmon=light('#ff946c')
const paper=light('#f5dda6'), milk=light('#fefff4'), whiteLine=ink('#fffbe2')
const bottles=['#2d493c','#595066','#246c5d','#3c614d','#6b3d32','#263651','#3c3339'].map(c=>surface(c,.24))
const labels=[grey,teal,ice,rouge,birch,mint]

function textMap(draw,rand) {
  const c=document.createElement('canvas')
  c.width=512;c.height=384
  const g=c.getContext('2d')
  g.lineJoin='round'
  g.lineCap='round'
  // Individually inked glyphs with a slightly rotating brush baseline.
  function type(text,x,y,width,height,color,edge,stroke=0){
    const step=width/text.length
    g.font='700 120px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif'
    g.textAlign='center'
    g.textBaseline='middle'
    for(let i=0;i<text.length;i++){
      g.save()
      g.translate(x+(i+.5)*step,y+(rand()-.5)*height*.078)
      g.scale(step/122,height/118)
      g.rotate((rand()-.5)*.21)
      g.transform(1,.07*sin(i*3.3),.08*cos(i*3.83),1,0,0)
      if(edge){
        g.strokeStyle=edge
        g.lineWidth=stroke*.28+13
        g.strokeText(text[i],0,0)
      }
      g.lineWidth=stroke*.27
      g.fillStyle=g.strokeStyle=color
      if(stroke)g.strokeText(text[i],0,0)
      g.fillText(text[i],0,0)
      g.restore()
    }
  }
  draw(type,g)
  const map=new T.CanvasTexture(c)
  return new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.27})
}

function halo() {
  const c=document.createElement('canvas')
  c.width=c.height=128
  const g=c.getContext('2d')
  const radial=g.createRadialGradient(64,64,0,64,64,64)
  for(const [p,a] of [[0,1],[.2,.57],[.46,.22],[.8,.041],[1,0]])radial.addColorStop(p,'rgba(255,255,255,'+a+')')
  g.fillStyle=radial
  g.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}

export function createNight(){
  const scene=new T.Scene()
  scene.background=new T.Color('#161420')
  const camera=new T.PerspectiveCamera(2*Math.atan(409.5/700)*180/PI,16/9,1,1300)
  camera.position.set(0,140,0)
  const target=V(0,140,-179)
  camera.lookAt(target)
  const rand=randomStream(9168)
  const pick=arr=>arr[Math.floor(rand()*arr.length)]
  const drift=s=>(rand()-.5)*s
  const batches=new Map(), glows=[], haloMap=halo()
  const base=new T.Matrix4()
  function at(x,y,z,yaw,tilt,build){
    const prev=base.clone()
    base.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(0,yaw,tilt,'YXZ')).setPosition(x,y,z))
    build()
    base.copy(prev)
  }
  function add(m,g,x=0,y=0,z=0) {
    if(!batches.has(m))batches.set(m,[])
    g.deleteAttribute('uv')
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    g.translate(x,y,z).applyMatrix4(base)
    if(barTop){
      const p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const x=p.getX(i), z=p.getZ(i)
        // Taper the return by the regular's stool. Carry the same chamfer
        // through the facing, shadow, pen trim and both sides of the wood.
        const bevel=max(0,-x-11)*1.72*T.MathUtils.smoothstep(z,-201,-163)
        p.setZ(i,z+edgeCurve(x)-bevel)
      }
      g.computeVertexNormals()
    }
    batches.get(m).push(g)
  }
  // A low-frequency field shared by duplicate vertices on all six sides
  // makes battered cases and warped frames without opening their corners.
  function dent(g,amount){
    if(!amount)return g
    const p=g.attributes.position,seed=17*rand()
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      p.setXYZ(i,
        x+amount*(sin(.14*y+.04*z+seed)+.39*cos(.41*x+.24*z)),
        y+amount*(cos(.076*x+.057*z+seed)+.29*sin(.51*z+.18*x)),
        z+amount*(sin(.087*x+.11*y+seed)+.25*cos(.42*y+.29*z)))
    }
    g.computeVertexNormals()
    return g
  }
  function box(m,x,y,z,w,h,d,r=0,skew=0) {
    const div=n=>min(16,Math.ceil(n/14))
    const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d,div(w),div(h),div(d))
    dent(g,min(.39,.007*max(w,h,d),.075*min(w,h,d)))
    add(m,g.rotateZ(skew),x,y,z)
  }
  function round(m,x,y,z,r,h,axis=0,top=r,n=12){
    const g=dent(new T.CylinderGeometry(top,r,h,n),min(.18,r*.037))
    if(axis===1)g.rotateZ(HALF)
    if(axis===2)g.rotateX(HALF)
    add(m,g,x,y,z)
  }
  function blob(m,x,y,z,w,h,d){
    add(m,new T.SphereGeometry(1,10,8).scale(w,h,d),x,y,z)
  }
  function tube(m,r,points,taper=false){
    const c=new T.CatmullRomCurve3(points.map(p=>V(...p)))
    const n=3*(points.length-1), sides=taper?4:7
    const g=new T.TubeGeometry(c,n,r,sides)
    if(taper){
      const p=g.attributes.position
      for(let j=0;j<=n;j++){
        const t=j/n,mid=c.getPointAt(t)
        const width=(.13+.87*Math.pow(sin(PI*t),.48))*(1+drift(.47))
        for(let k=0;k<=sides;k++){
          const i=j*(sides+1)+k
          const v=V().fromBufferAttribute(p,i).lerp(mid,1-width)
          p.setXYZ(i,...v)
        }
      }
    }
    add(m,g)
    return g
  }
  function mark(m,r,...points) {markStroke(tube(m,r,points,true),m,4,{seam:true})}
  function label(x,y,z,w,h,draw,ry=0,lantern=false){
    const geo=new T.PlaneGeometry(w,h,36,26)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      let a=p.getX(i),b=p.getY(i)
      const wx=a+w*(.0071*sin(.69*b+.37*a)+.0028*cos(3.21*a-.81*b))
      const wy=b+h*(.0094*sin(a*.61+b*.42)+.0037*sin(1.48*b+.73*a))
      p.setXYZ(i,wx,wy,lantern?Math.sqrt(max(0,(10.91-.004*b*b)**2-wx*wx))-10.5:0)
    }
    const mesh=new T.Mesh(geo,textMap(draw,rand))
    mesh.name='Brush lettering'
    mesh.rotation.y=ry
    mesh.position.set(x,y,z)
    mesh.applyMatrix4(base)
    scene.add(mesh)
  }
  function glow(x,y,z,w,h,color,strength,pulse=.08){
    const m=new T.SpriteMaterial({map:haloMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color})
    const halo=new T.Sprite(m)
    halo.position.copy(V(x,y,z).applyMatrix4(base))
    halo.scale.set(w,h,1)
    halo.name='Lamp halo'
    scene.add(halo)
    glows.push({m,strength,pulse,phase:rand()*PI})
  }
  function bottle(x,y,z,r,h,k) {
    const m=bottles[k%bottles.length]
    round(m,x,y+h*.28,z,r,h*.56)
    round(m,x,y+h*.635,z,r,h*.15,0,r*.39)
    round(m,x,y+h*.843,z,r*.39,h*.27)
    round(charcoal,x,y+h*.97,z,r*.48,h*.06)
    round(labels[k%labels.length],x,y+h*.29,z,r+.08,.245*h)
    mark(pale,.21,[x-.3*r,y+.92*h,z+r*.3],[x-.35*r,y+.75*h,z+r*.3],[x-.5*r,y+.65*h,z+r*.62])
    mark(pale,.18,[x-.75*r,y+.56*h,z+.73*r],[x-.72*r,y+.48*h,z+.74*r],[x-.71*r,y+.455*h,z+.76*r])
  }

  // L-shaped bar. The return connects the two occupied seats and the cooking station.
  // The front rail curves gently toward the door on the right.
  const edgeCurve=x=>.00122*max(0,min(170,x))**2
  let barTop=true
  const slab=surface('#7d90a1',.28,'#49546c')
  // Leave a real knee recess beneath the projecting edge. The regular
  // sits diagonally with her right knee almost under the return.
  const panel=surface('#221e27',0,'#201f29')
  box(panel,138,44,-198,321,89,10)
  box(voidBlue,7,44,-277,11,88,134)
  box(charcoal,4,89,-277,50,4,135)
  box(slab,139,93.5,-183,322,7,52)
  box(slab,4,93.5,-277,52,7,136,.9)
  box(stone,139,94,-157.36,321,6,.65)
  box(night,139,89,-159,321,1.2,6)
  for(let i=0;i<12;i++){
    const x=-21+i*25
    const edge=-156.83+drift(.34)
    const h=96.78+drift(.45)
    mark(i%3===0?pale:whiteLine,.2+rand()*.22,[x,h,edge],[x+8,h+drift(.2),edge],[x+20,h+.15,edge],[x+25,h,edge])
    mark(pencil,.21,[x+2,90.26,edge],[x+13,90.1,edge],[x+24,90.22,edge+.14])
    if(i%2===0)box(charcoal,x,45,-203,2,83,1.5)
  }
  for(let k=0;k<28;k++){
    let x=-18+rand()*247
    mark(rand()>.6?nib:pale,.16,[x,92+rand()*4,-156.56],[x+1+rand(),94,-156.6],[x+rand()*5,93.7,-156.6])
  }
  for(const z of [-239,-283,-328])box(charcoal,1,44,z,4,87,3)
  const flourish=[[0,1.2],[3.1,1.4],[5.26,1.21],[2.01,.4],[4.98,-.31],[5.69,.42],[5.5,-.72],[7.45,.45],[7.81,-.11],[8.53,1.19],[7.2,-1.42],[10.19,-.32],[10.8,.72],[11.16,-.31],[13.11,.65],[13.29,-.19],[15.33,.58],[16.15,1.49],[16.84,.45],[18.07,-.11],[19.48,.57],[20,.04]]
  mark(nib,.22,...flourish.map(([u,v])=>[117+u,93.41+v,-156.62]))
  for(const [x,y] of [[114,95.87],[106,96.48],[48,96.1],[142,96.11],[123,96.35]]){
    mark(whiteLine,.28,[x,y,-156.51],[x+4.91,y+.18,-156.6],[x+10,y,-156.64])
  }
  box(panel,139,86.52,-175,321,6.7,37)
  box(panel,139,85.73,-198,321,8.6,11.1)
  barTop=false
  const seat=surface('#342a3b',.12,'#2d2a33'),rim=surface('#423446')
  // The ground under a stool gets a wash only. Keep its depth and edge.
  const pool=hex=>paint(hex,{glaze:true,region:'set',shadow:hex,spec:0})
  function contact(x,y,z,w,d,color=pool('#141724')){
    const vertices=[x,y,z], index=[]
    for(let i=0;i<42;i++){
      const a=2*PI*i/42
      const s=1+.066*sin(7*a+z)+.037*sin(16*a+x)
      vertices.push(x+w*cos(a)*s,y,z+d*sin(a)*s)
      index.push(0,i+1,(i+1)%42+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setIndex(index);g.computeVertexNormals()
    add(color,g)
  }
  function stool(x,z,y=68,r=15){
    const sun=z<-400
    const size=r/15
    const tone=pool(sun?'#633e3c':'#161729')
    const floor=sun?.75:.24
    contact(x+1,floor,z+2,19,19,tone)
    contact(x+6,floor+.025,z+9,20,16,pool(sun?'#905342':'#1b1d30'))
    contact(x+.7,floor+.05,z,17.7,15.7,tone)
    round(stone,x,1,z,14*size,2,0,10*size,20)
    round(grey,x,2.6,z,10*size,2,0,3.55*size)
    round(stone,x,(y-5)*.5,z,2.1*size,y-8)
    mark(dryBlue,.17,[x-1.32*size,3,z+1.53*size],[x-1.33*size,22,z+1.6*size],[x-1.44*size,y-9,z+1.61*size])
    round(grey,x,y-10,z,3.4*size,8)
    const g=new T.TorusGeometry(10*size,.71*size,5,24)
    add(stone,g.rotateX(HALF),x,22*size,z)
    for(let i=0;i<3;i++)at(x,22*size,z,i*PI*2/3,0,()=>box(stone,0,0,6*size,1,1,10*size))
    round(rim,x,y-6,z,r-.63,1.4,0,r-.5,25)
    round(seat,x,y-3.9,z,r,5.15,0,r-.11,27)
    round(surface('#503038',.04),x,y-.73,z,r-.09,1.45,0,r-.94,28)
    for(const s of [-.9,.7,1.4]){
      const pts=[1.07,2.76,5.16].map((dy,i)=>[x+r*sin(s+.014*i),y-dy,z+r*cos(s+.014*i)])
      mark(pencil,.115,...pts)
    }
    const bias=rand()*PI
    add(pencil,dent(new T.TorusGeometry(r-.57,.27,4,28,PI*1.77).rotateX(HALF).rotateY(bias),.15),x,y-1.05,z)
  }
  stool(35.5,-121)
  stool(-2,-141,77,11.47)
  stool(-18,-133,84,8.46)
  stool(-29,-162)
  stool(-48,-280)
  stool(-47,-329)
  for(let i=0;i<3;i++)stool(183+i*57,-103+drift(11))
  stool(-155.9,-432,40,9.1)
  for(const side of [-1,1]){
    contact(-104.71-side*6.58,.805,-424.56+4.2*side,5,10,pool('#654c43'))
    contact(-151.19-side*6.14,.787,-451.28+2.21*side,6,10,pool('#835c44'))
  }
  stool(60,-237,55)
  // Two levels of foot rails follow the curve of the service counter.
  tube(chrome,1.18,[[16,24.94,-193],[16,24.94,-151],[25,24.94,-146],[42,24.94,-142],[74,24.94,-130],[86,24.94,-122],[98,24.94,-124],[102,24.94,-184]])
  round(stone,55,25,-164,1.15,62,2)
  tube(chrome,1.13,[[-15,31.29,-203],[-16,31.29,-180],[-14,31.29,-159],[-10,31.29,-153],[-6,31.29,-161],[-5,31.29,-195]])
  round(chrome,37,16.69,-232,1.21,43,2)
  for(const z of [-214,-251])round(stone,24,16.69,z,1.17,26,1)

  // Ink-black outer walls and wet paving with a wash of reflected colour.
  box(lapis,0,-7,-119,1110,13,1432)
  box(night,-394,161,-119,100,412,1050)
  box(night,454,161,-119,100,412,1050)
  box(voidBlue,0,154,-679,960,464,83)
  box(blueBlack,0,154,356,960,464,83)
  box(night,0,404,-119,940,24,1050)
  box(blueBlack,-222,148,-52,71,299,809)
  box(voidBlue,307,147,-93,138,300,764)
  box(night,93,284,-401,317,136,98)
  for(let i=0;i<11;i++){
    const z=-552+i*74
    for(let k=0;k<7;k++){
      box(pick([lapis,lapis,blueBlack]),k*65-175,-1.6,z,64.7,3.1,73.8)
    }
    for(let k=0;k<7;k++){
      const x=drift(368),s=z+drift(67)
      mark(pick([nib,pencil,dryBlue]),.12+rand()*.2,[x,.02,s],[x+8,.02,s+.46],[x+11+rand()*22,.02,s])
    }
    // Service doors, shutter boxes and lintels on the opposite frontage.
    if(i>8) {
      box(stone,-43,96,z,79,190,64)
      box(blueBlack,-43,96,z-32.2,70,183,3)
      for(let j=0;j<17;j++)box(lapis,-43,12+j*10,z-34,68,8,2)
      box(petrol,-43,198,z-17,86,18,107)
      box(grey,-84,88,z-39,8,170,8)
    }
  }
  box(voidBlue,72,111,221,391,223,39)
  for(let i=0;i<6;i++){
    const x=-102+52*i
    box(teal,x,114,201,50,112,5)
    box(pick([stone,mint,blue]),x+8,120,198,31,51,1)
    box(blueBlack,x,61,196,52,3,12)
    box(lapis,x,182,190,53,8,52)
    for(let k=0;k<3;k++)bottle(x-17+k*13,63,193,3,23+drift(7),i+k)
  }

  const tools={at,add,box,round,glow,blob,tube,mark,label,bottle,dent,contact}
  noodleStand(tools)
  for (const [x,y,z,body,letters] of [[-143,111,-312,light('#fa644b'),'焼とり'],[-64,115,-365,light('#e9b675'),'焼鳥'],[-114,109,155,red,'銘酒']]){
    round(nib,x,y+45,z,.86,61)
    round(voidBlue,x,y+19,z,7,4)
    round(voidBlue,x,y-19,z,7,4)
    const g=new T.LatheGeometry([[0,-18],[7.4,-18],[9.45,-13],[10.35,-5],[10.3,7],[9.4,14],[6.61,18],[0,18]].map(([r,h])=>new T.Vector2(r,h)),24)
    add(body,dent(g,.28),x,y,z)
    for(const k of [-15,-11,-7,-3,1,5,9,13]){
      const r=10.47-.011*k*k
      add(x===-138?rouge:oak,new T.TorusGeometry(r,.16,4,22).rotateX(HALF),x,y+k,z)
    }
    at(x,y,z,.34,-.037,()=>{
      label(0,0,10.73,12.7,30,t=>{
        const h=357/letters.length
        for(let k=0;k<letters.length;k++)t(letters[k],24,16+h*(k+.5),454,h*.888,'#261826','#ff9873',13)
      },0,true)
      for(const s of [-1,1])mark(nib,.23,[s*7,17,4],[s*9.8,9,3.36],[s*10.37,-3,2.94],[s*9.9,-11,2.8],[s*8.15,-16,3])
    })
    glow(x,y,z+6,69,83,x===-138?'#ff4427':'#ffbb56',x===-138?.52:.31,.03)
  }

  serviceAlley(tools)
  utilityBay(tools)
  // Owners attach their signboards at different heights on the same aging
  // iron lattice. The tubes are offset from the wall to cast long silhouettes.
  for(let n=0;n<2;n++){
    const z=-207-n*5
    tube(n?grey:stone,2.01,[[-163,122,z],[-162,151,z],[-149,168,z+4],[-123,172,z+7],[-113,176,z+4],[-109,221,z],[-105,267,z-4]])
    round(lapis,-110,211,z,3.34,8)
  }
  for(let i=0;i<5;i++){
    const z=-128-i*47
    box(blueBlack,-144,246,z,i===1?61:77,17,46)
    box(night,-144,237,z,i===1?61:77,3,45)
    box(lapis,i===1?-120:-106,247,z,9,26,45)
    round(blueBlack,-151,226,z,3,58,2)
    round(blueBlack,-119,233,z,2.8,53,2)
    if(i===2) {
      const rail=-82
      box(rouge,rail,198,z-17,4.37,72,6)
      for(let k=0;k<14;k++){
        const y=168+4.83*k
        blob(red,rail,y,z-14.3,1.36,1.5,.99)
        blob(milk,rail-.1,y+.3,z-13.5,.51,.54,.28)
      }
      glow(rail,200,z-12.5,13,90,'#ff3b27',.63,.13)
    }
  }
  function shingle(x,y,z,w,h,yaw,skew,back,face,lettering){
    at(x,y,z,yaw,skew,()=>{
      box(back,0,0,0,w+1.5,h+1.5,7,2.38)
      box(charcoal,0,0,3.52,w+.86,h+.86,1.14,1.27)
      box(face,0,0,4,w,h,1.48,1.71)
      const path=[]
      for(const [sx,sy,angle] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3],[1,1,4]]){
        for(let j=0;j<(angle===4?1:5);j++){
          const a=(angle+j/4)*HALF
          path.push([(w/2-3)*sx+2.93*cos(a),(h/2-3)*sy+2.92*sin(a),4.865+.03*sin(9*a)])
        }
      }
      tube(w>41?pale:charcoal,w>41?.385:.252,path)
      for(const k of [-1,1]){
        mark(pencil,.31,[-w*.4,h*.51*k,4.932],[.3,h*.5*k,4.983],[w*.39,h*.51*k,4.89])
        mark(nib,.32,[w*.5*k,-h*.42,4.96],[w*.504*k,.3,4.92],[w*.503*k,h*.36,4.93])
      }
      label(0,0,5.03,w*.96,h*.93,lettering)
      mark(pale,.32,[-w/2,0,4.85],[-w/2,h*.435,4.85],[-w*.472,h*.5,4.85],[0,h*.501,4.85],[w*.49,h*.477,4.85])
      mark(nib,.31,[-w/2,-h*.514,4.83],[-w*.15,-h*.511,4.81],[w*.42,-h*.515,4.91],[w*.512,-h*.4,4.91],[w*.51,h*.44,4.92])
    })
  }
  box(blueBlack,-122,195,-235,46,6,8)
  box(voidBlue,-65,232,-295,71,106,24,1.2,.16)
  // Wires tucked into the shadow above the street signs.
  tube(nib,.63,[[-125,202,-201],[-111,213,-217],[-76,243,-283],[-45,237,-281],[-42,218,-260],[-33,216,-247],[-8,227,-205],[38,239,-194]])
  tube(lapis,.69,[[-112,210,-228],[-78,239,-277],[-58,241,-278],[-51,238,-278],[-49,222,-285],[-44,204,-281],[-46,192,-282]])
  tube(blueBlack,1.81,[[-86,174,-236],[-82,168,-242],[-80,161,-258],[-85,156,-280],[-94,159,-332]])
  tube(rouge,.43,[[-85,216,-191],[-85.46,201,-197],[-87,196,-199],[-87,189,-201]])
  tube(pencil,.36,[[-107,216,-192],[-109,204,-189],[-104,197,-195],[-103,184,-204]])
  box(grey,-108,195,-235,13,17,11)
  shingle(-73,195,-235,47,33,.095,-.049,grey,stone,(t,c)=>{
    t('土橋の家',28,94,456,115,'#fffae9','#100d13',7)
    const signs=[
      [[23,201],[127,197],[108,246],[66,315]],
      [[188,243],[211,196],[302,191],[282,248],[223,321]],
      [[376,204],[472,198],[467,299],[379,302],[376,209]]
    ]
    for(const path of signs){
      c.beginPath()
      path.forEach(([x,y])=>c.lineTo(x,y))
      c.strokeStyle='#171322';c.lineWidth=55;c.stroke()
      c.strokeStyle='#fff6df';c.lineWidth=42;c.stroke()
      c.strokeStyle='#ef5654';c.lineWidth=33;c.stroke()
      c.strokeStyle='#f9807b';c.lineWidth=3;c.stroke()
    }
    c.beginPath();c.moveTo(146,183);c.lineTo(161,204)
    c.moveTo(178,167);c.lineTo(190,186)
    c.strokeStyle='#ff5657';c.lineWidth=17;c.stroke()
  })
  box(night,-116,187,-332,125,5,8)
  box(voidBlue,-85,202,-408,264,111,49)
  box(voidBlue,-38,188,-364,65,32,25)
  round(charcoal,-39,170,-330,1.32,37)
  box(lapis,-93,159,-334,27,7,4,.61)
  round(grey,-75,164,-335,1.1,37)
  shingle(-64,160,-330,39,27,.07,-.028,blue,mint,(t,c)=>{
    c.fillStyle='#b9313a'
    c.beginPath();c.ellipse(244,135,228,113,-.02,0,PI*2);c.fill()
    t('魚の西',24,141,457,154,'#e5dcb2',null,8)
    t('のみ処  深夜堂',13,320,487,85,'#15101b',null,6)
  })
  shingle(-64,140,-343,25,13,.04,-.04,lapis,ice,t=>t('焼き鳥',12,174,494,278,'#231627',null,9))
  shingle(-123,140,-310,15,26,.23,-.08,lapis,ice,t=>{
    t('北',9,96,458,195,'#d32630',null,9)
    t('門',14,281,464,184,'#1e1a2e',null,8)
  })
  shingle(-99,220,-167,37,55,-.463,.108,stone,glass,(t,c)=>{
    c.strokeStyle='#252740';c.lineWidth=7
    c.beginPath();c.arc(250,108,90,0,PI*2);c.stroke()
    t('酒',175,112,154,143,'#26354a',null,8)
    t('めし処',16,283,478,126,'#192338',null,6)
  })
  tube(grey,2.61,[[-143,122,-171],[-139,166,-167],[-134,208,-160],[-128,244,-161]])
  for(const h of [142,146,211,214])round(stone,-139+(h-153)*.102,h,-165,3.35,2.52)
  for(let i=0;i<5;i++){
    let r=i*3.17
    tube(i===1?rouge:pencil,.5,[[-152+r,261,-111],[-136+r,227,-159],[-114+r,224,-199],
      [-113+r,233,-241],[-129+r,218,-277],[-138+r,218,-335],[-152+r,241,-404]])
  }

  // The cooking bay faces into the return of the bar. A low refrigerator,
  // tickets and a bank of little push-buttons sit behind the near guest.
  service(tools)
  icebox(tools)
  box(voidBlue,201,108,-388,152,248,54)
  // Blue plaster goes under the awning. Its return catches the hanging
  // light, then disappears behind the high end of the icebox.
  at(85,185,-353,-.59,.036,()=>{
    box(surface('#7493af',0,'#65829d'),0,0,0,134,72,3)
    for(let j=0;j<28;j++){
      const x=51*drift(2), y=drift(54)
      mark(j%4===0?pale:pencil,.286,[x,y,1.77],[x+.4,y+.2,1.79],[x+.53+rand()*1.7,y+rand(),1.7])
    }
    tube(pencil,.49,[[-48,-12,1.87],[-43,-6,2.12],[-43,1,2.05],[-41,3,2.1]])
  })
  box(voidBlue,239,160,-204,30,266,153)
  box(voidBlue,207,167,-201,30,190,43)
  box(voidBlue,165,269,-181,184,74,55)
  box(voidBlue,172,247,-180,124,60,60,0,.13)

  // Bent awning spine, hanging bottles in wire collars, and a fluorescent
  // under-canopy. Each metal panel and cable curves around its neighbours.
  const aqua=surface('#89c4b9',.05,'#6993ad')
  const canopy=surface('#334a6c',.07,'#233256')
  // A single cloth underside keeps the pool of light continuous across the ribs.
  const lining=new T.PlaneGeometry(133,219,19,34)
  const v=lining.attributes.position
  for(let i=0;i<v.count;i++){
    const a=v.getX(i)+66.5,b=v.getY(i)+109.5
    v.setXYZ(i,-42+a+.338*b,174+.19*b+sin(a*.052)*2.3+.145*a,-395+b)
  }
  lining.computeVertexNormals()
  add(aqua,lining)
  for(let i=0;i<12;i++){
    const z=-163-i*21
    const x=36.5-i*6.53, y=211.3-i*4.38
    at(x,y,z,.325,0,()=>{
      box(lapis,0,15,0,11.8,30,23.61,.32)
      box(i%3?canopy:petrol,-6.45,12.7,0,.43,25.5,21.57)
      box(blueBlack,-.7,-.4,0,15.8,3.9,22.54)
      box(night,64,34,0,133,13,24)
      mark(dryBlue,.28,[-7.4,2,-9],[-7.4,3,-6],[-7.4,9,0],[-7.4,13,9])
      if(i&&i<11){
        const h=21+drift(5),r=2.16+rand()*.41
        round(nib,1,-3,0,.6,6)
        bottle(1,-5-h,0,r,h,i===1?4:i%3===0?0:i)
        round(stone,1,-4,0,r*.62,1.43)
        tube(charcoal,.35,[[-3,0,0],[-3,-5,.2],[-2,-7,2],[1,-7,3],[2,-6,2],[3,0,1]])
        mark(nib,.3,[-1.7,-18,2.33],[-1.5,-24,2.37],[.26,-25,2.83],[1.89,-25,2.8])
      }
    })
  }
  for(let k=0;k<3;k++){
    tube(k===1?teal:blueBlack,.73+k*.25,[[53-4*k,249,-120],[37-4*k,236,-172],[19-4*k,216,-227],[-9-4*k,199,-311],[-34-4*k,188,-378]])
  }
  const strand=[[95,218,-201],[86,212,-211],[80,203,-220],[72,199,-225],[64,196,-262],[55,190,-286],[49,184,-303],[42,180,-313],[27,170,-335]]
  tube(pencil,.46,strand)
  tube(nib,.28,strand.map(([x,y,z])=>[x+.5,y+.48,z-.1]))
  tube(pencil,.36,[[52,180,-323],[43,171,-326],[36,163,-321],[35,158,-319],[31,156,-319]])
  for(const [x,y,z] of strand.filter((v,i)=>i===1||i===3||i===4||i>=7)){
    round(stone,x,y-1.4,z,1.37,3)
    round(charcoal,x,y-3.1,z,1.47,.93)
    blob(milk,x,y-6.58,z,2.16,3.64,2.14)
    mark(pale,.18,[x-1.67,y-4,z+1.2],[x-1.87,y-5.89,z+1.22],[x-.11,y-8.93,z+.84])
    glow(x,y-6,z+2,39,44,'#a0ffec',.21,.018)
  }
  glow(73,218,-205,126,82,'#94ffe8',.42,.015)
  glow(37,184,-302,103,103,'#a0ffec',.31,.028)
  // Air duct and the loose cables secured around the hood.
  at(82,235,-177,-.45,-.21,()=>{
    box(charcoal,0,0,0,55,38,47,3)
    box(blueBlack,0,0,24.21,53,36,3.11,.71)
    box(stone,-27,0,0,2,35,42,1)
    box(stone,-8,-19,0,32,1.5,22)
    for(let i=0;i<10;i++)box(nib,-21+i*2.56,-20.1,-3,1.46,.66,13)
    for(let i=0;i<4;i++){
      const y=i*4
      tube(i%2?charcoal:nib,.52,[[-52,29-y,9],[-30,19-y,15],[-27,10-y,25],[-28,-14,26],[-10,-20,27-i],[16,-24+i,23],[31,-15+y*.34,21],[46,-18+y,-11],[54,-16+y,-34]])
    }
  })
  // Dark service passage behind the beer case.
  box(voidBlue,261,128,-206,60,260,231)
  box(night,235,121,-279,26,220,37)
  for(const d of [0,1,2]){
    tube(d===1?charcoal:voidBlue,1.14,[[159+d,228,-193],[154+d,217,-192],[166+d,207,-202],[191+d,208,-221],[194+d,193,-223],[196+d,159,-219],[207,113,-213],[220,75,-206]])
  }
  // Complete the opposite frontage and bar ends for views along the lane.
  for(let i=0;i<5;i++){
    const z=94-i*53
    box(pick([teal,petrol,blueBlack]),221,123,z,43,259,54)
    box(lapis,194,119,z,11,221,51)
    for(let j=0;j<3;j++){
      box(stone,188,96+31*j,z,3,25,44)
      for(let k=0;k<4;k++)box(blueBlack,186.22,95+31*j,z-16+k*11,1.3,22,2)
    }
  }
  for(let i=0;i<4;i++){
    const x=267+33*i
    box(stone,x,111,-283,32.7,207,74)
    box(blueBlack,x,134,-243,31,120,6)
    for(let j=0;j<4;j++)box(lapis,x,97+23*j,-229,33,3,18)
    for(let j=0;j<4;j++)for(let k=0;k<3;k++)bottle(x-10+k*9.83,98+23*j,-230,2.79,17+drift(4),j+k)
  }
  // Utility bay opposite the cooks: garage shutter, gas regulator, patched
  // sewer risers, bundled cable and a second little standing noodle shop.
  for(let i=0;i<3;i++) {
    const x=-131+11*i,z=58+i*7
    tube(i===0?grey:lapis,2.8-i*.6,[[x,3,z],[x-.3,32,z],[x+.3,94,z],[x,161,z],[x,198,z],[x+6,207,z+3],[x+38,211+i*5,z+5]])
    for(const y of [14,86,177,201])round(blueBlack,x,y,z,4.1-i*.61,2.6)
    if(i===0){
      box(stone,x,136,z,21,28,9,1)
      box(teal,x,135,z-5,17,23,2,.48)
      box(charcoal,x,141,z-6.3,9,7,1)
      round(ice,x,141,z-7,2.45,2,2)
      for(let k=0;k<4;k++) box(lapis,x-4+k*2.89,128,z-6.56,.86,5,1)
    }
  }
  for(let k=0;k<5;k++){
    const y=232-k*3.65
    tube(k===2?stone:nib,k===1?1.44:.67,[
      [-164,y,33],[-106,y-12,42],[-85,y-12,46],[-73,y-11,54],[-35,y-7,81],[37,y-22,68],[105,y-34,25],[166,y-5,-13]
    ])
    tube(k===2?stone:nib,.64,[[-116,208,38],[-96,197,47],[-79,212,41],[-29,y-7,36],[-3,y-12,42],[0,187-k*1.1,56],[0,160-k*1.3,71]])
  }
  at(-43,143,77,PI,0,()=>{
    box(lapis,0,49,0,78,14,8)
    box(blueBlack,0,49,4,52,15,2,1.12)
    label(0,49,5.43,45,12,t=>t('加藤鮮魚店',4,188,496,317,'#a5abb1',null,3))
    box(blueBlack,-1,-13,0,29,12,2)
    box(ice,-1,-13,1.6,26.3,10.85,1)
    label(-1,-13,2.38,24,9,t=>t('本日休業',1,178,500,284,'#3d3646',null,5))
    box(nib,0,45,21,59,6,8)
    box(mint,0,43,23,53,4,5)
    box(milk,0,42,25,48,3,3)
    glow(0,39,27,91,46,'#8af9f4',.25)
    for(const a of [-1,1]){
      box(grey,a*37,-31,1,2.44,135,3.1)
      for(let k=0;k<6;k++)box(lapis,a*37,32-k*22,3,3,3,1)
    }
  })
  for(let i=0;i<6;i++){
    const x=-102+i*52
    at(x+8,120,195,PI,0,()=>{
      box(pick([paper,stone,mint,grey]),0,0,0,29,48,2,.5,drift(.042))
      label(0,4,1.5,23,33,(t,g)=>{
        const words=['うどん','お酒','煮込み','冷やし','らーめん','串焼き'][i]
        for(let k=0;k<words.length;k++)t(words[k],172,((k+.5)/words.length)*356,247,308/words.length,'#372738',null,5)
        g.fillStyle='#bd523a';g.fillRect(61,261,55,83)
      })
    })
    round(charcoal,x-16,116,194,1.1,105)
    round(blueBlack,x-16,81,194,2,3)
    box(blueBlack,x,166,175,53,7,42)
  }
  for(const x of [-102,72,146]){
    tube(pencil,.72,[[x,192,163],[x+12,156,151],[x+11,153,152]])
    round(blueBlack,x+11,154,152,5,4)
    blob(honey,x+11,146,152,9,11,9)
    glow(x+11,145,143,144,155,'#f89652',.33)
  }
  for(let k=0;k<4;k++){
    const z=157-45*k
    box(night,-153,58,z,34,116,45)
    box(k===1?grey:teal,-136,65,z,2,76,42)
    box(blueBlack,-135,106,z,2,8,42)
    for(let j=0;j<3;j++)box(lapis,-134,87+j*4,z,2,.94,26)
    box(nib,-133,55,z-9,2,13,2)
    if(k===0)box(charcoal,-137,180,z,7,24,34)
  }

  for(let i=0;i<4;i++){
    const x=253,y=169-i*19
    const z=-143+i*19
    tube(i===2?teal:lapis,1.65,[[x+4,202,z],[x,187,z],[x-5,y,z-2],[x-8,y-2,z-16],[x-10,y-1,z-31],[x-6,188,z-56]])
  }

  // Counter-top cooker and take-out window, with switchgear, notices
  // and the replacement patch which is still waiting for a coat of paint.
  at(-19,125,-378,-.06,.011,()=>{
    box(lapis,0,0,0,39,51,4,1)
    box(grey,0,0,2.53,35,47,2,.51)
    for(let j=0;j<5;j++)box(lapis,0,14-j*3,4,27,1.17,.58)
    box(blueBlack,0,-8,4,28,8,.72)
    for(let i=0;i<5;i++){
      box(i===3?salmon:teal,-10+5*i,-9,4.52,2.76,3.61,.6)
      round(i===2?red:stone,-10+5*i,-5.64,4.53,.52,.52,2)
    }
    box(ice,0,-17,4,26,5,1)
    label(0,-17,5,22,4,t=>t('中央冷蔵',0,186,511,330,'#2a2a43',null,4))
    for(let k=0;k<3;k++){
      const x=8*k-7
      tube(charcoal,.61,[[x,-23,1],[x+1,-27,3],[x+3,-33,2],[11+k*3,-36-k*3,1],[29,-36-k*3,1]])
    }
  })
  at(66,137,-376,0,-.073,()=>{
    box(oak,0,0,0,12,34,1)
    box(paper,0,0,.83,11,32,1)
    label(0,0,1.9,9,29,t=>{
      for(let i=0;i<3;i++)t('営業中'[i],24,69+i*123,472,103,'#412531',null,3)
    })
  })
  for(let k=0;k<4;k++){
    const z=-334-k*6
    tube(k===2?grey:stone,1.47,[[-161,176,z],[-158,174,z],[-150,168,z+1],[-159,118,z],[-160,91,z],[-162,61,z-6],[-162,9,z-2]])
    round(lapis,-148,147,z,2.16,3)
    round(lapis,-150,88,z,2.2,2.19)
  }
  round(nib,-137,188,-334,2.36,131,1)
  for(const x of [-147,-95]){
    tube(charcoal,.66,[[x,225,-278],[x-4,203,-318],[x-6,186,-347],[x-4,171,-395],[x,209,-421]])
  }
  // Small wear marks on long edges and the legs of the counter.
  for(let j=0;j<15;j++){
    const z=-177-j*11
    mark(j%3?dryBlue:pale,.16,[-22.16,96,z],[-22.23,96+drift(.59),z-5],[-22.25,96.25,z-10])
    mark(nib,.24,[-22.19,91,z],[-22.26,91.13,z-2],[-22.24,90.7,z-5])
  }
  for(let k=0;k<3;k++){
    const x=-170+k*11
    round(lapis,x,123,31,2.41,196)
    for(const h of [78,125,206])round(stone,x,h,31,3.11,3)
    tube(stone,.63,[[x,206,31],[x-2,206,8],[x+2,213,-28],[x-10,212,-71],[x-9,188,-141]])
  }
  at(-111,147,23,PI,-.04,()=>{
    box(stone,0,0,0,27,39,12,1)
    box(lapis,0,0,6.66,25,37,2)
    box(ice,0,1,8,18,29,1)
    label(0,1,9,15,25,(t,c)=>{
      t('毎日',12,72,484,120,'#233251',null,4)
      t('市場',12,196,484,120,'#254056',null,3)
      c.fillStyle='#973b35';c.fillRect(7,288,489,88)
      t('開市予定',10,336,508,75,'#f0ddb6',null,4)
    })
  })
  at(-23,70,-377,0,-.018,()=>{
    box(mint,0,0,0,38,18,1)
    label(0,0,1,36,15,(t,g)=>{
      t('今夜のおすすめ',3,95,500,168,'#2a2435',null,4)
      t('鯖 ・ 鯛 ・ 鰹',22,283,478,141,'#562b27',null,3)
    })
    box(nib,9,8.6,1,7,1,.51)
  })
  for(let k=0;k<3;k++){
    const y=101-k*3
    tube(stone,.74,[[9,y,-376],[11+k*2,y,-378],[12+k*2,y-6,-378],[12+k*2,61,-378],[16+k*2,49,-378],[17+k*2,22,-380]])
  }
  // Joints where the service feeds enter the canopies and lamp brackets.
  tube(nib,.74,[[81,225,-154],[89,212,-158],[96.4,208,-166],[113,203,-177],[129,202,-185]])
  tube(pencil,.71,[[116,223,-217],[120,215,-221],[121,205,-228],[119,204,-236],[116,199,-243],[122,198,-231],[132,194,-219],[141,195,-211]])
  tube(stone,1.32,[[-161,187,-301],[-151,187,-306],[-138,187,-312],[-138,168,-312]])
  tube(stone,1.31,[[-64,170,-365],[-64,182,-365],[-52,186,-365],[-43,187,-353],[-43,189,-330]])
  round(stone,-151,3.86,-468,1.32,44,1)
  // Warm reflected nicks in the pipes and a handful of dry marks binding
  // the awning to the fascia above the line of bottles.
  mark(pale,.38,[-130,164,-174],[-124,173.6,-174],[-119,174.9,-177],[-115,175.7,-181])
  tube(pencil,.67,[[-135,190,-185],[-132,188,-177],[-129,175,-170],[-131,169,-172],[-133,163,-173]])
  for(let k=0;k<8;k++){
    const z=-175-26*k,x=31-k*8.09,y=209-k*5.41
    mark(nib,.44,[x-2.84,y+2,z+3],[x-3.66,y+6.1,z-1],[x-5.42,y+16.6,z-6],[x-3.3,y+18,z-7])
    mark(dryBlue,.29,[x-3.9,y+6,z-.19],[x-4.7,y+10.84,z-3],[x-6.17,y+16.6,z-5.62])
  }
  tube(pencil,.87,[[39,221,-145],[24,209,-185],[14,201,-213],[-2,194,-264],[-20,181,-317],[-31,172,-349]])
  tube(blueBlack,.74,[[37,226,-145],[22,214,-185],[12,208,-213],[-4,198,-264],[-22,186,-317],[-33,179,-349]])
  for(const [x,y,z] of [[95,218,-201],[64,196,-262],[27,170,-335]]){
    tube(pencil,.26,[[x-2,y+8,z+2],[x,y,z],[x-1,y-.6,z+2],[x-3,y+2,z+2],[x-1,y+3,z+2],[x,y,z]])
  }
  for(const x of [-169,-133])round(charcoal,x,4,-476,1.31,21,2)
  for (const [m,parts] of batches){
    const geometry=batchSurfaces(parts)
    const mesh=new T.Mesh(geometry,m)
    mesh.name='Lantern alley · '+m.name
    scene.add(mesh)
  }
  batches.clear()
  const actors=addPatrons(scene)
  function update(t,dt,settings=nightTiming){
    const {body,hand,eyes}=characterTime(T.MathUtils.euclideanModulo(t,nightSeconds),settings)
    const beat=body*2*PI/nightSeconds
    for(const {m,strength,pulse,phase} of glows){
      m.opacity=strength*(1+pulse*(.67*sin(beat*5+phase)+.24*cos(beat*31+phase)))
    }
    actors(body,hand,eyes)
  }
  update(0)
  return {camera,target,scene,update,loopSeconds:nightSeconds}
}
