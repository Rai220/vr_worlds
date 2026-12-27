// Direct stellar beam and planetshine at the observer, before display exposure.
// Fluxes are bolometric W/m². The local horizontal excludes the tilt of the tide.
import {Vector3,MathUtils} from 'three'
const {clamp,smoothstep}=MathUtils
const PI=Math.PI,rad=PI/180
export const starRadius=Math.asin(.9*695700/(.837*149597870.7))
export const stellarFlux=1361*.70/.837**2

// Fraction of a circular stellar disk left after occultation. The disk of the
// star is tiny, so the overlap can be evaluated in its tangent plane.
export function openDisk(distance,r,R=starRadius){
  if(distance>=r+R)return 1
  if(distance<=Math.abs(r-R))return r>=R?0:1-(r/R)**2
  const a=Math.acos(clamp((distance**2+R**2-r**2)/(2*distance*R),-1,1))
  const b=Math.acos(clamp((distance**2+r**2-R**2)/(2*distance*r),-1,1))
  const covered=R*R*(a-Math.sin(2*a)/2)+r*r*(b-Math.sin(2*b)/2)
  return clamp(1-covered/(PI*R*R),0,1)
}
function aboveHorizon(y){
  const x=clamp(y/Math.sin(starRadius),-1,1)
  return (Math.acos(-x)+x*Math.sqrt(1-x*x))/PI
}
// Kasten–Young relative air mass, neglecting refractive bending.
export function airMass(y) {
  const sine=clamp(y,0,1)
  return 1/(sine+.50572*(6.07995+Math.asin(sine)/rad)**-1.6364)
}

// Equal solid angles, Fibonacci lattice on a spherical cap. Reuse the azimuths.
const count=1024
const azimuths=Array.from({length:count},(_,i)=>{
  const angle=i*PI*(3-Math.sqrt(5))
  return [Math.cos(angle),Math.sin(angle)]
})

// Integrate L = F * albedo / pi * max(0,normal·sun) over the actual *nearby*
// disk. A distant phase law overestimates thin crescents at Roche separation.
// Return the first directional moment as well as the irradiance on a level plane.
export function reflectedLight(planet,radius,sun,albedo,opticalDepth=0,moonRatio=0) {
  const vector=new Vector3()
  let lit=0
  const radiusSin=Math.sin(radius), area=1-Math.cos(radius)
  const right= new Vector3(1,0,0)
  if(Math.abs(planet.x)>.9)right.set(0,0,1)
  right.cross(planet).normalize()
  const other=new Vector3().crossVectors(planet,right)
  const ps=planet.dot(sun)
  const shadow=moonRatio>0&&ps<-.83
  const moonOffset=new Vector3(0,moonRatio,0)
  for(let i=0;i<count;i++){
    const [x,y]=azimuths[i]
    const ct=1-area*(i+.5)/count,st=Math.sqrt(1-ct*ct)
    const dx=ct*planet.x+st*(x*right.x+y*other.x)
    const dy=ct*planet.y+st*(x*right.y+y*other.y)
    const dz=ct*planet.z+st*(x*right.z+y*other.z)
    const t=ct-Math.sqrt(Math.max(0,radiusSin*radiusSin-st*st))
    const ds=dx*sun.x+dy*sun.y+dz*sun.z
    let incidence=(t*ds-ps)/radiusSin
    if(incidence<=0)continue
    lit++
    if(dy<=0||!albedo)continue
    if(shadow){
      // From the emitting patch, test the star against the moon's silhouette.
      const d=Math.hypot(t*dx,t*dy+moonOffset.y,t*dz)
      const c=-(t*ds+moonOffset.y*sun.y)/d
      if(c>.97)incidence*=openDisk(Math.acos(clamp(c,-1,1)),Math.asin(moonRatio/d))
    }
    const value=incidence*(opticalDepth?Math.exp(-airMass(dy)*opticalDepth):1)
    vector.x+=dx*value;vector.y+=dy*value;vector.z+=dz*value
  }
  vector.multiplyScalar(2*area*albedo/count)
  const normal=vector.length(),horizontal=vector.y
  return {normal,horizontal,direction:normal?vector.normalize():planet.clone(),lit:lit/count}
}
export function irradiance(s,p,o){
  const {sun,planet,radius,rain,mist,cloud}=s
  const altitude=Math.asin(clamp(sun.y,-1,1)),am=airMass(sun.y)
  const separation=Math.acos(clamp(sun.dot(planet),-1,1))
  const visibleStar=openDisk(separation,radius)
  const atmosphere=.105+.033*cloud+.48*rain+.25*mist
  const transmission=Math.exp(-atmosphere*am)
  const flux=p.sunlight*stellarFlux
  const direct=aboveHorizon(sun.y)*visibleStar*transmission
  const planetDistance=o.Rp/Math.sin(radius)
  const ref=reflectedLight(planet,radius,sun,p.albedo,atmosphere,o.R/planetDistance)
  const twilight=smoothstep(altitude,-13*rad,2*rad)
  const day=twilight*(.24+.76*smoothstep(altitude,-2*rad,14*rad))*(.07+.93*visibleStar)
  const dusk=smoothstep(altitude,-13*rad,-1*rad)*(1-smoothstep(altitude,1*rad,18*rad))*visibleStar
  return {flux,altitude,airMass:am,visibleStar,direct,day,dusk,
    starIrradiance:flux*direct*Math.max(0,sun.y),
    planetIrradiance:flux*ref.horizontal,planetLight:ref.normal,
    reflectedDir:ref.direction,illuminated:ref.lit,phaseAngle:PI-separation,
    moonRatio:o.R/planetDistance}
}
