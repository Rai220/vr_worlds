import {hearth} from './hearth.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const tau=Math.PI*2
const V=T.Vector3

function spriteMap(){
  const c=document.createElement('canvas')
  c.width=c.height=96
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,1,48,48,47)
  for(const [k,opacity] of [[0,1],[.18,.84],[.4,.36],[.65,.105],[1,0]])g.addColorStop(k,'rgba(255,255,255,'+opacity+')')
  ctx.fillStyle=g
  ctx.fillRect(0,0,96,96)
  const map=new T.CanvasTexture(c)
  return map
}

function createFire(scene,terrain,map,low){
  const x=2.6,z=1, y=terrain.height(x,z)
  const pit=new T.Group()
  scene.add(pit)
  pit.position.set(x,y,z)
  const pieces=[]
  function piece(g,color){
    const v=g.getAttribute('position')
    const c=new T.Color(color)
    g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:v.count},()=>c.toArray()).flat(),3))
    pieces.push(g)
  }
  for(let i=0;i<14;i++){
    const a=i/14*tau,b=Math.sin(a)*.7,c=Math.cos(a)*.7
    const geo=new T.DodecahedronGeometry(.184+Math.cos(i*4.8)*.023)
    geo.scale(1.21,.9,1).rotateY(a).translate(b,terrain.height(x+b,z+c)-y+.065,c)
    piece(geo,[0x67625b,0x978677,0x65524a][i%3])
  }
  for(let i=0;i<8;i++){
    const a=tau*i/8
    const log=new T.CylinderGeometry(.058,.089,.69,8).toNonIndexed()
    log.rotateX(-.8).translate(0,.26,.255).rotateY(a)
    piece(log,[0x693623,0x351e19][i%2])
  }
  // Char, cracks and hot coals are part of the pit, below the tongues of flame.
  for(let j=0;j<74;j++){
    const f=(j*.6439)%1,r=.52*Math.sqrt(f),a=j*2.4
    const c=new T.DodecahedronGeometry(.042+.016*Math.cos(j*101))
    c.scale(1.76,.66,1).rotateY(a).translate(r*Math.cos(a),.104+.03*Math.sin(j),r*Math.sin(a))
    piece(c,[0x260f0c,0x923109,0xfe6822,0x4c2317][j%4])
  }
  const char=new T.MeshStandardMaterial({vertexColors:true,roughness:.92})
  char.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 rockPos;\n"+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrockPos=position;')
    shader.fragmentShader="varying vec3 rockPos;\n"+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 p=rockPos;
      vec3 v=p*vec3(114.,31.,117.);
      float fissure=abs(sin(v.x+v.z+sin(v.y*1.3))+sin(v.z*1.1-v.y)+sin(v.x*1.21+v.z*3.1));
      float live=(1.-smoothstep(.12,.65,fissure))*(1.-smoothstep(.34,.5,length(p.xz)))*(1.-smoothstep(.11,.56,p.y));
      diffuseColor.rgb*=.59+.18*fissure;
      totalEmissiveRadiance+=vec3(2.62,.31,.02)*live;`)
  }
  const base=new T.Mesh(mergeGeometries(pieces),char)
  base.castShadow=base.receiveShadow=true
  pit.add(base)
  const glow=new T.PointLight(0xff620b,7,6,1.65)
  glow.position.y=.63
  pit.add(glow)
  const bed=new T.Mesh(new T.CircleGeometry(.56,32),new T.MeshBasicMaterial({color:0xb12704}))
  bed.rotation.x=-Math.PI/2
  bed.position.y=.055
  pit.add(bed)

  const count=104
  const sparks=new T.BufferGeometry(),coords=new Float32Array(count*3)
  sparks.setAttribute('position',new T.BufferAttribute(coords,3))
  const embers=new T.Points(sparks,new T.PointsMaterial({map,color:new T.Color(4.7,1.48,.21),size:.057,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  embers.frustumCulled=false
  pit.add(embers)
  const flames=hearth(low)
  const flameMat=flames.material
  flames.position.y=.075
  pit.add(flames)
  const halo=new T.Sprite(new T.SpriteMaterial({map,color:0xff760e,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.4}))
  halo.scale.set(2.6,2.7,1)
  halo.position.y=.61
  pit.add(halo)
  const smoke=Array.from({length:11},()=>{
    const m=new T.Sprite(new T.SpriteMaterial({map,color:0xc7c5bf,depthWrite:false,transparent:true}))
    pit.add(m)
    return m
  })
  return function fire(s){
    const {time:t,down,weight,rain}=s,wind=s.windVector
    const heat=(1.08+.12*Math.sin(15*t)+.074*Math.sin(21*t))*(1-rain*.5)
    const sway=flameMat.uniforms.sway.value.set(-down.x+wind.x*.08,-down.z+wind.z*.08)
    const air=T.MathUtils.clamp(1.47*Math.sqrt(4/weight),1.08,2.08)*(1-rain*.3)
    glow.intensity=heat*9.3
    halo.material.opacity=.19*heat
    flameMat.uniforms.t.value=t
    flameMat.uniforms.heat.value=heat
    flameMat.uniforms.air.value=air
    for(let i=0;i<count;i++){
      const a=t*1.45+i*33
      const f=(i*.712+t*(.37+.23*Math.cos(i*91)))%1
      const h=f*(1.9+.97*Math.sin(i*41))*heat
      coords[i*3]=sway.x*h+Math.sin(a)*(.22+f*.21)
      coords[i*3+1]=.24+h
      coords[i*3+2]=sway.y*h+Math.cos(a)*.25
    }
    sparks.attributes.position.needsUpdate=true
    smoke.forEach((m,i)=>{
      const f=(i/11+t*.23)%1
      const h=.7+f*4.3
      m.position.set(h*sway.x+.28*Math.sin(2*t+i)+h*h*wind.x*.045,h,h*sway.y+h*h*wind.z*.045+.16*Math.cos(t+i))
      m.scale.setScalar(.57+f*1.93)
      m.material.opacity=.14*Math.sin(Math.PI*f)
      m.material.rotation=i+t*.25
    })
  }
}

function createWeather(scene,map,low){
  const count=low?700:1700
  const drops=new Float32Array(count*6), rainGeo=new T.BufferGeometry()
  rainGeo.setAttribute('position',new T.BufferAttribute(drops,3))
  const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xcde5ff,transparent:true,depthWrite:false}))
  rain.frustumCulled=false
  const seeds=Float32Array.from({length:count*3},()=>Math.random())
  const dust=new Float32Array(180*3),dustGeo=new T.BufferGeometry()
  dustGeo.setAttribute('position',new T.BufferAttribute(dust,3))
  const pollen=new T.Points(dustGeo,new T.PointsMaterial({map,color:0xffdf92,transparent:true,depthWrite:false,size:.044,blending:T.AdditiveBlending}))
  pollen.frustumCulled=false
  scene.add(rain,pollen)
  const wrap=(x,c,w)=>x-w*Math.floor((x-c)/w+.5)
  const flow=new V()
  let lift=0,driftX=0,driftZ=0
  return function weather(s,dt){
    const c=s.camera.position,t=s.time
    rain.visible=s.rain>.01
    // Terminal speed scales with sqrt(g): light-phase rain comes down slowly.
    flow.x+=dt*(s.windVector.x*.6+s.down.x*11)
    flow.y+=dt*s.down.y*Math.sqrt(s.weight*33)
    flow.z+=dt*(s.windVector.z*.6+s.down.z*11)
    // Seeds and dust lift off when their weight drops, and sink in the heavy phase.
    lift+=dt*((s.ease??.5)-.42)*1.5
    driftX+=dt*(.2+s.windVector.x*.12);driftZ+=dt*(.1+s.windVector.z*.12)
    if(rain.visible) {
      for(let i=0;i<count;i++){
        const j=i*6,k=i*3
        drops[j]=wrap(seeds[k]*25+flow.x,c.x,25)
        drops[j+1]=wrap(seeds[k+1]*16+flow.y,c.y,16)
        drops[j+2]=wrap(seeds[k+2]*25+flow.z,c.z,25)
        // The glass roof of the train keeps its passengers dry.
        if(s.riding&&Math.hypot(drops[j]-c.x,drops[j+2]-c.z)<4.2){drops.fill(0,j,j+6);continue}
        drops[j+3]=drops[j]+s.windVector.x*.013+s.down.x*.25
        drops[j+4]=drops[j+1]+s.down.y*Math.sqrt(s.weight)*.13
        drops[j+5]=drops[j+2]+s.windVector.z*.013+s.down.z*.25
      }
      rain.material.opacity=.37*s.rain
      rainGeo.attributes.position.needsUpdate=true
    }
    for(let j=0;j<dust.length;j+=3){
      dust[j]=wrap(seeds[j]*20+driftX+Math.cos(t+j)*.15,c.x,20)
      dust[j+1]=wrap(seeds[j+1]*9+lift*(.6+.8*seeds[j+2])+Math.sin(j+t*.87)*.42,c.y,9)
      dust[j+2]=wrap(seeds[j+2]*20+driftZ,c.z,20)
    }
    pollen.material.opacity=(.94-.27*s.day)*(1-s.rain)
    pollen.material.size=.067-.035*s.day
    dustGeo.attributes.position.needsUpdate=true
  }
}
export function createEffects(scene,terrain,low){
  const map=spriteMap(),fire=createFire(scene,terrain,map,low),weather=createWeather(scene,map,low)
  return Object.assign(function effects(s,dt){fire(s);weather(s,dt)},{map})
}
