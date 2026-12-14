import {mobile} from './mobile.js'
import { defaultPlayback } from './character-time.js'
import {fitMeasurements} from './figure-fit.js'
import { createCornell } from './cornell.js'

const portrait=new URL('../reference/blue-boss.jpg',import.meta.url).href
const boss=new URL('../reference/mob-boss.jpg',import.meta.url).href

export const light = (angle,elevation,tint,glint,shade=1,spec=1,edge=.13)=>({angle,elevation,tint,glint,shade,spec,edge})

export const paperDefaults={
  clipSpace:'off',bottomCut:.1,clipRoll:0,clipTilt:0,clipRough:.81,clipModels:false,clipProfile:true,clipPadding:.015,
  vignette:0,surfaces:.89,patchSize:1,torn:.77,softness:.12,keepInk:true,outlineInset:0,worldCut:0,slope:0
}
const environmentPaper={
  ...paperDefaults,clipRough:0,surfaces:1,softness:.13,outlineInset:.05,slope:-180
}

// Let each large environment keep its light and lens with its model.
// Only its name, comparison JPEG and lazy import belong in the gallery.
function environment(id,title,ref,load,{darkSky=false}={}){
  return {id,title,darkSky,worldLight:true,openingPose:true,paperDefaults:environmentPaper,
    ref,
    async load(){
      const m=await load()
      return {create:m.default,style:m.style,
        scale:m.scale??.00155,paper:m.paper??'#faf8f4',shadowZoom:m.shadowZoom,
        figure:light(...m.lighting),environment:light(...(m.environment??m.lighting))}
    }}
}

// The picker, numbered shortcuts and reel share this order.
export const studies=[
  {id:'cornell',title:'Cornell box',scale:.24,create:createCornell,paper:'#faf7ef',
    figure:light(0,75,'#9089a9','#fff8de',.92,1.2,.19),
    environment:light(0,75,'#948fa9','#fff7df',.88,.78,.15),
    style:{cast:1,nib:.7,grain:1.02,wet:1.19,rough:1.05,scrawl:.81,warp:.75,breaks:.25,bleed:1.05,underwash:1.27,registration:.78,
      dark:true,blackWash:1,leftCut:0,unpaint:0,sourceSize:1,power:1,bounce:1,notes:false}},
  environment('hillside','Hillside',new URL('../reference/hillside.jpg',import.meta.url).href,()=>import('./hillside.js')),
  {id:'blue-boss',title:'Blue boss',ref:portrait,scale:.0017,load:()=>import('./blue-boss.js').then(m=>({create:m.blueBoss})),paper:'#fbfaf7',
    figure:light(-39,23,'#a5b3c8','#d8ecfc',.88,.57,.04),
    style:{worldCut:.058,clipSpace:'world',bottomCut:.04,clipRough:0,clipModels:true,surfaces:.36,
      brush:'filbert',brushSize:1.46,pooling:1.1,nib:.69,grain:.76,wet:.83,salt:1.24,rough:.91,bleed:.61,breaks:.15,inkTint:.83,underwash:.89,density:1.08,registration:.47,scrawl:.64,warp:.3}},
  {id:'coffee',title:'Coffee',ref:new URL('../reference/coffee.jpg',import.meta.url).href,
    scale:.00145,load:()=>import('./coffee.js').then(m=>({create:m.createCoffee})),paper:'#fbf9f3',
    environment:light(-80,35,'#becbe8','#ffffff',1,1),
    style:{keepUpright:true,cast:.9,ior:1.51,refraction:true,reflections:true,reflection:1,caustics:1,
      opticalScale:2/3,porcelainSamples:0,lightWidth:768,nib:.88,density:.77,inkTint:.91,grain:.93,wet:.6,
      paperPickup:.65,rough:1.1,scrawl:1.45,warp:0,breaks:.25,bleed:.65,underwash:.68,registration:.48}},
  {id:'tapedeck',title:'Tapedeck',ref:new URL('../reference/tapedeck.jpg',import.meta.url).href,
    scale:.00145,load:()=>import('./tapedeck.js').then(m=>({create:m.createTapedeck})),paper:'#f0efef',shadowZoom:1.84,pigmentShadows:true,
    figure:light(-10,34,'#90a6eb','#fffefa',.96,.68,.08),
    style:{cardOrbit:false,cast:1,nib:.8,density:1.09,inkTint:.6,grain:.59,paperPickup:.55,wet:.57,rough:.57,
      scrawl:.85,warp:.61,breaks:.07,bleed:.46,underwash:.56,registration:.3,
      pooling:.75,backwash:1.5,brushSize:1.3}},
  environment('nightroom','Night room',new URL('../reference/nightroom.jpg',import.meta.url).href,()=>import('./nightroom.js'),{darkSky:true}),
  environment('neon','Neon',new URL('../reference/neon.jpg',import.meta.url).href,()=>import('./neon.js'),{darkSky:true}),
  {id:'smoker', title:'Smoker', ref:boss,scale:.0017,load:()=>import('./boss.js').then(m=>({create:m.createBoss,sections:m.bossSections})),paper:'#fffefe',
    figure:light(-33,29,'#bb8270','#fff1cf',.78,.65,-.08),
    // Sixteen heights across the drawing, relative to the paper cut.
    lowerEdge:[-106,-82,-29,24,11,64,66,35,14,3,-8,-22,-26,-16,-23,17],
    style:{supportingPortraits:false,clipSpace:'world',bottomCut:.1,pooling:1.16,wetBands:1.28,bristles:.79,cast:.22,nib:.59,inkTint:.86,grain:.56,wet:.62,salt:1.58,rough:.76,scrawl:.505,warp:.38,breaks:.175,bleed:.52,underwash:.63,registration:.38}},
]

// Load the factory separately from construction so a superseded selection
// never builds a rig or switches away from the latest requested scene.
export async function loadStudy(study){
  if(!study.create)Object.assign(study,await study.load())
  return study
}

function share(settings,overrides,defaults){
  for(const key of Object.keys(defaults)){
    const fallback=settings[key]
    Object.defineProperty(settings,key,{
      enumerable:true,get:()=>overrides[key]??fallback,set:value=>{overrides[key]=value}
    })
  }
}

export function initial(study,playback,sharedPaper) {
  const settings={
    ...(study.sections?{shape:fitMeasurements(study.sections),gaze:'idle'}:{}),
    topology:false,brush:'flat',pooling:.74,brushSize:1,wetBands:1,bristles:1,
    palette:0,backwash:0,strategy:2,paperOnMesh:true,blank:[],lineOnly:false,coverage:1,repaintMotion:false,
    ...defaultPlayback,inkVariation:1,viewAware:true,
    panorama:!!study.worldLight,distortion:0,fisheye:0,framing:1,horizon:0,underwash:.72,registration:.54,scrawl:.57,scrawlScale:1.8,warp:.18,
    linkPaper:false,...(study.paperDefaults??paperDefaults),
    cast:0,world:false,authored:true,cut:0,density:1,pen:'#292530',inkTint:.73,marks:[],radius:36,
    figure:{...(study.figure||study.environment)},environment:{...(study.environment||study.figure)},
    ...study.style
  }
  if(study.id==='coffee'&&mobile){
    settings.opticalScale=.5
    settings.lightWidth=384
  }
  // Share playback edits across cached scenes. Until Slow physics is
  // explicitly set, each scene uses its own default.
  if(playback)share(settings,playback,defaultPlayback)
  if(sharedPaper&&study.paperDefaults)share(settings,sharedPaper,study.paperDefaults)
  return settings
}
