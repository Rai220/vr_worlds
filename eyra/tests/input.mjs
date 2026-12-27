// Run on the Vite dev site. Real Chrome pointer lock, emulated gamepad and touch.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const site=process.env.SITE||'http://127.0.0.1:5337/'
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
async function screen(touch=false){
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1152,height:680},hasTouch:touch,isMobile:touch})
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    window.lockHistory=[]
    document.addEventListener('pointerlockchange',()=>lockHistory.push(document.pointerLockElement?.id??null))
    window.controller={index:2,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:[]}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,{connected:true,mapping:'xr-standard'},controller]})
  })
  await page.goto(site)
  await page.waitForFunction(()=>window.sim?.state&&!document.querySelector('#boot'))
  page.setDefaultTimeout(12000)
  return page
}

async function mouse(page){
  const lock=async expected=>{
    await page.waitForFunction(locked=>(document.pointerLockElement===sim.canvas)===locked,expected)
    await page.waitForFunction(locked=>lockHistory.at(-1)===(locked?'world':null),expected)
  }
  const look=()=>page.evaluate(()=>[sim.walker.yaw,sim.walker.pitch])
  const click=()=>page.mouse.click(510,310)
  await click()
  await lock(true)
  const initial=await look()
  await page.mouse.move(605,250,{steps:6})
  const after=await look()
  assert.ok(after[0]>initial[0]+.1&&after[1]>initial[1]+.05)
  await page.keyboard.press('Escape')
  await lock(false)
  await page.mouse.move(360,310,{steps:3})
  assert.deepEqual(await look(),after)
  await click()
  await lock(true)
  await page.mouse.click(510,310,{button:'right'})
  await lock(false)
  await click()
  await lock(true)
  await page.keyboard.press('m')
  await lock(false)
  await page.locator('#map').waitFor()
  await page.keyboard.press('Escape')
  assert.deepEqual(await page.evaluate(()=>lockHistory),['world',null,'world',null,'world',null])
  await page.evaluate(()=>{sim.canvas.requestPointerLock=()=>Promise.reject(new DOMException('test','NotAllowedError'))})
  await click()
  await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('зажмите'))
  const fallback=await look()
  await page.mouse.down()
  await page.mouse.move(670,360,{steps:5})
  await page.mouse.up()
  await lock(false)
  assert.ok((await look())[0]>fallback[0]+.1)
  console.log('Pointer lock, look, Esc, right click, map, denied lock and drag OK')
}

async function gamepad(page){
  // Hold each state over multiple physics frames, independent of desktop refresh rate.
  const input=async(axes=[0,0,0,0],pressed=[])=>page.evaluate(async({axes,pressed})=>{
    controller.axes=axes
    controller.buttons=Array.from({length:6},(_,i)=>({pressed:pressed.includes(i)}))
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
    const w=sim.walker
    return {yaw:w.yaw,pitch:w.pitch,z:w.pos.z,moving:w.moving,jump:!w.grounded,paused:sim.paused,
      weight:sim.state.weight,balls:w.probes.length,started:sim.started}
  },{axes,pressed})
  const press=async n=>{const state=await input(undefined,[n]);await input();return state}
  await page.keyboard.press('r')
  const atRest=await input()
  assert.deepEqual(await input([.07,-.11,.08,.12]),atRest)
  const moving=await input([.25,-.75,.7,-.5])
  assert.ok(moving.moving&&moving.z<atRest.z&&moving.yaw>atRest.yaw&&moving.pitch>atRest.pitch)
  await page.evaluate(()=>{controller.connected=false})
  await page.waitForFunction(()=>!sim.walker.moving)
  await page.evaluate(()=>{controller.connected=true})
  await press(5)
  assert.equal((await press(3)).weight.toFixed(2),'3.09')
  assert.equal((await press(4)).paused,false)
  assert.equal((await press(0)).jump,true)
  assert.equal((await press(1)).balls,1)
  assert.equal((await press(5)).started,false)
  for(const [key,selector] of [['b','#viewfinder'],['m','#map']]){
    await page.keyboard.press(key)
    await page.locator(selector).waitFor()
    const idle=await input()
    assert.deepEqual(await input([1,1,1,1],[0,1,3,4]),idle)
    await page.keyboard.press('Escape')
    assert.deepEqual(await input(undefined,[0,1,3,4]),idle)
    await input()
  }
  await page.keyboard.press('m')
  await page.locator('#destinations [data-site="10"]').click()
  await page.evaluate(()=>{controller.axes=[0,-1,0,0]})
  await page.waitForFunction(()=>document.querySelector('#prompt span').textContent.includes('маятники'))
  await input()
  assert.ok(await page.evaluate(()=>sim.park.wave.some(x=>x.rate!==0)))
  await press(2)
  assert.ok(await page.evaluate(()=>sim.park.wave.every(x=>x.rate===0)))
  await page.evaluate(()=>{Object.defineProperty(navigator,'getGamepads',{value:undefined})})
  await page.keyboard.down('w')
  await page.waitForFunction(()=>sim.walker.moving)
  await page.keyboard.up('w')
  await page.waitForFunction(()=>!sim.walker.moving)
  console.log('Gamepad axes, dead zone, six buttons, disconnect, camera, map, missing API and keyboard OK')
}
async function touch(page){
  const client=await page.context().newCDPSession(page)
  const pad=await page.locator('#stick').boundingBox()
  const x=pad.x+pad.width/2,y=pad.y+pad.height/2
  const send=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  await send('touchStart',[{x,y}])
  await send('touchMove',[{x,y:y-36}])
  await page.evaluate(()=>{controller.axes=[.7,.7,0,0]})
  await page.waitForFunction(()=>sim.walker.pos.z<7.8&&sim.walker.stick.y<-.7)
  await page.evaluate(()=>{controller.connected=false})
  await send('touchEnd',[])
  await page.waitForFunction(()=>!sim.walker.moving&&!sim.walker.stick.y)
  assert.equal(await page.evaluate(()=>lockHistory.length),0)
  console.log('Touch joystick retains priority and releases OK')
}
try{
  const desktop=await screen()
  await mouse(desktop)
  await gamepad(desktop)
  await desktop.close()
  await touch(await screen(true))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
