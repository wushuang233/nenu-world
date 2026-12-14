from pathlib import Path
import gzip, hashlib, json, struct

def optimize_glb(raw: bytes) -> bytes:
    jlen, _ = struct.unpack_from('<II', raw, 12)
    gltf = json.loads(raw[20:20+jlen])
    bin_off = 28 + jlen

    role = {}
    for m in gltf['meshes']:
        for pr in m['primitives']:
            if 'indices' in pr:
                role[pr['indices']] = 'INDEX'
            for k, v in pr['attributes'].items():
                role[v] = k

    new_bin = bytearray()
    new_bvs = []
    new_accs = []
    for i, acc in enumerate(gltf['accessors']):
        bv = gltf['bufferViews'][acc['bufferView']]
        start = bin_off + bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
        r = role.get(i, 'OTHER')
        dim = 3 if acc['type'] == 'VEC3' else (2 if acc['type'] == 'VEC2' else 1)
        cnt = acc['count']
        n = cnt * dim
        while len(new_bin) % 4:
            new_bin.append(0)
        off = len(new_bin)
        a2 = dict(acc)
        a2.pop('byteOffset', None)
        if acc['componentType'] == 5126 and r == 'NORMAL':
            vals = struct.unpack_from(f'<{n}f', raw, start)
            q = [max(-127, min(127, int(round(v * 127)))) for v in vals]
            out = bytearray(n)
            for k in range(dim):
                prev = 0
                for idx_v in range(cnt):
                    v = q[idx_v * dim + k]
                    out[k * cnt + idx_v] = (v - prev) & 0xFF
                    prev = v
            chunk = bytes(out)
            a2['componentType'] = 5120
            a2['d'] = 1
        elif acc['componentType'] == 5126 and r in ('POSITION', 'TEXCOORD_0'):
            vals = struct.unpack_from(f'<{n}f', raw, start)
            mins = [min(vals[k::dim]) for k in range(dim)]
            maxs = [max(vals[k::dim]) for k in range(dim)]
            spans = [maxs[k] - mins[k] for k in range(dim)]
            hi = bytearray(n)
            lo = bytearray(n)
            for k in range(dim):
                sp = spans[k]
                prev = 0
                for idx_v in range(cnt):
                    v = 0 if sp == 0 else max(0, min(65535, int(round((vals[idx_v * dim + k] - mins[k]) / sp * 65535))))
                    dv = (v - prev) & 0xFFFF
                    prev = v
                    pos = k * cnt + idx_v
                    hi[pos] = dv >> 8
                    lo[pos] = dv & 0xFF
            chunk = bytes(hi) + bytes(lo)
            a2['componentType'] = 5123
            a2['min'] = mins
            a2['max'] = maxs
            a2['q'] = 2
        elif r == 'INDEX' and acc['componentType'] == 5123:
            vals = struct.unpack_from(f'<{n}H', raw, start)
            hi = bytearray(n)
            lo = bytearray(n)
            prev = 0
            for idx_v, v in enumerate(vals):
                dv = (v - prev) & 0xFFFF
                prev = v
                hi[idx_v] = dv >> 8
                lo[idx_v] = dv & 0xFF
            chunk = bytes(hi) + bytes(lo)
            a2['d'] = 2
        else:
            blen = bv['byteLength']
            chunk = raw[start:start + blen]
        new_bin.extend(chunk)
        new_bvs.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(chunk)})
        a2['bufferView'] = len(new_bvs) - 1
        new_accs.append(a2)

    gltf['bufferViews'] = new_bvs
    gltf['accessors'] = new_accs
    gltf['buffers'] = [{'byteLength': len(new_bin)}]
    jb = json.dumps(gltf, separators=(',', ':')).encode('utf8')
    while len(jb) % 4:
        jb += b' '
    while len(new_bin) % 4:
        new_bin.append(0)
    return (
        struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(jb) + 8 + len(new_bin))
        + struct.pack('<II', len(jb), 0x4E4F534A)
        + jb
        + struct.pack('<II', len(new_bin), 0x004E4942)
        + bytes(new_bin)
    )

pub = Path('../public')
for old in pub.glob('campus.*.glb*'):
    old.unlink()

glb_bytes = optimize_glb(Path('Jingyue.glb').read_bytes())
glb_gz = gzip.compress(glb_bytes, compresslevel=9, mtime=0)
tag = hashlib.sha256(glb_bytes).hexdigest()[:10]
glb_name = f'campus.{tag}.glb'
(pub / glb_name).write_bytes(glb_bytes)
(pub / (glb_name + '.gz')).write_bytes(glb_gz)
print(f'GLB optimized: {len(glb_bytes)} raw, {len(glb_gz)} gz -> /{glb_name}')

lib = Path('three.min.js').read_text(encoding='utf8')
lib = '!' + lib[lib.index('/**'):] if lib.startswith('console.warn') else lib
source = Path('campus.src.html').read_text(encoding='utf8')
for key, filename in [
    ('ROOM', 'room.js'), ('CONTROL', 'control.js'), ('QUESTS', 'quests.js'),
    ('STUDENT', 'student.js'), ('SPORTS', 'sports.js'), ('GAIT', 'gait.js'),
    ('DAYLIGHT', 'daylight.js'), ('BOTANY', 'botany.js'), ('TIDE', 'tide.js'),
    ('VENUES', 'venues.js'), ('THRESHOLDS', 'thresholds.js'),
]:
    if '__' + key + '__' in source:
        source = source.replace('__' + key + '__', Path(filename).read_text(encoding='utf8'))
source = (
    source
    .replace('__BRIDGES__', json.dumps(json.loads(Path('river.json').read_text(encoding='utf8'))['bridges'], separators=(',', ':')))
    .replace('__PLANTING__', Path('planting.json').read_text(encoding='utf8').strip())
    .replace('__LANES__', Path('lanes.json').read_text(encoding='utf8'))
    .replace('__DATA__', Path('site.json').read_text(encoding='utf8'))
    .replace('__TEST__', '')
)
out = (
    source
    .replace('__THREE__', lib.replace('</script>', r'<\/script>'))
    .replace('__GLB_URL__', '/' + glb_name)
    .replace('__GLB_BYTES__', str(len(glb_bytes)))
)
out = out.replace('</head>', '<!--\n' + Path('THREE-LICENSE.txt').read_text(encoding='utf8') + '\n-->\n</head>')
(pub / 'play.html').write_text(out, encoding='utf8')
print('WebGL playground:', len(out.encode('utf8')), 'bytes')
