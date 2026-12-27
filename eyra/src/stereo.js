import * as T from 'three'
import {createOptics} from './optics.js'

// The platform owns the output framebuffer. Only a non-native scale needs
// an intermediate image, reused across the two eye passes.
export function createStereo(renderer,scene,sim,layer){
  const {water}=sim
  const optics=createOptics(renderer,sim.low,true)
  const gl=renderer.getContext()
  const limit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),...gl.getParameter(gl.MAX_VIEWPORT_DIMS))
  const output=new T.WebGLRenderTarget(layer.framebufferWidth,layer.framebufferHeight)
  output.texture.colorSpace=renderer.outputColorSpace
  output.isXRRenderTarget=true
  output.scissorTest=true
  const image=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace})
  const copy=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),
    new T.MeshBasicMaterial({map:image.texture,depthTest:false,depthWrite:false}))
  copy.add(quad)
  const eyes=[]
  function prepare(views,origin,scale){
    eyes.length=views.length
    views.forEach((view,i)=>{
      const eye=eyes[i]??=new T.PerspectiveCamera()
      eye.layers.enable(3)
      eye.matrix.fromArray(view.transform.matrix).premultiply(origin)
      eye.matrix.decompose(eye.position,eye.quaternion,eye.scale)
      eye.updateMatrixWorld()
      eye.projectionMatrix.fromArray(view.projectionMatrix)
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      const v=layer.getViewport(view)
      eye.viewport??=new T.Vector4()
      eye.viewport.set(v.x,v.y,v.width,v.height)
      const k=Math.min(scale/100,limit/v.width,limit/v.height)
      eye.width=Math.round(v.width*k)
      eye.height=Math.round(v.height*k)
    })
  }
  function draw(world=scene,state=sim.state){
    renderer.setRenderTargetFramebuffer(output,layer.framebuffer)
    try{
      for(const eye of eyes){
        if(world===scene)water.reflect(eye,true)
        const v=eye.viewport
        output.viewport.copy(v)
        output.scissor.copy(v)
        if(optics){
          optics.draw(world,eye,state,output)
          renderer.shadowMap.autoUpdate=false
          continue
        }
        const resize=eye.width!==v.z||eye.height!==v.w
        if(resize)image.setSize(eye.width,eye.height)
        renderer.setRenderTarget(resize?image:output)
        renderer.render(world,eye)
        renderer.shadowMap.autoUpdate=false
        if(resize){
          renderer.setRenderTarget(output)
          renderer.render(copy,flat)
        }
      }
    }finally{
      renderer.setRenderTarget(null)
      renderer.shadowMap.autoUpdate=true
    }
  }
  function dispose(){
    renderer.setRenderTarget(null)
    optics?.dispose()
    image.dispose()
    quad.geometry.dispose()
    quad.material.dispose()
    renderer.properties.remove(output)
  }
  return {prepare,draw,eyes,dispose}
}
