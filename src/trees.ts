import {clearOfRoad} from './roads'
import {obstacles,clearFoliage} from './visibility'
import * as T from 'three'
import { Pt,C,V,scene,group,patch,mesh,canvas,range,sin,cos,rand,tau,abs,max,pick,air,wind,beam,ball,bake,solids } from './kit'
import {contactAO} from './soil'
import {yard} from './farms'
import { bank,ground,shore } from './land'

const frondMap=canvas(256,512,c=>{
 c.strokeStyle='#b1bc50';c.lineWidth=5;c.beginPath();c.moveTo(128,510);c.lineTo(128,0);c.stroke()
 for(let i=0;i<74;i++)for(const dir of [-1,1]){
  const u=i/74,x=128+dir*(12+Math.pow(sin(u*Math.PI),.65)*range(78,115))
  const y=488-u*449,l=range(16,56)
  c.fillStyle=pick(['#668e2a','#84af2e','#528328','#95bc32','#91b630','#679226'])
  c.beginPath();c.moveTo(128,y);c.quadraticCurveTo(126+dir*55,y-4,x,y-l)
  c.quadraticCurveTo(128+dir*45,y-21,128,y-12);c.fill()
 }
})
const palmMat=new T.MeshLambertMaterial({map:frondMap,side:T.DoubleSide,alphaTest:.4})
palmMat.onBeforeCompile=s=>{
 clearFoliage(s)
 Object.assign(s.uniforms,{air,wind})
 s.vertexShader='uniform float air,wind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=sin(position.x*1.2+air*2.2)*uv.y*wind*.25;')
}
function palmModel(h:number,dx:number,detail:boolean){
 const p=new T.Group()
 const at=(u:number):Pt=>[dx*u*(2-u),u*h,.38*sin(u*3.14)]
 const n=detail?24:6
 for(let i=0;i<n;i++){
  const r=.135+.14*(1-i/n)**2
  beam(p,pick(['#927056','#74533d','#896043','#745644']),at(i/n),at((i+1)/n),r+.028,r,detail?8:5)
 }
 const all=new T.BufferGeometry()
 const vs:number[]=[],idx:number[]=[],uv:number[]=[]
 for(let i=0;i<(detail?20:13);i++){
  const a=i*2.4,f=i%5,L=range(3,4.65)*(f===4?.62:1),s=range(.62,1.02)
  const g=patch(detail?6:2,detail?10:4,(u,v)=>{
   const x=L*v,w=(u-.5)*s*1.88
   return [dx+cos(a)*x+sin(a)*w,h+(f*.92+1.1)*v-L*(.78+.12*sin(a))*v*v-.56*w*w+sin(v*3)*.44,sin(a)*x-cos(a)*w]
  })
  const count=vs.length/3
  for(const j of g.index!.array)idx.push(count+j)
  vs.push(...g.attributes.position.array);uv.push(...g.attributes.uv.array)
 }
 all.setAttribute('position',new T.Float32BufferAttribute(vs,3));all.setAttribute('uv',new T.Float32BufferAttribute(uv,2));all.setIndex(idx);all.computeVertexNormals()
 mesh(p,all,palmMat)
 if(detail)for(let i=0;i<9;i++)ball(p,pick(['#81912b','#b58a28','#745127']),dx+sin(i*2)*.28,h-.32-rand()*.21,cos(i*2)*.27,.145,.19,.145,7)
 return bake(p)
}
const palms=[palmModel(9.2,1.9,true),palmModel(8.7,1.3,false)]
export function palm(x:number,z:number,h:number,angle=rand()*tau,y=ground(x,z)){
 // Bent trunk plus the longest spread of a frond, including its width.
 const span=(1.9+Math.hypot(4.65,.96))*h/9
 if(!clearOfRoad(x,z,span))return
 obstacles.push({x,z,r:2.3*h/9,base:y-.23,h:y+1.03*h},
                {x,z,r:span,base:y+h*.49,h:y+1.57*h})
 contactAO(x,z,1.73,1.73,.65)
 const p=palms[+(Math.hypot(x,z)>58)].clone()
 p.position.set(x,y-.23,z);p.scale.setScalar(h/9);p.rotation.y=angle;scene.add(p)
 solids.push({x,z,r:.38,h:h+y})
 return p
}
// A layered crown of painted leaf clusters with light along the outer edge.
const foliage=canvas(512,512,c=>{
 for(let j=0;j<2;j++)for(let i=0;i<110;i++){
  const angle=tau*rand(),r=Math.sqrt(rand())*191,x=256+r*cos(angle),y=256+r*sin(angle)
  const k=128+rand()*94+(256-y)*.28
  for(let n=0;n<80;n++){
   const a=rand()*tau,d=rand()*58,b=Math.min(255,k+range(-40,16)+n*.4)
   c.fillStyle='rgb('+b+','+b+','+(b*.93)+')'
   c.beginPath();c.ellipse(x+d*cos(a),y+d*sin(a),range(3,9),range(3,7),a,0,tau);c.fill()
  }
 }
})
const crownColors=['#3b7843','#77ab44','#8cb343','#428343','#9dba46','#498449','#bcc64c']
const leafMat=new T.MeshLambertMaterial({map:foliage,alphaTest:.47,side:T.DoubleSide})
leafMat.onBeforeCompile=s=>{
 clearFoliage(s)
 s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
 vec4 mvPosition=viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 mvPosition.xy+=mat2(instanceMatrix)*position.xy;
 gl_Position=projectionMatrix*mvPosition;
 `).replace('#include <defaultnormal_vertex>',`
 #include <defaultnormal_vertex>
 transformedNormal=mat3(viewMatrix)*normalize(vec3(position.x,1.1+position.y,.15));
 `)
 s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
}
const planes:{matrix:T.Matrix4,tint:T.Color}[]=[]
export function crown(x:number,y:number,z:number,w:number,h:number,color=pick(crownColors)){
 // The plane rotates to the camera. Its half diagonal is safe at any orbit.
 const r=.5*Math.hypot(w,h)
 if(!clearOfRoad(x,z,r))return
 obstacles.push({x,z,r,base:y-r,h:y+r})
 const tmp=new T.Object3D();tmp.position.set(x,y,z)
 tmp.scale.set(w,h,1)
 tmp.rotation.z=range(-.28,.28);tmp.updateMatrix()
  planes.push({matrix:tmp.matrix.clone(),tint:C(color)})
}
const trunk=group(scene)
export function tree(x:number,z:number,h:number,y=ground(x,z),large=false){
 // Reject a whole tree together so there are no orphan branches.
 if(!clearOfRoad(x,z,h*(.27+.5*Math.hypot(.9,.68))))return
 if(y<10)contactAO(x,z,h*.46,h*.46,.63)
 const shade=pick(crownColors),r=h*.049
 const a:Pt=[x,y+h*.42,z]
 beam(trunk,'#604a33',[x,y-.2,z],a,r,r*.71,6)
 for(let i=0;i<(large?14:5);i++){
  const ang=i*2.4,dx=h*.27*sin(ang),dz=h*.27*cos(ang)
  const b:Pt=[x+dx,y+h*range(.57,.9),z+dz]
  if(large)beam(trunk,'#5c4230',a,b,r*.58,.03)
  crown(...b,h*range(.52,.9),h*range(.44,.68),i%2?shade:undefined)
 }
 crown(x,y+h*.94,z,h*.67,h*.55)
 solids.push({x,z,r,h:y+h,base:y-.5})
}
export function plantTrees(){
 for(let i=0;i<530;i++){
  let x=range(-225,141),z=range(-231,231)
  if((x>92&&(abs(z+150)<22||abs(z+115)<18))||Math.hypot(x,z)<56||bank(x,z)<2||ground(x,z)<.08||yard(x,z)<1||Math.hypot(x+85,z+87)<20)continue
  if(i%4===0)palm(x,z,range(6,15))
  else if(i%3===0)tree(x,z,range(3,9))
  else crown(x,ground(x,z)+1.5,z,range(6,14),range(5,8))
 }
 for(let i=0;i<280;i++){
  const a=rand()*tau,r=range(153,246),x=sin(a)*r,z=cos(a)*r
  if(x>shore(z)||(x>92&&(abs(z+150)<27||abs(z+115)<22)))continue
  crown(x,ground(x,z)+3,z,range(14,34),range(7,16))
 }
 for(let i=0;i<80;i++){
  const z=range(-200,232),x=shore(z)-range(30,48)
  if(abs(z+150)>14&&abs(z+115)>13)palm(x,z,range(6,14))
 }
 for(const [x,z,h,a] of [[-29,-64,10,2.57],[-37,-58,8,.2],[-34,-21,9,0],[-16,-61,7.8,2.87],[-15,-59,5,2.4],[-32,-23,12,0],[34,-26,9,.13],[38,-21,13,2.9],[35,-19,8,2.75],[18,12,11,.3],[-24,10,11,.85],[-16,21,8,2.8],[-16,-65,6,.25],[29,-56,7,1.2],[26,-14,10,1.7],[24,-12,8,3.1]])palm(x,z,h,a)
 for(const [x,z,h] of [[-33,-18,9],[-19,-30,3],[-12,-29.5,4],[-15,-27,6],[37,-28,6],[38,-23,8],[27,-27,7],[-18,12,7],[-9,17,5],[9,17,10],[41,1,7],[-28,-27,5],[37,-29,5],[-13,-63,4],[39,-62,10]])tree(x,z,h,undefined,true)
 for(let i=0;i<74;i++){
  const z=range(-40,27),x=rand()>.52?range(-36,-21):range(23,39)
  if(bank(x,z)>1&&ground(x,z)>.09&&yard(x,z)>.5)crown(x,ground(x,z)+.39,z,range(1.45,3.4),range(1.22,2.75))
 }
 for(const [x,z,h,a] of [[34,-13.6,7.5,2.4],[30,-10,10,1.24],[28,11,8.6,2.4],[-30,3,9,.31],[-30,1,6,2.7],[24,-43,7,3.28],[58,-23,12,.46],[59,-26,8,2.76]])palm(x,z,h,a)
 bananas()
 bake(trunk)
 const leaves=new T.InstancedMesh(new T.PlaneGeometry(),leafMat,planes.length)
 planes.forEach(({matrix,tint},i)=>{leaves.setMatrixAt(i,matrix);leaves.setColorAt(i,tint)})
 leaves.castShadow=true;leaves.receiveShadow=false;scene.add(leaves)
}

// Broad folded banana leaves split along the veins as they age.
function bananas(){
 const leaf=canvas(256,512,c=>{
  const tint=c.createLinearGradient(0,0,256,0)
  tint.addColorStop(0,'#b2ce49');tint.addColorStop(.48,'#559834')
  tint.addColorStop(.51,'#99be34');tint.addColorStop(1,'#74ab30')
  c.fillStyle=tint;c.fillRect(0,0,256,512)
  for(const side of [-1,1])for(let y=3;y<512;y+=7){
   c.strokeStyle=rand()<.5?'#fff3a733':'#276c3155'
   c.lineWidth=range(1,4)
   c.beginPath();c.moveTo(128,y);c.lineTo(128+side*130,y-52);c.stroke()
   if(rand()<.1){
    c.save();c.globalCompositeOperation='destination-out'
    c.beginPath();c.moveTo(128+side*range(12,75),y-10)
    c.lineTo(128+side*132,y-52);c.lineTo(128+side*132,y-32)
    c.fill();c.restore()
   }
  }
  c.fillStyle='#e5df62';c.fillRect(125,0,6,512)
 })
 const mat=new T.MeshLambertMaterial({map:leaf,side:T.DoubleSide,alphaTest:.46})
 mat.onBeforeCompile=s=>{
  clearFoliage(s)
  Object.assign(s.uniforms,{air,wind})
  s.vertexShader='uniform float air,wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed.y+=uv.y*uv.y*wind*.19*sin(position.x*2.+air*3.);
  `)
 }
 const grove=group(scene)
 const foliage:number[]=[],uv:number[]=[],indices:number[]=[]
 for(const [x,z,size] of [[-27,-30,.93],[-28,-32,.64],[-27,-15,1.16],[22,-10,1.22],[22.6,-9,.74],[29,-11,1.14],[15.7,7.7,1.28],[17,7,.88],[24,-26,1.05],[24.75,-26.3,.83],[-27,-6,1.06],[42,-30,1.12],[-12,9,1.1]]){
  const span=size*Math.hypot(2.29,.46)
  if(!clearOfRoad(x,z,span))continue
  const y=ground(x,z),h=size*2.37
  obstacles.push({x,z,r:span,base:y+size*.75,h:y+size*4.6})
  solids.push({x,z,r:size*.22,h:y+h})
  contactAO(x,z,1.82*size)
  beam(grove,'#767933',[x,y-.22,z],[x,y+h,z],size*.22,size*.106)
  for(let i=0;i<12;i++){
   const angle=i*2.4,dx=cos(angle),dz=sin(angle)
   const elevation=.95+i*.27,length=size*range(1.54,2.29)*(1-i*.027)
   const start:Pt=[x,y+h-.08,z]
   beam(grove,i<4?'#7e9030':'#b2b740',[x,y+h*.54,z],start,.087*size,.046*size,5)
   const g=patch(6,13,(u,v)=>{
    const reach=length*v,side=(u-.5)*size*Math.pow(sin(v*Math.PI),.65)*.92
    const dy=size*(elevation*v-2.25*v*v)+.21*sin(3.14*v)-abs(side)*.73+.046*cos(19*v)*side
    return [x+dx*reach+dz*side,y+h+dy,z+dz*reach-dx*side]
   })
   const base=foliage.length/3
   for(const n of g.index!.array)indices.push(n+base)
   foliage.push(...g.attributes.position.array);uv.push(...g.attributes.uv.array)
  }
  if(size>1){
   for(let j=0;j<3;j++)for(let k=0;k<7;k++){
    const a=k*tau/7
    ball(grove,'#adba35',x+.24+.126*cos(a),y+h-.42-j*.128,z+.126*sin(a),.049,.163,.044,6).rotation.z=-.58*cos(a)
   }
   ball(grove,'#a03d44',x+.24,y+h-.95,z,.097,.185,.097)
  }
 }
 const leaves=new T.BufferGeometry()
 leaves.setAttribute('position',new T.Float32BufferAttribute(foliage,3))
 leaves.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 leaves.setIndex(indices);leaves.computeVertexNormals()
 mesh(grove,leaves,mat)
 bake(grove)
}
