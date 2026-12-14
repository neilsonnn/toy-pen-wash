import {randomStream} from './paper.js'
import {wall,face,ground,rect,pen,iron,black,steel,sand,brass,sooty,scratch,chalk,wash,lamp} from './last-train-tools.js'
import {label} from './last-train-signs.js'

const shadow=wash('#51616e','#3a4752')
const trim=wash('#495f67','#313c42')
const sky=wash('#9fb0bf','#8595a6')
const dull=wash('#798b92','#586e77')
const teal=wash('#658084','#4d656e')
const indigo=wash('#30427e','#213260')
const navy=wash('#344592','#303a71')
const cobalt=wash('#556ba3','#445881')
const red=wash('#db4937','#932d27')
const gold=wash('#c89a4e','#9b5e30')
const jade=wash('#699669','#415c42')
const wheat=wash('#e4d5ab','#b8a883')
const warm=lamp('#f2d3a1')
const wallX=4.657

function retainingWall(w){
  const {box,trace,line,rod}=w
  const slab=[sky,wash('#a5b5c3','#91a0b0'),wash('#90a4b1','#738a9a')]
  const rand=randomStream(2555)
  for(let i=0;i<16;i++){
    const z=-8.301+i*.876
    const map=wall(wallX,0,z)
    box(slab[i%3],wallX+.152,1.816,z,.304,3.631,.879)
    box(teal,wallX-.026,.106,z,.065,.212,.876)
    box(shadow,wallX-.022,3.138,z,.04,1.483,.876)
    trace(pen,.004,map,[[.43,0],[.436,1.481],[.429,2.415],[.431,3.813]],.04,1,false)
    if(i%3===0){
      box(dull,wallX-.088,2.053,z-.419,.124,4.946,.124)
      box(trim,wallX-.107,.143,z-.419,.236,.271,.24)
    }
    for(let j=0;j<13;j++){
      const u=rand()*.84-.421, v=.166+rand()*2.531
      const d=v>2.389?.052:.006, h=.012+rand()**3*.299
      trace(j%3?sooty:pen,.0046,map,[[u,v],[u+.011,v+.014],[u+.008,v+h],[u-.009,v+h*.831]],d)
    }
    for(let j=0;j<4;j++){
      const u=rand()*.604-.339, v=.21+rand()*2.438
      trace(sooty,.005,map,[[u,v],[u+.071,v-.004],[u+.143,v+.005],[u+.179,v]],v>2.398?.057:.009)
    }
  }
  box(shadow,4.621,4.391,-1.721,.427,1.615,14.408)
  box(trim,3.876,3.221,-1.772,1.468,.152,15.059)
  box(iron,3.934,3.152,-1.772,.05,.168,14.993)
  for(const d of [3.257,3.559])line(pen,.006,[[d,3.129,-9.17],[d,3.131,-6.37],[d,3.13,-3.831],[d,3.129,-1.71]])
  for(let i=0;i<12;i++){
    const z=-8.635+i*1.274
    box(iron,3.368,3.131,z,.236,.062,1.123)
    box(warm,3.365,3.098,z,.162,.024,1.092)
    rod(steel,[3.348,3.095,z+.505],[3.401,3.095,z+.505],.019)
  }
}

export function concourse(w){
  retainingWall(w)
  chairs(w)
  vending(w)
  bins(w)
  placards(w)
  conduit(w)
}

function chairs(w){
  const {box,rod,shell,line,plate}=w
  const tomato=wash('#e65335','#ab362b',.078), seam=wash('#6e332b','#41232a')
  const cushion=wash('#ce4b38','#9d2f27')
  const coral=lamp('#ffc18a')
  const shoe=wash('#404448','#272837')
  // One-piece formed seats. A shallow bucket across the width and a lip
  // under the front edge are visible from below as well as the aisle.
  const profile=[[3.742,.472],[3.722,.479],[3.727,.504],[3.786,.527],[3.955,.505],
    [4.017,.513],[4.052,.576],[4.093,.714],[4.137,.804],[4.183,.864],[4.214,.88],
    [4.235,.866],[4.157,.69],[4.116,.576],[4.063,.482],[3.996,.455],[3.834,.476]]
  const frames=[-6.619,-6.096]
  box(shoe,3.996,.409,-6.36,.068,.062,1.013)
  for(const z of frames){
    for(const s of [-1,1]){
      const foot=[3.962+s*.176,.024,z+s*.011]
      rod(shoe,foot,[3.957+s*.093,.434,z],.017)
      box(shoe,foot[0],.019,foot[2],.064,.038,.071)
      line(pen,.0044,[foot,[3.951+s*.145,.237,z+.009],[3.949+s*.09,.409,z]])
    }
    box(shoe,3.953,.439,z,.373,.039,.048)
  }
  for(let i=0;i<4;i++){
    const z=-6.761+i*.273
    shell(i===1?cushion:tomato,profile,[-.131,-.116,-.071,0,.074,.117,.132].map(d=>
      (x,y)=>[x+.073+(x>4?.012-.02*(d/.131)**2:0),y-.022+.021*(d/.131)**2,z+d*(y>.72?.9:1)]))
    const rim=profile.slice(0,11).map(([x,y])=>[x+.066,y-.002,z+.133*(y>.72?.9:1)])
    line(seam,.006,rim,2,false)
    line(pen,.0045,rim.map(([x,y,z])=>[x-.004,y+.007,z+.006]))
    line(coral,.005,[[4.119,.602,z-.101],[4.171,.725,z-.101],[4.198,.767,z-.08]])
    line(coral,.004,[[3.79,.489,z-.104],[3.81,.502,z],[3.797,.488,z+.107]])
    rod(shoe,[3.871,.441,z],[4.166,.469,z],.018)
  }
  plate(wash('#5f7572'),ground(0,.017,0),[[3.656,5.851],[4.633,5.713],[4.631,6.972],[4.216,6.899],
    [4.148,6.778],[3.731,6.719],[3.797,6.548],[3.757,6.177],[3.778,6.038]],.001,.006)
}

function vending(w){
  const {box,panel,rod,plate,trace,line}=w
  const x=4.033,z=-5.541
  const front=wall(x,0,z), side=face(4.245,0,-5.319)
  const inkBlue=wash('#243360','#222648')
  const faceBlue=wash('#354988','#223265')
  const lift=wash('#5a6dab','#475591')
  const recess=wash('#263447','#20242b')
  const colour=[red,gold,wheat,sky,jade,red,navy]
  box(trim,4.243,.019,z,.563,.039,.56)
  box(steel,4.244,.049,z,.511,.026,.52)
  box(inkBlue,4.261,1.137,z,.461,2.165,.489)
  box(faceBlue,x-.008,1.156,z,.038,2.108,.477)
  box(navy,4.265,1.158,-5.302,.419,2.111,.029)
  panel(inkBlue,front,.227,1.147,.046,2.132,.042,.006,.042)
  panel(lift,front,.205,1.199,.017,2.043,.046,.003,.008)
  panel(inkBlue,front,0,1.666,.466,.906,.043,.016,.022)
  panel(wheat,front,-.013,1.732,.388,.702,.051,.014)
  // Three metal channels with stamped prices, differently shaped cans,
  // a pale backlight panel and individual selection tabs.
  for(let j=0;j<3;j++){
    const height=1.362+.22*j
    panel(j===2?sky:recess,front,-.009,height+.089,.398,.185,.061,.006)
    panel(iron,front,-.009,height-.003,.411,.049,.089,.008,.047)
    panel(j?steel:brass,front,-.013,height+.017,.398,.017,.099,.002)
    for(let i=0;i<6;i++){
      const u=-.179+.064*i, h=.113+.018*(i%3)
      const c=colour[(i+3*j)%colour.length]
      rod(c,front(u,height+.03,.083),front(u,height+.03+h,.083),.026)
      rod(steel,front(u,height+.03+h,.083),front(u,height+.037+h,.083),.023)
      rod(j%2?wheat:steel,front(u,height+.062,.083),front(u,height+.078,.083),.0265)
      panel(i===j?warm:sand,front,u,height-.003,.041,.022,.105,.004)
      trace(chalk,.0025,front,[[u-.008,height+.081],[u-.011,height+.108],[u-.009,height+.133]],.112)
    }
    if(j===2){
      panel(wheat,front,.006,2.051,.342,.074,.073,.009)
      panel(steel,front,-.16,2.06,.028,.043,.081,.001)
    }
  }
  panel(iron,front,.178,1.468,.042,.161,.089,.009,.05)
  panel(steel,front,.187,1.527,.022,.051,.098,.009)
  panel(recess,front,-.037,.995,.295,.362,.054,.026)
  panel(dull,front,-.041,.936,.233,.194,.061,.019)
  panel(jade,front,-.087,1.062,.11,.064,.067,.014)
  panel(black,front,.035,.986,.048,.061,.073,.01)
  panel(warm,front,-.062,.858,.067,.012,.072,.002)
  panel(iron,front,.123,1.094,.077,.143,.073,.018)
  panel(black,front,.121,1.111,.026,.103,.084,.008)
  panel(recess,front,-.034,.382,.396,.252,.049,.027,.021)
  panel(teal,front,-.034,.371,.336,.162,.063,.009)
  panel(iron,front,-.03,.306,.364,.036,.069,.011)
  panel(wheat,front,-.073,.368,.063,.018,.071,.002)
  panel(red,front,.171,.416,.038,.068,.064,.006)
  trace(pen,.004,front,[[-.188,.417],[-.156,.323],[.06,.331],[.14,.328]],.08)
  panel(iron,side,-.131,.171,.142,.062,.051,.01)
  panel(steel,side,-.131,.169,.104,.039,.058,.006)
  panel(cobalt,side,-.033,1.896,.181,.108,.045,.007)
  for(let k=0;k<3;k++)trace(lift,.004,side,[[-.106,1.908-.021*k],[-.059,1.943-.017*k],[-.003,1.889-.025*k],[.032,1.933-.02*k]],.061)
  trace(pen,.005,side,[[-.208,.084],[-.21,.987],[-.214,2.211]],.048)
  line(pen,.005,[[3.963,.071,-5.796],[3.959,.076,-5.553],[3.965,.071,-5.284],[4.422,.065,-5.284]])
  plate(trim,ground(0,.015,0),[[3.921,5.824],[4.146,5.764],[4.645,5.804],[4.651,5.073],[4.123,5.161],[4.017,5.231],[3.911,5.196]],.005,.008)
}

function bins(w){
  const {shell,plate,panel,trace,line,box}=w
  const rim=wash('#d2d1bc','#898a79')
  const slate=wash('#799092','#5e7676')
  const mint=wash('#819c91','#607d76')
  for(let i=0;i<2;i++){
    const x=i?4.147:4.142, z=i?-4.432:-4.803, h=i?.857:.721
    const map=wall(x,0,z)
    const width=.302
    shell(i?mint:slate,rect(0,0,.41,width,.016),[[.006,.951],[h-.243,1],[h-.136,1]].map(([y,k])=>
      (u,v)=>[x+.188+k*u,y,z+k*v]))
    box(iron,x+.181,h-.136,z,.397,.024,width+.013)
    const profile=[[x-.022,h-.136],[x-.022,h-.1],[x+.006,h-.072],[x+.307,h+.125],
      [x+.371,h+.124],[x+.38,h+.092],[x+.37,h-.131]]
    shell(i?mint:slate,profile,[face(0,0,z-.157),face(0,0,z+.157)])
    const lid=(u,v,d=0)=>[x+.143+v,h+.025+v*.602+d,z+u]
    plate(rim,lid,rect(0,0,.251,.261,.017),.015,.009)
    plate(trim,lid,rect(0,.002,.204,.087,.037),.019,.011)
    plate(black,lid,rect(0,.002,.195,.045,.022),.023,.012)
    trace(pen,.004,lid,[[-.099,-.004],[-.079,.05],[.061,.057],[.117,.024]],.032)
    trace(pen,.004,map,[[-.157,h-.148],[-.084,h-.156],[.071,h-.158],[.151,h-.148]],.024)
    trace(chalk,.006,map,[[-.168,h-.16],[-.112,h-.176],[-.102,h-.172]],.027)
    trace(sooty,.004,map,[[.092,.106],[.11,.159],[.129,.211],[.129,.399]],.01)
    if(i===0)trace(wheat,.006,map,[[-.034,h-.162],[-.003,h-.188],[.024,h-.159]],.019)
    const front=face(x+.205,0,z+.16)
    trace(sooty,.004,front,[[-.205,.008],[-.209,.339],[-.209,h-.123]],.008)
    trace(pen,.004,front,[[.104,h-.107],[.177,h-.111],[.201,h-.078],[.201,h+.086]],.012)
    line(sooty,.004,[[x,.007,z-.151],[x,.011,z+.151],[x+.386,.011,z+.151]])
    trace(scratch,.003,front,[[-.096,h-.161],[.061,h-.152],[.17,h-.161]],.017)
    trace(sooty,.003,front,[[-.074,.008],[-.054,.23],[-.079,.266]],.008)
    panel(i?dull:teal,map,0,.312,.197,.432,.024,.003)
    trace(i?dull:indigo,.005,map,[[-.052,.369],[-.061,.399],[-.022,.412],[.006,.339],[.007,.311]],.029)
    trace(i?chalk:steel,.004,map,[[.065,.122],[.031,.157],[.03,.206]],.027)
    panel(steel,map,-.124,h-.189,.041,.023,.022,.008)
    plate(trim,ground(x,.008,z),[[-.048,-.174],[.413,-.181],[.414,.203],[.086,.183],[-.054,.161]],.004,.01)
  }
}

function placards(w){
  const {panel,trace,plate}=w
  const ad=wall(4.574,1.834,-5.166)
  panel(iron,ad,0,0,.607,1.224,.018,.012,.092)
  panel(wheat,ad,0,0,.579,1.18,.029,.009)
  panel(navy,ad,0,.084,.531,.803,.037,.009)
  panel(red,ad,.001,.532,.552,.113,.037,.002)
  panel(cobalt,ad,0,-.224,.489,.131,.042,.009)
  label(w,ad,'東京駅',-.23,.526,.072,iron,.044,1.074)
  label(w,ad,'最終電車',-.241,-.216,.099,indigo,.049,1.219)
  // Brushed enamel logotype and small printing on the cream foot.
  for(const [i,path] of [
    [[-.191,.28],[-.163,.324],[-.077,.45],[-.03,.428],[-.069,.401],[-.131,.295],[-.173,.169],[-.208,.125],[-.142,.359]],
    [[-.135,.337],[-.006,.355],[.047,.32],[.017,.244],[-.068,.283],[-.09,.195],[-.077,.089],[.037,.142]],
    [[.091,.423],[.154,.367],[.142,.313],[.116,.29]],
    [[.071,.3],[.122,.27],[.211,.261],[.189,.401],[.24,.151]],
    [[-.208,.053],[-.179,-.002],[-.106,.056],[-.033,.013],[.074,.052],[.164,.019],[.211,.072]]
  ].entries()){
    trace(iron,i===4?.01:.021,ad,path,.059)
    trace(chalk,i===4?.007:.015,ad,path,.081)
  }
  for(let i=0;i<6;i++)panel(trim,ad,-.033,-.382-.032*i,.25+i%3*.044,.009,.042,0)
  panel(jade,ad,.189,-.46,.086,.103,.048,.024)
  const bill=wall(4.567,2.426,-6.759)
  panel(iron,bill,0,0,.672,.889,.026,.013,.096)
  panel(sand,bill,0,0,.619,.827,.036,.004)
  panel(navy,bill,.001,-.212,.624,.116,.043,.002)
  label(w,bill,'駅',-.19,.114,.368,pen,.067)
  label(w,bill,'京駅',-.16,-.33,.093,sooty,.052,1.904)
  const list=wall(4.562,1.661,-8.311)
  panel(iron,list,0,0,.283,.661,.019,.004,.109)
  panel(gold,list,0,0,.229,.609,.029,.001)
  for(let i=0;i<12;i++)panel(sooty,list,0,.239-.041*i,.172-.029*(i%4),.01,.034,0)
  plate(wash('#82929e'),wall(4.598,0,-7.694),[[.439,2.812],[.641,2.692],[.496,2.173],[.427,2.112],[.367,1.932]],.024)
}

function conduit(w){
  const {box,line,rod,panel,trace,ball}=w
  const rand=randomStream(629)
  const cable=wash('#28252a','#1b1a1f')
  const cold=wash('#506572','#354754')
  for(let i=0;i<7;i++){
    const z=-7.727+i*.934
    box(iron,4.203,3.132,z,.931,.092,.118)
    box(cold,4.168,3.135,z,.726,.118,.082)
    box(trim,4.392,3.006,z,.476,.067,.111,0,0,-.576)
    box(iron,4.59,2.831,z,.118,.127,.236)
    for(let k=0;k<(i%3===0?4:2);k++){
      const d=z+.074*k, u=4.019+.063*k
      const height=.688+.572*rand()
      line(k===1?cold:cable,.015-.002*k,[[u,3.271,d-.154],[u,3.106,d],[u+.143,3.018,d+.049],
        [u+.216,3.074,d+.06],[4.426,2.84,d+.029],[4.468,3.237-height*.69,d-.01],
        [4.448+.121*rand(),3.158-height,d+.077],[4.548,3.201-height,d+.136]],4,false)
    }
    line(sooty,.007,[[4.283,3.026,z],[4.392,2.792,z+.329],[4.51,2.615,z+.671],[4.502,2.68,z+.858]])
    line(pen,.004,[[4.309,3.045,z],[4.401,2.816,z+.329],[4.512,2.643,z+.671],[4.506,2.697,z+.858]])
  }
  for(const x of [3.928,4.11,4.209])rod(iron,[x,3.103,-8.812],[x,3.103,1.946],.032)
  line(black,.012,[[4.157,3.198,-7.762],[4.214,2.686,-7.53],[4.07,2.292,-7.392],
    [4.112,2.252,-7.181],[4.287,2.322,-6.974],[4.435,2.766,-6.875]],5,false)
  box(trim,4.057,2.663,-5.478,.13,.238,.177,0,0,.356)
  box(steel,4.014,2.671,-5.413,.11,.191,.063,0,0,.356)
  // Camera mount above the cables, fork, pivot and recessed lens.
  const z=-6.31
  box(trim,3.59,3.986,z,1.744,.091,.071)
  box(iron,2.8,3.832,z,.034,.291,.043)
  box(cold,2.804,3.545,z,.272,.226,.404,.16)
  box(trim,2.803,3.673,z,.303,.022,.443,.16)
  box(black,2.746,3.554,z+.212,.186,.124,.027,.16)
  ball(iron,[2.741,3.535,z+.228],.068,.065,.028)
  ball(steel,[2.724,3.565,z+.253],.011)
  line(iron,.019,[[2.906,3.609,z-.118],[3.071,3.807,z-.041],[3.115,3.99,z+.041],[3.506,3.958,z+.032]])
  line(pen,.007,[[3.189,4.021,z-.01],[3.401,3.914,z+.022],[4.116,3.928,z+.041],[4.483,3.924,z-.012]])
  const support=face(3.941,3.751,-8.257)
  panel(iron,support,0,0,.059,.883,.015,.003)
  trace(pen,.005,support,[[-.683,.276],[-.318,.269],[.049,.269],[.638,.298]],.026)
  trace(pen,.005,face(2.806,3.554,z+.25),[[-.103,.071],[-.11,-.059],[.031,-.065],[.053,.006],[.057,.057],[-.106,.073]],.011)
}
