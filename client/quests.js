// Local challenges use actual walkable coordinates, not a visit counter on the map.
const gates7=[
 [202,-5.09,'起点 · 一号门内'],
 [174,-5.91,'东北侧林荫路'],
 [143,-5.81,'桥东头'],
 [105,-5.34,'紫光桥'],
 [83,-5.24,'桥西头'],
 [72.7,-8.12,'终点 · 环路边']
];
const post7=[
 {name:'星华公寓',detail:'公寓门前的红砖小径',x:-496.35,z:-22.40,room:0},
 {name:'紫光桥',detail:'两侧栏杆之间',x:103.2,z:-6.29,room:0},
 {name:'净月图书馆',detail:'门厅借还台前',x:-.25,z:4.58,room:1}
];
const record7={
 kind:'',next:0,time0:0,x:0,last:false,stamp:-1,airGap:0,
 best:0,bits:0,spoken:-1,lastHUD:-1
};
try{
 let data=JSON.parse(localStorage.getItem('jingyue-willow-challenges-v2')||'{}');
 if(Number.isFinite(data.best)&&data.best>=2&&data.best<3600)record7.best=data.best;
 if(Number.isInteger(data.bits)&&data.bits>=0&&data.bits<=7)record7.bits=data.bits
}catch{}
const questM7=new T.MeshBasicMaterial({color:0xffd184,transparent:true,opacity:.76,depthWrite:false});
const rimM7=new T.MeshBasicMaterial({color:0xffbb54,transparent:true,opacity:.63,depthWrite:false});
const stampM7=new T.MeshBasicMaterial({color:0x7edccf,transparent:true,opacity:.84,depthWrite:false});
let beacon7=group(),check7=group(beacon7),stampMesh7=group(beacon7);
let gateRing7=mesh(new T.TorusGeometry(2.63,.06,7,50,PI),questM7,check7);
gateRing7.rotation.y=PI/2;gateRing7.position.y=1.03;
for(let k of [-1,1]){
 let t=mesh(new T.CylinderGeometry(.075,.075,1.02,9),rimM7,check7);t.position.set(0,.52,k*2.63);
 let b=mesh(new T.CylinderGeometry(.148,.175,.094,9),rimM7,check7);b.position.set(0,.067,k*2.63);
}
let stone=mesh(new T.RingGeometry(.72,.93,40),stampM7,stampMesh7);stone.rotation.x=-PI/2;stone.position.y=.03;
let seal7=mesh(new T.OctahedronGeometry(.287),questM7,stampMesh7);seal7.position.y=1.16;
beacon7.visible=false;
function commit7(){
 try{localStorage.setItem('jingyue-willow-challenges-v2',JSON.stringify({bits:record7.bits,best:record7.best}))}catch{}
}
function countStamps7(){return post7.reduce((s,q,i)=>s+ +(!!(record7.bits&(1<<i))),0)}
function pulseCards7(){
 $('best7').textContent=record7.best?'最快 '+record7.best.toFixed(2)+' 秒':'还没有骑行成绩';
 $('punch7').textContent=post7.map((q,i)=>(record7.bits&(1<<i)?'● ':'○ ')+q.name).join('　');
 $('post7').textContent=record7.bits===7?'重走三枚邮戳':record7.kind==='post'?'继续集章':'开始集章';
 $('stop7').hidden=!record7.kind
}
function stopTask7(show=true){
 if(record7.kind&&show)tell('已退出挑战 · 已盖的章和成绩保留',2.1);
 Object.assign(record7,{kind:'',next:0,time0:0,last:false,stamp:-1,airGap:0,lastHUD:-1});
 beacon7.visible=false;$('ink7').hidden=true;$('taskHUD7').hidden=true;pulseCards7()
}
function invalidateRace7(msg){
 if(record7.kind==='race'){
  stopTask7(false);
  if(msg)tell(msg,2.45)
 }
}
function raceStart7(){
 stopTask7(false);
 if(inside5||hypot(p.x-207,p.z+7)>31){if(!jump(touristCount+6))return}
 else page(false);
 Object.assign(record7,{kind:'race',next:0,x:p.x,z:p.z,time0:0,last:true,lastHUD:-1,airGap:0});
 pulseCards7();
 tell(ride?'从东往西过第一道门开始计时':'先骑上车 · 从东往西过第一道门计时',3.2)
}
function postStart7(){
 if(record7.kind==='race')stopTask7(false);
 if(record7.bits===7){record7.bits=0;commit7()}
 record7.kind='post';record7.lastHUD=-1;page(false);pulseCards7();
 tell('跟绿色箭头找印记 · 走近用 E 或盖章',2.6)
}
function nearbyStamp7(){
 if(record7.kind!=='post'||ride||pushing||hop>.21||beforeLift||paused)return -1;
 let room=inside5?.id||0;
 return post7.findIndex((q,i)=>!(record7.bits&(1<<i))&&q.room===room&&hypot(p.x-q.x,p.z-q.z)<1.85)
}
function tryStamp7(){
 let i=nearbyStamp7();
 if(i<0)return false;
 record7.bits|=1<<i;let n=countStamps7();commit7();pulseCards7();sound(n===3?879:659);
 if(n===3){
  stopTask7(false);
  tell('邮戳集齐 3 / 3 · 星华、紫光桥、图书馆',4.45)
 }else{
  record7.lastHUD=-1;tell(post7[i].name+' · 已盖章 '+n+' / 3',2.15)
 }
 return true
}
function routeClock7(dt,dl){
 let m=record7;if(m.kind!=='race')return;
 const x=m.x,z=m.z;Object.assign(m,{x:p.x,z:p.z});
 if(m.time0&&(!ride||inside5||hypot(p.x-x,p.z-z)>3)){
  invalidateRace7('计时已中断 · 重新去起点');return
 }
 let target=gates7[m.next];
 if(!target||!ride||inside5||dl<.0001||p.x>=x||!m.last){m.last=true;return}
 let [gx,gz,name]=target;
 if(!(x>gx&&p.x<=gx))return;
 let at=(x-gx)/(x-p.x),Z=lerp(z,p.z,at);
 if(abs(Z-gz)>2.69){if(m.time0&&clock>linger){linger=clock+2;tell('漏过标记 · 回到这道门东侧重新通过',2.1)}return}
 if(!m.time0){m.time0=performance.now();sound(549);tell('开计时！沿路依次穿过光环',1.6)}
 m.next++;m.lastHUD=-1;
 if(m.next===gates7.length){
  const elapsed=max(0,(performance.now()-m.time0)/1000);
  let newBest=elapsed>=2&&(!m.best||elapsed<m.best);
  if(newBest){m.best=elapsed;commit7()}
  stopTask7(false);sound(768);
  tell('过桥完成 · '+elapsed.toFixed(2)+' 秒'+(newBest?' · 最快成绩':''),4.4)
 }else if(m.next>1)sound(455+m.next*48)
}
function targetTask7(){
 let m=record7,room=inside5?.id||0;
 if(m.kind==='race'){
  const q=gates7[m.next];return q&&!room?{x:q[0],z:q[1],name:q[2],room,isGate:true}:null;
 }
 if(m.kind!=='post')return null;
 let todo=post7.filter((_,i)=>!(m.bits&(1<<i))),best=null,dist=Infinity;
 for(let q of todo){
  let v;
  if(q.room===room)v={...q,actual:true};
  else if(room)v={x:0,z:inside5.L-.87,room,name:'先回门外',detail:'换到下一处'};
  else{let d=ways.doors.find(a=>a.id===q.room);if(d)v={x:d.x+1.6,z:d.z,room,name:'先入'+q.name,detail:'进门后找印记'}}
  if(!v)continue;
  let d=hypot(v.x-p.x,v.z-p.z);
  if(d<dist){dist=d;best=v}
 }
 return best
}
function questFrame7(){
 let m=record7;
 if(!m.kind){$('taskHUD7').hidden=true;$('ink7').hidden=true;beacon7.visible=false;return}
 let q=targetTask7(),room=inside5?.id||0;
 let w=inside5?.s||scene;if(beacon7.parent!==w)w.add(beacon7);
 beacon7.visible=!!q&&(q.isGate||q.actual);check7.visible=!!q?.isGate;stampMesh7.visible=!!q?.actual;
 if(beacon7.visible){
  beacon7.position.set(q.x,streetY(q.x,q.z)+.014,q.z);questM7.opacity=.716+.122*sin(clock*4);
  seal7.rotation.y=reduce?.28:clock*1.18;seal7.position.y=1.11+.11*sin(clock*3.3)
 }
 if(m.lastHUD>=0&&clock-m.lastHUD<.12)return;
 m.lastHUD=clock;
 $('taskHUD7').hidden=false;$('ink7').hidden=nearbyStamp7()<0;
 let t=m.time0?((performance.now()-m.time0)/1000).toFixed(1)+' 秒':'骑车过起点';
 $('taskA7').textContent=m.kind==='race'?'过桥 '+m.next+' / 6 · '+t:'净月邮戳 '+countStamps7()+' / 3';
 $('arrow7').style.visibility=q?'visible':'hidden';
 if(q){
  let z=q.z-p.z,x=q.x-p.x;
  $('arrow7').style.transform='rotate('+angle(atan2(x,-z)-lensYaw7())+'rad)';
  $('taskB7').textContent=q.name+' · '+Math.round(hypot(x,z))+' 米';
 }else $('taskB7').textContent='回到室外继续';
}
function gamesOpen7(){
 page(true);
 let s=$('tasks7'),scroll=s.closest('article');scroll.scrollTop=max(0,s.offsetTop-14);
}
$('games7').onclick=gamesOpen7;$('ink7').onclick=tryStamp7;
$('race7').onclick=raceStart7;$('post7').onclick=postStart7;$('stop7').onclick=()=>{stopTask7();page(false)};
pulseCards7();

