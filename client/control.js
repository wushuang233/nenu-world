// Third person: camera owns the viewing azimuth, not the walking rig.
const chase={boom:0,area:-1,lastX:Infinity,lastZ:Infinity,manual:-1,center:false,pedal:false,hold:null,invertY:false};
let footX7=0,footZ7=0;
function lensYaw7(){return headA-(side7&&!ride&&!pushing?1.43:0)}
function recenter7(){
 if(framing)leaveFrame();
 if(skyMode)bird(false);
 side7=false;syncFollow7();$('follow7').textContent='侧面跟拍';
 chasingReset7();chase.center=true;tilt=.094;
}
function chasingReset7(){
 chase.manual=-1;chase.center=false;chase.boom=0;chase.area=-1;
}
function defaultFov7(){return cam.aspect<.76?67:cam.aspect>1.5?54:58}
function viewLock7(){
 let b=$('wide7'),n=$('navFull'),full=!!document.fullscreenElement;
 const txt=full?'退出全屏':innerWidth>innerHeight?'全屏':'横屏';
 if(b){b.textContent=txt;b.setAttribute('aria-pressed',String(full))}
 if(n){n.setAttribute('aria-pressed',String(full));n.title=txt+' [Z]'}
}
async function wideScreen7(){
 if(document.fullscreenElement){
  try{screen.orientation?.unlock?.();await document.exitFullscreen()}catch{}
  viewLock7();return
 }
 if(document.documentElement.requestFullscreen){
  try{
   await document.documentElement.requestFullscreen({navigationUI:'hide'});
   try{await screen.orientation?.lock?.('landscape')}catch{}
  }catch{}
 }
 viewLock7();
 if(innerWidth<=innerHeight)tell('请横过手机；若没有旋转，先关闭手机的方向锁。',3.22);
 else if(!document.fullscreenElement)tell('这个浏览器不允许网页全屏，横着也能玩。',2.72);
}
$('wide7').onclick=wideScreen7;$('center7').onclick=recenter7;
try{chase.invertY=localStorage.getItem('jingyue-invert-y')==='1'}catch{}
function tiltBtn7(){
 $('invert7').textContent=chase.invertY?'上下反转 · 开':'上下反转 · 关';
 $('invert7').setAttribute('aria-pressed',String(chase.invertY));
}
$('invert7').onclick=()=>{chase.invertY=!chase.invertY;tiltBtn7();try{localStorage.setItem('jingyue-invert-y',chase.invertY?'1':'0')}catch{}};
tiltBtn7();
document.addEventListener('fullscreenchange',viewLock7);

function mouseDelta7(dx,dy){
 chase.center=false;
 headA=angle(headA+dx*.0039);
 tilt=clamp(tilt+(chase.invertY?-1:1)*dy*.00415,-.429,.914);
 chase.manual=clock+(ride?2.1:1);active=true
}
let mouseLookPref=!touch;
try{const savedML=localStorage.getItem('jingyue-mouselook');if(savedML!==null)mouseLookPref=savedML==='1'}catch{}
function setMouseLookPref(on){
 mouseLookPref=!!on;
 try{localStorage.setItem('jingyue-mouselook',mouseLookPref?'1':'0')}catch{}
 if(mouseLookPref){
  if(!touch&&!skyMode&&!framing&&!paused&&document.pointerLockElement!==cv&&cv.requestPointerLock){
   try{cv.requestPointerLock()?.catch(()=>{})}catch{}
  }
 }else if(document.pointerLockElement===cv){
  document.exitPointerLock();
 }
 if(typeof syncSettingsUI==='function')syncSettingsUI();
}
function toggleMouse7(){
 if(touch||skyMode||framing)return;
 if(document.pointerLockElement===cv){setMouseLookPref(false);tell('已关闭鼠标控制镜头方向',1.8);return}
 if(paused)page(false);
 if(!cv.requestPointerLock){tell('本浏览器用拖动看四周。',2.24);return}
 mouseLookPref=true;
 try{localStorage.setItem('jingyue-mouselook','1')}catch{}
 try{cv.requestPointerLock()?.catch(()=>tell('鼠标跟看不可用，仍可拖动看四周。',2.45))}catch{tell('鼠标跟看不可用，仍可拖动看四周。',2.45)}
 if(typeof syncSettingsUI==='function')syncSettingsUI();
}
$('mouse7').onclick=toggleMouse7;
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===cv){drag=null;tell('鼠标控制镜头已开启 · 按 X 关闭 / Esc 释放鼠标',2.6)}
 if(typeof syncSettingsUI==='function')syncSettingsUI();
});
cv.addEventListener('click',()=>{
 if(mouseLookPref&&!touch&&!paused&&!skyMode&&!framing&&document.pointerLockElement!==cv&&cv.requestPointerLock){
  try{cv.requestPointerLock()?.catch(()=>{})}catch{}
 }
});
cv.addEventListener('mousemove',e=>{
 if(document.pointerLockElement===cv&&!paused&&!skyMode&&!framing)mouseDelta7(e.movementX,e.movementY)
});

function chase7(x,z,ground,dt,m=0,r=null){
 const ind=!!r,view=lensYaw7()+(ride?.024:0);
 let ax=sin(view),az=-cos(view),pitch=clamp(tilt+.125+(ride?.01:0),-.32,1.008);
 let n=cam.aspect<.85?4.59:4.11,lead=lerp(.99,1.66,m);
 let d0=(ind?3.41:n+.63*m+min(11.9,abs(vel))*.037)*zoom;
 let y=ground+(ind?1.49:1.53)+.12*m+hop*(reduce?.29:.43);
 let gap=ind?.035:.235*(1-m),u=cos(view),v=sin(view);
 if(!free(x+u*gap,z+v*gap,ind?.205:.216,true))gap=0;
 let X=x+u*gap,Z=z+v*gap;
 if(ind&&r.court&&r.extra7.busy&&!firstEye){
  let off=r.extra7.rally?.61:.86;
  if(r.free(X+az*off,Z-ax*off,.205,true)){X+=az*off;Z-=ax*off}
  y+=r.extra7.rally?.134:.242;
 }
 // Extend the boom slowly after an obstruction and shorten before entering it.
 // Each ray samples a horizontal camera envelope and its height above the deck.
 let d=d0*cos(pitch),dy=Math.tan(pitch),actual=d,area=r?.id||0;
 let hit=f=>{
  let a=X-ax*f,b=Z-az*f;
  if(!(ind?r.free(a,b,.205,true):free(a,b,.216,true)))return true;
  let floor=ind?r.floor(a,b):streetY(a,b);
  return y+dy*f<floor+.39
 };
 if(ind&&firstEye)actual=0;
 else{
  for(let f=.135,last=0;f<d+.17;f+=.155){
   let end=min(f,d);
   if(hit(end)){
    let lo=last,hi=end;
    for(let j=0;j<4;j++){let mid=(lo+hi)/2;if(hit(mid))hi=mid;else lo=mid}
    actual=max(.035,lo-.055);break
   }last=end;
   if(end>=d)break
  }
 }
 let snapped=area!==chase.area||hypot(chase.lastX-x,chase.lastZ-z)>7;
 if(snapped||!chase.boom||actual<chase.boom)chase.boom=actual;
 else chase.boom=smooth(chase.boom,actual,reduce?23:6.66,dt)
 chase.area=area;chase.lastX=x;chase.lastZ=z;
 d=chase.boom;
 let cx=X-ax*d,cz=Z-az*d,cap=ind?(r.court?9.41:cz>r.top&&abs(cx)>1.681&&abs(cx)<6.967?3.59:7.57):Infinity;
 let cy=min(cap,max((ind?r.floor(cx,cz):streetY(cx,cz))+.49,y+dy*d));
 cam.fov=defaultFov7();cam.updateProjectionMatrix();
 cam.position.set(cx,cy,cz);
 cam.lookAt(x+ax*(ind?lead*.93:lead),y-.25-.45*min(1,pitch),z+az*(ind?lead*.93:lead));
 cam.updateMatrixWorld();
 avatar.visible=d>.802;
 if(ind)personShade.visible=d>.475;else sky.position.copy(cam.position)
}
function drive(dt){
 let vx=(keyset.KeyD||keyset.ArrowRight?1:0)-(keyset.KeyA||keyset.ArrowLeft?1:0);
 let vy=(keyset.KeyW||keyset.ArrowUp?1:0)-(keyset.KeyS||keyset.ArrowDown?1:0);
 if(joyID!==null){vx=jx;vy=jy}
 let fast=!!(keyset.ShiftLeft||keyset.ShiftRight||!ride&&touchHold),oldA=p.a;
 let ds=0,dx=0,dz=0,forward=vy;
 if(ride){
  footX7=footZ7=0;
  if(chase.pedal)forward=max(forward,1);
  let brake=!!(keyset.Space||touchHold),vmax=fast?11.9:8.8,vt=forward>=0?forward*vmax:1.84*forward;
  if(brake)vt=0;
  let accel=brake?12.3:vel*forward<0?8.8:forward?5.83:2.72;
  vel+=clamp(vt-vel,-dt*accel,dt*accel);
  let err=angle(headA-p.a),dir=vel<-.02?-1:1;
  let steerInput=abs(vx)>.05?vx:(abs(vel)>.1?clamp(err*2.4,-1,1)*dir:0);
  turn=smooth(turn,steerInput,10.5,dt);
  let rat=(min(2.25,1.35+.38*abs(vel))/(1+.0025*vel*vel))*band7(.035,.85,abs(vel));
  if(abs(vx)<=.05&&abs(vel)>.1){
   p.a+=clamp(err,-rat*dt*1.35,rat*dt*1.35);
  }else{
   p.a+=turn*rat*dt*dir;
  }
  ds=vel*dt;dx=sin(p.a)*ds;dz=-cos(p.a)*ds;
 }else{
  if(abs(vel)<.001){footX7=footZ7=0}
  const a=lensYaw7(),w=max(1,hypot(vx,vy)),speed=(pushing?1.486:fast?5.1:1.943)/w;
  let targetX=(sin(a)*vy+cos(a)*vx)*speed,targetZ=(-cos(a)*vy+sin(a)*vx)*speed;
  let sx=targetX-footX7,sz=targetZ-footZ7,rate=(hop?2.17:!(vx||vy)?9.05:11.6)*dt;
  let f=min(1,rate/max(.000001,hypot(sx,sz)));
  footX7+=sx*f;footZ7+=sz*f;
  vel=hypot(footX7,footZ7);
  if(pushing){
   let d=angle(headA-p.a);
   p.a+=clamp(d*(1-Math.exp(-18*dt)),-14.2*dt,14.2*dt);
  }else if(vel>.052){
   let aim=atan2(footX7,-footZ7),d=angle(aim-p.a);
   p.a+=clamp(d*(1-Math.exp(-21.7*dt)),-14.2*dt,14.2*dt)
  }
  turn=smooth(turn,clamp(angle(p.a-oldA)/max(.0001,7.45*dt),-1,1)*band7(.05,.8,vel),16,dt);
  dx=footX7*dt;dz=footZ7*dt;ds=vel*dt
 }
 // Keep angle numbers small before publishing the exact same transform.
 p.a=angle(p.a);
 let r=ride?.51:pushing?.64:.309,x=p.x,z=p.z;
 let hitX=false,hitZ=false;
 // Elastic collision along each axis: slide on glancing hits, softly rebound on head-on impacts.
 if(free(x+dx,z,r))p.x+=dx;
 else{
  hitX=true;
  const bx=-Math.sign(dx||footX7)*min(.055,abs(dx)*.45+.015);
  if(free(p.x+bx,z,r))p.x+=bx;
  if(!ride)footX7=-footX7*.38;
 }
 if(free(p.x,z+dz,r))p.z+=dz;
 else{
  hitZ=true;
  const bz=-Math.sign(dz||footZ7)*min(.055,abs(dz)*.45+.015);
  if(free(p.x,p.z+bz,r))p.z+=bz;
  if(!ride)footZ7=-footZ7*.38;
 }
 // Character-to-character capsule collision (online companions + campus NPCs).
 const charR=ride?.82:.62;
 const bumpChar=(ox,oz)=>{
  const ex=p.x-ox,ez=p.z-oz,d2=ex*ex+ez*ez;
  if(d2>=charR*charR||d2<1e-6)return;
  const d=sqrt(d2),nx=ex/d,nz=ez/d,pen=(charR-d)*.58;
  if(free(p.x+nx*pen,p.z,r))p.x+=nx*pen;
  if(free(p.x,p.z+nz*pen,r))p.z+=nz*pen;
  if(ride){
   const vn=(sin(p.a)*nx-cos(p.a)*nz)*vel;
   if(vn<-.35)vel=-clamp(vel*.26,-2.2,2.2);
   else vel*=.88;
  }else{
   const vn=footX7*nx+footZ7*nz;
   if(vn<0){footX7-=1.35*vn*nx;footZ7-=1.35*vn*nz}
  }
 };
 if(typeof room!=='undefined'&&room.others){for(const m of room.others.values())bumpChar(m.x,m.z)}
 if(typeof walkers!=='undefined'){for(const w of walkers)if(w.g?.visible)bumpChar(w.g.position.x,w.g.position.z)}
 let dl=hypot(x-p.x,z-p.z);
 spring(dt);
 if(hitX||hitZ){
  if(ride){
   if((hitX&&hitZ)||dl<.28*abs(ds)){
    if(abs(vel)>.45)vel=-clamp(vel*.34,-3.1,3.1);
    else vel*=.5;
   }else{
    vel*=.82;
   }
  }else{
   vel=hypot(footX7,footZ7);
  }
 }
 dist+=dl;
 if(ride){
  Object.assign(park,p);Object.assign(cycles[chosen].q,p);
  front.rotation.x=angle(front.rotation.x-Math.sign(ds)*dl/.347);
  rear.rotation.x=front.rotation.x;
  if(forward>0&&!touchHold&&!keyset.Space)crank=angle(crank+dl/.916)
 }else{
  runBlend=smooth(runBlend,clamp((abs(vel)-1.93)/2.815,0,1),9.6,dt);
  if(pushing){
   let a=p.a,side=.467,X=p.x+cos(a)*side,Z=p.z+sin(a)*side;
   if(!free(X,Z,.23)){X=p.x-cos(a)*side;Z=p.z-sin(a)*side}
   Object.assign(park,{x:X,z:Z,a});Object.assign(cycles[chosen].q,park);
   front.rotation.x=angle(front.rotation.x-Math.sign(ds)*dl/.347);rear.rotation.x=front.rotation.x
  }
 }
 let steerTilt=ride?-.032*min(7,abs(vel))*turn:-.067*turn;
 lean=smooth(lean,steerTilt,8.55,dt);moving=smooth(moving,min(abs(vel)*.885,1),11.46,dt);
 mount=reduce?+ride:smooth(mount,+ride,12.75,dt);
 if(!ride)stride7(dt,dl,ds);else for(let l of legs)l.lock=null;
 if(chase.center&&!drag){
  let d=angle(p.a-headA);
  headA+=d*(1-Math.exp(-14.7*dt));if(abs(d)<.003){headA=p.a;chase.center=false}
 }else if(ride&&abs(vx)>.05&&!drag&&vel>.35){
  headA+=angle(p.a-headA)*(1-Math.exp(-4.5*dt))
 }
 headA=angle(headA);if(abs(vel)>.012||vx||drag||ride)active=true;
 routeClock7(dt,dl);
}

