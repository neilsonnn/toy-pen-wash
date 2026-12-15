// World-space bounds, in xyz order for both corners.
const empty=()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
function include(box,b){
  for(let k=0;k<3;k++){
    box[k]=Math.min(box[k],b[k])
    box[k+3]=Math.max(box[k+3],b[k+3])
  }
}
function area(b){
  const x=b[3]-b[0],y=b[4]-b[1],z=b[5]-b[2]
  return x*y+y*z+z*x
}

// Keep the three shading normals in a single cache line with the
// intersection data. Octahedral encoding also preserves back faces.
function oct(n,i){
  const x=n[i],y=n[i+1],z=n[i+2]
  const length=Math.abs(x)+Math.abs(y)+Math.abs(z)
  const u=z>=0?x:(length-Math.abs(y))*(x<0?-1:1)
  const v=z>=0?y:(length-Math.abs(x))*(y<0?-1:1)
  return (Math.round(32767*u/length)&65535)|(Math.round(32767*v/length)<<16)
}

export function buildBVH(assemblies,materialIds){
  const faces=[]
  const ends=[]
  for(const models of assemblies){
    for(const {positions:p,normals:n,indices,material} of models){
      const id=materialIds[material]
      if(!id)throw Error('Unknown ray material '+material)
      for(let i=0;i<indices.length;i+=3){
        const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
        const box=empty()
        for(let k=0;k<3;k++){
          box[k]=Math.min(p[a+k],p[b+k],p[c+k])
          box[k+3]=Math.max(p[a+k],p[b+k],p[c+k])
        }
        faces.push({p,n,a,b,c,id,box})
      }
    }
    if(faces.length===(ends.at(-1)??0))throw Error('Empty optical assembly')
    ends.push(faces.length)
  }
  if(!faces.length)throw Error('No triangles to trace')
  let links=new Uint32Array((2*faces.length-1)*8)
  let count=0

  // Binned surface area heuristic. Glass walls are thin and nested,
  // so a median split on triangle count can give very overlapping boxes.
  const bins=12
  const buckets=Array.from({length:bins},empty)
  const sizes=new Uint32Array(bins),costs=new Float64Array(bins)
  function split(start,end,box){
    let axis=-1,cut=0,best=(end-start-1)*area(box)
    for(let k=0;k<3;k++){
      const span=box[k+3]-box[k]
      if(!span)continue
      sizes.fill(0)
      const scale=bins/span
      for(let i=start;i<end;i++){
        const b=faces[i].box
        const index=Math.min(bins-1,Math.floor(((b[k]+b[k+3])*.5-box[k])*scale))
        if(sizes[index]++===0)for(let j=0;j<6;j++)buckets[index][j]=b[j]
        else include(buckets[index],b)
      }
      const left=empty(),right=empty()
      let total=0
      for(let j=0;j<bins-1;j++){
        total+=sizes[j]
        if(sizes[j])include(left,buckets[j])
        costs[j]=total?total*area(left):Infinity
      }
      total=0
      for(let j=bins-1;j>0;j--){
        if(!sizes[j])continue
        include(right,buckets[j])
        total+=sizes[j]
        const cost=costs[j-1]+total*area(right)
        if(cost<best){
          best=cost
          axis=k
          cut=box[k]+j/scale
        }
      }
    }
    if(axis<0)return start
    let mid=start
    for(let i=start;i<end;i++){
      const f=faces[i]
      if((f.box[axis]+f.box[axis+3])*.5<cut){
        faces[i]=faces[mid]
        faces[mid++]=f
      }
    }
    return mid
  }

  // Depth-first layout. An interior node points just beyond its subtree,
  // a leaf points at a contiguous run of triangles.
  function write(start,end){
    const at=count++*8,box=empty()
    for(let i=start;i<end;i++)include(box,faces[i].box)
    const mid=end-start>2?split(start,end,box):start
    if(mid>start&&mid<end){
      write(start,mid)
      write(mid,end)
      links[at+3]=count
    }else{
      links[at+3]=start
      links[at+7]=end-start
    }
  }
  // Primary rays may have a different origin for each held drawing.
  // Secondary rays can still visit all trees in one continuous walk.
  let first=0
  const treeEnds=ends.map(end=>{
    write(first,end)
    first=end
    return count
  })

  links=links.slice(0,count*8)
  const nodes=new Float32Array(links.buffer)
  const triangles=new Float32Array(faces.length*16)
  const bits=new Uint32Array(triangles.buffer)
  const ranges=treeEnds.map((nodeEnd,i)=>({
    nodeStart:treeEnds[i-1]??0,nodeEnd,triangleStart:ends[i-1]??0,triangleEnd:ends[i]
  }))
  // Only the initial split needs per-face boxes. Keep the vertex indices
  // and original array references in their sorted order for later poses.
  for(const face of faces)face.box=null
  function pack(i){
    const {p,n,a,b,c,id}=faces[i],at=i*16
    for(let k=0;k<3;k++){
      triangles[at+k]=p[a+k]
      triangles[at+4+k]=p[b+k]-p[a+k]
      triangles[at+8+k]=p[c+k]-p[a+k]
    }
    for(let k=0;k<3;k++){
      const j=(k+1)%3,l=(k+2)%3
      triangles[at+12+k]=triangles[at+4+j]*triangles[at+8+l]-triangles[at+4+l]*triangles[at+8+j]
    }
    bits[at+3]=id
    bits[at+7]=oct(n,a)
    bits[at+11]=oct(n,b)
    bits[at+15]=oct(n,c)
  }
  // Leaves own disjoint runs of facets. Visit them in reverse tree order
  // so both children are up to date when their parent merges the bounds.
  function refit(index){
    const range=ranges[index]
    for(let i=range.nodeEnd-1;i>=range.nodeStart;i--){
      const at=i*8,first=links[at+3],size=links[at+7]
      if(size){
        for(let j=first;j<first+size;j++)pack(j)
        for(let k=0;k<3;k++){
          let lo=Infinity,hi=-Infinity
          for(let j=first;j<first+size;j++){
            const {p,a,b,c}=faces[j]
            lo=Math.min(lo,p[a+k],p[b+k],p[c+k])
            hi=Math.max(hi,p[a+k],p[b+k],p[c+k])
          }
          nodes[at+k]=lo-.001
          nodes[at+4+k]=hi+.001
        }
      }else{
        const left=at+8
        const right=links[left+7]?left+8:links[left+3]*8
        for(let k=0;k<3;k++){
          nodes[at+k]=Math.min(nodes[left+k],nodes[right+k])
          nodes[at+4+k]=Math.max(nodes[left+4+k],nodes[right+4+k])
        }
      }
    }
    return range
  }
  for(let i=0;i<ranges.length;i++)refit(i)
  return {nodes,triangles,treeEnds,refit}
}
