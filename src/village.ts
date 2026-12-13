import {clearOfRoad} from './roads'
import {obstacles,clearFoliage} from './visibility'
import {transmission} from './power'
import {istana} from './istana'
import * as T from 'three'
import {scene,group,bake,patch,mesh,tube,box,cord,beam,range,pick,rand,C,Pt,animated,glow,pi,tau,sin,cos,air,wind,ball,solids,canvas,finish} from './kit'
import {homes,sheds,houseRadius,shedRadius} from './farms'
import {contactAO} from './soil'
import {ground,bridges,river,bank,island,islands,pier,jettyZ} from './land'
import {tree,palm,crown} from './trees'
const wood=['#87432a','#a55933','#8a4b33','#b56739','#944827']
const plank=()=>pick(wood),dark='#512d24',cream='#ffe2a2',jade='#288577',rust='#b03921'
const flame=new T.MeshBasicMaterial({color:new T.Color('#ffe278').multiplyScalar(4.7)})
function lantern(p:T.Group,x:number,y:number,z:number,s=1){
 const l=group(p,x,y,z);l.scale.setScalar(s)
 beam(l,dark,[0,0,0],[0,-.24,0],.023)
 tube(l,rust,0,-.27,0,.14,.24,.13)
 tube(l,flame,0,-.6,0,.19,.16,.55)
 tube(l,dark,0,-.92,0,.2,.135,.1)
 for(const a of [-1,1])for(const b of [-1,1])beam(l,rust,[a*.14,-.31,b*.14],[a*.12,-.91,b*.12],.02)
 glow(l,0,-.6,0,'#ffad32',2.24)
}
function roof(p:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,detail:boolean,red=true){
 const pitch=Math.atan2(h,w/2),len=Math.hypot(w/2,h)
 for(const sign of [-1,1]){
  const g=group(p,x+w*sign/4,y+h/2,z)
  g.rotation.z=-sign*pitch
  const metal=red?['#d35832','#cf4d2c','#ba4424','#da6034']:['#407881','#498184','#427072']
  box(g,dark,0,-.1,0,len,.19,d)
  const n=detail?Math.floor(d/.29):5
  for(let i=0;i<n;i++){
   const a=-d/2+d/n*(i+.5)
   box(g,finish(pick(metal),.56,.32),0,.02,a,len,.055,d/n+.003)
   if(detail)box(g,red?'#ff9861':'#81abac',0,.065,a,len,.06,.046)
  }
  for(const s of [-1,1]){
   box(g,cream,0,-.042,d/2*s,len+.08,.17,.11)
   box(g,dark,0,-.2,d/2*s,len+.18,.13,.13)
  }
 }
 beam(p,red?'#e67a49':'#69949b',[x,y+h,z-d*.5-.24],[x,y+h,z+d*.5+.24],.137)
}
function house(x:number,z:number,ry:number,size=1,detail=false,red=true){
 const y=ground(x,z),g=group(scene,x,y,z,ry);g.scale.setScalar(size)
 obstacles.push({x,z,r:houseRadius*size,h:y+7.4*size})
 contactAO(x,z,7.5*size,6.7*size,.78,ry)
 const f=1.44
 for(let i=0;i<5;i++)for(const q of [-2.8,2,4]){
  const post=-4+i*2
  contactAO(x+size*(post*cos(ry)+q*sin(ry)),z+size*(q*cos(ry)-post*sin(ry)),.76*size)
  box(g,dark,post,.66,q,.23,2.15,.23)
  box(g,'#968066',post,.06,q,.34,.62,.35)
  if(detail&&i>0)beam(g,plank(),[post,.3,q],[post-.81,1.36,q],.088)
 }
 box(g,dark,0,f-.16,.5,8.68,.33,7.5)
 box(g,'#c48143',0,f,.5,8.7,.09,7.52)
 box(g,'#673822',0,2.85,-.43,8,2.8,5.07)
 const n=detail?41:9
 for(let i=0;i<n;i++){
  const xx=(i/(n-1)-.5)*8
  const ht=2.96+2.42*(1-Math.abs(xx)/4)
  box(g,plank(),xx,f+ht*.5,2.13,8/(n-1)-.01,ht,.1)
  if(detail)box(g,plank(),xx,f+ht*.5,-3,8/(n-1)-.01,ht,.1)
 }
 for(const s of [-1,1]){
  for(let i=0;i<11;i++)box(g,plank(),4.03*s,1.6+i*.27,-.5,.11,.25,5)
  for(const z of [-2,1]){
   box(g,dark,s*4.13,2.88,z,.15,1.67,1.48)
   for(let i=0;i<7;i++)box(g,jade,s*4.24,2.35+i*.2,z,.061,.145,1.32)
  }
  const x=s*2.45
  box(g,cream,x,2.88,2.2,1.69,1.79,.12)
  box(g,'#301e1b',x,2.88,2.27,1.54,1.62,.12)
  box(g,'#ffba58',x,2.93,2.33,1.18,1.34,.05)
  for(let j=-1;j<2;j++)box(g,dark,x+j*.46,2.93,2.4,.055,1.4,.08)
  for(const side of [-1,1]){
   box(g,jade,x+side*1.03,2.9,2.39,.63,1.78,.12)
   if(detail)for(let k=0;k<9;k++)box(g,'#46a58b',x+side*1.03,2.23+k*.167,2.47,.56,.066,.065)
  }
  box(g,dark,s*2.53,2.37,4.02,3.24,.124,.124)
  for(let i=0;i<10;i++)box(g,plank(),s*(.98+i*.35),1.9,4,.13,.89,.115)
  box(g,cream,s*2.53,2.46,4.02,3.24,.052,.134)
  for(const a of [1,4.08]){
   box(g,dark,s*a,2.75,4,.19,2.8,.19)
   beam(g,plank(),[a*s,3.06,4],[a*s+(a===1?s:-s)*.57,3.77,4],.094)
  }
 }
 box(g,dark,0,2.69,2.27,1.46,2.43,.23)
 box(g,jade,0,2.69,2.39,1.25,2.31,.12)
 for(const s of [-1,1])box(g,'#28574f',s*.265,2.75,2.48,.41,1.8,.07)
 box(g,cream,0,4.64,2.26,6.66,.11,.12)
 for(let i=0;i<7;i++)box(g,dark,(i-3)*.19,5.39,2.24,.099,.68,.124)
 roof(g,0,4,0,10,3.18,7.55,detail,red)
 box(g,dark,0,3.85,3.46,9.46,.16,2.86,0,.28)
 const strips=detail?41:12
 for(let i=0;i<strips;i++){
  const a=-4.75+(i+.5)*9.5/strips
  box(g,red?'#b43d23':'#3d7073',a,3.98,3.5,9.5/strips,.16,2.9,0,.28)
  box(g,red?'#eb6a41':'#6aa6a2',a,4.07,3.5,.049,.078,2.92,0,.28)
 }
 box(g,cream,0,3.54,4.9,9.49,.14,.139)
 if(detail){
  for(let i=0;i<54;i++)box(g,cream,(i-26.5)*.173,3.41,4.9,.124,.15,.07,.75)
  lantern(g,1.08,3.65,4.55,1.19);lantern(g,-3.95,3.65,4.55,1.1)
 }
 for(let i=0;i<7;i++)box(g,plank(),0,f-.205*i,4.37+.35*i,1.74,.175,.38)
 for(const s of [-1,1]){
  beam(g,plank(),[s*.88,1.42,4],[s*.88,.012,6.6],.084)
  beam(g,dark,[s*.88,2.39,4],[s*.88,.91,6.6],.064)
  box(g,dark,s*.88,.46,6.5,.14,1.1,.14)
 }
 bake(g)
 for(const side of [-2,0,2])solids.push({x:x+side*Math.cos(ry)*size,z:z-side*Math.sin(ry)*size,h:y+5.5*size,r:2.29*size})
}
function bridge(x:number,z:number,w:number,d=3.47){
 const g=group(scene,x,.69,z)
 contactAO(x,z,w*.84,d*.96,.72)
 const n=Math.ceil(w/.45)
 for(let i=0;i<n;i++)box(g,plank(),w*((i+.5)/n-.5),-.076,0,w/n-.02,.17,d)
 for(const s of [-1,1]){
  box(g,dark,0,-.26,s*d*.39,w,.29,.21)
  // Flush timber curb. All supporting piles end below the deck.
  box(g,'#c58446',0,.062,s*d*.48,w,.136,.139)
  for(let i=-2;i<3;i++)box(g,plank(),i*w*.23,-.94,s*d*.44,.17,1.84,.17)
 }
 bake(g)
}
function fences(){
 const g=group(scene)
 // Short runs along field boundaries. Test the whole span including both
 // caps, so a rail cannot cut a corner between two valid posts.
 for(const [x,z,count] of [[-36,-25,5],[-26,16,5],[29,7,7],[36,-65,5],[-40,-67,6],[-37,38,4]]){
  let prev:Pt|undefined
  for(let i=0;i<count;i++){
   const u=x+2.32*i,y=ground(u,z)
   if(y<.1||bank(u,z)<.8||!clearOfRoad(u,z,.16)){prev=undefined;continue}
   contactAO(u,z,.62,.83,.78)
   box(g,plank(),u,y+.4,z,.14,1.03,.14,range(-.057,.057))
   box(g,'#bd8a50',u,y+.91,z,.16,.07,.16)
   if(prev&&clearOfRoad(u-1.16,z,1.25)){
    for(const h of [.32,.72])beam(g,h>.5?'#bb844a':'#90613c',[prev[0],prev[1]+h,z],[u,y+h,z],.078,.078,4)
    obstacles.push({x:u-1.16,z,r:1.25,h:Math.max(prev[1],y)+1})
   }
   prev=[u,y,z]
  }
 }
 bake(g)
}
// Open-sided field shelters with battened plank walls, braced frames and
// overlapping sheets of corrugated zinc. One draw per finished shelter.
function shed(x:number,z:number,yaw:number,size:number){
 const y=ground(x,z),g=group(scene,x,y,z,yaw)
 g.scale.setScalar(size)
 obstacles.push({x,z,r:shedRadius*size,h:y+3.6*size})
 contactAO(x,z,4.4*size,3.8*size,.82,yaw)
 for(const side of [-1,1]){
  for(const end of [-1,1]){
   const u=2*side,v=1.49*end
   box(g,dark,u,1.28,v,.17,3.1,.17)
   box(g,'#998269',u,.02,v,.32,.53,.32)
   beam(g,plank(),[u,1.76,v],[1.34*side,2.48,v],.066,.066,4)
   contactAO(x+(u*cos(yaw)+v*sin(yaw))*size,z+(v*cos(yaw)-u*sin(yaw))*size,.77)
  }
  box(g,plank(),0,2.51,1.49*side,4.68,.21,.16)
  box(g,dark,2*side,2.48,0,.14,.16,3.84)
  for(let i=0;i<9;i++)box(g,plank(),side*2,.81+i*.18,-.35,.09,.16,2.19)
  beam(g,cream,[0,3.42,1.58],[side*2.47,2.36,1.58],.078,.078,4)
  const sheet=group(g,side*1.31,2.92,0)
  sheet.rotation.z=-side*.395
  const alloy=['#b6c4c0','#728d92','#9dadaa','#879a99']
  for(let i=0;i<7;i++){
   const c=finish(pick(alloy),range(.39,.62),.64)
   const v=(i-3)*.61
   box(sheet,c,0,0,v,2.88,.046,.62)
   for(let rib=-2;rib<=2;rib++)beam(sheet,c,[-1.45,.021,v+.122*rib],[1.45,.021,v+.122*rib],.034,.034,5)
  }
  box(sheet,rust,0,-.037,2.12,2.93,.129,.09)
 }
 beam(g,finish('#b8c1b2',.41,.54),[0,3.46,-2.23],[0,3.46,2.23],.112)
 for(let i=0;i<21;i++)box(g,plank(),(i-10)*.195,1.22,-1.48,.185,2.39,.085)
 for(let i=0;i<3;i++){
  const a=1.41-i*.55
  tube(g,'#bb9255',a,.33,.74,.195,.278,.64,9)
  ball(g,'#d9b772',a,.634,.74,.217,.124,.196)
  tube(g,dark,a,.67,.74,.145,.141,.043)
 }
 lantern(g,-1.21,2.49,1.59,.77)
 bake(g)
 solids.push({x,z,h:y+3.2*size,r:1.83*size})
}
export function village(){
 homes.forEach(([x,z,r,s],i)=>house(x,z,r,s,i===0,i===0||rand()>.4))
 for(const site of sheds)shed(...site)
 for(const z of bridges){
  bridge(river(z),z,10.41)
  bridge(-118-sin(z*.05)*12,z,12)
  bridge(85+sin(z*.09)*4,z,9)
 }
 fences();transmission();mill();skyIslands();istana();lighthouse();banyan()
}
function windmill(x:number,y:number,z:number,s:number){
 if(!clearOfRoad(x,z,9.6*s))return
 obstacles.push({x,z,r:9.6*s,base:y,h:y+18*s})
 const p=group(scene,x,y,z,-.38);p.scale.setScalar(s)
 tube(p,'#f8dea4',0,5,0,2.03,3.25,10,24)
 for(const h of [.6,4.6,5,9.9])tube(p,h===.6?'#ae7753':dark,0,h,0,3.4-h*.124,3.46-h*.124,.33,24)
 tube(p,rust,0,11.8,0,.05,2.7,3.9,18)
 tube(p,dark,0,14,0,.042,.062,2.6)
 box(p,rust,.61,14.91,0,1.46,.56,.08)
 box(p,dark,0,1.4,3.03,1.39,2.8,.32)
 for(let i=0;i<12;i++){
  const a=group(p,0,0,0,i*tau/12)
  if(i%2===0){
   box(a,dark,0,6.34,2.52,.69,1.4,.25);box(a,'#eda850',0,6.33,2.655,.39,.89,.06)
  }
  box(a,dark,0,4.62,3.04,.114,1,.114)
  box(a,dark,0,5,3.04,1.66,.12,.13)
 }
 bake(p)
 const blades=group(p,0,8.8,2.96)
 for(let i=0;i<4;i++){
  const a=group(blades);a.rotation.z=i*pi*.5
  box(a,dark,0,4.32,0,.244,8.76,.21)
  box(a,'#ffebc2',.86,5.54,0,1.58,5.93,.132)
  box(a,dark,1.68,5.53,.09,.116,6.14,.13)
  for(let j=0;j<9;j++)box(a,j===8?rust:'#a07140',.87,2.6+j*.75,.11,1.89,j===8?.35:.086,.13)
  box(a,rust,.87,7.96,.099,1.79,.24,.08)
 }
 ball(blades,rust,0,0,.39,.67);bake(blades)
 animated.push(()=>{blades.rotation.z=air.value*.33+.52})
 solids.push({x,z,h:y+s*11,r:s*3.3,base:y-.5})
}
function skyIslands(){
 const {x,z,y,r}=island
 for(const [cx,cy,cz,radius] of islands){
  const p=group(scene,cx,cy,cz)
  tube(p,'#577732',0,-.34,0,radius*1.05,radius,.76,32)
  tube(p,'#a6bf32',0,-.058,0,radius*1.05,radius*1.04,.168,32)
  tube(p,'#475048',0,-radius*.334,0,radius*.88,radius*.18,radius*.64,22)
  for(let i=0;i<136;i++){
   const a=tau*i/136,d=range(.68,1)*radius,u=d*cos(a),v=d*sin(a)
   const len=(1.08-d/radius)*radius*1.17+rand()*radius*.48
   tube(p,pick(['#554a46','#343b3c','#404543','#6b6051','#504436']),u,-len*.5-.18,v,radius*range(.061,.139),radius*range(.009,.048),len,7).rotation.z=cos(a)*.12
   const landing=radius===r&&v>8&&Math.abs(u+2)<12
   ball(p,pick(['#799735','#879736','#547e2a']),u,landing?-1.35:-.56,v,radius*.14,range(.46,1.23),radius*.128,6)
   if(radius===r&&i%2===0){
    const green=pick(['#3b562f','#5f7026','#44462a'])
    const hz=range(2,7),xx=radius*cos(a)*1.037,zz=radius*sin(a)*1.037
    tube(p,green,xx,-hz*.51,zz,radius*.037,.074,hz,6)
    if(i%4===0)tube(p,'#4c504b',xx*.92,-len*.57,zz*.92,1.69,.38,len*.93,5)
   }
   if(i%2===0&&(v<radius*.66||Math.abs(u)>radius*.49))crown(cx+u,cy+.26,cz+v,radius*.25,range(.81,2.32))
  }
  for(let i=0;i<7;i++){
   const a=i*2.4,d=range(1.08,1.51)*radius
   tube(p,'#675e4f',d*cos(a),-range(.68,1.04)*radius,d*sin(a),radius*range(.018,.052),.24,range(.6,2),5)
  }
  bake(p)
  if(radius===r)continue
  if(radius>7)windmill(cx+1,cy,cz-2,1.08)
  else if(radius>6)windmill(cx,cy,cz,.63)
  for(let i=0;i<6;i++)tree(cx+radius*.71*sin(i*2.4),cz-radius*.62*Math.abs(cos(i*2.4)),range(.3,.69)*radius,cy,true)
 }
 const k=group(scene,x-8,y,z+14,.2)
 box(k,dark,0,.23,0,6.4,.45,5.5)
 for(const a of [-2.7,2.7])for(const b of [-2.2,2.2]){
  box(k,plank(),a,1.88,b,.19,3.4,.19)
  lantern(k,a,3.24,b+.26)
 }
 box(k,'#a97143',0,1,-1.1,5.23,1.1,1.42)
 for(let i=-2;i<=2;i++){
  tube(k,dark,i,.84,.52,.09,.25,.85);tube(k,jade,i,1.29,.52,.31,.3,.11)
  tube(k,cream,i,1.73,-.63,.13,.084,.31)
 }
 roof(k,0,3.3,0,7.83,2.44,6.57,true)
 const sign=canvas(512,112,c=>{
  c.fillStyle='#174236';c.fillRect(0,0,512,112);c.strokeStyle=c.fillStyle='#ffecb2';c.lineWidth=4;c.strokeRect(7,7,498,98)
  c.font='bold 67px Georgia';c.textAlign='center';c.fillText('KOPITIAM',256,79)
 })
 mesh(k,new T.PlaneGeometry(3.24,.71),new T.MeshLambertMaterial({map:sign}),0,3.36,3.39)
 bake(k)
}
function mill(){
 const x=24.7,z=-28.4,y=ground(x,z)
 if(!clearOfRoad(x,z,4.9))return
 obstacles.push({x,z,r:4.9,h:y+9.5})
 const g=group(scene,x,y,z,-.43)
 for(const s of [-1,1])for(const d of [-1,1]){
  const pt:Pt=[1.27*s,-1.4,1.31*d]
  beam(g,dark,pt,[s*.62,6,d*.59],.169,.11)
  for(let j=0;j<3;j++)beam(g,plank(),[s*(1.13-.19*j),j*1.9,d*(1.16-.19*j)],[-s*(.94-.19*j),(j+1)*1.9,d*(.97-.19*j)],.079)
 }
 box(g,dark,0,4.5,0,3.5,.32,3.5)
 box(g,plank(),0,5.61,0,2.43,2.11,2.39)
 roof(g,0,6.48,0,3.86,1.55,3.82,true,false)
 beam(g,dark,[0,5.71,0],[0,5.71,2.54],.172)
 const vane=group(g,0,5.71,2.34)
 for(let i=0;i<6;i++){
  const blade=group(vane);blade.rotation.z=i*pi/3
  box(blade,dark,0,1.78,0,.103,3.51,.12)
  const slat=group(blade,0,2.55,0)
  slat.rotation.y=.34
  for(let j=0;j<5;j++)box(slat,j===4?'#a5351d':'#ebd198',.28,j*.39-.77,0,.62,.37,.069)
  box(slat,dark,.607,0,.03,.066,2.03,.07)
  for(let j=0;j<6;j++)box(slat,plank(),.28,j*.39-.98,.056,.71,.058,.084)
 }
 ball(vane,'#87401c',0,0,.081,.35)
 bake(g);bake(vane)
 animated.push(()=>{vane.rotation.z=air.value*.54+.32})
 solids.push({x,z,h:y+6,r:1.26})
 contactAO(x,z,2.8)
}
function lighthouse(){
 const x=pier+20,z=jettyZ
 if(!clearOfRoad(x,z,3.5))return
 const g=group(scene,x,.75,z)
 bridge(pier+6,jettyZ,24)
 box(g,dark,0,-.2,0,11,.39,12)
 for(let i=-14;i<15;i++)box(g,plank(),i*.38,0,0,.36,.09,12)
 for(const a of [-5,5])for(const b of [-5,5])tube(g,dark,a,-.92,b,.25,.26,2.3)
 for(let i=0;i<5;i++)tube(g,i%2?rust:'#ffedc5',0,i*3.6+1.8,0,3-(i+1)*.29,3-i*.29,3.6,24)
 box(g,dark,-2.96,1.6,0,.36,3.1,1.82);box(g,jade,-3.18,1.57,0,.17,2.96,1.59);
 tube(g,dark,0,18,0,2.61,2.41,.48,24)
 tube(g,flame,0,19.32,0,1.52,1.52,2.31,16);glow(g,0,19.32,0,'#ffbf51',12)
 tube(g,rust,0,21.5,0,.09,2.16,2.18,16)
 for(let i=0;i<10;i++){
  const p=group(g,0,0,0,tau*i/10)
  box(p,dark,0,19.1,1.52,.12,2.6,.12)
  box(p,dark,0,18.7,2.37,.12,1.14,.12);box(p,dark,0,19.13,2.37,1.62,.1,.12)
  if(i%2===0)box(p,dark,0,2+i*1.62,2.89-i*.13,.71,1.51,.25)
 }
 bake(g);solids.push({x,z,h:23,r:3.2})
}
export const wishZ=-115,wishX=99
function banyan(){
 const x=wishX,z=wishZ,y=ground(x,z)
 if(!clearOfRoad(x,z,10+Math.hypot(13,8)*.5))return
 obstacles.push({x,z,r:11,base:y+3,h:y+12})
 const g=group(scene,x,y,z),scarlet=new T.MeshLambertMaterial({color:'#e41417',emissive:'#7c0010',side:T.DoubleSide})
 scarlet.onBeforeCompile=s=>{
  clearFoliage(s)
  Object.assign(s.uniforms,{air,wind})
  s.vertexShader='uniform float air,wind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x-=uv.y*wind*(.49+.48*sin(transformed.z+uv.y*6.+air*4.));')
 }
 const ribbons=new T.InstancedMesh(patch(1,8,(u,v)=>[(u-.5)*.19,-v*1.8,0]),scarlet,288)
 g.add(ribbons)
 for(let i=0;i<24;i++){
  const a=i*2.4,X=cos(a),Z=sin(a),h=range(6,10),r=range(6,10)
  const at=(v:number):Pt=>[X*(1.06+(r-1)*v),4+Math.sqrt(v)*(h-4),Z*(1.06+(r-1)*v)]
  cord(g,pick(['#614532','#483327','#775035']),[[X*3.6,0,Z*3.6],[X*1.4,.93,Z*1.4],at(0),at(.28),at(1)],.38,14)
  crown(x+X*r,y+h,z+Z*r,range(7,13),range(5,8))
  crown(x+X*r*.5,y+h+3,z+Z*r*.5,range(9,12),range(5,7))
  for(let j=0;j<12;j++){
   const [dx,dy,dz]=at(range(.31,1))
   const p=new T.Object3D()
   p.position.set(dx+rand(),dy,dz+rand());p.scale.y=range(.92,2.19);p.scale.x=range(.92,1.57);p.rotation.y=a;p.updateMatrix()
   ribbons.setMatrixAt(i*12+j,p.matrix)
   if(j===3&&X>Z)beam(g,dark,[dx,dy,dz],[dx,range(.15,4),dz],.037)
  }
 }
 bake(g);solids.push({x,z,h:10,r:2.34})
}
