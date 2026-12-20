import * as T from 'three'
import {scene,patch,sin,cos,abs,max,min,pow,C,clamp,mix,smooth,mesh,tau,rand,range,group,grain,generator} from './kit'
import {flood} from './water'
import {yard} from './farms'
import {occlusion} from './soil'
import {road,shore,track,cross,pier,jettyZ,clearOfRoad} from './roads'
export {road,west,shore,bridges,cross,track,pier,jettyZ} from './roads'
export const river=(z:number)=>road(z)+13.6+.6*sin(z*.17)
export const channel=(x:number,z:number)=>abs(x-river(z))-3.05-.45*cos(z*.11)
export const pond=(x:number,z:number)=>max(Math.hypot((x+6.7)*1.1,z+14.6)-14.15+.42*sin(x*.56+z*.42),x-road(z)+2.92)
export const bank=(x:number,z:number)=>min(pond(x,z),channel(x,z),shore(z)-x,abs(x+118+sin(z*.05)*12)-4,abs(x-85-sin(z*.09)*4)-2.7)
// Each plot is a level bed edged by a raised earthen batas. The same
// plot coordinates drive the water table, planting rows and the map.
export function crop(x:number,z:number){
 const i=Math.floor((x+13)/19),j=Math.floor((z+8)/17)
 const n=Math.imul(i,73)+Math.imul(j,137)+Math.imul(i*j,109)
 if(abs(i)<=2&&abs(j)<4)return .68+.29*cos(i*2+j*4)

 return ((n%199+199)%199)/199
}
export function bund(x:number,z:number){
 const u=x+13,v=z+8
 return min(abs(u-19*Math.round(u/19)),abs(v-17*Math.round(v/17)))
}
export function ground(x:number,z:number){
 const s=bank(x,z),t=track(x,z)
 const hill=5.8*Math.exp(-((x+40)**2+(z+47)**2)*.0016)+3.3*Math.exp(-((x-28)**2+(z+48)**2)*.002)+2.6*Math.exp(-((x+2)**2+(z+62)**2)*.0017)+20*Math.exp(-((x+85)**2+(z+87)**2)*.00077)+10*Math.exp(-((x-59)**2+(z-113)**2)*.001)
 const uplands=hill*smooth(2,15,s)
 const wobble=.014*sin(z*.67+x*.25)+.014*cos(x*.75+z*.12)
 const h=.59+wobble+.021*sin(x*.24+z*.23)+.35*smooth(9,27,-z)
 const bed=crop(x,z)<.34?-.124:.22
 const ridge=1-smooth(.17,.91,bund(x,z)+wobble)
 const plot=mix(bed,.39+wobble,ridge)
 const cultivated=smooth(-.1,1.16,yard(x,z))*smooth(.3,1.43,t)*smooth(1.38,2.68,s)*smooth(6,13,shore(z)-x)*(1-smooth(.08,1.,uplands))
 const surface=mix(h,plot,cultivated)+uplands
 // A shallow shelf, irregular mud lip and a rounded shoulder. Leave a
 // raised strip between the canal and the paddies, including at bends.
 const edge=s+.105*sin(2.1*z+x)+.057*cos(3.48*x-2.7*z)+.046*cos(4.7*z)
 const slope=.36*edge+.069*sin(edge*3)+wobble
 return mix(max(-1.18,slope),surface,smooth(.19,1.14,edge))
}
export const island={x:27,z:-128,y:36,r:22}
export const islands=[
 [island.x,island.y,island.z,island.r],
 [-5,island.y-7,-137,3.3],
 [77,island.y-4,-130,6.4],
 [-126,36,83,13]
]
export function floor(x:number,z:number,alt=0){
 for(const [cx,h,cz,r] of islands){
  if(alt>h-1.7&&Math.hypot(x-cx,z-cz)<r*1.04)return h+.03
 }
 if(x>pier-7&&x<pier+26&&(abs(z-jettyZ)<1.86||(x>pier+15&&abs(z-jettyZ)<6)))return .79
 if(cross(z)<1.76&&bank(x,z)<1.7&&x<shore(z)-5)return max(.71,ground(x,z))
 return max(.02,ground(x,z))
}
export const fieldTone=(x:number,z:number)=>crop(x,z)+.071*cos(x*.25-z*.12)+.06*sin(z*.3+x*.13)
const ochre=C('#daa33c'),leaf=C('#82ad3b'),dirt=C('#c89262'),green=C('#537929'),dark=C('#815735'),sand=C('#ffdc96')
const groundMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.94})
groundMat.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{grain:{value:grain},occlusion})
 const varying='varying vec4 vPath; varying vec3 place;\n'
 shader.vertexShader='attribute vec4 path; '+varying+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  vPath=path;place=position;
 `)
 shader.fragmentShader=`uniform sampler2D grain,occlusion;
  vec3 hashCell(vec2 cell){
   vec3 p=fract(cell.xyx*vec3(.1031,.103,.0973));
   p+=dot(p,p.yzx+33.33);
   return fract((p.xxy+p.yzz)*p.zyx);
  }
 `+varying+shader.fragmentShader
 .replace('#include <color_fragment>',`
  #include <color_fragment>
  vec2 at=place.xz;
  vec3 a=texture2D(grain,at*.135).rgb-.5;
  vec3 b=texture2D(grain,at*.043).rgb-.5;
  vec3 grit=texture2D(grain,at*.353).rgb-.5;
  float wheel=abs(vPath.y-.91+a.b*.23+b.x*.31);
  float rut=1.-smoothstep(.04,.39,wheel);
  float relief=.76*a.x+.41*b.z+.36*b.y+.34*a.y+.55*grit.r+.23*grit.g;
  float cloudShade=smoothstep(-.36,.39,texture2D(grain,at*.0086).b-.5);
  diffuseColor.rgb*=mix(.74,1.16,cloudShade);
  // Painted stubble and fine gravel keep the open margins textured without
  // introducing upright geometry on the lane or its shoulders.
  float verge=smoothstep(-.08,.6,vPath.x)*(1.-smoothstep(2.1,5.7,vPath.x));
  float tuft=texture2D(grain,at*vec2(.84,.47)+b.xy*.12).g;
  diffuseColor.rgb*=1.+verge*(.51*(tuft-.5)+.3*a.y);
  vec2 gravel=at*vec2(5.1,6.7);
  vec3 stone=hashCell(floor(gravel));
  vec2 delta=fract(gravel)-.21-stone.xy*.58;
  float gritSize=length(delta)-(.045+stone.z*.135);
  float speck=1.-smoothstep(-.035,.065,gritSize);
  float nearPath=(1.-smoothstep(-.1,.38,vPath.x))*(1.-smoothstep(7.,21.,length(place-cameraPosition)));
  diffuseColor.rgb*=1.+nearPath*speck*(stone.x*1.63-.54+delta.y*1.3);
  float furrow=sin(at.x*13.9626+.51*a.g);
  diffuseColor.rgb*=1.+.084*furrow*vPath.w;
  diffuseColor.rgb*=1.+(.28*rut-.15*(1.-smoothstep(.0,.72,vPath.y)))*(1.-smoothstep(-.51,0.,vPath.x));
  float height=place.y+.091*a.z+.05*b.g;
  float wet=1.-smoothstep(.009,.25,height);
  vec3 mud=mix(vec3(.098,.052,.029),vec3(.364,.204,.087),smoothstep(-.02,.32,height));
  diffuseColor.rgb=mix(diffuseColor.rgb,mud,1.-smoothstep(.13,.36,height+.16*step(1.4,vPath.z)));
  diffuseColor.rgb*=(1.+relief)*texture2D(occlusion,at/512.+.5).r;
 `)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.94,.32,wet)+a.g*.1;')
 .replace('#include <normal_fragment_maps>',`
  #include <normal_fragment_maps>
  normal=normalize(normal+mat3(viewMatrix)*vec3(a.z,0.,a.y)*(.42+.3*wet));
 `)
}
// Include both shoulders of every bund even on the coarse outer grid.
function axis(start:number,size:number,count:number,detail:boolean){
 const values:number[]=[]
 for(let i=0;i<count;i++){
  const a=start+i*size,n=detail?Math.ceil((size-2)/.425):Math.ceil((size-2)/.92)
  values.push(a,a+.32,a+.66)
  for(let k=0;k<=n;k++)values.push(a+1+(size-2)*k/n)
  values.push(a+size-.66,a+size-.32)
 }
 values.push(start+size*count)
 return values
}
// Share position, normal and paint buffers across terrain detail levels.
// Keep every boundary vertex, so changing the interior cannot open a seam.
const tiles:{cx:number,cz:number,fine:T.Group,coarse:T.Group}[]=[]
export function updateTerrain(camera:T.Vector3){
 for(const tile of tiles){
  const d=(camera.x-tile.cx)**2+(camera.z-tile.cz)**2
  tile.fine.visible=d<(tile.fine.visible?84:77)**2
  tile.coarse.visible=!tile.fine.visible
 }
}
function simplify(land:T.BufferGeometry,cols:number,rows:number){
 const geo=new T.BufferGeometry()
 for(const [k,v] of Object.entries(land.attributes))geo.setAttribute(k,v)
 const idx:number[]=[]
 function axis(n:number){
  const step=Math.ceil(n/21)
  const map=Array.from({length:n},(_,i)=>clamp(Math.round(i/step)*step,1,n-2))
  map[0]=0;map[n-1]=n-1
  return map
 }
 const xs=axis(cols),zs=axis(rows)
 function sample(i:number,j:number){
  if(!i||i===cols-1||!j||j===rows-1)return i+j*cols
  return xs[i]+zs[j]*cols
 }
 function triangle(a:number,b:number,c:number){
  if(a!==b&&b!==c&&c!==a)idx.push(a,b,c)
 }
 for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
  const a=sample(i,j),b=sample(i+1,j),c=sample(i+1,j+1),d=sample(i,j+1)
  triangle(a,b,c);triangle(a,c,d)
 }
 geo.setIndex(idx)
 return geo
}
const noise=generator(127)
function tile(xs:number[],zs:number[]){
 const colors:number[]=[],paths:number[]=[]
 const land=patch(xs.length-1,zs.length-1,(u,v)=>{
  const x=xs[Math.round(u*(xs.length-1))],z=zs[Math.round((1-v)*(zs.length-1))]
  const y=ground(x,z),s=bank(x,z),t=track(x,z)
  const col=leaf.clone().lerp(ochre,smooth(.42,.94,fieldTone(x,z)))
  const field=smooth(-.1,1.16,yard(x,z))*smooth(.18,1.46,t)*smooth(1.26,2.18,s)
  col.lerp(green,1-field).lerp(dirt,(1-smooth(.12,.42,bund(x,z)))*field*.86)
  col.lerp(leaf,y>1.3?smooth(.3,2,t)*.91:0)
  col.lerp(dark,1-smooth(.3,1.21,s)).lerp(sand,1-smooth(2,7,shore(z)-x))
  const path=(1-smooth(-.52,.21,t+.18*sin(z*3+x*5)))*smooth(.4,1.32,s)
  col.lerp(dirt,path).multiplyScalar(.97+.07*sin(x*1.9+z*.51)+.05*cos(z*1.54-x)+.06*noise())
  colors.push(...col.toArray());paths.push(t,abs(x-road(z)),s,field)
  return [x,y,z]
 })
 land.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 land.setAttribute('path',new T.Float32BufferAttribute(paths,4))
 const fine=group(scene)
 const fineMesh=mesh(fine,land,groundMat,0,0,0,false)
 fineMesh.updateMatrix();fineMesh.matrixAutoUpdate=false
 flood(land,fine)
 fine.updateMatrix();fine.matrixAutoUpdate=false
 if(xs.length<3)return
 const coarse=group(scene),low=simplify(land,xs.length,zs.length)
 const coarseMesh=mesh(coarse,low,groundMat,0,0,0,false)
 coarseMesh.updateMatrix();coarseMesh.matrixAutoUpdate=false
 flood(low,coarse)
 coarse.updateMatrix();coarse.matrixAutoUpdate=false
 tiles.push({cx:(xs[0]+xs.at(-1)!)/2,cz:(zs[0]+zs.at(-1)!)/2,fine,coarse})
}
export function makeLand(){
 for(let i=-15;i<12;i+=3)for(let j=-15;j<18;j+=3){
  const xs=axis(i*19-13,19,3,i>=-3&&i<=0)
  const zs=axis(j*17-8,17,3,j>=-3&&j<=0)
  tile(xs,zs)
 }
 tile([215,850],[-850,-263,298,850])
 mountains()
}
function mountains(){
 const a=C('#3e796e'),b=C('#345e6b'),c=C('#739454')
 for(let row=0;row<3;row++){
  const colors:number[]=[]
  const geo=patch(980,10,(u,v)=>{
   const t=tau*u,r=307+row*54+12*sin(21*t+row)+9*sin(11*t+row)+rand()*2-24*(1-v)**2
   const hills=.53+.19*sin(9*t+row*2)+.14*sin(24*t+row)+.087*cos(52*t-row)+.059*sin(101*t)+.02*sin(208*t)+.02*cos(393*t)+.011*sin(516*t)
   const skip=1-.62*smooth(.5,.87,sin(t))
   const h=pow(max(.07,hills),1.48)*(47+row*23)*skip+1.2
   const x=sin(t)*r,z=-cos(t)*r
   const col=b.clone().lerp(a,.42+.38*cos(41*t+v*2)+rand()*.2).lerp(c,rand()*.53*(1-v))
   col.multiplyScalar(.68+rand()*.45);colors.push(...col.toArray())
   return [x,h*v-2+range(-.94,.94),z]
  })
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const haze=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  haze.onBeforeCompile=s=>{
   s.uniforms.grain={value:grain}
   s.vertexShader='varying vec3 ridges;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ridges=position;')
   s.fragmentShader='uniform sampler2D grain; varying vec3 ridges;\n'+s.fragmentShader.replace('#include <fog_fragment>',`
    vec3 tone=texture2D(grain,vec2(ridges.x+ridges.z*.5,ridges.y*.54)*.015).rgb-.5;
    float veil=clamp(.26+${row.toFixed(1)}*.108+vFogDepth*.00018+(1.-smoothstep(0.,39.,ridges.y))*.27+.084*tone.x,.31,.91);
    gl_FragColor.rgb+=vec3(.24,.29,.31)*smoothstep(-.08,.229,tone.y*.37+tone.z)*veil;
    gl_FragColor.rgb=mix(gl_FragColor.rgb*vec3(.44,.72,.88),fogColor*vec3(.73,.92,1.12),veil);
   `)
  }
  haze.customProgramCacheKey=()=> 'mountains'+row
  mesh(scene,geo,haze,0,0,0,false)
 }
}

// Find dry ground for small authored props without dropping a collectible
// or a kite when a road or field boundary changes.
export function fieldSite(x:number,z:number,r:number){
 if(clearOfRoad(x,z,r))return {x,z}
 for(let d=1;d<=32;d++){
  for(let i=0;i<24;i++){
   const u=x+d*cos(i*tau/24),v=z+d*sin(i*tau/24)
   if(clearOfRoad(u,v,r)&&bank(u,v)>1&&yard(u,v)>1&&ground(u,v)>.1)return {x:u,z:v}
  }
 }
 throw new Error(`No clear field near ${x}, ${z}`)
}
