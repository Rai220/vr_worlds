import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const V=(...p)=>new T.Vector3(...p), pi=Math.PI, tau=2*pi,Y=V(0,1,0),down=V(0,-1,0)
const {clamp,smoothstep,lerp}=T.MathUtils
const shell=0xf6f2e8, woven=0xe4dece, seam=0xb0aea1, graphite=0x28313b, rubber=0x121b26, steel=0x738592
const cyan=0x88fcff,led=0xffe2a9
const sides=[-1,1],upper=.426,lower=.401,hipWidth=.113,ankle=.108

// Rigid bone weights keep the seals, kneepads and tools rigid. All of a suit
// except the optical surface is drawn with one skinned mesh.
function tailor() {
  const bones=[],positions=[],normals=[],indices=[],colors=[],skin=[],weights=[],light=[]
  const p=V(),n=V(),v=V(),q=new T.Quaternion(),euler=new T.Euler(),tint=new T.Color()
  const ellipsoid=new T.SphereGeometry(1,12,9),rect=new T.BoxGeometry()
  function joint(parent,x=0,y=0,z=0) {
    const b=new T.Bone()
    b.position.set(x,y,z)
    if(parent)parent.add(b)
    b.userData.origin=b.position.clone().add(parent?.userData.origin||V())
    b.userData.id=bones.length
    bones.push(b)
    return b
  }
  function parts(j) {
    const offset=j.userData.origin
    function sew(geo,c,x=0,y=0,z=0,rot,w=1,h=1,d=1) {
      const a=geo.attributes.position,b=geo.attributes.normal,start=positions.length/3
      tint.set(c)
      v.copy(offset)
      v.x+=x;v.y+=y;v.z+=z
      if(rot?.isQuaternion)q.copy(rot)
      else if(rot)q.setFromEuler(euler.set(...rot))
      else q.identity()
      for(let i=0;i<a.count;i++){
        p.set(a.getX(i)*w,a.getY(i)*h,a.getZ(i)*d).applyQuaternion(q).add(v)
        n.set(b.getX(i)/w,b.getY(i)/h,b.getZ(i)/d).normalize().applyQuaternion(q)
        positions.push(p.x,p.y,p.z)
        normals.push(n.x,n.y,n.z)
        colors.push(tint.r,tint.g,tint.b)
        light.push(c===cyan||c===led?1:0)
        skin.push(j.userData.id,0,0,0)
        weights.push(1,0,0,0)
      }
      const ix=geo.index
      for(let i=0;i<(ix?.count??a.count);i++)indices.push(start+(ix?ix.getX(i):i))
    }
    function ball(c,x,y,z,w,h=w,d=w,rot) {sew(ellipsoid,c,x,y,z,rot,w,h,d)}
    function box(c,x,y,z,w,h,d,rot,r=0) {
      if(r>0)sew(new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,rot)
      else sew(rect,c,x,y,z,rot,w,h,d)
    }
    function band(c,y,r,h,d=r,x=0,z=0,rot) {
      sew(new T.CylinderGeometry(1,1,1,16),c,x,y,z,rot,r,h,d)
    }
    function hose(c,r,...nodes){
      const curve=new T.CatmullRomCurve3(nodes.map(a=>V(...a)))
      sew(new T.TubeGeometry(curve,nodes.length*3,r,6),c)
    }
    // Each cross-section gives height, transverse radius, depth and optional
    // fore/aft centre. The small irregularities at the folds are intentional.
    function cloth(c,rows,fold=.0028){
      const geom=new T.BufferGeometry(),a=[],idx=[],segments=16
      for(let i=0;i<rows.length;i++){
        const [y,rx,rz=rx,z=0]=rows[i]
        for(let k=0;k<segments;k++){
          const t=k*tau/segments, l=i*segments+k,r=i*segments+(k+1)%segments
          const dr=fold*(Math.sin(i*2.8+t*3)+.53*Math.cos(i*1.2-t*5))
          a.push((rx+dr)*Math.sin(t),y+fold*Math.sin(t*2+i),(rz+dr)*Math.cos(t)+z)
          if(i>0)idx.push(l-segments,r-segments,l,r-segments,r,l)
        }
      }
      geom.setIndex(idx)
      geom.setAttribute('position',new T.Float32BufferAttribute(a,3))
      geom.computeVertexNormals()
      sew(geom,c)
    }
    return {box,ball,band,hose,cloth,sew}
  }
  function finish(parent) {
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geom.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geom.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4))
    geom.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    geom.setAttribute('lit',new T.Float32BufferAttribute(light,1))
    geom.setIndex(indices)
    const mat=new T.MeshStandardMaterial({roughness:.66,metalness:.1,vertexColors:true})
    mat.onBeforeCompile=s=>{
      s.vertexShader='attribute float lit; varying float intensity;\n'+s.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n intensity=lit;')
      s.fragmentShader='varying float intensity;\n'+s.fragmentShader
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*intensity;')
    }
    const mesh=new T.SkinnedMesh(geom,mat)
    mesh.add(bones[0])
    mesh.bind(new T.Skeleton(bones))
    mesh.boundingSphere=new T.Sphere(V(0,.09,0),1.41)
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
  return {joint,parts,finish}
}

// Domed shield with a wide, rounded rectangular aperture. The optical coating
// reflects the live stellar and planetary directions, with a simple analytic
// landscape instead of a six-camera environment capture on every frame.
function shield(scale=1) {
  const pos=[0,0,.206],idx=[],rows=15,cols=48
  for(let row=1;row<=rows;row++){
    const f=row/rows
    for(let j=0;j<cols;j++){
      const a=j*tau/cols,k=1+(row-1)*cols+j,l=1+(row-1)*cols+(j+1)%cols
      const bend=x=>Math.sign(x)*Math.pow(Math.abs(x),.77)
      const x=f*bend(Math.cos(a)),y=f*bend(Math.sin(a))
      pos.push(.147*x*scale,.112*y*scale,.206-.078*x*x-.045*y*y)
      if(row===1)idx.push(0,k,l)
      else idx.push(k-cols,k,l,k-cols,l,l-cols)
    }
  }
  const g=new T.BufferGeometry(),normal=[]
  for(let i=0;i<pos.length;i+=3){
    const n=V(.156*pos[i]/(.147*scale)**2,.09*pos[i+1]/(.112*scale)**2,1).normalize()
    normal.push(n.x,n.y,n.z)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setIndex(idx)
  return g
}
function visor(parent) {
  const uniforms={sun:{value:V()},planet:{value:V()},radius:{value:.4},day:{value:1},shine:{value:0},direct:{value:1}}
  const mat=new T.ShaderMaterial({uniforms,vertexShader:`
    varying vec3 n,v;
    void main() {
      n=normalize(mat3(modelMatrix)*normal);
      vec4 p=modelMatrix*vec4(position,1.);
      v=cameraPosition-p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,fragmentShader:`
    varying vec3 n,v;
    uniform vec3 planet,sun;
    uniform float radius,day,shine,direct;
    void main(){
      vec3 N=normalize(n),V=normalize(v),r=reflect(-V,N);
      float fresnel=pow(1.-max(0.,dot(V,N)),2.);
      float ridge=.06+.046*sin(14.*r.x+6.*r.z)+.014*sin(44.*r.x+2.*r.z)+.008*cos(108.*r.x);
      vec3 glass=mix(vec3(.84,.27,.026),vec3(.053,.023,.017),smoothstep(.04,.91,r.y));
      float clouds=.13+.067*sin(51.*r.y-3.*sin(5.*r.z)+8.*r.x)+.055*sin(27.*r.y+12.*r.x);
      glass+=vec3(1.,.8,.45)*(.28+clouds)*exp(-5.*abs(r.y-.19));
      float along=dot(r,planet);
      float mask=smoothstep(cos(radius)-.009,cos(radius)+.006,along);
      float t=along-sqrt(max(0.,sin(radius)*sin(radius)+along*along-1.));
      vec3 surface=(t*r-planet)/sin(radius);
      float lit=max(0.,dot(surface,sun));
      vec3 disk=vec3(.032,.022,.015)+vec3(.92,.57,.24)*lit*(.78+.17*sin(27.*surface.y));
      glass=mix(glass,disk,mask*.93);
      float star=max(dot(r,sun),0.);
      glass+=vec3(1.,.83,.48)*(pow(star,27.)*.44+pow(star,240.)*2.)*direct;
      vec3 soil=mix(vec3(.067,.024,.014),vec3(.011,.014,.019),smoothstep(-.47,.03,r.y));
      float glint=pow(max(0.,dot(r,normalize(vec3(-.5,.5,.7)))),42.);
      float hills=smoothstep(ridge-.064,ridge-.045,r.y);
      soil+=vec3(.22,.082,.022)*hills+vec3(.024,.01,.006)*sin(13.*r.y+2.*sin(9.*r.x));
      glass=mix(soil,glass,smoothstep(ridge-.017,ridge+.017,r.y));
      glass+=vec3(1.,.83,.64)*.48*glint;
      glass*=.13+.87*day+shine;
      glass+=vec3(.16,.22,.31)*fresnel+vec3(.018,.036,.047)*pow(max(0.,-r.y),5.);
      gl_FragColor=vec4(glass,1.);
      #include <colorspace_fragment>
    }`})
  const lens=new T.Mesh(shield(),mat)
  lens.position.y=.001
  parent.add(lens)
  return state=>{
    uniforms.sun.value.copy(state.sun)
    uniforms.planet.value.copy(state.planet)
    uniforms.radius.value=state.radius
    uniforms.day.value=state.day
    uniforms.shine.value=(state.planetLight??0)*(state.exposure??1)
    uniforms.direct.value=state.direct??1
  }
}

function helmet(parts,accent) {
  const {sew,band,box}=parts
  sew(new T.SphereGeometry(1,24,18),shell,0,0,-.005,null,.169,.176,.168)
  // Recess the edge of the glass behind the gasket.
  sew(shield(1.095),graphite,0,.001,-.022)
  sew(shield(1.033),rubber,0,.001,-.009)
  band(steel,-.139,.113,.03,.13)
  for(const s of sides) {
    const rot=[0,0,pi/2]
    band(graphite,-.011,.072,.023,.072,s*.161,-.013,rot)
    band(shell,-.011,.058,.027,.059,s*.172,-.013,rot)
    band(steel,-.011,.033,.01,.033,s*.186,-.013,rot)
    band(accent,-.011,.025,.009,.025,s*.192,-.013,rot)
    box(graphite,.146*s,.064,.079,.049,.051,.07,null,.009)
    box(led,.146*s,.066,.116,.026,.013,.009)
    box(steel,.146*s,.048,.116,.026,.008,.009)
  }
  box(graphite,0,.131,.12,.092,.035,.056,[.32,0,0],.012)
  box(seam,0,.14,.145,.064,.017,.013,[.32,0,0])
  box(led,0,.14,.153,.051,.011,.006,[.32,0,0])
  for(let i=0;i<7;i++)box(graphite,(i-3)*.012,-.126,.118,.006,.014,.01)
}
function oversuit(part,accent) {
  const {box,cloth,ball,band,hose}=part
  cloth(woven,[[.026,.168,.123],[.1,.164,.137],[.132,.168,.13],[.16,.161,.13],
    [.192,.172,.138],[.206,.164,.132],[.217,.176,.134],[.235,.166,.137],
    [.28,.174,.136],[.376,.196,.148],[.438,.208,.138],[.489,.22,.126],
    [.547,.161,.12],[.577,.125,.112]])
  ball(graphite,0,.6,0,.105,.11,.11)
  band(graphite,.557,.149,.055,.148)
  band(steel,.582,.154,.017,.152)
  band(shell,.564,.162,.017,.157)
  band(seam,.526,.171,.018,.145)
  for(let i=0;i<4;i++)band(i===2?steel:rubber,.587+.012*i,.12,.01,.12)
  for(let i=-2;i<=2;i++){
    const a=i*.53
    box(i===0?accent:steel,.162*Math.sin(a),.563,.157*Math.cos(a),.028,.014,.014,[0,a,0])
  }
  // Utility belt and tether buckle.
  band(graphite,.103,.186,.069,.146)
  band(steel,.127,.189,.01,.149)
  box(steel,0,.105,.147,.118,.063,.016,null,.008)
  box(rubber,0,.107,.16,.076,.042,.013)
  box(accent,0,.107,.17,.041,.013,.009)
  // Life support chassis, thermal insulation, filters and a short antenna.
  box(graphite,0,.337,-.169,.336,.504,.137,null,.026)
  box(seam,0,.331,-.237,.338,.476,.131,null,.037)
  box(shell,0,.399,-.288,.305,.289,.07,null,.016)
  box(shell,0,.178,-.281,.304,.121,.075,null,.016)
  box(accent,0,.479,-.325,.307,.05,.01)
  box(graphite,0,.359,-.325,.231,.098,.013)
  for(let i=0;i<6;i++)box(steel,0,.32+.015*i,-.332,.215,.005,.007)
  box(cyan,.086,.275,-.324,.055,.012,.006)
  band(steel,.604,.008,.249,.008,-.134,-.232)
  band(accent,.737,.01,.033,.01,-.134,-.232)
  for(const s of sides){
    band(steel,.301,.045,.348,.047,.166*s,-.221)
    band(woven,.301,.046,.284,.047,.166*s,-.221)
    for(const y of [.209,.386])band(graphite,y,.05,.026,.05,.166*s,-.221)
    box(seam,s*.174,.098,.018,.073,.104,.109,null,.018)
    box(woven,s*.188,.128,.018,.06,.046,.119,null,.013)
    box(graphite,s*.221,.135,.018,.013,.022,.029)
    hose(steel,.025,[s*.128,.521,-.126],[s*.164,.522,.034],[s*.149,.428,.102],[s*.112,.177,.112])
    // Feed lines pass below the arm so the seated fittings remain visible.
    hose(graphite,.015,[s*.164,.15,-.212],[s*.213,.071,-.108],[s*.204,.055,.097],
      [s*.132,.109,.173],[s*.086,.173,.166])
    box(graphite,s*.086,.185,.146,.069,.065,.051,null,.014)
    for(const [r,z,c] of [[.03,.179,steel],[.024,.193,accent],[.015,.208,graphite]])
      band(c,.186,r,.015,r,s*.086,z,[pi/2,0,0])
  }
  // Chest pressure panel.
  box(steel,0,.371,.153,.253,.177,.08,null,.019)
  box(shell,0,.378,.184,.232,.15,.051,null,.012)
  box(graphite,0,.388,.212,.184,.067,.014)
  box(cyan,-.04,.389,.22,.083,.027,.008)
  for(let i=0;i<4;i++)box(i===2?led:steel,.021+.015*i,.39,.221,.01,.039,.006)
  for(let i=0;i<3;i++)box(i===0?accent:graphite,-.065+.065*i,.328,.215,.046,.017,.015)
  box(accent,0,.456,.193,.22,.017,.036)
}

function sleeve(a,b,h,s,accent){
  a.ball(graphite,0,-.002,0,.103,.109,.111)
  a.band(graphite,-.047,.104,.035,.109)
  a.band(steel,-.06,.104,.009,.109)
  a.cloth(shell,[[-.274,.071],[-.246,.077],[-.225,.083],[-.202,.078],[-.189,.084],[-.15,.089],[-.118,.091],
    [-.049,.097],[.008,.097],[.046,.082],[.068,.046],[.075,.014]])
  a.band(accent,-.094,.096,.039)
  a.band(steel,-.126,.094,.009)
  // Shoulder patch with an orbital insignia.
  const side=[0,0,pi/2]
  a.band(graphite,-.022,.048,.018,.048,s*.091,0,side)
  a.band(steel,-.022,.043,.011,.043,s*.102,0,side)
  a.band(0x182941,-.022,.036,.011,.036,s*.108,0,side)
  a.band(led,-.022,.017,.009,.017,s*.114,.002,side)
  a.box(accent,.119*s,-.023,.001,.006,.005,.068,[-.41,0,0])
  for(let i=0;i<3;i++)a.band(i===1?graphite:steel,-.251-.019*i,.08,.015)
  b.ball(graphite,0,0,0,.076,.078,.079)
  b.cloth(woven,[[-.224,.061],[-.196,.069],[-.163,.066],[-.148,.073],[-.12,.068],[-.073,.078],[-.047,.075],[-.028,.066]])
  b.box(shell,s*.057,-.109,.006,.042,.141,.095,null,.014)
  b.box(steel,s*.08,-.12,.006,.016,.077,.072,null,.006)
  b.box(cyan,s*.089,-.119,.006,.008,.046,.037)
  b.band(graphite,-.231,.071,.051)
  b.band(accent,-.217,.073,.015)
  b.band(steel,-.251,.068,.009)
  // Segmented glove, fingers partly curled in a resting position.
  h.ball(graphite,0,-.042,0,.043,.072,.059)
  h.ball(woven,s*.018,-.049,0,.034,.053,.055)
  for(let i=0;i<4;i++){
    const y=-.112+.005*Math.abs(1-i),z=.034-i*.023
    h.ball(woven,0,y,z,.018,.041,.015,[0,0,-s*.17])
    h.ball(graphite,-s*.017,y-.035,z,.015,.023,.014,[0,0,-s*.82])
  }
  h.ball(graphite,-.031*s,-.077,.054,.021,.047,.021,[-.33,0,-s*.42])
}
function trousers(a,b,f,s,accent){
  a.cloth(woven,[[-.393,.084,.09],[-.353,.098,.102],[-.341,.092,.103],[-.328,.096,.105],
    [-.311,.093,.1],[-.279,.099,.112],[-.236,.099,.111],[-.199,.106,.12],
    [-.126,.111,.123],[-.073,.108,.13],[-.043,.11,.128],[0,.105,.119]])
  a.ball(woven,0,-.028,0,.108,.093,.125)
  a.band(graphite,-.162,.111,.024,.124)
  a.band(accent,-.258,.103,.038,.115)
  a.box(seam,s*.097,-.186,.014,.058,.167,.142,null,.016)
  a.box(woven,s*.124,-.163,.014,.027,.101,.138,null,.012)
  a.box(steel,s*.138,-.169,.014,.015,.032,.044)
  b.ball(graphite,0,.003,0,.098,.12,.106)
  b.band(steel,.074,.1,.017,.093)
  b.box(steel,0,-.006,.086,.145,.151,.067,null,.029)
  b.box(shell,0,-.003,.114,.128,.133,.051,null,.022)
  b.box(steel,0,-.035,.141,.072,.009,.008)
  b.cloth(woven,[[-.335,.071],[-.298,.077],[-.261,.075],[-.237,.081,.091],[-.205,.083,.094],
    [-.181,.088,.101,-.009],[-.141,.088,.092],[-.121,.09,.096],[-.101,.087,.09],[-.078,.091,.095],[-.061,.083]])
  b.band(steel,-.103,.096,.028,.1)
  b.band(graphite,-.304,.086,.096,.089)
  b.band(shell,-.276,.089,.042,.093)
  b.band(accent,-.311,.089,.019,.091)
  f.ball(steel,0,.016,-.002,.083,.083,.097)
  f.box(graphite,0,-.032,.045,.179,.117,.299,null,.037)
  f.box(woven,0,-.02,.076,.163,.101,.218,[.13,0,0],.03)
  f.box(steel,0,-.047,.156,.179,.07,.094,null,.025)
  f.box(rubber,0,-.082,.048,.185,.031,.319,null,.011)
  for(let i=0;i<7;i++)f.box(graphite,0,-.101,-.087+i*.045,.171,.014,.026)
}

function instrument(parts,survey){
  if(survey) {
    parts.box(graphite,0,.224,.443,.351,.222,.031,[.79,0,0],.015)
    parts.box(steel,0,.241,.424,.333,.201,.019,[.79,0,0])
    parts.box(0x325972,0,.25,.415,.299,.168,.01,[.79,0,0])
    for(let i=-3;i<=3;i++)parts.box(cyan,-.054,.255+.015*i,.409+.015*i,.134+.047*Math.sin(1.9*i),.005,.006)
    parts.box(seam,0,.218,.458,.31,.176,.011,[.79,0,0])
    parts.box(graphite,0,.22,.468,.083,.026,.011,[.79,0,0])
  }else{
    parts.box(steel,0,.235,.441,.319,.134,.129,null,.02)
    parts.box(shell,0,.29,.441,.319,.025,.133)
    parts.band(graphite,.244,.074,.101,.074,0,.528,[pi/2,0,0])
    parts.band(0x386077,.244,.062,.012,.062,0,.583,[pi/2,0,0])
    parts.band(cyan,.244,.025,.012,.025,0,.59,[pi/2,0,0])
    parts.box(led,.113,.236,.513,.037,.048,.023)
    parts.band(steel,.388,.009,.197,.009,-.127,.47)
    parts.ball(led,-.127,.487,.47,.012)
  }
  for(const s of sides)parts.box(graphite,s*.174,.22,.441,.035,.183,.049,null,.011)
}

// One stride runs from each foot's touchdown until its next touchdown.
// The foot stays at a fixed distance along the trail during stance. During
// swing it eases forward, samples the new slope and rolls over the toes.
const route=new T.CatmullRomCurve3([V(9.29,0,-13.24),V(7.2,0,-10.82),V(4.86,0,-8.36),V(3.08,0,-3.38)])
const routeLength=route.getLength()
function footTarget(leg,s,walk,pos,cos,sin,d,drive,phase,height){
  const stride=1.16, progress=d/stride+(s===1?.5:0)
  const f=progress-Math.floor(progress)
  const swing=clamp((f-.27)/.46,0,1)
  const station=d+stride*(smoothstep(swing,0,1)-f)
  const u=clamp(station/routeLength,0,1)
  const lift=drive*.132*Math.sin(swing*pi)**2
  const offset=s*(walk?hipWidth:.153)
  let x=pos.x+offset*cos,z=pos.z-offset*sin
  if(walk){
    route.getPointAt(u,leg.anchor)
    route.getTangentAt(u,leg.forward).multiplyScalar(Math.sign(Math.sin(phase)))
    x=lerp(x,leg.anchor.x+offset*leg.forward.z,drive)
    z=lerp(z,leg.anchor.z-offset*leg.forward.x,drive)
  }else{
    x+=s*.062*sin
    z+=s*.062*cos
  }
  const y=height(x,z)
  const slope=(a,b)=>height(x+a*cos+b*sin,z+b*cos-a*sin)
  const pitch=clamp(Math.atan2(slope(0,-.104)-slope(0,.196),.3),-.53,.53)
  const roll=clamp(Math.atan2(slope(.09,0)-slope(-.09,0),.18),-.38,.38)
  leg.shadow.position.set(x,y+.009,z)
  leg.shadow.rotation.set(pitch,Math.atan2(sin,cos),roll,'YXZ')
  leg.shadow.scale.setScalar(1-lift*5)
  leg.pitch=pitch+drive*.24*Math.sin(tau*swing)*Math.sign(Math.sin(phase))
  leg.roll=roll
  leg.dx=(x-pos.x)*cos-(z-pos.z)*sin-s*hipWidth
  leg.dz=(x-pos.x)*sin+(z-pos.z)*cos
  // Seat the actual tread against both heel and toe samples.
  let contact=-Infinity
  leg.alignment.setFromEuler(leg.euler.set(leg.pitch,0,leg.roll))
  for(const edge of sides)for(const end of [-.1,.196]){
    const tread=leg.anchor.set(edge*.084,-ankle,end).applyQuaternion(leg.alignment)
    contact=Math.max(contact,slope(tread.x,tread.z)-tread.y)
  }
  leg.y=contact+lift
  return leg.y+Math.sqrt(Math.max(.001,(upper+lower)**2-leg.dz**2-leg.dx**2))
}
function plantFoot(leg,hip){
  const h=Math.hypot(hip-leg.y,leg.dx)
  const knee=Math.acos(clamp((h*h+leg.dz**2-upper**2-lower**2)/(2*upper*lower),-1,1))
  const angle=Math.atan2(-leg.dz,h)-Math.atan2(lower*Math.sin(knee),upper+lower*Math.cos(knee))
  leg.thigh.rotation.set(angle,0,Math.atan2(leg.dx,hip-leg.y),'ZXY')
  leg.calf.rotation.x=knee
  leg.foot.quaternion.copy(leg.thigh.quaternion).multiply(leg.calf.quaternion).invert().multiply(leg.alignment)
}

export function explorer(parent,terrain,role,contact,colliders) {
  const walk=role===0,survey=role===1
  const accent=[0xe95a24,0x218e9e,0xe5a123][role]
  const {joint,parts,finish}=tailor()
  const root=joint(null),spine=joint(root),head=joint(spine,0,.742,.01)
  const suit=parts(spine)
  parts(root).ball(graphite,0,.013,0,.208,.123,.136)
  oversuit(suit,accent)
  helmet(parts(head),accent)
  if(!walk)instrument(suit,survey)
  const reflect=visor(head)
  const legs=sides.map(s=>{
    const thigh=joint(root,s*hipWidth),calf=joint(thigh,0,-upper),foot=joint(calf,0,-lower)
    const shoulder=joint(spine,s*.233,.458),elbow=joint(shoulder,0,-.302),hand=joint(elbow,0,-.264)
    trousers(parts(thigh),parts(calf),parts(foot),s,accent)
    sleeve(parts(shoulder),parts(elbow),parts(hand),s,accent)
    const shadow=new T.Mesh(new T.PlaneGeometry(.55,.67).rotateX(-pi/2),contact)
    parent.add(shadow)
    return {s,shoulder,elbow,hand,thigh,calf,foot,shadow,anchor:V(),forward:V(),alignment:new T.Quaternion(),euler:new T.Euler()}
  })
  const mesh=finish(parent)
  mesh.name=['Trail explorer','Researcher','Field engineer'][role]
  const pos=V(),dir=V(),gravity=V(),lean=new T.Quaternion(),attitude=new T.Quaternion()
  const euler=new T.Euler(),center=survey?V(10.83,0,-13.41):V(-64.2,0,-55.16)
  const collider={x:center.x,z:center.z,r:.29}
  colliders.push(collider)
  let greeting=-100,pace=1.98,last=null
  function locate(){
    if(walk)route.getPointAt(.5-.5*Math.cos(pace),pos)
    else pos.copy(center)
    collider.x=pos.x
    collider.z=pos.z
    collider.top=terrain.height(pos.x,pos.z)+1.84
  }
  locate()
  return state=>{
    const t=state.time,cam=state.camera.position
    const dt=Math.min(.1,t-(last??t))
    last=t
    let yaw=survey?-.82:.74,clear=0
    if(walk){
      clear=smoothstep(Math.hypot(cam.x-pos.x,cam.z-pos.z),1.22,1.98)
      pace+=dt*.21*clamp(Math.sqrt(state.weight/4.3),.75,1.27)*clear
      locate()
      const u=.5-.5*Math.cos(pace)
      route.getTangentAt(u,dir)
      yaw=Math.atan2(dir.x,dir.z)+pi*(.5-.5*Math.tanh(8*Math.sin(pace)))
    }
    const dx=cam.x-pos.x,dz=cam.z-pos.z,distance=Math.hypot(dx,dz)
    parent.visible=distance<58
    if(!parent.visible)return
    const sin=Math.sin(yaw),cos=Math.cos(yaw),drive=walk?clear*smoothstep(Math.abs(Math.sin(pace)),.09,.51):0
    const d=routeLength*(.5-.5*Math.cos(pace))
    const heading=Math.atan2(dx*cos-dz*sin,dx*sin+dz*cos)
    const interested=(1-smoothstep(distance,3.5,7))*(1-smoothstep(Math.abs(heading),1.03,1.58))
    if(walk&&interested>.63&&t-greeting>18)greeting=t
    const since=t-greeting,wave=smoothstep(since,0,.7)*(1-smoothstep(since,2.25,3.06))
    let hip=Infinity
    for(const leg of legs){
      const {s,shoulder,elbow,hand}=leg
      hip=Math.min(hip,footTarget(leg,s,walk,pos,cos,sin,d,drive,pace,terrain.height))
      if(walk){
        const w=s<0?wave:0
        shoulder.rotation.set(lerp(leg.dz*1.08-.041,-.52,w),s*-.09,s*(.133+.98*w),'YXZ')
        elbow.rotation.set(lerp(-.32+.3*leg.dz,-.61,w),0,s*w*(1.62+.32*Math.sin(8.1*since)),'ZXY')
        hand.rotation.set(0,s*w*1.1,s*w*.17*Math.sin(8.1*since))
      }else{
        shoulder.rotation.set(-.29,-s*.215,s*.105,'YXZ')
        elbow.rotation.x=-1.44
        hand.rotation.x=.16
      }
    }
    hip-=.024+.009*(walk?Math.sin(2*tau*d/1.16):Math.sin(1.41*t))
    for(const leg of legs)plantFoot(leg,hip)
    mesh.position.set(pos.x,hip,pos.z)
    mesh.rotation.y=yaw
    // Partial weight compensation at the lower spine, with a counter-swing
    // of the shoulders and a small shift of weight for the stationary crew.
    gravity.copy(state.down).applyAxisAngle(Y,-yaw)
    lean.setFromUnitVectors(down,gravity)
    const sway=drive*Math.sin(tau*d/1.16)
    const bend=walk?.039*drive:survey?.07:.12+.11*Math.sin(t*.7)
    attitude.setFromEuler(euler.set(bend,.086*sway+.075*Math.sin(t*.67+role),-.035*sway+.016*Math.sin(t*1.4)))
    spine.quaternion.identity().slerp(lean,.72).multiply(attitude)
    spine.position.y=.004*Math.sin(2*t)
    const look=walk?-.04+.083*Math.sin(.8*t):survey?.42-.22*Math.cos(.91*t):.24+.24*Math.sin(.63*t)
    const pitch=lerp(look,Math.atan2(hip+.742-cam.y,distance),interested)
    const headTurn=lerp(.23*Math.sin(.76*t+role)-.11,heading,interested)
    head.rotation.set(clamp(pitch,-.34,.41),clamp(headTurn,-.94,.94),.024*Math.sin(.88*t),'YXZ')
    reflect(state)
  }
}
