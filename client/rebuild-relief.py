"""Generate the intermediate OBJ locally. No downloads or external assets."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess,sys,hashlib
with TemporaryDirectory(dir='.') as directory:
 exe=Path(directory).resolve()/'relief'
 subprocess.run(['c++','-O2','-std=c++17','relief.cpp','-o',str(exe)],check=True)
 obj=subprocess.run([str(exe)],capture_output=True,check=True)
 obj.stdout.decode('utf-8')
 print(obj.stderr.decode().strip())
 assert sum(x.startswith(b'f ') for x in obj.stdout.splitlines())==145934
 if Path('relief.obj').exists() and Path('relief.obj').read_bytes()!=obj.stdout:
  raise FileExistsError('A different intermediate relief.obj already exists; keep or rename it first.')
 Path('relief.obj').write_bytes(obj.stdout)
 print('OBJ',len(obj.stdout),hashlib.sha256(obj.stdout).hexdigest())
