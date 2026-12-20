import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { scene,Pt,V,tau,pi,abs,sin,cos,group,mesh,box,ball,ring,beam,cord,tube,bake,patch,air,wind,canvas,clamp,mix,finish } from './kit'
import { bicycle,grip,radius,crankLength } from './bicycle'
import { makeCape } from './songket'
import {gait,hipHeight,stepPose} from './stride'
const skin='#e59c61',dark='#432525',hair=finish('#291d22',.51),shirt='#fff2ca',teal='#1c3851',cuff='#355164',socks='#ffefca',leather=finish('#843d1d',.54),brass=finish('#f4b03e',.28,.78),red='#d91d15'
export const traveler=group(scene)
const body=group(traveler),jacket=group(body)
function soft(p:T.Group,c:string,x:number,y:number,z:number,w:number,h:number,d:number,r=.032){
 return mesh(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
}
function model(){
 // Coordinates in the torso's local frame, pivoting at the hips.
 ball(jacket,teal,0,.006,0,.217,.145,.166)
 tube(jacket,shirt,0,.286,0,.216,.19,.436,22).scale.z=.76
 ball(jacket,shirt,0,.466,0,.237,.095,.152,20)
 tube(jacket,teal,0,.098,0,.193,.211,.164,18).scale.z=.82
 tube(jacket,leather,0,.16,0,.196,.196,.049,22).scale.z=.82
 tube(jacket,skin,0,.565,0,.082,.086,.19,14)
 // Face, ears, bangs and layered black bob
 const head=group(jacket,0,.557,-.014)
 const face=group(head,0,-.557,0)
 head.scale.set(.78,.84,.78)
 head.rotation.x=.237
 ball(face,skin,0,.738,-.015,.204,.231,.194,28)
 ball(face,hair,0,.81,.03,.231,.228,.219,26)
 for(const s of [-1,1]){
  ball(face,skin,s*.194,.713,-.025,.042,.056,.037)
  ball(face,hair,s*.171,.744,-.116,.037,.124,.034).rotation.z=s*.13
  ball(face,hair,s*.072,.724,-.196,.018,.034,.012)
  ball(face,shirt,s*.071,.741,-.209,.006,.008,.004)
  ball(face,'#d87a4f',s*.106,.675,-.17,.037,.018,.011)
  cord(face,hair,[[s*.118,.791,-.168],[s*.084,.8,-.189],[s*.046,.8,-.211]],.007)
  for(let j=0;j<3;j++)ball(face,hair,s*(.048+j*.048),.872,-.16,.049,.102,.062).rotation.z=-.38
 }
 cord(face,'#99462c',[[-.039,.636,-.188],[0,.627,-.19],[.039,.636,-.188]],.005)
 for(let j=-7;j<=7;j++){
  const a=j*.193
  ball(face,j%3===0?'#382227':hair,.192*sin(a),.694+.012*cos(j*3),.19*cos(a)+.027,.063,.162,.046).rotation.z=sin(a)*.21
 }
 for(const s of [-1,1]){
  const a=group(face,s*.161,.568,.119);a.rotation.z=s*.29
  for(let i=0;i<5;i++)ball(a,hair,.017*(i%2?1:-1),-i*.048,0,.052-i*.003,.052,.058)
  ball(a,red,0,-.21,0,.046,.024,.046);ball(a,hair,0,-.26,0,.041,.056,.043)
 }
 // Woven straw hat with bound brim
 const hat=group(face,0,.857,0);hat.rotation.x=.068;hat.rotation.z=-.045
 const brim=(r:number,a:number)=>-.129*(r-.25)-.032*sin(8*r)+.04*sin(3*a+.1)*r
 mesh(hat,patch(84,18,(u,v)=>{const r=.13+.383*v,a=u*tau;return [r*cos(a),brim(r,a),r*sin(a)]}),'#ffc451')
 for(let i=0;i<11;i++){
  const r=.25+i*.026
  cord(hat,i===10?'#a56126':i%3?'#ed9d34':'#ffdf7b',Array.from({length:51},(_,j):Pt=>{
   const a=j*tau/50;return [r*cos(a),brim(r,a)+.003,r*sin(a)]
  }),i===10?.012:.0037,52,4)
 }
 tube(hat,'#eaa436',0,.076,0,.202,.268,.19,40)
 ball(hat,'#ffca63',0,.157,0,.214,.081,.214,32)
 for(let i=0;i<6;i++)ring(hat,i%2?'#eb982d':'#ffda6a',0,.075+i*.021,0,.242-i*.007,.006,pi*.5,0,48)
 tube(hat,red,0,.036,0,.245,.273,.083,40)
 ring(hat,'#8a211b',0,0,0,.273,.008,pi*.5,0,48)
 for(const s of [-1,1])ball(hat,red,.076*s,.037,.26,.091,.042,.031).rotation.z=s*.29
 ball(hat,'#951918',0,.034,.281,.04,.037,.031)
 for(const s of [-1,1]){
  cord(jacket,leather,[[.12*s,.137,-.13],[.153*s,.46,-.101],[.15*s,.535,0],[.155*s,.411,.138],[.128*s,.156,.126]],.024,14)
  soft(jacket,brass,.15*s,.356,-.113,.043,.05,.03,.008)
 }
 for(let i=0;i<4;i++){
  const collar=ring(jacket,i===1?'#a30c15':red,0,.48+i*.026,.016,.216-i*.022,.043,pi*.5+.068*i)
  collar.scale.y=.82
 }
 ball(jacket,brass,0,.458,-.188,.043,.043,.019)
 ball(jacket,'#088892',0,.458,-.204,.032,.032,.017)
 bake(jacket,true)
}
function limb(side:number,leg:boolean){
 const joint=group(leg?traveler:body,side*(leg?.114:.205),leg?.864:.451,0)
 const top=group(joint)
 const lower=group(joint,0,leg?-.387:-.299,0)
 const foot=group(lower,0,-.37,0)
 if(leg){
  ball(top,teal,0,-.131,0,.117,.245,.133)
  tube(top,teal,0,-.294,0,.111,.099,.171)
  tube(top,cuff,0,-.352,0,.111,.113,.083)
  ball(lower,skin,0,-.065,0,.074,.183,.079)
  tube(lower,skin,0,-.116,0,.072,.057,.228)
  tube(lower,socks,0,-.235,0,.07,.057,.179)
  tube(lower,'#fcdb98',0,-.18,0,.074,.074,.018)
  const shoe=group(foot,0,.37,0)
  ball(shoe,leather,0,-.365,-.035,.093,.114,.134)
  soft(shoe,dark,0,-.429,-.045,.177,.063,.263,.03)
  tube(shoe,'#633122',0,-.316,0,.094,.088,.108)
  tube(shoe,leather,0,-.274,0,.104,.097,.054)
  for(let i=0;i<3;i++)box(shoe,brass,0,-.31-i*.023,-.09-.019*i,.094,.011,.019)
 }else{
  ball(top,shirt,0,-.088,0,.098,.166,.11)
  tube(top,shirt,0,-.166,0,.099,.085,.158)
  tube(top,'#ffdfa1',0,-.222,0,.098,.103,.065)
  ball(top,skin,0,-.267,0,.064,.103,.063)
  beam(lower,skin,[0,0,0],[0,-.245,0],.063,.041,12)
  ball(lower,skin,0,-.281,0,.058,.075,.064)
  ball(lower,skin,-.033*side,-.265,-.044,.026,.04,.033)
  tube(lower,side===1?red:leather,0,-.213,0,.049,.054,.031)
 }
 bake(foot,true);bake(top,true);bake(lower,true)
 return {joint,lower,foot,side}
}
const legs=[limb(-1,true),limb(1,true)],arms=[limb(-1,false),limb(1,false)]
model()
const cape=makeCape(traveler)
const {bike,wheels,crank}=bicycle(traveler)
export type Mode='walk'|'bike'|'fly'
export const wauGrip:Pt=[.47,1.72,-.4]
let cycle=.82,rotation=0,phase=0
const down=V(0,-1,0)
const collar=V()
// Hoisted scratch math objects for zero-GC IK arm animation in the hot loop.
const _reach=V(),_axis=V(),_elbow=V(),_elbowDir=V(),_forearm=V()
const _invBodyQ=new T.Quaternion(),_invJointQ=new T.Quaternion()
export function pose(t:number,dt:number,mode:Mode,speed:number,heading:number,lean=0,pedaling=false,grade=0,sprint=0){
 const ride=mode==='bike',fly=mode==='fly'
 bike.visible=ride
 traveler.rotation.set(grade,heading,lean,'YXZ')
 if(ride){
  rotation-=dt*speed/radius
  if(pedaling)cycle-=dt*Math.min(13,speed*(1.25+sprint*.28))
  for(const w of wheels)w.rotation.x=rotation
  crank.rotation.x=cycle
 }
 const motion=gait(ride||fly?0:speed)
 const {move,run,rate}=motion
 phase=(phase+dt*rate)%1
 const pump=cos(tau*phase)*move
 const hip=ride?.985+sprint*.035*Math.abs(sin(cycle)):fly?.918:hipHeight(phase,motion)
 body.position.set(0,hip+.006*sin(t*2.7),ride?.132-sprint*.04:0)
 body.rotation.x=ride?-.32-sprint*.13:fly?-.23:-move*.06-run*(.28+.035*sin(phase*tau*2))
 body.rotation.y=pump*(.07+.105*run)
 jacket.rotation.z=.016*sin(t*1.8)+run*.047*sin(phase*tau)+sprint*.042*sin(cycle)
 for(const {side:s,joint,lower,foot} of legs){
  const stride=sin(cycle)*s
  joint.position.set(s*(ride?.155:.12),hip,ride?.139:0)
  if(fly){
   joint.rotation.set(-.39+.13*sin(t*2+s),0,s*.064)
   lower.rotation.x=-.29
   foot.rotation.x=0
  }else{
   const length=.387,shin=.37
   const step=ride?{height:.35+.108+crankLength*s*cos(cycle),ahead:.139-(crankLength*stride+.044),toe:.092*stride}:
    stepPose((phase+(s>0?0:.5))%1,motion)
   const drop=hip-step.height,ahead=step.ahead
   const bend=Math.acos(clamp((drop*drop+ahead*ahead-length*length-shin*shin)/(2*length*shin),-1,1))
   joint.rotation.set(Math.atan2(ahead,drop)+Math.atan2(shin*sin(bend),length+shin*cos(bend)),0,0)
   lower.rotation.x=-bend
   foot.rotation.x=bend-joint.rotation.x+step.toe
  }
 }
 _invBodyQ.copy(body.quaternion).invert()
 for(const {side:s,joint,lower} of arms){
  if(ride||fly){
   const [x,y,z]=fly?wauGrip:grip
   _reach.set(x*s,y,z).sub(body.position).applyQuaternion(_invBodyQ).sub(joint.position)
   const length=_reach.length()||.0001
   _axis.copy(_reach).divideScalar(length)
   if(fly)_elbow.set(.9*s,-1,.12)
   else _elbow.set(.238*s,-1,.54)
   _elbow.addScaledVector(_axis,-_axis.dot(_elbow)).normalize()
   const l=(.299**2-.281**2+length**2)/(2*length)
   _elbow.multiplyScalar(Math.sqrt(Math.max(0,.299**2-l*l))).addScaledVector(_axis,l)
   _elbowDir.copy(_elbow).normalize()
   joint.quaternion.setFromUnitVectors(down,_elbowDir)
   _forearm.copy(_reach).sub(_elbow).normalize()
   _invJointQ.copy(joint.quaternion).invert()
   lower.quaternion.setFromUnitVectors(down,_forearm).premultiply(_invJointQ)
  }else{
   joint.rotation.set(-pump*s*(.49+.43*run)-.64*run,0,s*(.16+.09*run+.035*sin(t*2.7)))
   lower.rotation.set(.13+move*.18+run*(1.12-.26*pump*s),0,0)
  }
 }
 collar.set(0,.514,.14).applyQuaternion(body.quaternion).add(body.position)
 cape(t,dt,speed,heading,lean,collar)
}
