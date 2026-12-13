// A slow pentatonic piano over filtered wind. All envelopes use the audio clock.
let audio:AudioContext,master:GainNode,gust:GainNode,waves:GainNode,echo:DelayNode
let next=0,beat=0,playing=false
function hiss(freq:number,type:BiquadFilterType){
 const rate=audio.sampleRate,noise=audio.createBuffer(2,rate*6,rate)
 for(let k=0;k<2;k++){
  const a=noise.getChannelData(k)
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 }
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),vol=audio.createGain()
 src.buffer=noise;src.loop=true;src.start()
 filter.type=type;filter.frequency.value=freq;filter.Q.value=.53
 vol.gain.value=0;src.connect(filter).connect(vol).connect(master)
 return vol
}
function start(){
 audio=new AudioContext()
 master=audio.createGain();master.gain.value=0;master.connect(audio.destination)
 echo=audio.createDelay(2);echo.delayTime.value=.43
 const tail=audio.createGain();tail.gain.value=.29
 echo.connect(tail);tail.connect(echo);tail.connect(master)
 gust=hiss(850,'lowpass');waves=hiss(334,'bandpass')
 next=audio.currentTime+.13
}
function tone(at:number,n:number,vol:number,len:number,bell=false){
 const base=440*2**((n-69)/12)
 for(const [ratio,amp,decay] of [[1,1,1],[2,.32,.62],[bell?2.72:3,.128,.31],[bell?4.12:4.012,.055,.24]]){
  const s=audio.createOscillator(),env=audio.createGain()
  s.frequency.value=base*ratio;s.type='sine'
  env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(vol*amp,at+.021)
  env.gain.exponentialRampToValueAtTime(.0001,at+len*decay)
  s.connect(env);env.connect(master);env.connect(echo);s.start(at);s.stop(at+len*decay+.05)
 }
}
export function chime(){
 if(!playing)return
 const t=audio.currentTime
 tone(t,83,.05,1.63,true);tone(t+.12,90,.038,1.81,true)
}
export function toggleSound(){
 if(!audio)start()
 void audio.resume()
 playing=!playing
 if(playing)next=audio.currentTime+.1
 master.gain.setTargetAtTime(playing?.7:0,audio.currentTime,.18)
 return playing
}
let nextBird=0,nextClick=0
function chirp(at:number,hz:number,pan:number){
 const bird=audio.createOscillator(),level=audio.createGain(),stereo=audio.createStereoPanner()
 stereo.pan.value=pan
 bird.frequency.setValueAtTime(hz,at)
 bird.frequency.exponentialRampToValueAtTime(hz*1.36,at+.054)
 bird.frequency.exponentialRampToValueAtTime(hz*.87,at+.17)
 level.gain.setValueAtTime(0,at)
 level.gain.linearRampToValueAtTime(.012,at+.027)
 level.gain.exponentialRampToValueAtTime(.0001,at+.21)
 bird.connect(level).connect(stereo).connect(master)
 bird.start(at);bird.stop(at+.24)
}
function click(at:number,force:number){
 const pin=audio.createOscillator(),level=audio.createGain()
 pin.type='triangle'
 pin.frequency.setValueAtTime(1780+Math.random()*460,at)
 pin.frequency.exponentialRampToValueAtTime(620,at+.015)
 level.gain.setValueAtTime(force,at)
 level.gain.exponentialRampToValueAtTime(.0001,at+.019)
 pin.connect(level).connect(master)
 pin.start(at);pin.stop(at+.02)
}
export function pauseSound(pause:boolean){
 if(!playing)return
 if(pause)void audio.suspend()
 else void audio.resume()
}
export function music(breeze:number,coast:number,speed:number,pedaling:boolean){
 if(!playing)return
 const t=audio.currentTime
 if(nextBird<t){
  const hz=1410+Math.random()*1020,side=Math.random()*1.7-.85
  chirp(t,hz,side);chirp(t+.194,hz*1.14,side)
  if(Math.random()>.4)chirp(t+.52,hz*.95,side)
  nextBird=t+4+Math.random()*9
 }
 if(speed>.38){
  nextClick=Math.max(t,nextClick)
  while(nextClick<t+.087){
   click(nextClick,pedaling?.009:.029)
   nextClick+=2.23/(speed*(pedaling?3:13))
  }
 }
 gust.gain.setTargetAtTime((breeze+speed*.063)*(.091+.035*Math.sin(t*1.17)),t,.37)
 waves.gain.setTargetAtTime((.077+.036*Math.sin(t*.84))*(.3+coast),t,.8)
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
