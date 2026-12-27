import * as T from 'three'
import {RAD,clamp} from './physics.js'
import {createGlobe} from './globe.js'
import {icon} from './icons.js'

// The camera paths use fixed waypoints in the actual valley. The independent
// clock is a sequence of lighting cues, not an accelerated dynamics experiment.
export const acts=[
  [0,'Пробуждение','Озеро Рассвета'],
  [15,'Обратный водопад','Парящие сады'],
  [31,'Каменные врата','Архипелаг'],
  [43,'Обсерватория','Орбита Сферы'],
  [67,'Ночь прилива','Озеро Рассвета']
]
const end=83
const V=(...p)=>new T.Vector3(...p)
const {lerp,smoothstep}=T.MathUtils
const smooth=x=>x*x*(3-2*x)
const ramp=(x,a,b)=>smoothstep(x,a,b)
const track=(...points)=>new T.CatmullRomCurve3(points.map(a=>V(...a)))
const paths=[
  track([.4,5.3,8],[-.8,4.25,5.9],[-2.9,3.53,3.2],[-5.36,3.56,.93],[-6.94,4.27,.64]),
  track([-32,-27,-55],[-34,-21,-69],[-42,-15,-82],[-53,-7,-92],[-62,4,-97],[-66,12,-100]),
  track([-56,2,-121],[-64,2.82,-127.3],[-71.35,4.5,-132.68],[-82,7.7,-140],[-93,13,-151],[-104,28,-172],[-111,47,-189]),
  null,
  track([-5.86,4.16,-.94],[-4.4,3.72,.84],[-3.58,3.21,1.98],[-2.16,4.13,4.14],[.31,5.36,7.42])
]
export function composition(t,aspect=16/9){
  let segment=0
  while(segment+1<acts.length&&acts[segment+1][0]<=t)segment++
  const start=acts[segment][0],stop=acts[segment+1]?.[0]??end
  const u=clamp((t-start)/(stop-start),0,1)
  const f=lerp(u,smooth(u),.52)
  // Leave the camera moving at edits, ease the pitch changes around the cliff.
  const profile=[
    [135,153,22,31],[152,157,28,37],[344,362,31,39],
    [143,220,32,37],[241,222,25,30]
  ][segment]
  const stellar=lerp(profile[0],profile[1],f)
  const phase=lerp(profile[2],profile[3],f)
  const surge=segment===0?ramp(t,1,8):segment===4?1-ramp(u,.64,1):1
  const space=segment===3
  const portrait=clamp((1.32-aspect)/.86,0,1)
  const orbit={
    yaw:(lerp(5,-3,f)+portrait*1.2)*RAD,
    pitch:(-9.3-6*Math.sin(f*Math.PI)+portrait*5)*RAD,
    roll:(11-22*f)*RAD,altitude:390+480*smooth(f),
    range:lerp(260,156,Math.sin(f*Math.PI))+portrait*107,
    longitude:(26+11*f)*RAD
  }
  const pos=space?null:paths[segment].getPointAt(f)
  const center=V()
  let bank=0
  if(segment===0)center.set(-2.21-.64*f,lerp(6.58,4.97,f),-4.5)
  if(segment===1){center.set(-61,lerp(-10.5,-1,f),-107-f*10);bank=-.057*Math.sin(f*Math.PI)}
  if(segment===2){
    const heading=paths[2].getTangentAt(Math.min(1,f+.06))
    center.copy(pos).addScaledVector(heading,19)
    center.lerp(V(-155,48,-240),ramp(f,.38,.91))
    bank=.076*Math.sin(f*Math.PI*2)
  }
  if(segment===4)center.set(-3+3.89*f,lerp(5.04,8.46,f),-4.6)
  return {t,u,segment,space,stellar,phase,surge,orbit,pos,center,bank}
}
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const select=s=>document.querySelector(s)
export function createVoyage(sim){
  let mode='',elapsed=0,paused=false,saved=null,pose=null,globe=null
  let dx=0,dy=0,zoom=1,drag=null,still=false,freeTime=0
  const {camera,canvas,walker:w}=sim
  const overlay=document.createElement('div')
  overlay.id='cinema'
  overlay.hidden=true
  overlay.innerHTML=`
    <div class="cin-top">
      <div class="cin-brand"><span>СФЕРА</span> <i></i> <span id="cinPlace"></span></div>
      <div class="cin-tools">
        <button id="cinSound" title="Звук" aria-label="Звук">${icon('mute')}</button>
        <button id="cinPhoto" title="Сохранить кадр" aria-label="Сохранить кадр">${icon('camera')}</button>
        <button id="cinFull" title="Во весь экран" aria-label="Во весь экран">${icon('expand')}</button>
        <button id="cinClose" title="Вернуться к прогулке (Esc)" aria-label="Вернуться к прогулке">${icon('close')}</button>
      </div>
    </div>
    <div class="cin-bottom">
      <div class="cin-title"><div><small id="cinLabel"></small><strong id="cinTitle"></strong></div><button id="cinStay"></button></div>
      <div class="cin-playback">
        <button id="cinPlay" aria-label="Приостановить">${icon('pause')}</button>
        <div class="cin-rail">${acts.map(([t,title],i)=>`<button class="cin-chapter" title="${title}" aria-label="${title}" data-chapter="${i}" style="flex:${(acts[i+1]?.[0]??end)-t}"><i></i></button>`).join('')}</div>
        <output id="cinTime"></output>
      </div>
    </div>`
  document.body.append(overlay)
  const chapters=[...overlay.querySelectorAll('.cin-chapter')]
  const play=select('#cinPlay'),stay=select('#cinStay'),sound=select('#cinSound')
  const stageNames=['К озеру','В сады','В сады','На орбиту','К озеру']
  let prev=-1,lastAction=0
  function wake(){
    if(!mode)return
    lastAction=performance.now()
    overlay.classList.remove('quiet')
  }
  for(const event of ['pointerdown','pointermove','keydown','wheel'])window.addEventListener(event,wake,{passive:true,capture:true})
  function refresh(){
    const {segment,u}=pose
    if(prev!==segment){
      wake()
      prev=segment
      select('#cinTitle').textContent=mode==='orbit'?'Сфера':acts[segment][1]
      select('#cinPlace').textContent=acts[segment][2]
      select('#cinLabel').textContent=mode==='orbit'?'ОБЗОР · ПОВОРОТ МЫШЬЮ ИЛИ ПАЛЬЦЕМ':
        'ВЕЛИКИЙ ПРИЛИВ  /  0'+(segment+1)
      stay.textContent=mode==='orbit'?'К прогулке':stageNames[segment]
    }
    if(!paused&&performance.now()-lastAction>3300)overlay.classList.add('quiet')
    for(let i=0;i<chapters.length;i++)chapters[i].style.setProperty('--part',(i<segment?100:i===segment?u*100:0)+'%')
    const output=select('#cinTime')
    const timer=mode==='orbit'?Math.round(pose.orbit.altitude)+' км':fmt(elapsed)+' / '+fmt(end)
    if(output.value!==timer)output.value=timer
  }
  function resetView(){
    dx=dy=0;zoom=1;drag=null
  }
  function setPaused(val){
    paused=val
    play.innerHTML=icon(paused?'start':'pause')
    play.setAttribute('aria-label',paused?'Продолжить':'Приостановить')
    overlay.classList.toggle('held',paused)
  }
  function start(which='demo',t=0,immersive=false){
    if((sim.vr?.session&&!immersive)||sim.flight.active)return
    if(!mode){
      saved={clock:{...sim.clock},weather:sim.params.weather,zoom:camera.zoom,surge:sim.surge}
      sim.params.weather='clear'
    }
    mode=which;elapsed=t;prev=-1;freeTime=0
    overlay.hidden=false
    document.body.classList.add('voyaging')
    overlay.classList.toggle('space-view',mode==='orbit')
    overlay.classList.remove('clean')
    sound.innerHTML=select('[data-action="audio"]').innerHTML
    resetView()
    setPaused(false)
    tick(0)
  }
  function stop(){
    if(!mode)return
    mode='';pose=null
    overlay.hidden=true
    document.body.classList.remove('voyaging')
    Object.assign(sim.clock,saved.clock)
    sim.params.weather=saved.weather
    sim.surge=saved.surge
    camera.zoom=saved.zoom
    camera.updateProjectionMatrix()
    resetView();saved=null
    setPaused(false)
    if(weEnteredFullScreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
    weEnteredFullScreen=false
  }
  function tick(dt){
    if(!mode)return
    if(!paused){
      if(mode==='orbit')freeTime+=dt
      else elapsed+=dt
    }
    if(elapsed>=end){stop();return}
    const t=mode==='orbit'?55.8+7.6*Math.sin(freeTime*.063):elapsed
    pose=composition(t,camera.aspect)
    if(mode==='orbit'){
      pose.orbit.pitch=-9*RAD
      pose.orbit.roll=(-9+4*Math.sin(freeTime*.062))*RAD
      pose.orbit.yaw=3*RAD
      pose.orbit.range=(192+34*Math.cos(freeTime*.15))*Math.max(1,1.14/camera.aspect)
      pose.orbit.altitude=560+60*Math.sin(freeTime*.19)
      pose.orbit.longitude=(31+3*Math.sin(freeTime*.112))*RAD
    }
    pose.orbit.yaw+=dx
    pose.orbit.pitch=clamp(pose.orbit.pitch+dy,-1.54,1.54)
    pose.orbit.zoom=zoom
    sim.clock.stellar=pose.stellar*RAD
    sim.clock.phase=pose.phase*RAD
    sim.surge=pose.surge
    refresh()
  }
  function aim(s){
    if(!mode||pose.space)return
    const {pos,center,segment,bank}=pose
    if(segment===1||segment===2){
      pos.y+=s.islandY;center.y+=s.islandY
    }
    camera.position.copy(pos)
    camera.lookAt(center)
    camera.rotateY(-dx)
    camera.rotateX(dy)
    camera.rotateZ(bank)
    camera.zoom=(camera.aspect<.9?.81:1.06)*zoom
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function space(renderer,optics,s,stereo=null){
    if(!pose?.space)return false
    globe??=createGlobe(sim.low,sim.params.seed)
    globe.draw(renderer,optics,s,sim.o,camera.aspect,mode==='orbit'?freeTime:elapsed-43,pose.orbit,stereo)
    return true
  }
  // A scene capture is read at the end of the frame, before the GL drawing
  // buffer is released. Browser controls and chapter titles are excluded.
  function capture(){
    if(!still)return
    still=false
    canvas.toBlob(blob=>{
      if(!blob)return
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob)
      link.download='sfera-'+new Date().toISOString().replace(/[:.]/g,'-')+'.jpg'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),4000)
    },'image/jpeg',.96)
  }
  function seek(t){
    if(!mode||mode==='orbit')return
    elapsed=clamp(t,0,end-.01);resetView();tick(0)
  }
  function visit(){
    const {space,segment,phase,stellar}=pose
    if(mode==='orbit'){stop();return}
    if(space){start('orbit');return}
    stop()
    Object.assign(sim.clock,{phase:phase*RAD,stellar:stellar*RAD})
    sim.params.weather='clear'
    sim.started=sim.paused=true
    sim.setTide(true,true)
    if(segment===1||segment===2)sim.onIsland()
    else {
      w.teleport(0)
      w.yaw=-.162;w.pitch=.007
    }
  }
  select('#cinClose').onclick=stop
  stay.onclick=visit
  play.onclick=()=>setPaused(!paused)
  sound.onclick=()=>{
    const btn=select('[data-action="audio"]')
    btn.click();sound.innerHTML=btn.innerHTML
  }
  select('#cinPhoto').onclick=()=>{still=true}
  const full=select('#cinFull')
  let weEnteredFullScreen=false
  if(!document.fullscreenEnabled)full.hidden=true
  full.onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else {await document.documentElement.requestFullscreen();weEnteredFullScreen=true}
    }catch{full.hidden=true}
  }
  chapters.forEach((button,i)=>button.onclick=()=>seek(acts[i][0]))
  window.addEventListener('keydown',e=>{
    if(sim.vr?.session||!mode||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.key==='Tab')return
    if(e.target.matches('button')&&e.code==='Enter')return
    e.stopImmediatePropagation()
    e.preventDefault()
    if(e.repeat)return
    if(e.code==='Escape'||e.code==='KeyX')stop()
    else if(e.code==='Space')setPaused(!paused)
    else if(e.code==='KeyH')overlay.classList.toggle('clean')
    else if(e.code==='KeyB')still=true
    else if(e.code==='KeyR')resetView()
    else if(e.code==='ArrowRight')seek(acts[(pose.segment+1)%acts.length][0])
    else if(e.code==='ArrowLeft')seek(acts[(pose.segment+acts.length-1)%acts.length][0])
    else if(/^Digit[1-5]$/.test(e.code))seek(acts[Number(e.code.at(-1))-1][0])
  },true)
  canvas.addEventListener('pointerdown',e=>{
    if(sim.vr?.session||!mode||drag)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    canvas.setPointerCapture(drag.id)
  })
  canvas.addEventListener('pointermove',e=>{
    if(!mode||e.pointerId!==drag?.id)return
    dx-=(e.clientX-drag.x)*1.55/(innerHeight*zoom)
    dy=clamp(dy+(e.clientY-drag.y)*1.55/(innerHeight*zoom),-1.32,1.32)
    drag.x=e.clientX;drag.y=e.clientY
  })
  canvas.addEventListener('lostpointercapture',()=>{drag=null})
  canvas.addEventListener('dblclick',()=>{if(mode)resetView()})
  canvas.addEventListener('wheel',e=>{
    if(!mode)return
    e.preventDefault();zoom=clamp(zoom*Math.exp(-.00155*e.deltaY),.69,3.4)
  },{passive:false})
  return {start,stop,seek,tick,aim,space,capture,
    orbitScene(){
      globe??=createGlobe(sim.low,sim.params.seed)
      return globe.scene
    },
    hold(){setPaused(!paused)},
    get active(){return !!mode},get paused(){return !!mode&&paused},get inSpace(){return !!pose?.space},get pose(){return pose}}
}
