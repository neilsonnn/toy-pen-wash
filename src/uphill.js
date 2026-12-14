import * as T from 'three'
import {randomStream} from './paper.js'
import {ink,paintLayers,layerColors} from './paint.js'
import {face,wall,rect,workshop,wash,vec,pen,sooty,scratch,chalk} from './last-train-tools.js'

// A camera on the crown of a summer street. Geometry in metres, -Z uphill.
// The lens bends the architecture and all its pen marks together.
const {sin,cos,PI}=Math
const paper=wash('#faf4e9','#ede2d6'), ivory=wash('#efe5d7','#dbcbbd')
const clay=wash('#dbb09b','#bd9588'), eaves=wash('#716b7c','#484960')
const shutter=wash('#9a9eaa','#747d94'),glass=wash('#b1bbca','#77859b')
const grey=wash('#b2a9a8','#988c8b'), red=wash('#c85839','#aa392b')
const indigo=wash('#353746','#292734'),coal=wash('#1b1c2e','#191924')
const cerulean=wash('#477fb6','#4379a9',0),asphalt=wash('#525c72','#48566e',0,{seamInk:0})
const sage=wash('#80a28a','#608170',0,{seamInk:.09})
const green=wash('#94b8a2','#729e81',0,{seamInk:.09})
const shade=wash('#213239','#181e2a',0,{seamInk:.09})
const steel=wash('#b8b1a9','#8c8890'), wire=ink('#37303b')
const cobalt=wash('#6893ca'),orange=wash('#e18859','#b85835')
const height=z=>-.041*Math.max(0,z+6)**2

function gradient(parent,name,m,g,accent,field){
  paintLayers(g,field)
  const mesh=new T.Mesh(g,m)
  mesh.name=name
  layerColors(mesh,accent,1,'#ffffff',0)
  parent.add(mesh)
}

function street(scene,rnd){
  const w=workshop(scene,'Crest'),{line,box,shell}=w
  const road=new T.PlaneGeometry(12,64,53,240).rotateX(-PI/2).translate(0,0,-24)
  const p=road.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,height(p.getZ(i)))
  road.computeVertexNormals()
  gradient(scene,'Indigo shadow on asphalt',asphalt,road,'#475470',(x,y,z)=>[.75,0,(x+.5-z*.41)*.7+.4*sin(x*3)])
  for(const side of [-1,1]){
    const l=[]
    for(let j=0;j<88;j++){
      const z=3-.5*j
      l.push((u,v)=>[side*(3.67+u),height(z)+v,z])
    }
    shell(grey,[[0,.008],[.46,.008],[.46,.075],[.065,.075],[0,.047]],l)
    shell(glass,[[.44,.008],[2.6,.008],[2.6,.065],[.44,.069]],l)
    for(let i=0;i<21;i++){
      const z=-1.45-i*1.43
      line(scratch,.009,[[3.69*side,height(z)+.066,z],[3.75*side,height(z)+.078,z+.01],[4.08*side,height(z)+.078,z-.01]])
    }
  }
  // Worn lane paint follows the grade, with ragged corners and missing chips.
  function stripe(x,z,length,width,mat){
    const rings=[]
    for(let i=0;i<=34;i++){
      const d=z-length*i/34, a=width*(1-.063*rnd()-.28*rnd()**5)
      const k=x+(rnd()-.5)*.023-.017*sin(4*d)
      rings.push((u,v)=>[k+a*u,height(d)+.01+v,d])
    }
    shell(mat,[[-.5,0],[.5,0],[.5,-.012],[-.5,-.012]],rings)
  }
  for(const z of [-1.32,-10.72,-21.11])stripe(.012,z,5.94,.279,ivory)
  for(const x of [-3.41,3.41])for(let i=0;i<10;i++)if(i%5!==1)stripe(x,-i*3.2,3.117,.071,grey)
  box(ivory,0,-.02,-48,36,.05,15)
  // Hand-cut contact washes. Keep the guide quiet at the edge of each stain.
  const umbra=wash('#363548','#2e3141',0,{seamInk:0})
  const pavement=(x,z,h=0)=>[x,h+.014,z]
  w.plate(umbra,pavement,[[-3.95,-15.173],[-3.37,-15.314],[-3.01,-15.211],[-2.41,-15.49],[-2.029,-15.618],[-2.083,-17.81],[-1.987,-18.393],[-2.293,-19.209],[-3.881,-19.651]])
  w.plate(umbra,pavement,[[-3.92,-6.34],[-3.241,-6.431],[-3.035,-6.713],[-3.13,-7.477],[-3.219,-7.583],[-3.229,-8.264],[-3.944,-8.821]])
  w.plate(umbra,pavement,[[-3.858,-9.312],[-3.293,-9.345],[-3.091,-9.466],[-3.163,-9.564],[-3.802,-9.921]])
  w.finish()
}

function house(w,x,z,d,h,m,rnd,shaded=false){
  const s=Math.sign(x)
  const {box,line,rod}=w
  const X=x+2.6*s
  box(m,X,h*.5-.12,z,5.2,h+.16,d)
  for(let k of [.05,.18])box(shaded?eaves:ivory,X,h+k,z,5.64,.103,d+.32)
  const trim=shaded?shutter:ivory, soffit=shaded?eaves:grey
  const n=Math.max(2,Math.floor(d/1.71))
  const rooms=Math.max(1,Math.round(h/3.1))
  for(let j=0;j<rooms;j++){
    const y=(j+.59)*h/rooms
    const rail=j>0&&rnd()>.32
    for(let i=0;i<n;i++){
      const a=z+d*((i+.5)/n-.5)
      if(i===0&&!j){
        box(soffit,x-.036*s,1.23,a,.09,2.31,1.17)
        box(trim,x-.097*s,1.61,a,.045,1.21,.91)
        box(trim,x-.097*s,.59,a,.038,.73,.87)
      }else{
        box(soffit,x-s*.035,y,a,.105,1.35,1.26)
        for(let f of [-.29,.29])box(shaded?glass:paper,x-s*.109,y,a+f,.055,1.21,.53)
        box(trim,x-s*.16,y-.695,a,.29,.062,1.39)
        if(!shaded&&rnd()>.45)box(soffit,x-s*.17,y+.59,a,.2,.17,1.43)
      }
      if(rnd()<.6)line(scratch,.009,[[x-.018*s,y-.69,a+.35],[x-.018*s,y-.86,a+.29],[x-.018*s,y-1.06,a+.28]])
    }
    if(rail){
      box(trim,x-.33*s,y-1.13,z,.8,.19,d-.18)
      box(soffit,x-.684*s,y-.23,z,.074,.061,d-.21)
      for(let a=z-d*.5+.14;a<z+d*.5-.09;a+=.157){
        rod(soffit,[x-.68*s,y-.23,a],[x-.68*s,y-1.12,a],.017,5)
      }
    }
  }
  const corner=z+d/2-.17
  rod(trim,[x-.152*s,.03,corner],[x-.152*s,h+.1,corner],.06)
  for(let y=.55;y<h;y+=1.46)box(soffit,x-.084*s,y,corner,.34,.048,.167)
}

function neighbourhood(scene,rnd){
  const w=workshop(scene,'Row houses'),{box,line}=w
  house(w,-4.35,-9.52,6.38,5.31,clay,rnd,true)
  for(let j=0;j<49;j++){
    const z=-6.42-j*.126
    line(j%5===1?sooty:scratch,.0078,[[-4.335,2.86+rnd()*.29,z],[-4.336,4.11,z+.018*rnd()],[-4.336,5.29-rnd()*.34,z]])
  }
  box(shutter,-4.216,1.33,-9.225,.309,2.55,5.41)
  for(let j=0;j<25;j++)box(eaves,-4.047,.19+j*.098,-9.225,.033,.021,5.34)
  box(eaves,-4.054,2.57,-9.225,.42,.25,5.68)
  for(let i=0;i<18;i++){
    const z=-6.483-i*.28
    line(sooty,.008,[[-3.83,2.45,z],[-3.83,2.44,z-.14],[-3.824,2.447,z-.383]])
  }
  const facade=wall(-4.323,0,-6.39,1)
  for(let y of [2.85,3.12,4.816,5.238]){
    w.trace(wire,.011,facade,[[.03,y],[.36,y+.009],[1.644,y-.016],[3.82,y+.013],[5.933,y-.01]],.026)
  }
  for(let i=0;i<38;i++){
    const y=4.571+.49*sin(i*5.12)**2
    const z=.603+i*.133
    w.trace(scratch,.009,facade,[[z,y],[z+.02,y+.053],[z+.007,y+.11]],.022)
  }
  w.line(wire,.017,[[-4.08,3.917,-6.522],[-4.01,3.954,-6.419],[-4.054,4.99,-6.411],[-4.05,5.184,-6.56],[-3.96,5.321,-6.575]])
  w.line(sooty,.014,[[-4.041,4.072,-6.46],[-3.96,4.21,-6.473],[-4.035,5.012,-6.42],[-3.981,5.169,-6.573]])
  for(let j=0;j<3;j++){
    const k=-6.503-.193*j
    w.rod(steel,[-4.088,5.012,k],[-4.021,5.316,k],.063)
    w.line(wire,.014,[[-4.033,5.311,k],[-3.903,5.237,k],[-3.94,5.035,k],[-3.931,4.95,k],[-4.018,4.93,k]])
  }
  for(const s of [-1,1]){
    let edge=s<0?12.87:14.71
    for(let i=0;i<5;i++){
      const depth=4.58+2.12*rnd()
      house(w,s*(4.08+rnd()*.57),-edge-depth*.5,depth,4.52+2.45*rnd(),i===1?paper:ivory,rnd,i===0&&s<0)
      edge+=depth+.07+rnd()*.76
    }
  }
  w.finish()
  // Recede down a second slope behind the crest. The upper floors stay
  // pale with just the alternating eaves and utility details picked out.
  const far=workshop(scene,'White city')
  const chalkLine=ink('#473b37')
  const building=(x,z,width,h,kind)=>{
    const a=width*.5
    const f=face(x,0,z+2.01)
    const trace=(pts,r=.035,d=.08)=>far.trace(chalkLine,r*1.61,f,pts,d)
    const gutter=.33+rnd()*.48
    far.box(paper,x,h*.5-1,z,width,h+2,4.02)
    far.box(ivory,x,h-.145,z+2.075,width+.16,.23,.18)
    trace([[-a,h-.29],[-a*.62,h-.33],[a*.74,h-.27],[a,h-.28]],.041,.185)
    trace([[-a+.11,h-.41],[-a+.1,h*.6],[-a+.15,h*.35],[-a+.135,-.52]])
    if(kind===0){
      // Pitched tile roof, narrow gable and horizontal shutters.
      far.shell(ivory,[[-a-.33,h],[a+.31,h],[.32,h+1.26]],[face(x,0,z-2.21),face(x,0,z+2.23)])
      far.line(sooty,.048,[[x-a-.31,h,z+2.239],[x+.32,h+1.27,z+2.239],[x+a+.3,h-.01,z+2.239]])
      for(let j=0;j<4;j++)trace([[-.23,h+.216+j*.12],[.61,h+.247+j*.12]],.024,.29)
    }else{
      // Roof tank, antenna, and an intermittently broken parapet.
      const side=(rnd()-.5)*a
      far.box(paper,x+side,h+.622,z,.93,1.244,1.31)
      far.box(ivory,x+side,h+1.21,z,1.21,.14,1.52)
      far.rod(steel,[x-a*.68,h,z],[x-a*.68,h+1.73,z],.047)
      if(rnd()>.4){
        far.line(sooty,.049,[[x-a*.68,h+1.56,z],[x-a*.69,h+2.66,z],[x-a*.7,h+3.05,z]])
        for(let j=0;j<3;j++){
          const y=h+2.19+j*.318,k=x-a*.692
          far.line(sooty,.036,[[k-.54+j*.09,y,z],[k+.489-j*.096,y+.051,z]])
        }
      }
    }
    for(let y=h-1.14;y>.81;y-=1.67){
      if(kind===1){
        // Shallow balcony slabs over dark, recessed windows.
        far.box(ivory,x+.09,y-.195,z+2.253,width-.56,.37,.473)
        trace([[-a+.41,y-.04],[-.65,y+.038],[a-.54,y-.013],[a-.19,y-.021]],.045,.516)
        trace([[-a*.74,y-.366],[a-.15,y-.371]],.029,.517)
        if(rnd()>.3)trace([[-a+.43,y+.01],[-a+.4,y+.431],[-a+.913,y+.43]],.032)
      }else{
        const windows=kind===0?2:3
        for(let k=0;k<windows;k++){
          const v=(k+.5)*width/windows-a
          if(rnd()<.14)continue
          far.box(rnd()<.19?steel:ivory,x+v,y-.16,z+2.065,.691,.691,.167)
          trace([[v-.35,y-.46],[v-.34,y+.194],[v+.302,y+.208],[v+.336,y+.013]],.032,.168)
          if(rnd()<.7)trace([[v-.366,y-.51],[v+.367,y-.498]],.028,.178)
        }
        if(rnd()<.7)trace([[-a+.043,y-.726],[-a+.96,y-.701],[a-.41,y-.74],[a+.025,y-.713]])
      }
    }
    if(h>4.8){
      far.box(ivory,x+gutter,2.68,z+2.132,1.32,.76,.35)
      for(let j=0;j<5;j++)trace([[gutter-.5,2.422+.105*j],[gutter+.09,2.437+.105*j]],.029,.371)
      trace([[gutter+.151,2.931],[gutter+.518,2.948],[gutter+.535,2.385]],.025,.375)
    }
  }
  for(let row=0;row<3;row++){
    for(let i=-5;i<=5;i++){
      if(row===0&&i===0)continue
      const offset=(rnd()-.5)*1.62
      const x=i*5.062+offset,z=-44-row*8.2-rnd()*2.11
      const h=(3.25+4.17*rnd()+row*4.81)*(1+.015*Math.max(0,x))*(i< -1?.75:1)+(i===2&&row===2?1.28:0)
      const width=3.51+rnd()*1.91
      building(x,z,width,h,row===0?Math.floor(rnd()*3):1+Math.abs(i+row)%2)
    }
  }
  building(.831,-48.81,4.8,3.39,0)
  building(3.6,-65.3,4.26,11.56,1)
  // Low shuttered shop opposite the junction.
  const corner=face(.778,0,-46.465)
  far.panel(ivory,corner,0,1.461,4.31,2.92,.037,0,.161)
  for(const x of [-1.94,-.682,.49,1.925])far.box(steel,.778+x,1.19,-46.352,.115,2.38,.16)
  far.box(steel,.778,2.419,-46.253,4.22,.192,.41)
  far.box(ivory,.778,1.32,-46.288,1.216,2.21,.211)
  far.trace(sooty,.049,corner,[[-.43,.323],[-.49,2.23],[.333,2.266]],.36)
  far.trace(sooty,.057,corner,[[-.31,2.746],[.995,2.737]],.28)
  far.trace(sooty,.049,corner,[[-1.82,1.632],[-.877,1.637]],.32)
  for(let j=0;j<6;j++)far.trace(scratch,.039,corner,[[-1.82,.2+j*.211],[-.881,.196+j*.211]],.33)
  far.trace(sooty,.042,corner,[[.73,.922],[1.823,.934]],.32)
  for(let i=0;i<3;i++){
    far.line(scratch,.042,[[-6.326,6.41+.16*i,-39],[-1.61,5.76+.137*i,-41.72],[3.36,5.85+.176*i,-42.72],[6.49,6.534+.253*i,-42.01]],4)
  }
  far.box(asphalt,0,-.16,-59.54,8,.261,19.94)
  far.box(grey,0,-.064,-40.446,17,.15,4.67)
  far.finish()
}


function walls(scene,rnd){
  const w=workshop(scene,'Retaining walls')
  const {box,line,rod}=w
  const limestone=wash('#fff7e9','#efe2d5',0), concrete=wash('#91a5be','#6a829b',0)
  const wallMesh=(x,near,far,h)=>new T.BoxGeometry(2,h+3,near-far,3,88,155).translate(x+Math.sign(x),h/2-1.5,(near+far)/2)
  // Broken cast shadows use pigment layers on the surface so their edges
  // never produce a second silhouette.
  gradient(scene,'West abutment',concrete,wallMesh(-4.235,3,-6.23,8.4),'#b0afa1',(x,y,z)=>[.61,0,-z-5.12+sin(y*3)*.17+sin(21*y)*.087])
  gradient(scene,'Sunlit limestone',limestone,wallMesh(3.985,4,-14.54,5.43),'#708399',(x,y,z)=>[.93,0,2.69*(5.37+z-y*.548+.34*sin(y*1.85)+.211*sin(y*4.12)+.058*sin(y*21.2+z*3.83)+.119*sin(z*5+y*7))])
  const west=-4.223,east=3.97
  // Two slung service wires sweep up from the ladder to the porcelain
  // insulators under the eaves. The underpass keeps its own faint hatch.
  const pin=[-4.101,3.107,-2.756]
  box(eaves,-4.16,3.09,-2.756,.178,.047,.081)
  rod(shutter,[-4.134,3.002,-2.756],[-4.013,3.132,-2.756],.018)
  for(let i=0;i<3;i++){
    const y=5.177+i*.091
    const z=-6.518-i*.16
    line(i===1?pen:wire,i===1?.008:.0057,[pin,[-4.075,3.253-i*.031,-3.239],
      [-4.055,3.541-i*.035,-3.82],[-4.066,4.081+i*.041,-4.69],[-4.025,4.73+i*.072,-5.856],[-4.048,y,z]],5)
    line(wire,.007,[[-4.068,y,z],[-4.011,y-.09,z-.019],[-4.055,y-.17,z-.064]])
  }
  line(scratch,.0052,[[-4.118,3.086,-2.478],[-4.061,3.121,-2.692],[-4.026,3.08,-2.79],[-4.05,3.106,-2.914]])
  const jointsInk=randomStream(4229)
  for(let j=0;j<26;j++){
    const z=-5.12-.04*j,h=4.451+.104*j*.26
    const d=.085+.242*jointsInk()
    line(j%5?scratch:wire,.0048+jointsInk()*.0018,[[west,h,z],[west,h+d*.57,z-.081],[west,h+d,z-.178]])
  }
  for(let i=0;i<22;i++){
    const z=-3.612-.101*i,y=.187+2.36*jointsInk()
    line(scratch,.0049,[[west,y-.068,z],[west,y+.029,z+.007],[west,y+.116,z+.032]])
  }
  for(const [y,z] of [[2.92,-4.68],[2.92,-2.38],[2.92,-6.17],[.56,-5.845],[3.661,-4.682]]){
    line(sooty,.0063,[[west,y-.067,z],[west,y-.041,z-.02],[west,y-.022,z+.039],[west,y+.019,z+.042],[west,y+.148,z+.02]])
  }
  const crack=(x,y,z,a,b,width)=>{
    const pts=[]
    const n=23
    for(let j=0;j<n;j++){
      const t=j/(n-1),d=(rnd()-.5)*width
      pts.push([x,y+a*t+b*d,z+b*t-a*d])
    }
    line(scratch,.0061,pts,2)
    const [u,v,k]=pts[14]
    line(sooty,.0072,[[u,v,k],[u,v+.014,k+.018],[u,v+.046,k+.036],[u,v+.087,k+.031],[u,v+.161,k+.042]])
  }
  crack(east,.08,-7.33,1.01,.19,.021)
  crack(east,1.06,-6.1,.32,.51,.038)
  crack(east,2.16,-7.32,.56,.55,.029)
  crack(west,.04,-5.63,1.36,-.13,.026)
  crack(west,3.21,-3.43,1.76,.15,.018)
  for(let i=0;i<32;i++){
    const y=.15+rnd()*.32,z=-1-rnd()*8
    const x=i%2?west:east
    line(sooty,.006,[[x,y-.098,z+.044],[x,y,z+.03],[x,y+.035,z],[x,y+.124,z-.011]])
  }
  line(scratch,.007,[[east,1.15,-7.64],[east,1.16,-7.295],[east,1.23,-7.16],[east,1.62,-7.12],[east,1.6,-7.49],[east,1.39,-7.592]])
  // Apricot reflected light rakes the cap and the exposed concrete under it.
  const reflected=wash('#eabf95','#e3aa86',0,{seamInk:0})
  const joints=wall(3.967,0,0)
  w.plate(reflected,joints,[[-14.54,.081],[-11.76,.081],[-11.62,.43],[-11.75,1.48],[-11.37,1.63],[-11.59,2.14],[-10.98,3.22],[-10.43,3.47],[-8.93,4.63],[-8.65,5.399],[-14.53,5.399]])
  w.plate(reflected,joints,[[-6.37,5.383],[-6.55,5.221],[-6.19,4.922],[-5.66,4.963],[-5.48,5.163],[-5.63,5.212],[-5.43,5.359]])
  for(const [x,y,z] of [[east,3.26,-6.66],[east,3.27,-10.45],[west,.98,-6.17],[east,1.64,-11.38],[east,5.38,-7.21],[west,4.14,-2.38]]){
    for(let i=0;i<18;i++){
      const h=.042+rnd()*.078,a=.028+rnd()*.04
      const v=y+(rnd()-.52)*.44,t=z+(rnd()-.5)*.41
      w.ball(i%4?green:sage,[x,v,t],a*.86,h,a,6)
    }
  }
  const dry=ink('#4e5663')
  for(let i=0;i<37;i++){
    const y=5.56+rnd()*1.73,d=-3.42+rnd()*2.87
    line(dry,.007,[[west,y,d],[west,y+.073,d+.079],[west,y+.228,d+.29]])
  }
  for(let y of [2.92,5.83]){
    line(scratch,.009,[[west,y,-6.22],[west,y+.02,-4.43],[west,y-.02,-2.11],[west,y,.25]])
  }
  for(let z of [-2.38,-4.68,-6.17]){
    line(scratch,.009,[[west,-.6,z],[west,2.12,z+.025],[west,3.42,z],[west,7.95,z]])
  }
  for(let z of [-2.82,-6.66,-10.45,-13.68]){
    line(scratch,.008,[[east,-.5,z],[east,1.44,z+.021],[east,2.98,z-.028],[east,5.4,z-.04]])
  }
  line(scratch,.009,[[east,3.29,-14.49],[east,3.31,-9.8],[east,3.26,-6.66],[east,3.29,-3.48],[east,3.29,1]])
  for(let y of [5.55,6.48])box(ivory,3.967,y,-5.25,.089,.074,18.43)
  for(let z=-14.35;z<3;z+=.205)rod(steel,[3.967,5.39,z],[3.967,6.5,z],.021,6)
  for(const z of [-2.446,-3.146]){
    rod(glass,[-4.13,-1,z],[-4.13,8.4,z],.026)
    for(let y=.04;y<7;y+=.83)box(indigo,-4.158,y,z,.17,.072,.073)
  }
  for(let y=-.42;y<8;y+=.365)rod(glass,[-4.13,y,-2.446],[-4.13,y,-3.146],.022)
  for(let j=0;j<5;j++){
    const z=-4.091-j%3*.433,x=-3.998+(j%2)*.04,y=height(z)+.246+.333*Math.floor(j/3)
    box(j%2?steel:clay,x,y,z,.357,.315,.412,.12)
    for(let i=0;i<4;i++){
      const v=z-.16+i*.097
      rod(i%2?shade:eaves,[x,y+.111,v],[x,y+.251,v],.038)
      rod(steel,[x,y+.223,v],[x,y+.293,v],.021)
    }
    box(indigo,x+.182,y+.055,z,.015,.113,.34,.12)
    box(indigo,x,y+.055,z+.209,.317,.122,.012)
    for(let i=0;i<4;i++)box(steel,x-.12+.081*i,y+.055,z+.22,.025,.136,.012)
    line(wire,.008,[[x+.191,y-.121,z-.191],[x+.191,y-.128,z+.009],[x+.191,y-.169,z+.194]])
    line(wire,.009,[[x+.177,y-.121,z+.209],[x,y-.121,z+.209],[x-.174,y-.122,z+.209]])
    for(let i=0;i<5;i++)box(steel,x+.197,y+.055,z-.17+.082*i,.015,.126,.021)
  }
  w.finish()
}

function crowns(scene,rnd){
  const pivot=vec(4.1,5.6,-7.2)
  const trees=new T.Group()
  trees.name='Wind in the camphor trees'
  trees.position.copy(pivot)
  scene.add(trees)
  const w=workshop(trees,'Crown')
  const leaf=(m,x,y,z,a,b,c,n=16)=>{
    const g=new T.SphereGeometry(1,n,n-2)
    const p=g.attributes.position
    const seed=rnd()*40
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),t=p.getZ(i)
      const k=1+.11*sin(seed+8*u+5*v)*sin(seed+9*t+4*v)+.083*sin(22*t+7*u)*cos(21*v+7*t)+.068*sin(42*u+32*t+17*v)+.042*sin(127*v+51*u+41*t)
      p.setXYZ(i,u*k,v*k,t*k)
    }
    g.computeVertexNormals()
    w.add(m,g.scale(a,b,c).translate(x-pivot.x,y-pivot.y,z-pivot.z))
  }
  for(let i=0;i<21;i++){
    const z=-4.66-i*.516
    const x=4.82+.31*cos(i*2.15), y=7.29+.52*rnd()
    leaf(shade,x,y,z,1.34,1.29,1.48,31)
    leaf(green,x-.71,y+.28,z+.25,1.57,1.09,1.18,32)
    for(let j=0;j<12;j++){
      const k=x-1.24-rnd()*.62, h=y-.34+rnd()
      leaf(j%2?green:sage,k,h,z,.38,.41,.51)
    }
  }
  for(let [x,y,z,a,b,c] of [[1.87,7.94,-6.8,1.57,.71,1.07],[.57,8.34,-7.01,1.45,.73,1.03],[-4.38,8.35,-6.12,1.88,.77,1.41]]){
    leaf(shade,x,y,z,a,b,c,53)
    leaf(green,x-.11,y+.23,z+.48,a,b*1.14,c,57)
    for(let j=0;j<42;j++){
      const t=rnd()*2*PI
      leaf(j%7?green:sage,x+a*.85*cos(t),y-.173+b*.58*sin(t),z+c*.81,.19+.15*rnd(),.15,.19,12)
    }
  }
  // Ivy spills below the iron railing, darkest along the underside.
  for(let j=0;j<11;j++){
    const z=-9.58-j*.425
    const len=.68+j*.17+1.14*rnd()
    leaf(shade,3.691,5.64-len*.49,z,.46,len*.69,.61,35)
    leaf(sage,3.39,5.77-len*.46,z+.23,.491,len*.69,.53,42)
    for(let i=0;i<33;i++)leaf(i%5?sage:green,2.82+rnd()*.63,5.96-rnd()*len,z+.79*rnd(),.139,.23,.21,11)
    for(let i=0;i<14;i++){
      const y=5.92-rnd()*len
      const x=2.87+rnd()*.42
      const m=i%4?shade:green
      const a=.041+rnd()*.047
      for(let k=0;k<4;k++)leaf(m,x+a*k*.63,y+a*(k-2)*.57,z+.74+.09*rnd(),a,.085+.116*rnd(),.096,9)
    }
  }
  w.finish()
  return trees
}

function vending(scene,rnd){
  const machine=new T.Group()
  machine.name='Vending machine'
  const w=workshop(machine,'Cold drinks')
  const {box,rod,trace,panel,line}=w
  const x=-3.798,z=-7.14
  box(red,x,1.006,z,.704,1.856,1.25)
  const side=face(x,.997,z+.637)
  for(let i=0;i<7;i++){
    const a=.493-i*.079,b=.026+.017*rnd()
    trace(sooty,.008,side,[[-.15,a],[-.123,a+.031],[.121,a-.007],[.136,a-.029],[-.132,a-.014],[-.15,a]],.008)
    trace(scratch,.008,side,[[-.131,a-.013],[.1,a-.019]],.009)
    trace(chalk,.006,side,[[-.117,a+b],[.055,a+.011]],.011)
  }
  for(let j of [-.33,.319]){
    trace(sooty,.008,side,[[j,-.88],[j,-.48],[j+.007,.29],[j,.85]])
  }
  trace(sooty,.008,side,[[-.32,.881],[-.152,.877],[.315,.884]])
  trace(wire,.008,side,[[-.211,-.78],[-.201,-.6],[-.201,-.53],[-.072,-.542]])
  for(const a of [-.414,.691]){
    trace(sooty,.007,side,[[-.293,a],[-.266,a+.035],[-.236,a+.011],[-.241,a-.024],[-.289,a-.008]])
  }
  const f=wall(x+.357,0,z,1)
  panel(orange,f,0,.984,1.19,1.872,.018,.024)
  panel(ivory,f,0,1.435,1.076,.947,.034,.025)
  trace(sooty,.007,f,[[-.536,.904],[-.542,1.404],[-.539,1.894],[-.491,1.91],[.316,1.909],[.537,1.901]],.061)
  const colors=[cobalt,ivory,green,orange,red]
  for(let j=0;j<3;j++){
    box(eaves,x+.4,1.001+j*.317,z,.054,.032,1.046)
    for(let i=0;i<9;i++){
      const a=z-.456+i*.112+.009*(rnd()-.5)
      const y=1.052+j*.317+.027*rnd()
      rod(colors[Math.floor(rnd()*colors.length)],[x+.388,y,a],[x+.388,y+.216,a],.046)
      box(rnd()>.36?ivory:orange,x+.437,y+.142,a,.014,.052,.077)
      line(sooty,.0063,[[x+.439,y+.022,a-.046],[x+.442,y+.14,a-.041],[x+.436,y+.209,a-.04]])
      box(rnd()<.7?red:cobalt,x+.436,y-.054,a,.016,.026,.068)
    }
  }
  panel(indigo,f,.307,.724,.312,.308,.044)
  panel(glass,f,.289,.644,.206,.071,.055)
  rod(steel,[x+.405,.649,z-.482],[x+.423,.649,z-.482],.055,13)
  panel(ivory,f,.334,.77,.19,.064,.051)
  panel(grey,f,-.169,.743,.461,.195,.045)
  panel(ivory,f,-.155,.733,.312,.112,.056)
  for(let i=0;i<3;i++)trace(sooty,.006,f,[[-.29,.704+i*.033],[-.18,.701+i*.032],[-.11,.702+i*.033]],.063)
  panel(indigo,f,-.029,.38,.841,.172,.055)
  panel(clay,f,-.032,.364,.754,.096,.061)
  trace(sooty,.009,f,[[-.556,.08],[-.563,1.01],[-.561,1.85]],.032)
  trace(sooty,.012,f,[[-.56,.173],[-.457,.148],[.425,.154],[.596,.175]],.033)
  w.finish()
  for(const mesh of machine.children)mesh.geometry.translate(-x,0,-z)
  machine.position.set(x+.037,0,z+.084)
  machine.rotation.y=-.203
  scene.add(machine)
  const feet=workshop(machine,'Feet')
  for(const u of [-.254,.254])for(const v of [-.51,.511])feet.box(eaves,u,.044,v,.096,.086,.126)
  feet.finish()
  const bin=workshop(scene,'Recycling bin')
  bin.box(glass,-3.72,.411,-8.37,.41,.693,.495)
  for(let j=0;j<7;j++)bin.box(grey,-3.494,.34,-8.575+j*.068,.033,.473,.027)
  bin.box(grey,-3.72,.799,-8.37,.47,.09,.558)
  bin.finish()
}

function van(scene){
  const vehicle=new T.Group()
  vehicle.name='Milk van'
  scene.add(vehicle)
  const w=workshop(vehicle,'Milk van')
  const {box,rod,panel,shell,trace}=w
  const x=-2.759,z=-15.73
  const map=face(x,0,z)
  const bonnet=(u,v,d=0)=>[x-u,v,z-3.756-.105*v/.78-d]
  const enamel=wash('#f5ede1','#bbbccc')
  const cross=[[-.791,.231],[.787,.231],[.806,1.02],[.716,1.824],[.615,1.897],[-.613,1.897],[-.73,1.811],[-.805,1.028]]
  shell(enamel,cross,[0,-.71,-2.936,-3.756].map((d,i)=>(u,v)=>[x+u,v*(i===3?.78:1),z+d-.105*(i===3?v:Math.max(0,v-1))]))
  box(eaves,x,.298,z-3.819,1.565,.162,.161)
  w.plate(glass,bonnet,[[-.681,.889],[.675,.889],[.625,1.284],[.52,1.352],[-.526,1.351],[-.634,1.295]],.017,.051)
  trace(sooty,.012,bonnet,[[-.681,.889],[-.659,1.206],[-.54,1.35],[.49,1.35],[.618,1.28],[.67,.91]],.039)
  trace(wire,.009,bonnet,[[-.672,.876],[.081,.862],[.676,.886]],.041)
  for(let j=0;j<4;j++)panel(eaves,bonnet,0,.511+.058*j,.934,.029,.021)
  panel(steel,bonnet,0,.333,.444,.213,.161)
  for(let s of [-1,1]){
    const side=(u,v,d=0)=>[x+s*(.808+d-.104*Math.max(0,v-1)),v,z-u]
    panel(ivory,bonnet,s*.635,.62,.227,.18,.038)
    panel(orange,bonnet,s*.729,.62,.047,.141,.046)
    trace(wire,.011,bonnet,[[s*.083,.85],[s*.28,.919],[s*.537,.942]],.042)
    trace(wire,.009,side,[[.032,1.748],[1.331,1.756],[2.856,1.747],[3.656,1.389]],.021)
    trace(wire,.008,side,[[1.492,1.699],[1.45,1.47],[1.45,.438],[1.672,.328],[2.44,.347],[2.514,.578]],.032)
    trace(scratch,.01,side,[[1.471,.28],[1.503,.897],[1.492,1.57]],.014)
    trace(scratch,.012,side,[[.087,.925],[1.612,.935],[2.611,.912]],.022)
    trace(sooty,.011,side,[[.081,.981],[1.263,.966],[1.963,.972],[2.658,.97]],.023)
    w.plate(glass,side,[[2.738,1.051],[3.618,1.052],[3.581,1.318],[2.895,1.658],[2.748,1.632]],.006,.021)
    panel(eaves,side,1.701,.832,.186,.048,.012,.017)
    for(let a of [-.59,-2.91]){
      rod(coal,[x+.64*s,.306,z+a],[x+.829*s,.306,z+a],.306,24)
      rod(steel,[x+.827*s,.306,z+a],[x+.846*s,.306,z+a],.172,16)
      rod(grey,[x+.846*s,.306,z+a],[x+.852*s,.306,z+a],.084,16)
      for(let i=0;i<6;i++){
        const t=2*PI*i/6
        w.ball(eaves,[x+.848*s,.306+.12*sin(t),z+a+.12*cos(t)],.015,.019,.019,6)
      }
      trace(wire,.011,side,Array.from({length:15},(_,i)=>[-a-.343*cos(i*PI/14),.281+.351*sin(i*PI/14)]),.031)
    }
    panel(red,map,.692*s,.664,.136,.323,.04,.036)
    for(let j=0;j<2;j++)box(glass,x+.765*s,1.373,z-.82-j*1.28,.061,.627,1.127,0,0,.105*s)
    box(eaves,x+.859*s,1.272,z-2.628,.147,.215,.25)
  }
  panel(glass,map,0,1.379,1.327,.707,.029,.084,.161)
  panel(grey,map,0,.586,.385,.213,.031)
  panel(ivory,map,0,.584,.338,.154,.043)
  for(const m of [-.126,-.068,.011,.089])trace(sooty,.012,map,[[m,.518],[m,.586],[m+.012,.58]],.052)
  trace(sooty,.012,map,[[-.29,1.105],[.041,1.153],[.247,1.163]],.044)
  trace(wire,.01,map,[[-.167,1.067],[-.025,1.152],[.039,1.158]],.051)
  trace(scratch,.008,map,[[-.62,.417],[-.51,.409],[.594,.414]],.048)
  box(eaves,x,.314,z+.05,1.612,.122,.176)
  for(const a of [-.719,.719]){
    trace(sooty,.015,map,[[a,.37],[a+.006,1.04],[a*.898,1.766],[a*.729,1.807],[0,1.814]],.038)
    trace(wire,.012,map,[[a,.659],[a*.689,.656],[a*.265,.683]],.049)
    trace(wire,.017,map,[[a*.832,1.037],[a*.84,1.571],[a*.71,1.699],[.04,1.703]],.053)
    trace(eaves,.014,map,[[a,.766],[a*.954,.709]],.061)
    trace(wire,.014,map,[[a*.991,.849],[a*.83,.913],[a*.694,.913]],.066)
    box(ivory,x+a*.956,.693,z+.044,.104,.036,.018)
  }
  w.finish()
  vehicle.children.find(m=>m.material===coal).name='Tyres'
}

function utility(scene){
  const w=workshop(scene,'Overhead')
  const {rod,box,line}=w
  const x=-3.29,z=-9.481
  const at=(y,u=0,d=0)=>[x+.047*y+u,y,z-.071*y+d]
  rod(steel,at(0),at(9.919),.121,16)
  const rnd=randomStream(8409)
  const mast=(y,u=0,d=0)=>[-3.51+.014*y+u,y,-27.721+d]
  rod(steel,mast(0),mast(9.37),.147)
  for(let y of [4.7,5.44,6.06,7.1,8.87]){
    box(eaves,...mast(y,.37),2.16,.123,.159)
    rod(steel,mast(y-.47),mast(y,.91),.051)
    for(let x of [-.46,.07,.56,1.27]){
      rod(steel,mast(y,x),mast(y+.41,x),.056)
      rod(ivory,mast(y+.16,x),mast(y+.31,x),.089)
      if(y>6)line(wire,.017,[mast(y+.41,x),[-3.5+x,y-.466,-31.5],[-3.86+x,y+.286,-40.6]],5)
    }
  }
  rod(grey,mast(4.8,.437),mast(5.91,.437),.24)
  for(const y of [1.46,3.36,5.15,5.93,7.56]){
    const k=.026+rnd()*.177
    rod(steel,at(y),at(y+.006,-.21),.032)
    line(sooty,.013,[at(y+.043,-.212,.019),at(y,.012,.159),at(y-.034,.121,.081)])
    line(wire,.009,[at(y-.037,-.109,.089),at(y-.087,-.044,.126),at(y-.103,.089,.13)])
    line(scratch,.007,[at(y+.104,-.05,.119),at(y+.228,-.058,.117),at(y+.267+k,.005,.137)])
  }
  for(let i=0;i<4;i++){
    const u=-.213+i*.023,k=5.13-rnd()*.214
    line(wire,.014,[at(6.98,u,.173),at(6.46,u-.035,.194),at(5.34,u-.015,.158),at(k,.027,.146),at(k+.04,.182,.183),at(k+.36,.17,.018)],5)
  }
  line(wire,.013,[at(5.13,-.072,.127),at(4.88,-.152,.14),at(4.63,-.157,.121),at(4.61,-.045,.128)])
  for(let j=0;j<5;j++){
    const a=.41+.086*j
    line(wire,.012,[at(6.57,.3,.16),at(6.83,.312,.22),at(6.96,a,.31),at(6.75,a+.13,.22),at(6.19,.2,.17),at(6.14,.5,.021)],6)
  }
  for(let y of [2.34,3.57,4.16,4.9,5.92,6.59,7.03,7.21,8.44,9.21])rod(eaves,at(y),at(y+.068),.136)
  for(let [y,a,b] of [[5.721,-.51,1.05],[7.14,-.36,.93],[8.97,-.2,1.179]]){
    box(steel,...at(y,(a+b)/2),b-a,.137,.108)
    rod(steel,at(y-.53),at(y,.79),.031)
    for(let j=0;j<4;j++){
      const u=b-.31*j
      rod(indigo,at(y,u),at(y+.241,u),.028)
      for(let k=0;k<3;k++)rod(ivory,at(y+.096+k*.048,u),at(y+.127+k*.048,u),.055)
      const p=at(y+.25,u)
      line(pen,.014,[p,[u-3.07,y-.42,-13],[u-3.12,y-.54,-15.5],mast(y-.13,u)],6,false)
      if(y>8)line(pen,.012,[p,[u-3.07,y-.35,-7],[u-3.46,y-.54,-4],[u-3.53,y+.02,3]],6,false)
    }
  }
  for(const u of [-.296,.361]){
    rod(steel,at(5.82,u),at(6.61,u),.223,16)
    for(let y of [5.84,6.42,6.63])line(sooty,.013,[at(y+.028,u-.222),at(y-.027,u-.131,.214),at(y-.016,u+.072,.253),at(y+.027,u+.212,.126)],4)
    line(wire,.017,[at(5.813,u-.194,.183),at(6.201,u-.19,.171),at(6.572,u-.189,.211)])
    for(let k=0;k<3;k++)rod(ivory,at(6.53+.057*k,u),at(6.565+.057*k,u),.24)
    line(sooty,.017,[at(6.67,u),at(6.9,u+.19),at(6.87,u+.23),at(6.74,u+.23),at(7.21,u+.27)])
  }
  for(let j=0;j<4;j++){
    line(wire,.013,[at(7.215+j*.118,.15),[-4.58,6.65+j*.171,-8.22],[-5.9,6.37+j*.11,-7.41],[-8.1,6.89+j*.11,-6.03]],6)
    line(wire,.013,[at(7.22+j*.13,.1),[.42,6.747+j*.158,-8.23],[4.97,7.731+j*.269,-7.65],[7.3,8.891+j*.34,-7.142]],6)
  }
  line(wire,.014,[[-3.93,4.02,-14.01],[.73,4.18,-9.69],[2.86,4.79,-8.01],[4.01,5.65,-7.33]],8)
  rod(steel,[-3.13,0,-8.08],[-3.13,3.422,-8.08],.036)
  for(let [y,m] of [[2.096,cobalt],[3.179,paper]]){
    rod(red,[-3.13,y,-8.079],[-3.13,y,-8.012],.215,28)
    rod(m,[-3.13,y,-8.014],[-3.13,y,-8.002],.171,28)
  }
  rod(red,[-3.263,2.23,-7.98],[-2.993,1.965,-7.98],.022)
  for(let i=0;i<4;i++){
    const y=7.014+i*.111
    line(sooty,.014,[at(7.234+i*.076,-.11),[-4.12,y-.732,-7.081],[-5.12,y-.271,-4.138],[-5.67,y+.249,-2.311]],6)
    const a=1.18+i*.243
    line(wire,.014,[at(8.96,-.062+i*.251),at(8.21,.025+i*.198,.19),at(7.58,.16+i*.123,.224),at(7.04,.29+i*.115,.2)],4)
    line(sooty,.012,[[-4.18,a+3.48,-6.46],[-4.05,a+2.98,-7.902],[-3.83,a+3.37,-9.15],at(4.917,-.064)],5)
  }
  for(let y of [2.29,3.62,4.58]){
    const o=at(y,-.136)
    line(scratch,.013,[o,at(y+.321,-.136),at(y+.396,-.084),at(y+.471,-.123)])
  }
  const f=face(-3.13,3.179,-7.987)
  w.trace(ink('#485687'),.014,f,[[-.11,.048],[-.081,.088],[-.035,.067],[-.035,.02],[-.117,-.081],[-.022,-.079]])
  w.trace(ink('#485687'),.017,f,[...rect(.067,0,.091,.169,.049),[.115,.021]],.009,2,false)
  w.finish()
}

export function uphill(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(63,1456/816,.045,270)
  const target=vec(0,.72+Math.tan(.34)*9.5,-9.5)
  camera.position.set(0,.72,0)
  camera.lookAt(target)
  const sky=new T.Mesh(new T.SphereGeometry(132,52,32),cerulean)
  sky.name='June sky'
  scene.add(sky)
  const rnd=randomStream(2471)
  street(scene,rnd)
  neighbourhood(scene,rnd)
  walls(scene,rnd)
  const trees=crowns(scene,rnd)
  vending(scene,rnd)
  van(scene)
  utility(scene)
  function update(t){
    const beat=2*PI*t/12
    trees.rotation.z=.008*sin(beat*2)+.003*sin(beat*5)
    trees.rotation.x=.004*sin(beat*3)
  }
  return {scene,camera,target,update,loopSeconds:12}
}
