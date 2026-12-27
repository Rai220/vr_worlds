// The Tide Garden: three instruments that read the giant's pull by themselves.
// Local −Z is the orbital plane, the direction in which the vertical swings.
import * as T from 'three'
import {builder,group,palette as c} from './settlement.js'
import {pendulumStep} from './sway.js'
import {board} from './signs.js'
import {horizon,clamp,RAD} from './physics.js'

export const park={x:-15,z:-28.5,r:9.6,y:2.75}
const {lerp,smoothstep}=T.MathUtils,V=T.Vector3

// Lengths are chosen so that in sixty seconds at 4 m/s² neighbours complete
// 12, 13, 14 … swings and meet again in a straight line.
export function waveLengths(n=13){
  return Array.from({length:n},(_,i)=>4*(60/(2*Math.PI*(12+i)))**2)
}
export const troughRadius=36,troughHalf=8.1
// Solid sphere rolling in a circular trough: 5/7 of the tangential gravity.
export function rollStep(ball,vertical,lateral,dt){
  const n=Math.max(1,Math.ceil(dt*60)),h=dt/n
  for(let i=0;i<n;i++){
    const a=ball.s/troughRadius
    ball.v+=(5/7*(lateral*Math.cos(a)-vertical*Math.sin(a))-.16*ball.v)*h
    ball.s+=ball.v*h
    if(Math.abs(ball.s)>troughHalf-.5){
      ball.s=Math.sign(ball.s)*(troughHalf-.5)
      if(ball.v*ball.s>0)ball.v*=-.32
    }
  }
}
// Two tanks joined by a pipe. x is the half difference of the levels.
export const tankSpan=11.6
export function tubeStep(tube,weight,slope,dt){
  const n=Math.max(1,Math.ceil(dt*60)),h=dt/n,target=clamp(tankSpan/2*slope,-1.55,1.55),w=Math.sqrt(2*weight/(tankSpan+3.4))
  for(let i=0;i<n;i++){
    tube.v+=((target-tube.x)*w*w-.42*w*tube.v)*h
    tube.x+=tube.v*h
  }
}

function frame(b,n,width){
  for(const s of [-1,1]){
    const x=s*(width/2+.62)
    for(const k of [-1,1]){
      b.tube(c.white,[x,-.2,1+k*1.25],[x,3.42,1],.075)
      b.cyl(c.steel,x,.03,1+k*1.22,.2,.14,10)
      b.tube(c.orange,[x,.55,1+k*1.02],[x,.95,1+k*.87],.092)
    }
    b.tube(c.steel,[x,1.05,.17],[x,1.05,1.83],.04)
    b.ball(c.lamp,x,3.6,1,.085)
  }
  b.box(c.white,0,3.42,1,width+1.6,.15,.17)
  b.box(c.orange,0,3.33,1,width+1.3,.05,.2)
  for(let i=0;i<n;i++)b.cyl(c.steel,(i-(n-1)/2)*width/(n-1),3.29,1,.055,.1,8)
}

export function createPark(scene,terrain,mats,colliders,sound){
  const root=group(scene,park.x,terrain.height(park.x,park.z),park.z,-17*RAD),b=builder(root,mats)
  const block=(x,z,r,h)=>{
    const p=new V(x,0,z).applyAxisAngle(new V(0,1,0),root.rotation.y).add(root.position)
    colliders.push({x:p.x,z:p.z,r,top:p.y+h})
  }
  // 1. Pendulum wave
  const lengths=waveLengths(),n=lengths.length,width=6.3
  frame(b,n,width)
  for(const s of [-1,1])for(const k of [-1,1])block(s*(width/2+.62),1+k*1.1,.22,3)
  const wave=lengths.map(length=>({length,angle:0,rate:0,damping:.011}))
  const strings=new T.InstancedMesh(new T.CylinderGeometry(.006,.006,1,4).translate(0,-.5,0),new T.MeshBasicMaterial({color:0xd8e3e6}),n)
  const bobs=new T.InstancedMesh(new T.SphereGeometry(.125,20,14),new T.MeshStandardMaterial({metalness:.35,roughness:.28,emissive:0xffffff,emissiveIntensity:.02}),n)
  const hue=new T.Color()
  for(let i=0;i<n;i++)bobs.setColorAt(i,hue.setHSL(.06+.47*i/(n-1),.82,.55))
  bobs.castShadow=true
  strings.frustumCulled=bobs.frustumCulled=false
  root.add(strings,bobs)

  // 2. Tidal clock: a stone in a long shallow arc
  const tx=-6.9
  for(let i=-16;i<=16;i++){
    const s=i/16*troughHalf,a=s/troughRadius,z=-troughRadius*Math.sin(a),y=.5+troughRadius*(1-Math.cos(a))
    b.at(tx,y,z,[a,0,0],()=>{
      b.box(c.bone,0,-.06,0,.62,.09,.53)
      for(const k of [-1,1]){
        b.box(i%4?c.white:c.orange,k*.41,.06,0,.09,.3,.53)
        b.box(c.steel,k*.31,.0,0,.12,.06,.53,[0,0,k*.7])
      }
    })
    if(i%4===0){
      b.box(c.steel,tx,(y-.25)/2-.1,z,.34,y+.02,.2)
      block(tx,z,.5,y+.25)
    }else if(i%2===0)block(tx,z,.44,y+.25)
  }
  for(let deg=-12;deg<=12;deg+=3){
    const a=deg*RAD,z=-troughRadius*Math.sin(a),y=.5+troughRadius*(1-Math.cos(a))
    b.box(deg?c.ice:c.lamp,tx+.47,y+.2,z,.03,deg%6?.16:.3,.05)
  }
  for(const s of [-1,1])b.at(tx,.5+troughRadius*(1-Math.cos(troughHalf/troughRadius)),-s*troughHalf,[s*.225,0,0],()=>b.box(c.orange,0,.18,0,.95,.62,.12))
  const ball={s:0,v:0},stone=new T.Mesh(new T.SphereGeometry(.4,28,18),new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.1}))
  {
    const p=stone.geometry.attributes.position,colors=[]
    for(let i=0;i<p.count;i++){
      const v=Math.sin(p.getY(i)*23+Math.sin(p.getX(i)*15)*1.3)*.5+.5
      hue.setRGB(.56,.21,.09).lerp(new T.Color(.92,.68,.38),v).toArray(colors,i*3)
    }
    stone.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  }
  stone.castShadow=true
  root.add(stone)

  // 3. Communicating vessels with a reversible wheel
  const vx=6.6,mid=1.86
  for(const s of [-1,1]){
    const z=s*tankSpan/2
    b.cyl(c.steel,vx,.06,z,.62,.3,20)
    b.cyl(c.copper,vx,.24,z,.5,.16,20)
    b.cyl(c.steel,vx,3.63,z,.47,.12,20)
    b.cyl(c.orange,vx,3.74,z,.36,.12,20)
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.78;b.tube(c.steel,[vx+.47*Math.cos(a),.2,z+.47*Math.sin(a)],[vx+.47*Math.cos(a),3.6,z+.47*Math.sin(a)],.025)}
    for(let i=0;i<=16;i++)b.box(i%4===0?c.lamp:c.bone,vx-.44,.45+i*.18,z,.03,.017,i%4===0?.2:.11)
    b.tube(c.copper,[vx,.2,z],[vx,.2,s*.85],.13)
    for(let i=1;i<5;i++)b.cyl(c.steel,vx,.2,z-s*i*1.05,.17,.08,12,.17,[Math.PI/2,0,0])
    block(vx,z,.6,3.8)
  }
  b.cyl(c.steel,vx,.75,0,.98,.2,28,.98,[0,0,Math.PI/2])
  b.cyl(c.ink,vx-.11,.75,0,.86,.02,28,.86,[0,0,Math.PI/2])
  b.box(c.steel,vx,.0,0,.5,.5,1.5)
  block(vx,0,.95,1.7)
  const glass=new T.MeshPhongMaterial({color:0xcfeef5,transparent:true,opacity:.17,shininess:120,specular:0xffffff,depthWrite:false,side:T.DoubleSide})
  const liquid=new T.MeshPhongMaterial({color:0x16a8b4,emissive:0x0b5563,transparent:true,opacity:.82,shininess:90})
  const tanks=[-1,1].map(s=>{
    const shell=new T.Mesh(new T.CylinderGeometry(.42,.42,3.3,24,1,true),glass)
    shell.position.set(vx,1.95,s*tankSpan/2)
    const water=new T.Mesh(new T.CylinderGeometry(.385,.385,1,24).translate(0,.5,0),liquid)
    water.position.set(vx,.32,s*tankSpan/2)
    root.add(water,shell)
    return water
  })
  // A thread of light joins the two surfaces and shows the true level.
  const beam=new T.Mesh(new T.CylinderGeometry(.011,.011,1,6),new T.MeshBasicMaterial({color:0x7ffcff,transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false}))
  root.add(beam)
  const wheel=group(root,vx-.15,.75,0),w=builder(wheel,mats)
  for(let i=0;i<10;i++)w.at(0,0,0,[i*Math.PI/5,0,0],()=>{w.box(i%5?c.bone:c.orange,0,.42,0,.09,.72,.05);w.box(c.steel,0,.72,.06,.1,.17,.15,[.4,0,0])})
  w.cyl(c.orange,0,0,0,.15,.14,14,.15,[0,0,Math.PI/2])
  w.finish()
  const tube={x:0,v:0},glow=new T.Mesh(new T.SphereGeometry(.12,12,8),new T.MeshBasicMaterial())
  glow.position.set(vx,1.86,0)
  b.tube(c.steel,[vx,1.6,0],[vx,1.78,0],.05)
  root.add(glow)

  // 4. A tethered balloon is a pendulum turned upside down.
  const kite=group(root,-1.2,.3,-6.6),mooring=new T.Mesh(new T.CylinderGeometry(.013,.013,1,5).translate(0,.5,0),new T.MeshBasicMaterial({color:0xd9dcd8}))
  b.cyl(c.steel,-1.2,.1,-6.6,.55,.4,12,.4);b.cyl(c.orange,-1.2,.36,-6.6,.22,.24,10)
  block(-1.2,-6.6,.55,.5)
  const envelope=group(kite),e=builder(envelope,mats)
  for(let i=0;i<12;i++)e.add(i%2?c.white:c.orange,new T.SphereGeometry(1.75,3,18,i*Math.PI/6,Math.PI/6),0,1.95,0)
  e.cyl(c.ink,0,.17,0,.2,.12,12,.34)
  e.box(c.steel,0,-.12,0,.42,.38,.42);e.ball(c.red,0,-.37,0,.06)
  e.finish()
  kite.add(mooring)
  const balloon={dir:new V(0,1,0),speed:new V(),length:15}
  b.finish()

  board(root,-2.6,.98,4.3,.12,'Маятниковая волна',['Чем слабее тяжесть, тем медленнее','качаются отвесы. Их центр смещён к Орону.','E — запустить снова'])
  board(root,tx+1.6,.98,4.9,-.35,'Приливные часы',['Камень катится туда, где «низ».','Шкала — наклон тяжести в градусах.','Полный ход туда и обратно — 1 ч 55 мин.'])
  board(root,vx-1.7,.98,4.9,.35,'Наклонный горизонт',['Вода в сосудах стоит на одном уровне.','Луч между ними показывает этот уровень.','Прилив вращает колесо в обе стороны.'])
  const posts=builder(root,mats)
  for(const [x,z] of [[-2.6,4.3],[tx+1.6,4.9],[vx-1.7,4.9]]){
    for(const k of [-.5,.5])posts.tube(c.steel,[x+k,-.2,z-.1],[x+k,.95,z-.07],.033)
    block(x,z,.36,1.3)
  }
  posts.finish()

  const q=new T.Quaternion(),m=new T.Matrix4(),X=new V(1,0,0),one=new V(1,1,1),p=new V(),sc=new V(1,1,1),up=new V(0,1,0),force=new V(),low=new V()
  let release=0,lastTime=null,idle=0
  const origin=root.position.clone()
  const state={wave,ball,tube,balloon,launch(){release=2.4;idle=0},position:origin}
  release=.01
  function update(s){
    const dt=lastTime===null?0:Math.min(.075,s.time-lastTime)
    const first=lastTime===null
    lastTime=s.time
    const vertical=-s.accel.y,lateral=s.accel.dot(horizon),rest=Math.atan2(lateral,vertical)
    if(first){ball.s=rest*troughRadius;tube.x=clamp(tankSpan/2*s.slope,-1.55,1.55)}
    // A cam lifts all bobs together, then lets go.
    idle+=dt
    if(idle>125&&release<=0)state.launch()
    const start=rest+.36
    if(release>0){
      release-=dt
      for(const o of wave){o.angle=first?start:lerp(o.angle,start,1-Math.exp(-dt*3.2));o.rate=0}
    }else for(const o of wave)pendulumStep(o,vertical,lateral,dt)
    wave.forEach((o,i)=>{
      const x=(i-(n-1)/2)*width/(n-1)
      q.setFromAxisAngle(X,o.angle)
      strings.setMatrixAt(i,m.compose(p.set(x,3.26,1),q,sc.set(1,o.length,1)))
      bobs.setMatrixAt(i,m.compose(p.set(x,3.26-o.length*Math.cos(o.angle),1-o.length*Math.sin(o.angle)),q,one))
    })
    strings.instanceMatrix.needsUpdate=bobs.instanceMatrix.needsUpdate=true
    bobs.material.emissiveIntensity=.02+.12*(1-s.day)

    rollStep(ball,vertical,lateral,dt)
    const a=ball.s/troughRadius,r=troughRadius-.39
    stone.position.set(tx,.5+troughRadius-r*Math.cos(a),-r*Math.sin(a))
    stone.rotation.x=-ball.s/.4

    tubeStep(tube,s.weight,s.slope,dt)
    // Local −Z faces the horizon axis, so the far tank is the first one.
    tanks[0].scale.y=mid+tube.x-.32;tanks[1].scale.y=mid-tube.x-.32
    beam.scale.y=Math.hypot(tankSpan,2*tube.x)
    beam.position.set(vx,mid,0)
    beam.rotation.x=Math.PI/2+Math.atan2(2*tube.x,tankSpan)
    wheel.rotation.x-=tube.v*dt*16
    const power=clamp(Math.abs(tube.v)*2.6,0,1)
    glow.material.color.setRGB(.12+.95*power,.1+.72*power,.08+.35*power)
    liquid.emissiveIntensity=.25+.8*(1-s.day)

    force.copy(s.accel).multiplyScalar(-1.5).addScaledVector(s.windVector,.17).applyAxisAngle(up,-root.rotation.y)
    if(first)balloon.dir.copy(force).normalize()
    balloon.speed.addScaledVector(force,dt/balloon.length*2.2).multiplyScalar(Math.exp(-.34*dt))
    balloon.speed.addScaledVector(balloon.dir,-balloon.speed.dot(balloon.dir))
    balloon.dir.addScaledVector(balloon.speed,dt).normalize()
    mooring.scale.y=balloon.length
    mooring.quaternion.setFromUnitVectors(up,balloon.dir)
    envelope.position.copy(balloon.dir).multiplyScalar(balloon.length)
    envelope.quaternion.setFromUnitVectors(up,low.copy(force).normalize())
  }
  return Object.assign(state,{update})
}
