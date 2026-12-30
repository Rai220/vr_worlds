/* All distances are in metres, matching the Blender scene. Z is up.
   Lighting is linear HDR. Opaque passes end with emit(), which stores a display-like
   curve, so multisample edges next to lamps and signs average the way the eye sees them. */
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
uniform int outMode; // 0 encoded scene, 1 linear (mirror), 2 encoded with coverage (baked views)
uniform vec4 catBody,catFeet[2]; // position, heading; paw position, lift
uniform vec3 catKey; // towards the light that shapes the cat
uniform vec4 flashAt; // position, falloff
uniform vec3 flashTint;
uniform sampler2D lightfield, surface, mats, env, detail, walls, photos, micro;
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
// Scene colour for the opaque passes. "share" is the part of the light that comes from
// all around and may be darkened by ambient occlusion; lit windows and lamps keep 0.
vec4 emit(vec3 c,float share){
 c=max(c,vec3(0.));
 if(outMode==1)return vec4(c,1.);
 return vec4(sqrt(c/(1.+max(c.r,max(c.g,c.b)))),outMode==2?1.:share);
}
vec4 emit(vec3 c){return emit(c,1.);}
vec3 decodeScene(vec3 e){e*=e;return e/(1.-min(.985,max(e.r,max(e.g,e.b))));}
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
vec3 reflectionLod(vec3 d,float lod){
 return textureLod(env,vec2(fract(.5+atan(d.x,d.y)/6.2831853+.331),.5-asin(clamp(d.z,-1.,1.))/PI),lod).rgb;
}
vec3 reflection(vec3 d){return reflectionLod(d,.4);}
// Fireworks over the roofs, a brief coloured wash.
vec3 flashOn(vec3 p,vec3 n){
 vec3 l=flashAt.xyz-p;float q=dot(l,l);
 return flashTint*(.3+.7*sat(dot(n,l)*inversesqrt(q+.01)))/(1.+q*flashAt.w);
}
// Paw contacts, a soft patch under the body and a faint shadow cast away from the lamp.
float catShade(vec2 p){
 vec2 h=catBody.zw,q=p-catBody.xy;
 if(dot(h,h)<.5||dot(q,q)>9.)return 1.;
 float s=1.-.48*exp(-dot(q,q)*9.);
 for(int i=0;i<2;i++){
  vec2 f=p-catFeet[i].xy;f=vec2(dot(f,vec2(h.y,-h.x)),dot(f,h)-.02);
  float lift=max(catFeet[i].z,0.);
  s*=1.-.70*exp(-dot(f*vec2(1.3,.9),f*vec2(1.3,.9))/(.0105+lift*.06))/(1.+lift*14.);
 }
 vec2 away=-catKey.xy/max(catKey.z,.42)*1.05;
 float t=sat(dot(q,away)/max(dot(away,away),.0001)),w=.13+.17*t;
 float r=length(q-away*t)/w;
 return s*(1.-.44*(1.-.6*t)*exp(-r*r*1.4));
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
 vec3 burst=flashAt.xyz-eye;
 dusk+=flashTint*(.012+.075*pow(sat(dot(ray,normalize(burst+.001))),14.))*(.6+.8*n);
 frag=emit(dusk,0.);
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
  /* With MIRROR defined the same materials are drawn below the pavement, without the
     close-up detail and without sampling the baked street views. */
  const objFS = `
in vec3 worldP,nor;in vec2 atlas;flat in int mid;
out vec4 frag;
uniform int rich;
#ifdef MIRROR
uniform float floorZ;
#else
uniform sampler2D strips;
uniform vec4 lampAt[8];
uniform vec3 lampTint[8];
// A pane sees the street in front of it. The long facades and the spruce were baked as
// flat views, so their reflections keep the right parallax during the walk.
vec3 street(vec3 p,vec3 r,float dist){
 vec3 c=reflectionLod(r,1.);
 float px=2./(lens.y*resolution.y);
 if(r.z<-.015){
  float t=(p.z-.05)/-r.z;
  c=mix(spill(p.xy+r.xy*min(t,60.))*.55,c,smoothstep(14.,46.,t));
 }
 float t=((r.x>0.?8.66:-8.66)-p.x)/(abs(r.x)<.0001?.0001:r.x);
 if(t>1.){
  vec3 q=p+r*t;
  vec2 u=vec2((q.y+1.4)/54.,(q.z+.1)/6.4);
  if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
   vec4 s=textureLod(strips,vec2(u.x,(r.x>0.?0.:.25)+.00390625+.2421875*u.y),max(0.,log2((dist+t)*px*38.)));
   c=mix(c,decodeScene(s.rgb),s.a*sat(min(u.x,1.-u.x)*60.));
  }
 }
 vec2 to=tree-p.xy;float flat2=dot(r.xy,r.xy)+.00001;
 t=dot(to,r.xy)/flat2;
 if(t>1.){
  vec2 u=vec2((to.x*r.y-to.y*r.x)*inversesqrt(flat2)/3.6+.5,(p.z+r.z*t)/6.5);
  if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
   vec4 s=textureLod(strips,vec2(u.x*.125,.5+.5*u.y),max(0.,log2((dist+t)*px*78.)));
   c=mix(c,decodeScene(s.rgb),s.a);
  }
 }
 for(int i=0;i<8;i++){
  vec3 l=lampAt[i].xyz-p;float d=max(dot(l,r),.1),q=dot(l,l)-d*d,w=.028+(dist+d)*px*.6;
  c+=lampTint[i]*(3.2*exp(-q/(w*w+.012))+.10*exp(-q*7.));
 }
 return c;
}
#endif
void main(){
#ifdef MIRROR
 if(worldP.z<floorZ)discard;
#endif
 vec4 a=texelFetch(mats,ivec2(0,mid),0);
 int mode=int(a.w+.1);
 vec3 p=worldP,V=eye-p;
 float dist=length(V);V/=max(dist,.001);
 vec3 N=normalize(nor);
 if(dot(N,V)<0.)N=-N;
 float mu=sat(dot(N,V));
 vec3 ref=reflect(-V,N);
 vec3 c=a.rgb;float z=p.z,share=1.;
 float fres=.04+.91*pow(1.-mu,5.);
#ifndef MIRROR
 // Fine grain of stone, plaster and paint for the last few metres.
 vec2 wall=abs(N.z)>.6?p.xy:abs(N.x)>.6?p.yz:p.xz;
 float closeUp=rich>0?1.-smoothstep(3.,11.,dist):0.;
 float grain=closeUp>0.?mix(1.,.90+.20*texture(micro,wall*1.35).b,closeUp):1.;
#endif
 if(mode==5||mode==13){
  vec3 panel=texture(walls,atlas).rgb*4.;
  // A few flats change brightness slowly, without lighting up the stonework.
  vec2 windowCell=floor(vec2((p.x+p.y)*.48,p.z*.312));
  float seed=hash2(windowCell);
  float glow=smoothstep(.16,.57,max(panel.r,panel.g));
  float flicker=glow*step(.785,seed)*sin(seed*170.+tm*(.45+seed*.72));
  c=panel*(1.+flicker*.16);
  share=1.-glow;
  c+=(.06+panel)*flashOn(p,N);
 }else if(mode==6){
  c=texture(photos,atlas).rgb*4.;
  share=1.-smoothstep(.75,1.6,max(c.r,c.g));
#ifndef MIRROR
  c*=mix(1.,grain,share);
#endif
  c+=(.05+c)*flashOn(p,N);
 }else if(mode>=1&&mode<=4){
  vec4 f=texelFetch(mats,ivec2(2,mid),0);
#ifdef MIRROR
  vec3 texel=texture(photos,atlas).rgb;
#else
  vec2 at=atlas;
  vec2 ux=dFdx(atlas),uy=dFdy(atlas);
  float stretch=rich>0?sat(1.35-2900.*(length(ux)+length(uy))):0.;
  if(mode==1&&stretch>0.){
   // The room lies behind the pane, slide it slightly against the frames.
   vec3 dx=dFdx(p),dy=dFdy(p),r1=cross(dy,N),r2=cross(N,dx);
   float det=dot(dx,r1);
   vec3 in3=(N*mu-V)/max(mu,.38)*.085*stretch;
   vec4 frame=texelFetch(mats,ivec2(3,mid),0);
   if(abs(det)>1.e-9)at=clamp(at+(ux*dot(in3,r1)+uy*dot(in3,r2))/det,frame.xy,frame.zw);
  }
  vec3 texel=textureGrad(photos,at,ux,uy).rgb;
  if(stretch>0.){
   // Restore the local contrast that bilinear magnification washes out.
   vec3 soft=textureLod(photos,at,2.2).rgb;
   texel=clamp(texel+(texel-soft)*(mode==2?.95:.62)*stretch,texel*.45,texel*1.7+.01);
  }
#endif
  if(mode==3){
   c=texel*(.52+max(spill(p.xy),vec3(.135))*.51);
#ifndef MIRROR
   c*=grain;
   c+=reflectionLod(ref,2.4)*fres*.35;
#endif
   c+=texel*flashOn(p,N);
  }else{
   float l=dot(texel,vec3(.2126,.7152,.0722));
   c=texel*(f.y+f.z*max(.0,l-f.w)+.047);
   share=.0;
   if(mode==4)c+=.019*vec3(.69,.71,.815)*pow(1.-mu,2.);
   else if(mode==1){
#ifdef MIRROR
    c=mix(c,reflection(ref)*.72,clamp(.025+.39*fres,.0,.34));
#else
    vec3 h=rich>0?street(p,ref,dist):reflection(ref);
    float k=clamp(.045+.95*pow(1.-mu,4.2),.0,.72);
    c=c*(1.-.8*k)+h*k*1.15+h*h*.03*(1.-k);
#endif
   }else{
    c+=vec3(.003,.004,.008);
#ifndef MIRROR
    c+=reflectionLod(ref,1.5)*fres*.3;
#endif
   }
   c+=flashOn(p,N)*.05;
  }
 }else{
  vec4 b=texelFetch(mats,ivec2(1,mid),0);
  float tz=clamp(.51+N.z*.44,.12,1.);
  float toward=sat(dot(normalize(vec3(.32,-.69,.84)),N));
  float metal=texelFetch(mats,ivec2(2,mid),0).x;
  float surf=tz*.33+.105+toward*.045;
  vec3 nearcol=vec3(.32,.315,.305);
  if(z<7.){
   nearcol=spill(p.xy+.32*N.xy);
   surf+=.074;
   // Soft ground bounce with contact occlusion.
   if(z<.82)surf*=mix(.52,1.,smoothstep(.0,.58,z-groundHeight(p.xy)));
  }
  vec3 illumin=vec3(surf)+min(vec3(2.),nearcol)*(.55-.21*N.z)*(.95-.45*smoothstep(2.,7.,z));
  if(z<1.1&&N.z>.55)illumin*=catShade(p.xy);
  illumin+=flashOn(p,N);
  vec3 lit=c*illumin;
  if(mode==7){
   float w=hash2(floor(p.xy*45.3+p.z*.02));
   lit=c*(.45+w*.52)*(.21+1.1*toward+flashOn(p,N));
   lit+=vec3(.032,.022,.003)*max(.0,sin(22.*p.z+tm*.29-35.*(p.y+p.x)))*w;
  }else if(mode==11){
   lit*=.75+.34*noise(p.xy*13.+p.z*42.);
  }else if(mode==12){
   lit*=.85+noise(p.xy*4.6)*.19;
#ifndef MIRROR
   lit*=mix(1.,.72+.56*texture(micro,wall*2.7).b,closeUp);
#endif
  }
#ifndef MIRROR
  else lit*=grain;
#endif
  if(mode==9||mode==10||metal>.28){
#ifdef MIRROR
   vec3 envR=reflection(ref);
#else
   vec3 envR=mode==9&&rich>0&&z<6.&&dist<45.?street(p,ref,dist):reflectionLod(ref,.4+max(0.,b.w-.2)*5.);
#endif
   lit=mix(lit,envR*(.42+c*.6),clamp(.018+.43*fres+metal*.112,0.,.67));
   if(mode==9||mode==10)lit+=vec3(.05,.051,.052)*pow(1.-mu,2.);
  }
  if(z<.15&&mode!=12)lit*=.81;
  vec3 own=b.rgb*(mode==8?flarePulse(p):1.);
  c=lit+own;
  share=sat(1.-3.*max(own.r,max(own.g,own.b)));
 }
 frag=emit(mist(c,dist),share);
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
uniform sampler2D footprints,slopes,mirror;
uniform vec4 printMap;
uniform vec3 mirrorMap; // strength, sideways spread, height of the reflecting plane
uniform int rich;
// The traced photographs hold 7 mm per texel. Closer than that, restore the contrast lost to magnification.
float crisp(vec2 at,vec2 dx,vec2 dy,float near1){
 float c=textureGrad(detail,at,dx,dy).r;
 return near1>0.?clamp(c+(c-textureLod(detail,at,2.).r)*near1,0.,1.):c;
}
float track(vec2 u,float i,float near1){
 vec2 f=fract(u);
 return crisp(vec2((i+.002+f.x*.996)/3.,1.-f.y),dFdx(u)*vec2(.333,-1.),dFdy(u)*vec2(.333,-1.),near1);
}
// Ice crystals sit on a world grid that doubles with the footprint of a pixel. Each one
// covers at least a pixel and flashes only at its own angle, so nothing crawls or shimmers.
float glitter(vec2 p,vec3 v,float px){
 float l=log2(max(px/.0023,1.)),k=floor(l),s=0.;
 for(int i=0;i<2;i++){
  float cell=.0034*exp2(k+float(i));
  vec2 id=floor(p/cell);
  float h=hash2(id+k*13.+float(i)*13.);
  float w=i==0?1.-(l-k):l-k;
  if(h<.90)continue;
  float turn=fract(h*97.+dot(v,vec3(h*31.-20.,hash2(id+5.3)*17.-8.,4.))),size=hash2(id+9.1);
  s+=w*smoothstep(.085,.0,abs(turn-.5))*(.12+1.25*size*size*size);
 }
 return s;
}
void main(){
 vec2 p=wp.xy;
 vec3 v=eye-wp;float d=length(v);v/=d;
 vec3 mask=texture(surface,heightUV(p)).rgb;
 vec2 ff=fieldUV(p);
 vec3 lamp=texture(lightfield,vec2(ff.x,1.-ff.y)).rgb*4.;
 float edge=min(min(ff.x,1.-ff.x),min(ff.y,1.-ff.y));
 lamp=mix(vec3(.34,.338,.341),lamp,smoothstep(.0,.045,edge));
 vec2 u=p/vec2(6.,12.);
 float px=d*2./(lens.y*resolution.y);
 float fine=1.-smoothstep(5.,15.,d),close=rich>0?.42*(1.-smoothstep(1.8,5.5,d)):0.;
 float r=track(u,0.,close);
 float g=track(u,1.,close);
 vec2 block=p/4.8;
 float stone=crisp(vec2((2.001+.998*fract(block.x))/3.,.499-.498*fract(block.y)),dFdx(block)*vec2(.333,-.5),dFdy(block)*vec2(.333,-.5),close);
 float ice=crisp(vec2((2.001+.998*fract(u.x))/3.,.999-.498*fract(u.y)),dFdx(u)*vec2(.333,-.5),dFdy(u)*vec2(.333,-.5),close);
 // Two turned copies of one crystalline map, never seen repeating.
 vec4 m1=vec4(.5),m2=vec4(.5);
 if(fine>0.){
  m1=texture(micro,mat2(.8,.6,-.6,.8)*p*2.1);
  m2=texture(micro,mat2(.96,-.28,.28,.96)*p*.61+.37);
 }
 float crumbs=(m1.b-.5)*1.1+(m2.b-.5)*.8;
 float cover=sat((1.27*mask.g-.92*g-.33+crumbs*.20*fine)*(2.42+.9*close));
 float q=sat(r+crumbs*.13*fine);
 vec3 trail=mix(vec3(.064),vec3(.231,.188,.144),sat(q/.32));
 trail=mix(trail,vec3(.558,.558,.50),sat((q-.32)/.27));
 trail=mix(trail,vec3(.803,.784,.745),sat((q-.59)/.21));
 trail=mix(trail,vec3(.966,.959,.943),sat((q-.8)/.2));
 vec3 white=vec3(.80,.844,.898)+.47*(ice-.61);
 vec3 stoneTint=mix(vec3(.067,.063,.065),vec3(.516,.418,.316),mask.b)*(.09+.91*stone);
 stoneTint*=1.+fine*((m1.a-.5)*.55+(m2.b-.5)*.22);
 stoneTint*=mix(1.,.62+.38*smoothstep(.45,1.,cover),fine);
 vec3 c=mix(mix(white,trail,mask.r)*(1.+crumbs*.24*fine),stoneTint,cover);
 vec2 print=vec2(0.);
 vec2 coord=(p-printMap.xy)*printMap.z+.5;
 if(all(greaterThan(coord,vec2(.002)))&&all(lessThan(coord,vec2(.998))))print=texture(footprints,coord).rg;
 print*=1.-cover*.85;
 float press=print.r;
 // Broad slopes come from a filtered map. Relief below it uses the drawn height.
 vec4 lie=texture(slopes,heightUV(p));
 vec2 rise=lie.xy*2.-1.;
 vec3 broad=normalize(vec3(-rise,1.));
 // The trodden crust stands a finger above the stones, which stay darker along its foot.
 float bump=mix(.42+.58*mix(ice,r,mask.r),stone*.40,cover)*.0095+(print.g*.45-press)*.0125;
 vec3 dpdx=dFdx(wp),dpdy=dFdy(wp);
 vec3 r1=cross(dpdy,broad),r2=cross(broad,dpdx);
 float det=dot(dpdx,r1);
 vec3 n=normalize(broad-sign(det)*(dFdx(bump)*r1+dFdy(bump)*r2)*(1.-smoothstep(7.,26.,d))/max(.000001,abs(det)));
 vec2 tilt=((m1.rg-.5)*1.3+(m2.rg-.5)*1.5)*fine*mix(1.,.30,cover);
 n=normalize(n+vec3(tilt,0.));
 // The nearest lamps give the direction, the baked field keeps their colour and shadows.
 vec3 toLamp=normalize(vec3(lie.zw*2.4-1.2,.86));
 float relief=dot(n,toLamp)/max(dot(broad,toLamp),.3);
 float form=.88+.16*dot(broad,toLamp);
 float shape=form*mix(1.,clamp(relief,.42,1.8),mix(.80,.5,cover));
 float shadow=catShade(p);
 float level=dot(lamp,vec3(.3,.5,.2));
 vec3 shade=lamp*(1.27*c)*shape*(1.-.40*press)*shadow;
 // Light travels through snow. Hollows and dim banks fill with a cooler tone.
 float snowy=(1.-cover)*smoothstep(.2,.7,c.g);
 shade+=c*vec3(.011,.017,.030)*snowy*(1.+1.6*sat(1.-shape))*(1.-.5*sat(level));
 shade+=c*flashOn(wp,n);
 // Dark patches are wet stone or ice, a thin film that evens out the grain.
 float wet=smoothstep(.40,.07,dot(c,vec3(.3,.5,.2)))*(1.-.7*press);
 vec3 film=normalize(broad+vec3((m2.rg-.5)*.05*fine+(vec2(ice,g)-.5)*.012,0.));
 float cosV=sat(dot(v,film));
 float schlick=pow(1.-cosV,5.);
 vec3 R=reflect(-v,film);R.z=abs(R.z)+.004;
 float rough=mix(.75,.34,wet);
 vec3 mirrored=reflectionLod(R,1.+rough*4.5);
 if(mirrorMap.x>0.&&wet>.01){
  // A mirrored image of the street, stretched towards the viewer as on rough ice.
  vec3 sum=vec3(0.);
  for(int i=0;i<6;i++){
   float o=float(i)-1.9,side=(i&1)==0?1.:-1.;
   vec3 t=wp+normalize(R+vec3(0.,0.,o*.13*(.2+rough)))*7.;
   vec4 at=projectP(vec3(t.xy,2.*mirrorMap.z-t.z));
   sum+=textureLod(mirror,at.xy/at.w*.5+.5+vec2(side*(2.+abs(o)*2.4)*rough*mirrorMap.y,0.),0.).rgb;
  }
  mirrored=mix(mirrored,sum/6.,mirrorMap.x);
 }
 float sheen=(.016+.26*schlick)*(.23+cover*.7);
 float gloss=wet*(.07+1.05*schlick);
 // Rough ice spreads a lamp into a dim patch. An unbounded peak would break into bright pixels.
 mirrored*=1.7/(1.7+max(mirrored.r,max(mirrored.g,mirrored.b)));
 shade=shade*(1.-.6*gloss)+mirrored*clamp(mix(sheen,gloss,wet),0.,.8)*mix(1.,shadow,.6);
 if(d<17.&&rich>0){
  float s=glitter(p,v,px/sqrt(max(.10,abs(dot(v,broad)))));
  shade+=s*(lamp+flashTint*.3)*snowy*shadow*1.05*(1.-smoothstep(9.,17.,d));
 }
 frag=emit(mist(shade,d),mix(1.,.55,wet*schlick));
}
`;
  const corners = `
vec2 corner(){
 const vec2 pts[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
 return pts[gl_VertexID];
}
`;
  /* Needles hand their coverage to the multisample mask (alpha-to-coverage), a plain cut is used
     without multisampling. Twigs keep real width: equal masks would not add up in a dense hedge. */
  const stemVS =
    corners +
    `
layout(location=0)in vec3 a;layout(location=1)in vec3 b;
layout(location=2)in vec4 param;
out vec2 st;out vec3 tint;flat out float kind;out float depth;
void main(){
 vec2 co=corner();kind=param.w;float along=.5*co.y+.5;
 vec3 p=mix(a,b,along);
 vec3 axis=normalize(b-a);
 vec3 across=normalize(cross(axis,eye-p));
 float r=mix(param.x,param.y,along);
 float seed=hash2(a.xy+a.z);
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
  r=max(r,.57*d/(lens.y*resolution.y));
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
 tint+=base*flashOn(p,vec3(0.,0.,1.));
 tint=mist(tint,d);
 st=vec2(co.x,along);depth=d;
 gl_Position=projectP(p);
}
`;
  const stemFS = `
in vec2 st;in vec3 tint;flat in float kind;in float depth;out vec4 frag;
uniform sampler2D needles;
uniform int soften;
void main(){
 vec3 c=tint;float cut=1.;
 if(kind>1.5){
  vec2 uv=vec2(.5+.5*st.x,1.-st.y);
  float g=texture(needles,uv).r,edge=.36-.08*smoothstep(4.,40.,depth);
  if(soften>0){
   cut=sat((g-edge)/max(fwidth(g),.06)+.5);
   if(cut<.12)discard;
  }else if(g<edge)discard;
  c*=.38+g*.85;
 }else c*=1.105-.33*abs(st.x);
 frag=emit(c,cut);
}
`;
  const ornamentVS =
    corners +
    `
layout(location=0)in vec3 center;layout(location=1)in vec3 spec;
out vec2 co;out vec3 pos;flat out vec3 def;
void main(){
 co=corner()*1.04;pos=firShift(center);def=spec;
 gl_Position=projectP(pos+basis[0]*co.x*spec.x+basis[1]*co.y*spec.x);
}
`;
  const ornamentFS = `
in vec2 co;in vec3 pos;flat in vec3 def;out vec4 frag;
uniform int soften;
void main(){
 float r2=dot(co,co),cut=1.;
 if(soften>0){
  cut=sat((1.-r2)/max(fwidth(r2),.0001)+.5);
  if(cut<.12)discard;
  r2=min(r2,.998);
 }else if(r2>1.)discard;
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
 c+=a.rgb*flashOn(p,N)*1.5;
 frag=emit(mist(c,length(eye-pos)),cut);
}
`;
  /* Start-up helpers, drawn once on the GPU instead of being computed on the main thread. */
  // Snow grains and stone pores: normal, height, speckle. Tiles seamlessly.
  const microFS = `
in vec2 fuv;out vec4 frag;
float tile(vec2 p,float n,float s){
 vec2 i=floor(p*n),f=fract(p*n);f=f*f*(3.-2.*f);
 #define H(o) hash2(mod(i+o,n)+s)
 return mix(mix(H(vec2(0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1)),f.x),f.y);
}
float clump(vec2 p,float n,float s){
 vec2 i=floor(p*n),f=fract(p*n);float d=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 o=vec2(x,y),c=mod(i+o,n);
  vec2 q=o+vec2(hash2(c+s),hash2(c+s+41.))-f;d=min(d,dot(q,q));
 }
 return 1.-sqrt(min(d,1.));
}
float height(vec2 p){
 return tile(p,9.,3.)*.24+tile(p,23.,11.)*.17+clump(p,31.,5.)*.27+clump(p,73.,23.)*.21+tile(p,151.,31.)*.11;
}
void main(){
 const float e=1./512.;
 float h=height(fuv);
 vec2 g=vec2(height(fuv+vec2(e,0.))-height(fuv-vec2(e,0.)),height(fuv+vec2(0.,e))-height(fuv-vec2(0.,e)));
 float speck=tile(fuv,256.,71.)*.6+tile(fuv,97.,51.)*.4;
 frag=vec4(clamp(.5-g*1.9,0.,1.),sat((h-.52)*1.9+.5),speck);
}
`;
  // Smoothed slope of the snow and the horizontal direction towards the light.
  const slopeFS = `
in vec2 fuv;out vec4 frag;
float h(vec2 o){return textureLod(surface,fuv+o/vec2(1153.,1729.),0.).a*1.36;}
float lum(vec2 o){return dot(textureLod(lightfield,vec2(fuv.x,1.-fuv.y)+o/vec2(96.,-144.),4.).rgb,vec3(.3,.5,.2));}
void main(){
 float x=0.,y=0.;
 for(int i=-2;i<=2;i++){
  float w=i==0?.34:abs(i)==1?.24:.09,o=float(i);
  x+=w*(h(vec2(1.5,o))-h(vec2(-1.5,o)));
  y+=w*(h(vec2(o,1.5))-h(vec2(o,-1.5)));
 }
 vec2 s=vec2(x,y)*4.;
 vec2 g=vec2(lum(vec2(1.6,0.))-lum(vec2(-1.6,0.)),lum(vec2(0.,1.6))-lum(vec2(0.,-1.6)))/(lum(vec2(0.))+.02);
 g*=1.6/max(1.,length(g)*1.6);
 frag=vec4(clamp(s*.5+.5,0.,1.),g*.5+.5);
}
`;
  // Fresh prints: depth and the ridge pushed out around it.
  const printVS =
    corners +
    `
layout(location=0)in vec4 at;layout(location=1)in vec4 look; // x y yaw side; strength, paw
uniform vec4 printMap;
out vec2 q;flat out vec2 kind;
void main(){
 q=corner()*vec2(.12,.21);kind=look.xy;
 float yaw=at.z+at.w*.1;
 vec2 p=at.xy+vec2(sin(yaw),cos(yaw))*q.y+vec2(cos(yaw),-sin(yaw))*q.x-printMap.xy;
 if(at.w<0.)q.x=-q.x;
 gl_Position=vec4(p*printMap.z*2.,0.,1.);
}
`;
  const printFS = `
in vec2 q;flat in vec2 kind;out vec4 frag;
float oval(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
void main(){
 float d,tread=1.;
 if(kind.y>.5){
  d=oval(q-vec2(0.,-.022),vec2(.052,.042));
  for(int i=0;i<4;i++){
   float a=(float(i)-1.5)*.52;
   d=min(d,oval(q-vec2(sin(a)*.074,-.022+cos(a)*.080),vec2(.017,.021)));
  }
 }else{
  vec2 p=q;p.x-=.006*sin(p.y*17.+.8);
  d=min(oval(p-vec2(0.,.055),vec2(.050,.094)),oval(p-vec2(0.,-.092),vec2(.041,.050)));
  d=min(d,max(abs(p.x)-.030,abs(p.y+.035)-.055));
  float bars=abs(fract((p.y+abs(p.x)*.35)/.021)-.5)*2.;
  tread=.68+.32*smoothstep(.25,.62,bars);
 }
 float inside=smoothstep(.007,-.006,d);
 float ridge=smoothstep(.030,.004,d)*(1.-inside);
 frag=vec4(inside*tread,ridge,0.,1.)*kind.x;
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
    microFS,
    slopeFS,
    printVS,
    printFS,
  };
})();
