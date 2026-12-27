import {observatory} from './observatory.js'
import * as T from 'three'
import {createSky} from './sky.js'
import {axis,RAD} from './physics.js'

// A volume of lattice values, rather than an equirectangular map, keeps the
// islands, clouds and city networks continuous at both poles and the dateline.
function field(seed){
  const data=new Uint8Array(64**3*4)
  for(let j=0;j<data.length;j++){
    seed=(1664525*seed+1013904223)>>>0
    data[j]=seed>>>24
  }
  const m=new T.Data3DTexture(data,64,64,64)
  m.wrapS=m.wrapT=m.wrapR=T.RepeatWrapping
  m.magFilter=T.LinearFilter
  m.minFilter=T.LinearMipmapLinearFilter
  m.generateMipmaps=true
  m.needsUpdate=true
  return m
}

const vertexShader=`
varying vec3 ray;
void main(){
  ray=position;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
  gl_Position=clip.xyww;
}`
const fragmentShader=`
precision highp sampler3D;
uniform sampler3D lattice;
uniform vec3 solar,oron;
uniform mat3 body;
uniform float heightRatio,clock,rainbow,cloudRatio;
varying vec3 ray;
vec4 noise3(vec3 x){return texture(lattice,x/64.)-.5;}
const mat3 rot=mat3(.80,.60,0.,-.36,.48,.80,.48,-.64,.60);
float fbm(vec3 p){
  float f=0.,w=.62;
  for(int i=0;i<OCTAVES;i++){
    f+=noise3(p).x*w;
    p=rot*p*2.07;
    w*=.51;
  }
  return f;
}
float relief(vec3 p){
  vec3 q=p*4.9;
  q+=noise3(q*1.4).yzw*.58+noise3(q*3.3).zwy*.16;
  float f=.0,w=.34;
  for(int i=0;i<OCTAVES;i++){
    float l=abs(noise3(q).g);
    f+=(.229-l)*w;
    q=rot*q*2.19;w*=.57;
  }
  return f;
}
float weather(vec3 p){
  vec3 belt=p*6.7+vec3(.006*clock,0.,0.);
  vec3 current=noise3(belt*1.41).wyz;
  vec3 q=belt*2.21+current*1.61+noise3(belt*4.83).wyz*.27;
  // The bands shear in opposite directions around the eye of a vortex.
  vec2 vort=p.xz-vec2(-.145,-.305);
  float r=length(vort);
  float spin=2.8*exp(-r*12.);
  vec2 eddy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*vort;
  q.xz+=16.*(eddy-vort);
  float arm=cos(atan(eddy.y,eddy.x)*4.+r*59.-.019*clock);
  float whirl=(.24+.094*arm)*exp(-r*7.5)-.41*exp(-r*156.);
  float n=fbm(q)*.62+.24*fbm(q*5.8)+.18*current.y;
  n+=.14*sin(17.*p.x+2.*sin(13.*p.z))+whirl;
  return smoothstep(.015,.34,n)+.31*smoothstep(-.12,.39,fbm(q*1.16+7.));
}
float spark(vec3 p){
  vec3 cells=p*2010.;
  vec3 key=floor(cells);
  vec3 rng=textureLod(lattice,(key+.5)/64.,0.).xyz;
  vec3 delta=fract(cells)-(.18+.64*rng);
  float dd=dot(delta,delta);
  return exp(-dd*31.)*step(.38,rng.g);
}
vec3 landscape(vec3 n,vec3 view,vec3 sun,vec3 bounce){
  vec3 p=body*n;
  float base=fbm(p*4.2+.055*noise3(p*39.).xyz);
  float rock=relief(p*1.58);
  float h=.33*base+.32*fbm(p*8.8)+.20*fbm(p*22.)+.10*fbm(p*109.)+rock-.025;
  float coast=smoothstep(-.002,.004,h);
  float delta=max(.00015,min(.0015,length(fwidth(p))*.8));
  vec3 east=normalize(cross(vec3(.08,.21,1.),p)),north=cross(p,east);
  float dh1=relief((p+east*delta)*1.58)-rock;
  float dh2=relief((p+north*delta)*1.58)-rock;
  vec3 slope=normalize(p-(dh1*east+dh2*north)*.028/delta);
  float ice=smoothstep(.092,.17,rock+.29*h+.026*fbm(p*145.)+.24*pow(abs(p.x),6.));
  float scatter=fbm(p*89.)*.5+.5;
  vec3 land=mix(vec3(.025,.071,.067),vec3(.225,.169,.093),smoothstep(-.22,.23,base+.52*rock));
  land=mix(land,vec3(.42,.301,.166),.58*exp(-abs(h)*138.));
  land=mix(land,vec3(.71,.88,.99),ice);
  land*=clamp(.76+rock*2.18+.43*scatter,.45,1.42);
  vec3 sea=mix(vec3(.004,.031,.091),vec3(.0,.118,.21),scatter*scatter);
  sea=mix(sea,vec3(.033,.415,.39),.84*exp(-abs(h)*82.));
  float sunlit=dot(n,sun),skyLight=smoothstep(-.16,.16,sunlit);
  float ndl=max(0.,mix(sunlit,dot(body*sun,slope),coast));
  float reflected=max(0.,dot(n,bounce));
  vec3 warm=mix(vec3(1.,.34,.092),vec3(1.1,1.05,1.0),smoothstep(-.015,.45,sunlit));
  vec3 ambient=vec3(.053,.086,.175)*(.19+.84*skyLight)+vec3(.059,.054,.091)*reflected;
  vec3 diffuse=mix(sea,land,coast);
  float spec=max(0.,dot(sun,reflect(view,n)));
  float glint=(pow(spec,180.)*.94+pow(spec,30.)*.14)*(.52+scatter);
  vec3 ocean=warm*glint*(1.-coast)*skyLight;
  vec3 lit=diffuse*(ambient+warm*ndl*1.83)+ocean;
  // Sparse settlements follow the length of the coast and river valleys.
  float towns=smoothstep(.065,.27,fbm(p*64.)+.077*scatter)*exp(-max(0.,h)*24.);
  float roads=pow(1.-abs(noise3(p*286.).b)*2.,24.);
  vec3 townsRGB=mix(vec3(1.,.39,.052),vec3(.32,.93,1.),step(.11,noise3(p*87.).b));
  lit+=townsRGB*(.054+roads*.35+spark(p)*2.7)*towns*coast*(1.-skyLight)*(1.-ice);
  // The elevated cloud deck has its own ray intersection and casts into the ocean.
  vec3 q=body*normalize(n-view*cloudRatio/max(.11,-dot(n,view)));
  float cloudy=weather(q);
  float shade=weather(q+body*sun*.006);
  float rim=max(.0,cloudy-shade);
  vec3 silver=vec3(.63,.76,.97)*(.064+.11*reflected+.15*skyLight)+warm*(max(.0,sunlit)*1.28+rim*1.04)*skyLight;
  silver*=.62+.39*cloudy+.12*fbm(q*610.);
  lit*=1.-.62*shade*skyLight;
  lit=mix(lit,silver,clamp(.97*cloudy,.0,1.));
  float grazing=pow(1.-max(0.,-dot(n,view)),3.);
  vec3 scatterLight=mix(vec3(.042,.115,.34),vec3(.067,.43,.92),skyLight);
  scatterLight+=vec3(.73,.24,.059)*exp(-abs(sunlit)*19.);
  return mix(lit,scatterLight*(.09+.91*skyLight),.045+.68*grazing);
}
void main(){
  vec3 d=normalize(ray),eye=vec3(0.,1.+heightRatio,0.);
  float b=-dot(eye,d);
  float closest2=dot(eye,eye)-b*b;
  float altitude=sqrt(max(closest2,0.))-1.;
  if(b<=0.||altitude>.073)discard;
  vec3 tangent=normalize(eye+b*d);
  float nl=dot(solar,tangent);
  float day=smoothstep(-.20,.30,nl);
  float dawn=exp(-abs(nl)*13.);
  float phase=pow(max(0.,dot(solar,d)),9.);
  vec3 tint=mix(vec3(.052,.21,.88),vec3(.12,.69,1.44),day)+vec3(1.,.18,.04)*dawn;
  vec3 halo=tint*(.2+.8*day+.6*dawn)*(.51*exp(-abs(altitude)*155.)+.136*exp(-abs(altitude)*49.));
  halo+=vec3(.76,.95,1.)*exp(-abs(altitude-.001)*840.)*(.28+day+.38*phase);
  float beam=pow(max(0.,dot(d,solar)),164.);
  halo+=vec3(1.42,.37,.064)*beam*exp(-abs(altitude)*39.);
  vec3 col=vec3(0.);
  if(altitude<0.){
    vec3 n=normalize(eye+d*(b-sqrt(max(.0,1.-closest2))));
    col=landscape(n,d,solar,oron);
  }
  // Polar curtains sit several scale heights above the twilight limb.
  vec3 wake=body*tangent;
  float x=atan(wake.x,wake.z);
  float wind=sin(x*18.+clock*.125)+.38*sin(x*54.-clock*.32);
  float curtain=exp(-abs(altitude-.014-.0031*wind)*243.);
  float teeth=noise3(vec3(x*177.,2.,clock*.24)).r+.66;
  halo+=mix(vec3(.014,1.,.64),vec3(.63,.15,1.),smoothstep(.01,.025,altitude))*
    rainbow*curtain*teeth*(1.-day)*.72;
  halo*=smoothstep(.0,.25,b)*(1.-smoothstep(.032,.072,altitude));
  float alpha=altitude<0.?1.:max(max(halo.x,halo.y),halo.z);
  gl_FragColor=vec4((col+halo)/max(.001,min(alpha,1.)),min(alpha,1.));
  #include <colorspace_fragment>
}`

export function createGlobe(low,seed){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.3,3000)
  const sky=createSky(scene,low)
  const solar=new T.Vector3(),oron=new T.Vector3()
  const u={lattice:{value:field(seed)},solar:{value:solar},oron:{value:oron},body:{value:new T.Matrix3()},
    heightRatio:{value:.1},clock:{value:0},rainbow:{value:1},cloudRatio:{value:.002}}
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,defines:{OCTAVES:low?4:7},
    uniforms:u,side:T.BackSide,depthWrite:false,transparent:true})
  const planet=new T.Mesh(new T.SphereGeometry(1,36,18),material)
  planet.frustumCulled=false;planet.renderOrder=10001
  scene.add(planet)
  const station=observatory(scene)
  const beam=new T.DirectionalLight(0xffe7ca,4.57)
  const night=new T.DirectionalLight(0x71caff,2.34)
  scene.add(beam,beam.target,night,night.target,new T.HemisphereLight(0xb4d6ff,0x558df2,.84))
  beam.castShadow=true
  Object.assign(beam.shadow.camera,{left:-87,right:87,bottom:-87,top:87,near:1,far:460})
  beam.shadow.camera.updateProjectionMatrix()
  beam.shadow.mapSize.setScalar(low?512:2048)
  beam.shadow.normalBias=.17;beam.shadow.bias=-.00026
  const position=new T.Vector3(),rot=new T.Matrix4(),col=new T.Color(0xffdaac)
  function draw(renderer,optics,s,o,aspect,t,view,stereo=null){
    const {yaw,pitch,range,altitude,longitude,roll}=view
    camera.aspect=aspect
    camera.zoom=view.zoom||1
    camera.fov=aspect<1?74:61
    camera.updateProjectionMatrix()
    camera.position.set(0,0,0)
    camera.rotation.set(pitch,-yaw,roll,'YXZ')
    camera.updateMatrixWorld()
    // Use a separate local tangent frame above the rotating surface. Reconstruct
    // the vector from the planet centre, then subtract the elevated observer.
    const r=o.R*.001
    const dist=o.Rp/Math.sin(s.radius)
    oron.copy(s.planet).multiplyScalar(dist)
    oron.y+=o.R
    oron.applyAxisAngle(axis,-longitude)
    oron.y-=o.R+altitude*1000
    const radius=Math.asin(Math.min(.995,o.Rp/oron.length()))
    const ratio=o.R/oron.length()
    oron.normalize()
    solar.copy(s.sun).applyAxisAngle(axis,-longitude)
    u.body.value.setFromMatrix4(rot.makeRotationAxis(axis,longitude))
    u.clock.value=t
    u.heightRatio.value=altitude/r
    u.cloudRatio.value=10/r
    u.rainbow.value=.52+.48*s.surge
    sky({...s,vacuum:true,planet:oron,sun:solar,radius,moonRatio:ratio,stellar:s.stellar-longitude})
    position.set(-66+Math.sin(.083*t)*22,-33+Math.sin(.059*t)*8,-range)
    if(!stereo)position.x*=T.MathUtils.smoothstep(aspect,.35,1.25)*.8+.2
    station(t,position)
    beam.position.copy(position).addScaledVector(solar,199)
    beam.target.position.copy(position)
    night.position.copy(position).addScaledVector(oron,200)
    night.target.position.copy(position)
    const visible=solar.y>=-Math.sqrt(1.-1./(1.+u.heightRatio.value)**2)
    beam.intensity=visible?5.24:0
    const orbitState={...s,sun:solar,starTint:col,visibleStar:+visible,day:.38,rain:0,space:true}
    if(stereo)stereo.draw(scene,orbitState)
    else if(optics)optics.draw(scene,camera,orbitState)
    else renderer.render(scene,camera)
  }
  return {scene,camera,draw}
}
