// Two further locations. Wall, opening, seat, step and goal geometry all share the
// normal game camera. One instance bank per primitive / material combination.
const chalk=0xf8f6ed,steel=0x687277,rail=0x384854,birch=0xd5ad78,cement=0xa3a5a2;
function pipe(c,a,b,r=.027,m=3){
 let u=V(...a),v=V(...b),d=v.clone().sub(u),h=d.length(),p=u.lerp(v,.5);
 add('C',c,p.x,p.y,p.z,r,h,r,atan2(d.x,d.z),m,0,Math.acos(clamp(d.y/h,-1,1)))
}
function circle(c,x,y,z,r,a=0,b=tau,n=40,th=.053,m=0){
 for(let i=0;i<n;i++){
  let t=a+(i+.5)*(b-a)/n;
  box(c,x+r*cos(t),y,z+r*sin(t),th,.007,2*r*sin((b-a)/(2*n))+.004,-t,m)
 }
}
function slab7(x,z,y,width,depth,kind){
 // Procedural seams and grain; no reference photograph is embedded.
 let canvas7=canvas(1536,2048,(g,w,h)=>{
  if(kind){
   g.fillStyle='#9e744f';g.fillRect(0,0,w,h);
   let n=135,l=1.519/depth*h;
   for(let i=0;i<n;i++){
    let x=i*w/n;
    for(let y=-rnd()*l;y<h;y+=l){
     let r=rnd();g.fillStyle='hsl('+(32+6*rnd())+' '+(47+14*r)+'% '+(61+13*r)+'%)';
     g.fillRect(x+.31,y+.42,w/n-.29,l-.32);
     g.lineWidth=.75;
     for(let j=0;j<14;j++){
      let xx=x+rnd()*w/n,yy=y+rnd()*.87*l;
      g.strokeStyle=rnd()>.51?'#68362726':'#fff3ca32';g.beginPath();g.moveTo(xx,yy);g.quadraticCurveTo(xx+2,yy+l*.27,xx-.3,Math.min(y+l,yy+l*.6));g.stroke()
     }
    }
   }
   for(let sign of [-1,1]){
    let u=(sign*12.15/depth+.5)*h;
    g.fillStyle='#a2603144';g.fillRect(w*(.5-2.44/width),u-(sign>0?3.94:1.83)*h/depth,4.88*w/width,5.77*h/depth)
   }
   for(let j=0;j<6;j++){
    let d=(j+.43)*h/6,grad=g.createLinearGradient(0,d,1143,d+72);
    grad.addColorStop(0,'#fffce680');grad.addColorStop(.62,'#fffdec1b');grad.addColorStop(1,'#ffffff00');
    g.beginPath();g.moveTo(0,d-108);g.lineTo(0,d+99);g.lineTo(1320,d+212);g.lineTo(1320,d+4);g.fillStyle=grad;g.fill()
   }
  }else{
   g.fillStyle='#858782';g.fillRect(0,0,w,h);
   let a=27,b=Math.round(a*depth/width),u=w/a,v=h/b;
   for(let i=0;i<a;i++)for(let j=0;j<b;j++){
    g.fillStyle='hsl(41 9% '+(68+5*rnd())+'%)';g.fillRect(i*u+1.32,j*v+1.32,u-1.45,v-1.45)
   }
   for(let i=0;i<150000;i++){g.fillStyle=rnd()<.51?'#fff7e524':'#6c54382b';g.fillRect(rnd()*w,rnd()*h,1.76,1.42)}
  }
  let grad=g.createLinearGradient(0,0,w,0);for(let [f,c] of [[0,'#44251646'],[.049,'#44251600'],[.945,'#44251600'],[1,'#4425164b']])grad.addColorStop(f,c);g.fillStyle=grad;g.fillRect(0,0,w,h)
 });
 let surface=tex(canvas7);surface.anisotropy=4;
 let o=mesh(new T.PlaneGeometry(width,depth),phong({map:surface,shininess:kind?37:19,specular:kind?0x684121:0x4e5047}),s);
 o.rotation.x=-PI/2;o.position.set(x,y-.001,z);o.receiveShadow=true
}
let ceiling=court?10.143:7.845,glaze=court?-1:1;
windowMat=basic({color:0xfff6eb,side:T.DoubleSide});
let outer=mesh(new T.PlaneGeometry(L*2+2,ceiling+1),windowMat,s);outer.rotation.y=-glaze*PI/2;outer.position.set(glaze*(W+1.234),ceiling*.5,0);
rainArray=new Float32Array(296*6);
for(let i=0;i<rainArray.length;i+=6){let x=glaze*(W+.26+.817*rnd()),y=ceiling*rnd(),z=rnd()*2*L-L;rainArray.set([x,y,z,x+.036,y-.38,z-.069],i)}
rainGeo=new T.BufferGeometry;rainGeo.setAttribute('position',new T.BufferAttribute(rainArray,3));
rain5=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xe3f4ff,transparent:true,opacity:.73}));s.add(rain5);
box(0xd6d6d0,0,ceiling+.062,0,W*2,.125,L*2);
box(chalk,-glaze*(W+.077),ceiling/2,0,.156,ceiling,2*L);
box(0xf0f0e9,glaze*W,ceiling/2,0,.074,ceiling,L*2,0,5);
box(cement,glaze*(W-.027),.49,0,.196,.98,L*2);
for(let i=0;i<=36;i++)box(i%6===0?0xebece6:steel,glaze*(W-.081),ceiling*.5,(i/18-1)*L,i%6?.141:.331,ceiling,i%6?.056:.357);
for(let i=1;i<=6;i++)box(steel,glaze*(W-.06),ceiling*i/7,0,.126,.057,L*2);
for(let sg of [-1,1]){
 box(0xe4e4dc,0,ceiling/2,sg*(L+.109),2*W,ceiling,.215);
 box(0xb9b7ae,0,.519,sg*(L-.049),2*W,1.035,.122);
 for(let i=-3;i<=3;i++)box(0xd6d5ca,3.83*i,ceiling/2,sg*(L-.114),.373,ceiling,.312)
}
function doors7(x){
 box(rail,x,1.493,L-.294,4.75,3.071,.112);
 for(let j=-1.5;j<=1.5;j++){
  box(0x66808a,x+j*1.12,1.452,L-.37,1.061,2.633,.068,0,3);
  box(0xb3c3c1,x+j*1.12,1.065,L-.42,1.077,.193,.027);
  box(0xc1baa6,x+j*1.12-Math.sign(j)*.417,1.235,L-.494,.048,.942,.115,0,3)
 }
 panel("出 口",x,3.184,L-.471,1.369,.346,PI,"#e4fac7","#156453","EXIT")
}
if(second){
 const teal=0x254842,latte=0xc49a6c,chrome=0x979e9f,cream=0xeee5d4,silver=0x788487;
 doors7(0);
 slab7(0,(L+top)/2,0,2*W,L-top,0);slab7(0,(top-L)/2,G,2*W,L+top,0);
 let edge=(left-W)/2;
 box(0xb8aaa0,edge,G/2,top-.127,W+left,G,.198);
 box(0x354f48,edge,1.42,top+.017,W+left,2.84,.14);
 box(0xbba48a,edge,3.346,top+.047,W+left,.804,.16);
 // The upper gallery opens onto the stairs. A short glazed rail, separate mullions and caps.
 box(0x7a8783,edge,G-.055,top+.008,W+left,.182,.191,0,3);
 for(let i=0;i<18;i++)box(steel,-W+i*(W+left)/17,G+.528,top-.066,.041,1.051,.051,0,3);
 box(0x9badaf,edge,G+.501,top-.061,W+left,.889,.037,0,5);
 box(0x876446,edge,G+1.071,top-.061,W+left,.086,.099,0,3);
 let pitch=atan2(G,foot-top),D=hypot(G,foot-top);
 for(let i=0;i<risers;i++){
  let h=(i+1)*G/risers,d=(foot-top)/risers,z=foot-(i+.5)*d;
  box(i%2?0xbabbb3:0xbfc1ba,(left+right)/2,h/2,z,right-left,h,d+.002);
  box(0x666f68,(left+right)/2,h+.004,z+d*.37,right-left,.009,.049)
 }
 for(let x of [left,right]){
  for(let i=0;i<9;i++){let y=i*G/8,z=foot-i*(foot-top)/8;can(steel,x,y+.534,z,.029,1.069,3);can(chrome,x,y+.059,z,.065,.114,3)}
  for(let y of [.213,.899,1.072])box(y>1?0x875e42:chrome,x,y+G/2,(foot+top)/2,.078,.061,D,0,3,0,pitch);
  box(0x9cb3b5,x,.561+G/2,(foot+top)/2,.028,.752,D-.147,0,5,0,pitch)
 }
 // First floor: three different shop fronts, working counter and a sheltered coffee seating bay.
 panel("咖 啡",0,3.364,top+.197,5.516,.726,0,"#fff3d3","#23413a","COFFEE   /   01");
 panel("超  市",-7.733,3.359,top+.196,4.998,.74,0,"#ffeed9","#8c4224","MARKET");
 panel("书  店",5.234,3.367,top+.198,3.823,.746,0,"#ffe9ba","#463d35","BOOKS");
 panel("二楼餐厅  ↗",9.2,G+1.509,-3.951,3.41,.615,0,"#ffefc7","#39534b","DINING   /   02");
 for(let x of [7.92,10.48])can(steel,x,G+2.971,-3.951,.021,2.609);
 for(let [cx,w,book] of [[-7.768,7.479,false],[5.269,3.637,true]]){
  box(book?0xb99979:0x8c9c9b,cx,1.308,-.785,w,2.559,.436);
  stop(cx,-.431,w,2.031);
  for(let i=0;i<=5;i++)box(book?0x906d50:chalk,cx,.27+i*.43,-.415,w,.054,.559);
  for(let j=0;j<5;j++)for(let x=cx-w/2+.095;x<cx+w/2-.102;){
   let size=book?.067+rnd()*.089:.105+rnd()*.121,h=book?.235+.141*rnd():.159+.195*rnd(),y=.298+j*.43;
   let c=[0x5e635c,0x9b543b,0xc3a56d,0xb28064,0x426763,0x676675,0x734a3b,0x445865,0xa64e3c][Math.floor(rnd()*9)];
   box(c,x,y+h/2,-.284,size-.008,h,.223);box(cream,x,y+h*.284,-.168,size*.72,.026,.014);
   x+=size+(book?.012:.017)
  }
  for(let i=0;i<=4;i++){let x=cx-w/2+i*w/4;box(teal,x,1.379,-.076,.066,2.749,.113)}
  box(0x89a1a2,cx,1.39,-.011,w,2.746,.033,0,5)
 }
 for(let i=-2;i<=2;i++){
  let x=1.174*i;
  box(0xae987c,x,1.644,-1.126,1.143,1.691,.101);
  for(let j=0;j<2;j++){
   box(0x674938,x,1.419+j*.518,-.945,1.163,.064,.316);
   for(let r=0;r<6;r++){let X=x+.18*(r-2.5),y=1.524+.519*j;
    can(r%2===0?0xf6e6d0:teal,X,y,-.894,.069,.152,1);can(0x46311d,X,y+.081,-.894,.058,.009)
   }
  }
 }
 box(0x916748,0,.538,1.202,6.146,1.076,1.081);box(0xf1ece0,0,1.079,1.202,6.309,.082,1.19,0,1);shadow(0,0,1.265,8.681,3.077);stop(0,1.09,6.284,1.61);
 for(let i=-33;i<=33;i++)box(0xb18858,i*.091,.58,1.765,.066,.899,.068);
 panel("取餐口",0,.665,1.86,1.614,.483,0,"#f6ebd4","#243e39","PICK UP");
 for(let x of [-2.12,1.823]){
  box(rail,x,1.412,1.145,.873,.603,.619,0,3);box(chrome,x,1.54,1.467,.826,.219,.085,0,3);
  for(let m of [-.249,0,.249]){can(steel,x+m,1.352,1.459,.056,.158,3);can(chalk,x+m,1.189,1.439,.065,.137)}
  for(let i=-2;i<=2;i++)can(0xe5d5c1,x+.133*i,1.786,1.22,.054,.161)
 }
 for(let i=0;i<5;i++){let x=-.762+i*.249;can(chalk,x,1.218,1.58,.081,.213);can(teal,x,1.286,1.58,.083,.047);can(0x4c3832,x,1.334,1.58,.091,.024)}
 box(rail,.811,1.341,1.467,.437,.318,.092,0,1,0,-.229);box(0x598483,.811,1.342,1.528,.393,.271,.011,0,2,0,-.229);
 // Bent stainless-steel sled legs, light laminate tables, independent seat and back shell.
 function dining(x,y,z,kind=0,who=0){
  let w=1.697,d=.853;
  stop(x,z,w+.06,1.913,2);shadow(x,y,z,2.864,2.787);
  box(0xc5a57e,x,y+.729,z,w,.063,d,0,1);box(0xf5ebd9,x,y+.772,z,w+.017,.031,d+.017,0,1);
  box(silver,x,y+.659,z,w-.144,.057,.047);
  for(let u of [-1,1]){
   box(silver,x+u*.702,y+.36,z,.058,.682,.45,0,3);box(chrome,x+u*.702,y+.06,z,.084,.061,.719,0,3);
   for(let bx of [-.393,.393]){
    let X=x+bx,Z=z+u*.638;
    shadow(X,y,Z,.91,.969);
    box(birch,X,y+.449,Z,.44,.047,.409,0,1);box(0xd8b683,X,y+.753,Z+u*.211,.457,.253,.041,0,1,0,u*.152);
    for(let m of [-1,1]){
     let t=X+m*.173;
     pipe(silver,[t,y+.038,Z-u*.164],[t,y+.038,Z+u*.177],.019);
     pipe(silver,[t,y+.038,Z-u*.164],[t,y+.424,Z-u*.149],.019);
     pipe(silver,[t,y+.424,Z-u*.149],[t,y+.424,Z+u*.136],.019);
     pipe(silver,[t,y+.424,Z+u*.136],[t,y+.804,Z+u*.195],.019)
    }
   }
  }
  if(kind===1)study(x-.336,y+.789,z);
  if(kind===2)meal(x-.314,y+.787,z+.051,true);
  if(kind===3)plant(x,y+.788,z,.286);
  if(who)reader(who,x-.394,y,z+.639)
 }
 for(let z of [6.247,10.386,14.127])for(let x of [-9.239,-5.566])dining(x,0,z,3,x< -8&&z<7?5:0);
 for(let z of [6.118,11.862]){plant(-11.077,0,z,1.493);stop(-11.077,z,.788,.851)}
 plant(-3.736,0,1.175,1.314);stop(-3.736,1.175,.808,.808);
 for(let x of [-9.374,-5.969,-2.935,2.326,5.192,9.529])for(let z of [-6.102,-9.857]){
  let studyZone=x< -8.05;
  dining(x,G,z,studyZone?1:(x<0||z< -8?2:3),x===-2.935&&z< -8?1:x===9.529&&z> -8?3:studyZone&&z< -8?6:0)
 }
 // Open study partition: books, hanging vines and planters; lowered tiled dado on square columns.
 let X=-7.742;
 for(let t=0;t<4;t++){
  let z=-5.369-t*2.174;stop(X,z,.438,2.206);
  for(let a of [-1,1])box(0xbd9366,X,G+1.103,z+a*1.072,.396,2.206,.085);
  for(let i=0;i<4;i++)box(0xb18b64,X,G+.216+.638*i,z,.396,.062,2.174);
  for(let i=0;i<4;i++)plant(X,G+(i%2?1.523:2.163),z-.811+i*.544,.61);
  for(let i=0;i<17;i++){
   let h=.218+rnd()*.16;box([0x926044,0x904134,0xafac97,0x336164][i%4],X,G+.249+h/2,z-.881+i*.076,.288,h,.069);
   let v=.194+.538*rnd();
   pipe(leaf,[X+.174,G+2.331,z-.963+i*.121],[X+.223,G+2.331-v,z-.963+i*.121],.006,0);
   for(let m=1;m<=5;m++)orb(i%2?leaf:0x70863c,X+.236,G+2.331-v*m/5,z-.963+i*.121+.052*(m%2?1:-1),.032,.072,.049,.44,0,.6)
  }
 }
 for(let [x,y,z] of [[-4.237,0,4.336],[5.958,0,4.336],[-4.238,G,-7.991],[6.562,G,-7.991]]){
  stop(x,z,.69,.696);box(chalk,x,y+1.961,z,.59,3.922,.59);shadow(x,y,z,1.887,1.887);
  for(let i=0;i<7;i++)box(i===6?0x828984:0xb4b4ab,x,y+.096+i*.19,z,.648,.182,.648);
  box(0xe8e5dc,x,y+3.663,z,.773,.457,.77)
 }
 // Long serving line with glazed shields, trays of food and individual lightboxes.
 stop(0,-14.89,W*2,2.869);
 for(let i=-3;i<=3;i++){
  let x=i*3.161,z=-14.14;
  box(0xced0c9,x,G+1.727,-16.184,3.16,3.424,.112);
  for(let k=0;k<8;k++)box(0x8ca8ac,x,G+.289+k*.374,-16.118,3.137,.024,.021);
  box(0xe8e5d7,x,G+.467,z,3.157,.934,1.229);
  box(silver,x,G+.949,z,3.144,.083,1.294,0,3);
  box(0x798a8b,x,G+2.545,z-.156,3.183,.743,1.751);
  panel(['粥  品','家常菜','风味面','热  菜','盖浇饭','水  饺','轻  食'][i+3],x,G+2.54,z+.739,3.086,.616,0,"#f7f6ef",i%2?"#2e5861":"#445865","0"+(i+4));
  for(let u of [-1,1])box(chrome,x+u*1.526,G+1.687,z+.31,.076,1.512,.075,0,3);
  box(0x96aeb1,x,G+1.721,z+.433,3.046,.846,.044,0,5);
  box(chrome,x,G+1.338,z+.452,3.089,.06,.085,0,3);
  box(chalk,x,G+2.102,z+.259,2.492,.056,.229,0,2);
  for(let j=-2;j<=2;j++){
   let X=x+.539*j;
   box(chrome,X,G+1.027,z+.105,.49,.085,.637,0,3);
   for(let m=0;m<8;m++)orb([0xa3a343,0xaf6841,0x6a8d4b,0xe1ac4c][(m+i+4*j+20)%4],X+.149*cos(m*2.399),G+1.099,z+.105+.206*sin(m*2.399),.082,.067,.086)
  }
 }
 // Ribs and collars on suspended lanterns. Upper and lower sections have different ceilings.
 for(let [y,z0,z1] of [[G,top,L],[ceiling,-L,top]]){
  let d=z1-z0,z=(z1+z0)/2;
  if(y===G)box(0xe2ded5,-3.401,G+.031,9.322,16.983,.136,14.24);
  for(let i=0;i<6;i++){
   let Z=z0+d*(i+.512)/6;
   let lo=y===G,wide=lo&&Z<8.4?16.6:23.4,mid=lo&&Z<8.4?-3.4:0;
   if(lo&&Z<1.641)continue;
   box(0xe7e2d9,mid,y-.122,Z,wide,.206,.376);box(0xfff5cc,mid,y-.238,Z,wide-.418,.035,.121,0,2)
  }
  for(let X of [-9.31,-5.93,-2.97,2.33,5.19,9.53]){
   for(let j=0;j<3;j++){
    let Z=z0+d*(j+.537)/3;
    if(y===G&&X>7&&Z<8.4)continue;
    can(rail,X,y-.416,Z,.017,.81);can(0x70481f,X,y-.848,Z,.086,.151,3);
    orb(0xffce81,X,y-1.056,Z,.293,.217,.293,0,2);
    for(let k=-4;k<=4;k++){let r=.295*sqrt(1-(k/5)**2);can(k%2?0xc88743:0xe4aa58,X,y-1.057+.044*k,Z,r,.011)}
    can(0x65411f,X,y-1.273,Z,.091,.066)
   }
  }
 }
}else{
 // Full length court, wooden flooring, four layers of overhead structure.
 const paint=0xf8f3e6,blue=0x15445e,navy=0x1d364d,lead=0x5e676a,white=0xf2f3ed;
 doors7(-4.74);slab7(0,0,0,2*W,L*2,1);
 for(let sg of [-1,1]){
  box(paint,7.5*sg,.009,0,.052,.009,28);
  box(paint,0,.009,14*sg,15.053,.009,.052);
  box(paint,0,.009,8.2*sg,4.931,.009,.055);
  let a=Math.asin(.9/6.75);
  circle(paint,0,.009,12.425*sg,6.75,sg>0?PI-a:-a,sg>0?tau+a:PI+a,72);
  circle(paint,0,.009,8.2*sg,1.8,sg>0?PI:0,sg>0?tau:PI,33);
  for(let i=0;i<11;i++)circle(paint,0,.009,8.2*sg,1.8,PI*((sg>0?0:1)+(i+.039)/11),PI*((sg>0?0:1)+(i+.543)/11),3);
  circle(paint,0,.009,12.425*sg,1.268,sg>0?PI:0,sg>0?tau:PI,24);
  for(let u of [-1,1]){
   box(paint,2.447*u,.009,sg*11.102,.053,.009,5.79);
   box(paint,6.69*u,.009,sg*13.657,.053,.009,.681);
   for(let i=0;i<4;i++)box(paint,2.552*u,.009,sg*(10.184+.932*i),.14,.009,.055)
  }
  // Isolated, padded basket supports with cantilever and transparent backboards.
  stop(0,sg*15.077,1.996,2.419);shadow(0,0,sg*14.898,3.975,3.418);
  box(navy,0,.519,sg*15.075,1.624,.946,2.01,0,1);box(blue,0,.62,sg*14.13,1.753,1.136,.342);
  box(blue,0,1.164,sg*14.426,.767,2.105,.404,0,1,0,.107*sg);
  box(white,0,2.976,sg*13.979,.36,.21,2.369,0,3);
  for(let u of [-1,1]){
   for(let z of [14.58,15.678]){
    add('C',rail,.719*u,.154,sg*z,.152,.115,.152,0,3,PI/2);
    add('C',cement,.793*u,.154,sg*z,.053,.054,.053,0,3,PI/2)
   }
   pipe(0x9eaaac,[.36*u,.631,sg*15.62],[.291*u,3.071,sg*14.898],.067);
   pipe(0x9eaaac,[.538*u,.88,sg*14.452],[.262*u,2.981,sg*14.64],.071);
   pipe(white,[.091*u,3.02,sg*14.871],[.699*u,3.246,sg*12.884],.048);
   pipe(white,[.312*u,2.954,sg*14.018],[.747*u,3.799,sg*12.899],.048);
   box(rail,.907*u,3.464,sg*12.804,.056,1.119,.073);
   box(white,.286*u,3.283,sg*12.755,.037,.443,.023)
  }
  box(0x73959c,0,3.471,sg*12.798,1.814,1.091,.043,0,5);
  for(let y of [2.922,4.025])box(rail,0,y,sg*12.804,1.867,.062,.092);
  for(let y of [3.061,3.495])box(white,0,y,sg*12.755,.614,.037,.023);
  box(0xd7572a,0,3.045,sg*12.687,.184,.072,.185,0,3);
  for(let i=0;i<24;i++){
   let a=i*tau/24,b=a+tau/24;
   pipe(0xdb4e21,[.226*cos(a),3.049,sg*12.425+.226*sin(a)],[.226*cos(b),3.049,sg*12.425+.226*sin(b)],.017,1);
   if(i%2===0)for(let s of [-1,1])pipe(white,[.225*cos(a),3.042,sg*12.425+.225*sin(a)],[.137*cos(a+s*.79),2.618,sg*12.425+.137*sin(a+s*.79)],.0055,0)
  }
  circle(chalk,0,2.614,sg*12.425,.138,0,tau,17,.009);
  // Back wall insulation slats and light panels.
  for(let i=-12;i<=12;i++)box(i%3?0xd3d1c9:0xdddcd3,i*.928,5.96,sg*(L-.241),.898,4.478,.212);
  for(let i=-2;i<=2;i++){box(rail,i*4.3,6.859,sg*(L-.385),3.715,1.667,.182);
    for(let j=-2;j<=2;j++)box(0xc9d5d6,i*4.3+j*.724,6.859,sg*(L-.495),.698,1.521,.053,0,3)}
 }
 box(paint,0,.009,0,15,.009,.054);circle(paint,0,.009,0,1.804);
 for(let i=-22;i<=22;i++)box(0xdadbd7,i*.521,ceiling-.12,0,.199,.166,L*2);
 for(let i=-3;i<=3;i++){
  let z=L*i/3;
  for(let u of [-1,1]){
   box(0xbcbeb8,u*11.531,4.486,z,.392,8.951,.394);
   box(chalk,u*11.531,1.283,z,.465,2.566,.461);
   if(abs(i)<3)stop(u*11.531,z,.467,.467)
  }
  for(let y of [8.517,9.757])box(lead,0,y,z,23.496,.161,.15,0,3);
  for(let i=0;i<20;i++)pipe(lead,[-11.676+1.169*i,i%2?9.741:8.529,z],[-11.676+1.169*(i+1),i%2?8.529:9.741,z],.053);
  if(abs(i)<3)for(let x of [-9.277,-4.662,0,4.662,9.277]){
   can(rail,x,8.167,z,.018,.811);can(steel,x,7.768,z,.147,.247);
   add('P',steel,x,7.606,z,.341,.218,.341,0,3,PI);
   can(0xfffae6,x,7.465,z,.336,.061,2)
  }
 }
 for(let x of [-9.277,-4.662,0,4.662,9.277])box(lead,x,8.455,0,.119,.103,L*2);
 for(let j=-3;j<3;j++){
  let z=(j+.5)*L/3;
  for(let sg of [-1,1])pipe(0x9ca2a1,[-11.561,8.134,z+2.663*sg],[-11.561,5.811,z-2.663*sg],.034);
  // Individual sport silhouettes modelled on raised wall panels.
  box(j%2?0x527386:0x416358,-11.541,2.306,z,.062,2.68,2.029);
  let u=(x,y)=>[-11.477,1.5+y,z+x],f=j*.89;
  let h=u(.21*cos(f),1.408),sh=u(.178*cos(f),1.167),hip=u(0,.651);
  orb(chalk,...h,.076,.121,.131);pipe(chalk,hip,sh,.082,0);
  for(let k of [-1,1]){
   let e=u(.379*k,.914+.314*sin(f)*k),w=u(.583*k,1.123+.511*sin(f)*k),n=u(k*.21+.073,.337+.133*cos(f)*k),ank=u(.531*k,.121+.171*(cos(f)*k+1));
   pipe(chalk,sh,e,.055,0);pipe(chalk,e,w,.047,0);pipe(chalk,hip,n,.068,0);pipe(chalk,n,ank,.056,0)
  }
  orb(0xefa951,...u(.596,1.763),.074,.12,.12)
 }
 // Upper walkway, crowd rails and parallel lower wall benches do not encroach on the court.
 box(0xc2c2bb,10.483,4.174,0,2.832,.321,L*2);
 for(let y of [4.787,5.447])box(steel,9.094,y,0,.059,.064,L*2,0,3);
 for(let i=0;i<=33;i++)box(steel,9.1,4.875,L*(2*i/33-1),.046,1.126,.047,0,3);
 box(0x869d9e,9.1,4.893,0,.027,.949,L*2,0,5);
 for(let j=-3;j<=3;j++){
  let z=j*4.524;
  box(0x6d7778,11.712,6.487,z,.249,3.717,3.969);
  for(let k=0;k<6;k++)box(0xb6c5c4,11.562,6.49,z+(k-2.5)*.621,.064,3.491,.586,0,3);
  box(navy,11.689,1.041,z,.134,1.968,4.472);
  if(abs(j)<=1)continue;
  let x=10.896;
  stop(x,z,.652,3.693,2);shadow(x,0,z,1.77,4.989);
  for(let i=0;i<4;i++){
   box(i%2?birch:0xc99e6e,x+.128*i-.195,.487,z,.111,.07,3.643,0,1);
   box(birch,x+.239,.671+i*.115,z,.085,.091,3.643)
  }
  for(let k of [-1,1])box(steel,x,.236,z+1.455*k,.411,.46,.107,0,3)
 }
 // Net, top tape, centreline, folding legs, rubber blades and adjustable height pads.
 function bat(t){
  let g=group(s);
  let m=mesh(new T.CylinderGeometry(.087,.087,.014,20),lam({color:t?0x232927:0xbe4436}),g);m.rotation.x=1.57;m.scale.x=.912;
  let h=mesh(new T.CylinderGeometry(.02,.016,.16,10),lam({color:0xc79c66}),g);h.position.y=-.112;
  return g
 }
 const rackets=[];
 function reach7(l,target,amount,turn){
  let wrist=l.hand.position.clone().lerp(target,amount),top=l.shoulder.position.clone();
  let elbow=bend7(top,wrist,.301,.269,V(.341*l.s,-.689,.296));
  fit7(l.shoulder,top,elbow,.301);fit7(l.elbow,elbow,wrist,.269);
  l.hand.position.copy(wrist);l.hand.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(turn,0,-.079*l.s)),amount);fist7(l,amount*.867)
 }
 function rally7(v,n,active){
  let {k,t,r,j}=v,q=active?max(0,-t*cos(n*PI))**4:0;
  let u={x:j.g.position.x,z:j.g.position.z,a:t>0?0:-PI,scale:1,phase:0,run:0,amount:0,length:1.3,time:reduce?0:clock,crouch:.085-.041*q};
  detail7(j,lightMode||j.g.position.distanceToSquared(cam.position)>52);stepPose7(j,u);
  let hand=V(-.285+.046*q,1.011+.111*q,-.29-.161*q);
  reach7(j.arms[0],hand,1,1.53);reach7(j.arms[1],V(.37,1.104,-.272),1,1.341);
  r.position.copy(j.g.position).add(V((hand.x-.035)*t,hand.y+.061,(hand.z-.107)*t));r.rotation.set((-.32+.653*q)*t,0,-.29*t)
 }
 for(let k of [-1,1]){
  let x=9.449,z=k*4;
  stop(x,z,1.591,2.75,2);shadow(x,0,z,2.833,4.246);
  box(0x1b5263,x,.738,z,1.525,.046,2.74,0,1);
  box(chalk,x,.764,z,.015,.007,2.74);box(0x364c4f,x,.829,z,1.813,.143,.016);box(chalk,x,.914,z,1.813,.024,.018);
  for(let t of [-1,1]){
   box(chalk,x+.756*t,.765,z,.018,.006,2.738);box(chalk,x,.765,z+1.354*t,1.52,.006,.026);
   box(rail,x+.875*t,.82,z,.036,.22,.044);box(rail,x+.565*t,.647,z,.081,.129,2.534);
   for(let u of [-1,1]){
    box(steel,x+.568*t,.361,z+u*1.108,.084,.702,.076,0,3);pipe(rail,[x+.568*t,.674,z+u*.248],[x+.568*t,.104,z+u*1.099],.037);
    can(rail,x+.568*t,.053,z+u*1.108,.085,.103)
   }
   let r=bat(t>0);r.position.set(x-.321*t,.791,z+1.13*t);r.rotation.set(-PI/2,0,.223*t);
   let pl=group(s),j=pupilKit(k>0?(t>0?6:2):(t>0?7:4),pl,true,false,true);
   pl.position.set(x,.004,z+1.866*t);pl.rotation.y=t>0?0:PI;stop(x,z+1.866*t,.817,.764);
   rackets.push({k,t,r,j})
  }
 }
 const ball=group(s),pong=mesh(new T.SphereGeometry(.027,14,9),basic({color:0xffdd87}),s),orange=mesh(new T.SphereGeometry(.121,22,16),phong({color:0xb65121,shininess:18,specular:0x8a5030}),ball);
 for(let q of [0,1,2,3]){
  let hoop=mesh(new T.TorusGeometry(.121,.0025,7,42),lam({color:0x2e1b15}),ball);
  hoop.rotation.set(q===2?PI/2:0,q===1?PI/2:0,q===3?1.3:0)
 }
 let blob=mesh(geometry.plane,M[4],s);blob.rotation.x=-PI/2;blob.scale.set(.748,.727,1);
 let t=-1,k=1,tt=false,X=0,Z=0,span=1,oldTilt=0,oldOrbit=0;
 function reset(){
  if(t>=0&&inside5?.court){tilt=oldTilt;orbit=oldOrbit}
  t=-1;ball.visible=blob.visible=pong.visible=false;
 }
 reset();
 extra7={reset,ball,pong,get busy(){return t>=0},get rally(){return tt},
  bind(){
   if(t<0||tt||t>.986)return;
   let h=band7(.111,.457,t),amount=band7(0,.144,t)*(1-band7(.671,.985,t));
   for(let l of hero7.arms)reach7(l,V(l.s*(.173-.059*h),1.264+.547*h,-.366+.037*h),amount,1.683+1.016*h);
   hero7.face.rotation.x+=.173*amount;anchor7(hero7,reduce?0:clock)
  },
  act(label){
   reset();oldTilt=tilt;oldOrbit=orbit;tt=label==='看场对练';X=p.x;Z=p.z;k=Math.sign(Z)||1;let x=tt?9.449:0,z=tt?k*4:k*12.425;
   let dir=atan2(x-X,Z-z);p.a=dir;orbit=oldOrbit=0;headA=dir;span=clamp(hypot(x-X,z-Z)*.092+.416,.79,1.285);
   tilt=tt?.231:-.163;t=0;sound(tt?626:326);this.update(0)
  },
  update(dt){
   for(let v of rackets)rally7(v,t/.604,t>=0&&tt&&k===v.k);
   if(t<0)return;
   if(hypot(p.x-X,p.z-Z)>.691||hop>.041){reset();return}
   t+=dt;
   if(tt){
    if(t>=3.624){reset();tell('来回六板',1.36);return}
    let n=t/.604,m=n%1,u=min(1,m/.737),h=m<.737?1.157-.364*u*u+.283*u*(1-u):.793+.364*(1-((1-m)/.263)**2);
    pong.visible=true;pong.position.set(9.449+.345*cos(n*PI),h,k*4-1.288*cos(n*PI));

   }else{
    let u=cap01((t-.457)/span),end=k*12.425,lift=band7(.111,.457,t);
    let H=1.336+.604*lift+1.108*u+4.905*span*span*u*(1-u);
    let x=lerp(X+.437*sin(p.a),0,u),z=lerp(Z-.437*cos(p.a),end,u);
    ball.scale.setScalar(band7(0,.087,t));
    if(t>=span+.457){
     let v=t-span-.457,w=4.905*span-1.108/span,drop=(sqrt(w*w+19.62*2.924)-w)/9.81;
     if(v<drop){H=3.048-w*v-4.905*v*v;z=end-k*.093*v}
     else{
      let r=v-drop;if(r>=1.615){reset();return}
      H=.124+max(0,r<.773?4.905*r*(.773-r):r<1.257?4.905*(r-.773)*(1.257-r):4.905*(r-1.257)*(1.615-r));
      z=end-k*(.05+r*1.835);x=.426*r
     }
    }
    ball.visible=blob.visible=true;ball.position.set(x,H,z);ball.rotation.x=t*9*k;ball.rotation.z=t*1.5;blob.position.set(x,.034,z)
   }
  }
 }
}
