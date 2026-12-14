// Join only the selected charts within a material. Equal rest positions
// then share a vertex, a skin weight and a normal, including after a refit.
// Unrelated panels such as nails or embroidery remain separate paintings.
export function stitch(batch,panels){
  const counts=[],ids=new Map(),n=batch.pts.length/3
  const remap=new Uint32Array(n),fields={pts:3,uv:2,ids:4,weights:4,undertone:1}
  const selected=[],other=[]
  let begin=0
  for(const [index,count] of batch.counts.entries()){
    const part={begin,count}
    if(panels.has(index))selected.push(part)
    else other.push(part)
    begin+=count
  }
  // Compare the positions at the precision of the GPU buffer. Reaching a
  // common landmark from two sets of curve parameters may differ by a ULP.
  const coordinate=x=>Math.round(Math.fround(x)*1e5)
  const order=[]
  for(const {begin,count} of selected){
    for(let i=begin;i<begin+count;i++){
      const x=coordinate(batch.pts[i*3])
      const y=coordinate(batch.pts[i*3+1])
      const z=coordinate(batch.pts[i*3+2])
      const key=x+','+y+','+z
      if(!ids.has(key)){ids.set(key,order.length);order.push(i)}
      remap[i]=ids.get(key)
    }
  }
  counts.push(order.length)
  for(const {begin,count} of other){
    counts.push(count)
    for(let i=begin;i<begin+count;i++){
      remap[i]=order.length
      order.push(i)
    }
  }
  // A rounded fingertip closes at a pole. Its last row contributes a
  // single triangle per segment after all cap vertices have met.
  const faces=[]
  for(let i=0;i<batch.index.length;i+=3){
    const a=remap[batch.index[i]],b=remap[batch.index[i+1]],c=remap[batch.index[i+2]]
    if(a!==b&&b!==c&&c!==a)faces.push(a,b,c)
  }
  batch.index=faces
  batch.counts=counts
  for(const [key,width] of Object.entries(fields)){
    const src=batch[key]
    if(!src)continue
    const dst=new Array(order.length*width)
    for(let i=0;i<order.length;i++){
      const index=order[i]*width
      for(let j=0;j<width;j++)dst[i*width+j]=src[index+j]
    }
    batch[key]=dst
  }
  return remap
}
