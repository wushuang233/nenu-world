"""Optional desktop-GIS export. pyproj is the only non-stdlib dependency."""
import json, math, pyproj
from pathlib import Path
base=Path(__file__).parent
model=json.loads((base/'site.json').read_text(encoding='utf-8'))
toWGS=pyproj.Transformer.from_crs('EPSG:32651','EPSG:4326',always_xy=True)
co=math.cos(math.radians(26.66));si=math.sin(math.radians(26.66))
def wgs(q):
 x,z=q
 return [round(v,7) for v in toWGS.transform(694752.28206526+co*x+si*z,4855297.23434795+si*x-co*z)]
ops=[]
def poly(p,props):
 q=[wgs(u) for u in p[::-1]]
 if q[0]!=q[-1]:q.append(q[0])
 ops.append(dict(type='Feature',geometry=dict(type='Polygon',coordinates=[q]),properties=props))
for b in model['buildings']:
 poly(b['p'],dict(name=b['n'],layer='building block',source=b['key'],modeled_height_m=b['h'],height_status='estimate only'))
for b in model['roads']:
 ops.append(dict(type='Feature',geometry=dict(type='LineString',coordinates=[wgs(u) for u in b['q']]),properties=dict(layer='movement line',source=b['key'],estimated_width_m=b['w'],class_hint=b['kind'])))
for q in model['wet']:poly(q,dict(layer='water or pond',source='plan, approximate'))
ops.append(dict(type='Feature',geometry=dict(type='Point',coordinates=wgs((0,0))),properties=dict(layer='origin',name='旭日广场')))
data=dict(type='FeatureCollection',name='Jingyue campus • spatial approximation, not for navigation',attribution='© OpenStreetMap contributors | ODbL 1.0, https://www.openstreetmap.org/copyright; NENU 2024 public campus plan as visual reference',features=ops)
(base/'Jingyue-ground.geojson').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print('features',len(ops),'model origin (approximate lon,lat)',wgs((0,0)))

