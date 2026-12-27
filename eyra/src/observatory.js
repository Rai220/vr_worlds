// The orbital observatory is built in metres. Only the two centrifuges move.
// Tubes, pressure vessels, cooling fins, glass and luminous ports are batched.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=(...p)=>new T.Vector3(...p),pi=Math.PI,tau=pi*2
const pale=0xd1d8d9,white=0xf5f2e3,panel=0x56738a,iron=0x243042,seal=0x101925
const copper=0xbd6333,amber=0xe49242,night=0x1c2e61,cyan=0x78f7ff,lit=0xffbc62
const box=new T.BoxGeometry(),up=V(0,1,0),q=new T.Quaternion()
function hull(parent){
  const pieces=[]
  function put(geo,p,c,rot,bright=0){
    if(rot)geo.applyQuaternion(rot)
    geo.translate(...p)
    if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
    const rgb=new T.Color(c),col=[],em=[]
    for(let i=0;i<geo.attributes.position.count;i++){
      col.push(rgb.r,rgb.g,rgb.b)
      em.push(bright)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
    geo.setAttribute('shine',new T.Float32BufferAttribute(em,1))
    pieces.push(geo)
  }
  function brick(x,y,z,w,h,d,c,angle=0,e=0){
    put(box.clone().scale(w,h,d),[x,y,z],c,q.setFromAxisAngle(V(0,0,1),angle),e)
  }
  function barrel(z,r,h,c,tip=r,x=0,y=0){
    put(new T.CylinderGeometry(tip,r,h,32).rotateX(pi/2),[x,y,z],c)
  }
  function tube(a,b,r,c){
    const axis=V(...b).sub(V(...a)),p=V(...a).addScaledVector(axis,.5)
    put(new T.CylinderGeometry(r,r,axis.length(),6),p.toArray(),c,q.setFromUnitVectors(up,axis.normalize()))
  }
  function hoop(z,r,w,c,e=0){
    put(new T.TorusGeometry(r,w,7,96),[0,0,z],c,null,e)
  }
  function finish(){
    const g=mergeGeometries(pieces)
    for(const geo of pieces)geo.dispose()
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.36})
    mat.onBeforeCompile=sh=>{
      sh.vertexShader='attribute float shine;varying float lamp;varying vec3 p;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\np=position;lamp=shine;')
      sh.fragmentShader='varying float lamp;varying vec3 p;\n'+sh.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec3 line=abs(fract(p*vec3(.82,.94,.61))-.5);
          float seam=smoothstep(.465,.49,max(max(line.x,line.y),line.z));
          diffuseColor.rgb*=1.-.26*seam;
        `)
        .replace('#include <opaque_fragment>',`
          float fres=pow(max(0.,1.-dot(normal,normalize(vViewPosition))),4.);
          outgoingLight+=diffuseColor.rgb*lamp+vec3(.11,.23,.42)*fres;
          #include <opaque_fragment>`)
    }
    const mesh=new T.Mesh(g,mat)
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
  }
  return {brick,barrel,tube,hoop,finish}
}
function wheel(parent,r,side){
  const mount=new T.Group()
  mount.position.z=side>0?8:-12
  parent.add(mount)
  const {hoop,barrel,brick,tube,finish}=hull(mount)
  for(const k of [-1,1]){
    hoop(k*1.92,r,1.13,panel)
    hoop(k*2.92,r,.34,white)
    hoop(k*3.18,r-.46,.12,side>0?cyan:lit,2.9)
    hoop(k*2.5,r-3.27,.64,iron)
  }
  hoop(0,r-3.18,1.19,seal)
  barrel(0,6.8,5,panel)
  barrel(0,7.08,1,white)
  for(let i=0;i<48;i++){
    const a=i*tau/48,x=Math.cos(a),y=Math.sin(a)
    const tile=(d,z,w,h,t,c,e=0)=>brick(x*d,y*d,z,w,h,t,c,a,e)
    const len=r*tau/48
    tile(r,0,4.2,len*.934,4.8,i%6?white:copper)
    tile(r,2.46,1.53,len*.97,.12,seal)
    tile(r+2.11,0,.27,len*.63,3.19,i%2?panel:pale)
    tile(r+2.33,1,.27,len*.70,.22,iron)
    tile(r-2.28,0,.64,.39,5.1,pale)
    for(const s of [-1,1]){
      tile(r,s*2.62,.59,len*.69,.22,(i+3)%5?lit:cyan,1.36+.75*Math.cos(a*9))
      if(i%6===0){
        tube([x*5,y*5,s*2],[x*(r-3),y*(r-3),s*1.5],.68,pale)
        tube([x*6,y*6,s*1.8],[Math.cos(a+.19*s)*(r-4),Math.sin(a+.19*s)*(r-4),-s*1.5],.2,amber)
      }
    }
    if(i%6===0){
      tile(r*.59,0,r*.77,.62,1.74,iron)
      tile(r*.67,0,r*.27,1.62,2.7,panel)
      tile(r*.68,1.46,r*.21,.22,.21,cyan,1.53)
      tile(r+2.56,0,.73,1.46,3.64,iron)
    }
  }
  finish()
  return mount
}

export function observatory(scene){
  const hub=new T.Group()
  scene.add(hub)
  const large=wheel(hub,41,1),small=wheel(hub,30,-1)
  const {brick,barrel,tube,hoop,finish}=hull(hub)
  barrel(0,4.76,53,pale)
  barrel(24,6,7,panel,4.42)
  barrel(30,3.81,6,iron,3.15)
  barrel(-30,4.09,14,seal)
  for(let n=-6;n<=6;n++){
    const z=n*3.9
    barrel(z,5.05,1.16,n%4===0?amber:iron)
    if(n%2===0)hoop(z+.35,5,.11,cyan,1.52)
  }
  for(let n=0;n<10;n++){
    const x=Math.cos(n*tau/10),y=Math.sin(n*tau/10)
    barrel(19,1.11,7,white,.86,6*x,6*y)
    barrel(20,1.19,1.6,copper,1.19,6*x,6*y)
    if(!(n%2))tube([x*5,y*5,23],[x*4,y*4,38+n*.27],.107,pale)
  }
  hoop(32.9,2.91,.26,lit,3.)
  for(const side of [-1,1]){
    // A long truss with alternating diagonal braces supports four solar wings.
    for(const dz of [-1.6,1.6])tube([0,0,-27+dz],[side*67,0,-27+dz],.29,pale)
    for(let n=0;n<22;n++)tube([side*3*n,0,-27+(n%2?1.6:-1.6)],[side*3*(n+1),0,-27-(n%2?1.6:-1.6)],.176,amber)
    for(let n=0;n<3;n++){
      const x=side*(32+n*14)
      for(const sy of [-1,1]){
        brick(x,sy*13,-27,12.55,23.8,.52,iron)
        brick(x,sy*13,-26.67,12,23.25,.23,night)
        for(let j=-3;j<=3;j++)brick(x+j*1.95,sy*13,-26.47,.14,23.11,.14,panel)
        for(let j=0;j<12;j++)brick(x,sy*(2+j*2),-26.43,12.5,.122,.18,j%4?panel:copper)
        for(const edge of [-1,1])brick(x+6.2*edge*side,sy*13,-26.37,.33,23.8,.37,amber)
      }
    }
    brick(side*68,0,-27,1.4,.94,1.24,cyan,0,3.51)
  }
  finish()
  return (time,position)=>{
    hub.position.copy(position)
    hub.rotation.set(.19+.08*Math.sin(time*.11),.18+.23*Math.cos(time*.061),-.32+time*.008,'YXZ')
    large.rotation.z=time*.095
    small.rotation.z=-time*.143
  }
}
