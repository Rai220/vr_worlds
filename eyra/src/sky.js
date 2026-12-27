import * as THREE from 'three'
import {starRadius} from './irradiance.js'
import {createShower} from './sky_meteors.js'

// Periodic fBm, so the weather can drift arbitrarily far. Generating a single
// set of octave sums lets clouds and belts share the same small mipmapped tile.
function makeTexture(width, height, pixels, repeat = false) {
  const map = new THREE.DataTexture(pixels, width, height)
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.generateMipmaps = true
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.needsUpdate = true
  return map
}

function turbulence(random) {
  const size = 512
  const data = new Uint8ClampedArray(size * size * 4)
  const field = new Float32Array(size * size)
  for (let ch = 0; ch < 4; ch++) {
    field.fill(0.5)
    let amplitude = 0.30
    for (let n = [8, 16, 8, 4][ch]; n <= size / 2; n *= 2) {
      const grid = Float32Array.from({ length: n * n }, () => 2 * random() - 1)
      const mask = n - 1
      for (let y = 0; y < size; y++) {
        const row = y * n / size, iy = Math.floor(row), v = row - iy
        const fy = v * v * (3 - 2 * v), j = iy * n, k = ((iy + 1) & mask) * n
        for (let x = 0; x < size; x++) {
          const col = x * n / size, ix = Math.floor(col), u = col - ix
          const fx = u * u * (3 - 2 * u), next = (ix + 1) & mask
          const a = grid[j + ix] * (1 - fx) + grid[j + next] * fx
          const b = grid[k + ix] * (1 - fx) + grid[k + next] * fx
          const val = a * (1 - fy) + b * fy
          field[y * size + x] += amplitude * (ch === 2 ? Math.abs(val) * 1.8 - 0.72 : val)
        }
      }
      amplitude *= ch === 2 ? 0.59 : 0.53
    }
    for (let i = 0; i < field.length; i++) data[4 * i + ch] = field[i] * 255
  }
  return makeTexture(size, size, new Uint8Array(data.buffer), true)
}

// Jovian cloud bands in latitude. Broad belts of pale ammonia alternate with
// darker copper and violet troughs. Mipmapping preserves the average at poles.
function belts(random) {
  const stops = [
    [0,0x463958],[.09,0x94748b],[.13,0xd29481],[.17,0x944c40],[.19,0xffbc78],
    [.205,0xab5440],[.224,0xef9755],[.25,0xffd78e],[.258,0x995047],
    [.279,0x743f4a],[.293,0xd16746],[.315,0xffc686],[.343,0xffe7bb],
    [.36,0xde9978],[.37,0x744254],[.38,0xc16e4e],[.418,0xffab61],
    [.428,0xa94e37],[.45,0xf3995b],[.47,0xfbc48a],[.49,0xffedc4],
    [.504,0xffdfa5],[.525,0xe6a062],[.546,0xa84329],[.57,0xcc6343],
    [.593,0xf5a860],[.601,0x81404a],[.61,0xec8044],[.625,0xffd5a1],
    [.66,0xffebc2],[.68,0xc99981],[.697,0xf0c99f],[.713,0x743339],
    [.724,0xce6340],[.749,0xf9974c],[.77,0xfeb66d],[.784,0x8c493e],
    [.797,0x643546],[.81,0xce7663],[.827,0xfba162],[.85,0xffd598],
    [.862,0xfde1b7],[.883,0xaa7974],[.897,0x6a4454],[.906,0xe69072],
    [.919,0xfacb98],[.946,0x9e5951],[.97,0xc38a89],[1,0x645277],
  ]
  const width=4096, pixels=new Uint8ClampedArray(4*width)
  let k=0
  for(let i=0;i<width;i++){
    const t=i/(width-1)
    if(t>stops[k+1][0])k++
    const [x,a]=stops[k], [y,b]=stops[k+1]
    const f=(t-x)/(y-x)
    const stripe=.052*Math.sin(i*.237+Math.sin(i*.066)*2)+.040*Math.sin(i*.78)+.028*(random()-.5)
    for(let j=0;j<3;j++){
      const s=8*(2-j)
      pixels[i*4+j]=(((a>>s)&255)*(1-f)+((b>>s)&255)*f)*(1+stripe)
    }
    pixels[i*4+3]=255
  }
  return makeTexture(width,1,new Uint8Array(pixels.buffer))
}

// Radial optical depth, shared by both the view ray and the ray to the star.
// Density waves, shepherded gaps and narrow, detached outer ringlets. Baking
// once keeps the GPU cost to one filtered lookup even with hundreds of ridges.
function rings(random){
  const width=4096,pixels=new Uint8ClampedArray(4*width)
  const bands=[
    [.006,.063,.10],[.069,.081,.26],[.09,.132,.22],[.151,.163,.54],
    [.181,.272,.38],[.277,.288,.77],[.293,.31,.42],
    [.321,.512,.85],[.522,.583,.72],[.589,.606,.91],[.615,.623,.65],
    [.677,.733,.48],[.736,.788,.59],[.798,.856,.44],[.864,.87,.61],
    [.895,.92,.15],[.945,.956,.53],[.96,.99,.075]
  ]
  for(let i=0;i<width;i++){
    const t=i/(width-1)
    const band=bands.find(([a,b])=>a<t&&t<b)
    const [a,b,depth]=band??[0,1,0],f=(t-a)/(b-a)
    const ripple=.80+.10*Math.sin(i*.078)+.16*Math.sin(i*.027+2*Math.sin(i*.008))+
      .18*Math.sin(4200*(t-a)*(t-a))+.14*Math.sin(i*.40)+.42*(random()-.5)
    const dust=depth*ripple+.31*depth*Math.pow(1-f,6)
    const ice=THREE.MathUtils.smoothstep(t,.36,.85)
    pixels[4*i]=235-ice*40
    pixels[4*i+1]=185+ice*34+dust*31
    pixels[4*i+2]=143+ice*107+dust*43
    pixels[4*i+3]=255*dust
  }
  return makeTexture(width,1,new Uint8Array(pixels.buffer))
}

const vertexShader = /* glsl */ `
  varying vec3 sight;
  void main() {
    sight = position;
    // Rotation only: the observer never approaches the sky. At z = w the
    // depth buffer can reject sky fragments hidden by solid ground.
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
  }
`

const fragmentShader = /* glsl */ `
  varying vec3 sight;
  uniform vec3 planet, sun, haze;
  uniform bool vacuum;
  uniform float surge, pulse;
  uniform mat3 inertial;
  uniform float rad, day, rain, mist, cloud, clock, drift;
  uniform sampler2D gas, noiseTile, ringMap;
  uniform float dusk, morning, starlight, visibleStar, planetGlow, albedo, starSize, moonRatio;
  const vec3 spin = vec3(0.193565, 0.945448, 0.262883);
  uniform vec3 meteorA, meteorB;
  uniform float meteor, flash;
  // Inside the Roche limit loose debris never gathers into a moon. The ring is
  // in the equatorial plane of the giant; distances are in orbital radii.
  const float ringIn = .505, ringOut = .765;
  const float tau = 6.28318530718;
  vec4 field(vec2 uv) { return texture2D(noiseTile, uv) - 0.5; }

  float stars(vec2 p) {
    vec2 id = floor(p);
    vec3 hash = fract(vec3(id.xyx) * vec3(.1031, .1137, .0973));
    hash += dot(hash, hash.yzx + 33.33);
    hash = fract((hash.xxy + hash.yzz) * hash.zyx);
    vec2 uv = fract(p) - 0.2 - 0.6 * hash.xy;
    float size = 0.013 + max(fwidth(p).x, fwidth(p).y) * .34;
    return exp(-dot(uv, uv)/(size*size)) * pow(hash.z, 10.);
  }

  // A few nearby suns stand out above the unresolved star clouds. A subpixel
  // star retains a small PSF instead of appearing and disappearing with motion.
  vec3 beacons(vec2 p){
    vec2 cell=floor(p);
    vec3 h=fract(cell.xyx*vec3(.16,.127,.1031));
    h+=dot(h,h.zyx+43.77);
    h=fract((h.xxy+h.yzz)*h.zyx);
    vec2 uv=fract(p)-.23-.54*h.xy;
    float r=length(uv);
    float w=.013+.29*length(fwidth(p));
    float power=pow(h.z,14.);
    vec3 colour=mix(vec3(.62,.81,1.),vec3(1.,.78,.57),smoothstep(.25,.89,h.x));
    float glare=exp(-r*29.)*.44+.115*exp(-r*11.);
    return colour*power*(1.51*exp(-r*r/(w*w))+glare*power);
  }

  vec3 galaxy(vec3 f){
    // Great circle across the inertial sky. Broad emissions surround a
    // mottled dark lane through the most densely populated fields.
    vec3 pole=normalize(vec3(.58,.57,-.59));
    float b=dot(f,pole);
    vec2 uv=vec2(dot(f,vec3(.41,.72,.59)),dot(f,vec3(-.44,.51,-.72)));
    vec4 dust=field(uv*.78);
    vec4 nebula=field(uv*2.5+dust.rg*.20);
    vec4 filaments=field(uv*8.+nebula.ar*.17);
    float belt=b+.14*dust.r+.065*nebula.a+.019*filaments.b;
    float hazeBand=exp(-9.*b*b);
    float starsBand=exp(-28.*belt*belt)*max(.0,.61+dust.a+nebula.g+filaments.b*.34);
    float lane=1.-exp(-330.*belt*belt)*(.61+.45*nebula.r);
    float light=starsBand*lane;
    vec3 colour=mix(vec3(.102,.195,.32),vec3(.35,.174,.21),smoothstep(-.41,.37,dust.g+nebula.b));
    vec3 gasLight=colour*light+vec3(.09,.065,.165)*hazeBand*(.55+.77*dust.r);
    vec3 w=f*f;w*=w;w/=dot(w,vec3(1.));
    float star=stars(f.yz*146.)*w.x+stars(f.xz*181.)*w.y+stars(f.xy*117.)*w.z;
    vec3 giants=beacons(f.yz*23.)*w.x+beacons(f.xz*27.)*w.y+beacons(f.xy*24.)*w.z;
    vec3 fine=vec3(.81,.94,1.)*(star*(1.24+1.2*light)+stars(uv*317.)*(.15+.8*light));
    return gasLight+giants+fine;
  }

  // Two sheets of atmospheric emission in the moon's frame. Angular
  // coordinates avoid a seam along the horizon and keep stereo consistent.
  vec3 aurora(vec3 d){
    if(d.y<0.04 || d.y>.95)return vec3(0.);
    vec2 az=d.xz/max(.25,length(d.xz));
    float t=clock*.018;
    vec2 p=az*.36+vec2(t*.12,-t*.06);
    vec4 arc=field(p);
    vec4 folds=field(p*2.1+arc.ra*.13+vec2(.26,-t*.15));
    float h=d.y+.055*az.x-.04*az.y;
    float base=.385+.36*arc.a+.105*folds.r+.126*az.y*az.x;
    vec2 u=az+vec2(.036,-.03)*h+.042*arc.rg+.014*folds.ga;
    vec4 rays=field(u*3.2+vec2(.21,-.34)*t);
    vec4 fine=field(u*9.3+vec2(.16,.07)*t);
    float ribbons=clamp(.61+1.5*rays.b+.96*fine.g+.41*folds.b,.14,1.2);
    vec2 y=vec2(h-base,h-base-.135-.26*folds.a);
    vec2 intensity=smoothstep(vec2(-.026),vec2(.047),y)*exp(-max(y,vec2(0.))*vec2(8.2,8.8));
    float veil=dot(intensity,vec2(1.,.53));
    vec3 aqua=vec3(.071,.83,.58),blue=vec3(.165,.39,.806),amethyst=vec3(.46,.11,.45);
    vec3 ribbon=mix(aqua,blue,smoothstep(.06,.29,y.x+.08*folds.r));
    ribbon=mix(ribbon,amethyst,smoothstep(.12,.31,y.x));
    float activity=smoothstep(-.57,.49,.24-az.y*.61-.3*az.x+.85*arc.r);
    vec3 tail=vec3(.084,.098,.24)*exp(-20.*(h-base-.18)*(h-base-.18));
    return (tail+veil*ribbon*(.33+.68*ribbons))*activity*(1.-smoothstep(.76,.94,d.y))*smoothstep(.04,.19,d.y);
  }

  // Each anticyclone advects the same belts as its surroundings. Their
  // cream eyewalls are high condensate, opening into red, sunken cores.
  vec2 vortex(vec2 p,vec2 centre,vec2 radius,float angle,inout vec2 cloudEye){
    vec2 q=p-centre;
    q.x-=floor(q.x+.5);
    q/=radius;
    float d=dot(q,q);
    float a=angle*exp(-d);
    vec2 bent=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
    cloudEye=max(cloudEye,vec2(exp(-d*13.),exp(-45.*(d-.25)*(d-.25))));
    return p+radius*(bent-q);
  }

  // Unwrap the longitude derivative at the date line. Use gradients of the
  // actual turbulent coordinates so that long, sheared filaments anti-alias.
  vec4 flow(vec2 uv,vec2 repeatAt){
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    return textureGrad(noiseTile,uv*repeatAt,dx*repeatAt,dy*repeatAt)-.5;
  }

  // Sample the visible half of a thin luminous shell along the eye ray.
  // Auroral arches follow magnetic, not geographic, latitudes. The dipole
  // axis corotates with the gas and is tilted relative to Oron's spin.
  vec3 polarEmission(vec3 d,vec3 centre,vec3 lightDir){
    float facing=dot(d,centre);
    if(facing<=0.)return vec3(0.);
    vec3 b=(facing*d-centre)/sin(rad);
    float b2=dot(b,b);
    if(b2>1.065)return vec3(0.);
    float spinAngle=clock*.00058*tau;
    vec3 x=normalize(cross(vec3(.27,.41,-.87),spin));
    vec3 z=cross(x,spin);
    vec3 pole=normalize(spin+.108*(x*cos(spinAngle)+z*sin(spinAngle)));
    vec3 base=b-d*sqrt(max(0.,1.-b2));
    if(abs(dot(base,pole))<.777||dot(base,lightDir)>.28)return vec3(0.);
    vec3 col=vec3(0.);
    // Higher filaments map to slightly lower latitudes along the dipole.
    for(int i=0;i<POLAR_STEPS;i++){
      float h=(float(i)+.5)/float(POLAR_STEPS);
      float r=1.002+h*.026;
      float t2=r*r-b2;
      if(t2<=.0)continue;
      vec3 point=(b-d*sqrt(t2))/r;
      float lat=abs(dot(point,pole));
      vec2 u=vec2(dot(point,x),dot(point,z));
      vec2 rim=normalize(u+vec2(1.e-6));
      vec4 folds=textureLod(noiseTile,rim*.51+vec2(.008,.003)*clock,1.)-.5;
      vec4 flux=textureLod(noiseTile,rim*3.08+folds.rg*.23-vec2(.023,.011)*clock,1.)-.5;
      float L=lat-.938-.014*folds.r-.009*folds.g-.0026*flux.a-.009*h;
      float core=exp(-abs(L)*324.)+.52*exp(-abs(L-.013-.018*folds.a)*399.);
      float halo=exp(-abs(L)*48.);
      float intensity=(.79+1.31*flux.g+.78*folds.a)*core+.19*halo;
      vec3 tint=mix(vec3(.095,.98,.86),vec3(.55,.154,.98),smoothstep(.11,.79,h));
      float energy=1.-smoothstep(-.24,.15,dot(point,lightDir));
      float limb=1.32-.56*sqrt(t2);
      col+=tint*energy*limb*intensity*(1.-h*h);
    }
    return col*(1.14+surge*1.45)/float(POLAR_STEPS);
  }

  // In-cloud discharges at shear fronts. The low-frequency flash is local
  // to the storm cell. Small filaments are shaped by the same turbulent flow.
  float discharge(vec2 uv,vec2 storm,vec4 whirl,vec4 fineNoise,float sunward){
    float shear=.84*storm.y+.44*storm.x;
    if(shear<.002)return 0.;
    vec2 grid=uv*vec2(41.,31.);
    vec2 id=floor(grid),q=fract(grid)-.5;
    id.x=mod(id.x,41.);
    vec3 seed=textureLod(noiseTile,id/37.,.0).rgb;
    q+=.42*(seed.xy-.5);
    float time=fract(clock*(.29+.11*seed.x)+seed.z*5.);
    float glow=exp(-16.*abs(time-.32))+.39*exp(-28.*abs(time-.46));
    float mask=exp(-19.*dot(q,q));
    float channel=abs(q.x+q.y*(seed.g-.5)+.10*whirl.r+.052*fineNoise.g);
    float arcs=exp(-112.*channel);
    float light=(.74+.48*whirl.b+arcs*2.1)*mask;
    return pulse*shear*glow*light*(1.-.79*smoothstep(-.09,.49,sunward))*(.76+2.32*surge);
  }

  vec3 gasColour(vec3 n,vec3 lightDir,out float topography,out float flashLight){
    vec3 east=normalize(cross(vec3(.27,.41,-.87),spin)),meridian=cross(east,spin);
    vec2 uv=vec2(atan(dot(n,east),dot(n,meridian)),2.*asin(clamp(dot(n,spin),-1.,1.)))/tau+.5;
    uv.x+=.401+clock*.00058;
    // Small differential rotation superimposed on the bulk spin. Bound the
    // shear rather than stretching an eddy across the date line over time.
    uv.x+=.0021*(sin(uv.y*109.+clock*.039)-sin(uv.y*109.));
    vec4 jet=flow(uv,vec2(4.,6.));
    vec4 band=flow(uv+jet.ar*.006,vec2(12.,17.));
    uv+=jet.ar*vec2(.016,.011)+.006*band.rg;
    vec2 storm=vec2(0.),geographic=uv;
    uv=vortex(uv,vec2(.492,.748),vec2(.039,.037),-7.05,storm);
    uv=vortex(uv,vec2(.548,.707),vec2(.012,.016),3.2,storm);
    uv=vortex(uv,vec2(.342,.824),vec2(.019,.019),4.0,storm);
    uv=vortex(uv,vec2(.565,.672),vec2(.017,.029),3.7,storm);
    uv=vortex(uv,vec2(.44,.506),vec2(.038,.052),-5.4,storm);
    uv=vortex(uv,vec2(.491,.37),vec2(.026,.036),4.8,storm);
    uv=vortex(uv,vec2(.36,.245),vec2(.042,.048),-6.4,storm);
    uv=vortex(uv,vec2(.25,.304),vec2(.020,.026),4.7,storm);
    uv=vortex(uv,vec2(.87,.36),vec2(.053,.048),-6.,storm);
    // The underlying band flows are coarse. Higher clouds have finer eddies
    // and differential east-west shear, down to the limit of the pixel.
    vec4 large=flow(uv,vec2(2.,4.));
    vec2 p=uv+large.ar*vec2(.022,.013);
    vec4 whorl=flow(p,vec2(8.,11.));
    p+=vec2(.009*whorl.r+.004*large.b,.014*whorl.a+.004*whorl.r);
    vec4 turbulent=flow(p,vec2(18.,26.));
    float lat=p.y+.024*large.r+.007*large.b+.009*whorl.r+.004*turbulent.b+.004*band.b;
    lat+=.003*jet.a;
    vec4 streak=flow(vec2(p.x,lat)+.003*turbulent.ra,vec2(24.,79.));
    flashLight=discharge(geographic,storm,whorl,streak,dot(n,lightDir));
    float fine=flow(p+.002*streak.gr,vec2(47.,56.)).g;
    vec4 cumulus=field(n.xy*4.62+n.yz*3.8+jet.ga*.22);
    vec3 base=texture2D(gas,vec2(lat,.5)).rgb;
    float ice=whorl.b+.65*turbulent.b+.48*streak.r+.22*fine+.70*cumulus.b+.24*band.g;
    float billow=smoothstep(.06,.49,ice+.14*jet.g);
    float frill=smoothstep(.10,.41,turbulent.r+streak.g+.52*whorl.g);
    // Condensate piled up by the shear along the boundary of each vortex.
    float crest=smoothstep(-.06,.16,whorl.g+streak.r*.54+streak.b*.28);
    vec3 cream=vec3(1.,.89,.73);
    base=mix(base,vec3(.65,.194,.098)+.38*whorl.r,.92*storm.x);
    base=mix(base,cream,clamp(.59*billow+.17*frill+(.25+.38*crest)*storm.y,0.,.83));
    base*=1.+.21*turbulent.r+.17*streak.b+.13*large.g+.085*fine+.19*cumulus.a+.105*streak.r;
    // Differentiate a cloud-top height in the local tangent plane. The
    // height is a fraction of the radius, independent of camera distance.
    float altitude=.0022*(.58*billow+.29*frill+.44*ice+.16*streak.r+
                         .54*base.g+.34*storm.y-.8*storm.x);
    vec3 nx=dFdx(n),ny=dFdy(n);
    vec3 sx=cross(ny,n),sy=cross(n,nx);
    float den=dot(nx,sx);
    vec3 slope=(sx*dFdx(altitude)+sy*dFdy(altitude))*sign(den)/max(1e-10,abs(den));
    topography=-dot(slope,lightDir)*inversesqrt(1.+dot(slope,slope)*4.);
    // At the poles, converge to a cap in Cartesian coordinates. This avoids
    // a pinwheel of discontinuous longitudes on the projected disk.
    float cap=smoothstep(.986,.9999,abs(dot(spin,n)));
    topography*=1.-cap;
    return mix(base,vec3(.53,.38,.41)+.22*cumulus.r,cap);
  }

  // Fade subpixel structure using the angular extent of the light source for
  // shadows and the local footprint of a pixel when viewing the rings.
  vec4 ringSample(vec3 p,float radius,float blur){
    float x=(length(p)/radius-ringIn)/(ringOut-ringIn);
    float footprint=max(fwidth(x),blur/(radius*(ringOut-ringIn)));
    vec4 density=textureGrad(ringMap,vec2(x,.5),vec2(min(.28,footprint),0.),vec2(0.));
    density.a*=1.-smoothstep(.49,.5,abs(x-.5));
    return density;
  }
  vec3 ringSystem(vec3 sky,vec3 d,vec3 centre,vec3 lightDir,float orbit){
    float dn=dot(d,spin),cn=dot(centre,spin);
    if(abs(dn)<1e-5)return sky;
    float t=cn/dn;
    if(t<0.||t>2.)return sky;
    vec3 p=t*d-centre;
    float rho=length(p)/orbit;
    if(rho>ringOut+.015||rho<ringIn-.015)return sky;
    float r=sin(rad),facing=dot(d,centre),inside=r*r-1.+facing*facing;
    float edgeAA=max(1.e-6,.61*fwidth(inside));
    float behind=t>facing&&facing>0.?smoothstep(-edgeAA,edgeAA,inside):0.;
    if(behind>=1.)return sky;
    vec4 ring=ringSample(p,orbit,0.);
    // Finite stellar disk casting a penumbra on the ring particles.
    float along=dot(p,lightDir);
    float penumbra=abs(along)*starSize+.006;
    float lit=along>0.?1.:smoothstep(r-penumbra,r+penumbra,length(p-along*lightDir));
    float cosine=abs(dn);
    float tauRing=ring.a/max(.16,cosine);
    float opacity=1.-exp(-1.7*tauRing);
    float transmission=dot(lightDir,spin)*cn>0.?exp(-.35*ring.a):1.;
    float phase=1.04+.46*pow(max(0.,dot(d,lightDir)),9.);
    float backscatter=.65+.35*smoothstep(.08,.7,ring.a);
    float scatter=lit*phase*transmission*sqrt(starlight)*mix(.81*backscatter,1.,day);
    vec3 colour=ring.rgb*(scatter+.07)+vec3(.031,.054,.098);
    // Aerial perspective mutes the ice in daylight without losing the gaps.
    vec3 veil=mix(colour,sky*.38+colour*.85,day);
    return mix(sky,veil,opacity*(.97-day*.25)*(1.-behind));
  }

  vec3 gasSystem(vec3 sky,vec3 d,vec3 centre,vec3 lightDir,float orbit){
    float facing=dot(d,centre),r=sin(rad),disc=facing-cos(rad);
    float aa=max(fwidth(disc)*.65,1e-6),limb=abs(disc)/r;
    float solar=dot(lightDir,centre);
    float tangentSun=(dot(d,lightDir)-facing*solar)/r;
    float rimPower=smoothstep(-.07,.95,tangentSun)*sqrt(starlight);
    // Two atmospheric scales, an ionised blue limb and a warm sunlit haze.
    vec3 rim=vec3(.085,.253,.448)*(.53+.47*day)+vec3(1.13,.71,.39)*rimPower;
    sky+=rim*(.13*exp(-limb*33.)+.33*exp(-limb*145.)+.38*exp(-limb*630.));
    if(disc < -aa)return sky;
    float t=facing-sqrt(max(0.,r*r-1.+facing*facing));
    vec3 n=normalize(t*d-centre);
    float mu=dot(n,lightDir),edge=clamp(1.+dot(d,n),0.,1.),relief;
    float lightning;
    vec3 deck=gasColour(n,lightDir,relief,lightning);
    vec3 toMoon=-t*d-inertial*vec3(0.,moonRatio,0.);
    float along=dot(toMoon,lightDir),shadow=length(toMoon-lightDir*along);
    float penumbra=max(.0001,along*starSize);
    float eclipsed=step(0.,along)*(1.-smoothstep(moonRatio-penumbra,moonRatio+penumbra,shadow));
    vec3 gasPatch=n*r;
    float tilt=dot(lightDir,spin);
    float toPlane=-dot(gasPatch,spin)/(abs(tilt)<.0001?.0001:tilt);
    vec4 rings=ringSample(gasPatch+toPlane*lightDir,orbit,abs(toPlane)*starSize/max(.1,abs(tilt)));
    float attenuation=toPlane>0.?exp(-rings.a/max(.20,abs(tilt))):1.;
    float flux=starlight*(albedo/.58)*(1.-eclipsed)*(.12+.88*attenuation);
    float daylight=smoothstep(-.15,.15,mu);
    float direct=(max(0.,mu+.8*relief)+.035)*daylight*flux;
    vec3 dark=vec3(.032,.053,.115)+deck*vec3(.15,.151,.18);
    vec3 diffuse=deck*vec3(.972,.883,.775)*pow(direct,.47);
    float scattering=smoothstep(-.20,.26,mu)*sqrt(max(0.,flux));
    vec3 bounced=vec3(.191,.137,.082)*scattering*deck;
    vec3 twilight=mix(vec3(.045,.145,.25),vec3(.22,.099,.22),dusk);
    vec3 surface=dark+diffuse+bounced+(.16+day*.36)*deck*twilight;
    surface*=1.-.13*edge*daylight;
    surface+=rim*(pow(edge,4.)*.41+pow(edge,15.)*.68);
    surface+=vec3(.64,.80,1.22)*lightning;
    surface=mix(surface,sky,day*.085);
    return mix(sky,surface,smoothstep(-aa,aa,disc));
  }

  // Beyond the traversable basin, low stratus disappears into the air column
  // at the true horizon. This layer is only visible above the valley.
  vec3 cloudSea(vec3 d,float height,float light){
    float distanceToCloud=max(1.,cameraPosition.y-83.)/max(.03,-d.y);
    vec2 uv=(cameraPosition.xz+d.xz*distanceToCloud)*.00027+vec2(drift,.17*drift);
    vec4 soft=field(uv);
    vec2 wave=uv*vec2(3.41,4.8)+.14*soft.ar;
    vec4 cell=field(wave);
    vec4 fray=field(wave*2.54+.09*cell.bg);
    float coverage=.73+soft.a+.32*soft.b+.52*cell.r-.46*cell.b+.19*fray.r;
    float band=smoothstep(.06,.95,coverage);
    float shadow=field(wave+sun.xz*.057).r+.46*cell.b+.18*fray.b;
    float direct=clamp(.53+1.06*(cell.r-shadow)+.52*cell.a,.0,1.);
    vec3 shade=mix(vec3(.059,.094,.182),vec3(.364,.558,.72),day);
    vec3 glow=mix(vec3(.207,.261,.41),vec3(1.05,.985,.924),day);
    shade=mix(shade,vec3(.39,.192,.31),.69*dusk);
    glow=mix(glow,vec3(1.01,.48,.25)+vec3(.52,.38,.19)*light,dusk);
    vec3 tinted=mix(shade,glow,direct);
    vec3 clouds=mix(shade*.93,tinted,band);
    vec3 air=mix(haze,mix(shade,glow,.44),.8*height);
    return mix(air,clouds,smoothstep(.024,.205,-d.y)*height*.74);
  }

  vec3 weather(vec3 sky,vec3 d,float glare){
    // Project two decks through the atmosphere. The high cirrus follow a
    // faster, more strongly sheared flow than the flat cumulus bases.
    vec2 plane=d.xz/(max(0.,d.y)+.105);
    vec2 shift=vec2(drift,drift*.34);
    vec2 high=plane*vec2(.088,.24)+shift*.21;
    vec4 curl=field(high);
    vec4 strokes=field(high*vec2(1.,3.4)+curl.ag*.25);
    float veil=smoothstep(.03,.33,strokes.r+curl.r*.65-.28*strokes.b);
    vec2 p=plane*.158+shift;
    vec4 base=field(p);
    vec2 warped=p*2.73+.18*base.ag+vec2(0.,clock*.00055);
    vec4 wisps=field(warped);
    vec4 tips=field(warped*2.56+wisps.ra*.23);
    float density=base.a+.65*base.r-.26*base.b+.38*wisps.r-.30*wisps.b+.19*tips.g;
    // Overall coverage follows the tide. A thin horizontal bank also makes
    // the cloud deck visible edge-on at the horizon in clear weather.
    float bank=exp(-90.*(d.y-.19)*(d.y-.19));
    float coverage=.32-.37*cloud-.21*rain-.058*dusk-.071*bank;
    float mass=smoothstep(coverage-.084,coverage+.144,density);
    vec2 offset=sun.xz*.013;
    vec4 neighbour=field(p+offset),nearby=field(warped+offset*2.73);
    float towards=neighbour.a+.65*neighbour.r-.26*neighbour.b+.38*nearby.r-.30*nearby.b;
    // Shadow the core, leaving illuminated, frayed edges facing the star.
    float light=clamp((density-towards)*3.6+.42-.96*(density-coverage),0.,1.);
    float rim=(1.-mass)*smoothstep(.56,.95,light);
    vec3 ink=mix(vec3(.039,.071,.139),vec3(.398,.546,.704),day);
    vec3 pearl=mix(vec3(.115,.165,.285),vec3(1.07,.998,.906),day);
    ink=mix(ink,vec3(.84,.54,.42),glare*day*.65);
    pearl+=vec3(.48,.24,.10)*glare*day;
    vec3 peach=mix(vec3(1.,.34,.12),vec3(1.,.56,.29),morning);
    vec3 litCloud=mix(vec3(.855,.328,.534),peach,smoothstep(.04,.42,glare));
    ink=mix(ink,mix(vec3(.21,.116,.311),vec3(.73,.208,.155),glare),dusk*.84);
    pearl=mix(pearl,litCloud+vec3(.48,.39,.21)*glare,dusk);
    float strength=clamp(.15+.51*cloud+.23*dusk+.11*bank,0.,.58);
    vec3 streaks=mix(sky,pearl,veil*strength);
    vec3 puff=mix(ink,pearl,light);
    puff+=vec3(.60,.38,.17)*glare*day*(1.-mass);
    puff=mix(puff,puff*vec3(.42,.50,.58),rain);
    puff+=litCloud*(1.-rain)*dusk*(.135+.91*glare)*smoothstep(.32,.66,light);
    puff+=planetGlow*vec3(.26,.135,.046)*max(0.,dot(planet,d))*(1.-day);
    puff+=pearl*rim*mix(.05,.31,day);
    return mix(streaks,puff,mass*min(.98,.55+.76*cloud+.23*dusk+.18*bank));
  }
  void main() {
    vec3 d = normalize(sight);
    vec3 fixedDir = inertial * d;
    float orbit=length(planet+vec3(0.,moonRatio,0.));
    if(vacuum){
      // No air mass, ground horizon or day-side extinction in orbit. Render
      // the star before the giant and its rings for natural occultation.
      float sep=length(sun-d);
      float aa=max(.00001,.55*fwidth(sep));
      float core=1.-smoothstep(starSize-aa,starSize+aa,sep);
      vec3 vacuumSky=galaxy(fixedDir);
      vec3 beam=vec3(1.,.86,.68)*sqrt(starlight);
      vacuumSky+=beam*(.14*exp(-14.*sep)+.89*exp(-148.*sep));
      vacuumSky=mix(vacuumSky,vec3(3.8,3.43,3.01),core);
      vacuumSky=gasSystem(vacuumSky,fixedDir,inertial*planet,inertial*sun,orbit);
      vacuumSky+=polarEmission(fixedDir,inertial*planet,inertial*sun);
      vacuumSky=ringSystem(vacuumSky,fixedDir,inertial*planet,inertial*sun,orbit);
      gl_FragColor=sRGBTransferEOTF(vec4(max(vacuumSky,vec3(0.)),1.));
      #include <colorspace_fragment>
      return;
    }
    float h = max(0.,d.y);
    float sep = length(sun-d);
    float glare = exp(-2.75*sep);
    float low = 1. - smoothstep(0.,.51,sun.y);
    vec3 horizonColour = mix(vec3(.66,.91,.94),vec3(1.,.70,.54),low*.43);
    vec3 blue = mix(horizonColour,vec3(.015,.595,.755),1.-exp(-6.6*h));
    blue = mix(blue,vec3(.035,.165,.34),pow(h,1.05));
    vec3 night = mix(vec3(.072,.137,.28),vec3(.012,.033,.098),1.-exp(-3.65*h));
    // Angle-dependent Rayleigh scattering. The horizontal path remains
    // diffuse; at altitude a deeper blue returns away from the solar plane.
    float elevation=smoothstep(52.,288.,cameraPosition.y);
    float sunAngle=dot(d,sun);
    float phase=.75*(1.+sunAngle*sunAngle);
    blue*=mix(1.,.62+.38*phase,smoothstep(.08,.84,h));
    blue*=1.-.15*elevation*h;
    vec3 sky = mix(night,blue,day);
    // Successive scattering layers. Facing the star is warmest; the
    // anti-solar horizon retains the rose band above the shadow of the moon.
    float forward = pow(max(0.,dot(d,sun)),3.);
    float back = pow(max(0.,-dot(d,sun)),4.);
    vec3 apricot = mix(vec3(1.,.34,.085),vec3(1.,.59,.235),morning);
    vec3 saffron = mix(vec3(.94,.385,.45),apricot,clamp(.33+forward,0.,1.));
    vec3 rose = mix(vec3(.838,.239,.406),vec3(.985,.435,.504),morning);
    vec3 purple = mix(vec3(.245,.157,.409),vec3(.28,.243,.514),morning);
    vec3 glow = mix(saffron,rose,smoothstep(.025,.24+.27*forward,h));
    glow = mix(glow,purple,smoothstep(.112,.385+.39*forward,h));
    glow = mix(glow,mix(vec3(.031,.067,.204),vec3(.053,.205,.38),morning),smoothstep(.29,.84+.07*forward,h));
    glow += vec3(1.,.58,.20)*forward*exp(-h*4.)*.81;
    // The anti-solar shadow rises as the star disappears. A rose boundary
    // stays above it, distinct from the forward glow in the aerosol layer.
    float shadowHeight=clamp(.069-.72*sun.y,.025,.23);
    glow=mix(glow,night,back*.72*(1.-smoothstep(.0,shadowHeight,h)));
    float belt=(h-shadowHeight-.026)*18.;
    glow+=back*vec3(.22,.087,.098)*exp(-belt*belt);
    sky = mix(sky,glow,dusk);
    sky += planetGlow*vec3(.21,.118,.07)*(1.-day)*pow(max(0.,dot(d,planet)),5.);
    float deepNight=1.-smoothstep(.005,.46,day);
    if(deepNight>0.)sky+=galaxy(fixedDir)*deepNight*(1.-.37*planetGlow);
    float visible=smoothstep(-.045,.01,sun.y)*visibleStar;
    float sunGlow=visible*sqrt(starlight);
    vec3 beam=mix(vec3(1.,.61,.20),vec3(1.,.28,.075),dusk);
    sky += sunGlow*beam*(.143*glare+.49*exp(-11.*sep)+.78*exp(-47.*sep));
    // Forward scattering in the high ice veil, with weak spectral separation
    // at the 22 degree halo. Keep the angular size of the stellar disk.
    vec3 halo=(vec3(.378,.385,.395)-sep)*63.;
    float ice=.36+.64*smoothstep(-.25,.25,field(d.xz*.69+drift*.12).g);
    sky+=vec3(.144,.154,.205)*exp(-halo*halo)*sunGlow*(1.-rain)*ice*(1.-dusk*.73);
    sky = gasSystem(sky,fixedDir,inertial*planet,inertial*sun,orbit);
    sky+=polarEmission(fixedDir,inertial*planet,inertial*sun);
    sky = ringSystem(sky,fixedDir,inertial*planet,inertial*sun,orbit);
    if(deepNight>0.){
      float strength=deepNight*(1.-.54*planetGlow)*(1.-.85*rain)*(1.+surge*.43);
      sky+=aurora(d)*strength*exp(-2.4*max(max(sky.r,sky.g),sky.b));
    }
    if (meteor > .001) {
      vec3 path = meteorB-meteorA;
      float k = clamp(dot(d-meteorA,path)/dot(path,path),0.,1.);
      float off = length(d-meteorA-path*k);
      sky += meteor*mix(vec3(1.,.55,.25),vec3(.75,1.,.95),k)*k*k*(exp(-off*off*2.2e5)*1.6+exp(-off*160.)*.22)*(1.-day*.8);
    }
    float shade=1.-smoothstep(.0,.97,rain);
    float edge=max(starSize*.15,.58*fwidth(sep));
    float disc=1.-smoothstep(starSize-edge,starSize+edge,sep);
    float solarMask=(1.-smoothstep(cos(rad)-.0004,cos(rad)+.0004,dot(planet,d)));
    vec3 upper=weather(sky,d,glare*visibleStar);
    sky=mix(sky,upper,smoothstep(-.004,.056,d.y));
    sky += flash*vec3(.36,.42,.6)*(.3+.7*exp(-h*2.));
    sky += vec3(1.,.57,.21)*sunGlow*shade*(.39*exp(-7.*sep)+.52*exp(-79.*sep));
    // The fog on the mountain faces also veils the sky immediately above
    // them. Let a hint of the planet through overhead during a downpour.
    float valley=1.-smoothstep(.22,.83,h);
    float fog=.064*cloud+rain*(.25+.44*valley)+mist*(.35+.55*valley);
    sky=mix(sky,haze,min(fog,.978));
    float height=elevation;
    vec3 horizon=haze;
    if(height>.001&&d.y<.39)horizon=cloudSea(d,height,forward);
    float apparent=d.y+.009*height;
    // Finite thickness softens the horizon seen from above the clouds.
    float column=.5*(apparent+sqrt(apparent*apparent+.00091*height));
    sky=mix(horizon,sky,1.-exp(-mix(17.,37.,dusk)*column));
    sky += vec3(1.,.74,.39)*solarMask*visible*shade*.59*exp(-128.*sep);
    sky = mix(sky,vec3(1.82,1.67,1.44),disc*shade*solarMask*step(0.,d.y));
    gl_FragColor = sRGBTransferEOTF(vec4(max(vec3(0.),sky),1.));
    #include <colorspace_fragment>
  }
`

export function createSky(scene,low=false) {
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  let seed = 721
  const rotation = new THREE.Matrix4()
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const uniforms = {
    vacuum:{value:false}, surge:{value:0}, pulse:{value:reduced?.12:1},
    inertial: { value: new THREE.Matrix3() },
    planet: { value: new THREE.Vector3() },
    sun: { value: new THREE.Vector3() },
    haze: { value: new THREE.Color() },
    rad: { value: 0 }, day: { value: 0 }, cloud: { value: 0 }, rain: { value: 0 }, mist: { value: 0 },
    clock: { value: 0 }, drift: { value: 0 },
    noiseTile: { value: turbulence(random) },
    gas: { value: belts(random) }, ringMap: { value: rings(random) },
    dusk:{value:0}, morning:{value:1}, starlight:{value:1}, visibleStar:{value:1},
    starSize:{value:starRadius}, moonRatio:{value:0}, albedo:{value:.58}, planetGlow:{value:0},
    meteor:{value:0}, meteorA:{value:new THREE.Vector3(1,0,0)}, meteorB:{value:new THREE.Vector3(0,1,0)}, flash:{value:0},
  }
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 16),
    new THREE.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, defines:{POLAR_STEPS:low?3:6},
      side: THREE.BackSide, depthWrite: false, toneMapped: false,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 9999
  scene.add(mesh)
  const shower=createShower(scene,low,reduced)
  let nextMeteor=9,meteorStart=-9,meteorLife=1
  const heading=new THREE.Vector3(),aim=new THREE.Vector3()
  return function updateSky({ time, planet, radius, sun, day=0, cloud=0, rain=0, mist=0, fogColor, wind=0, axis, stellar = 0,
      dusk=0, rising=false, sunlight=1, visibleStar=1, planetGlow=0, albedo=.58, moonRatio=0, flash=0, surge=0, vacuum=false }) {
    uniforms.vacuum.value=vacuum
    uniforms.surge.value=surge
    uniforms.flash.value=flash
    // Ring debris on decaying orbits. Real time, purely decorative.
    if(!vacuum&&time>nextMeteor){
      meteorStart=time;meteorLife=.7+Math.random()*.9
      nextMeteor=time+(day>.6?26:7)*(.5+Math.random())
      const a=Math.random()*6.28,h=.35+Math.random()*.5
      heading.set(Math.cos(a),h,Math.sin(a)).normalize()
      aim.set(Math.random()-.5,-.35-Math.random()*.3,Math.random()-.5).normalize()
    }
    const age=(time-meteorStart)/meteorLife
    uniforms.meteor.value=age<1?Math.sin(Math.PI*Math.min(1,age))*1.1:0
    if(age<1){
      uniforms.meteorB.value.copy(heading).addScaledVector(aim,age*.55).normalize()
      uniforms.meteorA.value.copy(heading).addScaledVector(aim,Math.max(0,age*.55-.17)).normalize()
    }
    uniforms.dusk.value=vacuum?0:dusk
    uniforms.morning.value=Number(rising)
    uniforms.starlight.value=sunlight
    uniforms.visibleStar.value=visibleStar
    uniforms.planetGlow.value=planetGlow
    uniforms.albedo.value=albedo
    uniforms.moonRatio.value=moonRatio
    // Undo observer rotation for the fixed stars and the equator of the giant.
    if (axis) uniforms.inertial.value.setFromMatrix4(rotation.makeRotationAxis(axis, -stellar))
    uniforms.planet.value.copy(planet)
    uniforms.sun.value.copy(sun)
    if(fogColor)uniforms.haze.value.copy(fogColor).convertLinearToSRGB()
    uniforms.rad.value = radius
    uniforms.day.value = vacuum ? 0 : day
    uniforms.rain.value = rain
    uniforms.mist.value = mist
    uniforms.cloud.value = cloud
    uniforms.drift.value += (time - uniforms.clock.value) * (.00022 + .00017 * wind)
    uniforms.clock.value = time
    shower(time,surge,vacuum,planet,radius,moonRatio,uniforms.inertial.value,rain,day)
  }
}
