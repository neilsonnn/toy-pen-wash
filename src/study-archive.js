// Loaded on the first request for a scene outside the three main studies.
import { light } from './studies.js'
import { nightTiming } from './character-time.js'
import {dressSections} from './dress-measures.js'
import { createNight } from './night.js'
import { createSuit } from './suit.js'
import { createPlatform } from './platform.js'
import { createBar } from './bar.js'
import { createDress } from './dress.js'
import { lastTrain } from './last-train.js'
import { commando } from './commando.js'
import { blueHour } from './blue-hour.js'
import { curbside } from './curbside.js'
import { cloudSea } from './cloud-sea.js'
import { fishEye } from './fish-eye.js'
import { uphill } from './uphill.js'

const night=new URL('../reference/night-out.jpg',import.meta.url).href
const suit=new URL('../reference/black-suit.jpg',import.meta.url).href
const platform=new URL('../reference/subway-platform.jpg',import.meta.url).href
const bar=new URL('../reference/at-the-bar.jpg',import.meta.url).href
const dress=new URL('../reference/black-dress.jpg',import.meta.url).href
const station=new URL('../reference/last-train.jpg',import.meta.url).href
const helmet=new URL('../reference/commando.jpg',import.meta.url).href
const club=new URL('../reference/blue-hour.jpg',import.meta.url).href
const coupe=new URL('../reference/curbside.jpg',import.meta.url).href
const clouds=new URL('../reference/cloud-sea.jpg',import.meta.url).href
const koi=new URL('../reference/fish-eye.jpg',import.meta.url).href
const hill=new URL('../reference/uphill.jpg',import.meta.url).href
const sheets={Woman:new URL('../reference/sandals.jpg',import.meta.url).href,
  Man:new URL('../reference/orange-shirt.jpg',import.meta.url).href}

export const archive={
  walk:{ref:sheets.Woman,sheets,scale:.67,paper:'#fffdf8',
    figure:light(-42,52,'#897d9e','#fff8de',.76,.8,.035),
    environment:light(-42,52,'#a59eb9','#fff7e5',.5,.8,.02),
    style:{sheet:sheets.Woman,mannequins:false,holdHands:true,ragdoll:false,moveSpeed:.75,animationRhythm:'twos',redrawOffset:1.7,cast:1,
      nib:.7,grain:.47,wet:.75,salt:.65,rough:.53,bleed:.53,breaks:.19,inkTint:.74,warp:.16,registration:.26}},
  suit:{ref:suit, scale:.0021, create:createSuit, paper:'#f5f2ee',
    figure:light(-49,31,'#9694cd','#dde1ff',.9,.83,.095),
    environment:light(-32,42,'#7480b4','#e1eff9'),
    style:{nib:.64,grain:.88,wet:.77,rough:.92,bleed:.75,breaks:.41}},
  platform:{ref:platform,scale:.33,create:createPlatform,paper:'#f9f5ed',
    environment:light(-54,63,'#373456','#bcf7f3',.82,.68,.19),
    style:{grain:.54,wet:.65,rough:.64,salt:1.06,nib:.67,bleed:.51,breaks:.18,inkTint:.53,backwash:.87,brushSize:2.2,scrawl:.21,warp:.24,registration:.29}},
  bar:{ref:bar,figureEdge:678/816,scale:.0012,create:createBar,paper:'#fbf3eb',
    figure:light(-35,37,'#ec8774','#fff2ce',.94,1.23,.12),
    environment:light(56,34,'#574372','#c6d7ff',.95,1.13,.25),
    style:{gaze:'idle',viewAccents:1,contactWash:.64,contactRadius:44,paperPickup:.64,backwash:.94,nib:.75,grain:.73,wet:.72,salt:.68,rough:.8,scrawl:.31,
      warp:.34,bleed:.67,breaks:.17,underwash:.78,registration:.39,density:1.1,inkTint:.63}},
  dress:{ref:dress,figureEdge:1,scale:.011,create:createDress,sections:dressSections,paper:'#fefcfd',
    figure:light(4,26,'#f48d77','#e4ebff',.72,.88,-.31),
    style:{viewAccents:1,contactWash:.43,contactRadius:4.2,paperPickup:2.32,nib:.78,grain:.48,wet:.56,salt:.74,rough:.72,bleed:.56,breaks:.155,scrawl:.24,density:1.11,inkTint:.61,underwash:.52,registration:.31}},
  night:{ref:night,scale:.0046,create:createNight,paper:'#fffaf4',
    lowerEdge:[-23,-28,-17,-5,-2,1,-1,-3,-2,0,0,-2,-1,2,5,4],
    figure:light(44,44,'#484064','#e4f1fe',.77,.83,.12),
    environment:light(36,29,'#303450','#d5e8ff',.69,.78,-.05),
    style:{...nightTiming,clipSpace:'screen',bottomCut:0,clipRough:.97,paperPickup:.56,inkTint:.39,density:1.18,brushSize:1.46,backwash:.83,cast:.44,nib:.84,grain:.55,salt:1.27,wet:.66,rough:.9,scrawl:.42,warp:.61,breaks:.13,bleed:.8,underwash:1.09,registration:.63,fisheye:40,distortion:.035}},
  'last-train':{ref:station,scale:.27,create:lastTrain,paper:'#faf7ef',
    environment:light(-43,54,'#484665','#ecfdf7',.34,.47,.08),
    style:{backwash:.89,nib:.62,grain:.69,wet:.53,rough:.76,warp:.15,scrawl:.18,bleed:.4,breaks:.15,underwash:.46,registration:.24,inkTint:.57}},
  commando:{ref:helmet,aspect:731/1004,scale:.0014,create:commando,paper:'#fffefd',
    figure:light(-33,33,'#9aabc3','#fffdf5',.7,.8,-.15),
    style:{nib:.62,grain:.65,wet:.66,rough:.72,bleed:.56,breaks:.2}},
  'blue-hour':{ref:club,scale:.0014,create:blueHour,paper:'#f8f1ed',
    figure:light(-32,35,'#e4a1a2','#fce7ce',.78,.9,.03),
    environment:light(-35,40,'#48416c','#bad2ff',.65,.88,.1),
    style:{backwash:.8,nib:.62,grain:.82,wet:.77,rough:.84,bleed:.67,breaks:.18,inkTint:.75}},
  curbside:{ref:coupe,scale:.24,create:curbside,paper:'#fff9ed',
    figure:light(-34,43,'#636691','#ffe3c1',.71,.8,.08),
    environment:light(-36,45,'#505375','#ffe5c2',.62,.6,.05),
    style:{backwash:.65,nib:.58,grain:.86,wet:.76,rough:.75,bleed:.67,breaks:.2}},
  'cloud-sea':{ref:clouds,scale:.00145,create:cloudSea,paper:'#f8f4f0',
    figure:light(-36,54,'#829ed3','#fff7ee',.45,.45,.06),
    environment:light(-36,54,'#829ed3','#fff7ee',.45,.45,.06),
    style:{billboardSky:true,nib:.57,rough:.74,scrawl:.2,warp:.39,bleed:.54,breaks:.19,inkTint:.75,wet:.77,grain:.68,salt:1.06,underwash:.75,registration:.35,brushSize:1.2,backwash:.58,redrawOffset:2}},
  'fish-eye':{ref:koi,scale:.0015,create:fishEye,paper:'#fffaf6',
    figure:light(-40,43,'#9fb9ce','#fffac8',.64,.56,.095),
    environment:light(-37,36,'#92a1bb','#fff6e8',.45,.56,.1),
    style:{nib:.61,grain:.58,wet:.76,rough:.78,breaks:.19,scrawl:.26,warp:.2,inkTint:.77,bleed:.58,underwash:.78,registration:.34,salt:1.23,redrawOffset:2.5,
      worldCut:.1,slope:180,clipSpace:'world',clipRoll:180,bottomCut:.085,clipRough:.3,
      water:true,refraction:1,ripples:1,reflections:1}},
  uphill:{ref:hill,scale:.086,create:uphill,paper:'#f7f3e9',
    environment:light(36,47,'#7986a4','#fff1d9',.38,.38,.04),
    style:{fisheye:64,distortion:.33,framing:1.015,horizon:.145,backwash:.87,brushSize:1.4,nib:.62,grain:.78,wet:.74,rough:.71,scrawl:.27,warp:.24,breaks:.13,bleed:.62,underwash:.77,registration:.34,inkTint:.61,redrawOffset:1.5}},
}
