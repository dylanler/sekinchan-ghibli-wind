import * as T from 'three'
import { V,C,scene,grain,time,wind,air,animated,clamp,mix,rimColor,rimSun } from './kit'
export const moods=[
 {name:'Morning Dew',top:'#1168d1',horizon:'#fce5b5',low:'#4cc8ff',mist:'#c0e0f1',shade:'#6688ad',milk:'#fffae1',sun:'#ffe7b9',sky:'#e2f6ff',ground:'#d8bfaa',power:2.94,fill:1.21,night:0},
 {name:'Golden Hour Sekinchan',top:'#086ed5',horizon:'#ffe6b6',low:'#ffda99',mist:'#d1dce2',shade:'#7189b0',milk:'#fff2ce',sun:'#ffd188',sky:'#fff1d9',ground:'#c9b3aa',power:3.94,fill:1.29,night:0},
 {name:'Twilight Rose',top:'#6556ad',horizon:'#ffbc83',low:'#fa8a97',mist:'#e5a4aa',shade:'#745297',milk:'#ffbbba',sun:'#ff9073',sky:'#efb5ca',ground:'#7e72ac',power:2.65,fill:1.18,night:.21},
 {name:'Firefly Night',top:'#081238',horizon:'#526997',low:'#174381',mist:'#334c78',shade:'#1f2a5c',milk:'#6684a3',sun:'#799bea',sky:'#7c98e0',ground:'#4468bb',power:.94,fill:.74,night:1}
]
export let mood=0
export const night={value:0}
const colors=['top','horizon','low','milk','shade'] as const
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
export function setLighting(index:number,instant=false){
 mood=index
 goal.set(mood===1?-.69:-.8,[.86,.37,.16,.55][mood],mood===1?-.86:-.58).normalize()
 if(instant)dir.copy(goal)
 sun.shadow.needsUpdate=true;update(instant?1:0)
}
function update(f:number){
 const m=moods[mood]
 night.value=mix(night.value,m.night,f)
 fog.color.lerp(C(m.mist),f)
 for(const k of colors){
  const name='u'+k[0].toUpperCase()+k.slice(1)
  ;(skyVars[name as keyof typeof skyVars].value as T.Color).lerp(C(m[k]),f)
 }
 hemi.color.lerp(C(m.sky),f);hemi.groundColor.lerp(C(m.ground),f)
 sun.color.lerp(C(m.sun),f);sun.intensity=mix(sun.intensity,m.power,f)
 hemi.intensity=mix(hemi.intensity,m.fill,f)
 dir.lerp(goal,f).normalize()
 skyVars.uSun.value.copy(dir)
 rimSun.value.copy(dir);rimColor.value.copy(sun.color).multiplyScalar(sun.intensity*.38)
 scene.environmentIntensity=mix(scene.environmentIntensity,.46-.29*night.value,f)
 sun.position.copy(center).addScaledVector(dir,100);sun.target.position.copy(center)
}
export function followLight(pos:T.Vector3){
 // Snap the projected focus to a shadow texel, in light space.
 const right=V(dir.z,0,-dir.x).normalize(),up=V().crossVectors(dir,right)
 const step=52/sun.shadow.mapSize.x
 center.copy(pos)
 for(const axis of [right,up]){
  const d=pos.dot(axis)
  center.addScaledVector(axis,Math.round(d/step)*step-d)
 }
 update(0)
}
setLighting(1,true)
animated.push((_,dt)=>{air.value+=dt*wind.value;update(clamp(dt*3))})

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
