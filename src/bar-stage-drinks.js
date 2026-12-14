import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {ink,paint} from './paint.js'
import {pt,pen,white} from './bar-rig.js'
import {V,tau} from './bar-stage-solids.js'

const {sin,cos,PI}=Math
const tint=(color,shadow,spec=.23)=>paint(color,{region:'set',shadow,spec,seamInk:.22})
const clearBlue=tint('#8594bf','#526086',.26)
const glassLip=tint('#c0c9e4','#677491',.45)
const blueBlack=ink('#181928'),silver=ink('#cccfe4'),steel=ink('#8c98b8')
const peach=ink('#ffcf99'),brown=ink('#623236')
const apricot=tint('#eda36f','#95503d',.14)
const tea=tint('#c6734d','#884535',.14)
const straw=tint('#df3e45','#ad2732',.28)
const pith=tint('#d5c8c6','#9084a7')
const peel=tint('#d28b48','#8f4731')
const seed=tint('#d5b888','#af7f59')
const juice=tint('#f5c889','#ce895a')
const cherry=tint('#ee4154','#a6273c')
const ice=tint('#e4c9cf','#b79ca9',.17)
const wetIce=tint('#848aac','#565477',.15)
const dusk=tint('#6075a2','#38476f',.17)
const coolIce=tint('#c5cade','#8e98b3',.29)
const green=tint('#a6be84','#5e7742')
const rotate=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))

// A faint additive wash catches the ambient blue on both faces of
// the transparent wall. Rims, liquid, ice and painted reflections are solid.
const milk=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
milk.needsUpdate=true
const clear=new T.MeshBasicMaterial({map:milk,transparent:true,color:'#707da4',
  blending:T.AdditiveBlending,opacity:.085,depthWrite:false,side:T.DoubleSide})

export function barDrinks({add,grid,nib,beam,oval,vessel,arc}){
  function iceCube(p,rotation,w,h,d,m){
    const ice=new RoundedBoxGeometry(w,h,d,2,Math.min(3.72,h*.3))
    // Scalloped, thawed corners keep the top facets out of exact alignment.
    const xyz=ice.attributes.position
    for(let i=0;i<xyz.count;i++){
      const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i)
      xyz.setXYZ(i,x+.71*sin(.23*y+.31*z),y+.47*cos(.26*x-.15*z),z+.73*cos(.29*x+.26*y))
    }
    ice.computeVertexNormals()
    add(ice.applyQuaternion(rotation).translate(...p),m)
    const point=(x,y,z)=>V(x*w,y*h,z*d).applyQuaternion(rotation).add(p)
    nib([point(-.48,.2,.45),point(-.39,.39,.48),point(-.03,.47,.46),point(.39,.42,.44)],1.23,white)
    nib([point(-.38,.51,-.18),point(-.2,.53,-.33),point(.31,.47,-.41)],.95,silver)
    nib([point(.41,.46,.24),point(.48,.33,.42),point(.5,-.21,.39)],.86,brown)
  }

  const highball=vessel(293,[
    [541.5,443,42.3],[542.5,443,43.8],[545,443.2,43.6],[558,443.4,42.5],
    [586,443.5,39.1],[606,443,36.9],[616,442.5,35.7],[645,442.1,32.6,.2],
    [660,441.9,31.2,.48],[665,441.5,31,.78],[669,441.5,29.6,.97],[670,441.5,27.5,1]
  ],48)
  function tallGlass(){
    const g=highball
    // A double-walled cut rim, turned underside and thick foot.
    g.skin(clear,542.5,662)
    g.skin(clear,542.5,659,-1.6)
    g.skin(clearBlue,662,670)
    g.disk(glassLip,670)
    g.disk(clearBlue,662)
    g.step(glassLip,541.5,542.5,0,-1.6)
    g.skin(clearBlue,541.5,542.5)
    g.ring(pen,542.5,.51,[.89,.93,.61,.8,.78])
    g.ring(steel,543.3,-2,.67,1.85,4.5)
    g.ring(silver,541.7,-.62,1.24,-.83,.73)
    g.ring(white,542.3,.48,.91,-.22,.51)
    g.ring(blueBlack,541.5,.34,[.23,.91,1.12,.59,.08],.42,2.75)
    g.ring(blueBlack,542.8,.44,[.13,.89,1.17,.93,.12],-2.41,.51)
    g.ring(pen,664,.7,.95,-1.44,1.62)
    g.ring(white,666,.9,1.29,-1.02,.68)
    g.ring(blueBlack,669.2,.52,[.6,.89,.57,.76,.73])
    // Liquid with a raised meniscus against the glass and three ice
    // cubes riding at different heights and angles on the free surface.
    g.skin(apricot,588,608,-1.9)
    g.skin(tea,608,662,-1.9)
    g.disk(apricot,588,-1.9,-2.4)
    g.ring(brown,589,-1.81,.8)
    g.ring(peach,588.1,-1.91,1.11,-1.86,-.15)
    iceCube(pt(431,587,287),rotate(-.33,.1,.18),23,19,18,wetIce)
    iceCube(pt(458,590,301),rotate(.19,.31,-.12),23,23,19,wetIce)
    iceCube(pt(455,584,276),rotate(.6,.54,.4),18,15,20,wetIce)
    // Cold reflected strips run the outside of the vessel, independent
    // of the interior. The sienna breaks in the drink are surface washes.
    g.wash(clearBlue,[[543,-1.54,-1.13],[567,-1.52,-1.11],[591,-1.55,-.98],[626,-1.6,-1.13],[666,-1.5,-1.07]])
    g.wash(glassLip,[[547,.89,1.07],[556,.82,1.05],[580,.76,.91],[592,.81,.89]])
    g.wash(clearBlue,[[545,1.19,1.51],[557,1.06,1.42],[591,1.1,1.44],[611,1.16,1.42],[638,1.13,1.39],[663,1.27,1.41]])
    g.wash(glassLip,[[604,.8,.94],[636,.68,1.08],[660,.7,.89],[665,.74,.84]])
    g.wash(glassLip,[[597,-1.13,-1.01],[605,-1.2,-.93],[634,-1.08,-.91],[644,-1.09,-.97],[663,-1.15,-.92]],1)
    g.wash(apricot,[[610,-.87,-.68],[630,-.79,-.49],[655,-.87,-.52],[660,-.84,-.81]],-.92)
    g.wash(tea,[[595,.72,.83],[603,.45,.78],[617,.5,.69],[650,.41,.58],[658,.46,.5]],-.92)
    for(const a of [2.13,2.46,-2.38]){
      g.wash(clearBlue,[[545,a-.08,a+.07],[578,a-.11,a+.29],[602,a-.14,a+.16],[652,a-.02,a+.11],[665,a,a+.06]])
      g.trace(white,[[a-.04,547],[a+.05,562],[a+.04,579],[a+.09,607]],1.39)
      g.trace(steel,[[a,625],[a,647],[a+.12,660]],1.42)
    }
    // The front aprons of ice turn pale where the curved wall refracts
    // their submerged edges. Short creases describe chips in the corners.
    g.wash(ice,[[589,-.82,-.35],[594,-.91,-.08],[602,-.74,-.07],[611,-.63,-.11],[614,-.46,-.04]],-.59)
    g.wash(ice,[[590,-.02,.52],[596,-.07,.63],[605,-.07,.52],[611,.09,.41],[613,.31,.37]],-.68)
    g.wash(coolIce,[[600,-.59,-.28],[604,-.47,-.23],[611,-.44,-.12],[613,-.33,-.23]],-.36)
    for(const [path,w,m] of [
      [[[400,542],[402,567],[404,587],[407,612],[412,651],[413,663]],1.26,pen],
      [[[409,607],[415,600],[418,613],[420,640],[421,661]],1.23,pen],
      [[[426,612],[436,613],[444,614],[449,610],[462,609]],1.12,brown],
      [[[441,589],[441,597],[443,604],[443,611]],1.08,blueBlack],
      [[[405,586],[419,581],[431,583],[440,590]],1.03,blueBlack],
      [[[424,585],[440,586],[455,589],[471,587],[482,592]],1.05,pen],
      [[[421,614],[423,602],[432,599],[438,602],[439,611]],1.19,brown],
      [[[466,609],[471,604],[474,612],[469,635],[467,661]],1.02,pen],
      [[[464,622],[459,645],[459,662]],1.05,brown],
      [[[406,592],[408,615],[414,652],[415,666]],2.06,silver],
      [[[411,610],[415,623],[417,651],[418,657]],1.4,white],
      [[[471,553],[474,550],[471,575],[470,585]],2.33,white],
      [[[471,548],[466,556],[460,575],[458,584]],.93,blueBlack],
      [[[478,544],[477,565],[477,582]],1.06,pen],
      [[[464,607],[464,616],[462,635],[460,658]],1.38,white],
      [[[417,664],[437,665],[453,666],[473,664]],1.09,blueBlack],
      [[[438,662],[455,663],[467,662]],.89,peach]
    ])g.stroke(path,w,m,1.17)
    // Hollow, bent red straw. It passes through the mouth of the glass
    // and into the liquid, with a narrow darker echo below the surface.
    const path=[[376,520,300],[383,518,300],[403,511,299],[409,511,298],[412,517,298],
      [417,542,298],[423,577,299],[428,604,301],[437,651,305]].map(p=>pt(...p))
    nib(path,[2.23,2.74,2.65,2.62,2.35],straw,5,18)
    nib(path.slice(0,7).map(p=>p.clone().add(V(.3,1,2.16))),.85,ink('#ff9382'),3)
    const n=path[0].clone().sub(path[1]).normalize()
    beam(path[0],path[0].clone().addScaledVector(n,.7),1.6,pen)
    const echo=arc(t=>g.chart(425+13*t,586+68*t,1.45),0,1,20)
    nib(echo,[2.5,2.42,2.32,2.25,1.19],ink('#ae4f44'),1)
    g.stroke([[426,586],[432,613],[437,636],[440,653]],1.02,pen,2.46)
    g.stroke([[423,586],[426,606],[432,638],[436,655]],.91,brown,2.44)
    nib(path.slice(0,7).map(p=>p.clone().add(V(-1.93,0,1.64))),.71,pen,4)
    nib(path.slice(0,7).map(p=>p.clone().add(V(1.93,0,1.64))),.75,brown,4)
    g.stroke([[428,607],[433,631],[435,640]],.92,ink('#e98864'),1.9)
  }

  function cocktail(){
    const g=vessel(251,[
      [588,351.5,35.2],[590,351.8,35.6],[594,352.1,34.7],
      [599,352.4,32],[614,352,18.2],[627,351.6,6.5],[630,351.4,4],
      [635,351.1,2.2],[655,351,2.1],[660,351,3],[663,351,7,.28],
      [666,351,18,.82],[668,351,21,1],[670,351,18.8,1]
    ])
    g.skin(clear,588,626)
    g.skin(glassLip,626,670)
    g.skin(clearBlue,589,592,-1.25)
    g.step(glassLip,588,589,0,-1.25)
    g.disk(clearBlue,670)
    g.ring(pen,588.4,.2,[.64,.88,.77,1,.62])
    g.ring(silver,589,-.9,1.18,-1.36,.56)
    g.ring(white,669,.3,1.42,-1.48,.52)
    g.ring(pen,667,.4,1.08,-.55,1.8)
    g.skin(juice,599,625,-1.5)
    g.wash(apricot,[[604,-.27,.27],[611,-.6,.46],[619,-.19,.81],[624,-.41,.22]],-.68)
    g.disk(green,599,-1.7)
    g.ring(ink('#516739'),599,-.72,1.3)
    g.wash(clearBlue,[[588,-1.56,-1.21],[594,-1.41,-.89],[621,-1.33,-.74],[627,-1.13,-.82]])
    g.wash(clearBlue,[[589,.47,1.48],[599,.94,1.48],[613,.5,1.52],[626,.87,1.29]])
    g.stroke([[318,594],[331,606],[350,627]],1.2,pen)
    g.stroke([[328,603],[344,604],[365,604],[379,601]],1.16,pen)
    g.stroke([[341,613],[346,611],[353,619],[361,611],[367,616]],1.2,brown)
    g.stroke([[322,598],[336,599],[364,598],[379,597]],1.5,ink('#bad281'))
    g.stroke([[346,622],[350,627],[352,649],[350,661]],1.33,white)
    g.stroke([[354,633],[352,648],[355,663],[365,667]],1.02,pen)
    // A cherry nestles inside the lip.
    oval(pt(373,595,266),7.7,7.9,7.5,cherry)
    nib([pt(371,593,272),pt(373,589,272),pt(378,585,270)],.9,pen)
    nib([pt(367,597,270),pt(367,592,271),pt(371,588,270),pt(375,587,269),pt(380,592,269),pt(379,599,268),pt(375,601,269)],.97,pen)
    oval(pt(373,592,274),1.06,1.63,1,blueBlack)
    nib([pt(369,596,273),pt(369,592,273),pt(372,590,273)],1.1,white)
    // Thin lemon wheel, pith, wedge faces and a trailing twist.
    const center=pt(322,588,247),q=rotate(-.34,.53,-.42)
    const point=(x,y,z)=>V(x,y,z).applyQuaternion(q).add(center)
    const ring=(r,a,z)=>point(r*cos(a),r*sin(a),z)
    beam(point(0,0,-3.9),point(0,0,3.9),17.6,glassLip,17.6,40)
    for(const s of [-1,1]){
      beam(point(0,0,3.85*s),point(0,0,4.4*s),16.1,pith,16.1,40)
      for(let i=0;i<7;i++){
        const a=tau*i/7
        grid(5,1,i%2===0?seed:pith,(u,v)=>ring(3+11.5*v,a+.07+.76*u,4.52*s),false)
        nib([ring(4,a,4.68*s),ring(13.6,a+.05,4.68*s)],.42,white,4)
      }
      nib(arc(a=>ring(17.82,a,3.9*s),-.75,4.83),.96,pen,1)
    }
    const twist=[point(-12,-14,0),point(-18,-7,3),point(-20,5,7),point(-19,13,9),point(-17,19,14),point(-19,22,17)]
    const second=[twist[0],point(-22,-6,3),point(-26,5,6),point(-27,8,7)]
    nib(second,[2.59,2.31,1.86,.91],peel,3,9)
    nib(second.map(p=>p.clone().add(V(-1.6,0,1.12))),.93,pen,3)
    nib(twist.map(p=>p.clone().add(V(2.12,.2,1.72))),1.02,pen,3)
    nib(twist,[1.5,2.38,2.4,2.1,1.5],peel,4,10)
    nib(twist.map(p=>p.clone().add(V(-2,0,1))),.8,brown,3)
  }

  // Inverted wine glasses share the same cooling blue reflections but
  // vary the foot, bowl, line weights and stem proportions.
  function goblet(x,z,w,h,s){
    const y=670-h
    const rows=[
      [0,.01],[.014,.37],[.031,.465],[.05,.47],[.067,.29],
      [.082,.15],[.115,.07],[s-.075,.043],[s-.026,.073],[s,.15],
      [s+.068,.34],[s+.15,.454],[s+.24,.495],[.898,.485],[.976,.446],[1,.443]
    ].map(([a,b])=>[y+h*a,x,w*b,Math.max(0,(a-.87)/.13)])
    const g=vessel(z,rows,32)
    g.skin(clearBlue,y,y+s*h)
    g.ring(white,y+h*.054,.49,.96,2.94,4.26)
    g.skin(clear,y+s*h,670)
    g.step(glassLip,670,669.3,0,-1.53)
    g.skin(clear,y+s*h,669.3,-1.53)
    g.disk(clearBlue,y+h*.013,-.2)
    g.ring(blueBlack,y+h*.034,.69,[.47,.88,.67,.85,.19],1.1,5.08)
    g.ring(steel,y+h*.019,.74,[.37,.97,.69,.67,.22],-2.06,1.34)
    g.ring(pen,y+h*.07,.47,[.32,.9,.86,.52,.12],-1.06,1.05)
    g.ring(steel,y+h*.022,.58,.98,1.04,4.32)
    g.ring(pen,y+h*.029,-.08,.83,-1.28,1.11)
    g.ring(blueBlack,y+.04*h,.38,.98,-1.85,1.48)
    g.ring(silver,y+.028*h,.54,1.29,-1.47,.84)
    g.ring(white,668,.43,1.11,-1.17,.57)
    g.ring(pen,669.5,.82,.89,-.84,1.68)
    const path=(points,width,m)=>g.trace(m,points.map(([a,v])=>[a,y+v*h]),width,1)
    path([[-1.4,.043],[-.83,.071],[-.2,.082],[.55,.063],[1.31,.04]],1.32,steel)
    path([[-1.43,.042],[-.76,.072],[-.6,.11],[-.54,s-.07],[-.88,s+.01],[-1.3,s+.11]],1.44,white)
    path([[.69,.068],[.86,.115],[.72,s-.02],[1.11,s+.054],[1.34,s+.16]],.95,blueBlack)
    g.wash(glassLip,[[s+.01,-1.04,-.4],[s+.114,-1.34,-.29],[s+.18,-1.27,-.54],
      [.885,-1.11,-.76],[.99,-1.26,-1.09]].map(([v,l,r])=>[y+v*h,l,r]),.25)
    g.wash(coolIce,[[s+.07,.34,1.03],[s+.171,.4,.93],[.912,.82,1.1],[1,.57,1.25]].map(([v,l,r])=>[y+v*h,l,r]),.56)
    path([[-1.04,s+.21],[-1.01,s+.13],[-.41,s+.059],[.06,s+.067]],2.32,silver)
    path([[-1.36,.935],[-.92,.947],[-.66,.903],[-.35,.924],[.04,.881]],1.39,steel)
    path([[.82,s+.15],[.98,.848],[.95,.945],[.83,.988]],1.48,white)
    path([[2.26,s+.093],[2.47,.756],[2.39,.943],[2.61,1]],1.38,silver)
    path([[2.86,.05],[2.67,.082],[2.58,.16],[2.69,s-.038],[2.66,s+.054]],.98,pen)
    path([[2.02,.035],[2.34,.066],[2.2,.094],[2.33,s-.031]],1.18,silver)
    path([[-.96,.049],[-.42,.082],[.28,.079],[.7,.063]],1.11,pen)
    path([[-.62,.039],[-.36,.047],[.31,.054],[.79,.042]],1.43,blueBlack)
    path([[-1.66,s+.019],[-1.74,s+.111],[-1.83,.763],[-1.75,.845],[-1.68,.989]],1.02,blueBlack)
    path([[-1.02,s+.167],[-.95,.759],[-.68,.817],[-.29,.799],[.17,.718],[.51,.693]],.93,blueBlack)
    path([[-.74,.776],[-.24,.815],[.04,.793],[.21,.769]],1.63,steel)
    path([[-.19,.694],[.09,.668],[.25,.707],[.48,.754],[.63,.809],[.56,.883]],1.14,steel)
    path([[2.04,.654],[2.18,.772],[2.82,.89],[3.22,.94]],.94,blueBlack)
    path([[2.58,.704],[2.73,.688],[2.96,.702],[3.28,.88]],1.32,steel)
    // Painted fields occupy parts of both walls, leaving irregular
    // openings through which the counter and adjacent glasses show.
    const reflection=(m,rows,d)=>g.wash(m,rows.map(([v,l,r])=>[y+h*v,l,r]),d)
    reflection(dusk,[[s+.016,-.8,.72],[s+.051,-.76,.32],[.66,-1.11,.46],[.711,-1.38,.12],
      [.796,-1.31,-.36],[.846,-1.08,-.65],[.952,-1,-.94]],.31)
    reflection(clearBlue,[[.583,-.47,.06],[.666,.28,.64],[.729,-.14,.67],[.81,-.52,.82],
      [.867,-.36,.8],[.948,-1.16,.72],[.99,-1.46,.61]],.27)
    reflection(clearBlue,[[s+.02,1.91,3.33],[s+.11,1.63,4.11],[.716,1.46,4.66],[.835,1.71,4.54],
      [.936,1.87,4.11],[.996,2.12,3.36]],-.59)
    reflection(glassLip,[[.65,2.91,3.41],[.681,2.54,3.34],[.728,2.55,3.01],[.879,2.14,2.47]],.39)
    reflection(glassLip,[[.571,-1.04,-.66],[.627,-1.28,-.32],[.681,-1.4,-.47],[.701,-1.24,-.69]],.59)
    g.ring(pen,669,.72,[.76,.81,1.12,.94,.68],1.28,4.89)
    g.ring(silver,667.6,.69,[.25,.86,.59,.85,.14],1.84,3.12)
  }
  tallGlass()
  cocktail()
  goblet(1085,73,71,138,.529)
  goblet(1044,129,40,62,.511)
  goblet(1106,145,50,69,.504)
  const rocks=vessel(78,[[630,1005,14.3],[630.7,1005,15.1],[632,1005,16.9],
    [635,1005,17.5],[645,1005.3,17],[665,1006,13.7,.79],[668,1006,13,1],[670,1006,12.1,1]])
  rocks.skin(clearBlue,630,635)
  rocks.skin(clear,635,670)
  rocks.skin(dusk,636,668,-1.23)
  rocks.step(glassLip,670,669,0,-1.24)
  rocks.disk(clearBlue,630)
  rocks.ring(pen,630,.5,[.8,.9,.84])
  rocks.ring(blueBlack,632,.57,[.58,.97,.61])
  rocks.ring(steel,634,.53,1.12,-1.9,.42)
  rocks.ring(pen,669,.52,[.8,1.04,.89])
  rocks.wash(clearBlue,[[643,.1,.78],[647,-.28,.99],[654,-.92,1.13],[664,-1.37,1.36],[669,-1.51,1.29]])
  rocks.trace(blueBlack,[[-.99,640],[-.78,646],[-.58,647],[.33,642],[.78,645]],.83)
  rocks.trace(silver,[[2.21,631],[2.26,636],[2.52,649],[2.33,658]],1.21)
  rocks.stroke([[991,634],[993,653],[996,663],[1008,667]],1.42,white)
  return highball
}
