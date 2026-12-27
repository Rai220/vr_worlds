import {createTides} from './tide.js'
import {createShore, waveMap, waveField} from './shore.js'
import * as T from 'three'
import {clamp, horizon} from './physics.js'

// A single moving plane per basin. Find its intercept from the conserved volume
// above a sample grid of the actual bowl. The first sloshing mode is underdamped.
export function createBasin(pool, height, resolution=45) {
  const samples=[]
  let volume=0
  for (let i=0;i<resolution;i++) for(let j=0;j<resolution;j++){
    const x=(2*(i+.5)/resolution-1)*(pool.r+1.6), z=(2*(j+.5)/resolution-1)*(pool.r+1.6)
    if(Math.hypot(x,z)>pool.r+1.6)continue
    const h=height(pool.x+x,pool.z+z)-pool.y
    samples.push(x*horizon.x+z*horizon.z,h)
    volume+=Math.max(0,-h)
  }
  let last=100,rate=0
  const b={...pool,slope:0,offset:0,volume,
    level(x,z){ return pool.y+b.offset+b.slope*((x-pool.x)*horizon.x+(z-pool.z)*horizon.z) },
    integral(s,h){
      let sum=0
      for(let i=0;i<samples.length;i+=2)sum+=Math.max(0,h+s*samples[i]-samples[i+1])
      return sum
    },
    update(target,g,dt){
      // Spillway approximation beyond the stable range of these small basins.
      target=clamp(target,-.22,.22)
      if(last===100)b.slope=target
      const k=1.84/pool.r, w2=g*k*Math.tanh(k*1.2)
      rate+=((target-b.slope)*w2-rate*.8*Math.sqrt(w2))*dt
      b.slope=clamp(b.slope+dt*rate,-.225,.225)
      if(Math.abs(last-b.slope)<.00005)return
      last=b.slope
      let lo=-3,hi=1
      for(let i=0;i<17;i++){
        const mid=(lo+hi)*.5
        if(b.integral(last,mid)>volume)hi=mid
        else lo=mid
      }
      b.offset=(lo+hi)*.5
    }
  }
  return b
}

const vs=`
#include <common>
#ifndef ECONOMY
#include <shadowmap_pars_vertex>
#endif
attribute float bed;
uniform vec2 tilt;
uniform float level;
${waveField}
uniform mat4 reflection;
varying vec4 proj;
varying vec3 world;
varying vec2 gradient;
varying float depth;
varying float splash;
void main(){
  vec3 p=position;
  float h=level+dot(p.xz,tilt);
  vec2 pos=p.xz+modelMatrix[3].xz;
  float w=waveHeight(pos,gradient,splash);
  p.y=h+w;
  world=(modelMatrix*vec4(p,1.)).xyz;
  depth=world.y-bed;
  #ifndef ECONOMY
  vec4 worldPosition=vec4(world,1.);
  vec3 transformedNormal=mat3(viewMatrix)*normalize(vec3(-tilt.x,1.,-tilt.y));
  #include <shadowmap_vertex>
  #endif
  proj=reflection*vec4(world,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const fs=`
#include <common>
#ifndef ECONOMY
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
#include <shadowmask_pars_fragment>
#else
float getShadowMask(){return 1.;}
#endif
varying vec4 proj;
varying vec3 world;
varying vec2 gradient;
varying float depth;
varying float splash;
uniform sampler2D mirror, floorMap, waves;
uniform vec3 sunlight, haze, beamColor, reflectedDir, lake;
uniform float reflectedPower, invWidth, night, fogDensity;
uniform float rise, response, flow;
uniform vec3 impact;
uniform vec2 streamStart[3];
uniform vec2 tilt;
uniform float clock, wind, reflected, day, rain;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec4 floorAt(vec2 p){ return texture2D(floorMap,.5+p*invWidth); }
// Small schooling swimmers. Test the refracted ray against each body in its
// own frame, and intersect the fins at their actual depth below the surface.
// Both eyes and all pixels share the same poses computed on the simulation step.
uniform vec4 swimmer[SCHOOL], swimming[SCHOOL];
vec3 shoal(vec3 water,vec3 origin,vec3 ray,float limit,float caustic){
  for(int i=0;i<SCHOOL;i++){
    vec4 fish=swimmer[i];
    vec3 q=origin-fish.xyz;
    float along=-dot(q,ray);
    vec3 closest=q+along*ray;
    if(along<0.||along>limit||dot(closest,closest)>3.8*fish.w*fish.w)continue;
    vec4 f=swimming[i];
    mat2 turn=mat2(f.x,-f.y,f.y,f.x);
    q.xz=turn*q.xz;
    q/=fish.w;
    vec3 d=ray;
    d.xz=turn*ray.xz;
    vec2 fin=q.xz-d.xz*(q.y/d.y);
    // Long forked tail bends with the last third of the spine.
    float tail=-fin.x-.69;
    float sideways=abs(fin.y-tail*f.z*.45);
    float wing=abs(fin.y);
    bool caudal=tail>0.&&sideways<.059+tail*.41&&tail<.65+sideways*.95;
    bool pectoral=wing>.13&&wing<.54&&abs(fin.x+.84*wing-.32)<(.56-wing)*.41;
    vec3 tint=mix(vec3(1.,.17,.015),vec3(1.,.66,.038),f.w);
    vec3 albedo=tint;
    float opacity=(caudal||pectoral)?.76:0.;
    vec3 scale=vec3(1.,2.56,4.);
    vec3 a=q*scale, b=d*scale;
    float B=dot(a,b), A=dot(b,b);
    float det=B*B-A*(dot(a,a)-1.);
    if(det>0.){
      vec3 hit=q+d*((-B-sqrt(det))/A);
      vec3 normal=normalize(hit*scale*scale);
      float stripe=.5+.5*sin(11.*hit.x+2.1*cos(hit.z*11.)+float(i)*1.9);
      float shine=pow(max(dot(normal,-d),0.),6.);
      albedo=mix(tint,vec3(1.,.89,.58),smoothstep(.73,.94,stripe)*.87);
      albedo*=.44+.72*normal.y+.62*shine;
      float eye=distance(vec2(hit.x,abs(hit.z)),vec2(.68,.16));
      if(eye<.083)albedo*=eye<.061?.055:1.45;
      opacity=1.;
    }
    if(opacity>0.){
      vec3 lit=albedo*(.38+1.08*day+caustic*.34)+tint*night*.54;
      vec3 absorb=exp(-vec3(1.32,.67,.53)*along);
      water=mix(water,lit,absorb*opacity);
      limit=along;
    }
  }
  return water;
}
void main(){
  if(depth < -.055)discard;
  vec2 p=world.xz, local=p-lake.xz;
  float t=clock;
  vec3 eye=cameraPosition-world;
  float dist=length(eye);
  vec3 v=eye/dist;
  float chop=.093+.01*wind;
  vec4 cap=texture2D(waves,p*vec2(.384,.58)-t*vec2(.117,.069));
  vec4 crossSea=texture2D(waves,p.yx*vec2(.81,.39)+t*vec2(-.17,.093));
  vec2 dr=(cap.xy-.5+(crossSea.yx-.5)*.68)*chop;
#ifndef ECONOMY
  dr+=(texture2D(waves,p*1.63-t*vec2(.26,.124)).xy-.5)*chop*.28;
#endif
  // Expanding rings from individual drops.
  if(rain>.01){
    vec2 cell=p*3.5;
    float age=fract(t*1.65+hash(floor(cell))*8.);
    vec2 fromDrop=fract(cell)-.5;
    float wave=length(fromDrop)-age*.45;
    dr+=rain*.11*normalize(fromDrop+vec2(.0001))*sin(wave*52.)*exp(-wave*wave*190.)*(1.-age);
  }
  vec2 slope=tilt+gradient+dr;
  vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
  float NoV=clamp(dot(v,n),0.,1.);
  vec3 sky=mix(haze,vec3(.12,.37,.67)*(.06+.94*day),.56);
  if(reflected>.5){
    vec2 uv=proj.xy/proj.w*.5+.5;
    vec2 shift=(viewMatrix*vec4(slope.x-tilt.x,0.,slope.y-tilt.y,0.)).xy;
    shift+=vec2(0.,dot(slope-tilt,v.xz)*1.34);
    uv+=shift*vec2(.20,-.23);
    sky=texture2D(mirror,clamp(uv,.002,.998)).rgb;
  }

  // Trace the refracted ray into the surveyed bed. Local relief is less
  // smooth than the parabolic bowl, so relax the final height iterations.
  vec3 ray=refract(-v,n,.7502);
  vec2 tangent=ray.xz/max(.18,-ray.y);
  float h=world.y-lake.y;
  float column=max(depth,0.);
  vec4 bed=floorAt(local+column*tangent);
  column=max(0.,h+2.-bed.a*5.);
  bed=floorAt(local+column*tangent);
#ifndef ECONOMY
  for(int i=0;i<3;i++){
    column=mix(column,max(0.,h+2.-bed.a*5.),.62);
    bed=floorAt(local+column*tangent);
  }
#endif
  vec2 point=p+column*tangent;
  float optical=column/max(.18,-ray.y);
  vec2 lightUV=(point+sunlight.xz*column*.57)*.37;
  vec4 a=texture2D(waves,lightUV+t*vec2(-.045,.032)+(cap.rg-.5)*.037);
  vec4 b=texture2D(waves,lightUV.yx*1.24+t*vec2(.054,.016)+(crossSea.rg-.5)*.028);
  float caustic=pow(max(0.,a.b*.95+b.b*.83),2.25)*.87;
  float visibility=getShadowMask();
  vec3 sunlit=beamColor*(.14+.86*visibility)*(.24+.76*max(0.,sunlight.y));
  vec3 bottom=bed.rgb*(vec3(.019,.036,.078)+vec3(.34,.53,.58)*day
    +sunlit*(.82+caustic*2.8)+vec3(.78,.59,.45)*reflectedPower);
  // Red light attenuates fastest. Near the waterline the warm silt and
  // pebbles are visible through just a few centimetres of clear water.
  vec3 transmit=exp(-vec3(2.27,.83,.58)*optical);
  vec3 lagoon=mix(vec3(.013,.35,.33),vec3(.002,.07,.165),smoothstep(0.,2.15,optical));
  lagoon*=vec3(.036,.065,.12)+day*vec3(.84,.94,1.05)+sunlit*.29;
  vec3 col=mix(lagoon,bottom,transmit);
  if(dist<24.&&depth>.092)col=shoal(col,world-lake,ray,optical,caustic);
  float fresnel=.059+.94*pow(1.-NoV,4.);
  float reflection=.18+.09*smoothstep(.3,1.4,optical);
  col=mix(col,sky,mix(fresnel,1.,reflection)*smoothstep(.002,.135,depth));

  // Direct solar glitter and the much broader image of the gas giant.
  vec3 rayOut=reflect(-v,n);
  float spec=max(0.,dot(rayOut,sunlight));
  float glint=pow(spec,1420.)*8.2+pow(spec,135.)*.43+pow(spec,28.)*.087;
  col+=beamColor*glint*visibility;
  col+=vec3(1.,.67,.42)*reflectedPower*pow(max(0.,dot(rayOut,reflectedDir)),24.)*.7;

  float lace=cap.a*.54+crossSea.a*.46;
  float fringe=texture2D(waves,p*.094+t*vec2(-.012,.023)).a;
  float wash=depth-.028*sin(t*2.4+dot(p,vec2(2.8,-1.3)))-.09*(lace-.5);
  float foam=(1.-smoothstep(.015,.125,wash))*smoothstep(.16,.76,lace);
  foam+=smoothstep(.55,.8,lace)*(1.-smoothstep(.03,.36,wash))*.74;
  foam*=.29+.78*smoothstep(.26,.72,fringe);
  foam+=min(1.,splash)*smoothstep(.51,.85,lace)*.53;
  col=mix(col,vec3(.83,.94,.91)*(.025+.75*day+.27*sunlit),clamp(foam*.86,0.,.94));

  // Luminous plankton responds to shoreline shear, rain and the wake of
  // the swimmer. The night cycle is independent of the planet's fill light.
  float energy=exp(-2.9*max(depth,0.))*(.33+.82*cap.b)+splash+.24*rain;
  float sparks=smoothstep(.75,.98,cap.a)*.8+smoothstep(.69,.95,crossSea.a)*.7;
  vec3 glow=mix(vec3(.006,.41,1.),vec3(.016,1.,.78),a.a);
  col+=glow*night*(energy*(.15+sparks*4.2)+.41*foam+.074*caustic);
  // A three-armed luminous vortex marks the jet roots on the sloping water.
  if(rise>.0){
    float d=length(local);
    float pangle=atan(local.y,local.x)-flow;
    float interference=sin(d*12.-clock*4.7+sin(pangle*2.+t));
    float angle=pangle*3.+d*3.7-6.6+.21*interference;
    float churn=0.;
    for(int i=0;i<3;i++){
      float offset=length(local-streamStart[i]);
      float crest=pow(.5+.5*sin(offset*22.-clock*6.+cap.a*2.),4.);
      churn+=exp(-offset*offset*2.6)*(.23+crest);
    }
    float wave=.5+.5*cos(angle+.32*lace);
    float wake=exp(-.29*d*d);
    float filament=pow(wave,14.)+.54*pow(.5+.5*cos(2.*angle),28.);
    col+=rise*vec3(.021,1.32,1.78)*(wake*(.17+filament)+.19*caustic);
    col+=rise*churn*mix(vec3(.08,1.4,1.68),vec3(2.3,1.69,.58),smoothstep(.38,.91,crossSea.a));
    col+=rise*vec3(1.8,.72,.18)*pow(wave,68.)*wake;
    col+=rise*vec3(.07,1.07,1.65)*pow(.5+.5*interference,8.)*exp(-.56*d);
    float impactDistance=length(local-impact.xz)-impact.y*2.27;
    col+=response*vec3(2.3,1.14,.5)*exp(-impactDistance*impactDistance*17.);
    col+=rise*vec3(.04,.64,.92)*foam*(.52+cap.b);
  }
  col=mix(haze,col,exp(-dist*dist*fogDensity*fogDensity));
  gl_FragColor=vec4(col,smoothstep(.001,.225,depth+.065*(lace-.5)+.076*(fringe-.5)));
  #include <colorspace_fragment>
}`

// Two loose groups follow oscillating tracks below the tilted waterline.
// Their heading follows the tangent to the track.
function swim(b,t){
  const {swimmer,swimming}=b.u
  for(let i=0;i<swimmer.value.length;i++){
    const omega=i<4?.32:-.39
    const a=omega*t+.33*i+(i>=4?1.36:0)+b.x*.07
    const phase=1.41*t+i*3.7
    const r=b.r*(i<4?.395:.257)+.19*Math.sin(phase)+.065*(i%3)
    const dr=.19*1.41*Math.cos(phase)
    const x=r*Math.cos(a),z=r*Math.sin(a)*.83
    const vx=dr*Math.cos(a)-omega*z/.83,vz=(dr*Math.sin(a)+omega*x)*.83
    const speed=Math.hypot(vx,vz)
    const y=b.level(x+b.x,z+b.z)-b.y-.31-.082*Math.sin(i+.91*t)
    swimmer.value[i].set(x,y,z,.124+.037*(i%3))
    swimming.value[i].set(vx/speed,vz/speed,Math.sin(t*11+i*3.1),(i%4)/3)
  }
}

export function createWater(scene,terrain,renderer,low) {
  const hdr=!low&&renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(low?384:960,low?256:640,{type:hdr?T.HalfFloatType:T.UnsignedByteType})
  const mirrorCam=new T.PerspectiveCamera(), matrix=new T.Matrix4()
  const ripples=Array.from({length:6},()=>new T.Vector4(0,0,-10,0))
  const group=new T.Group()
  scene.add(group)
  const waves=waveMap(),count=low?4:7
  const basins=terrain.pools.map((pool,index)=>{
    const b=createBasin(pool,terrain.height)
    const geom=new T.BufferGeometry()
    // Regular grid of vertices for waves and shoreline intersections.
    const v=[], beds=[], idx=[], n=low?60:110
    const step=(pool.r+1.6)*2/n
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){
      const x=(i-n/2)*step,z=(j-n/2)*step
      v.push(x,0,z)
      beds.push(terrain.height(x+pool.x,z+pool.z))
      let a=i+j*(n+1)
      if(i<n&&j<n&&Math.hypot(x,z)<pool.r+1.5)idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)
    }
    geom.setAttribute('position',new T.Float32BufferAttribute(v,3))
    geom.setAttribute('bed',new T.Float32BufferAttribute(beds,1))
    geom.setIndex(idx)
    const u={reflection:{value:matrix},mirror:{value:target.texture},tilt:{value:new T.Vector2()},
      wind:{value:1},level:{value:0},clock:{value:0},reflected:{value:0},day:{value:1},rain:{value:0},
      beamColor:{value:new T.Color()},reflectedDir:{value:new T.Vector3()},reflectedPower:{value:0},
      sunlight:{value:new T.Vector3()},haze:{value:new T.Color()},ripples:{value:ripples}}
    u.lake={value:new T.Vector3(pool.x,pool.y,pool.z)}
    u.invWidth={value:.5/(pool.r+1.6)}
    u.night={value:0}
    u.fogDensity={value:.006}
    u.waves={value:waves}
    u.swimmer={value:Array.from({length:count},()=>new T.Vector4())}
    u.swimming={value:Array.from({length:count},()=>new T.Vector4())}
    u.streamStart={value:Array.from({length:3},()=>new T.Vector2())}
    u.rise={value:0}
    u.flow={value:0}
    u.response={value:0}
    u.impact={value:new T.Vector3()}
    u.floorMap={value:createShore(scene,terrain,b,u,index,low)}
    if(!low)Object.assign(u,T.UniformsUtils.clone(T.UniformsLib.lights))
    const mesh=new T.Mesh(geom,new T.ShaderMaterial({
      defines:low?{ECONOMY:1,SCHOOL:count}:{SCHOOL:count},
      lights:!low,uniforms:u,vertexShader:vs,fragmentShader:fs,
      side:T.DoubleSide,transparent:true,forceSinglePass:true
    }))
    mesh.receiveShadow=!low
    mesh.position.set(pool.x,pool.y,pool.z)
    mesh.renderOrder=-1
    group.add(mesh)
    return Object.assign(b,{mesh,u})
  })
  const tides=createTides(scene,basins,renderer,low)
  const point=new T.Vector3(), normal=new T.Vector3(),look=new T.Vector3(),plane=new T.Plane()
  const previousEye=new T.Vector3(),previousRotation=new T.Quaternion()
  let frame=0,prevBasin=null,basin
  function update(s,dt) {
    const c=s.camera
    let near=low?25:43
    basin=null
    for(const b of basins) {
      b.update(s.slope,s.weight,dt)
      const {u}=b
      u.tilt.value.set(horizon.x*b.slope,horizon.z*b.slope)
      u.level.value=b.offset
      u.clock.value=s.time
      u.wind.value=s.wind
      u.day.value=s.skyLight
      u.night.value=(1-s.day)**2*(1-.48*s.planetGlow)
      u.fogDensity.value=scene.fog.density
      u.beamColor.value.copy(s.starTint).multiplyScalar(s.direct*s.exposure*s.sunlight)
      u.reflectedDir.value.copy(s.reflectedDir)
      u.reflectedPower.value=s.planetLight*s.exposure*s.sunlight
      u.rain.value=s.rain
      u.sunlight.value.copy(s.sun)
      u.haze.value.copy(s.fogColor)
      u.reflected.value=0
      const dist=Math.hypot(c.position.x-b.x,c.position.z-b.z)
      if(dist<34)swim(b,s.time)
      if(dist<near){near=dist;basin=b}
    }
    tides(s,dt)
  }
  // Keep one water simulation. Render its reflection immediately before each eye.
  function reflect(c,stereo=false) {
    if(!basin)return
    const b=basin
    b.u.reflected.value=0
    normal.copy(horizon).multiplyScalar(-b.slope); normal.y=1; normal.normalize()
    point.set(b.x,b.y+b.offset,b.z)
    plane.setFromNormalAndCoplanarPoint(normal,point)
    const dist=plane.distanceToPoint(c.position)
    if (dist<.03)return
    b.u.reflected.value=1
    frame++
    // Do not reuse an old frustum during fast panning or a camera cut.
    const stable=previousEye.distanceToSquared(c.position)<.033&&Math.abs(previousRotation.dot(c.quaternion))>.9993
    if (!stereo&&frame%(low?4:2)&&prevBasin===b&&stable)return
    previousEye.copy(c.position)
    previousRotation.copy(c.quaternion)
    prevBasin=stereo?null:b
    // Reflect the view at the moving free surface. Oblique near plane clips the bed.
    mirrorCam.copy(c)
    mirrorCam.layers.set(0)
    mirrorCam.position.addScaledVector(normal,-2*dist)
    mirrorCam.up.set(0,1,0).applyQuaternion(c.quaternion).reflect(normal)
    mirrorCam.lookAt(c.getWorldDirection(look).reflect(normal).add(mirrorCam.position))
    mirrorCam.updateMatrixWorld()
    plane.applyMatrix4(mirrorCam.matrixWorldInverse)
    const clip=new T.Vector4(...plane.normal.toArray(),plane.constant)
    const e=mirrorCam.projectionMatrix.elements
    e[8]*=-1 // The reflected camera's right axis is reversed.
    const corner=new T.Vector4((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14])
    clip.multiplyScalar(2/clip.dot(corner))
    e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
    matrix.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse)
    const shadows=renderer.shadowMap.autoUpdate,previous=renderer.getRenderTarget()
    group.visible=false
    try{
      renderer.shadowMap.autoUpdate=frame===1
      renderer.setRenderTarget(target)
      renderer.render(scene,mirrorCam)
    }finally{
      renderer.setRenderTarget(previous)
      renderer.shadowMap.autoUpdate=shadows
      group.visible=true
    }
  }
  function levelAt(x,z) {
    for(const b of basins)if(Math.hypot(x-b.x,z-b.z)<b.r+1.45)return b.level(x,z)
    return -Infinity
  }
  let index=0
  function splash(x,z,t,size=5) {ripples[index++%ripples.length].set(x,z,t,size)}
  return {update,reflect,basins,levelAt,splash}
}
