import { markDelayed } from './orbit-cards.js'
import { characterTime } from './character-time.js'
import * as T from 'three'
import { paint, ink } from './paint.js'

// The head and counter share the focal plane. Farther groups are placed by
// their initial composition landmarks, then move independently under orbit.
export function blueHour(){
  const scene=new T.Scene(), target=new T.Vector3()
  const distance=1500
  const camera=new T.PerspectiveCamera(2*Math.atan(408/distance)*180/Math.PI,1456/816,8,10500)
  camera.position.z=distance
  camera.lookAt(target)
  scene.background=new T.Color('#17192d')
  const v=p=>new T.Vector3(...p)
  function group(parent,name,p){
    const g=new T.Group()
    g.name=name
    g.position.set(...p)
    parent.add(g)
    return g
  }
  function landmark(name,x,y,z){
    const k=1-z/distance
    return group(scene,name,[(x-728)*k,(408-y)*k,z])
  }
  function mesh(parent,m,g,p){
    const obj=new T.Mesh(g,m)
    obj.position.set(...p)
    parent.add(obj)
    return obj
  }
  const ball=(o,m,p,x,y,z)=>mesh(o,m,new T.SphereGeometry(1,24,16).scale(x,y,z),p)
  const box=(o,m,p,x,y,z)=>mesh(o,m,new T.BoxGeometry(x,y,z),p)
  const pot=(o,m,p,r,b,h)=>mesh(o,m,new T.CylinderGeometry(r,b,h,24),p)
  const ring=(o,m,p,r,t)=>mesh(o,m,new T.TorusGeometry(r,t,10,32),p)
  function link(o,m,a,b,r,t=r){
    const d=v(b).sub(v(a))
    const obj=pot(o,m,v(a).lerp(v(b),.5),t,r,d.length())
    obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
    return obj
  }
  function line(o,m,points,r){
    const path=new T.CatmullRomCurve3(points.map(v))
    mesh(o,m,new T.TubeGeometry(path,16,r,8),[0,0,0])
  }
  const set=(color,shadow)=>paint(color,{region:'set',shadow,spec:.09})
  const cloth=color=>paint(color,{region:'cloth',spec:.07})
  const peach=paint('#ffd6bf',{region:'skin',shadow:'#e69490',spec:.05,seamInk:.18})
  const bob=paint('#242334',{region:'hair',shadow:'#171624',highlight:'#878bb0',spec:.16})
  const dress=cloth('#312831'), pearl=paint('#fff6ed'), pen=ink('#221a2a')
  const gold=paint('#efb956',{shadow:'#a96331',spec:.48})
  const lacquer=set('#343b62','#201e34'), lilac=set('#969bbf','#50537b')
  const linen=set('#f7eee8','#b0aec7'), dark=set('#221f30','#151322')
  const light=paint('#fef4db',{region:'light',shadow:'#c5caff'})

  const head=landmark('Over the shoulder',989,265,0)
  ball(head,peach,[0,-12,9],108,123,100)
  ball(head,bob,[0,33,-19],125,112,120)
  ball(head,bob,[0,-4,-67],119,108,77)
  ball(head,bob,[37,90,-111],53,49,57)
  ball(head,bob,[46,111,-137],39,35,55).rotation.x=.42
  for(const s of [-1,1]){
    ball(head,bob,[s*94,59,61],24,74,31).rotation.z=s*.49
    ball(head,bob,[s*106,2,36],12,57,23).rotation.z=-s*.19
    ball(head,peach,[s*106,-12,0],18,33,16)
    ring(head,gold,[s*114,-65,4],23,5.6).rotation.y=.48
  }
  ball(head,bob,[42,94,68],67,26,25).rotation.z=-.45
  const lids=[]
  for(const s of [-1,1]){
    const eye=group(head,'Lid',[s*41,-3,99])
    eye.rotation.y=s*.38
    lids.push(eye)
    ball(eye,pearl,[0,0,0],20,25,7)
    ball(eye,pen,[6,0,6],8,16,3)
    ball(eye,pearl,[3,6,9],3,4,1)
    line(eye,pen,[[-20,-2,3],[-15,17,4],[1,24,4],[16,17,4],[21,2,2]],1.9)
    line(head,pen,[[s*25,32,100],[s*45,40,93],[s*64,34,82]],1.5)
  }
  ball(head,peach,[0,-33,107],8,9,9)
  ball(head,pen,[0,-70,97],4.5,3.5,3)
  const lead=group(scene,'Black silk',[0,0,0])
  lead.add(head)
  markDelayed(lead,head)
  link(lead,peach,[267,61,-42],[371,-80,-93],49,77)
  link(lead,dress,[460,-494,-127],[359,-130,-81],168,117)
  ball(lead,peach,[367,-93,-73],110,97,135)
  link(lead,dress,[421,-50,-5],[347,-193,47],10,13)
  link(lead,peach,[280,-96,-162],[201,-295,-202],46,36)
  link(lead,peach,[201,-295,-202],[169,-279,-60],36,24)
  ball(lead,peach,[369,-91,22],78,98,77).rotation.z=-.34
  link(lead,peach,[370,-88,26],[256,-281,112],76,53)
  ball(lead,peach,[256,-281,112],53,53,53)
  link(lead,peach,[256,-281,112],[185,-273,96],53,35)
  ball(lead,peach,[161,-258,87],51,30,34).rotation.z=.36
  for(let i=0;i<11;i++){
    const a=i*2*Math.PI/11
    ball(lead,gold,[179,-273+36*Math.cos(a),99+36*Math.sin(a)],11,11,11)
  }

  const counter=group(scene,'A tall drink',[0,0,0])
  box(counter,linen,[340,-361,80],845,52,570)
  box(counter,dark,[-408,-380,96],674,89,550)
  box(counter,cloth('#843747'),[35,-323,-18],120,23,62).rotation.y=.31
  const glass=paint('#c1cce4',{shadow:'#8987a4',spec:.55})
  pot(counter,glass,[94,-263,94],34,30,142)
  pot(counter,paint('#bc8656'),[94,-309,94],31,31,33)
  ring(counter,pearl,[94,-191,94],34,2).rotation.x=Math.PI/2
  link(counter,pearl,[94,-192,94],[118,-104,94],4)
  link(counter,pearl,[83,-329,124],[81,-201,127],2)
  box(counter,lilac,[-10,-309,-137],81,52,32)
  link(counter,dark,[3,-307,-127],[3,-307,-95],20)
  link(counter,glass,[3,-307,-94],[3,-307,-90],13)
  box(counter,pearl,[-21,-277,-138],32,12,20)

  // The audience sits in two rows, with a clear aisle between them.
  const audience=[]
  function patron(x,y,z,yaw,color,hair,cap=false){
    const g=markDelayed(landmark('Patron',x,y,z))
    g.rotation.y=yaw
    const shirt=cloth(color), skin=paint('#c89386',{region:'skin',shadow:'#875777'})
    link(g,shirt,[0,-486,0],[0,-149,0],147,170).scale.z=.68
    ball(g,shirt,[0,-169,0],178,69,110)
    link(g,skin,[0,-155,0],[0,-62,0],53)
    const h=group(g,'Conversation',[0,0,0])
    audience.push(h)
    ball(h,skin,[0,0,0],96,111,96)
    ball(h,hair,[0,43,-21],102,82,101)
    ball(h,hair,[0,-4,-55],96,84,56)
    ball(h,skin,[0,-20,94],14,15,15)
    if(cap){
      pot(h,cloth('#615b68'),[0,61,0],82,111,108)
      ball(h,dark,[0,10,104],102,16,86)
      ball(h,bob,[0,-79,47],71,38,51)
      ball(h,pearl,[0,-70,96],43,10,8)
    }
    for(const s of [-1,1]){
      ball(h,skin,[s*93,-14,0],12,23,14)
      ball(h,pen,[s*42,-4,86],cap?35:7,cap?22:12,8)
      link(g,shirt,[s*125,-168,0],[s*178,-371,112],54,42)
      ball(g,skin,[s*178,-371,112],42,42,42)
      link(g,skin,[s*178,-371,112],[s*71,-346,210],42,30)
    }
    if(cap){
      link(g,skin,[-175,-367,116],[-116,-113,172],45,33)
      link(g,pearl,[-73,-154,174],[-65,-51,136],41,42)
    }
  }
  patron(468,434,-2360,3,'#e0c3b7',bob)
  patron(615,436,-1770,.14,'#726766',bob,true)
  patron(816,419,-1190,-2.48,'#958289',bob)
  patron(335,412,-1160,2.31,'#262231',cloth('#656480'))
  patron(1218,397,-2180,1.2,'#c4afb8',bob)
  patron(1310,422,-2040,-.4,'#ece0de',bob)
  patron(1435,423,-1120,-2.81,'#f3ebe3',bob)
  const room=group(scene,'Midnight room',[0,0,0])
  box(room,set('#3e4876','#292942'),[0,0,-3530],7900,3650,84)
  box(room,set('#7e8bd1','#414e80'),[-950,37,-3410],2120,1150,76)
  box(room,linen,[-417,-464,-1200],1580,60,580)
  box(room,lacquer,[-417,-914,-1200],1540,845,525)
  box(room,lilac,[1410,-461,-1610],973,60,560)
  const bottles=['#41594e','#839e83','#594044','#516b8d'].map(c=>set(c))
  for(let i=0;i<11;i++){
    const x=-588+35*i,z=-1060+Math.sin(i*2.4)*103,h=78+i%3*16
    pot(room,bottles[i%4],[x,-434+h/2,z],16,17,h)
    pot(room,bottles[i%4],[x,-414+h,z],7,7,46)
    pot(room,linen,[x,-405,z],18,18,26)
  }
  box(room,dark,[-1010,649,-1112],2390,682,824).rotation.z=.12
  box(room,lacquer,[-784,259,-1120],1075,29,346).rotation.z=.12
  box(room,dark,[-1050,0,-539],539,2700,772)
  for(let i=0;i<9;i++){
    const x=-1005+83*i,y=264+(x+784)*.12
    pot(room,lilac,[x,y+66,-995],33,26,96)
    link(room,lilac,[x,y-18,-1018],[x,y-76,-1018],5)
    ball(room,glass,[x,y-97,-1018],29,32,29)
  }
  pot(room,lilac,[13,377,-1003],25,68,94)
  pot(room,light,[13,329,-1003],65,65,7)
  function update(time,dt,settings){
    const {body:t,eyes:eyeTime}=characterTime(time,settings)
    head.rotation.set(.04,-.77+.045*Math.sin(.82*t),.29+.017*Math.cos(t),'ZXY')
    const blink=1-.98*Math.max(0,1-Math.abs(eyeTime%4.8-3.1)/.135)
    for(const eye of lids)eye.scale.y=blink
    audience.forEach((h,i)=>h.rotation.y=.14*Math.sin(t*(.61+.06*i)+i*2))
  }
  update(0)
  return {scene,camera,target,update}
}
