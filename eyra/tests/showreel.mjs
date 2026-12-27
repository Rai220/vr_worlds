// Offline movie of the real WebGL camera path. Capture the simulator's own
// Web Audio graph, never the microphone or other applications.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const duration=83,fps=30,width=1920,height=1080,frequency=48000
const out='work/film'
mkdirSync(out,{recursive:true})
mkdirSync('views',{recursive:true})
const br=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
try{
  const p=await br.newPage({viewport:{width,height},offline:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,500))}})
  await p.addInitScript(({duration,frequency})=>{
    const pending=new Map()
    let ticket=0,seed=19343461
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    window.requestAnimationFrame=fn=>{pending.set(++ticket,fn);return ticket}
    window.cancelAnimationFrame=k=>pending.delete(k)
    window.stepTo=t=>{
      window.playhead=t
      const copy=[...pending.values()]
      pending.clear()
      for(const fn of copy)fn(1000+t*1000)
    }
    window.AudioContext=function(){
      const audio=new OfflineAudioContext(2,duration*frequency,frequency)
      Object.defineProperty(audio,'currentTime',{get(){return window.playhead||0},configurable:true})
      audio.resume=async()=>{}
      window.soundtrack=audio
      return audio
    }
    window.b64=data=>new Promise(resolve=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.readAsDataURL(new Blob(data))
    })
  },{duration,frequency})
  await p.goto(pathToFileURL(process.cwd()+'/eyra.html').href+'?demo=1&quality=ultra')
  await p.waitForFunction(()=>document.querySelector('#cinSound'),null,{polling:100})
  const config=await p.evaluate(async({width,height,fps})=>{
    document.querySelector('#cinSound').click()
    window.samples=[]
    window.count=0
    window.movie=new VideoEncoder({
      output(chunk){
        const data=new Uint8Array(chunk.byteLength)
        chunk.copyTo(data);samples.push(data);count++
      },
      error:e=>console.error(e.message)
    })
    const config={codec:'avc1.64002a',width,height,framerate:fps,bitrate:14500000,latencyMode:'realtime',avc:{format:'annexb'}}
    const support=await VideoEncoder.isConfigSupported(config)
    if(!support.supported)throw Error('WebCodecs H264 unavailable')
    movie.configure(config)
    return support.config
  },{width,height,fps})
  console.log(config)
  const raw=out+'/tour.h264'
  writeFileSync(raw,'')
  for(let i=0;i<duration;i++){
    const data=await p.evaluate(async({i,width,height,fps})=>{
      const screen=document.querySelector('canvas#world')
      let poster=null
      for(let k=0;k<fps;k++){
        const t=i+k/fps
        stepTo(t)
        if(screen.width!==width||screen.height!==height)throw Error('Unexpected drawing size')
        if(k===12)poster=screen.toDataURL('image/jpeg',.96).split(',')[1]
        const f=new VideoFrame(screen,{timestamp:Math.round(1000000*t)})
        movie.encode(f,{keyFrame:k===0&&(i%2===0||[15,31,43,67].includes(i))})
        f.close()
        while(movie.encodeQueueSize>6)await new Promise(r=>setTimeout(r,3))
      }
      await movie.flush()
      if(screen.getContext('webgl2').getError())throw Error('WebGL error in frame group '+i)
      const data=await b64(samples)
      samples=[]
      return {poster,data,count}
    },{i,width,height,fps})
    assert.equal(data.count,(i+1)*fps)
    writeFileSync(out+'/frame-'+String(i).padStart(2,'0')+'.jpg',Buffer.from(data.poster,'base64'))
    appendFileSync(raw,Buffer.from(data.data,'base64'))
    if(i%5===0)console.log(i,data.count)
    assert.deepEqual(errors,[])
  }
  const track=await p.evaluate(async()=>{
    movie.close()
    delete soundtrack.currentTime
    const audio=await soundtrack.startRendering()
    const a=audio.getChannelData(0),b=audio.getChannelData(1),pcm=new Float32Array(2*a.length)
    for(let i=0;i<a.length;i++){
      pcm[2*i]=a[i];pcm[2*i+1]=b[i]
    }
    return b64([pcm.buffer])
  })
  writeFileSync(out+'/ambience.f32le',Buffer.from(track,'base64'))
}finally{await br.close()}
execFileSync('ffmpeg',['-y','-loglevel','error','-r',String(fps),'-i',out+'/tour.h264','-f','f32le','-ar',String(frequency),'-ac','2','-i',out+'/ambience.f32le','-c:v','copy','-c:a','aac','-b:a','192k','-af','afade=t=in:d=0.4,afade=t=out:st=81.5:d=1.5,alimiter=limit=0.89','-metadata','title=Сфера · Великий прилив','-movflags','+faststart','views/sfera.mp4'])
