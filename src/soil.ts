import {canvas} from './kit'

// World-space occlusion for small supports, even outside the moving shadow box.
// Z grows down the painted map. A texel covers 1/6 metre.
const map=canvas(3072,3072,c=>{
 c.fillStyle='#fff'
 c.fillRect(0,0,3072,3072)
},false)
map.flipY=false
const ctx=map.image.getContext('2d') as CanvasRenderingContext2D
ctx.translate(1536,1536)
ctx.scale(6,6)
export const occlusion={value:map}
export function contactAO(x:number,z:number,rx:number,rz=rx,strength=.66,angle=0){
 ctx.save()
 ctx.translate(x,z)
 ctx.rotate(-angle)
 ctx.scale(rx,rz)
 const shade=ctx.createRadialGradient(0,0,0,0,0,1)
 shade.addColorStop(0,'rgba(0,0,0,'+strength+')')
 shade.addColorStop(.42,'rgba(0,0,0,'+strength*.56+')')
 shade.addColorStop(1,'rgba(0,0,0,0)')
 ctx.fillStyle=shade
 ctx.fillRect(-1,-1,2,2)
 ctx.restore()
 map.needsUpdate=true
}
