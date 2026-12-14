// Stride controller: signed distance phase, independent footprints in world space,
// a two-link inverse solve at knee and elbow, heel strike / forefoot pivot with measured ground normals.
const hero7=pupilKit(8,avatar),legs=hero7.legs,arms=legs,head=hero7.face,body=hero7.torso;
const gait7={prep:.128,speed:3.193,gravity:10.41,settle:.269,lead:1,takeY:0,worldH:0,stepTurn:0,plan:null,phase:0};
const cap01=v=>clamp(v,0,1),frac=v=>v-Math.floor(v);
let runBlend=0,hop=0,vertical=0,squat=0,beforeLift=0,recovery=0;
let personShade=contact(.8,1.06),cycleShade=contact(.86,2.37),crank=1.37,step=0,vel=0,turn=0,lean=0,mount=0,moving=0;
function clearHop(){
 step=runBlend=hop=vertical=squat=beforeLift=recovery=gait7.phase=gait7.stepTurn=0;
 for(let l of legs){l.lock=null;l.latched=null;l.off=null}
}
function launch(){
 if(paused||skyMode||ride||pushing||hop||vertical||beforeLift||recovery>.062||mount>.17)return;
 if(framing)leaveFrame();
 active=true;beforeLift=gait7.prep;gait7.lead=cos(step)>.0?1:-1
}
function spring(dt){
 let f=gait7;
 if(beforeLift){
  beforeLift=max(0,beforeLift-dt);let p0=1-beforeLift/f.prep;
  squat=.122*(band7(0,.61,p0)-.834*band7(.61,1,p0));
  if(!beforeLift){
   vertical=f.speed;f.takeY=streetY(p.x,p.z);f.worldH=f.takeY;recovery=0;
   for(let l of legs)l.lock=null
  }else return
 }
 if(vertical||hop){
  squat=max(0,squat-dt*1.126);
  f.worldH+=vertical*dt-.5*f.gravity*dt*dt;vertical-=f.gravity*dt;
  hop=f.worldH-streetY(p.x,p.z);
  if(hop<=0){hop=vertical=0;recovery=f.settle}
 }
 if(recovery){
  recovery=max(0,recovery-dt);let k=1-recovery/f.settle;
  squat=.116*(band7(0,.323,k)-band7(.323,1,k))
 }
}
$('jump').onclick=launch;
function timing7(run,player=false){return player?lerp(1.524,3.019,run):lerp(1.29,2.277,run)}
function footPath7(s,phase,run,length,amount,hold=.569){
 let q=frac(phase+(s<0?.5:0)),target=lerp(.569,.226,run)-.222*run*(1-run),fixed=min(hold,target);
 // The old stance must finish at its locked duration, but its *next* heel target
 // belongs to the current speed. Restore nominal timing only during flight.
 let restore=band7(.054,.899,(q-fixed)/(1-fixed));
 let st=lerp(fixed,target,restore),v=q/st,u=cap01((q-st)/(1-st));
 let reach=length*st,heel=-reach*lerp(.424,.368,run),toe=heel+reach;
 // Shaped Hermite swing has the same fore-aft derivative at both ends as the stance.
 let z=q<st?heel+length*q:lerp(toe,heel,ease7(u))+length*(1-st)*u*(1-u)*(1-2*u)*(1-(.069+.585*run)*(1-Math.exp(-4*u*(1-u)))*(.986-.148*cos(PI*u)));
 let tilt=q<st?lerp(.202,.071,run)*(1-band7(0,.315,v))-lerp(.718,.922,run)*band7(lerp(.591,.318,run),1,v):
   -lerp(.718,.922,run)*(1-band7(.102,.674,u))+lerp(.202,.071,run)*band7(.681,.947,u);
 let lift=lerp(.086,.348,run)*Math.pow(max(0,sin(PI*u)),2)*(1+.16*cos(PI*u));
 let w=.119+(.016*sin(PI*u)**2-.023*run-.028)*amount;
 return {s,q,st,u,x:s*w,z:z*amount,tilt:tilt*amount,pace:amount,lift:lift*amount,support:q<st}
}
function stride7(dt,dl,ds){
 let f=gait7,run=runBlend,speed=abs(vel),len=timing7(run,true);
 let pivot=cap01(abs(turn))*(1-band7(.07,.85,speed));
 f.stepTurn=smooth(f.stepTurn,pivot,15,dt);
 step+=(dl/len*Math.sign(ds||1)+f.stepTurn*dt*.978)*tau*(1-min(1,hop*6));
 f.phase=step/tau;
 // Lock stance contacts at the simulation substep, even if an expensive frame skips heel strike.
 for(let l of legs){
  let s=l.s,q=frac(f.phase+(s<0?.5:0)),st=lerp(.569,.226,run)-.222*run*(1-run);
  if(!l.latched||abs(q-l.latched.q)>.45){l.latched={q,st};l.off=null}
  // Do not lengthen a support interval already in progress when decelerating.
  // Carry any small residual from the last locked toe into the beginning of swing.
  l.latched.q=q;l.latched.st=min(st,l.latched.st);
  let b=footPath7(s,f.phase,run,len,moving,l.latched.st),c=cos(p.a),t=sin(p.a),h=l.lock;
  if(mount>.04||hop||moving<.04&&f.stepTurn<.04){l.lock=null;l.latched=null;l.off=null;continue}
  if(!b.support){
   if(h&&moving>.775&&vel>0&&b.u<.3){
    let dx=h.x-p.x,dz=h.z-p.z;
    let edge=(b.q-b.st*lerp(.424,.368,run))*len*moving;
    l.off={x:clamp(dx*c+dz*t-b.x,-.139,.139),z:clamp(-dx*t+dz*c-edge,-.198,.198)}
   }
   l.lock=null;continue
  }
  if(!h||hypot(p.x-h.x,p.z-h.z)>1.31||abs(angle(p.a-h.a))>.83||abs(b.q-h.q)>.45){
   l.lock={x:p.x+b.x*c-b.z*t,z:p.z+b.x*t+b.z*c,a:p.a,q:b.q,weight:moving}
  }else if(moving>.626&&h.weight<.626){
   // The first step after a stop may have been pinned during a zero-length stride.
   // Rebase once on the blended foot instead of dragging it through acceleration.
   let w=band7(.127,.629,h.weight);
   h.x=lerp(p.x+b.x*c-b.z*t,h.x,w);h.z=lerp(p.z+b.x*t+b.z*c,h.z,w);
   h.q=b.q;h.a=p.a;h.weight=1
  }else h.q=b.q
 }
}
function foot7(k,l,ctx){
 let {a,phase,run,length,amount,air,jumpLead,op,m,walk,x,z,scale,ground,local,route,d,rev,turnStep}=ctx;
 let s=l.s,b=footPath7(s,phase,run,length,amount,local?l.latched?.st:undefined),c=cos(a),t=sin(a);
 let heel=.065,toe=-.17;
 // Damping is controlled by amount even on the first zero-velocity frame.
 if(local&&l.off&&!b.support&&vel>=0){
  let w=amount*(1-band7(.012,.443,b.u));
  b.x+=w*l.off.x;b.z+=w*l.off.z
 }
 if(local&&l.lock&&b.support&&m<.04&&air<.03){
  let h=l.lock,dx=h.x-x,dz=h.z-z,blend=band7(.04,.683,amount)*band7(.127,.629,h.weight);
  blend=max(blend,turnStep*.91);
  b.x=lerp(b.x,dx*c+dz*t,blend);b.z=lerp(b.z,-dx*t+dz*c,blend);
  if(abs(b.x)>.278||abs(b.z)>.624){b.x=clamp(b.x,-.278,.278);b.z=clamp(b.z,-.624,.624)}
  b.yaw=angle(a-h.a)*blend
 }else if(route?.loop&&b.support&&amount>.995){
  let [X,Z,A]=route.point(d-b.z*scale),dx=(X-x)/scale+b.x*cos(A),dz=(Z-z)/scale+b.x*sin(A);
  b.x=dx*c+dz*t;b.z=-dx*t+dz*c;b.yaw=angle(a-A)
 }
 b.lift+=turnStep*.061*sin(PI*b.u)**2;
 let yaw=b.yaw||0,h=a-yaw;
 let worldX=x+scale*(b.x*c-b.z*t),worldZ=z+scale*(b.x*t+b.z*c);
 let H=u=>(streetY(worldX-u*sin(h)*scale,worldZ+u*cos(h)*scale)-ground)/scale;
 let heelY=H(heel),toeY=H(toe),slope=clamp(atan2(toeY-heelY,heel-toe),-.43,.43);
 let stair=abs(toeY-heelY)>.135;
 if(stair){slope=0;heelY=toeY=H(0)}
 let tilt=b.tilt+slope,pivot=b.tilt<0?toe:heel;
 let rollZ=(.084*sin(tilt)+pivot*(1-cos(tilt)));
 let soleY=max(heelY+heel*sin(tilt),toeY+toe*sin(tilt));
 let ankle=V(b.x+sin(yaw)*rollZ,soleY+.084*cos(tilt)+b.lift,b.z+cos(yaw)*rollZ);
 if(air>.0001){
  let leading=s===jumpLead,prep=local?band7(-2.67,.74,vertical):.59;
  let tuck=op;
  ankle.lerp(V(s*.119,leading?.103+.083*tuck:.146+.124*tuck,
   (leading?-.081-.163*prep:.137+.173*prep)*(.646+.354*walk)),air);
  tilt=lerp(tilt,leading?-.25-.087*tuck:-.57-.267*tuck,air);yaw*=1-air
 }
 if(local||ctx.rider){
  let r=(ctx.rider?.pedal??crank)+(s<0?PI:0),dy=sin(r),dz=cos(r),rho=.153;
  let ped=V(s*.125,.31+dy*rho,.044+dz*rho);
  if(l.pedal){l.pedal.position.copy(ped);aim(l.crank,V(.086*s,.31,.044),V(s*.086,ped.y,ped.z))}
  ankle.lerp(V(ped.x,ped.y+.099,ped.z+.064),m);
  tilt=lerp(tilt,-.073*dz,m);yaw*=1-m;
 }
 let shadow=l.shadow;shadow.visible=m<.2&&air<.987&&!k.lo;
 if(shadow.visible){
  shadow.position.set(b.x,(toeY+heelY)*.5+.017-(local?hop:0),b.z-.044);
  shadow.rotation.set(-PI/2+slope,yaw,0,'YXZ');
  shadow.material.opacity=(.904-.642*cap01(b.lift*7.2))*(1-air)
 }
 b.ankle=ankle;b.angle=tilt;b.yaw=yaw;b.active=!m&&!air&&amount>.92&&b.support;
 b.pivot=pivot;b.slope=slope;
 return b
}
function stepPose7(k,u){
 let {phase,run,length,amount,x,z,a,scale,time,rider=null,m=0,air=0,op=0,crouch=0,jumpLead=1,local=false,steer=0,turnStep=0}=u;
 let pedalTurn=rider?.pedal??crank,pushingRig=local?pushing:!!rider?.push;
 let C=phase*tau,walk=(1-m)*amount*(1-air),breath=sin(time*2.074+k.j*1.769),idle=(1-walk)*(1-m)*(1-air);
 let swing=cos(C-.021),weight=sin(C+.025),ground=u.footBase9??streetY(x,z),ramp=tiltAt(x,z,a);
 let roll=sin(C-.371),pivot=turnStep*sin(C);
 let sw=.023*weight*walk*(1-run*.387)+.008*idle*sin(time*1.28+k.j)+.016*pivot;
 let pelvis=.94+.0034*idle*breath+.042*m+.009*m*cos(pedalTurn*2)-crouch;
 pelvis+=lerp(-.049-.022*cos(C*2+.01),-.045-.027*cos(C*2-.635),run)*walk;
 let yaw=.105*swing*walk+.061*run*walk*swing+.059*pivot-.017*m*sin(pedalTurn)+.07*air*jumpLead;
 let turnLean=local?lean*(1-m):0;
 let hipZ=.176*m+.073*cap01(crouch/.122);
 Object.assign(u,{ground,walk,m,air,op,turnStep,jumpLead});
 // Lower the pelvis just enough on large steps to keep both femur and tibia at rest lengths.
 for(let l of k.legs){
  let s=l.s,b=foot7(k,l,u),foot=b.ankle;l.contact=b;
  let rel=V(s*.091*cos(yaw),s*.014*weight*walk,-s*.091*sin(yaw));
  let dx=foot.x-sw-rel.x,dz=foot.z-hipZ-rel.z;
  let limit=foot.y+sqrt(max(.058,.861*.861-dx*dx-dz*dz))-rel.y;
  // The analytic stride stays inside the reachable envelope on flat ground.
  // Round its edge on irregular terrain instead of snapping onto a straight leg.
  limit=max(.704,limit);
  pelvis=min(pelvis,limit)-.0045*max(0,1-abs(pelvis-limit)/.018)**2;b.rel=rel;
 }
 let base=k.hip.position.set(sw,pelvis,hipZ);
 k.hip.rotation.set(-.019*m,yaw,.042*weight*walk);
 let pitch=-.049*walk-.171*run*walk-.418*m-.203*air-1.585*crouch-.28*ramp*walk;
 let torso=k.torso;torso.position.copy(base);
 torso.rotation.set(pitch,-.117*swing*walk-.123*swing*run*walk+.033*sin(pedalTurn)*m-.135*air*jumpLead+.038*idle*sin(.687*time+k.j),
   .012*idle-.034*roll*walk+turnLean-.031*pivot,'YXZ');
 let head=k.face;
 head.position.copy(V(0,.676,-.026-.023*walk).applyQuaternion(torso.quaternion)).add(base);
 head.rotation.set(.216*pitch+.013*breath+.009*walk*cos(C*2)-.068*air+.45*ramp*walk,
   -.27*steer+.106*idle*sin(.924*time+k.j)+.019*swing*walk+.056*sin(.814*time+2.06*k.j),.013*sin(1.21*time+k.j)-.016*weight*walk+.398*turnLean,'YXZ');
 anchor7(k,time,k.j*.778);
 k.bones.Hair.rotation.x+=.044*walk*cos(C*2)+.079*air;
 if(k.j===9){k.bones.Hair.rotation.z+=.092*walk*sin(C-.28)+.094*turnLean;k.bones.Hair.rotation.x+=.096*run*walk*sin(2*C-1.53)-.297*crouch}
 k.bag.position.y+=.004*walk*sin(C*2-.748)+.009*run*walk*sin(C*2-.826)+.023*air;
 k.bag.rotation.z+=.019*weight*walk;
 let umbrella=k.u;umbrella.visible=!local&&!k.isPeer&&!k.race&&!inside5&&wet>.29;
 if(umbrella.visible){umbrella.position.set(sw,pelvis+1.124,0);umbrella.rotation.z=.026*sin(time*2.08+k.j)}
 for(let l of k.legs){
  let s=l.s,b=l.contact,foot=b.ankle,A=base.clone().add(b.rel);
  let knee=bend7(A,foot,.435,.429,V(.083*s+.077*s*m,.197,-1));
  fit7(l.thigh,A,knee,.435);fit7(l.shin,knee,foot,.429);
  l.foot.position.copy(foot);l.foot.rotation.set(b.angle,b.yaw,0,'YXZ');
  let shoulder=V(.202*s*k.width,.417,0).applyQuaternion(torso.quaternion).add(base);
  // Upper-arm extension and elbow flexion are independent; the forearm lags the shoulder.
  let phaseArm=cos(C-.181)*s;
  let upper=-.107-(.357+.363*run)*walk*phaseArm+.054*walk-.143*run*walk-.037*idle*s+.082*breath*idle;
  let flex=.26+walk*(.171-.101*s*cos(C-.368))+run*walk*(.968+.102*phaseArm);
  upper-=crouch*3.2;upper=lerp(upper,.32-.78*s*jumpLead,air);flex=lerp(flex,1.15-.24*s*jumpLead,air);
  let elbow=V(.052*s+.021*run*walk*s+.026*air*s,-.294*cos(upper),-.294*sin(upper)).add(shoulder);
  let fore=upper+flex;
  let wrist=V((-.015-.045*run*walk-.011*idle)*s,-.266*cos(fore),-.266*sin(fore)).add(elbow);
  let held=umbrella.visible&&s===-1,carrying=k.book&&s===1;
  if(held||carrying){
   let dest=held?V(-.229,-.937,-.262).applyQuaternion(umbrella.quaternion).add(umbrella.position):V(.063,.192,-.21).applyQuaternion(torso.quaternion).add(base);
   wrist.copy(dest);elbow=bend7(shoulder,wrist,.301,.269,V(.233*s,-.682,.321));fore=held?2.66:1.456
  }
  let handSide=1,dx=0,dz=0;
  if(pushingRig){
   let ox=rider?.ox??(park.x-p.x),oz=rider?.oz??(park.z-p.z);
   dx=ox*cos(a)+oz*sin(a);dz=-ox*sin(a)+oz*cos(a);handSide=Math.sign(dx)||1
  }
  if((local||rider)&&(m>.001||pushingRig&&s===handSide)){
   let handAngle=rider?.bar??fork.rotation.y,grip=V(s*.275,1.052,.198).applyAxisAngle(unit,handAngle);
   grip.z-=.49;
   if(pushingRig){
    grip.copy(V(-handSide*.269,1.052,.198).applyAxisAngle(unit,handAngle));
    grip.x+=dx;grip.z+=dz-.49;
   }
   let w=pushingRig?+(s===handSide):m;
   wrist.lerp(grip,w);
   elbow=bend7(shoulder,wrist,.301,.269,V(.429*s,-1,.579));fore=lerp(fore,1.344,w)
  }
  fit7(l.shoulder,shoulder,elbow,.301);fit7(l.elbow,elbow,wrist,.269);
  l.hand.position.copy(wrist);l.hand.rotation.set(fore-.038,.139*s,carrying?-1.371:-.071*s-.239*m*s,'YXZ');fist7(l,max(run*walk,air*.775,m,carrying?.746:.084))
 }
}
function pose(footBase9){
 let m=mount,air=band7(.001,.193,hop),walk=moving;
 stepPose7(hero7,{footBase9,x:avatar.position.x,z:avatar.position.z,a:p.a,scale:1,local:true,m,phase:step/tau,run:runBlend,length:timing7(runBlend,true),amount:walk,
  air,op:cap01(hop*2.34),crouch:squat,jumpLead:gait7.lead,steer:turn,time:reduce?0:clock,turnStep:gait7.stepTurn})
}

// Swap the bind pattern, not the pose graph: arm widths and bind inverses are per-student.
// Keeping the existing bones preserves a rider's pedals, the planted foot and current stride.
function cast9(index){
 let k=hero7;
 if(index===k.j||index!==8&&index!==9)return;
 let pat=pattern7(index,false,k.lo,false);
 for(let i=0;i<pat.binds.length;i++){
  let [name,x,y,z]=pat.binds[i];
  if(k.bb[i].name!==name)throw new Error('Rig mismatch: '+name);
  k.sk.skeleton.boneInverses[i].makeTranslation(-x,-y,-z)
 }
 k.j=index;k.width=pat.width;k.book=pat.book;k.sk.geometry=pat.geometry;
 k.sk.name='Jingyue.Student.'+index;
 for(let j of [8,9])$('cast'+j).setAttribute('aria-pressed',String(index===j))
}
function pick9(j){cast9(j);if(paused)page(false);tell(j===8?'林风 · 男生':'林风 · 女生')}
$('cast8').onclick=()=>pick9(8);
$('cast9').onclick=()=>pick9(9);

