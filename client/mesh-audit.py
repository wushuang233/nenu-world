"""Independent inspection of parking meshes vs bicycle data, generated OBJ and site walkways."""
import struct,json,math,hashlib
from pathlib import Path
b=Path('Jingyue.glb').read_bytes()
L=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+L]); offset=28+L
site=json.loads(Path('site.json').read_text())
racks=json.loads(Path('bays.json').read_text())
assert len(g.get('textures',[]))==len(g.get('images',[]))==0
print('GLB images/textures: none')
def mesh(name):
 n=next(node for node in g['nodes'] if node['name']==name)
 v=g['meshes'][n['mesh']]['primitives'][0]['attributes']['POSITION']
 a=g['accessors'][v];view=g['bufferViews'][a['bufferView']]
 assert a['type']=='VEC3' and a['componentType']==5126
 origin=offset+a.get('byteOffset',0)+view.get('byteOffset',0)
 return [struct.unpack_from('<fff',b,origin+12*i) for i in range(a['count'])]
def gap(x,z):
 def dist(r,a,c):
  u,v=c[0]-a[0],c[1]-a[1]
  d=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v+1e-12)))
  return math.hypot(x-a[0]-d*u,z-a[1]-d*v)-r['w']/2
 return min(dist(r,a,c) for r in site['roads'] for a,c in zip(r['q'],r['q'][1:]))
count=0; worst=0;edge=1000
for i,r in enumerate(racks):
 pole=mesh('P%02d • '%(i+1)+r['name']+'|Silver')
 x,z,a,N=r['x'],r['z'],r['a'],r['n']+2
 e=0;clear=1000
 for k in range(N):
  dx=math.cos(a)*(k-(N-1)/2);dz=math.sin(a)*(k-(N-1)/2)
  X=x+dx;Z=z+dz
  points=[(u,v) for u,y,v in pole if abs((u-X)*math.cos(a)+(v-Z)*math.sin(a))<.16]
  assert len(points)>=8
  UX=(min(u for u,v in points)+max(u for u,v in points))/2
  UZ=(min(v for u,v in points)+max(v for u,v in points))/2
  error=math.hypot(UX-X+math.sin(a)*.955,UZ-Z-math.cos(a)*.955)
  e=max(e,error);clear=min(clear,gap(X,Z));count+=1
 print('%02d'% (i+1),r['name'],'slots:',N,'mesh bracket error %.3f m, road edge clearance %.2f m'%(e,clear))
 worst=max(worst,e);edge=min(edge,clear)
assert worst<.001 and edge>1.1 and count==84
print('PASS',count,'anchors, min clearance',round(edge,3),'m to carriageway from slot center.')
o=Path('relief.obj').read_text().splitlines();v=[a for a in o if a.startswith('v ')];f=[a for a in o if a.startswith('f ')]
assert len(v)==74923 and len(f)==145934
for line in f:assert all(1<=int(i)<=len(v) for i in line.split()[1:])
print('PASS C++ OBJ positive indices',len(v),len(f))

