// Longitudinal dynamics of the tidal train. On level track the slanted gravity
// acts as a gradient of up to 20 %, so the train needs a rack rail, climbs when
// the map says "flat", and returns energy when it runs down the tide.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const cruise=9.5,mass=42000,brake=.62,maxEffort=1.55,powerLimit=9.5
// Weak gravity makes curves slow: a lateral pull of 1.2 m/s² already leans a
// passenger by 17°. Look back from every curve to start braking in time.
export function speedProfile(route){
  const n=route.count,ds=route.step,q={},limit=new Float32Array(n)
  for(let i=0;i<n;i++)limit[i]=Math.min(cruise,Math.sqrt(1.2/Math.max(1e-4,Math.abs(route.at(i*ds,q).curve))))
  // The whole consist has to clear a curve before the train accelerates.
  const clear=limit.map((_,i)=>{let v=cruise;for(let k=-1;k*ds<24;k++)v=Math.min(v,limit[((i-k)%n+n)%n]);return v})
  for(let i=2*n;i>=0;i--){const a=i%n,b=(i+1)%n;clear[a]=Math.min(clear[a],Math.sqrt(clear[b]**2+2*brake*.8*ds))}
  return clear
}
export function createDrive(route,start){
  const profile=speedProfile(route)
  const stations=route.stations,L=route.length
  const lead=11.5 // the middle of the train stops at the middle of a platform
  const d={s:(((start??0)%L)+L)%L,v:4,stop:0,dwell:0,at:null,power:0,energy:0,along:0,force:0,accel:0,odometer:0}
  const gapTo=i=>(((stations[i].s+lead-d.s)%L)+L)%L
  d.stop=stations.map((_,i)=>[gapTo(i),i]).sort((a,b)=>a[0]-b[0])[0][1]
  d.distance=()=>gapTo(d.stop)
  const point={}
  d.step=(g,dt)=>{
    const n=Math.max(1,Math.ceil(dt/.02)),h=dt/n
    for(let i=0;i<n;i++){
      route.at(d.s-lead,point)
      const k=1/Math.hypot(1,point.grade)
      // Gravity component along the direction of travel, m/s².
      d.along=(g.x*point.tx+g.z*point.tz+g.y*point.grade)*k
      if(d.dwell>0){
        d.dwell-=h;d.v=0;d.accel=0;d.power=0;d.force=-d.along
        if(d.dwell<=0){d.at=null;d.stop=(d.stop+1)%stations.length}
        continue
      }
      let left=gapTo(d.stop)
      if(left>L-3)left=0
      const want=Math.min(profile[Math.floor(d.s/route.step)%route.count],Math.sqrt(2*brake*Math.max(0,left-.02))+.05)
      const drag=.012+.0011*d.v*d.v
      const effort=clamp(clamp((want-d.v)*2.2,-1.1,.75)-d.along+drag,-2.4,Math.min(maxEffort,powerLimit/Math.max(1,d.v)))
      d.accel=effort+d.along-drag
      const before=d.v
      d.v=Math.max(0,d.v+d.accel*h)
      const move=(before+d.v)*.5*h
      d.force=effort
      d.power=effort*d.v*mass
      d.energy+=d.power*h
      d.s=(d.s+Math.min(move,left))%L
      d.odometer+=Math.min(move,left)
      if(left-move<.06){d.dwell=11;d.at=stations[d.stop];d.v=0}
    }
    return d
  }
  return d
}
