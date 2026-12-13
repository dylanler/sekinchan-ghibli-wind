import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Pt,group,mesh,box,ball,ring,beam,cord,tube,bake,finish,pi,tau,cos,sin,glow } from './kit'

const blue=finish('#089fa6',.27,.32), trim=finish('#76ebe1',.32,.4)
const silver=finish('#e3e1cd',.26,.84),bronze=finish('#e09a41',.32,.71)
const leather=finish('#8b401d',.52),espresso=finish('#50281e',.44),ink='#222128'
export const axle=.578, radius=.355, crankLength=.167
export const grip:Pt=[.311,1.129,-.444]

export function bicycle(parent:T.Object3D){
 const bike=group(parent),frame=group(bike),crank=group(bike,0,.35,0)
 const wheels:T.Group[]=[]
 for(const s of [-1,1]){
  const z=axle*s,wheel=group(bike,0,radius,z)
  wheels.push(wheel)
  ring(wheel,ink,0,0,0,.324,.031,0,pi*.5,64)
  ring(wheel,silver,0,0,0,.292,.012,0,pi*.5,64)
  for(const side of [-1,1]){
   ring(wheel,'#d8b686',.025*side,0,0,.313,.005,0,pi*.5,64)
   for(let i=0;i<14;i++){
    const a=(i+(side+1)*.25)*tau/14
    beam(wheel,silver,[.038*side,.029*cos(a+side*1.3),.029*sin(a+side*1.3)],[0,.29*cos(a),.29*sin(a)],.003,.003,4)
   }
  }
  beam(wheel,silver,[-.081,0,0],[.081,0,0],.032)
  beam(wheel,bronze,[0,.261,0],[0,.29,0],.008)
  bake(wheel,true)
  // Enamel mudguards, pinstriped along both edges.
  for(const i of [-1,0,1]){
   const arc:Pt[]=Array.from({length:27},(_,j)=>{
    const a=-1.13+j*.111
    const r=i===0?.393:.405
    return [i*.036,radius+r*cos(a),z+s*r*sin(a)]
   })
   cord(frame,i===0?blue:bronze,arc,i===0?.038:.005,32)
  }
  beam(frame,blue,[s*.071,.349,-axle],[s*.035,.875,-.46],.016,.026)
  beam(frame,blue,[s*.071,.349,axle],[s*.04,.814,.136],.015)
  beam(frame,blue,[s*.071,.349,axle],[s*.067,.349,0],.018)
  for(const dz of [-1,1])beam(frame,silver,[s*.064,.365,axle*dz],[s*.046,.515,(axle+.36)*dz],.008)
  beam(frame,silver,[s*.08,.352,axle],[s*.119,.786,.728],.012)
  beam(frame,silver,[s*.077,.352,axle],[s*.119,.786,.411],.012)
  // Oiled leather panniers, twin belts, brass rivets and buckles.
  const bag=group(frame,s*.174,.582,.608)
  function pie(c:string,x:number,y:number,z:number,w:number,h:number,d:number,r:number){
   mesh(bag,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
  }
  pie(espresso,0,0,0,.19,.338,.372,.037)
  pie(leather,s*.012,0,0,.193,.32,.379,.037)
  pie('#ac5627',s*.012,.11,0,.21,.137,.399,.034)
  for(const a of [-1,1]){
   pie(espresso,.115*s,.017,.119*a,.019,.29,.042,.008)
   pie(bronze,.124*s,.061,.119*a,.018,.062,.061,.007)
   pie(espresso,.13*s,.061,.119*a,.016,.041,.037,.006)
   box(bag,espresso,0,-.004,.193*a,.048,.319,.014)
   ball(bag,bronze,0,.052,.206*a,.014)
   ball(bag,bronze,0,-.079,.206*a,.01)
  }
  beam(crank,silver,[s*.096,0,0],[s*.096,s*crankLength,0],.015)
  beam(crank,ink,[s*.107,s*crankLength,0],[s*.197,s*crankLength,0],.025)
  beam(frame,espresso,[s*.25,grip[1],grip[2]],[s*.375,grip[1],grip[2]],.027)
  cord(frame,ink,[[s*.26,1.128,-.45],[s*.31,.967,-.602],[s*.21,.716,-.687],[s*.05,.71,-.535]],.0055,16)
 }
 ring(crank,bronze,.073,0,0,.102,.01,0,pi/2)
 for(let j=0;j<5;j++)beam(crank,silver,[.073,0,0],[.073,.101*cos(j*tau/5),.101*sin(j*tau/5)],.007)
 for(const s of [-1,1])beam(frame,ink,[.074,.35+s*.095,0],[.074,.35+s*.043,axle],.008)
 beam(frame,blue,[0,.35,0],[0,.891,.16],.03)
 beam(frame,blue,[0,.35,0],[0,.776,-.476],.03)
 beam(frame,blue,[0,.755,.11],[0,.819,-.472],.022)
 beam(frame,trim,[0,.774,.11],[0,.838,-.472],.006)
 beam(frame,blue,[0,.695,-.51],[0,.919,-.44],.037)
 beam(frame,silver,[0,.908,-.442],[0,1.095,-.41],.021)
 cord(frame,silver,[[-.31,1.13,-.444],[-.21,1.114,-.52],[0,1.088,-.41],[.21,1.114,-.52],[.31,1.13,-.444]],.018,22)
 ball(frame,bronze,.216,1.166,-.504,.045,.037,.045)
 ball(frame,espresso,0,.891,.151,.138,.051,.164)
 box(frame,blue,0,.79,.569,.241,.02,.515)
 ball(frame,espresso,0,.727,.967,.066,.066,.043)
 ball(frame,'#ff2316',0,.727,.996,.052,.051,.032)
 // Bed roll and straps on the luggage carrier.
 beam(frame,'#325065',[-.253,.893,.604],[.253,.893,.604],.101,.101,22)
 for(const s of [-1,1]){
  ring(frame,espresso,s*.17,.893,.604,.099,.014,0,pi/2)
  for(let k=1;k<4;k++)ring(frame,'#1d3545',s*.254,.893,.604,.025*k,.005,0,pi/2)
 }
 // Tapered rattan basket and dynamo headlight.
 const basket=group(frame,0,.84,-.69)
 for(let i=0;i<22;i++){
  const a=i*tau/22
  beam(basket,'#945323',[.162*cos(a),0,.116*sin(a)],[.22*cos(a),.228,.15*sin(a)],.008)
 }
 for(let i=0;i<13;i++){
  const r=ring(basket,['#f1b661','#cd8532','#dfa256'][i%3],0,.019*i,0,.162+.00485*i,i===12?.014:.009,pi/2)
  r.scale.y=.7
 }
 tube(basket,'#824521',0,.009,0,.163,.163,.019,20).scale.z=.7
 ball(frame,ink,0,.823,-.842,.078,.079,.083)
 ring(frame,bronze,0,.823,-.897,.063,.011)
 ball(frame,'#fff2c1',0,.823,-.914,.057,.057,.026)
 glow(frame,0,.823,-.951,'#ffb85c',.35,.6)
 bake(frame,true);bake(crank,true)
 return {bike,crank,wheels}
}
