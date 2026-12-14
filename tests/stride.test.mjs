import test from 'node:test'
import assert from 'node:assert/strict'
import {gait,hipHeight,stepPose,walkSpeed,runSpeed} from '../src/stride.ts'

test('walk has a planted foot; running adds suspension, heel recovery and hip drive',()=>{
 const walk=gait(walkSpeed),run=gait(runSpeed)
 const airborne=(phase,g)=>[phase,phase+.5].every(p=>stepPose(p,g).height>.12)
 for(let i=0;i<50;i++)assert.equal(airborne(i/100,walk),false)
 assert.ok(airborne(.31,run))
 assert.ok(stepPose(.46,run).height>.45)
 assert.ok(stepPose(.46,walk).height<.12)
 assert.ok(hipHeight(.35,run)-hipHeight(.1,run)>.15)
 assert.ok(run.stride>2*walk.stride)
})

test('stance tracks ground speed and poses wrap without a jump',()=>{
 for(const speed of [0,.1,walkSpeed,4,5,6,runSpeed]){
  const g=gait(speed)
  const delta=stepPose(0,g).ahead-stepPose(.1,g).ahead
  assert.ok(Math.abs(delta*g.rate-speed*.1)<1e-6)
  for(const k of ['ahead','height','toe']){
   assert.ok(Math.abs(stepPose(1,g)[k]-stepPose(0,g)[k])<1e-6)
  }
 }
})
