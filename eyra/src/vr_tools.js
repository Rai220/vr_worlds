import * as T from 'three'

// Exclude indicators from the reflection pass and the desktop camera.
export function vrTools(scene,walker){
  const geometry=new T.BufferGeometry()
  const points=new T.BufferAttribute(new Float32Array(81*3),3)
  geometry.setAttribute('position',points)
  const ray=new T.Line(geometry,new T.LineBasicMaterial())
  ray.frustumCulled=false
  const ring=new T.Mesh(new T.RingGeometry(.19,.25,40),new T.MeshBasicMaterial({side:T.DoubleSide}))
  ring.rotation.x=-Math.PI/2
  const screen=document.createElement('canvas')
  screen.width=1024;screen.height=104
  const ctx=screen.getContext('2d')
  const texture=new T.CanvasTexture(screen)
  texture.colorSpace=T.SRGBColorSpace
  const banner=new T.Mesh(new T.PlaneGeometry(1.52,.154),
    new T.MeshBasicMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false}))
  banner.renderOrder=10000
  for(const obj of [ray,ring,banner]){
    obj.layers.set(3)
    obj.visible=false
    scene.add(obj)
  }
  const p=new T.Vector3(),dir=new T.Vector3(),matrix=new T.Matrix4()
  function aim(pose,origin){
    ray.visible=ring.visible=false
    if(!pose||walker.ride)return false
    matrix.fromArray(pose.transform.matrix).premultiply(origin)
    p.setFromMatrixPosition(matrix)
    dir.set(0,0,-1).transformDirection(matrix).multiplyScalar(.19)
    ray.visible=true
    let valid=false
    for(let i=0;i<=80;i++){
      const floor=walker.under(p.x,p.z,p.y)
      points.setXYZ(i,p.x,p.y,p.z)
      geometry.setDrawRange(0,i+1)
      if(p.y<=floor){
        valid=walker.canLand(p.x,floor,p.z)
        ring.visible=true
        ring.position.set(p.x,floor+.045,p.z)
        break
      }
      p.add(dir)
      dir.y-=.0026
    }
    points.needsUpdate=true
    ray.material.color.set(valid?0x60ffdf:0xff7351)
    ring.material.color.copy(ray.material.color)
    return valid
  }
  function land(){
    const {x,y,z}=ring.position
    walker.landAt(x,y-.045,z)
    ray.visible=ring.visible=false
  }
  let until=0
  function notice(text){
    ctx.clearRect(0,0,1024,104)
    ctx.fillStyle='#081923e0'
    ctx.beginPath();ctx.roundRect(4,4,1016,96,48);ctx.fill()
    ctx.fillStyle='#fff2d6'
    ctx.font='600 36px system-ui'
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText(text,512,52,952)
    texture.needsUpdate=true
    until=performance.now()+3200
  }
  function update(camera){
    banner.visible=performance.now()<until
    banner.quaternion.copy(camera.quaternion)
    banner.position.set(0,-.52,-1.9).applyQuaternion(camera.quaternion).add(camera.position)
  }
  function hide(){
    until=0
    ray.visible=ring.visible=banner.visible=false
  }
  return {aim,land,notice,update,hide,placeBanner(world){world.add(banner)}}
}
