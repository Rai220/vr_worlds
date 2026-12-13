/* Particles live in the same coordinate space as the pavements. Wrapping is outside the visible radius. */
const StreetWeather = (() => {
  const glintVS = `
layout(location=0) in vec3 origin;
layout(location=1) in vec3 color;
layout(location=2) in vec2 amount;
uniform bool isLed;
uniform sampler2D sceneDepth;
out vec3 radiance;
out float core;
void main(){
 vec3 p=origin;float s=amount.x;
 radiance=color;
 if(isLed){
  p=firShift(p);
  s=color.x;
  radiance=texelFetch(mats,ivec2(1,int(color.y+.5)),0).rgb;
  radiance*=flarePulse(origin);
 }
 vec3 v=localOf(p);
 vec4 clip=projectV(v);
 if(v.z<=.03||abs(clip.x)>clip.w*1.18||abs(clip.y)>clip.w*1.18){
  gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;return;
 }
 vec2 screen=clip.xy/clip.w*.5+.5;
 float frontier=depthZ(textureLod(sceneDepth,screen,0.).r);
 float fade=1.-smoothstep(s*.87+.024+.0005*v.z,s*1.8+.108+.002*v.z,v.z-frontier);
 float px=s*lens.y*resolution.y/v.z;
 if(isLed){
  core=clamp(px,.63,57.);
  radiance*=fade*sat(px*1.06+.053);
  gl_PointSize=min(79.,core*3.42);
 }else{
  core=clamp(px,1.,100.);
  radiance*=fade*min(1.,.13+px*.14)*(.85+.18*log2(1.+amount.y));
  gl_PointSize=min(206.,core*5.7);
 }
 gl_Position=clip;
}
`;
  const glintFS = `
in vec3 radiance;in float core;out vec4 frag;uniform bool isLed;
void main(){
 float r=length(gl_PointCoord*2.-1.);
 if(r>=1.)discard;
 float f=isLed?.89*exp(-r*r*23.)+.017*exp(-r*r*5.):
  1.19*exp(-r*r*62.)+.095*exp(-r*r*5.);
 frag=vec4(radiance*f*(1.-r*r),0.);
}
`;
  const snowVS = `
layout(location=0) in vec4 seed;
layout(location=1) in vec4 style;
uniform int layer;
uniform vec3 region;
out vec4 flake;out vec3 streak;
out float distZ;
void main(){
 float phase=style.r*6.283;
 float vel=.58+style.g*.92;
 float follow=.77+.33*style.b;
 // Independent flutter, global drifting wind and small turbulent vortices.
 float x=tm*(.9+.74*seed.w)+phase;
 vec2 swirl=vec2(sin(x)+.21*cos(2.3*x),cos(x*.721+phase)+.31*sin(x*1.75));
 vec2 base=seed.xy*region.xy+air.xy*follow+swirl*(.097+.131*seed.w+.067*air.z);
 vec2 delta=mod(base-eye.xy+region.xy*.5,region.xy)-region.xy*.5;
 vec2 xy=delta+eye.xy;
 float z=mod(seed.z*region.z-tm*vel,region.z);
 if(layer==3)z=groundHeight(xy)+.065+style.a*.37+.106*sin(phase+x);
 vec3 p=vec3(xy,z);
 vec3 v=localOf(p);
 vec4 projected=projectV(v);
 if(v.z<.14||abs(projected.x)>projected.w*1.14||abs(projected.y)>projected.w*1.14){
  gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;return;
 }
 float len=length(p-eye);
 float opacity=smoothstep(.28,.94,len)*(1.-smoothstep(.402,.493,max(abs(delta.x/region.x),abs(delta.y/region.y))));
 if(layer!=3){
  opacity*=smoothstep(0.,.081,z-groundHeight(xy))*(1.-smoothstep(.79,1.,z/region.z));
  if(z<5.9&&xy.y>-.45&&xy.y<51.63&&abs(xy.x)>8.23&&abs(xy.x)<28.)opacity=0.;
  if(z<5.45&&length(xy-tree)<1.36-.217*z)opacity=0.;
  if(layer==1)opacity*=smoothstep(3.,9.,len);
  if(layer==2)opacity*=smoothstep(12.,24.,len);
 }else opacity*=sat((air.z-.77)*1.38)*(.25+.75*smoothstep(.5,.9,noise(xy*.48-air.xy*.31)));
 opacity*=sat(air.w*1.95);
 vec3 velocity=vec3(breeze*follow+vec2(cos(x),-sin(x*.721+phase))*.28,-vel);
 if(layer==3)velocity=vec3(breeze*(1.+style.a),.21*cos(x));
 vec3 camVelocity=velocity*basis;
 vec2 deriv=(camVelocity.xy-v.xy*camVelocity.z/v.z);
 float pix=.5*resolution.y*lens.y/v.z;
 float rad=(.0021+.0058*style.b*style.b)*mix(1.,1.22,seed.w);
 float blur=sat((1.65-len)*.79)*min(13.,resolution.y*.0088);
 float radius=clamp(pix*rad+blur,.64,15.);
 float motion=min(12.,length(deriv)*pix*(.007+.009*seed.w));
 vec2 md=normalize(deriv+vec2(.00001,.0));
 float size=min(63.,4.7*radius+2.*motion);
 gl_PointSize=size;
 streak=vec3(md,motion/size);
 vec3 lit=spill(xy);
 vec3 shine=(vec3(.772,.825,.93)+.715*min(lit,vec3(1.5)));
 // The illuminated canopy and the shop windows also light the falling snow.
 float ferris=length(p-vec3(tree,2.97));
 shine+=vec3(.99,.58,.15)*exp(-.293*ferris*ferris);
 float coeff=clamp(pix*rad+.205,.13,.94);
 float after=(.24+.48*style.a)*opacity*coeff/(1.+blur*.36);
 after*=layer==3?.58:(layer==2?.56:.905);
 flake=vec4(shine,after);
 distZ=v.z;
 gl_Position=projected;
}
`;
  const snowFS = `
in vec4 flake;in vec3 streak;in float distZ;
out vec4 frag;uniform sampler2D sceneDepth;
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 float mask=smoothstep(-.019,.083,depthZ(texture(sceneDepth,uv).r)-distZ);
 vec2 p=(gl_PointCoord-.5)*vec2(1.,-1.);
 float pos=clamp(dot(p,streak.xy),-.42*streak.z,.42*streak.z);
 float d=length(p-pos*streak.xy);
 float a=exp(-d*d*(29.+94.*streak.z))*flake.a*mask;
 if(a<.005)discard;
 frag=vec4(flake.rgb,a);
}
`;
  const blurFS = `
in vec2 fuv;out vec4 frag;
uniform sampler2D inputImg;
uniform vec2 stepSize;uniform float threshold;
void main(){
 vec3 col=texture(inputImg,fuv).rgb*.227027;
 col+=(texture(inputImg,fuv+stepSize*1.384615).rgb+texture(inputImg,fuv-stepSize*1.384615).rgb)*.316216;
 col+=(texture(inputImg,fuv+stepSize*3.230769).rgb+texture(inputImg,fuv-stepSize*3.230769).rgb)*.070270;
 if(threshold>0.)col*=smoothstep(.66,1.67,max(max(col.r,col.g),col.b));
 frag=vec4(min(vec3(14.),col),1);
}
`;
  const postFS = `
in vec2 fuv;out vec4 frag;
uniform sampler2D raw,smallGlow,wideGlow,grade;
uniform float bloom,exposure,headset;
vec3 agx(vec3 c){
 vec3 idx=clamp(log2(1.+max(c,vec3(0.))*32.)*.1,0.,1.)*47.;
 float iz=floor(idx.z);
 vec2 coord=vec2((48.*idx.y+idx.x+.5)/2304.,(47.-iz+.5)/48.);
 // Atlas: x = r + g*48. Manual interpolation along the non-contiguous G axis.
 coord.x=(48.*floor(idx.y)+idx.x+.5)/2304.;
 vec2 D=vec2(1./48.,0.);
 vec3 a=mix(texture(grade,coord).rgb,texture(grade,coord+D).rgb,fract(idx.y));
 vec3 b=mix(texture(grade,coord-D.yx).rgb,texture(grade,coord-D.yx+D).rgb,fract(idx.y));
 return mix(a,b,fract(idx.z));
}
float lum(vec3 c){return dot(c,vec3(.213,.715,.072));}
void main(){
 vec2 step0=1./resolution;
 vec4 tapped=texture(raw,fuv);
 vec3 center=tapped.rgb;
 // Edge-adaptive spatial filtering for the slim handrails and window frames.
 vec3 a=texture(raw,fuv+step0*vec2(-.91,-.91)).rgb;
 vec3 b=texture(raw,fuv+step0*vec2(.91,-.91)).rgb;
 vec3 c=texture(raw,fuv+step0*vec2(-.91,.91)).rgb;
 vec3 d=texture(raw,fuv+step0*vec2(.91,.91)).rgb;
 vec2 dir=vec2(lum(c+d-a-b),lum(a+c-b-d));
 float k=smoothstep(.03,.413,length(dir));
 dir=dir/(dot(abs(dir),vec2(1.))+.041)*step0;
 vec3 along=(texture(raw,fuv+dir*.61).rgb+texture(raw,fuv-dir*.61).rgb)*.5;
 vec3 col=mix(center,along,mix(.52,.24,headset)*k);
 vec3 g=texture(smallGlow,fuv).rgb*.152+texture(wideGlow,fuv).rgb*.135;
 col+=g*bloom;
 vec2 delta=fuv-.5;
 col*=1.02-.167*dot(delta,delta);
 // Preserve deliberately flat sRGB artwork through the scene's film transform.
 vec3 outColor=mix(clamp(mix(center,along,.38*k),0.,1.),agx(col*exposure),tapped.a);
 float grain=(hash2(gl_FragCoord.xy)-.5)*.0093*(1.-headset);
 frag=vec4(outColor+grain,1.);
}
`;
  return { glintVS, glintFS, snowVS, snowFS, blurFS, postFS };
})();
