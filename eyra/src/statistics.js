// Accumulate all passes, including shadows, reflection cameras and compositing.
// Use the real interval between animation callbacks. The simulation caps dt.
export function createStatistics(renderer,ui,query){
  const readout=document.createElement('output')
  readout.id='drawing-stats'
  readout.setAttribute('aria-label','Статистика рендера')
  readout.hidden=query.get('stats')!=='1'
  document.body.append(readout)
  const button=document.getElementById('stats-toggle')
  const updateLabel=()=>{button.textContent=readout.hidden?'Показать статистику · F3':'Скрыть статистику · F3'}
  function toggle(){
    readout.hidden=!readout.hidden
    updateLabel()
  }
  updateLabel()
  button.addEventListener('click',()=>{toggle();ui.close()})
  window.addEventListener('keydown',e=>{
    if(e.code!=='F3'||e.altKey||e.metaKey||e.ctrlKey)return
    e.preventDefault()
    if(!e.repeat)toggle()
  },true)
  const {info}=renderer
  info.autoReset=false
  let frames=0,start=0
  return stamp=>{
    if(!readout.hidden){
      if(!start||stamp-start>1600||stamp<start){start=stamp;frames=0}
      if(stamp-start>=600){
        const r=info.render,c=renderer.domElement
        const fps=1000*frames/(stamp-start)
        readout.textContent=Math.round(fps)+' FPS  ·  '+(1000/fps).toFixed(1)+' мс\n'+c.width+' × '+c.height+'  ·  '+r.calls+' выз.\n'+(r.triangles/1e6).toFixed(2)+' млн треуг. / кадр'
        start=stamp;frames=0
      }
      frames++
    }
    info.reset()
  }
}
