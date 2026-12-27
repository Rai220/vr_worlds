// The same plant mesh and leaf scattering model as on the valley floor.
// One geometry per island, with bending weights along each airborne root.
import * as T from 'three'
import {Plant,leafSurface} from './flora.js'
import {C,V,polar,shore} from './islandRock.js'

const {sin,cos,PI,hypot}=Math,tau=PI*2,phyllotaxis=2.39996323

export function leafMaterial(shared){
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared)
    leafSurface(s)
    s.vertexShader=`attribute vec2 growth; varying float shine;
      uniform float clock,surge;
      `+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float k=clock*1.34+.27*position.x+.31*position.z;
      float drift=growth.x*(.18+surge*.21);
      transformed.xz+=vec2(sin(k),.58*cos(k*.72))*drift;
      shine=growth.y*(.84+.16*cos(clock*1.72+position.x*1.07+position.y*.69));`)
    s.fragmentShader=`varying float shine;
      uniform float day,surge;
      `+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(.076*day+shine*(.23+surge*.72+(1.-day)*1.33));`)
  }
  return mat
}

export function garden(spec,root,mat){
  const {main,large,radius:R,arch,low,height,rim,random}=spec
  const f=new Plant(), detail=main&&!low
  const at=(x,z)=>V(x,height(x,z),z)
  const gold=0xffc45a,pearl=0xffedaa,jade=0x046c63,mint=0x45ffe3
  // A pleated and scalloped membrane with ivory calluses on the ribs.
  function parasol(p,r,warm,rotation){
    const n=detail?44:24,rows=detail?[0,.27,.51,.79,.94,1]:[0,.4,.83,1]
    const palette=warm?(detail?[0x80283d,0xb9332a,0xf25827,0xff9435,0xffd778,0xee7832]:
      [0x882635,0xf45827,0xffa330,0xffdb76]):
      (detail?[0x0d384b,0x035e60,0x089079,0x1ac78e,0x93edac,0xd4dc75]:
        [0x0b4f58,0x09796c,0x39d8a0,0xbfe075])
    for(let j=0;j<rows.length;j++){
      const t=rows[j]
      for(let i=0;i<n;i++){
        const a=rotation+tau*i/n, fold=i%2
        const x=t*(1+.08*sin(3*a)-fold*.115*t**4+.043*cos(7*a))
        const y=.11-.44*t**2+.076*sin(3*a)*t+.105*t*fold+.061*sin(5*a)*t*t
        const col=C(palette[j]).multiplyScalar(fold?.71:1.17)
        const k=f.vertex(p.clone().add(polar(a,r*x,r*y)),col,.24*t*t,t**6*.33)
        f.pigment(k,fold,t)
        const next=k+(i===n-1?1-n:1)
        if(j)f.quad(k-n,k,next,next-n)
      }
    }
    if(!detail)return
    for(let i=0;i<n;i+=4){
      const a=rotation+tau*i/n
      const v=p.clone().add(polar(a,r*.78,-.2*r))
      f.stem(p.clone().add(V(0,-.36*r,0)),p.clone().add(polar(a,.19*r,.23*r)),
        v,.053*r,.009*r,warm?0xae5733:0x2d816e,3,3,.14)
      f.leaf(v,a+.17,r*.37,.12*r,.39*r,.086*r,warm?0xef6725:jade,warm?gold:mint,.36,3,.47,.28)
    }
  }
  function tree(p,size,warm){
    const trunk=warm?0x683a38:0x463444
    const base=p.clone().add(V(0,-.8,0)),rootJoint=p.clone().add(V(0,size*.093,0))
    const joint=p.clone().add(V(size*.083,size*.47,-size*.044))
    const fork=p.clone().add(V(-size*.17,size*.24,-size*.018))
    f.stem(base,fork,joint,.104*size,.041*size,trunk,detail?11:5,detail?10:6)
    // Fluted buttresses curl over the surface into the turf.
    for(let j=0;j<(detail?9:5);j++){
      const a=j*phyllotaxis
      const q=p.clone().add(polar(a,size*(.2+.08*random())))
      q.y=height(q.x,q.z)-.38
      const elbow=rootJoint.clone().add(polar(a,.095*size,.023*size))
      f.stem(rootJoint.clone().add(V(-.29,0,0)),elbow,q,size*.065,.078,trunk,detail?5:2,5)
    }
    const arms=detail?7:4
    for(let j=0;j<arms;j++){
      const a=j*phyllotaxis+size
      const radius=j===0?0:.31+.11*random()
      const end=p.clone().add(polar(a,size*radius,size*(j===0?1:.58+.26*random())))
      const curve=joint.clone().add(polar(a,size*radius*.9,j===0?.22*size:-.076*size))
      f.stem(joint,curve,end,.043*size,.014*size,trunk,detail?7:4,detail?7:4)
      const span=size*(j===0?.4:.21+random()*.091)
      parasol(end,span,warm,a)
      if(detail&&j) {
        const start=end.clone().add(polar(a+.6,span*.71,-.18*span))
        const target=start.clone().add(V(.06,-1.2-random()*1.8,0))
        f.stem(start,start.clone().lerp(target,.5),target,.027,.009,trunk,4,3,.69)
        flower(target,.17,.69,true)
      }
    }
  }

  // A cluster of translucent petals around a long nectar filament. The same
  // bend at the attachment keeps a hanging blossom joined to its vine.
  function flower(p,size,flex,warm=false){
    const first=f.ns.length
    const n=detail?7:5
    for(let i=0;i<n;i++){
      const a=i*tau/n
      f.leaf(p,a,size*(.61+.09*sin(i)),size*.29,size*(.83+.24*sin(a*3)),size*.263,
        warm?0xc92f43:0x13427a,warm?gold:mint,.16,detail?3:2,.56,1.15)
    }
    const end=p.clone().add(V(0,-size*.79,0))
    f.stem(p,p.clone().lerp(end,.67),end,size*.13,size*.059,warm?pearl:0x93feff,1,4,.04,1.15)
    f.stem(end,end,end.clone().add(V(0,-size*.31,0)),size*.12,.006,pearl,1,4,.045,2.19)
    for(let i=first;i<f.ns.length;i++)f.shape[2*i]+=flex
  }
  // Trailing leaves form interrupted curtains rather than a continuous rim.
  function drape(start,length,a,bloom){
    const n=detail?11:6
    const mid=start.clone().add(polar(a,.49,-length*.61))
    const end=start.clone().add(polar(a+.29,.82,-length))
    const first=f.ns.length
    f.stem(start,mid,end,.067,.011,bloom?0x5d5036:0x205937,n,4)
    const curve=new T.QuadraticBezierCurve3(start,mid,end)
    for(let i=1;i<n;i++){
      const t=i/n, v=curve.getPoint(t)
      const L=.32+(1-t)*.49
      f.leaf(v,a+(i%2?1.2:-1.2),L*.64,L*.15,L*.84,L*.168,
        0x114644,i%4?0x69c476:0xd4da72,.048,2,.29,.072)
    }
    for(let i=first;i<f.ns.length;i++){
      const t=Math.max(0,(start.y-f.pos[i*3+1])/length)
      f.shape[2*i]+=.12*length*t*t
    }
    if(bloom)flower(end,.3+random()*.28,.12*length)
  }

  if(main){
    tree(at(-14,6),9.28,true)
    tree(at(7,-12),10.7,false)
    tree(at(-3,-16),6.2,true)
    tree(at(15,-2),5.37,true)
  }else if(large){
    tree(at(-R*.49,R*.32),R*.39,!arch)
    tree(at(R*.45,-R*.22),R*.41,arch)
    if(arch)tree(at(.31*R,R*.49),7.3,false)
  }else if(R>4)tree(at(0,0),R*.54,random()>.5)

  if(arch){
    const width=main?7.35:R*.305,center=main?V(-10.35,-1.4,-8.68):V(0,-1,-R*.18)
    const axis=main?V(.56,0,-.828):V(.94,0,-.341),front=V(-axis.z,0,axis.x)
    const n=detail?27:11
    for(let i=0;i<n;i++){
      const a=.38+2.34*i/n
      const q=center.clone().addScaledVector(axis,width*cos(a))
      q.y+=width*1.48*sin(a)
      const p=q.clone().addScaledVector(front,width*.26)
      if(i%4!==2)drape(p,.58+2.92*random(),.55,i%3===0)
      if(i%3===0){
        const q=p.clone().add(V(0,width*.16,0))
        drape(q,1.45+2.26*random(),.9,true)
      }
      if(!main)continue
      const joint=q.clone().addScaledVector(front,width*.21).add(V(0,width*.19,0))
      f.stem(q,q.clone().lerp(joint,.51),joint,.15,.075,0x1e644a,2,4)
      for(let j=0;j<5;j++){
        f.leaf(joint,i+j*phyllotaxis,1.38,1.71+random(),1.19,.28,jade,0x9dda64,.37,3,.6,.15)
      }
    }
  }
  const cascades=main?18:large?10:3
  for(let i=0;i<cascades;i++){
    const angle=i*phyllotaxis+random()*.21
    for(let j=0;j<(detail?6:3);j++){
      const a=angle+.019*j
      const p=polar(a,rim(a)*1.004)
      if(main&&p.z>0&&(Math.abs(p.x)<3.7||hypot(p.x-11,p.z-7)<5.9))continue
      p.y=height(p.x,p.z)-.29
      const length=R*(j===0?.46+random()*.33:.08+random()*.32)
      drape(p,length,a,j===0||j===3)
    }
  }

  // The stepped lawn remains bare within the walkable disc; tall grasses
  // concentrate around the far rim, leaving the view of the lake open.
  const canopy=f.indices.length
  const count=main?(low?710:2100):large?(low?109:238):38
  for(let i=0;i<count;i++){
    const a=i*phyllotaxis,r=rim(a)*Math.sqrt(random())
    const p=polar(a,r),{x,z}=p
    p.y=height(x,z)-.087
    const lawn=hypot(x-11,z-7)
    if(main&&(lawn<5.92||shore(x,z)<.2))continue
    const edge=r/R
    const h=(.27+.44*random())*(.62+.31*sin(x*1.25)+.41*edge)
    const base=C(jade).multiplyScalar(.43)
    const tip=C(i%4?0x70c177:0xe1d460).multiplyScalar(.74+random()*.45)
    for(let j=0;j<(detail?6:4);j++){
      const b=i+j*phyllotaxis
      const q=p.clone().add(polar(b,.13))
      const side=polar(b+1.57,.029+random()*.036)
      const normal=polar(b,.43,1).normalize()
      const k=f.vertex(q.clone().sub(side),base,0,0,normal)
      f.vertex(q.add(side),base,0,0,normal)
      f.vertex(p.clone().add(polar(b,h*.63,h*(.55+.68*random()))),tip,.19,0,normal)
      f.indices.push(k,k+1,k+2)
    }
    if(!main||i%14||lawn<6.62)continue
    const size=.54+random()*.9
    for(let k=0;k<9;k++){
      const t=k/9
      f.leaf(p,a+phyllotaxis*k,size*(.67-.38*t),size*(.68+.61*t),size*(.56-.22*t),size*.126,
        i%3?0x164d40:0x84234b,i%3?0x71e4ae:0xff7348,.43,detail?4:2,.72,.19)
    }
    if(i%4===0){
      const end=p.clone().add(polar(a,size*.61,size*1.26))
      f.stem(p,end.clone().add(V(0,.56,0)),end,.029,.018,jade,4,4,.45)
      flower(end,.25,.45,i%3!==0)
    }
  }
  if(main)for(const [x,z,size] of [[2.8,2.5,.83],[-5,3.7,.68],[-2,-3,.54],[.67,-2.1,.38]]){
    const p=V(x,.113,z)
    for(let j=0;j<11;j++)f.leaf(p,j*phyllotaxis,.62*size,.23*size,.17*size,.154*size,
      0x10696a,0x64be89,.046,3,.16)
    for(let i=0;i<18;i++){
      const t=i/18
      f.leaf(p,phyllotaxis*i,size*(.48-.35*t),size*(.6+.19*t),size*(.386-.29*t),size*.144,
        0xf95137,i%2?pearl:0xffc079,.059,4,.47,.84)
    }
    f.stem(p,p,p.clone().add(V(0,.7*size,0)),.1*size,.021*size,gold,2,7,0,1.25)
  }
  const mesh=new T.Mesh(f.make(),mat)
  mesh.name='Зонтичные деревья и воздушные корни'
  mesh.castShadow=mesh.receiveShadow=large
  root.add(mesh)
  // The last part of the index buffer is the ground cover, invisible to an
  // observer below the cliff. Avoid drawing it again into the valley ponds.
  return eye=>{
    if(!eye)return
    const distant=eye.distanceTo(root.position)>86&&eye.y<root.position.y-10
    mesh.geometry.setDrawRange(0,distant?canopy:Infinity)
  }
}
