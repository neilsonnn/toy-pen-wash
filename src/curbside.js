import { markDelayed } from './orbit-cards.js'
import { characterTime } from './character-time.js'
import * as T from 'three'
import { paint } from './paint.js'

const vec=(...v)=>new T.Vector3(...v)
const { PI, sin, cos }=Math
const set=color=>paint(color,{region:'set',spec:.045})
const light=color=>paint(color,{region:'light',spec:0})
const pearl=paint('#fffdf1',{shadow:'#93abd0',spec:.43})
const glass=paint('#262738',{shadow:'#161521',spec:.24})
const tyre=paint('#201f2a',{spec:.01})
const rim=paint('#d9ddea',{spec:.55})
const gold=paint('#ce812b',{spec:.36})
const red=light('#fc463c'), amber=light('#ff8a42')
const wood=set('#b16c43'), beam=set('#543b3d'), green=set('#366058')
const wall=set('#465783'), night=set('#222337'), cream=light('#ffebbc')

function add(parent,object,x,y,z,yaw=0){
  object.position.set(x,y,z)
  object.rotation.y=yaw
  parent.add(object)
  return object
}
function group(parent,name,...pose){
  const node=add(parent,new T.Group(),...pose)
  node.name=name
  return node
}
function box(parent,m,x,y,z,w,h,d){
  return add(parent,new T.Mesh(new T.BoxGeometry(w,h,d),m),x,y,z)
}
function oval(parent,m,x,y,z,w,h,d){
  return add(parent,new T.Mesh(new T.SphereGeometry(1,20,14).scale(w,h,d),m),x,y,z)
}
function drum(parent,m,x,y,z,r,h){
  return add(parent,new T.Mesh(new T.CylinderGeometry(r,r,h,32),m),x,y,z)
}
function rod(parent,m,a,b,r){
  const p=vec(...a),q=vec(...b)
  const mesh=drum(parent,m,...p.clone().lerp(q,.5),r,p.distanceTo(q))
  mesh.quaternion.setFromUnitVectors(vec(0,1,0),q.sub(p).normalize())
}

// Coordinates in metres. The side profile cuts around the tyres on both sides.
function coupe(parent,x,z,yaw){
  const car=group(parent,'Coupe',x,0,z,yaw)
  const s=new T.Shape()
  s.moveTo(-2.22,.17)
  for(const axle of [-1.38,1.38]){
    s.lineTo(axle-.38,.34)
    s.absarc(axle,.34,.38,PI,0,true)
  }
  for(const [a,b] of [[2.15,.14],[2.26,.27],[2.23,.53],[2.06,.63],[1.81,.71],[.87,.81],[-1.12,.87],[-2.21,.86],[-2.26,.55]])s.lineTo(a,b)
  const shell=new T.ExtrudeGeometry(s,{depth:1.68,bevelThickness:.055,bevelSize:.04,bevelSegments:3})
  add(car,new T.Mesh(shell,pearl),0,0,-.84)
  box(car,tyre,0,.25,0,3.47,.27,1.37)

  // Tapered, glazed cabin with four sloping pillars and a narrow roof.
  const cabin=new T.BoxGeometry(1,1,1)
  const p=cabin.attributes.position
  for(let i=0;i<p.count;i++){
    const high=p.getY(i)>0
    p.setXYZ(i,p.getX(i)*(high?1.09:2.7)-.21,high?1.27:.80,p.getZ(i)*(high?1.28:1.62))
  }
  cabin.computeVertexNormals()
  add(car,new T.Mesh(cabin,glass),0,0,0)
  box(car,pearl,-.21,1.28,0,1.15,.052,1.35)
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      rod(car,pearl,[-.21+.54*end,1.27,.65*side],[-.21+1.36*end,.81,.82*side],end<0?.079:.04)
    }
    rod(car,tyre,[-.37,1.26,.662*side],[-.37,.82,.82*side],.024)
    box(car,pearl,0,.13,.88*side,2.07,.102,.07)
    box(car,glass,-.33,.72,.9*side,.157,.035,.02)
    oval(car,pearl,.76,.91,.93*side,.125,.056,.117)
    box(car,pearl,-1.94,.959,.63*side,.12,.17,.09)
    for(const axle of [-1.38,1.38]){
      const wheel=group(car,'Wheel',axle,.34,side*.789)
      for(const [m,r,h] of [[tyre,.34,.275],[rim,.276,.282],[tyre,.237,.288],[gold,.069,.31]]){
        drum(wheel,m,0,0,0,r,h).rotation.x=PI/2
      }
      for(let k=0;k<10;k++){
        const a=k*PI/5
        box(wheel,gold,.135*cos(a),.135*sin(a),side*.149,.208,.035,.022).rotation.z=a+.13
      }
    }
    for(const [a,m] of [[.68,red],[.44,red],[.24,amber]]){
      drum(car,m,-2.28,.683,side*a,.097,.091).rotation.z=PI/2
    }
    oval(car,cream,2.184,.535,side*.62,.116,.074,.218)
  }
  box(car,pearl,-2,1.047,0,.31,.067,1.81)
  box(car,glass,-2.252,.68,0,.115,.237,1.71)
  box(car,rim,-2.318,.361,0,.056,.199,.445)
  return car
}

function diner(parent,x,coat,hair,yaw){
  const stool=group(parent,'Seat',x,0,.95,yaw)
  const seat=group(stool,'Diner',0,0,0)
  drum(stool,wood,0,.58,0,.21,.066)
  const skin=paint('#e2a786',{region:'skin'})
  for(const i of [-1,1]){
    for(const j of [-1,1])rod(stool,wood,[i*.156,.56,j*.12],[i*.19,0,j*.16],.023)
    rod(seat,glass,[i*.105,.678,0],[i*.122,.618,-.34],.099)
    rod(seat,glass,[i*.122,.618,-.34],[i*.127,.109,-.242],.078)
    oval(seat,tyre,i*.126,.094,-.29,.091,.074,.144)
    rod(seat,coat,[i*.18,1.21,-.08],[i*.223,1,-.27],.086)
    rod(seat,coat,[i*.223,1,-.27],[i*.21,1.073,-.463],.077)
    oval(seat,skin,i*.21,1.077,-.508,.056,.062,.084)
  }
  oval(seat,coat,0,.996,-.06,.236,.415,.193).rotation.x=-.19
  const head=group(seat,'Head',0,1.431,-.17)
  oval(head,skin,0,0,0,.136,.178,.144)
  oval(head,hair,0,.06,.039,.15,.151,.133)
  markDelayed(seat,head)
  return head
}

export function curbside(){
  const scene=new T.Scene()
  scene.background=new T.Color('#181623')
  const camera=new T.PerspectiveCamera(44,1456/816,.04,70)
  camera.position.set(0,.4,0)
  const target=vec(0,1.59,-6.25)
  camera.lookAt(target)
  box(scene,set('#424f60'),0,-.07,-8,48,.14,48)
  box(scene,night,-4,.07,-9,9.3,.14,4.3)
  oval(scene,tyre,1.35,.009,-6.28,2.62,.022,1.095).rotation.y=.64
  coupe(scene,1.4,-6.35,.64)
  coupe(scene,9.66,-15.15,1.46)

  const bar=group(scene,'Lantern stand',-2.28,.14,-8.72,.275)
  box(bar,set('#454950'),-3.23,2.83,0,3.4,5.66,2.25)
  box(bar,set('#ce916e'),0,3,-1.14,3.25,6,.19)
  box(bar,beam,0,.48,.152,3.28,.96,.58)
  box(bar,wood,0,.966,.15,3.49,.099,.745)
  box(bar,wood,0,1.609,-.92,3.16,.072,.348)
  for(const side of [-1,1]){
    box(bar,beam,1.63*side,1.46,0,.132,2.92,1.99)
  }
  const awning=group(bar,'Awning',0,4.29,-.061)
  awning.rotation.x=1.006
  box(awning,green,0,0,0,3.61,.119,3.52)
  box(awning,green,0,-.165,1.751,3.64,.351,.056)
  box(bar,cream,0,2.739,.29,3.24,.042,.123)
  for(let i=0;i<13;i++){
    const m=[green,beam,gold][i%3]
    const x=-1.29+i*.206,y=i%3===1?1.023:1.646,z=y<1.2?.22:-.875
    drum(bar,m,x,y+.1,z,.049,.2)
    drum(bar,m,x,y+.222,z,.021,.073)
    drum(bar,cream,x,y+.107,z,.05,.072)
  }
  const heads=[diner(bar,-1.042,set('#e9bba5'),wall,-.65),diner(bar,-.149,night,tyre,.362),diner(bar,.742,wall,glass,.31)]
  const lantern=group(bar,'Lantern',-.905,2.735,1.06)
  oval(lantern,red,0,-.501,0,.409,.476,.409)
  drum(lantern,tyre,0,-.505,0,.185,.949)
  for(let i=-3;i<=3;i++){
    drum(lantern,light('#bc372c'),0,-.5+.101*i,0,.411*Math.sqrt(1-(.101*i/.476)**2),.008)
  }
  for(const [x,z,h] of [[.12,-10.4,3.6],[1.99,-11.04,5],[11.9,-14.9,4.4],[14.4,-16.75,5.36]]){
    box(scene,wall,x,h/2,z,2,h,2.11)
    box(scene,night,x,2.449,z+1.176,2.09,.164,.831)
    box(scene,glass,x,1.27,z+1.1,1.543,2.391,.114)
  }
  for(const [x,z] of [[2.646,-8.87],[9.526,-14.75]]){
    drum(scene,wall,x,2.35,z,.088,4.7)
    drum(scene,rim,x,2.063,z,.091,1.561)
    rod(scene,wall,[x,4.6,z],[x+.41,5.23,z],.05)
    rod(scene,wall,[x+.41,5.23,z],[x+1.25,5.23,z],.048)
    oval(scene,cream,x+1.25,5.126,z,.271,.109,.212)
  }
  return {scene,camera,target,update(time,dt,settings){
    const {body:t}=characterTime(time,settings)
    lantern.rotation.z=.042*sin(time*1.82)
    heads.forEach((head,i)=>{head.rotation.y=.17*sin(t*.86+i*2.1);head.rotation.x=.061*cos(t*1.25+i)})
  }}
}
