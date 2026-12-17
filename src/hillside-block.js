import {
  V,group,cyl,ring,box,face,vertical,nib,surface,pick,random,jitter,
  metal,ivory,steel,plaster,buff,peach,terracotta,dark,windowLight,
  black,red,skin,pen,thin,light,wash
} from './hillside-kit.js'

const east=Math.PI/2,west=-east
const chalk=wash('#fbf6ef',.98),clay=wash('#f2bd98',.87),cement=wash('#e5d4c5',.90)
const seawash=wash('#a1b7d0',.78),tileInk=wash('#5b6081',.89)
const washedPlaster=wash('#cbbaac',.99)
const faded=wash('#f4ebdf',.96)

// A block includes both returns, a roof, parapet coping and drain.
// The front axis of the block points along the footpath.
function block(root,x,z,angle,w,h,d,m){
  const f=face(root,x,h,z,angle)
  f.tile(0,0,w,h,0,m,d,.83)
  f.tile(-3,-5,w+6,5,3,m,d+6,.55)
  for(const edge of [0,w]){
    f.path([[edge,0,0],[edge,0,-d],[edge,h,-d]],.61)
    f.path([[edge,-5,0],[edge,-5,-d]],.56)
  }
  f.pipe([[0,2,2],[w-6,2,2],[w-6,h-9,2],[w-7,h-2,7]],1.86,m)
  for(let v=8;v<h;v+=47)f.tile(w-10,v,8,2.7,4.2,m,4.2,.42)
  return f
}
function shutter(f,x,y,w,h,step,m=tileInk){
  f.tile(x-2,y-2,w+4,h+2,1.4,m,1.5)
  f.tile(x,y,w,h,2,m,.67,.62)
  for(let v=2;v<h-1;v+=step)f.path([[x,v+y,2.4],[x+w*.57,v+y+.35,2.44],[x+w,v+y,2.38]],.37)
  f.tile(x-2,y-5,w+4,6,6,m,6,.48)
  for(let u=4;u<w-3;u+=10)f.path([[x+u,y,6],[x+u+5,y-3,6]],.47)
}
function windowBay(f,x,y,w,h,panes,balcony=false,m=seawash,frame=cement){
  f.tile(x-2,y-2,w+4,h+4,1.2,frame,1.8,.55)
  f.tile(x,y,w,h,1.9,m,.7,.5)
  for(let i=1;i<panes;i++)f.tile(x+i*w/panes-1.2,y,2.4,h,2.8,frame,1.1,.44)
  f.tile(x-3,y+h,w+6,2.4,4,frame,4,.4)
  if(!balcony)return
  const top=y+h-Math.min(43,h*.55)
  f.tile(x-3,y+h-1,w+6,4,14,frame,14,.52)
  const span=Math.floor(w/6.3)
  for(let i=0;i<=span;i++){
    const u=x+i*w/span
    f.pipe([[u,top,13],[u,y+h-10,14.8],[u,y+h,13]],.72,frame)
    f.path([[u-.69,top,13.42],[u-.69,y+h-10,15.16],[u-.69,y+h,13.42]],.41)
  }
  f.pipe([[x-1,top,2],[x-1,top,13],[x+w+1,top,13],[x+w+1,top,2]],1.45,frame)
  f.path([[x-1,top+1.4,13],[x+w+1,top+1.4,13]],.52)
}
function canopy(f,x,y,w,h,m){
  f.tile(x,y,w,h,21,m,21,.58)
  f.pipe([[x,y+h,21],[x+w,y+h,21]],1.3,m)
  for(let i=0;i<w;i+=8)f.path([[x+i,y+h,.1],[x+i,y+h,21]],.5)
  for(const u of [x+4,x+w-4])f.pipe([[u,y+h+14,.6],[u,y+h,18]],1.13,m)
}
// Single-stroke enamel lettering painted on the solid awnings.
const shopLetters={
  コ:'13838818',ー:'1585',ヒ:'1216182888 1583',
  カ:'23837866 41452718',メ:'71362718 146683',
  ラ:'2171 14845628',の:'514638271615326173858658',
  山:'13188883 4148',田:'1118888111 1585 4148',
  サ:'1484 2226 716648',ン:'1234 17288583',イ:'712517 5559',
  ズ:'1373422618 5578 6172 8192',
  酒:'0112 0415 0917 3282 4464893934 414528 616778 3787',
  店:'4253 2383 23261809 5457 5585 3739898737',
  文:'4152 1383 3378 63462918',具:'2126767121 2373 2474 2676 1787 3829 6879'
}
function characters(f,x,y,z,title){
  for(let i=0;i<title.length;i++){
    const sx=x+i*14+jitter(.48),sy=y+jitter(.39),lean=jitter(.053)
    for(const path of shopLetters[title[i]].split(' ')){
      const p=[]
      for(let k=0;k+1<path.length;k+=2){
        const u=Number(path[k]),v=Number(path[k+1])
        p.push([sx+1.22*u+lean*v,sy+1.17*v,z])
      }
      f.path(p,.61)
    }
  }
}
function workshop(root){
  // A plastered return between the retaining wall and the corrugated shop.
  const g=face(root,-244,322,86,east)
  g.tile(0,0,65,322,0,washedPlaster,235,0)
  g.tile(0,-4,65,6,2,cement,237,.46)
  g.path([[0,0,.4],[0,65,.3],[.5,129,.3],[0,168,.33],[1,224,.33],[0,322,.33]],.38)
  g.path([[3,163,.3],[39,160,.3],[65,159,.3]],.39,thin)
  g.path([[25,55,.3],[49,48,.3],[65,46,.3]],.38)
  g.path([[46,187,.3],[52,189,.3],[52,177,.3],[65,175,.3]],.45)
  // Switch box, conduit, and an old loop of service cable.
  g.pipe([[36,320,4],[36,264,4],[41,260,4],[41,170,4],[51,167,4],[51,151,4],[64,149,4]],1.6,cement)
  g.pipe([[48,242,5],[48,206,5],[47,203,5],[47,166,5],[57,165,5],[57,140,5],[64,137,5]],1.24,cement)
  g.tile(31,212,11,41,5.6,cement,5.7,.54)
  g.tile(32,239,9,12,8,metal,3,.57)
  g.tile(34,243,5,6,8.5,dark,1,.41)
  for(const v of [171,188,216,234,256,278])g.path([[39,v,6],[43,v,6],[43,v+2,5],[40,v+2,5]],.46)
  for(const u of [33,35,37]){
    g.path([[u,211,7],[u-3,223,7],[u-2,243,7],[u,258,7],[u+7,263,7],
      [u+9,250,7],[u+5,229,7],[u+3,215,7],[u,211,7]],.46,pen,true)
  }
  g.path([[37,253,8],[39,266,8],[41,274,8],[48,272,8],[49,263,7],[47,260,6]],.81,thin,true)
  const f=block(root,-244,21,east,225,397,236,clay)
  for(let i=6;i<85;i+=5.3){
    const u=Math.min(71,i)
    f.path([[-.4,1,-i],[-.4,u+1,-i+u]],.38,thin)
  }
  // Corrugated zinc, rainhead, eaves and diagonal hatching on the returns.
  for(let x=2;x<224;x+=5.7){
    f.path([[x,1,.29],[x+jitter(.37),58,.24],[x,175,.27],[x,225,.28]],.38,thin)
    if(x<56||x>194)f.path([[x+1.4,47,.24],[x+1.4,175,.22]],.31)
  }
  f.tile(-2,-8,230,8,9,cement,248,.66)
  f.pipe([[0,0,8],[224,0,8]],3.2,cement)
  f.tile(4,47,214,7,7,clay,7)
  f.tile(6,53,210,4,8,clay,8)
  f.path([[5,52,8],[96,52.3,8],[121,51.53,8],[214,52,8]],.68)
  for(let x=4;x<209;x+=5.5)f.path([[x,47,7.45],[x+3,54,7.45]],.31)
  for(let x=2;x<63;x+=4.3)f.path([[x,2,.4],[x+36,43,.4]],.39)
  f.tile(5,244,214,152,1,tileInk,1,.53)
  shutter(f,6,248,123,144,4.7)
  f.tile(146,255,56,137,2,dark,2)
  f.tile(5,190,212,52,4,clay,4)
  f.tile(60,194,145,42,6,clay,2)
  f.tile(12,202,25,36,5,clay,1)
  f.path([[50,191,4.3],[55,219,4.3],[56,242,4.3]],.74)
  f.path([[91,194,6.43],[99,213,6.44],[97,221,6.51],[101,232,6.5]],.76)
  characters(f,131,210,6.5,'コーヒー')
  f.pipe([[2,242,6],[67,242,6],[219,242,6]],3.2,steel)
  f.tile(127,244,77,7,10,steel,10)
  for(let u=130;u<202;u+=6)f.path([[u,245,10.6],[u+4,250,10.6]],.57)
  windowBay(f,77,102,114,79,4,true,seawash,cement)
  canopy(f,72,83,129,16,tileInk)
  f.pipe([[6,0,7],[6,104,7],[7,234,6],[7,388,6],[10,395,9]],2.22,cement)
  f.pipe([[10,54,4],[16,90,5],[16,131,5],[44,131,4],[44,178,4],[39,189,7],[39,241,7]],1.72,steel)
  for(const v of [47,108,156,198,238,264,333,381])f.tile(2,v,11,2.8,11,metal,11,.46)
  f.pipe([[1,277,9],[1,338,9],[1,354,9],[9,355,9],[14,327,9],[14,217,9],[49,217,9],[49,169,9],[64,169,9]],1.86,steel)
  f.tile(4,266,13,46,12,cement,8)
  for(let i=0;i<8;i++)f.path([[6,i*4+272,12.3],[10,i*4+272,12.33],[13,i*4+269,12.31]],.42,thin)
  f.tile(6,301,12,15,14,metal,3)
  for(const u of [35,50,66,83,120]){
    f.tile(u,60,10,7,9,metal,9)
    f.pipe([[u,63,9],[u-3,73,10],[u-7,81,11],[u-1,88,11],[u+6,85,10],[u+6,70,9],[u+4,65,8]],.9,black,true)
    f.path([[u+1,69,9],[u-2,81,12],[u+2,85,12],[u+4,78,11],[u,72,9]],.52)
  }
  f.tile(24,39,42,9,17,metal,17,.62)
  for(let i=0;i<4;i++){
    const x=28+i*10
    f.tile(x,42,5.5,8,20,peach,6)
    f.pipe([[x,44,19],[x-4,51,21],[x+1,66,22],[x+7,58,20],[x+4,48,18]],.89,dark,true)
  }
  const side=face(f.node,-.17,0,-236,west)
  for(let i=0;i<4;i++)windowBay(side,12+i*54,113,42,64,2,false,cement,clay)
  return f
}
function neighbor(root,x,z,w,h,sign=0){
  const f=block(root,x,z,east,w,h,228,faded)
  windowBay(f,19,45,w-37,84,4,true,cement,faded)
  canopy(f,15,33,w-27,10,cement)
  canopy(f,2,h-146,w-4,27,sign?clay:faded)
  if(sign)characters(f,44,h-140,21.5,'カメラの山田')
  windowBay(f,10,h-104,31,46,2,false,cement)
  f.tile(53,h-78,29,41,3,plaster,3,.47)
  shutter(f,w-63,h-113,49,106,5.5,cement)
  f.pipe([[7,1,3],[7,h,3]],1.73,cement)
  f.pipe([[11,5,3],[34,5,3],[38,h-152,3]],1.27,cement)
  f.tile(w-67,-20,44,29,-18,plaster,59,.69)
  f.pipe([[13,29,2],[21,19,4],[21,-18,3],[70,-18,3],[72,8,3]],1.84,cement)
  for(let i=0;i<8;i++)f.path([[21+i*7,-17,3],[21+i*7,-7,3]],.47)
  f.tile(57,6,34,26,4,ivory,4)
  return f
}
function nearRight(root){
  const f=block(root,158,-954,west,433,271,275,chalk)
  for(let i=0;i<4;i++){
    const x=7+104*i
    windowBay(f,x+7,43,75,65,4,true,faded,chalk)
    windowBay(f,x+8,126,63,15,3,false,faded,chalk)
    f.pipe([[x+2,9,5],[x+3,78,5],[x+3,85,5],[x+2,267,5]],1.79,cement)
  }
  for(let i=0;i<3;i++)shutter(f,23+i*89,169,77,95,5.6,faded)
  f.tile(346,157,65,114,2,cement,2)
  f.tile(354,163,49,106,4,ivory,3)
  canopy(f,261,144,165,19,faded)
  canopy(f,175,146,77,27,clay)
  characters(f,283,149,21.4,'サンライズ酒店')
  f.tile(320,-44,79,41,-17,faded,84,.86)
  shutter(f,322,-41,73,38,4.3,cement)
  const g=face(f.node,433.2,0,0,east)
  for(let i=0;i<3;i++){
    windowBay(g,11+i*74,50,49,69,3,false,faded,chalk)
    g.tile(17+i*74,159,53,112,4,chalk,5)
    g.tile(25+i*74,165,33,103,5,faded,2,.79)
    g.path([[28+i*74,169,5.6],[54+i*74,169,5.6],[54+i*74,214,5.6],[28+i*74,214,5.6],[28+i*74,169,5.6]],.81)
    canopy(g,9+i*74,134,64,22,i===0?clay:faded)
  }
}
function highrise(root,x,z,w,h,d,m=chalk){
  const f=block(root,x,z,0,w,h,d,m)
  // Pick out broken roof lines and the deep jambs in the pale skyline.
  f.path([[0,h,.72],[.4,h*.71,.8],[.5,h*.25,.73],[0,0,.68],[w*.58,.61,.64],[w,.4,.71],[w,h*.32,.8]],1.28)
  if(h>400){
    f.path([[w*.1,36,.7],[w*.3,33,.7],[w*.42,36,.7]],1.18)
    f.path([[w*.1,37,.7],[w*.1,57,.7]],1.48)
    f.path([[w*.49,38,.7],[w*.59,32,.7],[w*.78,41,.7],[w*.8,56,.7]],1.41)
  }
  const edge=x<0?east:west
  const g=face(f.node,x<0?w:0,0,x<0?0:-d,edge)
  const n=Math.floor(w/36)
  const bw=(w-20)/n
  for(let v=22;v<h-38;v+=33+random()*4){
    if(random()<.44)f.tile(0,v-5,w,4,4,m,4,.81)
    for(let i=0;i<n;i++){
      const u=11+i*bw
      if(random()<.18)continue
      if(random()<.45)f.tile(u,v,bw-9,14,1.1,m,1.5,.94)
      else f.path([[u,v+11,.61],[u+.42,v,.61],[u+bw-11,v+jitter(1),.61],[u+bw-10,v+5,.61]],1.12)
    }
    if(v%3<1)g.tile(13,v,d-22,6,3,m,3,.68)
    else for(let j=12;j<d-25;j+=34)g.tile(j,v,21,12,1,m,1,.71)
  }
  if(z>-1200){
    for(let u=9;u<w-38;u+=49){
      f.tile(u,h-57,36,57,2,m,2,.95)
      f.tile(u+4,h-52,28,50,3,m,1,.66)
      f.path([[u+7,h-47,3.6],[u+30,h-48,3.6],[u+30,h-18,3.6],[u+9,h-18,3.6]],.93)
    }
    f.pipe([[9,3,6],[9,h-15,6],[14,h-8,6],[15,h,6]],1.8,m)
    f.pipe([[16,76,4],[16,103,4],[24,108,4],[24,113,4],[27,113,4],[27,118,4]],1.3,m)
    f.tile(17,h-155,w-31,7,17,m,18,.81)
    f.tile(23,h-151,35,47,14,m,14,.87)
    f.tile(16,h-66,w*.48,13,21,m,21,1.07)
    characters(f,22,h-64,21.6,'文具店')
  }
  if(z>-1150){
    const width=w*.39,x=w*.51
    f.tile(x,h-162,width,48,3,m,3,1.15)
    for(const v of [0,1,2]){
      f.tile(x+4+(width-8)*v/3,h-158,(width-12)/3-2,37,5,m,2,1.07)
    }
    f.tile(x-4,h-115,width+6,5,19,m,19,.95)
    for(let u=x+1;u<x+width+1;u+=8)f.pipe([[u,h-111,18],[u,h-137,18]],1.08,m)
    f.pipe([[x,h-135,2],[x,h-135,18],[x+width,h-135,18],[x+width,h-135,2]],1.43,m)
  }
  f.tile(w*.19,-21,w*.29,23,-26,m,39,1.28)
  f.tile(w*.25,-34,9,18,-38,m,14,.75)
  f.path([[2,5,1],[2,h-20,1]],.83)
}
export function city(root){
  const terminal=workshop(root)
  neighbor(root,-229,-208,173,304,1)
  neighbor(root,-216,-384,161,273)
  neighbor(root,-220,-549,182,297)
  neighbor(root,-203,-734,183,289)
  nearRight(root)
  for(const lot of [[-505,-945,207,276,218],[-283,-1003,198,329,226],[-79,-1033,164,292,208],
    [90,-974,187,247,251],[288,-940,169,315,255],[-253,-1265,171,386,160],
    [-70,-1275,153,331,175],[94,-1270,149,401,156]]){
    highrise(root,...lot)
  }
  for(const [x,y,z,w] of [[-430,665,-1514,152],[-258,571,-1615,104],[-146,636,-1572,140],
    [10,511,-1619,76],[95,680,-1530,98],[201,515,-1560,86],[313,858,-1590,139],[449,601,-1606,136]]){
    highrise(root,x,z,w,y,114)
  }
  return terminal
}

// Metal cabinet. Its stocked vending bays, cash mechanism, side and feet
// stay attached to the same frame, including when viewed from behind.
export function market(root){
  const sienna=wash('#d67851',.98)
  const machine=group(root,-204,4,32)
  machine.rotation.y=1.22
  machine.scale.set(.65,.517,.74)
  const F=face(machine,-33.5,166,18)
  F.tile(0,0,67,161,0,terracotta,36,.75)
  F.tile(3,3,62,154,1,sienna,.9,.64)
  F.tile(7,10,54,76,2,metal,1,.6)
  const drinks=[skin('#f8d76e'),skin('#9db994'),skin('#dae6e9'),skin('#e98560'),ivory]
  for(let i=0;i<3;i++){
    const t=11+i*24
    F.tile(8,t,52,23,2.8,ivory,.85,.48)
    for(let j=0;j<7;j++){
      const u=11.7+j*7.36,h=i===0?18:11+random()*3
      F.pipe([[u,t+20,4],[u,t+21-h,4]],2.6,i===0?windowLight:pick(drinks))
      F.pipe([[u,t+21-h,4],[u,t+18-h,4]],1.49,steel)
      if(i)F.pipe([[u,t+12,4],[u,t+15.5,4]],2.75,pick(drinks))
      F.path([[u-1.5,t+22,3.5],[u+1.5,t+22,3.5]],.52)
    }
  }
  F.tile(10,91,23,20,3,windowLight,2,.51)
  F.tile(10,114,25,12,3,ivory,1.7,.6)
  F.path([[11,118,3.3],[34,118,3.3]],.47)
  F.path([[15,100,3.4],[21,95,3.4],[27,101,3.4],[22,100,3.4],[21,104,3.4]],.67)
  F.tile(38,89,21,10,3,metal,1.5)
  F.tile(49,92,3,5,4,dark)
  F.tile(42,101,8,9,4,black,2)
  F.tile(45,118,6,4,3,buff,1)
  F.tile(14,147,40,6,3,black,1.7,.51)
  F.path([[9,155,3.5],[13,148,3.5],[22,144,3.5],[40,143,3.5],[51,146,3.5],[57,152,3.5]],.82,pen,true)
  F.path([[12,155,3.5],[32,155,3.5],[57,154,3.5]],.88)
  F.path([[41,88,3.6],[55,88,3.6],[56,97,3.6],[51,97,3.6],[47,93,3.6],[43,92,3.6]],.74)
  F.path([[47,103,5],[45,104,5],[44,109,5],[47,108,5]],.65,light)
  for(let i=0;i<3;i++){
    for(let j=0;j<7;j++){
      const x=8+j*7.36,v=11+i*24
      F.path([[x+1,v+19,6.5],[x+1,v+6,6.5],[x+3,v+3,6.5],[x+5,v+5,6.5],[x+6,v+20,6.5]],.35)
    }
  }
  F.tile(6,160,54,6,-4,dark,26,.46)
  for(let i=0;i<6;i++)F.path([[17+6*i,148,3.5],[19+6*i,146,3.5]],.46,thin)

  const A=face(F.node,-.26,0,-36,west)
  A.tile(0,0,36,161,0,sienna,.59,.57)
  A.path([[25,20,.4],[25.5,82,.4],[25,112,.4]],.77)
  // A hand-lettered ribbon of loops and angled dry strokes, with a fine
  // paper reserve showing through the dark script on the end panel.
  const logo=[[13,44],[19,40],[18,34],[13,32],[8,35],[6,44],[11,50],[18,46],[15,44],[9,52],[8,57],
    [14,61],[18,56],[14,53],[10,59],[14,65],[19,62],[13,62],[8,67],[9,73],[17,71],[18,67],
    [12,66],[10,70],[12,76],[19,82],[14,82],[8,78],[8,85],[16,92],[20,87],[17,80],[15,91],[9,94]]
  A.path(logo.map(([u,v])=>[u,v,.7]),1.64,pen,true)
  A.path(logo.map(([u,v])=>[u,v,2]),.54,light,true)
  A.path([[6,27,1],[10,58,1],[6,96,1]],.54,thin,true)
  for(let i=0;i<3;i++)A.path([[5,147+i*3,.5],[26,147+i*3,.5]],.54)
  for(let j=0;j<2;j++){
    const body=group(root,-201,3,-7-j*22)
    vertical(body,cement,0,18,0,9.3,36,18,7.4)
    vertical(body,ivory,0,37,0,8.2,5.7,18,10)
    box(body,dark,0,37,8.7,9,1.8,2)
    for(let i=0;i<2;i++)nib(body,[[-9,33+6*i,1],[-6,33+6*i,7],[0,33+6*i,9],[8,33+6*i,6]],.48)
    nib(body,[[-3,29,8],[1,31,8],[5,28,8]],.59)
  }
  for(const [x,z,w,layers,m] of [[-223,166,18,2,metal],[-217,144,24,2,buff],[-214,178,17,1,washedPlaster]]){
    for(let j=0;j<layers;j++){
      const f=face(root,x-w*.5,4+(j+1)*16,z,1.08)
      f.tile(0,0,w,16,0,m,16,.31)
      f.tile(1,1,w-2,6,.43,dark,.52,.35)
      f.tile(2,8,w-4,6,.4,m,.44,.28)
      f.tile(0,0,w,1.46,1,steel,17,.31)
      f.tile(2,9,w-4,5,.73,w===17?red:m,.45,.31)
      const side=face(f.node,-.1,0,-16,west)
      for(let a=0;a<3;a++)side.tile(1+5*a,2,4,9,.1,dark,.3,.41)
      side.path([[1,13,.48],[14,13,.48]],.46)
      for(let i=0;i<4;i++){
        f.path([[3+i*3,2,.84],[4+i*3,5,.89]],.29,light)
        f.path([[4+i*3,11,.7],[5+i*3,9,.75],[6+i*3,12,.72],[4+i*3,13,.71]],.29)
      }
      if(j+1===layers&&w===24){
        vertical(f.node,clay,17,5,-7,2.1,11,10)
        vertical(f.node,clay,17,12,-7,1.38,4,10)
      }
    }
  }
}

// The van's wheelbase is 2.3 m. Glazing follows the roof taper and the
// tailgate, windscreens and mirrors all attach to the body shell.
export function car(root,milk=wash('#fff7f0',.9)){
  const c=group(root,-153,1,-236)
  c.rotation.y=-.097
  c.scale.set(1,1,1.14)
  const tire=skin('#332e3b','#201e2e')
  function panel(pts,m){
    const idx=[]
    for(let i=1;i<pts.length-1;i++)idx.push(0,i,i+1)
    surface(c,m,pts,idx)
    nib(c,[...pts,pts[0]],.64)
  }
  // Cross sections around the sill, belt line, window frame and roof.
  const pts=[],idx=[]
  const rows=[[28,9,-105,0],[33,13,-113,4],[35,23,-127,6],[34,38,-122,6],
    [32,48,-103,6],[28,69,-72,1],[24,73,-67,-3],[18,75,-61,-10]]
  const per=8
  for(const [w,y,back,front] of rows){
    const i=pts.length
    for(const [x,z] of [[-w+7,front],[w-7,front],[w,front-7],[w,back+9],[w-9,back],[-w+9,back],[-w,back+9],[-w,front-7]]){
      const k=pts.length,j=i+(k-i+1)%per
      pts.push(V(x,y,z))
      if(i)idx.push(k-per,j-per,j,k-per,j,k)
    }
  }
  for(let i=1;i<7;i++)idx.push(56,56+i,57+i,0,i+1,i)
  surface(c,milk,pts,idx)
  box(c,milk,0,16,3.3,65,9,9,3)
  box(c,steel,0,18,8.1,21,8,1.1)
  box(c,dark,0,17.8,8.8,14,2,1)
  for(const row of [2,3,4,6,7]){
    const ptsOnRow=pts.slice(row*per,row*per+per)
    nib(c,ptsOnRow.slice(0,4),row===4?.67:.46,pen)
  }
  for(const i of [0,1,2])nib(c,rows.map((_,j)=>pts[j*per+i]),.51,pen)
  box(c,milk,0,69,-6,49,3.2,14,1.4)
  panel([V(-25,49,-102),V(25,49,-102),V(22,68,-74),V(-22,68,-74)],seawash)
  box(c,metal,0,24,-127,37,12,3,1)
  for(const y of [21,24,27])nib(c,[[-16,y,-128.7],[16,y,-128.7]],.58)
  for(const side of [-1,1]){
    box(c,ivory,side*23,25,-125,11,7,6,1.6)
    box(c,milk,side*32,47,-77,3.2,9,4.8)
    ring(c,pen,side*30,33,6,2,.42,12)
    box(c,steel,side*35.2,41,-44,2.8,1.8,10)
    box(c,steel,side*32,51,-77,6.3,7,9.4,1.6)
  }
  const rear=[[-25,46,7],[25,46,7],[22,63,2],[18,66,2],[-16,66,2],[-22,62,2]].map(p=>V(...p))
  panel(rear,seawash)
  nib(c,[V(-25,44,8),V(-23,65,2),V(-17,68,2),V(17,68,2),V(22,64,2),V(26,45,8)],.72)
  nib(c,[V(-12,21.9,8.6),V(-9,19,8.6),V(11,19,8.6),V(12,22,8.6)],.54)
  nib(c,[V(-19,43,8),V(-13,44,8),V(3,44,8),V(7,50,8)],.63)
  ring(c,metal,0,32,6.8,2.8,.73,16)
  for(const s of [-1,1]){
    box(c,red,29*s,32,4,6.4,17,5.3,1.5)
    nib(c,[V(26*s,23,6),V(26*s,43,6),V(22*s,67,1)],.57)
    for(let i=0;i<2;i++){
      const z=-8-38*i
      const q=[V(34*s,45,z),V(34*s,45,z-36),V(29.7*s,65,z-25),V(29.7*s,65,z-4)]
      panel(q,seawash)
      nib(c,[V(35*s,20,z),V(36*s,38,z),q[0]],.47)
    }
    for(const z of [-13,-99]){
      const w=group(c,32*s,10,z)
      w.rotation.y=s*Math.PI/2
      cyl(w,tire,0,0,0,11,7,20)
      cyl(w,steel,0,0,4.3,7,2,20)
      cyl(w,milk,0,0,5.3,5,1,16)
    }
  }
}


// The same lane continues downhill, behind the initial camera. The
// block ends in a staggered row of narrow houses across the T junction.
export function downhill(root){
  const blockEnd=group(root)
  blockEnd.rotation.y=Math.PI
  neighbor(blockEnd,-219,-897,152,263,1)
  neighbor(blockEnd,-201,-1051,142,327)
  for(const [x,d,w,h] of [[-382,1231,149,272],[-215,1242,178,316],[-28,1277,138,217],
    [120,1244,142,299],[278,1279,205,328],[-170,1496,129,561],[1,1486,182,422],[217,1521,116,526]]){
    highrise(blockEnd,x,-d,w,h,143)
  }
  const gates=block(root,-234,1184,east,288,313,191,cement)
  for(let i=0;i<3;i++){
    const u=12+i*89
    windowBay(gates,u,39,74,83,3,true)
    canopy(gates,u-4,139,84,15,clay)
    shutter(gates,u+2,164,71,141,5.8,cement)
  }
  const service=face(root,241,134,413,west)
  service.tile(0,0,87,130,2,cement,3)
  shutter(service,5,9,77,117,5.8,seawash)
  canopy(service,-4,-7,93,13,tileInk)
  service.pipe([[89,5,3],[94,6,3],[94,99,3],[101,106,4],[101,130,4]],2.4,metal)
  for(let i=0;i<3;i++)service.tile(99+i*16,68,14,26,9,cement,9)
  const cart=group(root,0,0,477)
  cart.rotation.y=Math.PI
  car(cart,seawash)
}
