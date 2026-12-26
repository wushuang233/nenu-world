// The bed, retaining shoulder and the level of the river are real GLB vertices.
// This mask only darkens the shore in the water shader. It cannot change a height.
const shore8=tex(canvas(448,1600,(g,w,h)=>{
 g.fillStyle='#080808';g.fillRect(0,0,w,h);g.save();g.scale(w/224,h/800);g.translate(26,228);
 let paths=[planting8.outline];
 g.beginPath();
 for(let ring of paths){g.moveTo(...ring[0]);for(let r of ring.slice(1))g.lineTo(...r);g.closePath()}
 g.fillStyle='#fafafa';g.fill();
 g.lineCap='round';g.lineJoin='round';
 for(let i=26;i>=0;i--){
  let v=Math.round(12+218*Math.min(1,i/26)**.712);
  g.lineWidth=3.72+i*.61;g.strokeStyle='rgb('+v+','+v+','+v+')';g.stroke()
 }
 g.restore()
}));
shore8.colorSpace=T.NoColorSpace;shore8.wrapS=shore8.wrapT=T.ClampToEdgeWrapping;
const tide8=mats.Pool;
if(tide8){
tide8.envMap=null;tide8.shininess=99;tide8.specular.set(0x7ca4ac);
tide8.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{shore8:{value:shore8},earth7:{value:earth7},riverClock:puddleTime,rain8:puddleRain,gold8:puddleGlow,night8:puddleNight});
 s.vertexShader='varying vec3 delta8;\n'+s.vertexShader.replace('#include <project_vertex>','delta8=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
 s.fragmentShader=`varying vec3 delta8;uniform sampler2D earth7,shore8;
 uniform float riverClock,rain8,gold8,night8;
 float estuary(vec2 q){return texture2D(shore8,vec2((q.x+26.)/224.,1.-(q.y+228.)/800.)).r;}
 float ripple8(vec2 q){
   vec2 u=q*vec2(.013,.034);
   return texture2D(earth7,u+vec2(.00057,.00081)*riverClock).r+
     .764*texture2D(earth7,vec2(.432*u.x+.054*u.y,.417*u.y-.189*u.x)-vec2(.00041,.000294)*riverClock).b;
 }
 `+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec2 riverP=delta8.xz;
 float riverRange=distance(cameraPosition,delta8);
 float dr=1.-smoothstep(14.,84.,riverRange);
 float q8=ripple8(riverP);
 vec2 d8=vec2(ripple8(riverP+vec2(.046,0.))-q8,ripple8(riverP+vec2(0.,.035))-q8);
 vec3 capillary=normalize(vec3(d8.x,7.78-rain8*2.,d8.y));
 normal=normalize(normal+mat3(viewMatrix)*(capillary-vec3(0.,1.,0.))*(.235+.765*dr));
 `).replace('#include <opaque_fragment>',`
 vec3 look8=normalize(cameraPosition-delta8);
 float f8=pow(1.-clamp(dot(capillary,look8),0.,1.),3.);
 float depth8=estuary(riverP),wave8=sin(riverP.x*1.18+sin(.887*riverP.y)+riverClock*.576)+.5*sin(.633*riverP.x-3.4*riverP.y-riverClock*.914);
 vec2 uv8=riverP+vec2(.43*wave8,.286*wave8);
 vec2 reflect8=look8.xz*min(28.,3.93/max(.093,abs(look8.y)));
 float cutoff=estuary(uv8-reflect8+4.71*d8);
 vec3 high8=mix(mix(vec3(.466,.695,.816),vec3(.785,.429,.183),gold8),vec3(.078,.116,.184),rain8*.461);
 high8=mix(high8,vec3(.033,.046,.083),night8);
 vec3 willow=mix(vec3(.068,.159,.114),vec3(.193,.241,.174),.418+.577*sin(riverP.x*.714+riverP.y*.71+.58*wave8));
 willow*=1.-.778*night8;
 vec3 image8=mix(willow,high8,smoothstep(.032,.442,cutoff+.059*wave8));
 // Reproject the line of the real deck, piers and railing about the water plane.
 // This is a local analytic reflection, not a second full-scene draw on a phone.
 float zd=riverP.y< -1.42?-11.739:8.969;
 float rz=riverP.y-cameraPosition.z;
 float bend=sin(riverP.x*15.+riverP.y*22.+riverClock*1.727)*.023+wave8*.084;
 float cut8=(zd-riverP.y)/(abs(rz)>.017?rz:.017);
 if(cut8>=0.&&cut8<5.&&abs(rz)>.017){
  float bx=riverP.x+(riverP.x-cameraPosition.x)*cut8+d8.x*.96+bend;
  float by=delta8.y+(cameraPosition.y-delta8.y)*cut8+d8.y*1.416+bend;
  float ax=abs(bx-101.);
  if(ax<9.237&&by> -2.106&&by<1.627){
   float pillar=1.-smoothstep(.19,.42,abs(ax-4.862));
   float upright=1.-smoothstep(.073,.161,1.81*abs(fract((bx-106.)/1.81+.5)-.5));
   float edge=min(abs(by-1.273),min(abs(by-.49),abs(by-.92)));
   float trim=1.-smoothstep(.026,.081,edge);
   float mask8=by<-.6?pillar:(by<.0?1.:max(upright,trim));
   vec3 ink8=by<-.6?vec3(.063,.084,.091):(by<.0?vec3(.151,.148,.13):(upright>trim?vec3(.398,.368,.29):vec3(.035,.056,.062)));
   image8=mix(image8,ink8*(1.-.812*night8),mask8*.914);
  }
 }

 vec3 clear8=outgoingLight*(.691+.392*depth8);
 vec3 shelf=vec3(.773,.861,.583)*clear8+vec3(.042,.035,.013)*(1.-.76*night8);
 clear8=mix(shelf,clear8,smoothstep(.02,.612,depth8));
 float stroke8=smoothstep(.574,.837,sin(16.6*riverP.y+sin(8.4*riverP.x)*.81+riverClock*1.71+4.442*q8));
 float glint8=stroke8*smoothstep(1.056,1.451,q8)*dr*(1.-.938*night8)*(.117+.334*gold8);
 outgoingLight=mix(clear8,image8,clamp(.138+f8*.597+.047*wave8,.079,.71))+glint8*vec3(1.,.92,.73);
 vec2 gate8=abs(riverP-vec2(101.,-1.36));
 float deck8=(1.-smoothstep(9.69,11.611,gate8.x))*(1.-smoothstep(10.2,13.9,gate8.y));
 float entrance8=(1.-smoothstep(8.7,10.57,gate8.x))*(1.-smoothstep(9.9,16.8,gate8.y+2.2*d8.y));
 outgoingLight*=1.-.511*deck8-.213*entrance8;
 #include <opaque_fragment>
 `)
};
tide8.customProgramCacheKey=()=>'BrookR5';
}
for(let n of ['Meadow','Loam','Rim','Verge','Riprap','Waterline','Mulch','Hedge','Evergreen','Lime','Abutment','Lintel']){
 let m=mats[n];if(!m)continue;
 const bank=['Loam','Rim','Verge','Riprap','Waterline'].includes(n);
 if(bank)m.side=T.DoubleSide;
 if(n==='Meadow')m.color.set(0x798d49);
 if(n==='Lime')m.color.set(0x949750);
 if(n==='Hedge')m.color.set(0x5c733c);
 let code=`
   vec2 wash8=texture2D(earth7,plane7*.0024).rg-.5;
   diffuseColor.rgb*=.946+wash8.x*.261+grain7.r*.269+.13*broad7.b;
 `;
 if(n==='Verge'||n==='Loam')code+=`
  float ochre8=smoothstep(.027,.151,wash8.y+.134*grain7.g);
  diffuseColor.rgb*=mix(vec3(.796,.936,.952),vec3(1.023,.981,.814),ochre8);
 `;
 if(n==='Rim')code+=`diffuseColor.rgb*=.863+.242*grain7.y-.174*(1.-smoothstep(.007,.04,fract((pos7.x+pos7.z)*1.113)));`;
 if(n==='Riprap'||n==='Waterline'||n==='Abutment')code+=`
   vec2 seam8=fract(vec2((pos7.x+pos7.z)*1.822+floor(pos7.y*3.325)*.433,pos7.y*3.325));
   diffuseColor.rgb*=.861+.087*grain7.x-.16*(1.-smoothstep(.013,.062,min(min(seam8.x,seam8.y),1.-max(seam8.x,seam8.y))));
 `;
 patina7(m,code,'verge-'+n);
}
// Directional washes replace the old layer of noisy leaf cut-outs.
patina7(canopy,`
 vec3 h8=texture2D(earth7,(pos7.xz+pos7.y*.324)*.00158).rgb;
 vec2 warp=vec2(pos7.x+.494*pos7.y+.113*h8.r,pos7.z-.773*pos7.y+.112*h8.g);
 vec3 fleck=texture2D(earth7,warp*.0091).rgb;
 float wash8=smoothstep(.312,.744,h8.r*.621+fleck.g*.379);
 float speck8=smoothstep(.683,.791,fleck.r*.844+grain7.g*.156);
 vec2 leaf8=warp*vec2(3.04,3.997)+h8.xy*.659;
 float patch8=1.-smoothstep(.119,.371,length((fract(leaf8)-.5)*vec2(1.21,.78)));
 patch8*=smoothstep(.327,.668,fleck.g+.087*h8.y)*(1.-smoothstep(.016,.341,length(fwidth(leaf8))));
 diffuseColor.rgb*=vec3(.846,.914,.942)+vec3(.282,.237,.162)*wash8+.229*speck8+.386*patch8;
 diffuseColor.rgb+=vec3(.012,.013,.008);
`,'paperCrown8');
const cover8=canopy.onBeforeCompile;
canopy.onBeforeCompile=s=>{
 cover8.call(canopy,s);
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  float edge8=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  outgoingLight+=diffuseColor.rgb*(.097+edge8*.104);
  #include <opaque_fragment>`)
};

