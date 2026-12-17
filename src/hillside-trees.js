// Raised gardens either side of the cut. The paint spans a whole branch,
// from its broad masses down to the folded leaves on the outside edge.
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {randomStream} from './paper.js'
import {V,tau,group,nib,pipe,paint,surface,pen,ink,wash,lerp} from './hillside-kit.js'

const {sin,cos}=Math
const foliage=color=>paint('#faf7f1',{wash:color,spec:0,seamInk:.04})
const mint=foliage('#8fbe9e'),jade=foliage('#75a689'),pine=foliage('#4c7561')
const depth=foliage('#365151'),shade=foliage('#2d2c39'),twig=ink('#302937')
const bark=wash('#caa986',.92),wood=wash('#e8d8bc',.95)

// A crooked limb narrows after each fork. Only carry the pen along a
// few of the ridges, leaving breaks where it meets another branch.
function limb(parent,path,mat){
  const points=[],indices=[],sides=9
  const nodes=path.map(([x,y,z])=>V(x,y,z))
  const normal=V(0,0,1),across=V()
  for(let i=0;i<nodes.length;i++){
    const dir=nodes[Math.min(i+1,nodes.length-1)].clone().sub(nodes[Math.max(0,i-1)]).normalize()
    across.crossVectors(dir,normal).normalize()
    normal.crossVectors(across,dir)
    const radius=path[i][3]
    for(let j=0;j<sides;j++){
      const theta=tau*j/sides,r=radius*(1+.08*cos(3*theta+i))
      const k=points.length,n=i*sides+(j+1)%sides
      points.push(nodes[i].clone().addScaledVector(normal,r*cos(theta)).addScaledVector(across,r*sin(theta)))
      if(i)indices.push(k-sides,k,n,n,n-sides,k-sides)
    }
  }
  surface(parent,mat,points,indices)
  for(const side of [0,3,6]){
    const p=points.filter((_,i)=>i%sides===side)
    nib(parent,p,side===0?.47:.69,twig)
    const a=lerp(p[0],p[1],.72)
    nib(parent,[a,lerp(a,p[1],.41).add(V(-2,1,0)),p[1]],.49,twig)
  }
}

export function planting(root,right){
  const wind=[],random=randomStream(4711)
  const jitter=r=>r*(2*random()-1)
  function pivot(point,amount=.018){
    const o=group(root,...point)
    o.userData.animated=true
    wind.push([o,random()*tau,amount])
    return o
  }
  // Build a shared surface for each wash on a moving branch. This keeps
  // thousands of folded leaves out of the scene graph and batch traversal.
  const leaves=new Map()
  function sheet(parent,m){
    if(!leaves.has(parent))leaves.set(parent,new Map())
    const colors=leaves.get(parent)
    if(!colors.has(m))colors.set(m,{points:[],index:[]})
    return colors.get(m)
  }
  function leaf(parent,p,axis,r,m){
    const u=axis.clone().normalize()
    const v=V().crossVectors(u,V(.27,.76,.19)).normalize().multiplyScalar(r*.34)
    const a=p.clone().addScaledVector(u,r*.4),b=p.clone().addScaledVector(u,r)
    const q=a.clone().add(v),s=a.clone().sub(v)
    a.y+=r*.13
    const {points,index}=sheet(parent,m),k=points.length
    points.push(p,q,a,s,b)
    index.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
    if(random()<.13&&m!==shade&&r>4)nib(parent,[q,b,s],.34,pen)
  }
  const globes=[0,2,5].map(n=>mergeVertices(new T.IcosahedronGeometry(1,n)
    .deleteAttribute('normal').deleteAttribute('uv')))
  function tuft(parent,o,w,h,d,m,fringe=0){
    const seed=random()*tau
    const globe=globes[fringe>14?2:fringe?1:0]
    const sphere=globe.attributes.position
    function lobe({x,y,z}){
      const r=1+.113*sin(5*x+3*y+seed)*cos(5*z+seed)+.083*cos(9*y-4*x+seed)+.067*sin(15*z+13*x)+.042*cos(25*x+22*y+17*z+seed)
      return V(x*r*w,y*r*h,z*r*d).add(o)
    }
    const {points,index}=sheet(parent,m),k=points.length
    for(let i=0;i<sphere.count;i++)points.push(lobe(V().fromBufferAttribute(sphere,i)))
    for(const i of globe.index.array)index.push(k+i)
    // Crowded buds erupt from the shell in uneven, finely cut sprays.
    for(let i=0;i<fringe;i++){
      const u=V(jitter(1),jitter(1),jitter(1)).normalize()
      const p=lobe(u).lerp(o,.09)
      const size=(.13+random()*.17)*Math.min(w,h,d)
      tuft(parent,p,Math.min(size*1.5,w*size/Math.min(w,h,d)),size,h>d?size:1.2*size,m)
      for(let j=0;j<4;j++){
        const axis=u.clone().add(V(jitter(.86),jitter(.78),jitter(.89)))
        leaf(parent,p,axis,size*(1.24+random()),m)
      }
    }
  }

  function spray(parent,p,delta,w,m){
    const end=p.clone().add(delta)
    const mid=lerp(p,end,.58).add(V(jitter(w),jitter(w),jitter(w)))
    if(delta.lengthSq()>64&&m!==shade)nib(parent,[p,mid,end],.55,twig)
    const axis=delta.clone().normalize()
    const side=V().crossVectors(axis,V(.15,.95,-.25)).normalize()
    for(let i=0;i<10;i++){
      const a=(i+.1)/10
      const q=a<.58?lerp(p,mid,a/.58):lerp(mid,end,(a-.58)/.42)
      const v=axis.clone().addScaledVector(side,(i%2?-1:1)*(.6+random()))
      v.y+=jitter(1.2)
      leaf(parent,q,v,w*(.9+1.1*random()),m)
    }
  }
  // All boughs pivot at their actual forks. The forward trees have a
  // clear span over the lanes with deep shade under each layer of leaves.
  function bough(path,mat,crowns){
    const [x,y,z]=path[0],fork=V(x,y,z)
    const branch=pivot(fork,.011)
    limb(branch,path.map(([a,b,c,r])=>[a-x,b-y,c-z,r]),mat)
    for(const [a,b,c,w,h,d,m] of crowns){
      const tip=V(a,b,c).sub(fork)
      // Fork from different points along the limb. Taper through a kink
      // into a fine tip instead of radiating rods from the joint.
      let start=V()
      for(let i=1;i<path.length;i++){
        const line=new T.Line3(V(...path[i-1]).sub(fork),V(...path[i]).sub(fork))
        const q=line.closestPointToPoint(tip,true,V())
        if(q.distanceTo(tip)<start.distanceTo(tip))start=q
      }
      if(start.distanceTo(tip)>12){
        const shoulder=lerp(start,tip,.24).add(V(jitter(13),jitter(8),jitter(10)))
        const elbow=lerp(start,tip,.55).add(V(jitter(12),jitter(9),jitter(7)))
        limb(branch,[[...start,2.2],[...shoulder,1.8],[...elbow,1.1],[...tip,.6]],m===shade?depth:mat)
        const side=elbow.clone().add(V(jitter(15),10,jitter(12)))
        nib(branch,[elbow,side,side.clone().add(V(jitter(7),6,jitter(3)))],.64,twig)
      }
      tuft(branch,tip,w,h,d,m,23)
      for(let i=0;i<12;i++){
        const a=i*tau/12+jitter(.3)
        const start=tip.clone().add(V(.66*w*cos(a),-h*.37,.62*d*sin(a)))
        const delta=V(w*.25*cos(a)+jitter(8),-h*(.18+.31*random()),.32*d*sin(a)+jitter(7))
        spray(branch,start,delta,4+jitter(1.6),m)
      }
    }
    return branch
  }
  const h=right.h
  limb(root,[[-310,440,104,16],[-312,454,62,13],[-318,452,6,11],[-303,453,-22,9]],wood)
  const linden=bough([[-303,453,-22,9],[-271,458,-19,8],[-252,470,-9,6],[-240,481,-7,5],[-221,487,3,3.5],[-211,498,7,3],[-185,510,8,2]],wood,[
    [-293,526,91,83,49,57,jade],[-244,527,-51,104,59,36,shade],[-263,548,21,91,38,34,shade],
    [-178,524,-35,66,39,48,shade],[-119,581,37,63,33,39,shade],
    [-156,598,91,116,54,45,mint]
  ])
  bough([[-271,458,-19,5],[-249,458,-12,4],[-240,464,-14,3],[-223,464,-10,2],[-204,479,-5,1]],wood,[
    [-274,535,57,62,51,35,shade],[-304,523,124,55,46,46,jade]
  ])
  limb(root,[[315,h-3,29,17],[309,397,15,14],[288,439,-13,10],[263,455,-38,7]],bark)
  const crown=bough([[263,455,-38,7],[238,465,-36,5],[224,467,-29,4],[212,473,-35,3],[200,472,-32,3],[184,478,-33,2],[149,497,-42,1]],bark,[
    [79,564,-25,130,40,48,shade],[-17,549,15,68,28,33,shade],
    [32,556,17,126,58,50,mint],[173,575,42,139,75,78,mint],
    [280,542,19,111,72,92,mint]
  ])
  bough([[263,455,-38,5],[245,463,-41,3],[228,476,-44,2],[223,490,-49,1]],bark,[
    [146,514,-65,64,35,42,shade],[135,479,-60,55,13,21,shade],[143,478,-35,36,9,18,jade],
    [228,517,-83,65,39,69,shade]
  ])
  limb(root,[[286,h-3,-152,15],[277,391,-129,12],[264,436,-136,8]],bark)
  const lower=bough([[264,436,-136,8],[235,459,-127,5],[192,467,-97,2]],bark,[
    [267,435,-164,42,64,62,shade],[219,459,-148,42,61,52,jade],
    [223,465,-106,52,44,41,mint],[288,477,-97,47,82,114,shade]
  ])
  for(const side of [-1,1]){
    const z=side>0?644:584,x=side*288
    limb(root,[[x,(side>0?h:443)-3,z,16],[x,492,z+8,14],[side*236,529,z,9]],wood)
    bough([[side*236,529,z,9],[side*186,545,z+5,7],[side*99,574,z+28,4]],wood,[
      [side*155,555,z,141,49,105,shade],[side*78,585,z+15,115,61,91,jade],
      [side*249,591,z,128,64,152,mint]
    ])
  }
  // Each hanging run arches over the coping then decays into a tapered
  // point. Gaps between the runs reveal the blue underside of the hedge.
  const runs=[137,189,206,240,203,168,117,86]
  const ivy=[]
  for(let i=0;i<runs.length;i++){
    const z=right.end+21+i*34,length=runs[i]
    const runner=pivot(right.p(z,h+5,-21),.009)
    ivy.push(runner)
    pipe(runner,[[0,-6,0],[-2,53,0],[-18,61,0],[-37,45,0],[-42,-39,3],[-40,-length,0]],2.35,pine,true)
    for(let y=0;y<length;y+=i===3?39:42){
      const s=Math.min(1,.48+(length-y)/143)
      const p=V(-31,-y,jitter(7))
      tuft(runner,p,19*s,41,35*s,shade,9)
      const reach=14+6*sin(y*.035-z*.026)+jitter(4)
      const fan=p.clone().add(V(-reach,3,-7))
      tuft(runner,fan,21*s,43,38*s,mint,13)
      for(let j=0;j<5;j++){
        const o=fan.clone().add(V(-12*s,jitter(24),jitter(20)))
        spray(runner,o,V(-11*s,jitter(17),jitter(17)),4,mint)
      }
      if(y===0){
        tuft(runner,V(-29,43,3),38,54,44,mint,14)
        if(i===5){
          tuft(runner,V(-74,61,0),46,39,54,mint,17)
          for(let j=0;j<7;j++)spray(runner,V(-81,75,jitter(11)),V(-11,jitter(25)+23,jitter(17)),6,jade)
        }
      }
    }
    if(i===4||i===5){
      const p=V(-63,i===4?53:-106,18)
      tuft(runner,p,11,14,20,shade,19)
      for(let j=0;j<11;j++)spray(runner,p,V(jitter(12)-6,jitter(25),jitter(19)),5,shade)
      tuft(runner,p.clone().add(V(-4,-17,-22)),9,11,19,shade,9)
    }
  }
  for(const z of [-127,-105,84,135,196,252]){
    const plant=pivot(right.p(z,right.crackHeight(z),.12),.09)
    const size=z===84?18:z<0?8:10
    for(let i=0;i<6;i++)spray(plant,V(),V(-2-random()*4,jitter(size),jitter(size*.6)),2+random()*1.7,jade)
    tuft(plant,V(-2,-1,0),4,size*.47,size*.39,mint,7)
  }
  const clumps=[[-230,4,95],[-232,4,9],[-229,4,-32],[238,4,-21],[239,4,75],[240,4,159],
    [-237,4,531],[-231,4,560],[-217,4,850],[234,4,713],[222,4,536]]
  for(const [x,y,z] of clumps){
    const plant=pivot(V(x,y,z),.046)
    const m=x<0?pine:z<0?mint:shade
    const height=x<0?18:z===75?21:z<0?13:8
    for(let i=0;i<13;i++){
      const start=V(0,-3,jitter(11))
      const end=V(-Math.sign(x)*(random()*8+1),height*(.18+random()),jitter(4))
      spray(plant,start,end,2+random()*3,m)
      if(i%3===0)tuft(plant,start.clone().addScaledVector(end,.23),4,5,5,m)
    }
  }
  for(let i=0;i<4;i++){
    const hedge=pivot(V(177,269,-576-i*98),.04)
    tuft(hedge,V(0,13,0),22,31,63,i%2?jade:mint,12)
  }
  const climber=pivot(V(-242,5,98),.017)
  pipe(climber,[[0,0,0],[4,28,1],[2,55,-3],[4,84,-4]],1.1,pine)
  for(let i=0;i<18;i++){
    const base=V(3,i*4.6,-i*.24)
    const axis=V(6+random()*4,jitter(7)+5,jitter(7))
    spray(climber,base,axis,3.8,pine)
    tuft(climber,base.clone().addScaledVector(axis,.45),4,5,4,i%4?pine:jade,2)
  }
  // Small overlapping sprays break up the ink at the lit edge of a crown.
  // These coordinates are in the branch frame so the fork moves with it.
  tuft(linden,V(-12,21,48),46,46,58,shade,18)
  tuft(linden,V(75,83,62),81,39,53,shade,18)
  tuft(linden,V(18,20,97),35,36,36,jade,17)
  for(let i=0;i<9;i++){
    const p=V(10+i*8,6+.38*i*i,4+i)
    spray(linden,p,V(-14,jitter(11)-10,jitter(14)),4.3,shade)
  }
  tuft(crown,V(-257,74,44),95,21,29,shade,15)
  tuft(crown,V(-178,71,13),65,31,43,shade,15)
  tuft(crown,V(-95,28,-8),37,17,24,shade,17)
  tuft(crown,V(-183,59,35),25,11,15,depth,11)
  tuft(crown,V(-143,36,7),39,6,16,depth,11)
  tuft(crown,V(-65,11,-12),23,5,13,jade,12)
  for(let i=0;i<36;i++){
    const x=i*7.8
    const p=V(-294+x,70-x*.17,jitter(10)+29-x*.15)
    spray(crown,p,V(-9-jitter(13),jitter(12),jitter(9)),6,i%4?shade:depth)
  }
  tuft(lower,V(-38,10,22),26,34,44,shade,13)
  tuft(lower,V(-42,3,35),21,10,23,depth,9)
  tuft(lower,V(-36,-18,6),31,26,29,shade,9)
  tuft(ivy[5],V(-81,58,-32),35,25,44,mint,17)
  tuft(ivy[5],V(-70,42,-5),22,32,51,shade,17)
  tuft(ivy[5],V(-79,31,-10),14,29,39,shade,17)
  tuft(ivy[5],V(-58,-118,33),9,9,39,shade,14)
  for(let i=0;i<17;i++){
    const p=V(-83,36,jitter(31)+9)
    spray(ivy[5],p,V(-7+jitter(9),jitter(26),jitter(33)),5.2,shade)
  }
  // A last stretch of ivy descends under the lower pocket of shade.
  tuft(ivy[3],V(-50,-218,-10),20,31,26,mint,12)
  tuft(ivy[5],V(-70,-103,15),8,9,15,mint,9)
  tuft(ivy[5],V(-92,37,3),10,15,12,shade,10)
  tuft(ivy[5],V(-80,36,-32),21,16,29,shade,9)
  tuft(ivy[6],V(-43,40,10),29,34,26,mint,12)
  for(let i=0;i<5;i++)spray(ivy[5],V(-78,84,jitter(5)),V(-11+jitter(8),24+jitter(12),jitter(8)),6,jade)
  // Little pen lifts punctuate the outer folds along the runners.
  for(const i of [3,5,6]){
    let p=V(-57,36,21)
    for(let j=0;j<12;j++){
      const q=p.clone().add(V(jitter(2),-6,jitter(4)-2))
      nib(ivy[i],[p,p.clone().lerp(q,.5).add(V(-3,-1,4)),q],.56,twig)
      p=q
    }
  }
  // Thin warm bark at the forks is visible through the deep wash.
  limb(linden,[[42,14,9,2.4],[36,23,13,1.6],[28,27,14,1.1],[26,33,13,.65]],wood)
  limb(linden,[[59,22,18,2.3],[79,32,18,1.8],[84,42,25,.85],[96,50,30,.65]],wood)
  limb(crown,[[-26,13,5,2],[-34,17,3,1.45],[-42,27,2,1.05],[-52,31,6,.47]],bark)
  for(let i=0;i<9;i++){
    const p=V(-150+8*i,37-i*1.8,jitter(6)+15)
    spray(crown,p,V(-14,jitter(6),jitter(9)),4,i%2?shade:jade)
  }
  const pots=pivot(V(-229,5,1),.028)
  pipe(pots,[[0,0,0],[8,27,-6],[4,46,3]],2.45,pine)
  tuft(pots,V(3,35,-6),11,17,17,pine,12)
  tuft(pots,V(6,46,7),9,10,10,pine,9)
  // Long tendrils are picked out against the lit folds, with a broken
  // contour as they curl back into the hedge.
  function tendril(parent,start,axis,count){
    let p=start
    for(let i=0;i<count;i++){
      const q=p.clone().add(axis).add(V(jitter(1.7),jitter(1.2),jitter(2.2)))
      const mid=lerp(p,q,.45).add(V(-1.2,.3,1.9))
      nib(parent,[p,mid,q],.47,twig)
      if(i%3===1)leaf(parent,mid,V(-1,jitter(2),jitter(2)),4.6,mint)
      p=q
    }
  }
  tendril(ivy[6],V(-57,55,2),V(-1.1,-4.2,-.7),18)
  tendril(ivy[6],V(-60,10,-1),V(.25,-4,-1),16)
  tendril(ivy[5],V(-100,71,-9),V(.6,-3,-1),11)
  tendril(ivy[4],V(-63,-83,10),V(.45,-4.8,-1),10)
  tuft(ivy[5],V(-92,44,15),10,18,27,shade,10)
  tuft(ivy[5],V(-89,88,9),9,20,13,mint,9)
  tuft(ivy[5],V(-86,36,-20),9,5,24,shade,10)
  tuft(ivy[6],V(-57,-119,-8),9,10,26,mint,9)
  tuft(crown,V(-3,4,-1),13,12,13,shade,10)
  tuft(crown,V(-131,37,8),26,6,17,shade,9)
  for(let i=0;i<12;i++){
    const p=V(-276+i*6,74-i,jitter(9)+34)
    spray(crown,p,V(-11,-5,jitter(8)),4.7,shade)
  }
  // A second creeper spills from the root of the linden over the rail
  // and hugs the cooler concrete face until just above the ledge.
  const trailing=pivot(V(-270,443,124),.013)
  pipe(trailing,[[0,0,0],[11,42,1],[22,53,2],[34,48,2],[39,3,4],[33,-39,8],[38,-115,1]],1.8,pine,true)
  for(let i=0;i<7;i++){
    const point=V(34+jitter(2),43-23*i,8+jitter(5))
    tuft(trailing,point,12,23,17,i%3?mint:jade,8)
    tuft(trailing,point.clone().add(V(0,-6,18)),9,21,21,mint,8)
  }
  tuft(trailing,V(33,-113,35),9,19,21,mint,12)
  tuft(trailing,V(36,-106,4),11,16,13,mint,9)
  for(let i=0;i<9;i++)spray(trailing,V(36,-106,jitter(18)+23),V(4,-13,jitter(9)),4.3,jade)
  tuft(trailing,V(31,-125,52),7,12,13,mint,8)
  tendril(trailing,V(40,-102,30),V(.2,-2.8,2.8),8)
  // Clipped shrubs stand behind the open rail. The taller shoots
  // break through its edge and sway independently of the steelwork.
  for(let z=right.end+30;z<right.near-25;z+=55){
    const shrub=pivot(right.p(z,h,-42),.009)
    tuft(shrub,V(0,32,0),26,46,54,shade,5)
    tuft(shrub,V(-6,65+jitter(8),6),21,34,47,shade,11)
    if(random()>.48){
      const sprig=V(-24,69,jitter(15))
      tuft(shrub,sprig,12,15,22,depth,7)
      for(let i=0;i<5;i++)spray(shrub,sprig,V(-9+jitter(6),18+jitter(10),jitter(17)),4.4,jade)
    }
  }
  for(const [parent,colors] of leaves){
    for(const [m,{points,index}] of colors)surface(parent,m,points,index)
  }
  leaves.clear()
  for(const g of globes)g.dispose()
  return time=>{
    const gust=sin(time*1.67)+.37*sin(time*3.08)
    for(const [o,phase,amount] of wind){
      const wave=sin(2.5*time+.015*o.position.x+.005*o.position.z)
      o.rotation.z=amount*(gust+.64*wave+sin(phase+time*4.14))
      o.rotation.x=.62*amount*sin(phase+time*1.88)
    }
  }
}
