import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3,PerspectiveCamera} from 'three'
import {defaults,orbit,extrema,gravity,environment,createClock,horizon,RAD} from '../src/physics.js'
import {createTerrain} from '../src/terrain.js'
import {createSettlement} from '../src/settlement.js'
import {createDrive,cruise} from '../src/drive.js'
import {createRailway} from '../src/rail.js'
import {createPark,waveLengths,rollStep,tubeStep,troughRadius,tankSpan} from '../src/park.js'
import {createWalker} from '../src/walker.js'
import {pendulumStep,spring} from '../src/sway.js'
import {eruption} from '../src/geysers.js'
const p=defaults,o=orbit(p),r=extrema(o)
const near=(a,b,tol)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b} (tolerance ${tol})`)
const at=phase=>environment(p,o,{...createClock(),phase})
const components=s=>[-s.accel.y,s.accel.dot(horizon)]

test('Pendulums hang along local gravity and slow down by the square root of the weight',()=>{
  const period=phase=>{
    const s=at(phase),[v,l]=components(s),rest=Math.atan2(l,v),q={length:1.5,angle:rest+.03,rate:0}
    let t=0,crossings=[],before=q.angle
    while(crossings.length<3){
      pendulumStep(q,v,l,.002);t+=.002
      if((before-rest)*(q.angle-rest)<0)crossings.push(t)
      before=q.angle
      assert.ok(t<20)
    }
    return crossings[2]-crossings[0]
  }
  near(period(r.light)/period(r.heavy),Math.sqrt(1.5),.006)
  near(period(r.light),2*Math.PI*Math.sqrt(1.5/r.min),.02)
  const s=at(51*RAD),[v,l]=components(s),q={length:1,angle:0,rate:0,damping:1}
  for(let i=0;i<3000;i++)pendulumStep(q,v,l,.02)
  near(q.angle,s.angle,1e-4)
  const w=waveLengths()
  for(let i=1;i<w.length;i++)assert.ok(w[i]<w[i-1])
  near(60/(2*Math.PI*Math.sqrt(w[0]/4)),12,1e-9)
})
test('Rolling stone and connected tanks settle on the slope of the tide',()=>{
  const s=at(51*RAD),[v,l]=components(s),ball={s:0,v:0},tube={x:0,v:0}
  for(let i=0;i<9000;i++){rollStep(ball,v,l,.02);tubeStep(tube,s.weight,s.slope,.02)}
  near(ball.s/troughRadius,s.angle,.001)
  near(2*tube.x/tankSpan,s.slope,.001)
})
test('Soft stems overshoot after a sudden change and then settle',()=>{
  const k=spring(2.3,.17),a=new Vector3(.2,-1,0),b=new Vector3(-.2,-1,0)
  k.step(a,0);let low=1
  for(let i=0;i<1500;i++)low=Math.min(low,k.step(b,.02).x)
  assert.ok(low<-.25)
  near(k.value.x,-.2,.001)
})
test('Weather follows the tide: clear before the light phase, rain after it',()=>{
  assert.equal(at(22*RAD).rain,0)
  assert.equal(at(r.light).rain,0)
  assert.ok(at(r.light+34*RAD).rain>.95)
  near(at(124*RAD).front,at(304*RAD).front,1e-9)
  assert.ok(at(54*RAD).wind>at(35*RAD).wind+2)
  assert.ok(at(r.light).scaleHeight>1.45*at(r.heavy).scaleHeight)
  assert.ok(at(r.light).pressure<at(r.heavy).pressure)
  for(let i=0;i<360;i++)assert.equal(environment({...p,power:0},o,{...createClock(),phase:i*RAD}).rain,0)
  assert.ok(Math.max(...Array.from({length:60},(_,t)=>eruption(1,t,0)))>.95)
  for(let t=0;t<60;t++)assert.equal(eruption(.1,t,0),0)
})
test('Railway is graded into every terrain and the train keeps its timetable',()=>{
  for(const seed of [p.seed,31527,0,99]){
    const t=createTerrain(new Scene(),seed,true),{route}=t,q={}
    for(let s=0;s<route.length;s+=.7){
      route.at(s,q)
      assert.ok(Math.abs(q.grade)<.16&&Math.abs(q.curve)<1/18)
      for(const side of [-1.2,0,1.2])assert.ok(t.height(q.x-q.tz*side,q.z+q.tx*side)<q.y-.1)
    }
    for(const c of t.colliders){const e=route.near(c.x,c.z);assert.ok(!e||e.d>c.r+1.4)}
    for(const phase of [0,51*RAD,r.light,129*RAD]){
      const g=at(phase).accel,d=createDrive(route,0),visited=new Set()
      let regenerated=false,time=0
      while(visited.size<4){
        d.step(g,1/30);time+=1/30
        if(d.at){
          visited.add(d.at.name)
          const gap=(d.s-11.5-d.at.s+route.length)%route.length
          assert.ok(Math.min(gap,route.length-gap)<.1)
        }
        assert.ok(d.v>=0&&d.v<cruise+1.5&&time<240)
        regenerated||=d.power<-1e5
      }
      assert.ok(regenerated)
    }
    t.dispose()
  }
})
test('A visitor can board, ride and leave the train at the next stop',()=>{
  const scene=new Scene(),t=createTerrain(scene,p.seed,true),base=createSettlement(scene,t,p.seed)
  const colliders=[...t.colliders,...base.colliders],camera=new PerspectiveCamera()
  createPark(scene,t,base.mats,colliders)
  const rail=createRailway(scene,t,base.mats,colliders,true)
  const w=createWalker(scene,camera,t,{levelAt:()=>-Infinity,splash(){}},colliders,()=>{},()=>{},rail.deckAt)
  let time=0
  const step=()=>{
    const s={...at(40*RAD),time,camera,tilt:1,spinRate:o.w};time+=1/30
    rail.update(s,1/30,{elapsed:time});w.update(s,1/30)
  }
  w.teleport(11)
  step()
  const platform=w.pos.y
  assert.ok(platform>t.height(w.pos.x,w.pos.z)+.7)
  while(rail.drive.at?.name!=='Долина'){step();assert.ok(time<90)}
  const home=rail.stations.find(s=>s.name==='Долина')
  w.pos.copy(home.root.position).addScaledVector(home.right,2.4);w.pos.y=platform
  for(let i=0;i<25;i++)step()
  near(w.pos.y,home.root.position.y+.49,.02)
  rail.prompt(w).act()
  assert.ok(rail.riding&&w.ride)
  while(rail.drive.at?.name==='Долина')step()
  assert.equal(rail.prompt(w),null)
  while(!rail.drive.at){
    step()
    assert.ok(w.pos.distanceTo(rail.cars[1].root.position)<4)
    assert.ok(time<200)
  }
  rail.prompt(w).act()
  assert.ok(!rail.riding&&!w.ride)
  for(let i=0;i<30;i++)step()
  const stop=rail.stations.find(s=>s.name==='Восточный отвес')
  near(w.pos.y,stop.root.position.y+.49,.03)
})
