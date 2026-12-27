import * as T from 'three'
const C=n=>new T.Color(n)
export function createLight(scene,low,ultra=false){
  scene.fog=new T.FogExp2(0xffd9ab,.0058)
  // Only the stronger beam casts a real-time shadow. The other still supplies
  // diffuse and specular lighting from its own azimuth and elevation.
  const key=new T.DirectionalLight(),fill=new T.DirectionalLight()
  const hemi=new T.HemisphereLight()
  scene.add(key,key.target,fill,fill.target,hemi)
  key.castShadow=true
  const shadow=key.shadow
  Object.assign(shadow.camera,{left:-39,bottom:-39,right:39,top:39,near:1,far:240})
  shadow.camera.updateProjectionMatrix()
  shadow.mapSize.setScalar(ultra?4096:low?1024:2048)
  shadow.normalBias=.033
  shadow.bias=-.00017
  const tide=new T.PointLight(0x43faff,0,12,1.78)
  scene.add(tide)
  const night=C(0x192443), sunset=C(0xff976d), sunrise=C(0xffb488), noon=C(0x92c3dc), mist=C(0x9cb4bf)
  const lightSky=C(0xcbebff),darkSky=C(0x546fae), soil=C(0xc49c79),darkSoil=C(0x54618d)
  const warm=C(0xff9867), skyDusk=C(0xffc09e), duskSoil=C(0xb96b61), cool=C(0xadcbf9)
  const starTint=new T.Color(),planetTint=C(0xffc699)
  const temp=new T.Color(),bounce=C(0xffb27e),storm=C(0xbfd4ff)
  function beam(source,dir,color,energy,position) {
    source.target.position.copy(position)
    source.position.copy(position).addScaledVector(dir,110)
    source.target.updateMatrixWorld()
    source.color.copy(color)
    source.intensity=energy
  }
  return function light(s) {
    const {camera,day,rain,sun,airMass,dusk,planetLight,direct,sunlight}=s
    tide.position.set(-3,3.8+.84*Math.sin(s.time*1.4),-4)
    tide.intensity=(s.surge||0)*(21-13*s.day)
    const cloud=Math.max(rain,s.mist*.85)
    const sunsetColor=s.rising?sunrise:sunset
    // Camera exposure adapts to the loss of daylight. The physical irradiance
    // values shown by the observatory are independent of the display transform.
    // Oron covers hundreds of times more sky than the Moon does for Earth. A
    // full disk returns about a tenth of the daylight, as bright as an office.
    const dark=(1-day)**2
    const exposed=1+15*dark/(1+planetLight*17)
    const gain=sunlight*exposed
    const starPower=5.35*gain*direct
    const planetPower=5.35*gain*planetLight
    const nightFill=Math.min(1,planetLight*16)
    s.flash??=0
    s.exposure=exposed
    s.planetGlow=nightFill
    s.skyLight=day+.62*(1-day)*nightFill
    scene.fog.color.copy(noon).lerp(sunsetColor,.28+.72*dusk)
      .lerp(temp.copy(night).lerp(cool,.05*nightFill).lerp(bounce,.13*nightFill),1-Math.min(1,day+dusk*.47))
      .lerp(mist,cloud*(.08+.92*day))
    scene.fog.density=.00345+rain*.008+s.mist*.024+dusk*.00065
    s.fogColor=scene.fog.color
    // Short wavelengths are preferentially scattered out of the direct beam.
    starTint.setRGB(1,.95*Math.exp(-.048*airMass),.86*Math.exp(-.125*airMass))
    s.starTint=starTint
    s.key=key
    const primary=starPower>=planetPower
    beam(primary?key:fill,sun,starTint,starPower,camera.position)
    beam(primary?fill:key,s.reflectedDir,planetTint,planetPower,camera.position)
    // The star is a point, Oron is a lamp fifty degrees wide: its shadows melt.
    shadow.radius=primary?2.1:6.2
    // Wrap light around objects from the whole lit part of the giant's disk.
    const area=nightFill*(1-day)
    hemi.position.set(0,1,0).addScaledVector(s.reflectedDir,1.6*area).normalize()
    hemi.intensity=.42+1.55*area+(1.31+.3*cloud)*day*sunlight+.47*dusk+s.flash*2.6
    hemi.color.copy(darkSky).lerp(bounce,area*.72).lerp(lightSky,day).lerp(s.rising?skyDusk:warm,.49*dusk)
    hemi.groundColor.copy(darkSoil).lerp(soil,day).lerp(duskSoil,dusk*.52)
    if(s.flash>.01)hemi.color.lerp(storm,Math.min(1,s.flash))
  }
}
