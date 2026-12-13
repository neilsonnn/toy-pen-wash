import * as T from 'three'
import {paint,ink} from './paint.js'
import {V,Q} from './boss-tools.js'

export const D=1840
// Unproject layout landmarks once. Each joint origin and every contour
// subsequently live in three dimensions, independently of the camera.
export const pt=(x,y,z=0)=>V(728+(x-728)*(1-z/D),408+(408-y)*(1-z/D),z)
export const headQ=Q(-.848,-.19,0)
export const pen=ink('#241923'),soft=ink('#523640'),white=ink('#fff5ec'),shine=ink('#c1bed4')
export const skin=paint('#efbaac',{region:'skin',shadow:'#eb886e',highlight:'#fff1d4',spec:.075})
export const skinWarm=paint('#ea8970',{glaze:true,region:'skin',shadow:'#d67058',spec:.03})
export const hair=paint('#322832',{region:'hair',shadow:'#1b1722',highlight:'#917d89',spec:.14})
export const hairLow=paint('#211d2a',{region:'hair',shadow:'#171522',highlight:'#70617f',spec:.1})
export const glass=paint('#b8c4e7',{region:'detail',shadow:'#666787',highlight:'#fffdec',spec:.67})
export const brass=paint('#cb904e',{region:'detail',shadow:'#794433',highlight:'#fff1c4',spec:.6})
export const linen=paint('#dfc6bc',{region:'cloth',shadow:'#8e736e',highlight:'#ffe6c8',spec:.13})
export const navy=paint('#342e42',{region:'cloth',shadow:'#1c1827',spec:.14})

export function seatedRig(w){
  function bone(name,parent,...xyz){
    const p=pt(...xyz)
    if(parent)p.sub(w.joints[parent].getWorldPosition(new T.Vector3()))
    return w.joint(name,parent,...p)
  }
  bone('Pelvis',null,912,875,-165)
  bone('Spine','Pelvis',875,675,-105)
  bone('Chest','Spine',827,542,-67)
  bone('Neck','Chest',815,470,-60)
  bone('Head','Neck',800,320,16)
  for(const s of [-1,1])w.joint('Lid'+s,'Head',0,0,0)
  w.joint('Curls','Head',102,-29,47)
  w.joint('Ponytail','Head',50,-84,-77)
  w.joint('Earring','Head',98,-47,49)
  for(const [side,near] of [['Left',true],['Right',false]]){
    bone(side+' clavicle','Chest',820,471,-50)
    bone(side+' arm',side+' clavicle',...(near?[913,457,87]:[700,496,-135]))
    bone(side+' elbow',side+' arm',...(near?[706,642,194]:[548,638,49]))
    bone(side+' hand',side+' elbow',...(near?[582,652,200]:[649,455,103]))
    for(let n=0;n<5;n++)bone(side+' finger '+n,side+' hand',near?563:632+n*7,near?650:374,near?202:103)
    bone(side+' hip','Pelvis',913,870,near?-62:-235)
    bone(side+' knee',side+' hip',near?611:573,909,near?-18:-181)
    bone(side+' ankle',side+' knee',near?664:634,1190,near?-33:-133)
  }
}
