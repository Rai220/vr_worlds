import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {composition} from '../src/voyage.js'
import {createIslands} from '../src/islands.js'
import {createTerrain} from '../src/terrain.js'

for(const low of [true,false]){
  test('Sky garden, terrace and arch clearance · '+(low?'low':'high'),t=>{
    const scene=new T.Scene()
    const update=createIslands(scene,{},low)
    scene.fog=new T.FogExp2(0x447788,.00345)
    const state={islandY:55,sun:new T.Vector3(1,0,0),planet:new T.Vector3(0,1,0),
      starTint:new T.Color(),direct:1,day:1,surge:1,wind:2,fogColor:new T.Color(),sunlight:1}
    const v=new T.Vector3(),ray=new T.Raycaster()
    let prev=null,nearest=Infinity
    for(let k=15*30;k<43*30;k++){
      const time=k/30,p=composition(time)
      update({...state,time},1/30)
      scene.updateMatrixWorld()
      p.pos.y+=state.islandY
      if(p.u===0)prev=null
      if(prev){
        ray.set(prev,v.subVectors(p.pos,prev).normalize())
        ray.far=p.pos.distanceTo(prev)
        assert.ok(ray.far<.62,'Camera jump '+time)
      }
      for(const group of scene.children){
        if(group.position.distanceTo(p.pos)>52)continue
        for(const mesh of group.children){
          if(!mesh.isMesh||mesh.isReflector||mesh.isInstancedMesh)continue
          if(prev)assert.equal(ray.intersectObject(mesh,false).length,0,'Clipping at '+time)
          const a=mesh.geometry.attributes.position
          const d=v.subVectors(p.pos,group.position)
          for(let i=0;i<a.count;i++){
            nearest=Math.min(nearest,(a.getX(i)-d.x)**2+(a.getY(i)-d.y)**2+(a.getZ(i)-d.z)**2)
          }
        }
      }
      prev=p.pos
    }
    assert.ok(nearest>1)
    t.diagnostic('Nearest static vertex '+Math.sqrt(nearest).toFixed(2)+' m')
    ray.far=6
    for(let i=0;i<90;i++){
      const r=i%2===0?4.51:Math.sqrt(i/90)*4.5
      ray.set(v.set(-50+r*Math.cos(i*2.4),58,-117+r*Math.sin(i*2.4)),new T.Vector3(0,-1,0))
      const hit=ray.intersectObject(scene.children[0].children[0])[0]
      assert.ok(hit&&Math.abs(hit.point.y-55)<.02)
    }
  })
  test('Camera stays above lake terrain and world coordinates are finite · '+(low?'low':'high'),()=>{
    const terrain=createTerrain(new T.Scene(),4172,low)
    for(let k=0;k<83*30;k++){
      const p=composition(k/30,low?390/844:16/9)
      assert.ok(p.surge>=0&&p.surge<=1)
      if(p.space){
        assert.ok(Object.values(p.orbit).every(Number.isFinite))
        assert.ok(p.orbit.range>120)
      }else{
        assert.ok(Number.isFinite(p.pos.distanceTo(p.center)))
        if(p.segment===0||p.segment===4)assert.ok(p.pos.y-terrain.height(p.pos.x,p.pos.z)>.17)
      }
    }
    terrain.dispose()
  })
}
