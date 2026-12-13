import {clearFoliage,focus,wake} from './visibility'
import {clearOfRoad} from './roads'
import * as T from 'three'
import {air,bake,ball,beam,C,cos,group,mesh,patch,pick,range,scene,sin,tau,wind} from './kit'
import {bank,ground,river,pond} from './land'
import {contactAO} from './soil'

// Follow the zero contour, including through the bends of the side canals.
const patches:{mesh:T.Mesh,center:T.Vector3}[]=[]
export function updateReeds(camera:T.Vector3){
 for(const patch of patches)patch.mesh.visible=camera.distanceToSquared(patch.center)<80**2
}
export function plantReeds(){
 const stems=group(scene)
 const sections=new Map<number,{pos:number[],colors:number[],indices:number[]}>()
 const root=C('#526024')
 for(let k=0;k<4;k++)for(const side of [-1,1]){
  for(let z=-228;z<232;z+=k===3?range(.7,2.76):range(1.7,5.8)){
   const canal=k===0?river(z):k===1?-118-12*sin(z*.05):85+4*sin(z*.09)
   let edge=canal+side*(k===0?3.05+.45*cos(z*.11):k===1?4:2.7)
   if(k===3){
    if(z<-28||z>-.4)continue
    edge=-6.7
    while(pond(edge,z)<0)edge+=side*.1
   }
   const near=k===3||k===0&&Math.abs(z)<55
   for(let j=0;j<(near?8:3);j++){
    const u=edge+range(-.38,.38),v=z+range(-.89,.89)
    const d=bank(u,v)
    if(d<-.62||d>.76)continue
    const y=ground(u,v)-.069,h=range(.34,.92)
    // Reserve the entire bent blade, wind displacement, cattail and stone.
    const length=h*1.24
    const reach=Math.max(.35,.08+length*.73+.29*Math.max(0,y+length))
    if(!clearOfRoad(u,v,reach))continue
    const key=Math.floor(u/36)+Math.floor(v/36)*100
    if(!sections.has(key))sections.set(key,{pos:[],colors:[],indices:[]})
    const {pos,colors,indices}=sections.get(key)!
    if(near){
     contactAO(u,v,.41,.41,.45)
     const r=range(.058,.23)
     const pebble=ball(stems,pick(['#756454','#997452','#958166','#635744']),u,y+.034,v,r,.6*r,r*1.49,6)
     pebble.rotation.y=range(0,tau)
     if(j%3===0){
      beam(stems,'#a58232',[u,y,v],[u+.09,y+h+.23,v],.011,.006,4)
      ball(stems,'#884f22',u+.09,y+h+.17,v,.026,.123,.026,6).rotation.z=-.09
     }
    }
    for(let blade=0;blade<(near?14:7);blade++){
     const a=blade*2.4,L=h*range(.39,1.24),bend=range(.16,.73)
     const tip=C(pick(['#a8c840','#9aaf37','#e0c147','#89be4c']))
     const g=patch(1,3,(s,t)=>{
      const width=(s-.5)*(.059-.051*t*t)
      const reach=.047+L*t*t*bend
      const shade=root.clone().lerp(tip,t)
      colors.push(shade.r,shade.g,shade.b)
      return [u+cos(a)*reach+sin(a)*width,y+L*(t-bend*t**4*.36),v+sin(a)*reach-cos(a)*width]
     })
     const n=pos.length/3
     for(const i of g.index!.array)indices.push(n+i)
     pos.push(...g.attributes.position.array)
    }
   }
  }
 }
 const leaves=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 leaves.onBeforeCompile=s=>{
  clearFoliage(s)
  Object.assign(s.uniforms,{air,wind,uRider:{value:focus},uWake:{value:wake}})
  s.vertexShader='uniform float air,wind;uniform vec3 uRider,uWake;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float reedH=max(0.,position.y);
   transformed.x-=wind*reedH*(.1+.19*sin(position.z*1.54+air*2.1));
   vec2 toReed=position.xz-uRider.xz;
   float reedDist=length(toReed);
   float reedPart=smoothstep(2.4+min(1.2,uWake.y*.12),.2,reedDist)*(1.-smoothstep(1.2,4.2,abs(uRider.y-position.y)));
   vec2 reedDir=reedDist>.001?toReed/reedDist:vec2(1.,0.);
   transformed.xz+=reedDir*(reedPart*reedH*1.15);
   transformed.y-=reedPart*reedH*.38;
  `)
 }
 for(const {pos,colors,indices} of sections.values()){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
  geo.computeBoundingSphere()
  patches.push({mesh:mesh(stems,geo,leaves,0,0,0,false),center:geo.boundingSphere!.center})
 }
 bake(stems)
}
