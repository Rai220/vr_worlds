// Sunlit cumulus over the mountain ranges. The boxes only bound the rays.
// Condensate, extinction and the light path are evaluated in world space.
import * as T from 'three'

// A seamless 3D tile. R holds rounded Worley cells, G a coarser pressure
// field. Storing both in one lookup avoids evaluating noise along every ray.
function weatherVolume(){
  let seed=128367
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const w=64,count=w*w*w,data=new Uint8ClampedArray(2*count)
  const field=new Float32Array(count)
  for(let n=4;n<=32;n*=2){
    const wrap=n-1,arr=Float32Array.from({length:n*n*n},()=>rand()-.5)
    const weight=3.2/n
    for(let k=0;k<w;k++){
      const z=k*n/w,K=Math.floor(z),f=z-K,a=f*f*(3-2*f)
      const r=K*n,s=((K+1)&wrap)*n
      for(let j=0;j<w;j++){
        const y=j*n/w,J=Math.floor(y),g=y-J,b=g*g*(3-2*g)
        const t=(J+1)&wrap
        const A=(r+J)*n,B=(r+t)*n,C=(s+J)*n,D=(s+t)*n
        for(let i=0;i<w;i++){
          const x=i*n/w,X=Math.floor(x),h=x-X,c=h*h*(3-2*h),Y=(X+1)&wrap
          const lo=(arr[A+X]*(1-c)+arr[A+Y]*c)*(1-b)+(arr[B+X]*(1-c)+arr[B+Y]*c)*b
          const hi=(arr[C+X]*(1-c)+arr[C+Y]*c)*(1-b)+(arr[D+X]*(1-c)+arr[D+Y]*c)*b
          field[(k*w+j)*w+i]+=weight*(lo*(1-a)+hi*a)
        }
      }
    }
  }
  const n=8,sites=Float32Array.from({length:n*n*n*3},()=>.07+.86*rand())
  for(let p=0;p<count;p++){
    const x=(p%w)*n/w,y=(Math.floor(p/w)%w)*n/w,z=Math.floor(p/w/w)*n/w
    let distance=1.
    for(let k=Math.floor(z)-1;k<=Math.floor(z)+1;k++){
      const offset=(k&7)*8
      for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++){
        const row=(offset+(j&7))*8
        for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++){
          const id=3*(row+(i&7))
          const a=x-i-sites[id],b=y-j-sites[id+1],c=z-k-sites[id+2]
          distance=Math.min(distance,a*a+b*b+c*c)
        }
      }
    }
    data[p*2]=255*Math.exp(-distance*2.25)
    data[p*2+1]=255*(.5+field[p])
  }
  const map=new T.Data3DTexture(new Uint8Array(data.buffer),w,w,w)
  map.format=T.RGFormat
  map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

const vertexShader=`
  attribute vec4 centre; // xyz + opacity
  attribute vec4 radii;  // half axes + persistent noise offset
  varying vec3 world;
  flat varying vec4 cell, shape;
  void main(){
    cell=centre;shape=radii;
    world=centre.xyz+position*radii.xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`
const fragmentShader=`
  uniform highp sampler3D volume;
  uniform mat4 projectionMatrix;
  uniform vec3 air, topLight, lightDir, skyLight, slope, kernel;
  uniform float density, forwardLight, wet, altitude, flash;
  varying vec3 world;
  flat varying vec4 cell, shape;

  float baseField(vec3 q){
    vec3 p=q;
    p.xz+=q.y*slope.xz;
    // A broad, level anvil base feeding a narrower updraft.
    float footprint=dot(p.xz,p.xz);
    float base=1.-footprint*1.38-4.9*(p.y+.24)*(p.y+.24);
    p.x+=.15*sin(shape.w*51.)-.09*p.y;
    float tower=.92-2.28*dot(p.xz,p.xz)-2.4*(p.y-.16)*(p.y-.16);
    vec3 shoulder=p+vec3(.41,-.11,-.23);
    tower=max(tower,.79-4.7*dot(shoulder,shoulder));
    float core=max(base,tower);
    // Softer variations on the anvil, crisper on the rising side.
    core+=.078*sin(9.*p.x+2.*p.z+shape.w*5.)*cos(7.*p.y+3.*p.z);
    vec3 uv=q*vec3(.76,.425,.64)+shape.w;
    vec2 j=textureLod(volume,uv+kernel,0.).rg;
    float cloud=core-.56+.76*(j.r-.5)+1.41*(j.g-.5);
    // The boundary must have zero density before it reaches a proxy face.
    float f=max(max(abs(q.x),abs(q.z)),abs(q.y));
    return cloud-5.*max(0.,f-.78);
  }

  void main(){
    vec3 eye=cameraPosition;
    vec3 ray=normalize(world-eye);
    vec3 local=(eye-cell.xyz)/shape.xyz;
    vec3 stepRay=ray/shape.xyz;
    // Clip the eye ray to the volume, including the case of flying inside it.
    vec3 nearFace=min((-1.-local)/stepRay,(1.-local)/stepRay);
    float entry=max(0.,max(nearFace.x,max(nearFace.y,nearFace.z)));
    float exitDistance=length(world-eye);
    if(entry>=exitDistance)discard;
    float ds=(exitDistance-entry)/float(SAMPLES);
    vec3 delta=stepRay*ds;
    vec3 light=normalize(lightDir/shape.xyz);
    float phase=max(0.,dot(lightDir,ray));
    float silver=forwardLight*(.53*pow(phase,6.)+1.96*pow(phase,24.));
    // Jitter in volume space. Both eyes see the same strata, and a turn of
    // the head cannot drag a screen-space dither pattern across a cloud.
    float jitter=textureLod(volume,(local+stepRay*entry)*.7,0.).g;
    vec3 q=local+stepRay*(entry+ds*(.405+.19*jitter));
    vec3 sum=vec3(0.);
    float trans=1.,hit=exitDistance;
    for(int i=0;i<SAMPLES;i++,q+=delta){
      float rho=baseField(q);
      if(rho<-.23)continue;
      vec3 uv=q*vec3(1.72,1.03,1.31)+3.72*shape.w;
      vec2 details=textureLod(volume,uv-kernel*1.73,0.).rg;
      rho+=.42*(details.r-.52)+.37*(details.g-.48);
      #ifndef LITE
        rho+=.17*(textureLod(volume,uv*2.65+kernel,0.).r-.53);
      #endif
      rho=smoothstep(-.085,.52,rho);
      if(rho<=.001)continue;
      float alpha=1.-exp(-rho*ds*density);
      if(trans>.975)hit=entry+ds*(float(i)+.5);
      // Beer extinction in the direction of the dominant illuminant. The
      // progressively longer steps gather both nearby and cast shadows.
      float depth=max(.0,baseField(q+.081*light)+.11*(details.r+.55*details.g));
      depth+=1.54*max(.0,baseField(q+.295*light));
      #ifndef LITE
        depth+=1.57*max(.0,baseField(q+.575*light));
      #endif
      float direct=exp(-3.86*depth);
      float powder=1.-exp(-2.9*rho);
      float height=smoothstep(-.74,.73,q.y);
      vec3 ambient=skyLight*mix(.245,1.12,height)*(.76+.24*powder);
      vec3 scatter=topLight*vec3(1.14,.91,.71)*(.3+silver*.84);
      vec3 sun=topLight*(direct*(.63+.56*powder)+.22*exp(-.91*depth));
      sun+=scatter*exp(-9.5*depth)*(.5+.5*powder);
      sum+=trans*alpha*(ambient+sun);
      trans*=1.-alpha;
      if(trans<.016)break;
    }
    float opacity=1.-trans;
    if(opacity<.006)discard;
    vec3 color=sum/opacity;
    float haze=1.-exp(-hit*mix(.00055,.0021,wet)*(1.-.61*altitude));
    color=mix(color,air,haze)+vec3(.91,.93,1.)*flash*.35;
    gl_FragColor=vec4(color,opacity*cell.w);
    // The first optically significant sample sets depth for intersecting
    // ridges, rather than the far face of the bounding box.
    vec4 clip=projectionMatrix*viewMatrix*vec4(eye+ray*hit,1.);
    gl_FragDepth=clamp(.5+.5*clip.z/clip.w,.0,1.);
    #include <colorspace_fragment>
  }`

// Bearing, range, horizontal half-axes, height of the core, vertical half-axis.
// Keep a broad weather window along the lake's sightline to Oron.
const banks=[
  [-42,550,216,135,194,118],[-56,416,157,94,182,94],
  [-32,724,272,168,272,128],[-75,665,186,145,244,129],
  [-68,492,163,141,212,102],[-59,491,78,104,203,85],
  [-94,696,167,228,197,57],[-137,519,164,188,209,84],
  [-106,477,135,179,146,58],[-129,698,260,225,227,123],
  [-153,578,186,137,155,73],[166,439,153,109,188,104],
  [135,650,213,156,234,105],[116,442,124,111,132,59],
  [87,633,165,263,297,177],[65,540,165,162,191,98],
  [59,402,115,100,139,58],[53,714,138,172,223,96],
  [27,582,181,110,95,44],[-7,501,138,115,105,37],
  [-21,407,81,81,183,56],[38,612,113,127,122,41],
]

export function buildCumulus(scene,low){
  const count=banks.length
  const box=new T.BoxGeometry(2,2,2)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',box.attributes.position)
  geometry.index=box.index
  const make=name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(4*count),4)
    geometry.setAttribute(name,a)
    return a.setUsage(T.DynamicDrawUsage)
  }
  const centres=make('centre'),radii=make('radii')
  const uniforms={
    volume:{value:weatherVolume()},
    air:{value:new T.Color()},skyLight:{value:new T.Color()},topLight:{value:new T.Color()},
    lightDir:{value:new T.Vector3()},slope:{value:new T.Vector3()},kernel:{value:new T.Vector3()},
    altitude:{value:0},density:{value:0},wet:{value:0},flash:{value:0},forwardLight:{value:0}
  }
  const material=new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.BackSide,
    defines:low?{LITE:1,SAMPLES:14}:{SAMPLES:32}
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=-4
  scene.add(mesh)
  const cells=banks.map(([a,d,w,z,y,h],i)=>({
    x:d*Math.sin(a*Math.PI/180),z:-d*Math.cos(a*Math.PI/180),
    size:[w,h,z],y,seed:(i+1)*.618034%1,centre:new T.Vector3(),distance:0
  }))
  let dx=0,dz=0
  const golden=new T.Color(1,.416,.128),ambientNight=new T.Color(.031,.049,.107)
  return function update(s,dt){
    mesh.visible=!s.vacuum
    if(!mesh.visible)return
    const camera=s.camera.position,u=uniforms
    const high=T.MathUtils.smoothstep(camera.y,40,260)
    const lift=T.MathUtils.clamp(4.1/s.weight,.79,1.55)
    dx+=s.windVector.x*dt*.14
    dz+=s.windVector.z*dt*.14
    for(const cell of cells){
      // Large-scale circulation around the central valley. Individual
      // billows drift through the cells with the prevailing wind.
      const x=cell.x+42*Math.sin(dx*.018+cell.seed)-25
      const z=cell.z+29*Math.sin(dz*.026-cell.seed)+14
      const h=cell.size[1]*(.93+.07*lift)
      cell.centre.set(x,cell.y+h*(lift-1)*.54,z)
      cell.distance=cell.centre.distanceToSquared(camera)
    }
    cells.sort((a,b)=>b.distance-a.distance)
    cells.forEach((c,i)=>{
      const {x,y,z}=c.centre
      const a=T.MathUtils.clamp(.91+s.cloud*.08-s.mist*.34,0,1)
      centres.setXYZW(i,x,y,z,a)
      radii.setXYZW(i,c.size[0],c.size[1]*lift,c.size[2],c.seed)
    })
    geometry.instanceCount=count
    centres.needsUpdate=radii.needsUpdate=true
    const night=1-s.day,moonPower=night*s.planetGlow
    u.air.value.copy(s.fogColor).lerp(ambientNight,.072*(1.-s.dusk))
    u.wet.value=Math.max(s.mist,s.rain)
    u.altitude.value=high
    u.density.value=.042+.014*s.cloud
    u.kernel.value.set(-dx*.008,.00061*s.time,-dz*.009)
    u.slope.value.copy(s.down).multiplyScalar(.55)
    u.skyLight.value.setRGB(.30,.47,.73).multiplyScalar(.82)
      .lerp(ambientNight,night)
    u.skyLight.value.lerp(golden,.13*s.dusk)
    u.topLight.value.copy(s.starTint).lerp(golden,s.dusk)
      .multiplyScalar((1.42*s.direct+1.31*s.dusk)*s.sunlight)
    u.topLight.value.r+=.56*moonPower
    u.topLight.value.g+=.30*moonPower
    u.topLight.value.b+=.16*moonPower
    u.lightDir.value.copy(s.direct+s.dusk>moonPower*.65?s.sun:s.reflectedDir)
    u.forwardLight.value=.67+.31*s.dusk
    u.flash.value=s.flash
  }
}
