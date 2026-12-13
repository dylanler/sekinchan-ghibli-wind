import {CatmullRomCurve3,Vector3} from 'three'

const {abs,sin,cos,min,max}=Math
export const shore=(z:number)=>142+10*sin(z*.051)+6*cos(z*.086)
export const bridges=[-217,-150,-84,-42,50,117,184]
export const jettyZ=-150,pier=shore(jettyZ)
export function cross(z:number){
 let d=Infinity
 for(const crossing of bridges)d=min(d,abs(z-crossing))
 return d
}

// Terrain, map, steering and planting all use the same connected line segments.
// Use half-metre stations across the entire playable map, including bends.
const lines:Vector3[][]=[]
function lane(fn:(z:number)=>number){
 const points=Array.from({length:1201},(_,i)=>new Vector3(fn(i/2-300),0,i/2-300))
 lines.push(points)
 return (z:number)=>{
  const u=(z+300)*2,i=Math.floor(u)
  if(i<0||i>=points.length-1)return fn(z)
  return points[i].x+(points[i+1].x-points[i].x)*(u-i)
 }
}
export const road=lane(z=>{
 const t=min(1,max(0,(abs(z)-45)/75))
 return -4.4*sin(z*.092)+1.52*(1-cos(z*.171))+.94*sin(z*.164)+t*t*(3-2*t)*8*sin(z*.036)
})
export const west=lane(z=>-56-4*sin(z*.065))
export const east=lane(z=>62+7*cos(z*.03))
export const coast=lane(z=>shore(z)-12)
export const track=(x:number,z:number)=>min(abs(x-road(z))-2.05,cross(z)-1.48,abs(x-west(z))-1.82,abs(x-east(z))-1.5,abs(x-coast(z))-1.32)
for(const z of bridges){
 const end=z===jettyZ?pier+6:shore(z)
 lines.push([new Vector3(-300,0,z),new Vector3(end,0,z)])
}

// Include the rounded corners where the cruise spline cuts across a junction.
const control:Vector3[]=[]
function point(x:number,z:number){control.push(new Vector3(x,0,z))}
for(let z=180;z>=-213;z-=3)point(road(z),z)
point(road(-217)-1,-216.2)
for(let x=road(-217)-4;x>west(-217)+3;x-=3)point(x,-217)
point(west(-217)+1,-216.2)
for(let z=-213;z<=180;z+=3)point(west(z),z)
point(west(184)+1,183.4)
for(let x=west(184)+4;x<road(184)-3;x+=3)point(x,184)
point(road(184)-1,183.4)
const circuit=new CatmullRomCurve3(control,true)
circuit.arcLengthDivisions=4096
export const path=circuit.getSpacedPoints(Math.ceil(circuit.getLength()*2))
lines.push(path)

// Orthogonal projection, clamped to the ends of the actual road segment.
export function fraction(x:number,z:number,a:Vector3,b:Vector3){
 const u=b.x-a.x,v=b.z-a.z
 return max(0,min(1,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v)))
}

// Build once. Pruning whole runs by their bounding boxes keeps the million
// individual rice plants affordable without approximating by the nearest knot.
type Nearest=(x:number,z:number,best:number)=>number
function index(points:Vector3[],start=0,end=points.length-1):Nearest{
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 for(let i=start;i<=end;i++){
  const {x,z}=points[i]
  left=min(left,x);right=max(right,x);top=min(top,z);bottom=max(bottom,z)
 }
 const mid=(start+end)>>1,ascending=points[end].z>points[start].z
 const children=end-start>6?[index(points,start,mid),index(points,mid,end)]:null
 return function nearest(x:number,z:number,best:number):number{
  const dx=max(left-x,0,x-right),dz=max(top-z,0,z-bottom)
  if(dx*dx+dz*dz>=best)return best
  if(children){
   const first=+((z>points[mid].z)===ascending)
   return children[1-first](x,z,children[first](x,z,best))
  }
  for(let i=start;i<end;i++){
   const a=points[i],b=points[i+1],u=b.x-a.x,v=b.z-a.z
   const s=x-a.x,t=z-a.z,f=fraction(x,z,a,b)
   best=min(best,(s-u*f)**2+(t-v*f)**2)
  }
  return best
 }
}
const runs=lines.map(points=>index(points))
export function roadDistance(x:number,z:number){
 // Any point on a lane supplies an initial upper bound for the search.
 let best=min(abs(x-road(z)),abs(x-west(z)),abs(x-east(z)),abs(x-coast(z)))**2
 for(const nearest of runs)best=nearest(x,z,best)
 return Math.sqrt(best)
}

// Distances are to the OUTSIDE of the wind-swept footprint, in world units.
export const lowClearance=4.6,tallClearance=8.5
export const clearOfRoad=(x:number,z:number,radius:number)=>roadDistance(x,z)>=tallClearance+radius
