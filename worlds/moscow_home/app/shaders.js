/* All distances are in metres, matching the Blender scene. Z is up. Linear HDR until the final pass. */
const StreetShaders = (() => {
  const common = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform mat3 basis;
uniform vec3 eye;
uniform vec2 resolution; // viewport pixels
uniform vec2 projShift;
uniform vec2 lens; // near plane scale along each axis
uniform float tm;
uniform vec4 air; // advected distance (xy), gust level, density
uniform vec2 breeze; // world velocity
uniform sampler2D lightfield, surface, mats, env, detail, walls, photos;
const float PI=3.14159265359;
const float near=.045;
const float far=646.;
const vec2 tree=vec2(.656,-.767);
float sat(float x){return clamp(x,0.,1.);}
float hash(float n){return fract(sin(n*1.3487+12.97)*41733.391);}
float hash2(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 ij=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash2(ij),hash2(ij+vec2(1,0)),f.x),mix(hash2(ij+vec2(0,1)),hash2(ij+vec2(1)),f.x),f.y);
}
vec3 localOf(vec3 p){return (p-eye)*basis;}
vec4 projectV(vec3 p){
 return vec4(lens*p.xy+projShift*p.z,((far+near)*p.z-2.*far*near)/(far-near),p.z);
}
vec4 projectP(vec3 p){return projectV(localOf(p));}
float depthZ(float a){return near*far/(far-a*(far-near));}
vec2 fieldUV(vec2 p){return (p+vec2(48.0))*vec2(1./96.,1./144.);}
vec2 heightUV(vec2 p){return ((p+48.)*12.+.5)/vec2(1153.,1729.);}
float groundHeight(vec2 p){
 return 1.36*textureLod(surface,heightUV(p),0.).a;
}
vec3 spill(vec2 p){
 vec2 f=fieldUV(p);
 vec3 c=textureLod(lightfield,vec2(f.x,1.-f.y),1.8).rgb*4.;
 return mix(vec3(.27,.278,.295),c,smoothstep(.0,.04,min(min(f.x,1.-f.x),min(f.y,1.-f.y))));
}
vec3 mist(vec3 c,float d){
 float m=min(.49,max(.0,d-2.)*.00127);
 return mix(c,vec3(.124,.109,.10),m);
}
vec2 wind(vec3 p,float scale){
 float loc=dot(p.xy,vec2(.367,.11))-tm*1.55;
 float gust=.48+.25*sin(loc)+.12*sin(loc*1.23-p.z*.9-.31*tm)+.12*sin(3.5*tm-p.x*.44+p.z);
 return (breeze*gust+vec2(-breeze.y,breeze.x)*.093*sin(3.*tm+p.z*2.+p.y)) * scale;
}
vec3 firShift(vec3 p){
 float z=clamp(p.z*.1667,0.,1.);
 return p+vec3(wind(p,z*z*.0165),0.);
}
float flarePulse(vec3 p){
 float seed=hash2(floor(p.xy*17.)+floor(p.z*33.));
 return .89+.19*sin(tm*(1.3+seed*1.4)+19.*seed)+.92*pow(max(0.,sin(seed*53.+tm*.87)),16.);
}
vec3 reflection(vec3 d){
 return textureLod(env,vec2(fract(.5+atan(d.x,d.y)/6.2831853+.331),.5-asin(clamp(d.z,-1.,1.))/PI),.4).rgb;
}
`;
  const full = `
out vec2 fuv;
void main(){
 vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(a*2.-1.,1.,1.);fuv=a;
}
`;
  const sky = `
in vec2 fuv;out vec4 frag;
void main(){
 vec3 ray=normalize(basis*vec3((fuv*2.-1.-projShift)/lens,1.));
 float alt=max(ray.z,0.);
 vec2 p=ray.xy/(.32+alt)+vec2(56.4,26.1)-air.xy*.00172;
 vec2 q=p*1.36;
 float n=noise(q)*.46+noise(q*2.3-air.xy*.002)*.27+noise(q*5.1)*.16+noise(q*11.9+tm*.004)*.08+noise(q*28.5)*.03;
 vec3 dusk=mix(vec3(.119,.106,.105),vec3(.047,.040,.039),smoothstep(.0,.69,alt));
 dusk+=vec3(.029,.020,.011)*pow(sat(dot(ray,normalize(vec3(-.64,-.7,.225)))),5.);
 dusk*=.76+.45*n;
 dusk+=vec3(.031,.026,.022)*smoothstep(.45,.66,n)*(.52+air.w*.22);
 frag=vec4(dusk,1.);
}
`;
  const objVS = `
layout(location=0) in ivec3 iPos;
layout(location=1) in vec3 iNor;
layout(location=2) in uint matId;
layout(location=3) in vec2 uv;
layout(location=4) in vec4 trans0;layout(location=5) in vec4 trans1;layout(location=6) in vec4 trans2;
layout(location=7) in float paint;
uniform int vehicle;
uniform int carMat;
uniform int fir;
out vec3 worldP,nor;out vec2 atlas;flat out int mid;
void main(){
 vec3 pos=vec3(iPos)*(1./4096.);vec3 n=iNor;
 mid=int(matId);
 if(vehicle==1){
  mat3 k=mat3(trans0.xyz,trans1.xyz,trans2.xyz);
  pos=pos*k+vec3(trans0.w,trans1.w,trans2.w);
  n=n*k;
  if(mid==carMat)mid=int(paint+.5);
 }
 if(fir!=0&&pos.z>.8)pos=firShift(pos);
 worldP=pos; nor=n;atlas=uv;
 gl_Position=projectP(pos);
}
`;
  const objFS = `
in vec3 worldP,nor;in vec2 atlas;flat in int mid;
out vec4 frag;
void main(){
 vec4 a=texelFetch(mats,ivec2(0,mid),0);
 vec4 b=texelFetch(mats,ivec2(1,mid),0);
 vec4 f=texelFetch(mats,ivec2(2,mid),0);
 int mode=int(a.w+.1);
 vec3 p=worldP,V=eye-p;
 float dist=length(V);V/=max(dist,.001);
 vec3 N=normalize(nor);
 if(dot(N,V)<0.)N=-N;
 float mu=sat(dot(N,V));
 vec3 ref=reflect(-V,N);
 vec3 c=a.rgb;float z=p.z;
 float fres=.04+.91*pow(1.-mu,5.);
 if(mode==5||mode==13){
  vec3 panel=texture(walls,atlas).rgb*4.;
  // A few flats change brightness slowly, without lighting up the stonework.
  vec2 windowCell=floor(vec2((p.x+p.y)*.48,p.z*.312));
  float seed=hash2(windowCell);
  float flicker=smoothstep(.16,.57,max(panel.r,panel.g))*step(.785,seed)*sin(seed*170.+tm*(.45+seed*.72));
  c=panel*(1.+flicker*.16);
 }else if(mode==6){
  c=texture(photos,atlas).rgb*4.;
 }else if(mode>=1&&mode<=4){
  vec3 texel=texture(photos,atlas).rgb;
  if(mode==3){
   c=texel*(.52+max(spill(p.xy),vec3(.135))*.51);
  }else{
   float l=dot(texel,vec3(.2126,.7152,.0722));
   c=texel*(f.y+f.z*max(.0,l-f.w)+.047);
   if(mode==4)c+=.019*vec3(.69,.71,.815)*pow(1.-mu,2.);
   else if(mode==1){
    vec3 h=reflection(ref);
    c=mix(c,h*.72,clamp(.025+.39*fres,.0,.34));
    c+=h*h*.034;
   }else{
    c+=vec3(.003,.004,.008);
   }
  }
 }else{
  float tz=clamp(.51+N.z*.44,.12,1.);
  float toward=sat(dot(normalize(vec3(.32,-.69,.84)),N));
  float metal=f.x;
  float surf=tz*.33+.105+toward*.045;
  vec3 nearcol=vec3(.32,.315,.305);
  if(z<7.){
   nearcol=spill(p.xy+.32*N.xy);
   surf+=.074;
   // Soft ground bounce with contact occlusion.
   if(z<.82)surf*=mix(.52,1.,smoothstep(.0,.58,z-groundHeight(p.xy)));
  }
  vec3 illumin=vec3(surf)+min(vec3(2.),nearcol)*(.55-.21*N.z)*(.95-.45*smoothstep(2.,7.,z));
  vec3 lit=c*illumin;
  if(mode==7){
   float w=hash2(floor(p.xy*45.3+p.z*.02));
   lit=c*(.45+w*.52)*(.21+1.1*toward);
   lit+=vec3(.032,.022,.003)*max(.0,sin(22.*p.z+tm*.29-35.*(p.y+p.x)))*w;
  }else if(mode==11){
   lit*=.75+.34*noise(p.xy*13.+p.z*42.);
  }else if(mode==12){
   lit*=.85+noise(p.xy*4.6)*.19;
  }
  if(mode==9||mode==10||metal>.28){
   vec3 envR=reflection(ref);
   lit=mix(lit,envR*(.42+c*.6),clamp(.018+.43*fres+metal*.112,0.,.67));
   if(mode==9||mode==10)lit+=vec3(.05,.051,.052)*pow(1.-mu,2.);
  }
  if(z<.15&&mode!=12)lit*=.81;
  c=lit+b.rgb*(mode==8?flarePulse(p):1.);
 }
 frag=vec4(mist(c,dist),1.);
}
`;
  const terrainVS = `
layout(location=0)in vec3 uv;
layout(location=1)in vec3 tile;
out vec3 wp;
void main(){
 vec2 p=tile.xy+uv.xy*tile.z;
 wp=vec3(p,groundHeight(p)+uv.z);
 gl_Position=projectP(wp);
}
`;
  const terrainFS = `
in vec3 wp;out vec4 frag;
uniform sampler2D footprints;
uniform vec4 printMap,soles,bearFeet;
float track(vec2 u,float i){
 vec2 f=fract(u);
 return textureGrad(detail,vec2((i+.002+f.x*.996)/3.,1.-f.y),dFdx(u)*vec2(.333,-1.),dFdy(u)*vec2(.333,-1.)).r;
}
float fresnel(float c){return .025+.66*pow(1.-c,5.);}
void main(){
 vec2 p=wp.xy;
 vec3 v=eye-wp;float d=length(v);v/=d;
 vec3 mask=texture(surface,heightUV(p)).rgb;
 vec3 lamp=texture(lightfield,vec2(fieldUV(p).x,1.-fieldUV(p).y)).rgb*4.;
 vec2 ff=fieldUV(p);
 float edge=min(min(ff.x,1.-ff.x),min(ff.y,1.-ff.y));
 lamp=mix(vec3(.34,.338,.341),lamp,smoothstep(.0,.045,edge));
 vec2 u=p/vec2(6.,12.);
 float r=track(u,0.);
 float g=track(u,1.);
 vec2 block=p/4.8;
 float stone=textureGrad(detail,vec2((2.001+.998*fract(block.x))/3.,.499-.498*fract(block.y)),dFdx(block)*vec2(.333,-.5),dFdy(block)*vec2(.333,-.5)).r;
 float ice=textureGrad(detail,vec2((2.001+.998*fract(u.x))/3.,.999-.498*fract(u.y)),dFdx(u)*vec2(.333,-.5),dFdy(u)*vec2(.333,-.5)).r;
 float cover=sat((1.27*mask.g-.92*g-.33)*2.42);
 vec3 trail=mix(vec3(.064),vec3(.231,.188,.144),sat(r/.32));
 trail=mix(trail,vec3(.558,.558,.50),sat((r-.32)/.27));
 trail=mix(trail,vec3(.803,.784,.745),sat((r-.59)/.21));
 trail=mix(trail,vec3(.966,.959,.943),sat((r-.8)/.2));
 vec3 white=vec3(.80,.844,.898)+.47*(ice-.61);
 vec3 stoneTint=mix(vec3(.067,.063,.065),vec3(.516,.418,.316),mask.b)*(.09+.91*stone);
 vec3 c=mix(mix(white,trail,mask.r),stoneTint,cover);
 float press=0.;
 vec2 coord=(p-printMap.xy)*printMap.z+.5;
 if(all(greaterThan(coord,vec2(.002)))&&all(lessThan(coord,vec2(.998))))press=texture(footprints,coord).r;
 float bump=mix(mix(ice,r,mask.r),stone,cover)-press*.65;
 vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
 if(n.z<0.)n=-n;
 vec3 dpdx=dFdx(wp),dpdy=dFdy(wp);
 vec3 r1=cross(dpdy,n),r2=cross(n,dpdx);
 float det=dot(dpdx,r1);
 n=normalize(n-sign(det)*(.005*dFdx(bump)*r1+.005*dFdy(bump)*r2)/max(.000001,abs(det)));
 float rim=fresnel(sat(dot(v,n)));
 float gf=pow(sat(dot(n,normalize(vec3(.39,-.57,.87)))),3.);
 vec3 shade=lamp*(1.25*c)*(.85+.32*gf)*(.99-.54*press);
 if(d<36.){
  vec3 envC=reflection(reflect(-v,n));
  shade+=envC*clamp((.016+rim*.32)*(.23+cover*1.3),0.,.44);
  float sparkle=hash2(floor(p*631.81));
  shade+=max(0.,(sparkle-.996)*110.)*lamp*sat(1.-d*.13);
 }
 vec2 a=p-soles.xy, b=p-soles.zw, s=.5*(a+b);
 if(dot(s,s)<2.){
  float shadow=.42*exp(-42.*min(dot(a,a),dot(b,b)))+.33*exp(-4.4*dot(s,s));
  shade*=1.-shadow;
 }
 vec2 f1=p-bearFeet.xy, f2=p-bearFeet.zw, mid=.5*(f1+f2);
 if(dot(mid,mid)<3.){
  shade*=1.-.45*exp(-33.*min(dot(f1,f1),dot(f2,f2)))-.30*exp(-3.3*dot(mid,mid));
 }
 frag=vec4(mist(shade,d),1.);
}
`;
  const corners = `
vec2 corner(){
 const vec2 pts[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
 return pts[gl_VertexID];
}
`;
  const stemVS =
    corners +
    `
layout(location=0)in vec3 a;layout(location=1)in vec3 b;
layout(location=2)in vec4 param;
out vec2 st;out vec3 tint;flat out float kind;out float depth;out float randomV;
void main(){
 vec2 co=corner();kind=param.w;float along=.5*co.y+.5;
 vec3 p=mix(a,b,along);
 vec3 axis=normalize(b-a);
 vec3 across=normalize(cross(axis,eye-p));
 float r=mix(param.x,param.y,along);
 float seed=hash2(a.xy+a.z);
 float strength=1.;
 float d=length(p-eye);
 if(kind>1.5){
  p=firShift(p);
  r=.057*(1.-.36*along);
  p+=axis*(.021+co.y*.028);
  p.xy+=wind(p,.004+along*.005);
 }else{
  float v=kind<.5?max(0.,(p.z-.2)*.22):max(0.,(p.z-.19)*1.35);
  float w=kind<.5?min(.21,.135*v*v):min(v*v*.084,.12);
  p.xy+=wind(p,w);
  p.z-=.038*w*air.z;
  float minWidth=.57*d/(lens.y*resolution.y);
  strength=clamp(r/max(minWidth,1.e-5),.38,1.);
  r=max(r,minWidth);
 }
 p+=across*r*co.x;
 int id=int(param.z+.5);
 vec3 base=texelFetch(mats,ivec2(0,id),0).rgb;
 vec3 bounce=spill(p.xy+.15);
 if(kind>1.5){
  float lit=clamp(dot(normalize(vec3(.31,-.5,.84)),axis)*.35+.7,.25,1.5);
  tint=(base+.004)*lit*mix(.48,1.25,seed);
  tint+=vec3(.045,.026,.002)*seed*seed*(.45+.4*sin(seed*277.+tm*.37));
 }else tint=base*clamp(bounce*1.17+.21,vec3(.28),vec3(1.3));
 tint=mist(tint,d);
 randomV=seed;st=vec2(co.x,along);depth=d;
 gl_Position=projectP(p);
}
`;
  const stemFS = `
in vec2 st;in vec3 tint;flat in float kind;in float depth;in float randomV;out vec4 frag;
uniform sampler2D needles;
void main(){
 vec3 c=tint;
 if(kind>1.5){
  vec2 uv=vec2(.5+.5*st.x,1.-st.y);
  float g=texture(needles,uv).r;
  if(g<.36-.08*smoothstep(4.,40.,depth))discard;
  c*=.38+g*.85;
 }else c*=1.105-.33*abs(st.x);
 frag=vec4(c,1.);
}
`;
  const ornamentVS =
    corners +
    `
layout(location=0)in vec3 center;layout(location=1)in vec3 spec;
out vec2 co;out vec3 pos;flat out vec3 def;
void main(){
 co=corner();pos=firShift(center);def=spec;
 gl_Position=projectP(pos+basis[0]*co.x*spec.x+basis[1]*co.y*spec.x);
}
`;
  const ornamentFS = `
in vec2 co;in vec3 pos;flat in vec3 def;out vec4 frag;
void main(){
 float r2=dot(co,co);
 if(r2>1.)discard;
 int k=int(def.y+.5);
 float facing=sqrt(1.-r2);vec3 N=basis*vec3(co,-facing);
 vec3 p=pos+N*def.x;
 vec4 clip=projectP(p);
 gl_FragDepth=clip.z/clip.w*.5+.5;
 vec3 V=normalize(eye-p);
 if(def.z>.5){
  float az=atan(N.x,N.y);
  N=normalize(N+.14*cos(az*18.+N.z)*vec3(N.y,-N.x,0.));
 }
 vec4 a=texelFetch(mats,ivec2(0,k),0);
 float metal=texelFetch(mats,ivec2(2,k),0).x;
 vec3 d=reflect(-V,N);
 vec3 hv=reflection(d);
 float i=hash2(pos.xy);
 float spec=pow(sat(dot(d,normalize(vec3(.6,.27,.47)))),31.)+pow(sat(dot(d,normalize(vec3(-.52,.6,.15)))),54.);
 float b=sin(i*43.+tm*.83)*.18+.8;
 vec3 c=a.rgb*(.12+.22*sat(N.z)+.69*hv+.64*max(-d.z,0.)+hv*hv*1.03);
 c+=mix(vec3(1.),a.rgb,metal)*spec*4.*b;
 c+=vec3(1.,.8,.49)*pow(max(.0,sin(d.z*37.+d.x*42.)*cos(34.*d.y)),22.)*1.8*b;
 c+=vec3(.085,.066,.043)*pow(1.-facing,2.);
 if(a.r>a.b*1.94&&a.g>.21)c*=vec3(1.09,.87,.56);
 frag=vec4(mist(c,length(eye-pos)),1);
}
`;
  return {
    common,
    full,
    sky,
    objVS,
    objFS,
    terrainVS,
    terrainFS,
    corners,
    stemVS,
    stemFS,
    ornamentVS,
    ornamentFS,
  };
})();
