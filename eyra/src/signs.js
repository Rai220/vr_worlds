// Enamel information boards. Text is drawn once into a small canvas.
import * as T from 'three'
export function board(parent,x,y,z,yaw,title,lines,width=1.5,height=.86){
  if(typeof document==='undefined')return null
  const c=document.createElement('canvas')
  c.width=768;c.height=Math.round(768*height/width)
  const g=c.getContext('2d'),map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  function draw(){
    g.fillStyle='#17303a';g.fillRect(0,0,c.width,c.height)
    g.fillStyle='#f0843a';g.fillRect(0,0,c.width,15)
    g.fillStyle='#ffdca6';g.font='800 58px "Manrope Variable",sans-serif'
    g.fillText(title,42,98,684)
    g.fillStyle='#e9f1ee';g.font='600 33px "Manrope Variable",sans-serif'
    lines.forEach((line,i)=>g.fillText(line,42,160+i*47,690))
    map.needsUpdate=true
  }
  draw()
  document.fonts?.load('600 33px "Manrope Variable"').then(draw,()=>{})
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.3}))
  mesh.position.set(x,y,z)
  mesh.rotation.set(-.24,yaw,0,'YXZ')
  parent.add(mesh)
  return mesh
}
