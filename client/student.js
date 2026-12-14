// 《林风》 · metric pattern book. Editable parametric mesh, no bitmaps or scanned people.
// Hands, hair and face use their own topology. Garment rings interpolate two bind bones around the joints.
const students=[],walkers=[],patterns=new Map();
let watch=null;
const outfits=[ // coat, trouser, tipping, bag, hair, chest width, height
 [0x855447,0x303540,0xc29b75,0x382e2c,1,.91,.948],
 [0x2f4951,0x796b59,0xb7a388,0x272a2c,2,1.048,1.028],
 [0xc6b195,0x3c4d60,0x735741,0x4f4236,3,.955,.963],
 [0x263844,0x585f69,0x985d49,0x273f4d,0,1,1.016],
 [0x708883,0x323841,0xe4e1d5,0x5c4336,1,.969,.95],
 [0xd5d2c7,0x333b49,0x516b71,0x433d35,2,1.03,1.055],
 [0x76586a,0x41454b,0xc4a88f,0x352a27,3,.924,.917],
 [0x525445,0x5d5855,0xd0b279,0x4c3e32,2,1.016,.99],
 [0x254c58,0x32394a,0xd86640,0x293d52,0,1,1],
 [0xf1ddbc,0x354059,0xc75149,0x814258,1,.93,1]
];
const ease7=k=>(k=clamp(k,0,1),k*k*(3-2*k)),band7=(a,b,x)=>ease7((x-a)/(b-a));
const cloth7=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:0,side:T.DoubleSide});
cloth7.onBeforeCompile=s=>{
 s.vertexShader='attribute vec2 weave; varying vec2 vWeave; varying vec3 vLoom;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWeave=weave;vLoom=position;');
 s.fragmentShader='varying vec2 vWeave;varying vec3 vLoom;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(vWeave.x,.17,1.);
 if(vWeave.y>.01){
 vec3 thread=vLoom*1570.; float texel=max(.0,1.-length(fwidth(thread))*.048);
 float repeatY=sin(thread.y+sin(thread.x*.052+thread.z*.29))*sin(thread.x+thread.z*.82);
 diffuseColor.rgb*=1.+repeatY*.066*texel*vWeave.y;
 }`);
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  outgoingLight+=diffuseColor.rgb*.201;
  #include <opaque_fragment>
 `);
};
const lightCloth7=lam({vertexColors:true,side:T.DoubleSide});
function makePattern7(j,race,lo,seated){
 let main=j>=8,her=j===9,[shell,denim,border,sack,style,width]=outfits[j],tone=[0xffbd91,0xeaa782,0xffcc99,0xf7ae84,0xffcb9e,0xcb956f,0xfaceaa,0xe2a577,0xffc39c,0xffcfb5][j];
 let long=style===3||style===1,bag=!race&&!seated&&(main||[1,2,3,6].includes(j)),book=!seated&&!race&&[0,4,7].includes(j),hood=!race&&(main||j===3||j===2||j===5),glasses=j===6||j===5;
 if(race){shell=j===3?0x255d60:0xb95841;border=0xe0e0da;denim=0x212a35}
 let sweater=her?0x963e50:main?0xeb7e46:border,trim=0x303033,hair=style===3?0x372720:j%3===0?0x241b19:0x1c1b1c,sole=0xe4e1d8;
 let verts=[],rgb=[],fabric=[],bones=[],weights=[],idx=[],binds=[],byName=new Map();
 let saved=new Map(),rough=.86,fibre=1;
 function C(c,v=1){let f=saved.get(c);if(!f){f=color(c);saved.set(c,f)}return [f.r*v,f.g*v,f.b*v]}
 function joint(name,x,y,z){let id=binds.length;binds.push([name,x,y,z]);byName.set(name,id);return id}
 const hip=joint('Hips',0,.948,0),bod=joint('Chest',0,.948,0),hd=joint('Head',0,1.624,-.026),eyes=joint('Eyelids',0,1.626,-.106),bagBone=joint('Daypack',0,.948,0),tail=joint('Hair',0,1.613,.055);
 const ix=(x,y,z)=>[x,y,z],e=Math.exp,G=(x,s)=>e(-x*x/(s*s));
 let part=bod;
 // Floating point colour values are linear. 'at' may be a bind index or [A, B, amount].
 function vertex(p,co,at=part,shade=1){
  let n=verts.length/3,b=typeof at==='number'?[at,0,0]:at;
  verts.push(...p);rgb.push(...(typeof co==='number'?C(co,shade):co));fabric.push(rough,fibre);
  bones.push(b[0],b[1],0,0);weights.push(1-b[2],b[2],0,0);return n
 }
 function row(n,count=N,flip=false){
  if(!n)return;
  let k=verts.length/3-count;
  for(let i=k;i<k+count;i++){let l=i+1===k+count?k:i+1;
   if(flip)idx.push(i-count,i,l,l,l-count,i-count);else idx.push(i-count,l-count,l,l,i,i-count)
  }
 }
 const N=lo?9:24;
 function shell7(co,rows,org=[0,0,0],def=null,num=N,bone=part){
  // y, width, depth, centre z, tonal value, centre x. Front points down -Z.
  for(let i=0;i<rows.length;i++){
   let [y,w,d=w,z=0,val=1,x=0]=rows[i];
   for(let n=0;n<num;n++){
    let a=tau*n/num,t={x:w*sin(a),y,z:d*cos(a),co,shade:val,skin:bone};
    if(def)def(t,a,i);vertex([t.x+x+org[0],t.y+org[1],t.z+z+org[2]],t.co,t.skin,t.shade)
   }
   row(i,num,rows[0][0]>rows.at(-1)[0])
  }
 }
 function ell(c,x,y,z,w,h,d,rot=0,n=lo?6:12,m=lo?4:7,b=part){
  let a=cos(rot),r=sin(rot);
  for(let i=0;i<=m;i++){
   let u=PI*(i/m-.5),s=sin(u),l=cos(u);for(let k=0;k<n;k++){
    let g=tau*k/n,v=sin(g)*l*w;
    vertex([x+v*a-h*s*r,y+s*h*a+v*r,z+d*l*cos(g)],c,b,.89+.11*s)
   }row(i,n)
  }
 }
 function tube(c,w,arr,ns=lo?4:6,sk=part){
  let prev;
  for(let j=0;j<arr.length;j++){
   let a=arr[j],r=typeof w==='number'?w:w[j],dir=V(...arr[min(j+1,arr.length-1)]).sub(V(...arr[max(j-1,0)])).normalize();
   let up=prev||V(abs(dir.x)>.87?0:1,abs(dir.x)>.87?1:0,0),v=V().crossVectors(dir,up).normalize(),u=prev=V().crossVectors(v,dir).normalize();
   for(let k=0;k<ns;k++){
    let t=tau*k/ns,p=V(...a).addScaledVector(u,r*cos(t)).addScaledVector(v,r*sin(t));
    vertex(p.toArray(),c,typeof sk==='function'?sk(j):sk,.936+.062*cos(t))
   }
   row(j,ns)
  }
 }
 function slab(c,x,y,z,w,h,d,rot=0,b=part){
  let cv=cos(rot),sv=sin(rot);
  for(let f=0;f<6;f++){
   let a=f%3,k=(a+1)%3,l=(a+2)%3,s=f<3?1:-1,n=verts.length/3;
   for(let i of [0,1,2,3]){
    let q=[0,0,0];q[a]=s;q[k]=i%2?1:-1;q[l]=i<2?-1:1;
    let U=q[0]*w*.5,V=q[1]*h*.5;
    vertex([x+U*cv-V*sv,y+V*cv+U*sv,z+q[2]*d*.5],c,b)
   }
   if(s>0)idx.push(n,n+1,n+2,n+2,n+1,n+3);else idx.push(n,n+2,n+1,n+1,n+2,n+3)
  }
 }
 function sample(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n))}
 // Soft ink-and-gouache portrait. All features are curved geometry. The same contour
 // function supports the cheeks and the little inset discs of the eyes.
 part=hd;rough=.84;fibre=0;
 const headY=1.642,eyeY=1.626,wide=(her?.969:main?.989:long?.973:1+.033*sin(2.54*j)),hat=(j===1||j===7);
 const tea=style===3?0x513125:j===4?0x663d2e:j===2?0x412e37:her?0x402434:main?0x202437:0x292438;
 hair=tea;
 const mixInk=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
 function faceWidth(y){
  let k=(y-headY)/.126,c=sqrt(max(.0001,1-k*k));return [.114*c**.84*wide*(1-(main?.192:.116)*G(k+.747,.34)),.113*c**.93,-.023-.022*G(k+.916,.43)]
 }
 function frontInk(x,y){
  let [w,d,z]=faceWidth(y);
  return z-d*sqrt(max(.001,1-(x/w)**2))-.004*G(x,.014)*G(y-1.606,.018);
 }
 let Ny=lo?13:30,Nx=lo?18:52;
 for(let i=0;i<=Ny;i++){
  let y=headY+.126*sin(PI*(i/Ny-.5)),[w,d,z]=faceWidth(y);
  for(let k=0;k<Nx;k++){
   let a=tau*k/Nx,x=w*sin(a),F=max(0,-cos(a));
   let f=F?frontInk(x,y):z+d*cos(a),p=G(abs(x)-.062,.031)*G(y-1.598,.0185)*(long?.49:main?.217:.46)+.314*G(x,.021)*G(y-1.605,.013);
   let col=mixInk(C(tone,1.154-.208*G(y-1.51,.028)-.165*G(y-1.717,.044)),C(0xff7c67),p*min(1,F*1.72));
   vertex([x,y,f],col,hd)
  }
  row(i,Nx)
 }
 shell7(tone,[[1.382,.069,.063,.006,.64],[1.441,.061,.063,0,.8],[1.492,.045,.051,.002,.75],[1.547,.046,.049,.002,.63],[1.593,.054,.054,0,.69]],[0,0,0],t=>{t.skin=[bod,hd,band7(1.455,1.597,t.y)]},lo?9:22);
 // Each eye is a curved ink disc, with a warm lower iris and two tiny glints.
 function disc(x0,y0,w,h,lift,co,bulge=.0004,N=lo?11:24,M=lo?2:4){
  for(let i=0;i<=M;i++){for(let k=0;k<N;k++){
   let a=k*tau/N,u=(.003+.997*i/M)*cos(a),v=(.003+.997*i/M)*sin(a);
   let x=x0+w*u,y=y0+h*v;
   vertex([x,y,frontInk(x,y)-lift-bulge*(1-u*u-v*v)],typeof co==='function'?co(u,v):co)
  }row(i,N)}
 }
 for(let s of [-1,1]){
  ell(tone,s*.108*wide,1.608,-.024,.0185,.024,.017,-s*.23);
  if(!lo)ell(0xde866c,s*.115*wide,1.608,-.036,.0078,.014,.0061,-s*.23);
  let X=s*(.0447+.0016*sin(j*2))*wide,Y=eyeY;
  part=eyes;rough=.58;
  let ew=long?.0227:.0214,eh=long?.01668:main?.0118:.0164;
  disc(X,Y,ew,eh,.00174,0xfff7e8,.00067);
  disc(X*.987,Y+.00028,main&&!her?.0126:.0147,eh*.982,.00275,0x2d1c25);
  if(!lo){
   disc(X*.99,Y+.00026,main&&!her?.01064:.0128,eh*.837,.00368,(u,v)=>mixInk(C(0xb46532),C(0x38232c),.5+.5*v));
   disc(X*.99,Y+.0026,main&&!her?.0081:.0091,eh*.658,.00451,0x241929)
  }
  disc(X-.0057,Y+eh*.41,.00353,.00331,.0055,0xfffbec,.00035,lo?7:13,2);
  if(!lo)disc(X+.0065,Y-.0066,.00172,.00154,.00539,0xffdd93,.00015,9,2);
  let drawn=(ofs,w,ys,rad,ink,N0=lo?7:15)=>{
   let arr=sample(N0,t=>{let x=X+s*(t*2-1)*w,y=Y+ofs+ys(t);return [x,y,frontInk(x,y)-.00523]});
   tube(ink,sample(N0,rad),arr,lo?4:6)
  };
  drawn(-.00025,ew+.00082,t=>eh*1.03*sin(PI*t)**.76+(main&&!her?.006:.0034)*t-.00134,t=>.00041+.0016*t+.00135*sin(t*PI),0x302032);
  if(long&&!lo)drawn(.001,.0244,t=>.01747*sin(PI*t)**.79+.005*t,t=>.00024+.00166*t,hair);
  part=hd;
  drawn(main&&!her?.021:.0295,.02433,t=>main&&!her?.004*sin(t*PI)+.0086*t:.006*sin(t*PI)-.00265*(t-.3)+.0028*sin(j)*t,t=>.00032+.00385*max(.0001,sin(PI*(t*.83+.154)))**.62,hair,lo?6:13);
  if(her&&!lo)for(let [x,y] of [[.053,.002],[.064,.005],[.067,-.002]])disc(x*s,1.595+y,.00106,.00125,.00072,0xc87653,.00012,7,1);
  if(glasses){
   rough=.46;
   let rim=sample(lo?14:34,t=>{let a=t*tau,q=cos(a);return [s*(.046+.037*q),1.624+.031*sin(a)+.002*q,-.149+.014*q+.005*q*q]});
   tube(0x473441,.00273,rim,lo?4:6);
   tube(0x382d34,.00215,[[s*.083,1.629,-.13],[s*.104,1.629,-.088],[s*.113,1.629,-.043],[s*.109,1.626,-.007]]);
  }
 }
 part=hd;rough=.782;
 if(glasses)tube(0x433134,.00213,[[-.011,1.625,-.158],[0,1.63,-.159],[.011,1.625,-.158]]);
 ell(0xffba89,0,1.6018,frontInk(0,1.6018)+.001,.0074,.0061,.0065,0,lo?7:13,lo?4:7);
 let grin=sample(lo?9:21,t=>{
  let x=(t-.5)*(main?.044:.038+.009*cos(j)),y=1.5787+(main&&!her?.0038+.0034*t:.0073)*(2*t-1)**2+.0015*sin(t*PI*1.4+1.45*j);
  return [x,y,frontInk(x,y)-.00227]
 });
 tube(0x733837,grin.map((p,i)=>.00092+.00139*sin(PI*i/(grin.length-1))**.56),grin,lo?4:7);
 // Scalp: curve the hairline over the ears, fan it into a part, and shade the crown in broad washes.
 rough=.792;fibre=.08;
 const scalp=(t,a)=>{
  let F=clamp((-cos(a)+.129)*1.31,0,1),v=.012-.091+.136*F+.034*sin(a)**2+.005*cos(3*a+j*.84);
  if(main&&!her)v+=.017*(1-F)-.011*F+.005*cos(8*a)-.006*cos(6*a);
  if(her)v+=.004*cos(7*a);
  let b=lerp(Math.asin(clamp(v/.151,-1,1)),PI/2,t),l=cos(b)*(1+.015*sin(a*8+2.9*t+j));
  if(main&&!her)l*=.912+.088*band7(0,.273,t);
  return [sin(a)*.127*wide*l-.008*t,headY+.006+sin(b)*.151,-.015+.1325*l*cos(a)]
 };
 let na=lo?19:48,nv=lo?6:15;
 for(let i=0;i<=nv;i++){for(let n=0;n<na;n++){let a=n*tau/na;let base=main&&!her?mixInk(C(0x433d42),C(hair),.16+.84*band7(0,.223,i/nv)):hair;vertex(scalp(i/nv,a),base,hd,.85+.115*sin(a*6+3*i/nv)+.361*i/nv)}row(i,na)}
 // Swept locks are tapered oval ribbons with defined ridges, not noisy strands.
 function lock(p0,p1,p2,p3,W,D,ink,up=[0,0,-1]){
  let count=lo?5:11,m=lo?5:10;
  let point=t=>V(...p0.map((v,i)=>(1-t)**3*v+3*(1-t)**2*t*p1[i]+3*(1-t)*t*t*p2[i]+t*t*t*p3[i]));
  let n=V(...up);
  for(let i=0;i<=count;i++){
   let t=i/count,c=point(t),dir=point(t+.001).sub(point(t-.001)).normalize(),l=V().crossVectors(dir,n).normalize(),r=V().crossVectors(dir,l).normalize();
   let w=.014+.322*(1-t)+.701*sin(t*PI)**.797;
   for(let k=0;k<m;k++){
    let phi=tau*k/m;
    let v=c.clone().addScaledVector(l,w*W*cos(phi)).addScaledVector(r,w*D*sin(phi));
    vertex(v.toArray(),ink,part,.785-.29*sin(phi)+.392*G(t-.361,.185))
   }row(i,m)
  }
 }
  if(main){
  // Asymmetric guides, shaped in millimetres relative to top-of-neck frame.
  // The large groups carry the silhouette. Small broken edges follow their direction.
  let ink=her?0x53303a:0x2f3445,fine=her?0x6a4041:0x383d50;
  const strand=(p,w,d,c=hair,n)=>lock(...p.map(([x,y,z])=>[x*.001,1.6+y*.001,z*.001]),w*.001,d*.001,c,n);
  let front=her?[
   [[-22,157,-48],[-10,192,-136],[67,101,-158],[115,72,-78],32,14,hair],
   [[-7,156,-55],[33,186,-129],[71,127,-147],[97,59,-110],22,11,ink],
   [[-24,152,-63],[-6,128,-161],[45,116,-167],[68,63,-138],17,9,ink],
   [[-16,128,-80],[-18,112,-159],[25,88,-162],[30,57,-143],8,6,hair],
   [[-12,156,-51],[-71,177,-109],[-123,100,-111],[-104,46,-88],29,16,ink],
   [[-18,160,-34],[-24,152,-138],[-52,113,-162],[-98,60,-101],24,12,hair],
   [[-23,133,-64],[-25,118,-157],[-66,91,-135],[-55,54,-130],9,5,ink],
  ]:[
   [[41,151,-26],[23,230,-119],[-110,173,-111],[-144,84,-38],37,22,hair],
   [[37,145,-34],[34,223,-132],[-94,166,-164],[-129,48,-71],32,18,ink],
   [[35,134,-69],[30,187,-155],[-81,121,-166],[-103,42,-87],27,13,hair],
   [[38,107,-71],[38,195,-132],[-32,112,-197],[-75,49,-110],22,12,ink],
   [[30,108,-98],[25,144,-157],[-22,100,-178],[-22,48,-139],11,7,hair],
   [[37,126,-89],[2,151,-126],[-51,111,-185],[-67,63,-140],8,6,ink],
   [[33,149,-21],[77,198,-99],[145,151,-54],[137,86,8],29,16,hair],
   [[35,135,-61],[93,188,-136],[137,123,-66],[117,38,-48],28,17,ink],
   [[38,122,-78],[57,166,-143],[107,96,-107],[101,50,-90],16,11,hair],
   [[35,113,-86],[58,145,-135],[58,97,-143],[72,75,-130],10,6,ink]
  ];
  for(let [p,q,r,s,w,d,c] of front)strand([p,q,r,s],w,d,c);
  if(!lo&&!her){
   strand([[31,154,-78],[5,207,-141],[-76,165,-155],[-105,106,-131]],4,3,fine);
   strand([[43,146,-74],[78,176,-119],[115,139,-95],[118,99,-100]],3.5,2.5,fine);
  }
  // Parting continues around the crown in long diagonal sweeps, then fades into the nape.
  for(let s of [-1,1])for(let i=0;i<(lo?4:6);i++){
   let t=i/(lo?3:5),a=(.15+1.47*t)*s,k=sin(a),v=cos(a);
   let p0=[25-20*t,173-32*t,8-30*t],p1=[95*k+10,215-30*t,126*v],p2=[149*k,116+13*cos(i*2),134*v-12];
   let p3=[123*k-(her?0:18)*v,her?61+38*t:16+28*t+12*sin(i*2.33),106*v-17-15*t];
   if(her){p0=[115*k,107-21*t,-8+74*v];p1=[134*k,136,117*v];p2=[92*k,155,119];p3=[0,134,122]}
   strand([p0,p1,p2,p3],her?24:34,her?10:15,i%3?hair:ink,[k,.43,v])
  }
  if(!her){
   for(let s of [-1,1]){
    strand([[s*69,119,-39],[s*122,160,-52],[s*145,112,10],[s*134,57,48]],22,12,ink,[s,0,-.15]);
    strand([[s*79,135,-43],[s*128,117,-45],[s*117,70,-75],[s*103,11,-61]],22,12,hair,[s,0,-.34]);
    strand([[s*21,158,-32],[s*50,208,31],[s*108,181,51],[s*133,134,41]],19,11,ink,[s,.7,.2]);
   }
   strand([[38,159,-21],[14,212,3],[-80,192,85],[-119,116,56]],24,14,ink,[0,.65,1]);
  }else{
   for(let s of [-1,1]){
    strand([[s*79,126,-39],[s*122,92,-100],[s*94,-27,-99],[s*127,-68,-35]],16,10,hair,[s,0,-.43]);
    strand([[s*81,112,-54],[s*124,75,-89],[s*98,-37,-95],[s*95,-64,-57]],7,5,ink,[s,0,-.48]);
    ell(0xe7b469,s*.115,1.586,-.026,.0058,.006,.0056)
   }
   if(!lo)for(let j of [0,1])tube(j?0xfde0aa:0xd46351,.0027,[[.074,1.706-.013*j,-.139],[.087,1.693-.013*j,-.133],[.098,1.676-.013*j,-.116]],6);
   ell(border,0,1.735,.111,.044,.042,.024);
   part=tail;
   // A gathered high ponytail. Its own weighted bone responds to turns and landing.
   for(let i=-2;i<=2;i++){
    let k=i/2;
    strand([[k*20,142,107],[k*83,213,208-13*k],[k*64+53,45,173+15*k],[k*29-3,-73+31*k,262-16*k]],
      32-5*abs(k),24,i===-1||i===2?ink:hair,[k*.5,0,1]);
   }
   strand([[10,139,109],[70,178,176],[108,17,222],[124,-9,188]],12,7,ink,[1,0,.3]);
   strand([[-7,137,114],[-80,116,157],[-44,44,194],[-78,-30,203]],10,6,hair,[-1,0,.3]);
   part=hd
  }
 }
 else{
 let sweep=style===2?1:long?.68:0;
 if(!hat){
  for(let i=0;i<8;i++){
   let u=(i-3.5)/3.5,f=i<=4?-1:1;
   let x=.113*u,y=(main?[1.653,1.67,1.681,1.658,1.673,1.693,1.666,1.64][i]:1.675+.012*cos(i*3.8+j*.7)-.022*abs(u)**4)+sweep*.009;
   let mid=.022+.071*u,edge=.011*f;
   lock([.032+.038*u,1.755,-.044],[mid+.036,1.811-.031*u*u,-.131+.058*u*u],
    [x+.017,1.728,-.182+.067*u*u],[x+edge,y,-.157+.082*u*u],
    .026+.009*sin(PI*i/7),.013+.004*cos(i),i%2?hair:main?0x442934:hair)
  }
  if(main||style===2){
   lock([.057,1.767,-.037],[.02,1.835,-.036],[-.008,1.811,-.046],[-.041,1.803,-.049],.013,.007,hair)
  }
 }
 for(let s of [-1,1]){
  lock([s*.079,1.737,-.043],[s*.128,1.717,-.045],[s*.117,1.67,-.075],[s*.101,1.606,-.071],.028,.018,hair,[s,0,-.34]);
  if(long){
   lock([s*.067,1.743,-.057],[s*.135,1.679,-.066],[s*.105,1.59,-.077],[s*.129,1.54,-.04],.022,.012,hair,[s,0,-.46]);
   ell(j===4?0xf1c699:0xeccb8c,s*.115,1.587,-.026,.0058,.0058,.0056)
  }
 }
 if(long){
  part=tail;
  if(style===1){
   shell7(hair,[[-.241,.006,.007,.104],[-.188,.043,.035,.087],[-.103,.049,.047,.077],[-.035,.041,.031,.079],[.023,.021,.025,.066],[.064,.029,.032,.041],[.096,.02,.021,.035]],[0,1.613,.055],null,lo?8:22);
   ell(border,0,1.627,.124,.031,.012,.033)
  }else{
   shell7(hair,[[1.418,.05,.042,.056],[1.438,.112,.055,.055],[1.487,.119,.073,.054],[1.576,.121,.082,.041],[1.67,.107,.09,.022],[1.717,.069,.069,.013]],[0,0,0],(t,a)=>{let u=sin(9*a+.74*sin(15*t.y));t.x*=1+.038*u;t.z+=.006*u;t.shade=.88+.13*u},lo?11:30)
  }
 }
 }
 if(hat){
  part=hd;fibre=1;
  shell7(sack,[[1.69,.129,.134,-.018],[1.708,.136,.141,-.018],[1.753,.122,.122,-.019],[1.797,.082,.076,-.014],[1.811,.044,.04,-.017],[1.813,.001,.002,-.016]]);
  ell(sack,0,1.692,-.129,.117,.01,.084);
  ell(border,.0,1.812,-.014,.013,.009,.012);
  if(!lo)slab(border,0,1.725,-.155,.044,.023,.006)
 }

 part=hd;
 // The nape falls in soft, interleaved tips, rather than a rigid cut line.
 if(main&&!her){
  for(let i=-7;i<=7;i++){
   let a=i*.224,k=sin(a),z=cos(a),q=scalp(.601,a-.143),o=scalp(.371,a-.236),r=scalp(.235,a-.043),s=scalp(.026+.037*sin(i*3.84+1.54),a+.131);
   o[0]+=.016*k;o[2]+=.025*z;r[0]+=.012*k;r[2]+=.019*z;s[0]+=.003*k;s[2]+=.004*z;
   lock(q,o,r,s,.016+.006*sin(i*1.461)**2,.009,i%4?hair:0x2c303e,[k,.15,z])
  }
 }
 if(!main&&!long&&!lo)for(let i=-5;i<=5;i++){
  let a=i*.242,k=sin(a),v=cos(a);
  let roots=scalp(.417,a+.042),q=scalp(.291,a+.01),m=scalp(.06,a),l=scalp(.001,a+.054);
  q[0]+=.001*k;q[2]+=.004*v;m[0]+=.005*k;m[2]+=.005*v;
  l[1]-=.007+.011*sin(i*2.121)**2;l[0]-=.009;l[2]-=.006*v;
  lock(roots,q,m,l,.019,.007,hair,[k,0,v])
 }
 // Trouser yoke, storm placket, raglan shoulder, articulated sleeve gussets.
 part=hip;rough=.91;fibre=1;
 shell7(denim,[[.814,.067,.034,.021,.62],[.838,.127,.078,.024,.81],[.875,.161,.099,.008],[.92,.165,.107,.004],[1.02,.142,.095,0,.83]],[0,0,0],(v,a)=>{v.x*=width;v.z*=1-.051*sin(4*a)});
 part=bod;
 let cut=[[.864,.163,.111,.005,.68],[.87,.181,.119,.005,.76],[.888,.182,.122,.003,.97],[.893,.178,.12,.003,.78],[.906,.187,.128,.002,.91],[.923,.193,.128],[.942,.185,.126],[.958,.184,.12],[.972,.187,.125],[1.002,.184,.124],[1.045,.177,.115],[1.072,.181,.122,-.003],[1.12,.169,.115,-.004],[1.162,.173,.113,-.004],[1.21,.178,.119,-.004],[1.258,.187,.128,-.006],[1.3,.194,.132,-.004],[1.356,.196,.123,.001],[1.386,.196,.119,.003],[1.4,.187,.106,.007],[1.421,.161,.09,.006],[1.442,.102,.078],[1.451,.063,.065],[1.452,.001,.001]];
 let draw=lo?cut.filter((_,i)=>[0,1,4,8,12,15,17,20,22,23].includes(i)):cut;
 // Tension lines change direction near the zip, the bag straps and the waistband.
 function outer(t,a,k){
  let y=t.y,F=abs(cos(a)),w=G(y-.968,.11)*.93+G(y-1.13,.1)*.49+G(y-1.34,.081)*.64;
  let fold=sin(46*y+5.1*sin(a*2.1+.63)+.73*cos(5*a))*w+.37*sin(11*a+6*y)+.22*sin(19*a-2*y);
  let straps=bag?.011*G(abs(t.x)-.125,.021)*G(y-1.318,.139)*F:0;
  t.z*=1+.04*fold;t.z-=Math.sign(t.z)*straps;t.x*=width*(1+.027*fold);let hem=1-band7(.911,1.031,y);t.x*=1+.044*hem;t.z*=1+.123*hem;t.y-=.031*hem;
  t.y+=.009*sin(3*a+3.1*y)*w+.004*sin(a)*(1.118-y);
  t.shade*=1+.138*fold-6*straps-.13*(1-F)**2-.315*G(y-1.443,.037);
  if(main){t.x*=her?1.018:1.05;t.z*=her?.993:1.041;t.shade=1+(t.shade-1)*.538;if(y<.89)t.co=her?0x8d4052:0x163547;if(y>1.325&&y<1.393)t.co=her?0xde8d7b:0x416477;}
  if(y<1.05)t.skin=[hip,bod,band7(.889,1.065,y)];
  if(race&&y<1.334&&y>1.301)t.co=border
 }
 shell7(shell,draw,[0,0,0],outer,lo?11:36);
 let zippts=draw.slice(0,-2).map(([y,w,d,z=0])=>[0,y,-d+z-.0065]);
 if(!race){
  tube(0x4c4942,lo?.0049:.0043,zippts,6);
  if(!lo){
   tube(0x77766a,.00182,zippts.map(([x,y,z])=>[.007,y,z-.001]),5);
   slab(0x484843,.004,1.377,-.125,.012,.034,.006,.083);
   slab(0xaf9c78,.002,1.366,-.129,.004,.021,.002);
   for(let s of [-1,1]){
    tube(0x635f56,.004,[ [s*.119, .957,-.104],[s*.104,1.02,-.111],[s*.084,1.093,-.117] ]);
    tube(0xbbbaad,.002,[[s*.075,1.439,-.065],[s*.143,1.361,-.087],[s*.195,1.322,-.051]]);
    if(hood)tube(main?0xffd27d:0x565857,.0046,[[s*.068,1.451,-.096],[s*.052,1.383,-.124],[s*.047,1.342,-.146]]);
   }
   if(main){
    slab(0xe4c47a,.071,1.299,-.139,.054,.033,.006);
    for(let i=0;i<3;i++)slab(0x194347,.059+i*.012,1.298,-.143,.005,.012+.006*i,.002,-.55);
   }
  }
 }
 shell7(sweater,[[1.402,.124,.101,.016,.64],[1.438,.108,.097,.006,.8],[1.47,.081,.084,.002,.99],[1.479,.065,.073,0,.67],[1.468,.054,.057,0,.45]],[0,0,0],(t,a)=>{t.y-=.019*max(0,-cos(a))**3;t.y+=.024;t.shade*=.98+.12*cos(21*a)},lo?10:29);
 if(hood){
  shell7(her?0xb24e5c:main?0xd25439:sweater,[[1.299,.044,.035,.142,.67],[1.321,.099,.054,.151,.75],[1.366,.152,.089,.097],[1.401,.167,.107,.069],[1.426,.156,.123,.042],[1.451,.133,.128,.026],[1.471,.106,.117,.016],[1.477,.064,.103,.015,.71],[1.454,.058,.074,.008,.64]],[0,0,0],(t,a,i)=>{let fold=sin(5*a-t.y*15)+.29*cos(a*14+t.y*9);t.shade*=1+.13*fold;t.y+=.006*fold+.036*cos(a)+.016;t.z+=.008*fold},lo?11:36)
 }
 if(bag){
  part=bod;rough=.83;
  for(let s of [-1,1]){
   let leather=[[s*.139,1.027,.087],[s*.185,1.093,.019],[s*.165,1.192,-.079],[s*.127,1.279,-.109],[s*.121,1.348,-.105],[s*.13,1.405,-.079],[s*.131,1.435,-.032],[s*.135,1.432,.045],[s*.119,1.403,.104],[s*.099,1.356,.146]];
   let prev;
   for(let n=0;n<leather.length;n++){
    let [x,y,z]=leather[n],p=V(...leather[min(leather.length-1,n+1)]).sub(V(...leather[max(0,n-1)])),d=p.normalize(),up=V(1,0,0);
    let b=V().crossVectors(up,d).normalize(),l=V().crossVectors(d,b).normalize(),a=lo?5:10;
    for(let i=0;i<a;i++){
     let phi=i*tau/a,c=sin(phi);
     vertex(V(x,y,z).addScaledVector(l,(n<2?.017:.032)*c).addScaledVector(b,(n<2?.009:.014)*cos(phi)).toArray(),abs(c)>.9?0x303132:sack,bod,.967+.074*c)
    }row(n,a)
   }
   if(!lo){
    slab(0x25292a,s*.145,1.221,-.112,.064,.031,.014,-.19*s);
    slab(0x6a695e,s*.145,1.221,-.119,.049,.011,.006,-.19*s);
    tube(0x222426,.0069,[[s*.149,1.22,-.115],[s*.167,1.158,-.096],[s*.168,1.079,-.097]]);
   }
  }
  part=bagBone;
  function panel(t,a){let v=.58*sin(7*a+7*t.y)+.31*cos(15*a-12*t.y);t.x*=1+.014*v;t.z*=1+.021*v;t.shade*=.86+.093*v+.09*cos(a)}
  shell7(sack,[[.925,.019,.015,.194,.58],[.933,.125,.074,.185,.68],[.952,.153,.098,.18],[.978,.163,.104,.18],[1.068,.159,.107,.181],[1.117,.165,.105,.179],[1.215,.158,.098,.176],[1.305,.152,.093,.17],[1.343,.135,.074,.163],[1.366,.091,.045,.16],[1.371,.031,.027,.158],[1.37,.003,.006,.16]],[0,0,0],panel);
  shell7(her?0x643047:main?0x784636:sack,[[.925,.074,.065,.183],[.936,.143,.094,.182],[.961,.159,.102,.181],[.994,.163,.108,.181]]);
  shell7(her?0xb5695e:main?0x994f2d:sack,[[.968,.056,.016,.267,.52],[.98,.112,.035,.264,.7],[1.001,.137,.049,.258],[1.127,.138,.048,.255],[1.152,.12,.043,.251],[1.181,.092,.027,.253],[1.19,.061,.012,.251]],[0,0,0],panel);
  tube(trim,.009,[[-.05,1.354,.157],[-.04,1.399,.151],[.03,1.411,.148],[.043,1.362,.161]]);
  if(!lo){
   for(let s of [-1,1]){
    tube(0x141f20,.005,[[s*.163,1.039,.194],[s*.16,1.18,.189],[s*.148,1.302,.178],[s*.126,1.347,.174],[s*.071,1.366,.171],[0,1.373,.167]]);
    tube(0x465050,.003,[[s*.163,1.039,.204],[s*.16,1.18,.199],[s*.148,1.302,.188],[s*.126,1.347,.184],[s*.071,1.366,.181],[0,1.373,.177]]);
    for(let y of [1.056,1.209]){slab(0x20282b,s*.147,y,.17,.018,.025,.14);slab(0x131a19,s*.153,y,.201,.023,.031,.025)}
   }
   tube(0x202021,.0058,[[-.126,1.113,.281],[-.074,1.118,.304],[0,1.119,.307],[.075,1.118,.301],[.123,1.113,.277]]);
   tube(main?0xffd156:0x9b7457,.0045,[[.073,1.118,.307],[.084,1.091,.314],[.078,1.073,.311],[.069,1.092,.302],[.073,1.118,.307]]);
   if(main){
    // A small gingko pin, carried from the front gate to the river.
    ell(0x1c2c40,0,1.255,.281,.046,.045,.007,0,24,6);
    for(let i=0;i<14;i++){
     let t=(i-6.5)*.165;
     tube(i%3?0xffce44:0xf49829,[.0012,.0057,.0038],[[0,1.239,.291],[.026*sin(t),1.241+.026*cos(t),.294],[.038*sin(t),1.241+.038*cos(t)-.004*G(t,.17),.293]],4)
    }
    tube(0xe99037,.0023,[[0,1.246,.293],[.002,1.235,.293],[.006,1.227,.292]],5);
   }else{
   slab(0xa48361,.006,1.259,.279,.059,.039,.008);
   slab(0x997256,.006,1.257,.284,.053,.034,.002);
   for(let k=-1;k<=1;k++)tube(0x4b382d,.0013,[[k*.009-.004,1.253,.2851],[k*.009+.005,1.266,.2851],[k*.009+.013,1.253,.2851]]);
   }
   shell7(main?0x96c7c2:0x779399,[[.967,.031,.031],[1.15,.032,.032],[1.168,.026,.026],[1.174,.022,.022],[1.193,.022,.022],[1.194,.001,.001]],[-.164,0,.176],null,12);
   shell7(0x272f33,[[1.166,.025,.025],[1.172,.025,.025],[1.187,.025,.025],[1.188,.005,.005]],[-.164,0,.176],null,12);
   for(let s of [-1,1])shell7(0x1b2c2d,[[.973,.044,.058],[1.031,.047,.059],[1.092,.047,.061],[1.1,.048,.061]], [s*.144,0,.178],null,11)
  }
 }
 if(book){part=bod;slab(0x7f5847,.014,1.19,-.158,.198,.277,.049,.142);slab(0xe3dcd3,.014,1.19,-.163,.193,.271,.042,.142);slab(0x2e5256,.014,1.19,-.185,.193,.272,.008,.142);slab(0xdebf84,.004,1.226,-.19,.105,.019,.003,.142)}
 // Lower body. Continuous rings across thigh, knee and shin. No floating hinge solids.
 for(let s of [-1,1]){
  let limb=s===1?'.L':'.R';
  let x=s*.091,th=joint('Thigh'+limb,x,.948,0),calf=joint('Shin'+limb,x,.513,0),foot=joint('Foot'+limb,x,.084,0);
  let xi=s*.205*width,upper=joint('UpperArm'+limb,xi,1.365,0),elbow=joint('Forearm'+limb,xi,1.064,0),wrist=joint('Hand'+limb,xi,.795,0),digits=joint('Fingers'+limb,xi,.705,0);
  part=th;fibre=1;rough=.931;
  let trouser=[[.154,.044,.044],[.16,.064,.064],[.176,.067,.064],[.181,.067,.064],[.188,.062,.062],[.21,.069,.065],[.22,.071,.065],[.243,.066,.063],[.263,.068,.069],[.316,.065,.07,.004],[.376,.067,.081,.013],[.407,.07,.083,.009],[.441,.066,.075,.003],[.465,.066,.074,.001],[.483,.064,.072,-.003],[.497,.068,.08,-.004],[.511,.067,.08,-.006],[.523,.071,.082,-.004],[.547,.071,.079,-.003],[.564,.073,.077],[.59,.073,.079,.004],[.652,.077,.083,.008],[.73,.081,.091,.009],[.795,.088,.098,.008],[.867,.09,.093,.001],[.931,.087,.096],[.968,.082,.089],[.983,.041,.04]];
  shell7(denim,lo?trouser.filter((_,k)=>[0,1,5,10,13,15,16,18,21,23,25,27].includes(k)):trouser,[x,0,0],(t,a,i)=>{
   let y=t.y,r=G(y-.51,.084)+G(y-.218,.056)+.42*G(y-.81,.09),k=sin(71*y+4.9*sin(2*a+s*.31))*.68+cos(12*a+3.1*y)*.23;
   if(race){t.x*=.895;t.z*=.924}
   t.skin=y>.829?[th,hip,band7(.824,.967,y)]:[calf,th,band7(.459,.563,y)];
   let d=1+.054*r*k+.011*sin(a*8+5*y);
   t.x*=d;t.z*=d;t.y+=.011*cos(2*a+48*y)*r;
   t.shade*=.916+.13*r*k-.18*G(y-.844,.061)-.078*(1-abs(sin(a)));
   if(abs(sin(a)-s)<.026)t.shade*=.729;
   if(race&&abs(sin(a)-s)<.021&&y<.84&&y>.58)t.co=0x888984;
  },lo?8:21);
  part=foot;rough=.74;
  // Last runs from the broad toe to the narrower counter. Outsole low points at Z -0.169 and +0.065.
  let shoe=[[-.197,.004,.019,-.061],[-.191,.028,.041,-.075],[-.17,.046,.058,-.084],[-.139,.055,.061,-.084],[-.099,.054,.069,-.084],[-.065,.047,.078,-.078],[-.043,.044,.099,-.076],[-.017,.042,.114,-.081],[.022,.044,.122,-.084],[.048,.041,.122,-.084],[.065,.029,.107,-.084],[.071,.012,.072,-.074]];
  let N2=lo?8:18,pow=(u,v)=>Math.sign(u)*Math.pow(abs(u),v);
  for(let layer=0;layer<3;layer++){
   for(let i=0;i<shoe.length;i++){
    let [z,w,h,y]=shoe[i],k=layer===0?0:layer===1?.009:.029,H=layer===2?h-k:layer===1?.022:.011;
    for(let n=0;n<N2;n++){
     let a=tau*n/N2,xn=pow(sin(a),layer===2?.81:.61),yn=.5-.5*pow(cos(a),layer===2?.79:.44);
     let c=layer===0?0x413d38:layer===1?sole:((i>8||i<3)?0xbebbb0:0xd7d3c7);
     vertex([x+w*xn*(layer===2?.926:1)+s*.005*G(z+.149,.034),.084+y+k+yn*H,z],c,foot,.765+.218*yn);
    }row(i,N2)
   }
  }
  shell7(sole,[[.079,.037,.038],[.091,.039,.042],[.143,.042,.046],[.234,.05,.049]],[x,0,0],null,lo?6:12,calf);
  tube(race?shell:her?0xb84247:main?0xd25b39:0x545e5b,.0079,[[x+s*.05,.042,-.128],[x+s*.044,.069,-.051],[x+s*.041,.056,-.009],[x+s*.042,.084,.034]],5);
  if(!lo){
   for(let i=0;i<5;i++){
    let z=-.115+.016*i,y=.068+.005*i;
    tube(0xf4f2ee,.0027,[[x-.031,y-.008,z],[x,y+.004,z-.001],[x+.03,y-.008,z+.007]],5)
   }
   tube(0x616966,.004,[[x-.036,.115,.025],[x,.121,.055],[x+.036,.115,.025]]);
   for(let i=0;i<7;i++)slab(0x56544b,x,.0038,-.162+i*.032,.061,.006,.007)
  }
  // Sleeves keep a seam and elbow folds even when the running arm is flexed.
  part=upper;rough=.881;
  let sleeve=[[.79,.038,.038],[.802,.044,.044],[.839,.044,.045],[.845,.043,.043],[.856,.058,.059],[.889,.055,.054],[.9,.059,.062],[.939,.055,.058],[.958,.059,.06],[1.004,.061,.064],[1.034,.057,.063],[1.059,.062,.065],[1.075,.062,.064],[1.097,.063,.066],[1.13,.064,.067],[1.176,.068,.072],[1.254,.071,.074],[1.317,.073,.078],[1.354,.072,.079],[1.393,.063,.071],[1.41,.046,.057],[1.423,.018,.047],[1.426,.002,.008]];
  shell7(shell,lo?sleeve.filter((_,k)=>[0,3,4,9,10,11,13,15,17,19,21,22].includes(k)):sleeve,[xi,0,0],(t,a,i)=>{
   let y=t.y,w=G(y-1.054,.066)+G(y-.899,.059)+.43*G(y-1.264,.076);
   let v=sin(89*y+2.7*sin(a*2+.46*s))*w+.38*sin(12*a+9*y)+.34*sin(a*4+8*y);
   t.skin=[elbow,upper,band7(1.015,1.113,y)];
   if(y>1.39)t.skin=[upper,bod,.34*band7(1.39,1.43,y)];
   t.x=t.x*(1+.041*v)-s*.043*band7(1.345,1.43,y);
   t.z*=1+.042*v;t.y+=.011*w*cos(2*a+19*y);t.shade*=.957+.104*v-.078*G(y-.86,.012);
   if(main){t.co=her?0xe7b29e:0x40576b;t.x*=her?1.01:1.078;t.z*=her?1.01:1.076;if(y>1.243&&y<1.329)t.co=her?0xf7e3c9:0xe9dfc3;if(y>1.169&&y<1.19)t.co=border;if(y<.857||y>1.391)t.co=shell;if(y>.802&&y<.841)t.co=border}
   else if(y<.845)t.co=sweater;if(race&&y>1.231&&y<1.289)t.co=border;
   if(race){t.x*=.894;t.z*=.92}
  },lo?7:19);
  part=wrist;rough=.673;fibre=0;
  shell7(tone,[[.692,.014,.029,-.008,.7],[.705,.023,.035,-.006],[.727,.027,.039,-.003],[.756,.026,.034],[.784,.025,.03],[.818,.026,.032]],[xi,0,0],null,lo?7:13);
  let curl=race?.034:.023;part=digits;
  for(let f=0;f<4;f++){
   let z=-.028+.0187*f,len=[.068,.076,.071,.057][f];
   tube(tone,[.0097,.0092,.008,.0067,.00047],[[xi,.716,z],[xi-s*.003,.692,z-.002],[xi-s*curl*.42,.685-len*.38,z-.003],[xi-s*curl,.684-len*.61,z-.005],[xi-s*(curl+.004),.683-len*.66,z-.006]],lo?4:8)
  }
  part=wrist;tube(tone,[.014,.013,.009,.0003],[[xi-s*.011,.767,-.019],[xi-s*.026,.737,-.032],[xi-s*.032,.711,-.038],[xi-s*.031,.705,-.038]],lo?4:9);
  if(main&&s===1){
   rough=.38;shell7(trim,[[.774,.029,.035],[.788,.029,.035],[.795,.03,.034]],[xi,0,0],null,13);
   slab(0x585854,xi+.026,.784,0,.008,.032,.033);slab(0x15242a,xi+.031,.784,0,.004,.027,.028)
  }
 }
 let geometry=new T.BufferGeometry;
 for(let [key,data,n]of [['position',verts,3],['color',rgb,3],['skinWeight',weights,4],['weave',fabric,2]])geometry.setAttribute(key,new T.Float32BufferAttribute(data,n));
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));
 geometry.setIndex(idx);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 return {geometry,binds,book,width}
}
function pattern7(j,race,lo,seated){
 let k=[j,+race,+lo,+seated].join(':');
 if(!patterns.has(k))patterns.set(k,makePattern7(j,race,lo,seated));
 return patterns.get(k)
}
function pupilKit(j,g,race=false,seated=false,lo=false,pedalRoot=g===avatar?bike:null){
 let main=j>=8;
 let {geometry:geo,binds,book,width}=pattern7(j,race,lo,seated);
 let sk=new T.SkinnedMesh(geo,lo?lightCloth7:cloth7);
 sk.name='Jingyue.Student.'+(race?'runner.':seated?'reader.':'')+j;
 let bones={},bb=binds.map(([name,x,y,z])=>{
  let b=bones[name]=new T.Bone;b.name=name;sk.add(b);b.position.set(x,y,z);return b
 });
 sk.bind(new T.Skeleton(bb));sk.frustumCulled=false;sk.receiveShadow=true;
 g.add(sk);
 let u=group(g);u.visible=false;
 if(!main&&!race&&!seated){
  let canopyId='umbrella'+j;
  if(!patterns.has(canopyId)){
   let umbrella=new T.Group;
   let parasol=[0xb88e50,0x396267,0xa34536,0x30465e,0x955946,0x5d7f8f,0xd5d5c4,0x475d66][j];
   wire(umbrella,0x6a665e,[0,.04,0],[-.216,-.879,-.246],.0067);
   wire(umbrella,0x47382d,[-.216,-.879,-.246],[-.243,-.998,-.279],.014);
   profile(umbrella,parasol,[[-.227,.649,.649],[-.129,.56,.56],[-.035,.289,.289],[.014,.057,.057],[.016,0,0]]);
   for(let n=0;n<10;n++){let a=n*tau/10,m=cos(a),v=sin(a);seam(umbrella,0xb6b0a0,.0026,[[0,.021,0],[.29*m,-.029,.29*v],[.56*m,-.123,.56*v],[.649*m,-.226,.649*v]])}
   bindPiece(umbrella);patterns.set(canopyId,umbrella)
  }
  u.add(patterns.get(canopyId).clone())
 }
 let arms=[-1,1].map(s=>{
  let end=s===1?'.L':'.R',leg=bones['Thigh'+end],foot=bones['Foot'+end],shin=bones['Shin'+end],shoulder=bones['UpperArm'+end],elbow=bones['Forearm'+end],palm=bones['Hand'+end];
  let l={s,up:leg,down:shin,thigh:leg,shin,joint:shin,shoe:foot,foot,elbow,shoulder,sleeve:shoulder,lower:elbow,hand:palm,palm,digits:bones['Fingers'+end],shadow:contact(.253,.453,g)};
  if(pedalRoot){l.crank=bone(pedalRoot,0x596163,.012,.011);l.pedal=block(pedalRoot,0x242628,0,0,0,.104,.024,.094)}
  return l
 });
 let r={j,g,sk,bones,bb,arms,legs:arms,u,torso:bones.Chest,hip:bones.Hips,face:bones.Head,bag:bones.Daypack,eyes:bones.Eyelids,width,book,race,seated,lo};
 if(!main){r.sole=contact(.79,1.057,g);r.sole.position.y=.026}
 return r
}
function fist7(l,f){let b=l.digits;b.position.copy(V(0,-.090,0).applyQuaternion(l.hand.quaternion)).add(l.hand.position);b.quaternion.copy(l.hand.quaternion).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),-.86*l.s*f))}
function detail7(k,low){
 if(k.lo===low)return;
 k.lo=low;k.sk.geometry=pattern7(k.j,k.race,low,k.seated).geometry;
 k.sk.material=low?lightCloth7:cloth7
}
function bone(root,c,u,l){let o=mesh(new T.CylinderGeometry(l,u,1,12),cloth(c),root);o.receiveShadow=true;return o}
function aim(o,p,q){
 let d=V().subVectors(q,p);o.position.copy(p).lerp(q,.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(unit,d.normalize())
}
const DOWN7=V(0,-1,0);
function fit7(o,p,q,len){
 let d=q.clone().sub(p),L=max(.0001,d.length());
 o.position.copy(p);o.scale.set(1,L/len,1);o.quaternion.setFromUnitVectors(DOWN7,d.multiplyScalar(1/L))
}
function bend7(a,b,femur,tibia,pole){
 let ab=b.clone().sub(a),d=max(.0001,ab.length());ab.multiplyScalar(1/d);
 let s=clamp((femur*femur-tibia*tibia+d*d)/(2*d),.01,femur);
 let side=pole.clone().addScaledVector(ab,-pole.dot(ab)).normalize();
 return a.clone().addScaledVector(ab,s).addScaledVector(side,sqrt(max(.00005,femur*femur-s*s)))
}
function anchor7(k,t,blinkPhase=0){
 let f=k.face,g=k.torso,p=f.position;
 k.eyes.position.copy(V(0,.002,-.08).applyQuaternion(f.quaternion).add(p));
 k.eyes.quaternion.copy(f.quaternion);k.eyes.scale.y=1-.928*Math.pow(max(0,sin(t*1.526+blinkPhase)),323);
 k.bones.Hair.position.copy(V(0,-.011,.081).applyQuaternion(f.quaternion).add(p));
 k.bones.Hair.quaternion.copy(f.quaternion);
 k.bag.quaternion.copy(g.quaternion);k.bag.position.copy(g.position);
}
function seat7(r){
 r.hip.position.set(0,.59,.026);r.torso.position.copy(r.hip.position);
 r.torso.rotation.x=-.173;r.face.position.set(0,1.255,-.128);r.face.rotation.x=-.27;
 for(let l of r.arms){
  let s=l.s,hip=V(.09*s,.59,.024),knee=V(.109*s,.52,-.404),ankle=V(.13*s,.084,-.434);
  fit7(l.thigh,hip,knee,.435);fit7(l.shin,knee,ankle,.429);l.foot.position.copy(ankle);l.shadow.position.set(ankle.x,.012,ankle.z);
  let top=V(.197*s,1.004,-.061),hand=V(.115*s,.863,-.449),elbow=V(.228*s,.804,-.226);
  fit7(l.shoulder,top,elbow,.301);fit7(l.elbow,elbow,hand,.269);l.hand.position.copy(hand);l.hand.rotation.set(1.43,0,.127*s);fist7(l,.187)
 }
 anchor7(r,0)
}

