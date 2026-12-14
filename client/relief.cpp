// Jingyue / Relief — a subtractive-looking, positive geometry frieze.
// C++17, standard library only. No photo reader, raster, texture or graphics library.
// Build: c++ -O2 -std=c++17 relief.cpp -o relief && ./relief > relief.obj
// Local axes: x points right, y points down, z comes toward you. The placement
// in build.py reverses handedness; the triangle winding accounts for that.
#include <cmath>
#include <iostream>
#include <vector>
#include <array>
#include <algorithm>
#include <string>
#include <cassert>
#include <iomanip>
#include <map>
using namespace std;
constexpr double pi=3.141592653589793;
struct V{
 double x,y,z;
 V operator+(V a)const{return{x+a.x,y+a.y,z+a.z};}
 V operator-(V a)const{return{x-a.x,y-a.y,z-a.z};}
 V operator*(double k)const{return{x*k,y*k,z*k};}
};
V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
double dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
double length(V p){return sqrt(dot(p,p));}
V unit(V a){return a*(1/max(length(a),1.e-9));}
struct Mesh{vector<V> p;vector<array<int,3>> f;};
map<string,Mesh> art;
string object="back";
enum C{stone,robe,shade,light,dark,hair,ground};
const char* mat[]={"Ivory","Robe","Dove","Alba","Deep","Tress","Wall"};
Mesh& target(C c){return art[object+"."+mat[c]];}
// A watertight indexed tube through the centres of the supplied ellipses.
// A ring is reused by both adjacent strips, with wrapped seam and end caps.
template<class F>void surface(C c,int rows,int cols,F point){
 auto& m=target(c);int base=int(m.p.size());
 for(int i=0;i<rows;i++)for(int j=0;j<cols;j++){
  m.p.push_back(point(i,2*pi*j/cols));
  if(i){int n=base+i*cols+j,k=base+i*cols+(j+1)%cols;
   m.f.push_back({n-cols,k-cols,k});m.f.push_back({k,n,n-cols});}
 }
 int b=base+(rows-1)*cols;
 for(int j=2;j<cols;j++){
  m.f.push_back({base,base+j,base+j-1});m.f.push_back({b,b+j-1,b+j});
 }
}
void oval(C c,V o,double x,double y,double z,double a=0,double b=0,int n=12){
 surface(c,n/2+2,n,[&](int i,double u){
  double v=pi*((i+.015)/(n/2+1+.03)-.5);
  double X=x*cos(u)*cos(v),Y=y*sin(v),Z=z*sin(u)*cos(v);
  double A=X*cos(a)-Y*sin(a),B=X*sin(a)+Y*cos(a);
  return o+V{A*cos(b)+Z*sin(b),B,Z*cos(b)-A*sin(b)};
 });
}
struct Slice{V p;double r;};
void tube(C c,vector<Slice> a,int n=8){
 V axis{1,0,0},bin{0,0,1};
 surface(c,(int)a.size(),n,[&](int i,double u){
  if(u==0){
   V t=unit(a[min(i+1,(int)a.size()-1)].p-a[max(i-1,0)].p);
   V v=axis-t*dot(axis,t);if(length(v)<.1)v=V{0,0,1}-t*t.z;
   if(length(v)<.1)v=V{0,1,0}-t*t.y;
   axis=unit(v);bin=cross(axis,t);
  }
  return a[i].p+(axis*cos(u)+bin*sin(u))*a[i].r;
 });
}
void arc(C c,V p,V q,V r,double a,double b,double d,int segments=7,int n=7){
 vector<Slice> s;
 for(int i=0;i<=segments;i++){
  double t=double(i)/segments,k=1-t;
  s.push_back({p*(k*k)+q*(2*t*k)+r*(t*t),a*k*k+2*k*t*b+d*t*t});
 }
 tube(c,s,n);
}
struct Level{double y,x,z,w,r;};
void cloth(C c,vector<Level> a,double pleats,double depth,double turn=0){
 // Uneven flutes and converging pleats originate in each individual garment.
 surface(c,(int)a.size()*3-2,51,[&](int i,double u){
  int m=min((int)a.size()-2,i/3);double blend=i/3.-m;
  auto src=a[m],next=a[m+1];auto lerp=[&](double x,double y){return x+(y-x)*blend;};
  Level s={lerp(src.y,next.y),lerp(src.x,next.x),lerp(src.z,next.z),lerp(src.w,next.w),lerp(src.r,next.r)};
  double t=double(i)/(3*(a.size()-1)),p=u*pleats+turn*t+1.18*sin(u*2+t*2)+.38*cos(u*3);
  double k=depth*(.63*cos(p)+.28*cos(p*2)+.18*sin(4*u-t*2))*(.43+.57*t)+1.82*sin(t*9+3*u+.187*s.x);
  return V{s.x+cos(u)*(s.w+k*.48),s.y,s.z+sin(u)*(s.r+k)};
 });
}
void head(double x,double y,double z,double h,double theta,int style){
 h*=1.064; double tilt=x<135?-.273:(x>500&&x<540?-.469:(x>175&&x<198?.383:theta*.139));
 // A tapered mandible, bridge, lip, eyelids, brow and helix are separate solids.
 auto p=[&](double u,double v,double f){double A=u*cos(theta)+f*sin(theta);return V{x+h*(A*cos(tilt)-v*sin(tilt)),y+h*(v*cos(tilt)+A*sin(tilt)),z+h*(f*cos(theta)-u*sin(theta))};};
 auto e=[&](C c,double u,double v,double f,double w,double a,double r,double rot=0,int n=12){
   oval(c,p(u,v,f),w*h,a*h,r*h,rot,theta,n);};
 surface(stone,16,24,[&](int i,double t){
 double Y=i/15.*1.949-.953,w=sqrt(max(.001,1.-Y*Y))*(.771-.107*max(0.,Y));
 double u=w*cos(t),F=w*sin(t)+.038+.218*max(0.,Y);
 return p(u,Y,F);
 });
 e(stone,0,-.06,0,.688,.902,.749,0,18);
 e(stone,0,.31,.137,.664,.659,.631,0,16);
 e(stone,0,.686,.374,.413,.308,.389);
 e(hair,0,-.404,-.114,.816,.699,.792,.012,16);
 for(int i:{-1,1}){
  e(stone,.713*i,.096,-.025,.148,.224,.148);
  e(shade,.759*i,.088,.024,.117,.147,.112);
  e(stone,.333*i,.226,.498,.282,.23,.216);
  e(shade,.286*i,.029,.693,.182,.084,.055,i*.044);
  e(light,.293*i,.039,.73,.119,.051,.034,i*.032);
  arc(robe,p(i*.079,-.064,.764),p(i*.271,-.159,.841),p(i*.499,-.095,.568),.042*h,.091*h,.024*h,5);
 }
 e(light,0,.22,.764,.083,.244,.122);
 e(stone,0,.352,.823,.115,.09,.099);
 e(robe,0,.559,.739,.212,.055,.059);e(dark,0,.588,.77,.154,.012,.026);
 e(stone,0,.638,.718,.172,.06,.053);
 for(int k=0;k<9;k++){
  double t=.12+pi*k/10;
  arc(hair,p(.63*cos(t),-.75,-.37),p(.836*cos(t),-1.162,.854*sin(t)),p(.676*cos(t),-.441-.099*sin(t*3+x),.674*sin(t)),.098*h,.167*h,.029*h,5,7);
 }
 if(style==1){
  e(hair,0,-.59,-.72,.501,.392,.475);
  for(int i=-2;i<3;i++)arc(hair,p(i*.095,-.79,-.673),p(i*.22,.41,-1.131),p(i*.186,1.3,-.926),.18*h,.267*h,.026*h,7);
 }
 if(style==2){
  for(int k=0;k<5;k++)arc(robe,p(.156*k-.31,.598,.561),p(.129*k-.26,.944,.72),p(.091*k-.212,1.23,.409),.12*h,.163*h,.012*h,6);
 }
}
void hand(V wrist,V tip,double s){
 V a=unit(tip-wrist),b=unit(cross(a,{0,0,1})),m=wrist+(tip-wrist)*.49;
 tube(stone,{{wrist,2.85*s},{m,3.25*s},{m+a*2,2.991*s}},10);
 for(int i=-2;i<2;i++)arc(light,m+b*((i+.5)*1.39*s),tip+b*(i*1.31*s)+V{0,0,2},tip+b*((i+.42)*1.27*s)+a*(2-abs(i)),.817*s,.84*s,.567*s,4,6);
 arc(stone,wrist,m+b*(4*s)+V{0,0,4},m+b*(5*s)+a*(2*s),2*s,1.7*s,1.0*s,5,6);
}
void sleeve(V a,V elbow,V wrist,V fingertips,double s=1){
 V n=unit(wrist-elbow);
 tube(robe,{{a,8.1*s},{a*.7+elbow*.3,10*s},{elbow,8.4*s},{elbow+n*4,7.7*s},{wrist-n*4,6.47*s},{wrist,6.55*s}},13);
 oval(robe,elbow,8.678*s,8.5*s,8.5*s);
 arc(light,a+V{0,0,6*s},elbow+V{0,0,13*s},wrist+V{0,0,5*s},.7*s,2.4*s,.4*s,8);
 arc(robe,elbow+V{0,-4,6*s},elbow+V{0,4,9*s},wrist+V{0,2,6*s},1.5*s,1.7*s,.79*s);
 tube(light,{{wrist-n*4,6.73*s},{wrist-n*2,6.892*s},{wrist,6.44*s}},15);
 hand(wrist,fingertips,s);
}
void scroll(V a,V b,double w){
 tube(robe,{{a,w},{b,w}},11);
 for(V v:{a,b})oval(light,v,w+.31,w+.31,w+.31);
}
void book(double x,double y,double z,double angle,double w){
 V a{cos(angle),sin(angle),0},b{-sin(angle),cos(angle),0},o{x,y,z};
 for(int s:{-1,1}){
  V p=o+a*(w*s)+b*-.31*w;
  for(int i=0;i<5;i++){
   V d=b*(i*.736);arc(i==4?hair:light,o+d,o+d+a*(w*.65*s)-b*(.421*w),p+d,1.289,1.29,1.05,5,6);
  }
 }
}
void assembly(){
 // Group 01: a wind-swept robe, rising arm and rear ribbons.
 object="01_wind";
 cloth(robe,{{211,108,12,20,6},{219,116,16,27,9},{250,117,16,28,11},{276,113,16,30,10},{307,119,16,35,11},{339,123,16,36,9},{366,117,14,38,10}},12,5,3);
 for(int i=0;i<6;i++)arc(i%2?light:robe,{104.,267.+i*3,23.},{159.,213.+i*15,32.},{191.,218.+i*16,18.},6.,6.4,2.7,12);
 for(int i=0;i<5;i++)arc(robe,{101.+i*4,252.,27.},{81.+i*9,309.,38.},{91.+i*7,366.,27.},2,4.71,3,9);
 head(122,226,28,11.91,1.117,1);
 sleeve({103,243,25},{92,268,31},{117,281,34},{128,277,37},.84);
 sleeve({123,247,24},{139,251,29},{149,227,29},{160,219,33},.83);
 object="02_tree";
 for(int j=0;j<4;j++)for(int i=0;i<14;i++){
  double a=169+i*6.83+1.33*cos(i*41+j),b=215+j*6.3+1.96*sin(i*j*2.749);
  arc(j%2?shade:robe,{a,b,9.},{a+3,b+6,14.},{a+5,b+9,16.},1.014,2.234,.65,4,5);
 }
 for(int i=-3;i<=4;i++)arc(shade,{223.,300.,16.},{221.+i*2,252.,17.},{225.+i*8,238.+3*cos(double(i)),18.},5,3,1.61);
 object="03_reader";
 for(int i=0;i<5;i++)arc(robe,{144.,279.+i*4,16.},{183.+i*3,245.,23.},{207.+i*4,252.+i*4,13.},3.2,2.7,1.4);
 for(int i=0;i<6;i++)arc(robe,{145.+i*3,295.,17.},{155.+i*3,333.,24.},{136.+i*4,365.,19.},1.6,3.,1.3);
 cloth(robe,{{302,178,25,11,7},{309,179,25,18,9},{330,183,26,16,10},{341,190,31,20,10},{349,197,32,26,13},{365,195,26,30,12}},10,5,-3);
 head(179,294,30,11.5,.873,0);
 sleeve({170,311,31},{178,334,37},{205,330,38},{216,324,38},.76);
 book(219,331,38,.13,15);
 object="04_guide";
 for(int i=0;i<4;i++)arc(robe,{210.+i*4,321.,29.},{231.+i*3,343.,34.},{239.+i*3,363.,29.},1.2,2.2,.6);
 cloth(stone,{{294,222,20,10,8},{301,223,20,18,10},{323,221,19,18,10},{347,230,20,23,10},{365,236,20,24,10}},10,5,1.8);
 head(223,282,27,11.9,-.41,1);
 sleeve({234,304,23},{241,325,31},{220,325,35},{212,321,39},.76);
 object="05_scholar";
 cloth(robe,{{290,277,18,9,8},{301,278,21,22,13},{322,278,22,28,16},{341,283,24,26,15},{353,279,19,29,13},{366,277,20,36,11}},11,5,4);
 head(275,278,31,11.29,.13,0);
 sleeve({264,305,29},{258,323,37},{276,326,42},{284,314,43},.8);
 sleeve({296,302,29},{298,317,39},{304,306,43},{308,302,44},.69);
 book(292,312,45,-.422,17);
 object="06_central_west";
 for(int i=0;i<7;i++)arc(robe,{283.+i*5,219.,13.},{287.+i*4,255.,21.},{287.+i*4,298.,16.},2.2,1.8,1.4);
 for(int i=0;i<3;i++)scroll({282.,211.+i*3,14.},{333.,211.+i*3,14.},1.75);
 cloth(robe,{{237,328,15,8,6},{247,331,19,17,10},{255,330,22,21,12},{270,327,23,22,13},{296,323,23,20,12},{326,329,22,24,15},{347,331,21,22,13},{366,335,21,26,14}},14,6,2);
 head(331,228,28,13.6,1.032,1);
 for(int i=0;i<6;i++)arc(i%2?robe:light,{310.+i*3,282.,32.},{330.+i*5,307.,42.},{308.+i*7,360.+cos(double(i))*4,34.},1.3,2.45,.85,9);
 sleeve({323,255,32},{336,277,39},{357,264,41},{368,261,42},.991);
 object="07_central_east";
 cloth(stone,{{238,381,16,7,7},{246,386,18,14,12},{257,388,19,19,14},{283,390,20,21,14},{308,389,18,18,16},{342,392,22,22,13},{366,393,20,23,14}},13,5,-1.9);
 head(380,229,26,13.11,-.931,2);
 for(int i=0;i<5;i++)arc(light,{391.+i*3,253.,33.},{381.+i*6,302.,40.},{377.+i*6,362.,32.},.55,1.897,.36,11);
 sleeve({393,257,33},{385,283,37},{365,273,40},{354,268,41},.924);
 scroll({347,258,39},{371,258,40},2.4);
 object="08_seated";
 for(int i=0;i<5;i++)arc(robe,{445.+i*5,327.,36.},{442.+i*5,352.,40.},{485.+i*3,355.+i*2,26.},1.6,2.4,1.1);
 cloth(stone,{{290,439,19,9,6},{298,443,24,21,12},{320,443,26,21,11},{328,438,29,26,14},{343,445,30,29,14},{351,460,24,35,12},{364,465,22,42,15}},11,4.61,3.04);
 head(439,285,32,11.96,-.413,1);
 sleeve({453,301,30},{462,319,38},{431,317,42},{421,312,42},.83);
 sleeve({424,299,29},{418,315,34},{424,312,37},{431,306,43},.736);
 book(430,319,46,-.034,13);
 object="09_wing";
 for(int i=0;i<8;i++)arc(i%2?stone:light,{477.,229.,17.},{441.,224.+i*4,31.},{427.-i*1.2,255.+i*5,24.},4.45,5.42,.82,8);
 head(456,239,28,11.27,-.719,1);
 sleeve({483,249,19},{504,237,24},{534,230,25},{541,220,26},.68);
 arc(robe,{456,247,20},{473,272,31},{500,254,28},12,16,6);
 object="10_leaning";
 cloth(robe,{{290,516,17,9,6},{298,513,24,18,11},{314,518,22,18,13},{337,524,22,26,14},{353,529,22,23,14},{366,526,19,27,12}},10,4.1,3.3);
 head(507,289,30,10.96,-.82,1);
 sleeve({526,306,27},{533,318,31},{505,326,34},{493,319,34},.76);
 arc(light,{547,260,21},{533,301,34},{548,337,25},3.57,8.3,2.1);
 // Second carving pass: overlapping anatomy, fabric and stone blocks, no painted shadows.
 object="10_wingfolds";
 for(int i=0;i<5;i++)arc((i%2)?robe:stone,{468.+2*i,251.,19.},{479.+i*4,288.,28.},{471.+i*6,312.,23.},2.,3.,.85);
 arc(robe,{445.,239.,16.},{413.,250.,23.},{410.,325.,19.},5,10,4);
 object="11_east";
 cloth(stone,{{258,579,19,11,6},{273,582,23,19,11},{296,583,20,23,15},{320,582,21,21,15},{351,585,22,23,11},{366,589,21,26,11}},13,5.24,-3.8);
 head(576,244,29,12.36,.89,1);
 sleeve({594,272,29},{592,302,33},{573,292,39},{563,283,39},.898);
 sleeve({564,273,26},{557,282,32},{547,263,33},{540,251,33},.851);
 for(int i=0;i<9;i++){
  double u=531.+i*8.8;
  arc(i%2?stone:robe,{u,217.,17.},{u-3.,232+i%4*2.,26.},{u+12,246.+i%3*4,17.},2.32,5.16,1.25);
 }
 // Finer carving pass. Source 07 traces: wind-swept long sleeves, kneeling reader, pediment, two scholars facing each other, canopy to the right.
 object="12_billow";
 for(int k=0;k<4;k++){
  double h=k*7.;
  arc(k%2?light:robe,{98.,225.+h,30.},{84.,212.+h,39.},{111.,212.+h,34.},.79,3.2,1.48,14,7);
  arc(k%2?stone:robe,{95.,286.+k*4,30.},{80.+k*5.,312.,42.},{103.+k*4.,363.,39.},.85,5.25,1.07,15,7);
 }
 for(int k=0;k<5;k++)arc(k%2?robe:light,{126.,224.+k*3,30.},{165.,258.+k*8,31.},{198.,233.+k*13,21.},.58,3.55,.42,16,7);
 for(int k=0;k<4;k++)arc(robe,{164.+k*5.,337.,39.},{141.+k*8.,369.,50.},{209.+k*5.,356.,35.},.58,5.93,.58,14,8);
 for(int k=0;k<3;k++)arc(light,{216.+k*4.,311.,33.},{202.+k*3.,340.,43.},{252.-k*3.,364.,34.},.33,3.79,.76,12,7);
 object="13_figtree";
 for(int d=0;d<6;d++){
  double x=193+d*11.;
  arc(hair,{222.,277.,18.},{216.+d*4.,239.,19.},{x,213.,15.},2.45,1.91,.52,8,6);
  for(int k=0;k<7;k++){
   double X=x+(k%2==0?-1:1)*(k+1),Y=217+k*5.54+sin(2.76*d+k)*2.21;
   oval(k%2?robe:stone,{X,Y,17.+cos(X)*2},1.98,3.43,2.4,sin(X+Y),.14,9);
  }
 }
 object="14_order";
 for(int i=0;i<2;i++){
  double f=294+i*23.;
  for(int j=0;j<22;j++){
   double t=.31*j,r=8.73-j*.303;
   oval(robe,{f+r*sin(t),227.-r*cos(t),20.},1.44,1.44,1.61,0,0,7);
  }
 }
 for(int i=0;i<8;i++)scroll({285.+i*1.816,241.,18.},{285.+i*1.816,268.,19.},.856);
 object="15_gathering";
 for(int i=0;i<5;i++){
  arc(light,{249.+i*1.32,315.,40.},{248.+i*5.,346.,52.},{255.+i*8.,361.,37.},.85,3.372,.48,14,8);
  arc(robe,{259.+i*2.21,288.,35.},{274.,312.+i*3.,41.},{299.,297.+i*5.,34.},.96,2.83,.72,13,7);
 }
 for(int i=0;i<7;i++){
  double d=i*2.48;
  arc(robe,{313.+d,240.,34.},{316.+d,285.-d*.4,54.},{348.,271.-d*.34,47.},1.18,3.15,.89,13,7);
  arc(stone,{399.-d,244.,31.},{404.-d*.4,289.-d*.5,51.},{364.+d*.11,268.+d*.36,46.},.34,4.22,.64,15,7);
  arc(light,{319.+d*.75,274.,41.},{302.+d*.41,314.,51.},{349.-d*.116,359.,34.},.93,2.61,.951,15,7);
  arc(robe,{378.+d,269.,44.},{364.+d,327.,49.},{393.+d*.44,366.,35.},1.,4.07,.76,16,7);
 }
 for(int i=0;i<4;i++)scroll({340.,256.+i*1.6,48.},{369.,256.+i*1.6,47.},.882);
 object="16_rustle";
 for(int k=0;k<5;k++){
  double q=k*4.;
  arc(robe,{421.+q,244.,21.},{428.+q,285.,37.},{461.+q,261.,32.},1.66,5.967,.441,14,7);
  arc(robe,{424.+q,328.,39.},{439.+q,349.,50.},{475.+q,356.,38.},1.149,5.08,.977,14,7);
  arc(k%2?light:robe,{546.+q,252.,25.},{512.+q*1.6,269.,39.},{482.+q,238.,35.},2.65,5.331,.5,13,7);
  arc(light,{499.+q,307.,35.},{492.+q,340.,46.},{541.+q*.45,356.,29.},1.23,3.41,1.76,13,7);
 }
 for(int j=0;j<5;j++){
  double x=521+j*19.;
  for(int k=0;k<5;k++){
   double u=x+k*4,v=226.+sin(u*4.913)*7+k*2;
   oval(k%2?robe:hair,{u,v,27.},5.43,3.16,4.7,cos(u),0,8);
   arc(robe,{u,v+8,23.},{u+6,v+16,36.},{u+13,v+13,25.},1.98,3.59,.43,6,7);
  }
 }
 object="17_branch";
 for(int i=0;i<4;i++){
  arc(stone,{518.,240.+i*3.,30.},{557.+i*4.,224.,46.},{566.+i*3.,298.,34.},.584,3.81,.834,17,7);
  arc(light,{600.-i*4.,269.,30.},{582.+i*3.,322.,48.},{614.-i*6.,353.,29.},.945,3.292,.449,16,7);
 }
 sleeve({570,267,34},{568,290,39},{587,276,46},{593,265,48},.793);
 scroll({596.,237.,48.},{596.,318.,48.},1.872);

}
int main(){
 assembly();int offset=1;long long faces=0;
 cout<<fixed<<setprecision(4)<<"# Jingyue two / eleven solids groups / local coordinates\n";
 for(auto& [name,m]:art){
  cout<<"o "<<name<<"\n";
  for(auto p:m.p){assert(isfinite(p.x+p.y+p.z));cout<<"v "<<p.x<<" "<<p.y<<" "<<p.z<<"\n";}
  for(auto f:m.f){
   auto a=m.p[f[0]],b=m.p[f[1]],c=m.p[f[2]];
   if(length(cross(b-a,c-a))<1.e-7)continue;
   for(int i:f)assert(i>=0&&i<(int)m.p.size());
   cout<<"f "<<f[0]+offset<<" "<<f[1]+offset<<" "<<f[2]+offset<<"\n";faces++;
  }
  offset+=(int)m.p.size();
 }
 cerr<<"Carved relief groups/materials: "<<art.size()<<" vertices: "<<offset-1<<" triangles: "<<faces<<"\n";
}
