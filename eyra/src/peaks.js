// A second and third mountain chain beyond the traversable basin. A polar
// height field has a fixed seam and real parallax even at the survey boundary.
// Angles refer to the view from the lake. Two passes follow the sunrise
// and sunset lookouts selected by the map for each terrain seed.
import * as T from 'three'
import {summit} from './map.js'
import {defaults,RAD,starVector} from './physics.js'

const ridges=[
  // bearing, height above saddle, spread to the west and east, crest radius
  [-13.3,298,6,7,777],[-16.3,128,8,5,754],[-10.6,139,6,7,713],
  [-18,74,10,10,572],[-6.7,94,4,9,598],[-22.8,81,6,5,811],
  [-39,156,10,12,704],[-46,186,14,9,672],[-54,103,12,9,581],
  [-58,250,16,12,849],[-67,124,12,12,790],[-84,139,12,17,654],
  [-77,165,9,12,673],[-97,81,12,7,799],[-122,94,7,22,583],
  [-133,149,14,9,792],[-138,239,14,6,775],[-145,163,15,13,633],
  [-162,114,13,20,727],[-176,185,18,15,814],[170,91,11,11,625],
  [151,234,28,18,726],[158,191,18,13,721],[146,123,10,12,591],
  [122,124,13,20,654],[116,181,11,11,733],[103,214,17,13,816],
  [78,117,19,23,638],[82,136,20,10,674],[91,136,19,9,820],
  [64,162,16,12,796],[55,243,8,19,765],[51,207,9,11,718],
  [46,157,6,11,674],[49,104,12,21,552],[39,43,9,9,613]
]
const smooth=T.MathUtils.smoothstep

function highland(terrain,colliders,low){
  const {noise}=terrain
  const passes=[]
  for(const hour of [346,150]){
    const sun=starVector(hour*RAD,defaults.declination)
    const origin=summit({terrain,colliders},sun)
    if(origin)passes.push({sun,origin})
  }
  const length=low?912:1620, rows=low?22:40
  const points=[],index=[],occlusion=[]
  // Bake major fold lines, fault planes and rockfall gullies. The grid has
  // more samples around the northern crown, visible from the landing site.
  for(let i=0;i<length;i++){
    const u=i/length*Math.PI*2-Math.PI
    const angle=u-.43*Math.sin(u+.2)+.085, deg=angle*180/Math.PI
    const x=Math.sin(angle),z=-Math.cos(angle)
    const peaks=[]
    for(const [bearing,h,w,e,r] of ridges){
      const d=(deg-bearing+540)%360-180
      if(d>-w-8&&d<e+8)peaks.push([d,h,w,e,r])
    }
    const giant=.23+.77*smooth(Math.abs(deg-17),21,27)
    for(let j=0;j<=rows;j++){
      const r=447+558*j/rows, a=x*r, b=z*r
      const n=noise(a*.009+9,b*.009),fault=noise(a*.025,b*.025+4)
      const shift=(n-.5)*3.3+(fault-.5)*1.17
      const y0=noise(a*.004,b*.004)*33+25
      const fold=r+35*(fault-.5)+73*(n-.5)
      let wall=0
      for(const [d,h,w,e,c] of peaks){
        const offset=(fold-c)/190, k=d+shift-offset*3
        // Intersect fractured strata with a convex spine to leave a sharp arête.
        const span=Math.abs(k)/(k<0?w:e)
        const shape=Math.max(span,Math.abs(offset))+.32*Math.min(span,Math.abs(offset))
        wall=Math.max(wall,h*(1-shape))
      }
      const spine=1-Math.abs(2*noise(a*.019+n,b*.018)-1)
      const fractured=1-Math.abs(2*noise(a*.057+fault,b*.059)-1)
      const rough=(spine-.57)*.32+(fractured-.55)*.24+(noise(a*.134,b*.134)-.5)*.13
      const pedestal=35+74*n+18*Math.sin(deg*.31)
      let scale=giant
      for(const {sun,origin} of passes){
        const dx=a-origin.x,dz=b-origin.z
        if(dx*sun.x+dz*sun.z<=0)continue
        const offset=Math.abs(dx*sun.z-dz*sun.x)
        scale*=smooth(offset,11,91)
      }
      const crest=wall+pedestal*(1-smooth(Math.abs(r-735),0,210))*.42
      const y=y0+(crest+rough*(94+wall*.42))*scale
      const height=-20+(Math.max(y,y0)+20)*smooth(r,447,527)
      points.push(a,height,b)
      if(j>0){
        const left=i*(rows+1)+j, right=((i+1)%length)*(rows+1)+j
        index.push(left-1,right,left,right,left-1,right-1)
      }
    }
  }
  // Curvature darkens deep cuts and leaves outward-facing ribs bright.
  const row=rows+1
  for(let i=0;i<length;i++)for(let j=0;j<=rows;j++){
    const k=i*row+j
    let relief=0
    for(const s of [1,3,7]){
      const l=points[3*(((i+length-s)%length)*row+j)+1]
      const r=points[3*(((i+s)%length)*row+j)+1]
      relief+=(points[3*k+1]-(l+r)*.5)/s
    }
    occlusion.push(T.MathUtils.clamp(.85+relief*.018,.43,1.12))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('ao',new T.Float32BufferAttribute(occlusion,1))
  geo.setIndex(index)
  geo.computeVertexNormals()
  // Share normals across the joins, then cull the ranges behind the viewer
  // separately. The same bounds work for a reflection or either eye.
  const sectors=[]
  const count=12
  for(let i=0;i<count;i++){
    const sector=new T.BufferGeometry()
    for(const [key,attribute] of Object.entries(geo.attributes))sector.setAttribute(key,attribute)
    const start=i*index.length/count, end=(i+1)*index.length/count
    const part=index.slice(start,end)
    sector.setIndex(part)
    const box=new T.Box3(),v=new T.Vector3()
    for(const id of part)box.expandByPoint(v.fromBufferAttribute(geo.attributes.position,id))
    sector.boundingSphere=box.getBoundingSphere(new T.Sphere())
    sectors.push(sector)
  }
  return sectors
}

const vertexShader=`
  attribute float ao;
  varying vec3 p,n;
  varying float ambient;
  void main(){
    p=position;
    n=normal;
    ambient=ao;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fragmentShader=`
  varying vec3 p,n;
  varying float ambient;
  uniform vec3 sun,tint,haze;
  uniform float day,storm,dusk,night,clock,beam;
  uniform sampler2D grain;
  void main(){
    vec3 sight=p-cameraPosition;
    float distanceToEye=length(sight);
    // Planes of quartz and fine striations running down the scree.
    vec3 face=normalize(cross(dFdx(p),dFdy(p)));
    vec2 uv=p.xz+vec2(.19,-.08)*p.y;
    vec4 coarse=texture2D(grain,uv*.0023)-.5;
    vec4 fine=texture2D(grain,uv*.0083+coarse.aa*.16)-.5;
    vec3 ridge=normalize(mix(face,normalize(n),.69)+
      vec3(coarse.rg*.49+fine.rg*.32,0.).xzy);
    float faceLight=max(0.,dot(ridge,sun));
    float level=p.y+coarse.a*68.+fine.b*49.+coarse.b*18.;
    float snow=smoothstep(144.,254.,level+ridge.y*67.);
    snow*=smoothstep(.18,.56,ridge.y+.69*coarse.b+.39*fine.b+.1);
    float band=.5+.5*cos(dot(p,vec3(.116,.74,-.243))+coarse.a*7.);
    vec3 gneiss=mix(vec3(.039,.079,.098),vec3(.257,.167,.125),
      smoothstep(.24,.89,band*.32+coarse.a+coarse.b*.45+.32));
    vec3 stone=mix(gneiss,vec3(.76,.82,.898),snow);
    vec3 bounce=vec3(.12,.235,.36)*(.076+.76*day+.17*night);
    vec3 glow=mix(tint,vec3(1.,.34,.16),dusk*.69);
    float castLight=smoothstep(.42,1.,ambient)*.66+.34;
    vec3 direct=glow*faceLight*castLight*beam;
    vec3 moon=vec3(.56,.395,.248)*(1.-day)*night*max(0.,ridge.y);
    vec3 lit=stone*ambient*(bounce+direct+moon);
    // Thin mist runs through the lower passes, while exposed summits remain
    // clear above it. Account for the optical depth to this eye, not screen Z.
    vec2 mistUV=p.xz*.0017+vec2(clock*.001,-clock*.0004);
    float billow=texture2D(grain,mistUV).a-.5;
    billow+=.42*(texture2D(grain,mistUV*2.4+p.y*vec2(.001,.002)).a-.5);
    float valley=1.-smoothstep(32.,184.,p.y+77.*billow);
    float wisp=(1.-smoothstep(1.,45.,abs(p.y-105.+billow*91.+coarse.a*20.)))
      *smoothstep(-.24,.14,billow+coarse.a*.64);
    float dist=distanceToEye*.001;
    float transmittance=exp(-dist*(.43+.66*valley+.55*wisp+storm*8.));
    vec3 blue=vec3(.098,.235,.326)*(.08+day+.15*night);
    vec3 air=mix(blue,haze,clamp(.13+.24*valley+.31*dusk+.26*wisp+storm,0.,1.));
    air+=vec3(.09,.084,.085)*wisp*day;
    gl_FragColor=vec4(mix(air,lit,transmittance),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
export function createPeaks(scene,terrain,colliders,grain,low){
  const uniforms={grain:{value:grain},sun:{value:new T.Vector3()},haze:{value:new T.Color()},
    tint:{value:new T.Color()},clock:{value:0},day:{value:1},storm:{value:0},
    dusk:{value:0},night:{value:0},beam:{value:1}}
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms})
  for(const geo of highland(terrain,colliders,low)){
    const mesh=new T.Mesh(geo,material)
    mesh.name='Дальний хребет'
    mesh.renderOrder=2
    scene.add(mesh)
  }
  return s=>{
    uniforms.sun.value.copy(s.sun)
    uniforms.haze.value.copy(s.fogColor)
    uniforms.tint.value.copy(s.starTint)
    uniforms.day.value=s.day
    uniforms.dusk.value=s.dusk
    uniforms.night.value=s.planetGlow
    uniforms.storm.value=Math.max(s.rain,s.mist)
    uniforms.clock.value=s.time
    uniforms.beam.value=s.direct*1.62*s.sunlight
  }
}
