"""blender --background --factory-startup --threads 2 --python-exit-code 1 -P rig-check.py"""
from pathlib import Path
import bpy,math,sys
female="female" in sys.argv
N,T=(17233,29830) if female else (18553,32354)
bpy.ops.wm.read_factory_settings(use_empty=True)
p=str(Path('Jingyue-Student-F.glb' if female else 'Jingyue-Student.glb').resolve())
bpy.ops.import_scene.gltf(filepath=p)
meshes=[m for m in bpy.data.objects if m.type=='MESH' and m.name=='Student']
skeletons=[m for m in bpy.data.objects if m.type=='ARMATURE']
assert len(meshes)==len(skeletons)==1
o=meshes[0];rig=skeletons[0]
assert len(o.data.vertices)==N and len(o.data.polygons)==T and len(o.vertex_groups)>=20
assert len(rig.data.bones)>=20
assert any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)
assert sum(len(m.data.polygons) for m in bpy.context.scene.objects if m.type=='MESH' and m.name=='Student')==T
anims=bpy.data.actions
print('Blender',bpy.app.version,'actions',[(a.name,tuple(a.frame_range))for a in anims])
for tag in ['Idle','Walk','Run','Jump']:
 action=next(a for a in anims if tag in a.name)
 assert len(action.fcurves)>180
 for track in rig.animation_data.nla_tracks:track.mute=True
 rig.animation_data.action=action
 positions=[]
 for frame in [0,round(action.frame_range[1]*.22),round(action.frame_range[1]*.42),round(action.frame_range[1]*.75)]:
  bpy.context.scene.frame_set(frame)
  m=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
  v=[m.matrix_world@q.co for q in m.data.vertices]
  z=min(j.z for j in v),max(j.z for j in v)
  positions.append(z)
  assert -.15<z[0]<.99 and 1.2<z[1]<2.56 and all(math.isfinite(k) for j in v for k in j)
 print(tag,'floor/crown',[(round(a,3),round(b,3))for a,b in positions])
 if tag=='Jump':assert max(v[0] for v in positions)>.32
print('PASS Blender round trip import, rig',len(rig.data.bones),'joints and',len(o.data.vertices),'vertices')

