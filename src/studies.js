import {fitMeasurements} from './figure-fit.js'
import {defaultRedraw} from './wash-cycle.js'
import {dressSections} from './dress-measures.js'
import { createCornell } from './cornell.js'
import { createNight } from './night.js'
import { createBoss,bossSections } from './boss.js'
import { createSuit } from './suit.js'
import { createPlatform } from './platform.js'
import { createBar } from './bar.js'
import { createDress } from './dress.js'

// Import only the six comparison JPEGs used by the interactive studies.
import night from '../reference/night-out.jpg'
import boss from '../reference/mob-boss.jpg'
import suit from '../reference/black-suit.jpg'
import platform from '../reference/subway-platform.jpg'
import bar from '../reference/at-the-bar.jpg'
import dress from '../reference/black-dress.jpg'

const light = (angle,elevation,tint,glint,shade=1,spec=1,edge=.13)=>({angle,elevation,tint,glint,shade,spec,edge})
export const studies=[
  {id:'suit', title:'Black suit', ref:suit, scale:.0021, create:createSuit, paper:'#f5f2ee',
    figure:light(-49,31,'#9694cd','#dde1ff',.9,.83,.095),
    environment:light(-32,42,'#7480b4','#e1eff9'),
    style:{nib:.64,grain:.88,wet:.77,rough:.92,bleed:.75,breaks:.41}},
  {id:'platform',title:'Platform',ref:platform,scale:.33,create:createPlatform,paper:'#f9f5ed',
    environment:light(-54,63,'#373456','#bcf7f3',.82,.68,.19),
    style:{backwash:.6,nib:.55,grain:1.05,wet:1.06,rough:.83,bleed:.86,breaks:.31}},
  {id:'bar',title:'At the bar',ref:bar,scale:.0012,create:createBar,paper:'#fbf3eb',
    figure:light(-35,37,'#ec8774','#fff2ce',.94,1.23,.12),
    environment:light(56,34,'#574372','#c6d7ff',.95,1.13,.25),
    style:{gaze:'idle',backwash:.94,nib:.64,grain:.83,wet:.73,salt:.83,rough:.8,scrawl:.31,
      warp:.34,bleed:.67,breaks:.19,underwash:.78,registration:.39,density:1.05}},
  {id:'dress',title:'Black dress',ref:dress,scale:.011,create:createDress,sections:dressSections,paper:'#fefcfd',
    figure:light(-22,35,'#f48d77','#e4ebff',.84,.88,-.24),
    style:{nib:.65,grain:.5,wet:.61,salt:1.38,rough:.72,bleed:.56,breaks:.18,scrawl:.24,density:1.08,underwash:.52,registration:.31}},
  {id:'boss', title:'Mob boss', ref:boss,scale:.0017,create:createBoss,sections:bossSections,paper:'#fffefe',
    figure:light(-33,29,'#bb8270','#fff1cf',.78,.65,-.08),
    // Sixteen heights across the drawing, relative to the paper cut.
    lowerEdge:[-106,-82,-29,24,11,64,66,35,14,3,-8,-22,-26,-16,-23,17],
    style:{clipSpace:'world',bottomCut:.1,brush:'filbert',pooling:1.16,wetBands:1.28,bristles:.79,cast:.22,nib:.59,inkTint:.86,detailWidth:.86,grain:.56,wet:.62,salt:1.58,rough:.76,scrawl:.255,warp:.38,breaks:.175,bleed:.52,underwash:.63,registration:.38}},
  {id:'night',title:'Night out',ref:night,scale:.0046,create:createNight,paper:'#fffaf4',
    figure:light(44,44,'#484064','#e4f1fe',.77,.83,.12),
    environment:light(36,29,'#303450','#d5e8ff',.69,.78,-.05),
    style:{backwash:.6,cast:.85,nib:.64,grain:.79,wet:.74,rough:.89,scrawl:.49,warp:.62,breaks:.17,bleed:.61,underwash:.96,registration:.58,fisheye:40,distortion:.035}},
  {id:'cornell',title:'Cornell box',scale:.24,create:createCornell,paper:'#faf7ef',
    figure:light(0,75,'#9089a9','#fff8de',.92,1.2,.19),
    environment:light(0,75,'#948fa9','#fff7df',.88,.78,.15),
    style:{cast:1,nib:.7,grain:1.02,wet:1.19,rough:1.05,scrawl:.56,warp:.75,breaks:.25,bleed:1.05,underwash:1.27,registration:.78,
      dark:false,sourceSize:1,power:1,bounce:1,notes:true,authored:false}},
]

export function initial(study) {
  return {
    ...(study.sections?{shape:fitMeasurements(study.sections),gaze:'idle'}:{}),
    topology:false,brush:'granulating',pooling:.74,brushSize:1,wetBands:1,bristles:1,
    palette:0,backwash:0,strategy:2,blank:[],lineOnly:false,coverage:1,redraw:defaultRedraw,viewAware:true,
    distortion:0,fisheye:0,framing:1,underwash:.72,registration:.54,scrawl:.32,warp:.18,
    clipSpace:'off',bottomCut:.1,clipRoll:0,clipTilt:0,clipRough:.81,clipModels:false,clipProfile:true,
    linkPaper:false,vignette:0,surfaces:.89,patchSize:1,torn:.77,softness:.12,keepInk:true,worldCut:0,slope:0,
    cast:0,world:false,authored:true,cut:0,density:1,pen:'#292530',detailWidth:.82,inkTint:.73,marks:[],radius:36,
    figure:{...(study.figure||study.environment)},environment:{...(study.environment||study.figure)},
    ...study.style
  }
}
