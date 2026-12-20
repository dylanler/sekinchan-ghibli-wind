import * as T from 'three'
import {clamp,wind} from './kit'
import {mood,moods,setLighting,fogScale} from './sky'
import {EASTER_EGGS,getEggCount,isEggFound,onEggChange,summonGoldenWau} from './easterEggs'
import {getMasterVolume,setMasterVolume,playMoodShift,playUiClick} from './sound'

export interface StudioPerf{
 fps:number
 frameMs:number
 drawCalls:number
 triangles:number
 geometries:number
 textures:number
 dpr:number
 qualityTier:'ultra'|'high'|'balanced'|'performance'
 easterEggsFound:number
 mood:string
}

declare global{
 interface Window{
  __STUDIO_PERF__?:StudioPerf
 }
}

export interface StudioDeps{
 renderer:T.WebGLRenderer
 software:boolean
 onResize:()=>void
 setGrade:(opts:{bloom?:number,vignette?:number,contrast?:number,warmth?:number,exposure?:number})=>void
 setFovOffset:(deg:number)=>void
 onMoodChange:(index:number)=>void
 onTogglePhoto:()=>void
 onCapture:()=>void
 onRingBell:()=>void
}

export function initStudio(deps:StudioDeps){
 const {renderer,software,onResize,setGrade,setFovOffset,onMoodChange,onTogglePhoto,onCapture,onRingBell}=deps

 // Adaptive DPR & Frame-Time Governor (capped <= 2, smooth step-down & recovery).
 let dprScale=1
 let avgFrameMs=16.67
 let highLoadSec=0
 let lowLoadSec=0
 let dprCooldown=2.5
 let perfAccumMs=0
 let perfFrames=0
 let perfTimer=.25

 const perf:StudioPerf={
  fps:60,
  frameMs:16.67,
  drawCalls:0,
  triangles:0,
  geometries:0,
  textures:0,
  dpr:1,
  qualityTier:'high',
  easterEggsFound:getEggCount(),
  mood:moods[mood].name
 }
 window.__STUDIO_PERF__=perf

 function computeTargetDpr(){
  const maxPixels=software?2000000:7400000
  const base=Math.min(2,window.devicePixelRatio||1,Math.sqrt(maxPixels/Math.max(1,window.innerWidth*window.innerHeight)))
  return clamp(base*dprScale,software?.7:.85,2)
 }

 function applyDpr(){
  const dpr=computeTargetDpr()
  renderer.setPixelRatio(dpr)
  renderer.setSize(window.innerWidth,window.innerHeight,false)
  onResize()
  perf.dpr=Math.round(dpr*100)/100
  perf.qualityTier=dprScale>=.98?'ultra':dprScale>=.86?'high':dprScale>=.74?'balanced':'performance'
 }
 applyDpr()

 // Hidden-by-default F2 Studio Director & Photo Mode HUD matching Sekinchan's jade & gold aesthetic.
 const drawer=document.createElement('aside')
 drawer.id='studioPanel'
 drawer.className='panel'
 drawer.hidden=true
 drawer.setAttribute('aria-label','Studio Director & Photo Mode')
 drawer.innerHTML=`
  <div class="studio-head">
   <div>
    <div class="cap">Studio Director · F2</div>
    <h3>Angin Sekinchan</h3>
   </div>
   <button id="studioClose" class="glass disc" aria-label="Close Studio Director">✕</button>
  </div>
  <div class="studio-section">
   <div class="studio-label">Cinematic Mood Preset</div>
   <div id="studioMoods" class="studio-moods">
    ${moods.map((m,i)=>`<button data-mood="${i}">${m.name}</button>`).join('')}
   </div>
  </div>
  <div class="studio-section studio-sliders">
   <label><span>Exposure</span><output id="stExpOut">1.04</output><input id="stExp" type="range" min="0.75" max="1.45" step="0.01" value="1.04"></label>
   <label><span>Atmospheric Haze</span><output id="stFogOut">1.00×</output><input id="stFog" type="range" min="0.30" max="2.10" step="0.05" value="1.00"></label>
   <label><span>Bloom &amp; Rim Glow</span><output id="stBloomOut">1.08</output><input id="stBloom" type="range" min="0.20" max="1.90" step="0.02" value="1.08"></label>
   <label><span>Wind Velocity</span><output id="stWindOut">52%</output><input id="stWind" type="range" min="0" max="100" step="1" value="52"></label>
   <label><span>Camera FOV Feel</span><output id="stFovOut">+0°</output><input id="stFov" type="range" min="-8" max="12" step="1" value="0"></label>
   <label><span>Master Audio</span><output id="stVolOut">78%</output><input id="stVol" type="range" min="0" max="100" step="1" value="78"></label>
  </div>
  <div class="studio-actions">
   <button id="stBell" class="studio-btn">Bell (T)</button>
   <button id="stPhoto" class="studio-btn">Photo Frame (H)</button>
   <button id="stShot" class="studio-btn">Save PNG (P)</button>
   <button id="stReset" class="studio-btn">Reset Look</button>
  </div>
  <div class="studio-section">
   <div class="studio-label">Malaysian Easter Eggs <b id="stEggCount">0 / ${EASTER_EGGS.length}</b></div>
   <ul id="stEggList" class="studio-eggs"></ul>
  </div>
  <div id="stPerf" class="studio-perf">60 FPS · 16.6 ms · DPR 1.00 · 0 draws</div>
 `
 document.body.append(drawer)

 const q=<T extends HTMLElement>(id:string)=>drawer.querySelector<T>('#'+id)!
 const moodBtns=Array.from(drawer.querySelectorAll<HTMLButtonElement>('#studioMoods button'))
 const expIn=q<HTMLInputElement>('stExp'),expOut=q('stExpOut')
 const fogIn=q<HTMLInputElement>('stFog'),fogOut=q('stFogOut')
 const bloomIn=q<HTMLInputElement>('stBloom'),bloomOut=q('stBloomOut')
 const windIn=q<HTMLInputElement>('stWind'),windOut=q('stWindOut')
 const fovIn=q<HTMLInputElement>('stFov'),fovOut=q('stFovOut')
 const volIn=q<HTMLInputElement>('stVol'),volOut=q('stVolOut')
 const eggCountEl=q('stEggCount'),eggListEl=q('stEggList'),perfEl=q('stPerf')

 function syncMoodButtons(){
  moodBtns.forEach((b,i)=>b.classList.toggle('active',i===mood))
  perf.mood=moods[mood].name
 }

 function syncEggs(){
  const n=getEggCount()
  perf.easterEggsFound=n
  eggCountEl.textContent=`${n} / ${EASTER_EGGS.length}`
  eggListEl.innerHTML=EASTER_EGGS.map(e=>{
   const ok=isEggFound(e.id)
   return `<li class="${ok?'found':''}" title="${e.hint}"><span>${ok?'✦':'○'}</span><div><b>${e.title}</b><small>${ok?'Discovered':e.hint}</small></div></li>`
  }).join('')
 }

 syncMoodButtons()
 syncEggs()
 onEggChange(syncEggs)

 moodBtns.forEach((btn,i)=>{
  btn.onclick=()=>{
   playMoodShift()
   setLighting(i)
   onMoodChange(i)
   syncMoodButtons()
  }
 })

 expIn.oninput=()=>{
  const v=+expIn.value
  expOut.textContent=v.toFixed(2)
  setGrade({exposure:v})
 }
 fogIn.oninput=()=>{
  const v=+fogIn.value
  fogOut.textContent=v.toFixed(2)+'×'
  fogScale.value=v
 }
 bloomIn.oninput=()=>{
  const v=+bloomIn.value
  bloomOut.textContent=v.toFixed(2)
  setGrade({bloom:v})
 }
 windIn.oninput=()=>{
  const v=+windIn.value
  windOut.textContent=v+'%'
  wind.value=v/100
  const hudBreeze=document.getElementById('breeze') as HTMLInputElement|null
  const hudPower=document.getElementById('power')
  if(hudBreeze)hudBreeze.value=String(v)
  if(hudPower)hudPower.textContent=v+'%'
 }
 fovIn.oninput=()=>{
  const v=+fovIn.value
  fovOut.textContent=(v>=0?'+':'')+v+'°'
  setFovOffset(v)
 }
 volIn.oninput=()=>{
  const v=+volIn.value
  volOut.textContent=v+'%'
  setMasterVolume(v/100)
 }

 q('stBell').onclick=()=>{playUiClick();onRingBell()}
 q('stPhoto').onclick=()=>{playUiClick();drawer.hidden=true;onTogglePhoto()}
 q('stShot').onclick=()=>{playUiClick();onCapture()}
 q('stReset').onclick=()=>{
  playUiClick()
  expIn.value='1.04';expOut.textContent='1.04';setGrade({exposure:1.04,bloom:1.08,vignette:.22,contrast:1.04,warmth:.035})
  fogIn.value='1.00';fogOut.textContent='1.00×';fogScale.value=1
  bloomIn.value='1.08';bloomOut.textContent='1.08'
  windIn.value='52';windOut.textContent='52%';wind.value=.52
  fovIn.value='0';fovOut.textContent='+0°';setFovOffset(0)
  setLighting(1);onMoodChange(1);syncMoodButtons()
 }

 let open=false
 function toggle(force?:boolean){
  open=force===undefined?!open:force
  drawer.hidden=!open
  if(open){
   syncMoodButtons()
   syncEggs()
   volIn.value=String(Math.round(getMasterVolume()*100))
   volOut.textContent=volIn.value+'%'
   windIn.value=String(Math.round(wind.value*100))
   windOut.textContent=windIn.value+'%'
  }
  playUiClick()
 }
 q('studioClose').onclick=()=>toggle(false)

 // Global F2 shortcut toggles Studio Director cleanly (keeps opening hero frame pure cinema).
 window.addEventListener('keydown',e=>{
  if(e.code==='F2'){
   e.preventDefault()
   toggle()
  }
 })

 // Secret double-click on egg counter previews Golden Wau for accessibility if desired? No, keep pure discovery!
 void summonGoldenWau

 function tick(rawMs:number,dt:number,sceneCalls?:number,sceneTris?:number){
  const clampedMs=clamp(rawMs,2,100)
  avgFrameMs=avgFrameMs*.92+clampedMs*.08
  perfAccumMs+=clampedMs
  perfFrames++
  perfTimer+=dt
  dprCooldown=Math.max(0,dprCooldown-dt)

  // Adaptive DPR Governor — protects butter-smooth 60 FPS without sacrificing art identity.
  if(!software&&dprCooldown<=0){
   if(avgFrameMs>20.8){
    highLoadSec+=dt;lowLoadSec=0
    if(highLoadSec>1.6&&dprScale>.72){
     dprScale=Math.max(.7,+(dprScale-.12).toFixed(2))
     applyDpr()
     highLoadSec=0;dprCooldown=2.2
    }
   }else if(avgFrameMs<13.5){
    lowLoadSec+=dt;highLoadSec=0
    if(lowLoadSec>3.2&&dprScale<1){
     dprScale=Math.min(1,+(dprScale+.1).toFixed(2))
     applyDpr()
     lowLoadSec=0;dprCooldown=2.5
    }
   }else{
    highLoadSec=Math.max(0,highLoadSec-dt*.5)
    lowLoadSec=Math.max(0,lowLoadSec-dt*.5)
   }
  }

  // ~4 Hz zero-GC telemetry update on window.__STUDIO_PERF__ (plus immediate frame-1 capture)
  if(perfTimer>=.25){
   const ms=perfAccumMs/Math.max(1,perfFrames)
   const info=renderer.info
   perf.fps=Math.min(144,Math.round(1000/Math.max(1,ms)))
   perf.frameMs=Math.round(ms*10)/10
   perf.drawCalls=sceneCalls??info.render.calls
   perf.triangles=sceneTris??info.render.triangles
   perf.geometries=info.memory.geometries
   perf.textures=info.memory.textures
   perf.easterEggsFound=getEggCount()
   perf.mood=moods[mood].name
   if(open){
    perfEl.textContent=`${perf.fps} FPS · ${perf.frameMs.toFixed(1)} ms · DPR ${perf.dpr.toFixed(2)} (${perf.qualityTier}) · ${perf.drawCalls} draws · ${(perf.triangles/1000).toFixed(0)}k tris`
   }
   perfAccumMs=0;perfFrames=0;perfTimer=0
  }
 }

 return {
  toggle,
  applyDpr,
  syncMoodButtons,
  tick,
  isOpen:()=>open
 }
}
