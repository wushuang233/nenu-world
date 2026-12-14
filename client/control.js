// Third person: camera owns the viewing azimuth, not the walking rig.
const chase={boom:0,area:-1,lastX:Infinity,lastZ:Infinity,manual:-1,center:false,lock:false,pedal:false,hold:null,invertY:false};
try{chase.lock=localStorage.getItem('jingyue-camlock')==='1'}catch{}
let footX7=0,footZ7=0;
function lensYaw7(){return headA-(side7&&!ride&&!pushing?1.43:0)}
function syncLockUI7(){
 const b=$('navCenter'),c=$('center7');
 if(b){b.setAttribute('aria-pressed',String(chase.lock));b.title=(chase.lock?'视野锁定：已开启 · 点击关闭':'视野锁定：关闭 · 点击开启')+' [C]'}
 if(c){c.setAttribute('aria-pressed',String(chase.lock));c.textContent=chase.lock?'已锁视野':'锁视野'}
 if(typeof syncSettingsUI==='function')syncSettingsUI();
}
function setViewLock7(on,quiet=false){
 chase.lock=!!on;
 try{localStorage.setItem('jingyue-camlock',chase.lock?'1':'0')}catch{}
 if(chase.lock){
  if(framing)leaveFrame();
  if(skyMode)bird(false);
  side7=false;syncFollow7();$('follow7').textContent='侧面跟拍';
  chasingReset7();chase.center=true;tilt=.094;
 }
 syncLockUI7();
 if(!quiet)tell(chase.lock?'视野锁定 · 开启（镜头跟随前进方向）':'视野锁定 · 关闭（自由视角）',1.8);
}
function recenter7(){
 setViewLock7(!chase.lock);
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
let mouseLookPref=false;
try{mouseLookPref=localStorage.getItem('jingyue-mouselook')==='1'}catch{}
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
  turn=smooth(turn,vx,8.4,dt);
  let rat=(min(1.86,1.16+.34*abs(vel))/(1+.0031*vel*vel))*band7(.035,1.06,abs(vel));
  p.a+=turn*rat*dt*(vel<-.02?-1:1);
  ds=vel*dt;dx=sin(p.a)*ds;dz=-cos(p.a)*ds;
 }else if(chase.lock){
  if(abs(vel)<.001){footX7=footZ7=0}
  const turnRate=pushing?1.95:2.35;
  if(abs(vx)>.04){p.a=angle(p.a+vx*turnRate*dt)}
  const speed=pushing?1.486:fast?5.1:1.943;
  const fwd=vy>=0?vy:vy*.65;
  let targetX=sin(p.a)*fwd*speed,targetZ=-cos(p.a)*fwd*speed;
  let sx=targetX-footX7,sz=targetZ-footZ7,rate=(hop?2.17:!(vx||vy)?9.05:11.6)*dt;
  let f=min(1,rate/max(.000001,hypot(sx,sz)));
  footX7+=sx*f;footZ7+=sz*f;
  vel=hypot(footX7,footZ7);
  turn=smooth(turn,clamp(vx,-1,1),14,dt);
  dx=footX7*dt;dz=footZ7*dt;ds=vel*dt*(fwd<0?-1:1);
 }else{
  if(abs(vel)<.001){footX7=footZ7=0}
  const a=lensYaw7(),w=max(1,hypot(vx,vy)),speed=(pushing?1.486:fast?5.1:1.943)/w;
  let targetX=(sin(a)*vy+cos(a)*vx)*speed,targetZ=(-cos(a)*vy+sin(a)*vx)*speed;
  let sx=targetX-footX7,sz=targetZ-footZ7,rate=(hop?2.17:!(vx||vy)?9.05:11.6)*dt;
  let f=min(1,rate/max(.000001,hypot(sx,sz)));
  footX7+=sx*f;footZ7+=sz*f;
  vel=hypot(footX7,footZ7);
  if(vel>.052){
   let aim=atan2(footX7,-footZ7),d=angle(aim-p.a);
   p.a+=clamp(d*(1-Math.exp(-21.7*dt)),-14.2*dt,14.2*dt)
  }
  turn=smooth(turn,clamp(angle(p.a-oldA)/max(.0001,7.45*dt),-1,1)*band7(.05,.8,vel),16,dt);
  dx=footX7*dt;dz=footZ7*dt;ds=vel*dt
 }
 // Keep angle numbers small before publishing the exact same transform.
 p.a=angle(p.a);
 let r=ride?.51:pushing?.64:.309,x=p.x,z=p.z;
 // Diagonal against a wall can still slide; don't build up velocity into it.
 if(free(x+dx,z,r))p.x+=dx;else if(!ride)footX7=0;
 if(free(p.x,z+dz,r))p.z+=dz;else if(!ride)footZ7=0;
 let dl=hypot(x-p.x,z-p.z);
 spring(dt);
 if(abs(ds)>.0001&&dl<.18*abs(ds)){
  vel=0;if(clock>linger){tell(ride?'已刹停，转把绕行或下车':'前面过不去，换条路',1.42);linger=clock+2.6}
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
 if(chase.lock&&!drag){
  let d=angle(p.a-headA);
  headA+=d*(1-Math.exp(-14*dt));
  if(abs(d)<.002){headA=p.a;chase.center=false}
 }else if(chase.center&&!drag){
  let d=angle(p.a-headA);
  headA+=d*(1-Math.exp(-14.7*dt));if(abs(d)<.003){headA=p.a;chase.center=false}
 }else if(ride&&!drag&&vel>.35&&clock>=chase.manual){
  headA+=angle(p.a-headA)*(1-Math.exp(-3.35*dt))
 }
 headA=angle(headA);if(abs(vel)>.012||vx||drag||ride)active=true;
 routeClock7(dt,dl);
}

