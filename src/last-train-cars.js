import * as T from 'three'
import {workshop,face,wall,rect,ground,light,lamp,wash,pen,iron,black,steel,sand,sooty,chalk} from './last-train-tools.js'
import {sign} from './last-train-signs.js'

export const runSeconds=24
export const carLength=10.41, cars=4, clearance=.19
const body=wash('#d9d9cf','#adb4b9'), cream=wash('#eee7d4','#b2b4ad')
const orange=wash('#e57c41','#cb5833')
const cab=wash('#344354','#202433'), roof=wash('#506274','#283143')
const rubber=wash('#1a1922','#12121c'), glass=wash('#294064','#1d263c',.17)
const glassLight=wash('#527091','#37486d',.13), shine=wash('#abc8d3','#6288ac')
const skylight=wash('#abc8d3','#6288ac',.14)
const lampCase=wash('#572537','#391a26',0,{seamInk:0}), red=lamp('#fb3733')
const half=1.125, rail=-.29

// The reference seat-height camera is 95cm from the platform. Cars
// approach from beyond the far clip and clear even the rear of the set
// before the absolute 24-second clock rolls over to the next service.
export function trainPosition(time){
  const t=T.MathUtils.euclideanModulo(time,runSeconds)
  const approach=Math.max(0,11-t)
  const depart=Math.max(0,t-13.5)
  return -5.04-1.08*approach**2+.98*depart**2
}

function carBody(w){
  const {box,rod,shell,line,plate,panel,trace}=w
  const z=-carLength/2
  // Continuous bent roof with a rolled eave. The paint band returns
  // around both end pillars at full panel depth.
  box(body,0,1.178,z,half*2,2.166,carLength-.036)
  const section=[[-half,2.223],[-half,2.298],[-1.089,2.371],[-1.008,2.442],[-.76,2.548],
    [-.42,2.591],[0,2.609],[.42,2.591],[.77,2.548],[1.002,2.458],[1.096,2.382],[half,2.32],[half,2.223]]
  shell(roof,section,[-carLength,-carLength+.123,-.123,0].map((a,j)=>
    (x,y)=>[x*(j===0||j===3?.992:1),y-(j===0||j===3?.018:0),a]))
  box(orange,0,.752,z,half*2+.016,.246,carLength-.028)
  box(iron,0,.09,z,half*2+.018,.067,carLength-.011)
  box(black,0,.012,z,1.76,.136,carLength-.14)
  for(const d of [-1.61,-carLength+1.61]){
    box(iron,0,-.083,d,1.6,.225,1.68)
    for(const a of [-.55,.55]){
      rod(black,[-.984,-.08,d+a],[.984,-.08,d+a],.062)
      for(const s of [-1,1]){
        rod(black,[s*.628,-.08,d+a],[s*.789,-.08,d+a],.21,20)
        rod(cab,[s*.771,-.08,d+a],[s*.798,-.08,d+a],.143,18)
        rod(steel,[s*.793,-.08,d+a],[s*.83,-.08,d+a],.056)
      }
    }
  }
  for(const dz of [-1.71,-4.1,-6.31,-8.63]){
    box(roof,0,2.61,dz,1.44,.172,1.36)
    for(let k=0;k<8;k++)box(cab,0,2.7,dz-.57+k*.161,1.36,.016,.081)
  }
  for(const s of [-1,1]){
    const side=wall(s*half,0,0,s)
    const pane=(m,z,y,w,h,d,r,t)=>panel(m,side,-s*z,y,w,h,d,r,t)
    function stroke(path,r=.005,m=pen,d=.021){
      trace(m,r,side,path.map(([u,v])=>[-s*u,v]),d)
    }
    for(const [y,width,c] of [[2.203,.009,pen],[2.17,.006,sooty],[.873,.004,pen],[.628,.005,sooty],[.143,.007,pen]]){
      line(c,width,[side(.05*s,y,.011),side(3.46*s,y-.003,.011),side(7.46*s,y+.004,.011),side((carLength-.04)*s,y,.011)])
    }
    // Passenger door wells and rubber seals, separately framed panes,
    // emergency releases and the small driver's access leaf.
    for(const [dz,wid] of [[-.448,.647],[-1.86,1.266],[-6.54,1.25],[-9.612,1.254]]){
      const single=wid<1
      pane(rubber,dz,1.153,wid,1.97,.015,.039,.025)
      pane(cream,dz,1.152,wid-.04,1.927,.02,.028)
      pane(orange,dz,.751,wid-.04,.247,.024,.001)
      const h=single?.876:.75
      for(const n of single?[0]:[-1,1]){
        const p=dz+n*wid*.238, w=wid*(single?.57:.297)
        pane(rubber,p,1.612,w,h,.029,.075)
        pane(glass,p,1.614,w-.039,h-.044,.034,.05)
        pane(glassLight,p,1.729,w-.045,h-.297,.037,.045)
        stroke([[p-.096,1.676],[p+.028,1.73],[p+.106,1.756]],.015,shine,.046)
      }
      if(!single)stroke([[dz,.187],[dz,1.489],[dz,2.103]],.008,pen,.031)
      else {
        pane(cab,dz+.156,.907,.143,.081,.029,.024)
        pane(steel,dz+.144,.919,.143,.026,.043,.01)
      }
      pane(steel,dz,.207,wid-.07,.059,.036,.006,.039)
      pane(iron,dz-wid*.416,.396,.037,.078,.034,.006,.012)
      stroke([[dz-wid*.464,.87],[dz-wid*.467,1.346],[dz-wid*.458,2.03]],.004,sooty,.031)
    }
    for(const [dz,span,n] of [[-4.18,3.048,4],[-8.06,1.488,2]]){
      pane(cab,dz,1.539,span,.959,.015,.059,.024)
      pane(sand,dz,1.536,span-.041,.916,.022,.039)
      const pitch=(span-.068)/n
      for(let i=0;i<n;i++){
        const u=dz+pitch*(i-(n-1)/2)
        pane(rubber,u,1.541,pitch-.019,.861,.031,.036)
        pane(i%2?glassLight:glass,u,1.539,pitch-.064,.815,.038,.014)
        pane(skylight,u,1.352,pitch-.071,.417,.042,.019)
        pane(steel,u,1.807,pitch-.025,.026,.052,.003)
        pane(cab,u+.23,1.474,.028,.622,.048,.004)
        stroke([[u-.3,1.661],[u-.08,1.74],[u+.031,1.794]],.008,shine,.053)
        stroke([[u-.051,1.513],[u+.051,1.559],[u+.126,1.613]],.01,chalk,.054)
        stroke([[u-.336,1.123],[u-.305,1.056],[u+.303,1.062]],.005,pen,.048)
      }
    }
    pane(iron,-.998,1.443,.092,.143,.021,.014)
    pane(cream,-.998,1.458,.042,.077,.028,.011)
    pane(cab,-.913,1.978,.214,.241,.023,.027)
    pane(cream,-.913,1.979,.174,.199,.028,.01)
    trace(pen,.012,side,[[-.061,1.945],[.002,2.027],[.029,1.906]].map(([u,v])=>[s*.913+u,v]),.042)
    pane(iron,-5.103,.433,.088,.085,.017,.038)
    pane(steel,-5.103,.433,.05,.05,.024,.02)
    pane(red,-5.603,2.23,.078,.034,.024,.011)
    for(let i=0;i<9;i++){
      const d=-.226-i*1.157
      stroke([[d,.263],[d+.007,.254],[d+.023,.258]],.004,sooty,.016)
    }
    // A curved reflection in the near glazing on both sides.
    plate(shine,side,[[s*.59,1.867],[s*.337,1.937],[s*.33,1.915],[s*.571,1.828]],.045,.005)
  }
}

function endCab(parent){
  const w=workshop(parent,'Driving cab')
  const {box,rod,ball,panel,plate,trace}=w
  const end=face(0,0,0)
  function stroke(pts,r=.006,m=pen,d=.066){trace(m,r,end,pts,d)}
  function inset(m,x,y,a,b,d,r=.012,t=.013){panel(m,end,x,y,a,b,d,r,t)}
  inset(body,0,1.17,2.24,2.173,.019,.069,.06)
  inset(orange,0,.752,2.244,.246,.025,.018)
  plate(cab,end,[[-1.12,2.27],[-1.079,2.361],[-1.005,2.437],[-.76,2.532],[-.42,2.575],[0,2.591],
    [.42,2.576],[.771,2.528],[1.008,2.443],[1.09,2.361],[1.119,2.271],[1.119,2.038],[-1.117,2.048]],.028,.04)
  plate(roof,end,[[-1.011,2.422],[-.753,2.54],[-.371,2.557],[-.077,2.354],[.25,2.31],[.789,2.19],
    [-.486,2.077],[-.737,2.254]],.034,.01)
  stroke([[-.746,2.54],[-.495,2.528],[-.156,2.323],[.32,2.285],[.95,2.207]],.008,pen,.04)
  // Central gangway, nested gaskets and a curved return to the ceiling.
  inset(black,0,1.191,.811,2.228,.05,.048,.056)
  inset(cream,0,1.188,.754,2.18,.063,.031,.03)
  inset(iron,0,1.234,.629,1.97,.078,.051,.024)
  inset(body,0,1.232,.586,1.936,.084,.053)
  plate(cab,end,[[-.377,2.232],[.375,2.217],[.373,1.642],[-.373,1.938]],.094,.012)
  inset(black,0,1.664,.443,.84,.107,.051,.025)
  inset(glass,0,1.665,.407,.804,.117,.04)
  inset(glassLight,.008,1.601,.36,.666,.124,.024)
  stroke([[-.15,1.271],[-.143,1.812],[-.102,1.891],[.016,1.878],[.038,1.262]],.011,pen,.135)
  stroke([[.023,1.915],[-.067,1.97],[-.196,2.012]],.012,shine,.137)
  stroke([[.096,1.27],[.088,1.855],[.126,1.889],[.181,1.902]],.006,pen,.134)
  stroke([[-.26,.284],[-.242,.377],[-.16,.46],[.168,.451],[.258,.375],[.269,.278]],.005,sooty,.102)
  inset(iron,-.244,1.031,.152,.034,.12,.009,.042)
  inset(steel,-.243,1.043,.142,.022,.142,.006)
  inset(black,0,2.444,.481,.2,.071,.043,.054)
  for(const s of [-1,1]){
    const x=s*.763
    // Deep blue laminated glass and cab partitions with a strip of cold
    // reflected fluorescent light above the dashboard.
    inset(black,x,1.523,.719,1.37,.061,.083,.045)
    inset(cab,x,1.525,.674,1.313,.068,.073)
    inset(rubber,x,1.537,.632,.885,.077,.042)
    inset(glass,x,1.538,.599,.851,.089,.037)
    plate(glassLight,end,[[x-.289,1.957],[x+.288,1.947],[x+.292,1.789],[x-.126,1.7],[x-.292,1.614]],.096)
    inset(roof,x+s*.21,1.32,.118,.406,.1)
    const reflected=wash('#3d5c86','#29324d')
    plate(reflected,end,[[x-.251,1.743],[x-.089,1.711],[x+.153,1.811],[x+.265,1.741],[x+.262,1.697],[x+.041,1.626],[x-.255,1.642]],.101,.006)
    plate(cab,end,[[x-.252,1.478],[x-.149,1.492],[x-.12,1.573],[x+.009,1.642],[x+.013,1.186],[x-.262,1.171]],.098,.007)
    inset(glassLight,x+s*.216,1.4,.071,.237,.114,.016)
    stroke([[x+.206,1.289],[x+.218,1.411],[x+.189,1.515],[x+.17,1.52],[x+.181,1.279]],.004,pen,.123)
    stroke([[x-.299,1.199],[x-.128,1.209],[x+.207,1.203],[x+.289,1.185]],.007,pen,.12)
    stroke([[x-.254,1.182],[x-.039,1.178],[x+.218,1.182]],.003,shine,.123)
    stroke([[x-.134,1.117],[x-.141,.984],[x-.186,.931],[x-.176,.856]],.003,sooty,.091)
    inset(glassLight,x,1.153,.568,.095,.103,.009)
    inset(iron,x+s*.156,1.444,.026,.628,.11,.004)
    stroke([[x-.303,1.674],[x-.193,1.719],[x-.126,1.731],[x+.121,1.746],[x+.286,1.8]],.006,pen,.109)
    stroke([[x-.274,1.598],[x-.14,1.648],[x+.072,1.674],[x+.172,1.713],[x+.257,1.767]],.005,pen,.112)
    stroke([[x-.226,1.853],[x-.147,1.846],[x-.006,1.851],[x+.118,1.897]],.004,pen,.114)
    stroke([[x-.289,1.798],[x-.079,1.891],[x+.123,1.913]],.014,shine,.118)
    stroke([[x-.289,1.798],[x-.205,1.845],[x-.124,1.863]],.01,chalk,.124)
    // Twin linkage arms, rubber blades and pivot bolts.
    for(const v of [-.014,.014]){
      rod(black,[x+v,1.012,.147],[x-s*.211+v,1.546,.147],.012)
      rod(sand,[x+v,1.025,.159],[x-s*.211+v,1.546,.159],.005)
    }
    inset(iron,x-s*.223,1.54,.028,.412,.157,.008,.038)
    inset(steel,x-s*.222,1.51,.012,.327,.167,.004)
    inset(rubber,x,1.009,.142,.044,.145,.019,.058)
    ball(steel,[x,1.023,.147],.022)
    inset(rubber,x,2.043,.652,.26,.118,.039,.055)
    inset(lampCase,x,2.039,.607,.222,.13,.03)
    // Red lower lamps have cast-metal hoods and grooved reflectors.
    inset(iron,x,.637,.478,.248,.066,.041,.041)
    inset(steel,x,.64,.446,.217,.083,.025,.021)
    inset(cab,x,.644,.415,.175,.099,.017)
    inset(lampCase,x+s*.11,.649,.195,.162,.122,.049,.036)
    inset(red,x+s*.112,.649,.162,.131,.129,.058)
    inset(lamp('#ff9681'),x+s*.131,.664,.092,.07,.132,.026)
    inset(glassLight,x-s*.077,.643,.16,.127,.11,.009)
    stroke([[x-.213,.78],[x+.022,.778],[x+.203,.786]],.012,iron,.123)
    stroke([[x-.193,.754],[x-.02,.749],[x+.216,.756]],.005,sand,.128)
    plate(iron,end,[[x-.213,.341],[x+.204,.338],[x+.142,.228],[x-.157,.232]],.057,.035)
    for(let i=0;i<3;i++)inset(cab,x,.25+i*.029,.288+.029*i,.02,.067,.005)
    stroke([[x-.134,.32],[x-.056,.336],[x+.083,.336],[x+.147,.323]],.005,sand,.073)
    stroke([[x-.209,.342],[x-.218,.319],[x-.17,.247],[x-.124,.228]],.005,pen,.079)
    stroke([[x-.208,.335],[x-.169,.355],[x+.171,.352],[x+.217,.334]],.004,steel,.076)
    inset(steel,s*.109,2.444,.194,.175,.083,.021)
    inset(lamp('#ffebac'),s*.109,2.446,.147,.129,.101,.015,.024)
    inset(lamp('#fffbe1'),s*.109,2.449,.113,.102,.109,.011)
    for(const h of [.345,1.198,2.134])inset(iron,s*.33,h,.021,.071,.105,.007)
    for(const x of [s*.231,s*.039])ball(steel,[x,.274,.106],.016)
    // Mirror assembly, platform-level grab rail and panel seams.
    for(const y of [1.873,2.067])rod(steel,[s*1.081,y,.04],[s*1.183,y,.138],.013)
    inset(sand,s*1.187,1.947,.104,.306,.154,.049,.059)
    inset(iron,s*1.181,1.947,.081,.245,.166,.038)
    inset(shine,s*1.174,1.956,.054,.217,.179,.026)
    stroke([[s*1.067,.174],[s*1.061,.449],[s*1.062,.544]],.004,sooty,.043)
    stroke([[s*.998,.411],[s*.983,.427],[s*1.002,.438]],.005,sooty,.044)
    stroke([[s*.416,.143],[s*.425,.279],[s*.422,.556],[s*.419,.864]],.006,pen,.048)
    stroke([[s*1.058,.803],[s*1.066,.691],[s*1.059,.651],[s*1.067,.487]],.003,pen,.042)
    stroke([[s*.718,.197],[s*.681,.19],[s*.496,.192]],.003,sooty,.042)
    stroke([[s*.588,.476],[s*.761,.463],[s*.905,.489]],.004,sooty,.046)
    for(let j=0;j<5;j++){
      const u=s*(.941+.029*j)
      stroke([[u,.521],[u-.003,.51],[u+.004,.479+.042*Math.cos(j)]],.003,j%2?sooty:sand,.049)
    }
    // Underframe cross-brace, flexible hoses and paired buffers.
    box(iron,s*.489,.016,.042,.281,.139,.152)
    box(steel,s*.489,.053,.119,.23,.046,.055)
    rod(steel,[s*.534,-.009,.09],[s*.654,-.152,.091],.027)
    rod(iron,[s*.654,-.152,.09],[s*.119,-.183,.096],.036)
    w.line(black,.021,[[s*.45,.029,.164],[s*.5,-.106,.18],[s*.266,-.137,.186]])
    light(parent,[x+s*.102,.65,.229],1.069,.94,'#ff1519',.93)
    light(parent,[x+s*.11,.649,.231],.412,.401,'#ff4c0e',.44)
    light(parent,[s*.113,2.457,.184],.97,.77,'#fff1bc',.29)
    light(parent,[s*.113,2.457,.259],1.87,1.33,'#ffffcc',.067)
  }
  // Raised route aerial and a rolled lip along the curved roof.
  w.line(cab,.022,[[-.027,2.564,-.286],[-.071,2.751,-.274],[-.109,2.786,-.266],[-.186,2.735,-.262]],4,false)
  box(iron,-.035,2.615,-.275,.187,.052,.118)
  stroke([[-1.049,2.405],[-.768,2.526],[-.444,2.584],[-.27,2.586]],.005,iron,.054)
  stroke([[-.176,2.59],[.322,2.568],[.76,2.514],[1.046,2.389]],.005,pen,.05)
  stroke([[-.237,2.282],[-.047,2.265],[.336,2.241],[.724,2.222],[1.049,2.205]],.009,pen,.078)
  stroke([[-.175,1.226],[-.211,1.179],[-.201,1.127]],.004,sooty,.091)
  stroke([[-.223,1.224],[-.085,1.206],[.17,1.217],[.217,1.247]],.004,sooty,.097)
  stroke([[.253,1.407],[.258,1.242],[.252,1.06]],.005,sooty,.092)
  stroke([[-.266,.707],[-.27,.591],[-.259,.57]],.003,sooty,.095)
  stroke([[-.289,1.059],[-.222,1.066],[-.146,1.035]],.005,pen,.158)
  box(black,0,.026,.088,.832,.129,.181)
  box(cab,0,-.024,.137,.297,.211,.27)
  inset(iron,0,-.021,.244,.167,.278,.027)
  inset(black,0,-.023,.19,.129,.284,.016)
  stroke([[-.079,.031],[.007,-.019],[-.076,-.081]],.009,steel,.294)
  w.finish()
  return [
    sign(parent,'Destination',[-.763,2.04,.135],'東京駅行き・',23),
    sign(parent,'Service',[.763,2.04,.135],'各停・最終電車・',22)
  ]
}

export function rollingStock(scene,camera){
  const train=new T.Group()
  train.name='Last train · four cars'
  train.position.x=-1.634
  scene.add(train)
  const car=new T.Group()
  const shop=workshop(car,'Passenger car')
  carBody(shop)
  shop.finish()
  const shadows=workshop(train,'Cast underframe')
  const shadow=wash('#121116','#0f0d12',0,{glaze:true})
  const cool=wash('#3a4d52','#344755',0,{glaze:true})
  const apron=ground(0,rail+.009,0)
  const lip=ground(0,.02,0)
  const joints=workshop(train,'Bellows')
  const bodies=[]
  for(let i=0;i<cars;i++){
    const unit=car.clone()
    unit.name='Car '+(i+1)
    if(i===cars-1){
      // Same shell with a mirrored rear vestibule.
      unit.rotation.y=Math.PI
      unit.position.z=-carLength
    }
    const offset=i*(carLength+clearance)
    unit.position.z-=offset
    if(i!==cars-1){
      joints.box(iron,0,1.104,-offset-carLength-.08,1.59,2.126,.214)
      for(let j=0;j<4;j++)joints.box(black,0,1.119,-offset-carLength-.024-j*.056,1.725,2.215,.024)
    }
    shadows.plate(shadow,apron,[[-1.234,-.211],[.356,-.245],[.692,-.118],[1.187,-.126],
      [1.201,7.816],[1.217,10.357],[1.13,10.569],[-.988,10.681],[-1.201,10.514]]
      .map(([x,d])=>[x,d+offset]))
    shadows.plate(cool,lip,[[1.264,-.113],[1.418,.006],[1.523,.58],[1.629,1.581],
      [1.578,3.102],[1.541,3.233],[1.527,3.852],[1.612,5.393],[1.59,6.813],[1.631,7.001],
      [1.642,10.22],[1.263,10.463]].map(([x,d])=>[x,d+offset]))
    train.add(unit)
    bodies.push(unit)
  }
  shadows.finish()
  joints.finish()
  const head=new T.Group(), tail=new T.Group()
  train.add(head,tail)
  head.name='Leading cab'
  tail.name='Trailing cab'
  tail.position.z=-cars*carLength-(cars-1)*clearance
  tail.rotation.y=Math.PI
  const scroll=[...endCab(head),...endCab(tail)]
  const reflected=light(train,[1.689,.04,.359],1.69,5.87,'#ffdea0',.37,true)
  const follow=light(train,[1.317,.041,-.346],1.565,3.48,'#fd3932',.33,true)
  const glint=light(train,[.727,rail+.038,.542],.179,5.52,'#ffe7c1',.74,true)
  // Reject the entire consist outside the camera's depth range. The
  // bounds include the trailing coupler, lamp blooms and the pool of
  // light on the platform. Side rays can extend with the fisheye.
  const bounds=new T.Box3(), cameraBox=new T.Box3()
  bounds.min.set(-2.08,-.42,tail.position.z-1.56)
  bounds.max.set(2.63,3.46,3.45)
  const deposits=[]
  for(const o of [...bodies,head,tail])for(const m of o.children){
    if(m.material?.userData.region!=='set')continue
    const paint=m.material.userData.pigment
    deposits.push({mesh:m,base:paint.slice(0,7),material:m.userData.pigment=paint.slice(),car:o})
  }
  return t=>{
    const phase=T.MathUtils.euclideanModulo(t,runSeconds)
    train.position.z=trainPosition(phase)
    camera.updateMatrixWorld()
    cameraBox.copy(bounds).translate(train.position).applyMatrix4(camera.matrixWorldInverse)
    train.visible=cameraBox.max.z>=-camera.far && cameraBox.min.z<=-camera.near
    if(!train.visible)return
    for(const update of scroll)update(phase)
    for(const {base,material,car} of deposits){
      const amount=.045+.955*T.MathUtils.smoothstep(train.position.z+car.position.z,-43,-6)
      for(let k=0;k<7;k++)if(k!==3)material[k]=.037+(base[k]-.037)*amount
    }
    const strength=T.MathUtils.smoothstep(train.position.z,-18,-4)
    reflected.material.opacity=strength*.38
    follow.material.opacity=.46*strength
    glint.material.opacity=.77*strength
  }
}
