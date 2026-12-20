import {PerspectiveCamera} from 'three'
import {V,clamp,cos,sin,mix,solids} from './kit'
import {floor} from './land'
import {player} from './places'
import {delta} from './ride'
import {focus,obstacles,clip} from './visibility'

export const presets=[
 {name:'Vast Scenic',distance:7.15,offset:2.54,pitch:.065,fov:60},
 {name:'Close Chase',distance:5.38,offset:1.94,pitch:.048,fov:54},
 {name:'Wide Aerial',distance:13.2,offset:4.62,pitch:.17,fov:67}
]

export function followCamera(camera:PerspectiveCamera){
 const target=V()
 let preset=0,arm=0,angle=0,yaw=0,offset=0,eye=0,snap=true
 let fovBoost=0,fovImpulse=0,punchVel=0,punch=0
 function reset(){preset=0;snap=true;punch=punchVel=fovImpulse=0}
 function cycle(){
  preset=(preset+1)%presets.length
  return presets[preset].name
 }
 function setFovOffset(deg:number){fovBoost=clamp(deg,-10,16)}
 function impulse(amount:number){punchVel+=amount;fovImpulse=clamp(fovImpulse+Math.abs(amount)*2.2,0,4.5)}
 let distance=0,lastHeight=0
 function update(dt:number,heading:number,pitch:number,zoom:number,flight:number,speed:number){
  const p=presets[preset],narrow=clamp((1.22-camera.aspect)*.85)
  const ease=snap?1:1-Math.exp(-dt*5.6)
  // Damped spring impulse for takeoff, landing, bell & thermal lift feel.
  punchVel+=(-36*punch-9.5*punchVel)*dt
  punch+=punchVel*dt
  fovImpulse*=Math.exp(-dt*4.5)
  yaw+=delta(heading,yaw)*(snap?1:1-Math.exp(-dt*15))
  angle=mix(angle,p.pitch+pitch+.105*flight,ease)
  distance=mix(distance,(p.distance+2.2*flight+.9*narrow)*zoom,ease)
  offset=mix(offset,(p.offset+.35*flight+.28*narrow)*Math.min(1.12,zoom),ease)
  const fov=clamp(p.fov+fovBoost+8*narrow+2.8*clamp(speed/14)+fovImpulse,42,88)
  camera.fov=mix(camera.fov,fov,ease)
  camera.updateProjectionMatrix()

  focus.copy(player);focus.y+=1.09+punch*.16
  const dx=sin(yaw),dz=cos(yaw),desired=distance*cos(angle)
  const height=Math.max(2.12,offset+distance*sin(angle))
  // Test the raised, damped eye, since a hillside can lift the camera
  // into an overhang that was well above the nominal arm.
  const proposed=Math.min(desired,mix(arm,desired,snap?1:1-Math.exp(-dt*10)))
  const steps=Math.ceil(proposed/.48)
  let minSlope=-.67/proposed
  for(let i=1;i<=steps;i++){
   const d=proposed*i/steps
   const ground=floor(player.x+dx*d,player.z+dz*d,player.y)
   minSlope=Math.max(minSlope,(ground+.42-focus.y)/d)
  }
  const floorY=focus.y+minSlope*proposed+1.62
  const climb=(player.y-lastHeight)*flight
  lastHeight=player.y
  const raised=Math.max(floorY,mix(eye+climb,player.y+height,snap?1:1-Math.exp(-dt*8)))
  const safe=clip(player,obstacles,dx,dz,proposed,raised)
  // Retract immediately, ease back out. Never interpolate world positions
  // through the inside of a bend or across fast travel.
  arm=Math.max(1.1,clip(player,solids,dx,dz,safe,raised))
  const ratio=arm/desired
  target.copy(focus);target.y+=ratio*(offset-1.09)
  eye=Math.max(focus.y+minSlope*arm+1.62,focus.y+(raised-focus.y)*arm/proposed)
  eye=Math.max(eye,floor(player.x+dx*arm,player.z+dz*arm,player.y)+2.04)
  camera.position.set(player.x+dx*arm,eye+punch*.08,player.z+dz*arm)
  camera.lookAt(target)
  snap=false
 }
 return {reset,cycle,update,impulse,setFovOffset}
}
