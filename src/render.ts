import * as T from 'three'
import { scene, time } from './kit'
import { createReflection } from './water'
import { illumination, night, monsoon } from './sky'

// Keep the whole lighting chain linear, including reflection, AO and bloom.
// Only the final drawing-buffer pass applies the display transform.
export function createPipeline(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,software:boolean){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 const color=new T.WebGLRenderTarget(1,1,{
  type,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
  samples:software?0:Math.min(4,renderer.capabilities.maxSamples)
 })
 const half=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
 const blur=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
 const pixel=new T.Vector2(),drawSize=new T.Vector2(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={
  picture:{value:color.texture},depth:{value:color.depthTexture},
  effects:{value:half.texture},halo:{value:blur.texture},
  pixel:{value:pixel},lens:{value:new T.Vector3(camera.near,camera.far,1)},
  uBloom:{value:1.08},uVignette:{value:.22},uContrast:{value:1.04},uWarmth:{value:.035},
  uNight:night,uMonsoon:monsoon,uTime:time
 }
 function pass(fragment:string){
  return new T.ShaderMaterial({
   depthTest:false,depthWrite:false,uniforms,
   vertexShader:`varying vec2 v;
   void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 v;
   uniform sampler2D picture,depth,effects,halo;
   uniform vec2 pixel;
   uniform vec3 lens;
   uniform float uBloom,uVignette,uContrast,uWarmth,uNight,uMonsoon,uTime;
   `+fragment
  })
 }
 // Symmetric horizon samples cancel on slopes. Reject discontinuities
 // outside the local neighbourhood to avoid outlines around distant objects.
 const extract=pass(`
  float viewDepth(vec2 uv){
   return lens.x*lens.y/(lens.y-texture2D(depth,uv).r*(lens.y-lens.x));
  }
  float horizon(vec2 uv,float z,float radius){
   float dz=z-viewDepth(uv);
   return dz*inversesqrt(radius*radius+dz*dz)*(1.-smoothstep(.13,.54,abs(dz)));
  }
  float pairAO(vec2 offset,float z){
   float r=length(offset)*z*lens.z;
   vec2 d=offset*pixel;
   return max(0.,horizon(v-d,z,r)+horizon(v+d,z,r)-.09);
  }
  void main(){
   float z=viewDepth(v),ao=0.;
   if(z<40.){
    float s=clamp(.115/(lens.z*z),2.,17.);
    ao=pairAO(vec2(s,0.),z)+pairAO(vec2(0.,s),z)
      +pairAO(vec2(.38,.38)*s,z)+pairAO(vec2(-.38,.38)*s,z);
    ao=min(.39,ao*.11)*(1.-smoothstep(17.,40.,z));
   }
   vec3 c=texture2D(picture,v).rgb;
   float light=max(c.r,max(c.g,c.b));
   gl_FragColor=vec4(min(c,vec3(6.))*smoothstep(${hdr?'1.15,2.25':'.83,.99'},light),ao);
  }`)
 const diffuse=pass(`
  void main(){
   vec3 c=vec3(0.);
   for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
    vec2 d=vec2(float(i),float(j));
    c+=texture2D(effects,v+pixel*3.8*d).rgb*exp(-.38*dot(d,d));
   }
   gl_FragColor=vec4(c*.125,1.);
  }`)
 const finish=pass(`
  float dither(vec2 p){
   return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5;
  }
  void main(){
   vec3 c=texture2D(picture,v).rgb;
   ${color.samples?'':`
   // Subpixel coverage on alpha-cut vegetation and fine cables.
   vec3 dx=texture2D(picture,v+vec2(pixel.x,0.)).rgb+texture2D(picture,v-vec2(pixel.x,0.)).rgb;
   vec3 dy=texture2D(picture,v+vec2(0.,pixel.y)).rgb+texture2D(picture,v-vec2(0.,pixel.y)).rgb;
   vec3 delta=abs(c-.25*(dx+dy));
   c=mix(c,.25*(dx+dy),.34*smoothstep(.05,.33,max(delta.r,max(delta.g,delta.b))));
   `}
   c*=1.-texture2D(effects,v).a;
   vec2 d=pixel*9.;
   vec3 wide=texture2D(halo,v+d).rgb+texture2D(halo,v-d).rgb
     +texture2D(halo,v+vec2(d.x,-d.y)).rgb+texture2D(halo,v+vec2(-d.x,d.y)).rgb;
   c+=(.17*texture2D(halo,v).rgb+.027*wide)*uBloom;
   // Subtle filmic Malaysian golden-hour / monsoon split-tone grade & micro-contrast.
   float luma=dot(c,vec3(.2126,.7152,.0722));
   vec3 warmLift=mix(vec3(1.+uWarmth,1.+uWarmth*.25,1.-uWarmth*.7),vec3(.93,.98,1.07),clamp(uNight*.85+uMonsoon*.45,0.,1.));
   c*=mix(vec3(1.),warmLift,smoothstep(.06,.85,luma));
   c=max(vec3(0.),mix(vec3(luma),c,1.+.07*(1.-uNight*.4)));
   c=pow(max(c,vec3(0.)),vec3(uContrast));
   // Subtle cinema vignette preserving sunlit center clarity.
   vec2 centered=v-.5;
   float vig=1.-dot(centered,centered)*uVignette;
   c*=clamp(vig,.78,1.);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor.rgb+=dither(gl_FragCoord.xy+fract(uTime))*.0035;
  }`)
 const quadGeo=new T.PlaneGeometry(2,2)
 const quad=new T.Mesh(quadGeo,finish)
 quad.frustumCulled=false
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.04
 const environment=illumination(renderer,hdr)
 const mirror=createReflection(renderer,camera,type)
 function draw(material:T.ShaderMaterial,target:T.WebGLRenderTarget|null){
  quad.material=material
  renderer.setRenderTarget(target)
  renderer.render(quad,screen)
 }
 let sceneCalls=0,sceneTriangles=0
 return {
  uniforms,
  getStats:()=>({calls:sceneCalls,triangles:sceneTriangles}),
  setGrade(opts:{bloom?:number,vignette?:number,contrast?:number,warmth?:number,exposure?:number}){
   if(opts.bloom!==undefined)uniforms.uBloom.value=opts.bloom
   if(opts.vignette!==undefined)uniforms.uVignette.value=opts.vignette
   if(opts.contrast!==undefined)uniforms.uContrast.value=opts.contrast
   if(opts.warmth!==undefined)uniforms.uWarmth.value=opts.warmth
   if(opts.exposure!==undefined)renderer.toneMappingExposure=opts.exposure
  },
  resize(){
   renderer.getDrawingBufferSize(drawSize)
   const w=Math.max(1,drawSize.x),h=Math.max(1,drawSize.y)
   color.setSize(w,h)
   mirror.resize(w,h)
   half.setSize(Math.ceil(w/2),Math.ceil(h/2))
   blur.setSize(Math.ceil(w/4),Math.ceil(h/4))
   pixel.set(1/w,1/h)
  },
  render(){
   uniforms.lens.value.z=2*pixel.y/camera.projectionMatrix.elements[5]
   environment()
   mirror.render()
   renderer.setRenderTarget(color)
   renderer.render(scene,camera)
   sceneCalls=renderer.info.render.calls
   sceneTriangles=renderer.info.render.triangles
   draw(extract,half)
   draw(diffuse,blur)
   draw(finish,null)
  },
  dispose(){
   color.dispose();half.dispose();blur.dispose()
   extract.dispose();diffuse.dispose();finish.dispose();quadGeo.dispose()
  }
 }
}
