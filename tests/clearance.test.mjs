import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {road,west,east,coast,bridges,path,roadDistance,clearOfRoad,lowClearance,tallClearance} from '../src/roads.ts'
import {clip} from '../src/visibility.ts'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} should equal ${b}`)

test('all bund roads, crossings and rounded cruise turns are in the exclusion zone',()=>{
 for(const lane of [road,west,east,coast]){
  for(let z=-232;z<232;z+=.375)near(roadDistance(lane(z),z),0)
 }
 for(const z of bridges)for(let x=-230;x<=115;x+=1.25)near(roadDistance(x,z),0)
 for(let i=1;i<path.length;i++){
  const p=path[i].clone().lerp(path[i-1],.41)
  near(roadDistance(p.x,p.z),0)
 }
})

test('distance projects onto the sloping segment between stations',()=>{
 const z=12.25,x=east(z),slope=2*(east(12.5)-east(12))
 const d=6/Math.hypot(slope,1)
 near(roadDistance(x+d,z-d*slope),6)
})

test('check the edge of a wind-swept canopy, including at cross roads',()=>{
 assert.ok(lowClearance>=4.5 && tallClearance>=8)
 const z=50+tallClearance+3
 near(roadDistance(-30,z),tallClearance+3)
 assert.ok(clearOfRoad(-30,z,3))
 assert.ok(!clearOfRoad(-30,z,3.01))
})

test('an orbit clips at the first overhang after terrain raises the eye',()=>{
 const player=new Vector3(1,2,3)
 const bounds=[
  {x:1,z:15,r:2,h:14,base:6},
  {x:1,z:10,r:1,h:10,base:6},
  {x:1,z:1,r:1,h:16}
 ]
 near(clip(player,bounds,0,1,17,5),17)
 near(clip(player,bounds,0,1,17,8),7-1-.78)
 near(clip(player,bounds,1,0,17,8),17)
})
