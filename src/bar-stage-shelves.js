import * as T from 'three'
import {paint,ink} from './paint.js'
import {D,pt,pen,white} from './bar-rig.js'
import {V} from './bar-stage-solids.js'

const {lerp}=T.MathUtils
const color=(tint,dark,spec=.16)=>paint(tint,{region:'set',shadow:dark,spec})
const ebony=color('#171015','#110f16',.018)
const walnut=color('#65403f','#341f28',.12)
const stain=color('#301e28','#1d1118',.046)
const wear=color('#99655c','#553639',.17)
const brass=color('#d29854','#9b5e3c',.46)
const gilt=color('#e6b969','#a07448',.34)
const silver=ink('#c2c9e4'), glow=ink('#ffcf87'), steam=ink('#8994bc')
const graphite=ink('#211b28'),black=ink('#12111c'),sienna=ink('#75433c'),scarlet=ink('#b93836')
const pewter=color('#7f87a4','#515472',.11)
const glass=color('#8791ba','#535d81',.31)
const darkGlass=color('#474663','#252441',.21)
const milk=color('#b3b7cb','#878aa6',.2)
const liquor=color('#ad663a','#683421',.22)
const mahogany=color('#783445','#411f2d',.21)
const viridian=color('#307359','#1a4030',.21)
const cobalt=color('#364770','#203459',.16)
const claret=color('#ab353c','#651930',.19)
const gunmetal=color('#5d6886','#303753',.18)
const ochre=color('#b57245','#774129',.26)

// Align four courses on the same cabinet. Their front edge is defined
// by two measured end points. Projecting the bottle centre to the physical
// setback, instead of simply adding camera depth, keeps it on the plank.
const far=pt(638,408,-1790),near=pt(1241,408,-160)
const toe=near.clone().sub(far)
const width=toe.length()
const behind=V(toe.z,0,-toe.x).normalize()
export const seeShelves=eye=>eye.clone().sub(far).dot(behind)<=0

function shelf(y0,y1){
  const a=pt(638,y0,far.z),b=pt(1241,y1,near.z)
  const gain=(b.y-a.y)/width
  const fall=behind.z*262/D
  const point=(u,d=0,y=0)=>{
    const p=a.clone().lerp(b,u).addScaledVector(behind,d)
    p.y+=y+fall*d
    return p
  }
  const rise=(dx,dz)=>gain*(dx*toe.x+dz*toe.z)/width+fall*(behind.x*dx+behind.z*dz)
  const foot=(x,setback=60)=>{
    const z=(behind.dot(far)+setback-behind.x*x)/(behind.x*(728-x)/D+behind.z)
    const u=pt(x,408,z).sub(far).dot(toe)/(width*width)
    return {u,z,y:408+(408-point(u,setback).y)/(1-z/D)}
  }
  return {point,rise,foot}
}

// Each silhouette is stationed separately. The shoulders, cork lengths,
// taper and neck tilts account for much of the rhythm of the rack.
// Rows are height fraction, radius and lateral centre in bottle widths.
const profiles=[
  [[0,.127],[.023,.146],[.061,.136],[.072,.143],[.101,.137],[.109,.111],[.281,.12],
    [.316,.165],[.345,.319],[.391,.453],[.442,.492],[.532,.504],[.939,.493],[.981,.471],[1,.427]],
  [[0,.109],[.018,.139],[.055,.129],[.072,.143],[.11,.123],[.127,.097],[.371,.095],
    [.421,.146],[.477,.311],[.52,.422],[.563,.486],[.631,.5],[.965,.481],[.986,.452],[1,.389]],
  [[0,.178],[.021,.194],[.093,.166],[.11,.191],[.121,.149],[.251,.16],[.27,.237],
    [.29,.412],[.321,.509],[.353,.49],[.42,.471],[.834,.474],[.933,.5],[.972,.475],[1,.442]],
  [[0,.153],[.048,.168],[.097,.156],[.119,.163],[.15,.135],[.207,.158],[.22,.327],
    [.24,.435],[.286,.492],[.321,.503],[.82,.474],[.932,.449],[.976,.431],[1,.374]],
  [[0,.146,.11],[.023,.177,.1],[.088,.158,.096],[.11,.172,.09],[.131,.132,.084],[.312,.132,.068],
    [.356,.171,.052],[.411,.292,.034],[.454,.411,.016],[.481,.503,.01],[.532,.481],[.92,.484],[.98,.46],[1,.436]]
]
const upper=[
  [681,30,347,2,mahogany,milk,cobalt],[716,36,320,1,viridian,glass,brass],[746,31,308,0,gunmetal,cobalt,stain],
  [784,44,279,2,liquor,milk,brass],[824,38,273,4,gunmetal,darkGlass,gilt],
  [863,39,240,1,viridian,glass,gilt],[902,35,238,3,mahogany,darkGlass,claret],
  [979,45,194,3,glass,glass,gunmetal],[1011,44,183,1,pewter,pewter,ochre],
  [1050,53,163,4,viridian,glass,gilt],[1102,53,154,0,claret,milk,claret],
  [1148,63,111,2,liquor,darkGlass,milk],[1204,42,146,1,gunmetal,milk,stain]
]
const lower=[
  [681,28,484,0,gunmetal,cobalt,mahogany],[716,39,451,2,viridian,milk,brass],
  [761,36,463,0,gunmetal,milk,stain],[804,38,432,4,liquor,darkGlass,brass],
  [844,44,419,3,mahogany,glass,claret],[886,38,424,0,cobalt,glass,milk],
  [929,42,399,1,liquor,milk,gilt],[962,34,404,3,viridian,gunmetal,gilt],
  [1026,46,366,2,viridian,gunmetal,cobalt],[1067,49,348,2,mahogany,glass,claret],
  [1109,49,312,0,liquor,milk,mahogany],[1143,42,338,3,glass,glass,gunmetal],
  [1199,40,297,1,mahogany,milk,ochre]
]

export function cabinet({add,beam,oval,nib,vessel}){
  // All edge bands are solids. The brass uprights continue right down
  // to the shelf so the rail remains attached from above and at the ends.
  function plank(a,b,c,d,h,m){
    const out=[]
    const p=[a,b,c,d]
    for(let i=0;i<4;i++)p.push(p[i].clone().add(V(0,-h,0)))
    for(const [i,j,k,l] of [[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])
      for(const v of [i,j,k,i,k,l])out.push(...p[v])
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(out,3))
    add(g,m)
  }
  const crown=shelf(350,-44),high=shelf(472,209),low=shelf(606,431),base=shelf(703,610)
  const panel=(s,i,j,d,w,h,drop,m)=>plank(s.point(i,d,drop),s.point(j,d,drop),s.point(j,d+w,drop),s.point(i,d+w,drop),h,m)
  const ends=[.001,.989]
  panel(crown,-.01,1.01,218,36,1660,0,ebony)
  for(const [i,j] of [[-.008,.008],[.99,1.012]]){
    panel(crown,i,j,0,234,1660,0,stain)
    panel(crown,i-.001,j+.001,-7,12,1650,-19,walnut)
  }
  // Raked stiles and panel joints, with one worn edge in each bay.
  for(let i=0;i<8;i++){
    const u=i/8
    panel(crown,u,u+.007,205,14,1600,0,stain)
    nib([crown.point(u,204,0),high.point(u,204,-12),base.point(u,204,-380)],1.71,black)
  }
  for(const [s,h] of [[crown,40],[high,16],[low,19],[base,35]]){
    panel(s,ends[0],1,0,220,h,0,stain)
    panel(s,0,1,-4,7,h*.87,-.7,walnut)
    panel(s,0,1,-6,8,3.9,1,s===crown?stain:wear)
    nib([s.point(0,-6.8,1),s.point(.46,-7,.2),s.point(1,-7,1.7)],1.34,black)
    nib([s.point(.12,-7,-h+2),s.point(.64,-7,-h+3),s.point(1,-7,-h+1)],1.21,graphite)
    for(const [u,v,offset,w,m] of [[.42,.65,1,1.36,steam],[.71,.912,2,1.22,ink('#b58a81')],[.19,.63,h-3,1.5,black],[.38,.81,h-1,.86,steam]]){
      nib([s.point(u,-7,-offset),s.point(lerp(u,v,.51),-8,-offset-.94),s.point(v,-7,-offset+1.1)],w,m)
    }
    if(s===base||s===crown)continue
    const height=s===high?32:36
    beam(s.point(.014,3,height),s.point(.989,3,height),4.41,gilt)
    for(let i=0;i<=10;i++){
      const u=(.16+i)*.0965
      beam(s.point(u,3,0),s.point(u,3,height),3.31,brass)
      beam(s.point(u,3,.5),s.point(u,3,4.05),5.8,gilt)
      oval(s.point(u,3,height),5.31,5.92,5.31,brass)
      nib([s.point(u,-.48,3),s.point(u,-.61,15),s.point(u,-.72,height-2)],.81,graphite)
    }
    for(let k=0;k<4;k++){
      const u=.066+k*.24
      nib([s.point(u,-1.8,height),s.point(u+.065,-2,height+1),s.point(u+.203,-1.86,height+.6)],1.05,glow)
    }
    nib([s.point(.01,-1.72,height-3.7),s.point(.56,-1.71,height-3.92),s.point(.99,-1.72,height-4.1)],1.04,black)
  }
  panel(crown,-.007,1.011,-11,12,8,3,gunmetal)
  panel(crown,-.002,1.01,-9,9,27,-8,wear)
  for(const [a,b,h,m,w] of [[.33,.8,11,silver,1.81],[.51,.61,29,sienna,1.37],[.79,.96,2,steam,2.24],[.4,.93,31,black,1.54]]){
    nib([crown.point(a,-12,-h),crown.point(lerp(a,b,.39),-13,-h-.8),crown.point(b,-12,-h-1.83)],w,m)
  }
  // Recessed base panels under the stock. The bar hides most of their
  // height in the main composition, but an orbit looks along their length.
  for(let i=0;i<6;i++){
    const a=i/6,b=(i+1)/6
    panel(base,a,b,17,202,770,-28,stain)
    panel(base,a+.006,b-.006,6,14,573,-51,walnut)
    panel(base,a+.015,b-.015,1,10,526,-74,stain)
    const u=b-.025
    beam(base.point(u,4,-119),base.point(u,-16,-119),6,brass)
    oval(base.point(u,-17,-119),11,11,6,gilt)
  }
  function bottle(s,row,back=false){
    const [x,w,drawnTop,type,body,label,cap]=row
    const setback=back?159:Math.max(40,w*.79)+8
    const {u,z,y}=s.foot(x,setback)
    // The upper course is raked more sharply than the one below.
    // Keep the stopper clear even at the shallow end of the cabinet.
    const roof=s===high?crown.point(u,setback).y-40:high.point(u,setback).y-16
    const top=Math.max(drawnTop,408+(408-roof+12)/(1-z/D))
    const h=y-top
    const lean=({979:.06,1011:.106,1050:.125,1102:.142,1148:.037,1026:.122,1067:.094,1109:.113,1143:.092}[x]??Math.sin(x)*.056)*w
    const at=v=>top+h*v
    const rings=profiles[type].map(([v,r,offset=0])=>{
      const shoulder=v<.41?1+.048*Math.sin(v*34+x):1
      const stout=x===1011&&v<.405?1.36:1
      const wobble=v<.6?1.18*Math.sin(31*v+x):0
      return [at(v),x+offset*w+lean*(1-v)+wobble,w*r*shoulder*stout,v<.86?0:(v-.86)/.14]
    })
    const g=vessel(z,rings,back?16:28,s.rise)
    const A=a=>a-Math.atan((x-728)/D)
    const band=(m,t,b,l,r,pad=.61,n=10)=>{
      g.wash(m,[[at(t),A(l+.047),A(r-.03)],[at(t+.016),A(l),A(r)],
        [at(b-.029),A(l-.04),A(r+.02)],[at(b),A(l+.02),A(r)]],pad,n)
    }
    const strike=(points,width=1.04,m=graphite,pad=1.34)=>{
      g.trace(m,points.map(([a,v])=>[A(a),at(v)]),width*1.22,pad+.51)
    }
    const turn=(v,u,r,m)=>g.ring(m,at(v),u,r*g.k,-1.88,1.12)
    const shoulders=[.32,.43,.258,.22,.406][type]
    const first=[.45,.54,.346,.413,.486][type]
    const last=x===1026?.808:.854
    g.skin(body)
    g.disk(cap,top)
    g.disk(body,y)
    g.skin(cap,top,at(.094),.41)
    g.skin(cap,at(.103),at(.121),.58)
    band(label,first,last,-1.36,.97,.85)
    if(back)return
    // A restrained pair of pressure strokes follows the actual wide
    // shoulder. Stop before the heel so each bottle keeps its own rhythm.
    for(const side of [-1,1]){
      const edge=rings.slice(side<0?1:0,side<0?12:10).map(([y],i)=>
        g.point(A(side*(1.32+.105*Math.cos(x+i*.7))),y,1.32))
      nib(edge,(side<0?1.22:.93)*g.k,black,3)
    }
    if(x>964){
      strike([[-1.24,.109],[-.44,.095],[.36,.089],[1.04,.097]],.94,sienna)
      strike([[-.56,.027],[-.27,.014],[.71,.025],[1.21,.068]],.79,steam)
      strike([[.57,.031],[.61,.062],[.53,.07],[.49,.1]],1.01,graphite)
      strike([[-1.1,first+.147],[-1.06,first+.226],[-1.11,last-.006],[-.49,last],[.49,last-.006]],.98,pen)
      strike([[.74,first+.042],[.83,first+.157],[.73,last-.04]],.83,graphite)
      strike([[-1.21,.882],[-.87,.898],[-.39,.901],[.81,.884]],.97,silver)
    }
    turn(.031,.92,1.14,pen)
    turn(.108,.92,.94,graphite)
    turn(.962,.59,1.15,graphite)
    strike([[-1.19,.023],[-.68,.012],[.22,.02],[1.13,.025]],1.23,silver)
    strike([[-1.04,.085],[-.86,.137],[-.92,.22]],1.28,silver)
    strike([[-.6,.132],[-.71,shoulders*.71],[-.5,shoulders-.02],[-1.11,shoulders+.077]],1.26,black)
    strike([[-1.26,shoulders+.052],[-.77,shoulders+.112],[-.64,first+.031]],2.04,silver)
    strike([[.81,shoulders+.1],[1.12,.55],[.93,.78],[1.17,.943]],1.23,steam)
    strike([[-.82,.927],[-.39,.943],[.31,.946],[.67,.92]],1.31,silver)
    strike([[-1.29,first+.011],[-.7,first-.002],[-.09,first+.01],[.94,first]],.98,graphite)
    strike([[-1.26,last],[-.5,last-.006],[.17,last],[.96,last-.01]],1.09,graphite)
    strike([[2.34,.032],[2.29,.147],[2.49,shoulders-.061],[2.21,shoulders+.068]],1.22,steam)
    strike([[2.43,.643],[2.47,.86],[2.22,.94]],1.08,silver)
    if(x===979){
      strike([[-.88,.171],[-.16,.149],[.5,.146],[.94,.226]],1.05,graphite)
      strike([[-1.07,.345],[-.99,.283],[-.63,.251],[-.41,.261]],1.11,black)
      strike([[-1.24,.637],[-.75,.605],[-.36,.646],[-.42,.754],[-1.14,.76]],.92,graphite)
      strike([[-.29,.353],[-.46,.43],[-.73,.52]],2.37,white)
      strike([[-1.23,.781],[-.64,.676],[-.04,.685],[.22,.737],[.07,.812],[-.47,.827],[-.83,.757]],1.34,black)
      strike([[-.68,.715],[-.21,.688],[.09,.725],[-.19,.771],[-.63,.783]],1.72,glow)
    }else if(x===1011){
      strike([[-1.06,.564],[-.77,.521],[-.21,.503],[.51,.458],[.84,.44]],1.14,black)
      strike([[-.86,.268],[-.42,.234],[.75,.233]],1.17,graphite)
      strike([[-1.15,.746],[-.89,.698],[-.31,.652],[.42,.638]],1.2,black)
      band(ochre,.02,.17,-1.29,1.46,.66)
      strike([[-.9,.173],[-.54,.169],[.68,.177]],1.16,black)
      strike([[-1.19,.72],[-.17,.665],[.61,.671],[1.05,.688]],1.22,sienna)
      strike([[-1.15,.864],[-.64,.829],[.38,.83],[.91,.79]],1.16,steam)
    }else if(x===1050){
      band(cobalt,.541,.778,-1.31,.81,1.21)
      band(claret,.769,.905,-1.07,.53,1.22)
      strike([[-1.11,.509],[-.89,.476],[-.37,.49],[.41,.486],[.9,.5]],1.28,black)
      strike([[-1.27,.529],[-.71,.502],[-.42,.513],[-.12,.498]],1.24,silver)
      strike([[-.72,.62],[-.59,.683],[-.65,.705],[-.62,.742]],1.32,black)
      strike([[-.34,.64],[-.28,.591],[-.07,.617],[-.39,.72],[-.41,.662]],1.33,black)
      strike([[-1.19,.841],[-.91,.78],[-.27,.758],[.09,.781],[.22,.839]],.96,graphite)
      strike([[-1.25,.581],[-.58,.558],[-.3,.597],[-.71,.738],[.14,.663],[.31,.734]],1.63,silver,1.83)
      strike([[-.92,.146],[-.5,.115],[.42,.134],[.61,.188]],2.08,white)
      strike([[.06,.159],[-.08,.264],[-.55,.383],[-1.18,.457]],1.92,steam)
      strike([[-.94,.912],[-.75,.831],[-.16,.822],[.39,.806]],1.41,white,1.76)
    }else if(x===1102){
      band(milk,.387,.684,-1.13,.46,1.2)
      strike([[-.74,.179],[-.33,.208],[.91,.2],[1.15,.224]],1.13,graphite)
      strike([[-.71,.418],[-.5,.378],[-.23,.433],[-.17,.501],[-.57,.544]],1.86,steam)
      strike([[-.21,.384],[.19,.356],[.62,.369],[.91,.378]],1.12,graphite)
      strike([[-.82,.34],[-.47,.288],[-.08,.307],[.41,.346],[.94,.351]],1.81,scarlet)
      strike([[-1.13,.73],[-.91,.707],[.36,.69],[.82,.72]],1.57,scarlet)
      strike([[-.48,.58],[-.81,.519],[-.47,.47],[-.07,.486],[.18,.538],[-.31,.586]],1.16,steam)
    }else if(x===1148){
      band(ochre,.24,.378,-1.37,1.41,.71)
      band(milk,.008,.245,-1.34,1.12,1.06)
      strike([[-1.11,.152],[-.5,.132],[.46,.13],[.62,.151]],1.15,graphite)
      strike([[-1.08,.191],[-.53,.184],[.49,.167]],1.12,steam)
      strike([[-1.07,.311],[-.52,.277],[-.13,.231],[.08,.272],[.19,.342],[.78,.347]],1.18,sienna)
      strike([[-.92,.413],[-.29,.397],[.08,.424],[.31,.49],[.46,.634]],1.31,black)
      strike([[-.75,.529],[-.3,.532],[-.45,.571],[-.71,.605],[-.38,.65]],1.27,silver)
      band(darkGlass,.398,.747,-1.31,.18,1.03)
      band(liquor,.491,.885,.11,1.22,1.21)
      strike([[-1.13,.459],[-.63,.421],[-.05,.438],[.16,.508],[-.39,.586],[-.83,.571],[-.46,.537]],1.38,silver,1.83)
      strike([[-.88,.62],[-.51,.555],[-.08,.548],[-.68,.633],[-.28,.621]],2.14,scarlet,1.93)
      strike([[-.87,.234],[-.13,.19],[.32,.267],[.84,.335],[1.09,.452]],1.01,black)
      strike([[-.58,.121],[-.53,.184],[-.9,.233],[-.74,.289]],1.91,white)
    }else if(x===1026){
      band(milk,.326,.390,-1.46,1.32,.91)
      strike([[-.91,.362],[-.21,.356],[.23,.345],[.71,.37],[.84,.426]],1.11,silver)
      strike([[-1.16,.385],[-1.12,.626],[-1.21,.733],[-.86,.792],[.5,.806]],1.29,graphite)
      strike([[.99,.332],[1.29,.5],[1.14,.873]],1.61,white)
      strike([[-.88,.223],[-.58,.24],[-1.08,.312],[-1.28,.386]],1.79,silver)
    }else if(x===1067){
      band(claret,.435,.58,-1.14,.26,1.19)
      band(glass,.27,.377,-1.31,1.1,.85)
      strike([[-1.16,.37],[-.86,.342],[-.36,.37],[.18,.348],[.81,.39]],1.07,black)
      strike([[-1.21,.523],[-1.09,.446],[-.52,.409],[.21,.452],[.18,.55],[.56,.59]],1.02,pen,1.68)
      strike([[-1.01,.821],[-.47,.75],[.04,.809],[.49,.815]],1.56,scarlet)
      strike([[-.66,.129],[-.25,.151],[.16,.124],[.88,.131]],1.51,silver)
    }else if(x===1109){
      band(gunmetal,.134,.247,-1.46,1.35,.78)
      band(milk,.48,.811,-1.18,1.24,.98)
      strike([[-1.33,.45],[-.9,.414],[-.23,.422],[.46,.45],[.88,.437]],1.18,sienna)
      band(milk,.261,.359,-1.4,1.37,.77)
      strike([[-1.14,.545],[-.72,.481],[-.15,.534],[.04,.509],[.51,.565],[-.18,.539],[-.66,.501],[-1.24,.581]],1.97,scarlet)
      strike([[-.81,.623],[-.52,.716],[-.13,.753]],2.18,black)
      strike([[-.95,.741],[-.69,.713],[-.18,.639],[-.38,.716],[-.96,.765]],1.3,pen)
      strike([[.47,.608],[.5,.723],[.46,.819]],1.14,black)
      strike([[-.77,.184],[-.82,.223],[-.53,.267],[-1.19,.351]],1.68,white)
    }else{
      const lo=first+.065
      strike([[-1.03,lo],[-.47,lo-.015],[.09,lo],[.71,lo-.02]],1.14,graphite)
      strike([[-.92,.704],[-.51,.674],[-.1,.692],[.63,.686]],.91,sienna)
      strike([[-.74,.769],[-.29,.776],[.41,.76]],1.13,graphite)
    }
  }
  for(const [s,rows] of [[high,upper],[low,lower]]){
    for(const row of rows)bottle(s,row)
    for(const [i,x] of [734,797,922,989,1088,1169].entries()){
      const top=s.foot(x,159).y-(87+i*6)
      bottle(s,[x,35,top,i%4,[mahogany,cobalt,gunmetal][i%3],stain,stain],true)
    }
  }
  for(const [s,x,w,h] of [[high,934,22,68],[high,950,21,58],[low,981,21,81],[low,998,20,80]]){
    const {y,z}=s.foot(x,43)
    const g=vessel(z,[[y-h,x,w*.52],[y-h+.97,x,w*.51],[y-3,x,w*.41,.75],[y,x,w*.396,1]],19,s.rise)
    g.skin(glass)
    g.disk(glass,y)
    g.ring(graphite,y-h,.5,[.71,1,.81])
    g.trace(steam,[[-1.19,y-h+2],[-1.16,y-h+8],[-1.11,y-7]],1.25)
    g.trace(silver,[[-.91,y-h+7],[-.79,y-h+2],[.35,y-h+2],[.81,y-h+7]],1.16)
  }
  // A dark row of upturned glassware just breaks the top silhouette.
  for(let i=0;i<9;i++){
    const x=932+i*25.2,{y,z}=crown.foot(x,34+i%2*14),h=57+i*1.6+10*Math.sin(i*1.4)
    const g=vessel(z,[[y-h,x,9],[y-h+2,x,11],[y-h+6,x,2],[y-31,x,1.31],
      [y-24,x,5],[y-14,x,10],[y,x,10,1]],14,crown.rise)
    g.skin(darkGlass)
    g.ring(black,y-h+1,.4,[.95,1.25,.68])
    g.trace(black,[[.8,y-h],[.53,y-h+2],[.84,y-27],[1.31,y-19],[1.5,y-4]],1.16)
    g.trace(black,[[-1.3,y-h],[-1.2,y-h+4],[-.56,y-29],[-1.2,y-12],[-1.21,y]],1.37)
  }
}
