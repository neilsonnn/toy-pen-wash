import {
  V,tau,group,cyl,box,band,vertical,ring,face,nib,pipe,cable,fabric,random,jitter,
  mix,curve,pen,thin,slate,steel,metal,ivory,red,blue,black,wash,ink,paint
} from './hillside-kit.js'
import {text} from './drawing-kit.js'
import {glazeColor,paintLayers,layerColors} from './paint.js'

const {sin,cos}=Math
// Bilinear, world-space value noise. Reuses the same fixed pigments for
// extensions of the road without introducing a repeating painted stripe.
const grain=(x,z)=>{
  const h=sin(x*152.3+z*39.1)*13481.381
  return 2*(h-Math.floor(h))-1
}
function bloom(x,z){
  const i=Math.floor(x),j=Math.floor(z)
  const u=curve(0,1,x-i),v=curve(0,1,z-j)
  return mix(mix(grain(i,j),grain(i+1,j),u),mix(grain(i,j+1),grain(i+1,j+1),u),v)
}
const pale=paint('#f4e5dc',{wash:'#f8efe5',washStrength:.96,spec:0,ink:false})
const salt=wash('#95b8dc',1)

export function asphaltWash(surface,frequency=1){
  // Pooled indigo in the gutter and the lifted streaks left behind
  // by a second pass of a damp flat brush, continuous in road space.
  paintLayers(surface.geometry,(x,y,z)=>{
    x*=frequency
    z*=frequency
    const run=z+.048*x+16*bloom(.031*x,.021*z)
    const grit=.18*bloom(x*.099,run*.067)
    const tide=.55*bloom(.019*x,.019*run)+.36*bloom(.036*x,.042*run)+grit
    const broad=.17+curve(-13,41,x+8*sin(.045*z))*1.31
    const lift=curve(.32,.96,bloom(.028*x,.022*run)+grit)
    const ripple=curve(.49,1.03,bloom(.022*x,.089*run)-grit)
    const pool=.8*broad+.69*tide-.11*lift
    return [pool,.04,2,.26*pool-.16*ripple-.17*lift]
  })
  layerColors(surface,'#322d52',.59,'#394774',.11)
  glazeColor(surface,'#282c57',.94)
}

// The paint follows the road mesh and both curbs are built from full
// kerbstones. Edge wear on the dashed stripe lives on the asphalt.
export function street(root){
  const asphalt=paint('#586e92',{region:'set',shadow:'#495984',spec:0,ink:false})
  const surface=fabric(root,asphalt,106,350,(u,v)=>V((u-.5)*586,0,1480-v*2860))
  surface.userData.animated=true
  asphaltWash(surface)
  for(let z=-682;z<1450;z+=424){
    // The first bit of each painted dash has worn back to a thin tip.
    const width=v=>3.4+3.8*curve(0,.32,v)-.43*cos(v*34)+.44*sin(v*156)
    const offset=(u,v)=>(u*2-1)*width(v)+.023*(z+257*v-160)+
      sin(v*45+u*10)*.23+sin(v*78+u*43)*.35+sin(v*104+u*153)*.27
    fabric(root,pale,1,67,(u,v)=>V(offset(u,v),.13,z+257*v))
    for(let edge=0;edge<=1;edge++){
      const edgePath=Array.from({length:55},(_,i)=>V(offset(edge,i/54),.17,z+257*i/54))
      nib(root,edgePath,.156)
    }
  }
  box(root,pale,-174,.07,157,6.7,.12,1880)
  for(const s of [-1,1]){
    const curb=wash(s===1?'#8e9eb5':'#9eafc7',.9)
    box(root,curb,217*s,1.9,270,64,3.8,2260)
    for(let z=-850;z<1400;z+=66){
      box(root,curb,s*189,2.15,z+33,8,4.27,65.88)
      nib(root,[[185*s,4.43,z],[185*s,4.43,z+66]],.36)
      nib(root,[[192*s,4.43,z],[192*s,4.43,z+66]],.29)
      nib(root,[[185*s,4.43,z],[192*s,4.43,z]],.32)
      const wear=sin(z*.36)
      if(wear<.51)nib(root,[[185*s,3.9,z+8],[184.4*s,3.7,z+13],[185*s,3.83,z+18],[185*s,4,z+39+wear*8]],.33)
      if(wear>-.17)nib(root,[[187*s,4.34,z+3],[188*s,4.43,z],[188.2*s,4.33,z-4],[186*s,4.31,z-6]],.24)
    }
  }
}

// Monolithic concrete pours. Fine and broad marks use the same joint
// positions. Ivy shares the crack, down to each leaf stem.
const crackHeight=z=>197+.21*Math.min(133,z)+4*sin(.026*z)+1.8*sin(.062*z)
export function retaining(root,side){
  const right=side===1
  const near=893,end=right?-470:86,w=near-end,h=right?333:443
  const x=right?242:-244
  const base=right?pale:salt
  const p=(z,y,lift=0)=>V(x-side*lift,y,z)
  const f=face(root,x,h,right?end:near,-side*tau/4)
  // Solid mass below and behind the wall, with a recessed return.
  f.tile(0,0,w,h+3,-.46,base,337,.47)
  const plaster=right?paint('#fffdf6',{spec:0,shadow:'#fffdf6',region:'set'}):salt
  const finish=fabric(root,plaster,Math.ceil(w/3.5),129,(u,v)=>p(mix(right?end:near,right?near:end,u),h*v))
  finish.userData.animated=true
  if(right){
    // Follow the broken boundary of the cool shadow up the sunlit concrete.
    const fault=z=>7+.66*(Math.min(115,z)+45)+73*curve(96,140,z)+10*curve(144,236,z)
      +3*sin(.093*z)+1.8*sin(.183*z)+sin(.41*z)+1.8*bloom(.133*z,11)
      +7*bloom(.081*z,17)*curve(202,94,z)
    paintLayers(finish.geometry,(x,y,z)=>{
      const broken=18*bloom(.039*y,.062*z)+9*bloom(.09*y,.08*z)
      const margin=-171+.68*y+2.01*Math.max(y-227,0)+19*sin(.021*y)+broken
      const edge=(fault(z)-y)*.31
      const warm=curve(margin+3,margin-10,z)
      const ochre=.53+.18*bloom(.02*y,.016*z)
      const streak=curve(.34,.69,bloom(.012*y,.17*z))
      const run=curve(.52,.9,bloom(.017*y,.24*z+.025*y))
      const load=mix(-.74,ochre,warm)
      return [1,.13+.21*streak,edge,edge>.12 ? .12*streak+.21*run : load]
    })
    layerColors(finish,'#647995',1,'#394f76',.35)
    glazeColor(finish,'#fccd91',.92)
    for(let z=-42;z<near-35;z+=37){
      nib(root,Array.from({length:18},(_,i)=>{
        const a=z+i*2
        return p(a,fault(a),.35)
      }),.34,thin)
    }
    for(let z=-306;z<near-67;z+=67){
      nib(root,Array.from({length:24},(_,i)=>{
        const a=z+i*2.9
        return p(a,crackHeight(a),.43)
      }),.52,thin)
    }
  }else{
    // The upper arris has a second, warmer pass. The lower wall,
    // brackets and ladder remain one uninterrupted blue wash.
    paintLayers(finish.geometry,(x,y,z)=>{
      const pool=.57+.29*bloom(.06*y,.04*z)
      const warm=curve(151,95,z+9*sin(.077*y)+16*bloom(.045*y,.1*z))
      return [0,0,0,pool*warm*curve(145,208,y)]
    })
    glazeColor(finish,'#dfb781',.97)
  }
  for(let z=end+(right?112:26);z<near;z+=143){
    for(let y=8;y<h-31;y+=43){
      if(right&&y>204&&z>153)continue
      const v=Math.min(h,y+42+jitter(2.3))
      nib(root,[p(z,y,.36),p(z+jitter(.74),mix(y,v,.46),.36),p(z,v,.36)],.39,thin)
      if(random()<.42)nib(root,[p(z,v-1,.37),p(z+2.3,v-2,.37),p(z+4,v-8,.37)],.39)
    }
    for(let y=13;y<h-18;y+=56){
      const a=z+random()*123
      if(a>near||random()<.21)continue
      if(random()<.47)nib(root,[p(a,y,.32),p(a+2,y-.86,.32),p(a+2.8,y-2,.32),p(a-.3,y-2.8,.32)],.33)
      else nib(root,[p(a,y,.5),p(a+.4,y-1.7,.5)],.33)
      if(random()<.37)nib(root,[p(a+1,y-.5,.32),p(a+1.3,y-5,.32)],.28)
    }
  }
  if(!right)for(const y of [84,168,291]){
    for(let z=end;z<near-20;z+=44){
      nib(root,[p(z,y,.37),p(z+17,y+jitter(1.1),.37),p(Math.min(near,z+42),y,.37)],.38,thin)
    }
  }
  // Spalling, hairline fractures and short failed pen starts along
  // the splash zone. They sit on the same vertical plane as the joints.
  const scar=(path,r=.34)=>nib(root,path.map(([z,y])=>p(z,y,.27)),r,thin)
  const step=right?49:37
  for(let z=end+17;z<near-25;z+=step*(1+.74*grain(z,17))){
    const length=7+3*sin(.132*z),angle=cos(z*.31)
    const h=5+Math.abs(cos(z*.58))*6
    scar([[z,h],[z+1,h-1],[z+4,h+2],[z+length,h],[z+length+3,h+.3]])
    if(angle<-.08)continue
    const k=grain(z,16)*11
    const crack=7+13*angle
    scar([[z,5],[z+.65,h+3],[z-1.2,h+.4*crack],[z+k*.36,h+.61*crack],[z+k,h+.83*crack],[z+k,h+crack]])
    if(k>1.8)scar([[z-.4,h+.4*crack],[z+4,h+.51*crack],[z+6,h+.81*crack]],.31)
    for(let j=0;j<3;j++)scar([[z+2*j,h],[z+1.5+j,h+2],[z+j*2.7,h+.6]],.31)
  }
  if(right){
    scar([[-277,4],[-282,46],[-272,83],[-271,141],[-273,162]])
    scar([[-163,4],[-163,38],[-157,66],[-158,113]])
    scar([[-160,117],[-160,146],[-161,158]])
    scar([[-163,196],[-162,239],[-157,251],[-160,284],[-161,315]])
    scar([[-166,287],[-165,278],[-164,271]])
    scar([[69,220],[65,238],[64,255],[61,274],[63,305],[61,326]])
    scar([[68,223],[67,249],[65,252],[66,267]])
    scar([[66,271],[65,292],[63,305]])
    scar([[98,315],[111,316],[116,314],[139,315]])
    scar([[-45,262],[-46,271],[-44,273],[-45,292]])
    scar([[-37,265],[-37,268],[-36,273]])
    scar([[-66,173],[-65,174],[-66,176],[-66,181]])
    scar([[-50,193],[-49,195],[-53,197],[-51,198]])
    scar([[-204,120],[-203,125],[-201,128],[-202,133]])
    scar([[-216,139],[-218,146],[-215,149],[-211,149],[-207,155]])
    scar([[121,73],[122,74],[126,72],[129,74],[132,73],[134,74]])
    scar([[138,74],[139,75],[140,73],[141,73],[140,71],[145,71]])
    scar([[178,142],[182,144],[184,143],[192,148],[194,148],[196,153]])
    scar([[185,144],[185,138],[184,132],[186,125]])
    scar([[103,63],[112,68],[119,69],[122,68],[130,71],[143,72],[154,77]])
    scar([[103,65],[110,69],[114,68],[115,74],[118,73]])
    scar([[143,72],[145,69],[144,61],[137,51],[137,43],[136,37]])
    scar([[145,74],[149,73],[148,77],[150,77],[151,73]])
    scar([[80,8],[82,8],[84,17],[89,28],[92,36],[104,38],[105,43],[112,47]])
  }else{
    scar([[111,75],[115,76],[116,74],[127,74],[140,72],[163,72],[172,73]])
    scar([[95,39],[95,73],[93,89],[97,96],[97,102],[105,106]])
    scar([[150,92],[153,91],[153,89],[154,91],[157,92],[167,92]])
    scar([[153,92],[159,89],[159,81],[161,78],[161,74]])
    scar([[109,158],[112,166],[110,175],[112,189],[110,194],[111,211]])
    scar([[112,166],[107,167],[105,171],[104,178]])
    scar([[108,88],[109,99],[110,101],[108,104],[111,103],[116,106]])
    scar([[133,54],[135,55],[135,57],[138,57],[139,55],[136,55]])
    scar([[147,57],[151,59],[153,58],[153,56],[165,56],[166,58]])
    scar([[139,83],[143,84],[144,86],[145,82],[146,81],[147,84],[148,87],[151,85]])
    scar([[145,82],[144,80],[145,77],[144,74],[145,72]])
    scar([[107,160],[112,156],[116,156],[118,153],[121,153]])
    scar([[116,156],[116,150],[117,148],[118,143]])
    scar([[121,243],[119,247],[122,251],[120,255],[123,261],[129,264]])
    scar([[118,218],[120,222],[120,227],[124,234],[127,236]])
    scar([[121,221],[125,232],[127,234]])
    scar([[88,156],[86,162],[90,168],[86,171],[87,179]])
    for(const [a,b] of [[149,135],[130,178],[168,128],[141,173],[175,155],[111,107],[143,121]]){
      scar([[a,b],[a+.75,b+1.1],[a+1.4,b+1],[a+1.1,b-.63],[a,b]],.34)
    }
  }
  // Formwork patches and small repaired voids.
  const patches=right?[[-9,64,35,33],[270,46,32,59]]:[[133,35,18,23],[190,166,16,21],[311,60,12,27]]
  for(const [z,y,b,a] of patches)nib(root,[p(z,y,.38),p(z+b,y,.38),p(z+b,y+a*.75,.38),p(z+b*.88,y+a,.38),
    p(z+1,y+a,.38),p(z,y,.38)],.42)
  box(root,base,x+side*9,h+1,(near+end)/2,22,3,w)
  // The pale edge of each square upright breaks the dark wash behind
  // the fence. Keep gaps open between the rails and the coping.
  const rail=right?wash('#ffe9cf',1):steel
  const rise=right?57:47,spacing=right?16.5:17.5
  for(let z=end+4;z<near;z+=spacing){
    const n=Math.min(z+spacing,near)
    const post=right&&((z-end-4)/spacing)%5===0
    box(root,rail,x+side*4,h+rise*.5,z,2.1,rise,post?3.1:1.66+.39*grain(z,33))
    box(root,pale,x+side*4,h+3,z,5,3,5)
    if(right){
      nib(root,[p(z,h+rise,-2.6),p(n,h+rise,-2.6)],.51,pen)
      nib(root,[p(z-.94,h+5,-2.3),p(z-.88,h+28,-2.4),p(z-1,h+rise-1,-2.2)],.48)
      nib(root,[p(z,h+3,-1.4),p(z+3,h+6,-1.6),p(n,h+6,-1.6)],.47)
      if(grain(z,41)>.06){
        nib(root,[p(z+1,h+43,-1.96),p(z+3.4,h+47,-1.95),p(z+3,h+52,-2)],.44,thin)
        nib(root,[p(z+1,h+3,-1.6),p(z+3,h+7,-1.71),p(z+1,h+10,-1.76)],.56)
      }
      if(post){
        nib(root,[p(z+3,h+6,-2),p(z+3,h+17,-2.1),p(z+8,h+6,-2)],.54)
        nib(root,[p(z,h+rise-7,-2.1),p(z+2,h+rise-7,-2),p(z+2,h+rise-4,-2)],.53)
        pipe(root,[p(z,h+4,-3),p(z,h+rise,-3)],1.8,rail)
        nib(root,[p(z+1,h+6,-1),p(z+.9,h+rise,-1)],.42,thin)
      }
    }
    if(!right)nib(root,[p(z-1,h+2,-2.63),p(z-1,h+rise,-2.63)],.43)
  }
  for(const y of [h+6,h+rise-3,h+rise]){
    pipe(root,[p(end,y,-4),p(near,y,-4)],1.4,rail)
    if(right)nib(root,[p(end,y-1,-2.66),p(near,y-1,-2.66)],.45)
  }
  if(!right){
    // Follow the drip edge on the upper pour with broken strokes.
    box(root,salt,x+4,302,(end+near-14)/2,10,20,w+14)
    box(root,salt,x+4.5,312,(end+near-14)/2,12,3.4,w+15)
    for(let z=end;z<near-32;z+=34){
      nib(root,[p(z,292,9.1),p(z+6,292,9.1),p(z+31,292.7,9.1)],.41)
      nib(root,[p(z,311,10.6),p(z+12,311.5,10.7),p(z+32,310.7,10.6)],.51)
      nib(root,[p(z+4,313,10.7),p(z+17,313,10.7)],.34,thin)
    }
    nib(root,[p(72,291,9.4),p(84,292,9.5),p(97,292.4,9.4)],.54)
    nib(root,[p(72,292,9.4),p(72,309,9.4),p(74,311,9.4)],.5)
    for(const z of [78,81,84,88])nib(root,[p(z,311,9.4),p(z+2,305,9.3)],.32,thin)
    const inner=198,outer=222
    for(const z of [inner,outer]){
      pipe(root,[p(z,4,13),p(z,h+12,13),p(z,h+21,12),p(z,h+21,-7),p(z,h+1,-12)],1.1,salt,true)
      for(const offset of [-1,1])nib(root,[p(z+offset,4,14),p(z+offset,145,14),p(z+offset,h+10,14)],.37)
      for(let y=11;y<h;y+=57){
        pipe(root,[p(z,y,1),p(z,y,13)],1.25,salt)
        box(root,salt,x+1,y,z,2,6,6,.48)
        for(const dy of [-1.6,1.6])vertical(root,salt,x+2.3,y+dy,z,.64,1.7,8)
        nib(root,[p(z-2,y-2,2),p(z-2,y+2,2),p(z+1,y+3,2)],.35)
        nib(root,[p(z,y-1,13),p(z,y-1.17,3),p(z+1,y-2,2.3)],.36)
        nib(root,[p(z-1,y+1,13),p(z-1,y+1,3)],.32)
        band(root,pen,x+13,y-1.76,z,1.22,.33,12)
      }
    }
    for(let y=7;y<h;y+=14.1){
      pipe(root,[p(inner,y,13),p(outer,y,13)],.79,salt)
      nib(root,[p(inner,y-.77,13.6),p(outer,y-.83,13.6)],.33)
      nib(root,[p(inner,y+.74,13.5),p(outer,y+.77,13.5)],.29,thin)
    }
    // Forged stays bolt the rails back to the concrete.
    for(const [a,b] of [[198,152],[198,238],[222,97],[222,191]]){
      const stay=(t,d,l)=>p(a+t,b+d,l)
      pipe(root,[stay(0,0,13),stay(-5,0,13),stay(-8,1,11),stay(-9,5,4),stay(-10,5,1)],.88,salt,true)
      nib(root,[stay(0,-1,14),stay(-7,-1,14),stay(-9,1,12),stay(-10,5,4)],.34)
      nib(root,[stay(0,1,14),stay(-5,1,14),stay(-7,2,12),stay(-8,6,4)],.39)
      box(root,salt,...stay(-10,5,1.5),2.8,8,5)
      for(const d of [2.6,7.3])nib(root,[stay(-11,d,3.1),stay(-10,d-.42,3.1),stay(-9,d,3.1),stay(-10,d+.63,3.1),stay(-11,d,3.1)],.35)
    }
    pipe(root,[p(227,4,5),p(227,86,5),p(233,91,5),p(233,288,5),p(226,296,5),p(226,h,5)],2.35,salt)
    for(let y=14;y<h;y+=34)band(root,salt,x+5,y,y<91?227:y>=296?226:233,2.61,.46,14)
    for(const z of [188,221]){
      for(let y=77;y<352;y+=87){
        box(root,salt,x+1,y,z,2,7,3.4)
        ring(root,salt,x+4,y,z,2.37,.61,15)
      }
    }
  }
  return {p,h,end,near,crackHeight}
}

const concrete=wash('#e2dfd7',.78)
function drum(parent,x,z,r){
  const mesh=group(parent,x,0,z)
  vertical(mesh,concrete,0,0,0,r,27,24)
  for(const y of [-13,-10,10,13]){
    band(mesh,steel,0,y,0,r+.65,1.15)
    band(mesh,pen,0,y-1,0,r+1.03,.48)
  }
  for(let i=-1;i<=1;i++){
    vertical(mesh,metal,i*5.2,16,0,1.37,7,10)
    band(mesh,black,i*5.2,17,0,1.7,.56,12)
  }
  for(const a of [-1.2,.28,1.15])nib(mesh,[[sin(a)*r,-9,cos(a)*r],[sin(a)*r,9,cos(a)*r]],.45)
  pipe(mesh,[[4,15,0],[7,22,0],[r+2,13,5],[r+2,7,4],[r,4,4],[r-2,7,6]],.77,metal,true)
  return mesh
}
function crossarm(obj,width,y,count){
  box(obj,concrete,width/2-6,y,0,width,4.3,4.7,.76)
  const ends=[]
  for(let i=0;i<count;i++){
    const x=4+(width-15)*i/(count-1)
    vertical(obj,metal,x,y+4,0,1.15,16,10)
    for(let j=0;j<3;j++){
      vertical(obj,concrete,x,y+3+2.6*j,0,3.1,2.48,14,2.2)
      band(obj,pen,x,y+3.9+2.6*j,0,3.14,.4,12)
    }
    pipe(obj,[[x-1,y+11,0],[x+1,y+13,1],[x+1,y+10,0]],.68,black)
    pipe(obj,[[x,y,0],[x-1,y-8,0],[x-6,y-9,1],[x-8,y-5,4],[x-7,y-.4,1]],1.13,metal,true)
    ends.push(obj.localToWorld(V(x,y+11,0)))
    cyl(obj,metal,x,y,2.5,1.13,1.9,12)
  }
  for(const offset of [-2,2])nib(obj,[[-6,y+offset,2.27],[width-6,y+offset,2.27]],.48)
  return ends
}
function mast(root,x,z,h,main=false){
  const pole=group(root,x,0,z)
  vertical(pole,concrete,0,h*.5,0,5.3,h,28,10.2)
  const rings=[h-3,h-53,h-96,h-165,h-187,45,109,177,223]
  for(const y of rings){
    const r=mix(10.2,5.3,y/h)
    band(pole,metal,0,y,0,r+.18,.89)
    band(pole,pen,0,y-1,0,r+.46,.4)
    box(pole,steel,r,y,0,3,4,5,.74)
  }
  const top=crossarm(pole,83,h-4,4)
  const lines=crossarm(pole,58,h-62,3)
  const low=crossarm(pole,83,h-174,5)
  if(main){
    for(const [y,limit] of [[168,true],[103,false]]){
      const sign=group(pole,-8,y,15)
      pipe(sign,[[0,0,-2],[8,0,-10]],2.13,steel)
      cyl(sign,metal,0,0,-.6,11,2.7,42)
      cyl(sign,red,0,0,1.1,10.7,1.5,42)
      cyl(sign,limit?ivory:blue,0,0,2.3,8.3,1,40)
      ring(sign,metal,0,0,2,10.85,.51,42)
      if(limit)text(sign,'20',0,0,3.6,7.7,ink('#224981'))
      else box(sign,red,0,0,3.5,19,2.57,1.3).rotation.z=-.78
    }
    pipe(pole,[[6,214,0],[19,220,0],[34,222,0],[41,219,0]],1.63,metal,true)
    pipe(pole,[[6,207,0],[16,216,0],[23,221,0]],1.12,steel)
    vertical(pole,metal,37,218,0,5,6,24,14)
    vertical(pole,ivory,37,214,0,12.6,2,24,10.8)
    band(pole,pen,37,215,0,13.6,.75)
    for(const [y,u,r] of [[h-162,17,10.9],[h-162,44,11.5],[h-72,15,9.2]]){
      const can=drum(pole,u,11,r)
      can.position.y=y
      box(can,metal,0,-12,-9,6.1,4.3,16)
      cable(pole,V(u,19+y,11),V(u-6,y+29,0),12,.73)
    }
    for(let i=0;i<4;i++){
      const u=8+14*i
      nib(pole,[[u,h-4,0],[u+4,h-18,11],[u+4,h-29,12],[u-1,h-51,2],[u-3,h-64,0]],.73,pen,true)
    }
    for(const p of [
      [[8,h-6,1],[14,h-17,-5],[5,h-34,7],[1,h-47,9],[-8,h-60,4],[3,h-84,1]],
      [[5,h-50,2],[-12,h-52,3],[-13,h-62,5],[-7,h-73,5],[2,h-81,0]],
      [[32,h-2,0],[36,h-39,3],[48,h-75,3],[46,h-129,8],[56,h-175,1]],
      [[17,h-60,2],[28,h-72,2],[35,h-96,4],[32,h-132,7],[47,h-144,8]],
      [[18,h-162,1],[23,h-178,3],[31,h-181,5],[47,h-175,2]],
      [[43,h-61,0],[45,h-68,7],[47,h-76,10],[38,h-83,9],[35,h-70,6],[37,h-60,1]]
    ])nib(pole,p,.56,pen,true)
    pipe(pole,[[7,h-64,0],[19,h-45,1],[39,h-45,1],[41,h-54,3],[45,h-61,1]],1.54,steel)
  }
  return {top,lines,low}
}
export function network(root,terminal,left,right){
  const before=mast(root,-180,1182,426)
  const a=mast(root,-183,786,489)
  const b=mast(root,-180,-67,451,true)
  const c=mast(root,-182,-572,306)
  const d=mast(root,-178,-882,294)
  for(const [start,end] of [[before,a],[a,b],[b,c],[c,d]]){
    for(const [row,amount,r] of [['top',36,.85],['lines',21,.59],['low',31,.61]]){
      start[row].forEach((p,i)=>{
        const q=end[row][i]
        cable(root,p,q,amount+jitter(7),r,i%2?slate:pen)
      })
    }
  }
  // The span over the road terminates at a steel bracket above the rail.
  const br=right.p(-3,right.h+162,-9)
  pipe(root,[right.p(-3,right.h,-9),br],1.83,metal)
  box(root,steel,...br,5,3,28)
  for(let dz=-12;dz<=12;dz+=12)vertical(root,steel,br.x,br.y+2,br.z+dz,1.61,5,10)
  b.lines.forEach((p,i)=>cable(root,p,br.clone().add(V(0,0,-12+i*12)),42+i*13,.61))
  cable(root,b.low[0],right.p(-168,right.h+55,-4),142,.55)
  cable(root,b.lines[2],right.p(-3,right.h+156,-9),93,.61)
  cable(root,c.lines[0],right.p(-398,right.h+51,-4),53,.55)
  cable(root,c.low[2],V(-216,266,-384),47,.68)
  cable(root,c.low[3],V(-229,294,-371),37,.71)
  cable(root,c.low[4],V(172,265,-602),44,.65)
  cable(root,d.top[3],V(95,247,-974),54,.77)
  cable(root,d.lines[1],V(-79,216,-1033),27,.77)
  cable(root,d.low[2],V(172,213,-911),43,.75)
  const mount=left.p(177,188,3)
  box(root,salt,...mount,6,5,11)
  ring(root,pen,...mount,3.6,.52,18)
  for(const delta of [-1.7,1.7]){
    nib(root,[left.p(197,189+delta,13),left.p(191,189+delta,9),left.p(177,187+delta,6)],.38)
  }
  nib(root,[left.p(183,190,6.2),left.p(172,190,6.2),left.p(172,186,6.2),left.p(182,186,6.2)],.43)
  for(let i=0;i<3;i++){
    const p=terminal.world(32+i*10,44,19)
    cable(root,p,mount.clone().add(V(2,0,4*i-4)),26+i*4,.52)
    cable(root,b.low[i],p,12+i*4,.62)
  }
}
