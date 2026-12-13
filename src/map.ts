import {west,east,coast} from './roads'
import {homes,sheds} from './farms'
import {ground,river,road,shore,bridges,pond,fieldTone} from './land'
import {spots,items,player} from './places'
import {generator,pi,tau,sin,cos,clamp} from './kit'
const chart=document.createElement('canvas')
chart.width=chart.height=1600
const scale=3
export function paintMap(){
 const c=chart.getContext('2d',{willReadFrequently:true})!,rng=generator()
 c.translate(800,800);c.scale(scale,scale)
 c.fillStyle='#64b7b6';c.fillRect(-270,-270,540,540)
 c.beginPath();c.moveTo(-265,-265)
 for(let z=-265;z<=265;z++)c.lineTo(shore(z),z)
 c.lineTo(-265,265);c.closePath();c.fillStyle='#8fa551';c.fill()
 c.save();c.clip()
 const palette=['#74a054','#83aa54','#9bb351','#bbbf55','#d4c25c','#d8b251']
 for(let i=-16;i<14;i++)for(let j=-16;j<16;j++){
  const x=i*19-13,z=j*17-8
  const tone=fieldTone(x+8,z+7)
  c.fillStyle=tone<.34?'#70aaa0':palette[Math.floor(clamp(tone,0,.99)*6)]
  c.fillRect(x,z,18.2,16.4)
  if(ground(x,z)>4){
   c.fillStyle='#659353';c.beginPath();c.arc(x+9,z+8,12,0,tau);c.fill()
  }
 }
 for(let i=0;i<3600;i++){
  c.fillStyle=rng()>.5?'#477b4a':'#679346'
  c.beginPath();c.arc(rng()*450-255,rng()*530-265,rng()*2.6+.9,0,tau);c.fill()
 }
 c.restore()
 function trace(fn:(z:number)=>number,color:string,w:number){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath()
  for(let i=-265;i<265;i++)c.lineTo(fn(i),i)
  c.stroke()
 }
 // Rasterise the actual bank contour onto the painted paper map.
 for(let row=-90;row<5;row++)for(let col=-66;col<18;col++){
  const x=col/3,z=row/3,d=pond(x,z)
  if(d>1)continue
  c.fillStyle=d>.18?'#a7ae58':d>-.5?'#7ed0bf':d>-2?'#52bece':'#42adc7'
  c.fillRect(x,z,.5,.5)
 }
 for(let i=0;i<7800;i++){
  const x=rng()*440-220,z=rng()*440-220
  c.fillStyle=rng()>.54?'#fdef9a33':'#17392816'
  c.beginPath();c.ellipse(x,z,1+rng()*2,rng(),-.36,0,tau);c.fill()
 }
 trace(shore,'#ead594',5)
 for(const f of [river,(z:number)=>-118-12*sin(z*.05),(z:number)=>85+4*sin(z*.09)]){
  trace(f,'#558a75',8.3);trace(f,'#68bec0',6.55)
 }
 for(const f of [road,west,east,coast]){
  trace(f,'#be924e',4.21);trace(f,'#ffe6ad',3.14)
 }
 for(const z of bridges){
  c.fillStyle='#ffe5af';c.fillRect(-260,z-1.3,260+shore(z)+(z===-150?25:-10),2.6)
 }
 for(const site of [...homes,...sheds]){
  const [x,z,yaw,size]=site,shed=sheds.includes(site),r=(shed?2.7:4.85)*size
  c.save();c.translate(x,z);c.rotate(-yaw)
  c.fillStyle=shed?'#486066':'#995327';c.fillRect(-r,-r*.75,2*r,1.5*r)
  c.fillStyle=shed?'#bac9c5':'#e09852';c.fillRect(-r,-r*.75,2*r,.75*r);c.restore()
 }
}
export function drawMap(el:HTMLCanvasElement,yaw:number,large=false){
 const c=el.getContext('2d',{willReadFrequently:true})!,w=el.width,r=w/2
 const x=large?0:player.x,z=large?0:player.z
 const mag=r/(large?242:33)
 c.save();c.translate(r,r)
 c.fillStyle='#67babc';c.fillRect(-r,-r,w,w)
 c.drawImage(chart,-(800/scale+x)*mag,-(800/scale+z)*mag,1600/scale*mag,1600/scale*mag)
 c.lineWidth=large?2:4
 for(const p of items){
  if(p.taken||!large)continue
  c.fillStyle=p.silk?'#ee5542':'#fff48c';c.strokeStyle='#fff3be'
  c.beginPath();c.arc((p.pos.x-x)*mag,(p.pos.z-z)*mag,large?4:3,0,tau);c.stroke();c.fill()
 }
 for(const [i,p] of spots.entries()){
  if(!large)continue
  const dx=(p.x-x)*mag,dz=(p.z-z)*mag,d=Math.hypot(dx,dz)
  c.save()
  if(d>r*.9&&!large){
   c.translate(dx/d*r*.91,dz/d*r*.91);c.scale(.53,.53)
  }else c.translate(dx,dz)
  c.fillStyle='#ffefbe';c.strokeStyle='#665835'
  c.rotate(pi/4);c.fillRect(-10,-10,20,20);c.strokeRect(-10,-10,20,20)
  c.fillStyle='#9a622d';c.fillRect(-5,-5,10,10)
  c.restore()
  if(large){
   c.fillStyle='#fff9d3';c.shadowBlur=5;c.shadowColor='#243719';c.textAlign='center'
   c.font='bold 23px DM Sans';c.fillText(p.title,dx,dz-18)
  }
 }
 c.translate((player.x-x)*mag,(player.z-z)*mag);c.rotate(-yaw)
 c.beginPath();c.moveTo(0,-25);c.lineTo(-15,18);c.lineTo(0,11);c.lineTo(15,18);c.closePath()
 c.lineWidth=3;c.strokeStyle='#fff8e5';c.shadowColor='#343213';c.shadowBlur=6;c.stroke();c.fillStyle='#e6402c';c.fill()
 c.restore()
 if(large)return
 const edge=c.createRadialGradient(r,r,r*.6,r,r,r);edge.addColorStop(0,'#162c2100');edge.addColorStop(1,'#09281b65')
 c.fillStyle=edge;c.fillRect(0,0,w,w)
 c.save();c.translate(r,r);c.lineWidth=2;c.strokeStyle='#fffada'
 for(let i=0;i<48;i++){
  c.beginPath();c.moveTo(0,r);c.lineTo(0,r-(i%12===0?15:i%3===0?10:5));c.stroke();c.rotate(tau/48)
 }
 c.restore()
}
