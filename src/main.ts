import {followCamera} from './camera'
import {wake} from './visibility'
import {axle} from './bicycle'
import {hibiscus} from './flowers'
import {ducks} from './ducks'
import {ride,delta} from './ride'
import {walkSpeed,runSpeed} from './stride'
import {plantReeds,updateReeds} from './reeds'
import * as T from 'three'
import {scene,V,time,animated,sin,cos,pi,wind,solids,clamp,mix,mesh,glowMap} from './kit'
import {makeLand,updateTerrain,floor,ground,island} from './land'
import {village} from './village'
import {plantTrees} from './trees'
import {updateGrass,plantFields} from './grass'
import {createPipeline} from './render'
import {followLight,night,monsoon} from './sky'
import {traveler,pose,type Mode} from './traveler'
import {glider,makeKites,birds} from './kites'
import {player,spots,makeTreasures,gather} from './places'
import {initHUD,keys,paused,clickWorld,stick,toast,updateHUD,updateMap,refreshWeather,setWeatherSync,toggleHUD} from './ui'
import {music,chime,ringBell,playWhoosh,setAmbientState,duckSound} from './sound'
import {initEasterEggs,updateEasterEggs,triggerBellReaction,setEggToast} from './easterEggs'
import {initStudio} from './studio'

const screen=document.querySelector<HTMLCanvasElement>('#game')!
const probe=document.createElement('canvas').getContext('webgl2')!
const debug=probe.getExtension('WEBGL_debug_renderer_info')
const software=!!debug&&/swiftshader|llvmpipe/i.test(probe.getParameter(debug.UNMASKED_RENDERER_WEBGL))
probe.getExtension('WEBGL_lose_context')?.loseContext()
const renderer=new T.WebGLRenderer({canvas:screen,antialias:true,powerPreference:'high-performance'})
const gpu=renderer.getContext() as WebGL2RenderingContext
let frameFence:WebGLSync|null=null
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const camera=new T.PerspectiveCamera(60,innerWidth/innerHeight,.085,1250)
const follow=followCamera(camera)
const pipeline=createPipeline(renderer,camera,software)
let zoom=1
function onPipelineResize(){
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
 pipeline.resize()
}

const startPitch=0
let mode:Mode='bike',yaw=spots[0].yaw,heading=-.28,pitch=startPitch,lift=0,viewFlight=0,landAs:Mode='walk',falling=false
let speed=0,angleX=0,angleY=0,dragged=false
let here=0,freeLook=0,cinemaTime=0,grade=0
const velocity=V(),direction=V()
const contact=mesh(scene,new T.PlaneGeometry(1.08,2.39).rotateX(-pi*.5),new T.MeshBasicMaterial({map:glowMap,color:'#3b1a0c',transparent:true,depthWrite:false}),0,0,0,false)

function capturePhoto(){
 pipeline.render()
 screen.toBlob(blob=>{
  if(!blob)return
  const link=document.createElement('a')
  link.download='Sekinchan-'+Date.now()+'.png';link.href=URL.createObjectURL(blob)
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
  toast('Photo saved')
 },'image/png')
}

function doRingBell(){
 ringBell()
 follow.impulse(.35)
 triggerBellReaction(player)
 toast('Kring-kring! ✦')
}

const studio=initStudio({
 renderer,
 software,
 onResize:onPipelineResize,
 setGrade:pipeline.setGrade,
 setFovOffset:follow.setFovOffset,
 onMoodChange:()=>refreshWeather(),
 onTogglePhoto:()=>toggleHUD(),
 onCapture:capturePhoto,
 onRingBell:doRingBell
})

function resize(){
 studio.applyDpr()
}
window.addEventListener('resize',resize)
setWeatherSync(()=>studio.syncMoodButtons())

function toggle(next:Mode,direct=false){
 if(mode==='fly'){
  if(next==='fly')falling=!falling
  else{falling=true;landAs=next}
  if(!falling){
   lift=Math.max(1,player.y-floor(player.x,player.z,player.y))
   playWhoosh(.65)
   follow.impulse(.6)
  }
 }else{
  if(direct&&mode===next)return
  ride.reset();grade=cinemaTime=0;velocity.setScalar(0);speed=0
  if(next==='fly'){
   landAs=mode;mode='fly';lift=6;falling=false
   playWhoosh(1)
   follow.impulse(1.1)
  }else mode=next===mode?'walk':next
 }
 updateHUD(mode,falling,landAs)
}
function travel(index:number){
 follow.reset()
 const s=spots[index]
 yaw=s.yaw;heading=yaw;pitch=[startPitch,-.025,-.085,-.16,-.079,-.15][index];zoom=index===5?1.4:1
 player.set(s.x,floor(s.x,s.z,index===5?island.y:0),s.z)
 ride.reset();lift=0;freeLook=grade=cinemaTime=0;mode=index?'walk':'bike';if(index===0)heading=-.28;falling=false;viewFlight=0;velocity.set(0,0,0);speed=0;here=index
 updateHUD(mode);toast(s.title)
}
initHUD(toggle,travel,()=>{
 if(mode!=='bike')return
 ride.cruise=!ride.cruise
 toast(ride.cruise?'Cruise on':'Cruise off')
},()=>{
 if(mode!=='bike')return
 ride.cinema=!ride.cinema;freeLook=0;cinemaTime=ride.cinema?0:1
},capturePhoto,()=>{
 ride.cinema=false;freeLook=cinemaTime=0;pitch=startPitch;zoom=1
 if(mode==='bike'&&speed<.09)yaw=here===0?spots[0].yaw:heading
 toast(follow.cycle())
},()=>{
 keys.clear();stick.x=stick.z=0
 ride.distance=0;travel(0);toast('Ride reset')
},doRingBell,()=>studio.toggle())

setEggToast(toast)

screen.addEventListener('pointerdown',e=>{
 screen.setPointerCapture(e.pointerId);angleX=e.clientX;angleY=e.clientY;dragged=false
})
screen.addEventListener('pointermove',e=>{
 if(paused||!screen.hasPointerCapture(e.pointerId))return
 if(Math.hypot(e.clientX-angleX,e.clientY-angleY)>1)dragged=true
 if(dragged){ride.cinema=false;cinemaTime=0;freeLook=2.6}
 yaw-=(e.clientX-angleX)*.005
 const flying=mode==='fly'
 pitch=clamp(pitch+(e.clientY-angleY)*(flying?.003:.00118),-.18,flying?.67:.32)
 angleX=e.clientX;angleY=e.clientY
})
screen.addEventListener('pointerup',()=>{if(!dragged)clickWorld()})
screen.addEventListener('wheel',e=>{zoom=clamp(zoom+e.deltaY*.0008,.69,1.62)},{passive:true})

function move(dt:number){
 const fly=mode==='fly',bike=mode==='bike'
 const key=(...codes:string[])=>Number(codes.some(c=>keys.has(c)))
 const fast=key('ShiftLeft','ShiftRight'),down=key('ControlLeft','ControlRight','KeyZ')
 const orbit=key('KeyQ')-key('KeyE')
 if(orbit){freeLook=2.6;ride.cinema=false;yaw+=orbit*dt*1.7}
 const x=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+stick.x
 const brake=Math.max(key('KeyS','ArrowDown'),stick.z)
 const pedal=Math.max(key('KeyW','ArrowUp'),-stick.z)
 const z=brake-pedal
 if(bike){
  heading=ride.step(dt,player.x,player.z,heading,clamp(x,-1,1),pedal,brake,fast)
  speed=ride.speed
  velocity.set(-sin(heading)*speed,0,-cos(heading)*speed)
  if(ride.cinema){
   cinemaTime+=dt
   const orbitAngle=1.57+.58*cinemaTime
   yaw+=delta(heading+orbitAngle,yaw)*(1-Math.exp(-dt*3.35))
   pitch=mix(pitch,.026+.044*cos(cinemaTime*.82),1-Math.exp(-dt*3))
  }else if(freeLook<=0&&(speed>.09||x||cinemaTime>0)){
   yaw+=delta(heading,yaw)*(1-Math.exp(-dt*3.2))
   pitch=mix(pitch,startPitch,1-Math.exp(-dt*3))
  }else if(speed>.08)freeLook-=dt
 }else{
  direction.set(cos(yaw)*x+sin(yaw)*z,0,cos(yaw)*z-sin(yaw)*x).clampLength(0,1)
  direction.multiplyScalar(fly?13.5+fast*8.5:fast?runSpeed:walkSpeed)
  velocity.lerp(direction,1-Math.exp(-dt*(fly?3.8:13)))
  speed=velocity.length()
  if(speed>.06)heading+=delta(Math.atan2(-velocity.x,-velocity.z),heading)*(1-Math.exp(-dt*(fly?5:12)))
 }
 const oldX=player.x,oldZ=player.z
 player.addScaledVector(velocity,dt)
 // Seamless endless horizon wrap instead of invisible boundary walls.
 let wrapX=0,wrapZ=0
 if(player.x<-216)wrapX=424
 else if(player.x>208)wrapX=-424
 if(player.z<-216)wrapZ=432
 else if(player.z>216)wrapZ=-432
 if(wrapX||wrapZ){
  player.x+=wrapX;player.z+=wrapZ
  camera.position.x+=wrapX;camera.position.z+=wrapZ
 }
 for(const s of solids){
  if(player.y>s.h||s.base!==undefined&&player.y+1.9<s.base)continue
  const dx=player.x-s.x,dz=player.z-s.z,r=s.r+.26
  if(dx*dx+dz*dz<r*r){
   const d=Math.hypot(dx,dz)||1
   player.x=s.x+dx*r/d;player.z=s.z+dz*r/d
  }
 }
 if(bike){
  const travelDist=Math.hypot(player.x-(oldX+wrapX),player.z-(oldZ+wrapZ))
  ride.distance+=travelDist
 }
 // Smooth rider wake vector (vx, speed, vz) so rice paddy stalks part and sway naturally.
 const wakeLerp=1-Math.exp(-dt*7.5)
 wake.x=mix(wake.x,velocity.x,wakeLerp)
 wake.z=mix(wake.z,velocity.z,wakeLerp)
 wake.y=mix(wake.y,speed,wakeLerp)
 const y=floor(player.x,player.z,player.y)
 if(fly){
  if(falling){
   player.y=Math.max(y,player.y-dt*12)
   if(player.y<=y+.025){
    mode=landAs;falling=false
    velocity.clampLength(0,mode==='bike'?0:fast?runSpeed:walkSpeed)
    speed=velocity.length();updateHUD(mode)
    follow.impulse(-.85)
   }
  }else{
   lift=clamp(lift+(fast-down)*dt*10,1.25,73)
   const dest=clamp(lift+Math.max(0,ground(player.x,player.z)),y+1.23,83)
   player.y+=clamp((dest-player.y)*dt*2.36,-11*dt,13*dt)
   player.y=Math.max(y+.45,player.y)
  }
 }else {
  if(player.y-y>3){mode='fly';falling=true;landAs=bike?'bike':'walk';updateHUD(mode,falling,landAs)}
  else if(bike){
   const dx=sin(heading)*axle,dz=cos(heading)*axle
   const front=floor(player.x-dx,player.z-dz,player.y),rear=floor(player.x+dx,player.z+dz,player.y)
   grade=mix(grade,Math.atan2(front-rear,2*axle),1-Math.exp(-dt*16))
   player.y=mix(player.y,(front+rear)*.5,1-Math.exp(-dt*32))
  }else player.y=mix(player.y,y,1-Math.exp(-dt*27))
 }
 viewFlight=mix(viewFlight,fly?1:0,1-Math.exp(-dt*4.4))
}
function animatePlayer(dt:number){
 const fly=mode==='fly',bike=mode==='bike'
 const y=floor(player.x,player.z,player.y)
 traveler.position.copy(player)
 if(fly)traveler.position.y+=sin(time.value*1.66)*.091
 pose(time.value,dt,mode,speed,heading,ride.lean,ride.pedaling,bike?grade:0,bike?ride.sprint:0)
 glider.visible=mode==='fly'
 ;(contact.material as T.MeshBasicMaterial).opacity=.72*clamp(1-(player.y-y)/3)
 contact.position.set(player.x,y+.036,player.z)
 contact.rotation.set(bike?grade:0,heading,0,'YXZ')
 const foundSpot=spots.findIndex(s=>Math.hypot(s.x-player.x,s.z-player.z)<10&&(s!==spots[5]||player.y>19))
 if(foundSpot!==here){if(foundSpot!==-1)toast(spots[foundSpot].title);here=foundSpot}
 gather(time.value,msg=>{toast(msg);chime();follow.impulse(.4)})
 updateEasterEggs(player,mode,ride.distance,boost=>{
  if(mode==='fly'&&!falling){
   lift=clamp(lift+boost*dt,1.25,73)
   follow.impulse(.12)
  }
 })
}
function view(dt:number){
 if(mode!=='fly')pitch=Math.min(pitch,.32+.35*viewFlight)
 const slope=mode==='bike'?clamp(grade,-.075,.075)*cos(heading-yaw):0
 const drift=ride.cinema?.045*sin(cinemaTime*.79):0
 follow.update(dt,yaw,pitch-slope,zoom+drift,viewFlight,speed)
 followLight(player)
 updateGrass(camera.position)
 updateReeds(camera.position)
 updateTerrain(camera.position)
 updateMap(heading)
}

let last=0,tabHidden=false
document.addEventListener('visibilitychange',()=>{
 tabHidden=document.hidden
 duckSound(tabHidden)
 if(!tabHidden)last=performance.now()
})
window.addEventListener('beforeunload',()=>{
 pipeline.dispose()
 renderer.dispose()
})

function frame(now:number){
 requestAnimationFrame(frame)
 if(paused||tabHidden){last=now;return}
 const rawMs=now-last
 const dt=clamp(rawMs*.001,.001,.05);last=now;time.value+=dt
 // Small movement steps keep collision and steering stable during slow frames.
 const steps=Math.ceil(dt*60)
 for(let i=0;i<steps;i++)move(dt/steps)
 for(const fn of animated)fn(time.value,dt)
 animatePlayer(dt)
 setAmbientState(night.value,monsoon.value)
 music(wind.value,clamp((player.x-86)/55),ride.speed,ride.pedaling)
 view(dt)
 if(frameFence){
  if(gpu.clientWaitSync(frameFence,0,0)===gpu.TIMEOUT_EXPIRED)return
  gpu.deleteSync(frameFence);frameFence=null
 }
 pipeline.render()
 const stats=pipeline.getStats()
 studio.tick(rawMs,dt,stats.calls,stats.triangles)
 if(software){frameFence=gpu.fenceSync(gpu.SYNC_GPU_COMMANDS_COMPLETE,0);gpu.flush()}
}
T.DefaultLoadingManager.onLoad=()=>{
 makeLand();village();plantTrees();makeKites();birds();ducks();makeTreasures();initEasterEggs()
 scene.traverse(o=>{
  if((o instanceof T.Mesh&&o.geometry.hasAttribute('path'))||o===contact)return
  // Fine details below the resolution of the mirror need only the main view.
  if(o instanceof T.Mesh&&o.geometry.attributes.surface&&o.parent?.parent===traveler)return
  o.layers.enable(1)
 })
 plantFields();hibiscus();plantReeds()

 last=performance.now()
 requestAnimationFrame(frame)
 document.getElementById('loading')?.remove()
}
