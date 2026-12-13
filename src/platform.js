import * as T from 'three'
import { batchSurfaces, markStroke } from './surfaces.js'
import { paint, ink } from './paint.js'
import { randomStream } from './paper.js'

const vec = (...xyz)=>new T.Vector3(...xyz)
const pi = Math.PI
const set = (hex, spec=.075, shadow, seed) => paint(hex,{region:'set',spec,shadow,seed})
const lamp = hex => paint(hex,{region:'light',spec:0})
const chalk = ink('#272231'), scratch = ink('#6e7079')
const blue=set('#334662'), steel=set('#6e7886',.53), edge=set('#44465b')
const dark=set('#262434'), gold=set('#bf8e48'), white=set('#c2bcb1')

// Individual glyph placement and uneven baselines keep the station lettering
// on the same scale as the rest of the pen work.
function letterSheet(width,height,draw) {
  const surface=document.createElement('canvas')
  surface.width=width; surface.height=height
  const ctx=surface.getContext('2d'), rand=randomStream(width*3+height)
  function write(message,x,y,size,hex,spacing=1,weight=700) {
    ctx.fillStyle=hex
    ctx.font=weight+' '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
    for(const ch of message){
      ctx.save()
      ctx.translate(x,y+(rand()-.5)*size*.07)
      ctx.rotate((rand()-.5)*.093)
      ctx.scale(.88+(rand()-.5)*.12,1.06+(rand()-.5)*.14)
      ctx.fillText(ch,0,0)
      ctx.restore()
      x+=size*spacing
    }
  }
  draw(write,ctx)
  const texture=new T.CanvasTexture(surface)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,alphaTest:.27})
}

function haloTexture(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const c=canvas.getContext('2d')
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for (const [k,a] of [[0,1],[.12,.77],[.22,.47],[.48,.16],[.77,.041],[1,0]]) g.addColorStop(k,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}

export function createPlatform() {
  const scene=new T.Scene()
  scene.background=new T.Color('#191722')
  // A shifted lens keeps the masonry upright. One unit here is one metre.
  const target=vec(0,1.50,-6.7)
  const camera=new T.PerspectiveCamera(2*Math.atan(408/760)*180/pi,16/9,.055,76)
  camera.position.set(0,1.50,0)
  camera.setViewOffset(1456,819,-239,-111,1456,819)
  camera.lookAt(target)
  const rand=randomStream(6923)
  const batches=new Map(), glows=[]
  const spriteMap=haloTexture()
  function glow(x,y,z,w,h,color,intensity,flat=false) {
    const opts={map:spriteMap,transparent:true,opacity:intensity,depthWrite:false,
      blending:T.AdditiveBlending,color}
    const m=flat?new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial(opts)):new T.Sprite(new T.SpriteMaterial(opts))
    if(flat) m.rotation.x=-pi/2
    m.scale.set(w,h,1)
    m.position.set(x,y,z)
    m.userData.intensity=intensity
    scene.add(m)
    glows.push(m)
    return m
  }
  function add(mat,g,x=0,y=0,z=0) {
    if(!batches.has(mat))batches.set(mat,[])
    // The ink batches retain their tube rings for live nib pressure.
    if(g.index && mat!==chalk && mat!==scratch)g=g.toNonIndexed()
    g.deleteAttribute('uv')
    batches.get(mat).push(g.translate(x,y,z))
  }
  function box(m,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const geom=new T.BoxGeometry(w,h,d)
    if(rx)geom.rotateX(rx)
    if(ry)geom.rotateY(ry)
    if(rz)geom.rotateZ(rz)
    add(m,geom,x,y,z)
  }
  function cylinder(m,x,y,z,r,h,rx=0,rz=0){
    add(m,new T.CylinderGeometry(r,r,h,12).rotateX(rx).rotateZ(rz),x,y,z)
  }
  function cable(m,r,...points) {
    const curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
    const g=new T.TubeGeometry(curve,Math.max(3,(points.length-1)*4),r,5,false)
    add(m,g)
    return g
  }
  function crack(m,r,...points) {
    markStroke(cable(m,r,...points),m,5,{seam:true})
  }
  function decal(m,x,y,z,w,h,ry=0) {
    const sign=new T.Mesh(new T.PlaneGeometry(w,h),m)
    sign.rotation.y=ry
    sign.position.set(x,y,z)
    scene.add(sign)
  }

  // A run of concrete bays with interruptions for two stairwells.
  const wall=['#8c8785','#817b7a','#797783','#86808a','#77717a'].map((c,i)=>set(c,.03,'#625f69',i+1))
  const floor=['#737883','#707582','#697380','#686e79','#656c7c'].map((c,i)=>set(c,.07,'#46505f',i+15))
  const wallBay=(start,end,x)=>{
    box(dark,x-.18,1.75,-(start+end)/2,.29,3.5,end-start)
    const count=Math.ceil((end-start)/1.15)
    const span=(end-start)/count
    for(let i=0;i<count;i++){
      const d=-start-(i+.5)*span
      box(wall[(i+1)%5],x-.04,1.66,d,.08,3.32,span-.012)
      box(set('#596b74'),x+.005,3.245,d,.04,.176,span-.007)
      box(set('#a99b81'),x+.017,.081,d,.062,.157,span-.008)
      box(wall[i%5],x+.46,3.79,d,.104,1.32,span-.012,0,0,-.766)
      box(blue,x+.93,4.20,d,.21,.17,span)
      box(chalk,x+.002,2.26,d+span*.5,.006,1.82,.007)
      // Exposed brush flicks and cracks in the concrete.
      for(let k=0;k<5;k++){
        const z=d+(rand()-.5)*span, y=.22+rand()*2.87
        const r=.02+rand()**2*.19
        crack(k%2?chalk:scratch,.0027,[x+.006,y,z],[x+.006,y+r*.55,z+.006],[x+.006,y+r,z+.014])
      }
    }
  }
  wallBay(-4,9.8,-4.3)
  wallBay(11.55,19.9,-4.3)
  wallBay(21.6,34,-4.3)
  for(const z of [-10.66,-20.75]){
    box(edge,-6.6,1.65,z,.18,3.5,2.3)
    box(wall[0],-5.5,1.65,z-.86,2.37,3.3,.11)
    box(wall[1],-4.06,1.65,z-.99,.45,3.3,.56)
    box(blue,-4.02,3.33,z-.4,1.02,.16,3.27)
    box(floor[0],-5.58,-.09,z,2.8,.18,2.06)
    box(set('#64575b'),-5.1,1.25,z-.76,1,2.46,.05)
    box(steel,-4.71,1.20,z-.705,.12,.063,.12)
    box(lamp('#abcbd1'),-5.1,3.15,z,2.26,.07,.34)
    glow(-4.48,.03,z,2.1,2.5,'#80c6ee',.49,true)
  }
  // Dark canopy, strip lighting, conduit brackets and the grating above.
  box(set('#26232e',0,'#211d29'),-.68,4.38,-14,9,.24,38)
  box(dark,-1.13,4.14,-14,.53,.16,38)
  for(let i=0;i<12;i++){
    const z=2-i*3.16
    box(set('#668480'),-1.10,4.062,z,.407,.109,3.11)
    box(lamp(i===5?'#aebcc9':'#d1d5df'),-1.1,4,z,.216,.056,3.06)
    for(const k of [-1,1])cylinder(set('#689186'),-1.1+.167*k,4.008,z,.042,3.1,pi/2)
    box(blue,-1.1,4,z+1.57,.442,.093,.06)
    for (let k=0;k<2;k++) box(edge,-3.52+k*.36,4.068,z,.046,.06,3.16)
    for (let k=0;k<11;k++) box(edge,-3.35,4.084,z+k*.287-1.56,.343,.037,.048)
    if(i>0 && i%2===0){
      box(steel,-3.35,4.024,z,.52,.064,.056)
      cable(chalk,.015,[-4.3,3.28,z],[-4.25,3.57,z+.03],[-3.55,4.1,z+.03],[-3.19,4.13,z+.03])
    }
  }
  for(const z of [-4.5,-8.85,-13.62,-16.7,-24.3]) {
    cable(edge,.024,[-3.99,3.88,z],[-3.18,3.96,z],[-1.62,3.89,z],[-1.31,4.04,z])
    for(let i=0;i<3;i++){
      let q=z-.043*i
      cable(i?chalk:edge,.015,[-3.46,4.2,q],[-4.02,3.65,q+.11],[-4.18,3.39,q+.083],[-4.271,3.29,q-.13],[-4.25,3.13,q-.37],[-4.26,3.13,q-1.72])
    }
    box(steel,-4.045,3.684,z+.025,.141,.37,.364,0,0,-.77)
    box(wall[3],-3.988,3.637,z+.025,.065,.30,.303,0,0,-.77)
    for(let i=0;i<3;i++)box(chalk,-3.936,3.624,z+.088-i*.055,.018,.129,.015,0,0,-.77)
  }
  // Floor, paving joints and chisel marks. Every tactile stud is geometry.
  box(edge,-1.85,-.11,-14,5.30,.18,38)
  for(let i=0;i<25;i++){
    const z=3-i*1.53
    for(let k=0;k<4;k++){
      const x=-3.664+k*1.257
      box(floor[(k+i*3)%5],x,-.046,z,1.249,.092,1.522)
      if(i<10){
        const xi=x+.625, offset=(rand()-.5)*.7
        crack(chalk,.004,[xi,.002,z+offset],[xi-.016,.002,z+offset+.22],[xi-.023,.002,z+offset+.292])
        box(scratch,x-.482,.002,z+.756,.19,.003,.007,0,.03)
      }
    }
    box(gold,-.654,.005,z,.428,.015,1.52)
    box(dark,-.873,.005,z,.009,.014,1.528)
    box(set('#7b889a'),.638,.006,z,.183,.021,1.528)
    for(let n=0;n<4;n++) box(dark,.559+.047*n,.016,z,.012,.004,1.528)
    if(i<13)for(let n=0;n<8;n++) for(const a of [-1,1]) {
      cylinder(set('#986932',.18),-.654+a*.114,.016,z-.667+.19*n,.022,.009)
    }
    if(i%5===2) {
      box(edge,-1.422,.004,z,.513,.008,.304)
      box(set('#93846f'),-1.422,.01,z,.45,.005,.24)
      for(let k=0;k<6;k++)box(dark,-1.61+k*.073,.016,z,.033,.005,.156)
    }
  }
  // Below the sill. The last bays give way to an unlit tunnel.
  box(dark,2,-.61,-14,4.1,.31,39)
  for(const x of [1.04,2.38]) {
    box(edge,x,-.27,-14,.135,.177,39)
    box(set('#546084',.25),x,-.166,-14,.106,.065,39)
    box(ink('#85829d'),x-.026,-.131,-14,.011,.008,39)
  }
  for(let j=0;j<48;j++){
    box(set('#333144'),1.70,-.397,3-j*.58,1.97,.12,.25)
    for(const x of [.9,2.24])box(dark,x,-.304,3-j*.58,.129,.06,.106)
  }
  for(let j=0;j<14;j++) {
    const z=1.2-1.12*j
    box(set(j%3?'#2e4974':'#365587',.085,'#1f2d4e',j),2.83,1.62,z,.208,3.35,1.103)
    box(set('#1b2338'),2.89,1.57,z,.24,5,1.12)
    box(blue,2.71,2.902,z,.095,.11,1.118)
    for (let k=0;k<4;k++){
      const h=.22+rand()*2.52
      const zp=z+(rand()-.5)*1.1
      box(k%2?scratch:chalk,2.714,h,zp,.004,.14*rand(),.006,(rand()-.5)*.55)
    }
  }
  for(const x of [1.21,2.294]){
    box(dark,x,3.885,-13,.182,.63,38)
    box(set('#b39f74'),x-.06,3.567,-13,.033,.052,38)
    for(let i=0;i<9;i++)box(edge,x,3.55,-i*2.71,.235,.054,.074)
  }
  // Porcelain poster frames attached to the left wall.
  function poster(d,w,h,y,title,sub,footer,n) {
    const x=-4.22
    box(steel,x-.027,y,-d,.057,h+.095,w+.092)
    box(white,x+.011,y,-d,.028,h+.041,w+.042)
    box(set('#aca493',.025,'#938873'),x+.029,y,-d,.013,h,w)
    for(const k of [-1,1]){
      box(chalk,x+.043,y,-d+k*w*.50,.009,h+.042,.012)
      box(chalk,x+.042,y+k*h*.50,-d,.009,.012,w)
    }
    box(set('#3c6459'),x+.04,y+h*.445,-d,.011,h*.077,w*.984)
    box(set('#355d59'),x+.04,y-h*.174,-d,.011,h*.088,w*.982)
    const text=letterSheet(380,700,(write)=>{
      write(title,19,341,Math.min(151,366/title.length),'#241f29',.966,800)
      write(sub,45,411,42,'#39313e',1.1)
      write(n+'  西口',12,489,39,'#d5dace',1.05)
      write(footer,68,583,47,'#282530',1.08)
      write('広告案内',117,639,28,'#3d3941')
    })
    decal(text,x+.054,y,-d,w,h,pi/2)
    for(let j=0;j<9;j++){
      const u=-d+rand()*w
      box(chalk,x+.045,y-h*.5-.04,u,.009,.103*rand(),.005,rand()*.2)
    }
  }
  poster(4.38,.85,1.86,2.03,'デイタ','きらめき','渋　谷','2')
  poster(5.87,1.055,1.79,1.98,'高山写真房','ライト工房','新　宿','3')
  poster(15.36,2.12,1.29,1.87,'夕暮れの海','江の島へ','急　行','1')
  box(set('#242e43'),2.658,1.633,-6.076,.094,1.037,1.994)
  box(set('#a8bccc'),2.598,1.633,-6.076,.033,.978,1.935)
  decal(letterSheet(680,320,(write,c)=>{
    write('大みろ',21,251,227,'#292633',.962,900)
    write('大みろ',26,244,224,'#a69963',.972,600)
    c.fillStyle='#973e39';c.fillRect(16,28,43,18)
  }),2.568,1.64,-6.076,1.865,.902,-pi/2)
  // Old metal utility boxes, protective railing and extinguisher.
  for (const z of [-3.73,-5.07,-7.94,-12.64]){
    const y=z<-7?1.87:2.31
    box(set('#8b7765'),-4.18,y,z,.161,.57,.445)
    box(set('#998872'),-4.084,y,z,.044,.502,.382)
    box(chalk,-4.057,y+.126,z,.023,.054,.165)
    cylinder(edge,-4.041,y-.056,z-.124,.027,.034,0,pi/2)
    cable(edge,.019,[-4.17,y,z],[-4.204,2.78,z],[-4.236,3.08,z-.093],[-4.248,3.13,z-.34])
  }
  for(const z of [-7.28,-8.31]){
    cylinder(edge,-3.84,.623,z,.032,1.26)
    box(edge,-3.83,.018,z,.46,.035,.052)
  }
  for(const h of [.92,1.23])cylinder(steel,-3.84,h,-7.796,.028,1.059,pi/2)
  const red=set('#9f3933',.34)
  box(red,-3.943,.045,-7.87,.36,.074,.498)
  cylinder(red,-3.95,.331,-7.87,.128,.478)
  cylinder(white,-3.95,.329,-7.87,.133,.228)
  cylinder(chalk,-3.95,.611,-7.87,.06,.105)
  box(dark,-3.95,.687,-7.836,.056,.062,.244)
  box(gold,-3.95,.703,-7.9,.066,.088,.05)
  cable(chalk,.018,[-3.90,.625,-7.87],[-3.87,.614,-7.72],[-3.85,.433,-7.68],[-3.84,.184,-7.687])
  box(blue,-3.81,.33,-7.87,.012,.114,.096)
  // Destination display with independent pixel rows, hood and mounting irons.
  const signX=-1.91,signZ=-6.31
  for(const x of [signX-.524,signX+.524]){
    box(edge,x,3.723,signZ,.054,.64,.092)
    box(steel,x,3.977,signZ,.18,.066,.16)
  }
  box(blue,signX,3.068,signZ,1.82,.609,.238)
  box(set('#507284'),signX,3.068,signZ+.104,1.762,.566,.088)
  box(dark,signX,3.068,signZ+.159,1.70,.472,.029)
  box(steel,signX,3.419,signZ,1.887,.061,.287)
  const departure=letterSheet(1160,300,(write,c)=>{
    write('シティライン　渋谷方面',10,128,103,'#f23a49',.98)
    write('２３時５８分　各駅停車',2,272,102,'#de303d',.98)
    c.globalCompositeOperation='destination-out'
    c.fillStyle='rgba(0,0,0,.6)'
    for(let y=0;y<300;y+=9)c.fillRect(0,y,1160,2)
  })
  decal(departure,signX,3.066,signZ+.182,1.652,.431)
  glow(signX,3.049,signZ+.20,2.18,1.034,'#d92939',.18)
  for(const z of [-9.56,-17.48,-25.31]){
    cylinder(edge,-1.07,3.126,z,.037,.36)
    cylinder(steel,-1.07,2.942,z,.138,.078)
    cylinder(lamp('#b6b7b3'),-1.07,2.897,z,.091,.03)
  }
  // Signal lamps and their reflected light on the polished granite.
  box(set('#1d1926'),0,1.5,-35.55,19,11,1)
  for(const x of [.02,3.25]){
    cylinder(dark,x,1.38,-24.97,.47,.24,pi/2)
    cylinder(lamp('#f42c4c'),x,1.38,-24.813,.134,.094,pi/2)
    cylinder(lamp('#ffe6bb'),x,1.38,-24.729,.052,.096,pi/2)
    glow(x,1.38,-24.6,2.42,2.42,'#ff2441',.92)
    glow(x,1.38,-24.54,1.19,1.19,'#ff1732',.91)
  }
  glow(.037,.037,-23,2.05,9.28,'#fc2241',.71,true)
  box(lamp('#eb4048'),-3.38,1.28,-25.53,.201,.534,.13)
  glow(-3.36,1.262,-25.33,1.65,2,'#f43c49',.89)
  glow(-1.12,3.927,-7.5,.66,1.32,'#c8f6e4',.13)
  // Static architecture is batched by pigment, leaving moving light free.
  for(const [m,geos] of batches){
    const mesh=new T.Mesh(batchSurfaces(geos),m)
    mesh.name='Platform · '+m.name
    scene.add(mesh)
  }
  batches.clear()
  function update(t){
    const relay=Math.sin(t*1.9)*.078+Math.sin(t*3.12)*.029
    for(const [i,m] of glows.entries()){
      const flicker=i<3?.07*Math.sin(t*.344+i)+.033*Math.sin(Math.floor(t*12)*3.68):relay
      m.material.opacity=m.userData.intensity*(1+flicker)
    }
  }
  return {scene,camera,target,update}
}
