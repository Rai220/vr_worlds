import {skies} from './orrery.js'
import {icon} from './icons.js'
import {sites} from './walker.js'
import {TAU,wrap,RAD,gravity,defaults,createClock,environment,stormLag} from './physics.js'
import {drawMap,summit} from './map.js'

export const fmt=(v,n=1)=>v.toFixed(n).replace('.',',')
const selector=(key,list)=>`<div class="tabs" data-switch="${key}">${list.map(([code,label])=>`<button data-value="${code}">${label}</button>`).join('')}</div>`
const spec={
  rate:['Скорость неба',0,240,1,'×',0],
  phase:['Положение гиганта',0,360,1,'°',0],
  stellar:['Поворот Сферы',0,360,1,'°',0],
  albedo:['Альбедо Орона',0,.95,.01,'%',0],
  declination:['Склонение звезды',-75,75,1,'°',0],
  sunlight:['Светимость звезды',.5,1.5,.05,'×',2],
  power:['Приливная сила',0,1.5,.01,'×',2],
  tilt:['Наклон камеры',0,1,.05,'%',0],
  moonRadius:['Радиус Сферы',2600,7500,50,' км',0],
  moonDensity:['Плотность Сферы',3,6,.05,' г/см³',2],
  planetRadius:['Радиус гиганта',45000,110000,500,' км',0],
  planetDensity:['Плотность гиганта',1.3,6,.05,' г/см³',2],
  roche:['Радиус орбиты',.96,1.6,.01,' Rᵣ',2],
  spin:['Центробежное ускорение',0,53,.1,'% g₀',1]
}
const range=key=>{
  const [label,min,max,step]=spec[key]
  return `<label class="range"><span>${label}</span><output id="${key}Read"></output><input aria-label="${label}" type="range" min="${min}" max="${max}" step="${step}" data-range="${key}"></label>`
}
const title=text=>`<div class="panel-title"><h2>${text}</h2><button aria-label="Закрыть" class="x" data-action="close">${icon('close',23)}</button></div>`
const actions=[['W A S D','Идти'],['Shift','Бежать'],['Пробел','Прыгнуть'],['F','Бросить шар'],['E','Поезд, приборы'],['T','Сменить фазу'],['P','Пауза орбиты'],['O','Небесная механика'],['X','Великий прилив'],['V','Левитация воды'],['K','Полёт со скатом'],['J','Полевой журнал'],['B','Фотокамера'],['M','Карта и переходы'],['G','Настройки мира'],['H','Скрыть интерфейс'],['R','Вернуться к озеру'],['Esc','Освободить курсор']]
const section=(title,html)=>`<section><h3>${title}</h3>${html}</section>`
export function panelHtml(sim) {
  return `
  <aside class="panel" id="vr" aria-label="Sony PS VR2" hidden>
    ${title('Sony PS VR2')}
    <p>Подключите шлем к ПК, запустите SteamVR в режиме OpenXR и откройте мир в Chrome или Edge.</p>
    <h3>Разрешение на глаз</h3>
    <div class="tabs">${[100,125,80].map(scale=>`<button data-vr-scale="${scale}">${scale}%</button>`).join('')}</div>
    <p id="vr-size"></p>
    <button id="vr-enter" class="wide accent">Войти в VR</button>
    <button id="vr-orbit" class="wide">${icon('orbiting',17)} Выйти на орбиту в VR</button>
    <p id="vr-status" role="status"></p>
    <div class="shortcuts">
      <div>Ходьба по направлению взгляда <kbd>Левый стик</kbd></div>
      <div>Поворот на 30° <kbd>Правый стик</kbd></div>
      <div>Навести луч и отпустить <kbd>L2 / R2</kbd></div>
      <div>Бросить шар · Сменить фазу <kbd>L1 · R1</kbd></div>
      <div>Прыгнуть · Вернуться к озеру <kbd>× · ○</kbd></div>
      <div>Поезд или маятники · Пауза орбиты <kbd>□ · △</kbd></div>
      <div>Левитация воды · Разрешение <kbd>L3 · R3</kbd></div>
      <div>На орбите · Пауза и спуск <kbd>× · ○</kbd></div>
    </div>
  </aside>
  <aside id="settings" class="panel" hidden aria-label="Настройки мира">
    ${title('Настройки мира')}
    ${selector('tab',[['world','Среда'],['physics','Гравитация'],['system','Планеты']])}
    <div data-tab="world">
      ${section('Погода',selector('weather',[['auto','Авто'],['clear','Ясно'],['mist','Туман'],['rain','Ливень']])+'<div class="soft" id="airData"></div>')}
      ${section('Звезда и время',`
        ${skies}
        <button class="wide" data-action="aurora">${icon('stars',16)} Ночь полярного сияния</button>
        <button class="wide" data-action="oronlight">${icon('moon',16)} Ночь под светом Орона</button>
        ${range('stellar')}${range('sunlight')}${range('rate')}
        <button data-action="clock" id="clock" class="wide"></button>
      `)}
      ${section('Рельеф',`<form id="seedForm"><label for="seed">Код мира</label><input id="seed" value="${sim.params.seed}" maxlength="9" inputmode="numeric" required pattern="[0-9]{1,9}"><button class="dice" type="button" aria-label="Случайный код" data-action="dice">${icon('dice',18)}</button><button class="accent">Создать</button></form>`)}
      ${section('Графика',selector('quality',[['low','Экономная'],['high','Детальная'],['ultra','Ультра']])+'<p>Ультра сохраняет до 4K и повышает детализацию теней. Для слабой видеокарты выберите экономный режим.</p>')}
      <button id="stats-toggle" class="wide">Показать статистику · F3</button>
    </div>
    <div data-tab="physics" hidden>
      <div id="liveValues"></div>
      <svg id="graph" viewBox="0 0 330 80" aria-label="Вес по фазам"><path id="curve"/><path id="progress"/><circle id="cursor" r="4"/></svg>
      ${section('Приливная фаза',`
        <div class="choices"><button data-phase="heavy">Тяжёлая</button><button data-phase="oblique">Наклон</button><button data-phase="light">Лёгкая</button></div>
        ${range('phase')}${range('power')}${range('tilt')}
        <div class="soft" id="prediction"></div>
      `)}
      <p>При ручной смене фазы останавливается только движение светил. Вода продолжает колебаться. Бросьте шар и посмотрите, куда его унесёт.</p>
      <button class="wide" data-action="clock" id="clock2"></button>
    </div>
    <div data-tab="system" hidden>
      ${section('Планета · Сфера',range('moonRadius')+range('moonDensity')+range('spin'))}
      ${section('Газовый гигант · Орон',range('planetRadius')+range('planetDensity')+range('roche')+range('albedo')+range('declination'))}
      <div class="soft" id="orbitData"></div>
      <p>Rᵣ — классический предел Роша. При изменении плотности или радиуса гиганта пересчитывается и радиус орбиты. Вращение задаётся долей собственного тяготения на экваторе.</p>
    </div>
    <div class="foot"><button data-action="reset">${icon('reset',16)} Сбросить параметры</button><button data-action="help">О модели ${icon('next',14)}</button></div>
  </aside>
  <aside id="map" class="panel" hidden aria-label="Карта долины">
    ${title('Карта долины')}
    <div class="choices portals">
      <button data-action="island">${icon('flight',16)} Парящие сады</button>
      <button data-action="space">${icon('orbiting',16)} На орбиту</button>
    </div>
    <div class="relief">
      <canvas id="relief" width="664" height="664"></canvas>
      ${sites.map(([name,x,z],i)=>`<button aria-label="${name}" title="${name}" style="left:${50+x/2.22}%;top:${50+z/2.22}%" data-site="${i}">${i+1}</button>`).join('')}
    </div>
    <button class="wide accent" data-action="train">${icon('train',17)} Сесть в приливный поезд</button>
    <h3 class="spaced">Панорама с вершины</h3>
    <div class="choices summits"><button data-summit="346">${icon('sun',16)} На рассвете</button><button data-summit="150">${icon('sunset',16)} На закате</button></div>
    <h3>Переместиться</h3>
    <div id="destinations">${sites.map(([name],i)=>`<button data-site="${i}"><b>${String(i+1).padStart(2,"0")}</b> ${name}<span></span></button>`).join('')}</div>
  </aside>
  <aside id="help" class="panel" hidden aria-label="Путеводитель">
    ${title('Путеводитель')}
    <p>Вы на Сфере, планете у газового гиганта Орона. Маленькая жёлтая звезда согревает долину. У озера горит костёр, за тропой видны жилые модули.</p>
    <p class="desktop">Зажмите мышь и ведите, чтобы осмотреться. Щелчок по пейзажу закрепит курсор. Можно поворачиваться стрелками.</p>
    <p class="touch">Левый джойстик отвечает за движение. Ведите пальцем по пейзажу, чтобы оглядеться. Справа расположены кнопки броска и прыжка.</p>
    <p>Коснитесь схемы в углу, чтобы перемотать орбиту. Наблюдайте, как меняются освещённая часть Орона и свет у поверхности. Для затмения установите склонение звезды 0° и совместите диски.</p>
    <p><b>Великий прилив</b> — полёт от поверхности озера к орбитальной станции. Выбирайте главы на шкале или клавишами 1–5. Потяните мышью, чтобы оглядеться. Двойной щелчок возвращает ракурс. Пробел останавливает время, H убирает приборы, Esc возвращает к прогулке.</p>
    <p>Нажмите V у озера или на левый стик в VR. Вода взлетит, а над ущельем развернётся водопад. На карте есть переход к площадке парящих садов. Подъём скал и воды — фантастические эффекты, показания гравиметра рассчитаны для обычного прилива.</p>
    <p>«Полёт со скатом» показывает один оборот Сферы за 78 секунд. Нажмите K или Esc, чтобы вернуться к прежнему месту и времени. В шлеме наблюдайте за скатом с земли.</p>
    <p>В полевом журнале собраны места обитания животных и растений. Откройте камеру, наведите её на вид и сделайте снимок. Фотографии остаются в этом браузере.</p>
    <div class="shortcuts desktop">${actions.map(([key,label])=>`<div><span>${label}</span><kbd>${key}</kbd></div>`).join('')}</div>
    ${section('Что делает прилив',`
    <p><b>Поезд.</b> Кольцо обходит долину чуть больше чем за две минуты и делает четыре остановки. На ровном пути наклонная тяжесть работает как уклон до 200 тысячных. Поэтому между рельсами лежит зубчатая рейка. Против прилива мотор тянет, по приливу возвращает энергию. Кузова и поручни висят и сами находят «низ».</p>
    <p><b>Погода.</b> Под Ороном и на противоположной стороне Сферы воздух легче. Башни облаков растут, вслед за лёгкой фазой приходит ливень. Перед ней над долиной катится длинный облачный вал. Дождь падает вдоль местной вертикали.</p>
    <p><b>Гейзеры.</b> Когда столб воды весит меньше, перегретая вода под ним вскипает. Гейзеры бьют в лёгкой фазе и засыпают в тяжёлой.</p>
    <p><b>Растения.</b> Плакун опускает плоды на нитях, шаровик поднимает пузыри с лёгким газом. Вместе они показывают вертикаль. Нажмите T рядом с ними.</p>
    <p><b>Приливный сад.</b> Маятниковая волна, часы с катящимся камнем и сообщающиеся сосуды работают без моторов.</p>
    <p><b>Кольца Орона.</b> Внутри предела Роша обломки не могут собраться в спутник. Их тени лежат на облаках гиганта.</p>`)}
    ${section('Почему меняется вес',`
    <p>Сфера вращается быстрее, чем обращается вокруг Орона. Гигант притягивает вас и центр Сферы с разной силой. Под гигантом легче всего, когда он у горизонта — тяжелее всего.</p>
    <p>Местный «низ» складывается из тяготения Сферы, центробежного ускорения и разности притяжений Орона. Стрелка прибора показывает отклонение от вертикали в плоскости орбиты.</p>
    <p>На старте вес меняется в 1,5 раза. Для сравнения прыгните в лёгкой и тяжёлой фазах. Рядом с восточным водоёмом подвешен отвес. Сравните его с поверхностью воды.</p>
    <p>Сфера расположена на классическом пределе Роша для жидкости. Её неразрушимость и сохранение быстрого вращения — фантастические допущения. Здесь смоделирован участок экватора радиусом 430 м.</p>
    <p>Вода сохраняет объём и догоняет новое направление тяжести с запаздыванием. Для крайних настроек уклон ограничен 22%, чтобы вода оставалась в чаше.</p>
    <p>Пока вы не начали движение, небо сохраняет начальное положение. После первого шага время на орбите ускорено в 36 раз. Прыжки, броски и вода идут в реальном времени.</p>`)}
    <button data-action="physics" class="wide">Сравнить фазы ${icon('next',16)}</button>
  </aside>`
}
const $=s=>document.querySelector(s)
const set=(s,v)=>{const el=$(s);if(el.textContent!==v)el.textContent=v}
export function bindPanels(sim,close,notify){
  const {params:p,clock,walker}=sim
  const values={tab:'world',quality:sim.ultra?'ultra':sim.low?'low':'high'}
  function choose(key,val){
    document.querySelectorAll('[data-switch="'+key+'"] button').forEach(btn=>btn.classList.toggle('selected',btn.dataset.value===val))
    if(key==='tab'){
      values.tab=val
      document.querySelectorAll('[data-tab]').forEach(el=>{el.hidden=el.dataset.tab!==val})
      $('#settings').scrollTop=0
    }
  }
  function config(){
    sim.configure()
    const {o,range:r}=sim
    const gd=Array.from({length:181},(_,i)=> {
      const y=gravity(o,TAU*i/180,p.power).weight
      return [5+320*i/180,68-54*(y-r.min)/(r.max-r.min||1)]
    })
    $('#curve').setAttribute('d','M'+gd.map(pt=>pt.join(',')).join(' L'))
    $('#orbitData').innerHTML=`<div>До центра Орона <b>${Math.round(o.a/1000).toLocaleString('ru')} км</b></div>
      <div>Период орбиты <b>${fmt(TAU/o.n/3600,2)} ч</b></div><div>Период вращения <b>${o.w?fmt(TAU/o.w/3600,2)+' ч':'∞'}</b></div>
      <div>Собственная тяжесть g₀ <b>${fmt(o.g,2)} м/с²</b></div><div>Диапазон веса <b>×${fmt(r.max/r.min,2)}</b></div>`
  }
  const sliders=[...document.querySelectorAll('[data-range]')]
  function readout(el,key,val){
    const [,min,max,,unit,digits]=spec[key]
    el.style.setProperty('--fill',(val-min)/(max-min)*100+'%')
    set('#'+key+'Read',fmt(['tilt','albedo'].includes(key)?val*100:val,digits)+unit)
  }
  function refresh(){
    for(const el of sliders){
      const key=el.dataset.range
      const val=key in clock?wrap(clock[key])/RAD:p[key]
      el.value=val
      readout(el,key,val)
    }
    for(const k of ['tab','quality','weather'])choose(k,values[k]??p[k])
    config()
  }
  refresh()
  function update(s){
    if($('#settings').hidden)return
    if(values.tab==='world'){
      const rate=sim.o.w-sim.o.n,to=wrap((99*RAD+stormLag-34*RAD)-clock.phase)%Math.PI
      const next=p.weather!=='auto'?'задана вручную':s.rain>.05?'идёт сейчас':p.power<.3||rate<=0?'нет приливов':'через '+Math.round(to/rate/60)+' мин'
      $('#airData').innerHTML=`<div>Давление <b>${Math.round(s.pressure)} гПа</b></div><div>Высота атмосферы RT/g <b>${fmt(s.scaleHeight/1000)} км</b></div><div>Приливный ветер <b>${fmt(Math.abs(s.breeze*.55-s.gust*7))} м/с</b></div><div>Приливный ливень <b>${next}</b></div>`
    }
    const {range:r}=sim
    const timeText=(!sim.started||sim.paused||!p.rate)?'Запустить орбиту':'Остановить орбиту'
    for(const el of [$('#clock'),$('#clock2')])if(el.textContent!==timeText)el.innerHTML=icon(timeText[0]==='З'?'start':'pause',15)+timeText
    for(const el of sliders){
      const key=el.dataset.range
      if(!(key in clock)||el.matches(':active'))continue
      el.value=wrap(clock[key])/RAD
      readout(el,key,Number(el.value))
    }
    if(values.tab!=='physics')return
    const x=5+320*wrap(clock.phase)/TAU
    const y=68-54*(s.weight-r.min)/(r.max-r.min||1)
    $('#cursor').setAttribute('cx',x);$('#cursor').setAttribute('cy',y)
    $('#progress').setAttribute('d',`M${x} 4V76`)
    $('#liveValues').innerHTML=`<span><b>${fmt(s.weight,2)}</b> м/с²</span><span>Наклон <b>${fmt(Math.abs(s.angle)/RAD)}°</b></span>`
    $('#prediction').innerHTML=`<div>Лёгкая фаза <b>${fmt(r.min,2)} м/с²</b></div><div>Тяжёлая фаза <b>${fmt(r.max,2)} м/с²</b></div><div>Отношение весов <b>×${fmt(r.max/r.min,2)}</b></div><div>Прыжок с ровной суши <b>${fmt(4.15**2/(-2*s.accel.y),2)} м</b></div>`
  }
  function show(key) {
    if(key==='map'){
      drawMap($('#relief'),sim)
      document.querySelectorAll('#destinations span').forEach((el,i)=>{
        const [,x,z]=sites[i],d=Math.hypot(x-walker.pos.x,z-walker.pos.z)
        el.textContent=d<2?'Здесь':Math.round(d)+' м'
      })
    }else if(key==='physics')choose('tab','physics')
    else if(key==='settings')choose('tab','world')
  }
  function phase(which){
    clock.phase=wrap(which==='oblique'?51*RAD:sim.range[which])
    sim.paused=true;sim.started=true
    const weight=gravity(sim.o,clock.phase,p.power).weight
    const label=({light:'Лёгкая фаза',heavy:'Тяжёлая фаза',oblique:'Наклон отвеса'})[which]
    notify(label+' · '+fmt(weight,2)+' м/с² · Орбита на паузе')
  }
  function toggle(){
    const run=sim.started&&!sim.paused&&p.rate>0
    if(p.rate===0){p.rate=36;refresh()}
    sim.started=true;sim.paused=run
    notify(run?'Орбита на паузе':'Скорость орбиты ×'+p.rate)
  }
  for(const el of sliders)el.oninput=()=>{
    const key=el.dataset.range,val=Number(el.value)
    readout(el,key,val)
    if(key in clock){
      clock[key]=val*RAD
      sim.paused=true
      sim.started=true
    }else{
      p[key]=val
      if(key==='rate'){sim.started=true;sim.paused=val===0}
      if(!['sunlight','rate','tilt'].includes(key))config()
    }
  }
  function reload(seed,quality){
    const url=new URL(location.href)
    url.searchParams.set('seed',seed);url.searchParams.set('quality',quality)
    try {
      sessionStorage.setItem('vr_worlds.eyra.transfer',JSON.stringify({url:url.href,p,clock,started:sim.started,paused:sim.paused}))
    } catch { /* The world also works without web storage. */ }
    location.assign(url.href)
  }
  $('#seedForm').onsubmit=e=>{e.preventDefault();reload(Number($('#seed').value),values.quality)}
  function click(btn){
    const {action,sky,value,site}=btn.dataset
    if(btn.dataset.phase)phase(btn.dataset.phase)
    if(action==='clock')toggle()
    if(action==='train'){sim.rail.board(walker);sim.started=true;close();notify('Приливный поезд · E на остановке, чтобы выйти')}
    if(action==='aurora'){
      Object.assign(clock,{stellar:244*RAD,phase:25*RAD})
      p.weather='clear';choose('weather','clear')
      sim.started=true;sim.paused=true
      close();notify('Полярное сияние · Орбита на паузе')
    }
    if(action==='oronlight'){
      // Search the sky for the brightest planetshine with the star well down.
      let best=0,found=null
      for(let i=0;i<48;i++)for(let j=0;j<8;j++){
        const trial={...clock,stellar:i*TAU/48,phase:(26+j*3)*RAD},r=environment({...p,weather:'clear'},sim.o,trial)
        if(r.sun.y<-.3&&r.planetIrradiance>best){best=r.planetIrradiance;found=trial}
      }
      if(!found){notify('При этом склонении звезды полной ночи нет');return}
      clock.stellar=found.stellar;clock.phase=found.phase
      sim.started=true;sim.paused=true
      close();notify('Свет Орона · '+Math.round(best)+' Вт/м²')
    }
    if(action==='dice')$('#seed').value=Math.floor(Math.random()*999999)
    if(action==='reset'){
      Object.assign(p,defaults,{seed:p.seed})
      Object.assign(clock,createClock())
      sim.started=false;sim.paused=false;refresh();notify('Восстановлены исходные параметры')
    }
    if(btn.dataset.summit){
      const rising=btn.dataset.summit==='346'
      const stellar=Number(btn.dataset.summit)*RAD
      const s=environment(p,sim.o,{...clock,stellar})
      const peak=summit(sim,s.sun)
      if(!peak){notify('Не удалось найти свободную вершину');return}
      sim.summit={...peak,name:rising?'Вершина рассвета':'Вершина заката'}
      clock.stellar=stellar
      sim.started=true
      sim.paused=true
      walker.teleport(0)
      walker.pos.set(peak.x,peak.y,peak.z)
      walker.aim(s.sun,s.angle*p.tilt)
      walker.yaw+=(rising?16:-12)*RAD*Math.min(1,sim.camera.aspect)
      walker.pitch+=.008
      close()
      notify(sim.summit.name)
    }
    if(site!==undefined){walker.teleport(Number(site));close();notify(sites[site][0])}
    if(sky!==undefined){clock.stellar=Number(sky)*RAD;sim.started=true;sim.paused=true}
    if(value!==undefined){
      const key=btn.parentElement.dataset.switch
      if(key==='weather')p.weather=value
      if(key==='quality'&&value!==values.quality)reload(p.seed,value)
      choose(key,value)
    }
  }
  return {click,show,update,phase,toggle}
}
