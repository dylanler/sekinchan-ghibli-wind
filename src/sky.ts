import * as T from 'three'
import { V,C,scene,grain,time,wind,air,animated,clamp,mix,rimColor,rimSun } from './kit'
export const moods=[
 {name:'Morning Dew',top:'#1168d1',horizon:'#fce5b5',low:'#4cc8ff',mist:'#c0e0f1',shade:'#6688ad',milk:'#fffae1',sun:'#ffe7b9',sky:'#e2f6ff',ground:'#d8bfaa',power:2.98,fill:1.21,night:0,monsoon:0,fog:.00255},
 {name:'Golden Hour Sekinchan',top:'#0764ca',horizon:'#ffe2aa',low:'#ffcf82',mist:'#d6d7d6',shade:'#6c83ad',milk:'#fff0c6',sun:'#ffca7a',sky:'#fff0d4',ground:'#caa99a',power:4.08,fill:1.27,night:0,monsoon:0,fog:.00266},
 {name:'Monsoon Senja',top:'#1b314c',horizon:'#df8f63',low:'#486c86',mist:'#8197a8',shade:'#2d3f58',milk:'#f2c199',sun:'#ff9d5c',sky:'#90aec6',ground:'#566972',power:2.35,fill:1.06,night:.14,monsoon:1,fog:.00385},
 {name:'Twilight Rose',top:'#5c4aa6',horizon:'#ffb77d',low:'#f68294',mist:'#df9ea6',shade:'#6b4b90',milk:'#ffb6b5',sun:'#ff886a',sky:'#edb0c7',ground:'#786ca8',power:2.74,fill:1.16,night:.24,monsoon:0,fog:.00295},
 {name:'Firefly Night',top:'#071033',horizon:'#4a6292',low:'#153e7b',mist:'#2c4470',shade:'#1a2554',milk:'#6381a4',sun:'#7ea1f0',sky:'#7a97e2',ground:'#4063b5',power:1.02,fill:.76,night:1,monsoon:0,fog:.00315}
]
export let mood=1
export const night={value:0}
export const monsoon={value:0}
export const fogScale={value:1}
export const rimBoost={value:1}
const colors=['top','horizon','low','milk','shade'] as const
const moodColors=moods.map(m=>({
 top:C(m.top),horizon:C(m.horizon),low:C(m.low),mist:C(m.mist),
 shade:C(m.shade),milk:C(m.milk),sun:C(m.sun),sky:C(m.sky),ground:C(m.ground)
}))
const clouds=new T.TextureLoader().load('/clouds.png')
clouds.wrapS=T.RepeatWrapping;clouds.minFilter=T.LinearMipMapLinearFilter
export const skyVars={
 uTop:{value:new T.Color()},uLow:{value:new T.Color()},uHorizon:{value:new T.Color()},
 uMilk:{value:new T.Color()},uShade:{value:new T.Color()},uClouds:{value:clouds},uBrush:{value:grain},uNight:night,uTime:time,uAir:air,
 uSun:{value:V(-.58,.51,-.67).normalize()}
}
export const skySource=`
uniform sampler2D uClouds,uBrush;
uniform float uAir,uTime,uNight;
uniform vec3 uTop,uLow,uHorizon,uShade,uMilk,uSun;
float hash(vec2 p) {vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec3 sky(vec3 dir){
 float h=dir.y,az=atan(dir.x,-dir.z)/6.283185;
 vec3 base=mix(uLow,uTop,smoothstep(.04,.39,h));
 base=mix(base,uTop*vec3(.25,.52,.74),smoothstep(.32,.96,h));
 base=mix(base,uHorizon,1.-smoothstep(-.08,.14,h));
 float d=distance(dir,uSun);
 base+=mix(vec3(1.0,.83,.48),vec3(.36,.54,.95),uNight)*(.45*exp(-d*6.)+1.48*exp(-d*24.)+9.*(1.-smoothstep(.027,.029,d)));
 if(uNight>.05){
   vec2 s=vec2(az,asin(h)*.159155)*1250.;
   float r=hash(floor(s));
   if(r>.982)base+=uNight*smoothstep(.0,.22,h)*pow(max(0.,1.-length(fract(s)-.5)*2.5),2.)*(.64+.31*sin(uTime*2.+r*1400.));
 }
 // Vary the density inside each cloud, preserving the larger
 // billows and painting wisps of high cloud across the blue openings.
 vec2 uv=vec2(az+.497+sin(uAir*.052)*.012+.034*sin(az*6.283185),asin(max(.0,h))*.892);
 vec3 brush=texture2D(uBrush,uv*vec2(14.,2.2)).rgb-.5;
 vec3 wash=texture2D(uBrush,uv*vec2(4.,.7)).rgb-.5;
 uv+=vec2(.0011,.0048)*(brush.xy+wash.xy);
 // Longitude wraps at the back of the panorama. Sample with an
 // explicit mip level so the jump from 1 to 0 cannot blur a vertical seam.
 vec4 wisps=textureLod(uClouds,uv*vec2(1.,1.64)+vec2(.32,.038),1.);
 base=mix(base,mix(uShade,uMilk,wisps.r*.9),wisps.a*(1.-smoothstep(.14,.37,h))*.7);
 base*=1.+.058*wash.g+.034*brush.r;
 vec4 cloud=textureLod(uClouds,uv,.38);
 float light=clamp((cloud.r-.164)*1.22+.11*wash.x+.063*brush.z,0.,1.);
 vec3 fill=mix(uShade,uMilk*(1.63-.5*uNight),pow(light,1.6));
 fill+=uMilk*exp(-8.*d)*2.1;
 base=mix(base,uHorizon*1.4,1.-smoothstep(-.06,.065,h));
 fill=mix(fill,base,.41*(1.-smoothstep(.0,.13,h)));
 return mix(base,fill,cloud.a*smoothstep(-.015,.05,h));
}
`
const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight()
const fog=new T.FogExp2('#f9e8c5',.00266)
scene.add(hemi,sun,sun.target);scene.fog=fog
const dome=new T.Mesh(new T.SphereGeometry(900,64,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:skyVars,
 vertexShader:`varying vec3 direction;
 void main(){direction=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
 fragmentShader:`varying vec3 direction;
 ${skySource}
 void main(){
 gl_FragColor=vec4(sky(normalize(direction)),1.);
 #include <colorspace_fragment>
 }`
}))
dome.frustumCulled=false;dome.renderOrder=-5;scene.add(dome)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:5,far:220})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.014;sun.shadow.bias=-.000074;sun.shadow.radius=2
let center=V(),dir=V(),goal=V()
const _right=V(),_up=V()
const sunAngles:[number,number,number][]=[
 [-.8,.86,-.58],
 [-.69,.37,-.86],
 [-.84,.24,-.68],
 [-.8,.16,-.58],
 [-.8,.55,-.58]
]
export function setLighting(index:number,instant=false){
 mood=clamp(index,0,moods.length-1)|0
 const a=sunAngles[mood]
 goal.set(a[0],a[1],a[2]).normalize()
 if(instant)dir.copy(goal)
 sun.shadow.needsUpdate=true;update(instant?1:0)
}
function update(f:number){
 const m=moods[mood],mc=moodColors[mood]
 night.value=mix(night.value,m.night,f)
 monsoon.value=mix(monsoon.value,m.monsoon,f)
 fog.color.lerp(mc.mist,f)
 fog.density=mix(fog.density,m.fog*fogScale.value,f||.18)
 for(const k of colors){
  const name='u'+k[0].toUpperCase()+k.slice(1)
  ;(skyVars[name as keyof typeof skyVars].value as T.Color).lerp(mc[k],f)
 }
 hemi.color.lerp(mc.sky,f);hemi.groundColor.lerp(mc.ground,f)
 sun.color.lerp(mc.sun,f);sun.intensity=mix(sun.intensity,m.power,f)
 hemi.intensity=mix(hemi.intensity,m.fill,f)
 dir.lerp(goal,f).normalize()
 skyVars.uSun.value.copy(dir)
 rimSun.value.copy(dir);rimColor.value.copy(sun.color).multiplyScalar(sun.intensity*.41*rimBoost.value)
 scene.environmentIntensity=mix(scene.environmentIntensity,.48-.29*night.value-.06*monsoon.value,f)
 sun.position.copy(center).addScaledVector(dir,100);sun.target.position.copy(center)
}
export function followLight(pos:T.Vector3){
 // Snap the projected focus to a shadow texel, in light space (zero per-frame allocations).
 _right.set(dir.z,0,-dir.x).normalize()
 _up.crossVectors(dir,_right)
 const step=52/sun.shadow.mapSize.x
 center.copy(pos)
 const dr=pos.dot(_right)
 center.addScaledVector(_right,Math.round(dr/step)*step-dr)
 const du=pos.dot(_up)
 center.addScaledVector(_up,Math.round(du/step)*step-du)
 update(0)
}
// Ethereal volumetric sunlight shafts drifting softly across the Sekinchan sky horizon.
const shaftRig=new T.Group()
shaftRig.renderOrder=3
const shaftMat=new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 uniforms:{uColor:rimColor,uNight:night,uMonsoon:monsoon,uTime:time},
 vertexShader:`varying vec2 vUv; varying float vFade;
  void main(){
   vUv=uv;
   vec4 wp=modelMatrix*vec4(position,1.);
   vec3 viewDir=normalize(cameraPosition-wp.xyz);
   vec3 n=normalize(mat3(modelMatrix)*normal);
   vFade=pow(abs(dot(viewDir,n)),.55);
   gl_Position=projectionMatrix*viewMatrix*wp;
  }`,
 fragmentShader:`varying vec2 vUv; varying float vFade;
  uniform vec3 uColor; uniform float uNight,uMonsoon,uTime;
  void main(){
   float across=pow(max(0.,sin(vUv.x*3.14159265)),3.4);
   float vertical=smoothstep(0.,.45,vUv.y)*(1.-smoothstep(.52,1.,vUv.y));
   float shimmer=.85+.15*sin(vUv.x*7.+uTime*.4);
   float strength=(1.-uNight*.9)*(.032+.022*uMonsoon);
   float alpha=across*vertical*vFade*shimmer*strength;
   gl_FragColor=vec4(uColor*vec3(1.12,.96,.78),alpha);
  }`
})
for(let i=0;i<7;i++){
 const w=18+i*3.5,h=88+i*6
 const g=new T.PlaneGeometry(w,h)
 const m=new T.Mesh(g,shaftMat)
 m.position.set(-72+i*24,38,-85-i*14)
 m.rotation.set(.18,.42+i*.06,-.32)
 m.frustumCulled=false
 shaftRig.add(m)
}
scene.add(shaftRig)
setLighting(1,true)
animated.push((t,dt)=>{
 air.value+=dt*wind.value
 update(clamp(dt*3))
 shaftRig.position.set(center.x,0,center.z)
 shaftRig.rotation.y=Math.sin(t*.07)*.04
})

// Capture just the dome and the bounced light from the paddies. Refilter once
// per lighting preset, without fetching an HDRI or replacing the visible sky.
export function illumination(renderer:T.WebGLRenderer,hdr:boolean){
 if(!hdr)return ()=>{}
 const pmrem=new T.PMREMGenerator(renderer),probe=new T.Scene()
 const sky=dome.clone()
 const earth=new T.Mesh(new T.PlaneGeometry(1800,1800),new T.MeshBasicMaterial())
 earth.rotation.x=-Math.PI/2;earth.position.y=-3
 probe.add(sky,earth)
 const cache=new Map<number,T.WebGLRenderTarget>()
 let current=-1
 return ()=>{
  if(current===mood||current>=0&&dir.distanceToSquared(goal)>.0006)return
  current=mood
  if(!cache.has(mood)){
   earth.material.color.copy(hemi.groundColor).multiplyScalar(.46)
   cache.set(mood,pmrem.fromScene(probe,0,.1,1250,{size:64}))
  }
  scene.environment=cache.get(mood)!.texture
 }
}
