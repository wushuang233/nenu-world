// 《林风》 · Trunk, forks, split leaf clusters, close-up folded foliage and meadow.
const planting8=__PLANTING__,close7=[],stand8=[],belt8=new Map(),stem8=new T.Object3D();

// The general campus road mask does not include every separately built
// apartment apron. Take only those meshes from the actual scene. Keep
// the seeded order of all other branches, planting cells and court plots.
function apronMap9(master=false){
 const cells=new Map(),K=(u,v)=>u*4096+v;
 for(const [o] of geo){
  if(!o.name.endsWith('|Pavers')||(master?!o.name.endsWith('Masterplan|Pavers'):/Masterplan|\/ Paths|Sun Plaza/.test(o.name)))continue;
  const g=o.geometry,p=g.getAttribute('position'),q=g.getIndex(),Q=i=>[p.getX(q.getX(i)),p.getZ(q.getX(i))];
  for(let i=0;i<q.count;i+=3){
   const a=Q(i),b=Q(i+1),c=Q(i+2),e=[a,b,c,a],area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   if(abs(area)<.0001)continue;
   for(let u=Math.floor((min(a[0],b[0],c[0])-1.41)/18);u<=Math.floor((max(a[0],b[0],c[0])+1.41)/18);u++)
   for(let v=Math.floor((min(a[1],b[1],c[1])-1.41)/18);v<=Math.floor((max(a[1],b[1],c[1])+1.41)/18);v++){
    const k=K(u,v);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(e)
   }
  }
 }
 return (x,z,r)=>{
  const cell=cells.get(K(Math.floor(x/18),Math.floor(z/18)));if(!cell)return false;
  for(const t of cell){
   let positive=false,negative=false;
   for(let i=0;i<3;i++){
    const A=t[i],B=t[i+1],s=(x-A[0])*(B[1]-A[1])-(z-A[1])*(B[0]-A[0]);
    positive=positive||s>0;negative=negative||s<0;
   }
   if(!positive||!negative||(r>0&&lineGap(x,z,t)<r))return true
  }
  return false
 }
}
const setback9=apronMap9();
planting8.sites=planting8.sites.filter(([x,z])=>!setback9(x,z,1.25));
const chlor8=[
 [0x54774e,0x65824a,0x739254,0x6d8751,0x5b7c56],
 [0xc18c35,0xcba443,0xd59b35,0xd5ab51,0xda9c45],
 [0x819045,0x9a9f53,0x9c9e48,0x8c9750,0xa8a452],
 [0xb95e37,0xca7747,0xb75b38,0xad4934,0xd7793d]
];
function foliage8(seed8,coarse=false){
 // Shoreline-inspired asymmetry around a gently domed shoulder. Indexed
 // common normals keep the lobes soft even where the outline changes quickly.
 const n=coarse?7:12,stops=coarse?[[-.87,.006],[-.534,.77],[.055,1],[.697,.652],[.968,.01]]:
  [[-.94,.012],[-.784,.556],[-.477,.853],[-.093,.986],[.289,.946],[.648,.74],[.9,.417],[1,.009]];
 let v=[],c=[],tr=[];
 for(let i=0;i<stops.length;i++){
  let [y,m]=stops[i];
  for(let j=0;j<n;j++){
   let a=tau*j/n+.088*sin(i*3.07),s=sin(a*3+seed8+i*.387),t=sin(a*5-seed8*.53+2.244*y);
   let r=m*(1+.106*s+.068*t+.058*sin(2*a+2*y+3.88*seed8));
   let h=y+m*(.117*sin(a*3.9+seed8)+.055*sin(i*2.79-j*.81));
   v.push(r*sin(a)+.074*y,h,r*cos(a)-.092*y);
   let light=.597+.486*(y+.139)+.123*s+.077*t;
   c.push(.038+light*(1.031+.179*y),.056+light,.166+light*.779);
   let k=i*n+j,l=i*n+(j+1)%n;if(i)tr.push(k-n,l-n,l,l,k,k-n)
  }
 }
 let g=new T.BufferGeometry;g.setIndex(tr);g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
 let normal=g.attributes.normal;
 for(let i=0;i<normal.count;i++){
  let a=V().fromBufferAttribute(normal,i),p=V().fromBufferAttribute(g.attributes.position,i).normalize();
  a.lerp(p,.38).normalize();normal.setXYZ(i,a.x,a.y,a.z)
 }
 return g
}
geometry.mantle8=foliage8(.649,true);
function bloom8(type){
 // Curved individual blades, seed heads and little clover petals.
 let v=[],c=[],k=type==='floret',reed=type==='reed',branch=type==='spray',stone=type==='rock';
 let tri=(col,...pts)=>{for(let i=0;i<3;i++){v.push(...pts[i]);let b=i===0?.76:1;c.push(...col.map(x=>x*b))}};
 let leaf=(a,x,y,z,H,R,W,tint)=>{
  let l=sin(a),r=cos(a),m=[x,y,z];
  let f=(q,u,d)=>[x+R*q*l+d*r,y+H*u,z+R*q*r-d*l];
  let a1=f(.42,.585,W),b1=f(.42,.665,0),a2=f(.42,.535,-W),tip=f(1,1,.023*W);
  tri(tint,m,a1,b1);tri(tint,m,b1,a2);tri(tint,a1,tip,b1);tri(tint,b1,tip,a2)
 };
 let base=seed;seed=173963+(type.length+Math.floor(type.charCodeAt(0)))*576;
 for(let j=0;j<(branch?13:reed?17:k?18:26);j++){
  let az=j*2.3999+rand()*.61,D=branch?0:random(.024,reed?.34:.456),X=sin(az)*D,Z=cos(az)*D;
  let L=(1-.88*D)*random(.581,1),R=branch?random(.389,.944):reed?random(.154,.48):random(.11,.414),s=random(.591,1.25);
  let u=branch?L*.737:L,y=branch?.0558*sin(az*3.943):-.044;
  leaf(az,X,y,Z,u,R,branch?random(.066,.175):reed?random(.023,.039):k?.062:.056,[s,s*.972,s*.912]);
  if(reed&&j%4===0){
   let a=[X+.067,.947*L,Z],b=[X+.149,1.316*L,Z+.058];
   tri([1,.813,.552],[X,y,Z],a,[X+.091,.947*L,Z]);
   tri([1.854,1.304,.895],a,b,[a[0]+.077,a[1]+.164,a[2]-.083]);
   tri([1.813,1.274,.886],a,b,[a[0]-.034,a[1]+.174,a[2]+.082])
  }
  if(k&&j%2===0){
   let m=[X+sin(az)*.129,L+.13,Z+cos(az)*.129],b=[X,y,Z];
   tri([.23,.472,.051],b,m,[X+.026,y,Z+.014]);
   for(let n=0;n<6;n++){
    let a=n*1.04719,t=d=>[m[0]+.093*sin(a+d),m[1]+.043+.017*cos(n),m[2]+.093*cos(a+d)];
    tri(j%4?[1.937,1.537,.513]:[2.12,1.948,1.742],m,t(-.459),t(.459))
   }
  }
 }
 seed=base;
 let g=new T.BufferGeometry;
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
}
for(let k of ['spray','reed','tuft','floret'])geometry[k]=bloom8(k);
// Individual bent leaves, chamomile cups and five petal heads. Each coloured
// cluster is an instanced mesh with the stems and leaves in the same local frame.
function tuft8(q=0){
 let v=[],c=[],seed0=seed;seed=563525+334*q;
 function tr(a,b,d,col,val=[.628,1,.879]){
  for(let i=0;i<3;i++){v.push(...[a,b,d][i]);c.push(...col.map(x=>x*val[i]))}
 }
 const p8=(a,d,y,w=0)=>[d*sin(a)+w*cos(a),y,d*cos(a)-w*sin(a)];
 let n=q===3?14:q===2?13:17;
 for(let i=0;i<n;i++){
  let a=i*2.39992+.317*rand(),d=sqrt((i+.49)/n);
  let k=(q===2?.986:.914)*random(.73,1.08)*(1.05-.57*d*d);
  let w=random(.114,.283),D=q===3?d*.746:d*1.071;
  let O=p8(a,D*.112,-.035),A=p8(a,D*.538,k*.798,w),B=p8(a,D*.61,k*.936),C=p8(a,D*.561,k*.713,-w),T=p8(a,D,k*random(.69,1.136));
  let u=rand()*.49+.689,leaf=q===3?[u,u,u]:q===2?[u*.27,u*.457,.087]:[.253*u,.437*u,.139*u];
  tr(O,B,A,leaf);tr(A,B,T,leaf,[.843,1.081,1.196]);tr(O,C,B,leaf);tr(C,T,B,leaf,[.732,.97,1.016]);
  if(q===3||i%2===1)continue;
  let x=sin(a)*D*.896,y=k+.29+rand()*.413,z=cos(a)*D*.896,ang=rand()*PI,r=random(.142,.227);
  let P=[x,y,z],stem=p8(a,D*.391,.012);
  tr(stem,[stem[0]+.035,.11,stem[2]-.012],P,[.144,.214,.064]);
  let petal=q===0?(i%4?[1.311,.794,.148]:[1.179,.978,.68]):q===1?(i%4?[1.417,.276,.133]:[1.136,.483,.139]):[.957,.819,.591];
  let count=5;
  for(let j=0;j<count;j++){
   let l=j*tau/count,dot=(a,w,h)=>[x+r*w*sin(a),y+.048*h+.1*r*cos(a)+r*.32*sin(a+ang),z+r*w*cos(a)];
   tr(P,dot(l-.496,1,.436),dot(l+.59,.94,.765),petal,[.77,1.234,1.11])
  }
  tr([x-.071,y+.021,z-.034],[x+.052,y+.033,z-.037],[x,y+.037,z+.071],[1.344,.797,.074])
 }
 seed=seed0;
 let g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
}
for(let k=0;k<4;k++)geometry['rosette'+k]=tuft8(k);


// Small curved spoons on forked stems pick up light along the lower canopy.
// They grow in three directions at each fork, below the ink sprays.
function spray8(){
 let v=[],c=[],held=seed;seed=215928;
 function tr(a,b,p,l,w=1){
  for(let [k,x] of [a,b,p].entries()){v.push(...x);let alpha=(k===0?.767:k===1?.96:1.169)*w;c.push(l*alpha,l*.981*alpha,l*.88*alpha)}
 }
 for(let j=-1;j<=1;j++){
  let a=j*1.155+.186,x=sin(a),z=cos(a);
  let at=(q,o,y)=>[x*q+z*o,y-.355*q+.152*sin(q*3.504),z*q-x*o];
  tr(at(-.12,.015,.02),at(-.12,-.015,.02),at(1.04,0,0),.254);
  for(let i=0;i<7;i++){
   let d=.164+i*.118,s=i%2?1:-1,t=rand()*.094,l=.791+rand()*.674;
   let start=at(d,0,0),a1=at(d-.006,.191*s,.04+t),b=at(d+.084,.159*s,.072+t),a2=at(d+.171,.068*s,.028+t),tip=at(d+.218,.277*s,-.016+t);
   tr(start,a1,b,l);tr(start,b,a2,l,.8);tr(a1,b,tip,l);tr(b,a2,tip,l,1.09)
  }
 }
 seed=held;
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
}
geometry.spray8=spray8();


function small8(type,pal,x,y,z,w,h,d,a=0,pitch=0,lod=0){
 let X=Math.floor(x/(lod?79:52)),Z=Math.floor(z/(lod?79:52)),id=type+'/'+lod+'/'+X+'/'+Z;
 if(!belt8.has(id))belt8.set(id,{type,lod,group:[]});
 stem8.position.set(x,y+grade(x,z),z);stem8.scale.set(w,h,d);stem8.rotation.set(pitch,a,.046*sin(x),'YXZ');stem8.updateMatrix();
 belt8.get(id).group.push([stem8.matrix.clone(),pal])
}
// Twig fans, never camera-facing. The same short tapered strokes are also
// sampled in the shadow pass. There is no opaque crown or trunk billboard.
const leafInk9=(()=>{
 let held=seed;seed=71714;
 let map=tex(canvas(512,512,g=>{
  function line(x,y,X,Y,w,color){
   g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
  }
  function leaf(x,y,angle,b,w,light){
   let k=Math.round(clamp(light,132,255)),ink=(v)=>'rgb('+v+','+v+','+Math.round(v*.954)+')';
   g.save();g.translate(x,y);g.rotate(angle);g.fillStyle=ink(k);
   g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(b*.282,-1.32*w,b,0);g.quadraticCurveTo(b*.49,1.53*w,0,0);g.fill();
   g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(b*.32,-1.38*w,b,0);g.quadraticCurveTo(b*.45,-.17*w,0,0);g.fillStyle=ink(Math.round(k*.867));g.fill();g.restore()
  }
  for(let n=-4;n<=4;n++){
   let f=n/4,a=-PI*.5+f*.777;
   let Y=480-abs(n)*19,X=257-13*sin(n),rad=385-rand()*56-abs(n)*29;
   line(256,508,X,Y,5.5,'#73675e');
   let endX=X+cos(a)*rad,endY=Y+sin(a)*rad;
   line(X,Y,endX,endY,3.24,'#716560');
   for(let t=0;t<13;t++){
    let u=.117+.871*t/12,s=t%2?-1:1,A=a+random(.179,1.409)*s;
    let x=lerp(X,endX,u),y=lerp(Y,endY,u),L=random(53,112)*(1-.233*abs(n)/4);
    let x1=x+L*cos(A),y1=y+L*sin(A);
    line(x,y,x1,y1,1.7,'#97877e');
    let value=clamp(253-.103*y1+random(-17,18),176,253);
    for(let k=0;k<18;k++){
     let r=rand(),t=k%2?-1:1,o=t*(5+random(0,23)*(.47+.53*sin(PI*r))),xx=lerp(x,x1,r)-sin(A)*o,yy=lerp(y,y1,r)+cos(A)*o;
     if(xx<21||yy<21||xx>491||yy>487)continue;
     line(lerp(x,x1,r),lerp(y,y1,r),xx,yy,.93,'#a5988d');
     let size=random(7.9,19.15),b=A+t*random(.27,1.63);
     leaf(xx,yy,b,size,size*random(.287,.472),value+random(-31,33))
    }
   }
  }
 }));
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=1;
 seed=held;return map
})();
function sprayMesh9(){
 let pos=[],uv=[],idx=[],colors=[];
 // Interleaving lobes bend out of the fork in different directions. Neither
 // orientation can face the viewer at all times, including seen from above.
 for(let arm of [-1,1]){
  let start=pos.length/3;
  for(let i=0;i<=3;i++)for(let j=0;j<=2;j++){
   let t=i/3,q=j/2-.5,X=q*(.698+.107*t)+arm*.173*t,Y=t*(arm<0?.955:1.057),Z=.164*t*t-.087*sin(t*PI)+q*q*.293+q*.263*t;
   let a=arm*(.211+.192*t),b=arm*.658+.285*t;
   let xx=X*cos(b)-Z*sin(b),zz=Z*cos(b)+X*sin(b);
   pos.push(xx,Y*cos(a)-zz*sin(a),Y*sin(a)+zz*cos(a));
   uv.push(arm<0?j/2:1-j/2,t);
   let l=.896+.546*t+.097*sin(4*j+9*i+arm);
   colors.push(l*1.059,l,l*.997);
   let o=start+3*i+j;if(i&&j)idx.push(o-4,o-1,o-3,o-3,o-1,o)
  }
 }
 let g=new T.BufferGeometry;
 for(let [k,a,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));
 g.setIndex(idx);g.computeVertexNormals();return g
}
geometry.twigFan9=sprayMesh9();
const branchInk9=lam({map:leafInk9,vertexColors:true,alphaTest:.383,side:T.DoubleSide});
branchInk9.onBeforeCompile=s=>{
 // Thin leaves transmit diffuse skylight under the crown.
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*.248;\n#include <opaque_fragment>')
};

function bough8(x,z,h,pal,far){
 if(setback9(x,z,.83)){nTree++;return}
 let before=seed;seed=(Math.floor(abs(153487*x+317.3647*z))+nTree*601)%2103167817+47;
 let v=rand(),slender=pal===2||v<.12,band=slender?.213:pal===3?.343:.312;
 let R=band*h*random(.846,1.154),H=h*(slender?.31:.226)*random(.87,1.151),cy=h-H*.933;
 let X=x+random(-.022,.023)*h,Z=z+random(-.016,.017)*h,phase=random(0,tau),tone=chlor8[pal],c=pick(tone);
 nTree++;circle(x,z,.25);ao(x,z,max(3.17,R*2.9),max(2.98,R*2.27));
 let r=clamp(h*.018,.096,.208),W=clamp(.132*h,.831,1.324),bx=lerp(x,X,.24),bz=lerp(z,Z,.24),by=clamp((.26+.147*rand())*h,1.982,3.712);
 trunk(x,-.076,z,bx,by+.062,bz,r);
 let lime=V(bx-x,by+.097,bz-z).normalize(),pale=r*1.015;
 stamp('rod',0xe5e0cd,x+.5*lime.x*W,.48*W,z+.5*lime.z*W,pale,W,pale,atan2(lime.x,lime.z),Math.acos(clamp(lime.y,-1,1)));
 trunk(bx,by-.128,bz,X,cy-.062,Z,r*.79);
 // Several rising leaders, with an open, asymmetric, forked outline.
 let n=far?6:7;
 for(let i=0;i<n;i++){
  let a=i*2.39996+phase+random(-.238,.203),f=i/(n-1),d=R*random(.467,.762)*(1-.271*f);
  let U=X+sin(a)*d,V=Z+cos(a)*d,Y=max(by+.67,cy-H*(1.032-1.483*f)+.233*H*sin(1.884*i+phase));
  let t=.048+.467*f,start=V8(lerp(bx,X,t),lerp(by,cy,t)-.033,lerp(bz,Z,t));
  let end=V8(U,Y,V),m=start.clone().lerp(end,random(.472,.678));m.y+=.197*sin(a+phase);m.x+=.162*sin(a+.493);
  trunk(...start.toArray(),...m.toArray(),r*.464);trunk(...m.toArray(),...end.toArray(),r*.291);
  for(let j=-1;j<=1;j++){
   let ang=a+j*random(.689,1.207)+random(-.21,.21),L=H*random(.837,1.457),w=R*random(.801,1.17);
   let root=m.clone().lerp(end,j===0?.961:random(.29,.79));
   let arc=clamp(.927+.483*cos(3.77*i+j*1.82+phase)-.408*f-(slender?.259:0),.193,1.544);
   let S=slender?.768:1.014;
   stamp('twigFan9',pick(tone),root.x,root.y,root.z,w,L*S,L*S,ang,arc,6);
   // A lower near-camera fringe grows out of the same fork, not random world points.
   let hq=L*S*.493,ras=hq*sin(arc);
   small8('spray8',pick(tone),root.x+ras*sin(ang),root.y+hq*cos(arc),root.z+ras*cos(ang),.243*w,.278*L,.271*L,ang,.26+random(-.48,.43));
   if(j===0)small8('spray8',pick(tone),root.x,root.y,root.z,.153*w,.225*L,.164*L,ang-.722,.147)
  }
 }
 for(let j=0;j<5;j++){
  let a=phase+2.39996*j,k=random(.296,.852),S=H*random(1.083,1.418);
  stamp('twigFan9',pick(tone),X,cy-H*.313,Z,R*random(1.027,1.47),S,S,a,k,6)
 }
 stand8.push([x,z,h,pal]);seed=before;
}
const V8=V;
// A bed is a low mound, smaller flanking tufts and the occasional warm flower.
function island8(x,z,r,y,n,palette=0){
 let held=seed;seed=Math.floor(abs(x*51635+z*6587))+955;
 for(let k=0;k<n;k++){
  let a=k*2.3998,d=r*.836*sqrt(k/n),w=r/sqrt(n)*random(1.11,1.573),h=w*random(.361,.619);
  let X=x+d*sin(a),Z=z+d*cos(a),Y=y+h*.472;
  let c=pick(palette===1?[0x6c763e,0x707e41,0x517047]:palette===2?[0x416c43,0x547e48,0x83934e]:[0x537742,0x778f46,0x708743,0x547249]);
  stamp('mantle8',c,X,Y,Z,w,h,w*.941,a,0,2);
  if(k%4===0)small8('rosette3',c,X,Y,Z,w*1.311,h*1.164,w*1.259,a,.17,1);
  if(palette){
   let pigment=palette===1?1:palette===3?0:2;
   small8('rosette'+pigment,0xeeeacb,X,Y-.211*h,Z,w*1.041,h*1.491,w*1.083,a,-.045,1);
   if(k%3!==0)small8('rosette'+(palette===1?0:2),0xf9f4df,X+cos(a)*.349*w,Y-.063*h,Z+sin(a)*.319*w,w*.926,h*1.328,w*.917,a,-.113)
  }else small8('rosette3',c,X,Y+h*.042,Z,w*1.302,h*1.189,w*1.254,a,-.09);
 }
 seed=held
}
function ground8(){
 let orig=seed;
 // Follow the survey masks. Garden beds at the square and boulevard align with the Blender rims.
 for(let i=0;i<12;i++)if(i!==8&&i!==9){
  let a=tau*i/12+PI/12;
  for(let s of [-1,1])island8(sin(a+s*.156)*47,cos(a+s*.156)*47,2.016,.121,18,2);
  island8(sin(a)*33.5,cos(a)*33.5,2.662,.112,30,i%3===1?1:3);
  for(let n=0;n<84;n++){
   let t=a+random(-.198,.198),rr=random(27.5,53.9),x=sin(t)*rr,z=cos(t)*rr;
   if(abs(rr-33.5)<2.3&&abs(t-a)<.038)continue;
   small8('tuft',pick([0x879441,0x778a44,0x9f9d4f]),x,.069,z,.356+rand()*.184,.123,.345,t,.09)
  }
  for(let side of[-1,1]){
   for(let i=0;i<=19;i++){
    let k=i/19,x=lerp(sin(a)*49,sin(a+side*.151)*31,k),z=lerp(cos(a)*49,cos(a+side*.151)*31,k);
    stamp('mantle8',0x828444,x,.196,z,.663,.141,.587,a,.083,2);
    small8('rosette'+(i%4?0:1),0xffefd7,x,.195,z,.63,.238,.556,a,-.07,1)
   }
  }
 }
 for(let s of [-1,1])for(let i=0;i<24;i+=2)island8(-318+i*4.17,8*s-1.54,1.519,.081,12,2);
 for(let x=138;x<223;x+=8)for(let k=-2;k<3;k++)island8(x+1.327*k,-1.86,.671,.103,5,k%3===0?1:2);
 for(let z=-145;z< -80;z+=8){
  let x=-44.5+(z+177.8)*.258;
  for(let side of [-1,1])for(let k=-2;k<3;k++)island8(x+side*5*cos(.254)+sin(.254)*k*1.356,z-side*5*sin(.254)+cos(.254)*k*1.356,.61,.152,5,2)
 }
 for(let i of [-1,0,1]){
  let x0=-137+21*i;
  for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++){
   let x=u*1.1,z=v*1.07;
   if(i>0&&hypot(x,z)>4.61)continue;
   if(i<0&&(z< -2.16||abs(x)>(4.32-z)*.547))continue;
   island8(x0+x,-.5+z,.675,.191,4,(u+v)%4?1:0)
  }
 }
 for(let [x,z,kind,q] of planting8.sites){
  seed=q+527531;
  let a=random(0,tau),r=random(.342,.671);
  if(kind===1){island8(x,z,r,-.014,4,q%4===0?2:0)}
  for(let k=0;k<(kind===1?2:4);k++){
   let ang=a+k*1.744,U=x+.46*r*cos(ang),V=z+.481*r*sin(ang),w=r*random(.7,1.14);
   let c=pick([0x74853d,0x87934c,0x859255,0x627741,0x9a9858]);
   small8('tuft',c,U,-.014,V,w,w*random(.223,.517),w,ang,-.067,kind!==1&&k===0?1:0);
   if(kind===2&&k===1)small8('floret',0xdbc880,U,-.037,V,.391,.28,.38,ang)
  }
 }
 for(let [x,z,y,q]of planting8.slope){
  seed=17271+q;
  let w=.24+rand()*.421,h=rand()*.425+.095,c=pick([0x819445,0x8e9852,0x937e43,0x4c7144,0x657d3f]);
  small8('tuft',c,x,y-.017,z,w*1.09,h*1.19,w*1.18,q%43,.052,2);
  if(q%3===0){
   small8('mantle8',c,x,y-.035,z,w*.774,h*.592,w*.688,q%43,.08,2);
   small8('spray8',c,x,y+.154*h,z,w*.89,h*.419,w*.791,q%43,.014,1)
  }
  if(q%9===1)small8('rosette2',0xf3ead2,x,y-.008,z,w*.761,.281,w*.76,q%43,.09,1)
 }
 for(let [x,z,a,q] of planting8.margin){
  seed=q+217659;
  let water=h1(z,planting8.levels)-grade(x,z),K=q%6;
  let h=.26+rand()*.892,W=.21+rand()*.374,shore=pick([0x79813d,0x8a8549,0xbb9d55,0x567448,0x999354]);
  let rock=pick([0x967e64,0x807466,0x9c8d75,0x6f6559]);
  if(K===0||K===1||K===2)small8('mantle8',rock,x,water+.093,z,W*1.67,.547*W,.95*W,-a,.083,2);
  if(K!==0){
   small8('reed',shore,x,water+.002,z,W,h,W,a,.08,2);
   small8('tuft',shore,x,water+.09,z,W*1.727,.45*h,W,a,-.13,1);
   if(h>.615)small8('reed',shore,x+cos(a)*.311,water-.011,z+sin(a)*.311,W*.917,h*.811,W,a-.46,.18,1)
  }
 }
 seed=orig
}

// Ventilated tree seats on the original paving, not on lawns. The rows of trees
// stay where they were. Capture soil, concentric ties, radial iron ribs, a rolled
// lip and six fasteners in a handful of batches. No changes to height or collision.
function ironLeaf9(){
 const brick=apronMap9(true),parts=new Map();
 const iron=lam({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-.6,polygonOffsetUnits:-1});
 for(const [x,z,h] of stand8){
  if(!brick(x,z,0))continue;
  const key=Math.floor(x/92)*1024+Math.floor(z/92);
  if(!parts.has(key))parts.set(key,{v:[],idx:[],paint:[],seats:[]});
  const {v,idx,paint,seats}=parts.get(key);
  const R=clamp(.478+h*.013,.554,.642),r=clamp(.018*h,.096,.208)+.066;
  seats.push([x,z,R,r]);
  function pt(a,R,H,col){
   let X=x+sin(a)*R,Z=z+cos(a)*R,Y=grade(X,Z)-.019;
   let i=v.length/3,c=color(col);v.push(X,Y+H,Z);paint.push(c.r,c.g,c.b);return i
  }
  function tie(a,b,r0,r1,y0,y1,c){
   let i=pt(a,r0,y0,c),j=pt(a,r1,y1,c),k=pt(b,r1,y1,c),m=pt(b,r0,y0,c);
   idx.push(i,j,k,i,k,m)
  }
  const middle=r+(R-r)*.522,N=36;
  let root=pt(0,0,.0013,0x413729);
  for(let i=0;i<N;i++){
   const a=tau*i/N,b=tau*(i+1)/N,w=b-a;
   idx.push(root,pt(a,R,.0013,0x342e28),pt(b,R,.0013,0x342e28));
   tie(a,b,R-.047,R-.008,.0051,.0051,0x68726e);
   tie(a,b,R-.008,R,.0051,.0018,0x959d93);
   tie(a,b,middle-.009,middle+.009,.0045,.0045,0x59645f);
   tie(a,b,r,r+.026,.0044,.0048,0x78817b);
   // The 36 spokes have open spaces on both sides. Slight raised centre
   // creases catch afternoon light, especially when seen towards the sun.
   tie(a+.21*w,a+.48*w,r+.026,R-.047,.0036,.0042,0x53605d);
   tie(a+.48*w,a+.565*w,r+.026,R-.047,.0036,.0042,0x8b948c);
   if(i%6===0)tie(a+.38*w,a+.62*w,R-.034,R-.018,.0059,.0059,0xbab395)
  }
 }
 for(let {v,idx,paint,seats} of parts.values()){
  let g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('color',new T.Float32BufferAttribute(paint,3));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  let o=mesh(g,iron);o.name='Ironwood9';o.userData.seats=seats;o.receiveShadow=true;
  let bb=g.boundingSphere;close7.push([o,bb.center.x,bb.center.z,bb.radius,2])
 }
}
function crown7(){
 ironLeaf9();ground8();
 let m=lam({vertexColors:true,side:T.DoubleSide});
 for(let {type,lod,group}of belt8.values()){
  let o=new T.InstancedMesh(geometry[type],m,group.length);o.name='Planting.'+type;
  group.forEach(([M,col],i)=>{o.setMatrixAt(i,M);o.setColorAt(i,color(col))});
  o.receiveShadow=true;o.computeBoundingSphere();
  let bb=o.boundingSphere;scene.add(o);
  close7.push([o,bb.center.x,bb.center.z,bb.radius,lod])
 }
 belt8.clear()
}

