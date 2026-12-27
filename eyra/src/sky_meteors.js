// The visible debris shower is a visualisation of atmospheric entry, distinct
// from the bulk orbital integrator. Each parent is launched once from the
// apparent ring. Its local path then keeps moving independently of Oron.
import * as T from 'three'

const vertexShader=`
  attribute vec4 startAge;   // radiant and current normalised flight time
  attribute vec4 travel;     // angular drift and downward acceleration
  attribute vec4 split;      // velocity divergence and time of breakup
  attribute vec4 size;       // half-angle, wake duration, brightness, hue
  varying vec4 trail;
  varying vec3 state;
  void main(){
    // Longitudinal samples concentrate at the leading edge of the bolide.
    float u=position.x,age=startAge.w;
    float ageAtPoint=age-u*size.y;
    float since=max(0.,ageAtPoint-split.w);
    vec3 accel=vec3(.044,-travel.w,-.019);
    vec3 pos=startAge.xyz+ageAtPoint*(travel.xyz+accel*ageAtPoint)+split.xyz*since;
    vec3 tang=travel.xyz+2.*ageAtPoint*accel+step(split.w,ageAtPoint)*split.xyz;
    vec3 side=normalize(cross(pos,tang));
    vec3 dir=normalize(pos);
    float width=size.x;
    float tail=clamp(1.-u,0.,1.);
    vec3 projected=dir+side*position.y*width;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*projected,1.);
    gl_Position=clip.xyww;
    float ignition=smoothstep(split.w,split.w+.062,ageAtPoint);
    float fade=ignition*(1.-smoothstep(.92,1.15,ageAtPoint))*smoothstep(.01,.18,dir.y);
    float speed=length(cross(tang,dir))/length(pos);
    trail=vec4(position.y,u*size.y*speed/width,tail,fade);
    state=vec3(size.z,size.w,ageAtPoint*379.+travel.x*46.);
  }`

const fragmentShader=`
  varying vec4 trail;
  varying vec3 state;
  uniform float gain;
  void main(){
    vec2 p=trail.xy;
    float noise=sin(state.z)+.48*sin(state.z*.41+state.y)+.2*sin(state.z*1.93);
    p.x+=.032*(1.-trail.z)*noise;
    float falloff=trail.z;
    float w=max(.052,.46*fwidth(p.x));
    float core=exp(-dot(p,p)*51.);
    float corona=exp(-dot(p,p)*6.1);
    float width=mix(w,.087+w,falloff);
    float edge=p.x/width;
    float ribbon=exp(-edge*edge)*(.103/width);
    float wake=exp(-p.x*p.x*6.)*.15;
    wake*=1.+.19*noise;
    float sheath=exp(-(abs(p.x)-.18)*(abs(p.x)-.18)*162.);
    vec3 hot=mix(vec3(1.,.53,.15),vec3(.27,.90,1.),state.y);
    vec3 trailLight=mix(hot*vec3(.54,.28,.48),hot,falloff);
    vec3 glow=(vec3(1.,.96,.824)*core*4.+hot*corona*.54);
    glow+=trailLight*(ribbon+wake+.15*sheath)*falloff*falloff*smoothstep(-.18,.01,p.y);
    // Add in scene-linear HDR; direct WebGL output uses the same colour path.
    gl_FragColor=vec4(glow*state.x*gain*trail.w,1.);
    #include <colorspace_fragment>
  }`

export function createShower(scene,low,reduced){
  const groups=low?8:13,fragments=low?9:29
  const geometry=new T.InstancedBufferGeometry()
  const path=[],index=[]
  const steps=[-.38,-.18,-.074,-.026,0,.021,.05,.1,.17,.25,.34,.44,.55,.67,.8,.91,1]
  for(const [i,x] of steps.entries()){
    path.push(x,-1,0,x,1,0)
    if(i){const a=2*i;index.push(a-2,a-1,a,a-1,a,a+1)}
  }
  geometry.index=new T.Uint16BufferAttribute(index,1)
  geometry.setAttribute('position',new T.Float32BufferAttribute(path,3))
  const attr=name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(4*groups*fragments),4)
    geometry.setAttribute(name,a)
    return a.setUsage(T.DynamicDrawUsage)
  }
  const startAge=attr('startAge'),travel=attr('travel'),split=attr('split'),size=attr('size')
  const gain={value:0}
  const material=new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms:{gain},blending:T.AdditiveBlending,
    side:T.DoubleSide,depthWrite:false,transparent:true,toneMapped:false
  })
  material.forceSinglePass=true
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=-8
  mesh.visible=false
  scene.add(mesh)

  let seed=1783
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const spin=new T.Vector3(),east=new T.Vector3(),north=new T.Vector3(),candidate=new T.Vector3()
  const inverse=new T.Matrix3(),up=new T.Vector3(0,1,0),centre=new T.Vector3()
  const family=Array.from({length:groups},(_,i)=>({
    id:i,period:1.29+.55*random(),offset:(.6180339*i+.38)%1,cycle:-Infinity,
    start:new T.Vector3(),speed:new T.Vector3(),pieces:[]
  }))
  function launch(group,cycle,planet,rad,orbit){
    group.cycle=cycle
    const {id,start,speed}=group
    seed=(id+133)*99317+cycle*3269
    let best=Infinity
    // Pick only directions on the annulus. Prefer visible, elevated sources;
    // the occasional scattered meteor comes from outside the field of view.
    const familyAngle=(id%4===0?1.6:1)*(random()-.5)
    const target=.59+random()*.32
    for(let i=0;i<39;i++){
      const theta=i*.1611+random()*.041
      const r=orbit*(.557+.158*random())
      candidate.copy(planet).addScaledVector(east,Math.cos(theta)*r).addScaledVector(north,Math.sin(theta)*r)
      const dist=candidate.length()
      candidate.multiplyScalar(1/dist)
      const dp=planet.dot(candidate)
      if(dp>Math.cos(rad)&&dist>dp)continue
      const y=candidate.y
      const yaw=Math.atan2(candidate.x,-candidate.z)
      const score=Math.abs(Math.sin(yaw-.36)-familyAngle)*.58+Math.abs(y-target)+random()*.21
      if(score<best){best=score;start.copy(candidate)}
    }
    if(start.y<.31||best===Infinity){
      // Even when Oron is below the horizon its debris crosses the local sky.
      const bearing=random()*6.283
      start.set(Math.sin(bearing),.64+random()*.7,Math.cos(bearing)).normalize()
    }
    const west=new T.Vector3().crossVectors(up,start).normalize()
    const plunge=new T.Vector3().crossVectors(west,start).normalize()
    speed.copy(west).multiplyScalar(.35+.43*random()).addScaledVector(plunge,.038+.21*random())
    group.fall=.29+.32*random()
    group.hue=random()>.63?1:random()*.22
    group.power=id%4===0?1.45:.34+random()*.48
    const splitAt=.21+random()*.36
    const width=.0125+.012*group.power
    group.pieces.length=0
    group.pieces.push([0,0,0,0,width,.49,group.power,group.hue])
    for(let j=1;j<fragments;j++){
      const t=j<=3?.65:.24
      const v=west.clone().multiplyScalar(-random()*.27).addScaledVector(plunge,(random()-.44)*.29)
      const u=j<=3?splitAt:splitAt+random()*.49
      // Ablated cinders ignite over a spread of distances. Most immediately
      // fall behind the parent and leave only a very short incandescent path.
      if(j>=7){
        v.addScaledVector(west,-.24*random())
        group.pieces.push([v.x,v.y,v.z,u,.0048+random()*.003,.011+random()*.026,
          group.power*(.18+.31*random()),random()*.29])
        continue
      }
      group.pieces.push([v.x,v.y,v.z,u,width*(.12+.36*t),(.05+random()*.27)*t,
        group.power*(.25+random()*.56)*t,group.hue*.79+random()*.21])
    }
  }
  return function update(time,surge,vacuum,planet,radius,moonRatio,inertial,rain,day){
    mesh.visible=!vacuum&&surge>.001
    if(!mesh.visible)return
    gain.value=surge*(1.-.78*rain)*(reduced?.34:1)*(1.58+day*1.4)
    inverse.copy(inertial).transpose()
    spin.set(.193565,.945448,.262883).applyMatrix3(inverse).normalize()
    east.crossVectors(spin,planet)
    if(east.lengthSq()<.00001)east.crossVectors(spin,up)
    east.normalize()
    north.crossVectors(spin,east)
    const orbit=centre.copy(planet).addScaledVector(up,moonRatio).length()
    let k=0
    for(const group of family){
      const elapsed=time*(reduced?.34:1)/group.period+group.offset*1.48
      const cycle=Math.floor(elapsed/1.48),age=elapsed-1.48*cycle
      if(group.cycle!==cycle)launch(group,cycle,planet,radius,orbit)
      const {start,speed}=group
      for(const a of group.pieces){
        if(age<a[3]||age>1.15+a[5])continue
        startAge.setXYZW(k,start.x,start.y,start.z,age)
        travel.setXYZW(k,speed.x,speed.y,speed.z,group.fall)
        split.setXYZW(k,a[0],a[1],a[2],a[3])
        size.setXYZW(k,a[4],a[5],a[6],a[7])
        k++
      }
    }
    geometry.instanceCount=k
    startAge.needsUpdate=travel.needsUpdate=split.needsUpdate=size.needsUpdate=true
  }
}
