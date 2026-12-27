// Local tangent plane in metres. One seeded field drives landforms, ecology,
// surface pigments and the collision mesh. A change of seed preserves the
// survey sites and the short hike around the ponds.
import * as T from 'three';
import { createPeaks } from './peaks.js';
import { plantValley } from './flora.js';
import { createRoute } from './route.js';
import { park } from './park.js';
import { geyserField } from './geysers.js';

const clamp = x => Math.min(1, Math.max(0, x));
const mix = (a, b, f) => a + (b - a) * f;
const fade = t => t * t * (3 - 2 * t);
const smooth = (a, b, x) => fade(clamp((x - a) / (b - a)));
const distance = (x, z, a, b) => Math.sqrt((x-a)**2 + (z-b)**2);

function rng(seed) {
  let s = seed | 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
}

function field(seed) {
  const random = rng(seed), values = Float32Array.from({length:65536}, random);
  return (x,z,mask=255) => {
    const i = Math.floor(x), j = Math.floor(z);
    const a = fade(x-i), b = fade(z-j);
    const r = (j & mask) << 8, t = ((j+1) & mask) << 8, u = i & mask, v = (i+1) & mask;
    return mix(mix(values[r+u],values[r+v],a), mix(values[t+u],values[t+v],a), b);
  };
}

function basin(seed) {
  const noise = field(seed);
  const pools = [
    {x:-3, z:-4, r:4.8, y:1.1}, {x:-48, z:-46, r:5.7, y:3.05},
    {x:64, z:32, r:4.2, y:2.32}, {x:17, z:84, r:3.75, y:1.15},
  ];
  const sites = [[13,-20,10,2.5],[-68,-57,7,5.5],[54,39,3,3.85],[27,87,3,2.4],
    [park.x,park.z,park.r,park.y],[geyserField.x,geyserField.z,geyserField.r,geyserField.y]];
  // The trail coordinates are station points. Smooth displacement across
  // adjacent segments keeps the paths continuous and breaks up the borders.
  const trail = [];
  function hike(width, points) {
    for(let i=1;i<points.length;i++) {
      const [a,b] = points[i-1], [x,z] = points[i];
      const dx = x-a, dz = z-b;
      trail.push({a,b,dx,dz,s:1/(dx*dx+dz*dz),width});
    }
  }
  hike(1.02,[[0,12],[0,8],[0.45,5],[1,2.5],[3.35,-2],[4.55,-8],[8,-11],[10,-16],[13,-20]]);
  hike(.68,[[4.55,-8],[1,-12],[-8,-14],[-20,-13],[-31,-18],[-39,-21],[-47,-32],[-56,-41],[-59,-49],[-68,-57]]);
  hike(.68,[[0,12],[4,22],[12,31],[22,33],[31,29],[40,29],[47,36],[54,39],[61,40]]);
  hike(.65,[[22,33],[26,45],[19,56],[13,70],[21,76],[23,83],[27,87]]);
  hike(.62,[[13,-20],[24,-31],[36,-31],[40,-41],[42,-52]]);
  hike(.72,[[-8,-14],[-11,-18],[-14,-22]]);
  hike(.72,[[13,-20],[22,-26],[21,-32],[14,-36.6],[9,-36.6]]);
  hike(.62,[[-3,14],[-14,17],[-24,14],[-31,10]]);
  function path(x,z) {
    if(x < -71 || z < -60 || x > 65 || z > 92) return 3;
    x += (noise(x*.25,z*.25)-.5) * .8;
    z += (noise(2+x*.2,5+z*.2)-.5) * .8;
    let d = 9;
    for(let i=0;i<trail.length;i++){
      const {a,b,dx,dz,s,width} = trail[i], rx=x-a, rz=z-b;
      const t = clamp((rx*dx+rz*dz)*s);
      const sq = ((rx-t*dx)**2+(rz-t*dz)**2)/(width*width);
      if(sq < d) d = sq;
    }
    return Math.sqrt(d);
  }
  // Normalized clearance from water, installations, path and spawn.
  function clearance(x,z) {
    let d = Math.min(distance(x,z,2.6,1)-1.24, distance(x,z,0,8)-1.25);
    for(const [a,b,r] of sites) d = Math.min(d, distance(x,z,a,b)-r);
    for(const p of pools) d = Math.min(d, distance(x,z,p.x,p.z)-p.r);
    return Math.min(d,(route.near(x,z)?.d ?? 99)-3.1);
  }
  function relief(x,z) {
    const d = Math.sqrt(x*x+z*z), ax = Math.abs(x);
    const broad = noise(x*.0161+9,z*.0161+8);
    const detail = noise(x*.134,z*.134);
    const crags = noise(x*.046+132,z*.046);
    let y = 2 + 10*broad*broad + (crags-.5)*4 + (detail-.5)*1.1;
    // Layered, faulted ridges. A low pass to the north leaves a view
    // through several ranges to the horizon, even from the pond.
    if(d > 54) {
      const pass = z < 0 ? smooth(.12,.99,ax/d) : 1;
      const h = smooth(54,171,d) * (.35+.4*pass);
      const ridge = Math.abs(noise(x*.017+crags*.22,z*.015-14)-.5);
      const jag = Math.abs(noise(x*.047+4,z*.043)-.5);
      const wall = Math.max(0, 1 - ridge*2.4 - jag*.67);
      const spine = .56+.35*Math.cos(d*.048 + broad*5.6);
      y += h * (4+(.14+spine*spine)*38*wall**1.6 + broad*8 + (detail-.5)*3);
      y += (26+wall*27)*smooth(328,464,d);
    }
    if(d < 115){
      const local = 2.08 + .27*(crags-.5) + .09*(detail-.5);
      y = mix(local,y,smooth(12,38,d));
      for(const [a,b,r,h] of sites) {
        const dist = distance(x,z,a,b);
        y = mix(h,y,smooth(r,r+10,dist));
      }
      for(const p of pools) {
        const dist = distance(x,z,p.x,p.z);
        if(dist > p.r+8) continue;
        // Parabolic pool with a raised lip and an irregular apron.
        const edge = dist-p.r;
        const floor = 1.63*((dist/p.r)**2-1);
        const bank = (.29*p.r+(p===pools[0] ? .325 : .46)) * Math.sin(Math.min(1,edge/1.9)*1.571);
        const bowl = p.y + (edge < 0 ? floor : bank) + .08*(detail-.35);
        y = mix(bowl,y,smooth(1.55,5.9,edge));
      }
    }
    // The pitch of the shore would otherwise lift one side of the hearth.
    y = mix(2.76,y,smooth(1.22,2.1,distance(x,z,2.6,1)));
    // A low rise at the trailhead affords a clear view of the moving shore.
    y += 1.18*smooth(3.6,9.75,z)*smooth(21,11,z)*smooth(10,2,ax);
    return y;
  }
  const route = createRoute(relief);
  const elevation = (x,z) => route.shape(x,z,relief(x,z));
  return {pools,path,clearance,elevation,noise,route};
}

// Tileable micro-relief in linear space, shared by the ground and basalt.
// The red/green channels encode a height gradient. Blue is the albedo field.
function stoneGrain(seed) {
  const noise = field(seed ^ 1347);
  const side = 256, bytes = new Uint8Array(side*side*4);
  const a = new Float32Array(side*side);
  const at = (x,z) => a[(x&255)+(z&255)*256];
  for(let z=0;z<side;z++) for(let x=0;x<side;x++){
    const n = noise(x/8,z/8,31)*.31 + noise(x/4,z/4,63)*.26 +
        noise(x/2,z/2,127)*.19 + noise(x,z)*.24;
    // Small rounded stones and mineral inclusions, seamless over one tile.
    const cell=noise(x/4,z/4,63)+.24*noise(x/2,z/2,127);
    const chip=smooth(.745,.86,cell)*(.13+.11*noise(x/16,z/16,15));
    a[x+256*z] = n*.8+.25*Math.abs(noise(x/16,z/16,15)-.5)+chip+.076;
  }
  for(let z=0;z<side;z++) for(let x=0;x<side;x++){
    const i = 4*(x+side*z);
    bytes[i] = 255*clamp(.5+1.28*(at(x-1,z)-at(x+1,z)));
    bytes[i+1] = 255*clamp(.5+1.28*(at(x,z-1)-at(x,z+1)));
    bytes[i+2] = 255*clamp(.5+1.84*(at(x,z)-.56));
    bytes[i+3] = 255*(noise(x/32,z/32,7)*.6+noise(x/16,z/16,15)*.26+noise(x/8,z/8,31)*.14);
  }
  const t = new T.DataTexture(bytes,side,side);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = t.needsUpdate = true;
  return t;
}

// A single contact-shadow atlas for ground beneath roots, stones and rosettes.
// It modulates ambient light even when the primary light is below the horizon.
function soilOcclusion(low) {
  const side=low?512:1024, pixels=side/160;
  const bytes=new Uint8Array(side*side);
  const texture=new T.DataTexture(bytes,side,side,T.RedFormat);
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=texture.needsUpdate=true;
  function paint(x,z,r,strength) {
    const cx=x*pixels+side/2, cz=z*pixels+side/2;
    const radius=Math.max(.94,r*pixels);
    for(let y=Math.max(1,Math.floor(cz-radius));y<=cz+radius&&y<side-1;y++){
      for(let i=Math.max(1,Math.floor(cx-radius));i<=cx+radius&&i<side-1;i++){
        const u=((i+.5-cx)**2+(y+.5-cz)**2)/(radius*radius);
        if(u<1)bytes[i+y*side]=Math.max(bytes[i+y*side],255*strength*(1-u)**2);
      }
    }
  }
  return {texture,paint};
}

function rockMaterial(grain,wet,contact) {
  const mat = new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile = shader => {
    shader.uniforms.grain = {value:grain};
    shader.uniforms.soilShade = {value:contact};
    shader.uniforms.wet = wet;
    shader.vertexShader = 'varying vec3 terrainCoord;\n' + shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
      vec4 site = vec4(transformed,1.);
      #ifdef USE_INSTANCING
        site = instanceMatrix * site;
      #endif
      terrainCoord = (modelMatrix * site).xyz;`);
    shader.fragmentShader = 'varying vec3 terrainCoord; uniform sampler2D grain,soilShade; uniform float wet;\n' +
      shader.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
      vec2 uvRelief = terrainCoord.xz + terrainCoord.y * vec2(.33,-.73);
      vec4 silica = texture2D(grain,uvRelief*.615)-.5;
      vec4 grit = texture2D(grain,uvRelief*.215 + .0017*silica.aa)-.5;
      vec4 lichen = texture2D(grain,uvRelief*.042)-.5;
      vec3 field = texture2D(grain,uvRelief*.0067).rgb - .5;
      float seams = abs(lichen.a+.34*grit.a+.07*silica.r);
      float mineral = smoothstep(.29,.43,silica.b+.27*grit.a);
      float moss = smoothstep(.09,.36,grit.a+.44*lichen.b+.09*silica.b);
      diffuseColor.rgb *= clamp(1. + silica.b*.69 + grit.b*.64 + lichen.b*.51 + field.b*.54,.31,1.74);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.63,.95,.68),moss);
      diffuseColor.rgb += vec3(.126,.086,.051)*mineral;
      #ifdef USE_INSTANCING
        float fault = dot(terrainCoord,vec3(-2.7,13.48,1.36))+lichen.a*3.+grit.a;
        float vein = 1.-smoothstep(.038,.23,abs(sin(fault*.45))+.33*seams);
        diffuseColor.rgb *= .95+.17*sin(fault)+.097*sin(fault*2.);
        diffuseColor.rgb += vec3(.076,.069,.045)*vein;
      #else
        diffuseColor.rgb *= .84+.16*smoothstep(.003,.031,seams);
        diffuseColor.rgb *= 1.-texture2D(soilShade,terrainCoord.xz/160.+.5).r;
      #endif
      diffuseColor.rgb *= 1.-.24*wet;`).replace('#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      vec2 perturb = silica.rg*.67 + grit.rg*.73 + lichen.rg*.41;
      normal = normalize(normal + mat3(viewMatrix)*vec3(perturb.x,-.39*perturb.y,perturb.y));`)
      .replace('#include <opaque_fragment>',`
      #if NUM_DIR_LIGHTS > 0
        vec3 eye=normalize(vViewPosition);
        vec3 reflection=reflect(-directionalLights[0].direction,normal);
        float sparkle=pow(max(0.,dot(reflection,eye)),32.)*(.074*mineral+.19*wet);
        outgoingLight+=sparkle*directionalLights[0].color;
      #endif
      #ifdef USE_FOG
        float radius=length(vViewPosition);
        float hazeDepth=radius*fogDensity;
        float altitude=smoothstep(28.,75.,terrainCoord.y+12.*field.b);
        float air=1.-exp(-hazeDepth*hazeDepth*(.89-.52*altitude));
        float veil=smoothstep(50.,260.,radius)*(1.-altitude);
        float cloud=smoothstep(.0045,.012,fogDensity);
        vec3 scatter=mix(vec3(.28,.56,.66),vec3(1.),.37*veil+cloud*(1.-.37*veil));
        outgoingLight=mix(outgoingLight,fogColor*scatter,air);
      #endif
      #include <opaque_fragment>`).replace('#include <fog_fragment>','');
  };
  return mat;
}

function ground(scene,land,mat,low) {
  const {path,noise,pools,elevation,route} = land;
  const tiles = new Map(), groups = new Map();
  const key = (i,j) => i*100+j;
  const lookup = (i,j) => tiles.get(key(i,j));
  for(let j=-16;j<=16;j++) for(let i=-16;i<=16;i++) {
    const x = 32*i, z = 32*j, d = Math.sqrt(x*x+z*z);
    if(d > 564) continue;
    let n = d<71 ? 32 : d<129 ? 16 : d<350 ? 8 : 4;
    if(pools.some(p => Math.abs(x-p.x)<p.r+20 && Math.abs(z-p.z)<p.r+20)) n = 64;
    // The railway bed needs cells narrower than its shoulders.
    if(n<32 && route.xs.some((a,k) => Math.abs(a-x)<22 && Math.abs(route.zs[k]-z)<22)) n = 32;
    if(!i && !j) n = 128;
    if(low) n = Math.max(4,n/2);
    tiles.set(key(i,j),{i,j,x:x-16,z:z-16,n,ys:new Float32Array((n+1)**2)});
  }
  const grass = new T.Color(0x39715b), straw = new T.Color(0xbda76c), high = new T.Color(0x305753);
  const dark = new T.Color(0x323343), light = new T.Color(0x866d68), snow = new T.Color(0x99b9b9);
  const sand = new T.Color(0xb6855c), mud = new T.Color(0x3d3938), gravel = new T.Color(0x8d7f78);
  const c = new T.Color(), stone = new T.Color();

  // Snap fine edges to linear interpolation of the adjacent coarse mesh.
  for(const {i,j,x,z,n,ys} of tiles.values()){
    const step = 32/n, row=n+1;
    const l = lookup(i-1,j)?.n ?? n, r = lookup(i+1,j)?.n ?? n;
    const t = lookup(i,j-1)?.n ?? n, b = lookup(i,j+1)?.n ?? n;
    for(let u=0;u<=n;u++) for(let v=0;v<=n;v++) ys[u+row*v]=elevation(x+u*step,z+v*step);
    function straight(other,base,stride) {
      if(other>=n) return;
      const m = n/other;
      for(let k=1;k<n;k++) {
        const u=k%m, s=base+(k-u)*stride;
        ys[base+k*stride]=mix(ys[s],ys[s+m*stride],u/m);
      }
    }
    straight(l,0,row); straight(r,n,row); straight(t,0,1); straight(b,row*n,1);
    const id = key(Math.floor(i/6),Math.floor(j/6));
    if(!groups.has(id)) groups.set(id,{pos:[],col:[],indices:[]});
    const {pos,col,indices} = groups.get(id);
    const base = pos.length/3;
    for(let v=0;v<=n;v++) for(let u=0;u<=n;u++){
      const p = u+v*row, a = x+u*step, h=ys[p], f=z+v*step;
      pos.push(a,h,f);
      const dx = (ys[p+(u<n?1:0)]-ys[p-(u?1:0)])/((u&&u<n?2:1)*step);
      const dz = (ys[p+(v<n?row:0)]-ys[p-(v?row:0)])/((v&&v<n?2:1)*step);
      const slope = Math.sqrt(dx*dx+dz*dz);
      const biome = noise(a*.061+3,f*.061);
      const grit = noise(a*1.33,f*1.33);
      c.copy(grass).lerp(straw,smooth(.28,.86,biome+grit*.17));
      c.lerp(high,smooth(6,31,h+biome*11));
      stone.copy(dark).lerp(light,noise(a*.086+h*.077,f*.082));
      c.lerp(stone,Math.max(smooth(.4,1.14,slope+.2*grit),smooth(23,55,h)));
      c.lerp(snow,smooth(61,88,h+biome*9)*smooth(1.48,.39,slope));
      if(Math.abs(a)<86 && Math.abs(f)<112) {
        const trail = path(a,f) + .68*(grit-.5);
        c.lerp(sand,smooth(1.44,.61,trail));
        const track = route.near(a,f);
        if(track && track.bridge<.6) c.lerp(gravel,smooth(3.9,2.5,track.d+grit));
        for(const pool of pools){
          const d = distance(a,f,pool.x,pool.z)-pool.r;
          c.lerp(sand,smooth(2.04,.29,d+grit*.77));
          c.lerp(mud,smooth(.29,-.14,d+.17*(grit-.5)));
        }
      }
      c.multiplyScalar(.83 + grit*.26);
      col.push(c.r,c.g,c.b);
      if(u<n && v<n) {
        const q = base+p;
        indices.push(q,q+row,q+1,q+1,q+row,q+row+1);
      }
    }
  }
  for(const group of groups.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(group.pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(group.col,3));
    geo.setIndex(group.indices);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo,mat);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  // Evaluate the actual triangle underfoot instead of sampling an independent
  // continuous noise field. This also keeps the pond depth map in registration.
  land.height = (a,b) => {
    const tile = lookup(Math.floor((a+16)/32),Math.floor((b+16)/32));
    if(!tile) return elevation(a,b);
    const {x,z,n,ys} = tile;
    const u = (a-x)*n/32, v = (b-z)*n/32;
    const i = u|0, j = v|0, p = i+j*(n+1), q = u-i, r = v-j;
    if(q+r<=1) return (1-q-r)*ys[p]+q*ys[p+1]+r*ys[p+n+1];
    return (q+r-1)*ys[p+n+2]+(1-q)*ys[p+n+1]+(1-r)*ys[p+1];
  };
}

export function createTerrain(scene,seed,low=false) {
  const land = basin(seed);
  const wet = {value:0};
  const grain = stoneGrain(seed);
  const contact = soilOcclusion(low);
  land.shade=contact.paint;
  const mat = rockMaterial(grain,wet,contact.texture);
  ground(scene,land,mat,low);
  const colliders = [];
  const updateFlora = plantValley(scene,land,rng(seed^0x7f3a),colliders,mat,low);
  const updatePeaks=createPeaks(scene,land,colliders,grain,low);
  return {
    pools:land.pools, height:land.height, path:land.path, clearance:land.clearance, route:land.route, colliders,
    update(state) {
      wet.value=state.rain;
      updateFlora(state);
      updatePeaks(state);
    },
    dispose() { grain.dispose(); contact.texture.dispose(); }
  };
}
