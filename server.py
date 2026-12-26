#!/usr/bin/env python3
"""Willow: one bounded, invitation-only asyncio room. One process, no DB."""
import argparse,asyncio,contextlib,hashlib,hmac,json,math,os,re,secrets,time,unicodedata
from pathlib import Path
from aiohttp import web,WSMsgType
from manage import load,CONFIG,digest

ROOT=Path(__file__).resolve().parent
STATIC=ROOT/'public'
TTL=12*3600
PROTOCOL='willow.v2'

def clean(s):
    if not isinstance(s,str):return ''
    return ''.join(c for c in unicodedata.normalize('NFC',s) if not unicodedata.category(c).startswith('C')).strip()

def position(msg):
    """Bounded synchronized transforms; the server does not resolve bike collisions."""
    if len(msg)!=14 or any(type(x) not in (float,int) or abs(x)>2000 or not math.isfinite(x) for x in msg[1:]):return
    _,x,z,yaw,mode,height,area,skin,color,bx,bz,bar,pedal,tip=msg
    if any(type(x) is not int for x in (mode,area,skin,color)):return
    if area not in range(5) or mode not in range(4) or skin not in (8,9):return
    if not (-970<=x<=420 and -295<=z<=605 and abs(yaw)<=3.15 and 0<=height<=1.5):return
    if area and (mode>1 or abs(x)>=12 or abs(z)>=17):return
    if mode>=2:
        if color not in (0,1,2) or math.hypot(bx,bz)>.82 or abs(bar)>.66 or abs(pedal)>3.15 or abs(tip)>.37:return
    elif color!=-1 or any((bx,bz,bar,pedal,tip)):return
    return [round(x,2),round(z,2),round(yaw,3),mode,round(height,2),area,skin,color,
            round(bx,3),round(bz,3),round(bar,3),round(pedal,3),round(tip,3)]

def wire(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'))

class Room:
    def __init__(self,cfg,dev,port,preview=False):
        self.cfg=cfg
        self.stamp=CONFIG.stat().st_mtime_ns
        self.dev=dev
        self.plain_http=dev or os.environ.get('WILLOW_HTTP')=='1'
        self.host='127.0.0.1:'+str(port) if dev else cfg['host']
        self.origin=('http://' if self.plain_http else 'https://')+self.host
        self.cookie='willow-dev' if dev else ('willow-http' if self.plain_http else '__Host-willow')
        self.cookies={}
        self.peers={}
        self.failures={}
        self.global_failures=[]
        self.hashes=json.loads((STATIC/'hashes.json').read_text('utf8'))
        self.running=True
        self.healthy=True
        self.preview=preview

    def headers(self,request,response):
        # No secrets, invites or chat in URLs or logs.
        h=response.headers
        h['X-Content-Type-Options']='nosniff'
        h['X-Frame-Options']='DENY'
        h['Permissions-Policy']='geolocation=(), camera=(), microphone=()'
        h['Referrer-Policy']='no-referrer'
        h.setdefault('Cache-Control','no-store')
        hashes=self.hashes.get(request.path,[])
        src=' '.join(hashes) or "'none'"
        ws=('ws://' if self.plain_http else 'wss://')+self.host
        h['Content-Security-Policy']=(
          f"default-src 'none'; script-src {src}; style-src 'unsafe-inline'; "
          f"img-src 'self' data: blob:; font-src 'self'; connect-src 'self' {ws}; "
          "frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'")
        if not self.plain_http:h['Strict-Transport-Security']='max-age=86400'

    async def response_headers(self,request,response):self.headers(request,response)

    @web.middleware
    async def guard(self,req,handler):
        if req.path=='/healthz':return web.json_response({'ok':self.healthy},status=200 if self.healthy else 503)
        host_hdr=req.headers.get('Host','').lower()
        if self.plain_http and not self.dev and host_hdr.endswith(':80'):host_hdr=host_hdr[:-3]
        if host_hdr!=self.host:raise web.HTTPForbidden()
        if not self.plain_http and req.headers.get('X-Forwarded-Proto','')!='https':raise web.HTTPForbidden()
        if req.path in ('/enter','/leave','/courtyard') and req.headers.get('Origin')!=self.origin:raise web.HTTPForbidden()
        if not self.healthy:raise web.HTTPServiceUnavailable()
        return await handler(req)

    def active(self,s):
        return bool(s and s['exp']>time.monotonic() and s['code'] in self.cfg['codes'] and s['id'] not in self.cfg['kick'])

    def who(self,req):return self.cookies.get(req.cookies.get(self.cookie,''))

    async def front(self,req):return web.FileResponse(STATIC/'index.html')
    async def image(self,req):
        return web.FileResponse(STATIC/'avenue.jpg',headers={'Cache-Control':'public,max-age=3600'})
    async def campus_glb(self,req):
        name=req.match_info['asset']
        p=STATIC/name
        if not p.is_file():raise web.HTTPNotFound()
        return web.FileResponse(p,headers={'Cache-Control':'public,max-age=31536000,immutable','Vary':'Accept-Encoding'})
    async def hd_asset(self,req):
        name=req.match_info['asset']
        p=STATIC/'hd'/name
        if not p.is_file():raise web.HTTPNotFound()
        return web.FileResponse(p,headers={'Cache-Control':'public,max-age=31536000,immutable','Vary':'Accept-Encoding'})

    async def play(self,req):
        if not self.active(self.who(req)):raise web.HTTPSeeOther('/')
        # A signed-in browser may keep one local copy. Always recheck the session.
        return web.FileResponse(STATIC/'play.html',headers={'Cache-Control':'private,no-cache','Vary':'Accept-Encoding, Cookie'})

    async def flash(self,req):
        session=self.who(req)
        return web.json_response({'name':session['name'] if self.active(session) else '',
                                  'online':len(self.peers),'limit':self.cfg['limit']})

    async def leave(self,req):
        token=req.cookies.get(self.cookie,'')
        s=self.cookies.pop(token,None)
        if s and s['id'] in self.peers:await self.peers[s['id']]['ws'].close(code=4001)
        resp=web.json_response({'ok':True})
        # __Host- cookies always need Secure, including for deletion.
        resp.set_cookie(self.cookie,'',max_age=0,path='/',httponly=True,secure=not self.plain_http,samesite='Strict')
        return resp

    async def enter(self,req):
        def err(msg,status):return web.json_response({'error':msg},status=status)
        t=time.monotonic()
        addr=req.remote if self.dev else req.headers.get('X-Willow-Client',req.remote)
        log=[n for n in self.failures.get(addr,[]) if t-n<60]
        self.global_failures=[n for n in self.global_failures if t-n<60]
        if len(log)>=14 or len(self.global_failures)>=140:
            return err('尝试次数较多，稍等一分钟再试。',429)
        if req.content_type!='application/json':return err('请从入口页加入。',400)
        try:data=await req.json()
        except (ValueError,UnicodeError,LookupError,RecursionError):return err('请检查昵称和邀请码。',400)
        if not isinstance(data,dict):return err('请检查填写内容。',400)
        alias=clean(data.get('name'))
        if not (1<=len(alias)<=12 and all(c.isalnum() or c in '_-' for c in alias)):
            return err('昵称请用 1 至 12 个汉字、字母、数字、短横线或下划线。',400)
        raw=data.get('code')
        val=digest(raw) if isinstance(raw,str) and len(raw)<72 else ''
        ticket=next((tag for tag,k in self.cfg['codes'].items() if hmac.compare_digest(val,k)),None)
        if not ticket:
            self.failures[addr]=log+[t];self.global_failures.append(t)
            return err('邀请码不对或已收回，请向邀请人确认。',403)
        current=req.cookies.get(self.cookie,'')
        if len(self.peers)>=self.cfg['limit'] and not self.active(self.who(req)):
            return err('房间暂时满了，等一位同学退出后再试。',503)
        if len(self.cookies)>=max(128,self.cfg['limit']*6) and current not in self.cookies:
            return err('登录名额已满，请联系邀请人。',503)
        old=self.cookies.pop(current,None)
        used={s['id'] for s in self.cookies.values()} | set(self.peers) | set(self.cfg['kick']) | set(self.cfg['mute'])
        uid=secrets.token_hex(3)
        while uid in used:uid=secrets.token_hex(3)
        token=secrets.token_urlsafe(28)
        self.cookies[token]={'id':uid,'name':alias,'code':ticket,'exp':t+TTL,'last':-10.}
        if old and old['id'] in self.peers:await self.peers[old['id']]['ws'].close(code=4001)
        resp=web.json_response({'ok':True})
        resp.set_cookie(self.cookie,token,max_age=TTL,path='/',secure=not self.plain_http,httponly=True,samesite='Strict')
        return resp

    @staticmethod
    def push(peer,record):
        if peer['ws'].closed:return
        if record[0]=='near' and peer['q'].qsize()>=2:return # discard stale state first
        try:peer['q'].put_nowait(wire(record))
        except asyncio.QueueFull:peer['slow']=True

    async def flush(self,peer):
        try:
            while True:
                raw=await peer['q'].get()
                await asyncio.wait_for(peer['ws'].send_str(raw),2.5)
        except (TimeoutError,ConnectionError,RuntimeError):
            await peer['ws'].close(code=1013)

    async def channel(self,req):
        s=self.who(req)
        if not self.active(s):raise web.HTTPUnauthorized()
        if req.headers.get('Sec-WebSocket-Protocol')!=PROTOCOL:raise web.HTTPForbidden()
        ws=web.WebSocketResponse(protocols=[PROTOCOL],max_msg_size=768,compress=False,heartbeat=18,receive_timeout=70,timeout=3)
        await ws.prepare(req)
        uid=s['id']
        if uid in self.peers or len(self.peers)>=self.cfg['limit']:
            await ws.close(code=4002 if uid in self.peers else 4003);return ws
        if not self.active(s) or self.who(req) is not s:await ws.close(code=4001);return ws
        peer={'s':s,'ws':ws,'q':asyncio.Queue(maxsize=10),'pos':None,'slow':False,'seen':0,'batch':None,'beat':0}
        occupied={p['slot'] for p in self.peers.values()}
        peer['slot']=next(j for j in range(32) if j not in occupied)
        self.peers[uid]=peer
        writer=asyncio.create_task(self.flush(peer))
        self.push(peer,['hello',uid,s['name'],peer['slot']])
        at=time.monotonic();bucket=22.;bad=0
        try:
            async for packet in ws:
                if packet.type!=WSMsgType.TEXT:break
                now=time.monotonic()
                bucket=min(22,bucket+16*(now-at))-1;at=now
                if bucket<0 or bad>6:await ws.close(code=1008);break
                try:msg=json.loads(packet.data)
                except (ValueError,RecursionError):bad+=1;continue
                if not isinstance(msg,list) or not msg:bad+=1;continue
                if msg[0]=='p':
                    pos=position(msg)
                    if pos is None:bad+=1;continue
                    peer.update(pos=pos,seen=now)
                elif msg[0]=='say' and len(msg)==2:
                    line=clean(msg[1])
                    if not 0<len(line)<=96:continue
                    if not self.cfg['chat'] or uid in self.cfg['mute']:
                        self.push(peer,['note','当前无法发言。']);continue
                    if now-s['last']<1.2:self.push(peer,['note','慢一点，稍后再发。']);continue
                    s['last']=now
                    for dest in self.peers.values():self.push(dest,['say',uid,line,s['name']])
                else:bad+=1
        except (TimeoutError,ConnectionError):pass
        finally:
            if self.peers.get(uid) is peer:self.peers.pop(uid)
            writer.cancel()
            with contextlib.suppress(asyncio.CancelledError,Exception):await writer
            await ws.close()
        return ws

    async def poll(self):
        refresh=0
        while True:
            await asyncio.sleep(.1)
            t=time.monotonic()
            if t>=refresh:
                refresh=t+1
                try:
                    stamp=CONFIG.stat().st_mtime_ns
                    if stamp!=self.stamp:
                        updated=load()
                        if updated['host']!=self.cfg['host']:raise ValueError('site host changed')
                        self.cfg=updated;self.stamp=stamp
                    self.healthy=True
                except (ValueError,OSError,KeyError,TypeError,AssertionError):self.healthy=False
                for token,s in tuple(self.cookies.items()):
                    if not self.healthy or not self.active(s):self.cookies.pop(token,None)
                for k,arr in tuple(self.failures.items()):
                    if arr[-1]<t-60:self.failures.pop(k,None)
            count=len(self.peers)
            for i,p in tuple(self.peers.items()):
                if not self.healthy or not self.active(p['s']) or p['slow']:
                    if not p['ws'].closed:asyncio.create_task(p['ws'].close(code=1013 if p['slow'] else 4001))
                    continue
                near=[]
                if p['pos']:
                    x,z=p['pos'][:2];area=p['pos'][5]
                    close=[]
                    for j,q in self.peers.items():
                        if i==j or not q['pos'] or q['pos'][5]!=area or t-q['seen']>4:continue
                        d=(x-q['pos'][0])**2+(z-q['pos'][1])**2
                        if d<=120**2:close.append((d,j))
                    near=[[j,*self.peers[j]['pos'],self.peers[j]['s']['name']]for d,j in sorted(close)[:12]]
                msg=['near',near,count]
                if msg!=p['batch'] or t-p['beat']>1.6:
                    self.push(p,msg);p['batch']=msg;p['beat']=t

    async def startup(self,app):
        task=asyncio.create_task(self.poll())
        yield
        task.cancel()
        with contextlib.suppress(asyncio.CancelledError):await task

    async def shutdown(self,app):
        await asyncio.gather(*(p['ws'].close(code=1001)for p in tuple(self.peers.values())),return_exceptions=True)

    def app(self):
        a=web.Application(client_max_size=2048,middlewares=[self.guard])
        a.on_response_prepare.append(self.response_headers)
        a.cleanup_ctx.append(self.startup);a.on_shutdown.append(self.shutdown)
        a.add_routes([web.get('/',self.front),web.get('/play',self.play),web.get('/avenue.jpg',self.image),
                      web.get(r'/{asset:(?:campus|bike)\.[a-f0-9]+\.glb}',self.campus_glb),
                      web.get(r'/hd/{asset:[a-z0-9_.-]+\.(?:bin|webp|jpg|png)}',self.hd_asset),
                      web.get('/session',self.flash),web.post('/enter',self.enter),web.post('/leave',self.leave),
                      web.get('/courtyard',self.channel),web.get('/healthz',self.flash)])
        return a

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--dev',action='store_true',help='仅本机 HTTP 演练，需用 init --dev 初始化')
    p.add_argument('--container',action='store_true',help='仅用于私有 Compose 网络')
    p.add_argument('--port',type=int,default=8878)
    a=p.parse_args()
    if a.dev and a.container:raise SystemExit('演练不可对外监听。')
    if not CONFIG.is_file():raise SystemExit('请先运行 python3 manage.py init。')
    if not (STATIC/'hashes.json').is_file():raise SystemExit('请先运行 python3 build.py。')
    cfg=load()
    if a.dev!= (cfg['host']==''):raise SystemExit('本机演练和域名配置不可混用。')
    room=Room(cfg,a.dev,a.port)
    if a.dev:print(f'本机预演：http://127.0.0.1:{a.port}/',flush=True)
    web.run_app(room.app(),host='0.0.0.0' if a.container else '127.0.0.1',port=a.port,print=None,access_log=None,shutdown_timeout=4)
if __name__=='__main__':main()


