// Parabolic sheets leave the lip at (-61, islandY + .10, -105). Streaks
// follow flight time rather than distance, so they stretch as they accelerate.
import * as T from 'three'
const stream=`
uniform float time,span,fall,surge,flow,wind;
uniform vec2 slope;
vec3 path(float t,float k,float id){
  float w=sin(id*23.+time*.53+t*16.)*.24+sin(id*3.-t*11.+time*.6)*.21;
  float z=t*fall*(1.87+.15*wind+w*.4+.14*id)+slope.y*span*t*t;
  float x=k*(2.+t*.74+.18*sin(t*13.2+time*1.3)*t)+slope.x*span*t*t+(w+.17*id)*t*2.6;
  x+=sign(k)*abs(k)*t*(.44*sin(k*35.+time*1.51+t*7.)+.42*sin(k*11.+3.*t-time*.44));
  z+=.44*t*sin(23.6*k+time*.83+12.*t);
  float down=span*t*t;
  float twist=surge*t*t*(3.-2.*t);
  x+=sin(8.4*t-time*.37+id*.46)*2.3*twist;
  z+=cos(8.4*t-time*.37+id*.46)*1.6*twist;
  return vec3(x,-down,z);
}`
const vert=stream+`
attribute float branch;
varying vec2 st;
varying vec3 world;
varying float vein;
void main(){
  float k=position.x,t=position.y;
  vec3 p=path(t,k,branch);
  p.z+=position.z*(.36+2.29*t);
  p.y+=sin(t*30.+time+branch)*.13*t;
  st=vec2(k*1.4,t*fall+.081*sin(k*39.)*t);
  vein=branch;
  world=(modelMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const frag=`
uniform float time,flow,fall,surge,sunlit,density;
uniform vec3 skyTint,ray;
uniform sampler2D spray;
varying vec2 st;
varying vec3 world;
varying float vein;
void main(){
  float t=st.y/fall;
  vec2 p=st*vec2(.27,.14)-vec2(vein,flow*.14);
  vec4 v=texture2D(spray,p*.42+vec2(.07*time,vein));
  p.x+=(v.r-.5)*(.02+.08*t);
  vec4 n=texture2D(spray,p*vec2(1.,.64));
  vec4 q=texture2D(spray,p*vec2(3.,1.63)+.21*n.ba);
  float a=n.r*.63+q.g*.37;
  float strand=texture2D(spray,p*vec2(.065,.039)+vec2(.003*time,.0)).r;
  float split=smoothstep(.29,.84,strand+.13*q.r+.1*cos(st.x*31.));
  float foam=smoothstep(.32,.89,a+.21*t-.28*v.b+.093*strand);
  float fade=1.-smoothstep(.18,1.18,t);
  float opacity=clamp(.24+fade*.65+foam*.25-.76*t*t-.32*abs(vein),.0,.95);
  opacity*=smoothstep(.12,.48,a+.26*fade);
  opacity*=mix(1.,.25+.69*split,smoothstep(.015,.3,t))*(.89-.34*abs(vein));
  vec3 eye=normalize(cameraPosition-world);
  vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
  normal=normalize(normal+.37*(q.rbg-.5));
  float shine=pow(abs(dot(reflect(-eye,normal),ray)),36.);
  vec3 clear=vec3(.007,.11,.17)+vec3(.013,.18,.28)*(1.-sunlit+surge);
  vec3 colour=mix(clear,vec3(.8,.955,1.)*(.32+.86*sunlit),foam);
  colour+=shine*sunlit*2.34+surge*vec3(.014,.63,.89)*smoothstep(.62,.94,q.r);
  colour*=.73+.43*strand;
  float wave=pow(.5+.5*sin(6.3*(st.y-flow)+sin(19.*st.x)+vein),9.);
  colour+=vec3(.43,.74,.91)*wave*(.28+.49*split);
  vec3 d=world-cameraPosition;
  colour=mix(skyTint,colour,exp(-density*density*dot(d,d)));
  gl_FragColor=vec4(colour,opacity);
  #include <colorspace_fragment>
}`
const mistVert=stream+`
attribute vec4 seed;
varying vec2 v;
varying float glow;
varying float opacity;
uniform float sunlit;
void main(){
  v=uv*2.-1.;
  float age=fract(seed.x+flow/fall*(.68+.51*seed.w));
  float t=age;
  float fog=step(.69,seed.z);
  vec3 p=path(t,seed.y*2.-1.,(seed.z-.4)*3.);
  vec3 cone=vec3(cos(79.*seed.x),.6*seed.z,sin(79.*seed.x));
  p+=cone*t*t*(1.+seed.w*6.);
  p.x+=t*sin(age*9.+seed.w*23.+time)*(.18+1.71*fog);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  float scale=mix(.022+.041*seed.z,(.52+1.27*age)*(.4+seed.w),fog);
  mv.xy+=v*scale*vec2(1.,mix(2.4,1.,fog));
  opacity=smoothstep(.03,.36,t)*(1.-smoothstep(.74,1.,t))*mix(.81,.072,fog);
  glow=(.15+sunlit+.45*surge)*mix(2.64,.53,fog);
  gl_Position=projectionMatrix*mv;
}`
const mistFrag=`
varying vec2 v;
varying float glow,opacity;
void main(){
  float a=max(0.,1.-dot(v,v));
  gl_FragColor=vec4(vec3(.43,.91,1.)*glow,opacity*a*a);
  #include <colorspace_fragment>
}`
export function createFalls(scene,terrain,low){
  let seed=137
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const bytes=new Uint8Array(256*256*4)
  for(let j=0;j<bytes.length;j++)bytes[j]=rnd()*255
  const spray=new T.DataTexture(bytes,256,256)
  spray.wrapS=spray.wrapT=T.RepeatWrapping
  spray.generateMipmaps=spray.needsUpdate=true
  spray.minFilter=T.LinearMipmapLinearFilter
  spray.magFilter=T.LinearFilter
  const uniforms={spray:{value:spray},slope:{value:new T.Vector2()},skyTint:{value:new T.Color()},ray:{value:new T.Vector3()}}
  for(const k of ['time','span','flow','surge','fall','wind','density','sunlit'])uniforms[k]={value:0}
  const root=new T.Group()
  scene.add(root)
  const count=low?5:10,rows=low?32:58,cols=low?6:11
  const points=[],branch=[],tri=[]
  for(let i=0;i<count;i++){
    const id=i===0?0:rnd()*2-1
    const offset=i===0?0:.84*id
    const radius=i===0?1:.093+rnd()*.15
    const depth=i===0?0:rnd()*.96-.48
    for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
      const n=points.length/3
      points.push(offset+radius*(2*k/cols-1),j/rows,depth)
      branch.push(id)
      if(j*k)tri.push(n-cols-2,n-cols-1,n,n,n-1,n-cols-2)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('branch',new T.Float32BufferAttribute(branch,1))
  g.setIndex(tri)
  const sheets=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}))
  sheets.frustumCulled=false
  const haze=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  haze.instanceCount=low?510:1840
  haze.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:haze.instanceCount*4},rnd),4))
  const plume=new T.Mesh(haze,new T.ShaderMaterial({uniforms,vertexShader:mistVert,fragmentShader:mistFrag,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  plume.frustumCulled=false
  plume.renderOrder=2
  root.add(sheets,plume)
  const bottom=terrain.height(-61,-95)
  return function falls(s,dt){
    root.position.set(-61,s.islandY+.1,-105.12)
    const u=uniforms
    u.span.value=Math.max(4,root.position.y-bottom)
    u.time.value=s.time
    u.flow.value+=dt*(1.-2.19*s.surge)
    u.surge.value=s.surge
    u.wind.value=s.wind
    u.slope.value.set(s.accel.x,s.accel.z).multiplyScalar(.46/Math.max(.64,-s.accel.y))
    u.fall.value=Math.sqrt(2*u.span.value/Math.max(.85,-s.accel.y))
    u.density.value=scene.fog.density
    u.skyTint.value.copy(s.fogColor)
    u.ray.value.copy(s.sun)
    u.sunlit.value=.14+.65*s.day+.25*s.planetGlow
  }
}
