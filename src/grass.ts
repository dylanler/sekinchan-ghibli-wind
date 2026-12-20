import {clearFoliage,focus,wake} from './visibility'
import {roadDistance,lowClearance,tallClearance} from './roads'
import {radius as axleHeight} from './bicycle'
import * as T from 'three'
import { C,V,scene,canvas,range,sin,cos,rand,tau,smooth,pick,air,wind,time,rimColor } from './kit'
import { ground,bank,track,fieldTone,road,shore,bund,crop } from './land'
import {occlusion} from './soil'
import {yard} from './farms'
function stems(c:CanvasRenderingContext2D,kind:number){
 function blade(x:number,y:number,dx:number,h:number,w:number,shade:number){
  c.beginPath();c.moveTo(x-w,y)
  c.quadraticCurveTo(x+dx*.28-w,y-h*.85,x+dx,y-h)
  c.quadraticCurveTo(x+dx*.39+w*.6,y-h*.68,x+w,y)
  const gradient=c.createLinearGradient(x,y,x,y-h)
  gradient.addColorStop(0,'rgb(44,48,34)');gradient.addColorStop(.63,'rgb('+shade+','+shade+','+shade+')')
  gradient.addColorStop(1,kind>1?'#d9ecc8':'#ffffca');c.fillStyle=gradient;c.fill()
 }
 if(kind===4){
  for(let i=0;i<17;i++)blade(range(225,287),530,range(-187,187),range(205,486),range(6,15),range(156,244))
  return
 }
 for(let i=0;i<(kind===0?104:59);i++){
  const x=range(40,472)
  blade(x,521,(x-256)*.14+range(-68,68),range(107,kind===0?439:330),range(2,6.5),range(124,245))
 }
 for(let i=0;i<(kind===1?30:12);i++){
  let x=range(59,455),y=range(42,280),dx=range(-69,69),s=x-dx
  c.strokeStyle=kind===1?'#ddd687':'#d6edb2';c.lineWidth=range(2,4);c.beginPath();c.moveTo(s,520);c.quadraticCurveTo(s,y,x,y);c.stroke()
  if(kind<2){
   c.fillStyle=pick(['#fff79c','#fff5aa','#f4d16e','#ffe385','#fce99b'])
   for(let j=0;j<15;j++){
    c.beginPath();c.ellipse(x+dx*.44*j/15+range(-4,4),y+j*j*.23,range(1.3,3.3),6,-dx*.012+rand()-.5,0,tau);c.fill()
   }
  }else{
   const color=kind===2?pick(['#ff421f','#fa3a19','#ff7841','#f92617']):pick(['#ffffed','#fffef8','#ffdc55'])
   if(i%3!==0)continue
   const r=range(6,16)
   c.fillStyle=color
   for(let j=0;j<7;j++){
    c.beginPath();c.ellipse(x+r*.72*sin(j*.898),y+r*.54*cos(j*.898),r*.53,r*.83,-j*.898,0,tau);c.fill()
   }
   c.fillStyle=kind===3?'#ffb11f':'#843518';c.beginPath();c.ellipse(x,y,r*.46,r*.36,0,0,tau);c.fill()
  }
 }
}
const atlas=canvas(2560,512,c=>{
 for(let k=0;k<5;k++){stems(c,k);c.translate(512,0)}
})
const fields=new T.MeshLambertMaterial({map:atlas,alphaTest:.355,alphaToCoverage:true,side:T.DoubleSide,vertexColors:false})
fields.onBeforeCompile=s=>{
 clearFoliage(s)
 Object.assign(s.uniforms,{air,wind,uTime:time,occlusion,rimColor,uRider:{value:focus},uWake:{value:wake}})
 s.vertexShader='uniform vec3 rimColor,uRider,uWake;uniform sampler2D occlusion;uniform float air,wind,uTime;attribute vec4 offset;attribute vec4 tone; varying vec4 tint;\n'+s.vertexShader
 .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv.x=(vMapUv.x+tone.a)*.2;')
 .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(.0,1.,.0);')
 .replace('#include <begin_vertex>',`
   vec3 transformed=offset.xyz;
   float h=position.y;
   float phase=offset.x*.99-offset.z*.58+air*2.36;
   float gust=sin(phase)*.53+.24*sin(phase*2.6+offset.z*.8)+sin(.28*offset.z+uTime*1.4)*.32;
   float wave=sin(offset.x*.45+offset.z*.19+air*2.9+.7*gust);
   gust=.78*gust+.28*wave;
   float sway=(.14+gust*.31)*wind;
   vec3 right=vec3(viewMatrix[0].x,0.,viewMatrix[2].x);
   float cut=1.-step(.32,offset.w);
   float width=mix(tone.a>1.5?1.05:1.51,2.35,cut);
   transformed+=right*position.x*offset.w*width;
   float distanceToViewer=distance(offset.xyz,cameraPosition);
   float altitude=abs(offset.y-cameraPosition.y);
   float farFade=smoothstep(.45,1.25,distanceToViewer)*(1.-smoothstep(15.,35.,altitude))*(1.-smoothstep(35.,75.,distanceToViewer));
   // Flowing rider parting + slipstream wake: stalks bend smoothly outward & bow low as you ride through.
   vec2 toStalk=offset.xz-uRider.xz;
   float rDist=length(toStalk);
   float rSpeed=uWake.y;
   float partRadius=2.55+min(1.5,rSpeed*.15);
   float nearHeight=1.-smoothstep(1.2,4.2,abs(uRider.y-offset.y));
   float partStrength=smoothstep(partRadius,.22,rDist)*nearHeight;
   vec2 partDir=rDist>.001?toStalk/rDist:vec2(1.,0.);
   vec2 velDir=rSpeed>.05?normalize(uWake.xz):vec2(0.,-1.);
   float wakeAlign=max(0.,dot(-toStalk,velDir));
   float wakeTrail=smoothstep(4.2,.0,rDist)*smoothstep(0.,2.4,wakeAlign)*min(1.,rSpeed*.14)*nearHeight;
   float bendAmt=min(1.25,partStrength*(.95+min(.45,rSpeed*.06))+wakeTrail*.55);
   float tip=h*h;
   transformed.y+=h*offset.w*(1.-abs(sway)*.17-bendAmt*.54*tip)*farFade;
   transformed.x-=offset.w*tip*sway;
   transformed.xz+=partDir*(bendAmt*offset.w*1.18*tip)+velDir*(wakeTrail*offset.w*.42*tip);
   transformed.xz+=vec2(-right.z,right.x)*position.x*offset.w*.21*sin(offset.z*44.);
   float shadow=texture2D(occlusion,offset.xz/512.+.5).r;
   float glint=smoothstep(.64,1.,wave)*wind*h*step(tone.a,1.);
   tint=vec4((tone.rgb*(.68+.62*h+.24*cut+.28*gust*wind)+rimColor*.22*glint)*shadow,tone.a);
 `)
 s.fragmentShader='varying vec4 tint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  float flower=step(1.5,tint.w)*step(tint.w,3.5)*smoothstep(.35,.5,diffuseColor.r)*smoothstep(.083,.26,diffuseColor.r-diffuseColor.g+max(.0,diffuseColor.b-.75));
  diffuseColor.rgb*=mix(tint.rgb,vec3(1.05),flower);
 `).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= faceDirection;')
}
const geo=new T.PlaneGeometry(1,1,1,1).translate(0,.5,0)
type Batch={positions:number[],tones:number[]}
const batch=():Batch=>({positions:[],tones:[]})
function show(b:Batch,rangeLimit=0){
 if(!b.positions.length)return
 const g=new T.InstancedBufferGeometry()
 g.setIndex(geo.index);g.setAttribute('position',geo.attributes.position);g.setAttribute('uv',geo.attributes.uv);g.setAttribute('normal',geo.attributes.normal)
 g.setAttribute('offset',new T.InstancedBufferAttribute(new Float32Array(b.positions),4))
 g.setAttribute('tone',new T.InstancedBufferAttribute(new Float32Array(b.tones),4))
 g.instanceCount=b.positions.length/4
 const o=new T.Mesh(g,fields);o.receiveShadow=true
 o.updateMatrix();o.matrixAutoUpdate=false
 g.boundingSphere=new T.Sphere().setFromPoints(Array.from({length:g.instanceCount},(_,i)=>V().fromArray(b.positions,i*4)))
 g.boundingSphere.radius+=3
 if(rangeLimit)tiles.push({o,rangeLimit,center:g.boundingSphere.center})
 scene.add(o)
}
const tiles:{o:T.Mesh,rangeLimit:number,center:T.Vector3}[]=[]
export function updateGrass(v:T.Vector3){
 for(const {o,center,rangeLimit} of tiles)o.visible=center.distanceToSquared(v)<rangeLimit**2
}
const green=C('#95c73e'),yellow=C('#fdd644'),emerald=C('#2c733b'),meadow=C('#a7bf38')
function plant(b:Batch,x:number,z:number,scale:number,flowers=false){
 const w=bank(x,z)
 if(w<.61||x>shore(z)-5.4||yard(x,z)<.05)return
 const ridge=bund(x,z)
 if(ridge<.28&&w>1.62&&ground(x,z)<1)return
 const y=ground(x,z)
 if(y<.065)return
 const distance=roadDistance(x,z)
 if(distance<lowClearance)return
 const variety=fieldTone(x,z)+.09*sin(x*2.72+z)+rand()*.15
 const grass=w<1.92||ridge<.73||y>2
 const hue=grass?emerald.clone().lerp(meadow,rand()):green.clone().lerp(yellow,smooth(.49,.92,variety))
 let h=(flowers?range(.38,.76):grass?range(.33,.72):range(.82,1.17))*scale
 const k=flowers?(rand()>.63?2:3):Number(!grass&&variety>.52)
 // Half width, out-of-plane tilt and maximum gust fit inside 1.25h
 // for standing rice, 1.68h for the wider, cropped patches.
 // Keep a cropped verge, then ease up to full-height rice behind it.
 const edge=distance-tallClearance-.001
 h=Math.min(h,Math.max((axleHeight-.05)*range(.78,1),edge/1.25))
 if(distance<lowClearance+h*(h<.32?1.68:1.25))return
 if(flowers)hue.lerp(emerald,.5)
 hue.multiplyScalar(range(.74,1.16))
 b.positions.push(x,y-(h<.32?.037:.09),z,h)
 b.tones.push(hue.r,hue.g,hue.b,k)
}
export function plantFields(){
 for(let tx=-13;tx<=8;tx++)for(let tz=-13;tz<=12;tz++){
  const mid=batch(),near=batch(),far=batch()
  const x=tx*18,z=tz*18
  for(let i=0;i<226;i++)plant(far,x+18*rand(),z+18*rand(),1.43)
  // Thicken the slopes and the far edge of the mown verge.
  for(let i=0;i<485;i++){
   const a=x+18*rand(),b=z+18*rand()
   if(ground(a,b)>1.4)plant(mid,a,b,1.39)
   else if(track(a,b)>2.7&&track(a,b)<6.5)plant(mid,a,b,1.14)
  }
  for(let i=0;i<340;i++)plant(mid,x+18*rand(),z+18*rand(),1)
  for(let i=0;i<602;i++)plant(near,x+18*rand(),z+18*rand(),.95)
  for(let i=0;i<160;i++){
   const a=x+18*rand(),b=z+18*rand()
   if(track(a,b)<6.5||bank(a,b)<2)plant(near,a,b,1,true)
  }
  // Neat rows of newly transplanted seedlings leave the flooded bed visible.
  for(let i=0;i<40;i++)for(let j=0;j<32;j++){
   const u=x+(i+.5)*.45,v=z+(j+.5)*.5625
   if(crop(u,v)>=.34||bund(u,v)<.79||bank(u,v)<2.26||ground(u,v)>-.062)continue
   const h=.35+.14*rand()+.044*sin(u*.9+v*.45)
   const px=u+range(-.038,.038),pz=v+range(-.048,.048)
   if(roadDistance(px,pz)<tallClearance+1.25*h)continue
   const row=j%2===0?far:mid
   row.positions.push(px,-.058,pz,h)
   row.tones.push(.32+rand()*.16,.79+rand()*.15,.06,4)
  }
  show(far,83);show(mid,54);show(near,31)
 }
 const verge=batch()
 for(let i=0;i<4600;i++){
  const z=range(-33,8),sign=i%2?1:-1,x=road(z)+sign*range(5.1,10.3)
  plant(verge,x,z,range(.7,1.32),rand()<.09+sin(z*1.61+sign)*.08)
 }
 show(verge,58)
}
