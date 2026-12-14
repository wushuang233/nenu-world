"""Sculpt a connected river below the original hydrography and preflight planting setbacks.
Python 3 + Shapely 2.2, regenerated only when ground geometry changes.
"""
from pathlib import Path
import shapely as S
from shapely.geometry import Point,Polygon,LineString,box
import math,json,random
R=random.Random(5376381)
def read(n):return json.loads(Path(n+'.json').read_text())
g=read('ground');site=read('site');w=read('lanes');t=read('terrain')
site['courts']=w['courts']
for ix,v,*_ in w['cuts']:site['roads'][ix]['q']=v
def line(x,p):
 if x<=p[0][0]:return p[0][1]
 for (a,b),(c,d)in zip(p,p[1:]):
  if x<c:return b+(d-b)*(x-a)/(c-a)
 return p[-1][1]
def grade(z):return line(z,t["z"])
def out(n,obj):Path(n+'.json').write_text(json.dumps(obj,separators=(',',':'),ensure_ascii=False)+'\n')
def union(data):return S.union_all([p for p in data if not p.is_empty])
def area(tag):return union([Polygon(x).buffer(0) for x in g[tag]])
p=area('Pool')
# Water openings surveyed on the plan stop on the deck edges. Continue below the four decks.
b=[[(92,-11.52),(110,-11.73),(110,8.77),(92,9.17)],[(135,157.1),(140,157.45),(140,161.62),(135,161.29)],[(112,298.51),(122,298.61),(122,308.68),(112,308.58)],[(127.99,422.16),(149.39,423.48),(148.66,427.69),(128.5,426.45)]]
b[2][2]=[122,308.49+(308.73-308.49)*(122-103.44)/(128.57-103.44)]
b[2][3]=[112,308.49+(308.73-308.49)*(112-103.44)/(128.57-103.44)]
# Snap the south end of that underpass slightly into the basin to avoid a seam.
b[2][2][1]+=.002;b[2][3][1]+=.002
cover=union([Polygon(a)for a in b])
corridor=union([p,cover]);assert corridor.geom_type=='Polygon'and corridor.is_valid
print('Five water fragments + 4 crossings ->',corridor.geom_type,'m²',corridor.area)
# This level is deliberately independent of the plaza grading. Datum = pavement at Ziguang bridge.
profile=[[-225,-3.681],[-162,-3.428],[-138,-3.152],[-92,-2.308],[-16,-2.061],[79,-1.937],[243,-1.711],[296,-.986],[550,-.524]]
def level(z):return line(z,profile)
def panel(poly,f,tag):
 if poly.area<.0001:return
 for q in S.constrained_delaunay_triangles(poly).geoms:
  if q.area<.000001:continue
  points=list(q.exterior.coords)[:3];v=[]
  if q.exterior.is_ccw:points.reverse()
  for x,z in points:
   y=f(x,z)
   v.append([round(x,5),round(y,5),round(z,5)])
  sheets.setdefault(tag,[]).append(v)
sheets={}
last=corridor
# Banks step inward, not up onto a walkable road. Three distinct breaks shape the dark tide line.
def profileH(z,h):
 top=grade(z)-.019;bottom=level(z)
 return [top,top-.055,top-.293,bottom+.282,bottom+.103,bottom-.076][h]
spacing=[0,.228,.358,1.639,1.953,2.063]
cuts=sorted(set(z for z,v in profile+t['z'] if -212<z<545))
bounds=[-300]+cuts+[620]
def cut(p,f,c):
 for l,r in zip(bounds,bounds[1:]):
  q=p.intersection(box(-18,l,180,r))
  if q.area>0:panel(q,f,c)
bank_rings=[last];centre=[]
for i,(D,kind)in enumerate(zip(spacing[1:],['Rim','Loam','Verge','Riprap','Waterline']),start=1):
 next=corridor.buffer(-D,join_style='mitre',mitre_limit=2.2)
 assert next.is_valid
 skin=last.difference(next)
 # Recover the exact mean grade of the nested rings even at non-convex cutbacks.
 def get(x,z):
  p=Point(x,z)
  a,b=last.boundary.distance(p),next.boundary.distance(p)
  return profileH(z,i-1)+(profileH(z,i)-profileH(z,i-1))*a/max(.0000001,a+b)
 cut(skin,get,kind)
 bank_rings.append(next);last=next
# Overlap the last underwater lip; dry land always occludes it.
cut(corridor.buffer(-1.963,join_style='mitre',mitre_limit=2.2),lambda x,z:level(z),'Pool')
assert last.geom_type=='Polygon'
total=sum(len(z)for z in sheets.values());print('basin','triangles',total,{k:len(z) for k,z in sheets.items()})
out('river',{'sheets':sheets,'profile':profile,'bridges':b})
# Vegetation slots. Keep significant plants away from all movement axes, entrances, hardscape and parking.
lawn=area('Grass').intersection(Polygon(site['osp']).buffer(-1.4))
hard=[Polygon(r).buffer(.7)for r in site['hard']if len(r)>2]+[Polygon(r['p']).buffer(1.3)for r in site['buildings']]
paths=[LineString(v['q']).buffer(.7+v['w']/2) for v in site['roads']+w['lanes'] if len(v['q'])>1]
beds=[Point(x,z).buffer(r+4,quad_segs=18)for x,z,dx,h,a in site['tracks']for r in [math.hypot(dx,h*.5)]]
beds+=[Point(x,z).buffer(math.hypot(dx,h)*.5+.68) for x,z,dx,h,a,name in site['courts']]
beds+=[Point(v['x'],v['z']).buffer(v['n']*.5+3)for v in read('bays')]
beds+=[Point(v['x'],v['z']).buffer(4.7)for v in w['doors']]
beds+=[Point(x,z).buffer(4.72)for x,z in [(0,0),(-44.5,-177.8),(-76.4,.4),(238,-7)]]
beds+=[box(-375,-10,-69,10),Point(0,0).buffer(59.3),box(-57,-192,-25,-149),box(-264,294,-243,309),box(81,-13.8,132,12)]
beds+=[box(x-dx*.5-.7,z-dz*.5-.7,x+dx*.5+.7,z+dz*.5+.7) for v in w['halls']for x,z,dx,dz,_ in v['boxes']]
beds += [LineString(o['q']).buffer(.83)for o in w['runs']]
exclusion=union(hard+paths+beds+[corridor.buffer(.23)])
garden=lawn.difference(exclusion).buffer(-.79)
S.prepare(garden)
plant=[]
def place(x,z,typ,n):
 if not S.contains_xy(garden,x,z):return
 cell=(round(x*.51),round(z*.51))
 if cell in cells:return
 cells.add(cell);plant.append([round(x,2),round(z,2),typ,n])
cells=set()
for j,(x,z,h,pal) in enumerate(site['trees']):
 if R.random()<.23:continue
 a=R.uniform(0,6.28)
 for i in range(R.choice([1,1,1,2,3])):
  d=R.uniform(.88,2.375)
  place(x+math.sin(a)*d,z+math.cos(a)*d,1 if R.random()<.292 else 0,R.randint(1,4000));a+=R.uniform(.444,1.654)
for r in site['roads']+w['lanes']:
 if len(r['q'])<2:continue
 for s in [-1,1]:
  arc=LineString(r['q']).offset_curve((r['w']*.5+2.42)*s)
  at=R.random()*4
  while at<arc.length-.5:
   p=arc.interpolate(at)
   place(p.x,p.y,R.choice([0,0,0,0,1,2]),R.randint(1,4000))
   at+=R.uniform(2,8.19)
# Reed beds, rocks and flower spikes root in the bank profile rather than the dry ground plane.
areaWater=area('Pool');shore=[];ring=bank_rings[4].exterior;at=.43
while at<ring.length-.18:
 q=ring.interpolate(at);v=ring.interpolate(at+.175)
 if cover.distance(q)>.64 and areaWater.contains(q):
  ang=math.atan2(v.y-q.y,v.x-q.x)
  shore.append([round(q.x,3),round(q.y,3),round(ang,3),R.randint(1,4000)])
 at+=R.choice([.32,.46,.51,.62,1.54,3.96,5.1])
print('Plaques',len(plant),'reeds',len(shore))
rims=[];p0=areaWater
for tri in sheets['Verge']:
 (x1,y1,z1),(x2,y2,z2),(x3,y3,z3)=tri
 size=abs((x1-x2)*(z1-z3)-(x1-x3)*(z1-z2))*.5
 for i in range(int(size*1.753+R.random())):
  u,v=R.random(),R.random()
  if u+v>1:u=1-u;v=1-v
  x,y,z=[a+u*(b-a)+v*(c-a)for a,b,c in zip(*tri)]
  pt=Point(x,z)
  if cover.distance(pt)<.794:continue
  m=.37*math.sin(x*.747+z*.36)+.63*math.cos(x*.261-z*.307)
  if R.random()>m*.56+.557:continue
  if p0.intersects(pt):rims.append([round(x,2),round(z,2),round(y-grade(z),3),R.randint(1,3500)])
out('planting',dict(sites=plant,margin=shore,levels=profile,slope=rims,outline=[[round(x,3),round(z,3)]for x,z in corridor.exterior.coords]))
print('Grounded slope clumps',len(rims))
# A hidden ground skirt continues the grade beneath the far city silhouettes; not a survey.
land=union([Polygon(t)for tris in g.values()for t in tris])
edge=Polygon(land.exterior)
ring=edge.buffer(233,quad_segs=3).difference(edge)
skirt=[[[round(x,6),round(z,6)]for x,z in list(tri.exterior.coords)[:3]]for tri in S.constrained_delaunay_triangles(ring).geoms]
out('skirt',skirt)


