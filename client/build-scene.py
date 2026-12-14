# 阿帆 / 净月骑行 · 建筑与单车资产；Blender 4.3 运行。世界坐标以下按 WebGL Y-Up 编写。
import bpy, math, random, sys, os
from math import sin,cos,pi,sqrt
from mathutils import Vector
from collections import defaultdict
os.chdir(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
D=bpy.data
S=bpy.context.scene
S.unit_settings.system='METRIC'
r=random.Random(55)
TAU=pi*2
white='E7E0CE'; cream='F1E8D4'; steel='324955'; brick='AD533E'; red='9D4635'; mortar='BDB5A2'; zinc='677982'; glass='628392'; glass2='426577'; teal='2E6066'; iron='233031'; sky='9CBEC1'; gold='DBAB69'; stone='9E9991'; stone2='B2AAA2'; iron2='535B5B'; birch='CD9663'
M={'Brick':brick,'Stone':stone,'BrickDark':red,'Glass':glass,'GlassBlue':glass2,'Coping':cream,'Granite':mortar,'Metal':'ABC3C8','Silver':'C9D0D2','Gild':'FAC87C','Onyx':'403D42','Pavers':'BFBAAD','Road':'706F6D','Grass':'799357','Soil':'6A5447','Pool':'3B969B','Veneer':'A16D4F','Enamel':'FAB641','Rubber':'212527','Trim':'E6F1F2','BikeFrame':'FFD02E','BikeMetal':'909FA2','Stair':'B7B2A5','Flame':'FF4540'}
materials={}
build=defaultdict(lambda: [[],[]])
def group(n):global grp;grp=n
def mat(c):
 if c not in materials:
  s=M.get(c,c);a=tuple((int(s[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
  m=D.materials.new(c);m.use_nodes=True;m.diffuse_color=a
  p=m.node_tree.nodes.get('Principled BSDF')
  p.inputs['Base Color'].default_value=a
  if c in ['Metal','Silver','BikeMetal','Gild']:p.inputs['Metallic'].default_value=.45;p.inputs['Roughness'].default_value=.24
  if c in ['Stem','Lattice','Honey','Plate','Silver','Gild']:
   p.inputs['Metallic'].default_value=.69;p.inputs['Roughness'].default_value=.23 if c!='Stem' else .34
  if c in ['Ivory','Robe','Dove','Alba','Chalk','Wall','Deep','Tress','Brick','Pavers']:p.inputs['Roughness'].default_value=.79
  if c in ['Glass','GlassBlue']:p.inputs['Roughness'].default_value=.19
  materials[c]=m
 return materials[c]
def shape(c,verts,faces):
 v,f=build[grp,c];o=len(v)
 v.extend((x,-z,y) for x,y,z in verts)
 f.extend(tuple(o+i for i in face) for face in faces)
faces=((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))
def box(c,x,y,z,w,h,d,a=0):
 u,v=cos(a),sin(a)
 shape(c,[(x+i*w*.5*u+k*d*.5*v,y+j*h*.5,z+k*d*.5*u-i*w*.5*v) for i,j,k in ((-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1))],faces)
def vec(p):return Vector(p)
def rod(c,p1,p2,a,b=None,n=8):
 if b is None:b=a
 P,Q=vec(p1),vec(p2);u=(Q-P).normalized()
 if (Q-P).length<1e-6:return
 v=u.cross(vec((0,1,0) if abs(u.y)<.9999 else (1,0,0))).normalized();w=u.cross(v)
 vs=[p+l*(cos(TAU*(i+.5)/n)*v+sin(TAU*(i+.5)/n)*w) for p,l in ((P,a),(Q,b)) for i in range(n)]
 shape(c,vs,[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
def cy(c,x,y,z,r,h,n=24,top=None):rod(c,(x,y-h/2,z),(x,y+h/2,z),r,top,n)
def ball(c,x,y,z,a,b,d,n=18):
 k=max(4,n//2)
 V=[(x+a*sin(j*pi/k)*cos(i*TAU/n),y+b*cos(j*pi/k),z+d*sin(j*pi/k)*sin(i*TAU/n)) for j in range(k+1) for i in range(n)]
 F=[]
 for j in range(k):
  for i in range(n):
   u=j*n+i;v=j*n+(i+1)%n
   F.append((v+n,u+n,u) if j==0 else (u,v,v+n) if j==k-1 else (u,v,v+n,u+n))
 shape(c,V,F)
def arc(c,x,y,z,R,width,height,N=56,ang=0,end=TAU):
 for i in range(N):
  a=ang+(end-ang)*(i+.5)/N
  box(c,x+R*sin(a),y,z+R*cos(a),2*R*math.tan((end-ang)*.5/N)+width*.02,height,width,a)
def tor(c,p,R,l,ax='x',N=52,K=7):
 a,b,d=p;V=[];F=[]
 for i in range(N):
  for k in range(K):
   t=TAU*i/N;q=TAU*k/K;u,v=(R+l*cos(q))*cos(t),(R+l*cos(q))*sin(t);w=l*sin(q)
   V.append((a+w,b+u,d+v) if ax=='x' else (a+v,b+w,d+u))
   I=i*K+k;J=((i+1)%N)*K+k;F.append((I,J,J+1 if k<K-1 else J+1-K,I+1 if k<K-1 else I+1-K))
 shape(c,V,F)
def band(c,x,y,z,w,d,h=.14):box(c,x,y,z,w,h,d)
def fb(x,y,z,a,u,v):return (x+u*cos(a)+v*sin(a),y,z-u*sin(a)+v*cos(a))
def face(x,z,a):
 def b(c,u,y,v,w,h,d):box(c,*fb(x,y,z,a,u,v),w,h,d,a)
 return b

import json
site=json.load(open('site.json',encoding='utf-8'))
ground=json.load(open('ground.json'))
M.update(Meadow='6D9738',Roof='99988E',Casement='416579',Casement2='476E78',Evergreen='607F36',Hedge='678D3D',Apricot='D4A84D',Lime='CED675',Rose='DD5345',Turf='489363',Track='AD523F',Tarmac='477F82',Court='B85845',Offsite='AAC191',Waterfront='E2D5C7',Ash='817976',Concrete='F3E2C3',Brass='976A42')
# Shapely triangles share boundaries; ground layers have no coplanar overlap.
group('00 • 全校地表 / Masterplan')
# One piecewise-linear elevation field. Values are authored artistic offsets, not an elevation survey.
terrain=json.load(open('terrain.json'))
def h1(t,profile):
 if t<=profile[0][0]:return profile[0][1]
 for (a,b),(c,d) in zip(profile,profile[1:]):
  if t<c:return b+(d-b)*(t-a)/(c-a)
 return profile[-1][1]
def rise(x,z):return h1(x,terrain["x"])+h1(z,terrain["z"])
def cut(poly,k,t):
 left=[];right=[]
 for a,b in zip(poly,poly[1:]+poly[:1]):
  if a[k]<=t:left.append(a)
  if a[k]>=t:right.append(a)
  if (a[k]<t<b[k]) or (a[k]>t>b[k]):
   f=(t-a[k])/(b[k]-a[k]);p=[a[i]+f*(b[i]-a[i]) for i in [0,1]];p[k]=t
   left.append(p);right.append(p)
 return (left,right)
def drape(tri):
 out=[tri]
 for k,g in enumerate(['x','z']):
  lo=min(p[k] for p in tri);hi=max(p[k] for p in tri)
  for t,_ in terrain[g]:
   if not (lo<t<hi):continue
   tmp=[]
   for polygon in out:
    if min(p[k] for p in polygon)<t<max(p[k] for p in polygon):tmp.extend(cut(polygon,k,t))
    else:tmp.append(polygon)
   out=tmp
 return out
# Keep the original 65-building survey comparison and source ground immutable.
# Partition only paving which actually intersects a retired Plan rectangle:
# no opaque patch plastered on top of a path and no second coplanar road.
D5=json.load(open('lanes.json'))
def retire(t):
 active=[t];grass=[]
 for _,_,bounds in D5['cuts']:
  fresh=[]
  for p in active:
   if not p:continue
   X,Z=zip(*p)
   if max(X)<=bounds[0] or max(Z)<=bounds[1] or min(X)>=bounds[2] or min(Z)>=bounds[3]:
    fresh.append(p);continue
   for i,b in enumerate(bounds):
    if not p:break
    vals=[q[i%2] for q in p]
    s=1 if i<2 else -1
    if max((v-b)*s for v in vals)<=0:fresh.append(p);p=[];break
    if min((v-b)*s for v in vals)>=0:continue
    parts=cut(p,i%2,b);fresh.append(parts[0 if i<2 else 1]);p=parts[1 if i<2 else 0]
   if len(p)>2:grass.append(p)
  active=fresh
 return [('Pavers',q)for q in active]+[('Grass',q)for q in grass]
for c,l in ground.items():
 if c=="Pool":continue
 for tr in l:
  for surface,patch in (retire(tr) if c=='Pavers' else [(c,tr)]):
   for tri in drape(patch):
    if len(tri)>=3:shape(surface,[(x,-.019,z)for x,z in tri],[(0,i,i+1)for i in range(1,len(tri)-1)])

band('Offsite',-300,-5.36,130,5200,4900,.8)
# Channels and dry banks: new vertices have absolute world heights, unlike the campus shell.
M.update(Skirt='657C53',Rim='B2A894',Loam='836E53',Verge='758449',Riprap='837768',Waterline='4F5241',Mulch='574B32',Recess='58534D',Lintel='A89C8B',Abutment='7D786F',Reveal='383F40')
group('06 • 远缘 / Skirt')
for t in json.load(open('skirt.json')):
 for part in drape(t):
  if len(part)>2:shape('Skirt',[(x,-.023,z) for x,z in part],[(0,k,k+1)for k in range(1,len(part)-1)])
group('00 • 水岸 / Bank')
river=json.load(open('river.json'))
for k,polys in river['sheets'].items():
 for tri in polys:shape(k,[(x,y-rise(x,z),z) for x,y,z in tri],[(0,1,2)])
# Structure crosses the open water; all piers end below water level. Four crossings retain the original playable decks.
for k,q in enumerate(river['bridges']):
 group('06 • 桥下 / Arch '+str(k+1))
 (l,z),(r,Z),(_,b),(_,B)=q
 x=(l+r)*.5;C=(z+Z+b+B)*.25;W=r-l;L=(b+B-z-Z)*.5
 a=-math.atan2(Z-z,W);f=face(x,C,a)
 f('Recess',0,-.252,0,W+.18,.4,L-.23)
 for side in [-1,1]:
  f('Abutment',side*(W/2-.446),-1.46,0,.929,2.72,L+.19)
  f('Reveal',side*(W/2-.946),-1.914,0,.117,.298,L+.157)
  f('Lintel',side*(W/2-.556),-.572,0,1.439,.251,L+.28)
  f('Abutment',0,-.378,side*(L*.5-.13),W+.31,.652,.25)
  f('Lintel',0,-.119,side*(L*.5-.025),W+.508,.176,.196)
  f('Reveal',0,-.558,side*(L*.5-.015),W+.05,.097,.106)
  if k:
   n=max(3,round(W/2.03))
   for i in range(n+1):
    u=(i/n-.5)*W
    f('Abutment',u,.532,side*(L*.5-.091),.15,1.128,.148)
    f('Lintel',u,1.126,side*(L*.5-.091),.217,.084,.224)
   for h in [.292,.632,1.037]:f('Graphite',0,h,side*(L*.5-.091),W+.055,.069,.082)
  if k==0:
   for i in range(9):
    f('Recess',(i-4)*1.884,-.352,side*(L*.5+.005),.024,.277,.037)
   for i in (-1,1):
    f('Abutment',i*4.862,-1.249,side*(L*.5-.72),.588,1.76,.753)
    f('Lintel',i*4.862,-.609,side*(L*.5-.74),1.064,.259,.91)
    f('Reveal',i*4.862,-1.873,side*(L*.5-.72),.617,.233,.775)
group('00 • 校园 / Ground')
def flat(c,q,y):shape(c,[(x,y,z) for x,z in q],[tuple(range(len(q)))])
def along(c,p,q,w,h,y):
 dx,dz=q[0]-p[0],q[1]-p[1]
 box(c,(q[0]+p[0])*.5,y,(q[1]+p[1])*.5,math.hypot(dx,dz),h,w,math.atan2(-dz,dx))
def flatline(c,p,q,w,y):
 dx,dz=q[0]-p[0],q[1]-p[1];L=math.hypot(dx,dz)
 if L<.01:return
 x=dz/L*w*.5;z=-dx/L*w*.5
 flat(c,[(p[0]-x,p[1]-z),(q[0]-x,q[1]-z),(q[0]+x,q[1]+z),(p[0]+x,p[1]+z)],y)
def plate(c,f,x,z,a,u,y,v,w,h):
 pos=lambda d,e:fb(x,y+e,z,a,u+d,v)
 shape(c,[pos(-w*.5,-h*.5),pos(w*.5,-h*.5),pos(w*.5,h*.5),pos(-w*.5,h*.5)],[(0,1,2,3)])
def ring(c,x,z,R,w,y,N=96,start=0,end=TAU):
 ts=[start+(end-start)*i/N for i in range(N+1)]
 shape(c,[(x+sin(a)*(R+l),y,z+cos(a)*(R+l)) for a in ts for l in [-w*.5,w*.5]],[(i,i+1,i+3,i+2) for i in range(0,2*N,2)])
def walls(name,poly,h,F,by='academic',bid=0):
 group(name)
 floor=h/F;res=by in ['res','senior'];util=by in ['utility'];wmat='Stone' if util else ('Veneer' if by=='senior' else 'BrickDark' if bid in (52,47,65,43,53,59,56) else 'Brick')
 # Roof cap and floor. Outer outlines in mathematical CCW => reverse for Y up.
 flat('Roof',poly[::-1],h)
 for k,(x,z) in enumerate(poly):
  X,Z=poly[(k+1)%len(poly)]
  dx,dz=X-x,Z-z;L=math.hypot(dx,dz);a=math.atan2(dz,-dx)
  portal=(bid==37 and k==1) or (bid==-3 and k==2)
  f=face((x+X)/2,(z+Z)/2,a)
  def pl(c,u,y,v,w,k):plate(c,f,(x+X)/2,(z+Z)/2,a,u,y,v,w,k)
  if not (bid==65 and 2<=k<=7):pl(wmat,0,h*.5-.1,0,L,h+.2)
  if (bid==65 and 2<=k<=7) or (bid==52 and k==5):continue
  f('Coping',0,h-.14,.04,L+.12,.34,.39)
  if L>16:
   f('Granite',0,h+.37,-.04,L+.18,.48,.28)
   f('Coping',0,h+.67,-.05,L+.36,.16,.49)
  f('Roof',0,h+.11,-.03,L+.21,.17,.61)
  if L<1:continue
  pl('Granite',0,.52,.025,L,1.18)
  if by!='utility':
   f('Coping',0,h-floor+.035,.055,L+.16,.19,.31)
   f('Granite',0,floor+.06,.031,L+.07,.27,.17)
   if res:pl('Granite',0,floor*.5,.02,L,floor)
  if L<2.7 or (bid==65 and 1<=k<=9):continue
  if L>18 and not util:
   for s in [-1,1]:
    f('Granite',s*(L*.5-.43),.58,.143,.58,1.32,.24)
    f('BrickDark',s*(L*.5-.43),h*.53,.171,.46,h-.91,.21)
  nw=max(1,round((L-.7)/(3.71 if res else 3.23 if by=='academic' else 4.5)))
  span=(L-.64)/nw
  for j in range(F):
   cap=j==F-1 and by=='academic';wc=span*(.56 if res else .68 if cap else .58)
   if cap:pl('Coping',0,(j+.53)*floor,.037,L,floor*.8)
   for i in range(nw):
    u=(i-(nw-1)*.5)*span;v=(j+.54)*floor;wh=floor*(.58 if res else .48 if cap else .54)
    if portal and j==0 and abs(u-(span/2 if bid==37 else 0))<5.1:continue
    pl('Casement2' if res else 'Casement',u,v,.122,wc,wh)
    if j<2 and L>10:pl('Coping',u,v-wh*.5-.056,.15,wc+.26,.128)
   if bid in (52,47,46,43,65,59) and L>28:
    f('Coping',0,(j+.231)*floor,.108,L+.08,.132,.27)
  if L>24 and bid not in (61,62,65,47,56,52,59,46,53,40,38,67,68,69,70,71,79,80) and not util:
   u=span*(.5 if nw%2==0 else 0)
   f('Pavers',u,-.006,3.61,6.75,.051,7.55)
   if portal:continue
   f('Stair',u,.041,1.07,5.33,.152,2.71)
   f('Onyx',u,1.49,.2,3.11,2.98,.43)
   f('Glass',u,1.43,.444,2.82,2.77,.1)
   for m in [-1,0,1]:f('Metal',u+1.38*m,1.42,.531,.11,2.71,.083)
   f('Coping',u,3.1,.95,5.63,.28,2.5)
   f('BrickDark',u,3.38,.21,4.92,.51,.33)
   if res:
    f('Granite',u,3.73,1.52,5.08,.86,.28)
    f('Coping',u,4.21,1.44,5.53,.186,.88)
    for s in [-1,1]:f('Granite',u+s*2.51,1.76,1.48,.61,3.68,1)
   for m in [-1,1]:f('BrickDark',u+m*2.38,1.49,1.92,.35,2.99,.33)
for data in site['buildings']:
 bid=data['id']
 if bid==81:continue # #81 is the photographed spring link, modelled below
 walls('B%+03d • '%bid+('北区教学楼 · 旧导览36' if bid==53 else '南区校舍 · 旧图附中和实验学校' if bid==40 else data['n']),data['p'],data['h'],data['floors'],data['type'],bid)
# 3-D figures from indexed C++ mesh, freestanding hangings and support plates.
ga=.253
gx,gz=-44.5,-177.8
F=face(gx,gz,ga);P=lambda u,y,v:fb(gx,y,gz,ga,u,v)
M.update(Basalt='AAA69E',Limestone='E2DDD1',LimestoneShade='C9C5BA',Marble='F4EFE3',Graphite='353330',Slate='696A6B',Apron='BBAFA4',Fascia='D8DBD7',Azure='1366B2',Oxford='103C86',Blossom='D93F6C',Leaf='586146',Stem='E0E1D9',Lattice='DCE1E1')
# Fully geometric bas-relief. The file contains C++ vertices, faces and part names only.
from mathutils.geometry import tessellate_polygon
M.update(Ivory='D8D1BF',Robe='CBC3B2',Dove='ADA391',Alba='E7DFCF',Deep='897F6F',Tress='BCB2A2',Wall='ACA28E',Ink='171714',Honey='C5944F',Jade='325D47',Chalk='F2EFE4',Plate='214554',DeepSky='3D6B80')
outlines=json.load(open('lettering.json'))
def letter(c,txt,func,w,h,depth=.062,vert=False,shear=0.):
 for index,ch in enumerate(txt):
  if ch==' ':continue
  loops=[];points=[];edges=[]
  for loop in outlines[ch]:
   path=[]
   for x,y in loop:
    X=(x-500)/1000;Y=(y-370)/1000;dt=index-(len(txt)-1)/2
    a=Vector((w*(X+Y*shear+(0 if vert else dt*1.15)),h*(Y-(dt*1.15 if vert else 0)),0))
    path.append(a)
   n=len(points)
   for k in range(len(path)):edges.append((n+k,n+(k+1)%len(path)))
   loops.append(path);points.extend(path)
  if not points:continue
  # Triangulate disconnected strokes independently, matching each counter to its own stroke.
  def area(poly):return sum(a.x*b.y-a.y*b.x for a,b in zip(poly,poly[1:]+poly[:1]))
  def contains(poly,p):
   return sum(1 for a,b in zip(poly,poly[1:]+poly[:1]) if (a.y>p.y)!=(b.y>p.y) and p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)%2
  tris=[];expected=0.;idx=0;byid={}
  for ll in loops:
   for v in ll:byid[id(v)]=idx;idx+=1
  for outer in loops:
   if area(outer)<0:continue
   chain=[outer]+[hole for hole in loops if area(hole)<0 and contains(outer,hole[0])]
   gmap=[byid[id(v)] for ll in chain for v in ll]
   for faceidx in tessellate_polygon(chain):
    tris.append([gmap[k] for k in faceidx])
   expected+=sum(area(x)for x in chain)
  theoretical=sum(area(ll)for ll in loops);measured=sum(abs(area([points[k]for k in faceidx])) for faceidx in tris)
  if abs(theoretical-measured)>0.007:print('CHECK SIGN',ch,'measured vs theoretical',measured,theoretical)
  N=len(points);V=[func(x,y,offset) for offset in [0,depth] for x,y,_ in points];F=[]
  for a,b,k in tris:
   if (points[b]-points[a]).cross(points[k]-points[a]).z<0:a,b=b,a
   F.extend([(N+a,N+b,N+k),(k,b,a)])
  for a,b in edges:F.append((a,b,b+N,a+N))
  shape(c,V,F)
group('01 • 博硕路二号门 / stone plinth')
F('LimestoneShade',0,.259,0,17.55,.56,3.18)
F('Limestone',0,.557,0,17.18,.132,3.12)
F('Basalt',0,.663,0,16.97,.096,2.33)
def RP(x,y,z):return P((346-x)*.03085,.68+(367-y)*.031,-z*.03085)
def wall(poly,d=10):
 n=len(poly)
 V=[RP(x,y,k) for k in (-19,d) for x,y in poly]
 F=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
 F.extend([tuple(reversed(range(n))),tuple(range(n,2*n))])
 shape('Wall',V,F)
wall([(82,216),(104,207),(131,212),(154,226),(168,210),(265,210),(266,275),(281,281),(278,365),(78,366)])
wall([(280,210),(332,210),(344,215),(347,251),(364,255),(370,214),(397,212),(423,214),(423,365),(280,365)])
wall([(420,215),(507,214),(524,224),(541,214),(608,213),(617,364),(539,365),(536,267),(514,278),(502,258),(472,249),(450,255),(437,284),(419,279)])
wall([(416,269),(457,272),(491,280),(541,280),(548,365),(416,365)])
for x in [84,281,315,417,608]:
 for y in [213,218,360]:
  F('Robe',(346-x)*.03085,.68+(367-y)*.031,-.348,1.2 if x in [281,315,417] else .268,.091,.18)
for dx in range(14):
 for y0 in [216,224]:
  x=283+dx*3.9
  rod('Dove',RP(x,y0,11),RP(x+1.5,y0+6,13),.035,.036,6)
def load_figure():
 V=[];f=[];i0=0;material=None
 for line in open('relief.obj'):
  a=line.split()
  if not a:continue
  if a[0]=='o':
   if f:shape(material,V,f)
   i0+=len(V);V=[];f=[];part,material=a[1].split('.');group('Relief • '+part)
  elif a[0]=='v':V.append(RP(*map(float,a[1:])))
  elif a[0]=='f':f.append(tuple(int(j)-1-i0 for j in a[1:]))
 if f:shape(material,V,f)
load_figure()
group('01 • 博硕路二号门 / coping')

for k in range(11):F('Basalt',(k-5)*1.54,.255,-1.598,.018,.506,.025)
for side in [-1,1]:
 for i in range(7):
  x=(i-3)*2.58
  def PP(dx,y,dz):return P(x+dx,y,side*(2.1+dz))
  for yy,ll,rad,top,c in [(.064,.13,.29,.32,'Stone'),(.17,.12,.22,.2,'Graphite'),(.362,.293,.238,.67,'Basalt'),(.54,.1,.69,.71,'Limestone'),(.627,.095,.676,.653,'Stone')]:
   cy(c,*PP(0,yy,0),rad,ll,18,top)
  ball('Leaf',*PP(0,.68,0),.66,.173,.563,10)
  for k in range(26):
   a=k*2.4;b=sqrt(k/26)*.609
   ball(['Rose','Blossom','EF5D65','C02944'][k%4],*PP(b*sin(a),.878-.33*b*b+.041*cos(9*a),b*cos(a)),.124,.105,.126,6)
 for s in [-1,1]:
  for k in range(3):
   a=s*(10.77+.94*k);b=2.18*side
   F('Flame',a,.049,b,.414,.084,.411)
   for y,rad1,rad2,c in [(.204,.19,.142,'Flame'),(.451,.142,.094,'Marble'),(.696,.094,.056,'Flame')]:
    cy(c,*P(a,y,b),rad1,.249,12,rad2)
for s in [-1,1]:
 u=s*23.7
 F('Limestone',u,3.59,0,8.8,.54,4.56)
 F('GlassBlue',u,1.68,0,5.64,3.22,4.1)
 for k in [-1,1]:
  for i in range(6):F('Metal',u+(i-2.5)*1.053,1.69,k*2.06,.091,3.3,.081)
  for y in [.35,1.12,2.94,3.36]:F('Silver',u,y,k*2.087,5.64,.078,.079)
  for i in [9.12,19.78,26.15]:
   cy('Limestone',*P(s*i,3.525,k*1.58),.439,7.04,24,.392)
   for y,rad,height in [(.115,.602,.22),(.4,.535,.34),(.676,.568,.134),(6.78,.48,.15),(6.96,.536,.18),(7.15,.637,.235)]:
    cy('LimestoneShade',*P(s*i,y,k*1.58),rad,height,18)
   for b in range(20):
    t=b*TAU/20
    rod('Limestone',P(s*i+.416*sin(t),.63,k*1.58+.416*cos(t)),P(s*i+.376*sin(t),6.86,k*1.58+.376*cos(t)),.035,.032,5)
   F('Limestone',s*i,7.27,k*1.58,1.59,.221,1.545)
 # curved coping, segmented ashlar courses, shadow seams
 for i in range(25):
  h=(i-12)*.591;off=.012*h*h-.31
  a=ga-math.atan(.024*h);q=P(s*15.4+h,0,off)
  f=face(q[0],q[2],a)
  for c,y,w,d,high in [('Basalt',7.34,.68,4.3,.241),('Limestone',8.128,.68,4.69,1.39),('LimestoneShade',8.92,.686,4.78,.21),('Basalt',9.06,.69,4.84,.081),('Marble',9.173,.695,4.94,.156),('LimestoneShade',9.286,.69,5.04,.071),('Marble',9.411,.72,5.12,.196)]:
   f(c,0,y,0,w,high,d)
  if i%3==1:f('LimestoneShade',0,8.13,-2.353,.02,1.36,.025)
 for i in [11.3,15.4,19.5]:
  cy('Graphite',*P(s*i,7.1,-1.83),.062,.45,8);ball('Graphite',*P(s*i,6.836,-1.83),.178,.146,.179,10)
# East Gate. Calibration relative to the pier centres on the user's #06 front photo.
group('02 • 净月大街一号门 / East Gate')
f=face(238,-7,1.375)
Q=lambda u,y,v:fb(238,y,-7,1.375,u,v)
f('Fascia',0,12.54,0,41.36,2.61,5.16)
for e in [-1,1]:
 for i in range(-16,17):
  f('LimestoneShade',i*1.25,12.53,2.585*e,.031,2.52,.041)
  f('Metal',i*1.25-.026,12.53,2.588*e,.018,2.52,.05)
 for y in [11.26,13.8]:f('Slate',0,y,2.59*e,41.47,.082,.094)
 for i in range(-10,11):
  f('Slate',i*1.92,13.948,2.31*e,.048,.24,.054)
  f('Slate',i*1.92,14.047,2.31*e,.134,.055,.19)
for i in range(-11,12):f('Slate',i*1.76,11.196,0,.031,.126,5.22)
f('Limestone',0,9.563,0,14.33,2.97,3.37)
f('Fascia',0,8.135,0,14.27,.217,3.59)
f('Basalt',0,11.122,0,14.6,.144,3.55)
for s in [-1,1]:
 f('LimestoneShade',s*7.8,5.54,0,1.767,11.15,3.95)
 f('Graphite',s*7.8,.448,0,1.894,.965,4.04)
 f('Graphite',s*7.8,10.544,0,1.793,1.308,4.02)
 for y in [1.42,3.23,5.03,6.81,8.58,9.88]:f('Basalt',s*7.8,y,0,1.806,.04,3.99)
 f('Marble',s*7.8,4.017,2.03,.702,3.94,.094)
 f('Fascia',s*16.33,3.92,0,6.7,7.91,5.18)
 f('LimestoneShade',s*16.03,9.492,0,5.05,3.48,3.51)
 for i in range(6):f('LimestoneShade',s*(13.344+i*1.17),3.956,2.604,.026,7.91,.051)
 # removable blue canopies, two side passages
 u=10.967*s
 for i in [-1,1]:
  for j in [-1,1]:
   rod('Slate',Q(u+1.991*i,.08,2.41+1.792*j),Q(u+1.991*i,3.033,2.41+1.792*j),.037,n=6)
  f('Slate',u+i*1.757,.57,2.94,.23,1.184,1.825)
  f('Metal',u+i*1.757,1.167,2.94,.25,.146,1.896)
  f('Azure',u+i*1.757,1.256,3.55,.094,.063,.219)
 for i in range(4):
  points=[]
  for delta in [0,1]:
   a=pi/4+(i+delta)*pi/2;points.append(Q(u+2.996*sin(a),3.1,2.41+2.72*cos(a)))
  shape(['Oxford','Azure'][i%2],points+[Q(u,4.48,2.41)],[(0,1,2),(2,1,0)])
 f('Azure',u,2.919,2.41,4.249,.374,3.841);f('Oxford',u,2.736,2.41,4.273,.078,3.864)
 # the two open yellow-latticed queue lanes
 for j in [0,1,2,3]:
  cy('Metal',*Q(u+s*1.71,.507,4.64+j*1.617),.031,1.044,7)
  cy('Silver',*Q(u+s*1.71,.059,4.64+j*1.617),.139,.101,9)
  if j<3:f('GlassBlue',u+s*1.71,.91,5.449+j*1.617,.06,.104,1.62)
# The six characters, frame, seams, soffit and pier plaques have their own depth.
f('Marble',0,9.596,1.736,13.694,2.78,.149)
for i in [-1,1]:
 f('Slate',0,9.596+i*1.414,1.834,13.767,.056,.079)
 f('Marble',i*7.8,4.022,2.095,.734,4.063,.064)
 for j in [-1,1]:
  f('Basalt',i*7.8+j*.359,4.022,2.128,.024,4.02,.049)
  for y in [2.1,5.95]:f('Metal',i*7.8+j*.279,y,2.157,.057,.057,.035)
 for j in range(11):f('Basalt',i*15.58,2.513+j*.568,2.619,5.20,.017,.045)
 for j in range(6):f('Marble',i*7.8,1.48+j*1.547,2.,1.78,.033,.037)
letter('Ink','东北师范大学',lambda x,y,z:Q(x,9.642+y,1.811+z),1.483,1.704,.132,False,.166)
for i,txt in [(-1,'东北师范大学'),(1,'净月校区')]:
 letter('Plate',txt,lambda x,y,z:Q(x+7.8*i,4.017+y,2.131+z),.421,.479,.027,True)
for i in range(-6,7):
 u=i*1.719
 f('Graphite',u,11.14,-.974,.28,.084,.36)
 f('Chalk',u,11.088,-.974,.21,.032,.283)

f('Graphite',0,2.083,0,1.601,4.196,2.129);f('Basalt',0,4.299,0,2.103,.177,2.761)
for v in [-1,1]:
 f('GlassBlue',0,2.85,1.071*v,1.501,1.764,.09)
 for u in [-.47,0,.47]:f('Slate',u,2.866,v*1.13,.045,1.811,.042)
 f('Gild',0,1.787,1.105*v,1.556,.095,.115)
 f('Gild',0,.503,1.107*v,1.556,.096,.108)
for y,matl in [(.066,'Stair'),(.18,'Graphite')]:f(matl,0,y,1.153,2.154,.191,5.16)
for i in range(-4,5):f('Gild' if i%2==0 else 'Graphite',i*.246,.25,3.781,.252,.394,.107)
# threshold paving and diagonal lines in front of East Gate
f('Apron',0,-.019,11.19,32.2,.069,15.67)
for s in [-1,1]:
 for i in range(-10,11):
  t=i*2.27;l=max(-7.68,-16-t);v=min(7.68,16-t)
  if v<=l:continue
  a1=Q(t+l,0,11.16+l*s);a2=Q(t+v,0,11.16+v*s)
  flatline('Concrete',(a1[0],a1[2]),(a2[0],a2[2]),.094,.023+.002*s)
for j,(x,z) in enumerate([(-339,-175.6),(-674,-175.6)]):
 group('0'+str(j+3)+' • 环路门 / West')
 f=face(x,z,pi)
 for s in [-1,1]:
  f('Granite',9*s,4,0,2.59,8.03,3.93)
  f('Stone',9*s,.87,0,2.72,1.74,4.24)
  for i in range(1,8):f('Stone',9*s,i,0,2.65,.044,4.06)

# Clock tower and upper lightwell

group('02 • 红砖钟楼 / Clock Tower')
X,Z=-97,-41
for c,y,w,h,d in [('Granite',1.25,8,2.5,8),('Brick',15.4,7.7,27.5,7.7),('BrickDark',28.5,8.04,2.0,8.04),('Coping',32.15,7.92,6.8,7.92),('Brick',36.45,6.82,2.3,6.82),('Coping',37.81,7.4,.46,7.4),('Coping',38.16,7.76,.28,7.76),(zinc,38.39,8.1,.18,8.1)]:
 box(c,X,y,Z,w,h,d)
for a in [i*pi/2 for i in range(4)]:
 f=face(X,Z,a)
 for i in [-1,1]:
  f('BrickDark',i*3.4,15,3.95,.72,28.8,.31)
  f('Brick',i*3.46,14.8,4.126,.42,28,.06)
 for i in range(4):
  u=(i-1.5)*1.34
  f('BrickDark',u,15.4,3.87,.99,24.5,.13)
  f('GlassBlue',u,15.35,3.963,.69,24.0,.1)
  for j in range(7):f(white,u,4.15+3.47*j,4.02,.72,.115,.12)
  f('Onyx',u,36.47,3.419,.85,1.2,.05)
  for j in range(6):f(zinc,u,35.95+.19*j,3.48,.84,.062,.14)
 for u in [-3.65,3.65]:f(white,u,32.5,4.01,.24,6.6,.21)
 
 
for y,h,s in [(1.55,.33,8.65),(27.44,.22,8.37),(28.9,.45,8.56),(29.22,.18,8.83),(35.41,.34,8.4),(35.7,.25,8.7)]:
 band('Coping',X,y,Z,s,s,h)
# Clock. White square housing, dark dial and open triangular crown seen in #05/#45.
for a in [i*pi/2 for i in range(4)]:
 f=face(X,Z,a)
 f('Marble',0,32.42,4.219,7.272,6.488,.463)
 f('Graphite',0,32.42,4.471,5.756,5.756,.144)
 # Relief index batons and hands rather than the old flat clock dial.
 def dial(u,y,v):return fb(X,32.42+y,Z,a,u,v)
 for j in range(60):
  d=TAU*j/60;r=2.214 if j%5 else 1.947
  rod('Chalk',dial(2.481*sin(d),2.481*cos(d),4.579),dial(r*sin(d),r*cos(d),4.579),.047 if j%5 else .094,n=6)
 for d,h,r,v,c in [(pi*.751,1.476,.119,4.67,'Marble'),(pi,2.061,.083,4.739,'Chalk'),(.878*TAU,2.24,.039,4.80,'Honey')]:
  rod(c,dial(-.294*sin(d),-.294*cos(d),v),dial(h*sin(d),h*cos(d),v),r,r*.548,n=7)
 rod('Honey',dial(0,0,4.561),dial(0,0,4.85),.159,n=12)
 for s in [-1,1]:f('Marble',s*3.72,32.33,4.246,.351,6.953,.649)
 for i in range(5):f('Marble',0,36.103+i*.334,3.779,7.894,.239,.475)
for s in [-1,1]:
 for t in [-1,1]:
  rod('Marble',(X+3.705*s,38.438,Z+3.705*t),(X,45.811,Z),.51,.335,5)
  rod('Marble',(X+2.995*s,38.433,Z+2.995*t),(X,44.535,Z),.418,.266,6)
rod('Silver',(X,45.78,Z),(X,50.654,Z),.095,.035,7)
ball('Gild',X,50.697,Z,.102,.102,.102,8)
box('BrickDark',X,20.2,Z,8.02,15.19,8.02)
for s in [-1,1]:
 for h in [14.6,23.4]:
  for side in [-1,1]:box('Brick',-76+h*.21+side*1.11,3.5,s*h, .515,7.07,.537)
 for t in [-1,1]:
  a1=(-76+14.6*.21+t*1.11,14.6*s)
  a2=(-76+23.4*.21+t*1.11,23.4*s)
  along('BrickDark',a1,a2,.585,.597,7.013)
  along('Coping',a1,a2,.621,.113,7.372)

# Entrances matched to photographed features; location and view axes are not survey data.
def doors(x,z,a,wide=7.7):
 f=face(x,z,a);f('Graphite',0,1.744,0,wide,3.492,.276)
 for j in range(6):
  u=(j-2.5)*wide/6
  f('GlassBlue',u,1.69,.178,wide/6-.087,3.243,.092)
  for s in [-1,1]:f('Metal',u+s*(wide/12-.038),1.777,.222,.067,3.418,.084)
  for h in [.232,1.031,2.758,3.332]:f('Metal',u,h,.219,wide/6,.077,.058)
  if j in [1,2,3,4]:
   g=u+(-1 if j%2==1 else 1)*(wide/12-.192)
   for h in [.931,1.774]:f('Silver',g,h,.31,.046,.048,.204)
   f('Silver',g,1.34,.414,.056,.921,.061)
 for i in range(3):f('Granite',0,.094-i*.035,.493+i*.674,wide+2.101+i*.52,.128,.689)
group('04 • 传媒 / brick portal')
def mediaPortal(x,z,a):
 f=face(x,z,a);J=lambda u,y,v:fb(x,y,z,a,u,v)
 f('BrickDark',0,10,.152,18.9,19.769,.527)
 for i in range(6):
  u=(i-2.5)*3.09
  for j in range(4):
   y=5.843+3.86*j;f('Coping',u,y,.432,1.883,2.436,.061);f('Glass',u,y,.491,1.673,2.24,.076)
   for t in [-1,1]:f('Metal',u+t*.321,y,.577,.054,2.234,.072)
   f('Metal',u,y+.454,.587,1.707,.068,.072)
 for u in [-9.359,-7.61,7.61,9.359]:
  f('BrickDark',u,9.984,1.248,1.25,20.064,2.831)
  for k in range(39):f('Brick',u,k*.503+.11,2.671,1.256,.026,.031)
 for y in [4.156,19.939]:f('Coping',0,y,1.067,20.711,.273,2.683)
 f('Roof',0,3.798,2.328,13.53,.441,4.418)
 f('Onyx',0,4.154,4.569,11.91,.914,.153)
 letter('Honey','传媒科学学院',lambda u,v,d:J(u,v+4.157,d+4.672),.92,.678,.088)
 doors(*[J(0,0,.569)[i] for i in (0,2)],a,10.31)
 for k in range(-4,5):f('Metal',k*1.329,3.555,2.665,.037,.047,3.434)
mediaPortal(-92.95,42.78,2.293)
group('04 • 信息科学与技术学院 / beveled curtain wall')
# #12 and #49: a bevel at the corner, two recessed screened flanks, high central bay, steel crown.
def infoPortal(x,z,a):
 f=face(x,z,a);J=lambda u,y,v:fb(x,y,z,a,u,v)
 f('Onyx',0,9.411,.204,14.366,18.89,.441)
 for j in range(7):
  u=(j-3)*1.812;d=2.49-.031*u*u
  for k in range(6):
   h=1.631+k*3.046
   f('GlassBlue' if (k+j)%4 else 'Glass',u,h,d,1.788,3.014,.061)
   for i in [-1,1]:f('Slate',u+i*.91,h,d+.054,.063,3.086,.138)
   f('Silver',u,h+1.493,d+.107,1.822,.069,.086)
 for side in [-1,1]:
  u=side*6.799
  f('Brick',u,9.64,1.71,1.786,19.266,4.357)
  f('Granite',u,.47,1.71,1.844,.967,4.411)
  f('Coping',u,19.271,1.71,1.863,.24,4.561)
  for j in range(55):f('BrickDark',u,j*.336+.78,3.896,1.792,.022,.037)
  # tall side light with mullions, returned into the facade
  A=J(side*10.822,0,-2.484);q=face(A[0],A[2],a+side*.747)
  for j in range(-2,3):
   for k in range(5):
    q('GlassBlue',j*1.44,k*3.166+1.58,1.355,1.434,3.081,.26)
    q('Metal',j*1.44-.716,k*3.166+1.58,1.524,.088,3.166,.122)
  q('BrickDark',0,17.244,1.133,8.311,3.1,1.139)
  for j in range(5):q('Metal',0,j*3.166+3.153,1.585,7.31,.082,.107)
 for u in [-5.67,-4.91,4.91,5.67]:f('Silver',u,10.593,2.339,.127,16.452,.131)
 for j in range(5):
  y=18.661+.429*j
  def rim(t):return J(7.15*sin(t),y,3.999*cos(t)-.304)
  for i in range(28):
   t=(i-14)*pi/28;l=rim(t);r=rim(t+pi/28)
   rod('Slate',l,r,.115,n=7)
   if i%4==0 and j==0:rod('Metal',l,(l[0],y+1.784,l[2]),.14,n=7)
 f('Onyx',0,4.05,4.177,11.709,.393,3.638)
 f('Metal',0,4.304,4.177,11.983,.117,3.755)
 for k in [-5.33,-3.554,-1.777,0,1.777,3.554,5.33]:f('Metal',k,3.817,4.211,.102,.152,3.656)
 for k in [-5.251,-3.433,-1.716,0,1.716,3.433,5.251]:f('Chalk',k,3.713,5,.202,.051,.264)
 letter('Honey','信息科学与技术学院',lambda u,v,d:J(u,v+4.806,d+5.874),1.033,.89,.125)
 doors(*[J(0,0,2.501)[i] for i in (0,2)],a,10.789)
infoPortal(-227.855,141.82,.425)
box('Pavers',-223.74,.003,150.946,14.022,.049,17.51,.425)
group('04 • 综合教学楼 / entrance')
fa=face(-276,178.515,pi)
fa('BrickDark',0,9.461,1.189,22.23,19.02,2.514)
for k in range(7):
 fa('GlassBlue',(k-3)*2.34,9.82,2.481,2.26,18.32,.093)
 fa('Brick',(k-3)*2.34-1.15,9.82,2.776,.288,18.73,.712)
for j in range(6):fa('Metal',0,j*3.078+3.104,2.546,16.513,.148,.137)
for s in [-1,1]:fa('BrickDark',s*8.253,9.61,2.882,.639,19.514,1.51)
letter('Honey','综合教学楼',lambda u,v,d:fb(-276,10+v,178.515,pi,9.657+u,2.536+d),1.127,2.101,.099,True)
fa('Coping',0,4.04,3.821,11.31,.233,3.47)
doors(-276,175.78,pi,9.8)
band('Pavers',-276,.008,169.347,11.18,14.91,.053)
# A single low link at Winter apartments. The middle remains passable along the traced path.
group('04 • 冬华 / low entrance link · approximate')
for s in [-1,1]:
 band('Brick',-421.8,3.784,209+s*8.077,9.68,10.083,7.599)
 band('Granite',-421.8,.349,209+s*8.077,9.793,10.109,.749)
band('Brick',-421.8,5.626,209,9.682,26.266,4.073)
band('Coping',-421.8,7.66,209,9.917,26.499,.207)
for j in range(4):
 band('BrickDark',-426.362,8.406,209+(j-1.5)*7.67,.628,1.06,1.424)
band('BrickDark',-426.362,8.962,209,.68,26.201,.547)
band('Roof',-427.451,3.716,209,2.158,8.43,.342)
# Winter entrance, reference 26. Fixed end leaves and open inner pair keep the traced lane walkable.
M.update(Mahogany='67262B',Cherry='8A3733',DormPane='374653',DormBlue='172B57')
group('04 • 冬华 / red doors')
def wx(c,u,h,v,w,H,d):band(c,-426.80-v,h,209+u,d,w,H)
def dormWindow(u,h,w,H):
 wx('Coping',u,h,.067,w+.18,H+.17,.154)
 wx('GlassBlue',u,h,.16,w,H,.106)
 wx('Coping',u,h+.264*H,.241,w,.099,.078)
 for t in ([-.23] if w<4 else [-.34,-.124,.061,.298]):wx('Coping',u+w*t,h,.244,.094,H,.074)
 wx('Coping',u,h+H*.5+.17,.088,w+.302,.198,.204)
 wx('Granite',u,h-.5*H-.088,.146,w+.384,.101,.308)
for u in [-6.414,6.414]:dormWindow(u,5.976,2.879,2.178)
dormWindow(0,5.976,5.738,2.178)
dormWindow(6.414,1.994,2.964,2.128)
for i in range(8):wx('Graphite',4.99+.137*i,1.976,.315,.021,2.181,.063)
wx('Graphite',5.482,1.879,.325,1.106,.027,.048)
def leaf(u,w,v=0):
 wx('Mahogany',u,1.344,v+.183,w,2.688,.155)
 wx('DormPane',u,1.916,v+.269,w-.31,1.25,.081)
 for x in [-1,1]:wx('Cherry',u+x*(w/2-.081),1.375,v+.312,.091,2.496,.083)
 for y in [.204,1.189,2.57]:wx('Cherry',u,y,v+.311,w-.162,.134,.088)
 wx('Cherry',u,.696,v+.312,w-.32,.688,.057)
 U=u+(.5*w-.217)*(1 if u<0 else -1)
 wx('Honey',U,1.555,v+.457,.039,.589,.049)
 for h in [1.276,1.842]:wx('Honey',U,h,v+.388,.041,.048,.143)
for s in [-1,1]:
 leaf(s*2.383,1.277)
 wx('Mahogany',s*2.954,1.653,.185,.191,3.326,.281)
 for h in [.41,1.11,2.31]:wx('Honey',s*1.812,h,.212,.066,.114,.066)
 wx('Mahogany',s*1.794,1.345,-.734,.166,2.688,1.737)
 wx('DormPane',s*1.703,1.931,-.734,.043,1.23,1.328)
 wx('Cherry',s*1.703,.695,-.734,.039,.76,1.336)
 for h in [.281,1.208,2.641]:wx('Cherry',s*1.689,h,-.734,.057,.124,1.511)
for y in [2.738,3.291]:wx('Mahogany',0,y,.159,6.223,.138,.326)
for s in [-1,1]:wx('DormPane',s*1.483,3.005,.109,2.884,.412,.1)
wx('Mahogany',0,3.004,.229,.114,.604,.231)
for i in range(2):leaf(-6.414+(i-.5)*1.484,1.477)
wx('Mahogany',-6.414,2.78,.152,3.162,.272,.331)
wx('Roof',-6.414,3.27,.8,4.108,.23,1.73)
wx('Granite',0,3.851,1.178,8.269,.125,1.046)
wx('Brick',0,4.04,1.172,8.209,.271,1.026)
wx('Coping',.04,5.064,1.03,7.808,1.806,.276)
letter('DormBlue','冬华公寓',lambda x,y,z:fb(-427.995,5.26+y,209,-pi/2,x+.738,z),1.276,1.075,.104)
wx('Granite',.741,4.471,1.251,3.772,.282,.087)
letter('DormBlue','DONG HUA DORMITORY',lambda x,y,z:fb(-428.11,4.471+y,209,-pi/2,x+.741,z),.183,.164,.034)
# Simplified round, layered medallion. No photographic seal.
for c,r,x in [('Honey',.596,-428.035),('Ivory',.552,-428.098),('Granite',.44,-428.138)]:
 rod(c,(x,5.133,206.32),(x-.061,5.133,206.32),r,n=32)
for i in range(3):
 for s in [-1,1]:rod('DormBlue',(-428.221,5.173-i*.077,206.32),(-428.221,5.247-i*.077,206.32+s*.266),.022,n=7)

# Four distinct entrances from the local campus-reference set, photos 27–30.
# No facade texture. A/B wings share a low core; Yue has a glazed bay instead.
# An idealised crest is used, not the actual university seal.
M.update(SlateTile='B69F8B',Paper='FFF8E8',BlueBand='294E9E',NightSteel='33454B',Enclosure='254571',
         Deer='A7704B',Board='244667',FrameGold='BD9567',EndBrick='903E38',PavingRust='AC6750',
         FlyerRust='CF5641',FlyerWine='8A3833',FlyerSky='5485A1',FlyerOchre='E9A74D',PorticoGlass='567380')
def dormhall(o):
 nr=o['ref'];x,z,a=o['x'],o['z'],o['a'];w=o['span'];d=o['depth'];title=o['name']+'公寓'
 group('B+81 • 春华门厅' if nr==29 else '19 • '+title+' / '+str(nr))
 f=face(x,z,a)
 def J(u,h,v):return fb(x,h,z,a,u,v)
 def bar(c,u,y,v,U,Y,V,r):rod(c,J(u,y,v),J(U,Y,V),r,n=6)
 def pin(c,u,y,v,r,L):rod(c,J(u,y,v),J(u,y,v+L),r,n=20)
 def border(c,x,y,v,w,h,t=.06,d=.089):
  for k in [-1,1]:
   f(c,x,y+k*h*.5,v,w+t,t,d)
   f(c,x+k*w*.5,y,v,t,h,d)
 def grille(u,y,v,W,H,div):
  # Physically open diamond lattice clipped at its four edges.
  for i in range(-int((W+H)/div),int((W+H)/div)+1):
   for slope in [-1,1]:
    x0=max(-W/2,i*div-H/2);x1=min(W/2,i*div+H/2)
    if x1-x0>.04:bar('Metal',u+x0,y+(x0-i*div)*slope,v,u+x1,y+(x1-i*div)*slope,v,.009)
 def window(u,y,W,H,v=.035,mesh=False):
  f('Onyx',u,y,v,W+.135,H+.102,.11)
  f('GlassBlue',u,y,v+.059,W,H,.062)
  border('Coping',u,y,v+.114,W,H,.048)
  f('Metal',u-W*.166,y,v+.114,.052,H,.076)
  f('Metal',u,y+H*.238,v+.132,W,.062,.086)
  f('EndBrick',u,y+.5*H+.124,v+.106,W+.265,.149,.093)
  f('Coping',u,y+.5*H+.135,v+.164,W+.27,.117,.059)
  f('Granite',u,y-.5*H-.051,v+.144,W+.222,.118,.285)
  if mesh:grille(u-W*.33,y-.2*H,v+.188,.29*W,H*.558,.217)
 def base(u,width,v,low,high):
  n=max(1,round(width/1.151))
  f('Stone',u,(high+low)*.5,v-.081,width,high-low,.216)
  for k in range(n):
   f('Alba',u-width/2+(k+.5)*width/n,(high+low)*.5,v+.038,width/n-.023,high-low-.023,.041)
  f('Granite',u,low+.095,v+.022,width,.181,.173)
  f('Coping',u,high+.023,v+.033,width,.081,.191)
 def stairs(width,front,n):
  for i in range(n):
   h=.141*(n-i)
   f('Stair',0,(.113+h)*.5,front+.358*i-.16,width-.16*(n-i),.113+h,.543)
   f('Coping',0,.127+h,front+.358*i+.085,width-.16*(n-i),.032,.062)
 def panel(en,v,y,W,trim=False):
  f('EndBrick',0,y,v-.626,W-.045,1.263,1.317)
  f('Paper',0,y,v+.082,W,1.294,.224)
  f('Coping',0,y+.649,v+.059,W+.064,.051,.303)
  f('Enclosure' if trim else 'Granite',0,y-.697,v-.571,W+.142,.128,1.96)
  letter('DormBlue',title,lambda u,t,p:J(u+.425,y+.143+t,v+.216+p),.722,.682,.073)
  f('Granite',.426,y-.363,v+.228,2.192,.214,.095)
  f('Paper',.426,y-.357,v+.288,2.163,.179,.041)
  letter('DormBlue',en+'HUA DORMITORY',lambda u,t,p:J(u+.425,y-.361+t,v+.316+p),.101,.104,.021)
  for c,r,h in [('FrameGold',.373,0),('Ivory',.333,.049),('Metal',.27,.078),('Chalk',.244,.11)]:pin(c,-1.586,y+.032,v+.216+h,r,.044)
  for i in range(3):
   for s in [-1,1]:bar('DormBlue',-1.586,y+.059-i*.059,v+.384,-1.586+s*.182,y+.132-i*.059,v+.384,.015)
  for i in [-1,1]:
   f('Gild',i*1.343,y-.778,v-.179,.415,.031,.154)
 def cherry():
  # Three framed glazed leaves, panels below, transom and pull handles.
  v=.126
  f('Mahogany',0,1.965,.092,3.383,3.233,.218)
  f('GlassBlue',0,3.215,.247,3.152,.418,.092)
  f('Cherry',0,3.213,.32,.095,.557,.062)
  for i in [-1,0,1]:
   u=i*1.051
   f('Cherry',u,1.728,.271,1.023,2.391,.143)
   f('DormPane',u,2.096,.357,.763,1.201,.05)
   border('Mahogany',u,2.096,.391,.775,1.214,.069)
   f('GlassBlue',u,2.09,.393,.663,1.101,.065)
   border('Mahogany',u,.981,.359,.771,.599,.052)
   f('Mahogany',u,.968,.367,.617,.396,.032)
   j=u+(.36 if i<0 else -.36)
   f('Metal',j,1.69,.551,.039,.522,.044)
   for s in [-1,1]:f('FrameGold',j,1.69+s*.21,.446,.074,.056,.188)
  for u in [-1.627,1.627]:f('Mahogany',u,1.979,.368,.12,3.144,.197)
  f('Paper',-2.694,2.427,.123,.811,.492,.138)
  f('BlueBand',-2.694,2.59,.212,.779,.121,.044)
  for k in range(4):f('Onyx',-2.694,2.445-.069*k,.197,.631 if k<3 else .312,.022,.038)
  if nr==30:
   f('Lime',.032,2.236,.456,.381,.196,.032)
   for i in range(2):f('NightSteel',.03,2.274-.071*i,.476,.283,.018,.022)
  stairs(5.26,.715,3)
 def board(u,v,W,roof):
  f('NightSteel',u,1.419,v,W,1.499,.168)
  f('Board',u,1.422,v+.092,W-.153,1.331,.072)
  for s in [-1,1]:f('Metal',u+s*(W/2-.096),1.138,v,.119,2.321,.134)
  if roof:
   f('Enclosure',u,2.267,v+.134,W+.298,.196,.946)
   f('BlueBand',u,2.174,v+.614,W+.328,.129,.108)
  for i in range(6):
   q=u+W*((i+.5)/6-.5)
   accent=['FlyerWine','FlyerSky','FlyerRust','FlyerOchre','BlueBand','FlyerSky'][i]
   width=W/6-.061;cy=1.445+.043*sin(i*33)
   f('Paper',q,cy,v+.161,width,1.105,.023)
   f(accent,q,cy+.409,v+.191,width-.04,.221,.023)
   f(accent,q+width*.163,cy+.099,v+.191,width*.533,.296,.023)
   for j in range(3):
    f('NightSteel',q,cy-.178-.081*j,v+.194,width*(.83 if j!=2 else .56),.03,.019)
 if d:
  H=7.727
  f('Brick',0,H*.5-.07,-d*.5,w,H+.148,d)
  f('Coping',0,H+.035,-d*.5,w+.277,.226,d+.217)
  f('Roof',0,H+.187,-d*.5,w+.164,.099,d+.177)
  f('EndBrick',0,H-.218,-.86,w+.111,.176,1.964)
  for X,Z,W,D,K in o['boxes'][1:3]:
   box('BrickDark',X,K*.5,Z,W,K,D)
   box('Granite',X,.498,Z,W+.117,1.11,D+.063)
   box('Coping',X,K,Z,W+.284,.184,D+.201)
   box('Roof',X,K+.112,Z,W+.127,.088,D+.171)
  for s in [-1,1]:
   base(s*(w*.25+.84),w*.5-1.68,.076,.024,1.364 if nr==30 else 1.128)
   f('Granite',s*(w*.5-.24),3.779,.128,.11,7.49,.181)
   for k in range(6):f('Metal',s*(w*.5-.24),.86+1.277*k,.177,.186,.043,.176)
   window(4.103*s,5.949,1.544,2.08)
   window(4.291*s,2.334,1.487,1.947,.035,True)
   for j in range(4):
    y=(j%2)*3.32+2.081
    f('GlassBlue',s*(w*.5+.046),y,-2.647-(j//2)*(d-5.294),.16,1.94,1.889)
    f('Coping',s*(w*.5+.076),y+.987,-2.647-(j//2)*(d-5.294),.23,.105,2.024)
  window(0,5.974,2.677 if nr==30 else 1.981,2.081)
  for k in [-1,0,1]:
   for h in [2.084,5.689]:
    f('GlassBlue',3.229*k,h,-d-.069,2.112,1.949,.149)
    f('Coping',3.229*k,h+.994,-d-.084,2.343,.127,.206)
    f('Metal',3.229*k,h,-d-.167,.067,1.969,.054)
 if nr in [27,30]:
  cherry()
  panel('XING' if nr==27 else 'RI',1.372,4.515,4.782)
  # Edge paving and square tree bays flank the drive; no projected photograph.
  L=39 if nr==27 else 25.891
  f('Pavers',0,.039,1.445,11.75,.137,3.08)
  for s in [-1,1]:
   u=s*(4.46 if nr==27 else 4.121)
   f('PavingRust' if nr==27 else 'SlateTile',u,.042,1.263+L/2,2.677,.167,L)
   for k in [-1,1]:f('Coping',u+k*1.271,.098,1.263+L/2,.126,.145,L)
   for i in range(int(L/.71)):f('Deer',u,.125,1.666+i*.71,2.437,.013,.025)
   for k in [-.381,.381]:f('Deer',u+k,.125,1.26+L/2,.021,.014,L)
  if nr==27:board(6.94,3.799,3.862,1)
  if nr==30:
   # Four-column bicycle canopy + deep blue folded lip and trusses.
   for m in [4.313,8.09,12.023]:
    for u in [4.289,7.156]:
     f('Metal',u,1.366,m,.09,2.699,.104)
     bar('Silver',u,2.026,m,5.673,2.732,m,.047)
    f('NightSteel',5.703,2.578,m,3.049,.104,.12)
   for i in range(8):
    u=4.18+i*.442;h=2.843-.123*(u-5.73)**2
    f('Enclosure',u,h,8.117,.493,.099,8.299)
    f('BlueBand',u,h-.079,12.241,.479,.193,.086)
    f('NightSteel',u,h+.066,8.117,.053,.054,8.378)
   for i in range(3):
    # Wheel hoops and return rail, not extra playable bicycles.
    for k in range(9):
     t=k*pi/9;T=t+pi/9
     bar('Silver',5.72+.551*cos(t),.192+.583*sin(t),5.84+1.62*i,5.72+.551*cos(T),.192+.583*sin(T),5.84+1.62*i,.027)
   f('NightSteel',5.738,.185,7.533,1.847,.153,5.638)
 elif nr==29:
  # Ref 29: opaque lower sill, diamond screen, door at the return; not a tunnel.
  f('PorticoGlass',0,1.76,.981,5.959,3.421,1.955)
  for s in [-1,1]:
   f('Brick',s*2.958,1.863,1.768,.427,3.777,.514)
   f('Brick',s*2.97,.643,.841,.316,1.226,1.74)
  base(0,6.178,2.023,.047,1.172)
  for k in [-3,-1,1,3]:f('Coping',.904*k,2.237,2.02,.079,2.322,.117)
  grille(0,2.342,2.123,5.334,2.21,.294)
  f('Coping',0,3.564,1.133,8.044,.24,2.615)
  for i in range(53):f('Metal',.112*(i-26),3.447,2.066,.03,.114,.171)
  panel('CHUN',2.095,4.358,5.692)
  board(-7.91,1.1,4.32,1)
  f('PavingRust',0,.031,4.906,19.776,.169,9.83)
  for i in range(23):f('Deer',.84*(i-11),.115,4.906,.022,.015,9.831)
  for i in range(12):f('Deer',0,.115,.853*i,19.775,.017,.022)
  f('Coping',0,.104,9.76,19.787,.117,.124)
 else:
  # Photo 28: door directly in a wing. Rectangular glazed projection, blue tapes.
  f('Granite',0,1.794,-.092,13.771,3.772,.75)
  for i in range(-6,7):
   for j in range(4):
    f('Alba',1.041*i,.463+.929*j,.31,1.028,.902,.068)
  for s in [-1,1]:
   window(s*4.668,2.128,1.322,1.872,.411,True)
   f('BrickDark',s*3.27,9.519,.204,.229,11.89,.313)
   f('NightSteel',s*2.421,2.061,1.258,.113,3.543,2.111)
   f('PorticoGlass',s*2.43,2.188,1.27,.067,3.066,2.062)
  f('DormPane',0,2.008,2.21,4.905,3.734,.173)
  for i in range(4):
   u=(i-1.5)*1.214
   f('PorticoGlass',u,1.779,2.322,1.124,2.531,.072)
   f('GlassBlue',u,3.437,2.322,1.113,.743,.072)
   h=.206*(-1 if i%2==0 else 1)
   for t in [-.023,0,.023]:bar('BlueBand',u-.534,1.974-h+t,2.403,u+.534,1.974+h+t,2.403,.04)
   border('NightSteel',u,1.77,2.37,1.159,2.593,.078)
  border('NightSteel',0,3.428,2.373,4.917,.818,.062)
  for q in [-.103,.103]:f('FrameGold',q,1.677,2.441,.036,.356,.062)
  f('Enclosure',0,4.026,1.362,5.822,.199,2.582)
  stairs(5.365,2.561,2)
  panel('YUE',2.503,4.84,5.696,True)
  f('PavingRust',0,.04,5.19,24,.141,3.02)
  for i in range(39):f('Deer',.61*(i-19),.114,5.19,.021,.018,3.021)
for o in D5['halls']:dormhall(o)


# Wrapping, concave library. The plan follows the glass face; darker frame and central convex pediment.
group('05 • 净月图书馆 / Library')
X=-384.55;Z=2
p=lambda a,R:(X-R*cos(a),Z+R*sin(a))
pts=[p(a*1.435/20,31.4) for a in range(-20,21)]
for k,(ax,az) in enumerate(pts[:-1]):
 bx,bz=pts[k+1]
 dx,dz=bx-ax,bz-az;w=math.hypot(dx,dz)
 f=face((ax+bx)*.5,(az+bz)*.5,math.atan2(dz,-dx))
 f('GlassBlue' if k%5 else 'Glass',0,14,0,w+.067,26.9,1.11)
 f('Granite',0,2,.28,w+.11,4.35,1.56)
 f('BrickDark',0,27.08,.38,w+.09,3.77,2.06)
 f('Metal',0,28.91,.64,w+.26,.24,2.61)
 f('Metal',w*.5,15,.585,.094,21.01,.193)
 for i in range(1,8):f('Metal',0,3.09*i+2,.587,w+.13,.078,.085)
 if k<15 or k>24:
  f('Coping',0,4.1,1.91,w+.21,1.13,4.37)
  f('Coping',0,4.59,3.56,w+.12,.31,.96)
  f('Coping',0,5.72,3.65,w+.13,.18,.29)
  for i in [-1,0,1]:f('Coping',i*w*.341,5.1,3.65,.14,1.29,.17)
 if k in [0,39]:f('BrickDark',0,14,.47,1.33,28,2.04)
for i in range(25):
 band('Stair',-394.97-i*.482,.085+i*.092,2,.53,17.9,.21+i*.185)
for s in [-1,1]:
 for h in range(5):band('Coping',-400-h,.15+h*.15,2+s*8.9,3,.77,.34+h*.29)
 along('Granite',(-394.7,2+s*9),(-407,2+s*9),.69,1.01,.55)
 rod('Coping',(-394.4,.49,2+s*9),(-407,5.13,2+s*9),.28,n=7)
band('Granite',-410,2.28,2,8.62,20.26,4.52)
for j in [1,2,3,4,5,6,7,8]:
 band('Stone',-395.1-(j*3)*.482,.2+.184*(j*3),2,.14,17.8,.061)
band('GlassBlue',-407,6.52,2,2.21,17.6,4.2)
band('Onyx',-405,9.16,2,2.93,19.1,1.18);band('Coping',-404.52,9.87,2,4.46,19.8,.28)
for i in range(9):box('Metal',-405.79,6.45,2+(i-4)*2.14,.151,3.82,.14)
band('BrickDark',-423,29.4,2,8.5,31.52,5.41)
band('Coping',-423,32.17,2,8.96,31.86,.23)
# Angular red-and-white roof cap at the three main academies
for x,z,w,d,h in [(-142,-42.4,77,10,19.75),(-139,52,69,18,19.75),(-257,-44,82,12,19.75)]:
 band('Coping',x,h+.48,z,w,d,.69);band('Roof',x,h+.92,z,w+.49,d+.42,.15)
# The silver installation, framed by 10 green wedges and the wider gap on its library side.
group('06 • 旭日广场 / Sun Plaza')
cy('Granite',0,-.125,0,58.12,.252,150)
cy('Pavers',0,-.078,0,57.64,.179,150)
ring('Coping',0,0,55.75,.63,.026,132)
for i in range(12):
 a=TAU*i/12
 if i in (8,9):continue
 for c,r1,r2,pad,y in [('A64D38',25.6,55.13,.029,.044),('Meadow',26.1,54.77,.039,.079)]:
  ring(c,0,0,(r1+r2)*.5,r2-r1,y,11,a+pad,a+pi/6-pad)
 aa=a+pi/12
 for s in [-1,1]:
  q=(sin(aa)*49,cos(aa)*49)
  v=(sin(aa+s*.151)*31,cos(aa+s*.151)*31)
  flatline('Lime',q,v,1.06,.105)
  cy('Mulch',sin(aa+s*.156)*47,.091,cos(aa+s*.156)*47,2.21,.078,18,2.11)
 cy('Mulch',sin(aa)*33.5,.098,cos(aa)*33.5,2.83,.076,22,2.72)
 for m in [19,21,23]:ring('Granite',0,0,m,.28,.054,13,a+.029,a+pi/6-.029)
 flatline('Stone',(sin(a)*16,cos(a)*16),(sin(a)*25.4,cos(a)*25.4),1.3,.071)
ring('Granite',0,0,16,.54,.059,80)
for i in range(60):
 a=i*TAU/60;box('Coping',sin(a)*63.1,.027,cos(a)*63.1,2.8,.036,.14,a)
# Plaza paving: recent drone footage shows a flush square inside the circular podium.
band('LimestoneShade',0,.045,0,15.81,15.81,.085)
band('Limestone',0,.077,0,15.39,15.39,.048)
for i in range(-7,8):
 band('LimestoneShade',i,.109,0,.027,15.39,.012)
 band('LimestoneShade',0,.108,i,15.39,.029,.009)
for r0 in [8.32,13.18,13.61]:ring('Stone',0,0,r0,.184,.074,88)
for i in range(12):
 if i in [8,9]:continue
 a=TAU*(i+.5)/12
 for j in [-1,1]:
  # amber seasonal flowers in pointed beds, low greenery
  p1=(sin(a)*49,cos(a)*49);p2=(sin(a+j*.151)*31,cos(a+j*.151)*31)
  flatline('Mulch',p1,p2,1.188,.116)
  for n in range(14):
   t=n/14
   # WebGL adds individual blooms at runtime, not a strip of gold half-spheres.
# Sculpture. Three curved tapering trunks on independent footings, a toroidal open crown
# of irregular mirrored tetrahedra. Radius is estimated from the span on the user's aerial.
group('07 • 大菜花 / Prism canopy')
flower=random.Random(9202)
def radial(a,r,y):return Vector((cos(a)*r,y,sin(a)*r))
def sweep(c,points,n=14):
 v=[];f=[];last=None
 for i,(q,r0) in enumerate(points):
  u=(points[min(i+1,len(points)-1)][0]-points[max(0,i-1)][0]).normalized()
  if last is None:b=u.cross(Vector((0.,0.,1.)) if abs(u.z)<.97 else Vector((0.,1.,0.))).normalized()
  else:b=(last-u*last.dot(u)).normalized()
  last=b;t=u.cross(b)
  for k in range(n):
   a=k*TAU/n
   v.append(q+r0*(cos(a)*b+sin(a)*t))
   if i:
    x=i*n+k;y=i*n+(k+1)%n;f.append((x-n,y-n,y,x))
 f.append(tuple(reversed(range(n))));f.append(tuple(range(len(v)-n,len(v))))
 shape(c,v,f)
def curve(c,p,q,t,r0,r1,steps=8):
 sweep(c,[(p*(1-i/steps)**2+q*(2*(1-i/steps)*i/steps)+t*(i/steps)**2,r1+(r0-r1)*(1-i/steps)**1.38) for i in range(steps+1)],10)
for m in range(3):
 a=m*TAU/3
 roots=[(2.73,.085,.541),(2.714,.24,.505),(2.697,.581,.456),(2.697,.96,.422),(2.784,1.69,.382),(2.989,2.489,.342),(3.334,3.31,.317),(3.81,4.03,.296),(4.35,4.535,.292),(5.057,5.137,.238),(5.861,5.577,.16),(6.894,6.008,.089)]
 sweep('Stem',[(radial(a,p,y),w) for p,y,w in roots[:7]],23)
 for side in [-1,1]:
  # An open eye appears in projection below the canopy; mirror the fork on each pier.
  def Qh(u,h,dp):return radial(a,dp,h)+radial(a+pi/2,side*u,0)
  root=Qh(.03,3.19,3.277)
  first=Qh(.95,4.19,3.98)
  curve('Stem',root,Qh(.976,3.824,3.492),first,.34,.239,10)
  curve('Stem',first,Qh(.89,5.13,4.844),Qh(.004,5.309,5.43),.242,.166,10)
  fan=Qh(1.66,5.103,4.61)
  curve('Stem',first,Qh(1.034,4.691,4.367),fan,.242,.196)
  curve('Stem',fan,Qh(2.919,5.715,5.214),Qh(4.833,5.997,5.516),.201,.087)
  curve('Stem',Qh(.022,5.31,5.432),Qh(.795,5.769,5.863),Qh(1.138,6.32,6.89),.192,.081)
  curve('Stem',fan,Qh(2.311,5.446,5.873),Qh(2.98,6.12,6.413),.179,.088)
  curve('Stem',Qh(.92,3.984,3.923),Qh(2.427,5.202,3.91),Qh(5.72,6.187,3.895),.196,.079)
  curve('Stem',Qh(4.02,5.564,3.905),Qh(4.595,5.949,4.05),Qh(4.703,6.337,4.514),.111,.041)
  curve('Stem',Qh(2.381,5.357,4.983),Qh(3.031,5.759,5.471),Qh(3.433,6.257,6.282),.116,.034)
for m in range(3):
 a=m*TAU/3
 for h,r,matl in [(.036,.723,'Granite'),(.095,.634,'Metal'),(.158,.571,'Stem')]:
  cy(matl,*radial(a,2.729,h),r,.071,24)
 for j in range(12):cy('SteelBolt' if 'SteelBolt' in M else 'Slate',*(radial(a,2.729,.155)+radial(j*TAU/12,.595,0)),.025,.056,6)
 for j in [-1,1]:
  for k in range(6):
   t=.119+k*.124
   rod('Silver',radial(a+j*t,5.95,6.456),radial(a+j*(t+.114),7.85,6.39),.034,n=6)
for R,h in [(6,6.54),(7.24,6.046),(7.93,6.404)]:
 tor('Lattice',(0,h,0),R,.063,'y',96,6)
for j in range(54):
 t=j*TAU/54;offset=TAU/108
 for s in [-1,1]:
  rod('Lattice',radial(t,6,6.54),radial(t+offset*s,7.24,6.046),.037,n=5)
  rod('Lattice',radial(t+offset*s,7.24,6.046),radial(t,7.93,6.404),.034,n=5)
prisms=['0A6374','8D2025','145C4B','097F7B','D47128','323D59','64283A','CDA055','1F3341','9A5428','507B4B','25305D','B73535','124454']
for n,(R,h,N,scale) in enumerate([(8,6.599,78,.458),(7.817,7.073,78,.452),(7.293,7.27,72,.42),(6.706,7.051,68,.446),(6.144,6.65,62,.465),(6.761,6.305,64,.445),(7.316,6.027,69,.381)]):
 for i in range(N):
  a=TAU*(i+.271*n+.22*flower.random())/N;vary=flower.uniform
  mid=radial(a,R+vary(-.162,.161),h+.14*sin(3*a)+.083*cos(7*a)+vary(-.129,.129))
  b=(n%7)*TAU/7+vary(-.293,.293)
  norm=radial(a,cos(b),sin(b)).normalized();right=radial(a+pi/2,1,0);up=norm.cross(right)
  phi=vary(-.89,.89)+pi*(i%2);size=scale*vary(.814,1.166)
  pts=[mid+size*(cos(phi+j*TAU/3)*right+sin(phi+j*TAU/3)*up) for j in range(3)]+[mid+norm*size*vary(.72,1.37)]
  if i%3==1:
   # Raised seam plates and fasteners at the corners of the jewel edges.
   ball('Silver',*pts[3],.041,.041,.041,6)
  for j in range(3):
   q=(j+1)%3;shape(flower.choice(prisms),[pts[j],pts[q],pts[3]],[(0,1,2),(2,1,0)])
   rod('Lattice',pts[j],pts[q],.0205,n=4)
   rod('Lattice',pts[j],pts[3],.019,n=4)
  shape(prisms[(n*3+i*7+1)%len(prisms)],pts[:3],[(0,2,1),(1,2,0)])

# Two planted gardens and the motto in front of the library
group('08 • 步行街 / Axis')
for i in [-1,0,1]:
 x=-137+21*i
 band('Concrete',x,.006,-.5,16.3,12.7,.051)
 band('Meadow',x,.086,-.5,15.74,12,.11)
 if i==0:band('Mulch',x,.142,-.5,10.89,9.6,.094)
 else:cy('Mulch',x,.141,-.5,5.26,.084,3 if i<0 else 32)
for s in [-1,1]:
 for d in range(24):
  x=-318+d*4.17;z=-1+math.sin(d*.91)*6.2+s*(.7+math.cos(d*1.17))
  flatline('Granite',(x,z),(x+4.17,-1+math.sin((d+1)*.91)*6.2+s*(.7+math.cos((d+1)*1.17))),1.62,.083)
  if d%2==0:cy('Mulch',x,.032,8*s-1.54,1.68,.113,14,1.594)
 for i in range(93):
  x=-369.3+3.17*i
  if -353<x< -335 or -216<x< -188:continue
  # Inset joints, not steps: top is 1.2 mm above the -19 mm paving plane.
  band('Granite',x,-.0248,s*17-1,.2,9.8,.014)
# Sloped school motto plaque #08: local y up, text rises away from observer.
group('08 • 校训石 / motto stone')
for i in range(4):band('Granite',-90.5,.112+.22*i,0,3.39-.298*i,12.17-.39*i,.22)
crossSection=[(-91.499,.854),(-89.406,.854),(-89.406,.994),(-90.622,1.831),(-91.499,1.831)]
V=[(x,y,z) for z in [-5.619,5.619] for x,y in crossSection]
shape('Chalk',V,[tuple(reversed(range(5))),tuple(range(5,10))]+[(i,(i+1)%5,(i+1)%5+5,i+5) for i in range(5)])
letter('Jade','勤奋创新 为人师表',lambda x,y,z:(-90.014-.824*y+.568*z,1.416+.567*y+.824*z,-x),.948,1.07,.043,False,.076)
# Four separate references. Orientation and height are approximate. No photographic projection.
M.update(PineShade='30454B',BrickRose='963F32',BrickMould='863E32',Aluminium='D7D8CE',WeatherSeal='263A43',Ocean='1D97CE',Copper='B69A65',DarkOak='5F3731',DormPane='374653',Sand='BFAE9B')
def new_face(x,z,a):
 return face(x,z,a),lambda u,y,v:fb(x,y,z,a,u,v)
def shop(f,w,H,n,depth,h0=0,ledges=True):
 for k in range(n):
  u=(k-(n-1)/2)*w/n
  f('GlassBlue' if k%4 else 'Glass',u,H/2+h0,depth,w/n-.072,H,.146)
  for s in [-1,1]:
   f('PineShade',u+s*(w/n/2-.018),H/2+h0,depth+.096,.069,H+.09,.129)
  for y in [.096,H*.727,H-.042]:
   f('WeatherSeal',u,y+h0,depth+.096,w/n,.078,.197)
  if n%2==0 and k in [n//2-1,n//2]:
   f('Silver',u+(1 if k==n//2-1 else -1)*(w/n*.5-.182),h0+1.385,depth+.311,.046,.867,.06)
def stairs(f,J,width,n,pre,h):
 for i in range(n):f('Stair',0,(n-i)*h/2,pre+.336*i,width,(n-i)*h,.344)
 for s in [-1,1]:
  u=s*(width*.5-.117)
  for j in range(0,n,3):
   rod('Silver',J(u,(n-j)*h,pre+j*.336),J(u,(n-j)*h+1.022,pre+j*.336),.041)
  for y in [.193,.646,1.032]:rod('Silver',J(u,h*n+y,pre),J(u,h+y,pre+.336*(n-1)),.042,n=9)
def entranceLamp(x,z):
 cy('Plate',x,1.791,z,.069,3.588)
 cy('Plate',x,.435,z,.148,.868,12,.101)
 for k in range(5):
  a=k*pi*.5;u=x+(.566*sin(a) if k<4 else 0);w=z+(.566*cos(a) if k<4 else 0);y=3.417 if k<4 else 3.928
  rod('Graphite',(x,2.978,z),(u,y-.197,w),.041)
  ball('Alba',u,y,w,.238,.235,.238,14);cy('Graphite',u,y-.201,w,.14,.071,10)
# Environment: blue letters, glass lobby, staircase facing the interior of the U as seen in #51.
group('12 • 环境学院 / south court')
# Entry hardware, transom and double clear door leaves. Sizes inferred, not surveyed.
def glazed_door(f,h,v,span,pairs):
 for i in range(pairs):
  width=span/pairs;u=width*(i+.5-pairs*.5)
  f('Glass',u,h+1.484,v,width,2.92,.135)
  f('WeatherSeal',u,h+2.975,v+.074,width,.162,.168)
  f('Slate',u,h+.088,v+.147,width,.162,.144)
  for side in [-1,1]:
   f('Aluminium',u+side*(.5*width-.049),h+1.514,v+.092,.108,3.012,.149)
   f('Slate',u+side*.041,h+1.501,v+.12,.062,2.84,.118)
   for y in [.923,1.799]:f('Silver',u+side*.164,h+y,v+.23,.045,.047,.177)
   f('Silver',u+side*.164,h+1.361,v+.31,.043,.913,.049)
   f('Aluminium',u+side*.221*width,h+.817,v+.115,width*.406,.071,.089)
f,J=new_face(-266.42,198.91,.012)

f('BrickRose',0,10.084,.218,60.73,20.34,.532)
f('Granite',0,.947,.804,60.497,1.961,1.462)
shop(f,56.92,3.837,32,1.421,1.995)
f('Slate',0,5.856,1.585,57.77,.223,.69)
for level in range(4):
 y=7.723+level*3.533
 for k in range(17):
  u=(k-8)*3.421
  f('GlassBlue',u,y,.536,2.478,2.496,.136)
  for t in [-1,1]:
   f('BrickMould',u+t*1.446,y,.617,.24,3.444,.274)
   f('Aluminium',u+t*1.223,y,.619,.055,2.514,.098)
  for t in [-.43,.43]:f('Metal',u+t,y,.657,.039,2.459,.065)
  f('Aluminium',u,y+.497,.657,2.498,.064,.099)
  f('BrickMould',u,y-1.358,.691,2.99,.168,.349)
  if (k+level*3)%4==1:
   f('Aluminium',u+.513,y-1.396,1.006,.816,.537,.644)
   for j in range(4):f('Slate',u+.513,y-1.54+j*.081,1.333,.571,.021,.022)
glazed_door(f,1.993,1.79,8.74,4)
f('Ink',0,4.872,1.968,7.307,.434,.116)
for j in range(5):
 f('Slate',0,4.913+(.022*j),2.114,6.89,.015,.034)
f('Graphite',0,5.714,2.871,12.265,.347,3.119)
f('Onyx',0,5.352,4.451,10.523,.454,.095)
letter('Ocean','环境学院',lambda x,y,z:J(x+.619,6.657+y,z+4.471),1.463,1.446,.147,False,.137)
rod('Ocean',J(-3.896,6.683,4.379),J(-3.896,6.683,4.543),.724,n=36)
for j in range(3):
 for k in range(12):
  def wave(t):return J(-4.39+t*.083,6.559+j*.134+.068*sin(t*.526),4.582)
  rod('Ivory',wave(k),wave(k+1),.028,n=5)
f('Stair',0,.989,2.726,9.911,1.98,2.533)
stairs(f,J,10.94,13,4.13,.152)
for s in [-1,1]:
 entranceLamp(*[J(s*8.94,.011,6.447)[u] for u in (0,2)])
 f('Granite',s*8.275,.271,4.584,5.591,.624,2.29)
 for k in range(9):
  v=J(s*(6.057+.538*k),.759,4.492);ball('Hedge',*v,.539,.402,.681,9)
f('Pavers',0,.008,15.192,15.119,.054,18.913)
# #13 east-facing return. Brick overhang above a darker recessed strip. No borrowed facade photograph.
group('12 • 环境学院 / return and eaves')
f,J=new_face(-221.11,198.421,1.514)
f('BrickRose',0,11.884,1.477,35.373,15.819,3.17)
shop(f,34.777,3.646,21,1.784,.305)
f('Coping',0,19.748,2.616,35.978,.29,1.39)
for i in range(8):
 u=-14.092+i*4.08
 for k in range(4):
  h=5.941+k*3.71
  f('GlassBlue',u,h,3.092,2.312,2.042,.077)
  for j in [-1,0,1]:f('Aluminium',u+j*1.139,h,3.14,.059,2.08,.066)
  f('Aluminium',u,h+.52,3.14,2.32,.064,.069)
  f('BrickMould',u,h-1.208,3.166,3.552,.351,.343)
 for s in [-1,1]:f('BrickMould',u+1.453*s,11.477,3.228,.296,14.216,.407)
f('BrickRose',-15.574,10.913,1.122,2.743,21.871,3.621)
# The four red relief letters and low irregular boulder in reference 13.
# A hand-drawn outline with three stepped 3D silhouettes, not image projection.
group('12b • 环境学院 / 景石')
M.update(Gneiss='869199',Fracture='667681',GneissN='A5ABB0',GneissWarm='989899',Ruby='AB302A')
f,J=new_face(-214.91,200.61,1.701)
cutstone=[(-2.472,-.09),(1.968,-.086),(2.983,.514),(3.281,1.14),(3.038,1.656),(2.235,1.941),(1.542,1.91),(.873,2.108),(-.416,2.124),(-1.437,1.965),(-2.523,1.873),(-3.114,1.417),(-3.278,.783)]
rng=random.Random(73);rings=[];nc=len(cutstone)
for sx,sy,d in [(.78,.87,-.974),(1.001,1.02,-.305),(.967,.94,.462),(.794,.71,.887)]:
 rings.append([J(x*sx,1.04+(y-1.04)*sy,d+(rng.uniform(-.146,.14) if d<.88 else 0)) for x,y in cutstone])
for j in range(3):
 for i in range(nc):
  k=(i+1)%nc
  A,B,C,L=rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]
  shape(rng.choice(['Gneiss','GneissN','Fracture','GneissWarm']),[A,B,C],[(0,1,2)])
  shape(rng.choice(['Gneiss','GneissN','Fracture']),[A,C,L],[(0,1,2)])
for r,s in [(0,-1),(3,1)]:
 for i in range(nc):
  shape('Gneiss',[rings[r][i],rings[r][(i+1)%nc],J(-.268,.647,-.977 if not r else .887)],[(0,1,2) if s>0 else (2,1,0)])
for i in range(22):
 u=rng.uniform(-1.972,1.962);y=rng.choice([.54,1.611])+rng.uniform(-.07,.07)
 rod('GneissN' if i%2 else 'Fracture',J(u,y,.893),J(u+rng.uniform(.05,.37),y+.047,.893),.009,.002,n=4)
letter('Ruby','环境学院',lambda x,y,z:J(x,1.099+y,z+.902),.818,.746,.052,False,.074)
for i in range(23):
 u=rng.uniform(-3.788,3.784);v=rng.uniform(.44,1.061)
 if abs(u)>2.088:ball('Hedge',*J(u,.116,v),.364,.176,.481,6)

# Law and politics: #44. Freestanding L beam, separate pillars, roof lattice and twin plaques.
group('13 • 政法学院 / red portal')
f,J=new_face(-272.74,-36.874,-.008)
f('BrickRose',0,9.876,.23,30.813,19.847,.852)
shop(f,15.19,14.338,9,.998,.539)
for k in range(4):f('Metal',0,5.034+k*2.627,1.116,15.2,.074,.11)
shop(f,10.5,3.533,6,1.536,.562)
glazed_door(f,.516,1.78,10.44,5)
for k in range(3):
 f('Slate',-.085,15.117+k*1.144,9.286,29.22,.089,.088)
for side in [-1,1]:
 f('Granite',side*6.544,.612,5.836,1.877,1.098,1.641)
 for j in range(-2,3):ball('Hedge',*J(side*6.544+j*.354,1.362,5.85),.449,.581,.657,7)
f('WeatherSeal',0,4.227,2.911,14.775,.585,3.017)
for s in [-1,1]:
 f('BrickRose',s*9.031,8.113,3.718,2.828,16.376,7.863)
 for i in range(20):f('BrickMould',s*9.031,i*.754+.561,7.674,2.867,.039,.014)
for u in [-13.96,-8.243,-5.222,11.548]:
 f('BrickRose',u,7.394,8.321,1.423,14.799,1.493)
 f('Granite',u,.24,8.321,1.463,.512,1.563)
for y in [15.677,16.822,17.982]:f('BrickRose',-.085,y,6.389,29.211,1.123,5.781)
for j in range(13):
 u=-6.779+j*1.18
 f('Aluminium',u,14.952,4.273,.135,.261,6.641)
for j in range(6):f('Aluminium',0,14.757,1.836+j*1.176,15.092,.194,.135)
for j in range(2):
 u=8.137+j*1.37
 f('DarkOak',u,2.396,7.716,1.276,1.12,.119);f('Copper',u,2.396,7.787,1.226,1.073,.055)
letter('Ink','政法学院',lambda x,y,z:J(x+8.137,2.396+y,7.823+z),.229,.241,.027)
f('Granite',0,.224,4.59,15.429,.573,7.882)
stairs(f,J,17.122,4,8.58,.128)
f('Pavers',0,.003,13.921,20.83,.049,7.829)
# The historical point 36, not a claim about the current new location on Boxue Road.
group('14 • 教学楼 36 / curved glazed corner')
cx,cz=-288.315,90.674
for j in range(24):
 a=(j-11.5)*pi/24
 f,J=new_face(cx+12.67*cos(a),cz+12.67*sin(a),pi/2-a)
 for k in range(6):
  f('GlassBlue' if j%4 else 'Glass',0,1.784+3.041*k,0,1.678,3.042,.238)
  f('Slate',.825,1.784+3.041*k,.163,.063,3.077,.118)
  f('Slate',0,3.191+3.04*k,.161,1.715,.056,.09)
 for h,d,w in [(4.73,1.572,1.833),(16.31,.601,1.751),(19.003,.362,1.746)]:
  f('WeatherSeal' if h<5 else 'Coping',0,h,d*.571,w,.94 if h<5 else .498,d+1.197)
 f('Glass',0,18.192,-.436,1.631,1.367,.431)
f,J=new_face(-275.48,90.624,pi/2)
shop(f,7.86,3.413,6,.09,.733);glazed_door(f,.742,.407,7.452,3);stairs(f,J,11.421,5,.37,.151)
for s in [-1,1]:
 f('Granite',s*7.418,.52,.762,3.144,1.076,2.04)
 for i in range(6):ball('Evergreen',*J(s*(6.281+.421*i),1.198,.849),.47,.549,.556,9)
# Original central library has no legible building-name inscription in 17/18. A separate toggle controls the overlay.
group('15 • 图书馆 / curved parapet')
for i in range(-11,11):
 a=(i+.5)*.049;X=-384.55-31.744*cos(a);Z=2+31.744*sin(a)
 f=face(X,Z,pi/2+a)
 f('BrickDark',0,30.266,0,1.79,3.431,1.245);f('Coping',0,32.003,.035,1.811,.155,1.391)

for side in [-1,1]:
 x,z=-392,2+side*12.804
 cy('Plate',x,3.914,z,.125,7.917)
 for n in range(8):
  a=n*pi/4
  rod('Silver',(x+.567*cos(a),6.924,z+.567*sin(a)),(x+.567*cos(a),8.918,z+.567*sin(a)),.062)
 for h in [6.913,7.167,8.977]:cy('Metal',x,h,z,.813,.118,8)
 cy('Ivory',x,7.977,z,.457,2.243,12);cy('Metal',x,9.244,z,.775,.469,8,.217)
 rod('Stone',(-404.9,12.88,2+side*7.352),(-404.9,9.513,2+side*7.352),.274,n=8)
rod('Stone',(-404.91,12.875,-5.544),(-404.91,12.875,9.544),.268,n=8)
# Two inclined central marble reliefs between the actual flanking stairs (#17).
# Curves are artistic embossing; the exact relief scene is not resolved.
def ramp(u,h,v):
 return (-394.86-u, .334+u*.385+h,2-v)
for start,end in [(0,5.29),(5.802,11.69)]:
 pts=[ramp(t,h,v)for h in [-.311,0]for t,v in [(start,-2.925),(start,2.925),(end,2.925),(end,-2.925)]]
 shape('Marble',pts,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)])
 for f in [0,.215]:
  for side in [-1,1]:
   rod('Coping',ramp(start,.057,side*(2.90-f)),ramp(end,.057,side*(2.90-f)),.119-f*.269,n=6)
   t=(start+f if side==-1 else end-f)
   rod('Coping',ramp(t,.053,-2.90),ramp(t,.053,2.90),.127-f*.271,n=6)
 for j in range(3):
  for d in [1,-1]:
   q=(start+end)/2+(j-1)*1.436
   prev=None
   for i in range(29):
    t=i/28*7.45;r=.12+(i/28)*.721
    A=ramp(q+sin(t)*r,.035,d*(1.34+1.132*cos(t)*r))
    if prev:rod('Stone',prev,A,.056,n=5)
    prev=A
   for i in range(6):
    a=TAU*i/6;ball('Coping',*ramp(q+.196*cos(a),.081,d*(1.33+.177*sin(a))),.173,.078,.151,7)
   ball('Stone',*ramp(q,.111,d*1.33),.133,.087,.142,7)
 for i in range(23):
  u=start+.357+i*(end-start-.714)/23
  ball('Stone',*ramp(u,.087,.286*sin((u-start)*3.734)),.183,.087,.182,6)


group('GuideLibrary • optional')
letter('Chalk','东北师范大学图书馆',lambda x,y,z:(-415.365+.0164*x*x+z,30.263+y,2-x),2.353,2.067,.181,False,.076)


cy('Coping',-202,.178,-1.5,2.64,.37,48)
cy('Onyx',-202,.519,-1.5,1.83,.48,40)
ball('Metal',-202,2.13,-1.5,1.31,1.31,1.31,20)
for s in [-1,1]:
 for j in range(6):
  box('Coping',-315+22*j,-.0251,14*s-1,.24,.014,6.13)
 for k in range(9):
  x=-182+8.7*k
  box('Coping',x,-.0251,14*s-1,.24,.014,5.6)
for s in [-1,1]:
 x=-350;z=38*s
 band('Meadow',x,.07,z,20.1,21.27,.172)
 for i in range(3):band('Hedge' if i%2==0 else 'Meadow',x,.31*i,z,19.8-i*5.2,21-i*5.2,.48)
 cy('Gild',x,1.38,z,1.63,1.56,11,.47)
# Bridge over Xiaoyanzi River; tree-lined boulevard.
group('09 • 紫光桥 / Bridge')
for s in [-1,1]:
 u=face(106,-1.42,.007)
 for i in range(23):
  x=(i-11)*1.81
  u('Granite',x,.7,10.44*s,.22,1.36,.41);u('Coping',x,1.426,10.44*s,.35,.114,.49)
  if i<22:
   for h in [.48,.92,1.26]:u(steel,x+.905,h,10.44*s,1.83,.083,.08)
 for i in range(9):box('Coping',73+i*1.14,.019,5*s-1.55,.48,.034,7.37,.007)
for x in range(138,223,8):
 band('Concrete',x,.016,-1.86,7.35,1.76,.134)
 band('Mulch',x,.054,-1.86,6.97,1.454,.124)
for cx,cz in [(-53.10,-152.75),(-23.00,-160.55)]:
 for i in range(11):
  u=(i-5)*.86
  box('Coping',cx+u*.968,.009,cz-u*.251,.48,.019,3.28,.254)
for z in range(-145,-65,8):
 x=-44.5+(z+177.8)*.258
 box('Meadow',x,.045,z,14.17,.151,8.35,.254)
 for s in [-1,1]:
  if z<-80:
   # Planting troughs use the SAME rotated frame as the raised verge.
   # Moving X only would leave one end of each strip unsupported.
   box('Mulch',*fb(x,.105,z,.254,5*s,0),1.27,.072,7.2,.254)
  box('Coping',x+s*14,.018,z,.15,.041,3,.254)
# Compact sports meshes. Runtime adds the glass, fine nets and open toroidal rims,
# all registered against the same court and post axes in lanes.json.
M.update(PitchMark='ECEBD8',Key9='B56545',GoalPipe='F0F0E7',Cage9='275B58',Guard9='224853')
def surface9(c,q,y):
 # Explicit top winding; split at every terrain slope change before raising.
 if sum(x*Z-z*X for (x,z),(X,Z) in zip(q,q[1:]+q[:1]))>0:q=q[::-1]
 for patch in drape(q):flat(c,patch,y)
def stripe9(c,p,q,w,y):
 dx,dz=q[0]-p[0],q[1]-p[1];L=math.hypot(dx,dz)
 if L<1e-4:return
 x=dz/L*w*.5;z=-dx/L*w*.5
 surface9(c,[(p[0]-x,p[1]-z),(q[0]-x,q[1]-z),(q[0]+x,q[1]+z),(p[0]+x,p[1]+z)],y)
def marks9(x,z,a,w,h,base,ball):
 def point(u,v):X,t,Z=fb(x,0,z,a,u,v);return (X,Z)
 def ln(x,z,X,Z):stripe9('PitchMark',point(x,z),point(X,Z),.114 if ball else .057,base+.008)
 def arc9(cx,cz,R,start=0,end=TAU,n=24):
  A=[point(cx+R*sin(start+(end-start)*i/n),cz+R*cos(start+(end-start)*i/n)) for i in range(n+1)]
  for p,q in zip(A,A[1:]):stripe9('PitchMark',p,q,.106 if ball else .058,base+.009)
 ln(-w,0,w,0);arc9(0,0,min(9.15,h*.221) if ball else 1.81,n=48 if ball else 24)
 for s in [-1,1]:
  ln(-w,h*s,w,h*s);ln(w*s,-h,w*s,h)
  if ball:
   long=h>39
   for dep,m in ([(5.5,9.16),(16.5,20.16)] if long else [(3.4,6.18),(10.4,12.48)]):
    ln(-m,s*(h-dep),m,s*(h-dep))
    for t in [-1,1]:ln(m*t,s*h,m*t,s*(h-dep))
   k=11 if long else 6.99;r=9.15 if long else 5.6
   t=math.acos((dep-k)/r)
   arc9(0,s*(h-k),r,(pi if s>0 else 0)-t,(pi if s>0 else 0)+t,18)
   arc9(0,s*(h-k),.086,0,TAU,8)
   for t in [-1,1]:
    ang=math.atan2(-t,-s);arc9(t*w,s*h,1,ang-pi*.25,ang+pi*.25,7)
  else:
   u=2.455;v=s*(h-5.8)
   surface9('Key9',[point(-u,s*h),point(u,s*h),point(u,v),point(-u,v)],base+.004)
   ln(-u,v,u,v);arc9(0,v,1.808,n=24)
   # Three-point arc runs into paired short straight corner segments.
   r=min(w-.54,6.745);u=min(w-.695,r-.114);t=math.asin(u/r)
   y=s*(h-1.575);ang=pi if s>0 else 0
   arc9(0,y,r,ang-t,ang+t,28)
   arc9(0,y,1.256,ang-pi*.5,ang+pi*.5,13)
   for side in [-1,1]:
    ln(side*2.455,v,side*2.455,s*h);ln(side*u,s*h,side*u,y-s*r*cos(t))
# pitches and markings
group('10 • 田径与球场 / Tracks')
for k,(x,z,R,H,a) in enumerate(site['tracks']):
 def point(i,j):
  u,_,v=fb(x,0,z,a,i,j);return (u,v)
 def stripe(c,px,pz,qx,qz,w=.148,y=.056):stripe9(c,point(px,pz),point(qx,qz),w,y)
 f=face(x,z,a)
 for j in [-1,1]:
  u,v=point(0,j*H/2)
  # Non-overlapping slabs avoid runway/turf fighting from long viewpoints.
  start=a+pi*(j<0)-pi/2
  ring('Track',u,v,R-6,12,.044,48,start,start+pi)
  shape('Turf',[(u,.044,v)]+[(u+(R-12)*sin(start+pi*m/48),.044,v+(R-12)*cos(start+pi*m/48)) for m in range(49)],[(0,m+1,m+2) for m in range(48)])
  stripe('Track',j*(R-6),-H*.5,j*(R-6),H*.5,12,.044)
  for i in range(9):ring('Coping',u,v,R-11+1.21*i,.11,.075,43,a+pi*(j<0)-pi/2,a+pi*(j<0)+pi/2)
  for i in range(9):stripe('Coping',j*(R-11+i*1.21),-H*.5,j*(R-11+i*1.21),H*.5,.112,.075)
 stripe('Turf',0,-H/2,0,H/2,2*R-24,.044)
 marks9(x,z,a,33,52,.044,True)
 if k==0:
  group('18 • 西区看台 / Tribune')
  Q=lambda t,h,v:fb(x,h,z,a,t,v)
  M.update(SeatRose='B85A53',SeatSky='5499AB',SeatTeal='488E83',SeatLime='88AA76',RoofShade='455664')
  for i in range(13):
   y=.18+.186*i;u=-52.94-i*.721
   f('Stair',u,y,0,.723,.358+.372*i,84)
   f('Coping',u+.286,y*2,0,.13,.048,84.015)
   for s in [-1,1]:
    for k1,tone in enumerate(['SeatTeal','SeatSky','SeatRose']):
     t=s*(7.28+k1*13.74)
     f(tone,u-.093,2*y+.111,t,.502,.2,11.634)
     f(tone,u-.346,2*y+.338,t,.092,.634,11.634)
     for n1 in range(18):f('Trim',u-.084,2*y+.229,t+(n1-8.5)*.625,.434,.044,.047)
   for aisle in [0,14,-14,28,-28,41,-41]:
    f('Stair',u+.168,2*y-.12,aisle,.37,.269,1.221)
    f('F8C35E',u+.296,2*y+.032,aisle,.084,.043,1.028)
  for i in [-3,-2,-1,0,1,2,3]:
   t=8.71*i
   f('RoofShade',-62.017,5.05,t,.47,10.31,.49)
   rod('Slate',Q(-62.017,6.02,t),Q(-57.12,9.72,t),.133)
   rod('RoofShade',Q(-62.017,9.75,t),Q(-51.84,9.75,t),.189)
   rod('Slate',Q(-61.38,9.52,t),Q(-57.18,9.52,t),.098)
  f('RoofShade',-57.285,10.05,0,13.39,.457,54.65)
  f('Coping',-57.285,10.328,0,13.716,.209,55.081)
  for i in range(29):f('Silver',-57.285,9.77,(i-14)*1.91,13.21,.105,.063)
  for i in range(9):f('Trim',-51.543,9.658,(i-4)*5.618,.341,.116,2.453)
  for v in [-42.08,42.08]:
   rod('Silver',Q(-52.58,1.44,v),Q(-61.84,6.279,v),.053)
   for i in range(7):rod('Silver',Q(-52.94-1.442*i,.283+.744*i,v),Q(-52.94-1.442*i,1.63+.744*i,v),.048)
  group('10 • 田径与球场 / Tracks')

for x,z,w,d,a,kind in D5['courts']:
 def p(u,v):
  X,_,Z=fb(x,0,z,a,u,v);return(X,Z)
 surface9('Turf' if kind=='ball' else 'Court',[p(i*w/2,j*d/2)for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]],.047)
for x,z,a,W,D,half,kind,k in D5['surfaces']:
 if kind=='pitch':marks9(x,z,a,W/2-1.417,half,.047,True)
 else:
  def p(u,v):
   X,_,Z=fb(x,0,z,a,u,v);return(X,Z)
  surface9('Tarmac',[p(i*(W/2-.46),j*(D/2-.681))for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]],.072)
  marks9(x,z,a,min(7.5,W/2-.737),half,.072,False)
for x,z,a,base,W,H,D in D5['goals']:
 def pipe(u,y,v,U,Y,V,r,c='GoalPipe',n=8):
  rod(c,fb(x,y+base,z,a,u,v),fb(x,Y+base,z,a,U,V),r,n=n)
 for s in [-1,1]:
  A=s*W
  pipe(A,-.025,0,A,H+.058,0,.059,n=14)
  pipe(A,.034,0,A,.034,D,.034)
  pipe(A,.034,D,A,H-.158,.46*D,.022)
  pipe(A,H-.158,.46*D,A,H,0,.026)
  pipe(A,0,0,A,.088,0,.082,'Metal')
 pipe(-W,H,0,W,H,0,.059,n=14)
 pipe(-W,.034,D,W,.034,D,.032)
 pipe(-W,H-.158,.46*D,W,H-.158,.46*D,.017)
for x,z,a,base in D5['baskets']:
 F=face(x,z,a)
 def beam(c,p,q,r):
  rod(c,fb(x,p[1]+base,z,a,p[0],p[2]),fb(x,q[1]+base,z,a,q[0],q[2]),r,n=6)
 def plate9(c,u,v,y,w,d,h):F(c,u,base+y,v,w,h,d)
 # Padded pedestal beyond the baseline. One diagonal brace per side.
 plate9('Guard9',0,2.066,.081,.715,.644,.161)
 plate9('Cage9',0,2.066,1.758,.199,.183,3.48)
 plate9('Cage9',0,1.231,3.46,.164,1.757,.152)
 plate9('Guard9',0,2.066,1.041,.333,.351,1.887)
 plate9('Cage9',0,2.066,1.939,.348,.367,.109)
 for s in [-1,1]:
  beam('Cage9',(0,2.416,2.069),(s*.586,3.182,.478),.045)
  beam('Metal',(0,3.44,1.371),(s*.612,3.792,.458),.027)
  plate9('Cage9',s*.881,.451,3.425,.041,.055,1.05)
  plate9('Cage9',0,.451,3.425+s*.502,1.805,.055,.048)
  plate9('GoalPipe',s*.277,.392,3.237,.046,.018,.443)
  plate9('GoalPipe',0,.392,3.237+.196*s,.595,.018,.045)
 plate9('Flame',0,.314,3.03,.149,.177,.064)
# Decorative vegetation is fully present in Blender; runtime uses instanced high-detail substitutes.
group('Vegetation')
for x,z,h,pal in site['trees']:
 if (-290<x< -260 and 163<z<179) or (-443<x< -430 and 203<z<214) or (-96<x< -76 and 32<z<46):continue
 if (-431.8<x< -415 and 194<z<224) or (-243<x< -213 and 137<z<154):continue
 if -13<(x-238)*sin(1.375)+(z+7)*cos(1.375)<62 and abs((x-238)*cos(1.375)-(z+7)*sin(1.375))<15.1:continue
 cy('Soil',x,h*.31,z,.275,h*.62,5,.165)
 ball(['Evergreen','Apricot','Hedge','Evergreen'][pal],x,.78*h,z,h*.303,h*.353,h*.303,6)
# 09 · 单车。前叉、轮轴和脚踏分件，原点便于绑定。
# Permanent parking pads. Their coordinates are authored once, not generated near the player.
for i,stand in enumerate(json.load(open('bays.json'))):
 group('P%02d • '%(i+1)+stand['name'])
 x,z,a,n=stand['x'],stand['z'],stand['a'],stand['n']
 # The bicycle uses a yaw of -a in Three.js; bake the station in that same frame.
 f=face(x,z,-a);Q=lambda u,y,v:fb(x,y,z,-a,u,v)
 width=n+2.97
 f('Pavers',0,.006,0,width,.064,2.666)
 f('Plate',0,.039,.002,width-.16,.013,2.536)
 f('Slate',0,.048,.002,width-.265,.011,2.455)
 for v in [-1.199,1.195]:f('Marble',0,.056,v,width-.294,.008,.055)
 for k in range(n+3):f('Marble',k-(n+2)/2,.055,.012,.053,.006,2.39)
 for k in range(n+2):
  u=k-(n+1)/2
  for d in [-.109,.109]:
   rod('Metal',Q(u+d,.097,.769),Q(u+d,.481,.955),.023,n=6)
   rod('Metal',Q(u+d,.097,.769),Q(u+d,.069,.494),.023,n=6)
   rod('Metal',Q(u+d,.481,.955),Q(u+d,.07,1.077),.023,n=6)
  rod('Silver',Q(u-.109,.481,.955),Q(u+.109,.481,.955),.026,n=6)
 f('Graphite',0,.099,1.079,width-.68,.076,.106)
 u=(n+2.371)/2
 rod('Plate',Q(u,.03,.76),Q(u,1.864,.76),.052,n=8)
 f('Marble',u,1.946,.76,.612,.659,.089)
 f('Plate',u,1.945,.762,.559,.61,.111)
 for e in [-1,1]:
  for l,h,W,H in [(-.124,0,.062,.41),(.008,.173,.267,.062),(.011,-.015,.276,.058),(.137,.078,.063,.175)]:
   f('Chalk',u+l*e,1.946+h,.764+e*.065,W,H,.022)

# Custom stairs, west bleachers and game paths. See lanes.py for separately
# editable route evidence. All geometry stays in the original metre frame.
D5=json.load(open('lanes.json'))
group('16 • 书香小径 / Paths')
# Split the bands at junctions; do not run a curb across a joining path.
segments9=[]
for j,s in enumerate(D5['lanes']):
 for (x,z),(X,Z) in zip(s['q'],s['q'][1:]):
  L2=(X-x)**2+(Z-z)**2
  segments9.append((j,x,z,X-x,Z-z,L2,s['w']*.5+.54))
def crossing9(p,j):
 for k,x,z,dx,dz,L2,r in segments9:
  if k==j:continue
  u=p[0]-x;v=p[1]-z;t=max(0,min(1,(u*dx+v*dz)/L2))
  if abs(u-dx*t)<r and (u-dx*t)**2+(v-dz*t)**2<r*r:return True
 return False
for li,lane in enumerate(D5['lanes']):
 W=lane['w']
 for j,((x,z),(X,Z)) in enumerate(zip(lane['q'],lane['q'][1:])):
  L=math.hypot(X-x,Z-z);a=math.atan2(z-Z,X-x);n=math.ceil(L/3)
  yp=.034+li*.0023+j*.0003 if li<32 else .0419+(li-32)*.00069+j*.000115
  def P(u,v):return (x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a))
  for i in range(n):
   u=i*L/n;v=(i+1)*L/n
   surface9('Pavers',[P(u,-W/2),P(u,W/2),P(v,W/2),P(v,-W/2)],yp)
   for side in [-1,1]:
    if crossing9(P((u+v)*.5,(W-.17)*side/2),li):continue
    along('Coping',P(u,(W-.17)*side/2),P(v,(W-.17)*side/2),.152,.043,yp+.006)
    along('6E7773',P(u,(W-.395)*side/2),P(v,(W-.395)*side/2),.056,.015,yp+.008)
  for ii in range(1,math.ceil(L/2.4)):
   u=ii*2.4
   if u<L-.3:along('Granite',P(u,-W/2+.23),P(u,W/2-.23),.047,.009,yp+.003)
  if j:
   pts=[P(W*.497*sin(k*TAU/18),W*.497*cos(k*TAU/18))for k in range(18)]
   surface9('Pavers',pts,yp+.00012)
group('17 • 一食堂 / 餐厅正门')
f,J=new_face(-367.54,-100.84,1.55478)
# Reference 56: red brick, short pale stair, flanking stone cheeks, glazed door, dark plaque with light-gold lettering.
for s in [-1,1]:
 f('Granite',4.29*s,4.21,.41,1.38,8.5,.86)
 f('Coping',4.29*s,8.48,.47,1.62,.21,1.04)
 for i in range(7):f('Basalt',4.29*s,.81+i*1.18,.846,1.376,.022,.023)
 for i in range(3):
  f('Stair',3.81*s,.29+(2-i)*.165,2.032+i*.775,.68,.62+(2-i)*.33,.788)
  f('Coping',3.81*s,.645+(2-i)*.33,2.032+i*.775,.75,.146,.812)
 for i in [-1,0,1]:
  f('GlassBlue',s*(1.82+1.143*i),2.497,.465,1.109,3.952,.386)
  f('Basalt',s*(1.24+1.143*i),2.526,.698,.084,4.185,.115)
 for u in [.22,1.107]:
  rod('Silver',J(s*u,1.843,.857),J(s*u,2.853,.857),.038)
  for y in [1.872,2.831]:rod('Silver',J(s*u,y,.677),J(s*u,y,.859),.034)
for y in [.627,3.655,4.779]:f('Graphite',0,y,.73,7.02,.097,.093)
f('Basalt',0,2.694,.702,.111,4.41,.125)
for i in range(4):f('Stair',0,.086+i*.083,3.674-.411*i,6.965,.17+i*.166,.419)
f('Granite',0,.31,1.293,7.057,.7,2.076)
f('Onyx',0,5.75,.581,7.28,1.93,.582)
for i in [-1,1]:f('Marble',0,5.75+i*.943,.856,7.26,.041,.092)
f('Granite',0,6.902,.54,7.61,.234,.871)
letter('Gild','一食堂',lambda u,y,v:J(u+.393,y+5.77,v+.9),1.47,1.146,.097,False,.056)
for i in range(2):
 radius=.482-i*.072;C=[J(-2.532+radius*cos(j*TAU/20),5.766+radius*sin(j*TAU/20),.913) for j in range(20)]
 for u,v in zip(C,C[1:]+C[:1]):rod('Gild',u,v,.0194)
for i,h in enumerate([.097,.157,.215,.172,.117]):f('Gild',-2.532+(i-2)*.101,5.738,.946,.062,h*2,.062)
# #57: pale tile cheeks, red reveals, black framed glass, gold lettering, fascia grooves, and service run.
group('21 • 学生二食堂 / 东门')
f,J=new_face(-367.63,99.682,1.579795)
f('Stair',0,.068,1.24,4.87,.121,2.54)
f('Basalt',0,.129,.918,2.85,.012,1.264)
for i in range(16):f('Graphite',0,.139,.341+i*.072,2.74,.011,.018)
for s in [-1,1]:
 f('BrickDark',s*1.699,2.059,.123,.869,4.195,.395)
 for k in range(5):
  for row in range(7):
   H=.573
   f('B7B3AE' if row%2 else 'B6B2AB',s*(2.542+.816*k),.921+row*H,.166,.8,H-.016,.175)
 for row in range(2):
  for k in range(7):f('9B948C',s*(2.453+k*.58),.144+row*.288,.189,.562,.271,.198)
 f('PorticoGlass',s*4.429,2.236,.263,2.373,1.513,.079)
 for m in [-1,1]:
  for y0 in [1.457,3.01]:f('Silver',4.429*s,y0,.339,2.468,.061,.084)
  for k in [1.21,.635]:f('Silver',s*(4.429+k*m),2.229,.333,.073,1.56,.078)
 f('Limestone',s*4.429,1.411,.366,2.599,.088,.243)
 f('GlassBlue',s*.591,1.314,.327,1.128,2.428,.068)
 f('Graphite',s*1.223,1.55,.4,.124,2.973,.19)
 f('Graphite',s*.581,.208,.376,1.137,.148,.097)
 for u0 in [1.082,.131]:
  rod('Metal',J(s*u0,.941,.498),J(s*u0,1.67,.498),.018)
  for y0 in [.983,1.631]:rod('Metal',J(s*u0,y0,.381),J(s*u0,y0,.514),.017)
f('Graphite',0,1.361,.384,.09,2.628,.087)
f('Graphite',0,2.751,.374,2.478,.579,.117)
letter('Azure','超市',lambda u,y,v:J(u,y+2.775,v+.451),.359,.319,.031)
f('BrickDark',0,3.551,.146,2.743,1.019,.341)
f('Granite',0,4.375,1.079,5.109,.935,2.327)
for k in range(-19,20):f('838178',k*.108,3.888,1.1,.019,.037,1.915)
f('B6AD9D',0,4.356,2.264,5.029,.849,.087)
for k in [-1,1]:f('Coping',0,4.364+k*.505,2.307,5.263,.131,.156)
letter('Gild','学生二食堂',lambda u,y,v:J(u,y+4.355,v+2.342),.757,.572,.068,False,.034)
for u in [-1.387,0,1.387]:ball('Trim',*J(u,3.877,1.297),.136,.038,.136)
for q in range(3):
 u=1.752+q*.081; y=.796+.073*q
 path=[(u,3.272),(u,y+.422),(u+.069,y+.197),(u+.25,y+.049),(u+.483,y),(5.68,y)]
 for (a,b),(c,d) in zip(path,path[1:]):rod('787874',J(a,b,.465),J(c,d,.465),.032)
for y in [.41,1.123]:
 f('B7B7AF',5.873,y,.594,1.1,.642,.456)
 f('Graphite',5.711,y,.82,.401,.452,.036)
 for i in range(8):f('8E9089',5.711,y-.197+i*.056,.85,.417,.011,.021)
 for i in range(14):f('777875',6.011+i*.023,y,.834,.012,.471,.019)
# East court: the plate and glass are entry cues on the mapped gym frontage, not a measured facade.
group('22 • 综合体育馆 / 门厅')
f,J=new_face(-254.645,306.135,3.129672)
f('Stair',0,.047,1.32,8.59,.154,2.765)
f('Granite',0,3.513,1.13,8.855,.285,2.774)
f('Graphite',0,3.546,2.529,8.931,.354,.095)
for k in range(-13,14):f('B9B8B3',k*.296,3.358,1.133,.042,.079,2.361)
for side in [-1,1]:
 f('Stone',side*3.89,2.526,.216,.941,5.062,.584)
 for k in range(9):f('A9A198',side*3.89,k*.549+.265,.533,.918,.522,.118)
 for k in range(3):
  u=side*(.573+k*1.137)
  f('GlassBlue',u,1.837,.293,1.129,3.441,.315)
  f('Graphite',u+side*.528,1.712,.509,.092,3.268,.136)
  f('Silver',u,.204,.516,1.041,.192,.064)
  if k<2:
   rod('Silver',J(side*(1.137+(-.095 if k==0 else .095)),1.027,.647),J(side*(1.137+(-.095 if k==0 else .095)),1.907,.647),.024)
for y in [2.657,3.243]:f('Graphite',0,y,.51,6.79,.093,.088)
f('Graphite',0,1.644,.51,.09,3.297,.112)
f('364750',0,4.194,.285,7.79,1.13,.272)
letter('Trim','综合体育馆',lambda u,y,v:J(u,y+4.186,v+.455),.876,.699,.067)
for k in range(-8,9):f('Trim',k*.474,3.302,2.25,.287,.062,.041)
for side in [-1,1]:
 for m in [0,1]:
  u=side*(2.794+.753*m)
  rod('Silver',J(u,3.517,2.324),J(u,6.491,.071),.031)
  ball('Silver',*J(u,6.484,.167),.084,.147,.099)


# Shaded re-entrant entrance at the top of the library stairs.
group('17b • 图书馆 / Lobby')
f,J=new_face(-405.79,2,pi/2)
for i in range(-4,5):
 f('Glass',i*1.734,6.451,.067,1.67,3.76,.234)
 for s in [-1,1]:
  f('Metal',i*1.734+.842*s,6.451,.229,.046,3.816,.066)
  if abs(i) in (2,3,4):rod('Metal',J(i*1.734+.618*s,5.537,.306),J(i*1.734+.618*s,6.7,.306),.035)
for y in [4.56,7.281,8.36]:f('Silver',0,y,.229,15.631,.087,.072)
f('Graphite',0,4.598,.56,15.85,.028,.605)


group('BikeFrame')
p=(0,.347,.539);o=(0,.306,.044);a=(0,.825,.164);h=(0,.844,-.402);u=(0,.679,-.461)
for q,z,R in [(o,a,.025),(a,h,.023),(u,o,.034),(h,u,.031)]:
 rod('BikeFrame',q,z,R,n=12)
for s in [-1,1]:
 p=(s*.069,.347,.54)
 rod('BikeFrame',p,(s*.031,.36,.044),.013)
 rod('BikeFrame',p,(s*.026,.774,.156),.012)
 rod('BikeMetal',(s*.057,.347,.54),(s*.057,.622,.671),.008)
 rod('BikeMetal',(s*.068,.345,.54),(s*.068,.563,.76),.009)
rod('BikeMetal',(0,.802,.161),(0,.963,.202),.018,n=12)
ball('Rubber',0,.973,.2,.099,.037,.146)
ball('Rubber',0,.966,.104,.057,.023,.098)
rod('Rubber',(-.057,.31,.044),(.057,.31,.044),.038,n=12)
rod('BikeMetal',(.074,.311,.044),(.094,.311,.044),.102,n=32)
rod('Rubber',(.076,.347,.54),(.095,.347,.54),.052,n=18)
for s in [-1,1]:rod('Rubber',(.087,.311+s*.103,.044),(.087,.347+s*.053,.54),.007,n=5)
for i in range(22):
 y=.347+.385*math.sin(pi*(i+2)/26);z=.54+.385*math.cos(pi*(i+2)/26)
 rod('BikeFrame',(0,y,z),(0,.347+.385*math.sin(pi*(i+3)/26),.54+.385*math.cos(pi*(i+3)/26)),.022)
box('Rubber',0,.568,.853,.102,.088,.05)
box('Flame',0,.568,.886,.086,.048,.023)
for t in ('BikeRear','BikeFront'):
 group(t)
 tor('Rubber',(0,0,0),.323,.024)
 tor('BikeMetal',(0,0,0),.298,.011,K=5)
 tor('Trim',(0,0,0),.306,.004,K=4)
 rod('BikeMetal',(-.075,0,0),(.075,0,0),.025)
 for i in range(28):
  a=TAU*i/28
  rod('BikeMetal',(.044 if i%2 else -.044,.021*sin(a+.2),.021*cos(a+.2)),(0,.295*sin(a),.295*cos(a)),.0024,n=4)
 for s in [-1,1]:box('Enamel',0,.22*s,0,.017,.055,.019)
group('BikeFork')
for s in [-1,1]:
 rod('BikeFrame',(0,.696,.08),(s*.064,.583,.038),.023)
 rod('BikeFrame',(s*.064,.587,.04),(s*.064,.347,0),.017)
 rod('BikeMetal',(s*.02,.992,.19),(s*.253,1.056,.176),.012)
 rod('Rubber',(s*.23,1.052,.18),(s*.342,1.054,.217),.019)
 rod('Rubber',(s*.16,1.026,.172),(s*.312,.998,.139),.007)
rod('BikeMetal',(0,.79,.137),(0,1.016,.2),.017)
rod('BikeMetal',(0,1.016,.2),(0,.996,.155),.015)
ball('Rubber',0,.897,.091,.05,.048,.064)
ball('Trim',0,.896,.04,.042,.041,.023)
ball('Gild',.172,1.067,.179,.032,.023,.032)
# 保持网格按区域和材质分组，生成 Blender 源及运行时 GLB。
D=bpy.data
collections={}
for (reg,col),(verts,fac) in build.items():
 if reg not in collections:
  ob=D.collections.new(reg);S.collection.children.link(ob);collections[reg]=ob
 if not reg.startswith('Bike') and col!='Offsite':
  verts=[(a,b,c+rise(a,-b)) for a,b,c in verts]
 m=D.meshes.new(reg+' · '+col);m.from_pydata(verts,[],fac);m.update();m.materials.append(mat(col))
 ob=D.objects.new(reg+'|'+col,m);collections[reg].objects.link(ob)
 if reg=='BikeRear':ob.location=(0,-.54,.347)
 if reg=='BikeFront':ob.location=(0,.54,.347)
 if reg=='BikeFork':ob.location=(0,.54,0)
 if reg.startswith('Bike'):
  ob.rotation_euler.z=-2.88
  ob.location=Vector((-64.67,195.21,.01))+ob.rotation_euler.to_matrix()@ob.location
 if col in ['Ivory','Robe','Alba','Tress','Stem','Lattice','Deep','Dove']:
  for polygon in m.polygons:polygon.use_smooth=True

 if col.startswith('Casement'):
  uv=m.uv_layers.new(name='Window frame')
  for i in range(len(uv.data)):uv.data[i].uv=((0,0),(1,0),(1,1),(0,1))[i%4]
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   v=area.spaces.active
   v.clip_end=5000;v.region_3d.view_distance=1130;v.region_3d.view_location=Vector((-275,-157,0));v.shading.color_type='MATERIAL';v.overlay.show_floor=False
print('MESHES',len(build),'verts',sum(len(v[0]) for v in build.values()))
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   a=area.spaces.active
   from mathutils import Euler
   a.region_3d.view_rotation=Euler((.617,0,.15)).to_quaternion()
   a.region_3d.view_perspective='ORTHO'
   a.shading.show_cavity=True;a.shading.cavity_type='BOTH';a.shading.show_shadows=True
   a.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Jingyue.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('Jingyue.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_yup=True)


