// A remote bicycle uses the same pieces and dimensions as the local animated
// bicycle. Shared immutable meshes, but independent fork, tyres and cranks.
let peerBikeParts7=null;
function peerBikeShape7(){
 if(peerBikeParts7)return peerBikeParts7;
 const result=[],ignore=[fork,front,rear,kick,...hero7.legs.flatMap(l=>[l.crank,l.pedal])];
 let states=ignore.map(o=>o.visible),wheelA=bakeStatic(front),wheelB=bakeStatic(rear),old=cycles[chosen].k;
 for(let k=0;k<3;k++){
  applyColour(k);ignore.forEach(o=>o.visible=false);
  let chassis=bakeStatic(bike);
  fork.visible=true;
  result.push({chassis,fork:bakeStatic(fork),front:wheelA,rear:wheelB})
 }
 ignore.forEach((o,i)=>o.visible=states[i]);applyColour(old);
 return peerBikeParts7=result
}
function makeGuestBike7(){
 const shapes=peerBikeShape7(),root=group(),steer=group(root),fa=group(steer),ra=group(root);
 steer.position.z=-.54;fa.position.y=.347;ra.position.set(0,.347,.54);
 const chunks=[
  mesh(shapes[0].chassis,parkedMat,root),mesh(shapes[0].fork,parkedMat,steer),
  mesh(shapes[0].front,parkedMat,fa),mesh(shapes[0].rear,parkedMat,ra)
 ];
 chunks.forEach(o=>o.receiveShadow=true);root.visible=false;
 const shadow=contact(.86,2.2);shadow.visible=false;
 return {root,steer,fa,ra,chunks,shadow,k:-1,parts:shapes}
}
function colourGuest7(b,k){
 if(k===b.k)return;
 let r=b.parts[k];if(!r)return;
 b.chunks[0].geometry=r.chassis;b.chunks[1].geometry=r.fork;b.k=k
}
function ghostVisible7(m,y=false){
 m.g.visible=y;m.cycle.root.visible=y&&m.mode>=2;m.cycle.shadow.visible=y&&m.mode>=2;m.flag.hidden=!y
}
const room={id:'',others:new Map,spare:[],socket:null,unread:0,count:1,online:false,name:''};
function arriveTogether(slot){
 if(!slot||active||inside5||paused||ride||pushing||framing||skyMode||hop||beforeLift||
    hypot(p.x+73.624,p.z+187.304)>.01)return;
 let turn=2.158,idx=0;
 for(const row of [0,1,-1,2,-2,3,-3,4,-4])for(const side of [0,1,-1,2,-2,3,-3,4,-4]){
   let pair=side===1&&row===0,u=pair?.855:side*1.48,v=pair?-.74:row*1.48;
   let x=-73.624+u*cos(turn)+v*sin(turn),z=-187.304+u*sin(turn)-v*cos(turn);
   if((side||row)&&(!freeOutside(x,z,.68,false,false)||cycles.some(({q})=>hypot(q.x-x,q.z-z)<1.48)))continue;
   if(idx++===slot){p.x=x;p.z=z;choose(nearest());return}
 }
}
function companion(i,style){
 const idx=room.spare.findIndex(q=>q.style===style),a=idx<0?null:room.spare.splice(idx,1)[0];
 if(a){a.id=i;return a}
 let g=group(),cycle=makeGuestBike7(),kit=pupilKit(style,g,false,false,touch,cycle.root),sole=contact(.8,1.06,g);
 kit.isPeer=true;sole.position.y=.031;g.visible=false;
 let flag=document.createElement('span');flag.className='traveller';flag.hidden=true;$('friends').append(flag);
 return {id:i,style,g,kit,cycle,sole,flag}
}
function syncCompanions(rows){
 rows=rows.filter(q=>(q[6]||0)===(inside5?.id||0));
 let live=new Map(rows.map(r=>[r[0],r[7]]));
 for(let [id,m] of room.others)if(live.get(id)!==m.style){
  room.others.delete(id);ghostVisible7(m);room.spare.push(m)
 }
 for(let [id,x,z,a,mode,h,area,style,color,ox,oz,bar,pedal,tip,label] of rows){
  let m=room.others.get(id);
  if(!m){
   m=companion(id,style);
   const s=inside5?.s||scene;s.add(m.g,m.cycle.root,m.cycle.shadow);room.others.set(id,m);
   Object.assign(m,{x,z,a,hop:h,pace:0,v:0,gait:0,sprint:0,ox,oz,bar,pedal,tip,spin:0,mount:+(mode===2),tooClose:false})
  }
  Object.assign(m,{X:x,Z:z,A:a,H:h,mode,color,OX:ox,OZ:oz,B:bar,P:pedal,T:tip});
  m.flag.dataset.look=String(style);m.flag.dataset.mode=String(mode);
  m.flag.textContent='◆ '+label+' · '+id+(mode===2?' · 骑行':mode===3?' · 推行':'');
 }
 roomCaption();
}
function renderCompanions(dt){
 for(let m of room.others.values()){
  let x=m.x,z=m.z,tele=hypot(x-m.X,z-m.Z)>12,b=tele?1:1-Math.exp(-12*dt);
  m.x+=b*(m.X-x);m.z+=b*(m.Z-z);m.a=angle(m.a+b*angle(m.A-m.a));m.hop+=b*(m.H-m.hop);
  m.ox+=b*(m.OX-m.ox);m.oz+=b*(m.OZ-m.oz);m.bar+=b*(m.B-m.bar);
  m.pedal=angle(m.pedal+b*angle(m.P-m.pedal));m.tip+=b*(m.T-m.tip);
  let measured=tele ? 0 : min(13,hypot(x-m.x,z-m.z)/max(.002,dt));
  m.pace=smooth(m.pace,measured,9.8,dt);
  m.sprint=smooth(m.sprint,cap01((m.pace-1.93)/2.86),8.6,dt);
  m.gait+=min(5.1,m.pace)*dt/timing7(m.sprint,true);
  m.v=smooth(m.v,min(1,m.pace*.86),13,dt);
  m.mount=smooth(m.mount,+(m.mode===2),14,dt);
  const gap=hypot(p.x-m.x,p.z-m.z);
  m.tooClose=gap<(m.tooClose?.72:.62)||hypot(cam.position.x-m.x,cam.position.z-m.z)<.56;
  let X=m.x+m.ox,Z=m.z+m.oz;
  let signed=(m.x-x)*sin(m.a)-(m.z-z)*cos(m.a);
  if(!tele&&m.mode>=2)m.spin=angle(m.spin-clamp(signed,-13*dt,13*dt)/.347);
  let asRide=m.mode===2,asPush=m.mode===3,y=streetY(m.x,m.z);
  m.g.position.set(m.x,y+max(0,m.hop)+.003,m.z);
  m.g.rotation.set(asRide?tiltAt(m.x,m.z,m.a):0,-m.a,asRide?m.tip:0,'YXZ');
  const dist=m.g.position.distanceToSquared(cam.position);
  if(m.tooClose||dist>124**2||skyMode){ghostVisible7(m);continue}
  ghostVisible7(m,true);
  const bicycle=m.cycle;
  if(m.mode>=2){
   colourGuest7(bicycle,m.color);
   bicycle.root.position.set(X,streetY(X,Z)-.009,Z);
   bicycle.root.rotation.set(tiltAt(X,Z,m.a),-m.a,asRide?m.tip:0,'YXZ');
   bicycle.steer.rotation.y=m.bar;bicycle.fa.rotation.x=bicycle.ra.rotation.x=m.spin;
   bicycle.shadow.position.set(X,streetY(X,Z)+.028,Z);bicycle.shadow.rotation.z=-m.a
  }
  detail7(m.kit,dist>(lightMode?6.8:touch?11.15:19.5)**2);
  const rider=asRide||asPush||m.mount>.001?{pedal:m.pedal,bar:m.bar,push:asPush,ox:m.ox,oz:m.oz}:null;
  stepPose7(m.kit,{x:m.x,z:m.z,a:m.a,scale:1,phase:m.gait,run:m.sprint,amount:m.v,length:timing7(m.sprint,true),
   time:reduce?0:clock,m:m.mount,air:band7(.001,.191,m.hop),rider,footBase9:y});
  m.sole.visible=!asRide;
  const P=V(m.x,m.g.position.y+(asRide?1.96:1.94),m.z).project(cam);
  m.flag.hidden=P.z>1||P.z<0||abs(P.x)>.958||abs(P.y)>.97;
  m.flag.style.left=50*(P.x+1)+'%';m.flag.style.top=50*(1-P.y)+'%';
 }
}
function roomCaption(){
 if(!room.online)return;
 $('meet').innerHTML='<i class="dot-on"></i>'+room.count+' 人在线'+(room.unread?' · <b class="unread-badge">'+room.unread+'</b>':'');
 $('where').textContent=room.name+' · 在线 '+room.count+' 人 · 附近 '+room.others.size+' 人';
}
let openChatPanel7=null;
function openCourtyard(){
 if(document.body.hasAttribute('data-offline')||!['http:','https:'].includes(location.protocol))return;
 const out=$('letters'),feed=$('liveFeed'),box=$('draft'),panel=$('talk'),button=$('meet'),mute=$('quiet');
 let alive=true,retry=0,job=0,ready=0,quiet=false,ended=false,ws=null;
 const historyCap=60;
 function makeRow(kind,sender,text){
  const row=document.createElement('div');
  row.className='chat-row chat-'+kind;
  if(sender){
   const b=document.createElement('b');b.textContent='<'+sender+'> ';row.append(b,document.createTextNode(text));
  }else{
   row.textContent=text;
  }
  return row;
 }
 function line(msg,pending=false,kind='sys',sender=''){
  out.append(makeRow(kind,sender,msg));
  while(out.children.length>historyCap)out.firstChild.remove();
  out.scrollTop=out.scrollHeight;
  if(feed&&panel.hidden&&(kind!=='sys'||pending)){
   const f=makeRow(kind,sender,msg);
   feed.append(f);
   while(feed.children.length>5)feed.firstChild.remove();
   setTimeout(()=>{f.classList.add('fade');setTimeout(()=>f.remove(),450)},8500);
  }
  if(pending&&panel.hidden&&kind==='peer')room.unread=min(historyCap,room.unread+1);
  roomCaption();
 }
 function send(packet){
  if(room.online&&ws?.readyState===1&&ws.bufferedAmount<8192){ws.send(JSON.stringify(packet));return true}
  return false
 }
 function status(text){button.hidden=false;button.textContent=text;box.disabled=$('send').disabled=!room.online}
 function visible(open){
  release();panel.hidden=!open;button.setAttribute('aria-expanded',String(open));
  if(feed)feed.hidden=open;
  if(open){room.unread=0;roomCaption();if(!box.disabled)box.focus();out.scrollTop=out.scrollHeight}
  else box.blur()
 }
 openChatPanel7=visible;
 function end(msg){
  ended=true;alive=false;clearTimeout(job);clearInterval(ready);room.online=false;
  syncCompanions([]);status('同游 · 查看提示');line(msg,true,'sys');$('where').textContent='同游暂停';$('retry').hidden=false
 }
 function update(){
  let on=ride||pushing;
  send(['p',p.x,p.z,angle(p.a),ride?2:pushing?3:moving>.16?1:0,max(0,hop),inside5?.id||0,hero7.j,
        on?cycles[chosen].k:-1,on?park.x-p.x:0,on?park.z-p.z:0,on?fork.rotation.y:0,on?angle(crank):0,ride?lean:0])
 }
 async function connect(){
  if(!alive||ended)return;
  status(retry?'同游 · 重连中':'同游 · 连接中');
  const socket=ws=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/courtyard','willow.v2');
  room.socket=ws;
  socket.onmessage=e=>{
   if(socket!==ws||!alive)return;
   const [t,i,msg,extra]=JSON.parse(e.data);
   if(t==='hello'){
    if(!room.id)arriveTogether(extra);
    room.id=i;room.name=msg;room.online=true;status('同游');roomCaption();
    line(retry?'已重新连接。':'已进入净月同游，按 Enter 快速发言（不保存聊天记录）。',false,'sys');
    retry=0;update();ready=setInterval(update,100);
   }else if(t==='near'){room.count=msg;syncCompanions(i)}
   else if(t==='say'&&(!quiet||i===room.id)){
    const mine=i===room.id;
    line(msg,true,mine?'me':'peer',mine?'我':extra);
   }
   else if(t==='note')line(i,true,'sys')
  };
  socket.onclose=async e=>{
   if(socket!==ws)return;
   room.online=false;clearInterval(ready);syncCompanions([]);
   if(!alive)return;
   if(e.code===4001){end('本次登录已结束，请回到入口重新加入。');return}
   if(e.code===4002){end('这份登录已在另一个标签页中使用。请关掉旧标签再重试，或换一个浏览器。');return}
   if(e.code===4003){end('房间已满，请稍后回到入口重试。');return}
   status('同游 · 重连中');if(!retry)line('信号断了，正在重连。',true,'sys');
   try{
    let r=await fetch('/session',{cache:'no-store',signal:AbortSignal.timeout(4500)});
    if(r.ok&&!(await r.json()).name){end('登录已过期，请回到入口。');return}
   }catch{}
   if(!alive||socket!==ws)return;
   retry++;job=setTimeout(connect,Math.min(15000,750*2**Math.min(5,retry))+Math.random()*500)
  }
 }
 button.onclick=()=>visible(panel.hidden);
 box.onfocus=release;
 panel.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'&&!e.isComposing){e.preventDefault();visible(false)}};
 panel.onsubmit=e=>{e.preventDefault();const v=box.value.trim();
  if(!v){if(!touch)visible(false);return}
  if(send(['say',v])){box.value='';if(!touch)visible(false)}
  else line('暂时未发出，连上之后再试。',false,'sys');
 };
 mute.onclick=()=>{quiet=!quiet;mute.textContent=quiet?'接收消息':'静音';mute.setAttribute('aria-pressed',String(quiet));line(quiet?'已暂停接收其他人的文字。':'已恢复接收消息。',false,'sys')};
 $('collapse').onclick=()=>visible(false);
 if($('exitRoom'))$('exitRoom').onclick=async()=>{
  try{const r=await fetch('/leave',{method:'POST'});if(r.ok){alive=false;location.replace('/');return}}catch{}
  line('退出未成功，请在网络恢复后再试。',false,'sys')
 };
 $('retry').onclick=()=>location.assign('/');
 window.addEventListener('pagehide',()=>{alive=false;clearTimeout(job);clearInterval(ready);ws?.close(1000)});
 window.addEventListener('pageshow',e=>{if(e.persisted&&!ended){alive=true;connect()}});
 connect()
}
openCourtyard();



