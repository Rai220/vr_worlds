import '@fontsource-variable/manrope'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './ui.css'
import './explore.css'
import {viewfinder,journalPanel,createJournal} from './journal.js'
import {miniOrbit,orbitPanel,bindOrbit} from './orrery.js'
import {RAD,wrap,clamp} from './physics.js'
import {sites} from './walker.js'
import {panelHtml,bindPanels,fmt} from './panels.js'
import {icon} from './icons.js'

const $=s=>document.querySelector(s)
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
const tool=(key,label,glyph=key)=>`<button class="tool" data-action="${key}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`

function dial(){
  let ticks=''
  for(let i=0;i<72;i++){
    const long=i%6===0
    ticks+=`<path transform="rotate(${i*5} 45 45)" d="M45 4v${long?6:2.7}" opacity="${long?.84:.45}"/>`
  }
  return `<svg class="dial" viewBox="0 0 90 90" fill="none" stroke="currentColor">
    <circle cx="45" cy="45" r="44" fill="#16262c66" stroke="#ffffff5e"/>
    ${ticks}
    <path d="M27 45h36M45 28v33" stroke-dasharray="2 3" opacity=".6"/>
    <circle cx="45" cy="45" r="31" stroke="#ffffff33"/>
    <g id="needle" fill="var(--gold)" stroke="var(--gold)">
      <path d="M45 17v55" stroke-width="1.65"/><path d="M45 77l-5-11 5 2 5-2z"/>
      <circle cx="45" cy="45" r="4" fill="#242a26" stroke-width="2"/>
    </g>
  </svg>`
}
function compass(){
  const dirs=['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ']
  let lines=''
  for(let i=-10;i<=82;i++){
    const n=(i+72)%72,label=n%9===0?dirs[n/9]:''
    lines+=`<span style="left:${i*17}px" class="${label?'major':n%3===0?'minor':''}">${label}</span>`
  }
  return `<div id="compass"><div id="ruler">${lines}</div><i></i></div>`
}

export function createInterface(sim){
  const {walker:w,canvas,params:p}=sim
  const ui=$('#ui')
  const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
  if(touch)document.body.classList.add('mobile')
  ui.innerHTML=`
    <div class="shade"></div>
    <div id="overlay">
      <header>
        <a id="worlds" href="${$('#back').getAttribute('href')}" aria-label="Миры" title="К выбору миров">${icon('next',16)}<span>Миры</span></a>
        <button data-action="help" class="brand" aria-label="Сфера · Путеводитель">
          <img width="53" height="53" src="./eyra.svg" alt="">
          <span>СФЕРА<small>ДОЛИНА ВЕТРОВ</small></span>
        </button>
        <button data-action="map" class="location" aria-label="Открыть карту">
          <span id="area">Озеро Рассвета</span>
          <small><span id="weatherIcon">${icon('sun',15)}</span><span id="temp"></span><i></i>${icon('wind',15)}<span id="wind"></span></small>
        </button>
      </header>
      ${compass()}<div class="observatory">${miniOrbit}
        <div class="premiere">
          <button id="begin" data-action="demo" title="Смотреть полёт от озера до орбиты (X)">${icon('start',14)} Великий прилив</button>
          <button id="surge" data-action="tide" aria-label="Поднять или опустить воду" aria-pressed="${sim.highTide}" title="Левитация воды (V)">${icon('surge')}</button>
        </div>
        <button data-action="fly" id="soar" title="Полёт со скатом (K)">${icon('flight',21)} Полёт со скатом</button>
      </div>
      <nav>
        <button class="tool" id="vr-open" aria-label="VR · Sony PS VR2" title="Sony PS VR2" data-action="vr" aria-controls="vr">VR</button>
        ${tool('audio','Звук','mute')}${tool('journal','Полевой журнал (J)')}${tool('map','Карта (M)')}${tool('settings','Настройки мира (G)')}${tool('help','Путеводитель (?)')}
      </nav>
      <button class="instrument" data-action="physics" aria-label="Гравитация и приливные фазы">
        ${dial()}
        <span class="readout">
          <span class="phase"><i></i><span id="phaseName"></span>${icon('next',12)}</span>
          <span class="force"><b id="weight"></b><span>м/с²</span></span>
          <span class="angle">Наклон <span id="angle"></span></span>
        </span>
      </button>
      <div class="hints desktop">
        <span><kbd>WASD</kbd> Идти</span><span>${icon('mouse',18)} Обзор</span><span><kbd>Пробел</kbd> Прыжок</span><span><kbd>F</kbd> Бросок</span><span><kbd>T</kbd> Фаза</span>
      </div>
      <div class="touch" id="stick"><div></div></div>
      <div class="touch" id="actions">${tool('throw','Бросить шар')}${tool('jump','Прыжок')}</div>
      <div id="reticle"></div>
      <div id="trainHud" hidden>
        <span class="phase">${icon('train',15)}<span id="trainStop"></span></span>
        <div><b id="trainSpeed"></b> км/ч<i></i>Прилив <b id="trainGrade"></b> ‰<i></i><span id="trainMode"></span> <b id="trainPower"></b> кВт</div>
      </div>
      <button data-action="use" id="prompt" hidden><kbd class="desktop">E</kbd><span></span></button>
      <button data-action="clock" id="paused" hidden>${icon('start',13)} Орбита на паузе</button>
    </div>
    ${panelHtml(sim)}${orbitPanel}${journalPanel}${viewfinder}
    <button id="endFlight" data-action="fly">${icon('close',18)} Завершить полёт</button>
    <div id="toast" role="status"></div>`
  let target=null
  let selected='',toastTimer,lockHint=false,drag=null,stick=null,weather=''
  const elements=Object.fromEntries(['temp','wind','weatherIcon','weight','angle','phaseName','area','ruler','needle','paused','toast','prompt','trainHud','trainStop','trainSpeed','trainGrade','trainMode','trainPower'].map(key=>[key,$('#'+key)]))
  function notify(text) {
    sim.vr?.notice(text)
    clearTimeout(toastTimer)
    elements.toast.textContent=text
    elements.toast.classList.add('active')
    toastTimer=setTimeout(()=>elements.toast.classList.remove('active'),2200)
  }
  function release(){
    drag=null
    stick=null
    w.keys.clear()
    w.stick.x=w.stick.y=0
    $('#stick div').style.transform=''
    canvas.classList.remove('looking')
  }
  function close(){
    if(selected) $('#'+selected).hidden=true
    selected=''
    ui.classList.remove('show-panel')
    document.querySelectorAll('nav button').forEach(btn=>btn.classList.remove('active'))
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
  }
  const journal=createJournal(sim,close,notify)
  const orbit=bindOrbit(sim,close,notify)
  const panels=bindPanels(sim,close,notify)
  function open(id){
    const key=id==='physics'?'settings':id
    const same=key===selected
    close();release();journal.stop()
    if(same&&id!=='physics')return
    if(document.pointerLockElement)document.exitPointerLock()
    ui.classList.remove('hidden')
    selected=key
    $('#'+key).hidden=false
    ui.classList.add('show-panel')
    $('nav [data-action="'+key+'"]')?.classList.add('active')
    if(id==='journal')journal.show()
    panels.show(id)
  }
  function audio(){
    const btn=$('[data-action="audio"]'),on=sim.audio.toggle()
    btn.innerHTML=icon(on?'sound':'mute')
    btn.classList.toggle('playing',on)
    btn.setAttribute('aria-pressed',on)
    notify(on?'Звук включён':'Звук выключен')
  }
  function act(action){
    if(action==='demo'||action==='space'){
      close();release();journal.stop()
      if(document.pointerLockElement)document.exitPointerLock()
      ui.classList.remove('hidden')
      sim.voyage.start(action==='space'?'orbit':'demo')
      return
    }
    if(action==='island'){close();sim.onIsland();notify('Парящие сады')}
    if(action==='tide'){
      sim.setTide(!sim.highTide)
      notify(sim.highTide?'Вода поднимается':'Вода возвращается в озеро')
    }
    if(action==='fly'){
      close();release();journal.stop()
      if(document.pointerLockElement)document.exitPointerLock()
      ui.classList.remove('hidden')
      sim.flight.toggle()
    }
    if(action==='jump'){w.jump=true;sim.started=true}
    if(action==='throw'){w.toss();sim.started=true}
    if(action==='use')target?.act()
    if(action==='close')close()
    if(action==='audio')audio()
    if(action==='phase'){
      const {min,max}=sim.range
      panels.phase(sim.state.weight>(min+max)/2?'light':'heavy')
    }
    if(action==='pause')panels.toggle()
    if(action==='home'){sim.restart();notify('Озеро Рассвета')}
    if(['map','settings','help','physics','orbit','journal','vr'].includes(action))open(action)
  }
  const padActions=['jump','throw','use','phase','pause','home']
  let lastPad=-1,pressed=0
  function gamepad(dt){
    // The touch joystick owns the shared walker axes until pointer capture ends.
    if(stick===null)w.stick.x=w.stick.y=0
    let device
    try {
      device=navigator.getGamepads?.().find(g=>g?.connected&&g.mapping!=='xr-standard')
    }catch{ /* Gamepad can be blocked by the embedding page. */ }
    if(!device){lastPad=-1;pressed=0;return}
    if(device.index!==lastPad){lastPad=device.index;pressed=0}
    let down=0
    for(let i=0;i<padActions.length;i++)if(device.buttons[i]?.pressed)down|=1<<i
    // Sample buttons even in menus so holding one cannot trigger an action on exit.
    const newlyPressed=down&~pressed
    pressed=down
    if(selected||journal.active||stick!==null||document.hidden||!document.hasFocus())return
    const axis=i=>{
      const value=device.axes[i]||0
      return Math.sign(value)*clamp((Math.abs(value)-.16)/.84,0,1)
    }
    w.stick.x=axis(0)
    w.stick.y=axis(1)
    if(w.stick.x||w.stick.y)sim.started=true
    w.look(axis(2)*dt*2.25,axis(3)*dt*1.65)
    if(sim.state)for(let i=0;i<padActions.length;i++)if(newlyPressed&(1<<i))act(padActions[i])
  }
  ui.addEventListener('click',e=>{
    const btn=e.target.closest('button')
    if(!btn)return
    act(btn.dataset.action)
    journal.click(btn)
    orbit.click(btn)
    panels.click(btn)
    btn.blur()
  })
  const moves=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight']
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||sim.vr?.session)return
    if(sim.flight.active){
      if(['Escape','KeyK','Space','Enter'].includes(e.code)||moves.includes(e.code)){
        e.preventDefault()
        if(!e.repeat)act('fly')
      }
      return
    }
    if(e.code==='Escape'){
      if(document.pointerLockElement===canvas)document.exitPointerLock()
      close();journal.stop();ui.classList.remove('hidden');return
    }
    if(e.target.matches('input')||(e.target.matches('button')&&['Space','Enter'].includes(e.code)))return
    if(e.repeat)return
    const k=e.code
    if(k==='KeyX'){act('demo');return}
    if(k==='KeyV'){act('tide');return}
    if(k==='KeyK'){act('fly');return}
    if(k==='KeyJ')open('journal')
    if(k==='KeyB'){close();journal.toggle();return}
    if(journal.active){
      if(k==='Enter'){journal.snap();return}
      if(moves.includes(k))journal.unfollow()
      if(k==='KeyR'||k==='KeyH')journal.stop()
      if(k==='KeyF'||k==='Space'||k==='KeyT')return
    }
    if(k==='KeyO')open('orbit')
    if(k==='KeyM')open('map')
    if(k==='KeyG')open('settings')
    if(k==='Slash')open('help')
    if(k==='KeyH'){close();ui.classList.toggle('hidden')}
    if(k==='KeyP')panels.toggle()
    if(k==='KeyT')act('phase')
    if(selected&&selected!=='settings')return
    if(k==='KeyR')act('home')
    if(k==='KeyF')act('throw')
    if(k==='KeyE'){
      if(target)act('use')
      else if(sim.rail.riding)notify('Выйти можно на остановке')
    }
    if(k==='Space'){e.preventDefault();act('jump')}
    if(moves.includes(k)){
      e.preventDefault()
      w.keys.add(k)
      sim.started=true
    }
  })
  window.addEventListener('keyup',e=>w.keys.delete(e.code))
  window.addEventListener('blur',release)
  const gain=()=>Math.min(.005,2.05/innerHeight)/sim.camera.zoom
  canvas.addEventListener('pointerdown',e=>{
    if(sim.vr?.session||sim.flight.active||sim.voyage.active)return
    if(e.button===2&&document.pointerLockElement===canvas){document.exitPointerLock();return}
    if(selected){close();return}
    if(document.pointerLockElement||drag||e.button!==0)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0}
    canvas.setPointerCapture(e.pointerId)
    canvas.classList.add('looking')
  })
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointermove',e=>{
    if(document.pointerLockElement||drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag.x=e.clientX;drag.y=e.clientY;drag.dist+=Math.hypot(dx,dy)
    if(drag.dist>3)journal.unfollow()
    w.look(dx*gain(),dy*gain())
  })
  canvas.addEventListener('pointercancel',release)
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return
    const click=drag.dist<5
    drag=null;canvas.classList.remove('looking')
    if(journal.active)return
    if(click&&e.pointerType==='mouse'&&canvas.requestPointerLock){
      try{canvas.requestPointerLock()?.catch(()=>notify('Для обзора зажмите мышь'))}catch{notify('Для обзора зажмите мышь')}
    }
  })
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement&&!lockHint){
      notify('Esc — освободить курсор')
      lockHint=true
    }
    release()
  })
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas){
      if(Math.abs(e.movementX)+Math.abs(e.movementY)>1)journal.unfollow()
      w.look(e.movementX*.0021/sim.camera.zoom,e.movementY*.0021/sim.camera.zoom)
    }
  })
  const pad=$('#stick')
  const steer=e=>{
    if(stick!==e.pointerId)return
    const rect=pad.getBoundingClientRect()
    const x=e.clientX-rect.left-rect.width/2, y=e.clientY-rect.top-rect.height/2
    const radius=rect.width*.335, f=1/Math.max(radius,Math.hypot(x,y))
    w.stick.x=x*f
    w.stick.y=y*f
    pad.firstElementChild.style.transform=`translate(${x*f*radius}px,${y*f*radius}px)`
    sim.started=true
  }
  pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);steer(e)}
  pad.onpointermove=steer
  pad.onlostpointercapture=()=>{stick=null;w.stick.x=w.stick.y=0;pad.firstElementChild.style.transform=''}
  let lastHUD=-1
  function update(s){
    journal.update(s)
    const yaw=wrap(w.yaw)/RAD
    elements.ruler.style.transform='translateX('+(-17*yaw/5)+'px)'
    if(s.time-lastHUD<.085)return
    const {rail}=sim,garden=sim.park.position
    const previous=target?.label
    target=rail.prompt(w)??(!rail.riding&&Math.hypot(w.pos.x-garden.x,w.pos.z-garden.z)<8?{label:'Запустить маятники',act(){sim.park.launch()}}:null)
    if(target&&target.label!==previous)sim.vr?.notice('□  '+target.label)
    elements.prompt.hidden=!target
    if(target)set(elements.prompt.lastElementChild,target.label)
    elements.trainHud.hidden=!rail.riding
    if(rail.riding){
      const d=rail.drive,kw=rail.kilowatts()
      set(elements.trainStop,d.at?d.at.name+' · '+Math.ceil(d.dwell)+' с':'→ '+rail.route.stations[d.stop].name)
      set(elements.trainSpeed,String(Math.round(d.v*3.6)))
      set(elements.trainGrade,(d.along>0?'+':'−')+Math.round(Math.abs(d.along)/s.weight*1000))
      set(elements.trainMode,kw<-1?'Возврат':'Тяга')
      set(elements.trainPower,String(Math.round(Math.abs(kw))))
    }
    lastHUD=s.time
    elements.needle.style.transform='rotate('+(-s.angle/RAD)+'deg)'
    const {min,max}=sim.range
    const f=(s.weight-min)/(max-min||1)
    set(elements.phaseName,max-min<.001?'Постоянный вес':f>.64?'Тяжёлая фаза':f<.36?'Лёгкая фаза':'Смена фаз')
    set(elements.weight,fmt(s.weight,2))
    set(elements.angle,fmt(Math.abs(s.angle)/RAD)+'°')
    const sky=s.rain>.2?'rain':s.mist>.6?'mist':s.sun.y>0?'sun':'moon'
    if(sky!==weather){weather=sky;elements.weatherIcon.innerHTML=icon(sky,15)}
    set(elements.temp,Math.round(s.temp)+' °C')
    set(elements.wind,fmt(s.wind)+' м/с')
    elements.paused.hidden=!(sim.started&&(sim.paused||!p.rate))
    let area=rail.riding?'Приливный поезд':'Долина ветров',d=rail.riding?0:22
    for(const [name,x,z] of sites){
      const dist=Math.hypot(w.pos.x-x,w.pos.z-z)
      if(dist<d){area=name;d=dist}
    }
    const peak=sim.summit
    if(peak&&Math.hypot(w.pos.x-peak.x,w.pos.z-peak.z)<24)area=peak.name
    if(Math.hypot(w.pos.x+50,w.pos.z+117)<5&&w.pos.y>=s.islandY)area='Парящие сады'
    set(elements.area,area)
    panels.update(s)
    orbit.update(s)
  }
  return {notify,update,beforeDraw:journal.beforeDraw,act,close,release,gamepad}
}
