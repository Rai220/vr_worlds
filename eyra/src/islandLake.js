import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'

// The sheltered tarn has a fixed spillway. Its outer edge ends at the first
// strip of the waterfall (z=19 locally, 4 m across). The bed clips the water.
export function tarn(root,shared,low){
  const geometry=new T.PlaneGeometry(25,29)
  geometry.translate(-2,-4.5,0)
  const lake=new Reflector(geometry,{
    textureWidth:low?288:512,textureHeight:low?192:352,multisample:0,clipBias:.00025,
    shader:{
      uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null},
        mirror:{value:0},current:{value:0},sun:{value:new T.Vector3()},giant:{value:new T.Vector3()},
        tint:{value:new T.Color()},air:{value:new T.Color()},density:{value:0}},
      vertexShader:`
        varying vec3 p,world;
        varying vec4 reflected;
        uniform mat4 textureMatrix;
        void main(){
          p=vec3(position.x,0.,-position.y);
          reflected=textureMatrix*vec4(position,1.);
          world=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        uniform vec3 sun,giant,tint,air;
        uniform float density,clock,surge,day,mirror,current;
        varying vec3 p,world;
        varying vec4 reflected;
        uniform sampler2D tDiffuse,grain;
        void main(){
          float shore=length((p.xz+vec2(2.,0.))*vec2(.87,1.))-7.1+
            .35*sin(1.15*p.x+.3*p.z)+.19*sin(p.y+1.9*p.z);
          float arm=abs(p.x+.38*sin(p.z*.59)*(1.-smoothstep(9.,16.,p.z)))-2.21-.48*(1.-smoothstep(4.,10.,p.z));
          float edge=min(shore,max(2.-p.z,arm));
          if(edge>.35||p.z>18.5&&abs(p.x)>2.)discard;
          float stream=smoothstep(2.,14.,p.z);
          vec2 flow=p.xz*vec2(.14,.141-.12*stream)-vec2(.013*clock,.042*clock+stream*.079*current);
          vec4 a=texture2D(grain,flow);
          vec4 b=texture2D(grain,p.xz*.33+vec2(clock*.034,-clock*.058));
          vec2 slope=(a.rg-.5)*.14+(b.rg-.5)*.077;
          vec3 n=normalize(vec3(slope.x,1.,slope.y));
          vec3 eye=normalize(cameraPosition-world);
          vec3 ray=reflect(-eye,n);
          float fresnel=pow(max(0.,1.-dot(n,eye)),4.);
          float wisp=pow(max(0.,dot(giant,ray)),17.);
          vec3 sky=air*vec3(.28,.61,.72)*(.96-.36*ray.y)+wisp*vec3(.44,.224,.06);
          if(mirror>.5){
            vec2 uv=reflected.xy/reflected.w+slope*.16;
            sky=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
          }
          float shallows=smoothstep(-2.9,.13,edge+.37*(a.a-.5));
          vec3 lagoon=mix(vec3(.009,.164,.183),vec3(.06,.57,.45),shallows)*(.1+day*.9);
          float cell=smoothstep(.0,.18,abs(a.a-b.a));
          lagoon+=(1.-cell)*vec3(.038,.092,.059)*(.26+day*.7)*(.27+shallows);
          float glitter=max(0.,dot(ray,sun));
          vec3 col=mix(lagoon,sky,.26+.71*fresnel);
          col+=tint*(pow(glitter,760.)*6.1+pow(glitter,62.)*.46);
          float froth=smoothstep(-.32,.21,edge+.34*(b.b-.5));
          froth+=smoothstep(14.,19.,p.z)*smoothstep(.37,.77,a.a);
          col+=vec3(.07,.73,.82)*(.14+.47*surge+.18*(1.-day))*(1.-cell)*(.137+froth);
          col=mix(col,vec3(.74,.94,.92)*(.1+.91*day),clamp(froth*b.a,0.,1.));
          vec3 d=cameraPosition-world;
          col=mix(air,col,exp(-density*density*dot(d,d)));
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }
  })
  const u=lake.material.uniforms
  Object.assign(u,shared)
  lake.name='Озеро над облаками'
  lake.rotation.x=-Math.PI/2
  lake.position.y=.10
  root.add(lake)
  const reflect=lake.onBeforeRender,mirrorEye=new T.PerspectiveCamera()
  let skip=0
  if(low)lake.getRenderTarget().texture.type=T.UnsignedByteType
  lake.onBeforeRender=function(renderer,scene,camera){
    u.mirror.value=0
    if(camera.position.distanceTo(root.position)>34||camera.position.y<=root.position.y+.13){
      skip=0
      return
    }
    if(!low&&!renderer.extensions.has('EXT_color_buffer_float'))return
    // Only reuse the inexpensive target between desktop frames. WebXR eyes
    // have distinct asymmetric projections and may use a scaled viewport.
    if(camera.viewport){
      mirrorEye.copy(camera)
      mirrorEye.projectionMatrix.elements[8]*=-1
      reflect.call(this,renderer,scene,mirrorEye)
      skip=0
    }else if(!skip){
      reflect.call(this,renderer,scene,camera)
      skip=low?2:0
    }else skip--
    u.mirror.value=1
  }
  return (s,dt)=>{
    u.current.value+=dt*(1.-2.19*shared.surge.value)
    if(s.sun)u.sun.value.copy(s.sun)
    if(s.planet)u.giant.value.copy(s.planet)
    if(s.starTint)u.tint.value.copy(s.starTint).multiplyScalar(s.direct*s.sunlight)
    if(s.fogColor)u.air.value.copy(s.fogColor)
    u.density.value=root.parent.fog?.density??0
  }
}
