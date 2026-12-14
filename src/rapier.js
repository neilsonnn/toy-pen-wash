// Both the Cornell room and Walk together can stay live between scene switches.
let ready
export function loadRapier(){
  return ready??=import('@dimforge/rapier3d-compat').then(async R=>{
    await R.init()
    return R
  })
}
