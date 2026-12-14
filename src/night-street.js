import * as T from 'three'
import {paint,ink} from './paint.js'
import {randomStream} from './paper.js'

const flat=(base,shade=base)=>paint(base,{region:'set',shadow:shade,spec:.04})
const lit=base=>paint(base,{region:'light',spec:0})
const pen=ink('#231c27'),warm=ink('#633432'),wood=flat('#985643','#663439')
const edge=flat('#614147'),metal=flat('#47536c'),lapse=flat('#252230')
const peach=lit('#fba16b'), straw=lit('#f7c58d'), rice=lit('#fff5ce')

// Receding doorway. Narrowed panels and a lower soffit make the small
// figures at the end of the lane feel farther away through the curved lens.
export function noodleStand({box,at,add,tube,mark,label,glow,contact,bottle,round}){
  const rand=randomStream(712)
  const wash=hex=>paint(hex,{glaze:true,region:'set',shadow:hex,spec:0})
  const post=flat('#87717b','#47384b')
  const apricot=flat('#ff9970','#db5c50')
  box(lapse,-143,105,-529,201,220,18)
  box(wood,-143,47,-519,156,117,10)
  box(peach,-143,78,-508,146,94,7)
  box(straw,-144,30,-490,134,59,6)
  box(wood,-142,53,-477,141,5,37)
  box(straw,-142,55,-477,141,1,37)
  for(let x=-201;x<-78;x+=15.5){
    box(wood,x,27,-484,1.6,54,2)
    mark(warm,.36,[x+3,8,-486],[x+3.5,11,-486],[x+2.6,32,-486])
  }
  box(lit('#ebb98b'),-144,.01,-449,152,.8,116,.15)
  box(straw,-137,.4,-439,124,.5,91,.2)
  for(const z of [-470,-454,-412,-396]){
    mark(warm,.35,[-204,.72,z],[-171,.68,z+1],[-146,.76,z-.4],[-74,.67,z])
  }
  for(const x of [-160,-105]){
    contact(x+3,.734,-427,22,10,wash('#b4785a'))
    contact(x-7,.748,-414,14,6,wash('#ba8062'))
    contact(x+11,.757,-411,11,4,wash('#674b4e'))
  }
  for(const [x,s] of [[-200,1],[-74,-1]]){
    box(edge,x,79,-458,14,164,41)
    box(post,x,84,-431,12.5,169,9)
    box(metal,x-4.5*s,87,-426,4,175,3)
    box(wood,x,123,-442,17,6,57)
    box(lapse,x,12,-428,14,24,9)
    mark(pen,.48,[x+s*4,11,-426],[x+s*5,44,-426],[x+s*4,114,-426])
    for(let k=0;k<5;k++){
      const u=x+rand()*6-3,v=18+rand()*97
      mark(pen,.36,[u,v,-425],[u+.8,v+1,-425],[u+.46,v+2.5,-425])
    }
  }
  box(metal,-135,151,-451,135,21,47)
  box(flat('#527361'),-135,139,-454,132,9,40)
  box(metal,-135,126,-463,138,4,26)
  box(rice,-135,134,-445,126,6,27)
  for(let j=0;j<4;j++)box(wood,-185+30*j,134,-431,1,6,2)
  box(wood,-136,121,-462,137,7,12)
  for(let j=0;j<3;j++){
    const x=-163+j*31
    at(x,72,-489,.06,.062*Math.cos(j*2),()=>{
      box(wood,0,0,0,25,21,2)
      box(lit('#eea067'),0,0,1.12,23,18,1)
      label(0,0,1.89,21,13,t=>{
        t(['おでん','ラーメン','串かつ'][j],12,107,479,142,'#40202c',null,14)
        t(['二百円','五百円','三百円'][j],105,280,306,106,'#783427',null,9)
      })
      mark(pen,.53,[-10,7.9,1.9],[-11,-1,1.9],[-10.7,-8.1,1.9],[-2,-8.6,1.9],[8,-8,1.9])
    })
    bottle(x+6,55,-478,1.45,8.2,j)
    round(rice,x+2,57,-472,1.52,4)
  }
  const paints=[apricot,lit('#fd956d'),lit('#ff9d72'),peach]
  for(let i=0;i<4;i++){
    const x=-181.6+31*i,h=36.8+rand()*2
    const g=new T.BoxGeometry(30.7,h,.46,16,7)
    const p=g.attributes.position
    for(let k=0;k<p.count;k++){
      const a=p.getX(k),b=p.getY(k),w=.5-b/h
      p.setXYZ(k,a+w*(.9-.069*a),b+w*(.83*Math.sin(.22*a+i)+.55*Math.cos(.61*a+i)),p.getZ(k)+w*1.66*Math.sin(.5*a))
    }
    g.computeVertexNormals()
    add(paints[i],g,x,118-h*.5,-472)
    mark(pen,.49,[x-14,116,-470],[x-12,114,-470],[x-9,113,-470])
    mark(warm,.4,[x+11,118-h,-470],[x+11.4,126-h,-469],[x+12,135-h,-470])
    mark(pen,.46,[x+14,119-h,-470],[x+4,118-h,-470],[x-7,118-h,-470],[x-13,119-h,-470])
  }
  glow(-135,87,-456,191,154,'#ff8343',.21,.013)
  glow(-132,132,-428,141,42,'#ffc467',.33,.054)
}

// Bottles in the mouth of the service hatch, an old cooler and a pair
// of delivery crates. All the black notches are openings in real frames.
export function serviceAlley({at,add,box,round,tube,mark,bottle,blob}){
  const navy=flat('#1d2941','#131627'), dusk=flat('#273049','#1a1e30')
  const teal=flat('#496a8d','#334975'), blue=flat('#314975','#283655')
  const steel=flat('#637797','#313d5d'), ice=ink('#97b5cb')
  const ochre=flat('#c1986a','#725543'), kraft=flat('#ef9160')
  const rand=randomStream(156)
  // The near building returns over the counter. Closed box sections
  // are pulled onto a bowed lintel, with the same shape on both seams.
  const curve=y=>-132+4.7*Math.cos(.037*y)+39*Math.pow(Math.max(0,(y-132)/124),1.23)
  const plaster=new T.BoxGeometry(63,303,124,2,38,2)
  const p=plaster.attributes.position
  for(let i=0;i<p.count;i++){
    const y=p.getY(i)+143
    p.setX(i,p.getX(i)+curve(y)-31.5)
    p.setZ(i,p.getZ(i)+2.3*Math.sin(.047*y))
  }
  plaster.computeVertexNormals()
  add(flat('#273956','#192a4b'),plaster,0,143,-78)
  tube(blue,2.37,[[-136,103,-144],[-133,131,-143],[-128,158,-139],[-121,193,-141],[-111,223,-143],[-108,250,-144]])
  for(const y of [121,125,196,199,211]){
    const x=curve(y)
    round(steel,x,y,-142,3.1,1.9)
    mark(pen,.42,[x-2,y+.73,-140],[x+.11,y+.69,-139],[x+3.21,y+.37,-141])
  }
  box(dusk,-168,106,-230,40,259,158)
  box(navy,-148,136,-211,17,58,109)
  box(blue,-152,61,-210,25,116,94,.86)
  box(metal,-147,118,-212,34,3,94)
  for(let k=0;k<2;k++){
    const z=-228+k*43
    at(-138,60,z,Math.PI/2,0,()=>{
      box(teal,0,0,0,41,112,3,1.46)
      box(blue,0,1,2,36,100,1.3,1.78)
      box(teal,0,0,2.36,33,97,1.24,2.81)
      box(metal,-15.4,1,4,1.83,16,2.09,.8)
      mark(pen,.37,[-14.33,-7,5.4],[-14.57,-3,5.53],[-14.73,6.94,5.45],[-15,8.83,5.36])
      mark(pen,.28,[-17,-36,3.12],[-17,41,3.17],[-14.3,49,3.1],[1.1,49.69,3.21],[15.4,48.7,3.08],[17.05,40,3.21])
      for(let j=0;j<5;j++)mark(pen,.27,[-16,52+j*.87,2.07],[-9,52.27+j*.87,2.2],[2.36,51.98+j*.87,2.12])
      mark(ice,.25,[15.99,40,3.18],[16.16,19,3.18],[15.8,12.7,3.13])
    })
  }
  for(let j=0;j<3;j++){
    const z=-178-13*j
    bottle(-139,120,z,3.82,14+rand()*6,j+2)
    round(dusk,-139,134,z,3.6,6.32)
  }
  for(let j=0;j<4;j++){
    box(navy,-145,160,-160-j*31,17,64,28)
    box(blue,-135.8,165,-160-j*31,2,52,26)
    tube(j%2?pen:dusk,.77,[[-134,190,-173-j*31],[-128,169,-172-j*31],[-129,131,-182-j*31],[-138,121,-187-j*31]])
  }
  tube(steel,1.25,[[-142,112,-178],[-137,117,-178],[-130,117,-178],[-122,116,-182],[-120,106,-182]])
  tube(steel,1.43,[[-140,137,-171],[-132,136,-178],[-135,129,-188],[-136,137,-202],[-133,144,-207]])
  tube(pen,.74,[[-142,199,-199],[-118,181,-202],[-124,139,-205],[-137,128,-208]])
  for(const z of [-275,-303,-330]){
    box(navy,-172,91,z,21,194,25)
    box(steel,-163,99,z,3,103,23)
    box(dusk,-161,112,z,3,63,17)
  }
  // Low dolly with a welded handrail, open handles and nested bottles.
  at(-126,34,-185,.24,0,()=>{
    box(steel,0,-3.96,0,28,47.6,33,.9)
    box(dusk,0,-24.1,0,28.6,7.3,35)
    box(ochre,0,22.1,0,34,4,41,.63)
    for(const a of [-1,1]){
      box(metal,a*13,-2.83,16,3,51,3)
      box(dusk,0,13,a*17,26,4,2)
      tube(lapse,1.29,[[a*14.8,20,16],[a*14.8,47,16],[a*15,55,15.3],[a*15,56,-16],[a*15,50,-19],[a*15,22,-19]])
      tube(pen,.41,[[a*15.9,28,16],[a*16,42,16],[a*15.96,50,16]])
    }
    for(let j=0;j<5;j++){
      const x=-11+j*5.52
      bottle(x,26,-6.34,2.61,20+rand()*7,j)
      bottle(x,26,4,2.43,18+rand()*5,j+2)
    }
    box(metal,0,29,0,29,9,32)
    for(const a of [-1,1]){
      box(dusk,0,38,a*16,30,19,2,.38)
      box(metal,a*14.61,37,0,1.66,18,31)
      for(let j=0;j<3;j++)box(lapse,0,47+3*j,a*16,31,1.4,2)
      for(const b of [-1,1])box(lapse,a*14.48,47,b*15.46,2.4,14,3)
      mark(pen,.51,[a*14.2,28,17.2],[a*14.36,35,17.1],[a*14.31,48,17.06])
    }
    box(metal,0,24,17.9,30,1.75,1.3)
    box(kraft,2,43,17.8,10,7.26,.98,.12,-.35)
    box(straw,6.4,41.96,18.3,2.1,7.17,.6,0,-.35)
    box(lapse,-9,43,17.92,9,18,3)
    for(let j=0;j<4;j++)round(metal,-8+j*5.13,57,-3.1,2.1,12,0,1.7)
  })
  at(-141,0,-263,.064,0,()=>{
    for(let j=0;j<3;j++){
      const y=24*j
      const m=j===0?ochre:wood
      box(m,0,y+9,0,30,17,28,.71)
      for(const a of [-1,1]){
        box(m,a*14.44,y+17,0,2.35,13.22,28,.21)
        box(m,0,y+22,a*13.5,30,3.69,1.73)
        box(pen,0,y+17.3,a*13.45,18.81,.81,1.56)
        box(dusk,0,y+17.6,a*12.36,17.6,4.6,.72)
        for(const s of [-1,1])box(m,a*11.47,y+17,s*13.6,5.34,10,1.91)
        box(edge,a*14.61,y+12,14.33,1.2,23,.91)
      }
      for(const x of [-9.3,9.3])mark(pen,.36,[x,y+1,14.23],[x-.21,y+11,14.41],[x+.03,y+14,14.55])
      mark(pen,.4,[-14.7,y+21.1,14.6],[-7,y+20.1,14.57],[6,y+20.2,14.55],[14.6,y+21.06,14.48])
    }
    tube(dusk,1.14,[[8,68,1],[9.1,78,1],[12,80,-11],[10,76,-17]])
    blob(metal,12,36,-15,18,9,8)
  })
}

// The upper edge of the cupboard is a collection of dark notches,
// reflective pipes, wheel valves and small breaks between cool metal.
export function utilityBay({box,at,mark,round,blob,tube,bottle}){
  const ink=flat('#242635','#181625'), sea=flat('#476085','#384759')
  const pewter=flat('#768296','#506481'), steel=flat('#38435b','#232b41')
  const highlight=lit('#a3c5cc')
  // Rim light follows bends rather than a whole edge.
  tube(pewter,1.59,[[-133,140,-177],[-132,159,-176],[-129,167,-175],[-124,173,-176],[-112,175,-184],[-104,175,-195],[-101,182,-200],[-101,216,-207],[-104,237,-219]])
  for(const [x,y,z] of [[-121,174,-178],[-110,175,-186],[-103,177,-196],[-101,188,-203],[-102,216,-207]]){
    round(steel,x,y,z,2.19,1.12,x<-104?1:0)
    blob(pewter,x+.6,y+.36,z+.72,1.58,1.12,1.32)
    mark(pen,.27,[x+1.11,y+1.33,z+1.5],[x+1.62,y+.14,z+1.51],[x+1.56,y-.73,z+1.26])
  }
  mark(highlight,.32,[-122,175,-175.9],[-117,176.21,-178.5],[-114.2,176.48,-181.31])
  mark(pen,.33,[-124.2,171.1,-174.7],[-120,172.4,-176.8],[-112.1,173.47,-183.43])
  tube(wood,.76,[[-100,207,-188],[-95,198,-189],[-95.7,191,-193],[-93,186,-194],[-94,178,-194]])
  for(let i=0;i<3;i++){
    const z=-174-i*11
    box(sea,-131,138,z,8.54,17,7.12,.81)
    round(ink,-126.54,139,z,3.13,2.93,1,2.81)
    round(pewter,-125.2,139,z,2.41,1.75,1)
    round(ink,-124.24,139,z,.71,1.44,1)
    tube(steel,1.23,[[-133,158,z],[-132,150,z],[-130,147,z],[-128,141,z]])
    tube(ink,.5,[[-122,153,z],[-122,147,z],[-124,143,z],[-122.3,138,z],[-124,125,z-3]])
    tube(pewter,.83,[[-123,127,z+1],[-120,123,z],[-119,118,z-2],[-124,112,z-4]])
    mark(pen,.32,[-126,137,z+3],[-126,142,z+3],[-126,145,z+3],[-126,147,z])
  }
  at(-129,140,-188,.41,-.39,()=>{
    box(steel,0,0,0,32,6,9,.66)
    box(pewter,0,.81,4.4,31,3.22,1.21,.46)
    mark(pen,.24,[-15,-1,5.21],[-9.23,-1.17,5.13],[1,-1,5.08],[15,-1.3,5.17])
  })
  for(const z of [-176,-191,-201]){
    round(ink,-133,125,z,2.14,13.21)
    bottle(-134,119,z+5,2.31,10.77,z===-176?4:3)
  }
  tube(steel,1.5,[[-151,93,-168],[-131,92,-168],[-122,93,-184],[-125,96,-185]])
  box(ink,-143.1,68,-166,6.34,65,9,2)
  for(let i=0;i<4;i++){
    const x=-125-i*1.66,z=-203-i*4
    tube(i===0?sea:pen,i===0?1.12:.42,[[x,214,z],[x-3.33,198,z+7],[x-1.7,193,z+9],[x,186,z+12],[x+1,182,z+12]])
  }
  for(let j=0;j<3;j++){
    const z=-263-26*j
    box(sea,-149,155,z,12,37,24,1.1,.18)
    box(steel,-139,158,z,6,27,22,1.3,-.28)
    box(ink,-135,145,z,17.55,3,27)
    tube(metal,.51,[[-132,140,z+1],[-129,156,z+4],[-120,154,z+8],[-115,158,z+11],[-113,170,z+12]])
    tube(pen,.38,[[-149,186,z],[-134,179,z],[-128,154,z+3],[-127,129,z+7],[-125,121,z+4]])
  }
}
