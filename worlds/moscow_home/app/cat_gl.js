/* SberKot in the street: skinning, fur, knitwear and eyes in the linear light of the boulevard.
   Slow light is found per vertex, the coat and highlights per pixel. All distances are in metres. */
const StreetCatShaders = (() => {
  // Used only when the common part of the renderer does not bring its own version.
  const missing = [
    [/vec4 emit\(vec3 \w+, ?float/, "vec4 emit(vec3 c,float share){return vec4(c,1.);}"],
    [/vec3 flashOn\(/, "vec3 flashOn(vec3 p,vec3 n){return vec3(0.);}"],
    [
      /vec3 reflectionLod\(/,
      "vec3 reflectionLod(vec3 d,float lod){return textureLod(env,vec2(fract(.5+atan(d.x,d.y)/6.2831853+.331),.5-asin(clamp(d.z,-1.,1.))/PI),lod).rgb;}",
    ],
  ]
    .filter(([has]) => !has.test(StreetShaders.common))
    .map(([, code]) => code + "\n")
    .join("");
  const vs =
    missing +
    `
layout(location=0) in vec3 point;
layout(location=1) in uvec2 kind; // style, share of the second joint
layout(location=2) in vec3 normal;
layout(location=3) in uint jointA;
layout(location=4) in vec3 pigment;
layout(location=5) in uint jointB;
uniform vec4 bones[96];
uniform vec4 bulk[7]; // head, chest, hips, thighs, sleeves: spheres that keep light away from the rest
uniform vec4 lips; // rest line of the smile: height, curve, slope, inset
uniform vec3 face; // blink, talk, ramp of the mouth
uniform vec3 key,beam;
// Light arriving over the snow from one side, blurred to about a metre and a half.
vec3 street(vec2 p){
 vec2 f=fieldUV(p);
 return mix(vec3(.29,.295,.31),textureLod(lightfield,vec2(f.x,1.-f.y),5.).rgb*4.,smoothstep(.0,.05,min(min(f.x,1.-f.x),min(f.y,1.-f.y))));
}
out vec3 wp,nor,rest,albedo,soft,lamp;
flat out int mode;
void main(){
 int a=int(jointA)*3,b=int(jointB)*3;float w=float(kind.y)*(1./255.);
 vec4 r=mix(bones[a],bones[b],w),s=mix(bones[a+1],bones[b+1],w),t=mix(bones[a+2],bones[b+2],w);
 vec4 p=vec4(point*(1./16384.),1.);
 mode=int(kind.x);
 if(mode==2||mode==3){p.z=mix(p.z,1.024+(1.024-p.z)*.004,face.x);p.y-=.012*face.x;}
 if(mode==8){
  float dz=(lips.x+lips.y*p.x*p.x-p.z)*(1.-face.y);
  p.z+=dz;p.y+=lips.z*dz-lips.w*(1.-smoothstep(0.,face.z,face.y));
 }
 rest=p.xyz;
 wp=vec3(dot(r,p),dot(s,p),dot(t,p));
 vec3 o=normal;
 if(mode==7&&abs(p.x)<.08)o.z+=3.*smoothstep(1.18,1.225,p.z); // the forelock takes the light of the crown
 nor=normalize(vec3(dot(r.xyz,o),dot(s.xyz,o),dot(t.xyz,o)));
 if(mode==6)wp.xy+=wind(wp*6.,.0011); // loose hairs shiver in the same wind as the snow
 albedo=pow(pigment,vec3(2.2));
 // The body is a handful of spheres. They darken the neck, the armpits, the space between
 // the legs and the root of the tail in any pose, and cast a soft shadow from the lamp.
 float open=1.,lit=1.;
 for(int i=0;i<7;i++){
  vec3 d=bulk[i].xyz-wp;float l=dot(d,d),q=bulk[i].w*bulk[i].w;
  open*=1.-.88*sat(dot(nor,d)*inversesqrt(l)*1.15)*min(1.,q/l);
  float f=dot(d,key);
  if(f>0.)lit*=mix(1.,smoothstep(.45,1.5,(l-f*f)/q),sat(f/bulk[i].w-.35));
 }
 if(mode==5)open*=mix(1.,.62,smoothstep(.69,.755,rest.z)*smoothstep(-.02,.04,rest.y));
 open*=mix(.42,1.,smoothstep(-.01,.085,wp.z-groundHeight(wp.xy)));
 // Sky from above, windows from the side he faces, lamplight thrown back by the snow.
 vec3 side=street(wp.xy+nor.xy*1.5),pool=min(street(wp.xy+nor.xy*.3),vec3(1.7));
 float up=.5+.5*nor.z,high=smoothstep(0.,.9,rest.z);
 soft=vec3(.105,.125,.165)*(.35+.65*up);
 soft+=min(side,vec3(2.))*(.13+.17*(1.-abs(nor.z)));
 soft+=pool*vec3(.94,.98,1.06)*(1.-up)*(.26-.10*high);
 // The spruce is a tall lantern full of small warm bulbs.
 vec3 f=vec3(tree,1.2+.8*rest.z)-wp;float q=dot(f,f);
 soft+=vec3(1.,.56,.20)*1.9*sat(.42+.58*dot(nor,f)*inversesqrt(q))/(1.+q*.42)*(1.-smoothstep(60.,150.,q));
 soft=soft*open+flashOn(wp,nor)*(.4+.6*open);
 lamp=beam*mix(.2,1.,lit)*(.45+.55*open)*.67;
 gl_Position=projectP(wp);
}
`;
  const fs =
    missing +
    `
in vec3 wp,nor,rest,albedo,soft,lamp;
flat in int mode;
uniform vec3 key;
uniform vec3 face;
uniform float near1; // 0 in reflections and far away
out vec4 frag;
float hash3(vec3 p){
 p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);
 return fract((p.x+p.y)*p.z);
}
float grain(vec3 p){
 vec3 g=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 vec2 q=vec2(1,0);
 return mix(mix(mix(hash3(g),hash3(g+q.xyy),u.x),mix(hash3(g+q.yxy),hash3(g+q.xxy),u.x),u.y),
  mix(mix(hash3(g+q.yyx),hash3(g+q.xyx),u.x),mix(hash3(g+q.yxx),hash3(g+q.xxx),u.x),u.y),u.z);
}
// Snowflakes that landed on him and did not melt yet. Each one twinkles at its own angle.
float settled(vec3 p,vec3 v,float up,float px){
 float s=0.;
 for(int i=0;i<2;i++){
  float cell=i==0?.0118:.019;
  vec3 g=p/cell+float(i)*7.3,id=floor(g);
  float h=hash3(id+3.7);
  if(h>.26*air.w*up)continue;
  vec3 c=vec3(hash3(id+11.1),hash3(id+23.9),hash3(id+37.3))*.6+.2;
  // A small irregular crystal rather than a bead.
  vec3 q=(fract(g)-c)*(.75+.7*vec3(fract(h*131.),fract(h*177.),fract(h*211.)));
  float r=(.0008+.0013*fract(h*91.))/cell,d=length(q)*(.86+.28*fract(h*39.+atan(q.x,q.y+q.z)*.955)),e=px/cell;
  float twinkle=.62+1.5*smoothstep(.93,1.,fract(h*57.+dot(v,vec3(2.1,-1.7,2.9))));
  s+=smoothstep(r+e,max(0.,r-e*.5),d)*min(1.,r*r/(e*e*.6))*twinkle;
 }
 return s;
}
// Garland light that slips around the outline when he stands between the visitor and the spruce.
vec3 fairy(vec3 v,vec3 n){
 vec3 f=vec3(tree,1.9)-wp;float q=dot(f,f),k=inversesqrt(q);
 return vec3(1.,.60,.24)*sat(.35-.75*dot(v,f)*k)*sat(.55+.45*dot(n,f)*k)*4.6/(1.+q*.16)*(1.-smoothstep(60.,150.,q));
}
void main(){
 vec3 N=normalize(nor),V=eye-wp;float dist=length(V);V/=dist;
 if(mode==6&&dot(N,V)<0.)N=normalize(N-1.2*dot(N,V)*V);
 float ndv=max(0.,dot(N,V)),nl=dot(N,key);
 vec3 H=normalize(V+key);float nh=max(0.,dot(N,H));
 float px=dist*2./(lens.y*resolution.y);
 float rim=pow(1.-ndv,3.),share=1.;
 vec3 base=albedo,c;
 if(mode==0||mode==6||mode==7||mode==9){
  // Fur scatters light around the edge of the shadow and glows along the outline.
  float wrap=sat(nl*.68+.32);
  vec3 axis=normalize(vec3(rest.x*1.3,-1.,-.86));
  if(mode==7)axis=normalize(vec3(rest.x*5.1,-1.,(rest.z-1.015)*4.7));
  if(mode==9)axis=normalize(vec3(.15,-.45,rest.z<.33?-.4:1.));
  float close=near1*(1.-smoothstep(.0011,.0032,px)),comb=.5;
  if(close>.01){
   vec3 strands=(rest-.88*dot(rest,axis)*axis)*660.;
   comb=.64*grain(strands)+.36*grain(strands*2.4);
  }
  float lock=(comb-.5)*close;
  c=base*(1.+lock*.62)*(soft+lamp*wrap*(1.+lock*.5));
  vec3 behind=reflectionLod(normalize(N*.6-V),4.);
  float halo=sat(dot(-V,key)*.7+.3);
  c+=rim*(.16+base*.42)*(soft*.55+behind*.35+fairy(V,N)+lamp*(.25+1.1*halo)*sat(nl*.6+.5));
  c+=(base*.5+.02)*lamp*pow(nh,14.)*(.18+lock*.5);
 }else if(mode==5){
  float wrap=sat(nl*.80+.20);
  vec2 uv=vec2((rest.x+rest.y*.416)*216.,rest.z*320.);
  float quality=1.-smoothstep(.26,.94,max(length(dFdx(uv)),length(dFdy(uv))));
  float knit=cos(6.28318*uv.x+1.3*cos(uv.y*3.14159))*.11+sin(uv.y*6.28318)*.055;
  // The film curve washes saturated greens out, so the wool starts purer than the paint chart.
  base*=vec3(.74,.90,.86);
  c=base*(1.+quality*knit)*(soft+lamp*wrap);
  c+=rim*(base*.55+.022)*(soft*.8+fairy(V,N)+lamp*sat(nl+.4));
  c*=1.-.24*exp(-25600.*(rest.z-.418)*(rest.z-.418));
 }else if(mode==2){
  // Wet, slightly glowing eyes. The street is mirrored in them.
  vec3 R=reflect(-V,N);
  float fres=.035+.60*pow(1.-ndv,4.);
  c=base*(soft*1.05+lamp*(.30+.45*sat(nl))+.17);
  c*=mix(1.,.58,smoothstep(1.026,1.058,rest.z));
  c+=min(reflectionLod(R,1.2),vec3(2.5))*fres*.7*(1.-.85*face.x);
  c+=(lamp+.12)*(1.5*pow(nh,320.)+.025*pow(nh,40.));
  c*=1.-.88*face.x*face.x; // closed lids leave a dark line
  share=.6;
 }else if(mode==3){
  c=vec3(.95,.98,1.04)*(.75+.9*dot(soft+lamp,vec3(.3333)));
  c*=1.-face.x;
  share=0.;
 }else if(mode==4){
  vec3 R=reflect(-V,N);
  c=base*(soft+lamp*sat(nl*.85+.15));
  c+=reflectionLod(R,2.6)*(.03+.40*pow(1.-ndv,4.))+lamp*(.28*pow(nh,30.)+.05*pow(nh,6.));
 }else if(mode==8){
  c=base*(soft*.75+lamp*.35*sat(nl+.3))*mix(.4,1.,face.y);
  c+=lamp*.12*pow(nh,20.);
 }else{
  c=base*(soft+lamp*sat(nl*.8+.2))+lamp*.04*pow(nh,12.);
 }
 if(near1>0.&&px<.0045&&air.w>.01&&(mode==5||mode==0||mode==7||mode==9||mode==6)){
  float up=smoothstep(.30,.85,N.z)*(mode==7?.6:1.);
  if(up>0.){
   float s=settled(rest,V,up,px)*(1.-smoothstep(.0028,.0045,px));
   c=mix(c,(soft*1.15+lamp*.8+.03)*vec3(.95,.98,1.03),min(s,.92))+max(0.,s-.92)*(lamp+soft)*.9;
  }
 }
 frag=emit(mist(c,dist),share);
}
`;
  return { vs, fs };
})();

class StreetCatGL {
  // Body parts used for soft occlusion: joint, rest centre, radius.
  static bulk = [
    [2, 0, -0.01, 1.0, 0.245],
    [1, 0, -0.015, 0.62, 0.155],
    [0, 0, -0.01, 0.42, 0.135],
    [6, -0.088, 0, 0.255, 0.078],
    [10, 0.088, 0, 0.255, 0.078],
    [15, -0.245, -0.004, 0.485, 0.06],
    [19, 0.245, -0.004, 0.485, 0.06],
  ];
  // The same spheres in the world, for the current pose. The software renderer uses them too.
  static shade(m, out) {
    for (let i = 0, k = 0; i < StreetCatGL.bulk.length; i++) {
      const s = StreetCatGL.bulk[i];
      for (let q = s[0] * 12, end = q + 12; q < end; q += 4)
        out[k++] = m[q] * s[1] + m[q + 1] * s[2] + m[q + 2] * s[3] + m[q + 3];
      out[k++] = s[4];
    }
  }
  constructor(gpu, source) {
    const g = (this.gl = gpu.gl);
    this.lods = source.lods;
    this.level = 0;
    this.bulk = new Float32Array(StreetCatGL.bulk.length * 4);
    const m = source.mouth || { z: 0.9165, curve: 3.3777, slope: 0.38, inset: 0.02, ramp: 0.12 };
    this.lips = [m.z, m.curve, m.slope, m.inset];
    this.ramp = m.ramp;
    if (!gpu.prog.cat) gpu.program("cat", StreetCatShaders.vs, StreetCatShaders.fs);
    const { p, u } = gpu.prog.cat;
    g.useProgram(p);
    gpu.slots.forEach((k, i) => u[k] && g.uniform1i(u[k], i));
    this.va = gpu.vao();
    gpu.buffer(source.vertices);
    gpu.attr(0, 3, g.SHORT, 16, 0);
    gpu.attr(1, 2, g.UNSIGNED_BYTE, 16, 6, 0, false, true);
    gpu.attr(2, 3, g.BYTE, 16, 8, 0, true);
    gpu.attr(3, 1, g.UNSIGNED_BYTE, 16, 11, 0, false, true);
    gpu.attr(4, 3, g.UNSIGNED_BYTE, 16, 12, 0, true);
    gpu.attr(5, 1, g.UNSIGNED_BYTE, 16, 15, 0, false, true);
    gpu.buffer(source.indices, true);
    g.bindVertexArray(null);
  }
  // Levels follow the height on screen. The gap between the limits stops flicker at a border.
  choose(px) {
    let k = this.level;
    if (k === 0 && px < 225) k = 1;
    else if (k > 0 && px > 270) k = 0;
    if (k === 1 && px < 82) k = 2;
    else if (k === 2 && px > 100) k = 1;
    return (this.level = k);
  }
  draw(gpu, cat, opts) {
    if (!cat || !cat.enabled) return;
    const m = cat.rig,
      // Middle of the body. The matrix of the pelvis carries jumps and spins as well.
      x = m[2] * 0.65 + m[3],
      y = m[6] * 0.65 + m[7],
      z = m[10] * 0.65 + m[11];
    if (!gpu.onScreen(x, y, z, 1.02)) return;
    const g = this.gl,
      mirror = !!opts?.mirror,
      e = gpu.eye,
      d = Math.hypot(x - e[0], y - e[1], z - e[2]),
      k = mirror ? 2 : this.choose((1.3 * gpu.ly * gpu.h * 0.5) / Math.max(d, 0.3)),
      b = this.bulk,
      u = gpu.use("cat");
    StreetCatGL.shade(m, b);
    g.uniform4fv(u["bones[0]"], m);
    g.uniform4fv(u["bulk[0]"], b);
    g.uniform4fv(u.lips, this.lips);
    g.uniform3f(u.face, cat.blink, cat.talk, this.ramp);
    g.uniform3fv(u.key, cat.key);
    g.uniform3fv(u.beam, cat.light);
    g.uniform1f(u.near1, k < 2 ? 1 : 0);
    g.bindVertexArray(this.va);
    const lod = this.lods[k];
    g.drawElements(g.TRIANGLES, lod.count, g.UNSIGNED_INT, lod.first * 4);
    gpu.tris += lod.count / 3;
    g.bindVertexArray(null);
  }
}
