import * as T from 'three'
import { RAD, clamp, axis } from './physics.js'

export const sites=[
  ['Озеро Рассвета',0,8,4,6.7],
  ['Станция «Маяк»',8.7,-10.9,25,-1],
  ['Базальтовая арка',-24,-14,-62,5],
  ['Западный пост',-59,-49,-48,-6],
  ['Красная роща',38,-40,16,6],
  ['Восточный отвес',59,49,-5,-23],
  ['Южные заводи',22,75,175,-5],
  ['Каменные иглы',-74,26,-115,7],
  ['Фонарный лес',-44,49,0,1],
  ['Лунная поляна',52,-78,0,-9],
  ['Приливный сад',-14.6,-17.6,-3,2],
  ['Перрон «Долина»',-1.6,-37,66,3],
  ['Гейзерное поле',-25.6,11.6,-56,6],
]
const up=new T.Vector3(0,1,0),q=new T.Quaternion(),rot=new T.Euler()
export function createWalker(scene,camera,terrain,water,colliders,notice,sound,deck=null){
  const keys=new Set()
  const player={pos:new T.Vector3(),vel:new T.Vector3(),yaw:0,pitch:0,grounded:true,stick:{x:0,y:0},
    keys,moving:false,wet:false,lean:0,jump:false,immersion:0,steps:0}
  const probes=[],ground=terrain.height
  const under=(x,z,y)=>Math.max(ground(x,z),deck?deck(x,z,y):-Infinity)
  let step=0, land=0, boundary=false,eye=1.67
  function dismount(){
    player.ride=null
    player.onLeave?.()
    player.onLeave=null
    eye=1.67;land=0
    player.grounded=true;player.flight=null;player.jump=false
    player.vel.set(0,0,0)
  }
  function teleport(i) {
    const [,x,z,yaw,pitch]=sites[i]
    landAt(x,under(x,z,ground(x,z)+.6),z)
    player.yaw=(yaw+(!i&&camera.aspect<.9?5:0))*RAD
    player.pitch=pitch*RAD
  }
  function landAt(x,y,z){
    if(player.ride)dismount()
    player.pos.set(x,y,z)
    player.vel.set(0,0,0)
    player.grounded=true
    player.jump=false
    player.flight=null
    eye=1.67
    land=0
  }
  function canLand(x,y,z){
    if(player.ride||Math.hypot(x,z)>429.65||water.levelAt(x,z)>y+.18)return false
    for(const c of colliders){
      if((c.top===undefined||c.top>y)&&Math.hypot(c.x-x,c.z-z)<c.r+.32)return false
    }
    return Math.max(Math.abs(under(x-.3,z,y)-y),Math.abs(under(x+.3,z,y)-y),
      Math.abs(under(x,z-.3,y)-y),Math.abs(under(x,z+.3,y)-y))<.26
  }
  teleport(0)
  function look(dx,dy) {
    player.pitch=clamp(player.pitch-dy,-1.47,1.47)
    player.yaw+=dx
  }
  const active=(...k)=>+k.some(c=>keys.has(c))
  function intent(){
    return {x:active('KeyD')-active('KeyA')+player.stick.x,z:active('KeyW')-active('KeyS')-player.stick.y}
  }
  // Platforms and bridges are flat surfaces above the terrain.
  function aim(direction,lean=player.lean){
    const gaze=direction.clone().normalize().applyAxisAngle(axis,-lean)
    player.yaw=Math.atan2(gaze.x,-gaze.z)
    player.pitch=clamp(Math.asin(clamp(gaze.y,-1,1)),-1.47,1.47)
  }
  function toss(){
    if(probes.length===10){const b=probes.shift();scene.remove(b.mesh)}
    const mesh=new T.Group()
    const ball=new T.Mesh(ballGeo,ballMat)
    ball.castShadow=true
    mesh.add(ball)
    for(let i=0;i<2;i++){
      const band=new T.Mesh(bandGeo,bandMat)
      band.rotation.x=i*Math.PI/2
      mesh.add(band)
    }
    const velocity=camera.getWorldDirection(new T.Vector3())
    mesh.position.copy(camera.position).addScaledVector(velocity,.65)
    mesh.position.y-=.15
    velocity.multiplyScalar(10).add(player.vel).addScaledVector(up,2.8)
    scene.add(mesh)
    probes.push({mesh,velocity,wet:false})
    sound('throw')
  }
  const ballGeo=new T.IcosahedronGeometry(.126,2),ballMat=new T.MeshStandardMaterial({color:0xfb6312})
  const bandGeo=new T.TorusGeometry(.123,.009,5,22),bandMat=new T.MeshBasicMaterial({color:0xfff8a7})
  const n=new T.Vector3(),dv=new T.Vector3()
  function collide(pos,vel,radius,restitution,base,previous) {
    let top=-Infinity
    for(const c of colliders) {
      const dx=pos.x-c.x, dz=pos.z-c.z
      const r=c.r+radius
      if(Math.abs(dx)>r||Math.abs(dz)>r)continue
      const len=Math.hypot(dx,dz)
      if(len>=r)continue
      if(c.top!==undefined && previous>=c.top-.001){
        if(len<c.r+.3*radius)top=Math.max(top,c.top)
        if(base>=c.top||len<c.r+.3*radius)continue
      }
      if(len===0)continue
      n.set(dx/len,0,dz/len)
      pos.addScaledVector(n,r-len)
      vel.addScaledVector(n,-(1+restitution)*Math.min(vel.dot(n),0))
    }
    return top
  }
  function probeStep(b,s,dt) {
    const {mesh,velocity:u}=b, p=mesh.position
    const before=p.y-.126
    u.addScaledVector(s.accel,dt)
    u.addScaledVector(dv.crossVectors(axis,u),2*s.spinRate*dt)
    p.addScaledVector(u,dt)
    const top=collide(p,u,.126,.44,p.y-.126,before)
    const solid=deck?deck(p.x,p.z,before-.3):-Infinity,bed=Math.max(ground(p.x,p.z),solid),h=Math.max(top,bed)+.126,level=water.levelAt(p.x,p.z),wet=level>p.y
    if(wet&&!b.wet)water.splash(p.x,p.z,s.time,9)
    b.wet=wet
    if(wet){
      u.multiplyScalar(Math.exp(-3.1*dt))
      u.addScaledVector(s.accel,-clamp((level-p.y)*16,0,2)*dt)
    }
    if(p.y<h){
      p.y=h
      if(top>=bed||solid>=bed)n.copy(up)
      else n.set(ground(p.x-.06,p.z)-ground(p.x+.06,p.z),.12,
        ground(p.x,p.z-.06)-ground(p.x,p.z+.06)).normalize()
      const vn=u.dot(n)
      if(vn<0)u.addScaledVector(n,-(vn<-.38?1.54:1)*vn)
      const speed=u.length()
      u.multiplyScalar(Math.max(0,1-dt*(.47+.038*s.weight/Math.max(.001,speed))))
    }
    mesh.rotation.z-=u.x*dt*6
    mesh.rotation.x+=u.z*dt*6
  }
  function move(s,dt){
    const {pos,vel,yaw}=player,{stick}=player
    look((active('ArrowRight')-active('ArrowLeft'))*dt*1.55,(active('ArrowDown')-active('ArrowUp'))*dt)
    const {x,z}=intent()
    const len=Math.max(1,Math.hypot(x,z))
    const level=water.levelAt(pos.x,pos.z),depth=level-pos.y
    const wet=depth>.045
    if(wet&&!player.wet){water.splash(pos.x,pos.z,s.time,10);sound('splash')}
    player.wet=wet
    const run=active('ShiftLeft','ShiftRight')||Math.hypot(stick.x,stick.y)>.84
    // Approximate inverted-pendulum gait: cadence scales as sqrt(g / leg length).
    const gait=clamp(Math.sqrt(s.weight/4.2),.67,1.32)
    const speed=wet?2.4:(run?7.2:3.55)*gait
    const limit=speed/len
    const vx=(Math.sin(yaw)*z+Math.cos(yaw)*x)*limit
    const vz=(Math.sin(yaw)*x-Math.cos(yaw)*z)*limit
    player.moving=Math.hypot(vx,vz)>.12
    if(player.jump && player.grounded){
      vel.y=wet?2.7:4.15
      player.grounded=false
      player.flight={y:pos.y,peak:0,elapsed:0}
      sound('jump')
    }
    player.jump=false
    // Boots supply static friction on land. In flight inertia, tide and Coriolis
    // act on the body, with only a small amount of directional control.
    const before=pos.y
    if(player.grounded){
      vel.x=T.MathUtils.damp(vel.x,vx,13,dt)
      vel.z=T.MathUtils.damp(vel.z,vz,13,dt)
    } else {
      // Position uses midpoint velocity for constant gravity during the substep.
      pos.addScaledVector(s.accel,-.5*dt*dt)
      vel.addScaledVector(s.accel,dt)
      vel.addScaledVector(dv.crossVectors(axis,vel),2*s.spinRate*dt)
      if(player.moving){
        vel.x=T.MathUtils.damp(vel.x,vx,.55,dt)
        vel.z=T.MathUtils.damp(vel.z,vz,.55,dt)
      }
    }
    pos.addScaledVector(vel,dt)
    if(s.islandY&&before>s.islandY-.8){
      const dx=pos.x+50,dz=pos.z+117,d=Math.hypot(dx,dz)
      if(d>4.28&&d<6){
        pos.x=-50+dx*4.28/d;pos.z=-117+dz*4.28/d
        const outward=Math.max(0,dx*vel.x+dz*vel.z)/(d*d)
        vel.x-=dx*outward;vel.z-=dz*outward
      }
    }
    const top=collide(pos,vel,.31,0,pos.y,before)
    if(player.flight) {
      player.flight.peak=Math.max(player.flight.peak,pos.y-player.flight.y)
      player.flight.elapsed+=dt
    }
    let radius=Math.hypot(pos.x,pos.z)
    if(radius>430){
      pos.x*=430/radius;pos.z*=430/radius
      if(!boundary)notice('Граница долины · M — карта')
      boundary=true
    }else if(radius<425)boundary=false
    const floor=Math.max(top,under(pos.x,pos.z,Math.max(pos.y,before)),water.levelAt(pos.x,pos.z)-1.09)
    if(player.grounded && pos.y-floor>.20) player.grounded=false
    if(pos.y<=floor || player.grounded){
      if(!player.grounded && vel.y<-.65) {
        land=Math.min(.23,-vel.y*.034)
        sound(wet?'splash':'step')
      }
      if(player.flight){
        const format=num=>num.toFixed(2).replace('.',',')
        notice('Прыжок ↑ '+format(player.flight.peak)+' м · '+format(player.flight.elapsed)+' с')
        player.flight=null
      }
      // Absorb a step in the knees instead of lifting the eyes at once.
      if(player.grounded&&floor-pos.y>.16)eye-=floor-pos.y
      pos.y=floor
      vel.y=0
      player.grounded=true
    }
    if(player.grounded&&player.moving){
      step+=dt*gait*(run?3.05:1.86)
      if(Math.floor(step)>player.steps){
        sound(wet?'splash':'step')
        if(wet)water.splash(pos.x,pos.z,s.time)
        player.steps=Math.floor(step)
      }
    }
    land*=Math.exp(-10*dt)
    player.immersion=clamp(depth,0,1)
    for(const b of probes)probeStep(b,s,dt)
  }
  function update(s,dt){
    const count=Math.max(1,Math.ceil(dt*100))
    if(player.ride){
      look((active('ArrowRight')-active('ArrowLeft'))*dt*1.55,(active('ArrowDown')-active('ArrowUp'))*dt)
      player.ride(dt)
      player.moving=player.wet=player.jump=false
      player.immersion=0
      for(let i=0;i<count;i++)for(const b of probes)probeStep(b,s,dt/count)
    }else for(let i=0;i<count;i++)move(s,dt/count)
    const lean=s.angle*s.tilt
    player.lean=dt===0?lean:T.MathUtils.damp(player.lean,lean,4,dt)
    const bob=player.grounded&&player.moving?Math.sin(step*2*Math.PI)*.034:0
    eye=T.MathUtils.damp(eye,1.67+bob-land,23,dt)
    camera.position.copy(player.pos)
    camera.position.y+=eye
    orient()
  }
  function orient(){
    q.setFromAxisAngle(axis,player.lean)
    camera.quaternion.setFromEuler(rot.set(player.pitch,-player.yaw,0,'YXZ')).premultiply(q)
    camera.updateMatrixWorld()
  }
  return Object.assign(player,{look,aim,orient,update,teleport,toss,probes,intent,dismount,under,canLand,landAt})
}
