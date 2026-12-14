// 《林风》 | Fine cordage stays local to each frame. The references and dimensions come
// from the very same placements which generated the welded supports in Jingyue.glb.
const sports9=[],nets9=[],backboards9=[],rings9=[];
function cordage9(build){
 let P=[],I=[];
 function tie(src,r){
  let start=P.length/3,pts=src.map(q=>V(...q));
  for(let i=0;i<pts.length;i++){
   let n=pts[i],D=pts[min(i+1,pts.length-1)].clone().sub(pts[max(i-1,0)]).normalize();
   let X=V().crossVectors(D,abs(D.x)<.9?V(1,0,0):V(0,1,0)).normalize(),Z=V().crossVectors(X,D);
   for(let k=0;k<4;k++){
    let p=n.clone().addScaledVector(X,r*cos(k*PI*.5)).addScaledVector(Z,r*sin(k*PI*.5));
    P.push(p.x,p.y,p.z);
    if(i){
     let j=start+4*i+k,l=start+4*i+(k+1)%4;
     I.push(j-4,j,l-4,l-4,j,l)
    }
   }
  }
 }
 build(tie);
 let g=new T.BufferGeometry();g.setIndex(I);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();return g
}
function net9(w,h,d){
 return cordage9(tie=>{
  // Attach the roof to the crossbar, ease the back mesh toward the bottom rail.
  let W=w-.014,H=h,cols=Math.round(w*2/.143),rows=Math.round(h/.139),depth=Math.round(d/.139);
  const back=(u,t)=>[u,.037+(H-.195)*t,d*(1-.54*t)+.123*sin(t*PI)*sin(PI*.5*(1+u/W))];
  const roof=(u,t)=>[u,H-.158*t-.098*sin(PI*t)-.059*(1-(u/W)**2)*sin(t*PI),t*.46*d];
  const run=(n,p,r=.0073)=>tie(Array.from({length:n+1},(_,i)=>p(i/n)),r);
  for(let j=0;j<=cols;j++){
   let u=2*W*j/cols-W;
   run(6,t=>back(u,t));run(5,t=>roof(u,t))
  }
  for(let j=1;j<rows;j++)run(8,u=>back(2*W*u-W,j/rows));
  for(let j=1;j<depth*.46;j++)run(7,u=>roof(2*W*u-W,j/(depth*.46)));
  for(let x of [-W,W]){
   const pane=(u,t)=>{
    let y=back(x,t)[1],y0=H-.158;
    return [x,y+(H-y0)*(1-u)*t-.098*sin(PI*u)*t,d*u*(1-.54*t)]
   };
   for(let j=1;j<depth;j++)run(4,t=>pane(j/depth,t));
   for(let j=0;j<=rows;j++)run(6,u=>pane(u,j/rows))
  }
 })
}
const braid9=cordage9(tie=>{
 // Paired diamond knots drawn around the hollow rim, not a painted cone.
 let R=[.233,.212,.172,.141,.126,.119,.132],H=[0,-.064,-.112,-.174,-.229,-.293,-.401];
 for(let j=0;j<12;j++)for(let s of [-1,1]){
  tie(H.map((y,i)=>{
   let a=tau*(j+s*i*.5)/12;
   return [R[i]*sin(a),y,R[i]*cos(a)]
  }),.0048)
 }
});
const hoop9=new T.TorusGeometry(.234,.009,8,48);
hoop9.rotateX(PI/2);
const board9=new T.BoxGeometry(1.747,.998,.022);
const string9=lam({color:0xe7ebe4,side:T.DoubleSide}),fire9=lam({color:0xec4923}),glass9=phong({color:0xb8e3dd,transparent:true,opacity:.337,depthWrite:false,specular:0xafd7e7,shininess:33});
const bigNet9=net9(3.719,2.499,2.16),smallNet9=net9(2.557,2.057,1.71);
function fixture9(G,M,x,z,y,a,name,fine=false){
 let o=mesh(G,M);o.position.set(x,grade(x,z)+y,z);o.rotation.y=a;o.name=name;
 if(fine){fence5.push([o,x,z,3,1]);nets9.push(o)}
 else {o.castShadow=M!==glass9;o.receiveShadow=true;fence5.push([o,x,z,3,0])}
 return o
}
function barrier9(x,z,a,u,v,w,d){
 sports9.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>matPoint(x,z,a,u+s*w*.5,v+t*d*.5)))
}
for(let [x,z,a,h,w,k,d] of ways.goals){
 fixture9(w>3?bigNet9:smallNet9,string9,x,z,h,a,'Woven goal',true);
 for(let side of [-1,1])barrier9(x,z,a,w*side,d*.5-.011,.159,d+.108);
 // Drape never extends past this lower crossbar.
 barrier9(x,z,a,0,.73*d,w*2+.12,.54*d+.08)
}
for(let [x,z,a,h] of ways.baskets){
 let [X,Z]=matPoint(x,z,a,0,.429);
 for(let s of [-1,1])for(let [u,y] of [[.586,3.182],[.612,3.792]]){
  let [U,V]=matPoint(x,z,a,s*u,.455);stamp('box',0x335956,U,h+y,V,.12,.101,.061,a)
 }
 backboards9.push(fixture9(board9,glass9,X,Z,h+3.425,a,'Tempered glass'));
 rings9.push(fixture9(hoop9,fire9,x,z,h+3.041,a,'Open rim'));
 fixture9(braid9,string9,x,z,h+3.036,a,'Basket cord',true);
 barrier9(x,z,a,0,2.066,.715,.644)
}
function courtY9(x,z){
 for(let [u,v,w,d,a,kind]of site.courts){
  let dx=x-u,dz=z-v;
  if(abs(dx)>79||abs(dz)>79)continue;
  let X=dx*cos(a)-dz*sin(a),Z=dx*sin(a)+dz*cos(a);
  if(abs(X)>w*.5||abs(Z)>d*.5)continue;
  if(kind==='ball')return .047;
  let W=w/Math.round(w/16),D=d/Math.round(d/32);
  let ax=(X+w*.5)%W,az=(Z+d*.5)%D;
  return min(ax,W-ax)>.46&&min(az,D-az)>.681?.072:.047
 }
 return -.019
}
function field9(x,z){
 if(x> -44||z< -62)return;
 for(let [i,U] of [ways.goals,ways.baskets].entries()){
  let best=null,lim=i?104:178;
  for(let [u,v,a,h]of U){
   let D=(x-u)**2+(z-v)**2;
   if(D>=lim)continue;
   lim=D;best={x:u,z:v,a,h:bump9(h,i),i}
  }
  if(best)return best
 }
 function bump9(h,i){return h+(i?2.92:1.221)}
}
