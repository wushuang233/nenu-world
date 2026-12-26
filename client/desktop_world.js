// Desktop High-Detail Campus Engine (ported from C++/OpenGL3.3 -> WebGL2/Three.js)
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
void main(){
 riverNormal=vec3(0.,0.,1.);
 vec2 panes[6]=vec2[6](vec2(0.,0.),vec2(1.,0.),vec2(1.,1.),vec2(0.,0.),vec2(1.,1.),vec2(0.,1.));
 paneUV=panes[gl_VertexID%6];
 P=uMin+position*uSpan;
 bud=sprig;
 local=P;
 lightUV=hasUV!=0?uv:vec2(0.);
 leafHeight=P.z;
 if(instanced!=0){
  float c=cos(yaw),s=sin(yaw);
  P.xy=mat2(c,s,-s,c)*P.xy;
  P=P*tree.w+tree.xyz;
 }
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}`;

const HD_FRAG=`precision highp float;
precision highp int;
uniform float uDayMix;
uniform float uRainWet;
uniform int uClay;
out vec4 result;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n(vec2 x){vec2 a=floor(x),b=fract(x);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
float fb(vec2 x){return n(x)*.5+n(x*2.21)*.25+n(x*4.3)*.125+n(x*9.12)*.083+n(x*18.6)*.042;}
uniform sampler2D skyTex;uniform float useBaked;
vec3 sky(vec3 d){
 // One panorama and one atmospheric model for the sky, glazing and mirror cameras.
 float h=clamp(d.z,-.9999,.9999);
 vec2 uv=vec2(.45+atan(d.y,d.x)*.159155,.5+asin(h)*.31831);
 vec3 clouds=textureLod(skyTex,uv,.24).rgb;
 float density=dot(clouds,vec3(.27,.56,.17));
 float sun=pow(max(0.,dot(d,normalize(vec3(.79,-.62,.067)))),6.);
 float low=exp(-max(0.,h)*6.8);
 float ray=pow(max(0.,1.-abs(h-.083)),14.);
 float relief=clamp(.48+2.06*(density-.34),.1,1.73);
 vec3 zenith=vec3(.023,.048,.127)+vec3(.102,.126,.226)*exp(-max(0.,h)*2.7);
 vec3 haze=vec3(.266,.108,.033)*low+vec3(.776,.289,.063)*sun*ray;
 vec3 blue=zenith*mix(.34,1.28,relief)+clouds*vec3(.036,.048,.077);
 vec3 light=blue+haze*(.19+relief*1.17);
 vec3 base=vec3(.086,.096,.151);
 return mix(base,mix(clouds*vec3(.44,.545,.84),light,useBaked),smoothstep(-.096,.045,h));
}


uniform vec3 uCamDesk;
uniform int pickMode;uniform float objectID;uniform int wire;

in vec2 paneUV;
in vec3 riverNormal;
in vec2 bud;
in vec3 local;
uniform sampler2D foliageTex,rootMap;
float rootShade(vec2 uv){
 vec2 t=(uv+vec2(256.,480.))/512.;
 float w=smoothstep(.0,.018,min(min(t.x,t.y),min(1.-t.x,1.-t.y)));
 return mix(1.,texture(rootMap,t).r,w);
}
in vec3 P;in vec2 lightUV;in float leafHeight;
uniform sampler2D libraryProbe,alleyProbe,streetProbe;
vec2 envUV(vec3 d){
 d=normalize(d);
 return vec2(.5+atan(-d.x,-d.y)*.15915494,.5+asin(clamp(d.z,-.99999,.99999))*.31830989);
}
uniform sampler2D bakedLight;uniform vec3 tint;uniform int kind,region;uniform float opacity; uniform sampler2D mirrorMap;uniform vec2 size;
uniform float cut,plane;
uniform mat4 projection;
vec3 refl(vec3 p,vec2 shift,float blur){
 vec4 clip=projection*vec4(p.xy,plane,1.);
 vec2 uv=clip.xy/clip.w*.5+.5+shift;
 vec3 c=texture(mirrorMap,uv).rgb*2.;
 for(int j=0;j<6;j++){float a=1.0472*float(j);c+=texture(mirrorMap,uv+vec2(cos(a),sin(a))*blur).rgb;}
 return c*.125;
}
vec3 indirect(){
 vec3 v=(exp2(texture(bakedLight,lightUV).rgb*4.5)-1.)/6.;
 return v*v;
}
float sq(float x){return x*x;}
// Approximate the lobby with a shallow room behind the entrance.
// Intersect each viewing ray with its back wall, side walls, floor and ceiling.
vec3 lobby(vec3 p,vec3 ray){
    vec3 s=p-vec3(37.,-143.24,-.84);
    vec3 d=vec3(max(.01,ray.x),ray.yz);
    float t=(7.2-s.x)/d.x;
    float side=(6.65-sign(d.y)*s.y)/max(.0001,abs(d.y));
    float height=(d.z>0.?3.64-s.z:s.z)/max(.0001,abs(d.z));
    vec3 h=s+d*min(t,min(side,height));
    vec3 warm=vec3(.71,.407,.167);
    float lit=exp(-sq((h.z-2.63)*1.2));
    vec3 room;
    if(height<min(t,side)){
        vec2 g=mod(h.xy+vec2(1.3,1.12),vec2(2.6,2.24))-vec2(1.3,1.12);
        float lamp=1.-smoothstep(.09,.18,length(g));
        float shine=exp(-dot(g,g)*2.35);
        if(d.z>0.)room=warm*(.15+.51*shine+2.3*lamp);
        else room=vec3(.059,.054,.047)+warm*(.067+.19*shine+.12*n(h.xy*3.));
    }else {
        float u=side<t?h.x:h.y;
        float gap=abs(fract(u*.665)-.5);
        float rib=smoothstep(.43,.47,gap);
        float wood=.73+.19*n(vec2(u*13.,h.z*.53))+.08*n(vec2(u*58.,h.z*3.));
        room=warm*wood*(.24+.52*lit)*(.32+.68*smoothstep(.13,.98,h.z));
        room*=1.-.78*rib;
        room+=warm*exp(-sq((h.z-3.46)*22.))*.91;
        if(side>t&&abs(u)<2.65&&h.z<2.84){
           float window=abs(fract(u*.77)-.5);
           room=(vec3(.025,.043,.062)+warm*.17*lit)*(.21+.79*smoothstep(.018,.046,window));
        }
    }
    // Foreground columns break up the view of the rear wall.
    float column=2.85-s.x;
    vec2 section=s.yz+d.yz*column/d.x;
    if(column/d.x<min(t,min(side,height))){
        float v=abs(abs(section.x)-3.49);
        if(v<.25)room=warm*(.085+.19*smoothstep(.04,.25,v));
    }
    return room;
}
void main(){
 if(P.z<cut) discard;
 // Clip identical silhouettes in the color, picking and mirror passes.
 float tissue=1.;
 if(kind==47||kind==48||kind==50){
    vec4 mask=texture(foliageTex,bud,-.48);
    vec2 layer=kind==50?mask.ba:mask.rg;
    float spread=length(fwidth(bud));
    float limit=mix(.45,.245,smoothstep(.025,.36,spread));
    if(kind==50) limit+=.27*smoothstep(27.,48.,length(P-uCamDesk));
    if(layer.x<limit)discard;
    tissue=layer.y/max(layer.x,.01);
 }
 if(pickMode!=0){result=vec4(objectID,0.,0.,1.);return;}
 if(wire!=0){result=vec4(.33,.67,.84,1.);return;}
 vec3 V=normalize(uCamDesk-P);
 // Subpixel triangles can produce a zero derivative. Never normalize a zero vector.
 vec3 face=cross(dFdx(P),dFdy(P));
 vec3 N=dot(face,face)>1.e-20?normalize(face):V;vec2 q=P.xy;
 if((kind==36||kind==38||kind==43)&&abs(P.x-2.)<10.4&&P.y> -194.&&P.y< -98.&&dot(riverNormal,riverNormal)>.01){
   vec3 smoothN=normalize(riverNormal);
   N=normalize(mix(N,dot(smoothN,N)<0.?-smoothN:smoothN,.84));
 }
 float x=abs(P.x),y=P.y,z=P.z;float lum=dot(N,normalize(vec3(.28,-.56,.82)))*.35+.64;
 float led=exp(-sq((x-19.38)/5.)-sq((y+26.)/5.4));float port=exp(-sq(x/9.)-sq((y+8.)/6.));
 vec3 amb=vec3(.124,.159,.269)*lum+vec3(.99,.67,.38)*(.16*led+port*.62+.098*exp(-sq((x-16.)/6.)-sq((z-4.)/2.5)));
 bool lit=useBaked>.5 && lightUV.x>.000001;
 vec3 E=vec3(0.);
 if(lit)E=indirect();
 vec3 c=tint*amb;
 if(region==2||region==1)c=tint*vec3(.21,.29,.41)*lum;
 if(region==4&&z<.54)c*=.61+.68*smoothstep(.68,.99,fract(z/.17));if(region==5)c=tint*(.27+exp(-sq((z-8.8)/1.8))*3.);
 if(region==6||kind==12)c*=.78+.4*hash(floor(vec2(x+z,y+z)*65.));
 if(kind==1){
  vec2 b=vec2((P.x+y)*3.6,z*9.3);b.x+=mod(floor(b.y),2.)*.5;float v=hash(floor(b));float gr=hash(floor(b*10.));
  float light=(region==1?1.26*exp(-abs(z-25.34)*.78)+1.7*exp(-abs(z-29.4)*.78)*step(29.,z):.58*exp(-sq((x-32.1)/1.6))*(exp(-sq((z-6.)/2.2))+exp(-sq((z-25.)/2.4))));
  c=vec3(.33,.113,.066)*(.67+.48*v+.16*gr)*(.74+.26*smoothstep(.0,.1,fract(b.y)))*(vec3(.15,.155,.23)+vec3(1.,.65,.4)*light);
 }else if(kind==2){
  vec3 d=reflect(-V,N);c=sky(d)*vec3(.41,.53,.73)+vec3(.012,.03,.068);
  c*=.81+.34*hash(floor(vec2(P.x*.49,z*.44)));
 }else if(kind==3)c=vec3(.038,.082,.157)*(.48+.42*fb(vec2(x,z)*.36));
 else if(kind==4)c=tint*1.9;
 else if(kind==5)c=tint*vec3(1.,1.21,1.31);
 else if(kind==6)c=tint*2.3;
 else if(kind==7)c=tint*.73;
 else if(kind==8)c=tint*.245;
 else if(kind==9)c=tint*.57;
 else if(kind==10 && plane> -399.){
  float r=fb(q*.57+fb(q*.36)*.39);float wet=1.-smoothstep(.39,.53,r);
  vec2 a=fract(q/vec2(1.32,.82));float grout=smoothstep(.0,.026,min(min(a.x,1.-a.x),min(a.y,1.-a.y)));
  vec3 ref=refl(P,(vec2(fb(q*1.72),fb(q*2.47))-.5)*.024,.006*(1.-wet*.8)); 
  c=vec3(.16,.15,.16)*(.67+.51*r+.18*hash(q))*vec3(.21,.23,.34)*(.68+.32*grout);
  c+=vec3(.34,.228,.126)*(led+.24*exp(-sq(x/7.)-sq((y+25.)/8.)));
  c+=ref*(.09+.56*wet);
 }else if(kind==11){
 float tread=fract((z-.51)/.17);float edge=smoothstep(.803,.99,tread);
 c=tint*(vec3(.134,.139,.215)*lum+vec3(.29,.198,.111)*(.4+.6*lum)*exp(-sq((y+13.)/5.)));
 c*=(.43+.57*smoothstep(.0,.27,tread)+.48*edge+.41*abs(N.z))*(.75+.29*hash(floor(vec2(P.x,z)*85.)));
 c*=.66+.34*smoothstep(.0,1.7,min(x-3.2,10.7-x));
 }
 else if(kind==12)c*=1.27;
 if(region>10){
 float elev=z+2.64;float R=length(P.xy-vec2(2.,-416.));float ang=atan(y+416.,P.x-2.);
 float p1=length(vec2(abs(P.x-2.)-16.,mod(y+78.+9.5,19.)-9.5));
 float p2=length(vec2(min(abs(R-23.),abs(R-55.2)),(mod(ang+.2617994,.5235988)-.2617994)*R));
 float spot=exp(-sq(min(p2, y>-348.&&y< -70.?p1:100.)/5.6));
 float lamp=spot+.76*exp(-sq((R-8.)/1.5))*(.53+.47*cos(ang*8.));
 float rooflight=region==12?exp(-sq((elev-30.)/6.)):.0;
 float g1=exp(-sq((abs(P.x-2.)-33.)/4.))*exp(-sq((elev-3.)/5.))*step(-330.,y)*step(y,-95.)*(.55+.43*cos(y*.29));
 float wash=exp(-sq(length(q-vec2(-37.6,-328.))*.126)-sq((elev-5.)*.18))+.76*exp(-sq(length(q-vec2(43.,-319.))*.09)-sq((elev-24.)*.19));
 vec3 illumination=vec3(.126,.167,.273)*(.27+lum)+vec3(1.,.581,.294)*(.56*lamp+.95*g1+.86*wash+.38*rooflight);
 float alley=exp(-sq((P.x+34.89)/1.42))*step(-186.,y)*step(y,-131.7);
 float lightDist=length(vec2(P.x+34.89,mod(y+185.9,4.52)-2.26));
 float pool=alley*(.18+.86*exp(-sq(lightDist/1.44))+.91*exp(-sq(lightDist/.65)-sq((z-3.3)/.79)));
 float portal=exp(-sq(length(q-vec2(-40.78,-323.05))*.148)-sq((z-1.)*.196));
 illumination=illumination*(1.-.63*alley)+vec3(1.,.712,.438)*(.64*pool+.77*portal);
 c=tint*illumination;
 if(kind==20)c=tint*vec3(.78,.74,.68);
 if(kind==21)c=tint*.33;
 if(kind==22||kind==39){
 vec3 d=reflect(-V,N);vec3 glass=sky(d);
 float w=hash(floor(vec2((P.x+y)*.326,z*.26)));
 c=glass*(.19+.52*pow(1.-clamp(abs(dot(V,N)),0.,1.),3.)+.15*w)+vec3(.005,.015,.033);
 c+=tint*illumination*(.22+.39*w);
 if(kind==39)c*=.74;
 }
 if(kind==23)c=vec3(2.4,1.7,1.01);
 if(kind==24)c=tint*(.77+.32*lum);
 if(kind==25){
 vec2 brick=vec2((P.x+y)*3.28,z*8.75);brick.x+=.5*mod(floor(brick.y),2.);
 float grain=hash(floor(brick));c=vec3(.31,.084,.046)*(.75+.48*grain)*illumination*(.8+.2*smoothstep(.03,.12,fract(brick.y)));
 }
 if(kind==26)c=tint*(vec3(.087,.108,.16)+.19*lamp)*(.62+.63*fb(q*.86));
 if(kind==27||kind==28){
 float v=fb(q*.51);c=tint*illumination*(.58+.59*v);
 if(kind==27){c+=vec3(.11,.114,.21)*smoothstep(.38,.62,v)*pow(1.-abs(V.z),3.);
 c+=vec3(.54,.37,.22)*lamp*(.32+.68*v);}
 }
 if(kind==27||kind==37||kind==38){
 float v=fb(q*.61+.6*fb(q*.84));
 float wet=smoothstep(.32,.7,v);
 vec2 tile=fract(q/vec2(1.237,.865));vec2 t=min(tile,1.-tile);
 float grout=smoothstep(.0,.017,min(t.x,t.y));
 if(kind!=27)c=tint*illumination*(.82+.37*hash(floor(q*44.)));
 if(kind==27)c*=.74+.26*grout;
 if(abs(z-plane)<.7&&abs(N.z)>.8){
 vec3 reflection=refl(P,(vec2(fb(q*1.46),fb(q*1.99))-.5)*(.031-.021*wet),.009-.006*wet);
 c=mix(c,reflection,(.08+.5*wet+.22*pow(1.-abs(V.z),4.))*(1.-.69*alley));
 }
 c+=vec3(.21,.145,.086)*pool*exp(-sq((P.x+34.92)/.49));
 }
 if(kind==35 && plane> -399.){
 vec2 ripple=vec2(fb(q*vec2(2.7,5.1)),fb(q*vec2(4.5,7.7)))-.5;
 vec3 color=refl(P,ripple*vec2(.009,.019),.0016);
 c=mix(vec3(.015,.038,.048),color,.37+.53*pow(1.-abs(V.z),3.))*(1.+ripple.x*.19);
 }
 if(kind==36||kind==38){
 vec2 surface=vec2(P.x+y*.92,z+P.x*.15);
 c*=.68+.42*fb(surface*8.1)+.29*hash(floor(surface*83.));
 }
 if(kind==40)c=tint*(illumination*.63+vec3(.21,.176,.15));
 if(kind==41)c=tint*illumination+sky(reflect(-V,N))*.46+vec3(.34,.27,.18)*(pool+portal);
 if(kind==35&&plane< -399.)c=vec3(.029,.074,.109);
 if(kind==29)c=sky(reflect(-V,N))*(.5+.2*fb(q*1.5));
 if(kind==30||region==13)c=tint*(.23+lum*.5)+sky(reflect(-V,N))*(.09+lum*.22);
 if(kind==31)c=tint*.32;
 if(kind==32)c=vec3(.034,.054,.09);
 if(kind==33)c=tint*(vec3(.26,.26,.315)*(.29+lum)+.5*lamp+.54*wash);
 if(kind==34)c=tint*illumination*(.56+lum*.61)*(.51+.64*hash(floor(q*6.)))*(.5+.7*fb(q*.62+z));
 if(kind==39)c*=1.-.73*alley;
 if(kind==41)c*=1.-.65*alley;
 if(kind==27||kind==26)c*=.71+.29*smoothstep(0.,1.1,p1);
 if(kind==37)c*=.48+.52*smoothstep(.74,1.81,length(q-vec2(2.,-416.)));
 if(kind==24||kind==33)c*=.88;
 if(region==13)c*=.74;
 if(region==12&&kind==25)c+=vec3(.134,.052,.018)*exp(-sq((elev-24.)*.329));
 if(kind==22||kind==21)c*=.81+.38*hash(floor(vec2((P.x+y)*.335,z*.262)));
 
 }
 // The static irradiance is multiplied by the local albedo only once.
 // Wet surfaces retain a separate, view-dependent reflection pass.
 if(lit){
  float ndv=clamp(abs(dot(V,N)),.0,1.);
  vec3 albedo=tint;
  float facing=abs(N.x)>.7?y:P.x;
  vec2 stoneUV=abs(N.z)>.6?q:vec2(facing,z);
  float grain=hash(floor(stoneUV*79.));
  float stone=fb(stoneUV*4.7);
  float roughness=.71;
  vec3 f0=vec3(.039);
  if(kind==1||kind==25){
   vec2 b=vec2((P.x*N.y-y*N.x)*3.6,z*9.15);
   b.x+=mod(floor(b.y),2.)*.5;
   float tile=hash(floor(b));
   vec2 dist=min(fract(b),1.-fract(b));
   float brick=mix(1.,smoothstep(.0,.043,dist.x)*smoothstep(.0,.104,dist.y),1.-smoothstep(.3,1.6,length(fwidth(b))));
   albedo=(kind==1?vec3(.301,.083,.045):vec3(.257,.063,.031))*(.89+.09*tile+.13*grain);
   roughness=.84;
  }else if(kind==10||kind==27||kind==37||kind==38||kind==26){
   if(kind==27)albedo=vec3(.212,.217,.238);
   if(kind==10)albedo=vec3(.118,.123,.154);
   if(kind==26)albedo=tint*.77;
   albedo*=.78+.32*stone+.11*grain;
  }else{
   albedo*=.65+.45*stone+.25*grain;
   if(kind==11)albedo*=.91+.28*smoothstep(.8,.99,fract((z-.51)/.17));
   if(kind==36)roughness=.56;
  }
  // Film-like shoulder for high-energy lights, without lifting the shadows.
  vec3 diffuse=albedo*(E*1.26+vec3(.006,.009,.014));
  diffuse=diffuse/(1.+.48*diffuse);
  vec3 fresnel=f0+(max(vec3(1.-roughness),f0)-f0)*pow(1.-ndv,5.);
  vec3 spec=sky(reflect(-V,N))*fresnel*(1.-roughness)*smoothstep(.0,.09,E.g);
  vec3 newColor=diffuse*(1.-fresnel)+spec;
  if(kind==10||kind==27||kind==37||kind==38){
   float wet=smoothstep(.28,.69,fb(q*.54+.46*fb(q*.8)));
   vec2 cell=fract(q/vec2(1.32,.82));cell=min(cell,1.-cell);
   float grout=kind==10||kind==27?.69+.31*smoothstep(.002,.019,min(cell.x,cell.y)):1.;
   if(abs(z-plane)<.89&&abs(N.z)>.83){
    vec2 d=vec2(fb(q*1.73),fb(q*2.46))-.5;
    vec3 reflectedLight=refl(P,d*(.021-.014*wet),.0063-.0051*wet);
    float strength=(.06+.39*wet+.32*pow(1.-ndv,4.))*grout;
    if(abs(P.x+34.89)<2.2&&y> -186.&&y< -131.)strength*=.42;
    newColor=mix(diffuse*grout,reflectedLight,strength);
   }else newColor*=grout;
  }
  float strength=kind==1||kind==25?.94:kind==26?.66:.89;
  c=mix(c,newColor,strength);
 }
 if(kind==23||kind==6||kind==4||kind==7)c+=vec3(.25,.18,.116);
 if(useBaked>.5){
  if(region>=20){
   float canopy=smoothstep(.36,1.13,leafHeight);
   vec2 cluster=P.xy+vec2(.36,-.88)*z;
   float leaves=fb(cluster*3.6+fb(cluster)*2.);
   c*=vec3(.88,.81,.73)*(.42+.63*canopy+.4*leaves);
  }
  if(kind==34&&region<20)c*=.72+.26*fb(q*2.8);
  if(kind==26)c*=.7+.35*fb(q*4.);
  if(kind==27&&abs(P.x-2.)<22.&&y> -388.&&y< -70.){
   float lamp=length(vec2(abs(P.x-2.)-16.,mod(y+78.+9.5,19.)-9.5));
   c+=vec3(.10,.059,.026)*exp(-sq(lamp*.35));
  }
  if(kind==5)c*=vec3(1.06,1.18,1.68);
  if(kind==2){
   vec3 ray=reflect(-V,N);
   // Parallax-adjust the central probe for the curved glazed facade.
   vec3 d=ray*66.+P-vec3(0.,-19.8,14.);
   vec3 campus=texture(libraryProbe,envUV(d),.37).rgb;
   float f=pow(1.-clamp(abs(dot(V,N)),0.,1.),4.);
   c=mix(c,campus*vec3(.55,.71,.92)+vec3(.009,.021,.035),.57+.33*f);
  }
  if(kind==39||kind==22||kind==21){
   vec3 ray=reflect(-V,N);
   bool corridor=abs(P.x+35.95)<.42 && y> -186. && y< -131.;
   float grazing=pow(1.-clamp(abs(dot(V,N)),0.,1.),3.);
   if(corridor){
    vec3 d=ray*4.+vec3(0.,mod(y+185.9,4.52)-2.26,z-1.17);
    vec3 local=texture(alleyProbe,envUV(d),1.7).rgb;
    c=mix(c*.38,local*.65,.27+.5*grazing);
   }else{
    vec3 local=texture(streetProbe,envUV(ray+vec3(0.,0.,(z-7.)*.016)),1.).rgb;
    c=mix(c*.8,local*.47,.22+.43*grazing);
   }
  }
  if(kind==41&&abs(P.x+35.95)<.42&&y> -186.&&y< -131.){
   vec3 dir=reflect(-V,N);
   c=c*.187+texture(alleyProbe,envUV(dir),1.8).rgb*.5+vec3(.06,.046,.028)*exp(-sq((z-2.27)*1.2));
  }
  if(region==12&&kind==24)c*=.64;
  if(region==12&&kind==23)c*=.73;
  if(kind==5)c*=vec3(.88,.74,.78);
  if(kind==1&&region==1)c*=vec3(.91,.94,.97);
  if(kind==1&&region==3)c*=.95;
  if(kind==35&&plane> -399.){
    vec2 delta=vec2(fb(q*vec2(.75,2.6)),fb(q*vec2(2.,4.1)))-.5;
    vec3 light=refl(P,delta*vec2(.011,.027),.003);
    vec3 blur=(light*2.+refl(P,delta*.017+vec2(.0,.008),.004)+refl(P,delta*.017-vec2(.0,.008),.004))*.25;
    c=mix(c,blur*vec3(.91,.86,.88),.69);
    c+=vec3(.08,.045,.02)*smoothstep(.33,.75,blur.r);
  }
  if(kind==35)c*=vec3(.83,.88,.97);
  if(kind==23)c*=vec3(.94,.81,.74);
 }
 // Detail pass. Real-world stone and masonry dimensions in metres.
 vec2 wall=vec2(dot(q,vec2(N.y,-N.x)),z);
 float cameraDist=length(P-uCamDesk);
 if(kind==25||kind==1){
   vec2 rawBrick=wall/vec2(.253,.084);
   vec2 bw=max(fwidth(rawBrick),vec2(.0001));
   vec2 b=rawBrick;b.x+=.5*mod(floor(b.y),2.);
   vec2 inner=min(fract(b),1.-fract(b));
   vec2 grout=1.-smoothstep(vec2(.015,.042)-bw*.54,vec2(.027,.071)+bw*.54,inner);
   float seam=max(grout.x,grout.y)*(1.-smoothstep(.32,1.15,length(bw)));
   float colour=hash(floor(b)+.2);
   float bleed=fb(wall*vec2(2.6,.35)+vec2(n(wall*1.6),0.));
   float soot=1.-smoothstep(-1.6,1.8,z+.25*bleed);
   float textureGrain=hash(floor(wall*129.));
   float rough=mix(.5,textureGrain,1.-smoothstep(.018,.16,length(fwidth(wall))));
   c*=mix(vec3(.8,.73,.71),vec3(1.23,1.22,1.17),.54*colour+.46*bleed)*(.89+.22*rough)*(1.-.29*soot);
   float joints=smoothstep(.021,.096,inner.y)*(1.-smoothstep(.81,.98,fract(b.y)));
   float bevel=(1.-joints)*(1.-smoothstep(.42,1.,bw.y));
   c*=.885+.27*colour+.13*bevel;
   c=mix(c,c*vec3(.60,.84,1.09)+vec3(.012,.011,.009),seam*.81);
   if(kind==25){
     // Grazing light across the lintel and narrow strips of brick between windows.
     float underEave=exp(-abs(z-17.86)*1.23)*smoothstep(34.,39.,P.x)*step(-326.,y)*step(y,-197.);
     float corner=exp(-sq((y+218.9)/2.75)-sq((z-15.1)/5.))*step(32.,P.x);
     float wallLight=exp(-sq((P.x-38.57)/2.6)-sq((z-.6)/3.))*step(-320.,y)*step(y,-204.)*pow(.5+.5*cos(.755*(y+209.)),3.);
     c+=vec3(.294,.083,.023)*(.49*underEave+.43*corner+.42*wallLight)*(.59+.64*colour)*(1.-.46*seam);
   }
   c+=vec3(.011,.008,.006)*(1.-smoothstep(.0,.113,fract(b.y)))*(1.-smoothstep(.32,.88,bw.y));
 }
 // Window-local coordinates are shared across the two triangles of each sash.
 if(region==15&&(kind==20||kind==21||kind==22)&&abs(N.z)<.1){
   vec2 st=paneUV;
   vec2 span=min(st,1.-st);
   float reveal=smoothstep(.0,.07,min(span.x,span.y));
   vec2 fw=max(fwidth(st),vec2(.0001));
   float blind=.5+.5*sin(st.y*144.);
   float head=smoothstep(.66,.68,st.y);
   float fold=sin(st.x*43.)*.045+sin(st.x*86.)*.035;
   float curtain=(1.-smoothstep(.11,.16,span.x))*(.76+fold);
   float slats=mix(1.,.55+.42*blind,head*(1.-smoothstep(.012,.045,fw.y)));
   vec3 ray=reflect(-V,N);
   vec3 environment=texture(streetProbe,envUV(ray+vec3(0.,0.,(z-7.)*.019)),.32).rgb;
   if(kind==20){
     float fade=.42+.56*st.y+.3*exp(-sq((st.y-.72)*6.));
     c=tint*vec3(1.11,.89,.67)*fade*slats*(1.-.48*curtain)*(.51+.49*reveal)+environment*.14;
   }else{
     c=c*(.58+.23*st.y+.2*reveal)+environment*(.094+.38*pow(1.-clamp(abs(dot(N,V)),0.,1.),3.));
     c+=vec3(.012,.014,.019)*curtain;
   }
 }
 if(kind==39&&z<3.&&abs(P.x-31.)<3.){
   float ribs=pow(.5+.5*cos((y+.18)*8.),7.);
   c+=vec3(.11,.059,.019)*(.5+.5*ribs)*exp(-sq((z-1.84)*1.08));
   c*=.53+.47*smoothstep(-1.3,.0,z);
 }
 if(kind==36||kind==38||kind==12||kind==28||kind==43){
   vec2 uv=abs(N.z)>.55?q:wall;
   float crystals=fb(uv*vec2(15.3,18.7)+fb(uv*6.3));
   float fleck=n(uv*97.)*.54+n(uv*164.)*.46;
   float vein=1.-smoothstep(.0,.039,abs(fb(uv*2.6+.45*crystals)-.47));
   float relief=.58+.73*crystals+.25*fleck-.21*vein-.29*smoothstep(.66,.9,fleck);
   c*=mix(.35+.66*relief,.93,smoothstep(.032,.17,length(fwidth(uv))));
   if(kind==36||kind==38||kind==12){
     float polished=smoothstep(.08,.54,crystals)*(.51+.49*fleck);
     float r=pow(1.-clamp(abs(dot(N,V)),.0,1.),3.);
     c+=vec3(.015,.014,.013)*(polished-.49)*(1.-smoothstep(.009,.055,length(fwidth(uv))));
     c+=sky(reflect(-V,N))*(.008+.075*r)*polished;
   }
   if(kind==36&&z>-.97&&y> -188.&&y< -131.&&P.x< -32.&&P.x> -37.){
     c*=vec3(.951,1.003,1.068)*(.95+.13*hash(vec2(floor(z*1.926),floor(y*.222))));
   }
 }
 if((kind==10||kind==27||kind==37||kind==38||kind==44)&&N.z>.78&&z<1.){
   float incidence=clamp(dot(N,V),.0,1.);
   bool stair=abs(P.x-2.)<9.28&&abs(y+416.)<9.28;
   bool colonnade=abs(P.x+34.75)<2.6&&y> -186.&&y< -131.;
   vec2 grid=stair?(q-vec2(2.,-416.))/.89:q/vec2(1.24,.82);
   if(colonnade)grid=(q-vec2(-36.675,-185.9))/vec2(.711,.753333);
   vec2 texel=max(fwidth(grid),vec2(.0001));vec2 tileID=floor(grid);
   vec2 f=fract(grid),edge=min(f,1.-f);
   float block=hash(tileID);
   vec2 line=1.-smoothstep(.004-texel*.58,.009+texel*.58,edge);
   float crack=(max(line.x,line.y))*(1.-smoothstep(.35,.85,length(texel)));
   if(kind==38&&stair)crack=0.;
   if(kind==44)crack*=.22;
   vec2 st=q+block*18.;
   float micro=n(st*77.)*.53+n(st*136.)*.47;
   float grit=mix(micro,.5,smoothstep(.021,.105,length(fwidth(q))));
   float mottling=fb(st*3.15+fb(st*7.25));
   float water=fb(q*.74+vec2(n(q*1.15),n(q*1.52))*.87)*.75+n(q*4.1)*.15+grit*.1;
   float pool=smoothstep(.484,.57,water+.065*(block-.5));
   float wetness=clamp(.19+.75*pool+.23*(block-.5),.04,1.);
   vec3 stoneCol=mix(vec3(.15,.155,.179),vec3(.242,.234,.218),block)*(.48+.59*mottling+.46*grit);
   if(kind==44)stoneCol*=vec3(1.2,.97,.7);
   vec3 ambience=lit?clamp(E,vec3(.018,.022,.034),vec3(2.)):vec3(.147,.181,.278);
   vec3 baseStone=stoneCol*ambience*(1.-.27*wetness);
   float outline=1.-smoothstep(.0,.018,min(edge.x,edge.y));
   float gleam=smoothstep(.87,.993,max(f.x,f.y))*(1.-smoothstep(.11,.32,length(texel)));
   vec3 tileLight=baseStone;
   if(abs(z-plane)<.84){
     vec2 displace=(vec2(n(st*15.),n(st*16.5))-.5)*.004+(vec2(n(q*1.6),n(q*2.3))-.5)*.011;
     vec3 light=refl(P,displace*(1.-.76*pool),mix(.009,.0015,pool));
     float fresnel=.068+.84*pow(1.-incidence,4.);
     float factor=clamp(.025+.42*wetness+fresnel*.43,.04,.78);
     if(colonnade)factor*=.46;
     if(stair&&z< -2.08)factor*=.29;
     tileLight=mix(baseStone,light,factor)+light*pool*.115;
   }
   tileLight+=vec3(.017,.017,.021)*gleam;
   float nearAmount=1.-smoothstep(32.,105.,cameraDist);
   c=mix(c,tileLight,(stair?.93:colonnade?.54:.68)*nearAmount);
   c*=(.81+.25*grit+.11*mottling)*(.95+.11*block)*(1.-.56*crack);
   c+=vec3(.007,.006,.005)*outline*gleam;
   vec2 jointFade=1.-smoothstep(vec2(.009),vec2(.027)+texel*.52,edge);
   vec2 sideSign=sign(.5-f);
   float lip=dot(jointFade,sideSign*vec2(.28,-.61))*(1.-smoothstep(.03,.14,length(texel)));
   c*=1.+lip*.45;
   if(colonnade){
     float falloff=exp(-sq((P.x+34.89)*1.89));
     float cone=exp(-sq((mod(y+185.9,4.52)-2.26)*.68));
     c+=vec3(.064,.043,.022)*falloff*cone*(.33+.67*wetness);
   }
   if(kind==27&&y< -80.&&y> -361.){
     float lamp=length(vec2(abs(P.x-2.)-16.,mod(y+192.+9.5,19.)-9.5));
     c+=vec3(.16,.087,.031)*exp(-sq(lamp*.32))*(.36+.73*wetness);
   }

 }
 // Reflection lobes for the library entrance and its two bronze lamp standards.
 if((kind==10||kind==27||kind==28)&&y< -21.&&y> -62.&&x<50.&&N.z>.78&&abs(plane)<.01){
    vec2 u=q*vec2(.68,1.32);
    float sand=n(q*84.);
    float relief=fb(u*1.75+vec2(.68*n(q*4.3),.64*n(q*3.1)));
    float wet=smoothstep(.38,.564,relief+.11*(sand-.5));
    vec2 waves=vec2(fb(q*vec2(2.,4.9)),fb(q*vec2(3.4,5.7)))-.5;
    vec2 micro=vec2(n(q*vec2(12.,23.)),n(q*vec2(17.,29.)))-.5;
    vec2 slope=(waves*.126+micro*.052)*(1.-.85*wet);
    vec2 delta=slope*vec2(.33,.66);
    vec3 incoming=refl(P,delta,.002+.009*(1.-wet));
    incoming+=refl(P,delta*.55+vec2(0.,.008),.012)*.48;
    incoming/=1.48;
    vec3 roughN=normalize(vec3(slope,1.));
    vec3 r=reflect(-V,roughN);
    float spec=0.;
    for(int i=-1;i<=1;++i){
        vec3 lamp=vec3(float(i)*19.38,-26.,8.93);
        if(i==0) lamp=vec3(0.,-4.,6.5);
        vec3 L=normalize(lamp-P);
        vec3 halfway=normalize(L+V);
        float pitch=dot(halfway,roughN);
        float a=i==0?.21:.19;
        float D=sq(a)/max(.00001,sq(1.-sq(pitch)*(1.-sq(a))));
        float stripe=dot(r.xy,L.xy)/max(.001,length(r.xy)*length(L.xy));
        float beam=exp(-max(0.,1.-stripe)*(i==0?42.:167.));
        spec+=D*(i==0?.032:.014)+beam*(i==0?.56:.54)*exp(-sq((y+32.)/10.6));
    }
    float door=exp(-sq(x/7.4)-sq((y+32.)/10.9));
    float lamp=exp(-sq((x-19.38)/4.)-sq((y+29.)/7.));
    vec3 light=vec3(.517,.325,.148)*(spec+door*.26+lamp*.52)*(.1+.9*wet)*(.57+.86*sand);
    vec3 stone=vec3(.024,.026,.044)*(.48+.46*relief+.35*sand);
    vec2 paving=q/vec2(1.36,.86);
    vec2 cell=abs(fract(paving)-.5);
    vec2 fw=min(fwidth(paving),vec2(.19));
    vec2 seam=smoothstep(.492-fw*.52,.50+fw*.52,cell);
    float line=max(seam.x,seam.y)*(1.-smoothstep(.04,.17,length(fw)));
    float fresnel=pow(1.-clamp(dot(N,V),.0,1.),4.);
    vec3 plaza=mix(stone,incoming,.034+.20*wet+.074*fresnel)+light;
    c=mix(c,plaza*(1.-.58*line),.95*smoothstep(-62.,-53.,y)*smoothstep(21.,24.,-y));
 }
 if(region==3&&kind==5){
   float edge=1.-smoothstep(5.5,8.,x);
   c=vec3(1.57,.996,.564)*(.56+.52*edge)*(.81+.2*smoothstep(4.7,9.,z));
 }
 if(kind==6)c*=vec3(1.,.91,.8);
 if(kind==2)c*=vec3(.64,.871,1.084);
 if(kind==1&&region==1)c*=vec3(.79,.706,.646);
 if(region==17&&kind==23)c*=.46;
 if(kind==23&&z>2.&&y< -60.&&abs(x-16.)<5.){
   float housing=.51+.63*exp(-sq((z-4.12)*3.));
   c=vec3(2.86,1.85,.94)*housing;
 }
 // Near vegetation, contact shade and moisture at the waterline.
 if(kind==45||kind==46){
  vec2 bark=vec2(P.x+P.y+.06*n(vec2(z,y)*2.),z);
  float furrows=fb(bark*vec2(37.,4.)+.78*fb(bark*4.));
  float whitewash=kind==46?1.-smoothstep(.116,.133,leafHeight+.027*fb(bark*13.)):0.;
  vec3 wood=mix(vec3(.135,.077,.042),vec3(.5,.484,.411),whitewash*(.69+.28*furrows));
  float lamp=exp(-sq((abs(P.x-2.)-16.)/6.2)-sq((z-1.8)/3.7));
  c=wood*(vec3(.136,.15,.193)+vec3(.226,.127,.051)*(lamp+.36*max(0.,-N.y)))
       *(.34+1.31*furrows)*(.36+.64*smoothstep(.0,.14,leafHeight));
 }
 if(kind==47||kind==48){
  vec3 outer=normalize(vec3(local.xy*1.4,local.z-.716));
  vec3 dir=normalize(vec3(-.51,.29,.83));
  float side=dot(outer,dir)*.5+.5;
  float tip=smoothstep(.42,1.06,leafHeight);
  float dapple=n(vec2(P.x+.5*z,P.y-.38*z)*1.57)+.32*n((P.xy+z)*6.1);
  float openSky=clamp(.21+.53*tip+.43*side+.65*(dapple-.67),.06,1.4);
  float lamp=exp(-sq((abs(P.x-2.)-16.)/6.2)-sq((z-2.3)/3.2));
  float bank=exp(-sq((P.x-10.)/6.)-sq((y+192.)/4.2)-sq((z-.19)/2.23));
  float light=lamp*.65+bank*.9;
  float back=pow(max(0.,dot(-V,dir)),3.);
  vec3 sun=vec3(.153,.213,.29)*openSky+vec3(.66,.38,.102)*(light*(.18+.77*dapple)+.53*tip*back);
  vec3 leaf=mix(tint,vec3(.095,.162,.047),.36*side);
  float shine=pow(abs(dot(N,normalize(V+dir))),12.);
  c=leaf*sun*(.28+1.53*tissue)*(.46+.79*dapple+.47*abs(N.z));
  c+=vec3(.026,.037,.047)*shine*openSky+vec3(.012,.016,.004)*tip*side*tissue*tissue;
  if(kind==48)c*=vec3(.53,.65,.74)*(.83+.25*n(q*7.+z));
 }
 if(kind==34&&region>=20){
   vec2 canopyUV=q+z*.83;
   float textureLeaf=n(canopyUV*8.)*.58+n(canopyUV*27.)*.42;
   c=mix(c,tint*vec3(.16,.21,.24)*(.31+1.14*textureLeaf)*(.34+lum),.71);
 }
 if(kind==49||kind==50||kind==26){
  float meadow=fb(q*.67+.42*n(q*2.));
  float straw=n(q*vec2(31.,57.));
  vec3 grass=mix(vec3(.036,.092,.043),vec3(.232,.276,.053),smoothstep(.24,.84,meadow));
  float lamp=exp(-sq((abs(P.x-2.)-16.)/5.3));
  float bank=exp(-sq((P.x-9.)/4.2)-sq((y+192.)/3.2));
  vec3 glow=vec3(.59,.32,.105)*(.67*bank+lamp*.31);
  if(kind==26){
    c=mix(c,grass*(vec3(.112,.158,.206)+glow),.54)*(.65+.49*meadow+.18*straw);
  }else{
    float h=kind==50?tissue:smoothstep(-1.39,-1.11,z);
    c=grass*(vec3(.131,.179,.233)+glow)*(.22+h*1.32)*(.63+.74*straw);
    c+=vec3(.075,.065,.019)*pow(h,4.)*(.27+bank);
  }
 }
 if(kind==26||kind==49||kind==50||(z<.3&&(kind==27||kind==10||kind==37)))
    c*=rootShade(q);
 if(kind==34&&region==11&&abs(q.x-2.)<11.&&y< -99.&&y> -191.){
   float h=smoothstep(-1.16,-.67,z);
   float glint=hash(floor((q+z)*56.));
   c=tint*mix(vec3(.039,.064,.082),vec3(.37,.335,.232),h)*(.61+glint*.74);
   c+=vec3(.021,.02,.006)*h;
 }
 if(kind==40&&abs(q.x-2.)<11.&&y< -99.&&y> -191.)
   c*=vec3(1.43,1.27,1.36);
 if((kind==36||kind==38||kind==43)&&abs(P.x-2.)<13.&&y< -97.&&y> -194.&&z<.48){
    vec2 strata=vec2(P.x+y,z+.066*y);
    float band=fb(strata*vec2(4.,24.)+n(q*4.));
    float grain=n(strata*92.);
    float stoneLight=.32+.77*max(dot(N,normalize(vec3(.18,-.41,.86))),.0);
    c=mix(c,tint*vec3(.218,.245,.327)*stoneLight*(.71+.51*grain),.83);
    float wet=1.-smoothstep(-1.16,-1.01,z+band*.032);
    float moss=smoothstep(.50,.74,fb(q*4.+z)*.78+.18*band+.13*N.z);
    c*=mix(vec3(.52,.58,.69),vec3(.98,.94,.86),band);
    c=mix(c,c*vec3(.51,.82,.36),moss);
    c+=sky(reflect(-V,N))*(.023+.05*wet)*smoothstep(.0,.51,N.z);
 }
 // Garden fixtures and flowers share a light field in world space.
 if(kind==52){
    float edge=.82+.21*abs(N.y);
    c=bud.x>.5?vec3(3.85,1.93,.65)*edge*(.62+.42*bud.y):
      vec3(.018,.019,.022)*(.49+.86*lum)+vec3(.141,.081,.035)*max(N.z,.0);
 }
 if(abs(P.x-2.)<14.&&y< -97.&&y> -194.&&z<1.4){
    vec3 toLamp=vec3(abs(P.x-2.)-9.74,mod(y+104.5+5.12,10.24)-5.12,z+.57);
    vec3 gardenLamp=vec3(abs(P.x-8.79)-2.85,y+190.92,z+.735);
    if(dot(gardenLamp,gardenLamp)<dot(toLamp,toLamp)) toLamp=gardenLamp;
    float l=dot(toLamp,toLamp);
    float pool=1./(1.+2.17*l)*exp(-.091*l);
    float bounce=exp(-sq((y+190.3)/3.)-sq((P.x-7.6)/3.7));
    float wetRim=pow(1.-min(abs(dot(V,N)),1.),3.);
    if(kind==51){
        vec3 col=bud.x<.5?vec3(.099,.193,.044):bud.x<1.5?vec3(.615,.48,.217):
            mix(vec3(.233,.106,.54),vec3(.87,.555,.61),clamp((bud.x-2.)*1.74,.0,1.));
        float fiber=.44+.74*bud.y;
        c=col*(vec3(.264,.287,.419)+vec3(1.7,.92,.32)*(pool+.18*bounce))*fiber*(.68+.64*abs(N.z));
        if(bud.x<.5)c*=.54;
    }
    if(kind==34||kind==40||kind==50||kind==49||kind==26){
        c+=vec3(.218,.112,.021)*(.24+.94*smoothstep(-1.19,-.53,z))*(pool+.19*bounce);
    }
    if(kind==36||kind==38||kind==43){
        float edge=smoothstep(-1.15,-1.04,z);
        vec2 uv=vec2(P.x+.83*y,z-.08*P.x);
        float strata=fb(uv*vec2(3.8,23.)+.34*n(q*4.1));
        float stone=n(uv*62.);
        float lichen=smoothstep(.52,.78,fb(uv*7.+strata*.52)+N.z*.13);
        float brdf=pow(max(.0,dot(N,normalize(V-normalize(toLamp+vec3(.001))))),22.);
        c=c*(.81+.7*strata+.28*stone)*mix(vec3(1.),vec3(.7,1.16,.54),lichen);
        c+=vec3(.26,.139,.052)*(pool+.42*bounce)*(.036+max(0.,dot(N,-normalize(toLamp)))*.92+brdf);
        c+=vec3(.072,.085,.11)*wetRim*(.22+.62*stone);
        c*=.42+.58*edge;
    }
    if(kind==35&&plane> -399.){
        vec2 w=q*vec2(1.1,3.2);
        float swell=sin(w.y*1.9+.91*sin(w.x*2.)+4.3*fb(w*.71))+.45*sin(5.2*w.y-w.x*.47);
        vec2 chop=vec2(n(q*vec2(4.4,13.6)),n(q*vec2(3.1,24.3)))-.5;
        vec2 warp=vec2(.00094*swell+.0026*chop.x,.0018*swell+.012*chop.y);
        vec3 surface=refl(P,warp,.0011);
        float fresnel=pow(1.-abs(V.z),3.);
        c=mix(c,surface*vec3(.92,.89,.87)*(.43+.54*fresnel),.57);
        c+=vec3(.127,.061,.014)*pool*(.64+swell*.26);
    }
 }
 // Warm Spill from the nearest walkway standard, attenuated in world space.
 if(y< -73.&&y> -360.&&abs(P.x-2.)<38.&&z<14.){
    vec3 d=vec3(abs(P.x-2.)-16.,mod(y+192.+9.5,19.)-9.5,z-4.18);
    float radiation=exp(-dot(d,d)/31.)/(.48+dot(d,d)*.056);
    if(kind==47||kind==48||kind==45||kind==46){
        float back=.18+.82*max(.0,dot(N,-normalize(d)));
        c+=vec3(.128,.063,.008)*radiation*(.44+back)*tissue;
    }
    if(kind==27||kind==26||kind==50||kind==44){
        float dist=length(d.xy);
        float occlusion=smoothstep(.16,.61,dist);
        c=(c+vec3(.19,.086,.028)*radiation)*(.38+.62*occlusion);
    }
 }
 if(kind==47||kind==48){
   float litTip=pow(max(.0,dot(N,normalize(vec3(.49,-.63,.63)))),3.);
   float gap=smoothstep(.39,.98,leafHeight);
   float tipLight=(.17+.91*gap)*(.047+.66*litTip)*tissue;
   c=c*vec3(.96,.91,.94)+vec3(.057,.029,.008)*tipLight;
 }
 if(kind==25||kind==1){
   float corner=exp(-sq((P.x-39.)/4.3)-sq((y+219.4)/6.));
   float floorGlow=exp(-sq((z-1.2)/3.));
   c+=vec3(.164,.043,.013)*corner*floorGlow;
 }
 // A little more sky at glancing angles and a different reflection per pane.
 if(kind==2||kind==21||kind==22||kind==39){
   vec2 panel=floor(vec2((P.x+y)*.47,z*.44));
   vec3 ray=reflect(-V,N);
   ray.z+=.024*(hash(panel)-.5);
   float top=smoothstep(-.4,.51,ray.z);
   float f=.11+.22*pow(max(0.,1.-abs(dot(N,V))),3.);
   float skyLight=kind==2?.84:kind==39?.28:.68;
   c+=sky(ray)*skyLight*f*top;
 }
 if(kind==2){
    float rooms=.41+.59*hash(floor(vec2(P.x*.157,(z-.6)*.269)));
    c*=vec3(.87,.97,1.01)*(.814+.24*rooms);
 }
 if(kind==6&&region==4) c*=vec3(1.26,1.12,.94);
 if(kind==23&&z>2.&&y< -60.&&abs(x-16.)<5.)c*=vec3(1.38,1.13,.84);
 if(region==11&&P.x>29.&&P.x<38.1&&abs(y+143.24)<7.58&&z<3.65){
    float u=y+143.24-.008*(P.x-37.);
    float fixture=mod(u+1.23,2.46)-1.23;
    if(kind==22&&P.x>36.8&&abs(N.x)>.6&&z<2.73&&V.x<-.03){
        vec3 inside=lobby(P,-V);
        float f=.24+.62*pow(1.-min(1.,abs(dot(V,N))),3.);
        vec3 outside=texture(streetProbe,envUV(reflect(-V,N)),.4).rgb;
        c=inside*vec3(.54,.63,.79)*(1.-f)+c*.37+outside*f*.55;
        float band=1.-smoothstep(.064,.070,abs(z-.455));
        float stripe=1.-smoothstep(.007,.012,abs(z-.565));
        if(abs(u)<5.2)c=mix(c,vec3(.395,.373,.315),.48*band+.56*stripe);
        c*=.54+.46*smoothstep(-.73,-.25,z);
    }
    if(kind==0&&z>2.45&&P.x>=34.25&&P.x<37.51){
        float trim=1.-smoothstep(.012,.026,abs(z-2.85));
        c=vec3(.024,.019,.016)*(.67+.26*n(vec2(u*16.,z*6.)));
        if(abs(N.z)>.7){
            vec2 d=vec2(P.x-35.44,fixture);
            float r=length(d);
            float fin=smoothstep(.35,.44,abs(fract(P.x*9.)-.5));
            c+=vec3(.145,.075,.032)*(.64+.37*cos(u*2.56))*(1.-.71*fin);
            c+=vec3(1.,.574,.249)*(.48*exp(-sq(r*2.34))+2.73*(1.-smoothstep(.11,.123,r)));
        }else c+=vec3(.73,.394,.13)*trim;
    }
    if(kind==28 && N.z>.7&&P.x>30.3){
        vec2 stone=vec2((P.x-30.33)/.82,u/1.23);
        vec2 gap=abs(fract(stone)-.5);
        vec2 fw=min(vec2(.2),fwidth(stone));
        vec2 borders=smoothstep(.493-fw*.5,.5+fw*.5,gap);
        float joint=max(borders.x,borders.y);
        float tile=hash(floor(stone));
        float pool=exp(-sq((P.x-35.56)*.84)-sq(fixture*1.14));
        float rim=exp(-sq((P.x-36.9)*1.96));
        c=(c*.58+vec3(.131,.078,.033)*pool+vec3(.08,.038,.012)*rim)*(.69+.42*tile)*(1.-joint*.57);
        c*=.41+.59*smoothstep(.02,.45,37.-P.x);
    }
    if(kind==30&&z<1.1)c+=vec3(.17,.105,.044)*pow(abs(N.x),6.);
 }
 if(kind==36&&abs(P.x+34.73)<2.9&&y< -131.&&y> -186.){
    float spill=exp(-sq((mod(y+185.9,4.52)-2.26)*.76)-sq((z-1.64)*.51));
    c+=vec3(.057,.031,.012)*spill*(.39+.61*abs(N.y));
    c*=.68+.32*smoothstep(-1.15,-.42,z);
 }
 // Low-lying haze across the campus. The falloff weakens in the aerial view.
 float aerial=1./(1.+.00013*uCamDesk.z*uCamDesk.z);
 float mist=aerial*(1.-exp(-.00166*max(cameraDist-14.,0.)))*exp(-max(0.,z-1.)*.064);
 float west=pow(max(0.,dot(-V,normalize(vec3(.77,-.62,.05)))),3.);
 c=mix(c,vec3(.128,.154,.218)+vec3(.204,.059,.008)*west,.78*mist);
 c=mix(c,vec3(.076,.097,.146),1.-exp(-.00000156/(1.+.000067*uCamDesk.z*uCamDesk.z)*max(0.,length(uCamDesk-P)-61.)*max(0.,length(uCamDesk-P)-61.)));
 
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

 
}
`;

const HD_SKY_VERT=`precision highp float;
in vec3 position;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
out vec3 vDir;
void main(){
 vDir=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const HD_SKY_FRAG=`precision highp float;
uniform float uDayMix;
out vec4 result;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n(vec2 x){vec2 a=floor(x),b=fract(x);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
float fb(vec2 x){return n(x)*.5+n(x*2.21)*.25+n(x*4.3)*.125+n(x*9.12)*.083+n(x*18.6)*.042;}
uniform sampler2D skyTex;uniform float useBaked;
vec3 sky(vec3 d){
 // One panorama and one atmospheric model for the sky, glazing and mirror cameras.
 float h=clamp(d.z,-.9999,.9999);
 vec2 uv=vec2(.45+atan(d.y,d.x)*.159155,.5+asin(h)*.31831);
 vec3 clouds=textureLod(skyTex,uv,.24).rgb;
 float density=dot(clouds,vec3(.27,.56,.17));
 float sun=pow(max(0.,dot(d,normalize(vec3(.79,-.62,.067)))),6.);
 float low=exp(-max(0.,h)*6.8);
 float ray=pow(max(0.,1.-abs(h-.083)),14.);
 float relief=clamp(.48+2.06*(density-.34),.1,1.73);
 vec3 zenith=vec3(.023,.048,.127)+vec3(.102,.126,.226)*exp(-max(0.,h)*2.7);
 vec3 haze=vec3(.266,.108,.033)*low+vec3(.776,.289,.063)*sun*ray;
 vec3 blue=zenith*mix(.34,1.28,relief)+clouds*vec3(.036,.048,.077);
 vec3 light=blue+haze*(.19+relief*1.17);
 vec3 base=vec3(.086,.096,.151);
 return mix(base,mix(clouds*vec3(.44,.545,.84),light,useBaked),smoothstep(-.096,.045,h));
}


in vec3 vDir;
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
}
`;

// Exact port of foot.hpp Ground spatial grid in Desktop (dx, dy, dz) coords
const hdGround={
 nx:248, ny:360, radius:0.32,
 gridF:null, gridW:null,
 // Typed-array packed storage for low memory & GC overhead
 fA:null, fU:null, fV:null, fInv:null, fFlags:null, fCount:0,
 wA:null, wD:null, wInv:null, wLo:null, wHi:null, wReach:null, wCount:0,
 _fCap:140000, _wCap:420000,
 init(){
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
 },
 col(x){return Math.floor((x+656)*.25)},
 row(y){return Math.floor((y+808)*.25)},
 _idx(x0,y0,x1,y1,isFloor,id){
  const c0=Math.max(0,this.col(x0)),c1=Math.min(this.nx-1,this.col(x1));
  const r0=Math.max(0,this.row(y0)),r1=Math.min(this.ny-1,this.row(y1));
  const g=isFloor?this.gridF:this.gridW;
  for(let y=r0;y<=r1;y++){
   const base=y*this.nx;
   for(let x=c0;x<=c1;x++){
    let arr=g[base+x];
    if(!arr)g[base+x]=arr=[];
    arr.push(id);
   }
  }
 },
 addWall(ax,ay,bx,by,lo,hi,extra=0){
  const id=this.wCount;
  if(id>=this._wCap)return;
  const r=this.radius+extra,dx=bx-ax,dy=by-ay,inv=1/Math.max(1e-6,dx*dx+dy*dy);
  this.wA[id*2]=ax; this.wA[id*2+1]=ay;
  this.wD[id*2]=dx; this.wD[id*2+1]=dy;
  this.wInv[id]=inv; this.wLo[id]=lo; this.wHi[id]=hi; this.wReach[id]=r*r;
  this.wCount=id+1;
  this._idx(Math.min(ax,bx)-r,Math.min(ay,by)-r,Math.max(ax,bx)+r,Math.max(ay,by)+r,false,id);
 },
 collectBatch(qpos,cnt,mn,sp,reg,kind){
  if(reg>=20||kind===32||kind===34||kind===40||kind===49||kind===3||kind===23)return;
  const water=kind===35||kind===29;
  const terrain=kind===26||kind===27||kind===10||kind===37||kind===44;
  const mx=mn[0],my=mn[1],mz=mn[2],sx=sp[0]/65535,sy=sp[1]/65535,sz=sp[2]/65535;
  const flags=(water?1:0)|(terrain?2:0);
  for(let j=0;j+2<cnt;j+=3){
   const i0=j*3,i1=(j+1)*3,i2=(j+2)*3;
   const ax=mx+qpos[i0]*sx,ay=my+qpos[i0+1]*sy,az=mz+qpos[i0+2]*sz;
   const bx=mx+qpos[i1]*sx,by=my+qpos[i1+1]*sy,bz=mz+qpos[i1+2]*sz;
   const cx=mx+qpos[i2]*sx,cy=my+qpos[i2+1]*sy,cz=mz+qpos[i2+2]*sz;
   const lo=Math.min(az,bz,cz),hi=Math.max(az,bz,cz);
   if(lo>7||hi<-7)continue;
   const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   const nxy2=nx*nx+ny*ny;
   if(Math.abs(nz)>1e-5&&nz*nz>=1.8*nxy2){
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
   }else if(!water&&hi-lo>0.14&&nxy2>1e-6){
    const su=ux*ux+uy*uy,sv=vx*vx+vy*vy,cbx=cx-bx,cby=cy-by,sc=cbx*cbx+cby*cby;
    if(su>=sv&&su>=sc)this.addWall(ax,ay,bx,by,lo,hi);
    else if(sv>=sc)this.addWall(ax,ay,cx,cy,lo,hi);
    else this.addWall(bx,by,cx,cy,lo,hi);
   }
  }
 },
 // Stand check in Desktop coords (dx, dy, refZ) -> returns floor Z or null
 standDesk(px,py,refZ=0,spawn=false,extraR=0,isCam=false){
  const cx=this.col(px),cy=this.row(py);
  if(cx<0||cx>=this.nx||cy<0||cy>=this.ny)return null;
  const idx=cy*this.nx+cx;
  const fls=this.gridF[idx];
  let floor=-99,water=-99,ceiling=99;
  if(fls){
   for(let k=0;k<fls.length;k++){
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
   }
  }
  if(!isCam){
   if(floor<-8||floor<=water+0.03)return null;
   if(!spawn&&(floor<refZ-0.95||ceiling<floor+1.65))return null;
  }else if(floor<-8){
   floor=refZ;
  }
  const wls=this.gridW[idx];
  if(wls){
   for(let k=0;k<wls.length;k++){
    const id=wls[k];
    const lo=this.wLo[id],hi=this.wHi[id];
    if(isCam?(hi<=refZ+0.35||lo>=refZ+1.6):(hi<=floor+0.35||lo>=floor+1.75))continue;
    const ax=this.wA[id*2],ay=this.wA[id*2+1],dx=this.wD[id*2],dy=this.wD[id*2+1];
    const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)*this.wInv[id]));
    const ex=px-(ax+dx*t),ey=py-(ay+dy*t);
    let reach=this.wReach[id];
    if(extraR>0){const rr=Math.sqrt(reach)+extraR;reach=rr*rr}
    if(ex*ex+ey*ey<reach)return null;
   }
  }
  return floor;
 },
 // Web-coordinate helpers: wx = -dy - 336, wz = -dx -> dx = -wz, dy = -(wx + 336)
 heightAt(wx,wz,refY=0){
  const dx=-wz,dy=-(wx+336);
  const cx=this.col(dx),cy=this.row(dy);
  if(cx<0||cx>=this.nx||cy<0||cy>=this.ny)return refY;
  const fls=this.gridF[cy*this.nx+cx];
  if(!fls)return refY;
  let best=-99,any=-99;
  for(let k=0;k<fls.length;k++){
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
  }
  return best>-8?best:(any>-8?any:refY);
 },
 freeWeb(wx,wz,r=0.33,isCam=false,refY=0){
  const dx=-wz,dy=-(wx+336);
  const extra=Math.max(0,r-0.32);
  const z=this.standDesk(dx,dy,refY,false,extra,isCam);
  return z!==null;
 },
 placeWeb(wx,wz){
  const ox=-wz,oy=-(wx+336);
  for(let ring=0;ring<=48;ring++){
   const cnt=Math.max(1,ring*8);
   for(let i=0;i<cnt;i++){
    const a=i*Math.PI*2/cnt,qx=ox+Math.cos(a)*ring*0.5,qy=oy+Math.sin(a)*ring*0.5;
    const z1=this.standDesk(qx,qy,0,true);
    if(z1!==null&&this.standDesk(qx,qy,z1,false)!==null){
     return {x:-qy-336,y:z1,z:-qx};
    }
   }
  }
  return null;
 }
};

const hdWorld={
 root:null, skyMesh:null, mapImg:null, ready:false,
 mats:[], uniforms:null, mirrorRT:null, mirrorCam:null,
 mapBounds:{x0:-780,x1:420,z0:-310,z1:530},
 async load(scene,T,touch,setLoadP){
  const texL=new T.TextureLoader();
  const loadT=(url,flipY=true,srgb=false)=>new Promise((res,rej)=>texL.load(url,t=>{
   t.flipY=flipY;
   t.wrapS=t.wrapT=T.RepeatWrapping;
   t.minFilter=T.LinearMipmapLinearFilter;
   t.magFilter=T.LinearFilter;
   t.generateMipmaps=true;
   if(srgb)t.colorSpace=T.SRGBColorSpace;
   t.needsUpdate=true;
   res(t);
  },undefined,rej));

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
  const r=await fetch('__HD_BIN__',{cache:'force-cache'});
  if(!r.ok)throw Error('HD '+r.status);
  const totalBytes=__HD_BIN_BYTES__;
  let buf;
  if(r.body&&r.body.getReader){
   const rd=r.body.getReader(),chunks=[];let got=0;
   const lines=[
    [10,'搬运图书馆、曲水映馆与经管钟楼…'],
    [35,'烘焙校园全局光影与林荫道…'],
    [55,'栽种 1,985 棵梧桐、云杉与水岸花境…']
   ];
   for(;;){
    const {done,value}=await rd.read();
    if(done)break;
    chunks.push(value);got+=value.byteLength;
    const ratio=Math.min(1,got/totalBytes),p=10+ratio*54;
    let line=lines[0][1];for(const it of lines)if(p>=it[0])line=it[1];
    const mb=(ratio*__HD_TOTAL_MB__).toFixed(1);
    setLoadP(p,'下载高清校园 '+mb+' / __HD_TOTAL_MB__ MB',line);
   }
   const u8=new Uint8Array(got);let pos=0;
   for(const c of chunks){u8.set(c,pos);pos+=c.byteLength}
   buf=u8.buffer;
  }else{
   buf=await r.arrayBuffer();
  }

  setLoadP(66,'正在加载烘焙光影与天空贴图','点亮净月暮色与湖面倒影…');
  const [skyTex,libTex,alleyTex,streetTex,irTex,foliageTex,rootTex]=await texPromise;
  // Clamp rootMap & irradiance to edge
  for(const t of [irTex,rootTex,foliageTex]){t.wrapS=t.wrapT=T.ClampToEdgeWrapping}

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
  const shared={
   skyTex:{value:skyTex},
   libraryProbe:{value:libTex},
   alleyProbe:{value:alleyTex},
   streetProbe:{value:streetTex},
   bakedLight:{value:irTex},
   mirrorMap:{value:skyTex},
   foliageTex:{value:foliageTex},
   rootMap:{value:rootTex},
   useBaked:{value:1.0},
   uCamDesk:{value:new T.Vector3()},
   uDayMix:{value:0.0},
   uRainWet:{value:0.0},
   uClay:{value:0},
   pickMode:{value:0},
   objectID:{value:0.0},
   wire:{value:0},
   size:{value:new T.Vector2(innerWidth,innerHeight)},
   cut:{value:-1000.0},
   plane:{value:-400.0},
   projection:{value:new T.Matrix4()},
  };
  this.uniforms=shared;

  // Sky sphere in Desktop coordinates (parented to root or updated to cam pos)
  const skyMat=new T.RawShaderMaterial({
   glslVersion:T.GLSL3,
   vertexShader:HD_SKY_VERT,
   fragmentShader:HD_SKY_FRAG,
   uniforms:{skyTex:shared.skyTex,useBaked:shared.useBaked,uDayMix:shared.uDayMix},
   side:T.BackSide,depthWrite:false,depthTest:false
  });
  const skySphere=new T.Mesh(new T.SphereGeometry(2200,32,20),skyMat);
  skySphere.renderOrder=-100;
  skySphere.frustumCulled=false;
  // Rotate sphere so its local coords match Desktop Z-up
  skySphere.matrixAutoUpdate=false;
  scene.add(skySphere);
  this.skyMesh=skySphere;

  // Build collision & meshes in chunks
  hdGround.init();
  for(const grp of meta.trees){
   for(const t of grp){
    const th=t[3],extra=Math.max(0.07,Math.min(0.28,th*0.022));
    hdGround.addWall(t[0],t[1],t[0],t[1],t[2],t[2]+th,extra);
   }
  }

  const batches=meta.batches;
  const treeInstCache=new Map();
  for(let i=0;i<batches.length;i++){
   if(i>0&&i%24===0){
    setLoadP(68+(i/batches.length)*24,'正在构建高清校园建筑','搭建 366 组建筑、植被与地形碰撞…');
    await new Promise(res=>requestAnimationFrame(res));
   }
   const b=batches[i];
   const qpos=new Uint16Array(buf,binOff+b.posOff,b.cnt*3);
   // Collect ground & wall collision directly from quantized vertices
   hdGround.collectBatch(qpos,b.cnt,b.min,b.span,b.reg,b.kind);

   const isInst=b.reg>=20;
   const g=isInst?new T.InstancedBufferGeometry():new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(qpos,3,true));
   if(b.uv){
    const quv=new Uint16Array(buf,binOff+b.uvOff,b.cnt*2);
    g.setAttribute('uv',new T.BufferAttribute(quv,2,true));
   }
   if(b.sprig){
    const qsp=new Uint16Array(buf,binOff+b.sprigOff,b.cnt*2);
    g.setAttribute('sprig',new T.BufferAttribute(qsp,2,true));
   }
   if(isInst){
    const ti=b.reg-20;
    const tList=meta.trees[ti]||[];
    if(!tList.length)continue;
    let cached=treeInstCache.get(ti);
    if(!cached){
     const tArr=new Float32Array(tList.length*4),yArr=new Float32Array(tList.length);
     for(let k=0;k<tList.length;k++){
      tArr[k*4]=tList[k][0];tArr[k*4+1]=tList[k][1];tArr[k*4+2]=tList[k][2];tArr[k*4+3]=tList[k][3];
      yArr[k]=tList[k][4];
     }
     cached={tree:new T.InstancedBufferAttribute(tArr,4),yaw:new T.InstancedBufferAttribute(yArr,1),count:tList.length};
     treeInstCache.set(ti,cached);
    }
    g.setAttribute('tree',cached.tree);
    g.setAttribute('yaw',cached.yaw);
    g.instanceCount=cached.count;
   }
   const mat=new T.RawShaderMaterial({
    glslVersion:T.GLSL3,
    vertexShader:HD_VERT,
    fragmentShader:HD_FRAG,
    uniforms:{
     ...shared,
     uMin:{value:new T.Vector3(...b.min)},
     uSpan:{value:new T.Vector3(...b.span)},
     tint:{value:new T.Vector3(...b.tint)},
     opacity:{value:b.op},
     kind:{value:b.kind},
     region:{value:b.reg},
     instanced:{value:isInst?1:0},
     hasUV:{value:b.uv?1:0},
    },
    transparent:b.op<0.999,
    depthWrite:b.op>=0.999,
    side:T.DoubleSide,
   });
   const m=new T.Mesh(g,mat);
   m.frustumCulled=false;
   if(b.op<0.999)m.renderOrder=10;
   root.add(m);
   this.mats.push(mat);
  }

  this.ready=true;
  return true;
 },
 update(cam,period,dusk,rainWet,whiteMode,skyMode){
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
  if(this.skyMesh){
   this.skyMesh.visible=!skyMode;
   this.skyMesh.matrix.set(
    0,-1,0,cp.x,
    0,0,1,cp.y,
    -1,0,0,cp.z,
    0,0,0,1
   );
   this.skyMesh.matrixWorldNeedsUpdate=true;
  }
 }
};
