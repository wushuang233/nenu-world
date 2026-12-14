// Same-origin room. The server authenticates a short-lived, HttpOnly cookie.
const room={id:'',others:new Map,spare:[],socket:null,unread:0,count:1,online:false,name:''};
// Only move on the initial join and only if the player is still at the spawn.
// Generate the same ordered, walkable grid on each device instead of giving
// all players the exact same ground coordinates by the entrance.
function arriveTogether(slot){
 if(!slot||active||inside5||paused||ride||pushing||framing||skyMode||hop||beforeLift||
    hypot(p.x+73.624,p.z+187.304)>.01)return;
 let turn=2.158,idx=0;
 for(const row of [0,1,-1,2,-2,3,-3,4,-4])for(const side of [0,1,-1,2,-2,3,-3,4,-4]){
   // The first pair stays inside both portrait cameras: stand slightly staggered.
   let pair=side===1&&row===0,u=pair ? .855 : side*1.48,v=pair ? -.74 : row*1.48;
   let x=-73.624+u*cos(turn)+v*sin(turn),z=-187.304+u*sin(turn)-v*cos(turn);
   if((side||row)&&(!freeOutside(x,z,.68,false,false)||cycles.some(({q})=>hypot(q.x-x,q.z-z)<1.48)))continue;
   if(idx++===slot){p.x=x;p.z=z;choose(nearest());return}
 }
}
function companion(i,style){
 const idx=room.spare.findIndex(q=>q.style===style),a=idx<0?null:room.spare.splice(idx,1)[0];
 if(a){a.id=i;return a}
 let m={id:i,style,run:0,x:0,z:0,a:0,hop:0,v:0};
 student({D:999,loop:true,point:()=>[m.x,m.z,m.a]},style,0);
 let w=walkers.pop();students.pop();w.remote=m;m.w=w;
 let flag=document.createElement('span');flag.className='traveller';$('friends').append(flag);m.flag=flag;
 return m
}
function syncCompanions(rows){
 rows=rows.filter(q=>(q[6]||0)===(inside5?.id||0));
 let live=new Map(rows.map(r=>[r[0],r[7]]));
 for(let [id,m] of room.others)if(live.get(id)!==m.style){room.others.delete(id);m.w.g.visible=false;m.flag.hidden=true;room.spare.push(m)}
 for(let [id,x,z,a,mode,h,area,style,label] of rows){
  let m=room.others.get(id);
  if(!m){m=companion(id,style);(inside5?.s||scene).add(m.w.g);room.others.set(id,m);Object.assign(m,{x,z,a,hop:h,run:0,v:0,gait:0,sprint:0})}
  Object.assign(m,{X:x,Z:z,A:a,H:h,mode});
  m.flag.dataset.look=String(style);m.flag.textContent='◆ '+label+' · '+id+(mode===2?' · 骑行':mode===3?' · 推行':'');
 }
 roomCaption();
}
function renderCompanions(dt){
 for(let m of room.others.values()){
  let x=m.x,z=m.z,b=abs(x-m.X)+abs(z-m.Z)>12?1:1-Math.exp(-12*dt);
  m.x+=b*(m.X-x);m.z+=b*(m.Z-z);m.a+=b*angle(m.A-m.a);m.hop+=b*(m.H-m.hop);
  let dl=min(5*dt,hypot(x-m.x,z-m.z));
  m.sprint=smooth(m.sprint||0,cap01((dl/max(.0001,dt)-1.93)/2.86),8.6,dt);m.gait=(m.gait||0)+dl/timing7(m.sprint,true);m.run+=dl;m.v=smooth(m.v,min(1,dl/max(.002,dt)),13,dt);
  // A teleport to the same spot or an indoor arrival must not merge heads/shoes.
  // Keep the peer in the room while hiding just the intersecting mesh and label.
  let gap=hypot(p.x-m.x,p.z-m.z);
  m.tooClose=gap<(m.tooClose ? .72 : .62)||hypot(cam.position.x-m.x,cam.position.z-m.z)<.56;
  if(m.tooClose){m.w.g.visible=false;m.flag.hidden=true;continue}
  m.w.update(m.run/m.w.velo);m.w.g.position.y+=m.hop;
  const s=V(m.x,m.w.g.position.y+2.344,m.z).project(cam);
  m.flag.hidden=!m.w.g.visible||s.z>1||s.z<0||abs(s.x)>.958||abs(s.y)>.97;
  m.flag.style.left=50*(s.x+1)+'%';m.flag.style.top=50*(1-s.y)+'%';
 }
}

function roomCaption(){
 if(!room.online)return;
 $('meet').textContent='同游 '+room.count+(room.unread?' · '+room.unread+' 条':'');
 $('where').textContent=room.name+' · '+room.id+'　附近 '+room.others.size+' 人';
}
function openCourtyard(){
 if(!['http:','https:'].includes(location.protocol))return;
 const out=$('letters'),box=$('draft'),panel=$('talk'),button=$('meet'),mute=$('quiet');
 let alive=true,retry=0,job=0,ready=0,quiet=false,ended=false,ws=null;
 const historyCap=30;
 function line(msg,pending=false){
  const row=document.createElement('div');row.textContent=msg;out.append(row);
  while(out.children.length>historyCap)out.firstChild.remove();
  out.scrollTop=out.scrollHeight;
  if(pending&&panel.hidden)room.unread=min(historyCap,room.unread+1);
  roomCaption();
 }
 function send(packet){
  if(room.online&&ws?.readyState===1&&ws.bufferedAmount<8192){ws.send(JSON.stringify(packet));return true}
  return false
 }
 function status(text){button.hidden=false;button.textContent=text;box.disabled=$('send').disabled=!room.online}
 function visible(open){
  release();panel.hidden=!open;button.setAttribute('aria-expanded',String(open));
  if(open){room.unread=0;roomCaption();if(!box.disabled)box.focus();out.scrollTop=out.scrollHeight}
  else box.blur()
 }
 function end(msg){
  ended=true;alive=false;clearTimeout(job);clearInterval(ready);room.online=false;
  syncCompanions([]);status('同游 · 查看提示');line(msg);$('where').textContent='同游暂停';$('retry').hidden=false
 }
 function update(){
  send(['p',p.x,p.z,angle(p.a),ride?2:pushing?3:moving>.16?1:0,hop,inside5?.id||0,hero7.j])
 }
 async function connect(){
  if(!alive||ended)return;
  status(retry?'同游 · 重连中':'同游 · 连接中');
  const socket=ws=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/courtyard','willow.v1');
  room.socket=ws;
  socket.onmessage=e=>{
   if(socket!==ws||!alive)return;
   const [t,i,msg,extra]=JSON.parse(e.data);
   if(t==='hello'){
    if(!room.id)arriveTogether(extra);
    room.id=i;room.name=msg;room.online=true;status('同游');roomCaption();
    line(retry?'已重新连接。':'这里的文字全房间可见，关掉页面不保留聊天记录。');
    retry=0;update();ready=setInterval(update,100);
   }else if(t==='near'){room.count=msg;syncCompanions(i)}
   else if(t==='say'&&(!quiet||i===room.id))line((i===room.id?'我':extra+' · '+i)+'：'+msg,true);
   else if(t==='note')line(i)
  };
  socket.onclose=async e=>{
   if(socket!==ws)return;
   room.online=false;clearInterval(ready);syncCompanions([]);
   if(!alive)return;
   if(e.code===4001){end('本次登录已结束，请回到入口重新加入。');return}
   if(e.code===4002){end('这份登录已在另一个标签页中使用。请关掉旧标签再重试，或换一个浏览器。');return}
   if(e.code===4003){end('房间已满，请稍后回到入口重试。');return}
   status('同游 · 重连中');if(!retry)line('信号断了，正在重连。');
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
  if(v){if(send(['say',v]))box.value='';else line('暂时未发出，连上之后再试。')}
  if(!box.disabled)box.focus()
 };
 mute.onclick=()=>{quiet=!quiet;mute.textContent=quiet?'接收消息':'静音';mute.setAttribute('aria-pressed',String(quiet));line(quiet?'已暂停接收其他人的文字。':'已恢复接收消息。')};
 $('collapse').onclick=()=>visible(false);
 $('exitRoom').onclick=async()=>{
  try{const r=await fetch('/leave',{method:'POST'});if(r.ok){alive=false;location.replace('/');return}}catch{}
  line('退出未成功，请在网络恢复后再试。')
 };
 $('retry').onclick=()=>location.assign('/');
 window.addEventListener('pagehide',()=>{alive=false;clearTimeout(job);clearInterval(ready);ws?.close(1000)});
 window.addEventListener('pageshow',e=>{if(e.persisted&&!ended){alive=true;connect()}});
 connect()
}
openCourtyard();


