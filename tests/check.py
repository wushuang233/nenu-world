"""Exercise a PRIVATE temporary copy, never a running site. Python 3.12 + requirements.txt."""
import asyncio, hashlib, json, os, re, shutil, socket, subprocess, sys, tempfile, time
from pathlib import Path
from aiohttp import ClientSession, ClientConnectorError, CookieJar, WSMsgType
from contextlib import ExitStack
ROOT=Path(__file__).resolve().parents[1]
def run(folder,*args):
    return subprocess.run([sys.executable,'-X','utf8','manage.py',*args],cwd=folder,stdout=subprocess.PIPE,encoding='utf-8',check=True).stdout
def code(output):return re.search('邀请码： (\\S+)',output)[1]
def ticket(output):return re.search('编号： (\\w+)',output)[1]
def freeport():
    with socket.socket() as s:
        s.bind(('127.0.0.1',0))
        return s.getsockname()[1]
def rss(pid):
    try:return int(re.search(r'VmRSS:\s+(\d+)',Path('/proc',str(pid),'status').read_text())[1])/1024
    except (OSError,TypeError):return 0
async def test(folder,port,pid,first):
    url=f'http://127.0.0.1:{port}'
    clients=[];connections=[]
    def client():
        a=ClientSession(cookie_jar=CookieJar(unsafe=True));clients.append(a);return a
    async def post(a,name,pw=first,status=200):
        async with a.post(url+'/enter',json={'name':name,'code':pw},headers={'Origin':url})as r:
            assert r.status==status,(r.status,status)
            data=await r.json()
            if status==200:assert data=={'ok':True} and 'HttpOnly' in r.headers['Set-Cookie']
    async def join(a):
        ws=await a.ws_connect(url+'/courtyard',origin=url,protocols=['willow.v2'])
        connections.append(ws)
        return ws
    async def read(w,kind,pred=lambda _:True):
        async with asyncio.timeout(6):
            while True:
                p=await w.receive()
                if kind=='closed' and p.type in (WSMsgType.CLOSE,WSMsgType.CLOSING,WSMsgType.CLOSED):return p.data
                assert p.type==WSMsgType.TEXT,(kind,p.type,p.data)
                data=p.json()
                if data[0]==kind and pred(data):return data
    async def point(w,x=0,area=0,skin=8):
        await w.send_json(['p',x,3,.79,1,0,area,skin,-1,0,0,0,0,0])
    async def load():
        peers=[]
        for k in range(20):
            a=client();await post(a,'同学'+str(k));w=await join(a);await read(w,'hello')
            peers.append(w)
        messages=[0]*20;maxnear=[0]*20;sizes=[0]*20
        async def drain(k,w):
            async for p in w:
                assert p.type==WSMsgType.TEXT
                j=p.json()
                if j[0]=='near':
                    n=len(j[1]);assert n<=12 and j[2]<=20
                    if n:
                        messages[k]+=1
                        sizes[k]+=len(p.data.encode('utf8'));maxnear[k]=max(maxnear[k],n)
        tasks=[asyncio.create_task(drain(i,w)) for i,w in enumerate(peers)]
        begin=time.monotonic();peak=0
        for f in range(80):
            for k,w in enumerate(peers):
                await w.send_json(['p',-60+k*.3+f*.015,-178,0,1,0,0,8+(k%2),-1,0,0,0,0,0])
            peak=max(peak,rss(pid))
            await asyncio.sleep(max(0,begin+(f+1)*.1-time.monotonic()))
        elapsed=time.monotonic()-begin
        assert all(x>0 for x in messages) and min(maxnear)==12 and not any(w.closed for w in peers)
        print('LOAD 20 clients, 1600 positions sent in %.2f s; %d nonempty near batches received; max nearby 12; %.2f MB of state payload; peak sampled RSS %.2f MiB (Linux only).'%(elapsed,sum(messages),sum(sizes)/1e6,peak),flush=True)
        await asyncio.gather(*(w.close()for w in peers));await asyncio.gather(*tasks)
    try:
        a,b,c=client(),client(),client()
        for i in range(100):
            try:
                async with a.get(url+'/healthz')as r:assert r.status==200 and (await r.json())['ok'];break
            except ClientConnectorError:await asyncio.sleep(.1)
        else:raise RuntimeError('local test server did not start')
        async with a.get(url+'/play',allow_redirects=False)as r:assert r.status==303
        async with a.post(url+'/enter',json={})as r:assert r.status==403
        await post(a,'小林','',403)
        await post(a,'小林');await post(b,'祺')
        async with a.get(url+'/play',headers={'Accept-Encoding':'gzip'})as r:
            page=await r.read()
            assert r.status==200 and r.headers['Content-Encoding']=='gzip' and 'sha256-' in r.headers['Content-Security-Policy']
            assert page==(folder/'public/play.html').read_bytes()
        one=await join(a);two=await join(b);uid=(await read(one,'hello'))[1];other=(await read(two,'hello'))[1]
        assert uid!=other
        extra=await join(a);assert await read(extra,'closed')==4002
        await point(one);await point(two,1,0,9)
        got=await read(one,'near',lambda p:len(p[1])==1)
        assert got[1][0][0]==other and got[1][0][7]==9 and got[1][0][-1]=='祺'
        await two.send_json(['p',1,3,.79,2,0,0,9,2,0,0,.4,1.2,-.12])
        rider=await read(one,'near',lambda p:bool(p[1]) and p[1][0][4]==2)
        assert rider[1][0][8:14]==[2,0,0,.4,1.2,-.12]
        await two.send_json(['p',1,3,.79,3,0,0,9,1,-.41,.19,.11,1.2,0])
        pushed=await read(one,'near',lambda p:bool(p[1]) and p[1][0][4]==3)
        assert pushed[1][0][8:14]==[1,-.41,.19,.11,1.2,0]
        await point(two,121);await read(one,'near',lambda p:not p[1])
        await point(two,1,1);await point(one,1,1)
        await read(one,'near',lambda p:len(p[1])==1)
        await point(two,1,2);await read(one,'near',lambda p:not p[1])
        await one.send_json(['say','一起吃饭？']);assert (await read(two,'say'))[2]=='一起吃饭？'
        run(folder,'mute',uid);run(folder,'limit','2');await asyncio.sleep(1.3)
        await post(c,'满员',status=503)
        await one.send_json(['say','现在呢']);assert '无法发言'in(await read(one,'note'))[1]
        run(folder,'unmute',uid);run(folder,'limit','24');run(folder,'chat','off')
        await asyncio.sleep(1.3)
        await two.send_json(['say','好']);assert '无法发言'in(await read(two,'note'))[1]
        run(folder,'kick',other);await read(two,'closed')
        async with b.get(url+'/session')as r:assert not (await r.json())['name']
        run(folder,'chat','on');pw=run(folder,'invite');await asyncio.sleep(1.2)
        await post(c,'宾客',code(pw));extra=await join(c);await read(extra,'hello')
        run(folder,'revoke',ticket(pw));await read(extra,'closed')
        await post(c,'宾客',code(pw),403)
        assert not one.closed
        async with a.post(url+'/leave',headers={'Origin':url})as r:assert r.status==200
        await read(one,'closed')
        async with a.get(url+'/session')as r:assert not(await r.json())['name']
        print('PASS entry / gzip / duplicate / avatars / radius / indoors / room chat / mute / limit / kick / revoke / leave',flush=True)
        await load()
        await post(a,'再会');last=await join(a);await read(last,'hello')
        rotate=run(folder,'rotate');await read(last,'closed')
        await post(b,'旧码',first,403);await post(b,'新码',code(rotate))
        print('PASS rotation; no production configuration read or changed.',flush=True)
    finally:
        await asyncio.gather(*(w.close()for w in connections),return_exceptions=True)
        await asyncio.gather(*(a.close()for a in clients))
def main():
    if not (ROOT/'public/hashes.json').exists():
        subprocess.run([sys.executable,'-X','utf8','build.py'],cwd=ROOT,check=True)
    with tempfile.TemporaryDirectory() as d:
        path=Path(d)
        for src in ('manage.py','server.py'):shutil.copy2(ROOT/src,path/src)
        shutil.copytree(ROOT/'public',path/'public')
        first=code(run(path,'init','--dev'))
        port=freeport()
        child=subprocess.Popen([sys.executable,'server.py','--dev','--port',str(port)],cwd=path)
        try:asyncio.run(test(path,port,child.pid,first))
        finally:
            child.terminate()
            try:child.wait(timeout=5)
            except subprocess.TimeoutExpired:child.kill();child.wait()
if __name__=='__main__':main()

