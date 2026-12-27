import {sites} from './walker.js'
import {clamp} from './physics.js'

// Relief map from the same triangle heights that the visitor walks over.
export function drawMap(canvas,sim){
  const {terrain,walker}=sim,ctx=canvas.getContext('2d'),n=canvas.width
  const r=111, k=n/(2*r)
  const pixels=ctx.createImageData(n,n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/k-r,z=j/k-r,idx=4*(i+n*j)
    const h=terrain.height(x,z), left=terrain.height(x-.38,z-.38),right=terrain.height(x+.38,z+.38)
    const light=clamp(.98+(right-left)*.76,.49,1.9)
    const contour=h%2<.09||left%2>h%2
    const f=clamp((h-1)*.075,0,1)
    let col=[34+42*f,61+32*f,60+20*f].map(a=>a*light+(contour?9:0))
    for(const b of terrain.pools)if(Math.hypot(x-b.x,z-b.z)<b.r)col=[90,180,182]
    pixels.data.set([...col,255],idx)
  }
  ctx.putImageData(pixels,0,0)
  ctx.strokeStyle='rgba(218,223,220,0.13)'
  for(let i=0;i<=10;i++){
    ctx.beginPath()
    ctx.moveTo(n*i/10,0);ctx.lineTo(n*i/10,n)
    ctx.moveTo(0,n*i/10);ctx.lineTo(n,n*i/10)
    ctx.stroke()
  }
  const dot=(x,z)=>[n/2+x*k,n/2+z*k]
  const {route}=terrain
  for(const [style,width,dash] of [['#17242bcc',9,[]],['#ffb36b',5,[]],['#17242b',5,[2,7]]]){
    ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=style;ctx.lineWidth=width
    route.xs.forEach((x,i)=>i?ctx.lineTo(...dot(x,route.zs[i])):ctx.moveTo(...dot(x,route.zs[i])))
    ctx.closePath();ctx.stroke()
  }
  ctx.setLineDash([])
  for(const car of sim.rail?.cars??[]){
    const {x,z}=car.root.position
    ctx.beginPath();ctx.arc(...dot(x,z),8,0,7);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#d6521f';ctx.lineWidth=4;ctx.stroke()
  }
  ctx.font='700 19px Manrope, sans-serif';ctx.textAlign='center'
  for(const s of route.stations){
    const [x,y]=dot(s.x,s.z)
    ctx.fillStyle='#17242b';ctx.fillRect(x-7,y-7,14,14);ctx.fillStyle='#ffdeab';ctx.fillRect(x-4,y-4,8,8)
  }
  ctx.textAlign='left'
  for(const [a,b] of [[0,1],[0,2],[2,3],[1,4],[0,5],[0,6],[0,8],[4,9],[10,11],[0,12]]){
    ctx.beginPath()
    ctx.setLineDash([4,6]);ctx.strokeStyle='#fff8';ctx.lineWidth=2
    ctx.moveTo(...dot(sites[a][1],sites[a][2]));ctx.lineTo(...dot(sites[b][1],sites[b][2]))
    ctx.stroke()
  }
  ctx.fillStyle='#ffdeab';ctx.font='600 23px Manrope, sans-serif'
  ctx.fillText('С',n-44,43)
  ctx.save()
  let px=walker.pos.x,pz=walker.pos.z
  const scale=Math.max(1,Math.abs(px)/104,Math.abs(pz)/104)
  ctx.translate(...dot(px/scale,pz/scale))
  ctx.rotate(walker.yaw)
  ctx.beginPath();ctx.moveTo(0,-53);ctx.lineTo(-12,-20);ctx.lineTo(0,-26);ctx.lineTo(12,-20)
  ctx.closePath();ctx.fillStyle='#fff'
  ctx.fill();ctx.restore()
}

// Pick a summit procedurally, on the side looking back across the inhabited
// valley. Reject obstructed sites and measure the ridge against the star.
export function summit(sim,sun){
  const {terrain,colliders}=sim
  const az=Math.atan2(sun.x,-sun.z)
  const dx=Math.sin(az),dz=-Math.cos(az)
  let best=null,score=-Infinity
  for(let i=0;i<24;i++)for(let j=-11;j<=11;j++){
    const d=130+6*i,offset=j*8
    const x=Math.round((-dx*d+dz*offset)/4)*4
    const z=Math.round((-dz*d-dx*offset)/4)*4
    const y=terrain.height(x,z)
    if(y<13)continue
    if(colliders.some(c=>(c.x-x)**2+(c.z-z)**2<(c.r+3.5)**2))continue
    const fall=y-terrain.height(x+dx*6,z+dz*6)
    if(fall<.85)continue
    let ridge=-1
    for(let v=-1;v<=1;v++)for(let t=3;t<=480;t+=t<80?3:8){
      const h=terrain.height(x+t*(dx+v*.065*dz),z+t*(dz-v*.065*dx))
      ridge=Math.max(ridge,(h-y-1.67)/t)
    }
    const quality=y+fall*.35-Math.abs(offset)*.047-220*Math.max(-.03,ridge)-Math.abs(165-d)*.08
    if(quality>score){best={x,y,z};score=quality}
  }
  return best
}
