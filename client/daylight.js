// A world-space closure map for the walls meeting the ground; drawn once from footprints.
// No satellite pixels or building photos. A different texture scale controls material pores.
const closure7=(()=>{
 let W=touch?1536:2304,H=touch?1024:1536;
 let map=tex(canvas(W,H,(g,w,h)=>{
  g.fillStyle='#fff';g.fillRect(0,0,w,h);
  g.scale(w/1536,h/1024);g.translate(1024,320);
  g.lineJoin='round';g.lineCap='round';
  const line=(q,widths,closed=true)=>{
   g.beginPath();g.moveTo(...q[0]);for(let p of q.slice(1))g.lineTo(...p);
   if(closed)g.closePath();
   for(let [lineWidth,alpha]of widths){
    g.lineWidth=lineWidth;g.strokeStyle='rgba(12,12,12,'+alpha+')';g.stroke()
   }
  };
  let fall=[[12,.069],[8,.099],[5,.118],[3,.164],[1.82,.208],[.81,.179]];
  for(let o of site.buildings)if(o.id!==81)line(o.p,fall);
  for(let q of ways.halls)for(let [x,z,w,d]of q.boxes)line([[-1,-1],[1,-1],[1,1],[-1,1]].map(([k,l])=>[x+k*w*.5,z+l*d*.5]),fall);
  for(let q of ways.runs)line(q.q,[[3,.078],[1.7,.176]],false);
  for(let [x,z,h]of site.trees){
   let R=h*.4;
   if(R<.2)continue;
   let a=g.createRadialGradient(x,z,0,x,z,R);
   a.addColorStop(0,'#161c22aa');a.addColorStop(.23,'#16212242');a.addColorStop(.99,'#13202200');g.fillStyle=a;g.fillRect(x-R,z-R,R*2,R*2)
  }
 }));map.colorSpace=T.NoColorSpace;map.anisotropy=1;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
 return map
})();
const earth7=(()=>{
 let save=seed;seed=722157;
 let o=tex(canvas(384,384,(g,w,h)=>{
  let a=g.createImageData(w,h),k=a.data;
  for(let i=0;i<w*h;i++){
   k[i*4]=Math.floor(256*rand());k[i*4+1]=Math.floor(256*rand());k[i*4+2]=Math.floor(256*rand());k[i*4+3]=255
  }g.putImageData(a,0,0)
 }));
 o.colorSpace=T.NoColorSpace;o.anisotropy=1;seed=save;return o
})();
// A small seamless brush of bent blades. No photographic ground or tree maps.
const blade9=(()=>{
 let save=seed;seed=343841;
 let map=tex(canvas(384,384,(g,w,h)=>{
  g.fillStyle='#767676';g.fillRect(0,0,w,h);
  for(let i=0;i<7800;i++){
   let x=rand()*w,y=rand()*h,a=rand()*tau,b=rand()*8+1.653;
   let v=clamp(Math.round(141+random(-83,85)),47,219);g.fillStyle='rgb('+v+','+v+','+v+')';
   for(let dx of (x<11?[0,w]:x>w-11?[0,-w]:[0]))for(let dy of (y<11?[0,h]:y>h-11?[0,-h]:[0])){
    let u=x+dx,t=y+dy;
    g.beginPath();g.moveTo(u,t);
    g.quadraticCurveTo(u+.53*b*cos(a)+.65*sin(a),t+.53*b*sin(a)-.65*cos(a),u+b*cos(a),t+b*sin(a));
    g.quadraticCurveTo(u+.52*b*cos(a)-1.06*sin(a),t+.52*b*sin(a)+1.06*cos(a),u,t);g.fill()
   }
  }
 }));map.colorSpace=T.NoColorSpace;map.anisotropy=2;seed=save;return map
})();
function patina7(m,code,id){
 if(!m)return;
 let prior=m.onBeforeCompile;
 m.customProgramCacheKey=()=>id;
 m.onBeforeCompile=shader=>{
  if(prior)prior.call(m,shader);
  Object.assign(shader.uniforms,{closure7:{value:closure7},earth7:{value:earth7},blade9:{value:blade9}});
  shader.vertexShader='varying vec3 pos7; varying vec3 norm7;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   vec4 local7=vec4(transformed,1.);
   norm7=mat3(modelMatrix)*objectNormal;
   #ifdef USE_INSTANCING
     local7=instanceMatrix*local7;
     norm7=normalize(mat3(instanceMatrix)*objectNormal);
   #endif
   pos7=(modelMatrix*local7).xyz;
   #include <project_vertex>`);
  shader.fragmentShader='varying vec3 pos7; varying vec3 norm7; uniform sampler2D closure7;uniform sampler2D earth7;uniform sampler2D blade9;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 plane7=abs(norm7.y)>.73?pos7.xz:vec2(abs(norm7.x)>.71?pos7.z:pos7.x,pos7.y);
    vec3 broad7=texture2D(earth7,plane7*.00061).rgb-.5;
    vec3 grain7=texture2D(earth7,plane7*.339).rgb-.5;
    float range7=length(cameraPosition-pos7);
    ${code}
  `)
 }
}
let ground7=`
 float ambient7=texture2D(closure7,vec2((pos7.x+1024.)/1536.,1.-(pos7.z+320.)/1024.)).r;
 diffuseColor.rgb*=ambient7*(.989+broad7.x*.172+grain7.r*.15+broad7.y*.042);
 diffuseColor.rgb+=broad7.b*vec3(.004,.002,.001);
`;
for(let n of ['Pavers','Granite','Stair','Stone','SlateTile','PavingRust','Apron','Marble','Road','Grass','Track','Turf','Tarmac','Court']){
 let m=mats[n];if(!m)continue;
 let code=ground7;
 if(n==='Grass'||n==='Turf'){
  code+=`float tip=texture2D(blade9,plane7*.369+vec2(broad7.g*.053,broad7.g*.041)).r;
   float iris=(1.-smoothstep(3.5,22.,range7));
   diffuseColor.rgb*=1.+(tip-.502)*iris*.764;
   vec2 v=texture2D(earth7,plane7*.0062).rg-.5;
   diffuseColor.rgb*=vec3(.843,.792,.827)+.23*broad7.y+.174*v.x+.36*grain7.g;
   diffuseColor.rgb+=vec3(.013,.004,-.004)*v.y;
  `;
  if(n==='Grass')code+=`
     vec2 wash=texture2D(earth7,plane7*.00114+vec2(.043,.037)).gr;
     float swale=smoothstep(.318,.719,wash.x*.641+v.y*.348+broad7.z*.191+.162);
     diffuseColor.rgb*=mix(vec3(.718,.997,1.34),vec3(1.165,1.066,.823),swale);
     float grassInk=smoothstep(.482,.708,grain7.r+.36*wash.y);
     diffuseColor.rgb+=vec3(.021,.016,.001)*grassInk*(1.-smoothstep(5.,31.,range7));
   `;
  if(n==='Turf')code+=`vec2 at9=pos7.xz;float q=at9.x< -725.?dot(at9-vec2(-787.,16.),vec2(-.18198,.9833)):
     at9.y>300.&&at9.x< -173.?dot(at9-vec2(-254.4,449.),vec2(-.01499,.99988)):
     at9.y>300.?at9.x:dot(at9-vec2(-692.,151.),vec2(.84297,.53797));
    float mower=smoothstep(-.15,.15,sin(.54413*q));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.071,.191,.076),.214)*(.917+.138*mower+.13*v.y);`
 }else if(n==='Road'||n==='Track'){
  code+=`diffuseColor.rgb*=1.+.23*grain7.g+.164*broad7.g+.074*texture2D(earth7,plane7*.0057).r;`;
  if(n==='Track')code+=`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.224,.108,.078),.25);`;
 }else code+=`
   vec2 join7=fract(plane7*vec2(1.17,1.46));
   vec2 seam7=min(join7,1.-join7)/max(fwidth(join7),vec2(.001));
   diffuseColor.rgb*=1.-(.16-.12*smoothstep(0.,14.,range7))*(1.-smoothstep(.01,.73,min(seam7.x,seam7.y)));
 `;
 patina7(m,code,'ground7-'+n)
}
for(let n of ['Brick','BrickDark','Coping','Limestone','Wall','Basalt','LimestoneShade','Concrete','Graphite','Fascia','Azure','Trim']){
 let m=mats[n];if(!m)continue;
 let brick=n.startsWith('Brick');
 patina7(m,`
   float weather=(1.-smoothstep(0.,3.3,max(0.,pos7.y-2.1)))*.113;
   float streak=texture2D(earth7,plane7*vec2(.004,.00017)).g-.5;
   vec3 original=diffuseColor.rgb;
   float luma=dot(vec3(.213,.717,.07),original);
   diffuseColor.rgb=mix(original,vec3(luma),${brick?'.16':'.066'})*(1.-weather+.118*broad7.y+.149*grain7.g+.104*streak);
   diffuseColor.rgb*=vec3(.986,.996,1.01);
 `,'wall7-'+n)
}
// A distant skyline stays out of the overview. Actual campus geometry remains intact.
for(let o of backgroundParts)if(o.isInstancedMesh)patina7(o.material,`
 vec2 room=fract(plane7/vec2(3.41,3.1));
 float glass=smoothstep(.19,.225,room.x)*(1.-smoothstep(.793,.826,room.x))*smoothstep(.206,.253,room.y)*(1.-smoothstep(.814,.823,room.y));
 float floorLine=1.-smoothstep(.035,.103,room.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.093,.137,.15)*(.929+.613*broad7.g),glass*.842);
 diffuseColor.rgb*=.964-.117*floorLine+.097*broad7.b;
`,'perimeter7');
for(let n of ['Glass','GlassBlue','PorticoGlass','Casement','Casement2']){
 let m=mats[n];if(!m)continue;
 if(n.startsWith('Casement')){m.envMap=env;m.combine=T.MixOperation;m.reflectivity=.096;m.shininess=46}
 patina7(m,`
  vec2 cell=floor(plane7/vec2(2.638,3.692));
  vec3 shift7=texture2D(earth7,(cell+.5)/384.).rgb-.5;
  float luma=dot(diffuseColor.rgb,vec3(.212,.714,.074));
  float interior=1.-smoothstep(.28,.54,luma);
  diffuseColor.rgb*=1.+interior*(shift7.y*.684+.087*broad7.r+.04*grain7.b-.127);
  diffuseColor.rgb+=shift7.x*interior*vec3(.023,.014,.008);
 `,'window7-'+n);
}
for(let [o,v]of district)if(v===0&&o.geometry===geometry.rod||v===0&&o.geometry===geometry.cone){
 if(!o.geometry.userData.wood){o.geometry.userData.wood=lam({});
  patina7(o.geometry.userData.wood,`
   vec2 p=vec2(pos7.x+pos7.z,pos7.y);
   vec3 v=texture2D(earth7,p*vec2(.088,.0098)).rgb-.5;
   diffuseColor.rgb*=.934+v.r*.438+.191*grain7.b+.17*broad7.b;
  `,'bark7')
 }
 o.material=o.geometry.userData.wood
}


