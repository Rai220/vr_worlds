import * as T from 'three'
import {advance,TAU} from './physics.js'

// A separate, reversible astronomical clock lets the observer see an entire
// rotation during one flight without losing a carefully chosen phase.
export function createFlightView(sim){
  const {camera,terrain}=sim
  const target=new T.Vector3(),pos=new T.Vector3(),look=new T.Vector3()
  const ray=sim.wildlife.subjects.find(o=>o.id==='manta')
  let saved=null,time=0
  const duration=78
  function toggle(active=!saved){
    if(Boolean(saved)===active)return
    if(active){
      time=0
      saved={clock:{...sim.clock},zoom:camera.zoom}
    }else{
      Object.assign(sim.clock,saved.clock)
      camera.zoom=saved.zoom
      camera.updateProjectionMatrix()
      saved=null
    }
    globalThis.document?.body.classList.toggle('airborne',active)
  }
  function tick(dt){
    time+=dt
    if(time>duration){toggle(false);return}
    advance(sim.clock,sim.o,dt*TAU/(duration*Math.max(.0001,sim.o.w)))
  }
  function frame(dt){
    target.copy(ray.position)
    // A continuous orbit around the animal with a gradual climb above its back.
    const a=-.22+time*.102, elevation=3.6-8.45*Math.cos((time-3.2)*.159)
    const radius=19+4.2*Math.cos(.207*time)+5.7*Math.max(0,1-camera.aspect)
    pos.set(target.x+radius*Math.sin(a),target.y+elevation,target.z+radius*Math.cos(a))
    let minY=19
    for(let i=0;i<=4;i++){
      const x=pos.x+(target.x-pos.x)*i/6,z=pos.z+(target.z-pos.z)*i/6
      minY=Math.max(minY,terrain.height(x,z)+13)
    }
    for(const c of sim.colliders||[]){
      if(c.top&&Math.abs(pos.x-c.x)<c.r+3&&Math.abs(pos.z-c.z)<c.r+3)minY=Math.max(minY,c.top+2)
    }
    pos.y=Math.max(pos.y,minY)
    if(time<=dt)look.copy(target)
    look.lerp(target,1-Math.exp(-dt*6))
    camera.position.copy(pos)
    camera.lookAt(look)
    camera.zoom=Math.min(1.45,Math.max(.67,camera.aspect*1.19))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  return {toggle,tick,frame,get active(){return !!saved}}
}
