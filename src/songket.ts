import * as T from 'three'
import {air,canvas,clamp,cos,mesh,mix,patch,pi,rimColor,rimSun,sin,tau,wind} from './kit'

// Draw the woven field, pucuk rebung edging and gold floral medallions in cloth space.
const songket=canvas(1024,768,c=>{
 const grad=c.createLinearGradient(0,0,0,768)
 grad.addColorStop(0,'#930921');grad.addColorStop(.55,'#c40d20');grad.addColorStop(1,'#95051d')
 c.fillStyle=grad;c.fillRect(0,0,1024,768)
 function flower(x:number,y:number,r:number,color:string){
  c.save();c.translate(x,y);c.fillStyle=color
  for(let j=0;j<8;j++){
   c.rotate(pi/4)
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.28,r*.47,0,r)
   c.quadraticCurveTo(-r*.33,r*.51,0,0);c.fill()
  }
  c.beginPath();c.arc(0,0,.18*r,0,tau);c.fill();c.restore()
 }
 for(let j=0;j<15;j++)for(let i=0;i<14;i++)flower(i*80+j%2*40,j*53,14,'#e9492947')
 for(let i=0;i<3;i++){
  c.strokeStyle=i===1?'#ffb634':'#ffe594';c.lineWidth=i===1?9:4
  const d=6+i*13;c.strokeRect(d,d,1024-2*d,768-2*d)
 }
 for(let i=0;i<16;i++){
  const y=44+i*43
  c.fillStyle='#fda634';c.beginPath();c.moveTo(979,y);c.lineTo(891,y+19);c.lineTo(979,y+38);c.fill()
  c.fillStyle='#ac1625';c.beginPath();c.moveTo(976,y+8);c.lineTo(928,y+19);c.lineTo(976,y+30);c.fill()
 }
 for(let i=0;i<17;i++)for(const y of [57,711])flower(71+i*52,y,18,'#ffbc40')
 c.save();c.translate(414,384)
 for(let i=0;i<4;i++){
  c.rotate(pi/2)
  c.strokeStyle='#ffc245';c.lineWidth=5
  c.beginPath();c.moveTo(-136,0);c.lineTo(0,136);c.lineTo(136,0);c.stroke()
  flower(0,134,24,'#ffe672');flower(0,184,13,'#ffc245')
  flower(63,63,19,'#ffee9b')
 }
 flower(0,0,91,'#ffd14a');flower(0,0,42,'#a90d24');flower(0,0,33,'#ffe5a5')
 c.restore()
 for(let i=0;i<768;i+=4){c.fillStyle='#f9d7730a';c.fillRect(0,i,1024,1)}
})
songket.anisotropy=8
const fabric=new T.MeshStandardMaterial({roughness:.77,map:songket,side:T.DoubleSide,emissive:'#590514'})
fabric.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{rimSun,rimColor})
 s.fragmentShader='uniform vec3 rimSun,rimColor;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float silk=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.5);
   outgoingLight+=rimColor*vec3(.53,.14,.061)*silk*(.17+.83*abs(dot(mat3(viewMatrix)*rimSun,normal)));
   #include <opaque_fragment>
 `)
}
export function makeCape(parent:T.Object3D){
 const cols=48,rows=24
 const cape=mesh(parent,patch(cols,rows,()=>[0,0,0]),fabric)
 cape.frustumCulled=false
 let sweep=.82,turn=0,flutter=0
 return (t:number,dt:number,speed:number,yaw:number,lean:number,collar:T.Vector3)=>{
  const a=cape.geometry.attributes.position,ride=clamp(speed/11)
  const gust=sin(air.value*1.73)*.12+.06*sin(air.value*3.5)
  // Air speed stretches the train. Filter the crosswind and steering impulse
  // independently so the far hem follows the shoulders with a delay.
  const cross=wind.value*(.99+gust)*cos(yaw)
  const target=clamp(cross*1.55/(1+ride*1.57),-.86,.86)
  sweep=mix(sweep,target,1-Math.exp(-dt*3))
  turn=mix(turn,lean,1-Math.exp(-dt*4))
  flutter+=dt*(1.3+wind.value*3.2+ride*4)
  const tension=clamp(wind.value*1.58+ride)
  for(let i=0;i<a.count;i++){
   const u=(i%(cols+1))/cols,v=Math.floor(i/(cols+1))/rows-.5
   const l=u*(1.62+.19*ride-.21*v*v+.033*cos(v*tau*2)*u**5)
   const phase=flutter-l*5+v*1.1
   // A travelling pressure wave lifts the centre of the cloth. Shorten
   // its projection as it arches so that the pinned collar stays still.
   const billow=tension*sin(pi*u)*(.124+.084*sin(phase-v*2))*(1-2.6*v*v)
   const fold=sin(v*16+u*3+.38*sin(phase))+.42*sin(v*29-u*3+phase*.36)
   const width=.37+.73*Math.sqrt(u)+.053*sin(u*9)
   const along=l*(.6+.31*ride)+(.074*sin(phase)+.047*fold)*u-.23*billow
   const x=width*v*(1-.17*Math.abs(sweep))-l*sweep*(.65+.18*u)+turn*u*u+.071*u*cos(phase)
   const drop=(.39-.19*ride+.32*(1-tension))*u**.65
   const y=1.482+(collar.y-1.482)*(1-u)**2-drop+billow+(.052+.093*tension)*u*sin(phase)+.05*fold*(u+.2)-.73*v*sweep*(u**.46)+.06*u*sin(t*2.54)
   a.setXYZ(i,x+collar.x*(1-u),y,collar.z+along+width*v*sweep*.8*u)
  }
  a.needsUpdate=true;cape.geometry.computeVertexNormals()
 }
}
