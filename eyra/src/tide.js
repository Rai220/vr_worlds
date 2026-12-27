// A fantasy tide above each of the four real sloshing planes. The lifted
// water is a visual effect, never a second source of buoyancy or collisions.
import * as T from 'three'

const course=`
uniform float clock, rise, flow, level, span, response;
uniform vec2 tilt;
uniform vec3 impact;
uniform vec4 displacer;
const float turn=6.2831853;
vec2 radial(float a){return vec2(cos(a),sin(a));}


// A probe parts a stream before it hits the pond. At walking speed the
// stream instead gives the observer room. This is evaluated in lake space,
// from one shared pose, independently of the eye drawing the surface.
vec3 deflect(vec3 p){
  vec3 d=p-displacer.xyz;
  float force=abs(displacer.w)*(1.-smoothstep(.04,.93,length(d)));
  return p+force*vec3(d.x,.48*d.y,d.z);
}

// The three jets pinch together, then uncurl at different heights. The
// outer arms open around a hollow into which the central lens rises.
vec3 river(float arm,float t){
  float k=arm*2.094395;
  float wobble=sin(1.24*clock-8.*t+k);
  float strength=1.-.105*arm;
  float a=flow+k+t*(6.45-.64*arm)+.33*sin(7.6*t+.39*clock+k);
  float d=1.8-1.08*pow(max(.0,sin(clamp(t/.64,.0,1.)*3.14159)),1.47)
         +.52*sin(7.8*t-5.3)*smoothstep(.56,1.,t);
  d+=.18*wobble+.14*cos(k+clock*.51+12.*t);
  vec2 p=span*d*radial(a);
  // Curl the tips back into the crown and break the axial symmetry.
  p+=span*(.24*t*radial(k-.68*clock+5.*t)+.61*smoothstep(.72,1.,t)*radial(a+1.83));
  float h=(7.18*t-.415*sin(6.28*t))*strength+.24*wobble*t;
  h+=.105*t*sin(16.*t-clock*1.45+k);
  h-=.48*smoothstep(.91,1.,t);
  float kick=response*exp(-5.*(impact.y-t)*(impact.y-t));
  h+=kick*.27*sin(12.*t-clock*4.2+arm)*smoothstep(.0,.21,t);
  p+=impact.xz*(.14*kick*t);
  float y=level+dot(p,tilt)*(1.-t)+rise*h-.095*(1.-t)-.39*exp(-23.*t)*rise;
  return deflect(vec3(p.x,y,p.y));
}
vec3 pearl(){
  return deflect(vec3(.27*sin(.91*clock),level+rise*(4.53+.31*sin(clock*1.32)),.27*cos(clock*.8)));
}
`

// Parametric water skin. The cross-section is a twisted wet sheet with
// rolling margins. Narrow, detached capillaries wrap around the two edges.
const jetVertex=course+`
attribute vec2 branch;
varying vec3 world, norm;
varying vec4 ribbon;
void main(){
  float t=position.x, theta=position.y;
  float arm=branch.x, lane=branch.y;
  float phi=turn*t*2.-clock*1.8+arm*2.;
  vec3 center=river(arm,t);
  vec3 along=normalize(river(arm,t+.003)-river(arm,t-.003));
  vec3 axis=normalize(cross(along,normalize(vec3(center.x,.0,center.z))));
  vec3 side=cross(axis,along);
  float twist=.92*sin(t*9.6+clock*.75+arm)+.54*sin(1.24*clock-8.*t+2.09*arm);
  vec3 wide=cos(twist)*side+sin(twist)*axis;
  vec3 thin=cos(twist)*axis-sin(twist)*side;
  float l=abs(lane);
  float pulse=.89+.19*sin(phi*1.8)+.16*cos(2.7*phi+theta*2.);
  float pinch=.87+.17*sin(21.*t-clock*2.9+arm*2.);
  float split=1.-smoothstep(.77,1.,t);
  float taper=mix(.13,1.,split)*(1.-smoothstep(.966,1.,t));
  float breakup=smoothstep(.55,.99,t);
  float width=(.435+.25*exp(-t*17.))*(1.-.16*arm)*pinch*taper;
  width*=1.+breakup*(.56*sin(phi*3.71)+.21*cos(phi*6.71));
  width*=smoothstep(0.,.38,rise)*(.72+.28*rise);
  float thickness=.196*taper*pulse*(1.-.18*arm)*smoothstep(.0,.35,rise);
  if(l>.5){
    center+=lane*(wide*(width+.077+.088*cos(phi))+.17*thin*sin(phi))*
             smoothstep(.0,.28,rise);
    float strand=(.031+.028*cos(29.*t-4.61*clock+lane))*taper*smoothstep(.0,.48,rise);
    width=strand;
    thickness=strand;
  }
  float ca=cos(theta), sa=sin(theta);
  float fluid=1.+.093*sin(41.*t-clock*4.+arm+3.*theta)+.055*cos(88.*t-7.*clock+theta*4.);
  vec3 pos=center+fluid*(wide*ca*width+thin*sa*thickness);
  world=(modelMatrix*vec4(pos,1.)).xyz;
  norm=normalize(ca*wide*max(thickness,.0001)+sa*thin*max(width,.0001));
  float strike=max(.0,displacer.w)*(1.-smoothstep(.085,.71,distance(pos,displacer.xyz)));
  ribbon=vec4(t,ca,strike,lane);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

// Shared world-space illumination. A small real cube probe sees the pond,
// terrain, inhabitants, planet and solar disc. It is sampled on each eye's
// reflected ray and on the ray exiting the back of the liquid.
const light=`
uniform samplerCube valley;
uniform sampler2D waves;
uniform vec3 sunlight, beamColor, haze, reflectedDir;
uniform float reflectedPower, probeMix, day, night, fogDensity, clock, rise, response;
varying vec3 world, norm;
vec3 environmentAt(vec3 d){
  vec3 sky=mix(haze,vec3(.018,.124,.32)*(.12+day),smoothstep(.0,.7,d.y));
  vec3 ground=vec3(.032,.13,.087)*(.11+day);
  vec3 ambient=mix(ground,sky,smoothstep(-.22,.04,d.y));
  return mix(ambient,textureCube(valley,d).rgb,probeMix);
}
vec3 glass(vec3 n,vec3 v,float curve,float depth,float structure,float gold){
  float nv=clamp(dot(n,v),.0,1.);
  vec3 ray=reflect(-v,n);
  vec3 inside=refract(-v,n,.75019);
  vec3 back=normalize(n+2.*inside*max(.0,-dot(n,inside)));
  vec3 exitRay=refract(inside,-back,1.333);
  vec3 current=mix(inside,exitRay,curve);
  vec3 transmit=environmentAt(normalize(current));
  vec3 reflection=environmentAt(ray);
  float fresnel=.062+.934*pow(1.-nv,3.54);
  float phase=24.*nv+structure*6.+2.5*sin(clock*.84+world.y);
  vec3 film=.5+.5*cos(phase+vec3(.0,2.0944,4.1888));
  vec3 water=mix(vec3(.002,.27,.53),vec3(.008,.94,.81),structure);
  vec3 absorption=exp(-vec3(2.3,.61,.37)*depth);
  vec3 volume=transmit*absorption+water*(1.-absorption)*(.35+.38*day);
  volume+=vec3(.002,.082,.129)*(.68+.19*night+structure);
  vec3 col=mix(volume,reflection,fresnel);
  col+=film*fresnel*.21+vec3(.0,.19,.26)*structure;
  float beam=max(0.,dot(sunlight,ray));
  float planet=max(.0,dot(reflectedDir,ray));
  col+=beamColor*(10.*pow(beam,440.)+.77*pow(beam,24.));
  col+=vec3(1.,.57,.24)*(.26+reflectedPower)*pow(planet,9.);
  vec3 amber=vec3(2.62,.995,.136);
  col+=amber*gold*(.69+.32*night+.28*response);
  col+=(vec3(.18,.89,1.)+.45*film)*pow(1.-nv,5.)*(1.13+.62*structure);
  return col;
}
vec3 mist(vec3 color,float d){
  return mix(haze,color,exp(-d*d*fogDensity*fogDensity));
}
`

const jetFragment=light+`
varying vec4 ribbon;
void main(){
  vec3 view=cameraPosition-world;
  float dist=length(view);
  vec3 v=view/dist;
  float t=ribbon.x,q=ribbon.y,lane=ribbon.w;
  float k=t*5.-clock*.74;
  vec2 uv=vec2(q*.31,k*.67);
  vec4 detail=texture2D(waves,uv);
  vec4 skin=texture2D(waves,vec2(q*.47+.13*detail.r,k*.38+clock*.23));
  vec3 n=normalize(norm+vec3(detail.r-.5,skin.r-.5,detail.g-.5)*.51);
  if(dot(v,n)<0.)n=-n;
  float net=pow(.62*skin.b+.54*detail.b,2.);
  float vein=sin(k*5.4+q*17.+skin.a*3.6+detail.r);
  float fine=smoothstep(.85,1.,vein);
  float thread=smoothstep(.71,.99,abs(q));
  float warm=step(.5,lane)*.63+.84*thread*smoothstep(.39,.89,skin.a);
  warm+=fine*.31*smoothstep(.35,.94,detail.a);
  vec3 color=glass(n,v,.53,1.43-.61*abs(q),clamp(net+.12*detail.a,.0,1.),warm);
  // An internal shadow moves along the thicker core of the sheet. Gold
  // lines travel along the current, separating into beads towards each tip.
  float spine=exp(-3.2*q*q);
  float fold=.6+.4*sin(q*7.3+k*3.7+.58*sin(k*8.2));
  color*=1.-spine*(.16+.29*fold);
  color+=vec3(1.55,.73,.18)*pow(.5+.5*sin(q*73.+k*5.+detail.a*4.5),23.)*
         smoothstep(.12,.88,fold)*smoothstep(.1,.68,skin.b);
  float rim=1.-clamp(dot(n,v),0.,1.);
  color+=vec3(.009,.37,.61)*(1.+.55*night)*(net+.18*fine+.35*rim);
  color+=vec3(.024,.32,.58)*smoothstep(.65,.94,t)*(.48+net);
  color+=vec3(1.94,.86,.26)*ribbon.z*(.34+1.07*net);
  float spray=smoothstep(.61,.98,t)*smoothstep(.25,.67,skin.a+.38*detail.b);
  if(spray>.77&&abs(lane)<.5)discard;
  float veil=.79+.17*rim+.055*net;
  veil*=smoothstep(.27,.98,dist)*(1.-.76*spray);
  if(veil<.03)discard;
  gl_FragColor=vec4(mist(color,dist),veil);
  #include <colorspace_fragment>
}`

function streams(low){
  const rows=low?88:152,positions=[],branch=[],indices=[]
  for(let arm=0;arm<3;arm++)for(let lane=0;lane<(low?2:3);lane++){
    const sides=lane?(low?4:6):(low?10:16)
    for(let i=0;i<=rows;i++)for(let j=0;j<sides;j++){
      const a=positions.length/3, b=j<sides-1?a+1:a-sides+1
      positions.push(i/rows,j*2*Math.PI/sides,0)
      branch.push(arm,lane===2?-1:lane)
      if(i<rows)indices.push(a,b,b+sides,a,b+sides,a+sides)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('branch',new T.Float32BufferAttribute(branch,2))
  geometry.setIndex(indices)
  return geometry
}

const pearlVertex=course+`
attribute vec4 seeds;
attribute float kind;
varying vec3 world, norm;
varying vec4 lens;
void main(){
  float id=seeds.x, base=seeds.y, offset=seeds.z, weight=seeds.w;
  float a=id*turn+flow;
  float phase=clock*(.77+base*.43)+turn*offset;
  vec3 center;
  float size;
  float axis=1.;
  if(kind<.5){
    center=pearl();
    size=(.768+.073*sin(clock*1.67)+.05*response)*smoothstep(.24,.78,rise);
  }else if(kind<1.5){
    // A tilted orbital family. The large lenses complete an orbit in
    // roughly ten seconds, accompanied by smaller, faster satellites.
    a+=clock*(.21+.35*offset);
    float r=(1.16+1.37*base)*span;
    center=pearl()+vec3(r*cos(a),rise*(.75*sin(a+.41)+1.12*offset-.54),r*sin(a));
    size=.047+.196*pow(weight,3.);
    size*=smoothstep(.28,.76,rise);
  }else if(kind<2.5){
    // Detached drops retain the angular momentum of their parent stream.
    float arm=floor(id*3.);
    float t=fract(base+clock*(.089+.053*weight));
    float travel=.28+.72*t;
    center=river(arm,travel);
    float spread=(.12+offset*.44)*(.54+t);
    center.xz+=span*spread*radial(phase+id*38.);
    center.y+=rise*(.19*sin(phase*1.3)+.65*t*t);
    axis=1.2+.45*cos(phase*2.);
    size=(.014+.105*pow(offset,5.))*smoothstep(.0,.14,t)*(1.-smoothstep(.81,1.,t));
    size*=smoothstep(.04,.73,rise);
  }else if(kind<3.5){
    // Ejected spray follows a falling arc and meets the *current* plane.
    float t=fract(base+clock*(.128+.077*weight));
    float arm=floor(id*3.);
    vec3 tip=river(arm,1.);
    float r=length(tip.xz);
    a=atan(tip.z,tip.x)+1.52*t+.41*sin(phase);
    center.xz=span*radial(a)*mix(r/span,.71+1.93*offset,t);
    center.y=mix(tip.y,level+dot(tilt,center.xz),t*t)+rise*(1.16*weight*t*(1.-t)+.24*sin(phase));

    size=(.016+.136*pow(weight,4.))*smoothstep(.0,.077,t)*(1.-smoothstep(.89,1.,t));
    size*=smoothstep(.08,.79,rise);
    axis=1.+.62*t+.14*cos(phase);
  }else{
    // Spray at the foot of each spiral plus a local crown at the last splash.
    float t=fract(base+clock*(.6+.36*offset));
    vec3 foot=river(floor(id*3.),0.);
    vec2 start=foot.xz;
    float force=rise;
    if(weight>.77){
      start=impact.xz;
      force=response;
    }
    center.xz=start+radial(a)*(t*(.41+1.16*offset)+.19);
    center.y=level+dot(center.xz,tilt)+force*4.*t*(1.-t)*(.2+.82*offset);
    size=(.013+.043*base)*sin(t*3.14159)*smoothstep(.01,.59,force);
    axis=1.29;
  }
  vec3 point=position;
  float breathing=sin(phase*1.6+5.3*point.x+3.*point.z)*cos(point.y*5.-phase);
  float warp=1.+.052*breathing+.043*sin(phase+point.z*3.);
  point.y*=axis;
  // Keep the eye clear when the visitor actually wades into the fountain.
  vec3 pos=center+point*(size*warp);
  world=(modelMatrix*vec4(pos,1.)).xyz;
  norm=normalize(vec3(position.x,position.y/axis,position.z)+.057*vec3(breathing,cos(phase+point.x*4.),sin(phase+point.y*5.)));
  lens=vec4(size,weight,kind,phase);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

const pearlFragment=light+`
varying vec4 lens;
void main(){
  vec3 view=cameraPosition-world;
  float dist=length(view);
  vec3 v=view/dist;
  vec3 n=normalize(norm);
  float nv=clamp(dot(n,v),0.,1.);
  float phase=lens.w;
  float size=lens.x;
  float warm=smoothstep(.765,.918,lens.y);
  float rim=pow(1.-nv,1.56);
  float stroke=sin(n.y*32.+n.x*13.+1.2*cos(n.z*17.-clock)+phase);
  float gold=rim*.63+warm*.112;
  float detail=.17;
  if(size>.082){
    vec4 pattern=texture2D(waves,n.xz*.42+n.y*vec2(.11,.17)+clock*.04);
    n=normalize(n+.06*vec3(pattern.r-.5,pattern.g-.5,pattern.a-.5));
    detail=pattern.b;
    gold+=pow(detail,3.)*.35*smoothstep(.45,.96,stroke);
  }
  vec3 color=glass(n,v,.997,.12+size*.36,detail*.74,gold);
  // Interference at the far meniscus and bright twin internal images.
  float arc=exp(-310.*(nv-.38)*(nv-.38));
  float caustic=pow(max(0.,dot(n,normalize(-v*.48+vec3(.21,-1.,.1)))),9.);
  vec3 lightColor=mix(vec3(.08,1.32,1.78),vec3(2.54,1.16,.16),warm);
  color+=lightColor*(.14*arc+.43*caustic+.16*rim);
  color+=lightColor*night*(.068+detail*.34);
  if(lens.z<.5){
    color*=.67+.25*rim;
    float swirl=n.y*15.+3.*sin(n.x*4.-clock*.82)+n.z*6.+1.75*detail;
    float ribbon=pow(.5+.5*sin(swirl),9.);
    color+=mix(vec3(.01,.65,1.5),vec3(2.5,.87,.06),smoothstep(-.32,.75,n.y))*
           ribbon*(.18+detail)*(.47+.51*night);
  }
  float veil=smoothstep(.21,.69,dist);
  if(veil<.03)discard;
  gl_FragColor=vec4(mist(color,dist),veil*(.86+.14*rim));
  #include <colorspace_fragment>
}`

function droplets(low,coarse){
  const mesh=coarse?new T.SphereGeometry(1,low?7:9,low?5:7):new T.SphereGeometry(1,low?16:30,low?11:20)
  let seed=89011
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(mesh.index)
  geometry.setAttribute('position',mesh.getAttribute('position'))
  const seeds=[],kind=[]
  function add(id,count){
    for(let i=0;i<count;i++){
      seeds.push(rnd(),rnd(),rnd(),rnd())
      kind.push(id)
    }
  }
  if(coarse){
    add(2,low?112:264)
    add(3,low?46:109)
    add(4,low?74:202)
  }else{
    add(0,1)
    add(1,low?14:26)
  }
  geometry.setAttribute('seeds',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
  geometry.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(kind),1))
  geometry.instanceCount=kind.length
  return geometry
}

// Micron spray. These glints are distinct from the much larger, refracting
// droplets, so no second set of sphere meshes is needed for the fine mist.
const sprayVertex=course+`
varying vec3 spark;
uniform float day;
void main(){
  float a=position.x*turn;
  float t=fract(position.z+clock*(.091+.16*position.y));
  float arm=floor(position.x*3.);
  float oscillation=sin(clock*5.4+41.*position.z+19.*position.y);
  float glint=pow(max(0.,oscillation),14.);
  float weight=position.y;
  vec3 p;
  if(weight>.23){
    float along=.13+.87*t;
    p=river(arm,along);
    float swirl=clock*.84+a+position.z*130.;
    float r=(.23+.99*weight*weight)*(.48+t*.74);
    p.xz+=r*radial(swirl);
    p.y+=rise*(.42*sin(t*12.+a)+.38*t*position.z);
  }else{
    p=river(arm,1.);
    float spread=atan(p.z,p.x)+t*1.37;
    float r=length(p.xz)+.88*sin(t*2.8+a);
    p.xz=r*radial(spread);
    p.y=mix(p.y,level+dot(p.xz,tilt),t*t)+rise*t*(1.-t)*2.;
  }
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  float size=(1.1+1.2*position.y+glint*7.7)*projectionMatrix[1][1];
  gl_PointSize=clamp(size*5.3/max(1.,-eye.z),1.,21.);
  spark=mix(vec3(.19,1.76,2.4),vec3(2.65,1.42,.29),smoothstep(.45,.71,position.y));
  spark*=(.39+1.53*glint)*(.7+.29*day)*smoothstep(.0,.14,t)*(1.-smoothstep(.81,1.,t));
  spark*=smoothstep(.54,1.24,-eye.z)*(1.-smoothstep(13.,38.,-eye.z))*smoothstep(.12,.71,rise);
}`
const sprayFragment=`
varying vec3 spark;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r2=dot(p,p);
  float lens=exp(-r2*9.3)+.21*exp(-r2*3.9);
  lens+=.22*exp(-1.53*r2-26.*abs(p.x*p.y))*(1.-smoothstep(.2,1.,r2));
  gl_FragColor=vec4(spark*lens,1.);
  #include <colorspace_fragment>
}`
function sprayPoints(low){
  const v=[]
  for(let i=0;i<(low?410:1120);i++)v.push(i*.61803399%1,i*.2681589%1,i*.3796186%1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  return g
}

// Capture one face at a time, before either eye renders. Every stream sees
// the same world at the same instant. No recursive reflection of the jets.
function probe(scene,renderer,low,root){
  const target=new T.WebGLCubeRenderTarget(low?80:160,{generateMipmaps:false})
  const cube=new T.CubeCamera(.1,1500,target)
  cube.coordinateSystem=renderer.coordinateSystem
  cube.updateCoordinateSystem()
  let focus=null,face=0,next=0,mix=0
  function tick(b,t,dt){
    if(focus!==b){
      face=0;focus=b;mix=0;next=t
    }
    // Wait for the first scene pass to allocate the depth-comparison
    // shadow map before drawing with shadow updates suspended.
    if(!b||!scene.children.some(o=>o.isDirectionalLight&&o.castShadow&&o.shadow.map))return 0
    if(t>=next){
      const previous=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate
      cube.position.set(b.x,b.y+3.76,b.z)
      cube.updateMatrixWorld()
      root.visible=false
      renderer.shadowMap.autoUpdate=false
      try{
        renderer.setRenderTarget(target,face%6)
        renderer.render(scene,cube.children[face%6])
      }finally{
        renderer.setRenderTarget(previous)
        renderer.shadowMap.autoUpdate=shadows
        root.visible=true
      }
      face++
      next=t+(face<6?0:low?.12:.056)
    }
    if(face>=6)mix=Math.min(1,mix+dt*4.)
    return mix
  }
  return {valley:{value:target.texture},tick}
}

export function createTides(scene,basins,renderer,low){
  const root=new T.Group()
  root.name='Великий прилив'
  scene.add(root)
  const env=probe(scene,renderer,low,root)
  const stream=streams(low),beads=droplets(low,false),spray=droplets(low,true),fine=sprayPoints(low)
  for(const geometry of [stream,beads,spray,fine]){
    geometry.boundingSphere=new T.Sphere(new T.Vector3(0,3.9,0),6.4)
  }
  // Across the valley, draw a coarse silhouette and its central lens only.
  const distantJet=low?stream:streams(true)
  const distantLens=droplets(true,false)
  distantLens.instanceCount=1
  distantJet.boundingSphere=distantLens.boundingSphere=stream.boundingSphere
  const states=basins.map((b,index)=>{
    const {u}=b
    const group=new T.Group()
    group.position.set(b.x,b.y,b.z)
    root.add(group)
    const uniforms={
      valley:env.valley,probeMix:{value:0},flow:u.flow,rise:u.rise,
      displacer:{value:new T.Vector4()},
      response:u.response,impact:u.impact,clock:u.clock,level:u.level,tilt:u.tilt,
      span:{value:b.r/4.8},waves:u.waves,day:u.day,night:u.night,haze:u.haze,
      fogDensity:u.fogDensity,sunlight:u.sunlight,beamColor:u.beamColor,
      reflectedDir:u.reflectedDir,reflectedPower:u.reflectedPower
    }
    function add(geometry,vs,fs,order){
      const material=new T.ShaderMaterial({
        uniforms,vertexShader:vs,fragmentShader:fs,
        transparent:true,depthWrite:true,side:T.FrontSide
      })
      const m=new T.Mesh(geometry,material)
      m.renderOrder=order
      group.add(m)
      return m
    }
    const jet=add(stream,jetVertex,jetFragment,1)
    const lenses=add(beads,pearlVertex,pearlFragment,2)
    const mist=add(spray,pearlVertex,pearlFragment,3)
    const sparks=new T.Points(fine,new T.ShaderMaterial({
      uniforms,vertexShader:sprayVertex,fragmentShader:sprayFragment,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false
    }))
    sparks.renderOrder=4
    group.add(sparks)
    return {b,group,index,uniforms,jet,lenses,mist,sparks}
  })
  return function animate(s,dt){
    const requested=T.MathUtils.clamp(s.surge??0,0,1)
    const tide=Math.max(requested,.07*T.MathUtils.smoothstep(s.ease,.8,1.))
    let focus=null,near=low?25:37
    for(const state of states){
      const {b,group,index,uniforms,jet,lenses,mist}=state
      const {u}=b
      const d=s.camera.position.distanceTo(group.position)
      u.flow.value=clockAngle(s.time,index)
      u.rise.value=tide
      if(tide>0){
        // The three inlet positions are the centerlines evaluated at t = 0.
        // The surface and the roots therefore meet even as the lake tilts.
        u.streamStart.value.forEach((start,i)=>{
          const k=i*2*Math.PI/3,t=s.time
          const a=u.flow.value+k+.33*Math.sin(.39*t+k)
          const r=uniforms.span.value*(1.8+.18*Math.sin(1.24*t+k)+.14*Math.cos(k+t*.51))
          start.set(r*Math.cos(a),r*Math.sin(a))
        })
      }
      u.response.value=0
      for(const hit of u.ripples.value){
        const age=s.time-hit.z
        if(age<0||age>2.5)continue
        const dx=hit.x-b.x,dz=hit.y-b.z
        if(dx*dx+dz*dz>(b.r+1.5)**2)continue
        const energy=Math.min(1,hit.w*.117)*Math.exp(-age*1.33)*T.MathUtils.smoothstep(age,0,.083)
        if(energy<=u.response.value)continue
        u.impact.value.set(dx,age,dz)
        u.response.value=energy
      }
      uniforms.probeMix.value=0
      group.visible=(tide>.004||u.response.value>.024)&&d<(low?89:148)
      if(!group.visible)continue
      const obstacle=uniforms.displacer.value,c=s.camera.position
      obstacle.set(c.x-b.x,c.y-b.y,c.z-b.z,-.93)
      const shots=s.walker?.probes
      if(shots)for(let i=shots.length-1;i>=0;i--){
        const shot=shots[i],p=shot.mesh.position
        if(shot.wet||shot.velocity.lengthSq()<.4||p.y<b.y-.45||p.y>b.y+8.42)continue
        if((p.x-b.x)**2+(p.z-b.z)**2>17)continue
        obstacle.set(p.x-b.x,p.y-b.y,p.z-b.z,1.31)
        break
      }
      const distant=d>(low?27:44)
      jet.geometry=distant?distantJet:stream
      lenses.geometry=distant?distantLens:beads
      jet.visible=tide>.004
      lenses.visible=tide>.26
      mist.visible=d<(low?34:62)
      state.sparks.visible=tide>.12&&d<39
      if(tide>.11&&d<near){near=d;focus=state}
    }
    const mix=env.tick(focus?.b??null,s.time,dt)
    if(focus)focus.uniforms.probeMix.value=mix
  }
}

function clockAngle(time,index){
  return time*.32+index*1.69+.13*Math.sin(time*.82)
}
