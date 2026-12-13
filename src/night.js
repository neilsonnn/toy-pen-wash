// The bar and the other end of the alley are built in centimetres. Everything
// opaque is batched by paint, including the bent metal, pen strokes and trim.
import * as T from 'three'
import { batchSurfaces, markStroke } from './surfaces.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { paint, ink } from './paint.js'
import { randomStream } from './paper.js'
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
    g.font='500 120px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif'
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
        g.lineWidth=stroke*.27+7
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
      p.setXYZ(i,wx,wy,lantern?Math.sqrt(max(0,(13.77-.0021*b*b)**2-wx*wx))-13.4:0)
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
  const slab=surface('#7d90a1',.28,'#49546c')
  box(voidBlue,156,44,-190,289,87,17)
  box(voidBlue,7,44,-277,11,88,134)
  box(charcoal,4,89,-277,50,4,135)
  box(slab,139,93.5,-183,322,7,52,1.1)
  box(slab,4,93.5,-277,52,7,136,.9)
  box(stone,139,94,-157.36,321,6,.65)
  box(night,139,89,-159,321,1.2,6)
  for(let i=0;i<12;i++){
    const x=-21+i*25
    const edge=-156.83+drift(.34)
    const h=96.78+drift(.45)
    mark(i%3===0?pale:whiteLine,.2+rand()*.22,[x,h,edge],[x+8,h+drift(.2),edge],[x+20,h+.15,edge],[x+25,h,edge])
    mark(pencil,.21,[x+2,90.26,edge],[x+13,90.1,edge],[x+24,90.22,edge+.14])
    if(i%2===0)box(charcoal,x,45,-185,2,83,1.5)
  }
  for(let k=0;k<28;k++){
    let x=-18+rand()*247
    mark(rand()>.6?nib:pale,.16,[x,92+rand()*4,-156.56],[x+1+rand(),94,-156.6],[x+rand()*5,93.7,-156.6])
  }
  for(const z of [-239,-283,-328])box(charcoal,1,44,z,4,87,3)
  const seat=surface('#653f43',.12,'#302638'),rim=surface('#423446')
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
    const tone=pool(sun?'#633e3c':'#161729')
    const floor=sun?.75:.24
    contact(x+1,floor,z+2,19,19,tone)
    contact(x+6,floor+.025,z+9,20,16,pool(sun?'#905342':'#1b1d30'))
    contact(x+.7,floor+.05,z,17.7,15.7,tone)
    round(chrome,x,1,z,15,2,0,10)
    round(stone,x,2.6,z,11,2,0,4.4)
    round(grey,x,y*.43,z,2.75,y*.81)
    round(chrome,x,y-11,z,4.1,12)
    const g=new T.TorusGeometry(11,.93,5,24)
    add(stone,g.rotateX(HALF),x,22,z)
    for(let i=0;i<3;i++)at(x,22,z,i*PI*2/3,0,()=>box(stone,0,0,6,1,1,10))
    round(rim,x,y-7,z,r-.5,2.2)
    round(seat,x,y-3.9,z,r,6)
    round(surface('#6a4343',.04),x,y-.8,z,r-.2,1.6,0,r-1.4)
    const bias=rand()*PI
    add(pencil,dent(new T.TorusGeometry(r-.57,.27,4,28,PI*1.77).rotateX(HALF).rotateY(bias),.15),x,y-1.05,z)
  }
  stool(43,-123)
  stool(-7,-139,77,13)
  stool(-35,-149,77,13)
  stool(-48,-197)
  stool(-48,-280)
  stool(-47,-329)
  for(let i=0;i<3;i++)stool(172+i*57,-124+drift(11))
  stool(-151,-432,66)
  for(const side of [-1,1]){
    contact(-99+side*10,.805,-425-8*side,7.1,15.5,pool('#50303b'))
    contact(-151+side*12,.787,-452,8,14,pool('#563537'))
  }
  stool(61,-228,62)
  round(chrome,48,25,-143,1.16,70,1)
  for(const x of [14,82])round(stone,x,25,-165,1.25,44,2)
  for(const [x,y] of [[-30,25],[35,22]]) {
    round(chrome,x,y,-207,1.21,48,2)
    for(const z of [-184,-229])round(stone,(x+6)*.5,y,z,1.17,Math.abs(x-6),1)
  }

  // Ink-black outer walls and wet paving with a wash of reflected colour.
  box(lapis,0,-7,-119,1110,13,1432)
  box(night,-394,161,-119,100,412,1050)
  box(night,454,161,-119,100,412,1050)
  box(voidBlue,0,154,-679,960,464,83)
  box(blueBlack,0,154,356,960,464,83)
  box(night,0,404,-119,940,24,1050)
  box(blueBlack,-209,148,-52,71,299,809)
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

  // A second, warm pool of light at the far end of the lane.
  box(charcoal,-135,104,-538,226,220,22)
  box(fire,-134,89,-521,200,179,9)
  box(rouge,-139,32,-517,226,62,6)
  box(honey,-136,42,-493,177,84,6)
  box(birch,-132,90,-480,188,8,30)
  box(rouge,-132,82,-490,184,7,4)
  for(let x=-207;x<-50;x+=21)box(oak,x,43,-489,1.8,84,2)
  box(fire,-145,.12,-466,204,.6,107)
  box(honey,-146,.35,-442,181,.38,72,.09)
  for(const x of [-152,-100]){
    for(let i=0;i<4;i++){
      const g=new T.SphereGeometry(1,15,6)
      add(i%2?oak:rouge,dent(g.scale(22+rand()*16,.09,9+rand()*4),.11),x+drift(16),.67,-428+drift(25))
    }
  }
  for (const x of [-206,-58]) {
    box(charcoal,x,101,-460,19,203,49)
    box(stone,x,101,-436,16.5,203,6)
    box(oak,x,176,-448,13,13,51)
  }
  box(petrol,-132,188,-501,176,15,25)
  box(milk,-132,175,-501,162,7,31)
  box(rouge,-132,168,-501,173,5,33)
  box(blueBlack,-133,209,-447,181,23,68)
  for(let i=0;i<3;i++){
    const x=-173+i*42
    box(rouge,x,98,-501,31,42,3)
    box(paper,x,98,-498,29,39,3)
    label(x,95,-496,25,26,(t)=>{
      t(['おでん','ラーメン','串かつ'][i],5,102,500,155,'#372535',null,6)
      t(['二百円','五百円','三百円'][i],54,286,404,133,'#70301f',null,6)
    })
  }
  for(let i=0;i<5;i++){
    const x=-188+28.1*i
    const h=39+drift(3)
    const g=new T.BoxGeometry(27.22,h,1,19,6)
    const p=g.attributes.position
    for(let k=0;k<p.count;k++){
      const xx=p.getX(k),yy=p.getY(k),w=.5-yy/h
      p.setXYZ(k,xx+w*1.3,yy+w*(.84*sin(.22*xx+i)+.56*cos(.61*xx+i)),p.getZ(k)+w*2.12*sin(.5*xx))
    }
    g.computeVertexNormals()
    add(salmon,g,x,164-h*.5,-483)
    mark(rouge,.36,[x-13,163,-482],[x-11,159,-482],[x-11,156,-481])
    mark(nib,.36,[x+9,163-h,-483],[x+5,164-h,-481],[x-7,163-h,-482],[x-13,165-h,-481])
  }
  glow(-132,115,-469,265,179,'#ff9955',.32,.013)
  glow(-135,163,-470,201,94,'#ffc467',.27)
  for (const [x,y,z,body,letters] of [[-138,118,-312,light('#fb6b4a'),'横丁'],[-64,115,-365,light('#f5aa65'),'焼鳥'],[-114,109,155,red,'銘酒']]){
    round(nib,x,y+45,z,.86,61)
    round(voidBlue,x,y+19,z,7,4)
    round(voidBlue,x,y-19,z,7,4)
    const g=new T.LatheGeometry([[0,-18],[8,-18],[12,-13],[13,-5],[13,7],[11,14],[7,18],[0,18]].map(([r,h])=>new T.Vector2(r,h)),24)
    add(body,dent(g,.28),x,y,z)
    for(const k of [-15,-11,-7,-3,1,5,9,13]){
      const r=12.88-.016*k*k
      add(x===-138?rouge:oak,new T.TorusGeometry(r,.16,4,22).rotateX(HALF),x,y+k,z)
    }
    label(x,y,z+13.4,17,28,t=>{
      for(let k=0;k<2;k++)t(letters[k],4,90+189*k,500,162,'#281828','#ffa580',6)
    },0,true)
    glow(x,y,z+6,69,83,x===-138?'#ff4427':'#ffbb56',x===-138?.52:.31,.03)
  }

  // Left-hand shop. Cool corrugated siding, sink cupboard, and bottle crates.
  box(lapis,-195,126,-210,42,285,382)
  box(petrol,-163,59,-198,31,118,154)
  box(blueBlack,-165,115,-193,39,6,143)
  box(night,-163,120,-193,38,4,144)
  for(let i=0;i<5;i++){
    const z=-138-i*29
    box(teal,-146,60,z,4,105,28.6,.86)
    box(blue,-143.42,56,z,1.85,90,23,1)
    round(charcoal,-142,67,z+8,.88,11)
    mark(dryBlue,.39,[-141.73,101,z-7],[-141.8,102,z],[-141.71,102,z+10])
  }
  for(let i=0;i<6;i++){
    const z=-140-i*24
    box(blueBlack,-166,181,z,14,86,23.31)
    box(pick([teal,stone,lapis]),-158,185,z,3,74,19,.54)
    if(i%2){
      box(charcoal,-149,164,z,33,5,29)
      for(let k=0;k<2;k++)bottle(-145,166,z+4-9*k,3.2,15+rand()*8,2*i+k)
    }
    bottle(-146,122,z,3.21+rand(),20+rand()*7,i+1)
  }
  box(surface('#223a58'),-141,119,-93,44,261,97)
  box(blueBlack,-123,146,-93,9,265,82)
  for(const z of [-289,-311,-349,-373]){
    box(lapis,-168,90,z,20,193,23.5)
    box(teal,-156,109,z,4,69,21)
    box(blueBlack,-153,112,z,3,57,16)
  }
  function crate(x,y,z,w,m,contents){
    at(x,y,z,drift(.16),drift(.025),()=>{
      const d=33,h=34
      if(contents>0)for(let a=0;a<4;a++)for(let b=0;b<2;b++)
        bottle((a-1.5)*w*.21,.7,(b-.5)*13,3.52,24+rand()*12,a+b*7+contents)
      box(m,0,8,0,w,16,d,1)
      for(const k of [-1,1]){
        for(const a of [-1,1])box(m,(w*.5-1)*k,22,(d*.5-1)*a,2.3,20,2.3)
        box(m,0,24,d*.49*k,w-3,17,1)
        box(m,w*.48*k,20,0,2,12,d-3)
        box(m,0,33,d*.48*k,w+1,4.8,2,.86)
        box(m,w*.48*k,33,0,3.5,4.8,d+1,.86)
      }
      box(charcoal,0,23,d*.5+1,w*.67,8,1.5,.72)
      box(m,0,22,d*.5+1.78,w*.57,7.31,.5)
      mark(pencil,.31,[-w*.4,30,d*.51],[0,29,d*.52],[w*.44,30,d*.54])
    })
  }
  for(const [x,z,w,m,levels] of [[-129,-173,36,grey,3],[-129,-221,32,birch,1],[-129,-272,34,rouge,2],[-127,-313,31,stone,1]]){
    for(let j=0;j<levels;j++)crate(x+drift(3),j*35.1,z+drift(2),w,j===2?charcoal:m,j===levels-1?1:0)
  }
  // Owners attach their signboards at different heights on the same aging
  // iron lattice. The tubes are offset from the wall to cast long silhouettes.
  for(let n=0;n<2;n++){
    const z=-207-n*5
    tube(n?grey:stone,2.01,[[-163,122,z],[-162,151,z],[-149,168,z+4],[-123,172,z+7],[-113,176,z+4],[-109,221,z],[-105,267,z-4]])
    round(lapis,-110,211,z,3.34,8)
  }
  for(let i=0;i<5;i++){
    const z=-128-i*47
    box(pick([lapis,petrol,blueBlack]),-129,241,z,88,19,46)
    box(stone,-129,232,z,82,3,42)
    box(charcoal,-86,243,z,10,31,45)
    round(blueBlack,-151,226,z,3,58,2)
    round(blueBlack,-86,230,z,2.8,53,2)
    if(i===2||i===3) {
      const rail=-86+(i-2)*7
      box(rouge,rail,203,z-17,3.7,78,5)
      for(let k=0;k<10;k++){
        const y=166+8.24*k
        blob(red,rail,y,z-14.3,1.41,1.41,.98)
        blob(milk,rail-.1,y+.3,z-13.5,.67,.56,.28)
      }
      glow(rail,202,z-12.5,14,90,'#ff3b27',.54,.18)
    }
  }
  function shingle(x,y,z,w,h,yaw,skew,back,face,lettering){
    at(x,y,z,yaw,skew,()=>{
      box(back,0,0,0,w+1.5,h+1.5,7,2.38)
      box(charcoal,0,0,3.52,w+.86,h+.86,1.14,1.27)
      box(face,0,0,4,w,h,1.48,.71)
      label(0,0,5.03,w*.96,h*.93,lettering)
      mark(pale,.32,[-w/2,0,4.85],[-w/2,h*.435,4.85],[-w*.472,h*.5,4.85],[0,h*.501,4.85],[w*.49,h*.477,4.85])
      mark(nib,.31,[-w/2,-h*.514,4.83],[-w*.15,-h*.511,4.81],[w*.42,-h*.515,4.91],[w*.512,-h*.4,4.91],[w*.51,h*.44,4.92])
    })
  }
  box(blueBlack,-122,195,-235,46,6,8)
  box(grey,-108,195,-235,13,17,11)
  shingle(-73,195,-235,47,33,.095,-.049,grey,stone,(t,c)=>{
    t('土橋の家',15,92,482,117,'#fff7dd','#100d13',5)
    const signs=[
      [[23,201],[127,197],[108,246],[66,315]],
      [[188,243],[211,196],[302,191],[282,248],[223,321]],
      [[376,204],[472,198],[467,299],[379,302],[376,209]]
    ]
    for(const path of signs){
      c.beginPath()
      path.forEach(([x,y])=>c.lineTo(x,y))
      c.strokeStyle='#fff6df';c.lineWidth=35;c.stroke()
      c.strokeStyle='#f6504c';c.lineWidth=24;c.stroke()
      c.strokeStyle='#f9807b';c.lineWidth=3;c.stroke()
    }
    c.beginPath();c.moveTo(146,183);c.lineTo(161,204)
    c.moveTo(178,167);c.lineTo(190,186)
    c.strokeStyle='#ff5657';c.lineWidth=17;c.stroke()
  })
  box(stone,-101,188,-330,125,5,8)
  round(charcoal,-39,170,-330,1.32,37)
  shingle(-49,159,-330,40,29,-.035,.014,blue,mint,(t,c)=>{
    c.fillStyle='#b9313a'
    c.beginPath();c.ellipse(244,135,228,113,-.02,0,PI*2);c.fill()
    t('魚の西',24,141,457,154,'#e5dcb2',null,8)
    t('のみ処  深夜堂',13,320,487,85,'#15101b',null,6)
  })
  shingle(-51,140,-343,25,13,.04,-.04,lapis,ice,t=>t('焼き鳥',12,174,494,278,'#231627',null,9))
  shingle(-155,143,-349,21,35,.05,-.03,lapis,ice,t=>{
    t('北',9,96,458,195,'#d32630',null,9)
    t('門',14,281,464,184,'#1e1a2e',null,8)
  })
  shingle(-103,211,-169,34,53,1.12,.007,stone,glass,(t,c)=>{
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
  box(charcoal,16,116,-402,145,232,25)
  box(teal,-17,121,-385,63,156,11)
  box(honey,56,105,-383,68,104,12)
  box(fire,75,103,-374,3.2,108,3)
  box(birch,55,157,-372,76,3.4,16)
  glow(54,143,-339,131,133,'#ffae6f',.27,.05)
  for(let i=0;i<5;i++){
    const x=-34+i*26
    box(blueBlack,x,178,-378,17,28,6)
    box(i<2?grey:paper,x,178,-373.8,15,27,2)
    label(x,177,-372,11.6,24,(t)=>{
      const word=['刺身','冷酒','つくね','お酒','天丼'][i]
      for(let k=0;k<word.length;k++)t(word[k],9,(k+.5)*376/word.length,494,324/word.length,'#342536',null,3)
    })
  }
  box(charcoal,148,115,-302,133,230,18)
  box(lapis,148,225,-270,132,16,143)
  at(126,132,-255,-.255,.004,()=>{
    box(stone,0,0,0,70,152,63,2.36)
    box(blueBlack,0,0,30,72,149,6,1.47)
    box(teal,0,0,33,71,146,3.21,1.3)
    box(surface('#829db9',.1),-3,24,35,62,91,3,1.56)
    box(grey,-3,-44,35,63,39,3.3,1.35)
    box(lapis,-3,13,37,61,1.34,.8)
    box(blueBlack,-3,-12,37,56,17,.9)
    box(cobalt,-3,-11,37.6,55,14,.64)
    for(let k=0;k<9;k++){
      const x=-26+k*5.95
      box(pick([milk,ice,ice,pale]),x,-11,38.6,4.17,7.7,.74,.61)
      box(pick([blue,red,honey]),x,-16.6,38.1,3.4,1.38,.68)
    }
    round(milk,-14,30,37.51,9,1.12,2,9,24)
    round(red,-14,30,38.19,6.98,1.03,2,6.98,25)
    glow(-14,30,39.3,32,29,'#ff5131',.29)
    box(stone,2,40,37.75,21,9,1,.64)
    label(2,40,38.5,18,6,t=>t('ビール',9,180,488,301,'#c3cce1',null,4))
    box(lapis,18,51,37.5,10,3.2,1.36,.37)
    box(grey,36,43,7,2.1,28,17,.97)
    for(let i=0;i<8;i++)box(charcoal,37.23,31+i*3.1,7,1.1,.7,12)
    for(const s of [-1,1]){
      for(let i=0;i<4;i++)box(charcoal,33*s,63-i*35,34,2,4,3)
    }
    for(let k=0;k<4;k++){
      let x=-23+rand()*41,y=52+drift(12)
      mark(pencil,.22,[x,y,36.9],[x+3,y+.56,37],[x+4,y+1.4,36.98])
    }
    // Gummed maintenance slips peeling from the enamel door.
    for(const [x,y,w,h,material,angle] of [[19,26,13,16,grey,.043],[8,19,8,12,ice,-.12],[-21,50,12,10,paper,.093]]){
      at(x,y,37.24,0,angle,()=>{
        box(material,0,0,0,w,h,.21,.06)
        for(let i=0;i<5;i++){
          const yy=h*(.28-i*.132)
          tube(pencil,.105,[[-w*.39,yy,.21],[w*.02,yy-.17,.22],[w*(.08+rand()*.3),yy+.06,.22]],true)
        }
        box(rouge,w*.24,-h*.37,.23,w*.16,h*.103,.09)
        mark(pale,.11,[-w*.5,h*.46,.23],[0,h*.5,.22],[w*.42,h*.5,.34])
      })
    }
    box(grey,11,-40,37,20,9,1,1)
    box(charcoal,11,-40,37.8,17,6,.74,.49)
    for(let i=0;i<11;i++){
      const x=i<7?-30+rand()*7:24+rand()*5
      const y=58-rand()*66
      mark(i%3===0?pale:stone,.13,[x,y,36.98],[x+.71,y-.55,36.87],[x+.59+rand()*1.7,y-.94,36.78])
    }
    for(const x of [-26,19])round(charcoal,x,63.52,36.97,.62,.72,2)
    mark(pencil,.18,[-33,1,37],[-33,21,37],[-33,39,37],[-33,60,37],[-30,65.97,37])
    mark(pale,.27,[-29,67,37],[-12,67.15,37],[-5,66.82,37],[26,66.89,37])
    box(blueBlack,-8,83,0,41,15,31,2.1)
    box(grey,-9,86,2,32,11,35,1.1)
    for(let i=0;i<9;i++)box(pencil,-21+3.14*i,86,20,.72,8,.71)
    tube(nib,.68,[[14,80,14],[29,82,12],[32,66,15],[32,53,24],[36,19,17],[37,-10,3],[30,-45,-30]])
    for(let i=0;i<3;i++){
      box(pick([grey,blue]),34,36-i*37,28,3.7,12,7,1)
      box(pencil,35.8,36-i*37,28,2,1.12,6)
    }
  })

  // Bent awning spine, hanging bottles in wire collars, and a fluorescent
  // under-canopy. Each metal panel and cable curves around its neighbours.
  const patina=surface('#769cb3',.04,'#496583')
  const aqua=surface('#90c9c1',.05,'#6a96ac')
  for(let i=0;i<11;i++){
    const z=-190-i*21
    const x=39-i*6.31
    const y=219-i*4.25
    at(x,y,z,.288,0,()=>{
      box(lapis,-1,11,0,11.8,21.7,24,.19)
      box(i%3?teal:petrol,-7,10,0,.43,20,20.7)
      box(blueBlack,-1,-.19,0,15.8,3.91,23.1)
      box(blueBlack,60,11,0,131,10,25)
      box(i<6?aqua:patina,58,4.6,0,109.9,5.1,24.43)
      if(i%2===1)box(aqua,76,2.22,-10,90,.91,1.31)
      mark(dryBlue,.28,[-7.4,2,-9],[-7.4,3,-6],[-7.4,9,0],[-7.4,10,7])
      if(i<8){
        const h=20+drift(4),r=3.08+.77*rand()
        round(nib,0,-4,0,.31,6)
        bottle(0,-5-h,0,r,h,i+2)
        round(stone,0,-4,0,r*.62,1.43)
        tube(charcoal,.35,[[-3,0,0],[-3,-6,.2],[-2,-7,2],[1,-7,3],[2,-6,2],[2,0,1]])
      }
    })
  }
  for(let k=0;k<4;k++) {
    let x=19+18*k
    tube(blueBlack,1.27,[[x+10,264,-139],[x+17,245,-168],[x+17,239,-189],[x+5,229,-212],[x-4,224,-242],[x-33,208,-350]])
  }
  tube(stone,1.4,[[27,237,-177],[24,229,-194],[12,220,-231],[1,208,-266],[-12,193,-323],[-28,182,-390]])
  tube(pencil,.41,[[49,219,-202],[52,203,-212],[54,201,-229],[54,206,-242],[53,199,-247],[50,192,-259],[41,189,-296],[35,178,-338],[23,172,-371]])
  for(const [x,y,z] of [[53,205,-216],[53,198,-228],[53,200,-251],[43,189,-287],[32,176,-340],[22,171,-373]]) {
    round(stone,x,y-1.4,z,.81,3)
    round(charcoal,x,y-3.1,z,1.35,.94)
    blob(milk,x,y-5.82,z,1.95,3.27,1.84)
    mark(pale,.17,[x-1.67,y-4,z+1.2],[x-1.87,y-5.89,z+1.22],[x-.11,y-8.93,z+.84])
    glow(x,y-6,z+2,52,54,'#92ffe6',.28,.022)
  }
  box(mint,61,201,-284,15,2,139)
  box(milk,61,199,-284,5,2,137)
  glow(81,207,-193,110,64,'#85ffe5',.27,.015)
  glow(37,185,-302,107,92,'#61f7d2',.34,.035)
  // Air duct and the loose cables secured around the hood.
  at(86,238,-190,-.175,0,()=>{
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
  // Rice cooker and steam pot behind the bartender.
  box(stone,69,83,-334,71,90,42)
  box(chrome,69,129,-331,80,4,52)
  round(grey,51,144,-324,17,26)
  round(chrome,51,157,-324,18,2)
  round(charcoal,51,159,-324,3.4,3)
  round(stone,79,139,-329,9,16)
  round(pale,79,148,-329,10,1.2)
  for(const x of [42,59,76]){
    box(lapis,x,113,-313,12,20,3)
    round(ice,x,119,-311,1.9,1.6,2)
    box(teal,x,80,-313,13,34,3)
  }
  box(voidBlue,202,134,-259,91,211,59)
  box(night,169,155,-221,22,171,58)
  box(voidBlue,212,156,-207,80,124,37)
  box(lapis,183,195,-135,24,27,161)
  for(let j=0;j<6;j++){
    const z=-69-23*j
    box(night,173,185,z,14,27,20)
    box(blueBlack,165,184,z,4,24,19)
    for(let n=0;n<4;n++)box(stone,162.2,179+n*3.35,z,1.52,1.33,13)
  }
  box(stone,156,165,-190,12,25,9,1)
  box(lapis,155,165,-185,8,21,5,.64)
  round(lapis,152,185,-191,3.36,22)
  tube(blueBlack,1.1,[[152,191,-191],[162,190,-183],[173,186,-172]])
  tube(voidBlue,2.5,[[128,218,-215],[151,226,-202],[161,207,-186],[161,183,-187],[158,132,-188],[162,78,-206]])
  tube(blueBlack,1.9,[[119,220,-219],[142,222,-202],[150,212,-193],[154,177,-183],[153,161,-181]])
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
    const x=226+33*i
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
    const x=187,y=169-i*19
    const z=-143+i*19
    tube(i===2?teal:lapis,1.65,[[x+4,202,z],[x,187,z],[x-5,y,z-2],[x-8,y-2,z-16],[x-10,y-1,z-31],[x-6,188,z-56]])
  }

  // Counter-top cooker and take-out window, with switchgear, notices
  // and the replacement patch which is still waiting for a coat of paint.
  at(-20,137,-378,-.06,.011,()=>{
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
    const z=-345-k*9
    tube(k===2?grey:stone,1.47,[[-161,176,z],[-158,174,z],[-150,168,z+1],[-148,118,z],[-149,91,z],[-152,61,z-6],[-152,9,z-2]])
    round(lapis,-148,147,z,2.16,3)
    round(lapis,-150,88,z,2.2,2.19)
  }
  round(nib,-137,188,-334,2.36,131,1)
  for(const x of [-147,-95]){
    tube(charcoal,.66,[[x,225,-278],[x-4,203,-318],[x-6,186,-347],[x-4,171,-395],[x,209,-421]])
  }
  // Small wear marks on long edges and the legs of the counter.
  for(let j=0;j<15;j++){
    const z=-160-j*11
    mark(j%3?dryBlue:pale,.16,[-22.16,96,z],[-22.23,96+drift(.59),z-5],[-22.25,96.25,z-10])
    mark(nib,.24,[-22.19,91,z],[-22.26,91.13,z-2],[-22.24,90.7,z-5])
  }
  for(let k=0;k<3;k++){
    const x=-128+k*18
    round(lapis,x,123,31,2.41,196)
    for(const h of [78,125,206])round(stone,x,h,31,3.11,3)
    tube(stone,.63,[[x,206,31],[x-2,206,8],[x+2,213,-28],[x+16,210,-67],[x+17,181,-104]])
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
  at(-23,90,-377,0,-.018,()=>{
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
  box(lapis,124,219,-215,18,11,16,1.7)
  box(blueBlack,120,219,-207,11,8,7,.87)
  for(let k=0;k<3;k++)round(charcoal,117+3*k,219,-202,1.11,4,2)
  tube(stone,1.32,[[-161,187,-301],[-151,187,-306],[-138,187,-312],[-138,168,-312]])
  tube(stone,1.31,[[-64,170,-365],[-64,182,-365],[-52,186,-365],[-43,187,-353],[-43,189,-330]])
  round(stone,-151,3.86,-456,1.32,44,1)
  for(const x of [-169,-133])round(charcoal,x,4,-473,1.31,34,2)
  for (const [m,parts] of batches){
    const geometry=batchSurfaces(parts)
    const mesh=new T.Mesh(geometry,m)
    mesh.name='Lantern alley · '+m.name
    scene.add(mesh)
  }
  batches.clear()
  const actors=addPatrons(scene)
  function update(t){
    for(const {m,strength,pulse,phase} of glows){
      m.opacity=strength*(1+pulse*(.67*sin(t*2.7+phase)+.24*cos(Math.floor(12*t)*4.96+phase)))
    }
    actors(t)
  }
  update(0)
  return {camera,target,scene,update}
}
