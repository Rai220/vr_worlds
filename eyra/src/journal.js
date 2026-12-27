import { Vector3 } from 'three'
import {sites} from './walker.js'
import {RAD,clamp} from './physics.js'
import {icon} from './icons.js'

const species={
  veilor:['Вейлор',4,39,'Подойдите не спеша. Вейлор повернёт к вам голову, прежде чем отойти от стада. При лёгкой фазе его шаг становится медленнее.'],
  plash:['Плескун',0,18,'Ищите длинные уши среди прибрежных трав. Плескун замирает, прислушивается, а затем уходит от воды длинными прыжками.'],
  sailwing:['Парусокрыл',0,135,'Птицы идут клином над долиной. Проследите, как взмах переходит в скольжение, а в дождь стая спускается ниже.'],
  glimmer:['Искрянка',0,14,'Мелкие бабочки собираются у цветущих берегов. В полёте их крылья вспыхивают бирюзовым. В дождь они держатся у земли.'],
  manta:["Небесный скат",0,200,"Размах плавников взрослого ската достигает 18 метров. В лёгкой фазе он поднимается выше и реже взмахивает крыльями. В темноте по его усам пробегают волны света."],
  fan:['Веерник',0,23,'Складчатые листья с золотой каймой раскрыты веером. Понаблюдайте, как их изгиб меняется вместе с ветром и приливом.'],
  helix:['Спиральник',4,30,'Яркие соцветия обвивают стебель по спирали. Встаньте сбоку и сравните наклон верхушки при разных фазах.'],
  lantern:['Фонарное дерево',8,52,'Под светлой кроной висят полупрозрачные плоды. Ночью они освещают траву у корней тёплым янтарным светом.'],
  plumb:['Плакун',10,46,'Плоды висят на длинных нитях и показывают направление «вниз». Нажмите T и посмотрите, как вся крона качнётся в другую сторону. В лёгкой фазе нити качаются медленнее.'],
  buoy:['Шаровик',12,24,'Пузыри наполнены лёгким газом. Они тянутся строго против тяжести, а ветер отклоняет их сильнее, чем плоды плакуна.'],
  bell:['Лунный колокольчик',9,22,'В сумерках синие чашечки раскрываются. Внутри хорошо видны тонкие светящиеся нити. Попробуйте сравнить цветок днём и ночью.'],
}
const $=s=>document.querySelector(s)
const photoKey=id=>'vr_worlds.eyra.photo.v1.'+id
const atlasImage=id=>__EYRA_ATLAS__?.[id]??`./atlas/${id}.jpg`
const names=Object.keys(species)
export const journalPanel=`
  <aside id="journal" class="panel" aria-label="Полевой журнал" hidden>
    <div class="panel-title"><h2>Полевой журнал</h2><button class="x" aria-label="Закрыть" data-action="close">${icon('close',23)}</button></div>
    <div class="tabs"><button data-book="atlas">Виды Сферы</button><button data-book="photos" id="photoTab">Мои снимки</button></div>
    <div id="entries"></div>
    <button class="wide" data-action="lens">${icon('camera',16)} Открыть камеру</button>
    <p>Выберите вид, чтобы найти его и понаблюдать. Для каждого вида и пейзажа журнал хранит последний снимок в этом браузере.</p>
  </aside>`
export const viewfinder=`
  <div id="viewfinder" hidden>
    <div class="focusMark"></div>
    <div id="observed"></div>
    <div id="lensBar">
      <button data-action="lens" aria-label="Закрыть камеру">${icon('close',20)}</button>
      <button data-action="less" aria-label="Отдалить">−</button><span id="magnification"></span>
      <button data-action="more" aria-label="Приблизить">+</button>
      <button data-action="snap" aria-label="Сделать снимок" title="Сделать снимок (Enter)">${icon('camera',23)}</button>
      <button data-action="journal" title="Полевой журнал (J)" aria-label="К журналу">${icon('journal',20)}</button>
    </div>
  </div>`
const forward=new Vector3(),ray=new Vector3()
function visible(sim,eye,subject,distance){
  const {position:p,radius}=subject
  if(distance>species[subject.id][2])return false
  if(distance>.1){
    const dx=(p.x-eye.x)/distance,dz=(p.z-eye.z)/distance,dy=(p.y-eye.y)/distance
    for(let t=.35;t<distance-radius*.4;t+=.45) {
      if(sim.terrain.height(eye.x+t*dx,eye.z+t*dz)>eye.y+t*dy+.05)return false
    }
    for(const ob of sim.colliders){
      const step=(ob.x-eye.x)*dx+(ob.z-eye.z)*dz
      if(step<.3||step>distance-radius||ob.top<eye.y+dy*step)continue
      if((ob.x-eye.x-dx*step)**2+(ob.z-eye.z-dz*step)**2<ob.r**2)return false
    }
  }
  return true
}

export function createJournal(sim,close,notify) {
  const {canvas,walker:w,camera}=sim
  const subjects=[...sim.wildlife.subjects,...sim.botany.subjects,...sim.hanging.subjects]
  const pics={}
  for(const id of [...names,'landscape']){
    try{
      const pic=JSON.parse(localStorage.getItem(photoKey(id)))
      if(pic?.src?.startsWith('data:image/jpeg;base64,'))pics[id]=pic
    }catch{ /* Private mode can disable persistence. */ }
  }
  const entries=$('#entries')
  let active=false,follow=null,wantPhoto=false,current=null
  let nextRead=0
  function show(page='atlas',id=''){
    $('#photoTab').textContent='Мои снимки · '+Object.keys(pics).length
    for(const btn of document.querySelectorAll('[data-book]'))btn.classList.toggle('selected',btn.dataset.book===page)
    entries.replaceChildren()
    $('#journal').scrollTop=0
    if(page==='photos'){
      if(!Object.keys(pics).length){
        entries.innerHTML='<div class="emptyAlbum">'+icon('camera',36)+'<p>Здесь появятся фотографии из ваших прогулок по долине.</p></div>'
      }
      for(const id of Object.keys(pics).sort((a,b)=>pics[b].time-pics[a].time)){
        const row=document.createElement('div')
        const name=species[id]?.[0]||'Пейзаж'
        row.className='albumRow'
        row.innerHTML=`<img alt="${name}"><span>${name}<small></small></span><a aria-label="Скачать снимок" download="sfera-${id}.jpg">${icon('download',18)}</a>`
        row.querySelector('img').src=row.querySelector('a').href=pics[id].src
        row.querySelector('small').textContent=pics[id].note
        entries.append(row)
      }
      return
    }
    if(id){
      const [title,site,,description]=species[id]
      entries.innerHTML=`<div class="profile">
        <img alt="${title}" src="${atlasImage(id)}">
        <h2>${title}</h2>
        <span>${icon('pin',15)} ${sites[site][0]}</span>
        <p>${description}</p>
        <button data-observe="${id}" class="wide accent">${icon('locate',17)} Наблюдать в природе</button>
        <button data-book="atlas" class="wide">Все виды</button>
        </div>`
      return
    }
    for(const [label,list] of [['Животные',names.slice(0,5)],['Растения',names.slice(5)]]){
      const group=document.createElement('section')
      group.innerHTML=`<h3>${label}</h3><div class="entriesGrid">${list.map(key=>`
        <button data-specimen="${key}"><img alt="" src="${atlasImage(key)}"><span>${species[key][0]}</span>${pics[key]?icon('camera',15):''}</button>`).join('')}</div>`
      entries.append(group)
    }
  }
  function zoom(value){
    camera.zoom=clamp(value,1,8)
    camera.updateProjectionMatrix()
    $('#magnification').textContent='×'+camera.zoom.toFixed(1).replace('.',',')
  }
  function stop(){
    if(!active)return
    active=false;follow=null;current=null;wantPhoto=false
    $('#ui').classList.remove('shooting')
    $('#viewfinder').hidden=true
    zoom(1)
  }
  function start(target=null){
    close()
    $('#ui').classList.remove('hidden')
    $('#ui').classList.add('shooting')
    $('#viewfinder').hidden=false
    active=true
    follow=target
    current=target
    nextRead=0
    if(target){
      const d=target.position.distanceTo(w.pos)
      zoom(d/target.radius*Math.tan(camera.fov*RAD*.5)*(target.id==='glimmer'?.61:target.id==='manta'?.47:.41)*Math.min(1,camera.aspect))
    }else zoom(1.7)
  }
  function unfollow(){follow=null}
  function focus(id){
    w.teleport(species[id][1])
    const eye=w.pos.clone();eye.y+=1.67
    let best=Infinity,target
    for(const obj of subjects){
      if(obj.id!==id)continue
      const dist=eye.distanceTo(obj.position)
      if(dist<obj.radius*1.35||!visible(sim,eye,obj,dist))continue
      const a=Math.atan2(obj.position.x-eye.x,eye.z-obj.position.z)
      let score=(dist/obj.radius)*(1.55-.55*Math.cos(a-w.yaw))
      if(id==='fan'&&dist<5.5)score*=3
      if(id==='sailwing'){
        // Prefer the open sky to low flights behind the crowns of trees.
        score*=1.1-(obj.position.y-eye.y)/dist*.8
        if((obj.position.y-eye.y)/dist<.38)score*=2.7
      }
      if(score<best){target=obj;best=score}
    }
    start(target)
    if(!target)notify('Осмотритесь · '+sites[species[id][1]][0])
  }
  function find(){
    const eye=camera.position
    if(follow&&visible(sim,eye,follow,eye.distanceTo(follow.position)))return follow
    let best=Infinity,target=null
    camera.getWorldDirection(forward)
    for(const obj of subjects){
      const d=eye.distanceTo(obj.position)
      if(d>species[obj.id][2]||d<.08)continue
      const cos=ray.subVectors(obj.position,eye).dot(forward)/d
      if(cos<=.75)continue
      const off=Math.sqrt(Math.max(0,1-cos*cos))*d
      const score=off/(obj.radius+.03*d/camera.zoom)+.0008*d
      if(score>1||score>=best||!visible(sim,eye,obj,d))continue
      best=score;target=obj
    }
    return target
  }
  function capture(){
    // Read immediately after the WebGL draw, before the drawing buffer expires.
    const frame=document.createElement('canvas')
    const scale=Math.min(1,960/Math.max(canvas.width,canvas.height))
    frame.width=Math.round(canvas.width*scale)
    frame.height=Math.round(canvas.height*scale)
    frame.getContext('2d').drawImage(canvas,0,0,frame.width,frame.height)
    const id=current?.id||'landscape'
    const note=$('#area').textContent+' · '+$('#weight').textContent+' м/с²'
    const pic={src:frame.toDataURL('image/jpeg',.84),note,time:Date.now()}
    pics[id]=pic
    let saved=true
    try{localStorage.setItem(photoKey(id),JSON.stringify(pic))}catch{saved=false}
    $('#viewfinder').animate([{background:'#fffc'},{background:'transparent'}],{duration:240})
    notify((species[id]?.[0]||'Пейзаж')+(saved?' · Снимок в журнале':' · Снимок до закрытия страницы'))
  }
  function click(btn){
    const {action,specimen,book,observe}=btn.dataset
    if(book)show(book)
    if(specimen)show('atlas',specimen)
    if(observe)focus(observe)
    if(action==='lens')active?stop():start()
    if(action==='snap')wantPhoto=true
    if(action==='more')zoom(camera.zoom*1.33)
    if(action==='less')zoom(camera.zoom/1.33)
  }
  function beforeDraw(){
    if(!active||!follow)return
    if(w.moving){unfollow();return}
    w.aim(ray.subVectors(follow.position,camera.position))
    w.orient()
  }
  function update(s){
    if(!active)return
    if(s.time>=nextRead||wantPhoto){
      nextRead=s.time+.07
      current=find()
      const el=$('#observed')
      if(current){
        const d=camera.position.distanceTo(current.position)
        el.textContent=species[current.id][0]+'  ·  '+d.toFixed(1).replace('.',',')+' м'
      }else el.textContent='Пейзаж'
    }
    if(wantPhoto){wantPhoto=false;capture()}
  }
  canvas.addEventListener('wheel',e=>{
    if(active){e.preventDefault();zoom(camera.zoom*Math.exp(-e.deltaY*.0016))}
  },{passive:false})
  return {click,show,stop,update,beforeDraw,unfollow,get active(){return active},
    toggle(){active?stop():start()},snap(){wantPhoto=true}}
}
