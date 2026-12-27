// Native plants built from curved stems, radial leaves and branching crowns.
// Every plant is an instance of one of a few species. A shared motion field
// carries gusts through the valley and bends new growth against local gravity.
import * as T from 'three';
import { sites } from './walker.js';

const V = T.Vector3, C = T.Color, TAU = Math.PI*2, GOLDEN = 2.39996323;
const radial = (a,r,y) => new V(Math.sin(a)*r, y, Math.cos(a)*r);
const d2 = (x,z,a,b) => (x-a)**2+(z-b)**2;
const tmp = new T.Object3D();
function pose(x,y,z,a,w,h,b=w,tilt=0) {
  tmp.position.set(x,y,z);
  tmp.scale.set(w,h,b);
  tmp.rotation.set(0,a,tilt,'YXZ');
  tmp.updateMatrix();
  return tmp.matrix;
}

// Light from the flower colonies is sampled once per tuft rather than
// assigning thousands of individual light sources to the renderer.
const bloomSources = new WeakMap();
export function registerBlooms(height,subjects) {
  const sources = subjects.filter(p => p.id==='bell' || p.id==='lantern');
  bloomSources.set(height,sources);
}

// Local coordinates for folded blades, pleated fans and bells. Both sides
// transmit the moving key light. Fade the ribs once they become subpixel.
export function leafSurface(shader){
  shader.vertexShader='attribute vec2 vein; varying vec2 leaf;\n'+shader.vertexShader
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nleaf=vein;');
  shader.fragmentShader='varying vec2 leaf;\n'+shader.fragmentShader.replace(
    '#include <lights_lambert_fragment>',`
    float u=abs(leaf.x);
    float t=leaf.y;
    float phase=14.*t-2.25*u+u*u+.14*sin(t*24.+u);
    float aa=1.-smoothstep(.14,.57,fwidth(phase));
    float softness=max(fwidth(u),.003);
    if(u<1.1) {
      float rim=smoothstep(.92-softness,.99+softness,u);
      float rib=1.-smoothstep(0.,.042+softness,u);
      float fibres=(1.-smoothstep(.025,.14,abs(fract(phase)-.5)))*aa;
      float sideVein=sin(phase*6.283)*aa;
      float detail=1.+.22*fibres+.058*sideVein+.33*rib+.48*rim;
      vec3 eye=normalize(vViewPosition);
      vec3 N=faceforward(normal,-eye,normal);
      float edge=pow(max(0.,1.-dot(N,eye)),3.);
      diffuseColor.rgb*=detail;
      #if NUM_DIR_LIGHTS > 0
        vec3 beam=directionalLights[0].direction;
        float back=max(0.,dot(-N,beam));
        float forward=pow(max(0.,dot(-eye,beam)),4.);
        float wax=pow(max(0.,dot(reflect(-beam,N),eye)),28.);
        float transmission=(.064+.16*forward)*back+.043*edge;
        vec3 light=directionalLights[0].color;
        totalEmissiveRadiance+=light*(vec3(1.35,1.,.58)*diffuseColor.rgb*transmission+
          vec3(.024,.032,.028)*(wax+.35*edge));
      #endif
      totalEmissiveRadiance+=diffuseColor.rgb*(rim*.19+rib*.06+.05*fibres)*(.12+t);
    }else if(u<5.5){
      // Bark fibres run along the stem from root to fork as it sways.
      float bark=6.283*(leaf.x*4.+.21*sin(12.*t+leaf.x*6.283)+.13*sin(28.*t));
      diffuseColor.rgb*=.89+.14*sin(bark)+.08*sin(2.*bark+7.*t);
    }
    #include <lights_lambert_fragment>`);
}


function vegetation(clock,grass=false) {
  const mat = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  if(grass) mat.defines={GLOWING_GRASS:1};
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms,clock);
    if(!grass)leafSurface(s);
    s.vertexShader = `uniform float gustTime,windSpeed,load,grassRange; uniform vec3 fall; uniform vec2 breeze;
      #ifdef GLOWING_GRASS
        attribute vec2 soilLight;
        varying vec2 glow;
      #endif
      attribute vec2 growth; varying float lightPod;\n` + s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec3 p = (instanceMatrix * vec4(position,1.)).xyz;
      float wave = dot(p.xz,vec2(.77,.34)) - gustTime;
      float sway = sin(wave) + .35*sin(wave*2.1 + p.z);
      vec3 flex = vec3(breeze.x,.0,breeze.y)*.035*(.62+.53*sway);
      flex -= vec3(fall.x,0.,fall.z)*1.82;
      float f = growth.x;
      flex.y -= .19*dot(flex,flex) + load;
      // Invert rotation only. The instance scale also scales the deflection.
      mat3 R = mat3(normalize(instanceMatrix[0].xyz),
                    normalize(instanceMatrix[1].xyz),
                    normalize(instanceMatrix[2].xyz));
      transformed += transpose(R)*flex*f;
      if(growth.y < 0.){
        float dist = length(p.xz - cameraPosition.xz);
        transformed.y = mix(transformed.y,-.36,smoothstep(grassRange-7.,grassRange,dist));
      }
      #ifdef GLOWING_GRASS
        glow = soilLight * clamp(.18+1.62*position.y,0.,1.);
      #endif
      lightPod = max(0.,growth.y);`);
    s.fragmentShader = `
      #ifdef GLOWING_GRASS
        varying vec2 glow;
      #endif
      varying float lightPod; uniform float daylight;
      ` +
      s.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Thin leaves admit light from both sides.
        normal *= faceDirection;
        #ifdef GLOWING_GRASS
          vec3 ambient = vec3(.078,.022,.004)*glow.x + vec3(.002,.043,.096)*glow.y;
          totalEmissiveRadiance += ambient*(.24+diffuseColor.g)*(1.-smoothstep(.07,.7,daylight));
        #endif
        totalEmissiveRadiance += diffuseColor.rgb*(daylight*.083 + lightPod*(1.73-daylight*1.54));`);
  };
  return mat;
}

export class Plant {
  pos=[]; colors=[]; shape=[]; vein=[]; indices=[]; ns=[];
  vertex(p,c,bend=0,glow=0,n=null) {
    this.pos.push(p.x,p.y,p.z);
    this.colors.push(c.r,c.g,c.b);
    this.shape.push(bend,glow);
    this.vein.push(8,0);
    this.ns.push(n);
    return this.ns.length-1;
  }
  pigment(i,u,t) { this.vein[i*2]=u; this.vein[i*2+1]=t; }
  quad(a,b,c,d) { this.indices.push(a,b,c,c,d,a); }
  stem(a,mid,b,ra,rb,color,steps=4,sides=5,flex=0,glow=0) {
    const curve = new T.QuadraticBezierCurve3(a,mid,b);
    const u = new V(1,.3,.05);
    const v = new V();
    for(let i=0;i<=steps;i++) {
      const t = i/steps;
      const p = curve.getPoint(t);
      const tangent = curve.getTangent(t);
      v.crossVectors(tangent,u).normalize();
      u.crossVectors(v,tangent).normalize();
      const r = ra*(1-t)+rb*t;
      const c = new C(color).multiplyScalar(.65+.54*t);
      const start = this.ns.length;
      for(let k=0;k<sides;k++) {
        const angle = TAU*k/sides;
        const w = p.clone().addScaledVector(u,r*Math.cos(angle)).addScaledVector(v,r*Math.sin(angle));
        const idx = this.vertex(w,c,flex*t*t,glow);
        if(ra>.078 && !glow)this.pigment(idx,2+2*k/sides,t);
        const next = start+(k+1)%sides;
        if(i>0) this.quad(idx-sides,next-sides,next,idx);
        if(k>=2 && i===steps && rb>.057) this.indices.push(start,idx-1,idx);
      }
    }
  }
  // A bent lanceolate blade with a raised centre vein.
  leaf(p,a,r,h,sag,w,base,tip,flex,steps=4,fold=.2,glow=0) {
    const side = radial(a+Math.PI/2,1,0);

    for(let i=0;i<=steps;i++){
      const t = i/steps;
      const width = w*(.006+Math.pow(Math.sin(Math.PI*t),.79))*(1.1-.23*t);
      const normal = radial(a,2*sag*t-h,r).normalize();
      const twist = .38*Math.sin(3*a+1.1)*t*t;
      const bank = side.clone().addScaledVector(normal,twist).normalize();
      normal.addScaledVector(side,-twist).normalize();
      const center = p.clone().add(radial(a,r*t,h*t-sag*t*t));
      center.addScaledVector(side,w*.32*t*t*Math.cos(4*a));
      const c = new C(base).lerp(new C(tip),.6*t*t+.4*t);
      const l = this.vertex(center.clone().addScaledVector(bank,-width),c,flex*t*t,glow*t,normal.clone().addScaledVector(bank,-.86*fold).normalize());
      this.vertex(center.clone().addScaledVector(normal,width*fold*.77),c.clone().multiplyScalar(1.31),flex*t*t,glow*t,normal);
      this.vertex(center.clone().addScaledVector(bank,width),c.clone().multiplyScalar(.87),flex*t*t,glow*t,normal.clone().addScaledVector(bank,.86*fold).normalize());
      for(let j=-1;j<=1;j++)this.pigment(l+1+j,j,t);
      if(i>0){
        this.quad(l-3,l-2,l+1,l);
        this.quad(l-2,l-1,l+2,l+1);
      }
    }
  }
  make() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    geo.setAttribute('growth',new T.Float32BufferAttribute(this.shape,2));
    geo.setAttribute('vein',new T.Float32BufferAttribute(this.vein,2));
    geo.setIndex(this.indices);
    geo.computeVertexNormals();
    const n = geo.attributes.normal;
    this.ns.forEach((v,i) => { if(v) n.setXYZ(i,v.x,v.y,v.z); });
    return geo;
  }
}

function crown(random,warm,far,low) {
  const tree = new Plant();
  const bark = warm ? 0x563737 : 0x534140;
  const base = new V(0,-.38,0), elbow = new V(-.56,1.35,.13), fork = new V(.04,2.75,.1);
  tree.stem(base,elbow,fork,.4,.18,bark,far?3:8,far?5:8);
  if(!far) for(let i=0;i<8;i++) {
    const a = i*GOLDEN;
    tree.stem(new V(-.18,.82,.03),radial(a,.51,.07),radial(a,.76+random()*.61,-.18),.19,.05,bark,3);
  }
  const count = far?5:7;
  for(let i=0;i<count;i++) {
    const a = GOLDEN*i, r = i===0 ? .18 : 1.34+random()*.88;
    const high = (i===0?5.8:4.65) + random()*.61 - .21*r;
    const joint = radial(a,r*.65,high-1.04).add(new V(.46,0,.13));
    const start = fork.clone().add(new V(-.03,-random()*.47,0));
    const bend = radial(a,r*.51,2.73).add(new V(.44,0,.13));
    tree.stem(start,bend,joint,.174,.084,bark,far?1:4,far?3:5);
    for(let j=0;j<(far?1:2);j++) {
      const bud = joint.clone().add(radial(a+j*2.04,(.45+random()*.76),1.04-j*.46));
      tree.stem(joint,joint.clone().lerp(bud,.76).add(new V(0,-.37,0)),bud,.112,.029,bark,far?1:3,far?3:4);
      const leafBase = warm?0x721432:0x0b4244;
      const leafTip = warm ? [0xffae48,0xf6441e,0xffd355] : [0x8bd68d,0x84c878,0x35dcbc];
      const blades = far?7:14;
      for(let k=0;k<blades;k++){
        const f = k/blades;
        const r = (far?2.14:1.53)*(.68+.41*random())*(1-.32*f);
        const h = (.48+.39*random()+.91*f);
        tree.leaf(bud,a+k*GOLDEN,r,h,h*(1.26-f*.56),r*(far ? .37 : .225),leafBase,
          leafTip[(i+k)%3],.46*r,far?2:low?4:5,.52);
      }
      if(!far) for(let k=0;k<4;k++) {
        const fruit = bud.clone().add(radial(k*GOLDEN,.32+random()*.36,-random()*.86-.16));
        tree.stem(bud,bud.clone().lerp(fruit,.75).add(new V(.12,0,0)),fruit,.02,.01,bark,2,3);
        const stalk=fruit.clone().add(new V(0,-.066,0));
        tree.stem(fruit,fruit,stalk,.01,.061,0xc35b39,1,low?3:5,0,.35);
        tree.stem(stalk,stalk.clone().add(new V(0,-.077,0)),fruit.clone().add(new V(0,-.21,0)),
          .061,.004,warm?0xffbb40:0xff7655,1,low?3:5,0,.74);
      }
    }
  }
  return tree.make();
}

function rosette(random,warm,far) {
  const plant = new Plant(), base = new V(0,-.08,0);
  const n = far?6:13;
  for(let i=0;i<n;i++){
    const f = i/n;
    const end = warm ? [0xfba253,0xff734d,0xffcd5e] : [0x5be2bd,0x89deb3,0xc3e375];
    plant.leaf(base,GOLDEN*i, .69-.38*f, 1.06+.27*f+.17*random(), .89-.68*f,.114+.03*random(),
      warm?0x6f2739:0x073643,end[i%3],.57,far?2:6,.56,.21);
  }
  return plant.make();
}

function flowers(warm,low) {
  const plant = new Plant();
  const start = new V(0,-.07,0);
  for(let i=0;i<(low?2:3);i++){
    const tip = radial(i*GOLDEN,.11+i*.06,1.0-i*.18);
    const mid = tip.clone().multiplyScalar(.5).add(new V(.14,0,.04));
    plant.stem(start,mid,tip,.014,.008,0x6d893f,3,3,.72);
    const count=low?5:8;
    for(let j=0;j<count;j++){
      const a = j*TAU/count+i, cup=j%2;
      plant.leaf(tip,a,.172-.056*cup,.19+.062*cup,.145-.044*cup,.059,
        warm?0xba213c:0x413285,warm?(cup?0xffdd63:0xff7735):(cup?0xffbbf5:0x80dbff),
        0,low?2:3,.53,.37);
    }
    for(let k=0;k<(low?1:3);k++){
      const end=tip.clone().add(radial(k*GOLDEN,.033,.134+.035*k));
      plant.stem(tip,tip,end,.01,.004,0xff9e43,1,3,0,.42);
      plant.stem(end,end,end.clone().add(new V(0,.042,0)),.021,.004,0xffef99,1,4,0,1.34);
    }
    plant.leaf(start,i*GOLDEN,.21,.97,.56,.052,0x16503b,0xb2df73,.21,3);
  }
  // Adjacent pieces share the same deflection at a given height.
  for(let i=0;i<plant.ns.length;i++) plant.shape[i*2]=.71*Math.max(0,plant.pos[3*i+1])**2;
  return plant.make();
}

function tuft(random,low) {
  const plant = new Plant();
  const up = new V(0,1,0);
  for(let i=0;i<(low?6:10);i++) {
    const a = i*GOLDEN;
    const h = .37+random()*.43, w=.018+random()*.012, r=.13+random()*.19;
    const root = radial(random()*TAU,random()*.31,-.105);
    const side = radial(a+1.57,w,0);
    const normal = radial(a,.24,1).normalize();
    const c = new C().setScalar(.22), brow = new C().setScalar(.77);
    const l = plant.vertex(root.clone().sub(side),c,0,0,up);
    plant.vertex(root.clone().add(side),c,0,0,up);
    if(!low){
      const node = root.clone().add(radial(a,.26*r,.67*h));
      plant.vertex(node.clone().addScaledVector(side,.71),brow,.14*h,0,normal);
      plant.vertex(node.clone().addScaledVector(side,-.71),brow,.14*h,0,normal);
      plant.quad(l,l+1,l+2,l+3);
    }
    const tip = plant.vertex(root.clone().add(radial(a,r,h)),new C(1.49,1.27,1.14),.7*h,0,normal);
    plant.indices.push(tip-2,tip-1,tip);
  }
  // Negative pigment is the grass distance-fade tag in the shared shader.
  for(let i=1;i<plant.shape.length;i+=2) plant.shape[i]=-1;
  return plant.make();
}

function basalt(random,detail) {
  const geo = new T.DodecahedronGeometry(1,detail);
  const p = geo.attributes.position, colors = [];
  const q = random()*4;
  for(let i=0;i<p.count;i++) {
    let x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const k = .89+.138*Math.sin(x*13+q)*Math.cos(z*7-2.5*y);
    const r = .9+.16*Math.sin(y*6.97+q);
    x=x*k + .23*y;
    z=z*k + .12*y;
    y=Math.min(y*r,.73)+.21*x+.08*z;
    p.setXYZ(i,x,y,z);
    const v = Math.min(1.4,.72+y*.72);
    colors.push(v,v*.98,v*.96);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

function placeBatch(scene,geo,material,items,shadow,cell=0) {
  if(!items.length) return;
  if(cell) {
    // Keep denser specimens in separate spatial batches for frustum culling.
    const groups = new Map();
    for(const item of items) {
      const id = 100*Math.round(item[0]/cell)+Math.round(item[2]/cell);
      if(!groups.has(id)) groups.set(id,[]);
      groups.get(id).push(item);
    }
    for(const group of groups.values()) placeBatch(scene,geo,material,group,shadow);
    return;
  }
  const mesh = new T.InstancedMesh(geo,material,items.length);
  for(let i=0;i<items.length;i++) {
    const [x,y,z,w,h,b,a,tilt,c] = items[i];
    mesh.setMatrixAt(i,pose(x,y,z,a,w,h,b,tilt));
    if(c) mesh.setColorAt(i,c);
  }
  mesh.castShadow=shadow;
  mesh.receiveShadow=true;
  scene.add(mesh);
}

// A connected arch remains embedded on both banks of the track, even when
// the terrain seed places the two feet at different heights.
function arch(scene,land,material,colliders) {
  const {height,noise} = land;
  const positions = [], colors = [], indices = [];
  const n = 24, m = 12;
  const left=height(-31,-22)-.97, right=height(-31,-14)-.97;
  const crown=Math.max(height(-31,-18)+6.25,left+5,right+5);
  for(let i=0;i<=n;i++) {
    const a = i/n*Math.PI;
    const x = -31+.35*Math.sin(a*3);
    const z = -18-4.2*Math.cos(a);
    const y = (a<Math.PI/2 ? left-crown : right-crown)*(1-Math.sin(a)) + crown;
    for(let j=0;j<m;j++) {
      const b=j/m*TAU;
      const k = noise(i*.54,j*.62);
      const r = 1.3+.69*k+.18*Math.sin(i*.72+j*.4);
      positions.push(x+r*Math.cos(b),y+r*.86*Math.sin(b)*Math.sin(a),z-r*Math.sin(b)*Math.cos(a));
      const v=.61+.44*k+.35*Math.sin(b);
      colors.push(v*.136,v*.108,v*.124);
      if(i>0){
        const p=i*m+j,q=i*m+(j+1)%m;
        indices.push(p-m,q-m,q,q,p,p-m);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,material);
  mesh.castShadow=mesh.receiveShadow=true;
  scene.add(mesh);
  for(const k of [-1,1]) colliders.push({x:-31,z:-18+k*4.2,r:1.53,top:land.height(-31,-18+k*4.2)+9});
}

function scatter(scene,land,random,colliders,rock,plant,low) {
  const {height,path,clearance,noise,pools} = land;
  const trees=[[],[],[],[]], ferns=[[],[],[],[]], blooms=[[],[]];
  const rocks=[[],[],[]];
  const palette = [0x716764,0x3b434c,0x62545b,0x95705b,0x75656d].map(v=>new C(v));
  const nearLanding = (x,z,r) => sites.some(([,a,b]) => d2(x,z,a,b)<r*r);
  function tree(x,z,scale,warm=false,angle=0) {
    if(clearance(x,z)<1.8*scale || path(x,z)<1.75) return;
    const far = x*x+z*z > (low?30:46)**2 && !nearLanding(x,z,low?10:16);
    const y = height(x,z);
    if(y>30 || Math.abs(height(x+.8,z+.6)-y)>.88) return;
    const h = scale*(1+random()*.22);
    if(nearLanding(x,z,2.1)) return;
    trees[+warm+2*far].push([x,y,z,scale,h,scale,angle,0]);
    land.shade(x,z,scale*2.15,.71);
    if(scale>.49) colliders.push({x,z,r:scale*.38,top:y+5*h});
  }
  function boulder(x,z,w,h,b,c,a=0,tilt=0,detail=0) {
    const y = height(x,z);
    const size = Math.max(w,b);
    if(size>.35 && nearLanding(x,z,size+Math.min(6,h+1.7))) return;
    if(size>.57 && h>.46) colliders.push({x,z,r:size*.75,top:y+h});
    rocks[detail].push([x,y,z,w,h,b,a,tilt,c]);
    land.shade(x,z,1.7*size,.79);
  }
  function fern(x,z,s,warm=false) {
    if(z>-.7 && z<4.1 && x>-5.9 && x<.75) s*=.32;
    const far = (x*x+z*z > (low?15:33)**2) || s<.42;
    const angle=random()*TAU;
    if(s>.7 && nearLanding(x,z,1.26)) return;
    ferns[+warm+2*far].push([x,height(x,z),z,s,s,s,angle,0]);
    land.shade(x,z,.82*s,.6);
  }
  function flowersAt(x,z,s,warm) {
    if(clearance(x,z)<.2 || path(x,z)<1) return;
    if(z>-.7 && z<4.1 && x>-5.9 && x<.75) s*=.28;
    blooms[+warm].push([x,height(x,z),z,s,s,s,random()*TAU,0]);
    land.shade(x,z,.54*s,.54);
  }

  // Anchor specimens at the edge of the first vista.
  tree(-11.4,-1.8,1.54,true,-.38);
  tree(-14.7,-8,.84,false,.7);
  tree(-12.4,-20.7,.62,false,.4);
  tree(12.8,-2.5,1.09,false,-1.47);
  tree(8.3,3.6,1.04,true,1.28);
  tree(24,-16,1.33,true,-1.25);
  tree(-6,16,1.52,false);
  tree(6.8,21,.75,true);
  tree(-42,-39,.95,false);
  tree(-54,-52,.94,true);
  for(let i=0;i<13;i++) {
    const a=i*GOLDEN;
    tree(42+Math.sin(a)*(3+i*.88),-52+Math.cos(a)*(4+i*.84),.71+random()*.81,true,a);
  }
  for(let i=0;i<245;i++){
    const a = random()*TAU, d = 28+random()**1.4*211;
    const x = Math.cos(a)*d, z = Math.sin(a)*d;
    if(Math.abs(x)<19 && z<5 && z>-48) continue;
    if(noise(x*.032,z*.032)<.35) continue;
    tree(x,z,.53+1.19*random(),noise(x*.046,z*.046+17)>.55,a);
  }
  // Arched basalt gate and the basalt organ pipes above the western slope.
  arch(scene,land,rock,colliders);
  for(const side of [-1,1]){
    const x=-31, z=-18+side*4;
    boulder(x,z,2.34,3.27,1.97,palette[1],0,-.11*side,1);
    boulder(x-.65,z+side*1.5,2.29,4.3,1.94,palette[0],1,.12*side,1);
  }

  for(let i=0;i<21;i++){
    boulder(-89+random()*18-9,31+random()*19-9,1+random()*2,3+random()**2*19,
      1+random()*2,palette[1],random()-.45,random()*.34-.22,1);
  }
  for(let i=0;i<147;i++){
    const a = random()*TAU, d = 42+random()*230, w = 2+random()*6;
    const x = Math.cos(a)*d, z = Math.sin(a)*d;
    if(clearance(x,z)<w+3 || path(x,z)<2.95) continue;
    boulder(x,z,w,w*(.57+random()*1.51)*Math.min(1,d*.009),w*.9,palette[i%5],a,.24*(random()-.5));
  }
  for(let i=0;i<1000;i++) {
    const a=random()*TAU, r=6+random()**1.11*124;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(clearance(x,z)<1.5 || path(x,z)<2 || (x>-6 && x<10 && z>-17 && z<11)) continue;
    const w=.11+random()**3*1.12;
    boulder(x,z,w,w*(.52+random()*.52),w*.86,palette[i%5],a,0,w>.7&&r<36?1:0);
  }
  for(const p of pools){
    for(let i=0;i<72;i++){
      const a = random()*TAU;
      const d = p.r+.17+random()**2*2;
      const x=p.x+d*Math.sin(a), z=p.z+d*Math.cos(a);
      if(path(x,z)<1.12 || d2(x,z,2.6,1)<2.4) continue;
      const w = .09+random()**3*(Math.cos(a)>.37 ? .25 : .72);
      boulder(x,z,w,w*(.61+random()*.34),w*.73,palette[i%5],a,0,+(w>.46));
      if(i%3===0) fern(x,z,.31+.55*random(),i%9===0);
    }
  }
  // Gravel on the paths is separate from larger, collision-bearing rocks.
  for(let i=0;i<(low?1100:2600);i++){
    const r=random()**2*36+1.15,a=random()*TAU;
    const x=Math.sin(a)*r,z=1+Math.cos(a)*r;
    if(path(x,z)>1.68 && random()>.19 || clearance(x,z)<.13) continue;
    const w=.023+random()**3*.126;
    boulder(x,z,w,w*.52,w*.76,palette[i%5],a);
  }
  for(const [x,z,s,warm] of [[-3.61,5.1,1.13,false],[-2.55,4.6,.77,true],[-4.36,3.6,.95,false],
    [3.63,4.03,.79,false],[5.1,1.51,.86,true],[-8.46,-6.9,1.4,false],[.57,-10.2,.79,true],
    [-7.76,1.4,1.1,true],[7.07,-5.4,.91,false],[-9.7,6.3,1.4,false]]) {
    fern(x,z,s,warm);
  }
  for(let i=0;i<85;i++) {
    const a=i*GOLDEN;
    const x=8+Math.sin(a)*random()*8,z=63+Math.cos(a)*random()*7;
    if(clearance(x,z)>1 && path(x,z)>1) fern(x,z,.51+random()*1.35);
  }
  for(let i=0;i<(low?340:733);i++) {
    const a=random()*TAU,r=4+random()**1.33*135;
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(path(x,z)<1.27 || clearance(x,z)<.85 || noise(x*.071,z*.071)<.44) continue;
    const s=.36+random()**1.27*(r<18 ? .65 : 1.07);
    fern(x,z,s,noise(x*.038,z*.038)<.42);
  }
  for(let i=0;i<(low?37:69);i++){
    const a=i*GOLDEN,r=5+random()**2*49;
    const x=r*Math.sin(a),z=r*Math.cos(a);
    for(let j=0;j<6;j++) flowersAt(x+random()*2,z+random()*2,.43+random()*.45,i%3!==0);
  }
  for(let i=0;i<55;i++) {
    const x = (i%2?-1:1)*(1.37+random()*2.37);
    flowersAt(x+(x<0?0:.77),1+random()*5,.36+random()*.61,i%4!==0);
  }
  rocks.forEach((row,i)=>placeBatch(scene,basalt(random,i),rock,row,true));
  trees.forEach((row,i)=>placeBatch(scene,crown(random,i%2,i>=2,low),plant,row,true,i<2?32:0));
  ferns.forEach((row,i)=>placeBatch(scene,rosette(random,i%2,i>=2),plant,row,i<2));
  blooms.forEach((row,i)=>{
    const near=[],far=[];
    for(const item of row)(low||item[0]**2+item[2]**2>25**2?far:near).push(item);
    if(near.length)placeBatch(scene,flowers(i,false),plant,near,false,24);
    placeBatch(scene,flowers(i,true),plant,far,false,40);
  });
}

// Only keep grass in a moving square around the traveller. Re-entering an
// area regenerates exactly the same tufts from the coordinates of its cells.
function meadow(scene,land,random,material,low) {
  const side=8, span=low?2:3, width=span*2+1;
  const density=low?212:372, size=width*width;
  const {height,noise,clearance,path} = land;
  const geometry = tuft(random,low);
  const seed = random()*2147483647|0;
  const green = new C(0x48864b), straw = new C(0xcdd569);
  const deep = new C(0x0e6956), tint = new C();
  const cells = Array.from({length:size},()=>{
    const g = geometry.clone();
    g.setAttribute('soilLight',new T.InstancedBufferAttribute(new Float32Array(density*2),2));
    const mesh = new T.InstancedMesh(g,material,density);
    mesh.receiveShadow=true;
    scene.add(mesh);
    return {mesh,x:NaN,z:NaN};
  });
  function fill(cell,x,z) {
    if(x===cell.x && z===cell.z) return;
    cell.x=x; cell.z=z;
    let s = seed ^ Math.imul(x,374761393) ^ Math.imul(z,668265263);
    const roll = () => {
      s = Math.imul(s,1664525)+1013904223|0;
      return (s>>>0)/4294967296;
    };
    const m = cell.mesh, spill=m.geometry.attributes.soilLight;
    const sources=bloomSources.get(height)?.filter(({position:p}) =>
      Math.abs(p.x-(x+.5)*side)<side*.5+5 && Math.abs(p.z-(z+.5)*side)<side*.5+5) || [];
    m.count=0;
    for(let i=0;i<density;i++){
      const u=(x+roll())*side, v=(z+roll())*side;
      if(path(u,v)<.97+roll()*.32 || clearance(u,v)<.71) continue;
      const y=height(u,v);
      if(y>46 || Math.abs(height(u+.43,v+.2)-y)>.36) continue;
      const f = noise(u*.37,v*.37);
      if(f<.17 && roll()>.27) continue;
      let h=(.46+.51*f+roll()*.3)*(y>17 ? .75 : 1);
      if(u>-6 && u<1.5 && v>-1 && v<4.25) h*=.35;
      const w=(low?1.46:1.04)*(.78+roll()*.39);
      const n=noise(u*.061+3,v*.061);
      tint.copy(green).lerp(straw,Math.max(0,Math.min(1,1.57*(n-.29)+roll()*.36)));
      tint.lerp(deep,Math.max(0,.97-f*1.65)).multiplyScalar(.78+roll()*.39);
      const id=m.count++;
      m.setMatrixAt(id,pose(u,y,v,roll()*TAU,w,h));
      m.setColorAt(id,tint);
      let warm=0,cool=0;
      for(const {id:species,position:p,radius} of sources){
        const isWarm=species==='lantern';
        const reach=radius*(isWarm?1.78:3.03);
        const light=Math.max(0,1-d2(p.x,p.z,u,v)/(reach*reach));
        if(isWarm) warm+=light*light;
        else cool+=light*light;
      }
      spill.setXY(id,Math.min(1,warm),Math.min(1,cool));
    }
    spill.needsUpdate=true;
    m.visible = m.count>0;
    m.instanceMatrix.needsUpdate=true;
    if(m.instanceColor) m.instanceColor.needsUpdate=true;
    m.computeBoundingSphere();
  }
  let lastX, lastZ;
  return camera => {
    const x = Math.floor(camera.position.x/side), z = Math.floor(camera.position.z/side);
    if(x===lastX && z===lastZ) return;
    lastX=x;lastZ=z;
    for(let i=x-span;i<=x+span;i++) for(let j=z-span;j<=z+span;j++){
      const id = ((i%width+width)%width)+width*((j%width+width)%width);
      fill(cells[id],i,j);
    }
  };
}

export function plantValley(scene,land,random,colliders,rock,low) {
  const motion={
    gustTime:{value:0}, windSpeed:{value:0}, load:{value:0},grassRange:{value:low?16:24},
    fall:{value:new V(0,-1,0)}, breeze:{value:new T.Vector2()}, daylight:{value:1}
  };
  const plant=vegetation(motion);
  scatter(scene,land,random,colliders,rock,plant,low);
  const grass=meadow(scene,land,random,vegetation(motion,true),low);
  return ({time,camera,down,wind,windVector,day,sway=down,weight=4.5}) => {
    motion.gustTime.value=time*2.1;
    motion.windSpeed.value=wind;
    motion.load.value=T.MathUtils.clamp((weight-4.5)*.054,-.15,.38);
    motion.fall.value.copy(sway);
    if(windVector) motion.breeze.value.set(windVector.x,windVector.z);
    else motion.breeze.value.set(wind*.89,wind*.45);
    motion.daylight.value=day;
    grass(camera);
  };
}
