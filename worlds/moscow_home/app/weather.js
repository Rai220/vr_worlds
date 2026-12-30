/* Particles live in the same coordinate space as the pavements. Wrapping is outside the visible radius.
   The screen passes that follow the opaque scene are here too: air and occlusion, bloom, display. */
const StreetWeather = (() => {
  const glintVS = `
layout(location=0) in vec3 origin;
layout(location=1) in vec3 color;
layout(location=2) in vec2 amount;
uniform bool isLed;
uniform float floorZ; // above -9: drawn below the pavement, against a real depth buffer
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
 bool mirrored=floorZ>-9.;
 if(v.z<=.03||abs(clip.x)>clip.w*1.18||abs(clip.y)>clip.w*1.18||(mirrored&&p.z<floorZ)){
  gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;return;
 }
 float fade=1.;
 if(!mirrored){
  vec2 screen=clip.xy/clip.w*.5+.5;
  float frontier=depthZ(textureLod(sceneDepth,screen,0.).r);
  fade=1.-smoothstep(s*.87+.024+.0005*v.z,s*1.8+.108+.002*v.z,v.z-frontier);
 }else clip.z-=.0004*clip.w;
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
  1.19*exp(-r*r*62.)+.080*exp(-r*r*5.4);
 frag=vec4(radiance*f*(1.-r*r),0.);
}
`;
  const snowVS = `
layout(location=0) in vec4 seed;
layout(location=1) in vec4 style;
uniform int layer;
uniform vec3 region;
out vec4 flake;out vec3 streak;
out float distZ;out float disc;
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
 // Focus rests on the street. Flakes right in front of the eyes open into soft discs.
 float blur=min(resolution.y*.0145,resolution.y*.0062*max(0.,1./len-.40));
 float size0=pix*rad;
 float radius=clamp(size0+blur,.64,19.);
 float motion=min(12.,length(deriv)*pix*(.007+.009*seed.w));
 vec2 md=normalize(deriv+vec2(.00001,.0));
 float size=min(63.,4.7*radius+2.*motion);
 gl_PointSize=size;
 streak=vec3(md,motion/size);
 disc=smoothstep(.45,.85,blur/(size0+blur+.0001));
 vec3 lit=spill(xy);
 vec3 shine=(vec3(.772,.825,.93)+.715*min(lit,vec3(1.5)));
 // The illuminated canopy and the shop windows also light the falling snow.
 float ferris=length(p-vec3(tree,2.97));
 shine+=vec3(.99,.58,.15)*exp(-.293*ferris*ferris);
 // The closest street lamp comes from a small grid kept next to the materials.
 ivec2 cell=ivec2(floor((xy+48.)*.5));
 if(cell.x>=0&&cell.x<48&&cell.y>=0&&cell.y<72){
  vec4 lamp=texelFetch(mats,ivec2(4+cell.x,cell.y),0);
  vec3 to=lamp.xyz-p;float q=dot(to,to);
  float ahead=sat(dot(to,p-eye)*inversesqrt(q*len*len+.001));
  shine+=vec3(1.,.90,.74)*lamp.w*(.45+1.5*ahead*ahead*ahead)/(q+.9)*smoothstep(.25,-.35,p.z-lamp.z);
 }
 shine+=flashTint*2./(1.+dot(p-flashAt.xyz,p-flashAt.xyz)*flashAt.w);
 float coeff=clamp(size0+.205,.13,.94);
 float after=(.24+.48*style.a)*opacity*coeff/(1.+blur*.30+blur*blur*.028);
 after*=layer==3?.58:(layer==2?.56:.905);
 flake=vec4(shine,after);
 distZ=v.z;
 gl_Position=projected;
}
`;
  const snowFS = `
in vec4 flake;in vec3 streak;in float distZ;in float disc;
out vec4 frag;uniform sampler2D sceneDepth;
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 float mask=smoothstep(-.019,.083,depthZ(texture(sceneDepth,uv).r)-distZ);
 vec2 p=(gl_PointCoord-.5)*vec2(1.,-1.);
 float pos=clamp(dot(p,streak.xy),-.42*streak.z,.42*streak.z);
 float d=length(p-pos*streak.xy);
 float crisp=exp(-d*d*(29.+94.*streak.z));
 float open=smoothstep(.36,.24,d)*(.72+.6*d);
 float a=mix(crisp,open,disc)*flake.a*mask;
 if(a<.005)discard;
 frag=vec4(flake.rgb,a);
}
`;
  /* Half resolution: ambient occlusion from the resolved depth, and light scattered by
     falling snow around the closest lamps. Depth travels along for the edge-aware filter. */
  const airFS = `
in vec2 fuv;out vec4 frag;
uniform sampler2D sceneDepth;
uniform ivec2 depthSize;
uniform int rich;
uniform vec4 lampAt[8];
uniform vec3 lampTint[8];
vec3 at(vec2 uv,float z){return vec3((uv*2.-1.-projShift)/lens*z,z);}
float zAt(ivec2 q){return depthZ(texelFetch(sceneDepth,clamp(q,ivec2(0),depthSize-1),0).r);}
void main(){
 ivec2 q=ivec2(gl_FragCoord.xy)*2;
 vec2 inv=1./vec2(depthSize);
 vec2 uv=(vec2(q)+.5)*inv;
 float z=zAt(q),ao=1.;
 vec3 P=at(uv,z);
 int cell=(q.x/2&3)+(q.y/2&3)*4;
 float turn=float((cell*7+cell/4*3)&15)/16.;
 if(z<90.){
  float a=zAt(q-ivec2(2,0)),b=zAt(q+ivec2(2,0)),c=zAt(q-ivec2(0,2)),d=zAt(q+ivec2(0,2));
  vec3 dx=abs(a-z)<abs(b-z)?P-at(uv-vec2(2.,0.)*inv,a):at(uv+vec2(2.,0.)*inv,b)-P;
  vec3 dy=abs(c-z)<abs(d-z)?P-at(uv-vec2(0.,2.)*inv,c):at(uv+vec2(0.,2.)*inv,d)-P;
  vec3 N=normalize(cross(dx,dy));if(dot(N,P)>0.)N=-N;
  const float R=.62;
  float reach=min(R*.5*lens.y*float(depthSize.y)/z,.085*float(depthSize.y));
  float world=reach*z/(.5*lens.y*float(depthSize.y));
  int count=rich>1?12:7;
  float sum=0.;
  for(int i=0;i<count;i++){
   float k=(float(i)+turn*.9+.12)/float(count),an=(turn+float(i)*.381966)*6.2831853;
   vec2 o=vec2(cos(an),sin(an))*reach*k;
   ivec2 s=q+ivec2(o);
   vec3 e=at((vec2(s)+.5)*inv,zAt(s))-P;
   float l=dot(e,e);
   sum+=max(0.,dot(e,N)-.012-.0016*z)/(l+.004)*max(0.,1.-l/(world*world*1.6))*sqrt(l+.0004);
  }
  ao=1.-sat(sum*(1.55/float(count)))*(1.-smoothstep(45.,90.,z));
  ao=ao*ao*.35+ao*.65;
 }
 // Closed form of the light scattered between the eye and the surface, one lamp at a time.
 vec3 ray=(basis*vec3((uv*2.-1.-projShift)/lens,1.));
 float unit=length(ray),end=min(z,400.)*unit;ray/=unit;
 float haze=0.;
 for(int i=0;i<8;i++){
  vec3 o=lampAt[i].xyz-eye;
  float b=dot(o,ray),h=sqrt(max(dot(o,o)-b*b,0.)+.05);
  float t=clamp(b,0.,end),drop=lampAt[i].z-(eye.z+ray.z*t);
  // Shades cut the light above the lamp, the cone opens downwards.
  float cone=smoothstep(-.35,.30,drop)*exp(-max(drop,0.)*.33)*smoothstep(1.35,.2,h/(.62+max(drop,0.)*.75));
  haze+=lampAt[i].w*cone*(atan((end-b)/h)+atan(b/h))/h;
 }
 float grit=(float(cell)+.5)/16.-.5;
 float far1=sat(log2(1.+z)*.125);
 frag=vec4(ao,sat(sqrt(haze*air.w*.0125)+grit/255.),floor(far1*255.)/255.,fract(far1*255.));
}
`;
  const airBlurFS = `
in vec2 fuv;out vec4 frag;
uniform sampler2D raw;
void main(){
 ivec2 q=ivec2(gl_FragCoord.xy),top=textureSize(raw,0)-1;
 vec4 c=texelFetch(raw,q,0);
 float z=exp2((c.z+c.w/255.)*8.),sum=0.;vec2 mean=vec2(0.);
 // The 4x4 window matches the 4x4 pattern of the sampling angles and cancels it.
 for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){
  vec4 s=texelFetch(raw,clamp(q+ivec2(x,y),ivec2(0),top),0);
  float w=max(.0,1.-abs(exp2((s.z+s.w/255.)*8.)-z)/(z*.045+.04))+.0001;
  mean+=s.xy*w;sum+=w;
 }
 frag=vec4(mean/sum,c.zw);
}
`;
  /* From the encoded multisample image to linear light, with occlusion and lit air. */
  const composeFS = `
in vec2 fuv;out vec4 frag;
uniform sampler2D raw,sceneDepth,half1;
uniform int smoothing,lit;
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 along(vec2 px){
 // Edge smoothing for devices and headsets that draw a single sample.
 vec3 m=textureLod(raw,fuv,0.).rgb;
 float nw=lum(textureLod(raw,fuv+vec2(-1.,-1.)*px,0.).rgb),ne=lum(textureLod(raw,fuv+vec2(1.,-1.)*px,0.).rgb);
 float sw=lum(textureLod(raw,fuv+vec2(-1.,1.)*px,0.).rgb),se=lum(textureLod(raw,fuv+vec2(1.,1.)*px,0.).rgb);
 float l=lum(m),lo=min(l,min(min(nw,ne),min(sw,se))),hi=max(l,max(max(nw,ne),max(sw,se)));
 if(hi-lo<max(.035,hi*.10))return m;
 vec2 dir=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));
 float cut=1./(min(abs(dir.x),abs(dir.y))+max((nw+ne+sw+se)*.03,.008));
 dir=clamp(dir*cut,-8.,8.)*px;
 vec3 a=.5*(textureLod(raw,fuv-dir/6.,0.).rgb+textureLod(raw,fuv+dir/6.,0.).rgb);
 vec3 b=a*.5+.25*(textureLod(raw,fuv-dir*.5,0.).rgb+textureLod(raw,fuv+dir*.5,0.).rgb);
 float lb=lum(b);
 return lb<lo||lb>hi?a:b;
}
void main(){
 vec4 s=texelFetch(raw,ivec2(gl_FragCoord.xy),0);
 vec3 c=decodeScene(smoothing>0?along(1./resolution):s.rgb);
 if(lit>0){
  vec2 size=vec2(textureSize(half1,0)),q=gl_FragCoord.xy*.5+.25,f=fract(q);
  ivec2 b=ivec2(floor(q)),top=ivec2(size)-1;
  float z=depthZ(texelFetch(sceneDepth,ivec2(gl_FragCoord.xy),0).r),sum=0.;
  vec2 mean=vec2(0.);
  for(int y=0;y<2;y++)for(int x=0;x<2;x++){
   vec4 t=texelFetch(half1,clamp(b+ivec2(x,y),ivec2(0),top),0);
   float w=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y);
   w=(w+.02)*(max(0.,1.-abs(exp2((t.z+t.w/255.)*8.)-1.-z)/(z*.06+.05))+.002);
   mean+=t.xy*w;sum+=w;
  }
  mean/=sum;
  c*=mix(1.,mean.x,.92*s.a);
  c+=vec3(1.,.91,.79)*mean.y*mean.y;
 }
 frag=vec4(c,1.);
}
`;
  // Exact 4x4 box from four bilinear taps, so small lights keep their energy while moving.
  const shrinkFS = `
in vec2 fuv;out vec4 frag;
uniform sampler2D raw;
uniform vec2 stepSize;uniform float threshold;
vec3 tap(vec2 o){
 vec3 c=min(textureLod(raw,fuv+o*stepSize,0.).rgb,vec3(24.));
 if(threshold>0.)c*=smoothstep(.62,1.75,max(max(c.r,c.g),c.b));
 return c;
}
void main(){
 vec3 a=tap(vec2(-1.,-1.)),b=tap(vec2(1.,-1.)),c=tap(vec2(-1.,1.)),d=tap(vec2(1.,1.));
 frag=vec4((a+b+c+d)*.25,1.);
}
`;
  const blurFS = `
in vec2 fuv;out vec4 frag;
uniform sampler2D raw,wider;
uniform vec2 stepSize;uniform float carry;
void main(){
 vec3 col=textureLod(raw,fuv,0.).rgb*.227027;
 col+=(textureLod(raw,fuv+stepSize*1.384615,0.).rgb+textureLod(raw,fuv-stepSize*1.384615,0.).rgb)*.316216;
 col+=(textureLod(raw,fuv+stepSize*3.230769,0.).rgb+textureLod(raw,fuv-stepSize*3.230769,0.).rgb)*.070270;
 if(carry>0.)col+=textureLod(wider,fuv,0.).rgb*carry;
 frag=vec4(col,1.);
}
`;
  const postFS = `
in vec2 fuv;out vec4 frag;
uniform sampler2D raw,glow;
uniform highp sampler3D grade;
uniform float bloom,exposure,headset,sharpen,stretch;
uniform vec2 inputSize;
vec3 agx(vec3 c){
 return texture(grade,(clamp(log2(1.+max(c,vec3(0.))*32.)*.1,0.,1.)*47.+.5)/48.).rgb;
}
float top(vec3 c){return max(c.r,max(c.g,c.b));}
vec3 bend(vec3 c){return c/(1.+top(c));}
vec3 tapBend(vec2 uv){return bend(textureLod(raw,uv,0.).rgb);}
// Catmull-Rom in five taps for a drawing smaller than the window.
vec3 enlarge(vec2 uv){
 vec2 p=uv*inputSize,m=floor(p-.5)+.5,f=p-m;
 vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
 vec2 w=w1+w2,t0=(m-1.)/inputSize,t1=(m+w2/w)/inputSize,t3=(m+2.)/inputSize;
 vec3 c=tapBend(vec2(t1.x,t0.y))*w.x*w0.y+tapBend(vec2(t0.x,t1.y))*w0.x*w.y+tapBend(t1)*w.x*w.y
  +tapBend(vec2(t3.x,t1.y))*w3.x*w.y+tapBend(vec2(t1.x,t3.y))*w.x*w3.y;
 return max(c/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y),vec3(0.));
}
void main(){
 vec2 px=1./inputSize;
 vec3 e=stretch>1.01?enlarge(fuv):tapBend(fuv);
 // Contrast-adaptive sharpening on display-like values, limited to the neighbourhood:
 // textures gain detail, bright lamps get no dark rings.
 vec3 a=tapBend(fuv+vec2(0.,-px.y)),b=tapBend(fuv+vec2(-px.x,0.)),c=tapBend(fuv+vec2(px.x,0.)),d=tapBend(fuv+vec2(0.,px.y));
 vec3 lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));
 float room=sqrt(sat(min(top(lo),1.-top(hi))/max(top(hi),.0001)));
 float w=-room*sharpen;
 vec3 s=clamp((e+(a+b+c+d)*w)/(1.+4.*w),lo,hi);
 vec3 col=s/max(1.-top(s),.02);
 col+=textureLod(glow,fuv,0.).rgb*bloom;
 vec2 delta=fuv-.5;
 col*=1.02-.167*dot(delta,delta);
 vec3 outColor=agx(col*exposure);
 // Triangular dither hides the last bit of 8-bit gradients in the sky.
 float g0=hash2(gl_FragCoord.xy),g1=hash2(gl_FragCoord.yx+61.7);
 frag=vec4(outColor+(g0+g1-1.)*mix(.0052,.0030,headset),1.);
}
`;
  return {
    glintVS,
    glintFS,
    snowVS,
    snowFS,
    airFS,
    airBlurFS,
    composeFS,
    shrinkFS,
    blurFS,
    postFS,
  };
})();
