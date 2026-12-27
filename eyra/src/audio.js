// Local, synthesized audio. The first explicit toggle unlocks the audio device.
// Only scheduled Web Audio nodes produce sound, so irregular render timing
// doesn't change the cadence of a bird call or the pitch of a ringing tube.
const rand = (lo,hi) => lo + Math.random()*(hi-lo)
const pick = a => a[Math.floor(Math.random()*a.length)]
const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x))

function atmosphere(ctx) {
  const mix = ctx.createGain()
  mix.gain.value=0
  const master=ctx.createGain()
  master.gain.value=0
  mix.gain.value=1
  mix.connect(master).connect(ctx.destination)
  const noise = ctx.createBuffer(2,Math.ceil(ctx.sampleRate*4.8),ctx.sampleRate)
  const gust = ctx.createBuffer(2,noise.length,ctx.sampleRate)
  for(let channel=0;channel<2;channel++){
    const w=noise.getChannelData(channel), p=gust.getChannelData(channel)
    let low=0,mid=0
    for(let i=0;i<noise.length;i++){
      w[i]=rand(-1,1)
      low=.997*low+.075*w[i]
      mid=.98*mid+.19*w[i]
      p[i]=low*.31+mid*.23+w[i]*.085
    }
    // Blend the last few samples into the first to avoid a low-end tick.
    const seam=p[p.length-1]-p[0]
    for(let i=0;i<128;i++) p[i]+=seam*(1-i/128)
  }
  function filter(type,frequency,q) {
    const f=ctx.createBiquadFilter()
    f.type=type
    f.frequency.value=frequency
    f.Q.value=q
    return f
  }
  function pan(target,p) {
    const node=ctx.createStereoPanner()
    node.pan.value=clamp(p,-1,1)
    node.connect(target)
    return node
  }
  // Two low-pass echoes from the sides of the valley.
  const distant=ctx.createGain()
  distant.connect(mix)
  for(const side of [-1,1]){
    const echo=ctx.createDelay(.5), level=ctx.createGain()
    echo.delayTime.value=.289+.082*side
    level.gain.value=.18
    distant.connect(echo).connect(filter('lowpass',1920,.3)).connect(level).connect(pan(mix,side*.52))
  }
  function bed(buffer,type,hz,q,rate,bus=mix) {
    const src=ctx.createBufferSource(), eq=filter(type,hz,q)
    const gain=ctx.createGain(), stereo=pan(bus,0)
    gain.gain.value=0
    src.buffer=buffer
    src.loop=true
    src.playbackRate.value=rate
    src.connect(eq).connect(gain).connect(stereo)
    src.start(0,rand(0,buffer.duration))
    return {level:gain.gain,hz:eq.frequency,pan:stereo.pan}
  }
  const wind=bed(gust,'lowpass',440,.4,.84)
  const whistle=bed(noise,'bandpass',700,6,.92)
  const rain=bed(noise,'bandpass',3250,.67,.82)
  const embers=bed(gust,'bandpass',264,.54,1.15)
  const wheels=bed(gust,'bandpass',150,.7,.7),hiss=bed(noise,'bandpass',1500,.5,.9)
  const cataract=bed(noise,'bandpass',1350,.72,.75)
  const current=bed(gust,'lowpass',350,.78,1.28)
  const blower=bed(gust,'bandpass',85,1.71,.71,master)
  const relay=bed(noise,'bandpass',1370,4,.89,master)
  let nextJoint=0
  let nextCall=1.24,nextChime=2.85,nextDrop=0,nextCrack=0,last=-1,foot=1
  let wet=0,gravity=4

  function envelope(peak,at,attack,duration,target) {
    const level=ctx.createGain()
    level.gain.setValueAtTime(0,at)
    level.gain.linearRampToValueAtTime(peak,at+attack)
    level.gain.exponentialRampToValueAtTime(.00001,at+duration)
    level.connect(target)
    return level
  }
  function tone(target,at,start,end,amp,length,attack=.012) {
    const osc=ctx.createOscillator()
    osc.frequency.setValueAtTime(start,at)
    osc.frequency.exponentialRampToValueAtTime(end,at+length*.72)
    osc.connect(envelope(amp,at,attack,length,target))
    osc.start(at)
    osc.stop(at+length+.02)
  }
  function rush(at,hz,end,q,peak,length,p,attack=.004) {
    const src=ctx.createBufferSource(), eq=filter('bandpass',hz,q)
    eq.frequency.setValueAtTime(hz,at)
    eq.frequency.exponentialRampToValueAtTime(end,at+length)
    src.buffer=noise
    src.connect(eq).connect(envelope(peak,at,attack,length,pan(mix,p)))
    src.start(at,rand(0,Math.max(0,noise.duration-length)),length)
  }
  function call(t,day,amp) {
    const p=rand(-.91,.91), out=pan(distant,p)
    if(Math.random()<day) {
      const key=pick([830,1108,1245,1479,1661])*rand(.95,1.05)
      for(const [delay,note,bend] of [[0,.85,1.42],[.154,1.37,1.2],[.23,1.27,.91]]){
        tone(out,t+delay,key*note,key*bend,amp*.021,.161,.042)
        tone(out,t+delay,key*note*2.01,key*bend*2.01,amp*.003,.14,.041)
      }
      if(Math.random()<.51) tone(pan(distant,-p),t+.83,key*1.19,key*.74,amp*.009,.34,.059)
    } else {
      const key=pick([164.8,220,246.9,329.6])
      tone(out,t,key*.79,key,amp*.044,1.9,.35)
      tone(out,t,key*1.57,key*2.04,amp*.014,1.8,.33)
      tone(out,t+1.18,key*1.36,key,amp*.024,1.25,.19)
      for(let i=0;i<6;i++) tone(pan(distant,-p),t+i*.085,2800,2480,amp*.0035,.072)
    }
  }
  function chime(t,p,amp) {
    const out=pan(distant,p)
    const base=pick([329.63,440,493.88,659.25,739.99])
    const f=base*clamp(1+(gravity-4)*.009,.91,1.12)
    for(const [ratio,loudness] of [[1,.022],[1.002,.013],[2.71,.006],[4.13,.003]]){
      tone(out,t,f*ratio,f*ratio,loudness*amp,4.6/ratio,.009)
    }
  }

  function update(s) {
    const t=ctx.currentTime
    if(t-last<.05) return
    last=t
    const pos=s.camera.position, right=s.camera.matrixWorld.elements
    // At the orbital viewport the only sounds are on-board ventilation and
    // the rotating machinery. Surface sounds pass through a separate bus.
    mix.gain.setTargetAtTime(s.space?0:1,t,.19)
    blower.level.setTargetAtTime(s.space?.28:0,t,.23)
    blower.hz.setTargetAtTime(69+9*Math.sin(t*.61),t,.16)
    relay.level.setTargetAtTime(s.space?.033:0,t,.29)
    relay.hz.setTargetAtTime(527+85*Math.sin(t*.94),t,.13)
    if(s.space)return
    const fromFall=Math.hypot(pos.x+61,pos.z+101,.64*(pos.y-s.islandY+10))
    const falls=1/(1+(fromFall/19)**2)
    const wave=1/(1+(Math.hypot(pos.x+3,pos.z+4)/8)**2)
    const lift=wave*s.surge
    current.level.setTargetAtTime(.41*falls+.26*lift,t,.13)
    current.hz.setTargetAtTime(148+174*lift+210*falls,t,.14)
    cataract.level.setTargetAtTime(.138*falls+.078*lift,t,.19)
    cataract.pan.setTargetAtTime(clamp(((-61-pos.x)*right[0]+(-101-pos.z)*right[2])/Math.max(fromFall,.1),-1,1)*falls,t,.16)
    const dx=2.6-pos.x, dz=1-pos.z
    const dist=Math.hypot(dx,dz)
    const warmth=1/(1+.11*dist*dist)
    const facing=(dx*right[0]+dz*right[2])/Math.max(.5,dist)
    wet=s.rain
    gravity=s.weight ?? 4
    const swell=.76+.16*Math.sin(.78*t)+.08*Math.sin(2.91*t)
    const air=clamp(s.wind/9,0,1.3)*swell
    wind.level.setTargetAtTime(.096+air*.23,t,.21)
    wind.hz.setTargetAtTime(310+air*774,t,.18)
    whistle.level.setTargetAtTime(.036+.126*air,t,.15)
    whistle.hz.setTargetAtTime(360+174*air+39*Math.sin(.39*t),t,.2)
    whistle.pan.setTargetAtTime(.55*Math.sin(t*.41),t,.18)
    rain.level.setTargetAtTime(.097*wet,t,.14)
    embers.level.setTargetAtTime(.41*warmth,t,.072)
    embers.pan.setTargetAtTime(facing,t,.055)
    const train=clamp((s.trainSpeed??0)/9,0,1)/(1+((s.riding?3:s.trainNear??1e3)/11)**2)
    wheels.level.setTargetAtTime(1.15*train,t,.12)
    wheels.hz.setTargetAtTime(95+12*(s.trainSpeed??0),t,.2)
    if(train>.02&&t>=nextJoint){
      // Two axles of a bogie cross a rail joint.
      nextJoint=t+11/Math.max(1,s.trainSpeed)
      for(const d of [0,.12])tone(mix,t+d,170,82,.1*train,.09,.003)
    }
    const spray=(s.geyser??0)/(1+(Math.hypot(pos.x+34,pos.z-6)/9)**2)
    hiss.level.setTargetAtTime(.42*spray,t,.2)
    if(t>=nextCrack&&warmth>.017){
      nextCrack=t+rand(.065,.33)
      rush(t,rand(1400,4720),343,1.6,.65*warmth,rand(.022,.128),facing,.001)
    }
    if(t>=nextDrop&&wet>.03){
      nextDrop=t+rand(.042,.23)
      const p=rand(-1,1)
      rush(t,4200,930,.72,.145*wet,.05,p,.002)
      tone(pan(mix,p),t,540,rand(1090,1940),.014*wet,.073,.002)
    }
    if(t>=nextCall) {
      nextCall=t+rand(4.2,10)
      call(t,s.day,(1-.94*wet)*rand(.68,1.14))
    }
    if(t>=nextChime) {
      nextChime=t+rand(10,20)
      const p=rand(-.82,.82)
      chime(t,p,.71)
      if(Math.random()<.59) chime(t+rand(.24,.7),p,.48)
    }
  }
  function event(type,value=0) {
    const t=ctx.currentTime
    if(type==='thunder'){
      const at=t+Math.min(2.5,value),far=1/(1+value*.8)
      rush(at,190,52,.5,1.5*far,3.4,rand(-.6,.6),.05)
      rush(at+.25,110,42,.6,1.2*far,4.2,rand(-.6,.6),.3)
      if(value<.7)rush(at,2400,300,.6,.35*far,.5,0,.004)
      return
    }
    if(type==='horn'||type==='bell'||type==='brake'){
      const amp=1/(1+(value/26)**2)
      if(amp<.03)return
      if(type==='horn')for(const [d,length] of [[0,.42],[.55,.9]])for(const hz of [293.7,370,440])tone(distant,t+d,hz,hz*.995,.05*amp,length,.05)
      if(type==='bell')for(let i=0;i<7;i++)tone(distant,t+i*.52,i%2?988:1175,i%2?985:1172,.045*amp,.62,.004)
      if(type==='brake')rush(t,2600,900,3,.12*amp,1.6,0,.3)
      return
    }
    if(type==='step') {
      foot=-foot
      const size=clamp(.74+gravity*.072,.66,1.38)
      rush(t,225,86,.48,.57*size,.17,foot*.18)
      rush(t+.01,rand(850,1920),3180,.55,.11+.046*wet,.21,foot*.21,.022)
      tone(mix,t,113,55,.082*size,.14,.01)
    } else if(type==='jump') {
      rush(t,272,873,.85,.38,.35,0,.052)
      tone(mix,t,110,54,.095,.22)
    } else if(type==='throw') {
      rush(t,436,2651,1.2,.32,.31,.34,.092)
    } else if(type==='splash') {
      rush(t,351,1682,.64,.66,.48,0,.024)
      for(let i=0;i<14;i++){
        const at=t+rand(.014,.29), p=rand(-.61,.61)
        tone(pan(mix,p),at,rand(282,835),rand(978,2220),.033,.12,.006)
        rush(at,3220,1220,.75,.21,.14,p)
      }
    }
  }
  return {mix:master,update,event}
}

export function createAudio() {
  let ctx,sound,on=false,timer
  return {
    toggle(){
      if(!ctx) {
        const Audio=window.AudioContext || window.webkitAudioContext
        if(!Audio) return false
        ctx=new Audio()
        sound=atmosphere(ctx)
      }
      on=!on
      clearTimeout(timer)
      if(on) ctx.resume()
      sound.mix.gain.setTargetAtTime(on?.72:0,ctx.currentTime,.048)
      if(!on) timer=setTimeout(()=>ctx.suspend(),350)
      return on
    },
    update(s){if(on) sound.update(s)},
    event(type,value){if(on) sound.event(type,value)}
  }
}
