// Two plants that make the vertical visible. Плакун lets its seed pods down on
// long threads; Шаровик lifts bladders of light gas. The first is a plumb line,
// the second a plumb line turned upside down. Both are solved in the shader.
import * as T from 'three'
import {Plant} from './flora.js'
import {sites} from './walker.js'
import {park} from './park.js'
import {geyserField} from './geysers.js'
const V=T.Vector3,C=T.Color,golden=2.39996323,tau=Math.PI*2
const arm=(a,r,y)=>new V(Math.sin(a)*r,y,Math.cos(a)*r)

function build(draw,low){
  const plant=new Plant(),anchor=[],thread=[]
  let current=null
  const push=plant.vertex.bind(plant)
  plant.vertex=(...args)=>{
    const i=push(...args),a=current
    anchor.push(...(a?[a.p.x,a.p.y,a.p.z,a.sign]:[0,0,0,0]))
    thread.push(...(a?[a.length,a.seed]:[1,0]))
    return i
  }
  draw(plant,(p,sign,length,seed,fn)=>{current={p,sign,length,seed};fn();current=null},low)
  const geo=plant.make()
  geo.setAttribute('anchor',new T.Float32BufferAttribute(anchor,4))
  geo.setAttribute('thread',new T.Float32BufferAttribute(thread,2))
  return geo
}
function weeper(plant,hang,low){
  const bark=0x6b4a63,crown=new V(.1,3.9,0)
  plant.stem(new V(0,-.3,0),new V(-.55,1.9,.1),crown,.2,.1,bark,low?5:9,low?5:8,.1)
  for(let i=0;i<5;i++)plant.stem(new V(0,.25,0),arm(i*golden,.4,.05),arm(i*golden,.75,-.2),.1,.03,bark,3,4)
  const arms=low?5:7
  for(let i=0;i<arms;i++){
    const a=i*golden,r=1.25+.55*((i*.618)%1),tip=arm(a,r,3.95-.12*i).add(new V(.1,0,0)),knee=arm(a,r*.62,5.2-.1*i).add(new V(.1,0,0))
    plant.stem(crown,knee,tip,.085,.02,bark,low?4:7,5,.14)
    const curve=new T.QuadraticBezierCurve3(crown,knee,tip)
    for(let j=0;j<(low?3:4);j++){
      const f=.5+j*.166,p=curve.getPoint(f),length=1.05+1.75*(((i*7+j*3)*.618)%1),seed=(i*13+j*5)*.37
      // Leaves grow from the attachment and stay with the branch.
      for(let k=0;k<2;k++)plant.leaf(p,a+k*Math.PI+j,.5,.2,.22,.1,0x1c5a55,0xa7e08a,.16,2,.3)
      hang(p,1,length,seed,()=>{
        const end=p.clone().setY(p.y-length)
        plant.stem(p,p.clone().lerp(end,.5),end,.009,.006,0xb9d39a,1,3)
        for(const k of [.4,.68])plant.stem(p.clone().lerp(end,k),p.clone().lerp(end,k+.02),p.clone().lerp(end,k+.05),.028,.004,0xffd27a,1,4,0,.35)
        const w=.075+.02*(seed%1)
        plant.stem(end.clone().add(new V(0,.03,0)),end.clone().add(new V(0,-.05,0)),end.clone().add(new V(0,-.13,0)),w*.35,w,0xff8f6a,3,7,0,.75)
        plant.stem(end.clone().add(new V(0,-.13,0)),end.clone().add(new V(0,-.2,0)),end.clone().add(new V(0,-.27,0)),w,w*.22,0xffd98a,3,7,0,1)
      })
    }
  }
}
function floater(plant,hang,low){
  const root=new V(0,-.05,0)
  for(let i=0;i<(low?6:9);i++)plant.leaf(root,i*golden,.62-.03*i,.42+.05*i,.45,.12,0x24405f,0x79d6c2,.2,3,.3)
  plant.stem(new V(0,-.1,0),new V(0,.1,0),new V(0,.32,0),.09,.05,0x5b6f7c,2,6)
  const top=new V(0,.3,0)
  for(let i=0;i<(low?4:6);i++){
    const length=1.25+1.7*((i*.618+.2)%1),seed=i*1.7+.4,off=arm(i*golden,.05,0)
    hang(top,-1,length,seed,()=>{
      const p=top.clone().add(off),end=p.clone().add(arm(i*golden,.1+.05*i,length))
      plant.stem(p,p.clone().lerp(end,.5),end,.01,.007,0x86c6a4,2,3)
      const r=.1+.05*((i*.37)%1)*2,tint=[0x2f9c94,0x4a7fb8,0x7a5aa8][i%3],steps=low?5:7,sides=low?7:10
      let previous=null
      for(let k=0;k<=steps;k++){
        const f=k/steps,q=Math.sin(Math.PI*f**1.35)**.85*r*1.15,ring=[]
        const col=new C(tint).lerp(new C(0xffc46b),(1-f)**2*.9)
        for(let j=0;j<sides;j++){
          const b=j/sides*tau,n=new V(Math.sin(b),(f-.5)*2,Math.cos(b)).normalize()
          ring.push(plant.vertex(end.clone().add(new V(Math.sin(b)*(q+.002),f*r*4.1,Math.cos(b)*(q+.002))),j%2?col:col.clone().multiplyScalar(.6),0,.5*(1-f)+.12,n))
        }
        if(previous)for(let j=0;j<sides;j++)plant.quad(previous[j],previous[(j+1)%sides],ring[(j+1)%sides],ring[j])
        previous=ring
      }
      for(let k=0;k<3;k++)plant.stem(end,end.clone().add(arm(k*2.1,.05,-.09)),end.clone().add(arm(k*2.1,.07,-.24)),.009,.003,0xffe0a0,2,3,0,.8)
    })
  }
}

const motion=`
  uniform vec3 hang,sway;uniform vec2 breeze;uniform float beat,clock,rise;
  attribute vec4 anchor;attribute vec2 thread;
  vec3 suspend(vec3 p,mat3 rot,vec3 root,float scale,float bend){
    vec3 stemShift=(vec3(breeze.x,0.,breeze.y)*(.013+.009*sin(clock*1.3+root.x))-vec3(sway.x,0.,sway.z)*.9)*bend;
    if(anchor.w==0.)return p+transpose(rot)*stemShift/scale;
    float l=length(p-anchor.xyz),L=thread.x;
    // Free oscillation at sqrt(g/L), with energy supplied by gusts.
    float ph=beat/sqrt(L*scale)+thread.y*6.28+root.x*.7+root.z*.4;
    vec2 w=normalize(breeze+vec2(.001));
    float amp=.028+.011*length(breeze);
    vec3 dir=anchor.w>0.
      ? hang+vec3(breeze.x,0.,breeze.y)*.021
      : vec3(-hang.x*rise,1.,-hang.z*rise)+vec3(breeze.x,0.,breeze.y)*.042;
    dir.xz+=amp*(w*sin(ph)+.45*vec2(-w.y,w.x)*cos(ph*.93));
    dir=normalize(dir);
    // Keep the shape of the pod while the thread turns: move by the centreline.
    float along=abs(p.y-anchor.y);
    vec3 straight=vec3(0.,anchor.w>0.?-1.:1.,0.);
    vec3 local=transpose(rot)*dir;
    vec3 side=p-anchor.xyz-straight*along;
    vec3 v=cross(straight,local);float c=dot(straight,local);
    side=side+cross(v,side)+cross(v,cross(v,side))/(1.+c);
    return anchor.xyz+local*along+side;
  }`

export function createHanging(scene,terrain,seed,low){
  const uniforms={hang:{value:new V(0,-1,0)},sway:{value:new V(0,-1,0)},breeze:{value:new T.Vector2()},beat:{value:0},clock:{value:0},rise:{value:1},night:{value:0}}
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  const deform=only=>shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader=motion+'attribute vec2 growth;varying float glow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      float scale=length(instanceMatrix[0].xyz);
      vec3 transformed=suspend(position,mat3(instanceMatrix)/scale,instanceMatrix[3].xyz,scale,growth.x);
      glow=growth.y;`)
    if(!only)shader.fragmentShader='varying float glow;uniform float night;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      totalEmissiveRadiance+=diffuseColor.rgb*(glow*mix(.2,1.25,night)+.1*(1.-night));`)
  }
  mat.onBeforeCompile=deform(false);depth.onBeforeCompile=deform(true)
  let r=seed^0x51ab3
  const roll=()=>((r=Math.imul(r,1664525)+1013904223|0)>>>0)/4294967296
  const groups={plumb:[],buoy:[]},subjects=[],{height,path,clearance,colliders,route}=terrain
  function plant(id,x,z,size){
    const tree=id==='plumb',m=tree?1:.35
    if(clearance(x,z)<(tree?1.7:.4)||path(x,z)<(tree?2.6:1.5))return false
    if(route.near(x,z)?.d<(tree?6:3.4))return false
    if(sites.some(([,a,b])=>(a-x)**2+(b-z)**2<(tree?9:2.6)))return false
    if(colliders.some(o=>(o.x-x)**2+(o.z-z)**2<(o.r+m+(tree?.8:0))**2))return false
    const y=height(x,z)
    if(Math.abs(height(x+.5,z)-y)>.4||Math.abs(height(x,z+.5)-y)>.4)return false
    const angle=roll()*tau
    groups[id].push(new T.Matrix4().makeRotationY(angle).scale(new V(size,size,size)).setPosition(x,y,z))
    subjects.push({id,position:new V(x,y+size*(tree?3.4:1.9),z),radius:size*(tree?1.9:1.1)})
    if(tree)colliders.push({x,z,r:.26*size,top:y+4*size})
    return true
  }
  for(const [x,z,s] of [[-9.6,3.4,.86],[9.6,-7.8,.9],[-22.5,-19.5,1.1],[-26.5,-26,1],[-18,-8.5,1],[-24.6,2.6,1.05],[-39.5,13.2,1.15],[16.5,3.2,1],[70,43,1.1],[-34,46,1]])plant('plumb',x,z,s)
  for(const [x,z,s] of [[-5.6,1.2,.62],[6.2,-3.6,.8],[-4.4,-17,1.05],[-28.5,1.2,1],[-29,11.8,.8],[-38,.6,.95]])plant('buoy',x,z,s)
  for(let i=0;i<(low?26:46);i++){
    const a=i*golden,d=14+66*Math.sqrt(i/46)+roll()*6
    plant('plumb',Math.sin(a)*d,Math.cos(a)*d,.8+roll()*.55)
  }
  for(const center of [park,geyserField,{x:24,z:44},{x:-36,z:-12},{x:58,z:12},{x:-8,z:32}])for(let i=0;i<(low?5:8);i++){
    const a=i*golden,d=(center.r??2)+1.6+roll()*7
    plant('buoy',center.x+Math.sin(a)*d,center.z+Math.cos(a)*d,.6+roll()*.6)
  }
  for(const [id,draw] of [['plumb',weeper],['buoy',floater]]){
    const geo=build(draw,low),list=groups[id],mesh=new T.InstancedMesh(geo,mat,Math.max(1,list.length))
    mesh.count=list.length
    list.forEach((m,i)=>mesh.setMatrixAt(i,m))
    mesh.customDepthMaterial=depth;mesh.castShadow=mesh.receiveShadow=true;mesh.name=id
    mesh.computeBoundingSphere();mesh.boundingSphere.radius+=4
    scene.add(mesh)
  }
  return {subjects,groups,update(s,dt){
    uniforms.hang.value.copy(s.hang??s.down).normalize()
    uniforms.sway.value.copy(s.sway??s.down)
    uniforms.breeze.value.set(s.windVector.x,s.windVector.z)
    // Phase is accumulated so that the pitch of a swing never jumps with g.
    uniforms.beat.value+=Math.sqrt(s.weight)*dt
    uniforms.clock.value=s.time
    uniforms.night.value=1-T.MathUtils.smoothstep(s.day,.07,.8)
  }}
}
