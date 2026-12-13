import {Vector3,type WebGLProgramParametersWithUniforms} from 'three'

// Wider than the collision shapes used by the rider. A camera can catch
// eaves and fronds even when the wheels clear the posts or trunk.
export type Obstacle={x:number,z:number,r:number,h:number,base?:number}
export const obstacles:Obstacle[]=[]
export const focus=new Vector3()
// Stores smoothed rider horizontal velocity (x, z) and speed (y) for flowing paddy wake.
export const wake=new Vector3()

// Sweep the arm in horizontal metres and test the full interval through
// each padded cylinder. A pitched view can enter a canopy from below.
export function clip(player:Vector3,bounds:Obstacle[],dx:number,dz:number,reach:number,eye:number){
 for(const o of bounds){
  if(o.h<player.y+.4||o.base!==undefined&&o.base>eye+.34)continue
  const x=o.x-player.x,z=o.z-player.z,r=o.r+.78
  const along=x*dx+z*dz
  if(along+r<=0||along-r>=reach)continue
  const side=x*dz-z*dx
  if(Math.abs(side)>=r)continue
  const half=Math.sqrt(r*r-side*side)
  const enter=along-half
  // When already within a broad crown or roof envelope allow the arm to
  // exit it. Physical trunks and walls have their own tighter colliders.
  if(enter<0&&(bounds===obstacles||along<=0))continue
  reach=Math.min(reach,Math.max(0,enter))
 }
 return reach
}

// Off the road the player can walk, ride or land *inside* a plant. In that
// case no shorter camera arm can help. Clear just the foliage along the
// sightline, after wind, billboarding and instancing have been applied.
export function clearFoliage(shader:WebGLProgramParametersWithUniforms){
 shader.uniforms.rider={value:focus}
 shader.fragmentShader='uniform vec3 rider;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
  #include <clipping_planes_fragment>
  vec3 sight=-(viewMatrix*vec4(rider,1.)).xyz;
  float along=clamp(dot(vViewPosition,sight)/max(.01,dot(sight,sight)),0.,1.);
  float gap=length(vViewPosition-along*sight);
  float radius=mix(1.12,.36,along);
  if(gap<radius)discard;
 `)
}
