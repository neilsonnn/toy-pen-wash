import { markDelayed } from './orbit-cards.js'
import { characterTime } from './character-time.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { atelier, V, Q, both, pigment, pen, faceWhite } from './boss-tools.js'
import { ink } from './paint.js'

const blue=pigment('cloth','#536faa','#183b78',.13,'#d7e2f4')
const cuff=pigment('cloth','#24457c','#16254c')
const sage=pigment('cloth','#94b5a6','#507d77',.06)
const fold=pigment('cloth','#6b958e','#304d52')
const petrol=pigment('detail','#466e70','#203a47')
const orange=pigment('detail','#ff9940','#d25b2f')
const badge=pigment('detail','#ff4327','#cd3527')
const shell=pigment('detail','#fffdf6','#e5e6d6',.28,'#fffefc')
const skin=pigment('skin','#ffeeda','#f1b183',.03)
const sling=pigment('cloth','#3e485a','#212839')
const light=ink('#fffdf6')

// Place the bind pose in reference coordinates. The same pattern can be
// edited directly against the portrait while each cut lives on its joint.
export function commando(){
  const scene=new T.Scene(), target=V()
  scene.background=new T.Color('#fffefd')
  const camera=new T.OrthographicCamera(-365.5,365.5,502,-502,10,5200)
  camera.position.z=1800
  camera.lookAt(target)
  const w=atelier(scene,'Commando')
  const joints=w.joints
  const origins={root:V(365.5,502,0)}
  let origin
  function bind(name){
    w.bind(name)
    origin=origins[name]
  }
  function joint(name,parent,x,y,z){
    const p=origins[name]=V(x,y,z)
    const delta=p.clone().sub(origins[parent])
    w.joint(name,parent,delta.x,-delta.y,delta.z)
    bind(name)
  }
  const point=([x,y,z])=>[x-origin.x,origin.y-y,z-origin.z]
  const bead=(m,p,s,q)=>w.bead(m,point(p),s,q,24)
  const sweep=(m,path,r)=>w.sweep(m,path.map(point),r,16)
  const line=(path,r=1.5,m=pen)=>w.line(path.map(point),r,m)
  function patch(m,p,s,r=8,q=Q()){
    const g=new RoundedBoxGeometry(...s,2,r).applyQuaternion(q)
    g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    w.cut(m,g.translate(...point(p)))
  }
  function loft(m,rings){
    w.lathe(m,rings.map(([x,y,z,rx,rz])=>[origin.y-y,rx,rz,z-origin.z,x-origin.x]).reverse(),44)
  }
  function pocket(x,y,z,width,height,tilt=0){
    const q=Q(0,0,tilt)
    patch(fold,[x,y,z],[width,height,49],15,q)
    patch(sage,[x,y,z+13],[width-3,height-3,41],13,q)
    patch(sage,[x-.21*height*Math.sin(tilt),y-.21*height,z+31],[width+3,height*.54,20],9,q)
    bead(petrol,[x,y+3,z+42],[4,5,2])
    line([[x-width*.37,y+height*.29,z+34],[x,y+height*.37,z+35],[x+width*.39,y+height*.32,z+34]])
  }

  joint('Seat','root',352,679,-24)
  bead(blue,[352,697,-19],[170,103,107])
  for(const s of both){
    const x=350+s*90
    joint('Thigh'+s,'Seat',x,710,5)
    sweep(blue,[[x,703,0],[x+6*s,762,74],[x+27*s,814,134]],[83,92,86])
    bead(blue,[x+27*s,818,137],[88,94,90])
    line([[x-55,766,161],[x+3,785,181],[x+29,813,184]],1.8)
  }
  joint('Chest','Seat',349,556,0)
  patch(fold,[382,461,-136],[309,366,147],52)
  patch(sage,[465,370,-138],[137,199,149],47,Q(0,0,.17))
  pocket(571,528,-119,72,147,.23)
  loft(blue,[[348,287,0,1,1],[348,319,0,107,86],[351,376,-6,161,103],
    [351,449,-7,148,112],[349,549,1,134,100],[351,653,0,158,108],[351,695,0,104,80],[351,700,0,1,1]])
  sweep(cuff,[[239,315,-13],[271,340,67],[349,373,94],[411,340,63],[444,315,-14]],[27,34,35,34,26])
  line([[320,391,104],[359,406,109],[362,446,111]])
  for(const s of both){
    const x=352+s*89
    sweep(sage,[[x,369,-85],[x+s*7,320,2],[x+s*9,352,88],[x,452,99],[x,580,86]],[34,31,30,24,21])
    patch(petrol,[x+s*8,360,117],[51,23,14],4,Q(0,0,-s*.27))
    pocket(x,455,113,63,104,-.15*s)
    pocket(352+s*140,669,42,78,126,-.16*s)
  }
  pocket(350,459,125,96,101,.05)
  patch(orange,[459,351,132],[25,44,11],4,Q(0,0,-.41))
  patch(fold,[351,621,90],[286,56,61],14)
  patch(orange,[391,545,143],[66,19,18],8,Q(0,0,.29))
  pocket(390,595,132,90,89,.08)

  joint('Head','Chest',347,284,25)
  bead(petrol,[350,246,4],[93,99,90])
  bead(skin,[347,241,30],[79,88,85])
  for(const s of both){
    const x=347+28*s
    joint('Lid'+s,'Head',x,252,107)
    bead(faceWhite,[x,252,108],[22,25,8],Q(.27*s))
    bead(pen,[x,252,116],[4,9,3])
    bead(light,[x+1,248,119],[1.4,2,1])
    line([[x-19,244,117],[x,229,116],[x+20,241,114]],1.8)
    bind('Head')
    const side=347+s*89
    bead(shell,[side,229,9],[14,42,46],Q(0,0,.18*s))
    sweep(fold,[[side,228,35],[side-17*s,274,71],[347+s*49,312,91]],[9,7,9])
  }
  bead(skin,[341,278,108],[8,10,10])
  line([[333,281,119],[336,290,116],[342,294,115]],1.45)
  loft(shell,[[347,114,12,1,1],[347,119,12,33,35],[347,132,11,62,65],[347,150,10,78,82],
    [347,177,7,91,95],[347,201,6,97,104],[347,219,8,96,103],[347,227,7,90,99],[347,229,6,1,1]])
  bead(shell,[347,115,19],[14,14,16])
  bead(petrol,[348,223,86],[83,10,56])
  bead(sage,[348,219,89],[80,7,53])
  bead(fold,[337,193,113],[29,25,9])
  bead(badge,[337,193,121],[16,15,5])
  patch(petrol,[254,188,40],[30,41,43],6,Q(-.3,0,-.17))
  patch(orange,[250,189,60],[23,29,7],4,Q(-.3,0,-.17))
  sweep(petrol,[[296,300,83],[315,319,99],[375,319,99],[402,300,86]],[8,14,14,8])
  patch(sage,[346,315,113],[86,18,17],8)
  for(const s of both)bead(petrol,[346+32*s,316,124],[3,3,2])

  // Gesture blockout. A soft diagonal fabric sling ties the hands together.
  bind('Chest')
  sweep(sling,[[211,417,117],[249,530,190],[336,624,204],[461,754,194]],[18,25,21,20])
  line([[210,416,136],[250,529,216],[337,623,226],[460,753,214]],2.1,light)
  for(const s of both){
    const left=s<0
    const shoulder=left?[227,403,-12]:[473,406,0]
    const elbow=left?[161,531,60]:[517,547,63]
    const wrist=left?[224,544,166]:[429,658,186]
    const hand=left?[263,568,220]:[405,690,217]
    joint('Arm'+s,'Chest',...shoulder)
    bead(blue,shoulder,[62,67,71])
    sweep(blue,[shoulder,left?[184,462,23]:[506,479,20],elbow],[60,66,68])
    joint('Elbow'+s,'Arm'+s,...elbow)
    bead(blue,elbow,[68,71,67])
    sweep(blue,[elbow,left?[173,553,123]:[497,601,129],wrist],[66,62,42])
    bead(cuff,wrist,[43,46,31],Q(-s*.5))
    joint('Hand'+s,'Elbow'+s,...wrist)
    sweep(sage,[wrist,hand],[30,36])
    bead(sage,hand,[37,35,29])
    const [x,y,z]=hand
    for(let i=0;i<4;i++){
      bead(sage,[x+s*(i-1.5)*13,y+16+i*3,z+14],[10,23-i*2,11],Q(0,0,s*.49))
    }
    bead(fold,[x-s*27,y-9,z+15],[13,23,14],Q(0,0,.61*s))
  }
  w.finish()
  markDelayed(scene,joints.Head)
  function update(time,dt,settings){
    const {body:t,eyes:eyeTime}=characterTime(time,settings)
    joints.Chest.rotation.x=.013*Math.sin(t*1.8)
    joints.Head.rotation.set(-.025+.022*Math.sin(t),-.082+.073*Math.sin(.75*t),.045)
    const blink=1-.96*Math.max(0,1-Math.abs(eyeTime%5.1-2.6)/.126)
    for(const s of both)joints['Lid'+s].scale.y=blink
  }
  update(0)
  return {scene,camera,target,update}
}
