// The Tidal Ring: track, trestles, platforms, level crossings and the train.
import * as T from 'three'
import {builder,group,palette as c} from './settlement.js'
import {createDrive,mass} from './drive.js'
import {pendulumStep} from './sway.js'
import {board} from './signs.js'
import {clamp} from './physics.js'
const V=T.Vector3,gauge=.62
const lead=11.5,offsets=[1.2,8,15.2,21.9]

// Sweep a cross-section (x to the right of travel, y up from the rail head).
function sweep(route,profile,colors,from,to,step,closed=false){
  const pos=[],col=[],idx=[],q={},n=Math.max(1,Math.round((to-from)/step)),m=profile.length
  const tint=colors.map(v=>new T.Color(v))
  for(let i=0;i<=n;i++){
    route.at(from+(to-from)*i/n,q)
    profile.forEach(([x,y],j)=>{
      pos.push(q.x-q.tz*x,q.y+y,q.z+q.tx*x)
      const t=tint[j%tint.length];col.push(t.r,t.g,t.b)
    })
    if(i)for(let j=0;j<(closed?m:m-1);j++){
      const a=(i-1)*m+j,b=(i-1)*m+(j+1)%m
      idx.push(a,b,a+m,b,b+m,a+m)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setIndex(idx)
  const flat=geo.toNonIndexed()
  flat.computeVertexNormals()
  geo.dispose()
  return flat
}

function track(scene,terrain,mats){
  const {route}=terrain,L=route.length,q={}
  const steel=new T.MeshStandardMaterial({vertexColors:true,metalness:.72,roughness:.34,side:T.DoubleSide})
  const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide})
  const add=(geo,mat,shadow=true)=>{
    const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;mesh.castShadow=shadow;scene.add(mesh);return mesh
  }
  const bay=L/10
  const sleepers=Math.round(L/.72),wood=new T.MeshStandardMaterial({roughness:.85})
  const box=new T.BoxGeometry(1.95,.15,.27),m=new T.Matrix4(),x=new V(),y=new V(0,1,0),z=new V(),tint=new T.Color()
  for(let k=0;k<10;k++){
    const a=k*bay,b=(k+1)*bay
    for(const s of [-1,1]){
      const p=[[-.045,-.17],[-.018,-.13],[-.018,-.045],[-.04,-.035],[-.04,0],[.04,0],[.04,-.035],[.018,-.045],[.018,-.13],[.045,-.17]].map(([u,v])=>[u+s*gauge,v])
      add(sweep(route,p,[0x5f5148,0x5f5148,0x77645a,0x8d8580,0xd8dde0,0xd8dde0,0x8d8580,0x77645a,0x5f5148,0x5f5148],a,b,1.1),steel)
    }
    // Rack: a toothed bar between the rails.
    add(sweep(route,[[-.045,-.17],[-.045,-.045],[.045,-.045],[.045,-.17]],[0x6d5846,0x9b8168,0x9b8168,0x6d5846],a,b,1.1),steel)
    const first=Math.ceil(a/.72),count=Math.floor((b-.0001)/.72)-first+1
    const ties=new T.InstancedMesh(box,wood,count),teeth=new T.InstancedMesh(new T.BoxGeometry(.075,.05,.07),steel,count*3)
    for(let i=0;i<count;i++){
      const s=(first+i)*.72
      route.at(s,q)
      z.set(-q.tx,-q.grade,-q.tz).normalize();x.set(-q.tz,0,q.tx);y.crossVectors(z,x)
      m.makeBasis(x,y,z).setPosition(q.x,q.y-.235,q.z)
      ties.setMatrixAt(i,m)
      ties.setColorAt(i,tint.setHSL(.065,.2+.08*Math.sin(i*7.1),.24+.05*Math.sin(i*3.7)))
      for(let j=0;j<3;j++){
        route.at(s+j*.24,q)
        teeth.setMatrixAt(i*3+j,m.setPosition(q.x,q.y-.025,q.z));teeth.setColorAt(i*3+j,tint.setRGB(.65,.52,.4))
      }
    }
    ties.receiveShadow=ties.castShadow=true
    ties.computeBoundingSphere();teeth.computeBoundingSphere()
    scene.add(ties,teeth)
  }
  // Ballast on the ground, plate girders over the gaps.
  let start=null
  const runs=[],n=route.count
  for(let i=0;i<=n;i++){
    const open=i<n&&route.at(i*route.step,q).bridge>.35
    if(open&&start===null)start=i
    if(!open&&start!==null){runs.push([start,i]);start=null}
  }
  const ground=[]
  let end=0
  for(const [a,b] of runs){if(a>end)ground.push([end,a]);end=b}
  if(end<n)ground.push([end,n])
  const gravel=[0x6a5f5b,0x93857d,0x9c8f87,0x93857d,0x6a5f5b]
  for(const [a,b] of ground)for(let i=a;i<b;i+=40)
    add(sweep(route,[[-2.7,-1.3],[-1.42,-.27],[0,-.24],[1.42,-.27],[2.7,-1.3]],gravel,i*route.step,Math.min(b,i+40)*route.step,1.1),stone)
  for(const [a,b] of runs){
    const s0=(a-1)*route.step,s1=(b+1)*route.step
    add(sweep(route,[[-1.05,-.32],[1.05,-.32],[1.05,-.46],[.95,-.46],[.95,-1.02],[.78,-1.02],[.78,-.46],[-.78,-.46],[-.78,-1.02],[-.95,-1.02],[-.95,-.46],[-1.05,-.46]],
      [0xc4c1b8,0xc4c1b8,0xbb592b,0xbb592b,0xa64c25,0x7c3b22],s0,s1,1.4,true),stone)
    const root=group(scene),bld=builder(root,mats)
    for(const side of [-1,1]){
      const rail=[[-.03,.62],[.03,.62],[.03,.68],[-.03,.68]].map(([u,v])=>[u+side*1.32,v])
      add(sweep(route,rail,[0xeee7d9],s0,s1,1.4,true),stone)
    }
    const total=s1-s0,bents=Math.max(1,Math.round(total/7.5))
    for(let i=0;i<=total;i+=1.9){
      route.at(s0+i,q)
      for(const side of [-1,1]){
        const ox=q.x-q.tz*side*1.32,oz=q.z+q.tx*side*1.32
        bld.tube(c.white,[ox,q.y-.42,oz],[ox,q.y+.64,oz],.026)
        if((i/1.9|0)%4===0)bld.ball(c.lamp,ox,q.y+.76,oz,.055)
      }
    }
    for(let i=0;i<bents;i++){
      route.at(s0+total*(i+.5)/bents,q)
      const rx=-q.tz,rz=q.tx,top=q.y-1
      const foot=side=>{const w=1.05+Math.max(0,top-terrain.height(q.x,q.z))*.17,fx=q.x+rx*side*w,fz=q.z+rz*side*w;return [fx,terrain.height(fx,fz)-.3,fz]}
      const l=foot(-1),r=foot(1),tl=[q.x-rx*.85,top,q.z-rz*.85],tr=[q.x+rx*.85,top,q.z+rz*.85]
      bld.tube(c.bone,l,tl,.13);bld.tube(c.bone,r,tr,.13);bld.tube(c.steel,[q.x-rx*1.1,top,q.z-rz*1.1],[q.x+rx*1.1,top,q.z+rz*1.1],.12)
      const mixp=(p,t,f)=>p.map((v,j)=>v+(t[j]-v)*f)
      if(top-Math.min(l[1],r[1])>1.5){bld.tube(c.steel,mixp(l,tl,.2),mixp(r,tr,.86),.045);bld.tube(c.steel,mixp(r,tr,.2),mixp(l,tl,.86),.045)}
      for(const f of [l,r])bld.cyl(c.steel,f[0],f[1]+.32,f[2],.34,.4,10,.25)
    }
    bld.finish()
  }
  return {runs}
}

function platforms(scene,terrain,mats,colliders,decks){
  const {route}=terrain,q={},stations=[]
  for(const st of route.stations){
    route.at(st.s,q)
    const side=st.side,root=group(scene,q.x,q.y,q.z)
    // Local +X points away from the rails, +Z follows the platform.
    const right=new V(-q.tz*side,0,q.tx*side),along=new V(q.tx,0,q.tz)
    root.rotation.y=Math.atan2(-right.z,right.x)
    const b=builder(root,mats),half=11.2,world=(x,z)=>new V(x,0,z).applyAxisAngle(new V(0,1,0),root.rotation.y).add(root.position)
    b.box(c.bone,3.05,.36,0,3.2,.24,half*2)
    b.box(c.steel,3.05,-.25,0,3,1.1,half*2-.2)
    b.box(c.yellow,1.62,.485,0,.13,.015,half*2-.3)
    b.box(c.orange,1.44,.36,0,.03,.12,half*2)
    b.box(c.steel,4.95,-.18,0,.62,.4,half*2-.4)
    b.box(c.bone,4.95,.03,0,.66,.05,half*2-.4)
    for(const k of [-1,1]){b.box(c.steel,3.05,-.18,k*(half+.3),3,.4,.62);b.box(c.bone,3.05,.03,k*(half+.3),3.05,.05,.66)}
    for(let i=-5;i<=5;i++)b.box(c.lamp,1.415,.25,i*2,.02,.04,.7)
    decks.push({x:root.position.x+right.x*3.05,z:root.position.z+right.z*3.05,ux:along.x,uz:along.z,hl:half,hw:1.62,top:q.y+.49},
      {x:root.position.x+right.x*3.3,z:root.position.z+right.z*3.3,ux:along.x,uz:along.z,hl:half+.63,hw:1.98,top:q.y+.055})
    // Expansion joints, inset guidance lights and tactile strips.
    for(let n=-12;n<=12;n++){
      b.box(c.steel,3.18,.482,n*.88,2.83,.005,.014)
      b.box(c.ink,1.945,.483,n*.88+.22,.275,.005,.33)
      for(let i=0;i<4;i++)b.box(c.yellow,1.945,.49,n*.88+.11+i*.07,.252,.014,.031)
      if(n%3===0)b.box(c.ice,2.236,.486,n*.88+.22,.025,.009,.52)
    }
    b.box(c.steel,3.14,.482,0,.026,.007,21.95)
    for(let n=-6;n<=6;n++){
      const z=n*.88
      for(let k=-3;k<3;k++){
        const a=k*.09,v=(k+1)*.09
        b.tube(c.steel,[3.05+5.2*Math.sin(a),-1.734+5.2*Math.cos(a),z],[3.05+5.2*Math.sin(v),-1.734+5.2*Math.cos(v),z],.029)
      }
    }
    for(const x of [1.63,4.47]){
      b.box(c.steel,x,3.29,0,.115,.069,11.3)
      b.box(c.lamp,x,3.25,0,.071,.026,11.2)
    }
    // Canopy as a pair of leaves on slanted masts.
    for(const k of [-1,1]){
      const z=k*3.6
      b.tube(c.white,[4.1,.3,z],[3.6,3.25,z],.09);b.tube(c.steel,[3.8,2.2,z],[2.35,3.42,z],.05)
      b.cyl(c.orange,4.07,.6,z,.15,.24,12)
      const p=world(4.05,z);colliders.push({x:p.x,z:p.z,r:.2,top:q.y+3})
    }
    for(let i=-3;i<=3;i++){const a=i*.09;b.box(i===3||i===-3?c.orange:c.white,3.05+5.2*Math.sin(a),-1.66+5.2*Math.cos(a),0,.49,.07,11.4,[0,0,-a])}
    b.box(c.lamp,3.05,3.33,0,.12,.05,9.6)
    // Benches
    for(const k of [-1,1]){
      const z=k*1.7
      b.box(c.copper,4.1,.88,z,.5,.07,1.9);b.box(c.copper,4.36,1.2,z,.06,.42,1.9,[0,0,-.16])
      for(const e of [-.75,.75])b.box(c.steel,4.12,.66,z+e,.4,.4,.07)
      const p=world(4.2,z);colliders.push({x:p.x,z:p.z,r:.5,top:q.y+.92})
    }
    b.finish()
    board(root,4.5,2.62,6.1,-Math.PI/2,st.name,['Приливное кольцо','↑ по ходу поезда'],2.1,.62)
    for(const e of [5.2,7])b.tube(c.steel,[4.62,.4,e],[4.62,3,e],.035)
    b.finish()
    stations.push({...st,root,right,along,world})
  }
  return stations
}

// Pendulum time against quartz time. Astronomical seconds drive both dials.
function stationClock(station,mats){
  if(typeof document==='undefined')return()=>{}
  const root=station.root,b=builder(root,mats)
  b.tube(c.steel,[4.3,.4,-6],[4.3,3.7,-6],.07)
  b.box(c.white,4.3,3.1,-6,.24,1.16,2.2);b.box(c.orange,4.3,3.71,-6,.28,.07,2.24)
  b.box(c.steel,4.3,2.2,-6,.2,.62,.5)
  b.finish()
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=320
  const g=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const face=new T.Mesh(new T.PlaneGeometry(2.1,1.05),new T.MeshBasicMaterial({map,color:0xd8d8d8}))
  face.position.set(4.17,3.1,-6);face.rotation.y=-Math.PI/2
  const bob=group(root,4.12,2.44,-6),bb=builder(bob,mats)
  bb.tube(c.white,[0,0,0],[0,-.4,0],.01);bb.cyl(c.orange,0,-.42,0,.085,.03,18,.085,[0,0,Math.PI/2]);bb.finish()
  root.add(face)
  let quartz=9*3600,pendulum=9*3600,last=null,drawn=-9,seen=null
  function dial(x,t,title){
    g.strokeStyle='#24323a';g.fillStyle='#f3ecdc';g.lineWidth=6
    g.beginPath();g.arc(x,142,106,0,7);g.fill();g.stroke()
    for(let i=0;i<12;i++){g.save();g.translate(x,142);g.rotate(i*Math.PI/6);g.fillStyle='#24323a';g.fillRect(-3,-99,6,i%3?10:20);g.restore()}
    for(const [a,l,w,col] of [[t/43200,58,9,'#24323a'],[t/3600,86,6,'#e0662a']]){
      g.save();g.translate(x,142);g.rotate(a%1*2*Math.PI);g.fillStyle=col;g.fillRect(-w/2,-l,w,l+13);g.restore()
    }
    g.fillStyle='#ffdca6';g.font='700 30px "Manrope Variable",sans-serif';g.textAlign='center';g.fillText(title,x,292)
  }
  const state={drift:0}
  const fn=(s,clock)=>{
    if(last===null||clock.elapsed<last){last=clock.elapsed;seen=s.time}
    // A regulator is adjusted for the mean weight of a lunar day, 4 m/s².
    const passed=clock.elapsed-last;last=clock.elapsed
    quartz+=passed;pendulum+=passed*Math.sqrt(s.weight/4.02)
    state.drift=(pendulum-quartz)/60
    bob.rotation.x=.3*Math.sin(s.time*Math.sqrt(s.weight/.42))
    if(s.time-drawn<.2)return
    drawn=s.time
    g.fillStyle='#17303a';g.fillRect(0,0,640,320)
    dial(165,pendulum,'Маятник');dial(475,quartz,'Кварц')
    const d=Math.round(state.drift)
    g.fillStyle='#8ef3ff';g.font='700 26px "IBM Plex Mono",monospace'
    g.fillText((d>0?'+':d<0?'−':'±')+Math.abs(d),320,136);g.fillText('мин',320,166)
    map.needsUpdate=true
  }
  return Object.assign(fn,state,{state})
}

function crossings(scene,terrain,mats){
  const {route,path}=terrain,q={},list=[]
  let run=null
  for(let i=0;i<=route.count;i++){
    route.at(i*route.step,q)
    const on=i<route.count&&path(q.x,q.z)<1.1&&q.bridge<.3&&!route.stations.some(s=>Math.abs(s.s-i*route.step)<14)
    if(on)(run??=[]).push(i*route.step)
    else if(run){list.push(run[run.length>>1]);run=null}
  }
  return list.map(s=>{
    route.at(s,q)
    const root=group(scene,q.x,q.y,q.z),b=builder(root,mats)
    root.rotation.y=Math.atan2(-q.tx,-q.tz)
    for(let i=-2;i<=2;i++)for(const x of [-1.02,-.31,.31,1.02])b.box(i%2?0x7a5a40:0x8a6749,x,-.05,i*.42,Math.abs(x)>1?.62:.42,.08,.39)
    const lamps=[]
    for(const k of [-1,1]){
      const x=k*2.3,z=k*1.7,g=terrain.height(...((v)=>[v.x,v.z])(new V(x,0,z).applyAxisAngle(new V(0,1,0),root.rotation.y).add(root.position)))-q.y
      b.tube(c.white,[x,g-.2,z],[x,g+2.3,z],.05);b.cyl(c.orange,x,g+.35,z,.075,.3,8)
      for(const a of [-1,1])b.box(a>0?c.white:c.white,x,g+2.12,z+k*.03,.86,.12,.03,[0,0,a*.62])
      for(const a of [-1,1]){
        b.cyl(c.ink,x+a*.2,g+1.65,z,.12,.09,14,.12,[Math.PI/2,0,0])
        const lamp=new T.Mesh(new T.SphereGeometry(.085,10,8),new T.MeshBasicMaterial({color:0x401008}))
        lamp.position.set(x+a*.2,g+1.65,z);root.add(lamp);lamps.push([lamp,a])
      }
    }
    b.finish()
    return {s,lamps,x:q.x,z:q.z}
  })
}

function wheels(root,mats){
  const sets=[]
  for(const z of [-2.15,2.15])for(const k of [-.55,.55]){
    const axle=group(root,0,.34,z+k),b=builder(axle,mats)
    for(const s of [-1,1]){
      b.cyl(c.steel,s*gauge,0,0,.34,.1,20,.34,[0,0,Math.PI/2]);b.cyl(c.steel,s*(gauge-.06),0,0,.385,.03,20,.385,[0,0,Math.PI/2])
      b.cyl(c.orange,s*(gauge+.055),0,0,.1,.03,12,.1,[0,0,Math.PI/2])
      for(let i=0;i<5;i++)b.at(s*(gauge+.055),0,0,[i*1.257,0,0],()=>b.box(c.bone,0,.18,0,.02,.18,.045))
    }
    b.cyl(c.copper,0,0,0,.21,.09,14,.21,[0,0,Math.PI/2]);b.cyl(c.ink,0,0,0,.05,1.2,8,.05,[0,0,Math.PI/2])
    b.finish()
    sets.push(axle)
  }
  const b=builder(root,mats)
  for(const z of [-2.15,2.15]){
    for(const s of [-1,1]){b.box(c.steel,s*.83,.4,z,.09,.2,1.75);b.box(c.ink,s*.83,.58,z,.12,.2,.4)}
    b.box(c.steel,0,.55,z,1.5,.14,.5)
  }
  b.finish()
  return sets
}
function wagon(root,mats,glass,length){
  const chassis=builder(root,mats),h=length/2
  chassis.box(c.ink,0,.68,0,1.9,.16,length);chassis.box(c.steel,0,.58,0,.5,.2,length+.5)
  chassis.finish()
  const body=group(root,0,0,0),b=builder(body,mats)
  const w=1.17,floor=.82
  b.box(0x8b6f55,0,floor-.04,0,2.3,.08,length-.1)
  for(let j=-5;j<=5;j++)b.box(c.ink,j*.207,floor+.001,0,.009,.003,length-.13)
  for(const s of [-1,1]){
    b.box(c.steel,s*.56,floor+.006,0,.086,.015,length-.12)
    for(let i=-7;i<=7;i++)b.box(c.ice,s*.56,floor+.016,i*.43,.028,.009,.18)
    for(const [a,e] of [[-h+.05,-.7],[.7,h-.05]]){
      const mid=(a+e)/2,l=e-a
      b.box(c.white,s*w,floor+.37,mid,.07,.74,l);b.box(c.orange,s*(w+.006),floor+.62,mid,.075,.13,l)
      b.box(c.steel,s*(w+.003),floor+.02,mid,.08,.1,l);b.box(c.bone,s*w,floor+.77,mid,.13,.05,l)
      b.box(c.copper,s*.86,floor+.42,mid,.48,.08,l-.35);b.box(c.copper,s*1.06,floor+.72,mid,.06,.4,l-.35)
      b.box(c.steel,s*.82,floor+.2,mid,.3,.4,l-.6)
    }
    for(let i=0;i<=6;i++){
      const z=-h+.08+i*(length-.16)/6
      if(Math.abs(z)<.3)continue
      b.tube(c.white,[s*w,floor+.7,z],[s*w,2.42,z],.035)
    }
    b.box(c.white,s*w,2.45,0,.1,.1,length);b.box(c.lamp,s*(w-.07),2.38,0,.03,.025,length-.4)
    for(const z of [-.7,.7]){b.box(c.orange,s*w,1.62,z,.1,1.62,.08);b.box(c.ice,s*(w-.05),1.7,z*.93,.02,.5,.02)}
  }
  // Ribs of the panoramic roof
  const arc=(z,r)=>{let prev=null;for(let i=0;i<=10;i++){const a=Math.PI*i/10,p=[-w*Math.cos(a),2.45+.82*Math.sin(a),z];if(prev)b.tube(c.white,prev,p,r);prev=p}}
  for(let i=0;i<=6;i++)arc(-h+.08+i*(length-.16)/6,i%6?.026:.045)
  b.box(c.white,0,3.27,0,.07,.04,length-.2)
  for(const z of [-h+.06,h-.06]){
    for(const s of [-1,1])b.box(c.white,s*.83,floor+.82,z,.66,1.64,.07)
    b.box(c.white,0,2.46,z,2.3,.1,.08);b.box(c.ink,0,1.62,z*1.03,.95,1.55,.12)
  }
  b.finish()
  const roof=new T.Mesh(new T.BufferGeometry(),glass)
  const pts=[],ids=[]
  for(let i=0;i<=16;i++)for(const z of [-h+.1,h-.1]){const a=Math.PI*i/16;pts.push(-w*Math.cos(a),2.46+.82*Math.sin(a),z);if(i){const k=pts.length/3-1;if(z>0)ids.push(k-3,k-1,k-2,k-1,k,k-2)}}
  roof.geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));roof.geometry.setIndex(ids);roof.geometry.computeVertexNormals()
  body.add(roof)
  // Every strap and lantern is a small free pendulum.
  const hung=[]
  for(let i=0;i<8;i++){
    const lamp=i%4===1||i%4===2?0:1,z=(i-3.5)*(length-1)/8,strap=group(body,lamp?0:(i%2?.42:-.42),lamp?3.24:3.1,z),k=builder(strap,mats)
    if(lamp){k.tube(c.steel,[0,0,0],[0,-.26,0],.008);k.cyl(c.orange,0,-.28,0,.062,.05,12,.02);k.ball(c.lamp,0,-.325,0,.04)}
    else{k.tube(c.copper,[0,0,0],[0,-.42,0],.012);k.ring(c.white,0,-.51,0,.08,.014,[0,Math.PI/2,0],14)}
    k.finish();hung.push(strap)
  }
  return {body,hung}
}
function engine(root,mats,front){
  const body=group(root),b=builder(body,mats)
  const shape=new T.Shape()
  shape.moveTo(3.05,.5);shape.lineTo(3.05,2.86);shape.lineTo(-.9,2.86);shape.quadraticCurveTo(-1.9,2.8,-2.5,2.02);shape.quadraticCurveTo(-3.15,1.55,-3.3,.95);shape.lineTo(-3.1,.5);shape.closePath()
  const hull=new T.ExtrudeGeometry(shape,{depth:1.86,bevelEnabled:true,bevelThickness:.2,bevelSize:.12,bevelSegments:3,curveSegments:9})
  hull.translate(0,0,-.93).rotateY(-Math.PI/2)
  b.add(c.white,hull)
  const windshield=new T.Shape()
  windshield.moveTo(-1.12,2.8);windshield.quadraticCurveTo(-1.95,2.72,-2.52,2.06);windshield.lineTo(-2.1,1.98);windshield.lineTo(-1.1,2.05);windshield.closePath()
  b.add(c.ink,new T.ExtrudeGeometry(windshield,{depth:2.0,bevelEnabled:true,bevelThickness:.14,bevelSize:.14,bevelSegments:2}).translate(0,0,-1).rotateY(-Math.PI/2))
  for(const s of [-1,1]){
    b.box(c.orange,s*1.135,1.42,.35,.03,.24,5.2);b.box(c.copper,s*1.135,1.24,.35,.03,.06,5.2)
    b.box(c.ink,s*1.135,2.2,1.2,.03,.52,2.7);for(let i=0;i<4;i++)b.box(c.lamp,s*1.15,2.2,.25+i*.63,.02,.34,.46)
    for(let i=0;i<7;i++)b.box(c.steel,s*1.14,.86,.0+i*.32,.03,.36,.2)
    b.cyl(front?c.lamp:c.red,s*.74,1.2,-3.27,.15,.08,18,.15,[Math.PI/2-.35,0,0]);b.cyl(c.ice,s*.42,1.2,-3.31,.08,.06,14,.08,[Math.PI/2-.35,0,0])
  }
  b.box(c.orange,0,.92,-3.36,1.9,.14,.1);b.box(c.steel,0,.52,-3.2,2,.3,.3)
  b.box(c.steel,0,2.99,.9,1.1,.13,2.6);for(let i=0;i<5;i++)b.box(c.ink,0,3.07,0+i*.45,.9,.03,.22)
  b.box(c.ink,0,1.75,3.1,.95,1.6,.12)
  b.finish()
  return {body,hung:[]}
}

export function createRailway(scene,terrain,mats,colliders,low,sound){
  const {route}=terrain,decks=[]
  const {runs}=track(scene,terrain,mats)
  const stations=platforms(scene,terrain,mats,colliders,decks)
  const home=stations.find(s=>s.name==='Долина'),clock=stationClock(home,mats)
  const gates=crossings(scene,terrain,mats)
  const drive=createDrive(route,home.s-62)
  const glass=new T.MeshPhongMaterial({color:0xcfe9f2,transparent:true,opacity:.12,shininess:140,specular:0xffffff,side:T.DoubleSide,depthWrite:false})
  const cars=offsets.map((offset,i)=>{
    const root=group(scene),cab=i===0||i===3
    root.matrixAutoUpdate=true
    const inner=cab&&i===3?group(root,0,0,0,Math.PI):root
    const sets=wheels(root,mats),parts=cab?engine(inner,mats,i===0):wagon(root,mats,glass,7)
    return {root,offset,sets,...parts,cab,flip:cab&&i===3?-1:1,roll:{length:1.15,angle:0,rate:0,damping:1.5},
      swing:parts.hung.map((_,k)=>({side:{length:.33+.03*(k%3),angle:0,rate:0,damping:.5},fore:{length:.35+.03*(k%2),angle:0,rate:0,damping:.5}})),
      bumpers:[-2.6,-.9,.9,2.6].map(z=>{const o={x:0,z:0,r:1.12,top:0,l:z};colliders.push(o);return o})}
  })
  // A real headlight on the detailed setting only.
  const beam=low?null:new T.SpotLight(0xffe0ad,0,48,.42,.7,1.1)
  if(beam){cars[0].root.add(beam,beam.target);beam.position.set(0,1.3,-3.6);beam.target.position.set(0,.2,-20)}
  const cone=new T.Mesh(new T.ConeGeometry(2.1,9,24,1,true).translate(0,-4.5,0).rotateX(Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{power:{value:0}},vertexShader:'varying float f;void main(){f=clamp(-position.z/9.,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float f;uniform float power;void main(){gl_FragColor=vec4(1.,.8,.5,power*.12*pow(1.-f,2.));}'}))
  cone.position.set(0,1.22,-3.35);cars[0].root.add(cone)
  const a={},b={},mid={},f=new V(),r=new V(),u=new V(),m=new T.Matrix4(),p=new V(),spot=new V()
  let first=true,rider=null,spoken=null,distance=0
  const state={drive,stations,decks,cars,gates,runs,clock,riding:false,nearest:Infinity,tilt:0,route}

  // Any solid surface of the railway under a pair of boots.
  function deckAt(x,z,y){
    let top=-Infinity
    for(const d of decks){
      const dx=x-d.x,dz=z-d.z
      if(d.top<=y+.62&&Math.abs(dx*d.ux+dz*d.uz)<d.hl&&Math.abs(dz*d.ux-dx*d.uz)<d.hw)top=Math.max(top,d.top)
    }
    const q=route.near(x,z)
    if(q&&q.bridge>.3&&q.d<1.3&&q.y-.2<=y+.62)top=Math.max(top,q.y-.2)
    return top
  }
  function pose(car,s,dt){
    const mdl=drive.s-car.offset
    route.at(mdl+2.15,a);route.at(mdl-2.15,b);route.at(mdl,mid)
    f.set(a.x-b.x,a.y-b.y,a.z-b.z).normalize();r.set(-f.z,0,f.x).normalize();u.crossVectors(r,f)
    p.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
    m.makeBasis(r,u,f.negate())
    car.root.quaternion.setFromRotationMatrix(m);car.root.position.copy(p);f.negate()
    // Bodies hang from high pivots and settle along the apparent gravity.
    const g=s.accel,lateral=g.x*r.x+g.z*r.z-drive.v*drive.v*mid.curve,vertical=-g.y
    if(first)car.roll.angle=clamp(Math.atan2(lateral,vertical),-.27,.27)
    pendulumStep(car.roll,vertical,lateral,dt)
    const rest=clamp(car.roll.angle,-.27,.27)
    if(rest!==car.roll.angle){car.roll.angle=rest;car.roll.rate*=.4}
    const angle=car.cab?car.roll.angle*.35:car.roll.angle
    car.body.rotation.z=angle*car.flip
    const pivot=2.05
    car.body.position.set(pivot*Math.sin(angle)*car.flip,pivot*(1-Math.cos(angle)),0)
    car.yaw=Math.atan2(f.x,-f.z)
    const fore=g.x*f.x+g.y*f.y+g.z*f.z-drive.accel
    car.hung.forEach((strap,k)=>{
      const {side,fore:along}=car.swing[k]
      if(first){side.angle=Math.atan2(lateral,vertical);along.angle=Math.atan2(fore,vertical)}
      pendulumStep(side,vertical,lateral,dt);pendulumStep(along,vertical,fore,dt)
      strap.rotation.set(clamp(along.angle,-1,1),0,clamp(side.angle-angle,-1,1))
    })
    for(const o of car.bumpers){o.x=p.x-f.x*o.l;o.z=p.z-f.z*o.l;o.top=p.y+3}
    for(const w of car.sets)w.rotation.x=-(drive.odometer/.34)
    car.root.updateMatrixWorld()
  }
  function update(s,dt,astronomical){
    const before=drive.at
    drive.step(s.accel,dt)
    for(const car of cars)pose(car,s,dt)
    if(drive.at&&!before)sound?.('brake',near(s))
    if(!drive.at&&before)sound?.('horn',near(s))
    first=false
    const q=route.at(drive.s-lead,mid)
    state.tilt=Math.atan2(s.accel.x*q.tx+s.accel.z*q.tz,-s.accel.y)-Math.atan(q.grade)
    state.nearest=near(s)
    for(const g of gates){
      const ahead=((g.s-drive.s)%route.length+route.length)%route.length,behind=((drive.s-g.s)%route.length+route.length)%route.length
      const on=ahead<48||behind<27
      if(on&&!g.on&&Math.hypot(s.camera.position.x-g.x,s.camera.position.z-g.z)<60)sound?.('bell',Math.hypot(s.camera.position.x-g.x,s.camera.position.z-g.z))
      g.on=on
      for(const [lamp,k] of g.lamps)lamp.material.color.setHex(on&&Math.sin(s.time*5)*k>0?0xff3a1c:0x401008)
    }
    const night=1-s.day
    if(beam)beam.intensity=night*150
    cone.material.uniforms.power.value=.15+night
    clock(s,astronomical)
  }
  const near=s=>{
    let d=Infinity
    for(const car of cars)d=Math.min(d,car.root.position.distanceTo(s.camera.position))
    return d
  }
  // Passenger
  const local=new V()
  function ride(walker,dt){
    const {car}=rider
    if(rider.yaw!==null){
      let turn=car.yaw-rider.yaw
      turn-=Math.round(turn/(2*Math.PI))*2*Math.PI
      walker.yaw+=turn
    }
    rider.yaw=car.yaw
    const {x,z}=walker.intent(),yaw=walker.yaw-car.yaw,len=Math.max(1,Math.hypot(x,z))
    local.x=clamp(local.x+(Math.sin(yaw)*z+Math.cos(yaw)*x)/len*1.7*dt,-.5,.5)
    local.z=clamp(local.z-(Math.cos(yaw)*z-Math.sin(yaw)*x)/len*1.7*dt,-2.85,2.85)
    walker.pos.copy(local)
    car.body.localToWorld(walker.pos)
    walker.vel.set(0,0,0)
  }
  function board_(walker,car=cars[1]){
    rider={car,yaw:null}
    local.set(0,.84,.9)
    walker.pos.copy(local);car.body.localToWorld(walker.pos)
    walker.yaw=car.yaw+.5;walker.pitch=.06
    walker.ride=dt=>ride(walker,dt)
    walker.onLeave=()=>{rider=null;state.riding=false}
    state.riding=true
    distance=drive.odometer
  }
  function leave(walker){
    if(!drive.at)return false
    const st=stations.find(q=>q.s===drive.at.s)
    const along=clamp(local.z*-1+(drive.s-rider.car.offset-st.s),-9,9)
    spot.copy(st.root.position).addScaledVector(st.right,2.7).addScaledVector(st.along,along)
    walker.dismount()
    walker.pos.set(spot.x,st.root.position.y+.49,spot.z)
    return true
  }
  function prompt(walker){
    if(rider)return drive.at?{label:'Выйти · '+drive.at.name,act:()=>leave(walker)}:null
    if(!drive.at||drive.dwell<.6)return null
    const st=stations.find(q=>q.s===drive.at.s)
    p.subVectors(walker.pos,st.root.position)
    const out=p.dot(st.right),along=Math.abs(p.dot(st.along))
    if(out<.9||out>5.6||along>12.5)return null
    let car=cars[1]
    if(walker.pos.distanceTo(cars[2].root.position)<walker.pos.distanceTo(cars[1].root.position))car=cars[2]
    return {label:'Сесть в поезд',act:()=>board_(walker,car)}
  }
  const kilowatts=()=>drive.power/1000
  return Object.assign(state,{update,deckAt,prompt,board:board_,leave,kilowatts,mass,
    get rider(){return rider}})
}
