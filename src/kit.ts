import type {Obstacle} from './visibility'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const pi=Math.PI, tau=pi*2, {sin,cos,abs,sqrt,min,max,pow}=Math
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const C=(hex:string)=>new T.Color(hex)
export type Pt=[number,number,number]
export const clamp=(v:number,a=0,b=1)=>min(b,max(a,v))
export const mix=(a:number,b:number,v:number)=>a+(b-a)*v
export function smooth(a:number,b:number,v:number){const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
export function generator(seed=13) {
 return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
}
export const rand=generator()
export const range=(a:number,b:number)=>mix(a,b,rand())
export const pick=<T>(v:T[])=>v[Math.floor(rand()*v.length)]
export const scene=new T.Scene()
export const time={value:0}, wind={value:0.52}, air={value:0}
export const animated:((t:number,dt:number)=>void)[]=[]
export const solids:Obstacle[]=[]
export function group(parent:T.Object3D,x=0,y=0,z=0,ry=0){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;parent.add(g);return g
}
export function canvas(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void,srgb=true){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d',{willReadFrequently:true})!);const map=new T.CanvasTexture(c)
 if(srgb)map.colorSpace=T.SRGBColorSpace
 map.anisotropy=1;return map
}
const materials=new Map<string,T.Material>()
export type Paint=string|T.Material
export function mat(color:Paint){
 if(typeof color!=='string')return color
 if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
 return materials.get(color)!
}
export function mesh(parent:T.Object3D,geo:T.BufferGeometry,m:Paint,x=0,y=0,z=0,cast=true){
 const obj=new T.Mesh(geo,mat(m));obj.position.set(x,y,z);obj.castShadow=cast;obj.receiveShadow=true;parent.add(obj);return obj
}
const cube=new T.BoxGeometry(), balls=new Map<number,T.SphereGeometry>()
export function box(p:T.Object3D,m:Paint,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0,ry=0){
 const o=mesh(p,cube,m,x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);return o
}
export function ball(p:T.Object3D,m:Paint,x:number,y:number,z:number,w:number,h=w,d=w,n=12){
 if(!balls.has(n))balls.set(n,new T.SphereGeometry(1,n,Math.ceil(n*.67)))
 const o=mesh(p,balls.get(n)!,m,x,y,z);o.scale.set(w,h,d);return o
}
export function tube(p:T.Object3D,m:Paint,x:number,y:number,z:number,rTop:number,rBottom:number,h:number,n=10){
 return mesh(p,new T.CylinderGeometry(rTop,rBottom,h,n),m,x,y,z)
}
export function beam(p:T.Object3D,m:Paint,a:Pt,b:Pt,r:number,r2=r,n=8){
 const v=V(...b).sub(V(...a)),mid=V(...a).addScaledVector(v,.5)
 const o=tube(p,m,mid.x,mid.y,mid.z,r2,r,v.length(),n)
 o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
}
export function cord(p:T.Object3D,m:Paint,points:Pt[],r:number,n=10,sides=5){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>V(...v))),n,r,sides),m)
}
export function ring(p:T.Object3D,m:Paint,x:number,y:number,z:number,r:number,w:number,rx=0,ry=0,n=32){
 const o=mesh(p,new T.TorusGeometry(r,w,6,n),m,x,y,z);o.rotation.set(rx,ry,0);return o
}
// Sample a curved rectangular patch. UVs run from bottom left to top right.
export function patch(cols:number,rows:number,point:(u:number,v:number)=>Pt){
 const vs:number[]=[],uv:number[]=[],index:number[]=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows;vs.push(...point(u,v));uv.push(u,v)
  if(i&&j){const n=j*(cols+1)+i;index.push(n-cols-2,n-cols-1,n,n,n-1,n-cols-2)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g
}
// Surface parameters travel with the vertices, so a single draw can include
// timber, brass hardware, woven straw and leather.
export const grain=new T.TextureLoader().load('/grain.webp')
grain.anisotropy=4
grain.wrapS=grain.wrapT=T.RepeatWrapping
const finishes=new Map<string,[number,number]>()
export function finish(color:string,roughness:number,metalness=0){
 finishes.set(color,[roughness,metalness])
 return color
}
export const rimSun={value:V()},rimColor={value:new T.Color()}
function painted(character:boolean){
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
 material.customProgramCacheKey=()=>character?'traveler':'village'
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{grain:{value:grain},rimSun,rimColor})
  const varying='varying vec2 coating; varying vec3 local;\n'
  s.vertexShader='attribute vec2 surface; '+varying+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   coating=surface;
   local=position;
  `)
  s.fragmentShader='uniform sampler2D grain; uniform vec3 rimSun,rimColor; '+varying+s.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uvGrain=vec2(local.x+local.z*.81,local.y+local.z*.28-local.x*.16);
    vec2 textureGrain=texture2D(grain,uvGrain*${character?'2.1':'vec2(.34,.76)'}).rg-.5;
    diffuseColor.rgb*=1.+textureGrain.r*.23+textureGrain.g*.14;
   `)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(coating.x+.19*textureGrain.g,.16,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=coating.y;')
   .replace('#include <opaque_fragment>',`
    ${character?`
    float grazing=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
    float light=smoothstep(-.3,.74,dot(normal,mat3(viewMatrix)*rimSun));
    outgoingLight+=rimColor*grazing*(.054+light*.59);
    `:''}
    #include <opaque_fragment>
   `)
 }
 return material
}
const mergedMat=painted(false),outfit=painted(true)
// Collapse rigid model parts to a single draw, preserving their painted colours.
export function bake(g:T.Group,character=false){
 const all:T.Mesh[]=[];g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert()
 g.traverse(o=>{if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh)&&o.material instanceof T.MeshLambertMaterial&&!o.material.map&&!o.material.vertexColors)all.push(o)})
 if(!all.length)return g
 const parts=all.map(o=>{
  const geo=o.geometry.index?o.geometry.clone():o.geometry.clone().setIndex(Array.from({length:o.geometry.attributes.position.count},(_,i)=>i))
  geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  const color=new Float32Array(geo.attributes.position.count*3)
  const surface=new Float32Array(geo.attributes.position.count*2)
  const paint=(o.material as T.MeshLambertMaterial).color
  const coat=finishes.get('#'+paint.getHexString())??[.84,0]
  for(let i=0;i<geo.attributes.position.count;i++){
   paint.toArray(color,i*3)
   surface.set(coat,i*2)
  }
  geo.setAttribute('surface',new T.BufferAttribute(surface,2))
  geo.setAttribute('color',new T.BufferAttribute(color,3));geo.deleteAttribute('uv')
  o.removeFromParent();return geo
 })
 mesh(g,mergeGeometries(parts),character?outfit:mergedMat)
 return g
}
export const glowMap=canvas(128,128,c=>{
 const grad=c.createRadialGradient(64,64,0,64,64,64)
 for(const [pos,opacity] of [[0,1],[.1,.88],[.25,.43],[.55,.15],[1,0]])grad.addColorStop(pos,'rgba(255,255,255,'+opacity+')')
 c.fillStyle=grad;c.fillRect(0,0,128,128)
})
export function glow(p:T.Object3D,x:number,y:number,z:number,color:string,size:number,opacity=.9){
 const s=new T.Sprite(new T.SpriteMaterial({map:glowMap,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 s.position.set(x,y,z);s.scale.setScalar(size);p.add(s);return s
}
