// SI units throughout, excluding labelled UI parameters. Local +Y is radial.
// The observer stands on the equator of a rigid, super-synchronously spinning moon.
import {irradiance} from './irradiance.js'
import { Vector3, MathUtils } from 'three'
export const RAD = Math.PI / 180, TAU = Math.PI * 2, G = 6.67430e-11
const k = 4 * Math.PI * G / 3
export const horizon = new Vector3(Math.sin(17*RAD), 0, -Math.cos(17*RAD))
export const axis = new Vector3(-horizon.z, 0, horizon.x)
const up = new Vector3(0,1,0)
// A fixed star over the few local days of an excursion. Positive projected
// longitude moves the star from the eastern horizon to the zenith meridian.
export const dawnAngle=22.44*RAD
export function starVector(stellar,declination){
  const angle=stellar+dawnAngle,dec=declination*RAD
  return horizon.clone().multiplyScalar(Math.cos(angle)*Math.cos(dec))
    .addScaledVector(up,Math.sin(angle)*Math.cos(dec)).addScaledVector(axis,Math.sin(dec))
}
export const wrap = a => MathUtils.euclideanModulo(a,TAU)
export const clamp = MathUtils.clamp

// spin: centrifugal acceleration at the equator as a percentage of self-gravity
export const defaults = {
  moonRadius: 5400, moonDensity: 4.8, planetRadius: 71000, planetDensity: 4.85,
  roche: 1, spin: 0, power: 1, rate: 36, sunlight: 1, albedo: .58, declination: -50, weather: 'auto', tilt: 1, seed: 4172
}
export function orbit(p) {
  const R = p.moonRadius*1000, Rp = p.planetRadius*1000
  const mu = k * p.planetDensity*1000 * Rp**3, g = k * p.moonDensity*1000 * R
  const roche = 2.44 * Rp * Math.cbrt(p.planetDensity / p.moonDensity)
  const a = p.roche * roche, n = Math.sqrt((mu+g*R*R)/a**3), w = Math.sqrt(p.spin*.01*g/R)
  return {R,Rp,mu,g,a,n,w,roche}
}

// (planet attraction at the surface) - (planet attraction at the centre).
// Keep finite moon radius here: near and far light phases differ measurably.
function components(o, phase) {
  const x = o.a*Math.cos(phase), y = o.a*Math.sin(phase), d = Math.hypot(x,y-o.R)
  const b = o.mu/d**3, c = o.mu/o.a**3
  return {horizontal:x*(b-c), radial:(y-o.R)*b-y*c, d}
}
export function gravity(o, phase, power=1) {
  const {horizontal,radial,d} = components(o, phase)
  const vertical = o.g - o.w**2*o.R - power*radial, lateral = power*horizontal
  const accel = horizon.clone().multiplyScalar(lateral)
  accel.y = -vertical
  const planet = horizon.clone().multiplyScalar(o.a*Math.cos(phase))
    .addScaledVector(up,o.a*Math.sin(phase)-o.R).normalize()
  return {planet,radius:Math.asin(o.Rp/d),accel,down:accel.clone().normalize(),
    weight:accel.length(),angle:Math.atan2(lateral,vertical),slope:lateral/vertical}
}

// Solve for the spin giving the requested max/min ratio at the reference radii.
// Maximum is not exactly at quadrature; search over the near and far sides.
export function extrema(o, power=1) {
  let min=Infinity,max=-Infinity,heavy=0,light=0
  for(let i=0;i<=1440;i++) {
    const a = -Math.PI/2+i*Math.PI/1440
    const {horizontal,radial}=components(o,a)
    const value=Math.hypot(power*horizontal,o.g-o.w**2*o.R-power*radial)
    if(value>max){max=value; heavy=a}
    if(value<min){min=value; light=a}
  }
  return {min,max,heavy,light}
}
function referenceSpin() {
  let lo=0,hi=60
  for(let i=0;i<25;i++) {
    const spin=(lo+hi)/2, {min,max}=extrema(orbit({...defaults,spin}))
    if(max/min < 1.5) lo=spin
    else hi=spin
  }
  return (lo+hi)/2
}
defaults.spin=referenceSpin()
export function createClock() {return {phase:22*RAD, stellar:135*RAD,elapsed:0}}
export function advance(clock, o, seconds) {
  clock.phase=wrap(clock.phase+(o.w-o.n)*seconds)
  clock.stellar=wrap(clock.stellar+o.w*seconds)
  clock.elapsed+=seconds
}
// Atmospheric tide. The tidal potential has two crests per synodic day, so the
// weather repeats every half turn of the planet across the sky. Thin, light air
// rises near the light phase; the resulting cloud and rain lag behind it.
export const stormLag=34*RAD, boreAngle=54*RAD
export const columnMass=2.18e4 // kg/m², constant in this model
export function atmosphere(p,f,clock) {
  const t=clock.elapsed/3600, drive=clamp(p.power,0,1)
  const crest=Math.cos(2*(clock.phase-Math.PI/2-stormLag))
  const slow=.05*Math.sin(t*1.31)
  const front=clamp(.5+.5*drive*crest-.24*(1-drive)+slow*(1-Math.abs(crest)),0,1)
  // Phase angle still to go until the converging air passes overhead.
  const half=MathUtils.euclideanModulo(clock.phase-boreAngle+Math.PI/2,Math.PI)-Math.PI/2
  const bore=half/(23*RAD)
  const gust=drive*Math.exp(-((half/(5.5*RAD))**2))
  const breeze=drive*clamp(f.slope,-.3,.3)*13
  return {front,bore,gust,breeze,pressure:columnMass*f.weight/100,scaleHeight:287*287/f.weight}
}
export function environment(p,o,clock) {
  const f = gravity(o,clock.phase,p.power)
  const sun=starVector(clock.stellar,p.declination)
  const t=clock.elapsed/3600
  const air=atmosphere(p,f,clock),{front}=air
  // Auto weather follows the tide in the air. Manual modes override it.
  const rain=p.weather==='rain'?1:p.weather==='auto'? MathUtils.smoothstep(front,.8,.99):0
  const cloud=({auto:.19+.76*front,clear:.06,mist:.75,rain:1})[p.weather]
  const mist= p.weather==='mist'?1:rain*.25
  const base=(1.7+rain*7+cloud*2)*(.92+.15*Math.sin(t*11))
  // Prevailing wind plus the tidal breeze along the orbital plane.
  const windVector=new Vector3(.89*base,0,.45*base)
    .addScaledVector(horizon,air.breeze*.55-air.gust*7)
  const wind=windVector.length()
  // Grey-body balance for 0.70 Lsun at 0.837 AU, with a prescribed greenhouse offset.
  const mean=278.3*(.70*p.sunlight*(1-.27)/.837**2)**.25-273.15+32
  const temp=mean+9*Math.sin(clock.stellar-.1)-rain*5
  const state={...f,...air,windVector,rising:Math.cos(clock.stellar+dawnAngle)>=0,sun,wind,rain,mist,cloud,temp,axis,albedo:p.albedo,sunlight:p.sunlight}
  return Object.assign(state,irradiance(state,p,o))
}
