import * as T from 'three'

// Integrate the glowing gas along the actual eye ray. The volume is sheared
// along the wind and the direction opposite to the measured local gravity.
export function hearth(low){
  let seed=27281
  const field=new T.Data3DTexture(Uint8Array.from({length:32**3*4},
    ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24)),32,32,32)
  field.minFilter=field.magFilter=T.LinearFilter
  field.wrapS=field.wrapT=field.wrapR=T.RepeatWrapping
  field.needsUpdate=true
  const mat=new T.ShaderMaterial({
    uniforms:{t:{value:0},sway:{value:new T.Vector2()},heat:{value:1},air:{value:1},eddies:{value:field}},
    blending:T.AdditiveBlending,depthWrite:false,transparent:true,side:T.FrontSide,
    vertexShader:`
      varying vec3 pos,eye;
      uniform float air;
      uniform vec2 sway;
      void main(){
        pos=position;
        vec3 p=position;
        p.y*=air;
        p.xz+=p.y*sway;
        eye=cameraPosition-modelMatrix[3].xyz;
        eye.xz-=sway*eye.y;
        eye.y/=air;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      precision highp sampler3D;
      varying vec3 pos,eye;
      uniform sampler3D eddies;
      uniform float heat,t;
      const int n=${low?13:24};
      void main(){
        vec3 d=normalize(pos-eye);
        vec3 exitT=(vec3(0.,.5,0.)+sign(d)*vec3(.73,.5,.73)-pos)/(d+vec3(.000001));
        float ds=min(exitT.x,min(exitT.y,exitT.z))/float(n);
        vec3 p=pos+.5*ds*d;
        vec3 flame=vec3(0.);
        for(int i=0;i<n;i++){
          float h=p.y;
          vec3 q=(p-vec3(0.,t*.76,0.))*vec3(.12,.10,.12);
          vec3 curl=texture(eddies,q).rgb-.5;
          vec3 scint=texture(eddies,2.47*q+curl*.035+vec3(.12,t*.036,0.)).rgb-.5;
          vec2 offset=(curl.xz+scint.xz*.45)*(.26+.29*h);
          float core=length(p.xz+offset);
          float envelope=.337*(1.-h)+.264*curl.y+.18*scint.y;
          float temp=smoothstep(-.065,.14,envelope-core)*(1.-smoothstep(.55,1.,h))*smoothstep(.0,.14,h);
          float hot=smoothstep(-.095,.155,envelope-core+.065*curl.z)*smoothstep(.02,.18,h);
          vec3 fuel=mix(vec3(1.85,.118,.006),vec3(3.36,2.81,1.0),hot);
          fuel+=vec3(.58,.32,.085)*(1.-smoothstep(.04,.20,h));
          flame+=ds*temp*fuel*5.13;
          p+=ds*d;
        }
        gl_FragColor=vec4(flame*heat,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.BoxGeometry(1.46,1,1.46).translate(0,.5,0),mat)
  mesh.frustumCulled=false
  return mesh
}
