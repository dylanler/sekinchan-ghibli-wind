import {clearOfRoad} from './roads'
import {obstacles} from './visibility'
import * as T from 'three'
import { Pt,scene,group,beam,box,tube,mesh,ball,patch,pi,tau,cos,sin,abs,animated,air,pick,range,finish,bake,cord,glowMap } from './kit'
import { island } from './land'
import { night } from './sky'
import { crown } from './trees'

const gold=finish('#ffc563',.37,.39),wood='#632c21',wall='#f3cc8d',shade='#2a2929'
const tiles=['#153f48','#105463','#7b2d23','#244856']
// Swept timber ridges with gilded finials, based on the long curved roof
// lines of a rumah gadang. The roof ends lift more than the central ridge.
function roof(p:T.Group,h:number,width:number,depth:number,rise:number,color:string){
 for(const s of [-1,1]){
  const at=(u:number,v:number):Pt=>{
   const x=u*2-1
   return [x*width*(.5+.057*v**3),h+rise*(v**1.52+abs(x)**3.1*(.26+.58*v)),s*(1-v)*depth/2]
  }
  mesh(p,patch(26,7,at),color)
  for(const v of [0,.12,1]){
   cord(p,v===.12?wood:gold,Array.from({length:17},(_,k)=>at(k/16,v)),v===1?.106:.078,22)
  }
  for(const end of [0,1]){
   cord(p,gold,Array.from({length:9},(_,k)=>at(end,k/8)),.119)
   const [x,y,z]=at(end,1)
   beam(p,gold,[x,y,z],[x*1.055,y+.92,z],.135,.014)
  }
  for(let i=1;i<14;i++)cord(p,'#34525a',[at(i/14,0),at(i/14,.4),at(i/14,1)],.027,6,3)
  mesh(p,patch(7,6,(u,v)=>[s*width*(.462+.086*v),h+v*rise*1.67,(u-.5)*depth*.86*(1-v)]),wood)
 }
}
function pavilion(p:T.Group,x:number,z:number,base:number,w:number,h:number,levels:number,style:number){
 const hall=group(p,x,base,z,style===0?0:.08*sin(x))
 for(let i=0;i<levels;i++){
  const size=w*(1-i*.18),depth=size*.72,y=i*(h+.8)
  box(hall,wood,0,y+h*.5,0,size*.75,h,depth*.72)
  for(const s of [-1,1]){
   const Z=s*depth*.372
   box(hall,wall,0,y+h*.5,Z,size*.76,h,.22)
   box(hall,shade,0,y+h*.54,Z*1.08,size*.71,h*.7,.24)
   for(let k=-4;k<=4;k++){
    const X=size*.088*k
    box(hall,k%2?wood:gold,X,y+h*.54,Z*1.15,.146,h*.94,.23)
    if(k%2)box(hall,'#ffac40',X+.06*size,y+h*.61,Z*1.13,.16,h*.42,.17)
   }
   box(hall,wood,0,y+.14,Z*1.15,size*.91,.46,.86)
   for(const off of [.43,.94])box(hall,gold,0,y+off,Z*1.22,size*.88,.096,.19)
  }
  roof(hall,y+h-.25,size,depth,size*(i===levels-1?.246:.14),tiles[(i+style)%4])
 }
}
function spire(p:T.Group,x:number,z:number,h:number,r:number){
 const tower=group(p,x,0,z)
 tube(tower,wall,0,h*.5,0,r,r*1.4,h,8)
 for(let i=0;i<8;i++){
  const col=group(tower,0,0,0,i*pi/4)
  box(col,wood,0,h-.5,r*.95,r*.51,3.25,.14)
  box(col,gold,0,h-.5,r,r*.11,3.3,.15)
 }
 for(let j=0;j<3;j++){
  const R=r*(1.86-.44*j)
  tube(tower,gold,0,h+j*1.21,0,R,R+.04,.22,8)
  tube(tower,j===2?'#215165':'#863e26',0,h+.75+j*1.21,0,R*.46,R,1.39,8)
 }
 tube(tower,gold,0,h+4.88,0,.031,r*.63,3.6,8)
 ball(tower,gold,0,h+6.77,0,.18)
 beam(tower,wood,[0,h+6.67,0],[0,h+8.45,0],.049)
 const banner=mesh(tower,patch(12,1,(u,v)=>[-u*2.76,h+7.53+v*.83,0]),new T.MeshLambertMaterial({color:'#ff2915',emissive:'#811004',side:T.DoubleSide}))
 animated.push(()=>{
  const a=banner.geometry.attributes.position
  for(let i=0;i<a.count;i++){
   const u=i%13/12
   a.setZ(i,.32*u*sin(u*7+air.value*5+x))
   a.setY(i,h+7.51+Math.floor(i/13)*(.92-u*.38)+u*.21*sin(air.value*4+u*5))
  }
  a.needsUpdate=true;banner.geometry.computeVertexNormals()
 })
}
export function istana(){
 const {x,y,z,r}=island,palace=group(scene,x,y,z,-.19)
 obstacles.push({x,z:z-2,r:15,base:y,h:y+16})
 const stone=['#777269','#857665','#736857','#524f48']
 for(let j=0;j<3;j++){
  const radius=15-j*2.8
  tube(palace,stone[j],0,1+j*2.1,-2,radius-1,radius,2.2,24)
  tube(palace,wall,0,2.06+j*2.1,-2,radius-.78,radius-.78,.24,24)
 }
 pavilion(palace,0,-2,6.3,12.4,3.82,2,0)
 pavilion(palace,0,7,2,8.7,3.89,1,2)
 spire(palace,0,-3,16.3,1.76)
 for(const s of [-1,1]){
  pavilion(palace,10*s,1,2,8.9,3.26,2,1)
  pavilion(palace,14*s,7,.21,7,3.87,1,2)
  spire(palace,7.6*s,-5,10.1,1.41)
  spire(palace,15.6*s,-1,5.2,1.19)
  spire(palace,5*s,9,4.13,1)
 }
 for(let i=0;i<12;i++)box(palace,stone[i%3],0,i*.21,14-i*.33,4.3,.24,.45)
 for(let i=0;i<60;i++){
  const a=tau*i/60,d=r*range(.79,1.01)
  const u=cos(a)*d,v=sin(a)*d,H=range(1.1,4.9)
  const X=x+u*cos(palace.rotation.y)+v*sin(palace.rotation.y)
  const Z=z+v*cos(palace.rotation.y)-u*sin(palace.rotation.y)
  // Leave the landing and the camera approach to the steps open.
  if((Z>z+8&&abs(X-(x-2))<10)||!clearOfRoad(X,Z,.32*H))continue
  obstacles.push({x:X,z:Z,r:.32*H,base:y-.04*H,h:y+H})
  tube(palace,pick(['#2a5634','#316446','#67803b']),u,H*.46,v,.043,H*.32,H,7)
  if(i%2===0)crown(X,y+1,Z,3.24,2.62)
 }
 bake(palace)
 // Rivulets fan into mist below the island. Group the mouths of the falls
 // along the visible rim and accelerate the streaks as they descend.
 for(const [dx,w,H] of [[-14.6,2.56,30],[-12.8,.54,28],[1.7,.85,22],[12.1,1.74,31],[14.4,.62,26]]){
  const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock:air,night},
   vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform float clock,night;void main(){
    float t=sqrt(max(0.,1.-v.y));
    float ripple=sin(v.x*48.+t*16.)*.09+cos(v.x*24.-clock*2.)*.18;
    float m=.74+ripple+.16*sin(v.x*77.-t*62.+clock*16.);
    float fade=smoothstep(.0,.53,v.y)*smoothstep(0.,.09,min(v.x,1.-v.x));
    vec3 tint=mix(vec3(.22,.65,.84),vec3(1.7,2.,2.1),m*m);
    gl_FragColor=vec4(tint*(1.-night*.66),fade*m);
   }`
  })
  const lip=Math.sqrt(r*r-dx*dx)*1.063
  mesh(scene,patch(6,24,(u,v)=>[x+dx+(u-.5)*w*(1+(1-v)**3)+.45*sin(v*3),y+.24-(1-v)**2*H,z+lip-.45+3.78*(1-v)**.54]),material,0,0,0,false)
  for(let j=0;j<5;j++){
   const mist=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:'#d9f7ff',transparent:true,opacity:.35,depthWrite:false}))
   mist.position.set(x+dx+range(-3,3),y-H+range(-2,6),z+lip+4)
   mist.scale.set(16,10,1);scene.add(mist)
  }
 }
}
