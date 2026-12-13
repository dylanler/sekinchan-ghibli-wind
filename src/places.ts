import * as T from 'three'
import { scene,group,bake,glow,mesh,ball,cord,patch,tau,pi,sin,cos,air,animated,V,wind,Pt } from './kit'
import { floor,island,jettyZ,pier,road,ground,fieldSite } from './land'
import { wishX,wishZ } from './village'
import { night } from './sky'
export const spots=[
 {title:'Sawah Padi',name:'Paddy fields',x:0,z:0,yaw:-.09},
 {title:'Rumah Kampung Kayu',name:'Stilt house',x:12,z:-10,yaw:-.98},
 {title:'Pohon Harapan',name:'Wishing tree',x:wishX-10,z:wishZ+10,yaw:-.78},
 {title:'Pantai Redang',name:'Jetty & lighthouse',x:pier-12,z:jettyZ,yaw:-1.56},
 {title:'Bukit Wau',name:'Wau Bulan hilltop',x:-85,z:-86,yaw:-.38},
 {title:'Istana Awan',name:'Sky palace & kopitiam',x:island.x-2,z:island.z+18,yaw:.04}
]
export const player=V(0,ground(0,0),0)
const bugs=[
 [road(-15),-15],[12,-21],[road(-57),-57],[-3,-29],[5,-48],[-37,-17],[-76,-83],[-85,-93],[1,12],[23,50],[54,102],[110,-78],[wishX-4,wishZ-3],[pier+1,-150],[pier+20,-146],[120,39],[-31,30],[-58,3],[-88,91],[-21,-77],[33,-114,37],[20,-112,37],[55,-72],[10,-125]
]
const silk=[
 [road(-34),-34],[14,-19],[-21,-21],[-78,-86],[-90,-94],[wishX+2,wishZ+3],[wishX-3,wishZ-2],[pier+15,-150],[25,-112,37],[40,-115,37],[-19,29],[4,46]
]
export const items=[...bugs,...silk].map(([x,z,h],i)=>{
 // Keep route pickups reachable from the saddle, with their glow well
 // outside the camera corridor. The map follows the visible position.
 const trigger=V(x,h??floor(x,z)+1.13,z)
 const site=fieldSite(x,z,.8)
 const pos=V(site.x,h??floor(site.x,site.z)+1.13,site.z)
 return {pos,trigger,taken:false,silk:i>=bugs.length,obj:group(scene,pos.x,pos.y,pos.z)}
})
export const totals=[bugs.length,silk.length],count=[0,0]
const pearl=new T.MeshBasicMaterial({color:new T.Color('#fff073').multiplyScalar(6.5)})
export function makeTreasures(){
 for(const [i,{pos,obj,silk}] of items.entries()){
  if(silk){
   const tag=group(obj)
   for(const s of [-1,1]){
    cord(tag,'#f92214',[[0,0,0],[s*.18,.146,0],[s*.208,-.019,0],[0,0,0]],.036)
    mesh(tag,patch(1,12,(u,v)=>[s*(v*.124+.076*sin(v*5.4))+(u-.5)*.09,-v*(.54+s*.09),v*v*.24]),'#fb2815')
   }
   ball(tag,'#ffca42',0,0,.05,.064)
   bake(tag);glow(obj,0,0,0,'#ff8838',1.12,.76)
  }else{
   ball(obj,pearl,0,0,0,.074)
   for(let s=0;s<4;s++){
    const a=ball(obj,pearl,s%2?.065:-.065,s<2?.064:-.028,0,.024,s<2?.078:.047,.014)
    a.rotation.z=(s%2?-1:1)*(s<2?.78:-1.22)
   }
   glow(obj,0,0,0,'#ffca18',1.44);glow(obj,0,0,0,'#fff83a',.75)
  }
 }
}
export function gather(t:number,receive:(msg:string)=>void){
 for(const [i,item] of items.entries()){
  if(item.taken)continue
  const {pos,obj,silk}=item
  const distance=Math.min(player.distanceToSquared(pos),player.distanceToSquared(item.trigger))
  obj.visible=distance<157
  if(!obj.visible)continue
  obj.scale.setScalar(Math.min(1,(157-distance)/62))
  obj.rotation.y=sin(t*1.48+i)*.87
  obj.position.y=pos.y+.133*sin(i+t*2.04)
  if(distance<4.6){
   item.taken=true;obj.visible=false
   count[Number(silk)]++
   receive(count[0]+count[1]===items.length?'All wishes gathered':silk?'+1  Wishing Ribbon':'+1  Kunang-Kunang')
  }
 }
}
