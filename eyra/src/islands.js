import * as T from 'three'
import {C,polar,table,sculpt} from './islandRock.js'
import {tarn} from './islandLake.js'
import {garden,leafMaterial} from './islandGarden.js'

// x, z, height above the main shelf, crown radius, keel depth (all metres).
const islands=[
  [-61,-124,0,21,18], [-132,-121,23,14,17], [-155,-240,48,28,31],
  [-71,-257,25,11,11],[-94,-105,-5,3,4],[-118,-166,5,5,6],
  [-176,-161,29,8,10],[-218,-215,19,6,7]
]
function stream(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
}
function strata(){
  const n=128,rnd=stream(76531),bytes=new Uint8ClampedArray(n*n*4)
  const source=Float32Array.from({length:n*n},rnd)
  const sample=(x,z,size)=>source[(x&(size-1))+n*(z&(size-1))]
  const field=new Float32Array(source.length)
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    let f=0
    for(let w=1;w<=16;w*=2){
      const i=x/w|0,j=z/w|0,u=x/w-i,v=z/w-j
      const get=(a,b)=>sample(a,b,n/w)
      f+=((1-v)*((1-u)*get(i,j)+u*get(i+1,j))+v*((1-u)*get(i,j+1)+u*get(i+1,j+1)))*.2
    }
    field[x+n*z]=f
  }
  const at=(x,z)=>field[(x&127)+n*(z&127)]
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    const idx=4*(x+n*z)
    bytes[idx]=128+435*(at(x-1,z)-at(x+1,z))
    bytes[idx+1]=128+435*(at(x,z-1)-at(x,z+1))
    bytes[idx+2]=255*source[idx/4]
    bytes[idx+3]=128+(at(x,z)-.5)*497
  }
  const tex=new T.DataTexture(new Uint8Array(bytes.buffer),n,n)
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=tex.needsUpdate=true
  return tex
}

function stoneMaterial(shared){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=program=>{
    Object.assign(program.uniforms,shared)
    program.vertexShader='attribute float rock; varying vec4 strataCoord;\n'+program.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nstrataCoord=vec4(position,rock);')
    program.fragmentShader=`
      varying vec4 strataCoord;
      uniform float clock,surge,day;
      uniform sampler2D grain;
      `+program.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 point=strataCoord.xyz;
        float pigment=strataCoord.w;
        vec2 uv=point.xz+point.y*vec2(.38,-.57);
        vec4 chip=texture2D(grain,uv*.32)-.5;
        vec4 bulk=texture2D(grain,uv*.057)-.5;
        float band=point.y+.11*point.z-.083*point.x+.42*bulk.a+.14*chip.a;
        vec3 face=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        float layer=sin(band*7.2)+.44*cos(band*19.);
        float grit=1.+.64*chip.a+.44*bulk.a+.34*chip.b;
        if(pigment<0.){
          float phase=sin(clock*1.9+point.y*1.3+point.x*.72);
          vec3 eye=normalize(vViewPosition);
          float rim=pow(max(0.,1.-abs(dot(face,eye))),3.);
          float flux=(.56+.38*phase+.9*surge+.56*(1.-day))*(-pigment);
          float cut=fract(dot(point,vec3(2.1,.53,-1.22))+.17*bulk.a+.18*dot(face,eye));
          float glint=pow(.5+.5*sin(15.*cut+point.y*5.+phase),9.);
          float vein=smoothstep(.93,1.,cut)*.29+glint*.37;
          float facet=.5+.5*dot(face,normalize(vec3(-.8,.65,-.91)));
          normal=face;
          diffuseColor.rgb*=.44+.81*facet;
          totalEmissiveRadiance+=diffuseColor.rgb*(flux+.82*rim)+
            vec3(.54,1.,.9)*vein*flux*.51;
        }else{
          float rockiness=1.-smoothstep(.1,1.,pigment);
          normal=normalize(mix(normal,face,.52*rockiness)+
            mat3(viewMatrix)*vec3(chip.r,bulk.g*.69,chip.g)*.47);
          diffuseColor.rgb*=clamp(grit+.115*rockiness*layer,.28,1.69);
          float seam=1.-smoothstep(.013,.127,abs(sin(2.1*band))+.27*abs(chip.a));
          float cleavage=smoothstep(.11,.33,bulk.a+chip.a*.32)*rockiness;
          diffuseColor.rgb+=vec3(.19,.092,.027)*seam*rockiness;
          totalEmissiveRadiance+=vec3(.048,.41,.42)*cleavage*seam*(.14+surge*2.52);
          float cool=smoothstep(.5,6.,-point.y);
          totalEmissiveRadiance+=cool*vec3(.01,.043,.052)*(.25+.63*surge+.65*day)*grit;
          if(pigment>1.1){
            // An engraved dial flush with the landing. The narrow outer seam
            // traces the real edge of the walkable disc without a floating HUD.
            vec2 xy=point.xz-vec2(11.,7.);
            float r=length(xy), angle=atan(xy.y,xy.x+.0001);
            float stone=1.-smoothstep(4.72,5.06,r+.19*chip.a);
            float width=clamp(fwidth(r),.003,.075);
            float circle=min(abs(r-4.67),min(abs(r-4.16),abs(r-.93)));
            float radial=abs(sin(angle*12.))*r;
            float slabs=1.-smoothstep(.0,.09+width,radial);
            float etch=1.-smoothstep(.01,.025+width,circle);
            float orbit=abs(r-(2.57+.93*cos(3.*angle)));
            etch=max(etch,1.-smoothstep(.0,.014+width,orbit));
            float marks=smoothstep(.78,.97,cos(angle*72.));
            etch=max(etch,marks*(1.-smoothstep(.035,.065+width,abs(r-4.42))));
            vec3 slate=mix(vec3(.047,.086,.115),vec3(.175,.255,.243),.53+.5*bulk.a);
            slate*=grit*(1.-.69*slabs*smoothstep(.97,1.,r));
            diffuseColor.rgb=mix(diffuseColor.rgb,mix(slate,vec3(.73,.43,.14),etch),stone);
            float pulse=pow(.5+.5*cos(3.*angle+clock*.75),4.);
            totalEmissiveRadiance+=vec3(.095,.72,.68)*stone*etch*(.12+.47*(1.-day)+surge*pulse);
          }
        }`)
  }
  return mat
}

// Shards are independent of the island mesh. Each has a slow spin and its own
// tidal phase. Their matrices are advanced once per simulation frame.
function debris(root,spec){
  const {main,low,radius,depth,random}=spec
  const count=main?(low?14:31):low?5:11
  const geo=new T.DodecahedronGeometry(1)
  const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),count)
  const tmp=new T.Object3D()
  const shards=[]
  for(let i=0;i<count;i++){
    const a=2.39996*i+.28*random()
    const size=(.09+random()**3*.88)*radius/21
    const p=polar(a,radius*(1.01+.135*random()),-(.13+random()*.74)*depth)
    if(main&&p.z>0&&Math.abs(p.x)<5)p.x+=p.x<0?-6:6
    const speed=.17+.33*random()
    shards.push({p,speed,size})
    mesh.setColorAt(i,C([0x584354,0x675051,0x3c4351,0x916350][i%4]))
  }
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(mesh)
  return (time,surge)=>{
    for(let i=0;i<count;i++){
      const {p,speed,size}=shards[i], a=speed*time+i*8.2
      tmp.position.copy(p)
      tmp.position.y+=Math.sin(a)*.92+surge*(1.13+Math.cos(a*.65))
      tmp.rotation.set(a*.53,a*.2,-a*.33)
      tmp.scale.set(size,size*1.65,size*.71)
      tmp.updateMatrix()
      mesh.setMatrixAt(i,tmp.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

export function createIslands(scene,terrain,low){
  const shared={grain:{value:strata()},day:{value:1},clock:{value:0},surge:{value:0}}
  const rock=stoneMaterial(shared),leaf=leafMaterial(shared)
  let lake
  const groups=islands.map(([x,z,lift,radius,depth],i)=>{
    const root=new T.Group()
    root.name=i?'Висячий сад '+i:'Висячее озеро'
    root.position.set(x,44+lift,z)
    scene.add(root)
    const spec={main:i===0,large:radius>=11,arch:i===0||i===2,low,radius,depth,
      random:stream(34511+i*987),...table(radius,i===0)}
    sculpt(spec,root,rock)
    const foliage=garden(spec,root,leaf)
    if(!i){lake=tarn(root,shared,low);pollen(root,shared,low)}
    const move=spec.large?debris(root,spec):null
    return {root,lift,move,foliage}
  })
  return (s,dt=0)=>{
    const {time,surge=0,islandY=44}=s
    shared.clock.value=time
    shared.day.value=s.day??1
    shared.surge.value=surge
    lake(s,dt)
    for(let i=0;i<groups.length;i++){
      const {root,lift,move,foliage}=groups[i]
      root.position.y=islandY+lift+(i?Math.sin(time*.34+i*7)*.94:0)
      move?.(time,surge)
      foliage(s.camera?.position)
    }
  }
}

// Floating seeds are carried through the gate in the updraught. Beneath
// the garden, the tips of the levitating crystals shed much colder sparks.
function pollen(root,shared,low){
  const random=stream(643),samples=[],meta=[]
  const count=low?111:259
  for(let i=0;i<count;i++){
    const below=i%2
    const a=random()*Math.PI*2
    const p=below?polar(a,9+random()*11,-17-random()*6):
      polar(a,Math.sqrt(random())*9,.27).add(new T.Vector3(-4,0,-3))
    samples.push(p.x,p.y,p.z)
    meta.push(random(),.55+random()*.54,below)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(samples,3))
  geometry.setAttribute('particle',new T.Float32BufferAttribute(meta,3))
  const plane={value:500}
  const mat=new T.ShaderMaterial({
    uniforms:{...shared,plane},transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,vertexShader:`
      attribute vec3 particle;
      uniform float day,surge,clock,plane;
      varying vec3 light;
      void main(){
        float speed=particle.y;
        float id=particle.x;
        float cold=particle.z;
        float a=fract(clock*.068*speed+id);
        float t=clock*speed*.74+41.*id;
        vec3 p=position;
        p.xz+=vec2(cos(t)+.29*cos(t*3.4),sin(t*.83)+.26*cos(t*2.3));
        p.y+=a*(3.36+cold*6.+surge*2.24);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        float fade=(1.-smoothstep(33.,89.,-view.z))*smoothstep(.37,1.83,-view.z);
        float energy=pow(sin(a*3.14159),2.)*(.64+.36*sin(t*2.73))*fade;
        vec3 warm=vec3(2.,1.07,.32),cyan=vec3(.26,1.17,1.62);
        light=mix(warm,cyan,cold)*energy*(.51+surge+.44*day);
        gl_PointSize=clamp(plane*projectionMatrix[1][1]*.24*speed/max(.01,-view.z),2.,42.);
      }`,
    fragmentShader:`
      varying vec3 light;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float r=dot(q,q);
        gl_FragColor=vec4(light*(.19*exp(-4.*r)+2.3*exp(-37.*r)),1.);
        #include <colorspace_fragment>
      }`
  })
  const fireflies=new T.Points(geometry,mat),size=new T.Vector2()
  fireflies.name='Светящаяся пыльца'
  fireflies.onBeforeRender=r=>{plane.value=(r.getRenderTarget()?.height??r.getDrawingBufferSize(size).y)*.5}
  root.add(fireflies)
}
