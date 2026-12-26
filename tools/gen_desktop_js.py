"""Generate client/desktop_world.js with exact WebGL2-adapted shaders from desktop campus.frag/sky.frag."""
from pathlib import Path

SRC = Path(r"C:\Users\wushuang\.gemini\antigravity\brain\ba26fd39-077a-4891-81c9-670d7dce47f0\scratch\desktop_src\source\shaders")
OUT = Path(r"C:\Users\wushuang\.gemini\antigravity\scratch\nenu-world\client\desktop_world.js")

frag = (SRC / "campus.frag").read_text(encoding="utf-8")
# Adapt GLSL 330 core -> WebGL2 GLSL 300 es (Three.js RawShaderMaterial with glslVersion: T.GLSL3 prepends #version 300 es)
frag = frag.replace("#version 330 core", "precision highp float;\nprecision highp int;\nuniform float uDayMix;\nuniform float uRainWet;\nuniform int uClay;")
frag = frag.replace("uniform vec3 cameraPosition;", "uniform vec3 uCamDesk;")
frag = frag.replace("cameraPosition", "uCamDesk")

# Add Filmic tone mapping + sRGB transfer + day/dusk/night & clay mode right before final output
tail_old = "result=vec4(c*(1.12+.13*smoothstep(.0,.2,c.g)),opacity);"
assert tail_old in frag, "Expected tail line not found in campus.frag"

tail_new = """
 if(uClay!=0){
  float shade=dot(N,normalize(vec3(.34,-.52,.78)))*.35+.68;
  vec3 clayCol=(kind==26||kind==27||kind==10||kind==35||kind==29||kind==44)?vec3(.58,.63,.62):vec3(.92,.90,.85);
  result=vec4(clayCol*shade,1.);
  return;
 }
 vec3 col=c*(1.12+.13*smoothstep(.0,.2,c.g));
 // uDayMix: 0.0 = dusk/twilight (authentic desktop Cycles look), 1.0 = bright sunny day, -1.0 = deep night
 if(uDayMix>0.01){
  float sunD=dot(N,normalize(vec3(.38,-.55,.74)))*.5+.5;
  vec3 dayTint=tint*(vec3(.42,.47,.54)+vec3(.88,.82,.72)*sunD);
  if(kind==35||kind==29)dayTint=mix(vec3(.18,.38,.52),col*1.5,.55);
  col=mix(col,mix(col*1.45+dayTint*.52,dayTint*.95+col*.45,.55),uDayMix);
 }else if(uDayMix<-0.01){
  col*=mix(1.,.62,-uDayMix);
 }
 // Filmic highlight roll-off + sRGB transfer from finish.frag
 vec3 s=max(vec3(0.),col);
 vec3 dd=max(s-.43,0.);
 vec3 mapped=min(s,vec3(.43))+.57*dd/(dd+.57);
 vec3 srgb=mix(12.92*mapped,1.055*pow(clamp(mapped,0.,1.),vec3(1./2.4))-.055,step(vec3(.0031308),mapped));
 result=vec4(srgb,opacity);
"""
frag = frag.replace(tail_old, tail_new)

# Escape backticks/dollars for JS template literal
frag_js = frag.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")

sky_frag = (SRC / "sky.frag").read_text(encoding="utf-8")
sky_frag = sky_frag.replace("#version 330 core", "precision highp float;\nuniform float uDayMix;")
sky_old = "result=vec4(sky(normalize(front+p.x*rightAxis+p.y*upAxis)),1.);"
# For Three.js sky sphere, use varying vec3 vDir in Desktop coords
sky_frag = sky_frag.replace("in vec2 uv0;\nuniform vec3 front, rightAxis, upAxis;\nuniform vec2 focal;\nvoid main(){\n vec2 p=(uv0*2.-1.)*focal;\n result=vec4(sky(normalize(front+p.x*rightAxis+p.y*upAxis)),1.);\n}",
"""in vec3 vDir;
void main(){
 vec3 d=normalize(vDir);
 vec3 sc=sky(d);
 if(uDayMix>0.01){
  float h=clamp(d.z,0.,1.);
  vec3 daySky=mix(vec3(.78,.88,.96),vec3(.24,.52,.86),pow(h,.55));
  float sun=pow(max(0.,dot(d,normalize(vec3(.38,-.55,.74)))),28.);
  daySky+=vec3(1.,.92,.76)*sun*.65;
  sc=mix(sc,daySky,uDayMix);
 }else if(uDayMix<-0.01){
  sc*=mix(1.,.38,-uDayMix);
 }
 vec3 s=max(vec3(0.),sc);
 vec3 dd=max(s-.43,0.);
 vec3 mapped=min(s,vec3(.43))+.57*dd/(dd+.57);
 vec3 srgb=mix(12.92*mapped,1.055*pow(clamp(mapped,0.,1.),vec3(1./2.4))-.055,step(vec3(.0031308),mapped));
 result=vec4(srgb,1.);
}""")
sky_js = sky_frag.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")

js_code = f"""// Desktop High-Detail Campus Engine (ported from C++/OpenGL3.3 -> WebGL2/Three.js)
// Coordinate mapping: Desktop Z-up (dx, dy, dz) <-> Web Y-up (wx = -dy - 336, wy = dz, wz = -dx)
const HD_VERT=`precision highp float;
precision highp int;
in vec3 position;
in vec2 uv;
in vec2 sprig;
in vec4 tree;
in float yaw;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uMin, uSpan;
uniform int instanced;
uniform int hasUV;
uniform int kind;
out vec3 riverNormal;
out vec2 paneUV;
out vec2 bud;
out vec3 local;
out vec3 P;
out vec2 lightUV;
out float leafHeight;
void main(){{
 riverNormal=vec3(0.,0.,1.);
 vec2 panes[6]=vec2[6](vec2(0.,0.),vec2(1.,0.),vec2(1.,1.),vec2(0.,0.),vec2(1.,1.),vec2(0.,1.));
 paneUV=panes[gl_VertexID%6];
 P=uMin+position*uSpan;
 bud=sprig;
 local=P;
 lightUV=hasUV!=0?uv:vec2(0.);
 leafHeight=P.z;
 if(instanced!=0){{
  float c=cos(yaw),s=sin(yaw);
  P.xy=mat2(c,s,-s,c)*P.xy;
  P=P*tree.w+tree.xyz;
 }}
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}}`;

const HD_FRAG=`{frag_js}`;

const HD_SKY_VERT=`precision highp float;
in vec3 position;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
out vec3 vDir;
void main(){{
 vDir=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}}`;

const HD_SKY_FRAG=`{sky_js}`;

// Exact port of foot.hpp Ground spatial grid in Desktop (dx, dy, dz) coords
const hdGround={{
 nx:248, ny:360, radius:0.32,
 gridF:null, gridW:null,
 // Typed-array packed storage for low memory & GC overhead
 fA:null, fU:null, fV:null, fInv:null, fFlags:null, fCount:0,
 wA:null, wD:null, wInv:null, wLo:null, wHi:null, wReach:null, wCount:0,
 _fCap:140000, _wCap:420000,
 init(){{
  const cells=this.nx*this.ny;
  this.gridF=new Array(cells);
  this.gridW=new Array(cells);
  this.fA=new Float32Array(this._fCap*3);
  this.fU=new Float32Array(this._fCap*3);
  this.fV=new Float32Array(this._fCap*3);
  this.fInv=new Float32Array(this._fCap);
  this.fFlags=new Uint8Array(this._fCap);
  this.wA=new Float32Array(this._wCap*2);
  this.wD=new Float32Array(this._wCap*2);
  this.wInv=new Float32Array(this._wCap);
  this.wLo=new Float32Array(this._wCap);
  this.wHi=new Float32Array(this._wCap);
  this.wReach=new Float32Array(this._wCap);
  this.fCount=0; this.wCount=0;
 }},
 col(x){{return Math.floor((x+656)*.25)}},
 row(y){{return Math.floor((y+808)*.25)}},
 _idx(x0,y0,x1,y1,isFloor,id){{
  const c0=Math.max(0,this.col(x0)),c1=Math.min(this.nx-1,this.col(x1));
  const r0=Math.max(0,this.row(y0)),r1=Math.min(this.ny-1,this.row(y1));
  const g=isFloor?this.gridF:this.gridW;
  for(let y=r0;y<=r1;y++){{
   const base=y*this.nx;
   for(let x=c0;x<=c1;x++){{
    let arr=g[base+x];
    if(!arr)g[base+x]=arr=[];
    arr.push(id);
   }}
  }}
 }},
 addWall(ax,ay,bx,by,lo,hi,extra=0){{
  const id=this.wCount;
  if(id>=this._wCap)return;
  const r=this.radius+extra,dx=bx-ax,dy=by-ay,inv=1/Math.max(1e-6,dx*dx+dy*dy);
  this.wA[id*2]=ax; this.wA[id*2+1]=ay;
  this.wD[id*2]=dx; this.wD[id*2+1]=dy;
  this.wInv[id]=inv; this.wLo[id]=lo; this.wHi[id]=hi; this.wReach[id]=r*r;
  this.wCount=id+1;
  this._idx(Math.min(ax,bx)-r,Math.min(ay,by)-r,Math.max(ax,bx)+r,Math.max(ay,by)+r,false,id);
 }},
 collectBatch(qpos,cnt,mn,sp,reg,kind){{
  if(reg>=20||kind===32||kind===34||kind===40||kind===49||kind===3||kind===23)return;
  const water=kind===35||kind===29;
  const terrain=kind===26||kind===27||kind===10||kind===37||kind===44;
  const mx=mn[0],my=mn[1],mz=mn[2],sx=sp[0]/65535,sy=sp[1]/65535,sz=sp[2]/65535;
  const flags=(water?1:0)|(terrain?2:0);
  for(let j=0;j+2<cnt;j+=3){{
   const i0=j*3,i1=(j+1)*3,i2=(j+2)*3;
   const ax=mx+qpos[i0]*sx,ay=my+qpos[i0+1]*sy,az=mz+qpos[i0+2]*sz;
   const bx=mx+qpos[i1]*sx,by=my+qpos[i1+1]*sy,bz=mz+qpos[i1+2]*sz;
   const cx=mx+qpos[i2]*sx,cy=my+qpos[i2+1]*sy,cz=mz+qpos[i2+2]*sz;
   const lo=Math.min(az,bz,cz),hi=Math.max(az,bz,cz);
   if(lo>7||hi<-7)continue;
   const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   const nxy2=nx*nx+ny*ny;
   if(Math.abs(nz)>1e-5&&nz*nz>=1.8*nxy2){{
    if(!terrain&&!water&&(nz<0||nz<0.015))continue;
    const id=this.fCount;
    if(id>=this._fCap)continue;
    const o=id*3;
    this.fA[o]=ax;this.fA[o+1]=ay;this.fA[o+2]=az;
    this.fU[o]=ux;this.fU[o+1]=uy;this.fU[o+2]=uz;
    this.fV[o]=vx;this.fV[o+1]=vy;this.fV[o+2]=vz;
    this.fInv[id]=1/nz;this.fFlags[id]=flags;
    this.fCount=id+1;
    this._idx(Math.min(ax,bx,cx),Math.min(ay,by,cy),Math.max(ax,bx,cx),Math.max(ay,by,cy),true,id);
   }}else if(!water&&hi-lo>0.14&&nxy2>1e-6){{
    const su=ux*ux+uy*uy,sv=vx*vx+vy*vy,cbx=cx-bx,cby=cy-by,sc=cbx*cbx+cby*cby;
    if(su>=sv&&su>=sc)this.addWall(ax,ay,bx,by,lo,hi);
    else if(sv>=sc)this.addWall(ax,ay,cx,cy,lo,hi);
    else this.addWall(bx,by,cx,cy,lo,hi);
   }}
  }}
 }},
 // Stand check in Desktop coords (dx, dy, refZ) -> returns floor Z or null
 standDesk(px,py,refZ=0,spawn=false,extraR=0,isCam=false){{
  const cx=this.col(px),cy=this.row(py);
  if(cx<0||cx>=this.nx||cy<0||cy>=this.ny)return null;
  const idx=cy*this.nx+cx;
  const fls=this.gridF[idx];
  let floor=-99,water=-99,ceiling=99;
  if(fls){{
   for(let k=0;k<fls.length;k++){{
    const id=fls[k],o=id*3;
    const ax=this.fA[o],ay=this.fA[o+1],az=this.fA[o+2];
    const ux=this.fU[o],uy=this.fU[o+1],uz=this.fU[o+2];
    const vx=this.fV[o],vy=this.fV[o+1],vz=this.fV[o+2];
    const inv=this.fInv[id],qx=px-ax,qy=py-ay;
    const s=(qx*vy-qy*vx)*inv,t=(qy*ux-qx*uy)*inv;
    if(s<-1e-5||t<-1e-5||s+t>1.00001)continue;
    const z=az+s*uz+t*vz,fl=this.fFlags[id];
    if(fl&1)water=Math.max(water,z);
    else if(spawn?(fl&2):z<=refZ+0.55)floor=Math.max(floor,z);
    else if(!spawn)ceiling=Math.min(ceiling,z);
   }}
  }}
  if(!isCam){{
   if(floor<-8||floor<=water+0.03)return null;
   if(!spawn&&(floor<refZ-0.95||ceiling<floor+1.65))return null;
  }}else if(floor<-8){{
   floor=refZ;
  }}
  const wls=this.gridW[idx];
  if(wls){{
   for(let k=0;k<wls.length;k++){{
    const id=wls[k];
    const lo=this.wLo[id],hi=this.wHi[id];
    if(isCam?(hi<=refZ+0.35||lo>=refZ+1.6):(hi<=floor+0.35||lo>=floor+1.75))continue;
    const ax=this.wA[id*2],ay=this.wA[id*2+1],dx=this.wD[id*2],dy=this.wD[id*2+1];
    const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)*this.wInv[id]));
    const ex=px-(ax+dx*t),ey=py-(ay+dy*t);
    let reach=this.wReach[id];
    if(extraR>0){{const rr=Math.sqrt(reach)+extraR;reach=rr*rr}}
    if(ex*ex+ey*ey<reach)return null;
   }}
  }}
  return floor;
 }},
 // Web-coordinate helpers: wx = -dy - 336, wz = -dx -> dx = -wz, dy = -(wx + 336)
 heightAt(wx,wz,refY=0){{
  const dx=-wz,dy=-(wx+336);
  const cx=this.col(dx),cy=this.row(dy);
  if(cx<0||cx>=this.nx||cy<0||cy>=this.ny)return refY;
  const fls=this.gridF[cy*this.nx+cx];
  if(!fls)return refY;
  let best=-99,any=-99;
  for(let k=0;k<fls.length;k++){{
   const id=fls[k];
   if(this.fFlags[id]&1)continue;
   const o=id*3;
   const ax=this.fA[o],ay=this.fA[o+1],az=this.fA[o+2];
   const ux=this.fU[o],uy=this.fU[o+1],uz=this.fU[o+2];
   const vx=this.fV[o],vy=this.fV[o+1],vz=this.fV[o+2];
   const inv=this.fInv[id],qx=dx-ax,qy=dy-ay;
   const s=(qx*vy-qy*vx)*inv,t=(qy*ux-qx*uy)*inv;
   if(s<-1e-5||t<-1e-5||s+t>1.00001)continue;
   const z=az+s*uz+t*vz;
   if(z>any)any=z;
   if(z<=refY+0.65&&z>best)best=z;
  }}
  return best>-8?best:(any>-8?any:refY);
 }},
 freeWeb(wx,wz,r=0.33,isCam=false,refY=0){{
  const dx=-wz,dy=-(wx+336);
  const extra=Math.max(0,r-0.32);
  const z=this.standDesk(dx,dy,refY,false,extra,isCam);
  return z!==null;
 }},
 placeWeb(wx,wz){{
  const ox=-wz,oy=-(wx+336);
  for(let ring=0;ring<=48;ring++){{
   const cnt=Math.max(1,ring*8);
   for(let i=0;i<cnt;i++){{
    const a=i*Math.PI*2/cnt,qx=ox+Math.cos(a)*ring*0.5,qy=oy+Math.sin(a)*ring*0.5;
    const z1=this.standDesk(qx,qy,0,true);
    if(z1!==null&&this.standDesk(qx,qy,z1,false)!==null){{
     return {{x:-qy-336,y:z1,z:-qx}};
    }}
   }}
  }}
  return null;
 }}
}};

const hdWorld={{
 root:null, skyMesh:null, mapImg:null, ready:false,
 mats:[], uniforms:null, mirrorRT:null, mirrorCam:null,
 mapBounds:{{x0:-780,x1:420,z0:-310,z1:530}},
 async load(scene,T,touch,setLoadP){{
  const texL=new T.TextureLoader();
  const loadT=(url,flipY=true,srgb=false)=>new Promise((res,rej)=>texL.load(url,t=>{{
   t.flipY=flipY;
   t.wrapS=t.wrapT=T.RepeatWrapping;
   t.minFilter=T.LinearMipmapLinearFilter;
   t.magFilter=T.LinearFilter;
   t.generateMipmaps=true;
   if(srgb)t.colorSpace=T.SRGBColorSpace;
   t.needsUpdate=true;
   res(t);
  }},undefined,rej));

  setLoadP(8,'正在连接高清校园','推开雕塑门，晚风吹过净月林荫道…');
  const irUrl=touch?'__HD_IR_M__':'__HD_IR__';
  const texPromise=Promise.all([
   loadT('__HD_SKY__',false),
   loadT('__HD_LIB__',false),
   loadT('__HD_ALLEY__',false),
   loadT('__HD_STREET__',false),
   loadT(irUrl,false),
   loadT('__HD_FOLIAGE__',false),
   loadT('__HD_ROOT__',false),
  ]);
  // Load 2D map image in parallel
  const mapImg=new Image();
  mapImg.src='__HD_MAP__';
  this.mapImg=mapImg;

  // Stream campus_hd.bin with smooth progress
  const r=await fetch('__HD_BIN__',{{cache:'force-cache'}});
  if(!r.ok)throw Error('HD '+r.status);
  const totalBytes=__HD_BIN_BYTES__;
  let buf;
  if(r.body&&r.body.getReader){{
   const rd=r.body.getReader(),chunks=[];let got=0;
   const lines=[
    [10,'搬运图书馆、曲水映馆与经管钟楼…'],
    [35,'烘焙校园全局光影与林荫道…'],
    [55,'栽种 1,985 棵梧桐、云杉与水岸花境…']
   ];
   for(;;){{
    const {{done,value}}=await rd.read();
    if(done)break;
    chunks.push(value);got+=value.byteLength;
    const ratio=Math.min(1,got/totalBytes),p=10+ratio*54;
    let line=lines[0][1];for(const it of lines)if(p>=it[0])line=it[1];
    const mb=(ratio*__HD_TOTAL_MB__).toFixed(1);
    setLoadP(p,'下载高清校园 '+mb+' / __HD_TOTAL_MB__ MB',line);
   }}
   const u8=new Uint8Array(got);let pos=0;
   for(const c of chunks){{u8.set(c,pos);pos+=c.byteLength}}
   buf=u8.buffer;
  }}else{{
   buf=await r.arrayBuffer();
  }}

  setLoadP(66,'正在加载烘焙光影与天空贴图','点亮净月暮色与湖面倒影…');
  const [skyTex,libTex,alleyTex,streetTex,irTex,foliageTex,rootTex]=await texPromise;
  // Clamp rootMap & irradiance to edge
  for(const t of [irTex,rootTex,foliageTex]){{t.wrapS=t.wrapT=T.ClampToEdgeWrapping}}

  const dv=new DataView(buf);
  if(dv.getUint32(0,true)!==0x3157594a)throw Error('Bad JYW1');
  const metaLen=dv.getUint32(4,true);
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,metaLen)));
  const binOff=8+metaLen+((4-(metaLen%4))%4);

  // Transform Desktop Z-up (dx,dy,dz) -> Web Y-up (-dy-336, dz, -dx)
  const root=new T.Group();
  root.matrixAutoUpdate=false;
  root.matrix.set(
   0,-1,0,-336,
   0,0,1,0,
   -1,0,0,0,
   0,0,0,1
  );
  root.matrixWorldNeedsUpdate=true;
  scene.add(root);
  this.root=root;

  // Shared uniforms updated once per frame
  const shared={{
   skyTex:{{value:skyTex}},
   libraryProbe:{{value:libTex}},
   alleyProbe:{{value:alleyTex}},
   streetProbe:{{value:streetTex}},
   bakedLight:{{value:irTex}},
   mirrorMap:{{value:skyTex}},
   foliageTex:{{value:foliageTex}},
   rootMap:{{value:rootTex}},
   useBaked:{{value:1.0}},
   uCamDesk:{{value:new T.Vector3()}},
   uDayMix:{{value:0.0}},
   uRainWet:{{value:0.0}},
   uClay:{{value:0}},
   pickMode:{{value:0}},
   objectID:{{value:0.0}},
   wire:{{value:0}},
   size:{{value:new T.Vector2(innerWidth,innerHeight)}},
   cut:{{value:-1000.0}},
   plane:{{value:-400.0}},
   projection:{{value:new T.Matrix4()}},
  }};
  this.uniforms=shared;

  // Sky sphere in Desktop coordinates (parented to root or updated to cam pos)
  const skyMat=new T.RawShaderMaterial({{
   glslVersion:T.GLSL3,
   vertexShader:HD_SKY_VERT,
   fragmentShader:HD_SKY_FRAG,
   uniforms:{{skyTex:shared.skyTex,useBaked:shared.useBaked,uDayMix:shared.uDayMix}},
   side:T.BackSide,depthWrite:false,depthTest:false
  }});
  const skySphere=new T.Mesh(new T.SphereGeometry(2200,32,20),skyMat);
  skySphere.renderOrder=-100;
  skySphere.frustumCulled=false;
  // Rotate sphere so its local coords match Desktop Z-up
  skySphere.matrixAutoUpdate=false;
  scene.add(skySphere);
  this.skyMesh=skySphere;

  // Build collision & meshes in chunks
  hdGround.init();
  for(const grp of meta.trees){{
   for(const t of grp){{
    const th=t[3],extra=Math.max(0.07,Math.min(0.28,th*0.022));
    hdGround.addWall(t[0],t[1],t[0],t[1],t[2],t[2]+th,extra);
   }}
  }}

  const batches=meta.batches;
  const treeInstCache=new Map();
  for(let i=0;i<batches.length;i++){{
   if(i>0&&i%24===0){{
    setLoadP(68+(i/batches.length)*24,'正在构建高清校园建筑','搭建 366 组建筑、植被与地形碰撞…');
    await new Promise(res=>requestAnimationFrame(res));
   }}
   const b=batches[i];
   const qpos=new Uint16Array(buf,binOff+b.posOff,b.cnt*3);
   // Collect ground & wall collision directly from quantized vertices
   hdGround.collectBatch(qpos,b.cnt,b.min,b.span,b.reg,b.kind);

   const isInst=b.reg>=20;
   const g=isInst?new T.InstancedBufferGeometry():new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(qpos,3,true));
   if(b.uv){{
    const quv=new Uint16Array(buf,binOff+b.uvOff,b.cnt*2);
    g.setAttribute('uv',new T.BufferAttribute(quv,2,true));
   }}
   if(b.sprig){{
    const qsp=new Uint16Array(buf,binOff+b.sprigOff,b.cnt*2);
    g.setAttribute('sprig',new T.BufferAttribute(qsp,2,true));
   }}
   if(isInst){{
    const ti=b.reg-20;
    const tList=meta.trees[ti]||[];
    if(!tList.length)continue;
    let cached=treeInstCache.get(ti);
    if(!cached){{
     const tArr=new Float32Array(tList.length*4),yArr=new Float32Array(tList.length);
     for(let k=0;k<tList.length;k++){{
      tArr[k*4]=tList[k][0];tArr[k*4+1]=tList[k][1];tArr[k*4+2]=tList[k][2];tArr[k*4+3]=tList[k][3];
      yArr[k]=tList[k][4];
     }}
     cached={{tree:new T.InstancedBufferAttribute(tArr,4),yaw:new T.InstancedBufferAttribute(yArr,1),count:tList.length}};
     treeInstCache.set(ti,cached);
    }}
    g.setAttribute('tree',cached.tree);
    g.setAttribute('yaw',cached.yaw);
    g.instanceCount=cached.count;
   }}
   const mat=new T.RawShaderMaterial({{
    glslVersion:T.GLSL3,
    vertexShader:HD_VERT,
    fragmentShader:HD_FRAG,
    uniforms:{{
     ...shared,
     uMin:{{value:new T.Vector3(...b.min)}},
     uSpan:{{value:new T.Vector3(...b.span)}},
     tint:{{value:new T.Vector3(...b.tint)}},
     opacity:{{value:b.op}},
     kind:{{value:b.kind}},
     region:{{value:b.reg}},
     instanced:{{value:isInst?1:0}},
     hasUV:{{value:b.uv?1:0}},
    }},
    transparent:b.op<0.999,
    depthWrite:b.op>=0.999,
    side:T.DoubleSide,
   }});
   const m=new T.Mesh(g,mat);
   m.frustumCulled=false;
   if(b.op<0.999)m.renderOrder=10;
   root.add(m);
   this.mats.push(mat);
  }}

  this.ready=true;
  return true;
 }},
 update(cam,period,dusk,rainWet,whiteMode,skyMode){{
  if(!this.ready)return;
  // Convert Web camera position (wx,wy,wz) -> Desktop (dx=-wz, dy=-(wx+336), dz=wy)
  const cp=cam.position;
  this.uniforms.uCamDesk.value.set(-cp.z,-(cp.x+336),cp.y);
  // period: 0=晴昼, 1=黄昏(原味烘焙), 2=夜晚
  // Smoothly map dusk (0=day, 0.5=dusk, 1.0=night) -> uDayMix (1.0=day, 0.0=dusk, -1.0=night)
  this.uniforms.uDayMix.value=1.0-dusk*2.0;
  this.uniforms.uRainWet.value=rainWet;
  this.uniforms.uClay.value=(skyMode&&whiteMode)?1:0;
  this.uniforms.size.value.set(innerWidth,innerHeight);
  // Keep sky sphere centered on camera with Desktop Z-up orientation
  if(this.skyMesh){{
   this.skyMesh.visible=!skyMode;
   this.skyMesh.matrix.set(
    0,-1,0,cp.x,
    0,0,1,cp.y,
    -1,0,0,cp.z,
    0,0,0,1
   );
   this.skyMesh.matrixWorldNeedsUpdate=true;
  }}
 }}
}};
"""

OUT.write_text(js_code, encoding="utf-8")
print(f"Wrote {OUT} ({len(js_code)} chars)")
