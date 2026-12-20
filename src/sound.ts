// Studio Nusantara procedural Web Audio engine for Angin Sekinchan.
// Pentatonic Ghibli piano, Malaysian gamelan accents, Sekinchan cicadas, coastal wind & tactile foley.
let audio:AudioContext|null=null
let mixBus:GainNode,master:GainNode,gust:GainNode,waves:GainNode,cicada:GainNode,echo:DelayNode
let next=0,beat=0,playing=false,masterVol=.78,ducked=false
let nightLevel=0,monsoonLevel=0

function noiseBuffer(seconds=6){
 const rate=audio!.sampleRate,buf=audio!.createBuffer(2,rate*seconds,rate)
 for(let k=0;k<2;k++){
  const a=buf.getChannelData(k)
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 }
 return buf
}

function hiss(freq:number,type:BiquadFilterType,q=.53){
 const src=audio!.createBufferSource(),filter=audio!.createBiquadFilter(),vol=audio!.createGain()
 src.buffer=noiseBuffer(6);src.loop=true;src.start()
 filter.type=type;filter.frequency.value=freq;filter.Q.value=q
 vol.gain.value=0;src.connect(filter).connect(vol).connect(mixBus)
 return vol
}

function start(){
 if(audio)return
 const Ctx=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext
 audio=new Ctx()
 mixBus=audio.createGain();mixBus.gain.value=1

 // Studio mastering chain: warm low-shelf + gentle presence air + anti-clipping compressor limiter.
 const lowShelf=audio.createBiquadFilter()
 lowShelf.type='lowshelf';lowShelf.frequency.value=175;lowShelf.gain.value=2.4
 const airEQ=audio.createBiquadFilter()
 airEQ.type='peaking';airEQ.frequency.value=3200;airEQ.Q.value=.9;airEQ.gain.value=1.4
 const limiter=audio.createDynamicsCompressor()
 limiter.threshold.value=-14;limiter.knee.value=18;limiter.ratio.value=4
 limiter.attack.value=.008;limiter.release.value=.18

 master=audio.createGain();master.gain.value=0
 mixBus.connect(lowShelf).connect(airEQ).connect(limiter).connect(master).connect(audio.destination)

 // Stereo-flavored lush echo send for piano, chimes & Malaysian bronze resonance.
 echo=audio.createDelay(2);echo.delayTime.value=.43
 const echoFilter=audio.createBiquadFilter();echoFilter.type='lowpass';echoFilter.frequency.value=2400
 const tail=audio.createGain();tail.gain.value=.31
 echo.connect(echoFilter).connect(tail)
 tail.connect(echo);tail.connect(mixBus)

 gust=hiss(850,'lowpass',.55)
 waves=hiss(334,'bandpass',.53)

 // Nocturnal Sekinchan tropical cicada / cricket shimmer (modulated high bandpass noise).
 const cSrc=audio.createBufferSource();cSrc.buffer=noiseBuffer(4);cSrc.loop=true;cSrc.start()
 const cFilter=audio.createBiquadFilter();cFilter.type='bandpass';cFilter.frequency.value=4650;cFilter.Q.value=4.8
 const cMod=audio.createGain();cMod.gain.value=.5
 const lfo=audio.createOscillator();lfo.frequency.value=5.4
 const lfoDepth=audio.createGain();lfoDepth.gain.value=.38
 lfo.connect(lfoDepth).connect(cMod.gain);lfo.start()
 cicada=audio.createGain();cicada.gain.value=0
 cSrc.connect(cFilter).connect(cMod).connect(cicada).connect(mixBus)

 next=audio.currentTime+.13
}

function applyMasterGain(){
 if(!audio||!master)return
 const target=playing&&!ducked?masterVol:0
 master.gain.setTargetAtTime(target,audio.currentTime,.14)
}

function tone(at:number,n:number,vol:number,len:number,bell=false){
 if(!audio)return
 const base=440*2**((n-69)/12)
 for(const [ratio,amp,decay] of [[1,1,1],[2,.32,.62],[bell?2.72:3,.128,.31],[bell?4.12:4.012,.055,.24]]){
  const s=audio.createOscillator(),env=audio.createGain()
  s.frequency.value=base*ratio;s.type='sine'
  env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(vol*amp,at+.021)
  env.gain.exponentialRampToValueAtTime(.0001,at+len*decay)
  s.connect(env);env.connect(mixBus);env.connect(echo);s.start(at);s.stop(at+len*decay+.06)
 }
}

export function chime(){
 if(!playing||!audio)return
 const t=audio.currentTime
 tone(t,83,.05,1.63,true);tone(t+.12,90,.038,1.81,true)
}

export function ringBell(){
 if(!playing||!audio)return
 const t=audio.currentTime
 // Authentic Malaysian brass bicycle bell double-ring ("kring-kring!").
 for(const offset of [0,.135]){
  const at=t+offset
  for(const [freq,amp,dur] of [[2480,.065,.62],[4915,.034,.38],[7390,.018,.22]]){
   const osc=audio.createOscillator(),env=audio.createGain()
   osc.type='sine'
   osc.frequency.setValueAtTime(freq*(.99+Math.random()*.02),at)
   env.gain.setValueAtTime(.0001,at)
   env.gain.exponentialRampToValueAtTime(amp,at+.006)
   env.gain.exponentialRampToValueAtTime(.0001,at+dur)
   osc.connect(env);env.connect(mixBus);env.connect(echo)
   osc.start(at);osc.stop(at+dur+.04)
  }
 }
}

export function playWhoosh(strength=.8){
 if(!playing||!audio)return
 const t=audio.currentTime
 const src=audio.createBufferSource();src.buffer=noiseBuffer(1)
 const flt=audio.createBiquadFilter();flt.type='bandpass';flt.Q.value=1.4
 flt.frequency.setValueAtTime(320,t)
 flt.frequency.exponentialRampToValueAtTime(1250+strength*450,t+.16)
 flt.frequency.exponentialRampToValueAtTime(260,t+.58)
 const env=audio.createGain()
 env.gain.setValueAtTime(.0001,t)
 env.gain.exponentialRampToValueAtTime(.085*strength,t+.12)
 env.gain.exponentialRampToValueAtTime(.0001,t+.62)
 src.connect(flt).connect(env).connect(mixBus)
 src.start(t);src.stop(t+.66)
}

export function playThermal(){
 if(!playing||!audio)return
 const t=audio.currentTime
 playWhoosh(.75)
 tone(t,76,.042,1.3,true);tone(t+.09,83,.036,1.5,true)
}

export function playMeow(){
 if(!playing||!audio)return
 const t=audio.currentTime
 const osc=audio.createOscillator(),flt=audio.createBiquadFilter(),env=audio.createGain()
 osc.type='triangle'
 osc.frequency.setValueAtTime(620,t)
 osc.frequency.exponentialRampToValueAtTime(890,t+.13)
 osc.frequency.exponentialRampToValueAtTime(510,t+.36)
 flt.type='bandpass';flt.frequency.value=1450;flt.Q.value=2.2
 env.gain.setValueAtTime(.0001,t)
 env.gain.exponentialRampToValueAtTime(.085,t+.06)
 env.gain.exponentialRampToValueAtTime(.0001,t+.38)
 osc.connect(flt).connect(env).connect(mixBus);env.connect(echo)
 osc.start(t);osc.stop(t+.42)
}

export function playEasterEgg(){
 if(!playing||!audio)return
 const t=audio.currentTime
 // Pelog-inspired Malaysian gamelan / bonang bronze discovery arpeggio.
 const motif=[71,74,78,83,86]
 motif.forEach((n,i)=>tone(t+i*.095,n,.052-i*.004,1.9+i*.25,true))
}

export function playMoodShift(){
 if(!playing||!audio)return
 const t=audio.currentTime
 tone(t,55,.046,2.8,true);tone(t+.06,67,.034,2.3,true)
}

export function playUiClick(){
 if(!playing||!audio)return
 const t=audio.currentTime
 const osc=audio.createOscillator(),env=audio.createGain()
 osc.type='sine'
 osc.frequency.setValueAtTime(980+Math.random()*140,t)
 osc.frequency.exponentialRampToValueAtTime(420,t+.024)
 env.gain.setValueAtTime(.022,t)
 env.gain.exponentialRampToValueAtTime(.0001,t+.028)
 osc.connect(env).connect(mixBus)
 osc.start(t);osc.stop(t+.035)
}

export function isSoundOn(){return playing}

export function setMasterVolume(vol:number){
 masterVol=Math.max(0,Math.min(1,vol))
 applyMasterGain()
}

export function getMasterVolume(){return masterVol}

export function setAmbientState(nightVal:number,monsoonVal:number){
 nightLevel=nightVal;monsoonLevel=monsoonVal
}

export function duckSound(hidden:boolean){
 ducked=hidden
 applyMasterGain()
}

export function toggleSound(){
 if(!audio)start()
 void audio!.resume()
 playing=!playing
 if(playing)next=audio!.currentTime+.1
 applyMasterGain()
 return playing
}

let nextBird=0,nextClick=0,nextThunder=0
function chirp(at:number,hz:number,pan:number){
 if(!audio)return
 const bird=audio.createOscillator(),level=audio.createGain(),stereo=audio.createStereoPanner()
 stereo.pan.value=pan
 bird.frequency.setValueAtTime(hz,at)
 bird.frequency.exponentialRampToValueAtTime(hz*1.36,at+.054)
 bird.frequency.exponentialRampToValueAtTime(hz*.87,at+.17)
 level.gain.setValueAtTime(0,at)
 level.gain.linearRampToValueAtTime(.012,at+.027)
 level.gain.exponentialRampToValueAtTime(.0001,at+.21)
 bird.connect(level).connect(stereo).connect(mixBus)
 bird.start(at);bird.stop(at+.24)
}

function thunderRumble(at:number){
 if(!audio)return
 const src=audio.createBufferSource();src.buffer=noiseBuffer(3)
 const flt=audio.createBiquadFilter();flt.type='lowpass';flt.frequency.value=95
 const env=audio.createGain()
 env.gain.setValueAtTime(.0001,at)
 env.gain.linearRampToValueAtTime(.14*monsoonLevel,at+.55)
 env.gain.exponentialRampToValueAtTime(.0001,at+3.1)
 src.connect(flt).connect(env).connect(mixBus)
 src.start(at);src.stop(at+3.2)
}

function click(at:number,force:number){
 if(!audio)return
 const pin=audio.createOscillator(),level=audio.createGain()
 pin.type='triangle'
 pin.frequency.setValueAtTime(1780+Math.random()*460,at)
 pin.frequency.exponentialRampToValueAtTime(620,at+.015)
 level.gain.setValueAtTime(force,at)
 level.gain.exponentialRampToValueAtTime(.0001,at+.019)
 pin.connect(level).connect(mixBus)
 pin.start(at);pin.stop(at+.02)
}

export function pauseSound(pause:boolean){
 if(!playing||!audio)return
 if(pause)void audio.suspend()
 else void audio.resume()
}

export function music(breeze:number,coast:number,speed:number,pedaling:boolean){
 if(!playing||!audio||ducked)return
 const t=audio.currentTime
 if(nextBird<t&&nightLevel<.65){
  const hz=1410+Math.random()*1020,side=Math.random()*1.7-.85
  chirp(t,hz,side);chirp(t+.194,hz*1.14,side)
  if(Math.random()>.4)chirp(t+.52,hz*.95,side)
  nextBird=t+4+Math.random()*9
 }
 if(monsoonLevel>.45&&nextThunder<t){
  thunderRumble(t+.1)
  nextThunder=t+11+Math.random()*12
 }
 if(speed>.38){
  nextClick=Math.max(t,nextClick)
  while(nextClick<t+.087){
   click(nextClick,pedaling?.009:.029)
   nextClick+=2.23/(speed*(pedaling?3:13))
  }
 }
 gust.gain.setTargetAtTime((breeze+speed*.063+monsoonLevel*.24)*(.091+.035*Math.sin(t*1.17)),t,.37)
 waves.gain.setTargetAtTime((.077+.036*Math.sin(t*.84))*(.3+coast),t,.8)
 cicada.gain.setTargetAtTime(Math.max(0,nightLevel-.15)*.026*(.8+.2*Math.sin(t*.53)),t,.6)
 next=Math.max(t,next)
 const notes=[[43,50,59,62,64,67,71],[40,47,55,59,62,66,71],[36,43,52,55,59,62,67],[38,45,50,57,62,67,69]]
 while(next<t+.51){
  const chord=notes[(beat>>3)%4],q=beat%8
  if(q===0)tone(next+.27,chord[2]+12,.024,3.85,true)
  if(q!==7)tone(next,chord[[0,1,2,3,1,2,4][q]],q===0?.097:.058,3.72)
  if(q===0||q===3||q===6&&Math.random()<.65)tone(next+.07,chord[4+Math.floor(Math.random()*3)]+12,.036,3)
  if(Math.random()<.054*breeze)tone(next+.18,Math.random()>.48?86:81,.019,2.7,true)
  next+=q%2?.396:.47;beat++
 }
}
