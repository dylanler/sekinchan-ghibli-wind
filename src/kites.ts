import * as T from 'three'
import { scene,canvas,patch,group,mesh,cord,beam,air,tau,pi,wind,animated,sin,cos,Pt,range,bake,ball,rand,V,glowMap } from './kit'
import { fieldSite,ground } from './land'
import { traveler,wauGrip } from './traveler'
import { night } from './sky'

function paintWau(colors:string[]){
 const map=canvas(1024,768,c=>{
  c.translate(512,0)
  c.lineWidth=12;c.strokeStyle='#ffe695'
  for(const d of [-1,1]){
   c.save();c.scale(d,1)
   const path=new Path2D('M -4 24 Q 340 53 502 334 Q 347 302 244 363 Q 115 426 52 365 Q 26 424 82 470 Q 213 547 350 423 Q 313 652 -4 747Z')
   c.fillStyle=colors[0];c.fill(path);c.stroke(path)
   c.save();c.clip(path)
   for(const [x,y,r] of [[284,236,126],[0,72,131],[0,626,147],[208,543,73],[0,292,112],[124,181,70]]){
    c.save();c.translate(x,y)
    c.fillStyle=colors[2];c.strokeStyle='#fdbc40';c.lineWidth=6
    for(let j=0;j<10;j++){
     c.rotate(pi/5);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.6,r*.46,r,0);c.quadraticCurveTo(r*.51,-r*.42,0,0);c.fill();c.stroke()
    }
    c.fillStyle=colors[1];c.beginPath();c.arc(0,0,r*.49,0,tau);c.fill();c.stroke()
    c.fillStyle='#ffe49a';c.beginPath();c.arc(0,0,r*.19,0,tau);c.fill()
    c.restore()
   }
   c.restore();c.strokeStyle=colors[1];c.lineWidth=21;c.stroke(path);c.strokeStyle='#ffe27a';c.lineWidth=7;c.stroke(path)
   c.restore()
  }
  c.fillStyle='#ffda76';c.fillRect(-7,0,14,768)
 })
 return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.41,emissiveMap:map,emissive:'#9f927e'})
}
const wau=[paintWau(['#bc1718','#ff6322','#0c5055']),paintWau(['#0d7397','#15415e','#e74727']),paintWau(['#52347b','#d7183d','#f9ab23'])]
function sail(w:number,u:number,v:number):Pt{
 return [(u-.5)*w,(v-.5)*w*.75,w*(.087*cos((u-.5)*pi)-.07*(v-.5)**2)]
}
export function kite(parent:T.Object3D,w:number,n:number,fly=false){
 const g=group(parent)
 mesh(g,patch(20,12,(u,v)=>sail(w,u,v)),wau[n])
 cord(g,'#ffbf48',Array.from({length:13},(_,i)=>sail(w,.5,i/12)),w*.009,16)
 for(const sign of [-1,1]){
  const a=sign*w*.479
  const tail=mesh(g,patch(1,34,()=>[0,0,0]),sign===1?'#f9aa1c':'#ee2f16')
  tail.frustumCulled=false
  animated.push(t=>{
   const vs=tail.geometry.attributes.position
   for(let i=0;i<vs.count;i++){
    const u=Math.floor(i/2)/34,v=(i%2-.5),f=u*tau*1.17+air.value*3+n
    vs.setXYZ(i,a+w*(.035*v+.097*sin(f)*u-.38*u*wind.value),w*(.063-(fly?.57:.77)*u+.032*u*cos(f)),w*(.021+u*(fly?-.27:.11)+.056*sin(f+t*.26)*u))
   }
   vs.needsUpdate=true;tail.geometry.computeVertexNormals()
  })
 }
 return g
}
export const glider=group(traveler)
const span=4.52,wing=kite(glider,span,0,true)
wing.position.set(0,2.64,-.12);wing.rotation.x=-1.38
wing.updateMatrix()
const [gx,gy,gz]=wauGrip
const frame=group(glider)
cord(frame,'#9d4a1e',[[-gx,gy,gz],[-.32,gy,gz-.03],[0,gy,gz-.32],[.32,gy,gz-.03],[gx,gy,gz]],.032,24)
for(const s of [-1,1]){
 const end:Pt=[s*(gx+.125),gy,gz]
 beam(frame,'#40251c',[s*(gx-.11),gy,gz],end,.042)
 for(const dx of [-.11,.105,.15])ball(frame,'#ffbe41',s*(gx+dx),gy,gz,.019,.052,.052)
 for(const v of [6/12,9/12]){
  const point=V(...sail(span,.5+s*.2,v)).applyMatrix4(wing.matrix).toArray()
  beam(frame,'#61351c',end,point,.026)
  ball(frame,'#ffbe41',...point,.062,.062,.062)
 }
}
bake(frame)
export function makeKites(){
 for(const [x,y,z,w,n] of [[-9.1,27,-61,8.34,0],[-11,21,-77,4.9,1],[45,18,-36,7.15,2],[62,15,6,5.8,1],[52,16,-10,6.5,0],[-134,32,-99,13,2],[-103,37,-58,10,1],[-115,42,-92,11,0],[48,35,-89,6,0],[52,20,72,8,1]]){
  const g=kite(scene,w,n);g.position.set(x,y,z)
  g.rotation.x=-.49
  const p=group(scene)
  const halo=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:'#ffc557',opacity:.36,blending:T.AdditiveBlending,depthWrite:false}))
  halo.position.z=-.32
  halo.scale.setScalar(w*2.1);g.add(halo)
  // Keep the low end of the line on dry ground outside the corridor.
  const {x:u,z:v}=fieldSite(x-4,z+16,2.5),base=ground(u,v)
  const line=cord(p,'#cdad7a',[[x,y,z],[u,(y+base)*.5-2,v],[u,base,v]],.009)
  const anchor=V(u,base,v)
  const rest=V(x,y,z).sub(anchor),length=rest.length(),span=V()
  rest.normalize();line.position.sub(anchor);p.position.copy(anchor)
  animated.push(t=>{
   g.position.x=x+sin(t*.29+z)*2.4;g.position.y=y+cos(t*.45+z)*1.43
   span.copy(g.position).sub(anchor)
   p.scale.setScalar(span.length()/length)
   p.quaternion.setFromUnitVectors(rest,span.normalize())
   g.rotation.z=-.41+sin(air.value*.9+z)*.27
   g.rotation.y=.28*cos(t*.52+z)+Math.atan2(-x,-z)
  })
 }
}
export function birds(){
 const flock=group(scene)
 const wings:{w:T.Group,sign:number,i:number}[]=[]
 for(let i=0;i<13;i++){
  const bird=group(flock,(i-6)*2.18,range(-.4,1.4)+Math.abs(i-6)*.36,Math.abs(i-6)*1.58+range(-.71,.46),-pi*.44)
  ball(bird,'#304c50',0,0,0,.062,.09,.29,6)
  for(const sign of [-1,1]){
   const w=group(bird)
   mesh(w,patch(2,3,(u,v)=>[sign*v*.77,sin(v*pi)*.146,(u-.5)*.25*(1-v)+v*v*.31]),'#29414a',0,0,0,false)
   wings.push({w,sign,i})
  }
 }
 animated.push(t=>{
  const phase=t*.034
  flock.position.set(32+62*sin(phase),18+sin(t*.32),-60*cos(phase))
  flock.rotation.y=-phase
  for(const {w,sign,i} of wings)w.rotation.z=sign*(.22+.51*sin(4*t+i))
 })
 const moteGeo=new T.BufferGeometry()
 const points:number[]=[]
 for(let i=0;i<740;i++)points.push(range(-32,32),range(.12,11),range(-32,32))
 moteGeo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const dust=new T.Points(moteGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{uWind:air,uNight:night,glow:{value:glowMap}},
  vertexShader:`uniform float uWind,uNight;varying float opacity;
   void main(){
    vec3 p=position;p.x-=uWind*1.07;p.y+=.4*sin(position.x+uWind*1.7);
    p.xz=mod(p.xz-cameraPosition.xz+32.,64.)-32.+cameraPosition.xz;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    opacity=(.51+.42*sin(uWind*2.1+p.x))*smoothstep(-33.,-6.,mv.z)*(.64+.8*uNight);
    gl_PointSize=clamp((44.+130.*uNight)/-mv.z,1.,17.);
   }`,
  fragmentShader:`uniform sampler2D glow; varying float opacity;
   void main(){gl_FragColor=vec4(1.,.89,.28,texture2D(glow,gl_PointCoord).a*opacity);}`
 }))
 dust.frustumCulled=false;scene.add(dust)
}
