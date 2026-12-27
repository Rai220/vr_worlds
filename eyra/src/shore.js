import * as T from 'three'

const tau=Math.PI*2
function sequence(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
}
function texture(bytes,n,repeating){
  const map=new T.DataTexture(bytes,n,n)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  if(repeating)map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

// One seamless, mip-filtered detail field for every lake. RG carries the
// slopes of a capillary wave field, B carries a caustic network and A foam.
export function waveMap(){
  const n=256, random=sequence(5197), rgba=new Uint8ClampedArray(n*n*4)
  const seeds=Array.from({length:64},()=>[.14+.72*random(),.14+.72*random()])
  const h=new Float32Array(n*n)
  for(let k=0;k<24;k++){
    const a=random()*tau, f=4+k*.93, phase=random()*tau
    const kx=Math.round(Math.cos(a)*f)*tau/n,kz=Math.round(Math.sin(a)*f)*tau/n
    for(let z=0;z<n;z++)for(let x=0;x<n;x++) h[x+n*z]+=Math.sin(kx*x+kz*z+phase)/Math.sqrt(f)
  }
  const at=(x,z)=>h[(x&255)+n*(z&255)]
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    const p=4*(z*n+x), u=x/32+.054*at(x,z), v=z/32+.054*at(z,x)
    let first=9, second=9
    for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++)for(let i=Math.floor(u)-1;i<=Math.floor(u)+1;i++){
      const s=seeds[(i&7)+(j&7)*8]
      const d=(u-i-s[0])**2+(v-j-s[1])**2
      if(d<first){second=first;first=d}
      else if(d<second)second=d
    }
    const d=Math.sqrt(second)-Math.sqrt(first)
    rgba[p]=128+93*(at(x+1,z)-at(x-1,z))
    rgba[p+1]=128+93*(at(x,z+1)-at(x,z-1))
    rgba[p+2]=193*Math.exp(-d*d*137)+68*Math.exp(-d*d*12)
    rgba[p+3]=127+49*at(x,z)+41*(random()-.5)
  }
  return texture(new Uint8Array(rgba.buffer),n,true)
}

// Shared by water vertices and the buoyant parts of the floating flowers.
export const waveField=`
uniform float clock, wind, rise;
uniform vec2 streamStart[3];
uniform vec4 ripples[6];
float waveHeight(vec2 pos,out vec2 gradient,out float splash){
  // Evaluate the actual wave derivatives here. Screen derivatives of the
  // displaced triangles give discontinuous, faceted reflections at eye level.
  vec3 phase=vec3(dot(pos,vec2(3.4,1.6))-clock*3.18,
                  dot(pos,vec2(-1.7,5.1))+clock*3.84,
                  dot(pos,vec2(7.8,-3.8))-clock*4.87);
  vec3 amplitude=vec3(.009,.004,.0028)*(.8+.088*wind);
  float w=dot(amplitude,sin(phase));
  vec3 g=amplitude*cos(phase);
  gradient=vec2(dot(g,vec3(3.4,-1.7,7.8)),dot(g,vec3(1.6,5.1,-3.8)));
  splash=0.;
  for(int i=0;i<6;i++){
    float t=clock-ripples[i].z;
    if(t<0.||t>5.)continue;
    vec2 dir=pos-ripples[i].xy;
    float d=length(dir)-t*1.8;
    float ring=.009*ripples[i].w*exp(-6.*d*d-1.2*t);
    w+=ring*sin(d*14.);
    gradient+=dir/max(.03,length(dir))*ring*(14.*cos(d*14.)-12.*d*sin(d*14.));
    splash+=ring*27.;
  }
  if(rise>.0){
    vec2 local=pos-modelMatrix[3].xz;
    for(int i=0;i<3;i++){
      vec2 q=local-streamStart[i];
      float r=length(q);
      float a=17.*r-7.*clock;
      float scale=rise*exp(-1.12*r*r);
      float offset=scale*(.037*sin(a)+.071);
      w+=offset;
      gradient+=q/max(.043,r)*(scale*.629*cos(a)-2.24*r*offset);
      splash+=scale*(.45+.34*cos(a));
    }
  }
  return w;
}`

const palette=[0x587579,0x54888b,0x4b454e,0xb17050,0x938574,0xcac8aa,0x796361,0x3a4f5b].map(c=>new T.Color(c))
const stone=new T.IcosahedronGeometry(1,1)
stone.computeVertexNormals()

// The texture stores linear albedo and height relative to the undisturbed lake.
// Draw the same pebbles in this map that emerge in 3D when the tide turns.
export function createShore(scene,terrain,b,u,index,low){
  const random=sequence(12911+index*413)
  const n=low?192:384, width=(b.r+1.6)*2, cell=width/n
  const pixels=new Uint8ClampedArray(n*n*4)
  const bed=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)*cell-width/2, z=(j+.5)*cell-width/2
    const h=terrain.height(b.x+x,b.z+z)-b.y
    const k=i+n*j,p=k*4
    const sand=1+.13*Math.sin(x*16+Math.sin(z*6)*.8+z*11)+.24*(random()-.5)
    const algae=.5+.25*(Math.sin(2.2*x-1.8*z)+Math.sin(3.7*z+x))
    pixels[p]=(122-59*algae)*sand
    pixels[p+1]=(98-24*algae)*sand
    pixels[p+2]=(63-15*algae)*sand
    pixels[p+3]=(2+h)*51
    bed[k]=h
  }
  const banks=[]
  function pebble(x,z,r){
    const wx=x+b.x,wz=z+b.z
    if(terrain.path(wx,wz)<1.18||Math.hypot(wx-2.6,wz-1)<1.65)return
    const y=terrain.height(wx,wz)-b.y, height=(.35+.52*random())*r
    const col=palette[Math.floor(random()*palette.length)].clone().multiplyScalar(.71+random()*.54)
    const a=random()*tau, s=Math.sin(a), c=Math.cos(a), w=r*(.53+.43*random())
    if(y>-1.4 && r>(low?.067:.034))banks.push({x,y,z,r,height,w,a,col})
    const tx=x/cell+n/2-.5,tz=z/cell+n/2-.5,rad=r*1.23/cell
    for(let j=Math.max(0,Math.ceil(tz-rad));j<=tz+rad&&j<n;j++)
      for(let i=Math.max(0,Math.ceil(tx-rad));i<=tx+rad&&i<n;i++){
        const dx=(i-tx)*cell,dz=(j-tz)*cell
        const ax=(c*dx-s*dz)/r,az=(s*dx+c*dz)/w,rr=ax*ax+az*az
        const k=j*n+i,p=k*4
        if(rr>1){
          if(rr<1.44&&bed[k]<y+height*.6){
            pixels[p]*=.64;pixels[p+1]*=.64;pixels[p+2]*=.64
          }
          continue
        }
        const ny=Math.sqrt(1-rr), top=y+height*ny
        if(top<bed[k])continue
        bed[k]=top
        const shade=255*(.34+.57*ny-.21*dx/r-.14*dz/r)
        pixels[p]=shade*col.r;pixels[p+1]=shade*col.g;pixels[p+2]=shade*col.b
        pixels[p+3]=(2+top)*51
      }
  }
  // Several asymmetric spits, scree at their feet, finer gravel offshore.
  for(let i=0;i<(low?22:35);i++){
    const angle=random()*tau,d=b.r+random()*1.65-1.13,scale=.1+random()**2*.31
    const x=Math.sin(angle)*d,z=Math.cos(angle)*d
    pebble(x,z,scale)
    for(let j=0;j<13;j++){
      const a=random()*tau,r=scale*(1+random()*2.8)
      pebble(x+Math.sin(a)*r,z+Math.cos(a)*r,scale*(.12+.54*random()**2))
    }
  }
  for(let i=0;i<(low?7:10);i++){
    const angle=i*2.4+random()*.31, d=b.r+random()*.81-.51
    for(let j=0;j<8;j++){
      const angle2=angle+.35*random(), r=d-.48*random()
      pebble(Math.sin(angle2)*r,Math.cos(angle2)*r,.13+random()**1.6*.36)
    }
  }
  for(let i=0;i<(low?370:970);i++){
    const angle=random()*tau,d=(b.r+1.25)*Math.sqrt(random())
    pebble(Math.sin(angle)*d,Math.cos(angle)*d,.018+random()**3*.089)
  }
  const mat=new T.MeshLambertMaterial()
  mat.onBeforeCompile=shader=>{
    shader.uniforms.waterTilt=u.tilt
    shader.uniforms.grainMap=u.waves
    shader.uniforms.waterLevel=u.level
    shader.uniforms.pulse=u.rise
    shader.uniforms.clock=u.clock
    shader.uniforms.night=u.night
    shader.uniforms.sunlight=u.sunlight
    shader.uniforms.star=u.beamColor
    shader.vertexShader='varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlocalPoint=(instanceMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader='uniform vec3 sunlight,star; uniform float pulse,clock,night; varying vec3 localPoint; uniform vec2 waterTilt; uniform float waterLevel; uniform sampler2D grainMap;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      float height=localPoint.y-waterLevel-dot(localPoint.xz,waterTilt);
      vec2 uvRock=localPoint.xz+localPoint.y*vec2(.094,-.38);
      float grit=texture2D(grainMap,uvRock*2.17).a-.5;
      float patina=texture2D(grainMap,uvRock*.38).a-.5;
      diffuseColor.rgb*=(.54+.46*smoothstep(.0,.22,height))*(1.+.56*grit+.6*patina);`).replace(
      '#include <opaque_fragment>', `
      float wetFilm=1.-smoothstep(.04,.47,height+.11*patina);
      vec3 v=normalize(vViewPosition);
      vec3 lightRay=mat3(viewMatrix)*sunlight;
      vec3 spec=reflect(-v,normal);
      float shine=pow(max(.0,dot(spec,lightRay)),59.);
      vec3 toward=normalize(mat3(viewMatrix)*(vec3(.0,waterLevel+2.78,.0)-localPoint));
      float wave=texture2D(grainMap,uvRock*.42-vec2(.043,.061)*clock).b;
      float scatter=max(0.,dot(toward,normal));
      outgoingLight+=wetFilm*(star*shine*.64+vec3(.002,.018,.021)*(1.-night));
      outgoingLight+=vec3(.005,.33,.45)*pulse*(.24+.76*wetFilm)*scatter*(.54+1.37*wave);
      outgoingLight+=vec3(.008,.49,.71)*pow(max(.0,dot(spec,toward)),7.)*wetFilm*(pulse+.194*night);
      #include <opaque_fragment>`)
  }
  const rocks=new T.InstancedMesh(stone,mat,banks.length)
  rocks.position.set(b.x,b.y,b.z)
  rocks.receiveShadow=true
  rocks.castShadow=!low
  const obj=new T.Object3D()
  banks.forEach(({x,y,z,r,height,w,a,col},i)=>{
    obj.position.set(x,y,z)
    obj.rotation.y=a
    obj.scale.set(r,height,w)
    obj.updateMatrix()
    rocks.setMatrixAt(i,obj.matrix)
    rocks.setColorAt(i,col)
  })
  scene.add(rocks)
  garden(scene,terrain,b,u,index,low)
  return texture(new Uint8Array(pixels.buffer),n,false)
}

// The rosettes rise with the tilted free surface, while the reeds are rooted
// in the bank. Batch the curled pads, corollas and reeds in a single draw.
function garden(scene,terrain,b,u,index,low){
  const random=sequence(6551+331*index)
  const pos=[],colors=[],motion=[],faces=[]
  const point=(x,y,z,c,float,glow=0)=>{
    colors.push(c.r,c.g,c.b);motion.push(float,glow)
    return pos.push(x,y,z)/3-1
  }
  const pink=new T.Color([0xff4f92,0xff6f3b,0xaf66ff,0xff5093][index])
  const white=new T.Color(0xffe9ca),gold=new T.Color(0xffbc24)
  const dark=new T.Color(0x10545a),leaf=new T.Color(0x4ba469),rim=new T.Color(0xb9df77)
  function blade(x,y,z,a,length,width,rise,arch,c0,c1,moving,glow){
    const n=low?4:7, dx=Math.sin(a),dz=Math.cos(a)
    for(let i=0;i<=n;i++){
      const v=i/n, f=Math.sin(Math.PI*v), w=width*(.027+f**.79)
      const c=c0.clone().lerp(c1,v)
      const px=x+dx*length*v,pz=z+dz*length*v,py=y+rise*v+arch*f
      for(let j=-1;j<=1;j++){
        const id=point(px+dz*j*w,py+(j===0?-.21*w:0),pz-dx*j*w,
          c.clone().multiplyScalar(j?1:.72),moving,glow*(.28+.72*v))
        if(i&&j>-1)faces.push(id-4,id-1,id-3,id-3,id-1,id)
      }
    }
  }
  function pad(x,z,r){
    const n=low?18:32,a=random()*tau
    const root=point(x,.017,z,dark,1)
    for(let i=0;i<=n;i++){
      const angle=a+.10+i*(tau-.20)/n,dx=Math.cos(angle),dz=Math.sin(angle)
      const d=r*(1+.051*Math.sin(5*angle)+.029*Math.sin(11*angle))
      const h=.026+.018*Math.sin(3*angle)*(r/.25)
      const vein=leaf.clone().lerp(rim,i%3===0?.43:.04)
      const v=point(x+dx*d*.86,h,z+dz*d*.86,vein,1)
      point(x+dx*d,h+.009,z+dz*d,leaf,1)
      point(x+dx*d*1.012,h+.018,z+dz*d*1.012,rim,1,.24)
      if(i)faces.push(root,v,v-3,v-3,v,v+1,v+1,v-2,v-3,v-2,v+1,v+2,v+2,v-1,v-2)
    }
  }
  function flower(x,z,s){
    pad(x,z,.195*s)
    for(let ring=0;ring<3;ring++){
      const count=(low?9:13)-ring*3
      for(let i=0;i<count;i++){
        const a=tau*i/count+ring*.91
        blade(x,.03,z,a,(.17-.053*ring)*s,.042*s,
          (.063+.051*ring)*s,-.023*s,ring===2?gold:pink,ring===2?white:white.clone().lerp(pink,.28),1,ring===2?1.45:.65)
      }
    }
  }
  for(let k=0;k<3;k++){
    const a=.76+index*1.4+tau*k/3+random()*.3
    const d=b.r*(.52+.09*random())
    const x=d*Math.sin(a),z=d*Math.cos(a)
    flower(x,z,.81+random()*.45)
    for(let j=0;j<(low?3:6);j++){
      const angle=a+tau*j/6, r=.41+.28*random()
      pad(x+Math.sin(angle)*r,z+Math.cos(angle)*r,.108+.143*random())
    }
  }
  for(let k=0;k<(low?8:14);k++){
    const angle=tau*k/(low?8:14)+.39*random(), d=b.r+.69*random()-.34
    const x=d*Math.sin(angle),z=d*Math.cos(angle)
    if(terrain.path(b.x+x,b.z+z)<1.41) continue
    const size=.25+.51*random()
    for(let j=0;j<(low?8:17);j++){
      const a=random()*tau,px=x+.46*(random()-.5),pz=z+.46*(random()-.5)
      const y=terrain.height(b.x+px,b.z+pz)-b.y-.047
      const h=(.68+.5*random())*size
      blade(px,y,pz,a,h*(.19+.47*random()),.046*h,h,.23*h,dark,
        j%3?leaf:rim,0,0)
      if(j%5===0){
        blade(px,y,pz,a,h*.21,.009,h*1.22,.018,dark,leaf,0,0)
        blade(px+Math.sin(a)*h*.21,y+h*1.22,pz+Math.cos(a)*h*.21,a,.024,.018,.081,.01,pink,gold,0,1.15)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('motion',new T.Float32BufferAttribute(motion,2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius+=1.5
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{waterTilt:u.tilt,waterLevel:u.level,clock:u.clock,wind:u.wind,ripples:u.ripples,night:u.night,streamStart:u.streamStart,rise:u.rise})
    shader.vertexShader=`attribute vec2 motion;
      uniform vec2 waterTilt;
      uniform float waterLevel,night;
      ${waveField}
      varying float petalLight;
      `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec2 p=position.xz+modelMatrix[3].xz;
      if(motion.x>.5){
        vec2 gradient;
        float splash;
        transformed.y+=waterLevel+dot(waterTilt,position.xz)+waveHeight(p,gradient,splash);
      }
      petalLight=motion.y*(.16+night*(.8+.17*cos(clock*1.41+p.y))+rise*(.78+.57*sin(4.*clock+2.*p.y))); `)
    shader.fragmentShader='varying float petalLight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*petalLight;')
  }
  const mesh=new T.Mesh(geometry,material)
  mesh.position.set(b.x,b.y,b.z)
  mesh.receiveShadow=true
  if(!low){
    // Cast the flower's shadow at the same displaced position used by both eyes.
    mesh.castShadow=true
    mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
    mesh.customDepthMaterial.onBeforeCompile=material.onBeforeCompile
  }
  scene.add(mesh)
}
