import * as T from 'three'
import {createStereo} from './stereo.js'
import {vrTools} from './vr_tools.js'

const key='vr_worlds.eyra.vr'
const scales=[100,125,80]
const $=selector=>document.querySelector(selector)
function initialScale(){
  const query=Number(new URLSearchParams(location.search).get('vr'))
  if(scales.includes(query))return query
  try{
    const saved=Number(localStorage.getItem(key))
    if(scales.includes(saved))return saved
  }catch{}
  return 100
}
function displayLayer(session,gl){
  const native=XRWebGLLayer.getNativeFramebufferScaleFactor?.(session)||1
  const options={alpha:false,depth:true,antialias:true,ignoreDepthValues:true}
  try{
    return new XRWebGLLayer(session,gl,{...options,framebufferScaleFactor:native})
  }catch(error){
    if(native<=1)throw error
    return new XRWebGLLayer(session,gl,options)
  }
}

export function createVR(sim,ui,renderer,scene,frame,desktop){
  const {walker:w,camera}=sim
  const enter=$('#vr-enter'),status=$('#vr-status'),size=$('#vr-size')
  const origin=new T.Matrix4(),head=new T.Matrix4(),anchor=new T.Vector3(),offset=new T.Vector3()
  const orbitEntry=$('#vr-orbit'),feet=new T.Vector3()
  let orbitalYaw=0
  const vr={orbit:false,session:null,scale:initialScale(),eyes:[],notice,track,render}
  let stereo,space,tools,source,buttons,turnLatch,centered,info='',busy=false
  function notice(text){if(vr.session)tools?.notice(text)}
  function choose(scale,save=true){
    vr.scale=scale
    document.querySelectorAll('[data-vr-scale]').forEach(el=>{
      const active=Number(el.dataset.vrScale)===scale
      el.classList.toggle('selected',active)
      el.setAttribute('aria-pressed',String(active))
      el.onclick=()=>choose(Number(el.dataset.vrScale))
    })
    size.textContent=scale===100?'Размер, который передаёт шлем.':scale>100?'Суперсэмплинг для мелких деталей.':'Меньше нагрузка на видеокарту.'
    if(save)try{localStorage.setItem(key,String(scale))}catch{}
  }
  choose(vr.scale,false)
  function clear(){
    ui.release()
    source=null;turnLatch=centered=false
    buttons=new WeakMap()
    tools?.hide()
  }
  function restore(session){
    if(session!==vr.session)return
    clear()
    if(vr.orbit)returnToGround()
    stereo?.dispose()
    vr.session=stereo=space=null;vr.eyes=[]
    document.body.classList.remove('immersive')
    if(info)size.textContent='Последний сеанс · '+info
    desktop(true)
  }
  async function finish(session){
    try{await session.end()}catch{}
    restore(session)
  }
  function returnToGround(){
    sim.voyage.stop()
    vr.orbit=false;centered=false
    tools?.placeBanner(scene)
    tools?.hide()
  }
  async function start(orbital=false){
    if(busy||vr.session)return
    busy=orbitEntry.disabled=enter.disabled=true
    status.textContent=''
    let session
    try{
      session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']})
      vr.session=session
      session.addEventListener('end',()=>restore(session),{once:true})
      desktop(false)
      clear()
      const gl=renderer.getContext()
      await gl.makeXRCompatible?.()
      if(vr.session!==session)return
      if(gl.isContextLost())throw Error('Потеряно соединение с видеокартой.')
      const floor=await session.requestReferenceSpace('local-floor')
      if(vr.session!==session)return
      space=floor
      const layer=displayLayer(session,gl)
      session.updateRenderState({baseLayer:layer,depthNear:camera.near,depthFar:camera.far})
      stereo=createStereo(renderer,scene,sim,layer)
      vr.eyes=stereo.eyes
      tools??=vrTools(scene,w)
      if(orbital){
        vr.orbit=true;orbitalYaw=0;feet.set(0,0,0)
        sim.voyage.start('orbit',0,true)
        tools.placeBanner(sim.voyage.orbitScene())
      }
      info=''
      space.addEventListener('reset',clear)
      session.addEventListener('visibilitychange',clear)
      session.addEventListener('inputsourceschange',e=>{if(e.removed.includes(source))source=null})
      session.addEventListener('selectstart',e=>{source=e.inputSource})
      session.addEventListener('selectend',e=>{if(e.inputSource===source)source=null})
      session.addEventListener('select',e=>{
        if(vr.orbit||vr.session!==session||!centered||session.visibilityState!=='visible')return
        if(tools.aim(e.frame.getPose(e.inputSource.targetRaySpace,space),origin)){
          tools.land()
          centered=false
          sim.started=true
        }
      })
      ui.close()
      document.body.classList.add('immersive')
      session.requestAnimationFrame(tick)
    }catch(err){
      if(session)await finish(session)
      status.textContent=err.name==='NotAllowedError'?'Браузер не дал доступ к шлему.':
        'Не удалось войти в VR. Проверьте подключение шлема и SteamVR. '+err.message
    }finally{busy=orbitEntry.disabled=enter.disabled=false}
  }
  enter.onclick=()=>start()
  orbitEntry.onclick=()=>start(true)
  if(!navigator.xr?.requestSession||!window.XRWebGLLayer){
    orbitEntry.disabled=enter.disabled=true
    status.textContent=isSecureContext?'В этом браузере WebXR недоступен. Для прогулки на экране закройте меню.':'Для WebXR откройте мир по HTTPS или через localhost.'
  }

  function input(pose){
    const m=pose.transform.matrix
    const yaw=Math.atan2(-m[8],m[10]),sin=Math.sin(yaw),cos=Math.cos(yaw)
    w.stick.x=w.stick.y=0
    for(const controller of vr.session.inputSources){
      const gp=controller.gamepad
      if(!gp||gp.mapping!=='xr-standard')continue
      const left=controller.handedness==='left'
      const i=gp.axes.length>=4?2:0
      const x=gp.axes[i]||0,y=gp.axes[i+1]||0
      if(left){
        const length=Math.hypot(x,y)
        if(length>.16&&!vr.orbit){
          // Turn the walking stick into the heading of the HMD. Limit speed
          // below the desktop sprint threshold for continuous motion in VR.
          const k=.72*(Math.min(1,length)-.16)/(.84*length)
          w.stick.x=(x*cos-y*sin)*k;w.stick.y=(x*sin+y*cos)*k
          sim.started=true
        }
      }else if(controller.handedness==='right'){
        if(Math.abs(x)<.35)turnLatch=false
        if(!turnLatch&&Math.abs(x)>.68){
          turnLatch=true
          // Pivot on the tracked head, even after physical room-scale steps.
          if(centered){
            offset.set(m[12],0,m[14]).applyMatrix4(origin)
            const pivot=vr.orbit?feet:w.pos
            pivot.x=offset.x;pivot.z=offset.z
          }
          centered=false
          if(vr.orbit)orbitalYaw+=Math.sign(x)*Math.PI/6
          else w.yaw+=Math.sign(x)*Math.PI/6
        }
      }
      const old=buttons.get(controller)??[]
      const down=gp.buttons.map(b=>b.pressed)
      const pressed=j=>down[j]&&!old[j]
      if(vr.orbit){
        if(!left&&pressed(3))choose(scales[(scales.indexOf(vr.scale)+1)%scales.length])
        if(!left&&pressed(4))sim.voyage.hold()
        if(!left&&pressed(5))returnToGround()
        buttons.set(controller,down)
        continue
      }
      if(pressed(1))ui.act(left?'throw':'phase')
      if(left&&pressed(3))ui.act("tide")
      if(!left&&pressed(3))choose(scales[(scales.indexOf(vr.scale)+1)%scales.length])
      if(pressed(4)){
        const riding=sim.rail.riding
        ui.act(left?'use':'jump')
        if(riding!==sim.rail.riding)centered=false
      }
      if(pressed(5)){ui.act(left?'pause':'home');if(!left)centered=false}
      buttons.set(controller,down)
    }
  }

  function track(pose,xrFrame){
    // Sfera and local-floor both use metres with +Y up. Only artificial yaw
    // and the walker's feet move the reference space, never desktop head bob.
    const p=pose.transform.position
    if(!centered){anchor.set(p.x,0,p.z);centered=true}
    origin.makeRotationY(vr.orbit?-orbitalYaw:-w.yaw)
    offset.copy(anchor).applyMatrix4(origin).negate().add(vr.orbit?feet:w.pos)
    origin.setPosition(offset)
    head.fromArray(pose.transform.matrix).premultiply(origin)
    head.decompose(camera.position,camera.quaternion,camera.scale)
    camera.updateMatrixWorld()
    stereo.prepare(pose.views,origin,vr.scale)
    tools.aim(source&&!vr.orbit?xrFrame.getPose(source.targetRaySpace,space):null,origin)
    const dimensions=vr.eyes.map(e=>e.width+'×'+e.height+' → '+e.viewport.z+'×'+e.viewport.w)
    const text=vr.scale+'% · '+[...new Set(dimensions)].join(' / ')+' на глаз'
    if(info!==text){info=text;notice(text)}
  }
  function render(){
    tools.update(camera)
    if(vr.orbit)sim.voyage.space(renderer,null,sim.state,stereo)
    else stereo.draw()
  }
  function tick(stamp,xrFrame){
    const session=xrFrame.session
    if(session!==vr.session)return
    try{
      const pose=session.visibilityState==='visible'&&xrFrame.getViewerPose(space)
      if(pose?.views.length){
        input(pose)
        frame(stamp,pose,xrFrame)
      }else clear()
      session.requestAnimationFrame(tick)
    }catch(error){
      console.error(error)
      finish(session).then(()=>ui.notify('Сеанс VR прерван. '+error.message))
    }
  }
  return vr
}
