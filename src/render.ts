import * as T from 'three'
import { scene } from './kit'
import { createReflection } from './water'
import { illumination } from './sky'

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
 const pixel=new T.Vector2(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={
  picture:{value:color.texture},depth:{value:color.depthTexture},
  effects:{value:half.texture},halo:{value:blur.texture},
  pixel:{value:pixel},lens:{value:new T.Vector3(camera.near,camera.far,1)}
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
   c+=.17*texture2D(halo,v).rgb+.027*wide;
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),finish)
 quad.frustumCulled=false
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.02
 const environment=illumination(renderer,hdr)
 const mirror=createReflection(renderer,camera,type)
 function draw(material:T.ShaderMaterial,target:T.WebGLRenderTarget|null){
  quad.material=material
  renderer.setRenderTarget(target)
  renderer.render(quad,screen)
 }
 return {
  resize(){
   const {x:w,y:h}=renderer.getDrawingBufferSize(new T.Vector2())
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
   draw(extract,half)
   draw(diffuse,blur)
   draw(finish,null)
  }
 }
}
