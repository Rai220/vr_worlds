// Damped springs and pendulums that lag behind the direction of local gravity.
// Astronomical time runs fast and jumps when the visitor changes the phase, so
// anything soft or suspended overshoots and rings before it settles.
import {Vector3} from 'three'

export function spring(frequency,damping){
  const value=new Vector3(),rate=new Vector3(),pull=new Vector3()
  let started=false
  return {value,rate,step(target,dt,scale=1){
    if(!started){value.copy(target);started=true;return value}
    const n=Math.max(1,Math.ceil(dt*60)),h=dt/n,w=frequency*scale
    for(let i=0;i<n;i++){
      pull.subVectors(target,value).multiplyScalar(w*w).addScaledVector(rate,-2*damping*w)
      rate.addScaledVector(pull,h)
      value.addScaledVector(rate,h)
    }
    return value
  }}
}

// A simple pendulum confined to a plane. Angle from the radial vertical towards
// the lateral axis; both components of gravity are positive accelerations.
export function pendulumStep(p,vertical,lateral,dt){
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n
  for(let i=0;i<n;i++){
    const a=(lateral*Math.cos(p.angle)-vertical*Math.sin(p.angle))/p.length-(p.damping??0)*p.rate
    p.rate+=a*h
    p.angle+=p.rate*h
  }
  return p
}

export function createSway(){
  // Stems are elastic; hanging fruit is a pendulum about 0.9 m long.
  const stems=spring(2.3,.17),threads=spring(1,.045)
  return function sway(s,dt){
    s.sway=stems.step(s.down,dt)
    s.hang=threads.step(s.down,dt,Math.sqrt(s.weight/.9))
  }
}
