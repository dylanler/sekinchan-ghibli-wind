import * as T from 'three'
import {scene,group,box,ball,tube,cord,bake,glow,mesh,patch,canvas,sin,cos,pi,tau,animated,V,wind,air,finish,glowMap} from './kit'
import {ground,fieldSite,island,pier,jettyZ} from './land'
import {homes} from './farms'
import {night} from './sky'
import {kite} from './kites'
import {playEasterEgg,playMeow,playThermal} from './sound'

export interface EasterEggDef{
 id:string
 title:string
 hint:string
 toastText:string
}

export const EASTER_EGGS:EasterEggDef[]=[
 {
  id:'kucing-oren',
  title:'Kucing Oren di Tangga',
  hint:'Visit the wooden veranda of Rumah Kampung Kayu or ring your bell (T) nearby.',
  toastText:'✦ Kucing Oren Found — "Meow!" Kampung tabby purring on the veranda'
 },
 {
  id:'lori-milo',
  title:'Lori Milo Sekinchan',
  hint:'Spot the iconic green Milo van parked along the paddy verge near the village.',
  toastText:'✦ Lori Milo Sekinchan — Ice-cold Milo Ais Kaw served fresh!'
 },
 {
  id:'kopitiam-awan',
  title:'Teh Tarik Kopitiam Awan',
  hint:'Soar up to the floating Istana Awan sky island and visit the kopitiam counter.',
  toastText:'✦ Kopitiam Awan — "Teh Tarik Kurang Manis, Boss!" above the clouds'
 },
 {
  id:'rumah-api',
  title:'Penjaga Rumah Api',
  hint:'Cycle to Pantai Redang Lighthouse or ring your bell (T) beside the pier.',
  toastText:'✦ Penjaga Rumah Api — Golden Pantai Redang beacon swept the straits!'
 },
 {
  id:'wau-emas',
  title:'Legenda Wau Bulan Emas',
  hint:'Glide above 45m, ride 1.0 km, or type W-A-U to summon the Golden Wau.',
  toastText:'✦ Legenda Wau Bulan Emas — Blessed by the golden Sekinchan monsoon!'
 }
]

const STORAGE_KEY='sekinchan_studio_eggs_v1'
const found=new Set<string>()
const listeners=new Set<()=>void>()

try{
 const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]')
 if(Array.isArray(saved))for(const id of saved)if(typeof id==='string')found.add(id)
}catch{}

export function getEggCount(){return found.size}
export function isEggFound(id:string){return found.has(id)}
export function onEggChange(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn)}}

let notifyToast:(msg:string)=>void=()=>{}
export function setEggToast(fn:(msg:string)=>void){notifyToast=fn}

function unlock(id:string){
 if(found.has(id))return false
 const def=EASTER_EGGS.find(e=>e.id===id)
 if(!def)return false
 found.add(id)
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify([...found]))}catch{}
 playEasterEgg()
 notifyToast(def.toastText)
 for(const fn of listeners)fn()
 return true
}

const catPos=V()
const miloPos=V()
const kopitiamPos=V(island.x-8,island.y+1,island.z+14)
const lighthousePos=V(pier+20,1.2,jettyZ)
let catHop=0
let beaconFlare=0
let goldenWauTimer=0
let goldenWauGroup:T.Group|null=null
let codeBuf=''

// 6 glowing thermal updraft columns across Sekinchan for joyous Wau Bulan soaring!
const thermals:{x:number,z:number,y:number,r:number,mesh:T.Mesh}[]=[]
let thermalCooldown=0

export function initEasterEggs(){
 // 1. KUCING OREN on the hero Rumah Kampung Kayu veranda steps (homes[0]).
 const [hx,hz,hry,hs]=homes[0]??[30,-22,-.53,1.13]
 const hy=ground(hx,hz)
 const catRig=group(scene,hx,hy,hz,hry)
 catRig.scale.setScalar(hs)
 const cat=group(catRig,1.35,1.52,3.72,-.32)
 const ginger=finish('#e67b2e',.86),cream='#fff1d2',nose='#d86b66',collarCol='#d9231f',bellGold=finish('#ffd14a',.25,.8)
 ball(cat,ginger,0,.17,0,.155,.14,.23,14) // body
 ball(cat,cream,0,.13,-.15,.10,.10,.11,10) // chest fluff
 ball(cat,ginger,0,.31,-.19,.125,.118,.125,14) // head
 ball(cat,cream,0,.28,-.28,.062,.048,.055,10) // muzzle
 ball(cat,nose,0,.295,-.325,.018,.014,.014,8)
 for(const s of [-1,1]){
  ball(cat,ginger,s*.075,.41,-.18,.038,.068,.032,8).rotation.z=-s*.22 // ears
  ball(cat,'#251b18',s*.046,.32,-.295,.016,.02,.012,8) // eyes
  ball(cat,cream,s*.065,.05,-.13,.045,.052,.058,8) // front paws
  ball(cat,ginger,s*.085,.07,.10,.058,.065,.072,8) // haunches
 }
 tube(cat,collarCol,0,.24,-.14,.095,.098,.032,12)
 ball(cat,bellGold,0,.21,-.23,.028,.028,.028,10)
 bake(cat)
 const tail=group(cat,0,.20,.20)
 cord(tail,ginger,[[0,0,0],[0,.14,.14],[.02,.28,.11],[.05,.36,.04]],.032,10,6)
 bake(tail)
 catRig.updateWorldMatrix(true,true)
 cat.getWorldPosition(catPos)

 // 2. LORI MILO SEKINCHAN — iconic green Malaysian Milo van on a clear dry field verge.
 const site=fieldSite(18,-36,3.4)
 const my=ground(site.x,site.z)
 miloPos.set(site.x,my+1,site.z)
 const van=group(scene,site.x,my,site.z,.42)
 const miloGreen=finish('#00763a',.42,.18),miloDark=finish('#004f26',.52,.15),miloGold=finish('#f5be35',.35,.22),white='#faf4e3',tire='#232426',glass=finish('#1e3d4c',.14,.4)
 // Chassis + cargo box
 box(van,miloGreen,0,1.25,-.2,2.05,1.65,3.55)
 box(van,miloGreen,0,1.02,2.15,1.98,1.18,1.25) // cab
 box(van,glass,0,1.32,2.62,1.82,.56,.44) // windshield
 box(van,white,0,.62,.4,2.10,.26,4.78) // lower white stripe
 box(van,miloGold,0,.84,.4,2.11,.08,4.78) // gold pinstripe
 box(van,miloDark,0,2.10,-.2,2.08,.10,3.60) // roof rack trim
 // Open serving hatch & striped awning on the right side
 const awning=group(van,1.06,1.88,-.25);awning.rotation.z=-.38
 box(awning,miloGreen,.48,0,0,1.02,.06,2.35)
 box(awning,miloGold,.95,-.02,0,.10,.09,2.38)
 box(van,'#2b1e16',.96,1.06,-.25,.24,.08,2.15) // serving counter
 // Iconic paper Milo cups on the counter!
 for(let i=-2;i<=2;i++)tube(van,miloGreen,1.04,1.18,-.25+i*.34,.055,.042,.16,8)
 // Wheels
 for(const sx of [-.98,.98])for(const sz of [-1.25,1.72]){
  const w=tube(van,tire,sx,.38,sz,.38,.38,.26,14)
  w.rotation.z=pi*.5
  const hub=tube(van,white,sx+(sx>0?.06:-.06),.38,sz,.17,.17,.18,10)
  hub.rotation.z=pi*.5
 }
 // Classic "MILO" painted placard on the side & roof banner
 const miloTex=canvas(512,160,c=>{
  c.fillStyle='#00763a';c.fillRect(0,0,512,160)
  c.strokeStyle='#f5be35';c.lineWidth=8;c.strokeRect(8,8,496,144)
  c.fillStyle='#fff9e6';c.font='900 84px sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('MILO',256,66)
  c.fillStyle='#f5be35';c.font='700 24px sans-serif'
  c.fillText('SEKINCHAN · AIS KAW',256,124)
 })
 mesh(van,new T.PlaneGeometry(2.8,.88),new T.MeshLambertMaterial({map:miloTex}),-1.04,1.42,-.25,false).rotation.y=-pi*.5
 mesh(van,new T.PlaneGeometry(2.2,.68),new T.MeshLambertMaterial({map:miloTex}),0,2.48,-.15,false)
 glow(van,1.02,1.52,-.25,'#ffe18b',2.4,.62)
 bake(van)

 // 3. KOPITIAM AWAN warm Teh Tarik steam accent on the floating sky kopitiam counter.
 const steamGroup=group(scene,kopitiamPos.x,kopitiamPos.y+.85,kopitiamPos.z-1.1)
 const steamSprites:T.Sprite[]=[]
 for(let i=0;i<5;i++){
  const s=glow(steamGroup,(i-2)*.42,.15+i*.12,0,'#fff5db',.68,.38)
  steamSprites.push(s)
 }

 // 4. PANTAI REDANG LIGHTHOUSE sweeping volumetric golden searchlight beam!
 const beamRig=group(scene,pier+20,19.32,jettyZ)
 const beamGeo=new T.ConeGeometry(5.6,46,20,1,true)
 beamGeo.translate(0,-23,0)
 beamGeo.rotateX(pi*.5)
 const beamMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{uNight:night,uFlare:{value:0}},
  vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv; uniform float uNight,uFlare;
   void main(){
    float along=pow(clamp(vUv.y,0.,1.),1.55);
    float alpha=along*(.09+.28*uNight+.22*uFlare);
    gl_FragColor=vec4(1.,.86,.48,alpha);
   }`
 })
 const beamA=new T.Mesh(beamGeo,beamMat)
 const beamB=new T.Mesh(beamGeo,beamMat);beamB.rotation.y=pi
 beamRig.add(beamA,beamB)

 // 5. GOLDEN WAU BULAN EMAS (hidden until summoned via W-A-U, altitude >45m, or 1km ride).
 goldenWauGroup=group(scene,0,42,-35)
 const gw=kite(goldenWauGroup,9.4,0)
 gw.rotation.x=-.55
 glow(goldenWauGroup,0,0,0,'#ffd75c',18,.82)
 goldenWauGroup.visible=false

 // 6. THERMAL UPDRAFT WIND SPIRALS for joyful Wau Bulan gliding!
 const thermalSpots:[number,number][]=[
  [-18,-42],[36,-54],[-68,-72],[72,-96],[12,-102],[94,-138]
 ]
 const thermalMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{uAir:air,uWind:wind},
  vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv; uniform float uAir,uWind;
   void main(){
    float spiral=sin(vUv.x*18.8495-vUv.y*12.+uAir*3.2);
    float band=smoothstep(.45,.96,spiral);
    float fade=sin(vUv.y*3.14159265);
    gl_FragColor=vec4(1.,.95,.76,band*fade*(.07+.08*uWind));
   }`
 })
 const thermalGeo=new T.CylinderGeometry(3.8,2.1,26,20,1,true)
 thermalGeo.translate(0,13,0)
 for(const [tx,tz] of thermalSpots){
  const ty=ground(tx,tz)
  const tm=new T.Mesh(thermalGeo,thermalMat)
  tm.position.set(tx,ty+.2,tz)
  tm.renderOrder=3
  scene.add(tm)
  thermals.push({x:tx,z:tz,y:ty,r:5.2,mesh:tm})
 }

 // Secret W-A-U keyboard code listener
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key.length===1){
   codeBuf=(codeBuf+e.key.toUpperCase()).slice(-4)
   if(codeBuf.endsWith('WAU'))summonGoldenWau()
  }
 })

 // Continuous zero-GC animation tick for Easter egg props & lighthouse beam.
 animated.push((t,dt)=>{
  // Cat breathing, tail flick & excited bell hop
  catHop=Math.max(0,catHop-dt*2.4)
  cat.position.y=1.52+Math.sin(catHop*pi)*.24
  cat.scale.y=1+.028*sin(t*2.4)
  tail.rotation.z=.32*sin(t*3.1+catHop*6)
  tail.rotation.x=.12*cos(t*1.9)

  // Lighthouse beacon rotation & flare decay
  beaconFlare=Math.max(0,beaconFlare-dt*.35)
  beamMat.uniforms.uFlare.value=beaconFlare
  beamRig.rotation.y=t*.42

  // Kopitiam steam wisps rising gently
  for(let i=0;i<steamSprites.length;i++){
   const p=(t*.45+i*.2)%1
   steamSprites[i].position.y=.12+p*1.15
   steamSprites[i].position.x=(i-2)*.38+sin(t*1.6+i)*.14
   steamSprites[i].material.opacity=Math.sin(p*pi)*.34
  }

  // Golden Wau Emas majestic circle when summoned
  if(goldenWauGroup&&goldenWauTimer>0){
   goldenWauTimer=Math.max(0,goldenWauTimer-dt)
   goldenWauGroup.visible=goldenWauTimer>0
   const a=t*.52
   goldenWauGroup.position.set(cos(a)*28,34+sin(t*.9)*3.5,sin(a)*28-36)
   goldenWauGroup.rotation.y=-a+pi*.5
   goldenWauGroup.rotation.z=.22*sin(t*1.7)
  }

  thermalCooldown=Math.max(0,thermalCooldown-dt)
 })
}

export function summonGoldenWau(){
 goldenWauTimer=20
 if(goldenWauGroup)goldenWauGroup.visible=true
 unlock('wau-emas')
}

export function triggerBellReaction(playerPos:T.Vector3){
 if(playerPos.distanceTo(catPos)<14){
  catHop=1
  playMeow()
  unlock('kucing-oren')
 }
 if(playerPos.distanceTo(lighthousePos)<34){
  beaconFlare=1
  unlock('rumah-api')
 }
}

export function updateEasterEggs(
 playerPos:T.Vector3,
 mode:string,
 rideDistance:number,
 onThermalBoost:(liftDelta:number)=>void
){
 if(playerPos.distanceToSquared(catPos)<42){
  if(!found.has('kucing-oren')){catHop=1;playMeow();unlock('kucing-oren')}
 }
 if(playerPos.distanceToSquared(miloPos)<68){
  unlock('lori-milo')
 }
 if(playerPos.distanceToSquared(kopitiamPos)<81){
  unlock('kopitiam-awan')
 }
 if(playerPos.distanceToSquared(lighthousePos)<260){
  beaconFlare=Math.max(beaconFlare,.75)
  unlock('rumah-api')
 }
 if((mode==='fly'&&playerPos.y>45)||rideDistance>=1000){
  if(!found.has('wau-emas'))summonGoldenWau()
 }

 // Thermal updraft lift while flying Wau Bulan
 if(mode==='fly'){
  for(const th of thermals){
   const dx=playerPos.x-th.x,dz=playerPos.z-th.z
   if(dx*dx+dz*dz<th.r*th.r&&playerPos.y>th.y&&playerPos.y<th.y+30){
    onThermalBoost(11)
    if(thermalCooldown<=0){
     thermalCooldown=2.2
     playThermal()
    }
   }
  }
 }
}
