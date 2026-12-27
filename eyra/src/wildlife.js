import {createManta} from './manta.js'
import * as T from 'three'
import {createFlight} from './birds.js'

const {sin,cos,atan2,hypot,abs,PI}=Math, tau=PI*2
const {clamp,lerp,damp,smoothstep}=T.MathUtils
const V=(...v)=>new T.Vector3(...v)
const up=V(0,1,0), across=V(1,0,0)

// One indexed geometry per rigid anatomical part. Longitudinal sections let
// muscles taper into tendons, and stripes and spots move with the skin.
class Shape {
  constructor(detail=false){this.detail=detail}
  vertices=[]; index=[]; colors=[]; glow=[]
  add(x,y,z,c,g=0){
    this.vertices.push(x,y,z)
    this.colors.push(c.r,c.g,c.b)
    this.glow.push(g)
  }
  tube(path,color,m=8,glow=0){
    const start=this.vertices.length/3, points=path.map(p=>V(p[0],p[1],p[2]))
    const tangent=V(),v=V(),u=V()
    for(let i=0;i<path.length;i++){
      const [x,y,z,rx,ry=rx,c=color,g=glow]=path[i]
      tangent.subVectors(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)]).normalize()
      if(!i)u.copy(abs(tangent.x)>.86?up:across)
      v.crossVectors(tangent,u).normalize()
      u.crossVectors(v,tangent).normalize()
      const tint=new T.Color(c)
      for(let j=0;j<m;j++){
        const a=tau*j/m,w=rx*cos(a),h=ry*sin(a)
        this.add(x+u.x*w+v.x*h,y+u.y*w+v.y*h,z+u.z*w+v.z*h,tint,g)
        if(i){
          const j0=start+i*m+j,j1=start+i*m+(j+1)%m
          this.index.push(j0-m,j1-m,j0,j0,j1-m,j1)
        }
      }
    }
    const last=start+m*(path.length-1)
    for(let j=1;j<m-1;j++)this.index.push(start,start+j+1,start+j,last,last+j,last+j+1)
  }
  egg(x,y,z,w,h,d,c,glow=0){
    const small=w+h+d<.19
    const n=this.detail?(small?10:19):small?6:w+h+d>.46?10:8
    const steps=this.detail?(small?7:13):small?4:6,ring=[]
    for(let i=0;i<=steps;i++){
      const a=.085+i*(PI-.17)/steps
      ring.push([x,y,z-d*cos(a),w*sin(a),h*sin(a)])
    }
    this.tube(ring,c,n,glow)
  }
  ribbon(a,b,color,glow=0){
    const c=new T.Color(color)
    for(let i=0;i<a.length;i++){
      const start=this.vertices.length/3
      this.add(...a[i],c,glow)
      this.add(...b[i],c,glow)
      if(i)this.index.push(start-2,start-1,start,start,start-1,start+1)
    }
  }
  geometry(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    geo.setAttribute('luminescence',new T.Float32BufferAttribute(this.glow,1))
    geo.setIndex(this.index)
    geo.computeVertexNormals()
    return geo
  }
}

function createBatches(scene,subjects){
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const emission={value:.3},sun={value:V()},beam={value:.5}
  material.onBeforeCompile=shader=>{
    shader.uniforms.eyraGlow=emission;shader.uniforms.sunBeam=beam;shader.uniforms.sunDir=sun
    shader.vertexShader='attribute float luminescence; varying float luminous; varying vec3 coat;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nluminous = luminescence;coat = position;')
    shader.fragmentShader='varying float luminous; varying vec3 coat; uniform float eyraGlow,sunBeam;uniform vec3 sunDir;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float glint=1.-smoothstep(.008,.035,diffuseColor.r);
        vec3 V=normalize(vViewPosition),L=mat3(viewMatrix)*sunDir;
        float rim=pow(1.-clamp(dot(normal,V),0.,1.),3.);
        vec3 fur=coat*vec3(543.,118.,423.);
        float flick=sin(fur.x+sin(fur.y)+1.4*cos(.2*fur.z))*sin(1.31*fur.z+fur.y*.73);
        float sheen=.90+.13*flick;
        diffuseColor.rgb*=mix(1.,sheen,(1.-glint)*(1.-smoothstep(2.,11.,length(vViewPosition))));
        totalEmissiveRadiance += diffuseColor.rgb*luminous*eyraGlow*1.31;
        totalEmissiveRadiance += vec3(.32,.64,.75)*(.065+.1*luminous)*rim;
        totalEmissiveRadiance += vec3(1.,.63,.28)*rim*max(.0,dot(normal,L)+.52)*sunBeam*.63;
        totalEmissiveRadiance += glint*vec3(.34,.69,1.)*pow(max(0.,normal.y),3.)*.19;
        totalEmissiveRadiance += vec3(.73,.87,1.)*glint*pow(max(0.,dot(reflect(-L,normal),V)),46.)*sunBeam;`)
  }
  const instances=[],matrices=[],rotation=new T.Euler(),size=V()
  let next=0
  function alloc(){
    if(next===matrices.length)matrices.push(new T.Matrix4())
    return matrices[next++]
  }
  function pose(parent,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){
    const m=alloc().makeRotationFromEuler(rotation.set(rx,ry,rz,'YXZ'))
    m.scale(size.set(sx,sy,sz)).setPosition(x,y,z)
    return parent?m.premultiply(parent):m
  }
  const ax=V(),ay=V(),az=V()
  function bone(a,b,scale){
    ay.subVectors(b,a)
    const len=ay.length()
    ay.divideScalar(len||1)
    az.crossVectors(across,ay).normalize().multiplyScalar(scale)
    ax.crossVectors(ay,az)
    return alloc().makeBasis(ax,ay.multiplyScalar(len),az).setPosition(a)
  }
  function batch(shape,mat=material,max=96){
    const mesh=new T.InstancedMesh(shape.geometry(),mat,max)
    mesh.frustumCulled=false
    mesh.castShadow=mesh.receiveShadow=mat===material
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    mesh.name='Sfera · fauna'
    scene.add(mesh)
    instances.push(mesh)
    return (m,col)=>{
      if(mesh.count>=max)return
      mesh.setMatrixAt(mesh.count,m)
      if(col)mesh.setColorAt(mesh.count,col)
      mesh.count++
    }
  }
  const shadowMat=new T.MeshBasicMaterial({color:0x170f18,transparent:true,opacity:.29,depthWrite:false,
    side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1})
  shadowMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 contact;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncontact = position.xz;')
    shader.fragmentShader='varying vec2 contact;\n'+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.12,1.,length(contact));')
  }
  const footprint=new Shape()
  footprint.ribbon([[-1,0,-1],[1,0,-1]],[[-1,0,1],[1,0,1]],0xffffff)
  const shadow=batch(footprint,shadowMat)
  function subject(id,radius){
    const obj={id,position:V(),radius}
    subjects.push(obj)
    return obj
  }
  function begin(s){
    next=0
    sun.value.copy(s.sun);beam.value=s.direct
    emission.value=1.46-.93*s.day
    for(const b of instances)b.count=0
  }
  function finish(){
    for(const b of instances){
      b.visible=!!b.count
      b.instanceMatrix.needsUpdate=true
      if(b.instanceColor)b.instanceColor.needsUpdate=true
    }
  }
  return {subject,begin,finish,batch,bone,pose,shadow,part:()=>new Shape()}
}
const russet=0xc97141, umber=0x63364a, ink=0x281e31, biscuit=0xf4bb6b, white=0xffefd0
const jade=0x54fbe1, honey=0xffb130, pearl=0xd3e6f1, iris=0x4c4f85, plum=0x362649

function veilorParts({batch}){
  const torso=new Shape(),neck=new Shape(),head=new Shape(),tail=new Shape()
  const upper=new Shape(),lower=new Shape(),hoof=new Shape()
  torso.tube([[0,0,-.8,.07,.12],[0,.004,-.68,.243,.335],[0,.035,-.5,.301,.369],
    [0,.006,-.22,.309,.337],[0,-.021,.07,.332,.391],[0,.014,.391,.32,.436],
    [0,0,.603,.252,.337],[0,.036,.714,.12,.18]],russet,13)
  torso.tube([[0,-.166,-.71,.071,.089],[0,-.217,-.45,.217,.11],[0,-.24,-.1,.231,.127],
    [0,-.274,.251,.284,.17],[0,-.15,.51,.245,.229],[0,.02,.72,.106,.144]],white,11)
  torso.tube([[0,.09,-.794,.077,.081],[0,.283,-.605,.134,.103],[0,.306,-.381,.16,.09],
    [0,.272,-.19,.137,.105],[0,.333,.161,.084,.08],[0,.407,.372,.073,.071],[0,.41,.51,.022,.025]],umber)
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const z=-.53+i*.142
      torso.tube([[.072*side,.308,z,.049],[.229*side,.253,z-.039,.038],
        [.297*side,.118,z-.059,.027],[.305*side,.01,z-.019,.005]],i%2?biscuit:white,6)
    }
    for(let i=0;i<5;i++)torso.egg(side*(.314-.012*cos(i)),.049+.044*sin(i*4),-.442+i*.117,.016,.027,.023,white,.12)
    torso.egg(.187*side,.011,.413,.163,.328,.213,russet)
    torso.egg(.176*side,.009,-.517,.173,.313,.216,russet)
  }
  neck.tube([[0,-.071,0,.267,.228],[0,.153,.104,.232,.253],[0,.319,.193,.186,.19],
    [0,.517,.234,.132,.135],[0,.677,.271,.129,.141]],russet,11)
  neck.tube([[0,-.085,.103,.192,.121],[0,.107,.26,.176,.12],[0,.291,.317,.128,.091],
    [0,.52,.31,.074,.082],[0,.667,.334,.077,.112]],white)
  for(let i=0;i<10;i++){
    const q=i/10
    neck.tube([[0,.03+.56*q,-.065+.241*q,.073],[0,.107+.56*q,-.214+.335*q,.051],
      [0,.167+.52*q,-.252+.361*q,.001]],i%2?umber:ink,6)
  }
  // A tapered bridge of the nose, two facial stripes, wet muzzle and irises.
  head.tube([[0,.033,-.169,.038,.089],[0,.053,-.088,.172,.191],[0,.054,.067,.19,.196],
    [0,.016,.163,.159,.148],[0,-.043,.312,.099,.095],[0,-.051,.401,.096,.084]],russet,12)
  head.tube([[0,-.03,-.114,.092,.073],[0,-.079,.044,.148,.096],[0,-.095,.237,.095,.067],
    [0,-.099,.364,.093,.055]],white)
  head.egg(0,-.026,.39,.11,.062,.067,ink)
  head.egg(0,.147,.148,.078,.064,.08,biscuit)
  head.egg(0,.154,.216,.037,.032,.011,jade,.82)
  for(const s of [-1,1]){
    head.egg(.169*s,.086,.126,.047,.057,.073,ink)
    head.egg(.193*s,.088,.148,.027,.043,.049,honey)
    head.egg(.207*s,.091,.16,.023,.034,.033,ink)
    head.egg(.219*s,.104,.175,.011,.012,.012,white,.74)
    head.tube([[.126*s,.166,.019,.032],[.174*s,.148,.133,.026],[.118*s,.052,.264,.007]],white,6)
    head.tube([[.143*s,.029,.057,.031],[.163*s,.011,.161,.019],[.077*s,-.067,.346,.012]],umber,6)
    head.tube([[.063*s,.089,-.042,.057,.072],[.239*s,.174,-.113,.069,.104],
      [.351*s,.21,-.112,.044,.08],[.43*s,.264,-.116,.003,.004]],russet)
    head.tube([[.109*s,.126,-.027,.034,.041],[.253*s,.178,-.042,.039,.076],
      [.36*s,.226,-.077,.002,.001]],umber)
    // Branches fork a second time at the tip and carry luminous growth plates.
    head.tube([[.071*s,.152,.012,.066],[.118*s,.345,-.091,.058],[.209*s,.51,-.186,.049],
      [.366*s,.633,-.247,.036,.036,biscuit],[.494*s,.794,-.25,.026,.026,jade,.81],
      [.526*s,.985,-.243,.003,.003,jade,1]],umber)
    for(const [a,b,c,d,e,f] of [[.135,.37,-.11,.299,.58,.052],[.211,.508,-.18,.264,.789,-.1],
      [.344,.627,-.24,.453,.739,-.439],[.405,.691,-.237,.393,.915,-.22]]){
      head.tube([[s*a,b,c,.037],[s*lerp(a,d,.78),lerp(b,e,.61),lerp(c,f,.74),.019,.019,jade,.89],
        [s*d,e,f,.004,.004,jade,1]],biscuit,6)
    }
  }
  tail.tube([[0,0,0,.077],[0,-.154,-.114,.065],[0,-.361,-.13,.035],
    [0,-.468,-.201,.089,.089,white],[0,-.591,-.224,.008,.008,biscuit]],umber)
  upper.tube([[0,0,0,.133],[0,.231,0,.148],[0,.494,0,.12],[0,.804,0,.065],[0,1,0,.057]],russet)
  upper.egg(0,.994,0,.067,.091,.068,umber)
  lower.tube([[0,0,0,.058],[0,.215,0,.054],[0,.52,0,.042,.042,umber],[0,.85,0,.035,.035,ink],
    [0,1,0,.049,.049,white]],umber,7)
  hoof.egg(0,.075,0,.052,.064,.054,white)
  for(const s of [-1,1])hoof.egg(.029*s,.05,.025,.034,.05,.087,ink)
  return {body:batch(torso),neck:batch(neck),head:batch(head),tail:batch(tail),
    upper:batch(upper),lower:batch(lower),hoof:batch(hoof)}
}

function plashParts({batch}){
  const body=new Shape(true),head=new Shape(true),tail=new Shape(),ear=new Shape()
  const thigh=new Shape(),foot=new Shape(),arm=new Shape()
  body.tube([[0,-.209,-.083,.12],[0,-.125,-.061,.213,.261],[0,.024,.002,.194,.237],
    [0,.214,.039,.151,.171],[0,.294,.062,.084,.115]],iris,12)
  body.egg(0,.008,.107,.155,.249,.148,pearl)
  body.egg(0,.119,.216,.077,.081,.026,jade,.51)
  head.egg(0,.023,.044,.234,.199,.22,iris)
  head.egg(0,-.036,.115,.208,.127,.174,pearl)
  head.egg(0,-.061,.285,.036,.021,.023,plum)
  head.egg(-.009,-.054,.306,.012,.004,.003,0xffb6bd,.2)
  for(let i=-1;i<=1;i++){
    head.egg(.033*i,.149-.019*abs(i),.215,.009,.011,.008,jade,.76)
  }
  for(const s of [-1,1]){
    head.egg(.134*s,.024,.192,.083,.088,.069,plum)
    head.egg(.14*s,.021,.209,.079,.08,.061,honey)
    head.egg(.149*s,.03,.226,.069,.067,.056,ink)
    head.egg(.143*s,.053,.278,.015,.017,.012,white,.9)
    head.egg(.17*s,.012,.277,.008,.009,.006,0xaef8ff,.45)
    head.tube([[0,-.079,.283,.003],[.021*s,-.09,.278,.0035],[.044*s,-.083,.277,.002]],plum,5)
    head.egg(.193*s,-.051,.153,.034,.028,.039,0xff826b)
    head.tube([[.16*s,.094,.17,.023],[.206*s,.107,.105,.012],[.236*s,.094,.011,.004]],jade,5,.81)
    for(let n=0;n<3;n++){
      head.tube([[.079*s,-.051,.255,.004],[.233*s,-.089+.037*n,.271,.003],[.306*s,-.084+.049*n,.184,.001]],white,4)
    }
  }
  ear.tube([[0,0,0,.051],[0,.142,0,.094,.047],[0,.306,-.018,.082,.045],
    [0,.44,-.048,.016,.021,plum]],iris)
  ear.tube([[0,.056,.021,.025],[0,.166,.038,.068,.017],[0,.314,.011,.048,.018],
    [0,.397,-.018,.006,.006,jade,.7]],0xfa9486,7)
  ear.egg(0,.42,-.043,.03,.055,.028,jade,.85)
  tail.tube([[0,0,0,.088],[0,-.051,-.219,.093],[0,.022,-.388,.091],
    [0,.111,-.544,.096,.096,jade,.25],[0,.161,-.679,.001,.001,pearl]],iris,9)
  thigh.egg(0,-.032,.008,.108,.19,.135,iris)
  foot.egg(0,.04,.049,.078,.048,.158,plum)
  for(const i of [-1,0,1])foot.egg(i*.033,.049,.183,.019,.026,.036,pearl)
  arm.tube([[0,0,0,.049],[0,-.117,.021,.043],[0,-.145,.146,.044,.044,pearl]],iris)
  return {body:batch(body),head:batch(head),ear:batch(ear),tail:batch(tail),arm:batch(arm),
    thigh:batch(thigh),foot:batch(foot)}
}
function obstacles(terrain,colliders){
  // Nearby obstacle buckets keep heading probes independent of the full valley size.
  const cells=new Map()
  const index=(x,z)=>Math.floor(x/8)*1024+Math.floor(z/8)
  for(const o of colliders){
    const r=o.r+5
    for(let x=Math.floor((o.x-r)/8);x<=Math.floor((o.x+r)/8);x++)
    for(let z=Math.floor((o.z-r)/8);z<=Math.floor((o.z+r)/8);z++){
      const k=x*1024+z
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(o)
    }
  }
  const occupied=(x,z,r)=>{
    const obstacles=cells.get(index(x,z))
    if(obstacles)for(const c of obstacles)if((x-c.x)**2+(z-c.z)**2<(c.r+r)**2)return true
    return false
  }
  function clearance(x,z){
    let y=terrain.height(x,z)+6.1
    const obstacles=cells.get(index(x,z))
    if(obstacles)for(const c of obstacles){
      if(c.top+2.7>y) {
        const d=hypot(x-c.x,z-c.z)
        y=Math.max(y,c.top+2.7-Math.max(0,d-c.r-1.5)*2.6)
      }
    }
    return y
  }
  return {occupied,clearance}
}

function createGroundLife(api,terrain,random,low,occupied){
  const {height,pools}=terrain
  const {pose,bone,subject,shadow}=api
  const herd=[],deer=veilorParts(api),plash=plashParts(api)
  function valid(an,x,z){
    const r=an.r
    if(occupied(x,z,r)||hypot(x-2.6,z-1)<r+1.24||hypot(x-13,z+20)<10||
      hypot(x+68,z+57)<7)return false
    for(const p of pools)if(hypot(x-p.x,z-p.z)<p.r+(an.small?1.3:2.2))return false
    // Nobody grazes on the railway.
    if((terrain.route?.near(x,z)?.d??99)<2.4+r)return false
    if(x>2.1&&x<10&&z< -2.5&&z> -14&&terrain.path(x,z)<1.12)return false
    if(abs(height(x-r,z)-height(x+r,z))>.98*r||abs(height(x,z+r)-height(x,z-r))>.98*r)return false
    for(const e of herd)if(e!==an && (e.x-x)**2+(e.z-z)**2<(e.r+r+.15)**2)return false
    return true
  }
  function add(x,z,yaw,scale,small=false){
    const ph=tau*random(),r=scale*(small?.315:.89)
    const a={x,z,scale,r,small,yaw,heading:yaw,ph,timer:2+6*random(),stride:ph,remaining:0,
      speed:0,watch:0,tilt:0,hop:null}
    for(let i=0;i<=110;i++){
      a.x=x+.57*Math.sqrt(i)*sin(i*2.4+ph)
      a.z=z+.57*Math.sqrt(i)*cos(i*2.4+ph)
      if(valid(a,a.x,a.z))break
      if(i===110)return
    }
    a.homeX=a.x; a.homeZ=a.z
    a.subject=subject(small?'plash':'veilor',small?.53*scale:scale*1.27)
    a.color=new T.Color().setRGB(.86+.17*random(),.81+.24*random(),.78+.26*random())
    herd.push(a)
  }
  add(-9.85,-12.81,1.12,1.096)
  add(-13.61,-14.9,.93,.77)
  add(-16.9,-11.8,-1.02,.94)
  for(const [x,z] of [[41,-47],[-38,-28],[16,56],[-52,-70],[65,10],[-77,16],[0,-90]]){
    for(let i=0;i<(low?2:3);i++)add(x+3.52*i-2,z-i*1.62,random()*tau,.714+.35*random())
  }
  for(const p of pools){
    const angle=p===pools[0]?-.94:2.48
    for(let i=0;i<(low?3:4);i++){
      const a=angle+i*1.42
      add(p.x+sin(a)*(p.r+1.93),p.z+cos(a)*(p.r+1.93),-a,.87+random()*.29,true)
    }
  }

  // Scattered families reward excursions away from the central trail network.
  for(let i=0;i<19;i++){
    const angle=2.4*i+random()*.28,dist=118+random()*212
    const x=sin(angle)*dist,z=cos(angle)*dist
    add(x,z,angle,.89+.2*random())
    add(x+3.6,z+1.1,angle+.41,.68+.22*random())
  }
  const wrap=a=>atan2(sin(a),cos(a))
  function decide(a,escape,bearing){
    const home=hypot(a.x-a.homeX,a.z-a.homeZ)
    const homeward=atan2(a.homeX-a.x,a.homeZ-a.z)
    const dir=escape?bearing+PI:home>(a.small?2.1:3.3)?homeward:a.yaw
    const length=(a.small?.78:2.29)*(.76+random()*.86)*(escape?1.41:1)
    for(let i=0;i<13;i++){
      const h=dir+(random()-.5)*Math.min(tau,.91+i*.62)
      let ok=true
      for(let d=.4;d<length+.4;d+=.4){
        const x=a.x+sin(h)*Math.min(d,length),z=a.z+cos(h)*Math.min(d,length)
        if(!valid(a,x,z)){ok=false;break}
      }
      if(!ok)continue
      a.heading=h
      a.remaining=length
      a.timer=(a.small?1.65:6)*(.53+random())
      return
    }
    a.timer=.6+random()*.67
  }
  function move(a,s,dt){
    const dx=s.camera.position.x-a.x,dz=s.camera.position.z-a.z
    const dist=hypot(dx,dz),bearing=atan2(dx,dz)
    const escape=dist<(a.small?1.93:3.57)
    if(dist>94){
      a.subject.position.set(a.x,height(a.x,a.z)+a.scale*(a.small?.54:1.33),a.z)
      return
    }
    const attention=1-smoothstep(dist,2.4,a.small?5.8:10)
    const g=clamp(s.weight,1.6,9),rate=Math.sqrt(g/4.2)
    if(a.hop){
      const h=a.hop
      h.elapsed+=dt
      const u=Math.min(1,h.elapsed/h.duration), arc=u*(1-u)
      a.x=lerp(h.x,h.nextX,u)-.5*h.ax*arc*h.duration*h.duration
      a.z=lerp(h.z,h.nextZ,u)-.5*h.az*arc*h.duration*h.duration
      a.lift=Math.max(0,lerp(h.y,h.nextY,u)+.5*h.g*arc*h.duration*h.duration-height(a.x,a.z))
      if(u>=1){a.hop=null;a.timer=escape?.06:a.timer}
    }else{
      a.lift=0
      if(a.remaining<=0){
        a.timer-=dt*rate
        if(a.timer<=0||escape&&a.timer>.48)decide(a,escape,bearing)
      }
      const turn=wrap(a.heading-a.yaw)
      a.yaw+=clamp(turn,-1,1)*Math.min(1,dt*(a.small?6:2.75))
      if(a.small){
        if(a.remaining>0&&abs(turn)<.34){
          const x=a.x+a.remaining*sin(a.yaw),z=a.z+a.remaining*cos(a.yaw)
          const y=height(a.x,a.z),nextY=height(x,z)
          const kick=escape?2.17:1.67
          const duration=(kick+Math.sqrt(Math.max(.32,kick*kick-2*g*(nextY-y))))/g
          if(valid(a,x,z))a.hop={x:a.x,z:a.z,y,nextX:x,nextZ:z,nextY,elapsed:0,
            ax:g*s.down.x,az:g*s.down.z,g,duration}
          a.remaining=0
        }
      }else{
        const speed=a.remaining>0&&abs(turn)<.53?(escape?1.94:.70)*a.scale*rate:0
        a.speed=damp(a.speed,speed,5.7,dt)
        const step=Math.min(a.speed*dt,a.remaining)
        if(step){
          const x=a.x+step*sin(a.yaw),z=a.z+step*cos(a.yaw)
          if(valid(a,x,z)){
            a.x=x; a.z=z
            a.stride+=step/(a.scale*1.34)
            a.remaining-=step
          }else a.remaining=0
        }
      }
    }
    a.watch=damp(a.watch,attention,3.2,dt)
    a.tilt=damp(a.tilt,lerp(.25*sin(1.22*s.time+a.ph),clamp(wrap(bearing-a.yaw),-.98,.98),a.watch),4.4,dt)
    const x=a.x,z=a.z,y=height(x,z),sc=a.scale
    a.subject.position.set(x,y+sc*(a.small?.54:1.33)+a.lift,z)
    if(dist>(a.small?(low?20:35):(low?44:67)))return
    const d=.53*a.r
    const dxh=atan2(height(x+d,z)-height(x-d,z),2*d)
    const dzh=atan2(height(x,z-d)-height(x,z+d),2*d)
    const contact=pose(null,x,y+.035,z,dzh,0,dxh)
    if(dist<28){
      const r=sc*(a.small?.35:.66)/(1+a.lift)
      shadow(pose(contact,0,0,0,0,a.yaw,0,r,r,r*1.44))
    }
    const lean=clamp((s.down.z*sin(a.yaw)-s.down.x*cos(a.yaw))*.53,-.18,.18)
    const pitch=clamp(dzh*cos(a.yaw)-dxh*sin(a.yaw),-.35,.35)
    const root=pose(null,x,y,z,0,a.yaw,0,sc)
    if(a.small)drawPlash(a,s,root,lean,pitch)
    else drawVeilor(a,s,root,lean,pitch)
  }

  function drawPlash(a,s,root,lean,pitch){
    const t=s.time,ph=a.ph
    const f=a.hop?a.hop.elapsed/a.hop.duration:0
    const jump=sin(PI*f),squash=(a.hop?cos(2*PI*f):0)*.022
    const breath=.017*sin(t*4.8+ph)
    const crouch=.078*s.rain
    const center=pose(root,0,.324+breath+a.lift/a.scale-squash-crouch,0,
      pitch+.062+.26*jump,.19*a.tilt,lean)
    plash.body(center,a.color)
    const head=pose(center,0,.295,.084,-.123-.34*a.watch+.079*sin(t*2+ph),a.tilt,.096*sin(t*2.3+ph))
    plash.head(head,a.color)
    plash.tail(pose(center,0,-.053,-.197,-.12+.153*cos(3*t+ph)+jump*.54,.34*sin(2.4*t+ph),0),a.color)
    for(const i of [-1,1]){
      const twitch=sin(13*t+i)*Math.max(0,cos(.9*t+ph+i))**16
      plash.ear(pose(head,.123*i,.129,-.024,-.53+.37*a.watch-.57*jump+
        .067*sin(4*t+ph+i)+.15*twitch-.023*s.wind,.21*i,i*(-.25-.12*sin(t+ph+i)-.36*s.rain)),a.color)
      plash.thigh(pose(center,.152*i,-.095,.031,.36+.43*jump,0,.13*i),a.color)
      plash.foot(pose(root,.145*i,.012+a.lift/a.scale,-.039-.12*jump,pitch-.34*jump,0,0))
      plash.arm(pose(center,.145*i,.108,.091,.29+.21*sin(t*3+i+ph)-.5*jump,0,.12*i))
    }
  }

  const origin=V(),end=V(),middle=V(),axis=V(),dir=V()
  function drawVeilor(a,s,root,lean,pitch){
    const t=s.time,ph=a.ph
    const moving=clamp(a.speed/.64,0,1)
    const body=pose(root,0,1.25+.018*sin(t*2.14+ph)+.042*moving*cos(a.stride*2*tau),0,
      pitch+.018*sin(a.stride*tau)*moving,0,lean+.031*moving*sin(a.stride*tau))
    deer.body(body,a.color)
    deer.tail(pose(body,0,.138,-.778,-.063+.091*sin(t*2+ph),.59*sin(t*2.5+ph),0),a.color)
    const graze=smoothstep(sin(.401*t+ph),.48,.95)*(1-moving)*(1-a.watch)
    const neck=pose(body,0,.091,.448,.035+.063*sin(t*1.64+ph)+graze*1.94-.089*a.watch,a.tilt*.57,0)
    const head=pose(neck,0,.657,.302,.112+.046*sin(t*3.51+ph)-.71*graze-.113*a.watch,a.tilt*.57,.061*sin(.783*t+ph))
    deer.neck(neck,a.color)
    deer.head(head,a.color)
    // Phase-offset walk. In stance the footprint travels backwards exactly at body
    // speed. During swing each hoof clears the terrain and returns to heel strike.
    for(const i of [-1,1])for(const front of [-1,1]){
      const u=(a.stride+(i===1?.51:0)+(front===1?.23:0))%1
      const swing=clamp((u-.61)/.39,0,1)
      const stride=u<.61?(.305-u)*1.34:(smoothstep(swing,0,1)-.5)*.8174
      const lift=.165*sin(PI*swing)*moving
      const reach=lerp(.068*i*front,stride,moving)
      origin.set(i*.177,-.033,front*.463-.045).applyMatrix4(body)
      end.set(i*.211,0,front*.464-.05+reach).applyMatrix4(root)
      const floor=height(end.x,end.z)
      end.y=floor+a.scale*(.103+lift)
      dir.subVectors(end,origin)
      const bend=clamp(Math.sqrt(Math.max(0,1.33**2-dir.lengthSq()/a.scale**2))*.355,.053,.36)
      axis.set(cos(a.yaw),0,-sin(a.yaw)).cross(dir).normalize()
      middle.lerpVectors(origin,end,.52).addScaledVector(axis,-front*bend*a.scale)
      deer.upper(bone(origin,middle,a.scale*(front===1?.89:1.12)),a.color)
      deer.lower(bone(middle,end,a.scale),a.color)
      deer.hoof(pose(null,end.x,floor+a.scale*lift,end.z,.24*sin(swing*PI*2)*moving,a.yaw,0,a.scale))
    }
  }
  return (s,dt)=>{for(const a of herd)move(a,s,dt)}
}

export function createWildlife(scene,terrain,seed,low=false,colliders=terrain.colliders){
  const subjects=[],api=createBatches(scene,subjects)
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const {occupied,clearance}=obstacles(terrain,colliders)
  const flight=createFlight(api,terrain,random,low,clearance)
  const ground=createGroundLife(api,terrain,random,low,occupied)
  const manta=createManta(scene,terrain,low)
  subjects.push(manta.subject)
  return {subjects,update(s,dt,afterFlight){
    manta.update(s,dt)
    afterFlight?.(dt)
    api.begin(s)
    flight(s,dt)
    ground(s,dt)
    api.finish()
  }}
}
