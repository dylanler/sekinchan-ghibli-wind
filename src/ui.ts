import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-700.css'
import '@fontsource/eb-garamond/latin-600-italic.css'
import '@fontsource/eb-garamond/latin-600.css'
import '@fontsource/dm-sans/latin-800.css'
import '@fontsource/eb-garamond/latin-800-italic.css'
import {ride} from './ride'
import './style.css'
import { createElement,Sun,Sunset,Sunrise,Moon,CloudRain,SlidersHorizontal,Bell,Volume2,VolumeX,Camera,View,EyeOff,RotateCcw,ChevronDown,X,Wind,Check,Pause,Play,Bike,Feather,Footprints,ArrowDown,ArrowUp,Map as MapIcon,Gauge,Clapperboard,Route,Move,Mouse, type IconNode } from 'lucide'
import {clamp,wind} from './kit'
import {mood,moods,setLighting} from './sky'
import {count,spots,totals} from './places'
import {toggleSound,pauseSound,playMoodShift,playUiClick} from './sound'
import {drawMap,paintMap} from './map'
import type { Mode } from './traveler'

const icon=(node:IconNode)=>createElement(node).outerHTML
const sunIcons=[Sun,Sunset,CloudRain,Sunrise,Moon]
const firefly=`<svg viewBox="0 0 40 40" fill="none"><g transform="translate(20 20) rotate(34)"><ellipse cy="5" rx="6" ry="10" fill="#ffda48" stroke="#fff8a4" stroke-width="1.5"/><circle cy="8" r="4" fill="#ffffbc"/><ellipse cy="-7" rx="4.5" ry="4.5" fill="#513f26" stroke="#ffe772" stroke-width="1.2"/><g fill="#fffbe5" stroke="#fff9d6"><ellipse cx="9" cy="-2" rx="8.4" ry="3.4" transform="rotate(-32 9 -2)"/><ellipse cx="-9" cy="-2" rx="8.4" ry="3.4" transform="rotate(32 -9 -2)"/></g><path stroke="#fff9cf" d="M-2-10L-6-15M2-10L5-15"/></g><path fill="#fff3a1" d="M6 8L7 12L11 13L7 14L6 18L5 14L1 13L5 12ZM30 25L31 28L34 29L31 30L30 33L29 30L26 29L29 28Z"/></svg>`
const ribbon=`<svg viewBox="0 0 40 40" fill="#fc4938" stroke="#ffc082" stroke-width="1.25"><path d="M18 14Q16 21 3 24L9 26L8 31Q20 26 21 16M19 15Q21 21 13 33L18 31L21 37Q29 25 22 15"/><path fill="#e22322" d="M19 13C10 -1 -1 10 9 16Q14 20 19 16C38 25 43 -1 21 12L28 10Q36 6 32 13L21 14L11 12Q7 8 11 9Z"/><circle cx="20" cy="14" r="4" fill="#ff8b43"/></svg>`
const query=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
const circle=(id:string,label:string,node:IconNode)=>`<button id="${id}" class="glass disc" aria-label="${label}" title="${label}">${icon(node)}</button>`
const key=(k:string)=>`<kbd data-key="${k}">${k}</kbd>`
const hint=(k:string,label:string)=>`<span>${k.split(' ').map(key).join('')}${label}</span>`
export const keys=new Set<string>()
export const stick={x:0,z:0}
export let paused=false,hidden=false
let modal='',lastYaw=0,toastTimer=0
let cachedHud:HTMLElement,cachedMini:HTMLCanvasElement,cachedDist:HTMLElement,cachedSpeed:HTMLElement
let cachedSpeedo:HTMLElement,cachedCruise:HTMLElement,cachedCinema:HTMLElement
let cachedCounts:[HTMLElement,HTMLElement],cachedKbds:HTMLElement[]=[]
let lastKmh=-1,lastDistText='',lastCruise=false,lastCinema=false,lastC0=-1,lastC1=-1
let onWeatherSync:()=>void=()=>{}
export function setWeatherSync(fn:()=>void){onWeatherSync=fn}
export function toast(text:string){
 const el=query('toast');el.textContent=text;el.classList.add('show')
 clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>el.classList.remove('show'),2900)
}
export function refreshWeather(){
 query('weather').innerHTML=icon(sunIcons[mood]??Sun)+'<span>'+moods[mood].name+'</span>'+icon(ChevronDown)
 document.querySelectorAll('#moods button').forEach((b,i)=>b.classList.toggle('chosen',mood===i))
}
function weather(){
 refreshWeather()
 onWeatherSync()
}
function syncKeyBadges(){
 for(let i=0;i<cachedKbds.length;i++){
  const k=cachedKbds[i],name=k.dataset.key!
  const pressed=name==='Shift'?keys.has('ShiftLeft')||keys.has('ShiftRight'):
   keys.has(/^\d$/.test(name)?'Digit'+name:name.length===1?'Key'+name:name)
  k.classList.toggle('down',pressed)
 }
}
function changeModal(name=''){
 modal=name;paused=modal==='pause'||modal==='map'
 pauseSound(paused)
 query('hud').classList.toggle('paused',paused)
 query('shade').hidden=!paused;query('pausePanel').hidden=modal!=='pause';query('mapPanel').hidden=modal!=='map'
 query('conditions').hidden=modal!=='weather';query('weather').setAttribute('aria-expanded',String(modal==='weather'))
 if(paused){keys.clear();stick.x=stick.z=0;syncKeyBadges()}
 if(modal==='map')drawMap(query<HTMLCanvasElement>('chart'),lastYaw,true)
}
export function toggleHUD(){
 hidden=!hidden;query('hud').hidden=hidden
 changeModal()
}
export function clickWorld(){
 if(modal==='weather')changeModal()
 else if(hidden)toggleHUD()
}
const modes=['walk','bike','fly'] as const
export function updateHUD(mode:Mode,falling=false,landAs:Mode='walk'){
 const fly=mode==='fly',bike=mode==='bike'
 for(const m of modes){
  const button=query('mode-'+m)
  button.setAttribute('aria-pressed',String(m===mode))
  button.classList.toggle('landing',falling&&m===landAs)
 }
 query('wau-action').textContent=!fly?'Fly wau':falling?'Resume flight':'Land wau'
 query('speedometer').hidden=!bike
 query('cruise').hidden=query('cinema').hidden=!bike
 query('up').hidden=bike
 query('hints').innerHTML=bike?
  hint('W','Pedal')+hint('Shift','Sprint')+hint('A D','Steer')+hint('T','Bell')+hint('Space','Cruise')+hint('V','Cinema')+hint('C','Camera'):
  hint('W A S D',fly?'Glide':'Move')+(falling?`<span role="status">Landing ${landAs==='bike'?'on bicycle':'on foot'}</span>`:
    fly?hint('Shift','Rise')+hint('Z','Descend'):hint('Shift','Hold to run'))+hint('C','Camera')+hint('H','Hide UI')
 query('flight').classList.toggle('active',fly);query('cycle').classList.toggle('active',bike)
 query('down').hidden=!fly
 cachedKbds=Array.from(document.querySelectorAll<HTMLElement>('#hud kbd'))
 syncKeyBadges()
}
export function updateMap(yaw:number){
 lastYaw=yaw
 if(!hidden)drawMap(cachedMini,yaw)
 const kmh=Math.round(ride.speed*3.6)
 const distance=(ride.distance/1000).toFixed(2)+' km'
 if(distance!==lastDistText){lastDistText=distance;cachedDist.textContent=distance}
 if(kmh!==lastKmh){
  lastKmh=kmh
  cachedSpeed.textContent=String(kmh)
  cachedSpeedo.style.setProperty('--arc',String(Math.min(250,kmh*4.75)))
  cachedSpeedo.style.setProperty('--needle',(-125+Math.min(250,kmh*4.75))+'deg')
 }
 if(ride.cruise!==lastCruise){
  lastCruise=ride.cruise
  cachedHud.classList.toggle('cruising',lastCruise)
  cachedCruise.classList.toggle('active',lastCruise)
 }
 if(ride.cinema!==lastCinema){
  lastCinema=ride.cinema
  cachedHud.classList.toggle('cinematic',lastCinema)
  cachedCinema.classList.toggle('active',lastCinema)
 }
 if(count[0]!==lastC0){lastC0=count[0];cachedCounts[0].textContent=String(lastC0)}
 if(count[1]!==lastC1){lastC1=count[1];cachedCounts[1].textContent=String(lastC1)}
}
export function initHUD(
 toggle:(m:Mode,direct?:boolean)=>void,
 travel:(i:number)=>void,
 cruise:()=>void,
 cinema:()=>void,
 capture:()=>void,
 preset:()=>void,
 reset:()=>void,
 ringBell:()=>void,
 toggleStudio:()=>void
){
 const root=document.createElement('div');root.id='hud'
 root.innerHTML=`
 <header>
  <div id="brand"><img src="/emblem.svg" alt=""><div><h1>Sekinchan</h1><div class="sub">Selangor <b>✦</b> Malaysia</div></div></div>
  <nav aria-label="Game settings">
   ${circle('studioToggle','Studio Director & Photo Mode (F2)',SlidersHorizontal)}
   ${circle('audio','Turn on sound (M)',VolumeX)}
   ${circle('preset','Switch camera (C)',View)}
   ${circle('camera','Save PNG (P)',Camera)}
   ${circle('pause','Pause (Esc)',Pause)}
  </nav>
 </header>
 <section hidden id="conditions" class="panel">
  ${circle('closeWeather','Close',X)}
  <div class="cap">Time of day</div>
  <div id="moods">${moods.map(({name},i)=>`<button>${icon(sunIcons[i]??Sun)}${name}${icon(Check)}</button>`).join('')}</div>
  <div class="wind"><label for="breeze">${icon(Wind)} Wind strength</label><output id="power">52%</output></div>
  <input type="range" id="breeze" aria-label="Wind strength" min="0" max="100" value="52">
 </section>
 <button id="map" aria-label="Open world map (G)" title="World map (G)"><canvas id="mini" width="340" height="340"></canvas><b>N</b></button>
 <div id="travel">
  <div id="modes" role="group" aria-label="Travel mode">
   <button id="mode-walk" aria-keyshortcuts="1">${key('1')}${icon(Footprints)}Walk / Run</button>
   <button id="mode-bike" aria-keyshortcuts="2">${key('2')}${icon(Bike)}Bicycle</button>
   <button id="mode-fly" aria-keyshortcuts="3">${key('3')}${icon(Feather)}<span id="wau-action">Fly wau</span></button>
  </div>
  <div id="hints"></div>
 </div>
 <div id="speedometer" aria-label="Bicycle speed and distance">
  <svg viewBox="0 0 120 120" aria-hidden="true">
   <g transform="rotate(145 60 60)" fill="none" stroke-linecap="round">
    <circle cx="60" cy="60" r="55" stroke="#fff9e18a" pathLength="360" stroke-dasharray="250 110" stroke-width="1.4"/>
    <circle id="arc" cx="60" cy="60" r="55" stroke="#ffd965" pathLength="360" stroke-width="3.3"/>
   </g>
   ${Array.from({length:51},(_,i)=>`<path transform="rotate(${-125+i*5} 60 60)" d="M60 10v${i%5?3:7}" stroke="#fffce5" opacity="${i%5?.76:1}" stroke-width="${i%5?1:2}"/>`).join('')}
   <g id="needle"><circle cx="60" cy="5" r="3.7" fill="#ffe16b" stroke="#fffbd6"/><path d="M60 6v14" stroke="#ffdb73" stroke-width="2"/></g>
  </svg>
  <strong id="speed">0</strong><span>KM/H</span>
  <div>${icon(Route)}<b id="distance">0.00 km</b></div>
 </div>
 <div id="touch"><div id="stick"><i></i></div><div id="actions">${circle('cruise','Cruise',Gauge)}${circle('cinema','Cinema camera',Clapperboard)}${circle('cycle','Bicycle',Bike)}${circle('flight','Fly or land',Feather)}${circle('up','Run or rise',ArrowUp)}${circle('down','Descend',ArrowDown)}</div></div>
 <div id="toast" role="status"></div>
 <div id="shade" hidden>
  <section id="pausePanel" class="panel" hidden aria-label="Pause menu">
   ${circle('close','Close',X)}

   <h2>Angin Sekinchan</h2>
   <div class="cap">Paused</div>
   <div class="help">
    <div>${icon(Move)} Pedal, sprint, steer, brake <span>W · Shift · A D · S</span></div>
    <div>${icon(Bell)} Ring bicycle bell <span>T</span></div>
    <div>${icon(Gauge)} Cruise <span>Space</span></div>
    <div>${icon(Clapperboard)} Cinema <span>V</span></div>
    <div>${icon(Mouse)} Look around, zoom <span>Drag · Scroll</span></div>
    <div>${icon(Footprints)} On foot · hold Shift to run <span>1</span></div>
    <div>${icon(Bike)} Bicycle · toggle with B <span>2</span></div>
    <div>${icon(Feather)} Fly wau or land <span>3 · F</span></div>
    <div>${icon(ArrowUp)} Rise, descend <span>Shift · Z</span></div>
    <div>${icon(View)} Camera preset <span>C</span></div>
    <div>${icon(SlidersHorizontal)} Studio Director <span>F2</span></div>
    <div>${icon(EyeOff)} Hide interface <span>H</span></div>
    <div>${icon(Camera)} Save PNG <span>P</span></div>
    <div>${icon(Volume2)} Toggle sound <span>M</span></div>
    <div>${icon(RotateCcw)} Reset ride <span>R</span></div>
    <div>${icon(MapIcon)} World map <span>G</span></div>
   </div>
 <div id="items">${[firefly,ribbon].map((svg,i)=>`<div title="${i?'Wishing ribbons':'Kunang-Kunang'}">${svg}<span id="count${i}">0</span><small>/ ${totals[i]}</small></div>`).join('')}</div>
   <button class="glass" id="weather" aria-label="Time of day and wind" aria-expanded="false"></button>
   <button id="resume" class="primary">${icon(Play)} Resume</button>
   <button id="seeMap" class="secondary">Open world map</button>
  </section>
  <section id="mapPanel" class="panel" hidden aria-label="Map and fast travel">
   ${circle('closeMap','Close map',X)}
   <div><h2>Sekinchan</h2><div class="cap">Fast travel</div>
   <div id="destinations">${spots.map(p=>`<button>${p.title}<small>${p.name}</small></button>`).join('')}</div></div>
   <canvas id="chart" width="800" height="800"></canvas>
  </section>
 </div>`
 document.body.append(root)
 cachedHud=root
 cachedMini=query<HTMLCanvasElement>('mini')
 cachedDist=query('distance')
 cachedSpeed=query('speed')
 cachedSpeedo=query('speedometer')
 cachedCruise=query('cruise')
 cachedCinema=query('cinema')
 cachedCounts=[query('count0'),query('count1')]
 paintMap();weather();updateHUD('bike');updateMap(0)
 query('studioToggle').onclick=toggleStudio
 query('weather').onclick=()=>changeModal(modal==='weather'?'':'weather')
 document.querySelectorAll<HTMLButtonElement>('#moods button').forEach((b,i)=>b.onclick=()=>{playMoodShift();setLighting(i);weather()})
 query<HTMLInputElement>('breeze').oninput=e=>{
  const value=(e.target as HTMLInputElement).value;wind.value=+value/100;query('power').textContent=value+'%'
 }
 query('audio').onclick=()=>{
  const on=toggleSound(),button=query('audio')
  button.innerHTML=icon(on?Volume2:VolumeX);button.title=on?'Mute sound (M)':'Turn on sound (M)';button.setAttribute('aria-pressed',String(on))
  button.setAttribute('aria-label',button.title)
 }
 query('camera').onclick=capture;query('preset').onclick=()=>{playUiClick();preset()}
 query('cruise').onclick=cruise;query('cinema').onclick=cinema
 query('pause').onclick=()=>{playUiClick();changeModal('pause')}
 query('map').onclick=query('seeMap').onclick=()=>{playUiClick();changeModal('map')}
 for(const id of ['resume','close','closeMap','closeWeather'])query(id).onclick=()=>changeModal()
 query('shade').onclick=e=>{if(e.target===query('shade'))changeModal()}
 document.querySelectorAll<HTMLButtonElement>('#destinations button').forEach((b,i)=>b.onclick=()=>{playUiClick();changeModal();travel(i)})
 modes.forEach(m=>{
  const button=query('mode-'+m)
  button.onclick=e=>{
   playUiClick()
   toggle(m,true)
   if(e.detail)button.blur()
  }
 })
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey&&['KeyP','KeyR','KeyH','KeyC','KeyM','KeyG'].includes(e.code))return
  const code=e.code
  if(code==='Space'&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
  if(code==='Space'||code.startsWith('Arrow'))e.preventDefault()
  if(e.repeat)return
  if(code==='Escape'){if(hidden)toggleHUD();else changeModal(modal?'':'pause');return}
  if(code==='KeyG'&&!hidden){changeModal(modal==='map'?'':'map');return}
  if(paused)return
  keys.add(code);syncKeyBadges()
  if(!e.ctrlKey&&/^Digit[123]$/.test(code))toggle(modes[Number(code[5])-1],true)
  if(code==='KeyB')toggle('bike')
  if(code==='KeyF')toggle('fly')
  if(code==='KeyT')ringBell()
  if(code==='Space')cruise()
  if(code==='KeyV')cinema()
  if(code==='KeyH')toggleHUD()
  if(code==='KeyP')capture()
  if(code==='KeyM')query('audio').click()
  if(code==='KeyC')preset()
  if(code==='KeyR')reset()
 })
 window.addEventListener('keyup',e=>{keys.delete(e.code);syncKeyBadges()})
 window.addEventListener('blur',()=>{keys.clear();syncKeyBadges()})
 query('cycle').onclick=()=>toggle('bike')
 query('flight').onclick=()=>toggle('fly')
 for(const [id,code] of [['up','ShiftLeft'],['down','ControlLeft']]){
  const b=query(id)
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(code);syncKeyBadges()}
  b.onlostpointercapture=()=>{keys.delete(code);syncKeyBadges()}
 }
 const pad=query('stick'),thumb=pad.firstElementChild as HTMLElement
 function track(e:PointerEvent){
  if(!pad.hasPointerCapture(e.pointerId))return
  const r=pad.getBoundingClientRect()
  stick.x=clamp((e.clientX-r.x-r.width*.5)/34,-1,1)
  stick.z=clamp((e.clientY-r.y-r.height*.5)/34,-1,1)
  thumb.style.transform='translate('+stick.x*28+'px,'+stick.z*28+'px)'
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);track(e)}
 pad.onpointermove=track
 pad.onlostpointercapture=()=>{stick.x=stick.z=0;thumb.style.transform=''}
}
