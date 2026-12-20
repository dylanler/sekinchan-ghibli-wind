import * as T from 'three'
import {scene,V,mesh,grain,air,time} from './kit'
import {skyVars} from './sky'
import {occlusion} from './soil'

const reflection={value:null as T.Texture|null}
const projection={value:new T.Matrix4()}

// Reflect the camera across the common water table. The second layer contains
// the sky and scenery, excluding the terrain below the water and the water itself.
export function createReflection(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,type:T.TextureDataType){
 const mirror=new T.PerspectiveCamera()
 mirror.layers.set(1)
 const target=new T.WebGLRenderTarget(1,1,{type})
 reflection.value=target.texture
 const direction=V(),last=V(),prev=V()
 let then=-1
 return {
  resize(w:number,h:number){
   target.setSize(Math.ceil(w*.5),Math.ceil(h*.5))
   then=-1
  },
  render(){
   camera.getWorldDirection(direction)
   // Retain the projective transform with the capture for subpixel motion.
   if(time.value-then<.135&&prev.distanceToSquared(direction)<.0004&&last.distanceToSquared(camera.position)<.018)return
   then=time.value
   prev.copy(direction);last.copy(camera.position)
   mirror.position.copy(last);mirror.position.y*=-1
   direction.y*=-1
   mirror.lookAt(direction.add(mirror.position))
   mirror.projectionMatrix.copy(camera.projectionMatrix)
   mirror.updateMatrixWorld()
   projection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
   const auto=renderer.shadowMap.autoUpdate
   renderer.shadowMap.autoUpdate=false
   renderer.setRenderTarget(target)
   renderer.render(scene,mirror)
   renderer.shadowMap.autoUpdate=auto
  }
 }
}

const surface=new T.ShaderMaterial({
 uniforms:{...skyVars,clock:time,flow:air,grain:{value:grain},reflection,projection,occlusion},
 vertexShader:`
 attribute vec4 path;
 varying vec4 bed;
 varying vec4 mirrorPos;
 uniform mat4 projection;
 void main(){
  bed=vec4(position.xz,-position.y,path.z);
  vec4 p=vec4(position.x,0.,position.z,1.);
  mirrorPos=projection*p;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,
 fragmentShader:`
 varying vec4 bed;
 varying vec4 mirrorPos;
 uniform float flow,clock,uNight;
 uniform vec3 uHorizon,uSun,uMilk;
 uniform sampler2D grain,reflection,occlusion;
 void main(){
  vec2 pos=bed.xy;
  vec3 view=cameraPosition-vec3(pos.x,0.,pos.y);
  float d=length(view);
  vec3 eye=view/d;
  float depth=max(0.,bed.z);
  float paddy=smoothstep(1.,2.1,bed.w);
  // Fine capillary ripples ride on longer undulations. Use the same slopes
  // for the specular highlight and the displacement of reflected silhouettes.
  vec2 drift=vec2(flow*.011,clock*.0032);
  vec3 a=texture2D(grain,pos*vec2(.036,.086)+drift).rgb-.5;
  vec3 b=texture2D(grain,pos.yx*vec2(.033,.072)-drift*.47).rgb-.5;
  vec2 slope=vec2(a.z+b.x,b.z-a.x)*(.48-.29*paddy);
  float shore=smoothstep(.0,.46,depth);
  vec2 uv=mirrorPos.xy/mirrorPos.w*.5+.5;
  uv+=slope*vec2(.016,.046)*(.57+.43*shore)/(1.+.022*d);
  vec3 ref=texture2D(reflection,clamp(uv,.001,.999)).rgb;
  vec3 ray=reflect(-eye,normalize(vec3(slope.x*.31,1.,slope.y*.31)));
  float fresnel=.17+.62*pow(1.-clamp(eye.y,0.,1.),2.);
  float light=1.-.89*uNight;
  vec3 shallow=mix(vec3(.23,.19,.088),vec3(.084,.34,.261),smoothstep(.015,.36,depth+.075*b.z));
  vec3 water=mix(shallow,vec3(.018,.347,.406),smoothstep(.22,1.22,depth));
  water=mix(water,vec3(.075,.23,.19),paddy);
  water*=light*(.89+.23*b.x+.15*a.g);
  vec3 col=mix(water,ref*vec3(.72,.95,1.),(fresnel+.19*paddy)*mix(.4,1.,shore+paddy*.64));
  float spec=pow(max(0.,dot(ray,uSun)),165.);
  float ripple=a.z-b.x*.64+.37*a.y;
  float sunfleck=smoothstep(.315,.412,ripple);
  // Subtle sunlit caustics dancing across shallow paddy & coastal shelves.
  float caust=pow(max(0.,sin(pos.x*2.4+clock*1.35+a.x*4.)*cos(pos.y*2.1-clock*1.1+b.y*4.)),3.)*(1.-smoothstep(.08,.75,depth))*light;
  col+=uMilk*(spec*4.2+sunfleck*(.58+shore*1.52))*(1.-paddy*.84)+uMilk*caust*.16;
  float foam=abs(depth-.054+.092*a.x+.041*sin(4.*pos.y+clock*1.6));
  float lace=(1.-smoothstep(.005,.045,foam))*smoothstep(-.22,.06,b.g);
  col+=uMilk*(.51*lace+.17*(1.-smoothstep(.02,.17,depth)))*(1.-paddy);
  col*=texture2D(occlusion,pos/512.+.5).r;
  gl_FragColor=vec4(mix(col,uHorizon*.92,smoothstep(100.,450.,d)),1.);
 }`
})

// The water mesh shares the land's triangulation and interpolated bed height.
// Only triangles touching the water table need to submit a surface.
export function flood(land:T.BufferGeometry,parent:T.Group){
 const indices=land.index!.array,positions=land.attributes.position
 const wet:number[]=[]
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  if(Math.min(positions.getY(a),positions.getY(b),positions.getY(c))<0)wet.push(a,b,c)
 }
 if(!wet.length)return
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',positions)
 geo.setAttribute('path',land.attributes.path)
 geo.setIndex(wet)
 const water=mesh(parent,geo,surface,0,0,0,false)
 water.renderOrder=2
}
