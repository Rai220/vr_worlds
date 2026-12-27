// Four habitats. Near and distant models share silhouettes, growth axes and
// flowering times. Instances are re-batched only when the observer moves.
import * as T from 'three'
import { Plant, registerBlooms, leafSurface } from './flora.js'
import { sites } from './walker.js'

const V=T.Vector3, C=T.Color, tau=2*Math.PI, golden=2.39996323
const polar=(a,r,h)=>new V(Math.sin(a)*r,h,Math.cos(a)*r)
const root=new V(0,-.11,0)
const point=(p,x,y,z)=>new V(p.x+x,p.y+y,p.z+z)
const origin=new V()

// Specify opened shape, then attach a second, closed pose for the daylight
// parts of the flower. Stem and bloom share a continuous deflection field.
class Flower extends Plant {
  offsets=[]
  halos=[]
  vertex(p,c,bend=0,glow=0,n=null,closed=origin) {
    this.offsets.push(closed.x,closed.y,closed.z)
    return super.vertex(p,c,bend,glow,n)
  }
  // Profiles are height, radius, pigment and bioluminescence from root to tip.
  bulb(p,profile,n,fold=0) {
    const i0=this.ns.length
    for(const [y,r,color,glow] of profile)for(let j=0;j<n;j++){
      const a=tau*j/n, rib=j%2
      const v=polar(a,r*(1+fold*rib),y).add(p)
      const i=this.vertex(v,new C(color).multiplyScalar(1-rib*.16),0,glow)
      if(fold)this.pigment(i,6+rib,-y)
      if(i>=i0+n){
        const k=i+(j===n-1?1-n:1)
        this.quad(i-n,k-n,k,i)
      }
    }
  }
  build(bend) {
    for(let i=0;i<this.ns.length;i++){
      const y=Math.max(0,this.pos[3*i+1])
      this.shape[i*2]+=bend*y*y
    }
    const geo=this.make()
    geo.setAttribute('closed',new T.Float32BufferAttribute(this.offsets,3))
    geo.userData.halos=this.halos
    return geo
  }
}

// Pleated fans. Each blade splits towards the rim into ivory-tipped fingers.
function fan(far,low){
  const f=new Flower(), n=far?3:low?4:5, folds=far?8:low?12:16
  for(let j=0;j<n;j++){
    const a=j*golden, h=[1.07,.68,.83,.47,.54][j]
    const p=polar(a,j===0?.13:.55,h)
    const side=polar(a+Math.PI/2,1,0), front=polar(a,1,0)
    const m=point(p.clone().multiplyScalar(.5),0,.14,0)
    f.stem(root,m,p,.052,.021,0x2b7661,far?1:3,far?3:5)
    const length=.5+.43*h, lean=.18+(1.13-h)*.83
    const rows=far?[0,.8,1]:[0,.28,.61,.77,.87,.935,1]
    const palette=far?[0x163c48,0x20c99d,0xffca6c]:[0x103538,0x077673,0x18b8ae,0x49d8ac,0x138981,0xd9ec92,0xffb546]
    for(let k=0;k<rows.length;k++){
      const t=rows[k]
      for(let i=0;i<=folds;i++){
        const angle=2.43*(i/folds-.5)
        const rib=i%2, reach=length*t*(1-rib*.17*t**6-.09*angle**2)
        const width=reach*Math.sin(angle)
        const depth=reach*Math.cos(angle)
        const v=p.clone().addScaledVector(side,width)
          .addScaledVector(front,Math.sin(lean)*depth+rib*.067*t+.14*width**2)
        v.y+=Math.cos(lean)*depth-.098*t**3
        const c=new C(palette[k]).multiplyScalar((rib?.77:1.16)*(.93+.13*Math.cos(i*7)))
        const index=f.vertex(v,c,.16*t,t**7*.62)
        f.pigment(index,rib,t)
        if(k&&i)f.quad(index-folds-2,index-folds-1,index,index-1)
      }
    }
  }
  return f.build(.19)
}

// A ribbon of bracts winds twice around the central spike. The outermost
// bracts trail in the wind and the heavy phase visibly lowers their tips.
function helix(far,low) {
  const f=new Flower(), count=far?9:low?18:26
  const tip=new V(.12,2.86,0),mid=new V(-.28,1.27,0)
  const spine=new T.QuadraticBezierCurve3(root,mid,tip)
  f.stem(root,mid,tip,.089,.024,0x644346,far?4:8,far?4:7)
  for(let i=0;i<(far?5:10);i++){
    const t=i/(far?5:10)
    f.leaf(root,golden*i,.86-.34*t,1.83+.35*t,1.52-.85*t,.136,0x17382c,0xa4c963,.27,far?2:5,.63)
  }
  for(let i=0;i<count;i++){
    const t=i/count, a=t*tau*2.38
    const anchor=spine.getPoint(.37+t*.63)
    const r=.25+.38*Math.sin(.31+t*3.05)
    const c=i%2?0xb12350:0xe3394a
    f.leaf(anchor,a,r,.17+.52*t,-.15,.136,0x652040,c,.08,far?2:4,1.03,.32)
    f.leaf(anchor,a+.09,r*.84,.27+.61*t,-.1,.088,c,0xffbd55,.13,far?2:4,.67,.66)
    if(!far){
      const p=anchor.clone().add(polar(a,r*.82,.38+.49*t))
      const end=point(p,.02,.115,0)
      f.stem(anchor,point(p,0,-.16,0),end,.018,.012,0xffba3f,2,3,0,.28)
      f.bulb(end,[[-.036,.005,0xff7b31,.37],[0,.031,0xffad32,.83],[.051,.003,0xffefad,.97]],5)
    }
  }
  return f.build(.124)
}

// Long flower threads stretch towards the local nadir instead of following
// the canopy. All the vertices on a fruit carry the same thread length.
function lantern(far,low) {
  const f=new Flower(), bark=0x56404b
  const fork=new V(.12,2.32,.05)
  f.stem(new V(0,-.51,0),new V(-.68,.68,-.16),fork,.337,.184,bark,far?3:9,far?5:9)
  if(!far)for(let j=0;j<6;j++){
    f.stem(new V(-.19,.85,-.04),polar(j*golden,.39,.1),polar(j*golden,.82,-.18),.144,.019,bark,3,4)
  }
  if(!far){
    // Overlap the wood at the fork so every branch flows into the trunk.
    f.bulb(fork,[[-.31,.114,bark],[-.12,.177,bark],[.07,.236,bark],[.26,.118,bark]],8)
  }
  for(let j=0;j<6;j++){
    const a=j*golden,r=j===0?.24:1.36+.38*Math.sin(j*3.93)
    const p=polar(a,r,j===0?5.66:3.64+.57*Math.cos(j*1.74))
    const mid=polar(a,r*.45,p.y+.55)
    const branch=new T.QuadraticBezierCurve3(fork,mid,p)
    f.stem(fork,mid,p,.139,.038,bark,far?2:6,far?3:6)
    const blades=far?4:low?7:11
    for(let k=0;k<blades;k++){
      const t=k/blades, w=(1-.51*t)*1.55
      f.leaf(p,a+k*golden,w,1.17+t,1.81-t,.26*w,0x17545e,
        [0x83bfb1,0xe7d998,0x87d9bc][k%3],.34,far?2:5,.55,.21)
    }
    for(let k=0;k<(far?1:low?2:3);k++){
      const t=.995-.172*k, bud=branch.getPoint(t)
      const L=(j?1.45:2.02)+.42*Math.sin(1+j*3.86+k*2.41)-.25*k
      const fruit=point(bud,0,-L,0)
      const start=f.ns.length
      f.stem(bud,point(bud,0,-L*.5,0),fruit,.018,.008,0x98764e,far?1:2,3)
      f.bulb(fruit,far?[[0,.027,0xc64737,.15],[-.19,.163,0xff8152,1.8],[-.43,.01,0xffd564,1.5]]:
        [[0,.029,0x9f3747,.13],[-.087,.127,0xd44150,.5],[-.22,.171,0xff772f,1.1],
          [-.3,.15,0xffc354,1.7],[-.405,.063,0xff6c47,.81],[-.46,.015,0xffb654,1.4]],far?4:low?8:12,.21)
      if(!far&&!low) for(let z=0;z<3;z++){
        const end=point(fruit,0,-.62-.08*Math.cos(z),0).add(polar(z*golden,.065,0))
        f.stem(point(fruit,0,-.3,0),point(end,0,.15,0),end,.011,.006,0xe97736,2,3,0,.65)
      }
      for(let i=start;i<f.ns.length;i++) {
        const y=f.pos[i*3+1]
        f.shape[2*i]=-Math.max(0,Math.min(L,bud.y-y))+.029*(bud.y**2-y*y)
      }
      f.halos.push([point(fruit,0,-.23,0),-L+.029*bud.y*bud.y,1.55])
    }
  }
  return f.build(.029)
}

function bell(far){
  const f=new Flower()
  const p=new V(.087,1.14,.02)
  f.stem(root,new V(-.33,.63,-.05),p,.049,.031,0x32446b,far?2:6,far?3:6)
  for(let i=0;i<(far?4:7);i++){
    f.leaf(root,golden*i,.49,.82+.09*i,.73,.093,0x152b46,0x438f85,.18,far?2:4,.46,.11)
  }
  if(!far){
    f.bulb(p,[[-.074,.015,0x243550,.1],[.015,.06,0x28608c,.15],[.078,.043,0x533179,.26]],7)
    for(let i=0;i<5;i++)f.leaf(p,golden*i,.14,.29,.17,.032,0x224579,0x4accc3,.06,3,.64,.24)
  }
  const petals=far?4:8
  for(let i=0;i<petals;i++){
    const a=tau*i/petals
    const rows=far?[0,.62,1]:[0,.21,.47,.77,.92,1]
    for(let k=0;k<rows.length;k++){
      const t=rows[k]
      const r=.38*t+.065*Math.sin(t*tau)
      const h=.48*t+.14*Math.sin(t*Math.PI)
      for(let j=-1;j<=1;j++){
        const b=a+j*Math.sin(Math.PI*t)**.43*.53
        const offset=polar(b,r,h+.052*Math.cos(t*tau*.5+i)*t)
        const day=polar(b,-r*.76,.103*t)
        const c=new C(0x402b81).lerp(new C(0x4ddfed),t**2.1).multiplyScalar(j?.84:1.22)
        const idx=f.vertex(p.clone().add(offset),c,.095*t,t*t*1.2,null,day)
        f.pigment(idx,j,t)
        if(k&&j>-1) f.quad(idx-4,idx-3,idx,idx-1)
      }
    }
    const end=p.clone().add(polar(a,.211,.67+.091*Math.cos(i*5.3)))
    const start=f.ns.length
    f.stem(p,point(end,0,-.2,0),end,.012,.006,0x4dbac6,far?1:3,3,0,.62)
    f.bulb(end,[[-.055,.004,0x41a4ed,.64],[-.021,.031,0x22eafb,1.46],[.012,.036,0x30f0f5,2],[.063,.002,0xeaffff,2]],far?3:5)
    for(let k=start;k<f.ns.length;k++) {
      const t=T.MathUtils.clamp((f.pos[k*3+1]-p.y)/(end.y-p.y),0,1)
      f.offsets[k*3]=-.18*t*Math.sin(a)
      f.offsets[k*3+1]=-.19*t
      f.offsets[k*3+2]=-.18*t*Math.cos(a)
    }
  }
  f.halos.push([point(p,0,.53,0),.44,1.72])
  return f.build(.158)
}

const kinds={
  lantern:{model:lantern,center:2.73,radius:2.1,reach:220},
  bell:{model:bell,center:1.28,radius:.45,reach:81},
  fan:{model:fan,center:1.03,radius:.92,reach:94},
  helix:{model:helix,center:1.89,radius:.87,reach:113}
}

// Use actual bathymetry, trails, buildings and rocks for clearance. Dense
// colonies occur near the survey sites; scattered satellite colonies mark
// hills and sheltered valleys beyond the central map.
function habitats(land,seed){
  let rng=seed^0x6d8ec4
  const roll=()=>((rng=Math.imul(rng,1664525)+1013904223|0)>>>0)/4294967296
  const colonies=[],groups={lantern:[],bell:[],fan:[],helix:[]}
  const {path,clearance,height,colliders}=land
  function plant(id,x,z,size,angle=roll()*tau) {
    const spec=kinds[id],tree=id==='lantern', margin=tree?1.2:.31
    // Leave an open sight line down the approach to the red grove.
    if(id==='helix' && z<-40 && z>-46){
      const center=38-.287*(z+40)
      if(Math.abs(x-center)<.97)x=center-1.18
    }
    const y=height(x,z)
    if(path(x,z)<(tree?2.25:1.37)||clearance(x,z)<margin) return
    if(sites.some(([,a,b])=>(x-a)**2+(z-b)**2<(tree?10.3:id==='helix'?6.4:2.48)))return
    if(colliders.some(c=>(c.x-x)**2+(c.z-z)**2<(c.r+margin)**2))return
    if(groups[id].some(p=>(p.x-x)**2+(p.z-z)**2<(size+p.size)**2*(tree?3.54:.23)))return
    if(y>49||Math.abs(height(x-.37,z-.37)-height(x+.37,z+.37))>1.12)return
    const matrix=new T.Matrix4().makeRotationY(angle).scale(new V(size,size,size)).setPosition(x,y,z)
    const tint=new C().setRGB(.79+roll()*.41,.79+roll()*.28,.77+roll()*.38)
    const radius=spec.radius*size
    const position=new V(x,y+spec.center*size,z)
    const item={x,z,size,matrix,tint}
    groups[id].push(item)
    colonies.push({id,position,radius})
    if(tree)colliders.push({x,z,r:.4*size,top:y+size*5.4})
  }
  function patch(id,x,z,spread,n,scale){
    for(let i=0;i<n;i++){
      const angle=i*golden
      const r=spread*Math.sqrt(i/n)*(.79+roll()*.34)
      plant(id,x+Math.sin(angle)*r,z+Math.cos(angle)*r,scale*(.63+.59*roll()))
    }
  }
  plant('lantern',-44,44,1.03,-.58)
  plant('lantern',-39.7,45,1.04)
  plant('lantern',-48.2,47,.85)
  patch('lantern',-44,40,14,28,1.05)
  patch('lantern',9,86,11,20,.9)
  patch('lantern',62,-96,13,14,1.14)
  patch('lantern',-58,7,14,16,.96)
  // Frame the landing pond, preserving a clear line between shore and sky.
  plant('fan',-6.6,.4,.93,.44)
  plant('fan',-3.37,4.78,.66,-.79)
  plant('fan',-1.43,-9.66,.85,.42)
  plant('fan',5.33,.06,.67,-.91)
  plant('helix',-8.93,-1.84,.91)
  plant('helix',-8.05,-1.12,.66)
  plant('helix',-4.34,3.16,.49)
  plant('helix',4.67,3.55,.48)
  plant('helix',6.54,2.75,.65)
  for(const b of land.pools){
    for(let i=0;i<18;i++){
      const a=i*golden,r=b.r+.44+roll()*1.98
      const x=b.x+Math.sin(a)*r,z=b.z+Math.cos(a)*r
      if(b===land.pools[0]&&(z>-.9 || x>-5.6 && x<1.05))continue
      plant('fan',x,z,.49+roll()*.58,a)
    }
  }
  patch('fan',-43,42,12,27,.85)
  patch('fan',9,62,9,21,.71)
  plant('helix',39.9,-44.1,.96,.58)
  patch('helix',42,-50,11,47,.86)
  patch('helix',-31,-18,8,32,.78)
  patch('helix',-17,-39,10,24,.78)
  patch('bell',52,-83,6,29,.95)
  patch('bell',54,-90,14,42,.85)
  patch('bell',-53,-44,8,25,.87)
  patch('bell',-73,20,13,26,.74)
  patch('bell',-45,44,10,17,.56)
  plant('bell',-6.36,-8.71,.77)
  plant('bell',-7.12,-7.65,.61)
  plant('bell',-7.24,-8.32,.69)
  for(let i=0;i<50;i++){
    const a=i*golden,d=115+roll()*264
    const x=d*Math.sin(a),z=d*Math.cos(a)
    const id=['bell','helix','lantern','fan'][i%4]
    patch(id,x,z,id==='lantern'?18:11,15,.91)
  }
  return {groups,subjects:colonies}
}

const movement=`
  uniform vec3 down;
  uniform vec2 breeze;
  uniform float clock, load, dusk;
  vec3 drift(vec3 positionRoot,float bend){
    float phase=dot(vec2(.57,.23),positionRoot.xz)-clock;
    float wind=.52+.38*sin(phase)+.24*sin(phase*2.65);
    vec2 offset=breeze*.034*wind*abs(bend)-1.53*down.xz*bend;
    return vec3(offset.x,-.16*abs(bend)*dot(down.xz,down.xz)-load*abs(bend),offset.y);
  }
`

function materials(params) {
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  function deform(shader,depthOnly){
    Object.assign(shader.uniforms,params)
    shader.vertexShader=movement+`
      attribute vec3 closed;
      attribute vec2 growth;
      varying float glow;
      `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float scale=length(instanceMatrix[0].xyz);
      vec3 root=instanceMatrix[3].xyz;
      transformed+=closed*(1.-dusk);
      transformed+=transpose(mat3(instanceMatrix))*drift(root,growth.x)/scale;
      glow=growth.y*(.91+.09*sin(clock*1.2+root.x+root.z));`)
    if(depthOnly)return
    leafSurface(shader)
    shader.fragmentShader='varying float glow;uniform float dusk;\n'+
      shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Light passes through the thin leaves and catches their veins.
        float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        float emission=glow*mix(.11,1.29,dusk);
        if(leaf.x>=6.&&leaf.x<=7.){
          // Thin luminous ribs follow the flutes of each hanging lantern.
          float rib=smoothstep(.8,1.,leaf.x);
          float mottling=sin(leaf.y*53.+3.*leaf.x);
          float bright=.68+.29*(leaf.x-6.)+.095*mottling;
          emission*=bright;
          totalEmissiveRadiance+=vec3(.41,.22,.12)*glow*(.14+rib)*dusk;
        }
        totalEmissiveRadiance+=diffuseColor.rgb*(emission+(.066+.21*rim)*(1.-dusk));`)
  }
  mat.onBeforeCompile=s=>deform(s,false)
  depth.onBeforeCompile=s=>deform(s,true)
  return {mat,depth}
}

// A second translucent pass places a small soft halo at each glowing centre.
// Point size follows distance, focal length and the resolution of the target.
function bloomHalos(scene,params) {
  const centers=[],roots=[],properties=[]
  const geo=new T.BufferGeometry()
  const mat=new T.ShaderMaterial({
    uniforms:{...params,screen:{value:1}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:movement+`
      attribute vec3 root,meta;
      varying vec4 tint;
      uniform float screen;
      void main(){
        vec3 p=position+drift(root,meta.x);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float fade=1.-smoothstep(21.,66.,-eye.z);
        float intensity=fade*dusk*dusk*(.24+.047*sin(clock*1.2+root.x+root.z));
        tint=vec4(mix(vec3(.11,.77,1.),vec3(1.,.32,.068),meta.z),intensity);
        gl_PointSize=clamp(screen*projectionMatrix[1][1]*meta.y/max(-eye.z,.01),1.,240.);
      }`,
    fragmentShader:`
      varying vec4 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float a=max(0.,1.-dot(p,p));
        gl_FragColor=vec4(tint.rgb,a*a*a*a*tint.a);
        #include <colorspace_fragment>
      }`
  })
  const points=new T.Points(geo,mat),size=new T.Vector2()
  points.frustumCulled=false
  points.onBeforeRender=r=>{mat.uniforms.screen.value=(r.getRenderTarget()?.height??r.getDrawingBufferSize(size).y)*.5}
  scene.add(points)
  return {
    add(items,id,geometry){
      for(const {matrix,size} of items)for(const [p,bend,w] of geometry.userData.halos){
        const pos=p.clone().applyMatrix4(matrix)
        centers.push(pos.x,pos.y,pos.z)
        roots.push(...matrix.elements.slice(12,15))
        properties.push(bend*size,w*size,+(id==='lantern'))
      }
    },
    finish(){
      geo.setAttribute('position',new T.Float32BufferAttribute(centers,3))
      geo.setAttribute('root',new T.Float32BufferAttribute(roots,3))
      geo.setAttribute('meta',new T.Float32BufferAttribute(properties,3))
      return points
    }
  }
}

export function createBotany(scene,terrain,seed,low){
  const params={
    down:{value:new V(0,-1,0)},clock:{value:0},breeze:{value:new T.Vector2()},load:{value:0},dusk:{value:0}
  }
  const {mat,depth}=materials(params)
  const {groups,subjects}=habitats(terrain,seed)
  registerBlooms(terrain.height,subjects)
  const halos=bloomHalos(scene,params),batches=[]
  for(const [id,{model,reach}] of Object.entries(kinds)){
    const items=groups[id]
    const near=model(false,low),far=model(true,low)
    const range=reach*(low?.68:1)
    const threshold=(id==='lantern'?27:17)*(low?.72:1)
    halos.add(items,id,near)
    for(const geo of [near,far]){
      const mesh=new T.InstancedMesh(geo,mat,items.length)
      mesh.name=id+(geo===near?' · near':' · far')
      mesh.receiveShadow=true
      mesh.castShadow=geo===near
      mesh.customDepthMaterial=depth
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      scene.add(mesh)
      batches.push({mesh,items,minSq:geo===near?0:threshold**2,maxSq:geo===near?threshold**2:range**2})
    }
  }
  const lights=halos.finish()
  let lastX,lastZ,first=true
  function update(s,dt){
    params.down.value.copy(s.sway??s.down)
    params.clock.value=s.time*1.65
    params.breeze.value.set(s.windVector.x,s.windVector.z)
    params.load.value=T.MathUtils.clamp((s.weight-4)*.068,-.19,.47)
    const darkness=1-T.MathUtils.smoothstep(s.day,.07,.79)
    params.dusk.value=first?darkness:T.MathUtils.damp(params.dusk.value,darkness,1.57,dt)
    lights.visible=params.dusk.value>.025
    first=false
    const {x,z}=s.camera.position
    if(Math.abs(x-lastX)+Math.abs(z-lastZ)<2.65)return
    lastX=x;lastZ=z
    for(const {mesh,items,minSq,maxSq} of batches){
      let i=0
      for(const plant of items){
        const sq=(x-plant.x)**2+(z-plant.z)**2
        if(sq<minSq||sq>=maxSq)continue
        mesh.setMatrixAt(i,plant.matrix)
        mesh.setColorAt(i++,plant.tint)
      }
      mesh.visible=i>0
      mesh.count=i
      if(!i) continue
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
      mesh.boundingSphere.radius+=2
    }
  }
  return {subjects,update}
}
