const GLHEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
const float PI=3.141592653589793;
uniform vec3 eye; uniform mat3 basis;uniform mat4 projection;
uniform float timeS,noon;
vec4 projectP(vec3 p){
 vec3 c=(p-eye)*basis;
 return projection*vec4(c.xy,-c.z,1.);
}
float groundHeight(vec2 p){return 0.;}
float sat(float x){return clamp(x,0.,1.);}
vec3 linearize(vec3 x){return pow(max(x,vec3(0.)),vec3(2.2));}
vec3 mapColor(vec3 c){
 c=max(c,vec3(0.));
 float b=max(max(c.r,c.g),c.b);
 vec3 y=c*(1.35/(.74+.86*b));
 y=mix(y,c*(1.17/(.69+c)),.54);
 // Photographic toe and shoulder in display space, held constant across eyes.
 y=mix(y,vec3(dot(y,vec3(.23,.67,.10))),.067);
 y=pow(y,vec3(.49));
 y=1.102*y-.055;
 y+=.127*(y-.495)*max(vec3(0.),1.-4.*(y-.5)*(y-.5));
 return clamp(y+.014,0.,1.);
}
`;
const WORLD_VS = `
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 tc;
layout(location=3) in vec2 lc;
layout(location=4) in float material;
uniform sampler2D palette;
out vec3 P,N;out vec2 uv,lightUV;
flat out vec4 base,props,other;
flat out vec3 average;
void main(){
 int m=int(material+.1);
 base=texelFetch(palette,ivec2(0,m),0);
 props=texelFetch(palette,ivec2(1,m),0);
 other=texelFetch(palette,ivec2(2,m),0);
 average=texelFetch(palette,ivec2(3,m),0).rgb;
 P=position;N=normal;uv=tc;lightUV=lc;
 if(other.y==9.)P+=eye; // The skyline is anchored at infinity, even during head translation.
 if(other.y==5.){
  float h=sat(1.-P.z/2.7);
  P+=N*(h*h*.014*sin(timeS*1.27+P.x*1.8+P.y*2.28+P.z*.7));
 }else if(other.y==3.){
  P.x+=.0026*uv.y*sin(2.4*P.y+timeS*1.79);
 }
 gl_Position=projectP(P);
}`;
const WORLD_FS = `
in vec3 P,N;in vec2 uv,lightUV;
flat in vec4 base,props,other;
flat in vec3 average;
uniform highp sampler2DArray wood,street,indoorLight;
uniform sampler2D fibres,gloss;
uniform bool hasProbes;
uniform vec3 probes[36];
uniform vec4 lamps[64];
uniform ivec2 lampRange;
uniform int zone;
uniform sampler2D t3,t4,t5,t6,t8,t9,t10,t11,t12,streetLight,reflected;
uniform vec3 dogpos,dogdir,paws[4];uniform vec2 pixelScale;
uniform vec4 clipPlane;
uniform int layer;
out vec4 frag;
vec3 surface(int k,vec2 q,vec2 a,vec2 b){
 if(k<3)return textureGrad(wood,vec3(q,float(k)),a,b).rgb;
 if(k==13)return textureGrad(fibres,q,a,b).rgb;
 if(k==3)return textureGrad(t3,q,a,b).rgb;
 if(k==4)return textureGrad(wood,vec3(q,3.),a,b).rgb;
 if(k==14)return textureGrad(t4,q,a,b).rgb;
 if(k==5)return textureGrad(t5,q,a,b).rgb;
 if(k==6)return textureGrad(t6,q,a,b).rgb;
 if(k==7||k>=15)return textureGrad(street,vec3(q,k==7?0.:float(k-14)),a,b).rgb;
 if(k==12)return textureGrad(t12,q,a,b).rgb;
 if(k==8){
  vec2 otherUV=vec2(lightUV.x,q.y);
  vec3 mainSky=textureGrad(t8,q,a,b).rgb;
  vec3 wing=textureGrad(t9,otherUV,vec2(dFdx(lightUV.x),a.y),vec2(dFdy(lightUV.x),b.y)).rgb;
  // Constant angular size. The real wall, jambs and panes occlude the far cluster.
  vec2 inset=vec2(.5+(lightUV.x-.464)/(.013*3.91),(q.y-.480)/.084);
  vec4 towers=textureGrad(t11,inset,dFdx(inset),dFdy(inset));
  float coverage=(1.-step(.08,q.x))*towers.a*(1.-smoothstep(.676,.896,inset.y))*(1.-lightUV.y);
  coverage*=step(.0,inset.x)*step(inset.x,1.)*step(.0,inset.y);
  vec3 mist=mix(vec3(.874,.651,.52),vec3(.72,.78,.865),noon);
  vec3 city=mix(towers.rgb*.84,mist,.36);
  return mix(mix(wing,mainSky,lightUV.y),city,coverage);
 }
 return textureGrad(t10,q,a,b).rgb;
}
vec3 outdoors(vec3 c,vec2 q) {
 float v=q.y;
 vec3 zenith=vec3(.235,.491,.833);
 vec3 daySky=mix(vec3(.844,.913,.992),zenith,smoothstep(-.49,.456,.452-v));
 daySky=mix(daySky,vec3(.17,.39,.749),smoothstep(.01,.93,-v));
 float luma=dot(c,vec3(.22,.66,.12));
 float cloud=max(0.,luma-(.76+.092*v));
 daySky+=cloud*vec3(.71,.58,.46);
 float warmth=smoothstep(.06,.345,c.r-c.b);
 vec3 city=c*vec3(.98,1.055,1.061);
 city=mix(city,vec3(luma)*vec3(.915,1.,1.086),.67*warmth);
 float edge=smoothstep(.493,.561,v);
 float darkTower=1.-smoothstep(.59,.776,luma);
 edge=max(edge,smoothstep(.386,.452,v)*darkTower);
 float sun=length((vec2(lightUV.x,v)-vec2(.729,.490))*vec2(3.,1.));
 float glow=(1.-smoothstep(.019,.096,sun))*(1.-lightUV.y);
 daySky-=cloud*glow*vec3(.71,.58,.46);
 edge*=1.-glow*(1.-smoothstep(.539,.553,v));
 vec3 day=mix(daySky,city,edge);
 vec3 dusk=mix(c,vec3(.48,.625,.842),1.-smoothstep(-.12,.11,v));
 dusk=mix(dusk,vec3(.248,.414,.687),smoothstep(.02,.91,-v));
 return min(vec3(1.),mix(dusk,day,noon)*vec3(1.037,1.022,1.016)+.009);
}
float wReflection(vec3 a,vec3 v,vec3 u,vec3 size,float blur) {
 // rectangular aperture, including a broad suggestion of the sash
 float t=(size.x-a.x)/(v.x+.000001);
 vec2 hit=a.yz+t*v.yz-vec2(size.y,1.674);
 vec2 halfSize=vec2(size.z,.901);
 float b=.018+blur*max(.5,abs(t));
 vec2 d=1.-smoothstep(halfSize-vec2(b*.9),halfSize+vec2(b*.9),abs(hit));
 float bar=min(abs(abs(hit.x)-size.z/3.),abs(hit.y+.45));
 return float(t>.01)*d.x*d.y*(1.-.56*(1.-smoothstep(0.,.042,bar))*max(0.,1.-4.*b));
}
vec3 windowLight(vec3 p,vec3 v,float rough){
 float b=rough*rough*.499;
 float a=0.;
 if(p.y>.97&&p.x<1.09){
   a=wReflection(p.yxz,v.yxz,p,vec3(5.98,-1.11,1.39),b)
    +wReflection(p,v,p,vec3(-4.71,4.33,1.445),b);
 }else if(p.x<-.28){
   a=wReflection(p,v,p,vec3(-4.71,p.y< -2.5?-4.085:-.685,.98),b);
 }else if(p.x>1.&&p.y>1.98){
   a=wReflection(p.yxz,v.yxz,p,vec3(5.98,2.66,1.033),b);
 }
 vec3 col=mix(vec3(.07,.063,.057),vec3(.302,.281,.27),smoothstep(-.44,.54,v.z));
 col+=a*mix(vec3(1.96,1.75,1.59),vec3(2.28,2.57,3.06),noon);
 col+=.11*pow(sat(1.-abs(v.z)),22.);
 return col;
}
vec3 sampleProbe(int i,vec3 p,vec3 ray,float rough){
  // Project the reflected ray onto the room enclosure before sampling.
  vec3 origin=probes[3*i],lo=probes[3*i+1],hi=probes[3*i+2];
  vec3 from=clamp(p,lo+.018,hi-.018);
  vec3 t=(mix(lo,hi,step(vec3(0.),ray))-from)/(ray+vec3(.0000001));
  vec3 d=from+ray*max(.01,min(t.x,min(t.y,t.z)))-origin;
  vec3 a=abs(d); vec2 st;float f;
  if(a.x>=max(a.y,a.z)){
    f=d.x>0.?0.:1.;
    st=vec2(d.x>0.?-d.y:d.y,-d.z)/a.x;
  }else if(a.y>a.z){
    f=d.y>0.?2.:3.;
    st=vec2(d.y>0.?d.x:-d.x,-d.z)/a.y;
  }else{
    f=d.z>0.?4.:5.;
    st=vec2(d.x,d.z>0.?d.y:-d.y)/max(a.z,.0001);
  }
  // At least a 32 px apron on all sides for the filtered reflection.
  vec2 tc=(vec2(f,float(i))+.5+.375*st)/12.;
  float lod=min(5.,.32+rough*7.95);
  vec3 scene=mix(textureLod(gloss,tc,lod).rgb,textureLod(gloss,tc+vec2(.5,0.),lod).rgb,noon);
  vec3 r=linearize(scene);
  return r/(1.54-1.22*r);
}
vec3 environment(vec3 p,vec3 r,float rough){
  vec3 indirect=windowLight(p,r,rough);
  if(!hasProbes)return indirect;
  int probe=zone+1;
  if(zone==0)probe=p.x>-.84?1:p.y>4.02&&p.x>-2.39?11:0;
  if(zone==3&&p.y<2.05)probe=10;
  if(zone==7&&p.y< -2.4&&p.x>1.64)probe=9;
  vec3 glossy=sampleProbe(probe,p,r,rough);
  return glossy*(.96-.15*rough)+indirect*(.07+.17*rough);
}
vec3 perturb(vec3 n,vec3 dpdx,vec3 dpdy,float h){
  // Surface gradient of a scalar height field in world metres.
  vec3 r1=cross(dpdy,n),r2=cross(n,dpdx);
  float det=dot(dpdx,r1);
  vec3 g=(r1*dFdx(h)+r2*dFdy(h))*sign(det)/max(.000000001,abs(det));
  return normalize(n-g*min(1.,.31/max(.00001,length(g))));
}
vec3 polish(vec3 p,vec3 N,vec3 V,float rough,vec3 f0){
  vec3 add=vec3(0.);
  float NoV=max(.05,dot(N,V)),a=rough*rough;
  for(int i=0;i<lampRange.y;i++){
    int j=2*(lampRange.x+i);
    vec4 source=lamps[j];
    vec3 delta=source.xyz-p;
    float dist2=dot(delta,delta)+.003;
    vec3 L=delta*inversesqrt(dist2);
    float NoL=dot(N,L);
    if(NoL<.001||L.z<=.003)continue;
    vec3 H=normalize(L+V);
    float NoH=sat(dot(N,H));
    float area=source.w*source.w/(dist2+source.w*source.w);
    float a2=clamp(a*a+area*.49,.0005,.92);
    float d=1.-NoH*NoH*(1.-a2);
    float D=a2/(PI*d*d);
    float vis=.5/(NoL*sqrt(NoV*NoV*(1.-a2)+a2)+NoV*sqrt(NoL*NoL*(1.-a2)+a2));
    vec3 F=mix(f0,vec3(1.),pow(1.-sat(dot(V,H)),5.));
    add+=lamps[j+1].rgb*F*(D*vis*NoL*(.15+.85*L.z)/(dist2+.035));
  }
  return min(vec3(6.),add*2.26);
}
float footShadow(vec3 p){
 if(p.z>.135||distance(p.xy,dogpos.xy)>1.35)return 1.;
 vec2 d=p.xy-dogpos.xy;
 vec2 e=vec2(dot(d,dogdir.yx*vec2(1.,-1.)),dot(d,dogdir.xy));
 float b=.526*exp(-dot(e*vec2(4.44,2.41),e*vec2(4.44,2.41)));
 vec2 away=d-vec2(.126,-.083);
 b+=.177*exp(-dot(away,away)*5.36);
 for(int i=0;i<4;i++){
  vec2 diff=(p.xy-paws[i].xy)*vec2(1.0);
  float dist=dot(diff,diff);
  b+=(.63*exp(-dist*513.)+.32*exp(-dist*107.))*exp(-18.*max(0.,paws[i].z));
 }
 vec2 headShadow=e-vec2(.006,.48);
 b+=.21*exp(-dot(headShadow*vec2(5.8,6.),headShadow*vec2(5.8,6.)));
 return 1.-min(.918,b)*(1.-smoothstep(.02,.135,p.z));
}
void main(){
 if(dot(vec4(P,1.),clipPlane)<.0002 && layer!=3)discard;
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 vec3 n=normalize(N),V=normalize(eye-P);
 if(dot(n,V)<0.)n=-n;
 float k=props.x,metal=props.y,em=props.z,rough=base.a;
 vec3 s=k>=0.?surface(int(k+.1),uv,dx,dy):vec3(1.);
 if(k==14.&&textureGrad(t4,uv,dx,dy).a<.45)discard;
 // Leave the original grape and fruit pigments on the milky insert.
 if(other.y==10.&&s.b>.692)discard;
 if(layer==3){
  frag=vec4(outdoors(s,uv),1.);
  return;
 }
 if(layer==2){
   float distanceM=length(eye-P);
   if(k==18.&&textureGrad(street,vec3(uv,4.),dx,dy).a<.438)discard;
   vec3 shade=textureLod(streetLight,lightUV,0.).rgb;
   vec3 col=(k>=0.?s:vec3(1.))*base.rgb;
   vec3 ambient=mix(vec3(.664,.723,.809),vec3(.797,.863,.959),noon);
   vec3 sun=mix(vec3(.65,.402,.19),vec3(.463,.41,.343),noon);
   float beam=mix(shade.g,shade.b,noon);
   float openness=.30+.70*sqrt(shade.r);
   vec3 f=col*(ambient*openness*(.89+.09*n.z)+beam*sun);
   if(k==18.)f=s*(vec3(.624,.689,.599)+.545*beam+.198*shade.r);
   if(k==19.)f*=vec3(.937,.969,1.);
   if(k==15.||k==16.){
     float glass=(1.-smoothstep(.29,.49,dot(s,vec3(.23,.69,.08))))*(1.-abs(n.z));
     float aperture=pow(1.-max(.0,dot(n,V)),4.);
     f+=glass*(aperture+.07)*mix(vec3(.41,.27,.191),vec3(.31,.456,.58),noon);
   }
   float haze=1.-exp(-.000977*distanceM);
   frag=vec4(mix(f,mix(vec3(.958,.766,.641),vec3(.797,.88,.949),noon),haze),1.);
   return;
 }
 // Small deviations in the finish scatter glancing light.
 float grain=dot(s,vec3(.295,.604,.101));
 float detail=k==0.?.00138:k==3.?.00083:k==4.?.00124:k==12.?.00176:k==13.?.0024:k>=0.&&k<6.?.00066:0.;
 vec3 px=dFdx(P),py=dFdy(P);
 n=perturb(n,px,py,detail*grain);
 rough=clamp(rough+(grain-.54)*min(detail*530.,.29),.032,1.);
 float facing=sat(dot(V,n)),fr=pow(1.-facing,5.);
 vec3 r=reflect(-V,n);
 if(layer==4){
  vec3 ref=environment(P,r,.105);
  float shower=step(.08,other.x);
  vec3 tint=mix(vec3(.74,.84,.94),vec3(.78,.93,.91),shower);
  frag=vec4(mix(mapColor(ref),tint,.132),(.042+.092*shower)+fr*.39);
  return;
 }
 if(layer==1){
  vec2 q=gl_FragCoord.xy*pixelScale;
  vec3 silver=texture(reflected,q).rgb;
  // Silver behind a clear cover, subtle absorption towards grazing angles.
  float grazing=pow(1.-facing,3.);
  silver*=mix(vec3(.965,.983,.978),vec3(.938,.975,.963),grazing);
  frag=vec4(silver+vec3(.003,.004,.004),1.);
  return;
 }
 vec3 albedo=linearize(base.rgb);
 if(k>=0.){
  if(k<6.||k==12.||k==13.){
   vec3 variation=max(vec3(.10),1.+(s/average-1.)*props.w);
   albedo*=variation*variation;
  }else{

   albedo=linearize(s);
  }
 }
 vec3 E=mix(pow(texture(indoorLight,vec3(lightUV,0.)).rgb,vec3(2.631579)),pow(texture(indoorLight,vec3(lightUV,1.)).rgb,vec3(2.631579)),noon)*6.4;
 vec3 C=albedo*(E*(1.-metal*.72)+em);
 if(other.y==7.) C=albedo*(.456+.044*E);
 if(other.y==11.) C=albedo*(.134+.86*E);
 if(other.y==3.) C+=albedo*(.041+.117*pow(1.-facing,1.4));
 if(other.y==4.||other.y==5.)C+=vec3(.038,.036,.033)*pow(1.-facing,3.)*min(vec3(1.9),E);
 if(other.y==5.||other.y==4.) C+=min(E,vec3(1.))*(.023+.09*albedo)*fr;
 if(rough<.68||metal>.01){
  float fres=fr*(1.-rough*.75);
  vec3 F=mix(vec3(other.y==7.?.07:.044),albedo,metal);
  vec3 refl=environment(P,r,rough);
  if(rough<.6&&lampRange.y>0) C+=polish(P,n,V,rough,F)*smoothstep(.006,.24,dot(E,vec3(.334)));
  C+=refl*(F+(1.-F)*fres)*(1.06-.62*rough)*min(1.,.13+dot(E,vec3(.72)));
  float spec=pow(sat(dot(r,normalize(mix(vec3(-1.,-.194,.155),vec3(-.51,.82,.54),noon)))),mix(170.,13.,rough));
  if(zone<=3) C+=spec*(.035+.12*metal)*E*vec3(1.,.83,.65);
 }
 C*=footShadow(P);
 frag=vec4(mapColor(C),1.);
}
`;
const SCREEN_VS = `
out vec2 uv;
void main(){
 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(2.*uv-1.,0.,1.);
}`;
const SCREEN_FS = `
uniform sampler2D picture,sceneDepth;
uniform vec2 pixel;
uniform float sharp;
uniform bool stereo;
in vec2 uv;out vec4 frag;
vec3 pointAt(vec2 q){
 float d=texture(sceneDepth,q).r;
 float z=projection[3][2]/(2.*d-1.+projection[2][2]);
 vec2 screen=(q*2.-1.+projection[2].xy)/vec2(projection[0].x,projection[1].y);
 return vec3(screen,-1.)*z;
}
// Short-range ambient occlusion. Sample in eye space so the measured radius
// remains in metres at every zoom and with asymmetric headset projections.
float contact(vec3 p){
 vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
 vec3 l=p-pointAt(uv-x),r=pointAt(uv+x)-p,b=p-pointAt(uv-y),t=pointAt(uv+y)-p;
 vec3 nx=abs(l.z)<abs(r.z)?l:r,ny=abs(t.z)<abs(b.z)?t:b;
 vec3 n=cross(nx,ny);
 n*=inversesqrt(max(1e-22,dot(n,n)));
 float occ=0.;
 float radius=clamp(.043/max(.25,-p.z),.0035,.078);
 float pxRadius=min(.5*projection[1].y*radius/pixel.y,18.);
 vec2 scale=pixel*pxRadius;
 vec2 dir=vec2(.934,.357);
 int taps=stereo?8:12;
 for(int j=0;j<12;j++){
  if(j>=taps)break;
  dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
  vec2 off=dir*scale*(.115+.91*float(j)/float(taps));
  vec3 d=pointAt(uv+off)-p;
  float dist=dot(d,d);
  float facing=max(0.,(dot(n,d)-.00168)*inversesqrt(dist+.000006)-.118);
  occ+=facing*(1.-smoothstep(.00014,.0029,dist));
 }
 return clamp(1.-1.14*occ/float(taps),.73,1.);
}
void main(){
 vec3 c=texture(picture,uv).rgb;
 vec3 dx=texture(picture,uv+vec2(pixel.x,0.)).rgb+texture(picture,uv-vec2(pixel.x,0.)).rgb;
 vec3 dy=texture(picture,uv+vec2(0.,pixel.y)).rgb+texture(picture,uv-vec2(0.,pixel.y)).rgb;
 vec3 edge=4.*c-dx-dy;
 float high=smoothstep(.49,1.33,length(edge));
 c+=clamp(edge*mix(sharp,-.048,high),-.033,.033);
 vec3 p=pointAt(uv);
 if(p.z> -9.6 && p.z<-.03){
    c*=mix(1.,contact(p),1.-smoothstep(7.,9.6,-p.z));
 }
 // Weak diffraction around bright exterior and lamp edges, fixed for both eyes.
 vec3 glow=vec3(0.);
 for(int i=0;i<4;i++){
    vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.)*pixel*min(12.,.0046/pixel.y);
    vec3 v=texture(picture,uv+o).rgb;
    glow+=v*smoothstep(.782,.983,dot(v,vec3(.251,.673,.076)));
 }
 c+=.014*glow*(1.-c);
 vec3 neutral=vec3(dot(c,vec3(.23,.68,.09)));
 c=mix(c,neutral,.047);
 c=c*(1.021-.024*c)+vec3(.0038,.0047,.0067);
 frag=vec4(c,1.);
}`;
