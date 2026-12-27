import {createScattering} from './air.js'
// Linear scene light is kept up to the last pass. Downsample it once per scale,
// sharing the filtered pyramid between highlight diffusion and the local contrast filter.
import * as T from 'three'
const vertexShader=`
varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
const filter=`
varying vec2 uv0;
uniform sampler2D image;
uniform vec2 pixel;
uniform float knee;
vec3 tap(vec2 offset){
  vec3 c=max(texture2D(image,uv0+offset*pixel).rgb,0.);
  float l=max(max(c.r,c.g),c.b);
  if(knee>0.)c*=smoothstep(knee*.45,knee*1.55,l);
  return c/(1.+max(0.,l-2.)*.34);
}
void main(){
  // A tent kernel with overlapping bilinear taps keeps tiny lights from flickering.
  vec3 c=tap(vec2(0.))*.25;
  c+=.125*(tap(vec2(1.4,0.))+tap(vec2(-1.4,0.))+tap(vec2(0.,1.4))+tap(vec2(0.,-1.4)));
  c+=.0625*(tap(vec2(1.4))+tap(vec2(-1.4))+tap(vec2(1.4,-1.4))+tap(vec2(-1.4,1.4)));
  gl_FragColor=vec4(c,1.);
}`
const compose=`
varying vec2 uv0;
uniform sampler2D image, depths, glow0, glow1, glow2, glow3;
uniform vec2 pixel, clipDist, sunAt;
uniform float daylight, wet, flare, focal, falloff;
uniform vec3 sunlight;
uniform bool haveAir,space;
uniform sampler2D volume;
float viewZ(vec2 uv){
  float d=texture2D(depths,uv).x;
  return clipDist.x/(1.-d*(1.-clipDist.x/clipDist.y));
}
float horizon(vec2 stepUV,float z,float r){
  float rise=z-viewZ(uv0+stepUV);
  float t=rise*inversesqrt(rise*rise+r*r);
  return t*(1.-smoothstep(.12,.7,abs(rise)));
}
float contact(float z){
  // Opposite samples cancel on flat, sloping surfaces; measure two physical radii.
  if(z>65.)return 1.;
  float sum=0.;
  float base=max(.5,z*.012);
  vec2 dir=vec2(.980785,.19509);
  for(int i=0;i<6;i++){
    float r=clamp((i<3?.095:.39)*base,z*2./focal,z*27./focal);
    vec2 stepUV=dir*r*focal*pixel/z;
    sum+=max(0.,horizon(stepUV,z,r)+horizon(-stepUV,z,r)-.09);
    dir=mat2(.5,.8660254,-.8660254,.5)*dir;
    if(i==2)dir=mat2(.8660254,.5,-.5,.8660254)*dir;
  }
  return exp(-sum*.147*(1.-smoothstep(27.,65.,z)));
}
float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 shafts(float z){
  if(flare<.005)return vec3(0.);
  vec2 dif=sunAt-uv0;
  float distanceToSun=length(dif*vec2(pixel.y/pixel.x,1.));
  float signal=0.,noise=grain(gl_FragCoord.xy);
  for(int i=0;i<16;i++){
    float t=(float(i)+noise)/16.;
    vec2 p=uv0+dif*t*.93;
    float gap=smoothstep(240.,650.,viewZ(p));
    signal+=gap*(1.-.67*t);
  }
  return sunlight*flare*(.006*signal*exp(-distanceToSun*2.4)+.13*exp(-distanceToSun*13.)*smoothstep(1.,350.,z));
}
vec3 film(vec3 c){
  // A soft shoulder preserves the colour of clouds, luminous membranes and fire.
  c=max(vec3(0.),c);
  float hi=max(max(c.x,c.y),c.z);
  float l=dot(c,vec3(.22,.69,.09));
  float knee=.63;
  float over=max(0.,hi-knee);
  vec3 tone=c*((min(hi,knee)+over/(1.+over/(1.-knee)))/max(hi,.00001));
  tone=mix(tone,vec3(1.),.34*smoothstep(1.1,4.,l));
  return tone;
}
void main(){
  vec3 c=texture2D(image,uv0).rgb;
  float z=viewZ(uv0);
  vec3 aura=texture2D(glow0,uv0).rgb*.24+texture2D(glow1,uv0).rgb*.30+
    texture2D(glow2,uv0).rgb*.26+texture2D(glow3,uv0).rgb*.20;
  #ifndef HEADSET
    float ao=contact(z);
    c*=vec3(ao,ao*.93+.07,ao*.82+.18);
    if(haveAir){
      vec4 fog=texture2D(volume,uv0);
      c=c*(1.-.52*fog.a)+fog.rgb;
    }
    c+=shafts(z);
    vec2 v=uv0-.5;
    c*=1.-falloff*smoothstep(.04,.54,dot(v,v));
  #endif
  // Cooler occluded light, warm direct illumination.
  float l=dot(c,vec3(.2126,.7152,.0722));
  float toe=1.-smoothstep(.008,.23,l);
  c*=mix(vec3(1.025,1.0,.965),vec3(.77,.94,1.065),toe*(.68+.32*daylight));
  c=mix(vec3(l),c,1.045);
  c+=aura*mix(.39,.155,daylight)+vec3(.0018,.0032,.005)*(.6+.4*wet);
  if(!space){
    float brightness=dot(c,vec3(.2126,.7152,.0722));
    float shade=1.-smoothstep(.032,.49,brightness);
    c*=mix(vec3(1.036,1.009,.986),vec3(.872,.941,1.),shade*daylight);
    c*=.92+.14*smoothstep(.018,.27,brightness);
  }
  c=film(c*mix(1.08,1.04,daylight));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(grain(gl_FragCoord.xy)-.5)/255.;
}`
function uniforms(values){
  return Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{value:v}]))
}
export function createOptics(renderer,low,headset=false){
  const gl=renderer.getContext()
  if(low||!renderer.extensions.has('EXT_color_buffer_float'))return null
  const available=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)
  const maxSamples=Math.min(4,available?.[0]||0)
  const image=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,samples:headset?0:maxSamples,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const layers=Array.from({length:4},()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}))
  const plane=new T.PlaneGeometry(2,2)
  const flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const pass=(fragmentShader,u,defines={})=>new T.ShaderMaterial({
    uniforms:u,defines,vertexShader,fragmentShader,depthWrite:false,depthTest:false,toneMapped:false
  })
  const fu=uniforms({image:null,pixel:new T.Vector2(),knee:1})
  const cu=uniforms({
    image:image.texture,depths:image.depthTexture,glow0:layers[0].texture,glow1:layers[1].texture,
    glow2:layers[2].texture,glow3:layers[3].texture,pixel:new T.Vector2(),clipDist:new T.Vector2(),
    daylight:1,wet:0,sunAt:new T.Vector2(),sunlight:new T.Color(),flare:0,focal:0,falloff:.21
  })
  const air=headset?null:createScattering(vertexShader,image)
  cu.volume={value:air?.buffer.texture??null}
  cu.haveAir={value:false};cu.space={value:false}
  const blur=pass(filter,fu),finish=pass(compose,cu,headset?{HEADSET:1}:{})
  const quad=new T.Mesh(plane,blur),post=new T.Scene()
  quad.frustumCulled=false
  post.add(quad)
  const sun=new T.Vector3(),screen=new T.Vector2(),gold=new T.Color(1,.55,.19)
  function draw(scene,camera,s,output=null){
    if(output)screen.set(camera.width,camera.height)
    else renderer.getDrawingBufferSize(screen)
    const {x:w,y:h}=screen
    image.setSize(w,h)
    renderer.setRenderTarget(image)
    renderer.render(scene,camera)
    cu.space.value=Boolean(s.space)
    cu.haveAir.value=Boolean(air?.setup(s,camera,w,h))
    if(cu.haveAir.value){
      quad.material=air.material
      renderer.setRenderTarget(air.buffer)
      renderer.render(post,flat)
    }
    let source=image
    quad.material=blur
    for(let i=0;i<layers.length;i++){
      const target=layers[i]
      target.setSize(Math.max(1,source.width>>1),Math.max(1,source.height>>1))
      fu.image.value=source.texture
      fu.pixel.value.set(1/source.width,1/source.height)
      fu.knee.value=i===0?.36+s.day*.49:0
      renderer.setRenderTarget(target)
      renderer.render(post,flat)
      source=target
    }
    const u=cu
    u.pixel.value.set(1/w,1/h)
    u.daylight.value=s.day
    u.wet.value=s.rain
    u.focal.value=camera.projectionMatrix.elements[5]*h*.5
    u.clipDist.value.set(camera.near,camera.far)
    sun.copy(s.sun).transformDirection(camera.matrixWorldInverse)
    const facing=sun.z<0
    if(facing)sun.applyMatrix4(camera.projectionMatrix)
    u.sunAt.value.set(sun.x*.5+.5,sun.y*.5+.5)
    u.flare.value=facing?s.visibleStar*(1-s.rain)*(1-T.MathUtils.smoothstep(Math.max(Math.abs(sun.x),Math.abs(sun.y)),.91,1.06))*T.MathUtils.smoothstep(s.sun.y,0,.085):0
    u.sunlight.value.copy(s.starTint).lerp(gold,.34)
    quad.material=finish
    renderer.setRenderTarget(output)
    renderer.render(post,flat)
  }
  function dispose(){
    air?.dispose()
    for(const resource of [image,...layers,plane,blur,finish])resource.dispose()
  }
  return {draw,dispose}
}
