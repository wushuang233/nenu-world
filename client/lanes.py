"""Local game overlay. XY tuples here mean (X,Z), never surveyed coordinates.
A: centerline in existing game data; B: depicted, approximate; C: experience connector."""
from math import sin,cos,pi,atan2,hypot
from pathlib import Path
import json
S=json.loads(Path('site.json').read_text())
lanes=[];runs=[];doors=[];stops=[];signs=[];park=[]
def path(name,src,w,*q):lanes.append(dict(name=name,src=src,w=w,q=list(q)))
def run(kind,*q):runs.append(dict(kind=kind,q=q))
def stop(*a):stops.append(a)
def pt(x,z,a,u,v):return [x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]
def track(k,u,v):return pt(*S['tracks'][k][:2],S['tracks'][k][4],u,v)
# Independently re-cut polygon against four established portal lines. Ground outside
# the working polygon is not playable. Short aprons beyond gates stop at its edge.
run('iron', (241.74,-26.2),(244,-38),(198,-51),(108,-249.6),(16,-217.12),(-8.25,-208.36),(-15.35,-203.36),(-18,-184.63))
run('iron',(-70.8,-171.0),(-80,-172.51),(-93,-175.6),(-330.5,-175.6))
run('iron',(-347.5,-175.6),(-665.45,-175.6))
run('iron',(-682.5,-175.6),(-923,-175.6),(-961.46,37),(-888,81),(-919.79,365.33))
run('masonry',(-919.79,365.33),(-847,386.44))
run('iron',(-847,386.44),(-380,523.9),(-126,574),(68,564.6),(75.27,564.6))
run('iron',(84.72,564.6),(93,564.6),(413.9,567.84),(225.3,28.16),(234.24,12.06))
# Sixth gate on the old illustrated map: approximate game opening at SW road tip.
# Do not simulate an actual pass, user access rights, or a real entrance mechanism.
B=[-871.4,374.37];A=[-881.8,371.36]
runs[4]['q']=[runs[4]['q'][0],A];run('masonry',B,(-847,386.44))
park.extend([[-876.6,372.86,-.2825,'西南门 · 示意'],[80,564.6,0,'南区方向 · 示意']])
stop("入馆　图书馆 · 门厅",-403.41,-3.64,-pi/2)
stop("用餐　一食堂 · 正门",-364.26,-100.84,-pi/2)
stop("小径　图书馆与一食堂之间",-369,-51.17,-1.531)
stop("场边　西区看台与树荫路",*track(0,62,27),-pi/2+0.183)
stop("场边　东区跑道东门",*track(1,56.54,30),-pi/2+0.015)
stop("墙边　三号门林下",-358,-168.2,-.084)
stop("墙边　四号门",-674,-159.7,0)
stop("小径　图书馆西侧",-461,-54,pi)
stop("小径　图书馆和二食堂",-445,60,pi/2)
stop("小径　看台前排",*track(0,-47,-12),-1.39)
doors.extend([dict(id=1,label='图书馆',x=-404.18,z=2,a=-pi/2,r=3.48,span=7.78),dict(id=2,label='一食堂',x=-366.18,z=-100.84,a=-pi/2,r=3.55,span=3.25)])
path("书香小径","A · 旧路 98",3.77,*S['roads'][98]['q'])
path("图书馆西北角","C",3.16,(-434,-54),(-447,-54),(-458,-54),(-465.48,-54))
path("一食堂西沿","C",2.94,(-434,-54),(-430,-64),(-430,-101),(-430,-138),(-435,-152))
path("图书馆正门北廊","C",2.82,(-376,-51.48),(-376,-38),(-377,-21),(-383,-14),(-388,0))
path("图书馆西沿","C",2.85,(-458,-54),(-461,-40),(-461,39),(-456,53),(-445,60),(-434,60))
path("图书馆南侧","A · 旧路 99",3.71,*S['roads'][99]['q'])
path("二食堂西北角","C",2.64,(-445,60),(-449,68.88))
path("馆前南廊","C",2.86,(-388,2),(-381,20),(-374,37),(-374,59))
path("一食堂入口","B · 56",5.4,(-366.12,-100.84),(-361,-100.84))
path("三号门内沿","C",2.12,(-434,-167.4),(-386,-168.5),(-362,-168.5),(-340,-167.3))
path("西场林荫路","B · 59",3.15,(-691,-76),(-717,-67),track(0,62,-54),track(0,62,-27),track(0,62,27),track(0,62,59),(-720,81))
for k in [0,1]:
 x,z,R,H,a=S['tracks'][k];hh=H/2
 P=lambda u,v:track(k,u,v)
 U=54 if k==0 else 53.2
 K=27 if k==0 else 30
 for sn in [-1,1]:
  if sn==1 or k==1:
   run('mesh',P(U*sn,-hh),P(U*sn,-K-2.55))
   run('mesh',P(U*sn,-K+2.55),P(U*sn,K-2.55))
   run('mesh',P(U*sn,K+2.55),P(U*sn,hh))
   for end in [-1,1]:
    sign=1 if sn==1 else -1
    park.append([*P(U*sn,K*end),a+pi/2+(pi if sn<0 else 0),('西场' if k==0 else '东场')+(' · 北' if end<0 else ' · 南')])
    outside=62 if k==0 else (56.35 if sn>0 else 56.1)
    path('跑道接线','C',3.5,P((R+.1)*sn,K*end),P(outside*sn,K*end))
 for end in [-1,1]:
  # Two semicircles frame the oval; wrap behind the West stand.
  arc=[P(U*cos(pi*i/40),end*(hh+U*sin(pi*i/40))) for i in range(41)]
  if k==0 and end==1:
   run('mesh',*arc[:4]);run('mesh',*arc[6:33])
   park.append([*arc[4],a+1.242,'西场 · 小径'])
  else:run('mesh',*arc[:33] if k==0 else arc)
  if k==0:
   if end==1:
    run('mesh',*arc[35:37],P(-61.86,end*51.21))
    run('mesh',P(-62.41,end*45.56),P(-62.41,end*40))
    park.append([*P(-62.12,48.38),a+pi/2,'西场 · 小径'])
   else:run('mesh',*arc[35:37],P(-61.86,end*45.4),P(-62.41,end*40))
   park.append([*arc[33],a-end*.494,'西场 · 弧口'])
 if k==0:run('mesh',P(-62.41,-40),P(-62.41,40))
# Small crossing where original #60 reaches the track. Trees stay on the verge.
path('东区体育馆外沿','C',2.22,(-311,357),(-303,357),(-288,357),(-274,353.33),(-258,352.67),(-245,352.81),(-234,353.4),(-208,359),(-199,366))
path('西区场边接路','C',2.72,(-845,-49),track(0,-59,-61),track(0,-45,-59),track(0,-44,-50))
path('南区路口 · 示意','C',5.31,(80,559),(80,569.69))
path('西南门内 · 示意','C',2.9,(-847.6,332),(-845.4,341),(-846.4,357),(-853.7,367.33),(-864,366.8),(-872,368.78),(-876.6,372.86),(-878,377))
# Segment offset connectors are gameplay additions, not new survey controls.
for k in [1]:signs.append([*track(0,59,2.7*k+27),(-.183+pi/2 if k>0 else -.183-pi/2),'西区田径场'])
signs.extend([[-373,-48.35,pi/2,"一食堂 →   图书馆 ←"],[-457,-51.45,-pi/2,"图书馆   /   一食堂"],[-377,55.95,pi/2,"二食堂 ←   图书馆 →"]])
# Reference 01, rotated into local axes. Each entry has its own front, side wings
# and depth. X,Z are the centre of its front plane; +v points out to the street.
# 81 is the low western volume in the footprint, not an extra building.
halls=[]
def hall(name,ref,x,z,a,depth,span,reach,back,approach):
 # Rectangles along X/Z shared by collision, map, and actual generated masses.
 boxes=[]
 def solid(u,v,w,d,h=8):
  X,Z=pt(x,z,a,u,v);cross=abs(sin(a))>.5
  boxes.append([round(X,4),round(Z,4),d if cross else w,w if cross else d,h])
 if depth:
  solid(0,-depth/2,span,depth)
  # Narrow links between each side of the low vestibule and the A/B blocks.
  for edge in [reach,back]:
   d=abs(edge-z)-span/2
   solid((z-edge)/sin(a)*(1-d/(2*abs(z-edge))),-.5*depth,d+.36,3.96,5.1)
 if ref==28:solid(0,1.17,5.72,2.42,5.77)
 if ref==29:solid(0,1,6.19,2,3.43);solid(-7.91,1.1,4.48,.69,2.61)
 if ref==30:solid(5.65,8.14,3.16,8.5,2.99)
 halls.append(dict(name=name,ref=ref,x=x,z=z,a=a,depth=depth,span=span,boxes=boxes,approach=approach))
 X,Z=pt(x,z,a,0,approach)
 stop("秋廊　"+name+"公寓",round(X,3),round(Z,3),-a if a!=0 else 0)
hall('星华',27,-512.5,-22.4, pi/2,15.74,11.8,-39.43,-5.73,18.9)
hall('日华',30,-469.7,-118.2,pi/2,16.7,12.8,-134.65,-96.36,17.82)
hall('月华',28,-592.9,-138.55,0,0,0,0,0,10.06)
hall('春华',29,-690.25,52,-pi/2,17.04,11.88,34.53,70.82,16.8)
# R2c's faint Plan linework previously crossed the entrances and one wing.
# Preserve source data for rechecks, replace only the affected stretches at runtime.
# [old road index, retained centreline, de-pave limits in first three dimensions, ...]
cuts=[[61,[],[-681,-93.2,-441.3,-84]],
 [62,[[-610.68,-128.5],[-610,-79]],[-613.9,-154.7,-606.7,-128]],
 [64,[],[-556,-117,-441.54,-107.4]],
 [65,[],[-580,-37.5,-470,-30.4]],
 [68,[[-597,61.53],[-591,62],[-465,64]],[-710,49,-597.7,65]]]
# The front door is not a through-road. The separate walk to the north of
# Spring follows road 67 and curls round the open courtyard instead.
path('星华公寓','B · 01 / 27',6.35,(-465.66,-22.4),(-511.26,-22.4))
path('日华公寓','B · 01 / 30',5.49,(-435.57,-118.2),(-468.39,-118.2))
path('月华公寓','B · 01 / 28',4.31,(-610.68,-128.5),(-592.9,-128.5),(-559.36,-127.64))
path('月华门前','C',4.52,(-592.9,-128.5),(-592.9,-135))
path('春华公寓','B · 01 / 29',6.12,(-714.18,52),(-693.02,52))
path('星华西侧小径','C',3.14,(-597.9,64),(-600.7,3),(-597.32,-21),(-597.32,-46),(-572.31,-46),(-572.31,-74.92))
path('春华北侧绕行','A · 旧路 67',3.86,(-708,2),(-654.41,2.51),(-600.7,3))
path('西环路至春华','C',2.68,(-707.31,2),(-711,22),(-716.66,52),(-714.18,52))
path('月华东侧小径','C',3.08,(-559.36,-127.64),(-560,-74.92))
signs.extend([[-468.48,-17.68,pi/2,"星华公寓"],[-438.02,-114.12,pi/2,"日华公寓"],[-703,6.24,-pi/2,"春华　 /　西区田径场"],[-556.76,-80.2,pi,"月华公寓"]])

stop("生活　学生二食堂",-363.648,99.692,-1.579795)
stop("运动　综合体育馆",-254.597,301.887,-3.129672)
doors.extend([dict(id=3,stop=55,label='二食堂',x=-365.408,z=99.682,a=-1.579795,r=3.336,span=2.54),dict(id=4,stop=56,label='体育馆',x=-254.645,z=303.348,a=-3.129672,r=3.53,span=3.613)])
path("二食堂门前","B · 57",4.89,(-366.274,99.682),(-361.954,99.724))
path("体育馆门前","C · 23",6.441,(-254.623,304.229),(-254.519,295.326),(-244,295))
# R6: overlay corrections; retain site.json frozen. Two crossing Plan strokes went through
# the southwest blocks, another through a pair of partially overlapping play areas.
# Replace those surfaces inside one mask, while preserving the northern tail of line 53.
cuts.extend([[53,[[-691,-76],[-701,-9],[-722,80]],[-910,82,-673.7,391.7]],
 *[[i,[],[-910,82,-673.7,391.7]] for i in range(54,60)],
 [84,[[-333,293],[-450.4,292.11]],[-606,161.4,-450.4,294.3]]])
path("三号门转角","C · 林风",2.43,*[[-434,-167.4],[-435.08,-161.15]])
path("西南门衔接","C · 林风",2.46,*[[-847.6,332],[-840.14,328.18]])
path("西场到练习场","C · 林风",3.04,*[[-720,81],[-719.15,90.1],[-718.8,95.45]])
path("西区两场间","C · 林风",2.75,*[[-628.07,140.7],[-629.1,155.45],[-643.9,178.5],[-663.4,209.1]])
path("北场转角","C · 林风",2.69,*[[-601,160.11],[-589,171.32],[-548.65,197.2],[-541.91,211.74]])
path("篮球场穿行","C · 林风",3.08,*[[-541.91,211.74],[-553.55,238.21],[-566.8,268.05]])
path("球场南沿","C · 林风",3.22,*[[-566.8,268.05],[-554.31,273.25],[-468.56,300.29],[-450.4,292.11]])
path("体育馆到篮球场","C · 林风",2.87,*[[-199,366],[-191,366]])
path("东跑道到篮球场","C · 林风",2.62,*[[-197.606,419.849],[-191,419.849]])
path("东区北沿入口","C · 林风",2.83,*[[-166,303.1],[-166,309.22]])
path("小球场西口","C · 林风",2.37,*[[-126.2,520],[-119,520]])
path("西南林荫道","C · 林风",3.64,*[[-785.34,131.61],[-797.7,165.1],[-805.35,191],[-815.1,222],[-820.3,249.6],[-824.7,278.3],[-822.34,305.47],[-832.39,319.1],[-840.14,328.18]])
path("生活区北横道","C · 林风",3.23,*[[-872.12,94.62],[-813,119.97],[-785.34,131.61]])
path("练习场西侧","C · 林风",3.11,*[[-874.8,135],[-811.6,163.22],[-797.7,165.1],[-766.8,164],[-752,152.2]])
path("练习场南侧","C · 林风",2.72,*[[-752,152.2],[-734.45,183.4],[-682.42,208.39],[-663.4,209.1]])
path("生活区中横道","C · 林风",3.21,*[[-887,191.6],[-823.52,220.18],[-815.1,222],[-805.35,213.14],[-759.05,231.5],[-693.6,261.6]])
path("生活区第三横道","C · 林风",3.21,*[[-899.4,249.8],[-839.2,277.9],[-824.7,278.3],[-803,277.6],[-720.34,313.87]])
path("生活区南横道","C · 林风",3.21,*[[-903,302],[-847.32,326.38],[-840.14,328.18],[-821,323.5],[-743.6,358.7]])
path("球场南支路","C · 林风",2.85,*[[-663.4,209.1],[-670.2,237.4],[-693.6,261.6],[-685.2,278.26],[-698.93,300.2],[-720.34,313.87],[-713.05,329.62],[-722.67,346.44]])
# West edge: wrap the row across the former five dead ends. Keep an
# uninterrupted verge between the path, the western walls and the dorms.
path("西墙内侧","C · 林风",2.03,(-866.55,80.26),(-875.8,84.2),(-886.22,88.58),(-889.52,114.35),(-891.02,127.73),(-895.92,169.96),(-897.49,186.28),(-901.23,215.72),(-902.9,228.2),(-904.53,247.38),(-907.23,269.43),(-908.20,280.19),(-909.83,298.81))
for k,j in zip([44,45,47,48,49],[2,4,6,9,12]):lanes[k]["q"].insert(0,lanes[51]["q"][j])
# Direct walk from the south row to the eastern junction, plus a southern
# courtyard path to the existing gateway, not a new opening in the wall.
lanes[49]["q"].extend([[-735.13,361.47],[-726.87,356.19],[-722.67,346.44]])
path("西南庭院","C · 林风",2.75,(-846.4,357),(-834.37,364.87),(-804.18,378.91),(-790.76,384.2),(-787.41,383.54),(-785.98,379.25))
# Each connecting walk meets an actual landing from the model at the
# outside edge of its rectangular apron. Two doors open directly onto
# through pavements; the last southern apron meets lane 52 above.
for i,course in enumerate([
 [(-843.56,113.15),(-841.28,107.84)],
 [(-854.55,136.58),(-857.33,142.8)],
 [(-850.57,169.44),(-841.78,149.75)],
 [(-860.82,191.96),(-865.1,201.46)],
 [(-857.33,225.89),(-849.5,208.48)],
 [(-867.88,249.83),(-873.51,261.89)],
 [(-863.28,280.84),(-857.84,269.2)],
 [(-873.58,302.6),(-878.1,312.9)],
 [(-878.09,332.56),(-870.87,316.07)],
 [(-889.03,356.36),(-891.1,360.96),(-890.14,362.23),(-879.15,367.14),(-875.72,367.77),(-872,368.78)],
 [(-759.48,174.37),(-756.57,167.52),(-751.39,162.41),(-747.48,160.18)],
 [(-769.92,197.7),(-780.02,223.18)],
 [(-790.1,248.23),(-796.36,263.26),(-803,277.6)],
 [(-706.16,228.66),(-717.04,250.85)],
 [(-718.83,253.2),(-717.04,250.85)],
 [(-729.16,275.36),(-741.91,304.41)],
 [(-755.89,305.71),(-753.15,299.47)],
 [(-762.12,328.4),(-770.37,346.53)],
 [(-777.87,352.38),(-774.38,344.7)],
]):path("生活区 · 门前小径","C · 林风",2.23 if i not in [9,10] else 2.55,*course)
# Trim only the neighbouring inside edges of the two incompatible auxiliary
# rectangles. Leaves the outermost corners untouched and a 5.79 m passage.
courts=[r[:] for r in S['courts']]
for i,du in ((1,-6.2),(2,6.5)):
 x,z,w,l,a,kind=courts[i];courts[i]=[*pt(x,z,a,du,0),w-2*abs(du),l,a,kind]
goals=[];baskets=[];surfaces=[]
for x,z,R,H,a in S['tracks']:
 for side in (-1,1):goals.append([*pt(x,z,a,0,side*52),a+(pi if side<0 else 0),.044,3.719,2.499,2.16])
for index,(x,z,w,d,a,kind) in enumerate(courts):
 football=kind=='ball'
 nw=1 if football else round(w/16)
 nd=1 if football else round(d/32)
 if football:a+=pi/2;w,d=d,w
 for i in range(nw):
  for j in range(nd):
   W=w/nw;D=d/nd
   X,Z=pt(x,z,a,(i-(nw-1)/2)*W,(j-(nd-1)/2)*D)
   key='pitch' if football else 'basket'
   playable=min(52,D/2-2.92)if football else min(14,D/2-1.37)
   surfaces.append([X,Z,a,W,D,playable,key,index])
   for side in [-1,1]:
    angle=a+(pi if side<0 else 0)
    if football:
     goals.append([*pt(X,Z,angle,0,playable),angle,.047,*([3.719,2.499,2.16]if D>74 else [2.557,2.057,1.71])])
    else:baskets.append([*pt(X,Z,angle,0,playable-1.575),angle,.072])
def sportStop(label,group,d,offset=0):
 x,z,a,*_=group
 stop(label,*pt(x,z,a,offset,-d),pi-a)
sportStop('球场　西区北球门',goals[0],8.17,1.556)
sportStop('球场　露天篮球架',baskets[-14],5.81,.527)
sportStop('球场　东区南球门',goals[3],7.63,-1.15)
stop('小径　西南林荫道',-815.1,222,-.167)
stop('小径　球场之间',-553.55,238.21,-.399)
D=dict(courts=courts,goals=goals,baskets=baskets,surfaces=surfaces,halls=halls,cuts=cuts,lanes=lanes,runs=runs,doors=doors,stops=stops,signs=signs,park=park)
Path('lanes.json').write_text(json.dumps(D,ensure_ascii=False,separators=(',',':')))
def size(G):
 return round(sum(hypot(X-x,Z-z)for r in G for (X,Z),(x,z)in zip(r['q'],r['q'][1:])),2)
print('path length',size(lanes),'perimeter',size([r for r in runs if r['kind']!='mesh']),'sports',size([r for r in runs if r['kind']=='mesh']))


