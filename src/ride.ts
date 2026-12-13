import {clamp,mix,sin,cos} from './kit'
import {track,path,fraction} from './roads'

const n=path.length-1
export const delta=(a:number,b:number)=>Math.atan2(sin(a-b),cos(a-b))

function guide(x:number,z:number,yaw:number,speed:number,cruise:boolean){
 let closest=cruise?16:3.55,index=-1,along=0
 for(let i=0;i<n;i++){
  const a=path[i],b=path[i+1],f=fraction(x,z,a,b)
  const d=(mix(a.x,b.x,f)-x)**2+(mix(a.z,b.z,f)-z)**2
  if(d<closest){closest=d;index=i;along=f}
 }
 if(index<0)return 0
 const a=path[index],b=path[(index+1)%n]
 const forward=(a.x-b.x)*sin(yaw)+(a.z-b.z)*cos(yaw)
 if(!cruise&&Math.abs(forward)<.32)return 0
 const dir=forward>0?1:-1
 // Continuous lookahead avoids half-metre steering jumps on a bend.
 const aim=(index+along+dir*(4+speed*.57)+n)%n,j=Math.floor(aim)
 const u=mix(path[j].x,path[j+1].x,aim-j),v=mix(path[j].z,path[j+1].z,aim-j)
 return clamp(2.25*delta(Math.atan2(x-u,z-v),yaw)*(speed+.8)/(2+speed*.28),-2.68,2.68)
}
export const ride={
 cruise:false,cinema:false,speed:0,distance:0,lean:0,pedaling:false,
 reset(){
  this.cruise=this.cinema=this.pedaling=false
  this.speed=this.lean=0
 },
 step(dt:number,x:number,z:number,yaw:number,steer:number,pedal:number,brake:number){
  if(brake>.05)this.cruise=false
  this.pedaling=brake<=.05&&(pedal>.05||this.cruise)
  const offRoad=track(x,z)>.08
  const target=offRoad?5.6:pedal>.05?12.1:9.8
  const acceleration=brake>.05?-9.3*brake:this.pedaling?clamp((target-this.speed)*1.18,-6,3.85):-.56-.009*this.speed**2
  this.speed=clamp(this.speed+dt*acceleration,0,12.1)
  let rate=0
  if(Math.abs(steer)>.08)rate=-steer*(1.65-.064*this.speed)
  else if(this.speed>.08)rate=guide(x,z,yaw,this.speed,this.cruise)
  this.lean=mix(this.lean,clamp(rate*this.speed*.032,-.32,.32),1-Math.exp(-dt*5.8))
  return yaw+rate*dt
 }
}
