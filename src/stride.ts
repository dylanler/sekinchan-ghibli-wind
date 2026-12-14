const {sin,cos,PI}=Math
const blend=(a:number,b:number,f:number)=>a+(b-a)*f
const unit=(x:number)=>Math.min(1,Math.max(0,x))
export const walkSpeed=2.6,runSpeed=7.3

export function gait(speed:number){
 const move=unit(speed/1.6)
 const f=unit((speed-walkSpeed)/(runSpeed-walkSpeed))
 const run=f*f*(3-2*f)
 const stride=blend(1.48,3.72,run)*move
 return {move,run,stride,rate:stride?speed/stride:0}
}

export function hipHeight(phase:number,{move,run}:ReturnType<typeof gait>){
 const step=phase*4*PI
 const walking=.79-.04*cos(step)
 const running=.798-.088*cos(step-1.25)
 return blend(.845,blend(walking,running,run),move)
}

// Phase zero is heel strike. In stance the foot travels back by exactly
// the ground distance; a shorter running stance leaves both boots airborne.
export function stepPose(phase:number,{stride,run,move}:ReturnType<typeof gait>){
 const reach=blend(.37,.32,run)*move
 const stance=stride?2*reach/stride:.5
 const swing=unit((phase-stance)/(1-stance))
 const lift=sin(PI*swing)
 const ahead=reach-stride*phase+stride*swing*swing*(3-2*swing)-run*lift*(.25-.16*cos(PI*swing))
 const toe=move*(.1*cos(phase*2*PI)-lift*(.32+run*.87)-run*.44*sin(PI*unit((phase-.09)/.28)))
 const sole=.091*cos(toe)+Math.max(.086*sin(toe),-.177*sin(toe))
 const height=sole+move*lift*(.105+run*(.225+.17*cos(PI*swing)))
 return {ahead,height,toe}
}
