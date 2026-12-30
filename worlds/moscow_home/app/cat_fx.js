/* Snowballs, snow puffs, hearts and New Year fireworks around the walking cat.
 * Every particle follows a closed-form path, so a burst is written once and the GPU moves it.
 * Only a handful of snowballs are integrated per frame. Nothing runs while the sky is quiet. */
const FX_KIND = { spark: 0, snow: 1, heart: 2, note: 3, star: 4, glow: 5, paper: 6 };
const FX_STRIDE = 20;
const FX_GRAVITY = 9.81;
const FX_STAR = [0.66, -0.77, 6.2];
const FX_BALL = 0.052;
// Large volumes of the district: balls hit them, fireworks are never placed behind them.
const FX_TOWERS = [
  [-38.8, 20.5, -11.5, 47.3, 81],
  [11.6, 21.2, 39, 48, 81],
  [-63.8, -104.6, -25.7, -66.4, 84],
  [-18.2, -168.4, 8.1, -143, 75.5],
  [-38.2, 93.6, 88.6, 198.3, 37],
  [-50.9, -0.1, -8.68, 51.2, 5.5],
  [8.68, -0.1, 53.8, 51.3, 5.5],
  [55.9, -42.4, 131.9, 65.3, 16.8],
  [-126.1, 11.7, -80.1, 49, 12.4],
];
// Linear light. Values above one feed the bloom.
const FX_TINTS = {
  gold: [1.1, 0.62, 0.07],
  amber: [1.05, 0.42, 0.03],
  red: [1.35, 0.045, 0.035],
  rose: [1.25, 0.09, 0.36],
  green: [0.05, 1.05, 0.16],
  mint: [0.1, 1, 0.6],
  blue: [0.09, 0.26, 1.7],
  ice: [0.34, 0.72, 1.2],
  violet: [0.62, 0.09, 1.5],
  white: [1, 0.9, 0.74],
};
const FX_PAIRS = [
  ["red", "gold"],
  ["green", "white"],
  ["blue", "ice"],
  ["violet", "rose"],
  ["gold", "white"],
  ["mint", "blue"],
  ["rose", "gold"],
];

/* Heights are not a part of the walking grid. Restore them from the footprint of each obstacle. */
class StreetSolids {
  constructor(level) {
    this.level = level;
    this.tops = level.shapes.map((s) => {
      if (!s.pts) return s.r > 1 ? 6.1 : s.r > 0.2 ? 0.8 : s.r > 0.095 ? 4.4 : s.r > 0.092 ? 5.1 : 4.4;
      const p = s.pts;
      let area = 0,
        rim = 0;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        area += p[j] * p[i + 1] - p[i] * p[j + 1];
        rim += Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]);
      }
      area = Math.abs(area) * 0.5;
      if (area > 200) return 5.5;
      if (area < 0.09 * rim) return 0.83; // thin rails
      if (area > 6.6) return 1.5; // parked cars
      const oblong = p.length <= 16 && rim > 4.6 && rim < 5.7 && area > 0.9 && area < 1.75;
      return oblong ? 0.48 : clamp(0.62 * Math.sqrt(area), 0.18, 1.5);
    });
  }
  /* Returns true and leaves an outward normal in nx, ny, nz. */
  inside(x, y, z, r = 0) {
    const level = this.level,
      ground = level.height(x, y);
    if (z < ground + r) {
      const a = level.height(x + 0.1, y) - level.height(x - 0.1, y),
        b = level.height(x, y + 0.1) - level.height(x, y - 0.1),
        n = Math.hypot(a, b, 0.2);
      this.nx = -a / n;
      this.ny = -b / n;
      this.nz = 0.2 / n;
      this.soft = true;
      return true;
    }
    if (z > 6.2) {
      for (let i = 0; i < 2; i++) {
        const b = FX_TOWERS[i];
        if (x > b[0] - r && y > b[1] - r && x < b[2] + r && y < b[3] + r && z < b[4]) {
          const dx = Math.min(x - b[0], b[2] - x),
            dy = Math.min(y - b[1], b[3] - y);
          this.nx = dx < dy ? Math.sign(x - (b[0] + b[2]) / 2) : 0;
          this.ny = dx < dy ? 0 : Math.sign(y - (b[1] + b[3]) / 2);
          this.nz = 0;
          this.soft = false;
          return true;
        }
      }
      return false;
    }
    const ids = level.cells.get(Math.floor(x / 4) + 256 * Math.floor(y / 4));
    if (!ids) return false;
    for (let i = 0; i < ids.length; i++) {
      const k = ids[i],
        top = this.tops[k];
      if (z - r > top) continue;
      const s = level.shapes[k];
      let d = level.distance(s, x, y);
      // The spruce stands in a metre-high box and narrows towards the star.
      if (s.r > 1 && z > 1.02) d += s.r - Math.max(0.1, 1.42 - 0.217 * z);
      if (d >= r) continue;
      const above = top - z;
      this.nz = above < 0.12 && -d > above ? 1 : 0;
      this.nx = this.nz ? 0 : level.normalX;
      this.ny = this.nz ? 0 : level.normalY;
      this.soft = s.r > 1;
      return true;
    }
    return false;
  }
  /* Free line between two points, used for hiding and for a clear view of the cat. */
  clear(ax, ay, az, bx, by, bz, step = 0.14) {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      n = Math.max(2, Math.ceil(Math.hypot(dx, dy, dz) / step));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (this.inside(ax + dx * t, ay + dy * t, az + dz * t)) return false;
    }
    return true;
  }
  /* Something solid stands between two points, not just a thin pole. Looks from the far end, where the cover is. */
  screened(ax, ay, az, bx, by, bz, step = 0.2) {
    const dx = ax - bx,
      dy = ay - by,
      dz = az - bz,
      n = Math.max(2, Math.ceil(Math.hypot(dx, dy, dz) / step));
    let run = 0;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (!this.inside(bx + dx * t, by + dy * t, bz + dz * t)) run = 0;
      else if (++run > 1) return true;
    }
    return false;
  }
  /* Open air towards a point in the sky. */
  static sky(ax, ay, az, bx, by, bz) {
    for (const b of FX_TOWERS) {
      let a = 0,
        z = 1;
      const from = [ax, ay, az],
        to = [bx, by, bz],
        low = [b[0], b[1], 0],
        top = [b[2], b[3], b[4]];
      for (let i = 0; i < 3 && a < z; i++) {
        const d = to[i] - from[i] || 1e-9,
          p = (low[i] - from[i]) / d,
          q = (top[i] - from[i]) / d;
        a = Math.max(a, Math.min(p, q));
        z = Math.min(z, Math.max(p, q));
      }
      if (a < z) return false;
    }
    return true;
  }
}

const FxShaders = (() => {
  const pointVS = `
layout(location=0)in vec4 a; // origin, birth
layout(location=1)in vec4 b; // velocity, drag
layout(location=2)in vec4 c; // first colour, radius
layout(location=3)in vec4 d; // second colour, life
layout(location=4)in vec4 e; // gravity, trail or growth, kind, seed
uniform float clock,calm;
uniform vec3 drift;
out vec4 tone;out vec2 co;out float far1,span,when;flat out vec3 look;
vec3 path(float t){
 float k=b.w,s=k>.001?(1.-exp(-k*t))/k:t;
 vec3 p=a.xyz+b.xyz*s+drift*(t-s);
 p.z-=e.x*(k>.001?(t-s)/k:.5*t*t);
 return p;
}
void main(){
 float age=clock-a.w,f=age/d.w;
 gl_Position=vec4(0.,0.,2.,1.);
 tone=vec4(0.);co=vec2(0.);far1=1.;span=0.;when=0.;look=vec3(e.z,e.w,0.);
 if(age<0.||f>=1.)return;
 int id=gl_VertexID,pair=id>>1,kind=int(e.z+.5);
 float side=float(id&1)*2.-1.;
 float scale=lens.y*resolution.y*.5;
 vec3 tint=mix(c.rgb,d.rgb,smoothstep(.18,.62,f));
 if(kind!=0){
  vec3 p=kind==4?a.xyz+b.x*vec3(cos(b.y+b.z*age),sin(b.y+b.z*age),.10*sin(b.y*2.+b.z*age*1.7)):path(age);
  if(kind==1||kind==6)p.z=max(p.z,groundHeight(p.xy)+.012);
  if(kind==2||kind==3)p+=basis[0]*sin(age*2.7+e.w*6.283)*.055*min(1.,age);
  float r=c.w*(1.+e.y*(1.-exp(-3.2*age)));
  if(kind==2||kind==3||kind==4)r*=smoothstep(0.,.16,age)*(1.+.09*sin(age*8.+e.w*9.));
  float angle=kind==6?age*(2.5+4.*e.w)+e.w*9.:kind==1?e.w*6.283:.22*sin(age*2.1+e.w*7.);
  float flip=kind==6?.25+.75*abs(cos(age*(4.+5.*e.w))):1.;
  vec2 q=vec2(side,pair==0?-1.:1.);
  vec2 turn=vec2(q.x*cos(angle)-q.y*flip*sin(angle),q.x*sin(angle)+q.y*flip*cos(angle));
  vec3 v=localOf(p);
  if(v.z<.06)return;
  float px=r*scale/v.z,least=kind==1?.7:1.;
  float keep=min(1.,px/least);r*=max(1.,least/px);
  v.xy+=turn*r;
  gl_Position=projectV(v);
  co=q;far1=v.z;look.z=r;
  float alpha=smoothstep(1.,kind==1?.25:.7,f)*keep*keep;
  if(kind==1){
   vec3 lit=.29+.86*min(spill(p.xy),vec3(1.5));
   // The second colour holds opacity. Flakes right at the lens melt before they cover the picture.
   tone=vec4(c.rgb*lit,d.r*alpha*smoothstep(.1,.45,v.z));
  }else if(kind==6){
   vec3 lit=.35+.9*min(spill(p.xy),vec3(1.4));
   tone=vec4(tint*lit*(.6+.55*flip),alpha);
  }else if(kind==5)tone=vec4(tint*pow(1.-f,2.2)*smoothstep(0.,.05,age+.015),0.);
  else tone=vec4(tint,alpha);
  return;
 }
 // A ribbon along the exact curved path: a cap, seven joints and a second cap.
 float trail=min(e.y,age),t=clamp(float(pair-1)/6.,0.,1.);
 float at=age-trail*t;
 vec3 v=localOf(path(at)),w=localOf(path(max(0.,at-.02)));
 if(v.z<.2||w.z<.2)return;
 vec2 dir=v.xy/v.z-w.xy/w.z;
 float len=length(dir);dir=len>1.e-6?dir/len:vec2(0.,1.);
 float px=c.w*scale/v.z,wide=max(px,.82);
 float keep=min(1.,px/wide);
 float halo=4.6;
 float taper=1.-.62*t;
 float cap=pair==0?1.:pair==8?-1.:0.;
 co=vec2(side,pair==0?1.:pair==8?1.:0.)*halo;
 v.xy+=(vec2(-dir.y,dir.x)*side*taper+dir*cap)*wide*halo*v.z/scale;
 gl_Position=projectV(v);
 far1=v.z;span=t;when=at;look.z=trail;
 float twinkle=.35+1.5*hash(floor(age*15.)+floor(e.w*911.));
 float glow=(1.+2.6*exp(-age*5.))*smoothstep(1.,.62,f)*mix(1.,twinkle,smoothstep(.45,.85,f)*(1.-calm));
 float haze=1.-min(.4,max(0.,v.z-2.)*.00127);
 tone=vec4(mix(tint,vec3(1.,.95,.88),.55*exp(-age*9.))*glow*haze*keep*(.4+.6*keep),0.);
}
`;
  const sparkFS = `
in vec4 tone;in vec2 co;in float far1,span,when;flat in vec3 look;out vec4 frag;
uniform sampler2D sceneDepth;
void main(){
 int kind=int(look.x+.5);
 float seed=look.y,front=depthZ(texelFetch(sceneDepth,ivec2(gl_FragCoord.xy),0).r);
 float soft=kind==1?.02+look.z*.7:kind==5?look.z*.4:.02+far1*.0012;
 float open=clamp((front-far1)/soft+(kind==1?.35:1.),0.,1.);
 if(open<=0.)discard;
 if(kind==0){
  float r2=dot(co,co);
  // A white-hot point inside a wide halo which keeps the pure colour after tone mapping.
  float core=exp(-r2*1.7),halo=.085*exp(-r2*.3)*(1.-r2/21.2);
  vec3 hue=tone.rgb*(core+max(halo,0.))+vec3(dot(tone.rgb,vec3(.1)))*core*core;
  float tail=mix(1.,.0,smoothstep(0.,1.,span));tail*=tail;
  // Embers stay where the star has passed, so a long trail glitters instead of sliding.
  float grain=hash(floor(when*46.)+floor(seed*733.));
  float ember=mix(1.,.25+2.3*grain*grain*grain,smoothstep(.02,.22,span)*smoothstep(.3,.8,look.z));
  frag=vec4(hue*tail*ember*open,0.);
  return;
 }
 float r=length(co),a;
 if(kind==1){
  float lump=noise(co*1.7+seed*47.)*.62+noise(co*4.1-seed*31.)*.3;
  a=smoothstep(1.,.12,r+lump*.52-.16)*tone.a*open;
  frag=vec4(tone.rgb*a,a);
  return;
 }
 if(kind==5){
  float g=max(0.,1.-r*r);
  frag=vec4(tone.rgb*(g*g*.35+pow(g,7.)*.65)*open,0.);
  return;
 }
 float aa=fwidth(co.x)*1.1;
 vec2 p=co*1.12;
 if(kind==2){
  p.y+=.52;p.y*=.92;p.x=abs(p.x);
  float s=p.x+p.y>1.?length(p-vec2(.25,.75))-.3536:
   sqrt(min(dot(p-vec2(0.,1.),p-vec2(0.,1.)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);
  a=smoothstep(aa,-aa,s);
  float shine=exp(-dot(co-vec2(-.34,.36),co-vec2(-.34,.36))*16.);
  frag=vec4(tone.rgb*(.8+.35*co.y+.8*shine),1.)*a*tone.a*open;
 }else if(kind==3){
  vec2 q=co-vec2(-.24,-.56);q=mat2(.92,.39,-.39,.92)*q;
  float s=length(q*vec2(1.,1.45))-.31;
  s=min(s,max(abs(co.x-.03)-.055,abs(co.y-.08)-.66));
  vec2 h=co-vec2(.03,.74);
  s=min(s,max(abs(h.y+h.x*h.x*1.1+h.x*.42)-.12,abs(h.x-.24)-.26));
  a=smoothstep(aa,-aa,s);
  frag=vec4(tone.rgb,1.)*a*tone.a*open;
 }else if(kind==4){
  const float n=1.256637;
  float k=abs(mod(atan(co.x,co.y)+n*.5,n)-n*.5);
  vec2 q=r*vec2(sin(k),cos(k))-vec2(0.,.96),edge=vec2(.2292,-.6448);
  // Distance to the slanted side between a point at .96 and a notch at .39.
  float s=dot(q,normalize(vec2(-edge.y,edge.x)));
  a=smoothstep(aa,-aa,s);
  frag=vec4(tone.rgb*(1.15-.4*r),1.)*a*tone.a*open;
 }else{
  a=smoothstep(1.,1.-aa*2.,max(abs(co.x),abs(co.y)*1.25))*tone.a*open;
  frag=vec4(tone.rgb*a,a);
 }
}
`;
  const lumpVS = `
layout(location=0)in vec3 v;
layout(location=1)in vec4 place; // centre, seed
layout(location=2)in vec4 form; // half axes, turn
layout(location=3)in vec4 paint; // colour, snow
out vec3 wp,nor,bare;flat out vec4 col;
float lump(vec3 p){return noise(p.xy*1.9+p.z)+noise(p.yz*2.3-p.x*.7)+noise(p.zx*2.1+p.y*.4);}
void main(){
 vec3 q=v+place.w*17.3;
 float h=(lump(q)-1.5)*.16*paint.a;
 vec3 n=v,g=vec3(lump(q+vec3(.12,0,0)),lump(q+vec3(0,.12,0)),lump(q+vec3(0,0,.12)))-lump(q);
 n=normalize(n-g*1.05*paint.a);
 vec3 p=v*(1.+h)*form.xyz;
 n=normalize(n/form.xyz);
 float s=sin(form.w),c=cos(form.w);
 p.xy=vec2(p.x*c+p.y*s,p.y*c-p.x*s);n.xy=vec2(n.x*c+n.y*s,n.y*c-n.x*s);
 wp=place.xyz+p;nor=n;bare=v*4.+place.w*9.;col=paint;
 gl_Position=projectP(wp);
}
`;
  const lumpFS = `
in vec3 wp,nor,bare;flat in vec4 col;out vec4 frag;
void main(){
 vec3 N=normalize(nor),V=eye-wp;float d=length(V);V/=d;
 vec3 lamp=spill(wp.xy+N.xy*.25);
 float up=.5+.5*N.z,grain=noise(mat2(.8,.6,-.6,.8)*bare.xy*6.3+bare.z)*.5+noise(mat2(.6,.8,-.8,.6)*bare.yz*12.7-bare.x*.7)*.5;
 float sun=max(0.,dot(N,normalize(vec3(.39,-.57,.87))));
 float ao=mix(.62,1.,smoothstep(0.,.11,wp.z-groundHeight(wp.xy)+.05));
 vec3 lit=lamp*(.42+.5*up+.3*sun)+vec3(.03,.034,.045)*up;
 vec3 c=col.rgb*lit*mix(1.,.86+.24*grain,col.a)*ao;
 // Light wraps through packed snow at the rim.
 c+=col.a*lamp*.09*pow(1.-max(0.,dot(N,V)),2.);
 c+=col.rgb*flashOn(wp,N);
 frag=emit(mist(c,d));
}
`;
  const markVS = `
layout(location=0)in vec4 place; // centre, radius
layout(location=1)in vec4 plane; // normal, seed
layout(location=2)in vec4 state; // birth, life, shade, spare
uniform float clock;
out vec2 co;out vec3 wp;flat out vec4 look;
void main(){
 vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 float age=clock-state.x,f=age/state.y;
 look=vec4(plane.w,state.z,smoothstep(0.,.06,age+.02)*smoothstep(1.,.72,f),0.);
 vec3 n=plane.xyz;
 vec3 u=n.z>.6?vec3(1.,0.,0.):normalize(vec3(-n.y,n.x,0.)),w=cross(n,u);
 vec3 p=place.xyz+(u*q.x+w*q.y)*place.w;
 if(n.z>.6)p.z=max(p.z,groundHeight(p.xy));
 // A small step towards the eye wins over the coarse triangles of the pavement.
 p+=n*.01+normalize(eye-p)*(.02+.002*length(eye-p));co=q;wp=p;
 gl_Position=f>=1.||age<0.?vec4(0.,0.,2.,1.):projectP(p);
}
`;
  const markFS = `
in vec2 co;in vec3 wp;flat in vec4 look;out vec4 frag;
void main(){
 float r=length(co);
 if(look.y>.5){
  float a=exp(-r*r*3.)*(1.-r*r)*.85*look.z;
  if(a<.01)discard;
  frag=vec4(emit(vec3(.004)).rgb,a);
  return;
 }
 float an=atan(co.y,co.x);
 float ray=noise(vec2(an*2.6+look.x*40.,look.x*90.))*.55+noise(vec2(an*7.,look.x*37.))*.25;
 float crumbs=noise(co*7.+look.x*53.);
 float a=smoothstep(.52+ray*.5,.28+ray*.32,r)*(.62+.38*crumbs)+step(.79,crumbs)*smoothstep(1.,.6,r)*.5;
 a=min(a,1.)*look.z*.92;
 if(a<.02)discard;
 vec3 c=vec3(.84,.885,.94)*(max(spill(wp.xy),vec3(.3))*(1.05+.3*crumbs)+.05);
 frag=vec4(emit(mist(c,length(eye-wp))).rgb,a);
}
`;
  return { pointVS, sparkFS, lumpVS, lumpFS, markVS, markFS };
})();

class CatFx {
  constructor({ capacity = 4000, calm = false, seed = 4171 } = {}) {
    this.cap = capacity;
    this.calm = calm;
    this.random = rng32(seed);
    this.data = new Float32Array(capacity * FX_STRIDE);
    this.ends = new Float64Array(capacity);
    this.lumps = new Float32Array(64 * 12);
    this.marks = new Float32Array(48 * 12);
    this.balls = Array.from({ length: 24 }, () => ({ on: false, x: 0, y: 0, z: 0 }));
    this.props = [];
    this.targets = [];
    this.shells = [];
    this.events = [];
    this.flash = null;
    this.beat = 0;
    this.sound = null; // (kind, x, y, z, volume, delay)
    this.ear = null; // the listener, normally the player
    this.onSplat = null;
    this.host = null;
    this.light = { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, t: 9, last: -9 };
    this.clear();
  }
  clear() {
    this.time = 0;
    this.tail = this.head = 0; // running numbers; the slot is the remainder
    this.dirty = 0;
    this.markHead = 0;
    this.markEnd = 0;
    this.marks.fill(0);
    this.marksDirty = true;
    this.shells.length = this.events.length = this.props.length = 0;
    for (const b of this.balls) b.on = false;
    this.flying = 0;
    this.held = null;
    this.drift = [0.2, 0, 0];
    this.light.t = 9;
    this.light.last = -9;
    this.flash = null;
  }
  get count() {
    return this.head - this.tail;
  }
  get busy() {
    return this.count > 0 || this.flying > 0 || this.shells.length > 0 || this.events.length > 0;
  }
  rand(a = 1, b) {
    return b === undefined ? this.random() * a : a + this.random() * (b - a);
  }
  /* One write per particle for its whole life. */
  emit(kind, x, y, z, vx, vy, vz, o) {
    if (this.head - this.tail >= this.cap) this.tail++;
    const slot = this.head % this.cap,
      i = slot * FX_STRIDE,
      d = this.data,
      birth = this.time + (o.wait || 0),
      a = o.color,
      b = o.fade || a,
      k = o.power ?? 1;
    d[i] = x;
    d[i + 1] = y;
    d[i + 2] = z;
    d[i + 3] = birth;
    d[i + 4] = vx;
    d[i + 5] = vy;
    d[i + 6] = vz;
    d[i + 7] = o.drag || 0;
    d[i + 8] = a[0] * k;
    d[i + 9] = a[1] * k;
    d[i + 10] = a[2] * k;
    d[i + 11] = o.size;
    d[i + 12] = b[0] * k;
    d[i + 13] = b[1] * k;
    d[i + 14] = b[2] * k;
    d[i + 15] = o.life;
    d[i + 16] = o.fall ?? 0;
    d[i + 17] = o.trail || 0;
    d[i + 18] = kind;
    d[i + 19] = this.random();
    this.ends[slot] = birth + o.life;
    this.head++;
  }
  /* The same path as in the vertex shader, for Canvas mode and for sparks born on a trail. */
  at(slot, time, out = []) {
    const d = this.data,
      i = slot * FX_STRIDE,
      t = time - d[i + 3],
      k = d[i + 7];
    if (d[i + 18] === FX_KIND.star) {
      const a = d[i + 5] + d[i + 6] * t;
      out[0] = d[i] + d[i + 4] * Math.cos(a);
      out[1] = d[i + 1] + d[i + 4] * Math.sin(a);
      out[2] = d[i + 2];
      return out;
    }
    const s = k > 0.001 ? (1 - Math.exp(-k * t)) / k : t,
      w = t - s;
    out[0] = d[i] + d[i + 4] * s + this.drift[0] * w;
    out[1] = d[i + 1] + d[i + 5] * s + this.drift[1] * w;
    out[2] = d[i + 2] + d[i + 6] * s + this.drift[2] * w - d[i + 16] * (k > 0.001 ? w / k : 0.5 * t * t);
    return out;
  }

  /* ---------- snow ---------- */
  static aim(from, to, speed, gravity = FX_GRAVITY) {
    // Lower of the two arcs. Too far away: the longest throw this arm can make.
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      h = to[2] - from[2],
      d = Math.max(0.01, Math.hypot(dx, dy)),
      v = speed * speed,
      q = v * v - gravity * (gravity * d * d + 2 * h * v),
      angle = q > 0 ? Math.atan2(v - Math.sqrt(q), gravity * d) : Math.PI / 4 + Math.atan2(h, d) / 2,
      c = Math.cos(angle) * speed;
    return [(dx / d) * c, (dy / d) * c, Math.sin(angle) * speed];
  }
  throwBall(from, velocity, owner, size = FX_BALL) {
    const b = this.balls.find((v) => !v.on);
    if (!b) return null;
    b.on = true;
    b.owner = owner;
    b.size = size;
    b.seed = this.random();
    b.age = 0;
    b.spin = this.rand(-9, 9);
    [b.x, b.y, b.z] = from;
    [b.vx, b.vy, b.vz] = velocity;
    this.flying++;
    return b;
  }
  /* A powdery burst. Direction is the normal of whatever was hit. */
  puff(x, y, z, nx = 0, ny = 0, nz = 1, size = 1) {
    const n = Math.round(26 * Math.min(1.6, size)),
      white = [0.94, 0.97, 1.02];
    for (let i = 0; i < n; i++) {
      const a = this.rand(TAU),
        u = this.rand(-1, 1),
        r = Math.sqrt(1 - u * u),
        v = this.rand(0.5, 2.7) * Math.sqrt(size),
        out = this.rand(0.4, 1.5) * size;
      this.emit(
        FX_KIND.snow,
        x,
        y,
        z,
        Math.cos(a) * r * v + nx * out,
        Math.sin(a) * r * v + ny * out,
        u * v * 0.8 + nz * out + 0.5,
        { color: white, fade: [0.95, 0, 0], drag: 1.7, size: this.rand(0.006, 0.022), life: this.rand(0.5, 1.15), fall: 7 },
      );
    }
    for (let i = 0; i < 4; i++)
      this.emit(FX_KIND.snow, x, y, z, nx * 0.7 + this.rand(-0.5, 0.5), ny * 0.7 + this.rand(-0.5, 0.5), nz * 0.5 + 0.2, {
        color: white,
        fade: [0.34, 0, 0],
        drag: 3.4,
        size: 0.075 * size,
        life: this.rand(0.55, 0.95),
        fall: 0.7,
        trail: 1.3,
      });
  }
  mark(x, y, z, nx, ny, nz, radius, life = 45, shade = 0) {
    const i = (this.markHead++ % 48) * 12,
      m = this.marks;
    m.set([x, y, z, radius, nx, ny, nz, this.random(), this.time, life, shade, 0], i);
    this.markEnd = Math.max(this.markEnd, this.time + life);
    this.marksDirty = true;
  }
  /* Snow whirls up from the ground into the paw. */
  scoop(x, y, z, ground) {
    for (let i = 0; i < 3; i++) {
      const a = this.rand(TAU),
        r = this.rand(0.1, 0.34),
        t = this.rand(0.24, 0.36),
        dx = Math.sin(a) * r,
        dy = Math.cos(a) * r;
      this.emit(FX_KIND.snow, x + dx, y + dy, ground + 0.03, -dx / t, -dy / t, (z - ground) / t + 0.8 * t, {
        color: [0.95, 0.98, 1.02],
        fade: [0.95, 0, 0],
        size: this.rand(0.011, 0.024),
        life: t * 1.15,
        fall: 1.6,
      });
    }
  }
  /* A few flakes drift past the lower edge of the view. The middle of the picture stays clear. */
  splash(eye, yaw, side) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw);
    for (let i = 0; i < 30; i++) {
      const cloud = i < 6,
        lane = side + this.rand(-0.55, 0.55),
        right = clamp(lane, -1, 1) * 0.36,
        front = this.rand(0.52, 0.74);
      this.emit(
        FX_KIND.snow,
        eye[0] + s * front + c * right,
        eye[1] + c * front - s * right,
        eye[2] - this.rand(0.22, 0.38),
        s * 0.25 + c * this.rand(-0.5, 0.5),
        c * 0.25 - s * this.rand(-0.5, 0.5),
        this.rand(0.3, 1.25),
        cloud
          ? { color: [1, 1.03, 1.07], fade: [0.8, 0, 0], drag: 4, size: this.rand(0.035, 0.06), life: this.rand(0.45, 0.75), fall: 1.4, trail: 0.9 }
          : { color: [1, 1.03, 1.07], fade: [0.95, 0, 0], drag: 1.9, size: this.rand(0.005, 0.014), life: this.rand(0.5, 1), fall: 5.4 },
      );
    }
  }
  hearts(x, y, z, n = 1) {
    for (let i = 0; i < n; i++)
      this.emit(FX_KIND.heart, x + this.rand(-0.2, 0.2), y + this.rand(-0.2, 0.2), z + this.rand(0.1), 0, 0, this.rand(0.3, 0.5), {
        color: i % 3 ? [1.25, 0.12, 0.2] : [1.35, 0.33, 0.42],
        size: this.rand(0.045, 0.075),
        life: this.rand(1.4, 2.1),
        wait: i * 0.09,
      });
  }
  notes(x, y, z, n = 1) {
    const tints = [
      [0.35, 1.15, 0.5],
      [1.25, 0.75, 0.2],
      [0.4, 0.8, 1.3],
      [1.2, 0.4, 0.75],
    ];
    for (let i = 0; i < n; i++)
      this.emit(FX_KIND.note, x + this.rand(-0.35, 0.35), y + this.rand(-0.35, 0.35), z, 0, 0, this.rand(0.32, 0.55), {
        color: tints[Math.floor(this.rand(4))],
        size: this.rand(0.06, 0.085),
        life: this.rand(1.5, 2.1),
        wait: i * 0.12,
      });
  }
  dizzy(x, y, z, life = 2.6) {
    for (let i = 0; i < 6; i++)
      this.emit(FX_KIND.star, x, y, z, 0.24, (i * TAU) / 6, 4.6, { color: [1.5, 1.02, 0.25], size: 0.045, life });
  }
  confetti(x, y, z, n = 70) {
    const names = ["red", "gold", "green", "blue", "rose", "white"];
    for (let i = 0; i < n; i++) {
      const a = this.rand(TAU),
        v = this.rand(0.5, 2.6);
      this.emit(FX_KIND.paper, x, y, z, Math.cos(a) * v, Math.sin(a) * v, this.rand(2.6, 5.4), {
        color: FX_TINTS[names[i % 6]],
        power: 0.85,
        drag: 2.1,
        size: this.rand(0.014, 0.026),
        life: this.rand(2.2, 3.4),
        fall: 2.6,
      });
    }
  }

  /* ---------- fireworks ---------- */
  /* Pick a piece of open sky close to the middle of what the player sees. */
  skySpot(eye, yaw, spread = 0.42, face = false) {
    let best = null,
      top = -1e9;
    // The bright star of the spruce, seen from here.
    const [fx, fy, fz] = FX_STAR.map((v, i) => v - eye[i]),
      near = Math.hypot(fx, fy, fz),
      close = near < 26;
    for (let i = 0; i < 44; i++) {
      const wide = spread * (1 + i * 0.07),
        turn = this.rand(-wide, wide),
        far = this.rand(face ? 74 : 78, face ? 96 : 122),
        rise = this.rand(0.33, close ? 0.68 : 0.55),
        a = yaw + turn,
        x = eye[0] + Math.sin(a) * far,
        y = eye[1] + Math.cos(a) * far,
        z = clamp(eye[2] + rise * far, 35, 72),
        r = face ? 15 : 11,
        c = Math.cos(a) * r,
        s = Math.sin(a) * r;
      let open = 0;
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (StreetSolids.sky(eye[0], eye[1], eye[2], x + c * u, y - s * u, z + r * v)) open++;
      let score = open * 2.4 - Math.abs(turn) * 1.7 - Math.max(0, Math.abs(turn) - 0.5) * 6 - Math.abs(z - 52) * 0.012 + this.rand(0.8);
      if (close) {
        // It should not cover the heart of a shell, a face needs even more room.
        const dz = z - eye[2],
          cos = (fx * (x - eye[0]) + fy * (y - eye[1]) + fz * dz) / (near * Math.hypot(far, dz));
        score -= 5 * Math.max(0, 1 - Math.acos(Math.min(1, cos)) / (face ? 0.22 : 0.15));
      }
      // Leave some air between shells which are still burning.
      for (const p of this.shells) score -= Math.max(0, 1 - Math.hypot(p.x - x, p.y - y, p.z - z) / 24) * 2.6;
      if (score > top) {
        top = score;
        best = { x, y, z, open };
      }
    }
    return best;
  }
  launch(type, spot, { eye = null, tints = null, scale = 1, rise = this.rand(1.5, 1.9) } = {}) {
    const { x, y, z } = spot,
      sx = x + this.rand(-7, 7),
      sy = y + this.rand(-7, 7),
      sz = 2,
      // The rocket arrives with a little speed left, then the shell opens.
      vz = (z - sz) / rise + (FX_GRAVITY * rise) / 2,
      vx = (x - sx) / rise,
      vy = (y - sy) / rise,
      warm = [1, 0.62, 0.25];
    this.emit(FX_KIND.spark, sx, sy, sz, vx, vy, vz, {
      color: warm,
      power: 1.9,
      size: 0.15,
      life: rise + 0.04,
      fall: FX_GRAVITY,
      trail: 0.42,
    });
    for (let i = 0; i < 26; i++) {
      const t = rise * (0.22 + 0.78 * (i / 26)),
        v = vz - FX_GRAVITY * t;
      this.emit(
        FX_KIND.spark,
        sx + vx * t,
        sy + vy * t,
        sz + vz * t - (FX_GRAVITY * t * t) / 2,
        this.rand(-0.9, 0.9),
        this.rand(-0.9, 0.9),
        v * 0.12 - 1,
        { color: warm, fade: [1, 0.25, 0.05], power: 0.8, size: 0.085, life: this.rand(0.35, 0.8), wait: t, drag: 1.4, fall: 5, trail: 0.05 },
      );
    }
    this.shells.push({ type, x, y, z, at: this.time + rise, eye: eye && eye.slice(), tints, scale, open: false });
    this.hear("launch", sx, sy, 20, 0.8);
  }
  /* Outline of a cat, a heart or a ring as [right, up] with a colour name. */
  static figure(type) {
    if (CatFx.figures?.[type]) return CatFx.figures[type];
    const out = [],
      add = (x, y, tone, jitter = 0.012) => out.push([x, y, tone, jitter]);
    const line = (ax, ay, bx, by, n, tone, ends = 1) => {
      for (let i = 0; i < n; i++) {
        const t = (i + (ends ? 0 : 0.5)) / (ends ? n - 1 : n);
        add(ax + (bx - ax) * t, ay + (by - ay) * t, tone, 0.004);
      }
    };
    if (type === "heart") {
      for (let i = 0; i < 72; i++) {
        const t = (i / 72) * TAU,
          s = Math.sin(t);
        add(
          1.06 * s * s * s,
          (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15.5 + 0.12,
          "red",
          0.006,
        );
      }
      for (let i = 0; i < 34; i++) {
        const t = (i / 34) * TAU,
          s = Math.sin(t);
        add(0.6 * s * s * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 27 + 0.1, "rose");
      }
    } else if (type === "cat") {
      // Cheeks and chin, open at the top for the ears.
      for (let i = 0; i <= 44; i++) {
        const a = 0.86 + (i / 44) * (TAU - 1.72);
        add(1.1 * Math.sin(a), 0.88 * Math.cos(a), "gold", 0.004);
      }
      line(-0.3, 0.84, 0.3, 0.84, 8, "gold");
      for (const s of [-1, 1]) {
        line(s * 0.83, 0.58, s * 0.88, 1.34, 11, "gold");
        line(s * 0.88, 1.34, s * 0.3, 0.86, 11, "gold");
        line(s * 0.74, 0.8, s * 0.76, 1.08, 4, "rose");
        line(s * 0.76, 1.08, s * 0.52, 0.86, 4, "rose");
        for (let i = 0; i < 13; i++) {
          const a = (i / 13) * TAU;
          add(s * 0.42 + 0.155 * Math.sin(a), 0.14 + 0.235 * Math.cos(a), "green", 0.002);
        }
        add(s * 0.42, 0.14, "green");
        add(s * 0.42, 0.23, "green");
        add(s * 0.42, 0.05, "green");
        for (let i = 0; i < 9; i++) {
          const a = 0.2 + (i / 8) * 2.75;
          add(s * (0.16 - 0.16 * Math.cos(a)), -0.4 - 0.13 * Math.sin(a), "white", 0.002);
        }
        for (const k of [-1, 0, 1]) line(s * 0.72, -0.27 + k * 0.1, s * 1.5, -0.24 + k * 0.23, 7, "ice");
      }
      line(-0.11, -0.2, 0.11, -0.2, 4, "rose");
      line(0.07, -0.27, -0.07, -0.27, 3, "rose");
      add(0, -0.33, "rose");
    }
    (CatFx.figures ||= {})[type] = out;
    return out;
  }
  burst(type, x, y, z, { eye = null, tints = null, scale = 1 } = {}) {
    const spark = FX_KIND.spark,
      pair = tints || FX_PAIRS[Math.floor(this.rand(FX_PAIRS.length))],
      one = FX_TINTS[pair[0]],
      two = FX_TINTS[pair[1]];
    const ball = (n, speed, spreadV, make) => {
      const turn = this.rand(TAU);
      for (let i = 0; i < n; i++) {
        // A golden spiral covers the sphere evenly, small noise keeps it alive.
        const u = 1 - (2 * (i + 0.5)) / n,
          a = i * 2.39996 + turn,
          r = Math.sqrt(1 - u * u),
          v = speed * scale * this.rand(1 - spreadV, 1 + spreadV);
        make(Math.cos(a) * r * v + this.rand(-0.8, 0.8), Math.sin(a) * r * v + this.rand(-0.8, 0.8), u * v + this.rand(-0.8, 0.8), i);
      }
    };
    let light = one,
      bright = 1;
    if (type === "willow") {
      light = FX_TINTS.gold;
      ball(96, 27, 0.1, (vx, vy, vz) =>
        this.emit(spark, x, y, z, vx, vy, vz + 2, {
          color: FX_TINTS.gold,
          fade: FX_TINTS.amber,
          power: 4.6,
          drag: 1.35,
          size: 0.2,
          life: this.rand(3.1, 4),
          fall: 6.6,
          trail: 1.9,
        }),
      );
    } else if (type === "ring") {
      // Tilted hoop around a small bright heart of the opposite colour.
      const a = this.rand(TAU),
        tilt = this.rand(0.5, 1.05),
        n = [Math.cos(a) * Math.sin(tilt), Math.sin(a) * Math.sin(tilt), Math.cos(tilt)],
        l = Math.hypot(n[0], n[1]),
        u = [-n[1] / l, n[0] / l, 0],
        w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      for (let i = 0; i < 74; i++) {
        const t = (i / 74) * TAU,
          v = 40 * scale * this.rand(0.985, 1.015),
          c = Math.cos(t) * v,
          s = Math.sin(t) * v;
        this.emit(spark, x, y, z, u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s, {
          color: one,
          fade: two,
          power: 5.4,
          drag: 2.1,
          size: 0.25,
          life: this.rand(1.95, 2.2),
          fall: 4,
          trail: 0.16,
        });
      }
      ball(56, 17, 0.12, (vx, vy, vz) =>
        this.emit(spark, x, y, z, vx, vy, vz, { color: two, power: 4.6, drag: 2.1, size: 0.22, life: this.rand(1.4, 1.8), fall: 4, trail: 0.14 }),
      );
    } else if (type === "heart" || type === "cat") {
      // Flat drawings turn to the player, otherwise a heart is just a stripe.
      const from = eye || [0, 0, 1.6],
        a = Math.atan2(x - from[0], y - from[1]),
        rx = Math.cos(a),
        ry = -Math.sin(a),
        cat = type === "cat",
        k = 2.5,
        size = (cat ? 14 : 15) * scale * k;
      light = FX_TINTS[cat ? "gold" : "red"];
      for (const [px, py, tone, jitter] of CatFx.figure(type)) {
        const u = (px + this.rand(-jitter, jitter)) * size,
          w = (py + this.rand(-jitter, jitter)) * size;
        this.emit(spark, x, y, z, rx * u, ry * u, w + 1, {
          color: FX_TINTS[tone],
          power: cat ? 5 : 5.4,
          drag: k,
          size: cat ? 0.24 : 0.26,
          life: this.rand(3.1, 3.45),
          fall: 1.5,
          trail: 0.07,
        });
      }
    } else if (type === "crackle") {
      light = FX_TINTS.gold;
      ball(64, 32, 0.12, (vx, vy, vz) => {
        const slot = this.head % this.cap,
          life = this.rand(1.15, 1.6);
        this.emit(spark, x, y, z, vx, vy, vz, { color: FX_TINTS.gold, fade: FX_TINTS.white, power: 3.4, drag: 1.9, size: 0.2, life, fall: 5, trail: 0.55 });
        const p = this.at(slot, this.time + life * 0.94);
        for (let j = 0; j < 5; j++)
          this.emit(spark, p[0], p[1], p[2], this.rand(-7, 7), this.rand(-7, 7), this.rand(-7, 7), {
            color: FX_TINTS.white,
            fade: FX_TINTS.gold,
            power: 8,
            drag: 5,
            size: 0.21,
            life: this.rand(0.14, 0.34),
            wait: life * 0.94 + this.rand(0.55),
            fall: 3,
            trail: 0.04,
          });
      });
      this.events.push({ at: this.time + 1.25, kind: "crackle", x, y, z, volume: 0.8 });
    } else {
      ball(136, 38, 0.06, (vx, vy, vz) =>
        this.emit(spark, x, y, z, vx, vy, vz, { color: one, fade: two, power: 5.2, drag: 1.95, size: 0.25, life: this.rand(1.95, 2.5), fall: 5.2, trail: 0.3 }),
      );
      ball(44, 17, 0.15, (vx, vy, vz) =>
        this.emit(spark, x, y, z, vx, vy, vz, { color: two, power: 4.4, drag: 1.95, size: 0.22, life: this.rand(1.3, 1.9), fall: 5, trail: 0.16 }),
      );
      bright = 1.15;
    }
    // Bright core, a glow on the low clouds and smoke which keeps the colour for a moment.
    const calm = this.calm ? 0.35 : 1;
    this.emit(FX_KIND.glow, x, y, z, 0, 0, 0, { color: [1, 0.9, 0.76], fade: light, power: 3 * calm, size: 6.5, life: 0.36 });
    this.emit(FX_KIND.glow, x, y, z, 0, 0, 0, { color: light, power: 0.17 * calm, size: 46, life: 1.9 });
    for (let i = 0; i < 5; i++)
      this.emit(FX_KIND.glow, x, y, z, this.rand(-9, 9), this.rand(-9, 9), this.rand(-5, 6), {
        color: light.map((v) => 0.35 + 0.65 * v),
        fade: [0.5, 0.46, 0.44],
        power: 0.034,
        drag: 1.6,
        size: this.rand(6, 10),
        life: this.rand(2.6, 3.8),
        trail: 0.5,
        wait: 0.12,
      });
    this.hear("boom", x, y, z, bright);
    this.shine(x, y, z, light, bright);
  }
  /* At most three soft pulses a second, whatever the show throws up. One in 1.6 seconds for sensitive eyes. */
  shine(x, y, z, tint, power) {
    const l = this.light;
    if (this.time - l.last < (this.calm ? 1.6 : 0.36)) return;
    const k = power * (this.calm ? 0.4 : 1);
    l.last = this.time;
    l.t = 0;
    // The glow comes from the right side but from half way, clouds of falling snow carry it down.
    const e = this.ear;
    l.x = e ? (x + e.x) / 2 : x;
    l.y = e ? (y + e.y) / 2 : y;
    l.z = e ? (z + e.z) / 2 : z;
    l.r = (0.25 + 0.75 * tint[0]) * k;
    l.g = (0.25 + 0.75 * tint[1]) * k;
    l.b = (0.25 + 0.75 * tint[2]) * k;
  }
  /* Light comes first, the sound follows at 340 metres per second. */
  hear(kind, x, y, z, volume) {
    const e = this.ear;
    this.sound?.(kind, x, y, z, volume, e ? Math.min(1.2, Math.hypot(x - e.x, y - e.y, z - e.z) / 340) : 0);
  }

  /* ---------- little things on the ground ---------- */
  addProp(prop) {
    this.props.push(prop);
    if (this.props.length > 3) this.dropProp(this.props[0]);
    return prop;
  }
  dropProp(prop, burst = true) {
    const i = this.props.indexOf(prop);
    if (i < 0) return;
    this.props.splice(i, 1);
    if (burst) for (const p of prop.parts) if (p.snow) this.puff(prop.x + p.x, prop.y + p.y, prop.z + p.z, 0, 0, 1, p.r * 7);
    if (this.marks[prop.shade + 7] === prop.tag) this.marks[prop.shade + 9] = 0.001;
    this.markEnd = 0;
    for (let k = 0; k < this.marks.length; k += 12)
      this.markEnd = Math.max(this.markEnd, this.marks[k + 8] + this.marks[k + 9]);
    this.marksDirty = true;
  }
  snowman(x, y, z, yaw) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      parts = [];
    const add = (right, front, up, r, color, snow = 0, axes = [1, 1, 1]) =>
      parts.push({ x: right * c + front * s, y: front * c - right * s, z: up, r, color, snow, axes, yaw, seed: this.random() });
    const white = [0.84, 0.88, 0.93],
      coal = [0.02, 0.018, 0.02];
    add(0, 0, 0.115, 0.15, white, 1);
    add(0, 0, 0.31, 0.11, white, 1);
    add(0, 0, 0.462, 0.078, white, 1);
    // Scarf, carrot, eyes, buttons and a small green hat to match the hoodie.
    add(0, 0, 0.396, 0.098, [0.62, 0.04, 0.04], 0, [1, 1, 0.27]);
    add(0.05, 0.1, 0.335, 0.022, [0.62, 0.04, 0.04], 0, [0.9, 0.4, 2.2]);
    add(0, 0.102, 0.468, 0.013, [0.95, 0.27, 0.03], 0, [1, 3.6, 1]);
    add(0.17, 0.01, 0.345, 0.095, [0.09, 0.05, 0.03], 0, [1, 0.07, 0.07]);
    add(-0.17, 0.01, 0.345, 0.095, [0.09, 0.05, 0.03], 0, [1, 0.07, 0.07]);
    add(0.029, 0.069, 0.492, 0.0095, coal);
    add(-0.029, 0.069, 0.492, 0.0095, coal);
    add(0, 0.109, 0.335, 0.0105, coal);
    add(0, 0.108, 0.285, 0.0105, coal);
    add(0, -0.008, 0.516, 0.082, [0.02, 0.24, 0.08], 0, [1, 1, 0.3]);
    add(0, -0.01, 0.534, 0.066, [0.02, 0.3, 0.1], 0, [1, 1, 0.95]);
    add(0, -0.01, 0.602, 0.022, [0.8, 0.82, 0.86], 0.6);
    const prop = this.addProp({ x, y, z, parts, grow: 0, size: 0.17, height: 0.62 });
    prop.shade = (this.markHead % 48) * 12;
    this.mark(x, y, z, 0, 0, 1, 0.47, 1e6, 1);
    prop.tag = this.marks[prop.shade + 7];
    return prop;
  }

  /* ---------- time ---------- */
  update(dt, level) {
    if (dt > 0.2) dt = 0.2;
    if (level && (!this.solids || this.solids.level !== level)) this.solids = new StreetSolids(level);
    const light = this.light;
    if (!this.busy && light.t > 1 && !this.props.length) {
      this.flash = null;
      if (this.host) this.host.gpu.flash = null;
      this.time += dt;
      // Rewinding while nothing is visible keeps the shader clock precise for hours.
      if (this.time > 600 && this.time > this.markEnd) {
        this.time = this.markEnd = 0;
        this.tail = this.head = this.dirty = 0;
        light.last = -9;
        this.marks.fill(0);
        this.marksDirty = true;
      }
      return;
    }
    this.time += dt;
    const now = this.time;
    while (this.tail < this.head && this.ends[this.tail % this.cap] <= now) this.tail++;
    for (let i = this.events.length - 1; i >= 0; i--)
      if (this.events[i].at <= now) {
        const e = this.events.splice(i, 1)[0];
        this.hear(e.kind, e.x, e.y, e.z, e.volume);
      }
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      if (!s.open && s.at <= now) {
        s.open = true;
        this.burst(s.type, s.x, s.y, s.z, s);
        this.onBurst?.(s);
      } else if (now > s.at + 1.8) this.shells.splice(i, 1);
    }
    for (const p of this.props) p.grow = Math.min(3.4, p.grow + dt * 0.62);
    if (this.flying) this.fly(dt);
    light.t += dt;
    const k = Math.min(1, light.t / 0.05) * Math.exp(-light.t * 3.1);
    if (light.t < 1.6 && k > 0.012) {
      const f = (this.flash ||= { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0 });
      f.x = light.x;
      f.y = light.y;
      f.z = light.z;
      f.r = light.r * k;
      f.g = light.g * k;
      f.b = light.b * k;
    } else this.flash = null;
    if (this.host) this.host.gpu.flash = this.flash;
  }
  fly(dt) {
    for (const b of this.balls) {
      if (!b.on) continue;
      const speed = Math.hypot(b.vx, b.vy, b.vz),
        n = Math.max(1, Math.ceil((speed * dt) / 0.075)),
        h = dt / n;
      b.age += dt;
      for (let i = 0; i < n && b.on; i++) {
        const x = b.x,
          y = b.y,
          z = b.z;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.z += b.vz * h - 0.5 * FX_GRAVITY * h * h;
        b.vz -= FX_GRAVITY * h;
        const dx = b.x - x,
          dy = b.y - y,
          dz = b.z - z,
          len = Math.hypot(dx, dy, dz) || 1e-6;
        let struck = null,
          near = len + b.size;
        for (const t of this.targets) {
          if (t.owner === b.owner) continue;
          const d = t.test(x, y, z, dx / len, dy / len, dz / len, b.size);
          if (d < near) {
            near = d;
            struck = t;
          }
        }
        for (const p of this.props) {
          if (Math.hypot(b.x - p.x, b.y - p.y) < p.size + b.size && b.z < p.z + p.height * Math.min(1, p.grow / 3.4 + 0.3)) {
            struck = p;
            break;
          }
        }
        if (struck) {
          const k = clamp((near - b.size) / len, 0, 1);
          this.smash(b, x + dx * k, y + dy * k, z + dz * k, -dx / len, -dy / len, 0.3, struck);
        } else if (this.solids?.inside(b.x, b.y, b.z, b.size * 0.6)) {
          const s = this.solids;
          this.smash(b, x, y, z, s.nx, s.ny, s.nz, null);
        } else if (b.age > 7 || b.z < -2) this.retire(b);
      }
      if (b.on && b.age < 0.5 && this.random() < dt * 34)
        this.emit(FX_KIND.snow, b.x, b.y, b.z, b.vx * 0.3, b.vy * 0.3, b.vz * 0.3, {
          color: [0.94, 0.97, 1.02],
          fade: [0.7, 0, 0],
          drag: 3,
          size: 0.008,
          life: 0.45,
          fall: 5,
        });
    }
  }
  retire(b) {
    b.on = false;
    this.flying--;
  }
  smash(b, x, y, z, nx, ny, nz, struck) {
    this.retire(b);
    this.puff(x, y, z, nx, ny, nz, b.size / FX_BALL);
    this.hear("splat", x, y, z, struck ? 1 : 0.7);
    if (struck?.parts) this.dropProp(struck);
    else if (!struck) {
      const s = this.solids;
      // Branches shake the snow off, walls and pavements keep a white blot.
      if (!(s.soft && nz < 0.5)) {
        const up = nz > 0.5,
          gz = up && z < 2 ? s.level.height(x, y) : z;
        this.mark(x - nx * 0.02, y - ny * 0.02, up ? gz : z, nx, ny, nz, (up ? 0.19 : 0.15) * (0.8 + this.rand(0.5)));
      }
    }
    struck?.hit?.(b, x, y, z);
    this.onSplat?.(b, x, y, z, struck);
  }

  /* ---------- WebGL ---------- */
  setup(gpu) {
    const g = gpu.gl,
      S = FxShaders,
      old = this.host;
    if (old?.gpu === gpu) return old;
    if (old) old.gpu.flash = null;
    const add = (name, v, f) => {
      if (!gpu.prog[name]) gpu.program(name, v, f);
      const { p, u } = gpu.prog[name];
      g.useProgram(p);
      gpu.slots.forEach((k, i) => u[k] && g.uniform1i(u[k], i));
    };
    add("fxSparks", S.pointVS, S.sparkFS);
    add("fxLumps", S.lumpVS, S.lumpFS);
    add("fxMarks", S.markVS, S.markFS);
    const h = (this.host = { gpu });
    h.sparks = gpu.vao();
    h.sparkBuffer = gpu.buffer(this.data, false, g.DYNAMIC_DRAW);
    this.dirty = this.head;
    h.lumps = gpu.vao();
    const [ball, order] = CatFx.sphere(2);
    gpu.buffer(ball);
    gpu.attr(0, 3, g.FLOAT, 12, 0);
    gpu.buffer(order, true);
    h.lumpBuffer = gpu.buffer(this.lumps, false, g.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) gpu.attr(1 + i, 4, g.FLOAT, 48, i * 16, 1);
    h.order = order.length;
    h.marks = gpu.vao();
    h.markBuffer = gpu.buffer(this.marks, false, g.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) gpu.attr(i, 4, g.FLOAT, 48, i * 16, 1);
    g.bindVertexArray(null);
    return h;
  }
  static sphere(levels) {
    const t = (1 + Math.sqrt(5)) / 2,
      pts = [
        [-1, t, 0],
        [1, t, 0],
        [-1, -t, 0],
        [1, -t, 0],
        [0, -1, t],
        [0, 1, t],
        [0, -1, -t],
        [0, 1, -t],
        [t, 0, -1],
        [t, 0, 1],
        [-t, 0, -1],
        [-t, 0, 1],
      ];
    let faces = "0 11 5 0 5 1 0 1 7 0 7 10 0 10 11 1 5 9 5 11 4 11 10 2 10 7 6 7 1 8 3 9 4 3 4 2 3 2 6 3 6 8 3 8 9 4 9 5 2 4 11 6 2 10 8 6 7 9 8 1"
      .split(" ")
      .map(Number);
    for (let k = 0; k < levels; k++) {
      const next = [],
        seen = new Map();
      const mid = (a, b) => {
        const key = Math.min(a, b) * 65536 + Math.max(a, b);
        if (!seen.has(key)) seen.set(key, pts.push(pts[a].map((v, i) => v + pts[b][i])) - 1);
        // Points are normalised at once, so later midpoints stay on the sphere.
        const p = pts[seen.get(key)],
          l = Math.hypot(...p) / Math.hypot(1, t);
        p.forEach((v, i) => (p[i] = v / l));
        return seen.get(key);
      };
      for (let i = 0; i < faces.length; i += 3) {
        const [a, b, c] = faces.slice(i, i + 3),
          x = mid(a, b),
          y = mid(b, c),
          z = mid(c, a);
        next.push(a, x, z, b, y, x, c, z, y, x, y, z);
      }
      faces = next;
    }
    const n = Math.hypot(1, t);
    return [new Float32Array(pts.flat().map((v) => v / n)), new Uint16Array(faces)];
  }
  fillLumps() {
    const d = this.lumps;
    let n = 0;
    const put = (x, y, z, seed, a, b, c, yaw, color, snow) => {
      if (n >= 64) return;
      const i = n++ * 12;
      d[i] = x;
      d[i + 1] = y;
      d[i + 2] = z;
      d[i + 3] = seed;
      d[i + 4] = a;
      d[i + 5] = b;
      d[i + 6] = c;
      d[i + 7] = yaw;
      d[i + 8] = color[0];
      d[i + 9] = color[1];
      d[i + 10] = color[2];
      d[i + 11] = snow;
    };
    const white = CatFx.white;
    if (this.flying)
      for (const b of this.balls)
        if (b.on) put(b.x, b.y, b.z, b.seed, b.size, b.size * 0.95, b.size * 0.92, b.spin * b.age, white, 1);
    const h = this.held;
    if (h) {
      const r = FX_BALL * h.grow;
      put(h.x, h.y, h.z, 0.37, r, r, r * 0.95, 0, white, 1);
    }
    for (const p of this.props)
      p.parts.forEach((q, i) => {
        // The figure is stacked piece by piece: three balls first, then the trimmings.
        const k = clamp(p.grow - (i < 3 ? i * 0.8 : 2.35), 0, 1),
          e = k * k * (3 - 2 * k);
        if (e > 0.02)
          put(p.x + q.x, p.y + q.y, p.z + q.z * (0.8 + 0.2 * e), q.seed, q.r * q.axes[0] * e, q.r * q.axes[1] * e, q.r * q.axes[2] * e, q.yaw, q.color, q.snow);
      });
    return n;
  }
  drawOpaque(gpu) {
    const marks = this.time < this.markEnd,
      solid = this.flying || this.held || this.props.length;
    if (!marks && !solid) return;
    const g = gpu.gl,
      h = this.setup(gpu);
    if (marks) {
      const u = gpu.use("fxMarks");
      g.uniform1f(u.clock, this.time);
      g.bindVertexArray(h.marks);
      if (this.marksDirty || h.fresh !== this.markHead) {
        g.bindBuffer(g.ARRAY_BUFFER, h.markBuffer);
        g.bufferSubData(g.ARRAY_BUFFER, 0, this.marks);
        this.marksDirty = false;
        h.fresh = this.markHead;
      }
      g.enable(g.BLEND);
      g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
      g.colorMask(true, true, true, false);
      g.depthMask(false);
      g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, Math.min(48, this.markHead));
      g.depthMask(true);
      g.colorMask(true, true, true, true);
      g.disable(g.BLEND);
    }
    if (solid) {
      const n = this.fillLumps();
      gpu.use("fxLumps");
      g.bindVertexArray(h.lumps);
      g.bindBuffer(g.ARRAY_BUFFER, h.lumpBuffer);
      g.bufferSubData(g.ARRAY_BUFFER, 0, this.lumps, 0, n * 12);
      g.drawElementsInstanced(g.TRIANGLES, h.order, g.UNSIGNED_SHORT, 0, n);
      gpu.tris += (n * h.order) / 3;
    }
    g.bindVertexArray(null);
  }
  drawGlow(gpu) {
    if (this.tail === this.head) return;
    const g = gpu.gl,
      h = this.setup(gpu),
      cap = this.cap;
    g.bindVertexArray(h.sparks);
    g.bindBuffer(g.ARRAY_BUFFER, h.sparkBuffer);
    // Upload only what was born since the last picture. Both eyes share the result.
    const send = (from, to) =>
      to > from && g.bufferSubData(g.ARRAY_BUFFER, from * FX_STRIDE * 4, this.data, from * FX_STRIDE, (to - from) * FX_STRIDE);
    if (this.dirty < this.head) {
      if (this.head - this.dirty >= cap) send(0, cap);
      else {
        const a = this.dirty % cap,
          b = this.head % cap;
        if (a < b) send(a, b);
        else {
          send(a, cap);
          send(0, b);
        }
      }
      this.dirty = this.head;
    }
    const u = gpu.use("fxSparks");
    g.uniform1f(u.clock, this.time);
    g.uniform1f(u.calm, this.calm ? 1 : 0);
    g.uniform3fv(u.drift, this.drift);
    // Premultiplied: snow covers what is behind it, sparks have zero alpha and only add light.
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    const part = (from, to) => {
      if (to <= from) return;
      for (let i = 0; i < 5; i++) gpu.attr(i, 4, g.FLOAT, FX_STRIDE * 4, from * FX_STRIDE * 4 + i * 16, 1);
      g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 18, to - from);
    };
    const a = this.tail % cap,
      b = this.head % cap;
    if (a < b) part(a, b);
    else {
      part(a, cap);
      part(0, b);
    }
    g.blendFunc(g.ONE, g.ONE);
    g.bindVertexArray(null);
  }

  /* ---------- Canvas 2D ---------- */
  drawCPU(cpu) {
    if (!cpu.project || !cpu.disc) return;
    const scale = cpu.ly * cpu.h * 0.5;
    if (this.time < this.markEnd)
      for (let i = 0; i < 48; i++) {
        const m = this.marks,
          j = i * 12;
        if (m[j + 9] <= 0 || m[j + 10] > 0.5 || this.time > m[j + 8] + m[j + 9]) continue;
        const p = cpu.project(m[j] + m[j + 4] * 0.04, m[j + 1] + m[j + 5] * 0.04, m[j + 2] + 0.04);
        if (p && p[2] < 16) cpu.disc(p[0], p[1], p[2] - 0.06, (0.075 * scale) / p[2], CatFx.white, 0.5);
      }
    if (this.flying || this.held || this.props.length) {
      const n = this.fillLumps(),
        d = this.lumps;
      for (let i = 0; i < n * 12; i += 12) {
        const [a, b, c] = d.subarray(i + 4, i + 7),
          thin = Math.min(b, c),
          // Sticks and the scarf are longer than thick, a row of spots stands for them.
          n = a > 1.7 * thin ? Math.min(7, Math.ceil((1.6 * a) / thin)) : 1,
          stick = b < a * 0.5,
          sin = stick ? -Math.sin(d[i + 7]) : cpu.basis[1],
          cos = stick ? Math.cos(d[i + 7]) : cpu.basis[0],
          tone = [d[i + 8], d[i + 9], d[i + 10]];
        for (let k = 0; k < n; k++) {
          const u = n > 1 ? (a - thin) * ((2 * k) / (n - 1) - 1) : 0,
            p = cpu.project(d[i] + cos * u, d[i + 1] + sin * u, d[i + 2]);
          if (!p || p[2] < 0.1) break;
          const r = ((n > 1 ? thin : Math.max(a, c)) * scale) / p[2];
          if (r > 0.35) cpu.disc(p[0], p[1], p[2] - b, Math.max(0.8, r), tone, 0.96);
        }
      }
    }
    const live = this.head - this.tail;
    if (!live) return;
    const step = Math.max(1, Math.ceil(live / 520)),
      pos = this.scratch || (this.scratch = [0, 0, 0]),
      tone = this.toneCPU || (this.toneCPU = [0, 0, 0]);
    for (let n = this.tail; n < this.head; n += 1) {
      const slot = n % this.cap,
        i = slot * FX_STRIDE,
        d = this.data,
        kind = d[i + 18],
        age = this.time - d[i + 3],
        f = age / d[i + 15];
      if (age < 0 || f >= 1) continue;
      if (kind === FX_KIND.glow && d[i + 11] !== 6.5) continue;
      if ((kind === FX_KIND.spark || kind === FX_KIND.snow) && slot % step) continue;
      this.at(slot, this.time, pos);
      const p = cpu.project(pos[0], pos[1], pos[2]);
      if (!p || p[2] < 0.2) continue;
      const near = scale / p[2],
        mix = clamp((f - 0.18) / 0.44, 0, 1),
        first = kind === FX_KIND.snow ? 1 : 1 - mix;
      for (let c = 0; c < 3; c++) tone[c] = d[i + 8 + c] * first + (kind === FX_KIND.snow ? 0 : d[i + 12 + c] * mix);
      // Too bright a light keeps its hue here instead of turning white.
      const most = Math.max(1, tone[0], tone[1], tone[2]);
      for (let c = 0; c < 3; c++) tone[c] /= most;
      const fade = Math.min(1, (1 - f) * 1.8);
      if (kind === FX_KIND.spark) {
        const r = Math.max(cpu.h * 0.0017, d[i + 11] * near * 1.6);
        for (let c = 0; c < 3; c++) tone[c] = 0.24 + 0.76 * tone[c];
        cpu.disc(p[0], p[1], p[2], r, tone, fade);
        for (let j = 1, trail = Math.min(age, d[i + 17]); j < 4 && trail > 0.1; j++) {
          this.at(slot, this.time - (trail * j) / 4, pos);
          const q = cpu.project(pos[0], pos[1], pos[2]);
          if (q) cpu.disc(q[0], q[1], q[2], r * (0.9 - j * 0.17), tone, fade * (0.7 - j * 0.16));
        }
      } else if (kind === FX_KIND.glow) cpu.disc(p[0], p[1], p[2], Math.min(42, d[i + 11] * near * 0.6), tone, 0.35 * fade);
      else if (kind === FX_KIND.heart) {
        // Two round shoulders and a tapering point read as a heart even at ten pixels.
        const r = d[i + 11] * near;
        cpu.disc(p[0] - r * 0.4, p[1] - r * 0.25, p[2], r * 0.55, tone, fade);
        cpu.disc(p[0] + r * 0.4, p[1] - r * 0.25, p[2], r * 0.55, tone, fade);
        cpu.disc(p[0], p[1] + r * 0.2, p[2], r * 0.5, tone, fade);
        cpu.disc(p[0], p[1] + r * 0.6, p[2], r * 0.24, tone, fade);
      } else {
        const r = d[i + 11] * (1 + d[i + 17] * (1 - Math.exp(-3.2 * age))) * near;
        cpu.disc(p[0], p[1], p[2], clamp(r, 0.7, 40), tone, kind === FX_KIND.snow ? fade * clamp(d[i + 12], 0.1, 0.8) : fade);
      }
    }
  }
}
CatFx.white = [0.84, 0.885, 0.94];
