import {clearOfRoad} from './roads'
import {abs,cos,sin,max,min} from './kit'

// Shared footprints keep the map, building pads and planting exclusions aligned.
type Site=[x:number,z:number,yaw:number,scale:number]
// Enclose the veranda, stairs and roof overhang, including at rotated sites.
export const houseRadius=7,shedRadius=3.65
function sites(radius:number,proposals:Site[]){
 return proposals.filter(([x,z,,size])=>clearOfRoad(x,z,size*radius))
}
export const homes=sites(houseRadius,[
 [30,-22,-.53,1.13],[-32,-57,.9,.83],[-23,-59,.23,.67],[-26,26,2,.85],
 [46,-59,-.75,.67],[33,-57,-.3,.84],[43,-27,-.7,.75],[-24,34,.11,.72],
 [-41,5,1.2,.9],[98,30,0,1.3],[94,-27,0,.8],[112,-135,-.9,.74],
 [-17,-68,.63,.9],[-24,-101,.71,1.1],[22,88,-1.82,.94],[39,99,2,.94]
])
export const sheds=sites(shedRadius,[
 [24,-8,-.51,1.12],[53,19,-1.85,.9],[-34,-8,.36,1.1],[-27,67,.2,.84],
 [33,-71,-.61,.92],[49,36,-.62,1],[110,-61,-.87,.8],[-67,-124,1,.93]
])
const plots=[...homes,...sheds].map(([x,z,yaw,size],i)=>({
 x,z,c:cos(yaw),s:sin(yaw),w:size*(i<homes.length?4.5:2.51),h:size*(i<homes.length?4.2:1.92)
}))
export function yard(x:number,z:number){
 let distance=10
 for(const p of plots){
  const dx=x-p.x,dz=z-p.z
  if(abs(dx)>10||abs(dz)>10)continue
  distance=min(distance,max(abs(p.c*dx-p.s*dz)-p.w,abs(p.s*dx+p.c*dz)-p.h))
 }
 return distance
}
