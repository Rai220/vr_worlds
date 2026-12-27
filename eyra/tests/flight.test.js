import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3, PerspectiveCamera, Scene, Vector3} from 'three'
import {createTerrain} from '../src/terrain.js'
import {createSettlement} from '../src/settlement.js'
import {createBotany} from '../src/botany.js'
import {createPark} from '../src/park.js'
import {createGeysers} from '../src/geysers.js'
import {createHanging} from '../src/hanging.js'
import {createRailway} from '../src/rail.js'
import {createManta} from '../src/manta.js'
import {createFlightView} from '../src/flight.js'
import {defaults, environment, orbit} from '../src/physics.js'

// Exactly representable and below the game's 75 ms frame time cap.
const dt=1/16, duration=78
const cases=[
  [defaults.seed,false,16/9,defaults.spin],
  [31527,true,390/844,defaults.spin],
  [0,true,4/3,defaults.spin],
  [defaults.seed,true,16/9,0]
]
for(const [seed,low,aspect,spin] of cases){
  test(`Manta flight, seed ${seed}, spin ${spin}, ${low?'low':'full'}`,t=>{
    const scene=new Scene(),terrain=createTerrain(scene,seed,low)
    t.after(()=>terrain.dispose())
    createBotany(scene,terrain,seed,low)
    const base=createSettlement(scene,terrain,seed)
    createGeysers(scene,terrain,low,terrain.colliders,null)
    createPark(scene,terrain,base.mats,terrain.colliders)
    createHanging(scene,terrain,seed,low)
    const colliders=[...terrain.colliders,...base.colliders]
    const rail=createRailway(scene,terrain,base.mats,colliders,low)
    const manta=createManta(scene,terrain,low)
    const body=scene.children.find(child=>child.position===manta.subject.position)
    assert.ok(body?.isMesh)
    const camera=new PerspectiveCamera(aspect<.95?78:73,aspect,.055,1500)
    camera.zoom=1.9
    camera.updateProjectionMatrix()
    const params={...defaults,seed,spin,rate:72}
    const clock={phase:1.67,stellar:4.18,elapsed:8234.6}
    const sim={terrain,colliders,camera,params,clock,o:orbit(params),started:true,paused:true,
      wildlife:{subjects:[manta.subject]}}
    const flight=createFlightView(sim)
    const checkpoint=()=>({clock:{...clock},zoom:camera.zoom,projection:camera.projectionMatrix.toArray(),
      started:sim.started,paused:sim.paused,params:{...params}})
    const saved=checkpoint()
    const point=new Vector3(),eye=new Vector3(),screen=new Vector3(),bounds=new Box3()
    let gap=Infinity, separation=Infinity, clearance=Infinity, elapsed=0

    // Check the horizontal line segment below each cylinder's top.
    function clear(from,to){
      const dx=to.x-from.x,dz=to.z-from.z,dy=to.y-from.y
      const lengthSq=dx*dx+dz*dz
      for(const c of colliders){
        if(c.top<Math.min(from.y,to.y))continue
        const lo=from.y>c.top?(c.top-from.y)/dy:0
        const hi=to.y>c.top?(c.top-from.y)/dy:1
        const along=lengthSq?((c.x-from.x)*dx+(c.z-from.z)*dz)/lengthSq:0
        const u=Math.max(lo,Math.min(hi,along))
        assert.ok((from.x+dx*u-c.x)**2+(from.z+dz*u-c.z)**2>c.r**2,
          'Obstructed camera at '+elapsed)
      }
    }
    const previous=new Vector3()
    function frame(){
      flight.tick(dt)
      elapsed+=dt
      assert.ok(Object.values(clock).every(Number.isFinite),'Non-finite flight clock at '+elapsed)
      if(!flight.active)return
      const s={...environment(params,sim.o,clock),time:elapsed,camera}
      rail.update(s,dt,clock)
      manta.update(s,dt)
      body.updateMatrixWorld()
      flight.frame(dt)
      for(const m of [body.matrixWorld,camera.matrixWorld,camera.matrixWorldInverse,
        camera.projectionMatrix,camera.projectionMatrixInverse]){
        assert.ok(m.elements.every(Number.isFinite),'Invalid transform at '+elapsed)
      }
      const from=camera.position,to=manta.subject.position
      screen.copy(to).project(camera)
      assert.ok(Math.max(Math.abs(screen.x),Math.abs(screen.y),Math.abs(screen.z))<1,
        'Manta outside the view at '+elapsed)
      separation=Math.min(separation,from.distanceTo(to))
      // Even the box containing the deformed wings and all tail filaments
      // must remain beyond the near plane. Work in the animal's local frame.
      eye.copy(from)
      body.worldToLocal(eye)
      bounds.setFromBufferAttribute(body.geometry.attributes.position)
      gap=Math.min(gap,bounds.distanceToPoint(eye))
      for(let i=0;i<=48;i++){
        point.lerpVectors(from,to,i/48)
        clearance=Math.min(clearance,point.y-terrain.height(point.x,point.z))
      }
      clear(from,to)
      if(elapsed>dt)clear(previous,from)
      previous.copy(from)
    }

    flight.toggle(true)
    for(let i=0;i<duration/dt;i++){
      assert.ok(flight.active,'Premature exit at '+elapsed)
      frame()
      if(i===duration/dt/2)assert.notDeepEqual(clock,saved.clock)
    }
    assert.equal(elapsed,duration)
    if(flight.active)frame()
    assert.equal(flight.active,false)
    assert.deepEqual(checkpoint(),saved)
    t.diagnostic(`Ground clearance ${clearance.toFixed(2)} m, centre ${separation.toFixed(2)} m, skin bound ${gap.toFixed(2)} m`)
    assert.ok(clearance>1&&separation>12&&gap>camera.near)
    // Interrupt a second flight after changing the user's clock and zoom.
    clock.phase=.54
    clock.elapsed+=379
    camera.zoom=2.7
    camera.updateProjectionMatrix()
    sim.paused=false
    const second=checkpoint()
    elapsed=0
    flight.toggle()
    for(let i=0;i<2/dt;i++)frame()
    assert.notDeepEqual(checkpoint(),second)
    flight.toggle()
    assert.equal(flight.active,false)
    assert.deepEqual(checkpoint(),second)
  })
}
