import {createStatistics} from './statistics.js'
import './voyage.css'
import {createVoyage} from './voyage.js'
import {createFalls} from './falls.js'
import {createIslands} from './islands.js'
import {createFlightView} from './flight.js'
import {createOptics} from './optics.js'
import * as T from 'three'
import {defaults,orbit,createClock,advance,environment,extrema} from './physics.js'
import {createSky} from './sky.js'
import {createLight} from './light.js'
import {createBotany} from './botany.js'
import {createWildlife} from './wildlife.js'
import {createTerrain} from './terrain.js'
import {createSettlement} from './settlement.js'
import {createWater} from './water.js'
import {createWalker} from './walker.js'
import {createEffects} from './effects.js'
import {createInterface} from './ui.js'
import {createAudio} from './audio.js'
import {createSway} from './sway.js'
import {createClouds} from './clouds.js'
import {createGeysers} from './geysers.js'
import {createHanging} from './hanging.js'
import {createPark} from './park.js'
import {createRailway} from './rail.js'
import {createVR} from './vr.js'

const canvas=document.querySelector('#world')
const query=new URLSearchParams(location.search)
const ultra=query.get('quality')==='ultra'
const low=query.get('quality')==='low'||(!query.has('quality')&&Math.min(innerWidth,innerHeight)<700)
const context=canvas.getContext('webgl2',{antialias:!low,powerPreference:'high-performance',alpha:false})
if(!context)throw new Error('Для Сферы нужен WebGL 2. Включите аппаратное ускорение браузера и обновите страницу.')
const renderer=new T.WebGLRenderer({canvas,context,antialias:!low})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(), camera=new T.PerspectiveCamera(67,1,.055,1500)
const params={...defaults}
if(query.has('seed')&&/^\d{1,9}$/.test(query.get('seed')))params.seed=Number(query.get('seed'))
const clock=createClock()
const skyPreset=query.get('sky')
if(skyPreset==='aurora'||skyPreset==='sunset'){
  const [stellar,phase]=skyPreset==='aurora'?[244,25]:[153,22]
  clock.stellar=stellar*Math.PI/180
  clock.phase=phase*Math.PI/180
}
let scale=1
function resize() {
  const w=innerWidth,h=innerHeight
  camera.aspect=w/h
  camera.fov=camera.aspect<.95?78:73
  camera.updateProjectionMatrix()
  const pixelBudget=ultra?8294400:low?1200000:3100000
  renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(pixelBudget/w/h),ultra?2:low?1.25:1.75)*scale)
  renderer.setSize(w,h,false)
}
resize()
window.addEventListener('resize',()=>{if(!sim.vr?.session)resize()})
const optics=createOptics(renderer,low)
const light=createLight(scene,low,ultra)
const sky=createSky(scene,low)
const terrain=createTerrain(scene,params.seed,low)
const islands=createIslands(scene,terrain,low)
const falls=createFalls(scene,terrain,low)
const botany=createBotany(scene,terrain,params.seed,low)
const settlement=createSettlement(scene,terrain,params.seed)
const water=createWater(scene,terrain,renderer,low)
const effects=createEffects(scene,terrain,low)
const audio=createAudio()
const sway=createSway()
const clouds=createClouds(scene,low,audio.event)
const geysers=createGeysers(scene,terrain,low,terrain.colliders,effects.map)
const park=createPark(scene,terrain,settlement.mats,terrain.colliders)
const hanging=createHanging(scene,terrain,params.seed,low)
const colliders=[...terrain.colliders,...settlement.colliders]
const wildlife=createWildlife(scene,terrain,params.seed,low,colliders)
// The moving train joins the obstacle list after wildlife has indexed it.
const rail=createRailway(scene,terrain,settlement.mats,colliders,low,audio.event)
let islandY=44
function floor(x,z,y){
  if(y>islandY-1.75&&Math.hypot(x+50,z+117)<5)return islandY
  return rail.deckAt(x,z,y)
}
const walker=createWalker(scene,camera,terrain,water,colliders,msg=>ui.notify(msg),audio.event,floor)
const sim={ultra,surge:query.get('tide')==='1'?1:0,rail,park,geysers,clouds,hanging,wildlife,botany,colliders,params,clock,walker,terrain,water,camera,canvas,audio,low,started:false,paused:false,
  highTide:query.get('tide')==='1',
  setTide(on,instant=false){
    sim.highTide=on
    if(instant)sim.surge=+on
    document.querySelector('#surge')?.setAttribute('aria-pressed',String(on))
  },
  onIsland(){
    walker.landAt(-50,islandY,-117)
    walker.yaw=-.965;walker.pitch=.034
  },
  configure(){sim.o=orbit(params);sim.range=extrema(sim.o,params.power)},
  restart(){Object.assign(clock,createClock());walker.teleport(0);sim.setTide(false);sim.started=false;sim.paused=false},
}
try {
  const transfer=JSON.parse(sessionStorage.getItem('vr_worlds.eyra.transfer'))
  sessionStorage.removeItem('vr_worlds.eyra.transfer')
  if(transfer?.url===location.href){
    Object.assign(params,transfer.p,{seed:params.seed})
    Object.assign(clock,transfer.clock)
    sim.started=transfer.started
    sim.paused=transfer.paused
  }
} catch { /* Session storage is optional. */ }
sim.configure()
if(sim.highTide){walker.yaw=-.162;walker.pitch=.007}
sim.flight=createFlightView(sim)
const ui=createInterface(sim)
const stats=createStatistics(renderer,ui,query)
sim.voyage=createVoyage(sim)
if(query.get('island')==='1')sim.onIsland()
if(query.get('orbit')==='1')sim.voyage.start('orbit')
else if(query.get('demo')==='1')sim.voyage.start('demo')
else if(query.get("flight")==="1")sim.flight.toggle(true)
let time=0,last=0,frames=0,epoch=0,raf=0
function desktop(active){
  cancelAnimationFrame(raf)
  last=frames=0
  if(active){resize();raf=requestAnimationFrame(screenFrame)}
}
function screenFrame(stamp){
  if(document.hidden)last=0
  else frame(stamp)
  raf=requestAnimationFrame(screenFrame)
}
sim.vr=createVR(sim,ui,renderer,scene,frame,desktop)
function frame(stamp,pose,xrFrame) {
  const dt=!sim.voyage.paused&&last?Math.min(.075,(stamp-last)/1000):0
  last=stamp
  if(!pose&&!sim.flight.active&&!sim.voyage.active)ui.gamepad(dt)
  if(sim.voyage.active)sim.voyage.tick(dt)
  else if(sim.flight.active)sim.flight.tick(dt)
  else if(sim.started&&!sim.paused)advance(clock,sim.o,dt*params.rate)
  time+=dt
  const s=Object.assign(environment(params,sim.o,clock),{time,camera,stellar:clock.stellar,tilt:params.tilt,sunlight:params.sunlight,spinRate:sim.o.w})
  sim.state=s
  s.ease=sim.range.max-sim.range.min<.02?.35:1-(s.weight-sim.range.min)/(sim.range.max-sim.range.min)
  if(!sim.voyage.active)sim.surge=T.MathUtils.clamp(sim.surge+(sim.highTide?1:-1)*dt/5,0,1)
  s.surge=T.MathUtils.smoothstep(sim.surge,0,1)
  const standing=walker.grounded&&Math.abs(walker.pos.y-islandY)<.03&&Math.hypot(walker.pos.x+50,walker.pos.z+117)<4.99
  s.islandY=islandY=T.MathUtils.damp(islandY,43+6*s.ease+10*s.surge,1.36,dt)
  if(standing)walker.pos.y=islandY
  s.walker=walker
  s.weatherMode=params.weather;s.power=params.power;s.flash=clouds.flash;s.riding=rail.riding
  sway(s,dt)
  rail.update(s,dt,clock)
  walker.update(s,dt)
  if(sim.voyage.active&&!pose)sim.voyage.aim(s)
  if(pose)sim.vr.track(pose,xrFrame)
  s.space=sim.voyage.inSpace
  if(!s.space){
    wildlife.update(s,dt,sim.flight.active?sim.flight.frame:null)
    light(s)
    sky(s)
    islands(s,dt)
    falls(s,dt)
    terrain.update(s)
    botany.update(s,dt)
    hanging.update(s,dt)
    ui.beforeDraw()
    settlement.update(s)
    park.update(s)
    geysers.update(s,dt)
    clouds.update(s,dt)
    effects(s,dt)
    water.update(s,dt)
  }
  s.trainNear=rail.nearest;s.trainSpeed=rail.drive.v;s.geyser=geysers.active[0]
  audio.update(s)
  if(pose)sim.vr.render()
  else if(!sim.voyage.space(renderer,optics,s)){
    water.reflect(camera)
    if(optics)optics.draw(scene,camera,s)
    else renderer.render(scene,camera)
  }
  sim.voyage.capture()
  if(!s.space)ui.update(s,dt)
  stats(stamp)
  if(pose)return
  if(!frames)document.getElementById('boot')?.remove()
  frames++
  if(frames===15)epoch=stamp
  if(frames===75){
    sim.fps=60000/(stamp-epoch)
    if(!ultra&&sim.fps<29.5){scale=Math.max(.65,Math.sqrt(sim.fps/36));resize()}
  }
}
if(import.meta.env.DEV) Object.assign(window,{sim,scene,renderer})
raf=requestAnimationFrame(screenFrame)
