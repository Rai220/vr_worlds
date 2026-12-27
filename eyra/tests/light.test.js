import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {defaults,orbit,environment,createClock,advance,dawnAngle,RAD,TAU} from '../src/physics.js'
import {openDisk,starRadius,airMass,reflectedLight} from '../src/irradiance.js'
import {projection} from '../src/orrery.js'
const up=new V(0,1,0),down=new V(0,-1,0)
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`)
const sample=(stellar,phase,settings={})=>{
  const p={...defaults,...settings}
  return environment(p,orbit(p),{stellar:stellar*RAD,phase:phase*RAD,elapsed:0})
}
test('The beam disappears below the horizon and during occultations',()=>{
  const noon=90-dawnAngle/RAD
  const p={declination:0}
  const bright=sample(noon,-90,p)
  assert.ok(bright.starIrradiance>1100)
  near(bright.planetIrradiance,0)
  near(sample(noon,90,p).starIrradiance,0)
  near(sample(noon,90,p).planetIrradiance,0)
  const night=sample(noon+180,90,p)
  near(night.starIrradiance,0)
  assert.ok(night.planetIrradiance>90)
  assert.ok(airMass(.01)>airMass(.1)&&airMass(.1)>airMass(.5))
  near(openDisk(.4-starRadius,.4),0)
  near(openDisk(.4+starRadius,.4),1)
  near(openDisk(.4,.4),.5,.002)
})
test('Distant Lambertian sphere matches the analytic phase curve',()=>{
  const albedo=.58,angle=.001
  for(const a of [0,.2,Math.PI/3,Math.PI/2,2.51,Math.PI]){
    const sun=new V(Math.sin(a),-Math.cos(a),0)
    const r=reflectedLight(up,angle,sun,albedo)
    const phase=(Math.sin(a)+(Math.PI-a)*Math.cos(a))/Math.PI
    near(r.horizontal/Math.sin(angle)**2,2*albedo*phase/3,.001)
    near(r.lit,(1+Math.cos(a))/2,.005)
  }
})
test('Finite disk brightness centroid shifts toward the lit limb and respects local horizon',()=>{
  const sun=new V(.8,-.6,0)
  const bright=reflectedLight(up,.41,sun,.6)
  assert.ok(bright.direction.x>.06)
  const dim=reflectedLight(up,.41,sun,.3)
  near(bright.normal,2*dim.normal)
  near(reflectedLight(down,.41,sun,1).normal,0)
  const grazing=reflectedLight(new V(.995,-.1,0).normalize(),.41,new V(-1,0,0),.6)
  assert.ok(grazing.horizontal>0&&grazing.direction.y>0)
  assert.ok(reflectedLight(up,.41,down,.6,0,.03).horizontal<reflectedLight(up,.41,down,.6).horizontal)
})
test('Sky, settings and surface irradiance share a single geometry',()=>{
  const day=sample(135,22),storm=sample(135,22,{weather:'rain'})
  assert.ok(day.starIrradiance>storm.starIrradiance)
  assert.ok(day.planetIrradiance>storm.planetIrradiance)
  near(sample(135,22,{albedo:0}).planetIrradiance,0)
  near(sample(135,22,{sunlight:.5}).planetIrradiance,.5*day.planetIrradiance)
  near(sample(135,22,{sunlight:.5}).starIrradiance,.5*day.starIrradiance)
  assert.ok(sample(346,22).rising&&!sample(150,22).rising)
  assert.ok(sample(346,22).dusk>.80&&sample(150,22).dusk>.80)
})
test('Orbital diagram rotates by the true orbital and spin rates, rewind is reversible',()=>{
  const c=createClock(),o=orbit(defaults),start=projection(c)
  advance(c,o,600)
  const after=projection(c)
  near(after.orbit-start.orbit,-o.n*600)
  near(after.observer-start.observer,-o.w*600)
  advance(c,o,-600)
  near(projection(c).orbit,start.orbit)
  advance(c,o,TAU/o.n)
  near(Math.cos(projection(c).orbit),Math.cos(start.orbit))
})
