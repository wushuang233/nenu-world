from pathlib import Path
import gzip, hashlib, json, shutil, struct


def extract_bike_glb(raw: bytes) -> bytes:
    """Extract only the Bike* nodes from Jingyue.glb into a tiny standalone GLB (~30 KB gz)."""
    jlen, _ = struct.unpack_from('<II', raw, 12)
    gltf = json.loads(raw[20:20 + jlen])
    bin_off = 28 + jlen

    bike_nodes = [n for n in gltf['nodes'] if n.get('name', '').startswith('Bike')]
    used_mats = {}
    used_accs = {}
    new_mats, new_meshes, new_nodes = [], [], []
    new_bvs, new_accs = [], []
    new_bin = bytearray()

    def copy_acc(old_idx):
        if old_idx in used_accs:
            return used_accs[old_idx]
        acc = dict(gltf['accessors'][old_idx])
        bv = gltf['bufferViews'][acc['bufferView']]
        start = bin_off + bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
        dim = 3 if acc['type'] == 'VEC3' else (2 if acc['type'] == 'VEC2' else 1)
        bpe = 4 if acc['componentType'] in (5126, 5125) else (2 if acc['componentType'] == 5123 else 1)
        blen = acc['count'] * dim * bpe
        while len(new_bin) % 4:
            new_bin.append(0)
        off = len(new_bin)
        new_bin.extend(raw[start:start + blen])
        new_bvs.append({'buffer': 0, 'byteOffset': off, 'byteLength': blen})
        acc.pop('byteOffset', None)
        acc['bufferView'] = len(new_bvs) - 1
        new_idx = len(new_accs)
        new_accs.append(acc)
        used_accs[old_idx] = new_idx
        return new_idx

    for nd in bike_nodes:
        pr = gltf['meshes'][nd['mesh']]['primitives'][0]
        old_m = pr['material']
        if old_m not in used_mats:
            used_mats[old_m] = len(new_mats)
            new_mats.append(gltf['materials'][old_m])
        new_pr = {
            'attributes': {k: copy_acc(v) for k, v in pr['attributes'].items()},
            'material': used_mats[old_m],
        }
        if 'indices' in pr:
            new_pr['indices'] = copy_acc(pr['indices'])
        mi = len(new_meshes)
        new_meshes.append({'primitives': [new_pr]})
        new_nodes.append({'name': nd['name'], 'mesh': mi})

    out_gltf = {
        'asset': {'version': '2.0'},
        'scene': 0,
        'scenes': [{'nodes': list(range(len(new_nodes)))}],
        'nodes': new_nodes,
        'meshes': new_meshes,
        'materials': new_mats,
        'accessors': new_accs,
        'bufferViews': new_bvs,
        'buffers': [{'byteLength': len(new_bin)}],
    }
    jb = json.dumps(out_gltf, separators=(',', ':')).encode('utf8')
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
for old in pub.glob('bike.*.glb*'):
    old.unlink()

# 1. Tiny bike-only GLB
bike_bytes = extract_bike_glb(Path('Jingyue.glb').read_bytes())
bike_gz = gzip.compress(bike_bytes, compresslevel=9, mtime=0)
bike_tag = hashlib.sha256(bike_bytes).hexdigest()[:10]
bike_name = f'bike.{bike_tag}.glb'
(pub / bike_name).write_bytes(bike_bytes)
(pub / (bike_name + '.gz')).write_bytes(bike_gz)
print(f'Bike GLB: {len(bike_bytes)} raw, {len(bike_gz)} gz -> /{bike_name}')

# 2. Desktop HD assets -> public/hd/
hd_src = Path('desktop')
hd_pub = pub / 'hd'
if hd_pub.exists():
    shutil.rmtree(hd_pub)
hd_pub.mkdir(parents=True, exist_ok=True)

hd_bin_gz = (hd_src / 'campus_hd.bin.gz').read_bytes()
hd_bin_raw = gzip.decompress(hd_bin_gz)
hd_tag = hashlib.sha256(hd_bin_gz).hexdigest()[:10]
hd_bin_name = f'campus_hd.{hd_tag}.bin'
(hd_pub / hd_bin_name).write_bytes(hd_bin_raw)
(hd_pub / (hd_bin_name + '.gz')).write_bytes(hd_bin_gz)

hd_urls = {'HD_BIN': '/hd/' + hd_bin_name}
total_dl_bytes = len(hd_bin_gz) + len(bike_gz)
for key, fname in [
    ('HD_SKY', 'sky.jpg'),
    ('HD_LIB', 'library.jpg'),
    ('HD_ALLEY', 'alley.jpg'),
    ('HD_STREET', 'street.jpg'),
    ('HD_IR', 'irradiance.webp'),
    ('HD_IR_M', 'irradiance_m.webp'),
    ('HD_FOLIAGE', 'foliage_mask.png'),
    ('HD_ROOT', 'root_shade.png'),
    ('HD_MAP', 'campus_map.webp'),
]:
    data = (hd_src / fname).read_bytes()
    h = hashlib.sha256(data).hexdigest()[:8]
    stem, ext = fname.rsplit('.', 1)
    out_name = f'{stem}.{h}.{ext}'
    (hd_pub / out_name).write_bytes(data)
    hd_urls[key] = '/hd/' + out_name
    if key != 'HD_IR_M':
        total_dl_bytes += len(data)

total_mb = f'{(total_dl_bytes + 420000) / 1_048_576:.1f}'
print(f'Desktop HD assets staged: {len(hd_bin_gz)/1e6:.2f} MB bin.gz, total first-load ~{total_mb} MB')

# 3. Assemble play.html
lib = Path('three.min.js').read_text(encoding='utf8')
lib = '!' + lib[lib.index('/**'):] if lib.startswith('console.warn') else lib
source = Path('campus.src.html').read_text(encoding='utf8')
for key, filename in [
    ('DESKTOP_WORLD', 'desktop_world.js'),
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
for k, v in hd_urls.items():
    source = source.replace('__' + k + '__', v)
source = (
    source
    .replace('__HD_BIN_BYTES__', str(len(hd_bin_raw)))
    .replace('__HD_TOTAL_MB__', total_mb)
)
out = (
    source
    .replace('__THREE__', lib.replace('</script>', r'<\/script>'))
    .replace('__GLB_URL__', '/' + bike_name)
    .replace('__GLB_BYTES__', str(len(bike_bytes)))
)
out = out.replace('</head>', '<!--\n' + Path('THREE-LICENSE.txt').read_text(encoding='utf8') + '\n-->\n</head>')
(pub / 'play.html').write_text(out, encoding='utf8')
print('WebGL playground:', len(out.encode('utf8')), 'bytes')
