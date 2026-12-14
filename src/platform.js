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
const dark=set('#23212c',.02,'#181722'), gold=set('#926539',.02,'#755138'), white=set('#c2bcb1')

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
  // Break the type block into uneven strokes. Slight crosswise dragging
  // gives the smaller lettering a similar edge to the painted headlines.
  const sheet=ctx.getImageData(0,0,width,height), pixels=sheet.data.slice()
  const drag=width>750?2.8:1.35
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const a=Math.round(i+drag*(.61*Math.sin(j*.17+i*.085)+.79*Math.cos(j*.051-i*.11)+.28*rand()))
    const b=Math.round(j+drag*(.66*Math.sin(i*.111+j*.08)+.66*Math.cos(i*.059)+.19*rand()))
    if(a<0||b<0||a>=width||b>=height)continue
    const src=(b*width+a)*4,dst=(j*width+i)*4
    for(let k=0;k<4;k++)sheet.data[dst+k]=pixels[src+k]
  }
  ctx.putImageData(sheet,0,0)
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
    if(g.index && !mat.userData.pigment[15])g=g.toNonIndexed()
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
    const g=cable(m,r,...points), p=g.attributes.position, n=g.attributes.normal
    // Taper the start and lift the pen off at the end of each line.
    for(let i=0;i<p.count;i++){
      const t=Math.floor(i/6)/(p.count/6-1)
      const dr=r*(.15*Math.sin(11*t+points[0][2])-.77*Math.pow(2*t-1,6))
      p.setXYZ(i,p.getX(i)+dr*n.getX(i),p.getY(i)+dr*n.getY(i),p.getZ(i)+dr*n.getZ(i))
    }
    markStroke(g,m,5,{seam:true})
  }
  function decal(m,x,y,z,w,h,ry=0) {
    const sign=new T.Mesh(new T.PlaneGeometry(w,h),m)
    sign.rotation.y=ry
    sign.position.set(x,y,z)
    scene.add(sign)
  }

  // A run of concrete bays with interruptions for two stairwells.
  const wall=['#857d7b','#797377','#75737c','#847f83','#787379'].map((c,i)=>set(c,.03,'#625f69',i+1))
  const floor=['#50535b','#4e545d','#53545b','#54595e','#54545f'].map((c,i)=>set(c,.045,'#363847',i+15))
  const wallBay=(start,end,x)=>{
    box(dark,x-.18,1.75,-(start+end)/2,.29,3.5,end-start)
    const count=Math.ceil((end-start)/1.15)
    const span=(end-start)/count
    for(let i=0;i<count;i++){
      const d=-start-(i+.5)*span
      const base=start<0?-.153:0
      box(wall[(i+1)%5],x-.04,1.66+base/2,d,.08,3.32-base,span-.012)
      box(set('#4b616a'),x+.005,3.245,d,.04,.16,span-.007)
      for(const y of [3.158,3.333])box(chalk,x+.027,y,d,.009,.008,span)
      // Recessed base with a chipped ochre bevel and a narrow shadow line.
      box(set('#a5967e'),x+.017,base+.073,d,.062,.143,span-.008)
      box(set('#98836f'),x+.031,base+.146,d,.027,.032,span-.009,0,0,-.785)
      for(const y of [.009,.154])crack(chalk,.005,[x+.052,base+y,d+span*.5],[x+.052,base+y+.003,d],[x+.05,base+y,d-span*.502])
      crack(chalk,.005,[x+.007,base+.131,d+span*.49],[x+.003,1.35,d+span*.506],[x+.01,3.17,d+span*.49])
      box(chalk,x+.49,3.74,d+span*.496,.014,1.26,.009,0,0,-.766)
      for(const y of [base+.017,3.165]){
        const spot=d+span*(rand()-.5)
        for(let k=0;k<6;k++){
          const z=spot+.023*k+.008*rand(), f=.012+rand()**2*.135
          const a=y<1?x+.054:x+.032
          crack(chalk,.0027,[a,y-.013,z],[a,y+.42*f,z+.003],[a,y+f,z+.018*rand()])
        }
      }
      box(wall[i%5],x+.46,3.79,d,.104,1.32,span-.012,0,0,-.766)
      box(dark,x+.93,4.20,d,.21,.17,span)

      // Exposed brush flicks and cracks in the concrete.
      for(let k=0;k<9;k++){
        const z=d+(rand()-.5)*span, y=.22+rand()*2.87
        const r=.014+rand()**3*.112
        crack(k%3?chalk:scratch,.0042,[x+.006,y,z],[x+.006,y+r*.55,z+.006],[x+.006,y+r,z+.014])
      }
    }
  }
  wallBay(-3.52,9.8,-4.3)
  const scuff=randomStream(859)
  for(const [d,y] of [[3.48,1.268],[3.755,3.157],[4.487,3.164],[5.152,2.722],[5.721,3.159],[6.403,1.437],[7.662,.056],[8.341,1.313],[8.965,2.719]]){
    const x=y>3?-4.267:y<.16?-4.246:-4.289
    for(let j=0;j<14;j++){
      const q=-d-.024*j+scuff()*.012, span=.011+scuff()**2*.071
      const h=y+.014*scuff(), tilt=(scuff()-.35)*.029
      crack(chalk,.0028,[x,h-span*.43,q],[x,h+span*.171,q+.003],[x,h+span,q+tilt])
    }
  }
  wallBay(11.55,19.9,-4.3)
  wallBay(21.6,34,-4.3)
  for(const z of [-10.66,-20.75]){
    box(edge,-6.6,1.65,z,.18,3.5,2.3)
    box(set('#685d63'),-5.5,1.65,z-.86,2.37,3.3,.11)
    box(wall[1],-4.06,1.65,z-.99,.45,3.3,.56)
    box(set('#3a4a51'),-4.193,2.826,z-.612,1.18,.213,2.81)
    box(dark,-4.055,2.718,z-.997,.475,.046,.551)
    box(set('#50464b'),-4.071,.071,z-.989,.502,.14,.61)
    box(set('#372e38'),-5.37,.092,z-.681,1.989,.185,.061)
    for (const x of [-4.257,-3.855]) for(const dz of [-1.275,-.704]) {
      crack(chalk,.012,[x,.078,z+dz],[x+.014,1.37,z+dz],[x,3.08,z+dz])
    }
    box(set('#3b3440'),-4.01,2.88,z-1.288,.225,.112,.036)
    for(const x of [-4.058,-3.969])cylinder(lamp(z< -15?'#63c2c3':'#e38f4d'),x,2.889,z-1.26,.036,.094,pi/2)
    if(z< -15)glow(-3.48,.065,z+1.626,3.39,5.7,'#7fbfdd',.86,true)
    box(floor[0],-5.58,-.09,z,2.8,.18,2.06)
    box(set('#64575b'),-5.1,1.25,z-.76,1,2.46,.05)
    box(steel,-4.71,1.20,z-.705,.12,.063,.12)
    box(lamp('#abcbd1'),-5.01,3.107,z-.23,1.731,.084,.28)
    glow(-4.48,.03,z,2.1,2.5,'#80c6ee',z< -15?.71:.12,true)
  }
  // Dark canopy, strip lighting, conduit brackets and the grating above.
  box(set('#26232e',0,'#211d29'),-.68,4.38,-22,9,.24,54)
  box(dark,-1.01,4.14,-23,.48,.16,54)
  for(let i=0;i<16;i++){
    const z=.01-i*3.16
    box(set('#53846d'),-1.00,4.062,z,.412,.11,3.16)
    cylinder(lamp(i===5?'#aebcc9':'#c2bfcd'),-1.004,4.043,z,.117,3.04,pi/2)
    for(const s of [-1,1]){
      add(lamp('#c2bfcd'),new T.SphereGeometry(.111,12,8).scale(1,1,.55),-1.004,4.045,z+1.514*s)
    }
    for(const k of [-1,1])cylinder(set('#65a788'),-1.0+.167*k,4.008,z,.042,3.1,pi/2)
    box(set('#618c73'),-1.00,4.04,z+1.57,.442,.093,.064)
    for(const side of [-1,1]){
      box(set('#4d785d'),-1+side*.209,4.004,z+1.54,.126,.043,.04)
      box(set('#476c5b'),-1+side*.162,3.975,z+1.545,.071,.025,.099)
    }
    if(i<2||i>10)continue
    for (let k=0;k<2;k++) box(set('#39353d'),-3.52+k*.36,4.068,z,.046,.06,3.16)
    for (let k=0;k<11;k++) box(set('#48444e'),-3.35,4.084,z+k*.287-1.56,.343,.037,.048)
    if(i>0 && i%2===0){
      box(set('#605860'),-3.538,4.024,z,.936,.064,.07)
      box(steel,-3.957,3.958,z,.051,.18,.062,0,0,-.414)
      for(const x of [-3.914,-3.243]){
        box(steel,x,4.136,z,.02,.267,.034)
        cylinder(dark,x,4.029,z+.039,.021,.023,pi/2)
      }
      cable(chalk,.015,[-4.3,3.28,z],[-4.25,3.57,z+.03],[-3.55,4.1,z+.03],[-3.19,4.13,z+.03])
    }
  }
  // The lead-in rises back into the ceiling at the near end of the tray.
  for(const x of [-3.52,-3.16]){
    box(edge,x,4.163,-4.72,.053,.231,.049)
    box(dark,x,4.231,-4.72,.116,.051,.143)
    cylinder(steel,x,4.082,-4.684,.012,.037,pi/2)
  }
  box(set('#45404a'),-3.338,4.049,-4.729,.432,.072,.043)
  // The conduit follows the wall chamfer and dips between saddles.
  for(const z of [-3.615,-6.39,-8.29,-13.62,-16.7,-24.3]) {
    const junction=z!==-6.39
    const x=-3.949,y=3.652
    if(junction){
      box(edge,x,y,z,.179,.372,.406,0,0,-.77)
      box(wall[3],x+.08,y-.079,z,.061,.364,.398,0,0,-.77)
      box(chalk,x+.107,y-.108,z+.114,.014,.373,.013,0,0,-.77)
      for(const a of [-1,1])for(const b of [-1,1]){
        cylinder(chalk,x+.108+a*.10,y-.108+a*.10,z+b*.164,.011,.029,0,.785)
      }
      for(let k=-1;k<=1;k++){
        cable(k?chalk:edge,.011,[x-.051,y-.166,z+.066*k],[-4.067,3.36,z-.078+.061*k],
          [-4.039,3.327,z-.311+.038*k],[-3.917,3.46,z-.45+.04*k],
          [-3.659,3.87,z-.521+.033*k],[-3.376,4.149,z-.462+.031*k])
        cable(k?chalk:edge,.011,[x+.137,y+.101,z+.039*k],[-3.719,3.971,z+.055*k],
          [-3.511,4.091,z-.01+.048*k],[-3.294,4.241,z-.246+.042*k])
      }
      cylinder(edge,-3.727,3.934,z,.024,.243,pi/2)
      for(const k of [-1,0,1]){
        cable(k?edge:chalk,.013,[-3.969,3.601,z],[-3.754,3.688,z-.265],[-3.45,4.003,z-.284],
          [-2.923,3.947+k*.017,z-.352],[-2.407,4.013+k*.017,z-.398],
          [-1.987,3.904+k*.017,z-.436],[-1.379,3.879+k*.017,z-.481],[-1.202,3.977,z-.54])
      }
      for(const [a,b,c] of [[-3.45,4.003,.284],[-2.407,4.013,.398],[-1.379,3.879,.481]]){
        box(set('#514d55'),a,b,z-c,.025,.103,.053)
        for(const j of [-1,1])box(chalk,a+j*.018,b,z-c+.023,.008,.114,.016)
      }
    }else{
      for(let k=0;k<3;k++) {
        const q=z-.043*k
        cable(k?chalk:edge,.015,[-3.46,4.2,q],[-4.02,3.65,q+.11],[-4.18,3.39,q+.083],[-4.271,3.29,q-.13],
          [-4.25,3.13,q-.37],[-4.26,3.13,q-1.72],[-4.28,3.09,q-1.955])
      }
    }
  }
  // Tiled concourse. Pen strokes on each separate slab retain their
  // slight change in direction at a join, even far down the perspective.
  box(edge,-1.86,-.24,-14,5.23,.12,38)
  // The first bay falls gently to a drain along the left wall.
  const grade=x=>Math.max(0,-2.47-x)*.083
  const joints=[-4.32,-2.47,-.911,-.09,.412,.732]
  for(let i=0;i<29;i++){
    const z=2.24-i*1.516
    for(let k=0;k<joints.length-1;k++){
      const a=joints[k],b=joints[k+1]
      const rise=k===0&&z> -10?.153:0
      box(floor[(k+i*3)%5],(a+b)/2,-.046-rise*.5,z,Math.hypot(b-a-.006,rise),.092,1.513,0,0,Math.atan2(rise,b-a))
      if(i>12)continue
      const span=.751,x=(a+b)/2
      crack(chalk,.0057,[b,.003,z-span],[b+.01*rand(),.003,z],[b,.003,z+span-.1*rand()])
      crack(chalk,.0066,[a+.06*rand(),.003-rise,z+span],[x,.003-rise*.5,z+span+.056*rand()],[b-.071*rand(),.003,z+span])
      if(rand()<.53)crack(chalk,.0048,[b-.025,.004,z+span-.126],[b-.02,.004,z+span+.02],[b+.014,.004,z+span+.09])
    }
    box(gold,-.711,.005,z,.415,.015,1.514)
    for(const x of [-.928,-.498])box(chalk,x,.016,z,.009,.005,1.516)
    for(let j=0;j<3;j++){
      const depth=z+.748-j*.505
      if(j===0||j===2)crack(chalk,.0049,[-.914,.015,depth],[-.67,.015,depth+.011*rand()],[-.506,.015,depth])
      if(i<14)for(let a=-1;a<=1;a++){
        cylinder(chalk,-.705+a*.123,.015,depth-.236,.012,.005)
        cylinder(set('#8e6c45',.04),-.705+a*.123,.018,depth-.236,.006,.003)
      }
    }
    box(floor[1],.555,.006,z,.301,.021,1.514)
    for(let n=0;n<6;n++){
      const x=.421+.053*n
      crack(chalk,.0065,[x,.02,z-.757],[x+.007*rand(),.02,z],[x,.02,z+.753])
    }
    if(i>=10&&i%4===2){
      box(edge,-1.28,.004,z,.546,.008,.304)
      box(set('#93846f'),-1.28,.01,z,.45,.005,.24)
      for(let k=0;k<6;k++)box(dark,-1.47+k*.073,.016,z,.033,.005,.156)
    }
  }
  // Below the sill. The last bays give way to an unlit tunnel.
  const soot=set('#1d1b23',.01,'#1b1920'), underside=set('#23212c',0,'#1a1922')
  box(soot,2,-.61,-18,4.1,.31,47)
  box(soot,.626,-.338,-18,.257,.616,46)
  box(soot,4.01,1.716,-23.24,.27,4.788,29.893)
  // Recessed rails. Each web, flange, plate and dog spike catches a
  // different fraction of blue skylight at the mouth of the tunnel.
  for(const x of [1.12,1.814]) {
    for(const [z,len,lit] of [[-.706,11.372,2],[-7.926,3.068,1],[-24.73,30.54,0]]){
      box(lit===2?blue:soot,x,-.302,z,.176,.057,len)
      box(lit===2?edge:soot,x,-.227,z,.064,.131,len)
      box(lit===2?set('#34415b',.24):lit?set('#262739'):soot,x,-.166,z,.083,.065,len)
      if(lit===2){
        box(ink('#596987'),x-.026,-.131,z,.008,.006,len)
        crack(chalk,.006,[x+.034,-.131,-7.024],[x+.029,-.131,-5.529],[x+.036,-.131,-4.015])
      }
    }
    for(const z of x<1.4?[-4.385,-5.103]:[-5.919]){
      crack(ink('#75a4c6'),.011,[x-.04,-.137,z-.38],[x-.038,-.133,z],[x-.041,-.136,z+.19])
    }
  }
  for(let j=0;j<57;j++){
    const z=3-j*.58, lit=z> -7.63
    box(lit?set('#283046'):soot,1.70,-.397,z,1.97,.12,.25)
    if(!lit)continue
    for(const x of [1.12,1.814]){
      box(edge,x,-.335,z,.286,.022,.112)
      for(const dx of [-.108,.108]){
        box(chalk,x+dx,-.313,z,.061,.033,.083)
        cylinder(steel,x+dx,-.294,z,.017,.012)
      }
    }
    crack(chalk,.008,[.861,-.335,z+.13],[1.311,-.336,z+.13],[2.29,-.335,z+.124])
  }
  // Door jambs, the receding safety gate and switchback access lane.
  box(soot,-2.077,2.694,-35,4.86,2.142,.215)
  box(set('#51494e'),-2.237,.68,-38,.054,1.36,.078)
  for(const x of [-4.03,-3.108,-2.04,-.926]){
    box(steel,x,.69,-37,.037,1.38,.049)
    box(dark,x,.039,-37,.165,.056,.181)
  }
  for(const h of [.368,1.378])box(set('#b8b9ca'),-2.474,h,-37,3.232,.056,.062)
  for(const z of [-29.2,-32,-34.19]) {
    box(soot,-4.102,1.41,z,.367,2.85,.317)
    box(blue,-3.884,1.769,z,.076,.456,.032)
    box(steel,-3.868,1.987,z,.038,.061,.118)
  }
  box(blue,-1.412,2.894,-34.82,1.36,.314,.187)
  for(const x of [-1.763,-1.255])box(lamp('#72a187'),x,2.894,-34.713,.429,.144,.03)
  for(const z of [-10.12,-12.334,-14.55,-16.76,-19]){
    box(soot,3.64,1.622,z,.9,4.04,.488)
    box(underside,3.312,2.803,z,.509,1.18,.55,0,0,-.525)
  }
  box(blue,3.043,1.353,-12.331,.118,.627,.393)
  box(lamp('#54799b'),2.973,1.347,-12.331,.024,.514,.323)
  for(let j=0;j<11;j++) {
    const z=1.2-1.12*j
    box(set(j>=8?'#30303c':j%3?'#294777':'#33578a',.04,j>=8?'#23232c':'#1b2e4b',j),2.83,1.62,z,.208,3.35,1.103)
    box(set('#1b2338'),2.89,1.57,z,.24,5,1.12)
    box(blue,2.71,2.902,z,.095,.11,1.118)
    box(chalk,2.719,1.47,z-.553,.01,2.89,.012)
    const sill=j>=8?underside:blue
    box(sill,2.54,-.147,z,.4,.212,1.116)
    crack(chalk,.006,[2.712,-.029,z-.548],[2.531,-.029,z-.537],[2.298,-.03,z-.553])
    crack(chalk,.008,[2.721,.043,z-.607],[2.725,1.479,z-.551],[2.724,2.997,z-.541])
    for(let k=0;k<5;k++){
      const v=rand()**2*.083
      crack(chalk,.004,[2.644-v,-.039,z-.528+k*.046],[2.693,-.038,z-.524+k*.049],[2.714,v-.023,z-.491+k*.051])
    }
    box(chalk,2.338,-.064,z,.009,.011,1.124)
    for(let k=0;k<20;k++)box(chalk,2.334,-.134,z+.055*k-.552,.009,.193,.009,0,0,rand()*.05)
    for (let k=0;k<4;k++){
      const h=.22+rand()*2.52
      const zp=z+(rand()-.5)*1.1
      box(k%2?scratch:chalk,2.714,h,zp,.004,.14*rand(),.006,(rand()-.5)*.55)
    }
  }
  for(const x of [2.11,2.294]){
    box(dark,x,3.885,-13,.182,.63,38)
    box(set(x<2.2?'#4d4949':'#b39f74'),x-.06,3.567,-13,.033,.052,38)
    for(let i=0;i<6;i++){
      const z=-3-i*4.031
      box(set('#514545'),x,3.55,z,.246,.033,.048)
      if(x>2.2){
        box(edge,2.505,3.55,z,.584,.037,.051)
        box(edge,2.743,3.441,z,.061,.24,.067)
        cable(set('#7b805e'),.008,[x,3.566,z],[x-.083,3.515,z-.179],[x-.136,3.579,z-.231],[x-.177,3.678,z-.222])
      }
    }
  }
  // Porcelain poster frames attached to the left wall.
  function poster(d,w,h,y,title,sub,footer,n) {
    const x=-4.251
    box(edge,x-.013,y,-d,.044,h+.083,w+.062)
    box(white,x+.012,y,-d,.028,h+.061,w+.044)
    box(set('#8c8172',.025,'#766c64'),x+.029,y,-d,.013,h,w)
    for(const k of [-1,1]){
      box(chalk,x+.043,y,-d+k*w*.50,.009,h+.042,.012)
      box(chalk,x+.042,y+k*h*.50,-d,.009,.012,w)
      const z=-d+k*(w*.50+.026)
      crack(chalk,.004,[x+.047,y-h*.534,z],[x+.049,y-h*.139,z+.006],[x+.046,y+h*.53,z])
      crack(chalk,.0042,[x+.043,y+k*(h*.5+.025),-d-.537*w],[x+.046,y+k*(h*.5+.033),-d],[x+.042,y+k*(h*.5+.026),-d+.53*w])
      for(const v of [-.41,.368])cylinder(chalk,x+.042,y+v*h,z,.008,.021,0,pi/2)
    }
    box(set('#3c6459'),x+.04,y+h*.445,-d,.011,h*.077,w*.984)
    box(lamp(n==='2'?'#42634a':'#35453d'),x+.04,y-h*.185,-d,.011,h*.084,w*.982)
    const text=letterSheet(380,700,(write,ctx)=>{
      if(n==='2'){
        // Three hand-cut katakana silhouettes. Keep the dry gaps at the
        // joins between strokes and the different angles on the two ticks.
        ctx.fillStyle='#29242e'
        ctx.fill(new Path2D(`M73 148 L119 142 L129 158 L123 170 L73 174Z
          M133 137 L143 136 L153 167 L144 171Z M148 130 L159 128 L171 158 L163 160Z
          M63 197 L148 190 L155 211 L128 213 L127 308 L117 326 L88 329 L103 307 L102 251 L78 282 L61 267 L97 216 L63 220Z
          M168 256 Q214 211 224 126 L246 132 Q237 191 225 210 L227 324 L204 327 L202 235 L177 267Z
          M261 191 Q282 164 291 117 L310 127 L306 145 L347 142 L350 156 L368 161 L359 187 L349 186 Q339 259 284 328 L271 312 L317 240 L294 212 L306 194 L329 214 L335 166 L301 170 L279 203Z`))
      }else{
        ctx.save()
        ctx.translate(0,n==='3'?277:309)
        ctx.transform(1,-.042,-.057,n==='3'?2.17:2.03,0,0)
        write(title,15,0,Math.min(144,358/title.length),'#2b2731',.96,500)
        ctx.restore()
      }
      write(sub,n==='2'?85:22,n==='3'?374:402,n==='2'?40:47,'#39313e',1.07,500)
      write(n,9,495,48,'#d5dace',.877)
      write('駅',47,491,27,'#292830',.86,500)
      write(footer,119,576,43,'#282530',1.04,500)
      write('テンノーシ',112,624,28,'#3d3941',.91,500)
      if(n==='3'){
        ctx.fillStyle='#2f588a';ctx.fillRect(292,523,56,95)
        write('L',302,597,58,'#90abc1')
        write('駅前店',16,531,31,'#2d2935')
      }
    })
    decal(text,x+.054,y,-d,w,h,pi/2)
    for(let j=0;j<9;j++){
      const u=-d+(rand()-.5)*w
      box(chalk,x+.045,y-h*.5-.04,u,.009,.103*rand(),.005,rand()*.2)
    }
  }
  poster(4.36,.81,1.8,2.01,'デイタ','きらめき','渋　谷','2')
  poster(5.87,1.027,1.69,2.035,'高山写真房','ライト工房','新　宿','3')
  poster(15.36,2.12,1.29,1.87,'夕暮れの海','江の島へ','急　行','1')
  box(set('#242e43'),2.658,1.673,-6.118,.094,1.007,1.966)
  box(set('#a8bccc'),2.598,1.673,-6.118,.033,.958,1.916)
  decal(letterSheet(680,320,(write,c)=>{
    const letters=new Path2D(`M26 103 L88 92 L82 38 L117 34 L123 92 L204 83 L202 121 L138 125 L213 256 L187 276 L113 164 Q101 246 45 282 L20 255 Q73 216 84 129 L25 135Z
      M249 55 L305 54 L314 27 L352 32 L345 63 L413 68 L407 101 L338 94 L322 134 Q357 121 379 149 L395 106 L426 121 L411 170 L448 196 L434 223 L405 203 Q395 283 334 284 L325 256 Q361 249 370 183 Q332 135 298 184 L276 244 L238 226 L275 101 L244 105Z
      M478 52 L630 22 L646 65 L565 143 Q639 116 647 194 Q647 304 527 290 L549 253 Q603 253 609 210 Q608 152 530 189 L488 211 L473 178 L590 68 L482 89Z`)
    c.translate(22,19);c.scale(.96,.974)
    c.lineWidth=13;c.strokeStyle='#252735';c.stroke(letters)
    c.fillStyle='#83794d';c.fill(letters)
    c.fillStyle='#973e39';c.fillRect(16,28,43,12)
  }),2.568,1.68,-6.118,1.905,.902,-pi/2)
  // Old metal utility boxes, protective railing and extinguisher.
  for(const [z,y,w,h] of [[-3.75,2.24,.11,.32],[-5.06,2.29,.31,.78],[-7.89,1.93,.35,.57],[-12.63,1.86,.45,.64]]){
    box(set('#786a60'),-4.254,y,z,.094,h,w)
    box(set('#887762'),-4.197,y,z,.023,h-.038,w-.023)
    for(const side of [-1,1]){
      box(chalk,-4.178,y,z+w*.5*side,.008,h,.009)
      box(chalk,-4.178,y+h*.5*side,z,.008,.008,w)
    }
    if(z===-5.06)continue
    box(chalk,-4.176,y+h*.27,z,.016,.054,w*.36)
    cylinder(edge,-4.16,y-.056,z-w*.23,.017,.03,0,pi/2)
    box(steel,-4.163,y+.27*h,z,.009,.025,w*.26)
    box(steel,-4.16,y-h*.37,z,.019,.012,w+.015)
    for(const a of [-1,1])box(edge,-4.181,y+a*h*.31,z+w*.49,.047,.044,.031)
    const near=z===-3.75
    for(const a of [-1,1]){
      const q=z+.011*a
      if(near)cable(a>0?chalk:steel,.012,[-4.211,2.394,q],[-4.23,2.875,q+.025],[-4.185,3.165,q+.005],[-4.027,3.445,q+.104],[-3.951,3.549,q+.125])
      else cable(a>0?chalk:steel,.013,[-4.197,y+h*.46,q],[-4.234,2.594,q],[-4.229,2.689,q+.073],[-4.234,2.682,q+.745],[-4.229,2.616,q+.825],[-4.269,2.173,q+.855],[-4.334,2.165,q+.857])
    }
    box(edge,-4.207,near?2.87:2.556,z,.085,.021,.059)
  }
  // Bakelite instruction plaque and the small blue inspection ticket.
  box(steel,-4.216,1.65,-8.541,.071,1.435,.318)
  box(white,-4.166,1.66,-8.541,.031,1.406,.293)
  box(blue,-4.19,1.285,-8.172,.046,.649,.271)
  decal(letterSheet(124,586,(write,c)=>{
    for(const [i,ch] of [...'消火器設置場所'].entries())write(ch,33,72+i*76,65,'#323142')
    c.fillStyle='#434863';c.fillRect(13,8,7,561)
  }),-4.144,1.66,-8.541,.272,1.37,pi/2)
  const railX=-3.693,railZ=[-6.174,-7.593], railY=-grade(railX)
  const guard=set('#545568',.42)
  for(const z of railZ){
    cylinder(guard,railX,(1.192+railY)/2,z,.025,1.192-railY)
    box(edge,railX,.023+railY,z,.313,.033,.06,0,0,.082)
    for(const dx of [-.121,.124])cylinder(chalk,railX+dx,.05+railY+dx*.082,z,.019,.026)
    crack(scratch,.004,[railX+.018,railY+.043,z+.019],[railX+.022,.504,z+.017],[railX+.019,1.16,z+.022])
  }
  cable(guard,.027,[railX,1.164,railZ[0]],[railX,1.221,railZ[0]-.014],[railX,1.247,railZ[0]-.076],
    [railX,1.247,railZ[1]+.089],[railX,1.226,railZ[1]+.021],[railX,1.165,railZ[1]])
  for(const h of [.858,1.044])cylinder(guard,railX,h,-6.883,.018,1.419,pi/2)
  const red=set('#9f3933',.34),brass=set('#b48a49',.46)
  const tankX=-3.989,tankZ=-7.784,foot=-grade(tankX)
  box(red,tankX,foot+.054,tankZ,.349,.078,.498)
  box(dark,tankX,foot+.013,tankZ,.426,.028,.573,0,0,.08)
  const profile=[[0,.091],[.092,.091],[.109,.107],[.12,.15],[.12,.431],[.109,.487],[.081,.523],[.036,.537],[.034,.58],[0,.58]]
  add(red,new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),20),tankX,foot,tankZ)
  for(const h of [.124,.435,.566])cylinder(chalk,tankX,h+foot,tankZ,h>.5?.042:.123,.014)
  cylinder(brass,tankX,foot+.277,tankZ,.121,.282)
  cylinder(white,tankX,foot+.28,tankZ,.124,.208)
  const label=new T.Mesh(new T.CylinderGeometry(.127,.127,.251,16,1,true,-.157,2.568),letterSheet(260,216,(write,c)=>{
    c.fillStyle='#374364';c.fillRect(20,23,220,87)
    write('消火器',44,86,58,'#d1cbbb')
    for(const x of [38,119,165])for(const y of [121,138,150,166,182])c.fillRect(x,y,33+rand()*21,5)
  }))
  label.position.set(tankX,foot+.277,tankZ)
  scene.add(label)
  cylinder(steel,tankX,foot+.607,tankZ,.052,.075)
  box(dark,tankX,foot+.663,tankZ-.049,.056,.03,.197,.157)
  box(red,tankX,foot+.709,tankZ-.048,.046,.024,.186,-.16)
  cylinder(brass,tankX+.052,foot+.636,tankZ+.059,.044,.064,0,pi/2)
  cylinder(white,tankX+.093,foot+.636,tankZ+.059,.032,.015,0,pi/2)
  cable(chalk,.023,[tankX,foot+.596,tankZ],[tankX,foot+.602,tankZ+.105],[tankX,foot+.497,tankZ+.175],
    [tankX+.012,foot+.265,tankZ+.165],[tankX+.016,foot+.219,tankZ+.151])
  box(steel,tankX,foot+.286,tankZ+.152,.062,.034,.066)
  // Destination display with independent pixel rows, hood and mounting irons.
  const signX=-1.91,signZ=-6.31
  // A narrow folded visor above the suspended box. The returns and
  // fasteners remain visible from the platform side.
  for(const x of [signX-.444,signX+.444]){
    box(dark,x,3.929,signZ,.059,.70,.093)
    box(blue,x,3.444,signZ,.063,.299,.095)
    box(steel,x,3.445,signZ+.051,.022,.249,.011)
  }
  box(blue,signX,3.068,signZ,1.82,.609,.238)
  box(set('#507284'),signX,3.068,signZ+.104,1.762,.566,.088)
  box(dark,signX,3.068,signZ+.159,1.70,.472,.029)
  box(set('#3c566c'),signX,3.534,signZ-.025,1.304,.139,.353)
  box(blue,signX,3.494,signZ+.196,1.355,.048,.124,.28)
  for(const k of [-1,1]){
    box(set(k>0?'#55766c':'#344058'),signX+.644*k,3.531,signZ,.118,.116,.374,0,0,-k*.52)
    for(const dy of [0,.018]){
      box(chalk,signX+.576*k,2.814+dy,signZ+.156,.408,.007,.008)
      box(chalk,signX+.679*k,3.335+dy,signZ+.156,.19,.007,.008)
    }
    for(const y of [2.817,3.319])cylinder(chalk,signX+.859*k,y,signZ+.163,.013,.024,pi/2)
    box(chalk,signX+.887*k,3.053,signZ+.136,.011,.588,.011)
  }
  crack(chalk,.008,[signX-.876,2.786,signZ+.156],[signX-.074,2.799,signZ+.156],[signX+.91,2.791,signZ+.153])
  const departure=letterSheet(1160,300,(write,c)=>{
    c.shadowColor='#d52c36';c.shadowBlur=6
    c.transform(1,-.032,-.059,1,10,13)
    write('シティライン・渋谷方面',10,145,133,'#dd363d',.775,900)
    write('印旛日本医大行 各駅停車',8,274,116,'#d2303a',.781,800)
    c.globalCompositeOperation='destination-out'
    c.shadowBlur=0;c.fillStyle='rgba(0,0,0,.4)'
    for(let y=0;y<300;y+=9)c.fillRect(0,y,1160,2)
  })
  decal(departure,signX,3.066,signZ+.182,1.652,.431)
  glow(signX,3.049,signZ+.20,2.18,1.034,'#d92939',.24)
  for(const z of [-9.56,-17.48,-25.31,-33.83,-41.37]){
    cylinder(dark,-1.07,3.582,z,.037,1.283)
    cylinder(steel,-1.07,3.126,z,.019,.36)
    for(const s of [-1,1])cable(edge,.013,[-1.07,3.276,z],[-1.07+s*.112,3.194,z-.039],[-1.07+s*.104,3.02,z],[-1.07+s*.051,2.96,z])
    cylinder(steel,-1.07,2.942,z,.138,.078)
    cylinder(lamp('#b6b7b3'),-1.07,2.897,z,.091,.03)
  }
  // Signal lamps and their reflected light on the polished granite.
  box(soot,0,1.5,-47.55,19,11,1)
  for(const x of [.02,3.25]){
    box(soot,x,2.872,-25,.038,2.912,.111)
    cylinder(ink('#b8212c'),x,1.38,-24.97,.164,.24,pi/2)
    cylinder(ink('#ef2433'),x,1.38,-24.813,.109,.094,pi/2)
    cylinder(ink('#fff5d9'),x,1.38,-24.729,.064,.096,pi/2)
    glow(x,1.38,-24.6,2.84,2.84,'#fe3432',.74)
    glow(x,1.38,-24.54,1.49,1.49,'#fa1229',.91)
  }
  for(const x of [-.322,.136,.499])glow(x,.051,-30.52,.865,10.16,'#fa2241',.98,true)
  glow(.094,.046,-30.07,2.834,12.33,'#fc2941',.82,true)
  box(set('#47343d'),-3.081,1.209,-25.631,.544,.759,.245)
  box(lamp('#ef7f79'),-2.889,1.247,-25.47,.063,.484,.12)
  for(const z of [-29,-33]){
    box(dark,-3.083,2.89,z,.43,.295,.316)
    box(lamp('#fa4752'),-3.062,2.885,z+.17,.204,.144,.047)
    glow(-3.02,2.84,z+.21,.937,.934,'#f93646',.83)
  }
  box(lamp('#eb4048'),-3.124,1.28,-25.53,.201,.534,.13)
  glow(-3.075,1.262,-25.33,1.65,2,'#f43c49',.89)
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
