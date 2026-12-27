// The wings fold at the wrist. Each side of the flight feathers is modelled so
// that the bird is legible from the ground, in the water and along a ridge.
import {MathUtils} from 'three'

const {sin,cos,abs,atan2,PI}=Math
const dark=0x1f293c, indigo=0x384568, rufous=0xcf6736, bronze=0xffb352, bone=0xffe7c8
const aqua=0x88fff5

function sailwing(part) {
  const body=part()
  body.tube([[0,0,-.55,.023],[0,0,-.24,.088,.09],[0,0,.05,.15,.145],[0,0,.22,.124,.113],[0,.02,.34,.069,.068]],indigo)
  body.tube([[0,-.018,-.42,.02],[0,-.06,-.14,.096,.066],[0,-.073,.12,.114,.092],[0,-.03,.26,.078,.082],[0,.025,.375,.062]],bone)
  body.egg(0,.055,.395,.108,.108,.156,dark)
  body.tube([[0,.057,.475,.092,.072],[0,.055,.573,.054,.04],[0,.017,.654,.004]],bronze,6)
  for(const s of [-1,1]){
    body.egg(s*.093,.066,.431,.017,.023,.019,bronze)
    body.egg(s*.103,.07,.436,.011,.013,.012,dark)
    body.tube([[.044*s,.128,.44,.024],[.087*s,.159,.27,.032],[.103*s,.179,.078,.001]],rufous,5)
    body.ribbon([[0,.01,-.25],[s*.055,.0,-.26],[s*.15,.018,-.59],[s*.31,.093,-1.01]],[[.038*s,.0,-.26],[s*.17,.0,-.42],[s*.24,.037,-.69],[s*.31,.093,-1.01]],dark)
    body.tube([[.131*s,.013,-.51,.019],[s*.22,.041,-.69,.021],[s*.31,.093,-1.01,.001]],bronze,4)
  }
  const arm={}, wrist={}
  for(const s of [-1,1]){
    // Build positive and negative halves in separate batches; reflected transforms
    // are intentionally avoided as WebGL instancing does not flip normals per copy.
    const fore=arm[s]=part(), hand=wrist[s]=part()
    const sheet=(shape,lines,colors)=>{
      for(let i=1;i<lines[0].length-1;i++){
        const line=k=>lines.map(row=>[row[0]*s,row[1]+Math.sin((k-1)*PI/(row.length-2))*.035,row[k]])
        shape.ribbon(line(i),line(i+1),colors[i-1])
      }
    }
    sheet(fore,[[.06,.0,.18,.118,.082,-.121,-.31],[.335,.055,.22,.144,.09,-.206,-.38],[.62,.064,.16,.068,.025,-.22,-.38],[.804,0,.126,.036,.009,-.17,-.35]],[dark,bronze,rufous,indigo])
    sheet(hand,[[0,0,.126,.036,.009,-.17,-.35],[.2,.01,.116,.025,-.01,-.18,-.314],[.45,.085,.041,-.019,-.045,-.19,-.26],[.6,.118,-.03,-.072,-.104,-.156,-.20]],[dark,bronze,rufous,indigo])
    for(let i=0;i<6;i++){
      const dx=.126*i,y=.041+i*.005,z=-.394+.007*sin(i)
      fore.ribbon([[s*(.094+dx),y,-.23],[s*(.12+dx),y-.027,z]],[[s*(.23+dx),y,-.23],[s*(.153+dx),y-.028,z-.024]],indigo)
    }
    for(let i=0;i<6;i++){
      const dx=.075+.104*i,y=.012+.019*i,z=-.395+i*.015,x=.163+.147*i
      hand.ribbon([[s*dx,y,-.073],[s*(dx+.09),y+.027,z*.68],[s*x,y+.117,z-.04]],[[s*(dx+.12),y,-.078],[s*(dx+.21),y+.05,z*.59],[s*x,y+.117,z-.04]],i%2?dark:indigo)
    }
  }
  return {body,arm,wrist}
}

function glimmer(part){
  const body=part()
  const wings={}
  body.egg(0,0,0,.013,.016,.09,dark)
  for(const side of [-1,1]){
    const wing=wings[side]=part()
    for(const [y,z,v,r] of [[0,.109,.084,.094],[.016,-.036,.076,.067]]){
      const fore=z>0
      const rim=0x241c41
      const hue=fore?0x1ac9c3:0x526fea
      const a=fore?.023:-.017
      wing.ribbon([[0,0,a],[.064*side,y,z-.086]],[[0,0,a+.041],[.082*side,y,z-.008]],rim)
      wing.ribbon([[0,.002,a+.009],[.068*side,y+.004,z-.078]],[[0,.002,a+.03],[.062*side,y+.004,z-.014]],hue,.5)
      wing.egg(.098*side,y,z-.047,v,.008,r,rim)
      wing.egg(.095*side,y,z-.047,v*.9,.012,r*.87,hue,.48)
      wing.egg(.137*side,y,z-.047,.022,.013,.028,0x3d2661)
      wing.egg(.137*side,y,z-.047,.012,.015,.016,fore?0xffce55:aqua,.62)
      for(const k of [-1,1]){
        wing.tube([[.014*side,.004,a+.016,.002],[.088*side,y+.013,z-.043+k*.023,.002],[.146*side,y+.009,z-.04+k*.043,.001]],rim,4)
        wing.egg(.102*side,y,z-.047+k*.62*r,.007,.014,.009,bone,.8)
      }
    }
    wing.tube([[.067*side,.016,-.064,.012],[.108*side,.028,-.155,.011],[.135*side,.029,-.21,.001]],aqua,4,.47)
    body.tube([[0,.012,.09,.0025],[.044*side,.028,.137,.002]],0x482956,4)
  }
  return {body,wings}
}

export function createFlight(api, terrain, random, low, clearance) {
  const {pose, part, batch, subject}=api
  const shape=sailwing(part)
  const body=batch(shape.body), wing={}, tip={}
  for(const i of [-1,1]){
    wing[i]=batch(shape.arm[i])
    tip[i]=batch(shape.wrist[i])
  }
  const flocks=[]
  function flock(x,z,r,rz,high,ang,speed,n) {
    const birds=[]
    for(let i=0;i<(low?n-1:n);i++){
      const row=Math.ceil(i/2)
      birds.push({subject:subject('sailwing',1.13),row,side:row?(i%2?1:-1):0,
        phase:random()*PI*2,scale:.81+.3*random(),height:0})
    }
    flocks.push({x,z,r,rz,high,ang,speed,birds})
  }
  // Overlapping ellipses leave both long V formations and a low pair circling the water.
  flock(-19,-1,31,38,17.7,.31,.114,7)
  flock(-30,-37,47,43,22,1.49,-.092,6)
  flock(2,1,18,14,8.6,2.7,-.22,3)
  flock(38,40,52,44,16,3.2,.12,6)
  if(!low){
    flock(8,-103,90,63,25,.18,-.067,8)
    flock(-80,12,51,74,21,1.2,.096,7)
    flock(130,35,77,92,23,3.9,-.076,6)
  }
  const bug=glimmer(part)
  const butterfly=batch(bug.body), smallWing={1:batch(bug.wings[1]),'-1':batch(bug.wings[-1])}
  const swarm=[]
  for(const [x,z,n] of [[-2.1,3.4,4],[4,.42,3],[-9,-6,3],[62,38,3],[16,77,4],[-43,-42,4],[40,-47,5],[-27,-21,3],[10,-28,3],[-80,30,3]]){
    for(let i=0;i<n-(low?1:0);i++){
      const a=random()*6.28
      swarm.push({subject:subject('glimmer',.2),x:x+sin(a),z:z+cos(a),scale:.54+.33*random(),phase:a,f:.53+random()*.41,avoid:0})
    }
  }
  const {lerp,clamp}=MathUtils
  let pathTime=0,beatTime=0
  return (s,dt)=>{
    const {time:t,weight,rain,camera}=s
    const rate=clamp(Math.sqrt(weight/4.2),.72,1.4)
    pathTime+=dt*(rate+.12*rain)
    beatTime+=dt*rate
    for(const group of flocks) {
      const {x:cx,z:cz,r,rz,high,ang,speed}=group
      for(const b of group.birds){
        const time=pathTime-.58*b.row
        const a=ang+time*speed,offset=b.side*(b.row*2.23+.39*sin(b.phase+t*.85))
        const x=cx+(r+offset)*sin(a), z=cz-(rz+offset)*cos(a)
        const heading=atan2(speed*r*cos(a),speed*rz*sin(a))
        const phase=beatTime*10+b.phase, flap=.08+.92*MathUtils.smoothstep(sin(.94*t+b.phase*.32)+rain*.5,-.08,.73)
        const bob=sin(phase-.23)*.093*flap
        // Anticipate the next patch of canopy so the flock skims treetops,
        // rather than rising abruptly when it reaches a trunk.
        const floor=clearance(x,z)
        const ahead=clearance(x+sin(heading)*5,z+cos(heading)*5)
        const base=high+sin(time*.34+b.phase)*.88+1.1*sin(a*2)-4.2*rain
        const y=Math.max(floor,ahead,base)+b.row*.4
        b.height=b.height?Math.max(floor-1.5,MathUtils.damp(b.height,y,1.8,dt)):y
        const pos=b.subject.position.set(x,b.height+bob,z)
        if(pos.distanceToSquared(camera.position)>(low?166:245)**2)continue
        const bank=(speed>0?1:-1)*(.24+.17*cos(a*2))+.14*sin(.81*t+b.phase)+s.down.x
        const root=pose(null,x,pos.y,z,-.054+.059*sin(t+b.phase),heading,bank,b.scale)
        body(root)
        for(const side of [-1,1]){
          const flapAngle=.118+.114*cos(t+b.phase)+.57*flap*sin(phase)
          const handAngle=.071+.37*flap*sin(phase-1.44)
          const joint=pose(root,0,0,0,0,0,flapAngle*side)
          wing[side](joint)
          tip[side](pose(joint,.804*side,0,0,0,0,handAngle*side))
        }
      }
    }
    for(const b of swarm){
      const p=b.subject.position,ph=t*b.f+b.phase
      const dx=b.x-camera.position.x,dz=b.z-camera.position.z
      const dist=Math.hypot(dx,dz)
      b.avoid=MathUtils.damp(b.avoid,clamp((1.7-dist)*.53,0,.58),3.8,dt)
      const x=b.x+.76*sin(ph)+.27*cos(2.8*ph)+dx*b.avoid
      const z=b.z+.62*cos(ph*1.36)+.41*sin(1.88*ph)+dz*b.avoid
      const y=terrain.height(x,z)+lerp(.99+.36*sin(2.1*ph)+.19*sin(t*3.7+b.phase),.41,rain*.84)+b.avoid
      p.set(x,y,z)
      if(dist>(low?20:37))continue
      const rot=atan2(.76*cos(ph)-.756*sin(2.8*ph),-.843*sin(ph*1.36)+.771*cos(1.88*ph))
      const base=pose(null,x,y,z,.35*sin(t*3+b.phase),rot,.23*sin(ph*1.5),b.scale)
      butterfly(base)
      const sweep=.4+.74*sin(t*19+b.phase)
      for(const i of [-1,1])smallWing[i](pose(base,0,0,0,0,0,i*sweep))
    }
  }
}
