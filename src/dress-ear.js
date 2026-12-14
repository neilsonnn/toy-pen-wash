import { CatmullRomCurve3,Group } from 'three'
import { point as V,hang } from './humanoid.js'
import { paint } from './paint.js'

const {sin,cos,PI,exp}=Math
const tau=PI*2
const bell=(x,w)=>exp(-((x/w)**2))
const samples=(n,at)=>Array.from({length:n},(_,i)=>at(i/(n-1)))

// A closed cartilage shell with a rolled helix and a cupped concha. The
// chart radiates from the auditory canal to the uneven edge of the ear.
// Pen pressure and the inner wash follow that exact relief on either side.
const edge=new CatmullRomCurve3([
  [.26,-.148],[-.14,-.653],[-1.19,-.83],[-2.24,-.498],[-2.94,-.008],
  [-3.548,.453],[-3.997,1.082],[-3.721,1.43],[-3.12,1.402],
  [-2.77,1.362],[-2.23,1.595],[-1.62,1.876],[-1.09,1.838],[-.19,.75]
].map(([y,z])=>V(0,y,z)),true)

export function earStudy({head,skin,pen,sepia,blush,lilac,patch,stroke,s}){
  const bowl=(u,v,d=0)=>{
    const e=edge.getPointAt(u)
    const r=sin(v*PI)
    const y=-1.81+r*(e.y+1.81),z=.541+r*(e.z-.541)
    const roll=.342*bell(r-.84,.161)*(1-.87*bell(y+3.4,.632))
    const ridge=.183*bell(r-.512,.123)*bell(y+1.033,.713)
    const concha=.223*bell(y+1.95,.718)*bell(z-.738,.591)
    const lobe=.193*bell(y+3.56,.393)
    const x=7.167+.106*(.58-z)+.66*cos(v*PI)+roll+ridge-concha+lobe
    return V(s*(x+d),y,z)
  }
  patch(head,skin,64,34,bowl,true,({y},u,v)=>
    .45*bell(v-.132,.127)*bell(y+1.37,1.29)+.24*bell(v-.348,.119))
  patch(head,blush,25,8,(u,v)=>bowl((.859+.348*u)%1,.048+v*.156,.023))
  const line=(mat,u0,u1,r,section)=>stroke(head,mat,
    samples(23,t=>bowl(u0+(u1-u0)*t,section(t),.061)),r)
  line(pen,.947,.999,.058,t=>.357+.046*t)
  line(pen,.001,.282,.059,t=>.406-.073*t)
  line(sepia,.286,.483,.052,t=>.32+.093*t)
  line(sepia,.004,.241,.044,t=>.221+.014*sin(t*PI))
  line(pen,.557,.811,.064,t=>.234-.12*sin(t*PI)-.087*t)
  line(sepia,.517,.588,.053,t=>.169+.067*t)
  line(sepia,.045,.339,.045,t=>.112+.112*t)
  line(pen,.339,.488,.047,t=>.181-.021*sin(PI*t))
  line(sepia,.821,.975,.045,t=>.11+.096*t)
  line(pen,.86,.961,.026,t=>.21-.036*t)
  // The small metal hoop hinges at the pierced lobe, with the rolled
  // edge slightly brighter than its narrow silver body.
  const hoop=new Group()
  hoop.name='Hoop '+s
  hoop.position.copy(bowl(.466,.35))
  head.add(hoop)
  const silver=paint('#8e91a6',{region:'detail',shadow:'#3b3944',highlight:'#f6f5ee',spec:.34})
  const ring=(u,v,d=0)=>{
    const a=u*tau,c=cos(a),b=v*tau,w=.067+d
    const x=(.247+w*cos(b))*sin(a),z=w*sin(b)
    return V(s*(.944*x+.33*z),(.409+w*cos(b))*c-.349,-.33*x+.944*z)
  }
  patch(hoop,silver,32,10,(u,v)=>ring(u,v),true)
  stroke(hoop,pen,samples(30,t=>ring(.104+.765*t,.035,.011)),.036)
  stroke(hoop,lilac,samples(12,t=>ring(.179+.386*t,.794,.017)),.032)
}

export function settleHoops(head,time){
  for(const s of [-1,1]){
    hang(head.getObjectByName('Hoop '+s),.041*sin(3.31*time+s*.164),.049*cos(2.48*time+.178*s))
  }
}
