import {MathUtils} from 'three'
import {ink,paint} from './paint.js'
import {pt,white,pen} from './bar-rig.js'
import {V,tau,topAt} from './bar-stage-solids.js'

const {sin,cos}=Math
const {lerp}=MathUtils
const tint=(base,shadow,spec=.17)=>paint(base,{region:'set',shadow,spec,seamInk:.49})
const paper=tint('#d9d5e1','#beb8ca',.06)
const fold=tint('#b3acbf','#746b87',.08)
const brandy=tint('#aa5c34','#773927',.18)
const jade=tint('#3b6657','#253c3e',.2)
const porcelain=tint('#e2d8d8','#9c94a5',.16)
const red=tint('#ba3036','#6a2032',.22)
const cork=tint('#b87249','#72432f',.27)
const pale=tint('#d29256','#925839',.13)
const nickel=tint('#a6a7c6','#615c71',.34)
const glass=tint('#b2b4d0','#7e7292',.29)
const dark=tint('#362436','#191623',.24)
const wine=ink('#853d43'),brown=ink('#4b2928'),ivory=ink('#e4dbe4')
const grey=ink('#777388'),slate=ink('#514a5c'),light=ink('#c4c7e4')

// A two-sided folded card touches the counter on two lines, with a
// rolled crown and the gap underneath open from the ends.
export function tableCard({arc,grid,nib,oval}){
  const a=pt(1391,426,183),b=pt(1582,446,191)
  const c=pt(1343,670,268),d=pt(1555,670,275)
  const ends=[
    [c,d],
    [V(a.x+6,topAt(73),73),V(b.x+7,topAt(82),82)]
  ]
  const leaf=(front,u,v,pad=0)=>{
    const [l,r]=ends[front?0:1]
    const crown=a.clone().lerp(b,u)
    const base=l.clone().lerp(r,u)
    const p=crown.lerp(base,v)
    p.z+=(front?1:-1)*(pad+sin(v*3.14)*(.7+1.1*cos(u*6.2)))
    return p
  }
  const face=(u,v,d)=>leaf(true,u,v,d)
  for(const front of [true,false]){
    const f=(u,v,d=0)=>leaf(front,u,v,d)
    grid(15,9,paper,(u,v)=>f(u,v,1.7),false)
    grid(15,9,fold,(u,v)=>f(u,v,-1.7),false)
    for(const end of [0,1]){
      grid(1,9,fold,(s,v)=>f(end,v,3.4*(s-.5)),false)
      grid(15,1,fold,(u,s)=>f(u,end,3.4*(s-.5)),false)
      nib(arc(v=>f(end,v,1.96),-.002,1.01,17),[.34,1.04,.87,1.23,.71],pen,1)
    }
    nib(arc(u=>f(u,0,1.98),.007,.98,21),[.39,1.29,.77,1,.21],slate,1)
  }
  const draw=(points,w,m=pen,front=true)=>nib(points.map(([u,v])=>leaf(front,u,v,2.98)),w,m,5)
  draw([[.01,.85],[.019,.52],[.02,.23],[.03,.056],[.043,.011],[.077,.008],[.31,.013]],1.04)
  draw([[.031,.99],[.049,.881],[.096,.78],[.172,.689],[.264,.629],[.344,.568]],.93,grey)
  draw([[.018,.975],[.037,.893],[.074,.801],[.132,.762],[.166,.772]],1.13)
  draw([[.127,1.006],[.118,.922],[.126,.841],[.169,.767],[.241,.757],[.347,.76],[.429,.829],[.479,.93],[.483,.992]],1.11)
  draw([[.171,.782],[.237,.75],[.329,.752],[.387,.772],[.47,.82]],.88,slate)
  draw([[.181,.805],[.189,.834],[.186,.889]],1.04)
  for(const [x,y] of [[.397,.93],[.397,.963],[.428,.944],[.445,.948]]){
    oval(face(x,y,2.5),.74,1.32,.66,pen)
  }
  // The other side faces the seated guest. A double rule, insignia
  // and a few lines of abbreviated handwriting read around the fold.
  const verso=(points,r,m=slate)=>draw(points,r,m,false)
  verso([[.09,.94],[.07,.72],[.072,.39],[.074,.085],[.144,.07],[.38,.074],[.92,.078]],.88)
  verso([[.89,.069],[.93,.097],[.929,.32],[.917,.91],[.7,.928],[.39,.932],[.08,.931]],1.1)
  verso([[.164,.271],[.33,.266],[.63,.273],[.863,.267]],1.44,wine)
  verso([[.17,.282],[.387,.281],[.803,.277]],.7)
  verso([[.403,.146],[.479,.13],[.559,.145],[.582,.123],[.537,.184],[.417,.199],[.46,.212],[.6,.203]],1.64,wine)
  verso([[.44,.136],[.398,.164],[.491,.175],[.585,.164],[.546,.192],[.499,.211]],1.19)
  // Broken short and long brush groups, then a small price column.
  const glyphs=[
    [[0,.47],[.39,.08],[.53,.11],[.17,.74],[.76,.57],[1,.24]],
    [[0,.11],[.27,.35],[.48,.15],[.59,.46],[.41,.79],[.76,.66],[1,.3]],
    [[0,.46],[.31,.73],[.16,.25],[.77,.22],[1,.09]],
    [[0,.71],[.33,.11],[.47,.82],[.71,.05],[.66,.71],[1,.55]],
    [[0,.37],[.53,.27],[.19,.59],[.48,.74],[1,.18]]
  ]
  for(let j=0;j<7;j++){
    const v=.336+j*.077+.004*cos(j*2)
    let u=.828
    for(let i=0;i<[3,4,5,3,6,4,5][j];i++){
      const w=.069+.018*sin(i*3+j)
      const h=.022+.005*cos(j*5+i)
      const p=glyphs[(i*2+3*j+Math.floor(i/3))%glyphs.length]
      verso(p.map(([x,y])=>[u-w*x,v+h*y]),.57+.25*sin(i+j),j===0?wine:slate)
      u-=w+.012+.021*Number(i===2)
    }
    const price=(idx,x)=>verso(glyphs[idx].map(([a,b])=>[x-a*.043,v+b*.022]),.73)
    price((j+1)%5,.229)
    price((j+3)%5,.174)
    if(j%3===1)verso([[.829,v+.035],[.732,v+.033],[.564,v+.036]],.54,grey)
  }
}

export function condiments({vessel,arc,nib,beam}){
  // The right pot sits just behind the larger clamp-top jar.
  const spice=vessel(131,[[585,1353,10],[586,1353,13],[588,1353,14],[593,1353,13.3],
    [598,1353,14],[600,1353,11],[606,1353,10.7],[609,1352,14],[611,1352,15.1],
    [615,1352,14.6],[622,1352,12],[628,1352,13],[634,1351,17],[660,1351,16,.57],
    [667,1351,15,1],[670,1351,14,1]],24)
  spice.skin(porcelain,585,593)
  spice.disk(porcelain,585)
  spice.skin(red,593,616)
  spice.skin(brandy,616,670)
  spice.disk(brandy,670)
  spice.wash(pale,[[635,-1.27,1.1],[639,-1.28,1.22],[667,-1.31,1.24]],.69)
  for(const y of [586,594,599,611,616,622,635,666]){
    spice.ring(brown,y,.9,[.71,.99,.84,.76])
  }
  spice.trace(ivory,[[-.92,587],[-.86,597],[-1.01,612]],1.49)
  spice.trace(light,[[2.62,631],[2.45,635],[2.36,659]],1.41)
  const jar=vessel(162,[
    [599,1314,11],[600,1314,15],[602,1314,17.7],[604,1314,18.4],
    [609,1314,18.1],[612,1314,17.3],[614,1314,15],[618,1314,14.7],
    [623,1314,14.9],[628,1315,15.1],[632,1315,18],[635,1315,21.5],
    [639,1315,22.1],[655,1315,22.4,.36],[665,1315,22,1],[668,1315,21,1],
    [670,1315,19,1]
  ],34)
  jar.skin(cork,599,612)
  jar.disk(cork,599,0,.11)
  jar.skin(glass,612,636)
  jar.skin(brandy,636,670)
  jar.disk(brandy,670)
  jar.skin(dark,612,615,.74)
  jar.wash(nickel,[[600,-1.49,.49],[603,-1.57,.78],[606,-1.47,.18],[607,-1.41,-.54]],.67)
  jar.wash(pale,[[636,1.29,2.57],[639,1,2.83],[666,1.17,2.88]],.81)
  jar.wash(cork,[[631,-.84,.71],[636,-1.18,.74],[639,-1.27,.86],[655,-1.15,1.06],[668,-.93,.91]],.78)
  jar.wash(glass,[[624,-1.54,-1.38],[643,-1.42,-1.16],[666,-1.57,-1.3]],1.03)
  for(const y of [601,607,612,629,636,667])jar.ring(brown,y,1.11,[.74,.83,.65,.91])
  for(const [path,w,m] of [
    [[[1297,608],[1301,603],[1307,602],[1318,604],[1325,604]],1.48,white],
    [[[1298,608],[1304,607],[1311,608],[1322,608],[1329,612]],1.07,pen],
    [[[1301,633],[1303,624],[1302,619],[1305,616]],1.31,ivory],
    [[[1322,614],[1326,624],[1323,629],[1331,635]],1.21,pen],
    [[[1306,624],[1307,629],[1316,635],[1320,633]],.94,brown],
    [[[1297,638],[1304,636],[1313,638],[1326,636],[1333,641]],.97,brown],
    [[[1298,641],[1297,650],[1299,659]],1.47,ivory]
  ])jar.stroke(path,w,m,1.68)
  // Hinged wire loop, two ears and the sprung handle over the crown.
  nib(arc(a=>jar.point(a,617,1.42),0,tau,28),[.9,1.17,.97,.91],slate,1)
  const top=pt(1314,599,162)
  for(const s of [-1,1]){
    const p=jar.point(s*1.56,617,1.61)
    beam(p.clone().add(V(0,0,-3)),p.clone().add(V(0,0,3)),2.19,nickel)
    nib([p,jar.point(s*1.42,608,1.96),top.clone().add(V(s*12,.48,0)),top.clone().add(V(0,.61,0))],[.89,1.17,.92,.98],pen,5)
  }
  jar.trace(pen,[[-.75,617],[-.59,620],[-.42,626],[-.19,629],[.16,628],[.28,622],[.57,617]],1.14,2.47)
  jar.trace(white,[[-.42,617],[-.34,620],[-.27,624]],.92,2.64)
  jar.trace(light,[[2.37,607],[2.49,616],[2.3,632],[2.27,634]],1.48)
}

// The two small bottles show opposite faces of their labels from the
// counter and from the cashier's end of the set.
export function sideBottles({vessel}){
  for(const [z,body,stop,rows] of [
    [102,jade,red,[[479,73,8],[481,73,9.5],[489,72,9.2],[496,71,10.2],
      [505,70,9.1],[510,70,8],[531,68,8.4],[543,67,9.6],[548,67,12],
      [552,67,18],[561,67,25],[572,67,27],[646,67,27.8,.34],[665,67,26.4,1],[670,67,23,1]]],
    [75,brandy,dark,[[535,173,9.5],[536,173,11.2],[541,173,11.1],[546,173,11.7],
      [551,173,10.4],[554,173,9.7],[562,173,9.2],[565,173,10.4],[568,173,15.6],
      [572,173,19.6],[576,173,21.2],[583,173,21.5],[649,173,21,.42],[667,173,20.3,1],[670,173,17,1]]]
  ]){
    const b=vessel(z,rows,28),top=rows[0][0],cap=rows[4][0],neck=rows[7][0]
    b.skin(stop,top,cap)
    b.disk(stop,top)
    b.skin(body,cap,670)
    b.disk(body,670)
    b.skin(stop,cap+2,cap+5,.73)
    b.skin(paper,593,645,.54)
    b.wash(pale,[[579,-1,1.4],[585,-1.2,1.45],[589,-1.2,1.17]],.82)
    for(const y of [top+2,cap-9,cap+1,neck+3,594,643,665])b.ring(pen,y,.9,[.7,.95,.71,.76])
    b.trace(light,[[-.72,top+2],[-.68,top+7],[-.76,cap-11]],1.91)
    b.trace(ivory,[[-.74,cap+3],[-.83,cap+9],[-.72,neck]],2.1)
    b.trace(slate,[[-1.1,cap],[-1.11,neck],[-1.26,neck+15],[-1.12,neck+24]],1.09)
    b.trace(light,[[-.89,neck+6],[-.77,neck+13],[-.71,neck+22]],1.67)
    b.trace(ivory,[[2.52,neck+7],[2.42,neck+17],[2.36,581],[2.46,590]],1.54)
    b.trace(grey,[[1.88,616],[1.82,627],[1.77,638]],.94)
    b.trace(brown,[[2.59,602],[2.87,598],[3.32,601],[3.38,603],[3.04,602],[2.74,606]],1.19)
    b.trace(wine,[[2.7,612],[3.01,618],[3.5,613],[3.19,616],[2.82,625],[3.46,624]],1.76)
    for(const y of [635,639,641])b.trace(slate,[[2.51,y-.27],[2.89,y],[3.47,y-.65]],.61)
  }
}
