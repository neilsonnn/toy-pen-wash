import {MathUtils} from 'three'
import {point as V} from './humanoid.js'

const {PI,sin,cos,sqrt}=Math
const {lerp,smoothstep}=MathUtils
const tau=2*PI

// Open an oval in the underside of the jaw. Its 128 spokes have the
// same azimuths as the neck. Solve for each point on the actual head
// section before applying the character's jaw and cheek measurements.
function mandible(section,n,front,back){
  const fore=section(front)[2],rear=section(back)[2]
  const mid=(fore+rear)*.5,depth=(fore-rear)*.5
  const radius=4.18
  return Array.from({length:n+1},(_,i)=>{
    if(i===0||i===n)return [i?back:front,PI/2]
    const a=i*PI/n,x=radius*sin(a),z=mid+depth*cos(a)
    let lo=front,hi=back
    for(let j=0;j<32;j++){
      const y=(lo+hi)*.5
      const [w,,b,,side]=section(y)
      if(x>w||side-(side-b)*sqrt(1-(x/w)**2)>z)lo=y
      else hi=y
    }
    const y=(lo+hi)*.5
    return [y,Math.acos(x/section(y)[0])]
  })
}

// The frontal rows stay dense along the lips. Each posterior half
// fans out towards the circular aperture, meeting the other half down
// the centre of the chin and occiput. The panel stitch welds the poles,
// the coronal seams and every vertex of the throat into a single skin.
export function cranium({rows,section,shape,depth,tone,origin},join,head,segments){
  const front=-8.4,back=-4.19
  const first=rows.indexOf(front),n=segments/2
  if(rows.indexOf(back)-first!==n)throw Error('Jaw and throat need matching rows')
  const cut=mandible(section,n,front,back)
  const arcs=rows.map(section)
  const count=rows.length-1
  const paint=p=>tone(p.x,p.y-origin.y,p.z)
  const place=(x,y,z)=>shape(V(x,y,z)).add(origin)
  join(head,176,count,(u,v)=>{
    const i=Math.round(count*v)
    const x=arcs[i][0]*sin(PI*(u-.5))
    const z=arcs[i][0]===0?arcs[i][4]:depth(x,rows[i],arcs[i])
    return place(x,rows[i],z)
  },false,paint)
  // Fan the last rows up over the nape. The tangents at the rear of
  // the aperture are almost horizontal, so a horizontal grid here would
  // give adjacent triangles opposite normals as they meet the rim.
  const cols=26,rim=[]
  for(const s of [-1,1])join(head,cols,count,(u,v)=>{
    const i=Math.round(count*v),k=i-first
    const t=s>0?u:1-u
    const [h,r]=k>=0&&k<=n?cut[k]:[rows[i],PI/2]
    const lift=smoothstep(k,32,n)*(1-smoothstep(h,back,-1.6))
    const y=lerp(rows[i],h,smoothstep(t,0,.77))+.54*lift*sin(PI*t)
    const a=t*r
    const [w,,rear,,side]=section(y)
    const p=place(s*w*cos(a),y,side-(side-rear)*sin(a))
    if(t===1&&k>=0&&k<=n)rim[(segments+s*k)%segments]=p
    return p
  },false,paint)
  return rim
}

// Run one curve from the root of the throat to each point on the jaw.
// Shape and skinning use separate parameters so the circumference at
// the collar stays put when the head turns to look over the shoulder.
export function throat({join,body,axial,tint,base,rim}){
  const n=rim.length
  const paths=rim.map((end,i)=>{
    const a=tau*i/n
    const start=body(a,base)
    const h=end.y-base
    const rise=body(a,base+.02).sub(body(a,base-.02)).multiplyScalar(Math.min(3.41,h)/.04)
    const out=V(sin(a)*1.98,h*(.34-.27*cos(a)),cos(a)*1.68)
    return t=>{
      const b=1-t
      const p=start.clone().lerp(end,t*t*(3-2*t))
        .addScaledVector(rise,t*b*b).addScaledVector(out,-b*t*t)
      p.follow=smoothstep(t,0,.96)
      return p
    }
  })
  const head=axial({y:153})[0][0]
  const blend=p=>{
    const [ids,w]=axial({y:Math.min(p.y,145.2)})
    w[0]*=1-p.follow
    w[1]*=1-p.follow
    ids[2]=head
    w[2]=p.follow
    return [ids,w]
  }
  join(blend,n,36,(u,v)=>paths[Math.round(u*n)](v),true,
    (p,u,t)=>lerp(tint(p,u*tau),.35,smoothstep(t,.8,1)))
  // Place the pen between the same two meridians as the skin, keeping
  // the fractional height for its joint weights through the head turn.
  function surface(angle,t,offset){
    const k=(angle/tau-Math.floor(angle/tau))*n
    const i=Math.floor(k)
    const p=paths[i](t).lerp(paths[(i+1)%n](t),k-i)
    p.x+=sin(angle)*offset
    p.z+=cos(angle)*offset
    return p
  }
  return {blend,surface}
}
