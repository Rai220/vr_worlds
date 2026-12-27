// Everything is modelled in metres relative to the island's moving water table.
// Rock strata, grass and the water lip use the same functions for position.
import * as T from 'three'

const {sin,cos,abs,PI,hypot,max,min}=Math
const {lerp,smoothstep:smooth}=T.MathUtils
const tau=2*PI
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const C=color=>new T.Color(color)
export const polar=(a,r,h=0)=>V(sin(a)*r,h,cos(a)*r)
export const shore=(x,z)=>{
  const d=hypot((x+2)*.87,z)-7.1+.35*sin(1.15*x+.3*z)+.19*sin(z*1.9)
  const flow=abs(x+.38*sin(z*.59)*(1-smooth(z,9,16)))-2.21-.48*(1-smooth(z,4,10))
  return min(d,max(2-z,flow))
}
export function table(radius,main){
  function rim(a){
    const r=radius*(1+.054*sin(5*a+.1)+.038*sin(9*a-1)+.025*cos(17*a))
    if(main&&cos(a)>.88)return lerp(19/cos(a),r,smooth(abs(sin(a)),.17,.41))
    return r
  }
  function height(x,z){
    const slope=.48*sin(x*.41+z*.07)+.25*cos(z*.82)+.14*sin(x+z*.92)+.09*cos(x*1.79-z*1.95)
    const ridge=1.9*max(0,sin(x*.32-z*.15))**2
    if(!main)return radius*.063*(.72+slope+ridge*.73)
    const edge=shore(x,z)
    const h=lerp(-.85,.4,smooth(edge,-1.3,.43))
      +(.75+slope+ridge)*smooth(edge,.52,5.8)
    // The green landing lawn and the shallows are separate, with a raised bank.
    return h*smooth(hypot(x-11,z-7),6.18,7.09)
  }
  return {height,rim}
}

const granite=[0x343046,0x443a4b,0x524155,0x6b4f52,0x845d53,0x906353]
const moss=[0x135843,0x218760,0x49a86b,0xbacd67]
class Rock {
  pos=[]; col=[]; signal=[]; index=[]
  vertex(p,c,signal=0){
    this.pos.push(p.x,p.y,p.z)
    this.col.push(c.r,c.g,c.b)
    return this.signal.push(signal)-1
  }
  ring(n,prev,make){
    const base=this.signal.length
    for(let i=0;i<n;i++){
      make(tau*i/n,i)
      if(prev===null)continue
      const j=(i+1)%n
      this.index.push(prev+i,base+i,base+j,prev+i,base+j,prev+j)
    }
    return base
  }
  geometry(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    geo.setAttribute('rock',new T.Float32BufferAttribute(this.signal,1))
    geo.setIndex(this.index)
    geo.computeVertexNormals()
    return geo
  }
}

export function sculpt({main,large,radius:R,depth:D,random,low,height,rim,arch},root,material){
  const rock=new Rock()
  const n=main?(low?112:180):large?(low?44:68):28,rows=main?(low?29:46):large?10:5
  let last=null
  const clay=C(0xb98b58),damp=C(0x284649)
  for(let j=0;j<=rows;j++){
    last=rock.ring(n,last,a=>{
      const r=j/rows*rim(a), p=polar(a,r),{x,z}=p
      p.y=height(x,z)
      const pigment=.54+.21*cos(x*1.7+z*.61)+.25*sin(z*.9-x)
      const col=C(moss[0]).lerp(C(moss[3]),pigment**2)
      if(main){
        const edge=shore(x,z)
        col.lerp(clay,1-smooth(edge,.1,.93))
        col.lerp(damp,1-smooth(edge,-1.2,.09))
        col.lerp(C(0x579b62),.66*(1-smooth(hypot(x-11,z-7),3,5)))
      }
      rock.vertex(p,col.multiplyScalar(.7+random()*.35),main&&hypot(x-11,z-7)<6.4?2:1)
    })
  }
  // Each vertical fracture continues under the lip. Overhanging ledges and
  // recesses are true geometry, with dark strata beneath the mossy shelves.
  const seam=Array.from({length:n},()=>random())
  for(const [t,w,l] of [[.018,1.014,.78],[.095,.995,.61],[.122,.913,.44],[.158,.947,.85],
    [.27,.898,.87],[.312,.77,.47],[.346,.831,.81],[.5,.677,.71],[.546,.54,.42],
    [.65,.497,.83],[.74,.29,.61],[.85,.17,.46],[.98,0,.54]]){
    last=rock.ring(n,last,(a,i)=>{
      const split=(sin(a*14+.37)+.61*cos(a*23+2*t))*.5+.33*seam[i]
      const r=rim(a)
      const drift=.089*cos(3*a+.8)+.046*sin(7*a)-.072*seam[i]
      const h=height(sin(a)*r,cos(a)*r)
      const drop=t*D*(.96+drift)
      const p=polar(a,r*w*(1+split*.16*smooth(t,0,.36)),h*(1-t)-drop)
      p.x-=R*.18*t*t
      if(main&&p.z>14&&abs(p.x)<2.4)p.z=min(p.z,18.96)
      if(!w)p.set(-R*.18,-D,0)
      const col=C(granite[1+Math.floor(3.7*seam[i])]).multiplyScalar(l*(.69+.64*random()))
      col.lerp(C(moss[1]),.79*(1-smooth(t,0,.07)))
      rock.vertex(p,col)
    })
  }

  // An irregular hexagonal column, in its own local frame. Negative pigment
  // marks crystal facets, which light up along their long axis during the tide.
  function prism(base,axis,width,depth,color,cap=false,gem=false){
    const dir=axis.clone().normalize()
    const u=V(dir.y,-dir.x,0)
    if(u.lengthSq()<.001)u.set(1,0,0)
    u.normalize()
    const v=dir.clone().cross(u), count=gem?5:6
    const angle=random()*.86,lean=(random()-.5)*width*.44
    const shape=Array.from({length:count},()=>.81+.31*random())
    let prev=null
    const profile=gem?[[0,0,.2],[.04,.84,.46],[.67,1,1],[1,0,1.46]]:
      [[0,0,.45],[.08,.81,.59],[.28,1,.78],[.81,.93,.88],[.94,.78,1],[1,0,1.12]]
    for(const [t,r,k] of profile)prev=rock.ring(count,prev,(a,i)=>{
      const q=base.clone().addScaledVector(axis,t)
      q.addScaledVector(u,r*width*cos(angle-a)*shape[i]+lean*t)
      q.addScaledVector(v,r*depth*sin(angle-a)*shape[i])
      if(!gem)q.addScaledVector(axis,r*.049*sin(a*5.+angle*19.))
      const tint=(cap&&t>.9?C(moss[1+i%3]):color.clone()).multiplyScalar(k*(.8+random()*.38))
      rock.vertex(q,tint,gem?-(.18+t):cap&&t>.9?1:0)
    })
  }
  const columns=main?62:large?39:14
  for(let i=0;i<columns;i++){
    const a=(i+random()*.7)*tau/columns
    const radius=rim(a)*(.82+.145*random())
    const top=polar(a,radius)
    if(main&&(abs(top.x)<4.85&&top.z>0||hypot(top.x-11,top.z-7)<8.1))continue
    const wide=R*(.055+.085*random()),deep=D*(.19+.45*random())
    const y=height(top.x,top.z)
    top.y=y+D*(.15*random()-.11)
    const bottom=top.clone().multiplyScalar(.73+random()*.22)
    bottom.y=top.y-deep
    prism(bottom,top.clone().sub(bottom),wide,wide*.78,C(granite[i%6]),true)
    if(large)for(let q=0;q<(low?1:3);q++){
      const foot=polar(a+(random()-.5)*.126,radius*.94,top.y-deep*(.3+random()*.59))
      prism(foot,polar(a,wide*.42,deep*.36),wide*.51,wide*.46,C(granite[(i+q)%6]))
    }
  }

  if(arch){
    // Fractured gate grown from both sides of a lava tube. The hollow is open
    // through the island from the lake to the high mountains beyond.
    const half=main?7.35:R*.305
    const axis=main?V(.56,0,-.828):V(.94,0,-.341)
    const center=main?V(-10.35,-1.4,-8.68):V(0,-1,-R*.18)
    const front=V(-axis.z,0,axis.x)
    const arc=t=>center.clone().addScaledVector(axis,half*cos(t)).add(V(0,half*1.48*sin(t),0))
    const count=low?19:29
    for(let i=0;i<count;i++){
      const a=PI*i/count,b=PI*(i+1)/count
      const w=half*(.205+.29*abs(cos(a))**4+.061*sin(i*3.2)**2)
      const left=arc(a-.085),right=arc(b+.085)
      prism(left,right.sub(left),w,w*1.3,C(granite[1+i%4]),i>9&&i<18)
      const q=arc(a).addScaledVector(front,w*(.65+.31*random()))
      const tooth=V(.34,w*(.57+.8*random()),.24)
      prism(q,tooth,w*.59,w*.53,C(granite[i%5]),true)
      if(main&&i%3){
        const chip=q.clone().addScaledVector(front,w*.35).addScaledVector(axis,w*(random()-.5))
        const length=V(.11,-w*(.22+.98*random()),.18)
        prism(chip,length,w*.24,w*.34,C(granite[2+i%4]))
      }
    }
  }
  const gems=main?26:large?18:6
  for(let i=0;i<gems;i++){
    const angle=i*2.4, r=(.11+random()*.61)
    const origin=polar(angle,r*R,-D*(.84-.72*r))
    const c=C(i%4?0x1aadaf:0x6660d0)
    for(let k=0;k<(i%3?1:3);k++){
      const scale=D*(.14+random()*.16)/(k+1)
      prism(origin,polar(angle+k*.81,scale*(.31+random()*.66),-scale),
        scale*.155,scale*.178,c,false,true)
    }
  }
  // Small pebbles between the dry shore and the turf.
  if(main)for(let i=0;i<540;i++){
    const r=19*Math.sqrt(random()),p=polar(i*2.4,r)
    if(abs(shore(p.x,p.z)-.29)>.85||hypot(p.x-11,p.z-7)<5.8||p.z>17)continue
    const h=.11+random()**2*.52
    p.y=height(p.x,p.z)-h*.49
    prism(p,V(.1,h,.03),h*.89,h*.69,C(granite[i%6]))
  }
  const mesh=new T.Mesh(rock.geometry(),material)
  mesh.castShadow=mesh.receiveShadow=large
  root.add(mesh)
}
