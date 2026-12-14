import {paint,ink} from './paint.js'
import {randomStream} from './paper.js'

const wash=(base,shadow=base)=>paint(base,{region:'set',shadow,spec:.05})
const lamp=base=>paint(base,{region:'light',spec:0})
const dark=wash('#252331','#1d1b26'), iron=wash('#434d64','#252739')
const enamel=wash('#9eb1c9','#677c9d'), rim=wash('#6f86a9','#424968')
const brass=wash('#c4b27e'), paper=wash('#f1da9c'), ivory=lamp('#fffadd')
const inkBlue=wash('#444f74','#3f4967'), blue=wash('#364779','#283460')
const pen=ink('#191726'), grey=ink('#53505d'), pale=ink('#e8e8da')

// The return of the enamel case is nearly as broad as the door. The
// ventilator, tin partitions, tray and pipework sit on its folded lid.
export function icebox({box,round,mark,tube,glow,at,blob,label}){
  const rand=randomStream(263)
  at(154.4,115,-274,-.999,-.008,()=>{
    box(inkBlue,0,0,-.4,94,153,85,1.7)
    box(iron,-.3,2,42,94,150,4,1)
    box(enamel,-.5,3.4,44.7,92.6,146,2,1.33)
    box(rim,-.5,-36,45,92,57,1.9,1)
    for(const y of [-8.4,29,74]){
      mark(pen,.38,[-47,y,46.31],[-13,y+.12,46.28],[14,y-.17,46.13],[45.3,y+.22,46.29])
      box(rim,-.22,y+.76,45.94,91,.89,.54)
    }
    for(const s of [-1,1]){
      mark(pen,.46,[s*45,76,45.3],[s*45.7,65,46.22],[s*45.67,24,46.18],[s*45.63,-4,46.19],[s*45.6,-49,46.7])
      box(iron,s*44,15,46.21,1.84,11,1.09,.2)
    }
    // Faceplate, old red decal and push buttons along the bar.
    box(rim,22,44,45.94,24,9,.81,.63)
    for(let k=0;k<3;k++)mark(pen,.22,[11.9,43+2*k,46.49],[17.53,43+2*k,46.54],[29.8,43+2*k,46.53])
    box(iron,39,53,46.1,7.5,2.61,1.07,.54)
    box(blue,21,3.62,46.7,46,10,1.36,.46)
    for(let j=0;j<8;j++){
      const x=1+j*5.6
      box(j%4===2?enamel:rim,x,3.71,47.48,4.61,8.48,1,.12)
      blob(j%3?ivory:paper,x,4.23,48.2,1.94,2.83,.62)
      mark(pale,.31,[x-1,1.2,48.9],[x-.37,4.4,48.8],[x+.46,6,48.76])
    }
    box(iron,22,14,46.5,36,2.47,1.71,.4)
    box(enamel,22,14.31,47.43,34,1.02,.68)
    round(ivory,-18,30.6,46.76,7.96,1.41,2,8.2,22)
    round(lamp('#ff3229'),-18,30.6,47.69,6.44,.81,2,6.62,21)
    mark(pen,.42,[-21,37.8,48.32],[-14,37.1,48.18],[-10,31,48.29],[-12,25.6,48.2],[-16,23,48.18])
    glow(-18,30.6,48.51,30,32,'#ff512c',.2)
    // Side inspection covers and creased service notices.
    box(inkBlue,46.84,.23,-1,1.54,151,86,1.41)
    for(const z of [40,43,-42])mark(pen,.48,[47.75,74,z],[47.7,39,z-.3],[47.72,-4,z],[47.8,-41,z-.7])
    for(const [z,y,w,h] of [[22,48,12,12],[24,30,19,10],[-17,57,25,20],[-21,15,20,23]]){
      box(iron,47.74,y,z,.77,h,w,.29)
      mark(pen,.39,[48.27,y+.5*h,z+.52*w],[48.3,y-.47*h,z+.5*w],[48.27,y-.515*h,z-.49*w],[48.32,y+.51*h,z-.49*w],[48.39,y+.48*h,z+.48*w])
      for(let j=0;j<4;j++){
        const a=y+h*(.36-.18*j)
        mark(j===0?pen:grey,.26,[48.39,a,z+.37*w],[48.38,a+.13,z+.31*w],[48.37,a-.1,z-.31*rand()*w])
      }
    }
    at(48.33,62,-18,Math.PI*.5,-.03,()=>{
      label(0,0,.3,22,7,t=>t('冷蔵',3,177,500,253,'#13182d',null,19))
      box(inkBlue,0,-7,0,16,6,.76)
    })
    for(let i=0;i<12;i++){
      const x=-36+rand()*76,y=56+13*rand()
      mark(i%3?grey:pale,.21,[x,y,46.31],[x+.41,y+.68,46.21],[x+1.86,y+1,46.2])
    }
    box(dark,0,77,-1,96,2.21,87,.3)
    for(const a of [-1,1]){
      box(iron,41*a,79,31,2.5,6,24,.41)
      tube(pen,.49,[[41*a,78,39],[42*a,91,28],[41*a,92,24],[41*a,88,11]])
    }
    for(let j=0;j<3;j++){
      box(paper,-15,79+j*1.73,35,24,1.63,18,.53,.03)
      mark(pen,.29,[-28,80+j*1.74,44.23],[-23,79.7+j*1.74,44.08],[-5,80+j*1.73,44.14])
    }
    tube(brass,.79,[[-27,84,41],[-28,86.43,41],[-26,87,37],[-21,86,36],[-19,84,37]])
    box(rim,6,78,9,67,1.83,64,.5)
    box(iron,22,85,6,46,14,41,2.47)
    box(rim,22,85,26.46,42,11,1,.36)
    for(let j=0;j<12;j++)box(pen,4+j*3.2,84.88,27.2,1.49,8,.81,.21,-.074)
    for(let k=0;k<4;k++){
      box(k%2?paper:enamel,-6,79.9+k*1.32,38-k,34.4,.9,17,.25,.01)
    }
    tube(iron,1.23,[[13,76,36],[14,85,35],[21,88,36],[24,86,36],[24,76,36]])
    for(let j=0;j<3;j++){
      const u=19+j*3.45
      tube(j?pen:dark,j?.63:1.23,[[u,84,29],[24,93,20],[38,95+j*3,3],[48,90,-14],[52+j,83,-35],[54+j,64,-42],[54,43,-41],[58,2,-59]])
    }
    // A perforated draining basket leans against a lidded stockpot.
    // Keep the little stack readable in profile against the long wall.
    at(15,90,31,.32,.41,()=>{
      box(rim,0,.5,0,20,17,12,2)
      box(enamel,0,9,0,21,1.8,12.91,.52)
      for(let n=0;n<7;n++){
        const x=n*2.42-7.4
        mark(pen,.54,[x,-6,6.31],[x-.17,3.4,6.22],[x+.19,6.24,6.21])
      }
      mark(pale,.4,[-9,9,6.77],[-7,9.66,6.79],[1,9.55,6.75],[4,9.4,6.79])
      tube(pen,.52,[[9,6,2],[11,16,0],[6,18,1],[-9,18,.36],[-11,17,.41],[-10,5,0]])
    })
    round(dark,37,92,9,13.21,20,0,14.3,21)
    round(iron,37,102.2,9,14.62,1.28)
    round(dark,37,104.1,9,3.46,3.2)
    tube(pen,.73,[[46,99,14],[54,98,19],[54,96,21],[47,95,17]])
    for(let i=0;i<3;i++){
      const r=53+i*1.84
      tube(i===0?rim:iron,.96,[[40,89,4],[r,93,-8],[r+2,86,-33],[r,70,-36],[r+3,41,-31],[r+3,31,-29],[r,8,-31],[r,-13,-31],[r-6,-31,-29]])
      mark(pen,.45,[r+3.5,41,-30.57],[r+4,30,-28.35],[r+2,22,-29.52],[r+1,8,-30.33])
    }
    for(const [y,z] of [[54,-17],[50,-17],[15,-21],[12,-21],[32,24],[29,24]]){
      mark(pen,.39,[48.52,y,z+6],[48.52,y-.28,z+4.86],[48.57,y-.32,z-.83],[48.56,y-.41,z-5.38])
    }
    for(const y of [40,43.31,45.78])mark(pen,.36,[10,y,46.58],[11,y-.17,46.62],[23,y+.08,46.61],[33.5,y+.14,46.7])
    box(iron,-49,68,46,21,34,6,1.6,.35)
    box(rim,-49,68,49,19.3,32.3,2,.68,.35)
    round(brass,-49,68,50.31,2.86,.91,2)
    mark(pen,.49,[-56,51,50.43],[-63,78,50.18],[-52,85,50.2],[-45,85,50.17],[-35,57,50.15])
  })
}

// A pool of stove light behind the host. The reflected blue stays on the
// service wall, with two uneven paper tickets under the shelf lip.
export function service({at,box,mark,glow,label,round}){
  box(iron,25,115,-407,177,230,29)
  box(wash('#678fac','#527098'),5,112,-385,74,135,11)
  box(lamp('#fdb475'),64,102,-381,64,101,12)
  box(wash('#a46143'),78,106,-372,3.6,92,4)
  box(brass,52,149,-370,86,5.1,14)
  box(iron,49,152,-367,98,3.2,18)
  glow(55,131,-355,130,141,'#ffad6e',.26,.027)
  at(81,134,-363,-.045,.08,()=>{
    box(paper,0,0,0,9.32,25,.71,.27)
    label(0,0,1,8.77,24,t=>{
      t('串',4,76,501,117,'#3b2723',null,4)
      t('焼',2,235,496,133,'#48281e',null,5)
    })
  })
  mark(pen,.4,[83,147,-362],[86,147,-362],[86,136,-362],[87,130,-362],[87,122,-362])
  for(let j=0;j<2;j++){
    at(65+j*13.7,164,-336,-.16,.045-.12*j,()=>{
      box(dark,0,0,.047,12.5,27,1.11)
      box(paper,0,0,.83,11.5,25,.93,.33)
      label(0,0,1.73,9.6,23,t=>{
        const text=j?'えび天':'うどん'
        for(let i=0;i<3;i++)t(text[i],10,73+i*116,467,95,'#241e28',null,18)
      })
    })
  }
  for(const [x,y,w,h] of [[54,178,8,11],[45,161,6,14],[31,124,6,16],[90,161,6,12],[62,183,15,4]]){
    box(enamel,x,y,-374,w,h,1.26,.17,.098)
    mark(pen,.4,[x-w*.5,y-h*.5,-373],[x-w*.51,y+h*.51,-373],[x+w*.5,y+h*.5,-373])
  }
  for(let i=0;i<5;i++)round(i%2?ivory:enamel,32+2.67*i,154.6,-368,1.12,8.67)
}
