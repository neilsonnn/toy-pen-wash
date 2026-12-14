export const parts={
  REI_IRIS:1,
  MINA_IRIS:2,
  REI_TURN:3,
  REI_FRINGE:4,
  REI_TEMPLE:5,
  MINA_FRINGE:6,
  MINA_LID:7,
  REI_BROW:8,
  REI_LID:9,
  REI_ORBIT:10,
  MINA_ORBIT:11,
  REI_CROWN:12,
  MINA_CROWN:13,
  REI_TAIL:14,
  MINA_TAIL:15
}
export const portraitConstants=Object.entries(parts).map(([k,id])=>
  `const ${k}=${id}.;`).join('\n')

// One view packet per drawing group. All its fills, pen marks and little
// specular flecks must move together. Nothing here edits a joint or a vertex.
// The two vec4s are read by portrait.wgsl after the ordinary blink morph.
export function portraitView(head,id){
  if(id!=='dress'&&id!=='bar')return
  const turns=[]
  function add(group,key,fit,update){
    const data=new Float32Array(8)
    data[3]=key
    data[7]=1
    if(fit)data.set(fit,4)
    group.traverse(o=>{if(o.isMesh)o.userData.portrait=data})
    turns.push({data,update})
  }
  const lid=id==='bar'?head.getObjectByName('Lid1').children.find(o=>o.morphTargetInfluences?.length):null
  for(const side of [-1,1]){
    if(id==='bar'){
      const iris=head.getObjectByName('Iris'+side)
      add(head.getObjectByName('Lid'+side),parts.MINA_LID)
      add(head.getObjectByName('Rim'+side),parts.MINA_LID)
      add(iris,parts.MINA_IRIS,[side],data=>{
        data[5]=iris.matrix.elements[12]
        data[6]=iris.matrix.elements[13]
      })
    }else{
      const lid=head.getObjectByName('Lid '+side)
      const {size,dx}=lid.userData.orbit
      add(head.getObjectByName('Brow '+side),parts.REI_BROW,[side,size,dx])
      add(lid,parts.REI_LID,[side,size,dx])
      add(head.getObjectByName('Eye rim '+side),parts.REI_ORBIT,[0,size,dx])
      const eye=head.getObjectByName('Gaze '+side)
      add(eye,parts.REI_IRIS,[side],data=>{
        data[5]=eye.rotation.y
        data[6]=eye.rotation.x
      })
    }
  }
  if(id==='dress'){
    let figure=head
    while(figure.isBone)figure=figure.parent
    const skin=figure.children.find(o=>o.geometry?.userData.headCount)
    const pivot=skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(head)]
    const {size,dx}=head.getObjectByName('Lid 1').userData.orbit
    add(skin,parts.REI_ORBIT,[-pivot.elements[13],size,dx])
    for(const mesh of head.children){
      if(mesh.userData.inkWindow?.orbit)add(mesh,parts.REI_ORBIT,[0,size,dx])
      if(mesh.material?.userData.region==='hair')add(mesh,parts.REI_CROWN)
    }
    for(const mesh of head.getObjectByName('tail').children){
      if(mesh.material?.userData.region==='hair')add(mesh,parts.REI_TAIL)
    }
    const loose=head.getObjectByName('Fringe · underturn')
    add(loose,parts.REI_TURN,null,data=>{
      data[4]=loose.position.x
      data[5]=loose.position.y
      data[6]=loose.scale.y
    })
    add(head.getObjectByName('Fringe · brow'),parts.REI_FRINGE)
    add(head.getObjectByName('Fringe · temple'),parts.REI_TEMPLE)
  }else{
    for(const mesh of head.children){
      if(mesh.material?.userData.sclera||mesh.userData.orbit)add(mesh,parts.MINA_LID)
    }
    // Mina's locks and their outlines are in the skinned bind space.
    let actor=head
    while(actor.isBone)actor=actor.parent
    for(const mesh of actor.children){
      const origin=mesh.material?.userData.fringeOrigin
      if(mesh.userData.orbit)add(mesh,parts.MINA_ORBIT,head.userData.headOrigin)
      else if(origin)add(mesh,parts.MINA_FRINGE,origin)
      else if(mesh.material?.userData.tied)add(mesh,parts.MINA_TAIL)
      else if(mesh.material?.userData.region==='hair')add(mesh,parts.MINA_CROWN,head.userData.headOrigin)
    }
  }
  return direction=>{
    for(const {data,update} of turns){
      direction.toArray(data)
      update?.(data)
      // The closed drawing needs only the outer lash. Settle the
      // opening back into the orbital rim as the two folds meet.
      if(data[3]===parts.MINA_IRIS||data[3]===parts.MINA_LID||data[3]===parts.MINA_ORBIT){
        data[7]=1-.83*lid.morphTargetInfluences[0]**2
      }
    }
  }
}
