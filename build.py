"""Build locally without any downloads; emit a pre-compressed page and its CSP script hashes."""
from pathlib import Path
import base64,gzip,hashlib,json,re,subprocess,sys
base=Path(__file__).resolve().parent
out=base/'public'
subprocess.run([sys.executable,'-X','utf8','pack.py'],cwd=base/'client',check=True)
def hashes(file):
    text=(out/file).read_text('utf8')
    scripts=re.findall(r'<script>(.*?)</script>',text,flags=re.S)
    assert len(scripts)==(2 if file=='play.html' else 1)
    return ["'sha256-"+base64.b64encode(hashlib.sha256(s.encode('utf8')).digest()).decode('ascii')+"'" for s in scripts]
assert (out/'avenue.jpg').is_file()
data=(out/'play.html').read_bytes()
if '--offline' in sys.argv:
    offline=data.replace(b'<body>',b'<body data-offline>',1)
    assert len(offline)==len(data)+13
    (base/'Jingyue-Willow-Evening.html').write_bytes(offline)
    print('Offline:',hashlib.sha256(offline).hexdigest())
assert all(stamp not in data for stamp in [b'#local=',b'__ROOM__',b'window.app={',b'__TEST__',b'__GLB__'])
z=gzip.compress(data,compresslevel=9,mtime=0)
(out/'play.html.gz').write_bytes(z)
(out/'hashes.json').write_text(json.dumps({'/play':hashes('play.html'),'/':hashes('index.html')}),'utf8')
print('Ready:',len(z),'bytes gzip;',hashlib.sha256(data).hexdigest())


