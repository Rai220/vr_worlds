import * as T from 'three'

// Local coordinates keep the paint grain and access panel seams locked to
// the wagons when the bogies turn or the suspension banks.
export function hullMaterial(){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.17})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 metalP,metalN;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nmetalP=position;metalN=normal;')
    shader.fragmentShader='varying vec3 metalP,metalN;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 na=abs(metalN);
      vec2 uvHull=na.y>.72?metalP.xz:(na.x>na.z?metalP.zy:metalP.xy);
      vec2 cell=uvHull*vec2(.76,1.46);
      vec2 edge=.5-abs(fract(cell)-.5);
      float aa=max(fwidth(cell.x),fwidth(cell.y))+.0001;
      float seam=1.-smoothstep(.001,.003+aa,min(edge.x,edge.y));
      float rivet=1.-smoothstep(.005,.011+aa,length(edge-vec2(.028,.043)));
      float steel=1.-smoothstep(.07,.4,diffuseColor.r);
      float panel=step(.32,diffuseColor.r);
      float speck=fract(4375.3*sin(dot(floor(uvHull*256.),vec2(41.45,51.2))));
      float closeup=1.-smoothstep(.009,.07,aa);
      float salt=.93+.04*sin(210.*uvHull.y+3.*sin(24.*uvHull.x))+.077*speck;
      diffuseColor.rgb*=mix(1.,salt,closeup);
      diffuseColor.rgb*=1.-panel*closeup*(.26*seam+.33*rivet);
      diffuseColor.rgb*=1.-.11*(1.-smoothstep(.2,.85,metalP.y));
    `)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(.55-steel*.22+closeup*(speck-.5)*.14,.24,.75);`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor=.07+.45*steel;`)
    .replace('#include <opaque_fragment>',`
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=vec3(.63,.82,1.)*(.035+.092*steel)*rim;
      #include <opaque_fragment>`)
  }
  return mat
}

// Reflect an analytic sky and the same Oron that is visible above the roof.
// A second parallax layer slides behind the mullions to reveal the rooms.
export function polarGlass(mat){
  const u={disk:{value:new T.Vector3()},sunRay:{value:new T.Vector3()},dayLum:{value:1},radG:{value:.42}}
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,u)
    shader.fragmentShader='uniform vec3 disk,sunRay;uniform float dayLum,radG;\n'+shader.fragmentShader
    .replace('#include <emissivemap_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      vec3 ground=mix(vec3(.02,.06,.06),vec3(.21,.29,.22),smoothstep(-.56,.02,r.y));
      vec3 sky=mix(vec3(.56,.76,.88),vec3(.035,.24,.47),smoothstep(.0,.61,r.y));
      float horizon=.067+.057*sin(11.*r.x+7.*r.z)+.017*cos(46.*r.x);
      vec3 reflected=mix(ground,sky,smoothstep(horizon-.02,horizon+.016,r.y))*(.043+dayLum);
      float cosine=dot(r,disk);
      float along=cosine-sqrt(max(.0,cosine*cosine+sin(radG)*sin(radG)-1.));
      vec3 cloudN=normalize(along*r-disk);
      float sunlit=max(.0,dot(cloudN,sunRay));
      vec3 bands=mix(vec3(.50,.22,.12),vec3(1.,.8,.56),.5+.5*sin(19.*cloudN.y+3.*cloudN.x));
      reflected=mix(reflected,bands*(.075+sunlit*.98),smoothstep(cos(radG)-.01,cos(radG),cosine)*smoothstep(-.06,.085,r.y));
      reflected+=vec3(2.,1.68,1.02)*pow(max(0.,dot(r,sunRay)),121.)*dayLum;
      float F=pow(1.-max(dot(eye,normal),0.),3.);
      vec2 paneUV=vEmissiveMapUv;
      vec2 parallax=paneUV+vec2(.006,-.12)*eye.xy;
      float rail=1.-smoothstep(.011,.024,abs(paneUV.y-.265));
      float blinds=step(.16,fract(parallax.y*16.));
      float slats=mix(1.,blinds,.21*(1.-smoothstep(.016,.055,fwidth(parallax.y))));
      vec3 interior=texture2D(emissiveMap,parallax).rgb*slats;
      totalEmissiveRadiance=interior*emissive*(1.-rail*.96)*(1.-F*.7)
        +reflected*(.41+.42*F)*vec3(.69,.93,1.);
    `)
  }
  return s=>{
    u.disk.value.copy(s.planet);u.radG.value=s.radius
    u.sunRay.value.copy(s.sun);u.dayLum.value=s.day*(1-.6*s.rain)
  }
}
