// 30 affine skinning matrices per shared pose. Forward is local +Y, up is Z.
async function loadDog() {
  const [meta,raw,light]=await Promise.all([readData("dog.json"),unpack("dog.gz"),unpack("bounce.gz")]);
  if(light.byteLength!==72*90*84*3)throw Error("Ошибка карты света собаки");
  if (raw.byteLength !== meta.n * 72 + meta.ni * 2) throw Error("Ошибка пакета анимации");
  return {
    ...meta,
    light:new Uint8Array(light),
    vertices: new Float32Array(raw, 0, meta.n * 18),
    indices: new Uint16Array(raw, meta.n * 72, meta.ni),
  };
}
const D3 = (() => {
  const unit = [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
  ].flat();
  const cos = Math.cos,
    sin = Math.sin;
  const apply = (a, v) => [
    a[0] * v[0] + a[1] * v[1] + a[2] * v[2] + a[3],
    a[4] * v[0] + a[5] * v[1] + a[6] * v[2] + a[7],
    a[8] * v[0] + a[9] * v[1] + a[10] * v[2] + a[11],
  ];
  const mul = (a, b) => {
    let m = [];
    for (let i = 0; i < 12; i += 4)
      for (let j = 0; j < 4; j++)
        m.push(a[i] * b[j] + a[i + 1] * b[4 + j] + a[i + 2] * b[8 + j] + (j === 3 ? a[i + 3] : 0));
    return m;
  };
  const mov = ([x, y, z]) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
  const ax = (t) => [1, 0, 0, 0, 0, cos(t), -sin(t), 0, 0, sin(t), cos(t), 0];
  const ay = (t) => [cos(t), 0, sin(t), 0, 0, 1, 0, 0, -sin(t), 0, cos(t), 0];
  const az = (t) => [cos(t), -sin(t), 0, 0, sin(t), cos(t), 0, 0, 0, 0, 1, 0];
  const put = (v, to, r = unit) => mul(mov(to), mul(r, mov([-v[0], -v[1], -v[2]])));
  const around = (v, r) => put(v, v, r);
  return { unit, apply, mul, ax, ay, az, put, around, mov };
})();
const GAIT = 0.67;
class DogModel {
  constructor(source) {
    this.source = source;
    this.rig = new Float32Array(source.pivots.length * 12);
    this.phase = this.speed = this.t = this.look = this.tilt = 0;
    this.x = -1.63;
    this.y = 2.646;
    this.yaw = 2.42;
    this.mode = "stroll";
    this.show = true;
    this.blink = 0;
    this.paws = [];
    this.head = [];
  }
  dist(x, y) {
    return Math.hypot(this.x - x, this.y - y);
  }
  pose(dt, hero) {
    const { mul, ax, ay, az, apply, put, around, mov } = D3;
    const { sin, cos, atan2, hypot } = Math;
    const t = this.t,
      p = this.source.pivots,
      u = this.phase * TAU;
    const walking = clamp(this.speed / 0.52, 0, 1);
    const root = mul(mov([this.x, this.y, 0]), az(-this.yaw));
    const m = [];
    const breathe = 0.0027 * sin(3.4 * t);
    const slide = 0.008 * walking * sin(u);
    const bob = 0.007 * walking * sin(2 * u - 0.93) + breathe;
    m[0] = mul(
      mov([slide, 0, bob]),
      around(p[0], mul(ax(0.013 * walking * cos(u)), ay(0.022 * walking * sin(u - 0.6)))),
    );
    const d = this.dist(hero.x, hero.y);
    const angle = nearAngle(atan2(hero.x - this.x, hero.y - this.y) - this.yaw);
    const attentive =
      (this.mode === "follow" || d < 2.95) && Math.abs(angle) < 1.76 && this.lineOfSight !== false;
    const sniff = !attentive && this.mode !== "stay" ? Math.pow(Math.max(0, sin(t * 0.758 + 0.44)), 5) : 0;
    let turn = attentive ? clamp(angle, -1.24, 1.24) * 0.84 : 0.285 * sin(t * 1.77) + 0.116 * cos(t * 0.73);
    const look = attentive
      ? clamp(atan2(hero.z - 0.64, Math.max(0.34, d - 0.39)) * 0.72, -0.38, 0.66)
      : -0.09 + 0.064 * sin(t * 1.25) - 0.725 * sniff;
    const clearance = (offset) => {
      if (!this.level) return 0.7;
      return this.level.signed(this.x + sin(this.yaw) * offset, this.y + cos(this.yaw) * offset);
    };
    const faceSpace = Math.min(
      clearance(0.663) - 0.073,
      clearance(0.585) - 0.118,
      clearance(0.461) - 0.135,
    );
    const freedom = clamp(faceSpace / 0.279, 0, 1);
    turn *= freedom;
    let k = dt ? 1 - Math.exp(-dt * 6.4) : 1;
    this.look = clamp(this.look + k * (turn - this.look), -1.22 * freedom, 1.22 * freedom);
    this.tilt += k * (look - this.tilt);
    m[1] = mul(
      m[0],
      around(p[1], mul(az(-0.36 * this.look), ax(0.34 * this.tilt + 0.023 * sin(u) * walking))),
    );
    const tilt = 0.07 * sin(1.81 * t) + 0.095 * (attentive ? 1 : 0) * Math.sin(0.96 * t);
    m[2] = mul(
      m[1],
      around(p[2], mul(az(-0.64 * this.look), mul(ax(0.66 * this.tilt + 0.017 * sin(t * 3.8)), ay(tilt)))),
    );
    this.head = apply(mul(root, m[2]), [0, 0.662, 0.593]);
    m[3] = mul(m[2], around(p[3], ax(-0.021 + 0.02 * cos(7.9 * t) + 0.031 * sniff)));
    for (let i = 4; i < 6; i++)
      m[i] = mul(
        m[2],
        around(
          p[i],
          mul(
            ay((i === 4 ? 1 : -1) * (0.054 + 0.134 * walking * cos(2 * u + 0.4) + 0.089 * sin(6 * t))),
            ax(0.09 * sin(t * 3.4 + i)),
          ),
        ),
      );
    this.blink = clamp((sin(t * 2.26 - 2) - 0.968) * 43, 0, 1);
    // Four-beat walk: 61% stance, diagonally offset by a quarter step.
    for (let i = 0; i < 4; i++) {
      const j = 6 + 4 * i,
        [a, b, c, e] = p.slice(j, j + 4);
      const f = (this.phase + [0, 0.5, 0.73, 0.23][i]) % 1;
      const r = clamp((f - 0.61) / 0.39, 0, 1),
        lift = sin(r * Math.PI) ** 1.45;
      const reach = GAIT * walking * (f < 0.61 ? 0.305 - f : -0.305 + 0.61 * (r * r * (3 - 2 * r)));
      let A = apply(m[0], a),
        C = [c[0], c[1] + reach, c[2] + lift * 0.078 * walking];
      let l1 = hypot(b[1] - a[1], b[2] - a[2]),
        l2 = hypot(c[1] - b[1], c[2] - b[2]);
      let y = C[1] - A[1],
        z = C[2] - A[2],
        length = hypot(y, z);
      const foot = C[1] - c[1];
      // shoulder blade moves fore and aft during stance to keep the paws planted
      A[1] += (i < 2 ? 0.42 : 0.25) * foot;
      y = C[1] - A[1];
      length = hypot(y, z);
      if (length > l1 + l2 - 0.001) {
        let diff = length - l1 - l2 + 0.001;
        A[1] += (diff * y) / length;
        A[2] += (diff * z) / length;
        y = C[1] - A[1];
        z = C[2] - A[2];
        length = hypot(y, z);
      }
      const proj = ((l1 * l1 - l2 * l2 + length * length) * 0.5) / length;
      const height = (i < 2 ? -1 : 1) * Math.sqrt(Math.max(0, l1 * l1 - proj * proj));
      const B = [b[0], A[1] + (proj * y - height * z) / length, A[2] + (proj * z + height * y) / length];
      const angle = (v, w) => atan2(w[2] - v[2], w[1] - v[1]);
      m[j] = put(a, A, ax(angle(A, B) - angle(a, b)));
      m[j + 1] = put(b, B, ax(angle(B, C) - angle(b, c)));
      const roll = -0.35 * walking * lift * cos(piDog * r);
      m[j + 2] = put(c, C, ax(roll * 0.63));
      m[j + 3] = put(e, apply(m[j + 2], e), ax(roll));
      this.paws[i] = apply(mul(root, m[j + 3]), [e[0], e[1] + 0.036, 0.003]);
    }
    let parent = m[0],
      restTilt = 0;
    const tight =
      1 -
      clamp(
        Math.min(clearance(-0.705) - 0.166, clearance(-0.581) - 0.081, clearance(-0.451) - 0.061) / 0.25,
        0,
        1,
      );
    const low = [0.7, 1.27, 1.48, 1.58, 1.42, 1.1, 0.35, -0.47];
    const rest = [0.446, 0.69, 0.925, 1.085, 0.983, 0.664, 0.261, -0.061];
    for (let i = 0; i < 8; i++) {
      let j = i + 22;
      const happy = attentive || this.mode === "follow";
      let wag = (happy ? 0.139 : 0.057) * sin((happy ? 7.2 : 4.71) * t - i * 0.29);
      let up =
        -0.027 - (happy ? 0.061 : 0.023) * (0.75 + 0.23 * sin(4.1 * t)) + 0.028 * sin(t * 3 + i * 0.48);
      const fold = low[i] - rest[i];
      up += (fold - restTilt - up) * tight;
      restTilt = fold;
      wag *= 1 - 0.947 * tight;
      parent = m[j] = mul(parent, around(p[j], mul(az(wag), ax(up))));
    }
    for (let i = 0; i < m.length; i++) this.rig.set(mul(root, m[i]), i * 12);
  }
}
const piDog = Math.PI;
const DOG_VS = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 nor;
layout(location=2) in vec3 pigment;
layout(location=3) in float kind;
layout(location=4) in vec4 weights;
layout(location=5) in vec4 joints;
uniform vec4 pose[90];uniform float blink;
out vec3 N,C,P,Q,room;out float mode;
uniform highp sampler3D bounce;
vec3 lobe(vec3 at,float side){
 vec3 a=textureLod(bounce,vec3(at.xy,(at.z+side*7.)/84.),0.).rgb;
 vec3 b=textureLod(bounce,vec3(at.xy,(at.z+(side+6.)*7.)/84.),0.).rgb;
 return mix(a*a,b*b,noon)*5.5;
}
void main(){
 vec3 p=pos,n=nor;
 if(kind>1.5)p.z=mix(p.z,.647,blink*.97);
 vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);
 for(int i=0;i<4;i++){
  int k=3*int(joints[i]+.1);
  a+=weights[i]*pose[k];b+=weights[i]*pose[k+1];c+=weights[i]*pose[k+2];
 }
 vec4 l=vec4(p,1.);
 N=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));
 P=vec3(dot(a,l),dot(b,l),dot(c,l));
 vec3 axis=N*inversesqrt(max(.00001,dot(N,N)));
 vec3 amount=axis*axis;
 vec3 uvw=vec3(((P.xy+vec2(4.8,5.913))*vec2(71./9.6,89./12.)+.5)/vec2(72.,90.),clamp((P.z-.021)/.133+.5,.5,6.5));
 room=lobe(uvw,axis.x<0.?1.:0.)*amount.x+lobe(uvw,axis.y<0.?3.:2.)*amount.y+lobe(uvw,axis.z<0.?5.:4.)*amount.z;
 C=pigment;mode=kind;Q=pos;gl_Position=projectP(P);
}`;
const DOG_FS = `
in vec3 N,C,P,Q,room;in float mode;
uniform vec4 clipPlane;
uniform float daylight;
out vec4 frag;
float hash(vec3 p){
 p=fract(p*.1031);
 p+=dot(p,p.yxz+33.33);
 return fract((p.x+p.y)*p.z);
}
void main(){
 if(dot(vec4(P,1.),clipPlane)<.0002)discard;
 vec3 n=normalize(N),v=normalize(eye-P);
 vec3 sun=normalize(mix(vec3(-1.,.24,.29),vec3(-.53,.84,.72),noon));
 float diff=max(0.,dot(n,sun)*.83+.17);
 float rim=pow(1.-max(0.,dot(n,v)),3.);
 float spec=pow(max(0.,dot(reflect(-sun,n),v)),23.);
 vec3 light=mix(vec3(.762,.719,.68),vec3(.836,.868,.917),noon)*(.074+.585*(n.z*.5+.5));
 light+=mix(vec3(.851,.607,.423),vec3(.788,.723,.634),noon)*diff*daylight;
 float w1=max(0.,dot(n,normalize(vec3(-.31,.856,.37))));
 light+=mix(vec3(.128,.139,.155),vec3(.204,.23,.258),noon)*w1*daylight;
 light+=.068*max(.0,-n.z)*vec3(.98,.88,.741);
 light=mix(light,min(vec3(2.62),room*1.075),.79);
 float foot=.49+.51*smoothstep(.0,.143,P.z);
 vec3 c=linearize(C)*light*foot;
 if(mode<.5){
  vec3 u=(Q+vec3(.012*sin(Q.y*24.+Q.z*8.),0.,.008*sin(48.*Q.x)))*vec3(780.,103.,589.);
  float noise=hash(floor(u))+hash(floor(1.7*u+.27))-1.;
  float mip=1.-smoothstep(.00089,.007,length(fwidth(Q)));
  c*=1.+.276*noise*mip;
  float jaw=length((Q-vec3(0.,.534,.529))*vec3(1.,.8,1.));
  c*=.69+.31*smoothstep(.05,.126,jaw);
  float neck=length((Q-vec3(0.,.448,.523))*vec3(1.,.85,1.));
  c*=.65+.35*smoothstep(.073,.181,neck);
  vec2 head=(Q.yz-vec2(.44,.637))*vec2(1.,2.);
  c*=1.-.155*exp(-120.*dot(head,head))*smoothstep(.046,.087,abs(Q.x));
  c*=.67+.33*smoothstep(.162,.39,Q.z);
  c+=.006*max(0.,n.z);
  c+=vec3(.83,.691,.5)*(rim*(.04+.224*diff)*min(1.,daylight)*min(1.,room.r*2.)+.012*spec);
 }else if(mode<2.5){
   float reflected=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.31,.856,.37)))),34.);
   c+=.047*spec+rim*.027+reflected*vec3(.15,.19,.216);
 }
 if(mode>2.5)c+=vec3(1.68);
 frag=vec4(mapColor(c),1.);
}`;
class DogGPU {
  constructor(gpu, d) {
    const g = gpu.gl;
    this.count = d.ni;
    this.bounce=g.createTexture();
    g.bindTexture(g.TEXTURE_3D,this.bounce);
    g.texImage3D(g.TEXTURE_3D,0,g.RGB8,72,90,84,0,g.RGB,g.UNSIGNED_BYTE,d.light);
    g.texParameteri(g.TEXTURE_3D,g.TEXTURE_MAG_FILTER,g.LINEAR);
    g.texParameteri(g.TEXTURE_3D,g.TEXTURE_MIN_FILTER,g.LINEAR);
    for(const k of [g.TEXTURE_WRAP_R,g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_3D,k,g.CLAMP_TO_EDGE);
    gpu.program("dog", DOG_VS, DOG_FS);
    this.vao = g.createVertexArray();
    g.bindVertexArray(this.vao);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, d.vertices, g.STATIC_DRAW);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, d.indices, g.STATIC_DRAW);
    let j = 0;
    for (let [i, n] of [3, 3, 3, 1, 4, 4].entries()) {
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, n, g.FLOAT, false, 72, j * 4);
      j += n;
    }
    g.bindVertexArray(null);
  }
  pose(d) {
    this.d = d;
  }
  render(gpu, clip) {
    const g = gpu.gl,
      u = gpu.use("dog"),
      d = this.d;
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_3D,this.bounce);
    g.uniform1i(u.bounce,0);
    g.uniform4fv(u.pose, d.rig);
    g.uniform1f(u.blink, d.blink);
    g.uniform4fv(u.clipPlane, clip ? gpu.clip : [0, 0, 0, 1]);
    g.uniform1f(u.daylight, clamp(Math.max((-d.x - 0.44) * 0.26, (d.y - 0.84) * 0.33) + 0.24, 0.24, 1.22));
    g.bindVertexArray(this.vao);
    g.drawElements(g.TRIANGLES, this.count, g.UNSIGNED_SHORT, 0);
    g.bindVertexArray(null);
  }
}
