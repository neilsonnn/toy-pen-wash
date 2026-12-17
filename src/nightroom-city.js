import * as T from 'three'
import {group,box,cyl,line as draw,ink,paint,batchHardware} from './drawing-kit.js'
import {glazeColor} from './paint.js'
import {randomStream} from './paper.js'

const {sin,cos,PI}=Math
const emit=color=>paint(color,{region:'light',spec:0,ink:false})
const dark=ink('#1e1b23'),glint=ink('#fffedf'),silver=ink('#9eb9b7')
const lift=(p,m,x,y,z,r,h,b=r)=>cyl(p,m,x,y,z,r,h,12,b).rotateX(-PI/2)
const ground=-326,rise=11.6
const office=emit('#303132'),near=emit('#353130'),far=emit('#393643'),green=emit('#333a3a')
const gold=emit('#ffce62'),orange=emit('#ef9948'),cream=emit('#ffffa7'),ivory=emit('#fffce4')
const mint=emit('#a5ef91'),pale=emit('#dbffca'),aqua=emit('#d4fff2')
const red=emit('#ff3534'),lit=emit('#fff4de')

// An indigo wash behind the whole district. Vary the height and density of
// the veil of warmer air above the roofs in the sky's own coordinates.
function skyWash(scene){
  const g=new T.CylinderGeometry(4840,4840,4450,72,46,true,PI/2,PI)
  g.translate(0,905,0)
  const sky=new T.Mesh(g,emit('#2e3c85'))
  const p=g.attributes.position
  const weights=Float32Array.from({length:p.count},(_,i)=>{
    const x=p.getX(i),y=p.getY(i)
    const drift=sin(x/207+y/262)+.46*cos(x/113-y/117)+.21*sin(x/48+y/41)
    const haze=(y-48-39*drift)/354
    return .81*Math.exp(-haze*haze)+.049*drift+.026*sin(y/104-x/49)
  })
  g.setAttribute('undertone',new T.BufferAttribute(weights,1))
  glazeColor(sky,'#838dc6')
  scene.add(sky)
}

function addQuads(scene,mat,points,indices,uv){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  scene.add(new T.Mesh(g,mat))
}

// Small volumes of scattered light around the warning lamps. These share
// one falloff and move behind nearer buildings and the window stiles.
function beaconLights(scene,animate){
  const n=48,data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)/n-.5,y=(Math.floor(i/n)+.5)/n-.5
    const r=x*x+y*y
    data.set([255,255,255,255*(.72*Math.exp(-53*r)+.28*Math.exp(-16*r))],4*i)
  }
  const map=new T.DataTexture(data,n,n)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const glows=Array.from({length:4},()=>({
    mat:new T.MeshBasicMaterial({color:0xff2326,map,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),
    positions:[],indices:[],uv:[]
  }))
  animate.push(t=>{
    for(const [i,m] of glows.entries())m.mat.opacity=.31+.46*(.5+.5*cos(t*3.6+1.65*i))**2
  })
  function glow(x,y,z,r){
    const {positions,indices,uv}=glows[Math.abs(Math.round(x/80))%4]
    const vertex=positions.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(x+(u-.5)*r*6.8,y+(v-.5)*r*6.8,z)
      uv.push(u,v)
    }
    indices.push(vertex,vertex+1,vertex+2,vertex,vertex+2,vertex+3)
  }
  function finish(){
    for(const {positions,indices,uv,mat} of glows)addQuads(scene,mat,positions,indices,uv)
  }
  return {glow,finish}
}

// Panes share one mesh per pigment. Fit each into the local plane of
// its facade, with uneven ends like the short marks in the night study.
function windows(scene,rand){
  const panes=new Map()
  const pane=(mat,x,y,z,w,h,side=0)=>{
    if(!panes.has(mat))panes.set(mat,{points:[],indices:[]})
    const {points,indices}=panes.get(mat)
    const index=points.length/3
    const slope=(rand()-.5)*.12
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const u=a*w*(.4+.1*rand()),v=b*h*(.39+.18*rand())+slope*u
      points.push(x+(side?0:u),y+v,z-side*u)
    }
    indices.push(index,index+1,index+2,index,index+2,index+3)
  }
  function finish(){
    for(const [mat,{points,indices}] of panes)addQuads(scene,mat,points,indices)
  }
  return {pane,finish}
}

export function city(scene,animate){
  skyWash(scene)
  const halo=beaconLights(scene,animate)
  const rand=randomStream(72),blocks=group(scene)
  const {pane,finish}=windows(scene,randomStream(115))
  function beacon(x,y,z,r){
    cyl(blocks,red,x,y,z,r,3,7)
    cyl(blocks,lit,x,y,z+1.8,.55*r,1.4,7)
    halo.glow(x,y,z+3,r)
  }

  // Keep a consistent storey height, including the offices several
  // streets back. Roof machinery, masts and stairs vary by block.
  function tower(x,z,w,d,levels,kind='office'){
    const rand=randomStream(123903+x*721+z*132)
    const h=levels*rise,roof=ground+h
    const t=group(blocks,x,roof,z)
    const tall=kind==='green',hotel=kind==='hotel',brick=kind==='brick'
    const shops=['shops','gallery','arcade','cinema'].includes(kind)
    const distant=z<-1580,glazed=kind==='glass'
    const wall=distant?far:shops?near:tall?green:office
    const body=new T.Mesh(new T.BoxGeometry(w,h,d,1,Math.ceil(h/94),1),wall)
    body.position.set(0,-h/2,-d/2)
    t.add(body)
    const cap=4+rand()*10,capX=tall?-.32*w:w*(rand()-.5)*.49
    box(t,wall,capX,cap/2,-d*.53,w*.34,cap,d*.45)
    if(!distant&&(rand()<.55||tall)){
      lift(t,wall,capX+3,cap+3,-d*.42,2.4,6)
      draw(t,[[capX+3,cap,-d*.42],[capX+3.4,cap+12,-d*.42]],1,dark)
    }
    if(!distant){
      const left=capX-w*.17,right=capX+w*.17,front=-d*.30
      draw(t,[[left,0,front],[left,cap,front],[right,cap+.3,front],[right,0,front]],.92,dark)
      draw(t,[[-w*.5,-38,1],[-w*.5,.7,1],[-w*.23,1,1],[w*.48,.7,1]],.82,dark)
      draw(t,[[w*.5,-4,1],[w*.5,-41,1],[w*.5-.4,-81,1]],.78,dark)
      if(tall||hotel||brick){
        draw(t,[[-w*.5,-40,1],[-w*.5,-84,1],[-w*.5,-h*.52,1]],.95,dark)
        draw(t,[[w*.5,-88,1],[w*.5,-143,1],[w*.5,-h*.52,1]],.95,dark)
      }
    }
    if(glazed||hotel||tall){
      draw(t,[[-w*.5+2,-50,1],[-w*.5+1,0,1],[-w*.16,-.3,1]],1.1,silver)
      if(glazed){
        for(const u of [-.32,.04,.22]){
          const len=31+rand()*31
          draw(t,[[w*u,-len,1],[w*u+.8,-len*.67,1],[w*u,1,1]],2.2,silver)
        }
        draw(t,[[-w*.4,-5,1],[-w*.27,-5,1],[w*.17,-6,1]],2.28,glint)
        draw(t,[[w*.46,-36,1],[w*.47,-9,1],[w*.39,-5,1]],1.94,glint)
        pane(aqua,x+.25*w,roof-6,z+2,.39*w,6.4)
      }
    }
    if(hotel){
      pane(orange,x+.34*w,roof-36,z+2,6,37)
      draw(t,[[-w*.46,-34,3],[-w*.42,-32,3],[w*.22,-31,3]],1.65,glint)
    }
    if(tall){
      // The office has two lit wings, split by the lift core. The west
      // corner rooms are occupied right down to the street. On the east
      // the upper offices are still lit above a bank of dark floors.
      for(const u of [-.23,-.09,.05,.35]){
        box(t,wall,w*u,-h/2,1,3,h,2)
        draw(t,[[u*w,-15,2.2],[u*w+.9,-79,2.2],[u*w,-124,2.2]],.8,dark)
      }
      for(let i=0;i<6;i++)pane(i===4?gold:mint,x+.32*w,roof-234-i*rise,z+3,8,4)
      pane(orange,x-.28*w,roof-16,z+3,17,7)
    }
    if(kind==='gallery'){
      for(let i=0;i<7;i++)pane(gold,x+.37*w,roof-18-i*rise,z+2,4,7)
      draw(t,[[-w*.46,-38,1],[-w*.47,-12,1],[-w*.4,-4,1],[-w*.25,-5,1]],1.6,silver)
    }
    const columns=Math.max(2,Math.floor(w/(brick&&z<-750?12:10)))
    const shopPitch=rand()>.5?4:5
    for(let i=0;i<levels;i++){
      const v=-((tall?14:8)+i*rise)
      const y=roof+v
      if(y<-159)break
      const front=(mat,u,width,height=4.9,shift=0)=>{
        pane(mat,x+u,y+shift,z+2.6,width,height)
        // Small pools under selected sills. The capillary ink stops
        // short of closing the window, so the lights stay open.
        if(!distant&&width>=9&&i<=(tall?30:10)&&sin(u*.53+v)>.39){
          const base=v+shift-height*.5-.9
          draw(t,[[u-width*.47,base,2.6],[u+.6,base-.3,2.6],[u+width*.32,base+.3,2.6]],.76,dark)
        }
      }
      if(tall){
        const band=i%11
        const fluorescent=()=>rand()<.12?cream:rand()<.68?mint:pale
        if(band!==6){
          front(fluorescent(),-w*.433,rand()*10+12,5,rand()*3)
          if(rand()>.12)front(fluorescent(),-w*.293,rand()*8+12,4.9,rand()*5-2)
          if((band<5&&i<18)||(i>19&&rand()>.38))front(pale,-w*.172,13,4.9,2)
        }
        if(i<6||(i>=8&&i<12)){
          for(const u of [-.038,.112,.248])if(rand()>.05)
            front(fluorescent(),w*u,rand()*11+11,5.2,rand()*3)
        }else if(i<17&&i!==7)front(fluorescent(),w*.126,19-7*cos(i),5,-1)
        else if(i>=19)front(mint,-w*.044,21+2*cos(i),5)
        if(i===6)for(const u of [.19,.335,.41])front(ivory,w*u,8,5,-1)
        if(i===7||i===14||i===20)front(pale,-w*.175,9,4.2)
        if(i===11||i===13)front(cream,w*.27,15,4.1)
        if(i===3||i===4||i===8)front(pale,w*.334,7,3.9)
        if(i%4===2&&i<18)front(mint,w*.08,7,3.1,-5)
        if(i===1||i===5||i===9||i===16||i===24){
          const start=((i===5||i===9) ? .04 : -.26)*w
          draw(t,[[start,v+1,4],[start+7,v+2,4],[start+12,v+2.6,4]],1.82,glint)
        }
        if(i%4===1)draw(t,[[-w*.45,v+1,4],[-w*.42,v+1.4,4],[-w*.35,v+3,4]],1.4,glint)
      }else if(hotel&&i<7){
        front(i===2?orange:aqua,-.155*w,32-i*2,5.6)
        if(i!==4)front(i===3?orange:ivory,.288*w,15,5,2)
        if(i%3===0)draw(t,[[-w*.4,v+2,3],[-w*.33,v+2.4,3],[-6,v+.2,3]],1.55,glint)
      }else if(shops){
        if(kind==='arcade'&&i%5===1){
          front(gold,-.26*w,25,6)
          for(const j of [.1,.25,.37])front(gold,j*w,7,6,-2)
        }else if(kind==='arcade'&&i%5===3)front(orange,-.25*w,24,5,-3)
        else if(i%shopPitch===1||(i%5===3&&rand()<.38)){
          const n=2+Math.floor(rand()*3)
          for(let j=0;j<n;j++)if(rand()>.24)
            front(rand()<.26?orange:gold,w*((j+.5)/n-.5),rand()*w*.16+6,6,rand()*3-1)
        }
        if(kind==='gallery'&&i%4===3){
          front(gold,-.32*w,11,6,1)
          front(gold,-.14*w,10,5,.5)
          front(orange,.2*w,9,4,.3)
        }
        if(kind==='cinema'&&i%4===2)for(const j of [-.26,.06])front(cream,j*w,18,7)
      }else{
        for(let j=0;j<columns;j++){
          const chance=brick?.88:glazed?.38:distant?.26:i<4?.68:.35
          if(rand()>chance)continue
          const colour=brick?cream:rand()<.47?aqua:rand()<.7?ivory:gold
          const u=w*((j+.5)/columns-.5)
          front(colour,u,brick?4.6:6+rand()*6,brick?5.2:4+rand()*2,rand()*2-1)
        }
      }
      for(const s of [-1,1])for(let j=7;j<d-4;j+=12){
        if(rand()>(shops?.11:distant?.17:.32))continue
        pane(tall?mint:shops?gold:ivory,x+s*(w/2+1),y,z-j,7,4.1,s)
      }
    }
    if(tall||(!shops&&!distant&&z<=-1200)){
      for(const u of tall?[-.47,-.14,.46]:hotel?[-.42,-.08,.4]:w>36?[-.28,.33]:[.15]){
        const height=tall&&u===-.14?11:3+rand()*3
        lift(t,wall,w*u,height*.5,-2,1.4,height)
        beacon(x+w*u,roof+height,z,tall?6.5:height>4?4.6:3.6)
      }
    }
  }

  for(let x=-1530;x<1510;){
    const w=42+rand()*51
    tower(x+w/2,-1910-rand()*160,w,w*.85,32+Math.floor(rand()*6))
    x+=w+9
  }
  for(const [x,w,levels,kind] of [[-720,88,36],[-579,77,35,'glass'],[-485,33,35,'glass'],
    [-440,36,36],[-376,30,33],[-303,41,33],[-261,31,35],[-199,71,40,'hotel'],
    [-109,36,38],[-48,48,38,'glass'],[5,39,37],[54,40,38,'glass'],[297,54,35,'glass'],
    [362,58,35],[474,62,39,'brick'],[551,63,37,'brick'],[630,86,36]]){
    tower(x,-1240,w,57,levels,kind)
  }
  for(const [x,w,levels] of [[-767,64,36],[-526,43,36],[-343,39,36],[-173,60,37],
    [-93,52,38],[-6,28,40],[63,64,39],[323,66,38],[425,58,37]]){
    tower(x,-1535,w,50,levels,'glass')
  }
  tower(155,-919,164,109,50,'green')
  for(const [x,z,w,levels,kind] of [
    [-650,-631,103,33],[-512,-677,101,28],[-414,-745,70,28,'brick'],[-341,-687,61,29],
    [-263,-733,83,31,'gallery'],[-179,-688,77,31,'arcade'],[-103,-760,74,31],[-38,-636,62,31],
    [13,-697,43,32,'brick'],[55,-722,32,29,'brick'],[138,-627,94,21],
    [246,-714,70,31,'cinema'],[348,-779,67,35,'brick'],[441,-656,97,32],[574,-687,99,31]
  ])tower(x,z,w,59,levels,kind??'shops')

  const spire=group(blocks,-308,38,-978)
  box(spire,office,0,-182,0,38,364,34)
  draw(spire,[[-18,0,18],[1,-1,19],[17,1,18]],1.9,glint)
  lift(spire,gold,0,32,0,4.5,64,6.6)
  lift(spire,orange,0,74,0,1.1,26,4.7)
  for(const y of [11,34,55,74])lift(spire,ivory,0,y,0,y>60?3.4:6.8,4.5)
  draw(spire,[[-7,0,3],[-6,33,3],[-3,67,2],[0,96,1]],.87,dark)
  draw(spire,[[1,5,8],[1,17,7],[.7,58,5],[0,80,2]],1.6,glint)
  lift(spire,red,0,92,0,.4,14,1.7)
  finish()
  halo.finish()
  batchHardware(blocks)
}
