// Tidal geysers. Confined hot water boils when the weight of the column above
// it drops, so the field wakes near the light phase and sleeps in the heavy one.
// Every drop is a ballistic body: height v²/2g, drift along the local vertical.
import * as T from 'three'
import {axis,clamp} from './physics.js'
export const geyserField={x:-34,z:6,r:5.2,y:3.1}
const {smoothstep}=T.MathUtils
const vents=[{x:0,z:0,speed:9.4,size:1,period:15},{x:-3.1,z:2.2,speed:6,size:.62,period:9},{x:2.7,z:2.5,speed:4.7,size:.5,period:6.5}]

export function eruption(ease,time,i){
  const {period}=vents[i],wake=smoothstep(ease,.4+.05*i,.72)
  const pulse=smoothstep(Math.sin(time*6.283/period+i*2.1),-.42,.05)
  return wake*pulse
}
export function createGeysers(scene,terrain,low,colliders,map){
  const group=new T.Group(),{x:cx,z:cz}=geyserField,cy=terrain.height(cx,cz)
  group.position.set(cx,0,cz)
  scene.add(group)
  const sinter=new T.MeshStandardMaterial({vertexColors:true,roughness:.8})
  const pool=new T.MeshStandardMaterial({color:0x3fd0c8,emissive:0x0a5a60,emissiveIntensity:.5,roughness:.12,metalness:.1})
  for(const v of vents){
    v.y=terrain.height(cx+v.x,cz+v.z)
    const k=v.size
    const profile=[[1.9,-.25],[1.75,.05],[1.45,.17],[1.2,.36],[1,.42],[.86,.62],[.62,.8],[.5,.78],[.42,.55]].map(([r,y])=>new T.Vector2(r*k,y*k))
    const geo=new T.LatheGeometry(profile,30),pos=geo.attributes.position,colors=[]
    for(let i=0;i<pos.count;i++){
      const px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i),n=Math.sin(px*7.3+v.x)*Math.cos(pz*6.1)*.5+Math.sin(px*17-pz*13)*.25
      pos.setXYZ(i,px*(1+n*.09),py*(1+n*.12),pz*(1+n*.09))
      const c=new T.Color(0xe9ddc6).lerp(new T.Color(0xcf7a3a),clamp(.62-py/k*.85+n*.4,0,1))
      if(py<.02)c.lerp(new T.Color(0x3a9a86),.45)
      colors.push(c.r,c.g,c.b)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const cone=new T.Mesh(geo,sinter)
    cone.castShadow=cone.receiveShadow=true
    cone.position.set(v.x,v.y,v.z)
    const water=new T.Mesh(new T.CircleGeometry(.52*k,20).rotateX(-Math.PI/2),pool)
    water.position.set(v.x,v.y+.66*k,v.z)
    group.add(cone,water)
    colliders.push({x:cx+v.x,z:cz+v.z,r:1.05*k,top:v.y+.8*k})
  }
  const count=low?700:2200,data=new Float32Array(count*3),alpha=new Float32Array(count)
  const drops=Array.from({length:count},(_,i)=>({vent:i%10<6?0:i%10<8?1:2,age:9,life:0,p:new T.Vector3(),v:new T.Vector3(),delay:Math.random()*2.5}))
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(data,3))
  geo.setAttribute('alpha',new T.BufferAttribute(alpha,1))
  const uniforms={map:{value:map},tint:{value:new T.Color()},screen:{value:400}}
  const jet=new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`attribute float alpha;varying float a;uniform float screen;
      void main(){a=alpha;vec4 e=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*e;
      gl_PointSize=clamp(screen*projectionMatrix[1][1]*(.12+.34*(1.-min(alpha,1.)))/max(.1,-e.z),1.,60.);}`,
    fragmentShader:`uniform sampler2D map;uniform vec3 tint;varying float a;
      void main(){float m=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(tint,m*min(1.,a*.8));if(gl_FragColor.a<.01)discard;
      #include <colorspace_fragment>
      }`}))
  const size=new T.Vector2()
  jet.onBeforeRender=r=>{uniforms.screen.value=(r.getRenderTarget()?.height??r.getDrawingBufferSize(size).y)*.5}
  jet.frustumCulled=false
  group.add(jet)
  const steam=Array.from({length:low?12:22},(_,i)=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
    group.add(sprite)
    return {sprite,vent:i%5<3?0:i%5===3?1:2,offset:Math.random(),spin:Math.random()*6.3}
  })
  const dv=new T.Vector3(),state={active:[0,0,0],peak:0}
  function update(s,dt){
    const near=Math.hypot(s.camera.position.x-cx,s.camera.position.z-cz)<240
    group.visible=near
    vents.forEach((v,i)=>state.active[i]=eruption(s.ease,s.time,i))
    if(!near)return
    state.peak=0
    // Coriolis is included, just like for the thrown ball.
    const steps=Math.max(1,Math.ceil(dt/.034)),h=dt/steps
    drops.forEach((d,i)=>{
      const v=vents[d.vent],power=state.active[d.vent]
      d.age+=dt
      if(d.age>d.life){
        d.delay-=dt
        alpha[i]=0
        if(d.delay<=0&&(power>.05||Math.random()<.004)){
          const k=v.speed*Math.sqrt(Math.max(.07,power))*(.62+.38*Math.sqrt(Math.random())),a=Math.random()*6.283,r=Math.random()**2*.085
          d.p.set(v.x+Math.sin(a)*.2*v.size,v.y+.7*v.size,v.z+Math.cos(a)*.2*v.size)
          d.v.set(Math.sin(a)*r*k,k,Math.cos(a)*r*k)
          d.age=0;d.life=2.05*k/s.weight;d.delay=Math.random()*.5
        }
      }else{
        for(let j=0;j<steps;j++){
          d.v.addScaledVector(s.accel,h).addScaledVector(dv.crossVectors(axis,d.v),2*s.spinRate*h)
          d.v.x+=(s.windVector.x-d.v.x)*.04*h;d.v.z+=(s.windVector.z-d.v.z)*.04*h
          d.p.addScaledVector(d.v,h)
        }
        alpha[i]=Math.min(1,.35+d.age*20)*(1-.55*d.age/d.life)
        state.peak=Math.max(state.peak,d.p.y-cy)
        if(d.p.y<v.y-.4)d.age=d.life+1
      }
      data[i*3]=d.p.x;data[i*3+1]=d.p.y;data[i*3+2]=d.p.z
    })
    geo.attributes.position.needsUpdate=geo.attributes.alpha.needsUpdate=true
    const light=.2+.8*s.skyLight
    uniforms.tint.value.setRGB(.93,.98,1).lerp({r:1,g:.76,b:.56},s.planetGlow*(1-s.day)*.6).multiplyScalar(light)
    for(const e of steam){
      const v=vents[e.vent],power=.25+.75*state.active[e.vent],f=(s.time*.11+e.offset)%1
      const height=v.size*(.8+f*(4+9*power)*clamp(4/s.weight,.8,1.8))
      e.sprite.position.set(v.x-s.down.x*height+s.windVector.x*f*f*1.7,v.y+height,v.z-s.down.z*height+s.windVector.z*f*f*1.7)
      e.sprite.scale.setScalar(v.size*(1+f*6.4))
      e.sprite.material.opacity=.42*power*Math.sin(Math.PI*Math.sqrt(f))
      e.sprite.material.rotation=e.spin+s.time*.1
      e.sprite.material.color.copy(uniforms.tint.value)
    }
  }
  return Object.assign(state,{update})
}
