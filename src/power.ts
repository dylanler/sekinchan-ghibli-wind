import {obstacles} from './visibility'
import {clearOfRoad} from './roads'
import * as T from 'three'
import { Pt,scene,group,bake,box,tube,beam,sin,cos,mix,finish,solids } from './kit'
import { ground } from './land'
import { contactAO } from './soil'

// Double-circuit lattice transmission towers. Carry the six conductors
// from the ends of the insulator strings, plus the two earth wires.
export function transmission(){
 const steel=finish('#435255',.52,.5),brace=finish('#344448',.61,.38)
 const type=group(scene)
 const levels=[[0,2.42],[2.55,1.89],[4.88,1.43],[7.21,.94],[9.47,.77],[11.6,.7],[13.81,.59],[15.68,.51],[17.76,.34],[19.6,.21]]
 for(let j=0;j<levels.length-1;j++){
  const [h,w]=levels[j],[y,r]=levels[j+1]
  for(const a of [-1,1])for(const b of [-1,1]){
   const p:Pt=[a*w,h,b*w],q:Pt=[a*r,y,b*r]
   if(j===0)box(type,'#b5a585',a*w,-.1,b*w,.59,1.7,.59)
   beam(type,steel,p,q,.092,.078,4)
   beam(type,steel,p,[-a*w,h,b*w],.043,.043,4)
   beam(type,brace,p,[a*r,y,-b*r],.049,.049,4)
   beam(type,brace,p,[-a*r,y,b*r],.049,.049,4)
   if(j>1)beam(type,steel,[a*w,h,b*w],[0,(y+h)*.5,b*(r+w)/2],.032,.032,4)
  }
 }
 const ends:Pt[]=[]
 for(const [h,w] of [[11.6,3.74],[15.68,4.14],[19.6,3.29]]){
  for(const s of [-1,1]){
   for(const side of [-1,1]){
    const z=.38*side
    beam(type,steel,[0,h,z],[s*w,h,z],.066,.066,4)
    beam(type,steel,[0,h+1.38,z],[s*w,h,z],.059,.059,4)
    for(let i=0;i<9;i++){
     const v=i/9
     beam(type,brace,[s*w*v,h,z],[s*w*(i+1)/9,h+1.38*(1-v-1/9)*((i+1)%2),z],.038,.038,4)
     if(i%2===0&&i<8)beam(type,steel,[s*w*(i+1)/9,h+1.38*(1-v-1/9),z],[s*w*(i+2)/9,h,z],.034,.034,4)
    }
   }
   beam(type,steel,[s*w,h,-.4],[s*w,h,.4],.055)
   for(let i=0;i<8;i++)tube(type,'#37544f',s*w,h-.14*i,0,.086,.138,.13,7)
   ends.push([s*w,h-1.17,0])
  }
 }
 for(const s of [-1,1]){
  beam(type,steel,[0,19.5,s*.22],[s*.92,21.43,0],.081,.048,4)
  ends.push([s*.92,21.43,0])
 }
 bake(type);type.removeFromParent()
 const sites=[[-103,131],[-81,73],[-46,21],[-20,-28.9],[-12,-98],[30,-128],[41.8,-187],[52,-238]].filter(([x,z])=>clearOfRoad(x,z,4.4))
 let prior:Pt[]=[]
 for(const [j,[x,z]] of sites.entries()){
  const y=ground(x,z),angle=j<3?-.55:-.46
  obstacles.push({x,z,r:4.4,h:y+21.6})
  const tower=type.clone()
  tower.position.set(x,y,z);tower.rotation.y=angle;scene.add(tower)
  const lines:Pt[][]=[]
  prior=ends.map(([dx,h],i)=>{
   const q:Pt=[x+cos(angle)*dx,y+h,z-sin(angle)*dx]
   if(j>0){
    const a=prior[i],points:Pt[]=[]
    for(let n=0;n<=12;n++){
     const t=n/12
     points.push([mix(a[0],q[0],t),mix(a[1],q[1],t)-3.63*(1-Math.cosh((t-.5)*1.37)/Math.cosh(.685))/.196,mix(a[2],q[2],t)])
    }
    lines.push(points)
   }
   return q
  })
  for(const u of [-2.42,2.42])for(const v of [-2.42,2.42]){
   const X=x+cos(angle)*u+sin(angle)*v,Z=z-sin(angle)*u+cos(angle)*v
   solids.push({x:X,z:Z,r:.34,h:y+2})
   contactAO(X,Z,1.4)
  }
  if(j)cables(lines)
 }
}

// Expand each span perpendicular to its direction in view space. A soft
// minimum projected width keeps the distant wires continuous on a 1x screen.
const wire=new T.ShaderMaterial({
 transparent:true,side:T.DoubleSide,depthWrite:false,
 vertexShader:`
  attribute vec3 lineTangent;
  attribute float signEdge;
  varying float edge,opacity;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   vec3 t=mat3(modelViewMatrix)*lineTangent;
   vec2 side=normalize(vec2(t.y,-t.x)+vec2(p.y,-p.x)*t.z/max(-p.z,.1));
   float r=max(.031,-p.z*.00142);
   edge=signEdge;
   opacity=smoothstep(1.,4.,-p.z)*clamp(.044/r,.15,.9)*(1.-smoothstep(155.,305.,-p.z));
   p.xy+=side*signEdge*r;
   gl_Position=projectionMatrix*p;
  }`,
 fragmentShader:`
  varying float edge,opacity;
  void main(){gl_FragColor=vec4(.019,.028,.034,opacity*(1.-smoothstep(.25,1.,abs(edge))));}`
})
function cables(lines:Pt[][]){
 const geo=new T.BufferGeometry()
 const pos:number[]=[],tangent:number[]=[],edge:number[]=[],idx:number[]=[]
 for(const line of lines){
  const curve=new T.CatmullRomCurve3(line.map(v=>new T.Vector3(...v)))
  for(let i=0;i<=36;i++){
   const p=curve.getPoint(i/36).toArray(),d=curve.getTangent(i/36).toArray()
   const a=pos.length/3
   pos.push(...p,...p);tangent.push(...d,...d);edge.push(-1,1)
   if(i)idx.push(a-2,a-1,a,a-1,a+1,a)
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('lineTangent',new T.Float32BufferAttribute(tangent,3))
 geo.setAttribute('signEdge',new T.Float32BufferAttribute(edge,1))
 geo.setIndex(idx)
 scene.add(new T.Mesh(geo,wire))
}
