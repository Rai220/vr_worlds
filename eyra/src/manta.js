// The tide ray. The same deformed skin casts shadows and is seen by
// both eyes, the field camera, and the moving reflection in each lake.
import * as T from 'three'
const {sin,cos,PI,pow,abs}=Math
const {smoothstep:step,damp}=T.MathUtils
const tau=PI*2
const C=h=>new T.Color(h),V=(...a)=>new T.Vector3(...a)
const indigo=C(0x111535),lapis=C(0x183970),jade=C(0x039295),mint=C(0x72ffdc)
const honey=C(0xffb15b),pearl=C(0xffecd3),black=C(0x020918),aqua=C(0xadffff)
function skin(low){
  const positions=[],indices=[],colors=[],lamps=[]
  const paint=new T.Color()
  function grid(n,m,fn){
    const base=positions.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [x,y,z,c,e=0]=fn(i/n,j/m)
      positions.push(x,y,z);colors.push(c.r,c.g,c.b);lamps.push(e)
      if(i*j){
        const k=base+(m+1)*i+j
        indices.push(k-m-2,k-m-1,k,k-m-2,k,k-1)
      }
    }
  }
  function oval(x,y,z,w,h,d,c,e){
    grid(10,6,(u,v)=>{
      const r=sin(v*PI)
      return [x+cos(u*tau)*w*r,y+h*cos(v*PI),z+sin(u*tau)*d*r,c,e]
    })
  }
  function tube(n,m,fn){
    grid(n,m,(t,k)=>{
      const [x,y,z,w,h,c,e]=fn(t,k*tau)
      return [x+w*cos(k*tau),y+h*sin(k*tau),z,c,e]
    })
  }
  const length=t=>2.76-6.86*t
  const radius=t=>1.91*pow(Math.max(0,sin(PI*pow(t,.62))),.68)*(1.1-.91*t)
  const cy=t=>.16-.27*t-.18*cos(t*PI*2)
  tube(low?36:62,low?28:44,(t,a)=>{
    const r=radius(t),side=sin(a)
    const keel=.07*sin(24*a+2*sin(7*t))*step(-side,.18,.8)
    const gill=step(t,.32,.56)*step(.8-t,0,.12)*step(abs(cos(a)),.68,.9)
    const band=.5+.5*sin(83*t+2*cos(a*2))
    paint.copy(indigo).lerp(jade,.19+.52*pow(abs(cos(a)),4)).lerp(pearl,step(-side,.1,.93)*.95)
    paint.lerp(aqua,gill*band**4*.73)
    return [0,cy(t),length(t),r,r*(.49+keel),paint,.055+gill*band**4*.74]
  })
  for(const s of [-1,1]){
    const wing=(t,v)=>{
      const edge=2.04-4.4*t**1.73+.35*sin(PI*t)
      const chord=5.15*(1-t**.8)**.64+.1
      const tooth=.28*t*sin(23*t)**2*pow(v,10)
      return [s*(.78+t*8.22),.05+.84*sin(t*PI)+.38*sin(PI*v)-.53*t-.31*v+.07*sin(45*t)*v,
        edge-chord*v-tooth]
    }
    grid(low?52:108,low?18:38,(t,v)=>{
      const [x,y,z]=wing(t,v)
      const rib=pow(Math.max(0,cos(77*t+2*sin(4*t)-3.7*v)),8)
      const flow=pow(Math.max(0,sin(20*v+2*t+sin(12*t))),4)
      const stripe=step(v,.62,.94)
      paint.copy(lapis).lerp(jade,.38+.32*flow+.28*sin(4*t)).lerp(indigo,.72*stripe)
      const rim=Math.max(1-step(v,.02,.12),step(v,.91,.99))
      paint.lerp(mint,rib*.47).lerp(honey,rim*.98)
      return [x,y,z,paint,.11+rib*.29+rim*.62]
    })
    grid(56,8,(t,k)=>{
      const [x,y,z]=wing(t,0)
      const r=.22*(1-t)+.012
      return [x,y+r*sin(k*tau),z+r*cos(k*tau),paint.copy(indigo).lerp(honey,t**3),.1]
    })
    for(let i=0;i<29;i++){
      const t=i/31+.032,v=.59+.17*sin(t*13)
      const [x,y,z]=wing(t,v)
      const r=(.049+.04*sin(i*3.49)**2)*(1-.52*t)
      oval(x,y,z,r,r*1.1,r*1.43,i%3?mint:pearl,1.95)
    }
    // Cephalic lobes curl under the mouth. Trailing feelers carry pulses of light.
    tube(30,12,(t,a)=>{
      const r=.47*pow(1.001-t,.72)
      return [s*(1.06+.74*t-.20*sin(PI*2*t)),.02-.51*sin(t*PI)+.34*t,1.8+2.17*t,
        r,r*.62,sin(a)>.22?jade:honey,.12+.8*t]
    })
    oval(1.37*s,.08,1.62,.39,.35,.53,indigo,.03)
    oval(1.57*s,.046,1.81,.22,.21,.34,honey,1.1)
    oval(1.66*s,.052,1.945,.171,.17,.235,black,.022)
    oval(1.74*s,.129,2.083,.064,.059,.07,aqua,2.2)
    for(let j=0;j<2;j++){
      tube(64,7,t=>{
        const r=(j?.09:.16)*pow(1.01-t,.58)
        const a=(j?2.6:1.21)+2.65*t
        const glow=pow(Math.max(0,sin(t*18)),6)
        return [s*(a+.45*sin(8*t)),.27-.53*t+.34*cos(2*t),-1.62-(j?6.7:8.9)*t,
          r,r*.8,paint.copy(j?honey:lapis).lerp(mint,glow),.5+glow*1.3]
      })
    }
    for(let i=0;i<16;i++){
      const t=.14+i*.043,r=radius(t)
      oval(.58*r*s,cy(t)+.392*r,length(t),.11,.065,.11,i%4?mint:honey,1.42)
    }
  }
  tube(80,9,t=>{
    const r=.19*pow(1.01-t,.73)
    return [0,-.26,-3.5-9.8*t,r,r,paint.copy(jade).lerp(aqua,t),.2+1.3*t**4]
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('lamp',new T.Float32BufferAttribute(lamps,1))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.boundingSphere=new T.Sphere(V(0,0,-4),15)
  // The wave travels outwards from the shoulders. Filaments lag behind the tail.
  const p=g.attributes.position
  const bindings=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    const wing=step(abs(x),1.42,9),tail=step(-z,2.85,13.2)
    if(wing+tail>0)bindings.push([i,x,p.getY(i),z,wing,tail])
  }
  return {geometry:g,deform(phase,t,k){
    for(const [i,x,y,z,u,v] of bindings){
      const beat=sin(phase-1.37*u+z*.165)
      const wave=t*2.03+z*.77
      p.setXYZ(i,x*(1-.12*u*beat*beat)+v*sin(wave)*1.46,
        y+k*u*beat+v*(sin(wave+.7)+.24*cos(phase)),z+.19*u*cos(phase+u))
    }
    p.needsUpdate=true
    g.computeVertexNormals()
  }}
}

export function createManta(scene,terrain,low){
  const body=skin(low),intensity={value:1},now={value:0}
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.43,metalness:.19})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{radiance:intensity,seconds:now})
    shader.vertexShader='attribute float lamp;varying float flux;varying vec3 localRay;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nflux=lamp;localRay=position;')
    shader.fragmentShader='uniform float radiance,seconds;varying float flux;varying vec3 localRay;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float silk=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
      float pulse=pow(.5+.5*cos(localRay.z*1.68+seconds*3.-abs(localRay.x)),5.);
      float ripple=.5+.5*sin(36.*localRay.x+6.*sin(localRay.z*2.));
      diffuseColor.rgb*=.91+.09*ripple;
      totalEmissiveRadiance+=radiance*(diffuseColor.rgb*(.28+.8*pulse)*flux+vec3(.04,.22,.32)*silk);`)
  }
  const ray=new T.Mesh(body.geometry,material)
  ray.name='Небесный скат'
  ray.castShadow=ray.receiveShadow=true
  scene.add(ray)
  const path=new T.CatmullRomCurve3([
    [-10,27,-34],[7,23,-19],[23,21,6],[61,31,22],[53,28,66],[-13,26,67],[-55,28,36],
    [-32,19,-2],[-52,26,-36],[-24,31,-78],[31,29,-68],[57,31,-35],[24,31,-8],[-2,17,9],
    [-40,22,19],[-61,33,-22],[-30,23,-47]
  ].map(([x,h,z])=>V(x,Math.max(h,terrain.height(x,z)+15),z)),true)
  path.arcLengthDivisions=800
  const length=path.getLength(),direction=V(),ahead=V(),point=V()
  let distance=0,beat=2.4,lift=0
  return {subject:{id:'manta',position:ray.position,radius:9.8},update(s,dt){
    const ease=1-step(s.weight,3.09,4.64)
    const speed=3.2+1.2*(1-ease)+s.wind*.22
    distance=(distance+dt*speed)%length
    beat+=dt*(1.61+.64*(1-ease))
    lift=damp(lift,ease*6-s.rain*2,.76,dt)
    const f=distance/length
    path.getPointAt(f,point)
    path.getTangentAt(f,direction)
    path.getTangentAt((f+.016)%1,ahead)
    const floor=terrain.height(point.x,point.z)
    point.y=Math.max(floor+11,point.y+lift+.63*sin(beat-.6))
    ray.position.copy(point)
    const turn=direction.z*ahead.x-direction.x*ahead.z
    ray.rotation.set(-Math.asin(T.MathUtils.clamp(direction.y,-.45,.45)),
      Math.atan2(direction.x,direction.z),T.MathUtils.clamp(-turn*1.45+s.angle*.73,-.77,.77),'YXZ')
    now.value=s.time
    intensity.value=1.77-1.17*s.day+ease*.51
    body.deform(beat,s.time,2.66+1.26*(1-ease))
  }}
}
