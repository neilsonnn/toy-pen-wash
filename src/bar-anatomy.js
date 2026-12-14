import * as T from 'three'
import { profile } from './humanoid.js'
import { V, bell, cos, sin } from './boss-tools.js'

const {smoothstep}=T.MathUtils
// A neutral ribcage, independent of costume, layout and pose. Angles start
// at the sternum. The medial plane is x = 0, with local +x on Mina's left.
// Each section is described once for both halves of her body.
const ribcage=profile([
  [363,34,41],[398,43,46],[415,48,51],[426,49,52],
  [438,59,59],[447,80,68],[456,106,77],[469,132,86],
  [482,144,96],[499,141,99],[516,137,101],[538,134,102],
  [556,136,100],[576,139,101],[594,140,101],[616,136,99],
  [645,128,96],[671,116,91],[701,110,88],[727,113,93],
  [759,128,102],[794,142,116],[815,148,120]
])
export function barTrunk(a,y){
  const u=sin(a),v=cos(a),s=Math.abs(a)
  const [w,d]=ribcage(y)
  const cage=smoothstep(y,430,508)*(1-smoothstep(y,633,697))
  const x=w*u*(1+.123*cage*v*v)
  const sternum=bell(y-520,47)
  const notch=-4.6*bell(s,.14)*bell(y-485,15)
  const clavicle=2.52*bell(y-494+19*s,8.2)*bell(s-.44,.42)
  const tendon=2.64*bell(s-.28-(495-y)*.0095,.133)*bell(y-458,36)
  const breast=bell(y-583+18*(s-.5),40)*bell(s-.479,.36)*31
  const sternocostal=-5.1*bell(s,.14)*bell(y-562,48)
  const scapula=-7.7*bell(s-2.53,.34)*sternum
  const rhomboid=5.82*bell(s-Math.PI,.16)*bell(y-536,111)
  const lumbar=8.6*bell(s-Math.PI,.49)*bell(y-696,68)
  const slope=10.6*(bell(y-550,37)-bell(y-479,24))*Math.max(v,0)**2
  const z=d*v*(1+.135*cage*u*u)+slope+notch+clavicle+tendon+breast+sternocostal+scapula+rhomboid+lumbar
  return V(x,0,z)
}

// Centreline of the seated pose, yaw toward the bar, lift of the near
// shoulder and gentle forward pitch. Transverse sections can twist about
// the spine, preserving bilateral mass under the lean.
const spine=profile([
  [363,794,453, 20,.747,.038,.024],[383,796,433,12,.773,.057,.025],
  [404,796,412,  1,.787,.085,.034],[425,797,391,-11,.794,.119,.04],
  [439,798,377,-16,.807,.139,.045],[455,799,361,-20,.816,.15,.053],
  [479,801,337,-24,.822,.155,.062],[501,812,315,-40,.838,.143,.076],
  [526,825,287,-52,.861,.109,.099],[551,836,261,-67,.882,.064,.097],
  [582,845,230,-84,.911,.035,.091],[607,850,203,-99,.964,.015,.076],
  [631,855,177,-110,1.017,.008,.049],[656,865,145,-122,1.05,.01,.039],
  [679,874,120,-131,1.05,.012,.027],[704,881,89,-138,1.076,.015,.018],
  [725,889,66,-141,1.099,.014,.007],[745,898,45,-141,1.113,.009,.001],
  [759,901,29,-144,1.136,.005,.001],[783,906,3,-149,1.154,0,0]
])
export function trunkFrame(y){
  const [x,h,z,yaw,lift,pitch]=spine(y)
  const right=V(cos(yaw)*cos(lift),sin(lift),sin(yaw)*cos(lift))
  const front=V(-sin(yaw),0,cos(yaw)).applyAxisAngle(right,pitch)
  const up=front.clone().cross(right)
  return {center:V(x,h,z),right,front,up}
}
export function barTorso(a,y,h=0){
  const {center,right,front}=trunkFrame(y)
  const p=barTrunk(a,y)
  return center.addScaledVector(right,p.x+h*sin(a)).addScaledVector(front,p.z+h*cos(a))
}

// Clavicles share a root, length and direction in the neutral frame.
// The two humeri and both radioulnar segments use the same lengths, even
// though one hand supports the jaw and the other lies on the counter.
const shoulderRadius=153.7
export function barArmsPose(rightElbow,rightWrist,leftElbow,leftWrist){
  const {center,right}=trunkFrame(479)
  const left=center.clone().addScaledVector(right,shoulderRadius)
  const far=center.clone().addScaledVector(right,-shoulderRadius)
  const humerus=far.distanceTo(rightElbow)
  const forearm=rightElbow.distanceTo(rightWrist)
  const elbow=leftElbow.clone().sub(left).setLength(humerus).add(left)
  const wrist=leftWrist.clone().sub(elbow).setLength(forearm).add(elbow)
  return {Left:[center,left,elbow,wrist],Right:[center,far,rightElbow,rightWrist]}
}

// One pair of radii for each section, from the insertion of the deltoid
// to the knuckles. A bend compresses the inside of this same envelope.
export const armSection=profile([
  [0,39.7,40.5],[.56,38.3,39.8],[1.72,35.1,37.2],[2.6,32.9,34.5],
  [3.5,30.1,31.7],[4.1,28.4,32.6],[5.67,30.2,33.2],[6.53,29.2,30.8],
  [7.5,30.7,30.6],[8.49,34.7,33.51],[8.93,34.4,33.1],[9.9,30.7,30.8],
  [10.8,26.49,27.61],[11.5,23.23,24.41],[12.35,19.6,22.72],
  [12.73,19.5,23.1],[13.12,18.72,21.86],[13.6,19.75,23.8],
  [14.6,20.28,27.4],[15.33,19.11,31.6],[16.2,16.14,33.61],
  [16.63,15.3,34.47],[17,14.25,34.1]
])
