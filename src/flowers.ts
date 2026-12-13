import * as T from 'three'
import { air,canvas,cos,group,pi,sin,tau,wind,scene,range,rand,pick } from './kit'
import {clearFoliage} from './visibility'
import { roadDistance,lowClearance } from './roads'
import { radius as axleHeight } from './bicycle'
import { bank,ground,road,west } from './land'
import { contactAO } from './soil'

// Paint each hibiscus from separate serrated, veined leaves and fluted
// petals. The stem is fixed at soil level as the crown bends in the gusts.
function paint(c:CanvasRenderingContext2D,kind:number){
 function leaf(x:number,y:number,a:number,size:number){
  c.save();c.translate(x,y);c.rotate(a);c.scale(size,size)
  const path=new Path2D()
  path.moveTo(0,0)
  for(const side of [1,-1])for(let i=0;i<=32;i++){
   const u=side===1?i/32:1-i/32
   const spread=side*(i%2?.315:.28)*Math.sin(u*pi)**.67*(1.3-u*.62)
   path.lineTo(u*100,(spread+u*u*.24)*100)
  }
  const pigment=c.createLinearGradient(0,-28,12,36)
  pigment.addColorStop(0,pick(['#aabd45','#87b543','#71a238']))
  pigment.addColorStop(.46,'#427639')
  pigment.addColorStop(.51,'#214c2a')
  pigment.addColorStop(1,'#365e27')
  c.fillStyle=pigment;c.fill(path)
  c.strokeStyle='#c6d16288';c.lineWidth=1.7;c.beginPath()
  c.moveTo(0,0);c.quadraticCurveTo(53,-3,98,24);c.stroke()
  c.restore()
 }
 function bloom(x:number,y:number,r:number){
  c.save();c.translate(x,y);c.rotate(range(-.62,.62));c.scale(r,r*range(.71,1))
  const col=kind===1?'#ff942b':kind===2?'#ff5634':'#ff3525'
  for(let i=0;i<5;i++){
   c.rotate(tau/5)
   const g=c.createLinearGradient(0,0,.05,-1)
   g.addColorStop(0,'#620c23');g.addColorStop(.3,'#ca1120');g.addColorStop(.81,col);g.addColorStop(1,kind===1?'#ffde4c':'#ff8261')
   c.fillStyle=g
   c.beginPath();c.moveTo(0,0)
   for(let j=0;j<=36;j++){
    const v=j*pi/36,d=Math.sin(v)**.64*(.97+.03*cos(j*1.76))
    c.lineTo(d*(cos(v)*.72+.14),-d*sin(v))
   }
   c.closePath();c.fill()
   c.lineWidth=.012;c.strokeStyle='#ffbe754f'
   for(let j=0;j<6;j++){
    c.beginPath();c.moveTo(.04,-.14);c.quadraticCurveTo(.17,-.43,j*.136-.22,-.79+rand()*.14);c.stroke()
   }
  }
  c.fillStyle='#821128';c.beginPath();c.arc(0,0,.16,0,tau);c.fill()
  c.lineWidth=.044;c.strokeStyle='#ffe48b'
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.21,-.18,.53,-.39);c.stroke()
  for(let j=0;j<12;j++){
   c.fillStyle=j%2?'#ffbb0e':'#fff87f';c.beginPath();c.arc(.47+range(-.15,.12),-.35+range(-.14,.09),.049,0,tau);c.fill()
  }
  c.restore()
 }
 for(let j=0;j<4;j++){
  const base=256+range(-29,29),dx=(j-1.5)*74+range(-28,29),h=range(198,321)+(j===1?88:0)
  c.lineWidth=5;c.strokeStyle='#507c2a';c.beginPath();c.moveTo(base,512);c.quadraticCurveTo(base+dx*.33,427,base+dx,512-h);c.stroke()
  for(let i=0;i<11;i++){
   const t=.03+i*.078,side=i%2===0,a=range(-.41,.38)-t*.59
   leaf(base+dx*t,512-h*t,side?a:pi-a,range(.6,1.19))
  }
  if(j===1||rand()<.63)bloom(base+dx,512-h,range(37,63))
 }
}
const atlas=canvas(2048,512,c=>{
 for(let i=0;i<4;i++){paint(c,i);c.translate(512,0)}
})
export function hibiscus(){
 const material=new T.MeshLambertMaterial({map:atlas,alphaTest:.43,alphaToCoverage:true,side:T.DoubleSide})
 material.onBeforeCompile=s=>{
  clearFoliage(s)
  Object.assign(s.uniforms,{air,wind})
  s.vertexShader='uniform float air,wind; attribute float variety; varying float height;\n'+s.vertexShader
   .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv.x=(uv.x+variety)*.25;')
   .replace('#include <defaultnormal_vertex>',`
    #include <defaultnormal_vertex>
    transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);
   `)
   .replace('#include <project_vertex>',`
    vec3 base=instanceMatrix[3].xyz;
    vec3 right=vec3(viewMatrix[0].x,0.,viewMatrix[2].x);
    height=uv.y;
    float scale=instanceMatrix[0].x;
    base+=scale*(position.x*right+vec3(0.,height,0.));
    base.x-=scale*height*height*wind*(.164+.129*sin(air*3.4+base.z*2.1));
    vec4 mvPosition=viewMatrix*vec4(base,1.);
    gl_Position=projectionMatrix*mvPosition;
   `)
  s.fragmentShader='varying float height;\n'+s.fragmentShader
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
   .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=(.44+height*1.09);')
 }
 const garden=group(scene)
 for(const path of [road,west])for(let i=-220;i<220;i+=20){
  const matrices:T.Matrix4[]=[],types:number[]=[]
  // Tiny groups on the far side of the mown strip. Allow half a billboard
  // plus the full .293 * size of lateral bend at maximum wind.
  for(let j=0;j<12;j++){
   const side=j%2?-1:1,z=i+20*rand(),x=path(z)+side*range(5.1,7.9)
   for(let k=0;k<12;k++){
    const u=x+range(-.47,.47),v=z+range(-.72,.72)
    const size=axleHeight*range(.73,.93)
    if(roadDistance(u,v)<lowClearance+.8*size||bank(u,v)<.78)continue
    const y=ground(u,v)
    if(y<.08)continue
    matrices.push(new T.Matrix4().makeScale(size,size,size).setPosition(u,y-.022,v))
    types.push(pick([0,0,1,2,3]))
    contactAO(u,v,size*.66,size*.66,.48)
   }
  }
  if(!matrices.length)continue
  const geo=new T.PlaneGeometry(1,1,1,3)
  geo.setAttribute('variety',new T.InstancedBufferAttribute(new Float32Array(types),1))
  const plants=new T.InstancedMesh(geo,material,matrices.length)
  matrices.forEach((m,i)=>plants.setMatrixAt(i,m))
  plants.receiveShadow=true;garden.add(plants)
 }
}
