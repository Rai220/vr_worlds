import {RAD, TAU, clamp, advance, dawnAngle} from './physics.js'
import {icon} from './icons.js'

export const miniOrbit=`<button id="miniOrbit" data-action="orbit" title="Небесная механика (O)" aria-label="Небесная механика">
  <canvas width="500" height="276"></canvas>${icon('expand',14)}</button>`
export const skies=`<div class="choices times"><button data-sky="346">Рассвет</button><button data-sky="68">День</button><button data-sky="150">Закат</button><button data-sky="242">Ночь</button></div>`
export const orbitPanel=`
  <aside id="orbit" class="panel" aria-label="Небесная механика" hidden>
    <div class="panel-title"><h2>Небесная механика</h2><button class="x" aria-label="Закрыть" data-action="close">${icon('close',23)}</button></div>
    <div class="orbitStage"><canvas width="750" height="414"></canvas>
      <small id="orbitalStatus"></small></div>
    <div class="orbitsKey"><span>●</span> Наблюдатель на экваторе · Вид с полюса</div>
    <div class="transport"><button data-time="-600" title="На 10 минут назад">−10 мин</button>
      <button id="orbitPlay" class="accent" data-action="clock"></button>
      <button data-time="600" title="На 10 минут вперёд">+10 мин</button></div>
    <label class="range"><span>Орбитальное время</span><output id="timeRead">0 мин</output>
      <input id="timeline" type="range" min="-180" max="180" step=".25" value="0" aria-label="Сдвиг времени в минутах"></label>
    <section><h3>Свет на горизонтальной площадке</h3>
      <div class="meters"><div><span>Прямой свет</span><b id="starPower"></b><span>Вт/м²</span></div>
      <div><span>Свет Орона</span><b id="planetPower"></b><span>Вт/м²</span></div></div>
      <div class="soft">
        <div>Высота звезды <b id="starAltitude"></b></div>
        <div>Высота Орона <b id="giantAltitude"></b></div>
        <div>Освещено на диске Орона <b id="litPortion"></b></div>
        <div>Период обращения Сферы <b id="orbitPeriod"></b></div>
      </div>
    </section>
    <section><h3>Время суток</h3>${skies}</section>
    <div class="choices pointAt">
      <button data-aim="sun">${icon('sun',16)} К звезде</button><button data-aim="planet">${icon('moon',16)} К Орону</button>
    </div>
    <p>На схеме звезда и Сфера увеличены. Параллельные лучи показывают проекцию света на плоскость орбиты. Облака и поглощение в атмосфере снижают потоки у поверхности.</p>
    <p>Перемотка движет оба светила. Кнопки времени суток поворачивают Сферу, сохраняя положение Орона на небе.</p>
    <button class="wide" data-action="settings">Настроить свет и орбиту ${icon('next',14)}</button>
  </aside>`

// Orthographic view normal to the orbit. The stellar projection is always left.
// The longitude of the moon is (phase - stellar) up to a constant orientation.
// Both angles in the sketch are derived from the same clock as the 3D sky.
export function projection(clock) {
  const longitude=clock.stellar+dawnAngle
  return {orbit:clock.phase-longitude,observer:1.5*Math.PI-longitude}
}
function paint(canvas,sim,large){
  const c=canvas.getContext('2d'),k=canvas.width/250
  c.setTransform(k,0,0,k,0,0)
  c.clearRect(0,0,250,138)
  const {orbit,observer}=projection(sim.clock)
  const cx=154,cy=69,r=51
  const x=cx+r*Math.cos(orbit),y=cy-r*Math.sin(orbit)
  const pR=clamp(r*sim.o.Rp/sim.o.a,12,32),mR=7
  const gold='#ffcc7b',mint='#96f7ec'
  function line(ax,ay,bx,by,stroke,width=1) {
    c.beginPath();c.strokeStyle=stroke;c.lineWidth=width
    c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke()
  }
  function arrow(ax,ay,bx,by,stroke,width=1){
    line(ax,ay,bx,by,stroke,width)
    const a=Math.atan2(by-ay,bx-ax)
    for(const dir of [-1,1])line(bx,by,bx-4.6*Math.cos(a+.51*dir),by-4.6*Math.sin(a+.51*dir),stroke,width)
  }
  function circle(x,y,r,fill,stroke,width=1){
    c.beginPath();c.arc(x,y,r,0,TAU)
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function glow(x,y,r,color){
    const gradient=c.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,color);gradient.addColorStop(1,'transparent')
    circle(x,y,r,gradient)
  }
  function label(txt,x,y,color,align='center'){
    c.textAlign=align;c.fillStyle=color
    c.font='650 '+(large?9.5:11.5)+'px "Manrope Variable", sans-serif'
    c.shadowColor='#020810';c.shadowBlur=5*k
    c.fillText(txt,x,y); c.shadowBlur=0
  }
  c.lineCap='round'
  circle(cx,cy,r,null,'#ebfbff7d',.85)
  c.setLineDash([1,4]);circle(cx,cy,r+4,null,'#e2ffff45',.8)
  line(cx,cy,x,y,'#dcffffa6')
  c.setLineDash([])
  for(const i of [-1,0,1]){
    const dy=i*11
    arrow(56,cy+dy,89,cy+dy,'#ffcd758f',.95)
    line(89,cy+dy,cx-6,cy+dy,'#ffcd753d',.8)
  }
  glow(33,cy,37,'#ff9314c9')
  circle(33,cy,15,null,'#ffd4734d',.85)
  circle(33,cy,11,'#ffce62','#fff1b6')
  circle(33,cy,8,'#fff2b5')
  label('Звезда',33,cy+29,'#ffe4a5')
  const ang=-orbit+.45
  const ax=cx+r*Math.cos(ang),ay=cy+r*Math.sin(ang)
  arrow(ax+Math.sin(ang)*7,ay-Math.cos(ang)*7,ax,ay,mint,1.15)
  // Banded gas sphere and terminator, oriented to the stellar projection.
  c.save()
  circle(cx,cy,pR,'#e49965')
  c.clip()
  for(const [v,h,color] of [[-.7,.16,'#f9d590'],[-.5,.29,'#fcac6c'],[-.23,.13,'#ae5c47'],[-.03,.16,'#ffe2aa'],[.2,.15,'#bd5f3c'],[.41,.28,'#ffe0a0'],[.76,.11,'#ffd48c']]){
    c.beginPath();c.strokeStyle=color;c.lineWidth=pR*h
    c.moveTo(cx-pR,cy+pR*v);c.quadraticCurveTo(cx,cy+(v+.25)*pR,cx+pR,cy+v*pR);c.stroke()
  }
  const dark=c.createLinearGradient(cx-pR,cy,cx+pR,cy)
  dark.addColorStop(0,'#fff1b07a');dark.addColorStop(.32,'#341a260d')
  dark.addColorStop(.61,'#10192cbb');dark.addColorStop(1,'#091423dd')
  circle(cx,cy,pR,dark)
  c.restore()
  circle(cx,cy,pR,null,'#ffd995c9',.8)
  label('Орон',cx,cy+(y>cy+26?-pR-5:pR+12),'white')
  glow(x,y,19,'#50dccaa0')
  circle(x,y,mR,'#368c9c',mint,1.1)
  c.beginPath();c.arc(x,y,mR-.5,Math.PI/2,Math.PI*1.5);c.fillStyle=mint;c.fill()
  const ex=x+Math.cos(observer)*mR,ey=y-Math.sin(observer)*mR
  line(x,y,ex,ey,'white',1)
  circle(ex,ey,2.35,'#fff','#0d464e')
  const right=x>=cx
  label('Сфера',x+(right?11:-11),y+3,mint,right?'left':'right')
}
const $=s=>document.querySelector(s)
const digits=(v,n=1)=>v.toFixed(n).replace('.',',')
export function bindOrbit(sim,close,notify){
  const mini=$('#miniOrbit canvas'),big=$('#orbit canvas')
  const timeline=$('#timeline'),readout=$('#timeRead')
  let offset=0,previous=''
  function step(minutes){
    sim.started=true;sim.paused=true
    advance(sim.clock,sim.o,minutes*60)
  }
  function reset(){
    offset=0;timeline.value=0
    timeline.style.setProperty('--fill','50%')
    readout.textContent='± 3 ч'
  }
  reset()
  timeline.oninput=()=>{
    const value=Number(timeline.value)
    step(value-offset)
    offset=value
    timeline.style.setProperty('--fill',(50+value/3.6)+'%')
    readout.textContent=(value>0?'+':'')+digits(value,2)+' мин'
  }
  timeline.onchange=reset
  function click(btn){
    const {time,aim}=btn.dataset
    if(time){step(Number(time));reset()}
    if(aim){
      const target=sim.state[aim]
      sim.walker.aim(target)
      close()
      if(target.y<0)notify(aim==='sun'?'Звезда за горизонтом':'Орон за горизонтом')
    }
  }
  function update(s){
    const open=!$('#orbit').hidden
    const id=[sim.clock.phase,sim.clock.stellar,sim.o.a,sim.o.Rp,document.fonts.status].join(',')
    if(id!==previous){paint(mini,sim,false);previous=id}
    if(!open)return
    paint(big,sim,true)
    const on=sim.started&&!sim.paused&&sim.params.rate>0
    const play=$('#orbitPlay'),text=on?'Пауза':'Запустить'
    if(play.textContent!==text)play.innerHTML=icon(on?'pause':'start',13)+text
    $('#orbitalStatus').textContent=s.visibleStar<.995&&s.sun.y>0?'Затмение':(on?'×'+sim.params.rate:'Пауза')
    $('#starPower').textContent=digits(s.starIrradiance,1)
    $('#planetPower').textContent=digits(s.planetIrradiance,2)
    $('#starAltitude').textContent=digits(s.altitude/RAD)+'°'
    $('#giantAltitude').textContent=digits(Math.asin(s.planet.y)/RAD)+'°'
    $('#litPortion').textContent=digits(100*s.illuminated)+'%'
    $('#orbitPeriod').textContent=digits(TAU/sim.o.n/3600,2)+' ч'
  }
  return {click,update}
}
