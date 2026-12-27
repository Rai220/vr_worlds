import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3,Scene,PerspectiveCamera } from 'three'
import { defaults, orbit, gravity, extrema, horizon, RAD, TAU, advance, createClock, environment } from '../src/physics.js'
import { createBasin } from '../src/water.js'
import { createWalker,sites } from '../src/walker.js'
import { createTerrain } from '../src/terrain.js'
import { createSettlement } from '../src/settlement.js'
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b} (tolerance ${tol})`)
const p=defaults,o=orbit(p),r=extrema(o)
test('At the reference Roche separation the weight ratio is 1.5',()=>{
  near(o.roche,o.a)
  near(r.max/r.min,1.5)
  near(r.light,Math.PI/2)
  assert.ok(o.w>o.n)
  assert.ok(r.min>3&&r.max<4.7)
  const heights=Array.from({length:720},(_,i)=>Math.abs(gravity(o,i*RAD/2).angle/RAD))
  assert.ok(Math.max(...heights)>11.5&&Math.max(...heights)<11.6)
})
test('Check vector difference against direct inverse-square accelerations',()=>{
  const surface=new Vector3(0,o.R,0)
  for(let i=0;i<360;i++){
    const a=i*RAD
    const d=horizon.clone().multiplyScalar(Math.cos(a)*o.a)
    d.y=Math.sin(a)*o.a
    const relative=d.clone().sub(surface)
    const expected=relative.clone().multiplyScalar(o.mu/relative.length()**3)
      .addScaledVector(d,-o.mu/d.length()**3)
    expected.y+=o.w**2*o.R-o.g
    const state=gravity(o,a)
    near(expected.distanceTo(state.accel),0)
    near(state.planet.distanceTo(relative.normalize()),0)
    near(state.down.length(),1)
    near(state.down.dot(horizon.clone().setY(state.slope)),0)
  }
})
test('Frame rotation, synchronous spin, and zero tide controls',()=>{
  const c=createClock(),period=TAU/(o.w-o.n),phase=c.phase
  advance(c,o,period)
  near(c.phase,phase)
  advance(c,{...o,w:o.n},1234)
  near(c.phase,phase)
  near(extrema(o,0).min,extrema(o,0).max)
  near(gravity(o,1,0).angle,0)
  const s=environment(p,o,c)
  near(s.sun.length(),1)
  assert.ok(s.temp>-10 && s.temp<40)
})
test('Surface gravity remains inward and angular radius is defined at slider limits',()=>{
  for(const moonRadius of [2600,7500])for(const moonDensity of [3,6])
  for(const planetRadius of [45000,110000])for(const planetDensity of [1.3,6])
  for(const roche of [.96,1.6])for(const spin of [0,53]){
    const o=orbit({...p,moonRadius,moonDensity,planetRadius,planetDensity,roche,spin})
    for(let i=0;i<360;i+=3){
      const s=gravity(o,i*RAD,1.5)
      assert.ok(s.accel.y<0&&s.radius>0&&s.radius<Math.PI/2&&Number.isFinite(s.weight))
    }
  }
})
test('Sloshing reverses, settles perpendicular to gravity, and preserves water volume',()=>{
  const b=createBasin({x:0,y:0,z:0,r:4},(x,z)=>(x*x+z*z)/10-1.6)
  b.update(.19,4,0)
  b.update(-.19,4,1/60)
  assert.ok(b.slope>0)
  for(let i=0;i<2400;i++){
    b.update(-.19,4,1/60)
    near(b.integral(b.slope,b.offset)/b.volume,1,.00015)
  }
  near(b.slope,-.19,.0002)
})
function jump(angle){
  const land={height:()=>0}
  const w=createWalker(new Scene(),new PerspectiveCamera(),land,{levelAt:()=>-Infinity},[],()=>{},()=>{})
  const s={...gravity(o,angle),tilt:1,spinRate:o.w}
  let peak=0,t=0
  w.jump=true
  do{
    w.update(s,.005);peak=Math.max(w.pos.y,peak);t+=.005
    assert.ok(t<4)
  }while(!w.grounded)
  return {peak,t,shift:w.pos.clone().sub(new Vector3(0,0,8)).dot(horizon)}
}
test('Simulated jumps agree with ballistic heights and drift along local down',()=>{
  const light=jump(r.light),heavy=jump(r.heavy),oblique=jump(51*RAD)
  near(light.peak,4.15**2/(2*r.min),.001)
  near(light.peak/heavy.peak,1.5,.001)
  near(light.t,8.3/r.min,.006)
  assert.ok(light.shift<0&&light.shift>-.02)
  assert.ok(oblique.shift>1.7&&oblique.shift<2.1)
})
test('Terrain seed is repeatable and every destination and pond is usable',()=>{
  let original
  for(const [seed,low] of [[p.seed,false],[0,true],[123456,true],[p.seed,false]]){
    const scene=new Scene(),t=createTerrain(scene,seed,low),base=createSettlement(scene,t,seed)
    const signature=Array.from({length:25},(_,i)=>t.height(i*4,i-130))
    if(!original)original=signature
    else if(seed===p.seed)assert.deepEqual(signature,original)
    else assert.notDeepEqual(signature,original)
    for(const [name,x,z] of sites){
      assert.ok(Number.isFinite(t.height(x,z)))
      for(const c of [...t.colliders,...base.colliders])assert.ok(Math.hypot(x-c.x,z-c.z)>c.r+.31,name)
    }
    assert.equal(t.pools.length,4)
    for(const pool of t.pools){
      const b=createBasin(pool,t.height)
      assert.ok(b.volume>1)
      for(const sign of [-1,1]){
        b.slope=sign*.225
        b.update(sign*.225,4,0)
        for(let a=0;a<TAU;a+=.02){
          const x=b.x+Math.sin(a)*(b.r+1.45),z=b.z+Math.cos(a)*(b.r+1.45)
          assert.ok(b.level(x,z)<t.height(x,z))
        }
      }
    }
    t.dispose()
  }
})

test('Journal subjects, safe travel and clear summit positions across seeds and detail levels',async()=>{
  const {createBotany}=await import('../src/botany.js')
  const {createWildlife}=await import('../src/wildlife.js')
  const {summit}=await import('../src/map.js')
  const {createHanging}=await import('../src/hanging.js')
  const {createPark}=await import('../src/park.js')
  const {createGeysers}=await import('../src/geysers.js')
  const {createSway}=await import('../src/sway.js')
  for(const seed of [p.seed,31527,0])for(const low of [false,true]){
    const scene=new Scene(),terrain=createTerrain(scene,seed,low)
    const botany=createBotany(scene,terrain,seed,low)
    const people=createSettlement(scene,terrain,seed)
    createGeysers(scene,terrain,low,terrain.colliders,null)
    createPark(scene,terrain,people.mats,terrain.colliders)
    const hanging=createHanging(scene,terrain,seed,low),sway=createSway()
    const colliders=[...terrain.colliders,...people.colliders]
    const fauna=createWildlife(scene,terrain,seed,low,colliders)
    const camera=new PerspectiveCamera()
    const subjects=[...fauna.subjects,...botany.subjects,...hanging.subjects]
    assert.deepEqual(new Set(subjects.map(s=>s.id)),new Set(['veilor','sailwing','glimmer','plash','bell','helix','fan','lantern','plumb','buoy','manta']))
    for(const [i,[name,x,z]] of sites.entries()){
      camera.position.set(x,terrain.height(x,z)+1.67,z)
      const s={...environment(p,o,{phase:i*.86,stellar:i,elapsed:i*500}),time:i,camera}
      people.update(s);sway(s,.04);botany.update(s,.04);hanging.update(s,.04);fauna.update(s,.04)
      for(const ob of colliders)assert.ok(Math.hypot(ob.x-x,ob.z-z)>ob.r+.31,name)
      for(const a of subjects)assert.ok(a.radius>0&&Number.isFinite(a.position.lengthSq()))
    }
    for(const a of [346,150]){
      const {sun}=environment(p,o,{...createClock(),stellar:a*RAD})
      const peak=summit({terrain,colliders},sun)
      assert.ok(peak&&Math.hypot(peak.x,peak.z)<430&&peak.y>=13)
      for(const ob of colliders)assert.ok(Math.hypot(peak.x-ob.x,peak.z-ob.z)>ob.r+3)
    }
    terrain.dispose()
  }
})
