"""Offline drafting tool: explicit segments and hand selected street-side intervals.
Never called by walking, teleport or boot. Saves a static inventory, not map pins."""
import json,math
from math import hypot,atan2
s=json.load(open("site.json"))
# Name, road index, segment, approximate centre, side of road (+/-), initial count
picks=[("二号门外沿",104,1,-72,-186,1,5),("经管钟楼外",40,0,-107,-15,1,5),("传媒门外",100,0,-81,34,-1,5),
("图书馆东",21,0,-361,17,1,5),("信息学院外",3,6,-241,157,-1,5),("综合楼前",3,6,-293,157,1,3),
("一号门内",24,2,204,-5,1,3),("音乐楼前",32,0,-6,114,1,3),("教学西路",41,0,-260,-17,1,3),
("冬华公寓路旁",73,0,-436,190,1,3),("体育馆北路",18,1,-263,302,-1,3),("东区南路",14,0,136,303,1,3),
("西区学生一舍",49,0,-742,-159,-1,3),("南环路",75,0,-331,252,1,3),("二食堂东侧",36,0,-362,114,-1,3)]
# 5 x 5 + 10 x 3 = 55; keep one extra open stand near library
picks[3]=picks[3][:-1]+(4,)
def proj(c,a,b):
 dx=b[0]-a[0];dz=b[1]-a[1];l=hypot(dx,dz);ux=dx/l;uz=dz/l
 t=min(l,max(0,(c[0]-a[0])*ux+(c[1]-a[1])*uz));return a[0]+t*ux,a[1]+t*uz,ux,uz
def dist(x,z,a,b):
 p,q,_,_=proj((x,z),a,b);return hypot(p-x,q-z)
def inside(x,z,poly):
 return sum(1 for (a,b),(c,d) in zip(poly,poly[1:]+poly[:1]) if (b>z)!=(d>z) and x<(z-b)*(c-a)/(d-b)+a)%2
barriers=[v["p"] for v in s["buildings"]]+s["wet"]+s["hard"]
edges=[(a,b,v["w"]*.5) for v in s["roads"] for a,b in zip(v["q"],v["q"][1:])]
objects=s["trees"]+s['lamps']
def valid(x,z):
 if k==2 and abs((x+92.95)*math.cos(2.293)-(z-42.78)*math.sin(2.293))<5.5:return False
 if not inside(x,z,s["osp"]):return False
 if any(hypot(x-u,z-v)<1.97 for u,v,*_ in objects):return False
 if any(dist(x,z,a,b)<w+1.11 for a,b,w in edges):return False
 if any(inside(x,z,q) or any(dist(x,z,a,b)<1.52 for a,b in zip(q,q[1:]+q[:1])) for q in barriers):return False
 for u,v,r in [(-44.5,-177.8,14.8),(-90.5,0,9),(-93,42.78,9.24),(-228,142,13.6),(-276,178,10),(-436,208,11),(-422,209,19.5),(-97,-41,11),(-363,-2,10),(238,-7,22),(0,0,59)]:
  if hypot(x-u,z-v)<r:return False
 return True
draft=[]
for k,(label,i,j,cx,cz,side,n) in enumerate(picks):
 v=s['roads'][i];a,b=v['q'][j:j+2];X,Z,u,w=proj((cx,cz),a,b)
 def trial():
  for d in range(0,51):
   for h in ([side] if d<4 else [side,-side]):
    for sign in [-1,1]:
     for off in [1.47,1.95,2.64,3.11]:
      gap=v["w"]/2+off;x=X-u*d*sign*.61-w*h*gap;z=Z-w*d*sign*.61+u*h*gap
      if k==0 and z>-182:continue
      if k==0 and z<-189:continue
      if all(valid(x+u*t,z+w*t) for t in [i*.55 for i in range(-n-1,n+2)]):
       return dict(name=label,road=i,start=j,x=round(x,3),z=round(z,3),dx=round(u,6),dz=round(w,6),a=round(atan2(w*h,u*h),6),n=n,gap=off)
 result=trial();print(k,label,result and [result["x"],result["z"],result["a"]])
 if result:draft.append(result)
assert len(draft)==15 and sum(o["n"] for o in draft)==54
json.dump(draft,open("bays.json","w"),separators=(',',':'),ensure_ascii=False)
