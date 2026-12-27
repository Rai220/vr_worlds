// A third-resolution, depth-limited single scattering integral in world space.
// The shadow sampler is the same PCF depth comparison used on the forest floor.
import * as T from 'three'
const integral=`
precision highp sampler2DShadow;
uniform sampler2D depths;
uniform sampler2DShadow lightDepth;
uniform mat4 invProjection,eyeWorld,lightView;
uniform vec3 source,hue;
uniform float clock,day,storm,power,tide;
varying vec2 uv0;

float fogShadow(vec3 p){
  vec3 q=(lightView*vec4(p,1.)).xyz;
  if(any(lessThan(q,vec3(.001)))||any(greaterThan(q,vec3(.999))))return 1.;
  return texture(lightDepth,q);
}
void main(){
  float ndc=texture2D(depths,uv0).x*2.-1.;
  vec4 point=invProjection*vec4(uv0*2.-1.,ndc,1.);
  vec3 v=point.xyz/max(.00001,point.w);
  vec3 direction=mat3(eyeWorld)*normalize(v);
  float distanceToSurface=length(v);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float reach=min(42.,distanceToSurface);
  float phase=clamp(dot(direction,source),-1.,1.);
  float spread=.18+.22*pow(max(0.,phase),4.)+.46*pow(max(0.,phase),13.);
  float dt=reach/18.;
  float tr=1.,light=0.;
  vec3 luminance=vec3(0.);
  for(int j=0;j<18;j++){
    vec3 p=eyeWorld[3].xyz+direction*((float(j)+jitter)*dt);
    float wet=sin(.67*p.x+.4*p.z-clock*.34)+.5*cos(.56*p.y-1.1*p.z-clock*.17);
    float inValley=1.-smoothstep(5.,24.,p.y);
    float density=(.25+.75*inValley)*(.72+.22*wet)*(.009+.02*storm);
    float optical=dt*density;
    float vis=fogShadow(p);
    light+=tr*optical*vis;
    vec3 fire=p-vec3(2.6,3.71,1.);
    vec3 drop=p-vec3(-3.,4.,-4.);
    float hot=1./(1.+dot(fire,fire)*1.43);
    luminance+=tr*optical*vec3(1.,.278,.049)*2.46*hot*hot;
    if(tide>.001){
      float cyan=1./(1.+dot(drop,drop)*.27);
      luminance+=tr*optical*vec3(.016,1.16,1.86)*1.52*tide*cyan*cyan;
    }
    tr*=max(0.,1.-optical);
  }
  float ambient=1.-tr;
  vec3 bounce=mix(vec3(.019,.054,.129),vec3(.11,.149,.162),day);
  vec3 result=luminance+ambient*bounce*.28+light*hue*spread*power;
  // The painterly sky already contains the distant atmosphere.
  float sky=1.-.78*smoothstep(69.,470.,distanceToSurface);
  gl_FragColor=vec4(result*sky,ambient*sky);
}`
export function createScattering(vertexShader,image){
  const buffer=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  const u={depths:{value:image.depthTexture},lightDepth:{value:null},
    invProjection:{value:null},eyeWorld:{value:null},lightView:{value:null},
    source:{value:new T.Vector3()},hue:{value:new T.Color()},clock:{value:0},day:{value:0},
    power:{value:0},tide:{value:0},storm:{value:0}}
  const material=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader:integral,
    depthWrite:false,depthTest:false})
  function setup(s,camera,width,height){
    if(s.space||!s.key?.shadow.map?.depthTexture)return false
    buffer.setSize(Math.ceil(width/3),Math.ceil(height/3))
    const k=s.key
    u.lightDepth.value=k.shadow.map.depthTexture
    u.lightView.value=k.shadow.matrix
    u.invProjection.value=camera.projectionMatrixInverse
    u.eyeWorld.value=camera.matrixWorld
    u.source.value.subVectors(k.position,k.target.position).normalize()
    u.hue.value.copy(k.color)
    u.clock.value=s.time
    u.day.value=s.day
    u.power.value=Math.min(1.4,.22*k.intensity)
    u.storm.value=Math.max(s.mist,s.rain*.68)
    u.tide.value=s.surge
    return true
  }
  return {buffer,material,setup,dispose(){material.dispose();buffer.dispose()}}
}
