import {Vector3} from 'three'

// A platform top is a convex walkable region. Pair approach and landing
// points along its edges, then connect the clear walks within each region.
// The open floor also needs corners for walking around the blocks.
export function makeRoutes(blocks,clearFloor){
  const floor={height:0},nodes=[]
  function surface(p){
    return blocks.find(b=>Math.abs(p.x-b.x)<b.width/2&&Math.abs(p.z-b.z)<b.depth/2)??floor
  }
  function clear(a,b,deck){
    return deck!==floor||clearFloor(a,b)
  }
  function room(p,deck){
    return !blocks.some(b=>b.height>deck.height&&Math.abs(p.x-b.x)<b.width/2+.34&&Math.abs(p.z-b.z)<b.depth/2+.34)
  }
  function add(point,deck){
    const node={point,deck,links:[]}
    nodes.push(node)
    return node
  }
  function connect(a,b,extra=0){
    const cost=a.point.distanceTo(b.point)+extra
    a.links.push({to:b,cost})
    b.links.push({to:a,cost})
  }
  for(const b of blocks){
    const {x,z,width,depth,height}=b
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const corner=new Vector3(x+sx*(width/2+.48),0,z+sz*(depth/2+.48))
      if(room(corner,floor))add(corner,floor)
    }
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const outward=new Vector3(dx,0,dz)
      const edge=new Vector3(x+dx*width/2,height,z+dz*depth/2)
      const length=dx?depth:width
      const count=Math.max(1,Math.floor(length/1.25))
      for(let i=0;i<count;i++){
        const t=length*((i+.5)/count-.5)
        const lip=edge.clone().addScaledVector(new Vector3(-dz,0,dx),t)
        const approach=lip.clone().addScaledVector(outward,.72)
        const below=surface(approach)
        const rise=height-below.height
        if(rise<=0||rise>2.75)continue
        approach.y=below.height
        const landing=lip.addScaledVector(outward,-Math.min(.8,length/2))
        if(!room(approach,below)||!room(landing,b))continue
        connect(add(approach,below),add(landing,b),rise>.45?2:0)
      }
    }
  }
  for(const [i,a] of nodes.entries()){
    for(let j=0;j<i;j++){
      const b=nodes[j]
      if(a.deck===b.deck&&clear(a.point,b.point,a.deck))connect(a,b)
    }
  }

  // Search backwards from the player. Prefer a free landing beside her,
  // even if walking a little farther around the base is required.
  function route(start,from,goal,to,avoid){
    const open=new Set()
    for(const n of nodes){
      n.cost=Infinity
      n.next=null
      if(n.deck===to&&clear(n.point,goal,to)){
        const d=n.point.distanceTo(goal)
        n.cost=d+(d<.9?3:0)
        open.add(n)
      }
    }
    let best=Infinity,first
    while(open.size){
      let n
      for(const item of open)if(!n||item.cost<n.cost)n=item
      if(n.cost>=best)break
      open.delete(n)
      if(n.deck===from&&clear(start,n.point,from)){
        const d=start.distanceTo(n.point)+n.cost
        if(d<best){first=n;best=d}
      }
      for(const {to:other,cost} of n.links){
        const d=n.cost+cost+(other===avoid?6:0)
        if(d>=other.cost)continue
        other.cost=d
        other.next=n
        open.add(other)
      }
    }
    const path=[]
    for(let n=first;n;n=n.next)path.push(n)
    return path
  }
  return {surface,clear,room,route}
}
