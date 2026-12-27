// Exercise the direct link, a complete flight, interrupt and reopen, including on touch.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const url=process.env.TEST_URL||pathToFileURL(process.cwd()+'/eyra.html').href
const out='work/flight-check'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
const errors=[]
try{
  for(const touch of [false,true]){
    const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1240,height:720},
      hasTouch:touch,isMobile:touch,offline:url.startsWith('file:')})
    const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:89})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|shader error/i.test(m.text())) errors.push(m.text())})
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.goto(url+'?flight=1')
    await page.waitForSelector('#boot',{state:'detached'})
    await page.waitForSelector('body.airborne')
    assert.equal(await page.title(),'Сфера')
    const button=async selector=>touch?page.tap(selector):page.click(selector)
    await shot(touch?'touch':'start')
    if(touch)await button('#endFlight')
    else await page.keyboard.press('Escape')
    await page.waitForSelector('body:not(.airborne) #soar')
    await page.waitForFunction(()=>document.querySelector('#weight').textContent==='4,47')
    await button('nav [data-action=journal]')
    await button('[data-specimen=manta]')
    await page.waitForFunction(()=>document.querySelector('.profile img')?.naturalWidth>500)
    await button('[data-observe=manta]')
    await page.waitForFunction(()=>document.querySelector('#observed').textContent.includes('Небесный скат'))
    await button('#lensBar [data-action=lens]')
    await button('#soar')
    await page.waitForSelector('body.airborne')
    if(!touch&&process.env.FULL){
      for(let t=0;t<75;t+=5){
        await shot('time-'+t)
        await page.waitForTimeout(5000)
      }
      await page.waitForSelector('body:not(.airborne)',{timeout:60000})
    }else await button('#endFlight')
    await page.waitForFunction(()=>document.querySelector('#weight').textContent==='4,47')
    assert.equal(await page.evaluate(()=>document.querySelector('#world').getContext('webgl2').getError()),0)
    await shot(touch?'mobile':'exit')
    console.log(touch?'Touch':'Desktop','flight, exit and photo journal OK')
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
