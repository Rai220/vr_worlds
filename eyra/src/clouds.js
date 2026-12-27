// Convective clouds, slanted rain shafts, the tidal roll cloud and lightning.
// A cloud stands along the *local* vertical. Its height follows the atmospheric
// scale height RT/g, so towers grow by half between the heavy and light phases.
import * as T from 'three'
import {horizon,axis,clamp} from './physics.js'
import {buildCumulus} from './sky_volume.js'
const V=T.Vector3,{smoothstep,lerp}=T.MathUtils
const domain=900,base=92

function random(seed){
  let s=seed|0
  return()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296
}

const lightUniforms=()=>({
  sunDir:{value:new V()},planetDir:{value:new V()},sunColor:{value:new T.Color()},planetColor:{value:new T.Color()},
  ambient:{value:new T.Color()},haze:{value:new T.Color()},flash:{value:0},flashAt:{value:new V()},storm:{value:0},clock:{value:0},
})
// Periodic cell distances and their gradients for the small billows. Generate
// once, then combine mip levels rather than evaluating neighbours per fragment.
function condensation(){
  const roll=random(13942),width=256,n=16
  const sites=Float32Array.from({length:n*n*2},()=>.06+.88*roll())
  const data=new Uint8ClampedArray(width*width*4)
  const height=new Float32Array(width*width)
  for(let j=0;j<width;j++)for(let i=0;i<width;i++){
    const x=i*n/width,y=j*n/width,ix=Math.floor(x),iy=Math.floor(y)
    let dist=2
    for(let v=iy-1;v<=iy+1;v++)for(let u=ix-1;u<=ix+1;u++){
      const k=2*((u&(n-1))+(v&(n-1))*n)
      const a=u+sites[k]-x,b=v+sites[k+1]-y
      dist=Math.min(dist,a*a+b*b)
    }
    height[i+j*width]=Math.exp(-dist*3.4)
  }
  const at=(x,y)=>height[(x&(width-1))+(y&(width-1))*width]
  for(let j=0;j<width;j++)for(let i=0;i<width;i++){
    const p=4*(i+j*width)
    data[p]=255*at(i,j)
    data[p+1]=127+395*(at(i-1,j)-at(i+1,j))
    data[p+2]=127+395*(at(i,j-1)-at(i,j+1))
    data[p+3]=255
  }
  const tile=new T.DataTexture(new Uint8Array(data.buffer),width,width)
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.minFilter=T.LinearMipmapLinearFilter
  tile.magFilter=T.LinearFilter
  tile.generateMipmaps=true
  tile.needsUpdate=true
  return tile
}

const cloudVertex=`
  attribute vec4 puff; // centre, radius
  attribute vec4 tone; // opacity, height in the cloud, seed, spin
  varying vec2 q; varying vec4 t; varying vec3 world,right,up;
  void main(){
    q=position.xy*2.;t=tone;
    // Orthonormal tangents on the upper hemisphere. Unlike the axes of the
    // display, these do not rotate when the viewer rolls their head in VR.
    vec3 v=normalize(puff.xyz-cameraPosition);
    float inv=1./max(.001,1.+v.y);
    vec3 x=vec3(1.-v.x*v.x*inv,-v.x,-v.x*v.z*inv);
    vec3 y=vec3(-v.x*v.z*inv,-v.z,1.-v.z*v.z*inv);
    world=puff.xyz+(x*q.x+y*q.y)*puff.w;
    float a=tone.w,c=cos(a),s=sin(a);
    right=x*c-y*s;
    up=x*s+y*c;
    q=mat2(c,s,-s,c)*q;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`
const cloudFragment=`
  varying vec2 q; varying vec4 t; varying vec3 world,right,up;
  uniform vec3 sunDir,planetDir,sunColor,planetColor,ambient,haze,flashAt;
  uniform sampler2D cells;
  uniform float flash,storm,clock;
  void main(){
    float r=length(q);
    if(r>1.)discard;
    vec2 uv=q*.108+vec2(.32,.83)*t.z;
    vec3 coarse=texture2D(cells,uv+.001*clock).rgb-.5;
    vec3 mid=texture2D(cells,uv*2.43-.0017*clock+.015*coarse.gb).rgb-.5;
    vec3 small=texture2D(cells,uv*6.53+.016*mid.gb).rgb-.5;
    float n=.52*coarse.r+.32*mid.r+.16*small.r;
    float edge=(1.-smoothstep(.3,.95,r-.69*n))*(1.-smoothstep(.83,1.,r));
    float alpha=(1.-exp(-edge*2.67))*t.x;
    if(alpha<.004)discard;
    // Light small billows and the parent tower with the same incident beam.
    vec3 eye=normalize(cameraPosition-world);
    vec2 slope=q+.64*coarse.gb+.41*mid.gb+.24*small.gb;
    vec3 normal=normalize(eye*sqrt(max(.07,1.-r*r))+right*slope.x+up*slope.y);
    float sun=.5+.5*dot(normal,sunDir),oron=.5+.5*dot(normal,planetDir);
    float through=pow(max(0.,-dot(eye,sunDir)),7.)*(1.-edge*.82);
    float lantern=pow(max(0.,-dot(eye,planetDir)),3.)*(1.-.75*edge);
    float lift=smoothstep(-.14,.81,t.y+normal.y*.49+.24*n);
    float shade=mix(.32,1.17,lift)*mix(1.,.58,storm*(1.-t.y*.6));
    vec3 colour=(sunColor*(sun*sun*1.14+through*2.21)+planetColor*(oron*oron+lantern*1.5)+ambient)*shade;
    colour+=sunColor*.36*sun*(1.-edge)*(1.-.7*storm);
    float bolt=flash*exp(-length(world-flashAt)*.011);
    colour+=vec3(.75,.82,1.)*(bolt*1.6+flash*.12)*(.7+.6*n);
    float d=length(world.xz-cameraPosition.xz);
    colour=mix(colour,haze,smoothstep(150.,480.,d)*.5);
    gl_FragColor=vec4(colour,alpha);
    #include <colorspace_fragment>
  }`
const shaftFragment=`
  varying vec2 v; varying float fade,seedling;
  uniform vec3 haze,ambient,planetColor,sunColor; uniform float clock,fallRate;
  float hash(float p){return fract(sin(p*127.1)*4378.5);}
  float stripe(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash(i),hash(i+1.),f);}
  void main(){
    float y=v.y;
    float n=.5*stripe(v.x*17.+seedling*9.)+.32*stripe(v.x*51.+seedling*21.)+.18*stripe(v.x*130.);
    float veil=.72+.28*stripe(y*7.+clock*fallRate+stripe(v.x*17.)*5.);
    float a=smoothstep(0.,.28,v.x)*(1.-smoothstep(.72,1.,v.x))*(1.-smoothstep(.86,1.,y))*smoothstep(-.02,.2,y);
    a*=(.24+.9*n)*veil*fade;
    vec3 c=mix(haze,ambient+planetColor*.5+sunColor*.16,.5)*.86;
    gl_FragColor=vec4(c,clamp(a,0.,.62));
    #include <colorspace_fragment>
  }`

export function createClouds(scene,low,sound){
  const cumulus=buildCumulus(scene,low)
  const roll=random(8817),count=low?10:17,each=low?13:22
  const cells=Array.from({length:count},(_,i)=>{
    const a=i*2.39996,d=95+330*Math.sqrt((i+.5)/count),size=.75+roll()*.65
    return {x:Math.sin(a)*d,z:Math.cos(a)*d,size,threshold:(i*.618+.13)%1,seed:roll(),life:0,wet:0,top:0,
      puffs:Array.from({length:each},(_,j)=>{
        // Broad flat base with a narrower, taller core.
        const h=j<each*.45?roll()*.14:roll()**.8,r=(1-h*.72)*Math.sqrt(roll()),b=roll()*6.283
        return {x:Math.sin(b)*r*46*size,z:Math.cos(b)*r*34*size,h,r:(15+roll()*13)*size*(1-.32*h),seed:roll()}
      })}
  })
  const bore=Array.from({length:low?44:84},(_,i,)=>({u:((i+.5)/(low?44:84)-.5)*900+roll()*8,seed:roll(),angle:roll()*6.283,r:13+roll()*7}))
  const max=count*each+bore.length
  const quad=new T.PlaneGeometry(1,1),geo=new T.InstancedBufferGeometry()
  geo.index=quad.index
  geo.setAttribute('position',quad.attributes.position)
  const puff=new T.InstancedBufferAttribute(new Float32Array(max*4),4),tone=new T.InstancedBufferAttribute(new Float32Array(max*4),4)
  puff.setUsage(T.DynamicDrawUsage);tone.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('puff',puff);geo.setAttribute('tone',tone)
  const uniforms=lightUniforms()
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{...uniforms,cells:{value:condensation()}},vertexShader:cloudVertex,fragmentShader:cloudFragment,
    transparent:true,depthWrite:false}))
  mesh.frustumCulled=false
  // The sky shell is the last *opaque* object, clouds follow it.
  mesh.renderOrder=-2
  scene.add(mesh)

  // One curtain per cloud: a camera-facing sheet hanging along the path of drops.
  const shafts=cells.map(cell=>{
    const g=new T.PlaneGeometry(1,1,1,1)
    const u={...uniforms,foot:{value:new V()},head:{value:new V()},across:{value:new V()},strength:{value:0},seed:{value:cell.seed},fallRate:{value:1}}
    const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`uniform vec3 foot,head,across;uniform float strength,seed;varying vec2 v;varying float fade,seedling;
        void main(){v=uv;seedling=seed;vec3 p=mix(foot,head,uv.y)+across*(uv.x-.5)*mix(1.12,.9,uv.y);
        fade=strength;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:shaftFragment}))
    m.frustumCulled=false;m.visible=false;m.renderOrder=-3
    scene.add(m)
    return {mesh:m,u}
  })

  // Lightning: a main channel and a few branches, rebuilt for every discharge.
  const boltGeo=new T.BufferGeometry(),segments=110,points=new Float32Array(segments*18)
  boltGeo.setAttribute('position',new T.BufferAttribute(points,3))
  const boltMat=new T.MeshBasicMaterial({color:0xe6ecff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false})
  const bolt=new T.Mesh(boltGeo,boltMat)
  bolt.frustumCulled=false;bolt.visible=false;bolt.renderOrder=-1
  scene.add(bolt)
  let next=4,struck=-99,power=1
  const gentle=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const up=new V(),fall=new V(),side=new V(),view=new V(),p=new V(),a=new V(),b=new V(),tint=new T.Color()
  function strike(s,cell,camera){
    let k=0
    const segment=(from,to,w)=>{
      if(k>=segments)return
      view.subVectors(from,camera);side.subVectors(to,from).cross(view).normalize().multiplyScalar(w)
      const list=[[from,1],[to,1],[to,-1],[to,-1],[from,-1],[from,1]]
      list.forEach(([q,f],i)=>points.set([q.x+side.x*f,q.y+side.y*f,q.z+side.z*f],k*18+i*3))
      k++
    }
    const branch=(start,end,n,w,depth)=>{
      const from=start.clone(),to=new V()
      for(let i=1;i<=n;i++){
        const f=i/n,j=(1-f)*start.distanceTo(end)*.1+1
        to.lerpVectors(start,end,f)
        if(i<n)to.x+=(Math.random()-.5)*j,to.y+=(Math.random()-.5)*j*.5,to.z+=(Math.random()-.5)*j
        segment(from,to,w*(1-.45*f))
        if(depth&&Math.random()<.27){
          const e=to.clone().addScaledVector(p.subVectors(end,start),.28)
          e.x+=(Math.random()-.5)*42;e.z+=(Math.random()-.5)*42
          branch(to.clone(),e,6,w*.45,0)
        }
        from.copy(to)
      }
    }
    a.set(cell.cx,base+12,cell.cz)
    // The channel follows the column of falling rain, not the visitor's zenith.
    b.copy(a).addScaledVector(fall,(base+10)/Math.max(.4,-fall.y)).setY(0)
    branch(a,b,24,.3+view.subVectors(a,camera).length()*.0017,1)
    points.fill(0,k*18)
    boltGeo.attributes.position.needsUpdate=true
    uniforms.flashAt.value.copy(a)
    struck=s.time;power=gentle?.2:.65+Math.random()*.35
    sound?.('thunder',Math.hypot(cell.cx-camera.x,cell.cz-camera.z)/330)
  }
  const list=[]
  let driftX=0,driftZ=0,first=true
  const state={bolts:0,flash:0}
  function update(s,dt){
    cumulus(s,dt)
    if(s.vacuum){
      mesh.visible=bolt.visible=false
      for(const shaft of shafts)shaft.mesh.visible=false
      return
    }
    const c=s.camera.position,u=uniforms
    driftX+=s.windVector.x*dt*.9;driftZ+=s.windVector.z*dt*.9
    u.clock.value=s.time
    u.sunDir.value.copy(s.sun);u.planetDir.value.copy(s.reflectedDir)
    const sunPower=(s.direct*.95+s.dusk*.85)*Math.min(1.25,s.sunlight)
    u.sunColor.value.copy(s.starTint).multiplyScalar(sunPower)
    if(s.dusk>0)u.sunColor.value.lerp(tint.setRGB(1,s.rising?.52:.36,s.rising?.33:.25).multiplyScalar(sunPower),s.dusk*.7)
    u.planetColor.value.setRGB(1,.66,.42).multiplyScalar(.62*s.planetGlow*(1-s.day*.8))
    u.ambient.value.setRGB(.40,.49,.60).multiplyScalar(s.day).add(tint.setRGB(.022,.03,.06)).add(tint.setRGB(.2,.075,.13).multiplyScalar(s.dusk))
    u.haze.value.copy(s.fogColor)
    u.storm.value=s.rain
    up.copy(s.down).negate()
    // Terminal speed of a drop scales as sqrt(g).
    fall.copy(s.down).multiplyScalar(4.6*Math.sqrt(s.weight)).addScaledVector(s.windVector,.33).normalize()
    const stretch=clamp(4/s.weight,.6,2.2)
    list.length=0
    cells.forEach((cell,i)=>{
      const x=T.MathUtils.euclideanModulo(cell.x+driftX-c.x+domain/2,domain)-domain/2
      const z=T.MathUtils.euclideanModulo(cell.z+driftZ-c.z+domain/2,domain)-domain/2
      const d=Math.hypot(x,z),cover=clamp((s.cloud-.1)*1.12,0,1)
      const want=smoothstep(cover-cell.threshold*.86,0,.24)*(s.weatherMode==='mist'?.25:1)
      cell.life=first?want:T.MathUtils.damp(cell.life,want,.9,dt)
      const visible=cell.life*(1-smoothstep(d,350,445))
      cell.cx=x+c.x;cell.cz=z+c.z
      const heavy=smoothstep(s.front??0,.62,.86)
      cell.wet=cell.life*(1-smoothstep(d,330,430))*smoothstep(d,45,120)*Math.max(s.rain,s.weatherMode==='auto'?heavy:0)
      const grow=stretch*(.4+1.05*cell.life*(.35+.65*cover))*84*cell.size
      cell.top=base+grow
      const {mesh:shaft,u:su}=shafts[i]
      shaft.visible=cell.wet>.02
      if(shaft.visible){
        su.strength.value=cell.wet*(.62+.38*Math.sin(cell.seed*40+s.time*.05))
        su.head.value.set(cell.cx,base+6,cell.cz)
        su.foot.value.copy(su.head.value).addScaledVector(fall,(base+10)/Math.max(.35,-fall.y))
        su.across.value.set(-z,0,x).normalize().multiplyScalar(68*cell.size)
        su.fallRate.value=.55*Math.sqrt(s.weight)
      }
      if(visible<.01)return
      for(const q of cell.puffs){
        const h=q.h*grow
        p.set(cell.cx+q.x,base+(q.x*s.down.x+q.z*s.down.z)*.6,cell.cz+q.z).addScaledVector(up,h)
        list.push([p.x,p.y,p.z,q.r*(.55+.45*cell.life)*(1+.22*(stretch-1)),visible*lerp(.72,.9,s.rain),q.h,q.seed,q.seed*6.28+s.time*.006*(q.seed-.5)])
      }
    })
    // Rolling front of the atmospheric tide. It travels with the bulge, against
    // the sense in which Oron climbs, and turns backwards like a surf.
    const shown=s.weatherMode==='clear'?.8:1,reach=Math.abs(s.bore??9)
    if(reach<1.12&&shown){
      const x=-s.bore*430,alpha=(1-smoothstep(reach,.72,1.1))*clamp(s.power??1,0,1)*shown
      for(const q of bore){
        const ang=q.angle+s.time*.42,ripple=Math.sin(q.u*.013+q.seed)*7
        const rx=Math.cos(ang)*11,ry=Math.sin(ang)*8,ends=1-smoothstep(Math.abs(q.u),290,440)
        if(ends<.02)continue
        list.push([horizon.x*(x+ripple+rx)+axis.x*q.u,70+ry,horizon.z*(x+ripple+rx)+axis.z*q.u,
          q.r*1.14,alpha*ends*.9,.45+.045*ry,q.seed,ang])
      }
    }
    list.sort((m,n)=>(n[0]-c.x)**2+(n[1]-c.y)**2+(n[2]-c.z)**2-(m[0]-c.x)**2-(m[1]-c.y)**2-(m[2]-c.z)**2)
    for(let i=0;i<list.length;i++){
      const q=list[i]
      puff.setXYZW(i,q[0],q[1],q[2],q[3]);tone.setXYZW(i,q[4],q[5],q[6],q[7])
    }
    geo.instanceCount=list.length
    mesh.visible=list.length>0
    puff.needsUpdate=tone.needsUpdate=true
    if(s.rain>.5&&s.time>next){
      const wet=cells.filter(k=>k.life>.5&&Math.hypot(k.cx-c.x,k.cz-c.z)>110&&Math.hypot(k.cx-c.x,k.cz-c.z)<360)
      if(wet.length&&!first){strike(s,wet[Math.floor(Math.random()*wet.length)],c);state.bolts++}
      next=s.time+5+Math.random()*9
    }
    // A single return stroke with a weaker second one, no strobing.
    const age=s.time-struck
    const glow=age<1.2?power*(Math.exp(-age*7)+(age>.17?.5*Math.exp(-(age-.17)*6):0)):0
    state.flash=glow
    u.flash.value=glow
    bolt.visible=glow>.03
    boltMat.opacity=Math.min(1,glow*1.7)
    first=false
  }
  return Object.assign(state,{update,cells})
}
