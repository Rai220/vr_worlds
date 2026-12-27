// The Tidal Ring: a closed railway around the inhabited part of the valley.
// Pure geometry. The terrain is graded to this alignment, the train and the map
// read the same samples, so rails, embankments and wheels stay in registration.
import {CatmullRomCurve3,Vector3} from 'three'

// x, z, extra height of the rail above the smoothed ground (viaducts)
const controls=[
  [2,-39.5],[14,-39.5],[29,-34.5],[47,-29],[62,-16],[71,4],[78,26],[74,49],[60,63],[41,69,.8],
  [20,66,1.4],[0,58,1.4],[-17,46,.6],[-30,37],[-42,30,.6],[-55,17,2.3],[-61,0,3.2],[-55,-17,2],[-43,-28],[-29,-36],[-13,-40],
]
export const stops=[
  {name:'Долина',x:8,z:-39.5,side:1},
  {name:'Восточный отвес',x:77.3,z:38,side:1},
  {name:'Фонарный лес',x:-30,z:37,side:-1},
  {name:'Западный пост',x:-38,z:-31.5,side:1},
]
const mod=(a,n)=>((a%n)+n)%n
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}

function blur(list,sigma){
  const n=list.length,r=Math.ceil(sigma*2.6),w=[]
  let sum=0
  for(let i=-r;i<=r;i++){const f=Math.exp(-i*i/(2*sigma*sigma));w.push(f);sum+=f}
  return list.map((_,i)=>{
    let v=0
    for(let j=-r;j<=r;j++)v+=list[mod(i+j,n)]*w[j+r]
    return v/sum
  })
}

function limit(list,rise){
  const n=list.length,high=[...list],low=[...list]
  for(let i=1;i<2*n;i++){
    const a=mod(i-1,n),b=i%n,c=mod(n-i,n),d=mod(n-i-1,n)
    high[b]=Math.max(high[b],high[a]-rise);high[d]=Math.max(high[d],high[c]-rise)
    low[b]=Math.min(low[b],low[a]+rise);low[d]=Math.min(low[d],low[c]+rise)
  }
  return high.map((v,i)=>(v+low[i])/2)
}

export function createRoute(elevation){
  const curve=new CatmullRomCurve3(controls.map(([x,z,h=0])=>new Vector3(x,h,z)),true,'centripetal')
  curve.arcLengthDivisions=1600
  // Arc length in plan. The lift is only a height hint, so flatten it first.
  const flat=new CatmullRomCurve3(controls.map(([x,z])=>new Vector3(x,0,z)),true,'centripetal')
  flat.arcLengthDivisions=1600
  const length=flat.getLength(),n=Math.round(length),step=length/n
  const xs=[],zs=[],raw=[],lift=[]
  for(let i=0;i<n;i++){
    const u=flat.getUtoTmapping(i/n),p=flat.getPoint(u)
    xs.push(p.x);zs.push(p.z);raw.push(elevation(p.x,p.z));lift.push(Math.max(0,curve.getPoint(u).y))
  }
  const nearest=(x,z)=>{
    let best=0,d=Infinity
    for(let i=0;i<n;i++){const q=(xs[i]-x)**2+(zs[i]-z)**2;if(q<d){d=q;best=i}}
    return best
  }
  const hill=blur(lift,9)
  let level=blur(raw,17).map((v,i)=>v+hill[i]+.55)
  // The mean of the tightest upper and lower envelopes of a given slope is
  // itself no steeper than that slope. Bridges and cuttings absorb the rest.
  level=limit(level,.06*step)
  const stations=stops.map(s=>({...s,index:nearest(s.x,s.z)}))
  // Level track beside each platform.
  for(const s of stations){
    const h=level[s.index]
    for(let k=-34;k<=34;k++){
      const i=mod(s.index+k,n)
      level[i]+=(h-level[i])*(1-smooth(12,34,Math.abs(k)))
    }
  }
  const ys=blur(level,5)
  const gap=blur(ys.map((y,i)=>y-raw[i]),2)
  // Level ground beside the platforms.
  const yard=new Float32Array(n)
  for(const s of stations)for(let k=-19;k<=19;k++)yard[mod(s.index+k,n)]=1-smooth(13,19,Math.abs(k))
  const bridge=gap.map((v,i)=>smooth(1.5,2.3,v)*(1-yard[i]))
  const tx=[],tz=[],grade=[],bend=[]
  for(let i=0;i<n;i++){
    const a=mod(i-1,n),b=mod(i+1,n),dx=xs[b]-xs[a],dz=zs[b]-zs[a],l=Math.hypot(dx,dz)
    tx.push(dx/l);tz.push(dz/l);grade.push((ys[b]-ys[a])/(2*step))
  }
  for(let i=0;i<n;i++){
    const a=mod(i-2,n),b=mod(i+2,n)
    bend.push((tx[a]*tz[b]-tz[a]*tx[b])/(4*step))
  }
  const curvature=blur(bend,3)
  for(const s of stations)s.s=s.index*step
  stations.sort((a,b)=>a.s-b.s)

  // Position along the loop. The normal points to the right of travel.
  function at(s,out={}){
    const u=mod(s,length)/step,i=Math.floor(u)%n,j=(i+1)%n,f=u-Math.floor(u)
    const m=list=>list[i]+(list[j]-list[i])*f
    out.x=m(xs);out.y=m(ys);out.z=m(zs)
    const x=m(tx),z=m(tz),l=Math.hypot(x,z)
    out.tx=x/l;out.tz=z/l
    out.grade=m(grade);out.curve=m(curvature);out.bridge=m(bridge)
    return out
  }

  // Distance query through a coarse index, for hundreds of thousands of samples.
  const cell=3,half=48,width=half*2,reach=19
  const grid=new Int16Array(width*width).fill(-1),gd=new Float32Array(width*width).fill(Infinity)
  const span=Math.ceil((reach+cell)/cell)
  for(let i=0;i<n;i++){
    const cx=Math.floor(xs[i]/cell)+half,cz=Math.floor(zs[i]/cell)+half
    for(let a=cx-span;a<=cx+span;a++)for(let b=cz-span;b<=cz+span;b++){
      if(a<0||b<0||a>=width||b>=width)continue
      const d=Math.hypot((a-half+.5)*cell-xs[i],(b-half+.5)*cell-zs[i]),k=a+b*width
      if(d<reach+cell&&d<gd[k]){gd[k]=d;grid[k]=i}
    }
  }
  const result={d:0,y:0,bridge:0,s:0,yard:0}
  function near(x,z){
    const a=Math.floor(x/cell)+half,b=Math.floor(z/cell)+half
    if(a<0||b<0||a>=width||b>=width)return null
    const start=grid[a+b*width]
    if(start<0)return null
    let best=Infinity,index=0,frac=0
    for(let k=-4;k<=4;k++){
      const i=mod(start+k,n),j=(i+1)%n
      const dx=xs[j]-xs[i],dz=zs[j]-zs[i]
      const t=Math.min(1,Math.max(0,((x-xs[i])*dx+(z-zs[i])*dz)/(dx*dx+dz*dz)))
      const d=(x-xs[i]-dx*t)**2+(z-zs[i]-dz*t)**2
      if(d<best){best=d;index=i;frac=t}
    }
    const j=(index+1)%n
    result.d=Math.sqrt(best)
    result.y=ys[index]+(ys[j]-ys[index])*frac
    result.bridge=bridge[index]+(bridge[j]-bridge[index])*frac
    result.s=(index+frac)*step
    result.yard=yard[index]
    return result
  }
  // Cut and fill. Bridges leave the natural ground underneath them alone.
  function grade_(x,z,y){
    const q=near(x,z)
    if(!q)return y
    const bed=q.y-.52,d=Math.max(0,q.d-3.7*q.yard)
    if(y>bed)return bed+(y-bed)*smooth(3.3,Math.min(17,6.5+(y-bed)*1.3),d)
    return bed+(y-bed)*Math.max(q.bridge,smooth(3.1,6.4+(bed-y),d))
  }
  return {length,step,count:n,at,near,shape:grade_,stations,xs,ys,zs}
}
