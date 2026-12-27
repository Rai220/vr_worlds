import {hullMaterial,polarGlass} from './surfaces.js'
import { explorer } from './astronaut.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const PI = Math.PI, TAU = PI*2, V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const Y = V(0,1,0), south = V(0,-1,0)
export const palette = {white:0xeee7d9,bone:0xc4c1b8,steel:0x55636a,ink:0x232d36,rubber:0x131923,copper:0xbb592b,orange:0xf77b30,yellow:0xeab146,
  lamp:{color:0xffd78f},ice:{color:0x8ef3ff},red:{color:0xff6332}}
const white = 0xeee7d9, bone = 0xc4c1b8, steel = 0x55636a, ink = 0x232d36, rubber = 0x131923
const copper = 0xbb592b, orange = 0xf77b30, yellow = 0xeab146
const glass = {color:0x365870}, lamp = {color:0xffd78f}, ice = {color:0x8ef3ff}, red = {color:0xff6332}
const boxGeometry = new T.BoxGeometry()
const sphereGeometry = new T.SphereGeometry(1,12,8)
const pipeGeometry = new T.CylinderGeometry(1,1,1,6)

// Bake each site into a few meshes. Only moving parts keep their own transforms.
export function builder(parent, materials) {
  const bins = new Map()
  let frame = new T.Matrix4()
  function pose(x,y,z,rot,scale=V(1,1,1)) {
    const q = Array.isArray(rot) ? new T.Quaternion().setFromEuler(new T.Euler(...rot)) : rot || new T.Quaternion()
    return new T.Matrix4().compose(V(x,y,z),q,scale)
  }
  function at(x,y,z,rot,fn,scale=1) {
    const prev = frame
    frame = prev.clone().multiply(pose(x,y,z,rot,V(scale,scale,scale)))
    fn()
    frame = prev
  }
  function add(c, geometry, x=0,y=0,z=0, rot, scale) {
    const m = c===glass ? materials.glass : c.color ? materials.light : materials.hull
    const geo = geometry.applyMatrix4(frame.clone().multiply(pose(x,y,z,rot,scale)))
    const count = geo.attributes.position.count
    if(!geo.index) geo.setIndex(Array.from({length:count},(_,i)=>i))
    const color = new T.Color(c.color ?? c), a = new Float32Array(3*count)
    for (let i=0;i<count;i++) color.toArray(a,3*i)
    if(c===glass && geo.type==='BoxGeometry'){
      const uv=geo.attributes.uv
      for(let i=0;i<count;i++) uv.setX(i,.102+.046*uv.getX(i))
    }
    geo.setAttribute('color',new T.BufferAttribute(a,3))
    if (!bins.has(m)) bins.set(m,[])
    bins.get(m).push(geo)
  }
  function box(c,x,y,z,w,h,d,rot) {
    add(c,boxGeometry.clone(),x,y,z,rot,V(w,h,d))
  }
  function ball(c,x,y,z,w,h=w,d=w,rot) {
    add(c,sphereGeometry.clone(),x,y,z,rot,V(w,h,d))
  }
  function tube(c,a,b,r) {
    const delta = V(...b).sub(V(...a)), len = delta.length()
    const q = new T.Quaternion().setFromUnitVectors(Y,delta.normalize())
    add(c,pipeGeometry.clone(),(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,q,V(r,len,r))
  }
  function cyl(c,x,y,z,r,h,n=16,top=r,rot) {
    add(c,new T.CylinderGeometry(top,r,h,n),x,y,z,rot)
  }
  function ring(c,x,y,z,r,thickness,rot=[PI/2,0,0],n=24) {
    add(c,new T.TorusGeometry(r,thickness,6,n),x,y,z,rot)
  }
  function shell(c,pts,n=40) {
    add(c,new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),n))
  }
  function cable(c,a,b,sag,r=.018) {
    let prev = a
    for(let i=1; i<=10; i++){
      const t = i/10
      const next = a.map((v,j)=>v+(b[j]-v)*t-(j===1 ? sag*4*t*(1-t) : 0))
      tube(c,prev,next,r)
      prev = next
    }
  }
  function finish() {
    for (const [material,geometries] of bins) {
      const mesh = new T.Mesh(mergeGeometries(geometries),material)
      mesh.castShadow = mesh.receiveShadow = material !== materials.light
      parent.add(mesh)
      for (const geo of geometries) geo.dispose()
    }
    bins.clear()
  }
  return {at,add,box,ball,tube,cyl,ring,shell,cable,finish}
}

function dish(b,scale=1) {
  const {at,cyl,tube,shell,ball} = b
  at(0,0,0,[1.06,.06,-.19],()=>{
    shell(white,[[0,-.17],[.45,-.11],[.95,.09],[1.25,.31],[1.25,.38],[.95,.17],[.45,-.04],[0,-.1]],28)
    cyl(steel,0,-.27,0,.32,.36)
    for(let i=0;i<4;i++) at(0,0,0,[0,i*PI/2,0],()=>tube(ink,[0,.24,1.09],[0,.92,0],.022))
    cyl(orange,0,.87,0,.11,.26)
    ball(lamp,0,1.02,0,.06)
  },scale)
}

function habitat(b,index) {
  const {at,box,cyl,shell,tube,ball,ring} = b
  const accent = [orange,0xc25831,0x5a9198][index]
  cyl(ink,0,.07,0,2.75,1.2,24)
  for(let i=0;i<10;i++) at(0,0,0,[0,i*TAU/10,0],()=>{
    cyl(ink,0,-.02,3.1,.33,.31,8,.26)
    cyl(steel,0,.41,3.1,.18,.65,8)
    cyl(accent,0,.31,3.1,.21,.14,8)
    tube(steel,[0,.15,3.1],[0,.88,3.57],.095)
  })
  shell(bone,[[2.54,.45],[3.31,.54],[3.76,.91],[3.83,1.21]])
  shell(white,[[3.83,1.21],[3.81,1.65],[3.68,1.91],[3.4,1.98]])
  cyl(steel,0,1.91,0,3.73,.14,40)
  cyl(accent,0,1.23,0,3.842,.18,40)
  // Slanted continuous observation windows and mullions.
  cyl(glass,0,2.655,0,3.59,1.38,40,3.91)
  cyl(ink,0,3.35,0,3.98,.18,40)
  for(let i=0;i<20;i++) at(0,0,0,[0,i*TAU/20,0],()=>{
    const main = i%4===2
    box(steel,0,2.64,3.76,main?.32:.06,1.52,.11,[.23,0,0])
    if (main) {
      box(white,0,2.64,3.86,.27,1.66,.19,[.23,0,0])
      box(accent,0,2.3,3.9,.155,.27,.05,[.23,0,0])
    }
    if (i%5!==4) box(lamp,0,3.16,3.89,.91,.039,.052)
    if (i%2===1) {
      box(steel,0,1.54,3.803,.56,.19,.043)
      for(let k=-2;k<=2;k++) box(ink,k*.096,1.54,3.828,.051,.146,.03)
    }
    if (i%2===0) {
      tube(bone,[0,3.86,4.05],[0,4.52,3.3],.034)
      tube(bone,[0,4.52,3.3],[0,5.02,1.95],.034)
    }
  })
  shell(white,[[3.86,3.39],[4.24,3.44],[4.19,3.71],[4.05,3.9],[3.3,4.53],[1.94,5],[.98,5.12],[0,5.12]])
  shell(accent,[[4.238,3.52],[4.21,3.67]])
  cyl(steel,0,5.11,0,1.12,.14,28)
  cyl(white,0,5.24,0,.94,.15,28,.81)
  for(const s of [-1,1]) {
    cyl(ink,s*.68,5.43,0,.105,.32,8)
    cyl(bone,s*.68,5.88,0,.026,.68+s*.25,6)
    ball(red,s*.68,6.23+s*.125,0,.061)
  }
  if(index===1) at(0,5.61,0,[0,-1.1,0],()=>dish(b,.88))

  // Individual radiator fins, a rain gutter and status strobes around the dome.
  for(let j=0;j<20;j++)at(0,0,0,[0,TAU*j/20,0],()=>{
    const tone=j%5===2?accent:bone
    box(tone,0,3.613,4.207,1.23,.074,.062)
    for(const s of [-1,1])box(ink,.567*s,3.611,4.243,.032,.082,.015)
    box(ink,0,3.871,4.074,.79,.119,.061,[.68,0,0])
    for(let k=-3;k<=3;k++)box(steel,.106*k,3.899,4.101,.033,.119,.034,[.68,0,0])
    box(j%5===0?ice:lamp,-.44,3.38,3.97,.18,.059,.04)
    box(steel,0,1.083,3.798,.60,.149,.052)
    box(ink,0,1.083,3.829,.50,.079,.015)
    for(let k=0;k<3;k++)box(k===0?ice:lamp,.069*k-.177,1.083,3.84,.046,.019,.011)
  })
  // Sealed hatch, stairs and handrails.
  box(steel,0,2.02,3.81,1.84,2.86,.59)
  box(ink,0,2.07,4.11,1.58,2.68,.13)
  for(const s of [-1,1]) {
    box(white,s*.33,2.06,4.185,.625,2.34,.085)
    box(accent,s*.33,1.48,4.233,.625,.15,.026)
    box(ink,s*.33,2.51,4.233,.37,.57,.04)
    box(glass,s*.33,2.51,4.257,.32,.51,.026)
    box(accent,s*.89,2.025,4.08,.18,2.22,.27)
    box(ice,s*.89,2.64,4.222,.069,.65,.035)
    box(steel,s*.69,2.08,4.265,.2,.35,.15)
    box(ice,s*.69,2.13,4.343,.12,.07,.018)
    tube(steel,[s*.94,.77,4.37],[s*.94,1.72,4.37],.042)
    tube(steel,[s*.94,.12,5.62],[s*.94,1.03,5.62],.042)
    tube(bone,[s*.94,1.72,4.37],[s*.94,1.03,5.62],.046)
  }
  box(white,0,3.44,4.04,2.41,.165,1.02)
  box(lamp,0,3.34,4.42,1.81,.05,.13)
  for(let i=0;i<5;i++){
    const h=.85-.17*i
    box(steel,0,h/2,4.29+.318*i,1.81,h,.325)
    box(bone,0,h,4.29+.318*i,1.83,.041,.34)
    box(yellow,0,h-.023,4.47+.318*i,1.81,.041,.027)
  }
}

function tower(b) {
  const {at,tube,cyl,box,cable} = b
  cyl(steel,0,.34,0,1.02,1.24,8,.86)
  cyl(copper,0,.94,0,.85,.42,8)
  for(let i=0;i<3;i++) at(0,0,0,[0,i*TAU/3,0],()=>{
    tube(white,[0,.98,.79],[0,9.3,.27],.071)
    for(let j=0;j<8;j++){
      const r=.79-.065*j
      tube(steel,[0,1+j,r],[(r-.065)*.866,j+2,-.5*(r-.065)],.04)
      tube(bone,[0,1+j,r],[r*.866,j+1,-.5*r],.041)
    }
  })
  for(let i=0;i<2;i++) {
    cyl(ink,0,6.04+i*3.15,0,.84,.2,12)
    cyl(orange,0,6.22+i*3.15,0,.76,.21,12)
  }
  at(.36,6.84,.64,[0,.63,0],()=>dish(b,1.05))
  at(-.52,9.7,.34,[0,-1.19,0],()=>dish(b,.81))
  cyl(white,0,10,0,.23,1.74,12,.17)
  cyl(orange,0,11.1,0,.134,1.31,8,.09)
  cyl(steel,0,12.04,0,.06,1.25,8)
  cyl(white,0,12.81,0,.035,1.47,8)
  for(let i=-1;i<=1;i++){
    box(steel,0,10.3+i*.28,0,1.28-i*.23,.044,.044)
  }
  cable(ink,[0,8,0],[2.35,3.85,6.88],1.5,.026)
  cable(ink,[0,6.15,0],[-4.5,5.24,3.98],1.3,.022)
  cable(ink,[0,7.85,0],[3.82,0,-.57],.65,.021)
}

function rover(b) {
  const {at,cyl,box,tube,ball} = b
  box(steel,0,.64,0,1.55,.38,3.32)
  box(white,0,1,0,1.93,.62,3.75)
  box(orange,0,1.26,0,1.98,.13,3.79)
  box(ink,0,1.72,.68,1.83,.87,1.76)
  box(glass,0,1.76,.73,1.88,.67,1.83)
  box(white,0,2.15,.68,2.05,.19,2)
  for(const s of [-1,1]){
    for(const k of [-1,1]) box(bone,s*.94,1.72,.73+k*.914,.102,.85,.12)
    box(steel,s*.87,1.49,-1.08,.08,.42,1.51)
    box(lamp,s*.68,1.13,1.91,.41,.15,.07)
    box(red,s*.68,1.13,-1.91,.41,.15,.07)
    box(ink,s*1.01,1.01,.83,.11,.13,.51)
    tube(steel,[s*.92,1.89,1.42],[s*1.23,1.89,1.42],.035)
    box(ink,s*1.23,1.89,1.42,.105,.243,.08)
    for(const z of [-1.23,0,1.23]) at(s*1.07,.52,z,[0,0,-s*PI/2],()=>{
      cyl(rubber,0,0,0,.524,.41,16)
      cyl(steel,0,.21,0,.365,.076,12)
      cyl(bone,0,.26,0,.27,.056,8)
      cyl(orange,0,.29,0,.146,.053,8)
      for(let i=0;i<16;i++) at(0,0,0,[0,i*PI/8,0],()=>box(ink,0,0,.516,.105,.41,.046))
    })
  }
  for(let i=-1;i<=1;i++) {
    cyl(i===-1?orange:bone,i*.52,1.61,-1.02,.24,.57,12)
    cyl(steel,i*.52,1.93,-1.02,.145,.09,10)
  }
  box(steel,0,2.29,1.33,1.61,.13,.14)
  box(lamp,0,2.29,1.41,1.54,.084,.06)
  cyl(steel,.7,2.74,0,.02,1.27,6)
  ball(red,.7,3.39,0,.05)
}

export function group(parent,x=0,y=0,z=0,yaw=0) {
  const g = new T.Group()
  g.position.set(x,y,z)
  g.rotation.y = yaw
  parent.add(g)
  return g
}

// A suspended weight and scale make the changing direction visible from shore.
function survey(parent,mats) {
  const b = builder(parent,mats)
  const {box,at,cyl,tube,ball,ring} = b
  for(let i=0;i<3;i++) at(0,0,0,[0,PI+i*TAU/3,0],()=>{
    cyl(steel,0,.07,1.59,.23,.33,8,.14)
    tube(orange,[0,.14,1.59],[0,1.54,.74],.083)
    tube(steel,[0,1.4,.83],[0,2.99,0],.065)
  })
  cyl(ink,0,2.97,0,.29,.36,10)
  cyl(white,0,3.14,0,.39,.1)
  cyl(orange,0,3.29,0,.15,.23,10)
  ball(lamp,0,3.41,0,.089)
  tube(steel,[0,2.91,0],[0,2.91,.75],.075)
  box(white,0,2.91,.75,.57,.24,.25)
  ring(ink,0,1.76,.75,1.16,.053,[0,0,0],64)
  for(let i=-10;i<=10;i++) at(0,1.76,.75,[0,0,i*PI/36],()=>{
    const major = i%3===0
    box(major?lamp:bone,0,-1.101,0,.021,major?.18:.11,.05)
  })
  box(steel,.89,1.05,1.01,.54,.27,.13)
  for(let i=0;i<7;i++) box(i<4?ice:lamp,.68+.064*i,1.03,1.08,.041,.07+.02*i,.03)
  b.finish()
  const pendulum = group(parent,0,2.83,.75)
  const bob = builder(pendulum,mats)
  bob.cyl(white,0,-.88,0,.017,1.82,6)
  bob.cyl(orange,0,-1.745,0,.152,.31,12,.055)
  bob.cyl(steel,0,-1.92,0,.04,.19,12,.145)
  bob.ball(ice,0,-2.018,0,.048)
  bob.finish()
  const local=V(), direction=south.clone(), speed=V()
  let prev=null
  return state=>{
    local.copy(state.down).applyAxisAngle(Y,-parent.rotation.y)
    if(prev===null)direction.copy(local)
    // Tangent component of gravity drives the two-metre plumb bob.
    // Enforce the fixed string length and remove radial velocity.
    const dt=Math.min(.075,state.time-(prev??state.time))
    prev=state.time
    speed.addScaledVector(local,state.weight*dt/2).multiplyScalar(Math.exp(-1.14*dt))
    speed.addScaledVector(direction,-speed.dot(direction))
    direction.addScaledVector(speed,dt).normalize()
    pendulum.quaternion.setFromUnitVectors(south,direction)
  }
}

function contactShadow() {
  const size=32, bytes=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const u=(x+.5)/16-1, v=(y+.5)/16-1
    bytes[4*(x+y*size)+3]=211*Math.max(0,1-u*u-v*v)**2
  }
  const map=new T.DataTexture(bytes,size,size)
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
}

// One wrap of the cylinder corresponds to twenty bays. Different shutters
// and lit rooms are visible through the tinted observation strip at night.
function glazing(seed) {
  const w=640,h=40
  const pane=new Uint8ClampedArray(w*h*4), light=new Uint8ClampedArray(w*h*4)
  for(let x=0;x<w;x++) for(let y=0;y<h;y++){
    const k=(y*w+x)*4, j=x>>5, u=(x%32)/32,v=y/h
    const intensity=.35+.32*v+.35*Math.exp(-((v-.67)**2)*66)+.06*Math.sin(x*.083)
    const glint=(u+.38*v)%1<.13 ? 1.26 : 1
    pane.set([225*intensity,247*intensity*glint,254*intensity*glint,255],k)
    const on=((seed+7*j)%11)>3
    const shutter=v<.26+.16*Math.sin(j*1.64)&&u<.7
    const screen=v>.29&&v<.44&&u>.78&&j%2===1
    const lamp=on ? (shutter?.13:.46+v*.61) : .036
    light.set(screen ? [39,168,200,255] : [246*lamp,129*lamp,42*lamp,255],k)
  }
  function texture(data) {
    const tex=new T.DataTexture(new Uint8Array(data.buffer),w,h)
    tex.magFilter=T.LinearFilter
    tex.minFilter=T.LinearMipmapLinearFilter
    tex.generateMipmaps=tex.needsUpdate=true
    return tex
  }
  return new T.MeshPhongMaterial({vertexColors:true,shininess:75,specular:0x9abbc3,
    map:texture(pane),emissiveMap:texture(light),emissive:0xffffff})
}

export function createSettlement(scene,terrain,seed) {
  const colliders = [], animators = []
  const mats = {
    contact:contactShadow(),
    hull:hullMaterial(),
    glass:glazing(seed),
    light:new T.MeshBasicMaterial({vertexColors:true}),
  }
  animators.push(polarGlass(mats.glass))
  function site(x,z,yaw) {
    return group(scene,x,terrain.height(x,z),z,yaw)
  }
  function block(parent,x,z,r,height=3) {
    const p = V(x,0,z).applyAxisAngle(Y,parent.rotation.y).add(parent.position)
    colliders.push({x:p.x,z:p.z,r,top:p.y+height})
  }
  const base = site(13,-20,-.45)
  const b = builder(base,mats)
  const pods = [[0,-1.46,1,0],[-6.34,.86,.691,-.32],[6.48,1.12,.723,.27]]
  pods.forEach(([x,z,s,a],i)=>{
    b.at(x,0,z,[0,a,0],()=>habitat(b,i),s)
    block(base,x,z,3.84*s,5.7*s)
    block(base,x+Math.sin(a)*4.59*s,z+Math.cos(a)*4.59*s,1.16*s,1.14*s)
    if(i){
      const angle = Math.atan2(x,z+1.46)
      b.at(0,0,-1.46,[0,angle,0],()=>{
        b.box(steel,0,1.44,4.25,1.68,2.21,2.2)
        for(let j=0;j<5;j++) b.box(j===2?orange:white,0,1.44,3.81+j*.24,1.79,2.32,.153)
      })
      block(base,.58*x,-1.46+.58*(z+1.46),.9)
    }
  })
  b.at(4.5,0,-5.76,null,()=>tower(b))
  block(base,4.5,-5.76,1.01,13.56)
  b.finish()
  const porch=new T.PointLight(0xffb34d,0,7,1.75)
  porch.position.set(0,2.88,3.59)
  base.add(porch)
  animators.push(state=>{porch.intensity=(1-state.day)*15})
  const blink = new T.Mesh(new T.SphereGeometry(.083,8,6),new T.MeshBasicMaterial({color:0xff5030}))
  blink.position.set(4.5,13.56,-5.76)
  base.add(blink)
  animators.push(state=>blink.scale.setScalar(.64+Math.pow(.5+.5*Math.sin(state.time*4),12)*1.26))
  const outpost=site(-68,-57,.86)
  const o = builder(outpost,mats)
  o.at(-1.74,0,-1.32,[0,-.11,0],()=>habitat(o,1),.784)
  block(outpost,-1.74,-1.32,3.01,4.47)
  block(outpost,-2.17,2.24,.95,.94)
  o.at(2.86,0,1.94,[0,.29,0],()=>rover(o))
  for(const i of [-1,0,1]) block(outpost,2.86+.29*i,1.94+.96*i,1.16,2.37)
  o.finish()
  for(const [x,z,yaw] of [[54,39,.94],[27,87,-1.86]]){
    const station = site(x,z,yaw)
    animators.push(survey(station,mats))
    block(station,0,0,1.34,3.3)
  }
  for(let role=0;role<3;role++)animators.push(explorer(group(scene),terrain,role,mats.contact,colliders))
  return {colliders,mats,update(state){
    for(const animate of animators) animate(state)
    mats.glass.emissiveIntensity=.022+1.36*(1-state.day)
    mats.light.color.setScalar(1.25+2.7*(1-state.day))
  }}
}
