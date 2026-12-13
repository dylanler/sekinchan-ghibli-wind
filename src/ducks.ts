import * as T from 'three'
import {scene,group,ball,cord,bake,mesh,patch,pi,tau,sin,cos,animated,canvas} from './kit'

const ripple=canvas(384,384,c=>{
 c.translate(192,192);c.scale(1,.68)
 for(let i=0;i<3;i++){
  c.beginPath();c.ellipse(0,0,75+i*39,128+i*54,0,-.56,pi+.56)
  c.lineWidth=6-i;c.strokeStyle='#c2ffff';c.stroke()
 }
 const shade=c.createRadialGradient(0,0,0,0,0,128)
 shade.addColorStop(0,'#043f45ff');shade.addColorStop(1,'#14434100')
 c.fillStyle=shade;c.fillRect(-130,-130,260,260)
})
export function ducks(){
 const flock=group(scene)
 for(let i=0;i<6;i++){
  const swimmer=group(flock),body=group(swimmer)
  const gosling=i>=2,feather=gosling?'#ffe7a0':'#fffcea'
  body.scale.setScalar(gosling?.56:1)
  ball(body,feather,0,.112,.018,.184,.161,.349,20)
  ball(body,feather,0,.204,.238,.137,.071,.216).rotation.x=-.39
  for(const s of [-1,1])ball(body,'#f5edd5',s*.115,.162,.05,.088,.105,.267,16).rotation.x=-.19
  cord(body,feather,[[0,.133,-.166],[0,.24,-.236],[0,.38,-.223],[0,.46,-.281]],.083)
  ball(body,feather,0,.446,-.273,.111,.117,.132,16)
  ball(body,'#f58516',0,.424,-.414,.066,.034,.097)
  for(const s of [-1,1])ball(body,'#231917',s*.099,.467,-.317,.016)
  bake(body)
  const wake=mesh(swimmer,patch(1,1,(u,v)=>[(u-.5)*1.64,.016,(.5-v)*1.98+.19]),
    new T.MeshBasicMaterial({map:ripple,transparent:true,opacity:.67,depthWrite:false}),0,0,0,false)
  wake.renderOrder=4
  animated.push(t=>{
   const phase=t*.12-.175*i
   swimmer.position.set(-6.04+3.6*sin(phase),0,-12+1.8*cos(phase)+sin(2.12*i)*.52)
   swimmer.rotation.y=Math.atan2(-3.6*cos(phase),1.8*sin(phase))
   body.position.y=.009*sin(2.36*t+i)
   body.rotation.x=.054*sin(2.1*t+1.54*i)
   wake.scale.setScalar((gosling?.6:1)*(1+.14*sin(3*t+i)))
  })
 }
}
