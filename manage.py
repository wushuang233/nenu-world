#!/usr/bin/env python3
"""Owner-only local configuration and moderation. Never serves a web admin port."""
import argparse, base64, hashlib, json, os, re, secrets, sys, tempfile
from pathlib import Path

BASE=Path(__file__).resolve().parent
PRIVATE=BASE/'private'
CONFIG=PRIVATE/'room.json'

def valid_host(host):
    if not isinstance(host,str) or len(host)>253:return False
    if re.fullmatch(r'(?:\d{1,3}\.){3}\d{1,3}',host):
        return all(0<=int(p)<=255 for p in host.split('.'))
    return re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}',host) is not None

def digest(token):
    return hashlib.sha256(token.strip().upper().replace('-','').encode('utf8')).hexdigest()

def identity():
    uid,gid=getattr(os,'getuid',lambda:10001)(),getattr(os,'getgid',lambda:10001)()
    return (uid,gid) if uid else (10001,10001)

def load():
    obj=json.loads(CONFIG.read_text('utf8'))
    assert obj['schema']==1 and (obj['host']=='' or valid_host(obj['host']))
    assert type(obj['limit']) is int and 2<=obj['limit']<=32
    return obj

def write_config(obj):
    uid,gid=identity()
    fd,tmp=tempfile.mkstemp(dir=PRIVATE)
    try:
        with os.fdopen(fd,'w',encoding='utf8') as f:
            json.dump(obj,f,ensure_ascii=False,indent=2)
            f.flush();os.fsync(f.fileno())
        if hasattr(os,'getuid') and os.getuid()==0: os.chown(tmp,uid,gid)
        os.replace(tmp,CONFIG)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def add_code(obj):
    if len(obj['codes'])>=64:raise SystemExit('最多 64 个同时有效的邀请码，请先 revoke。')
    tag=secrets.token_hex(3)
    while tag in obj['codes']:tag=secrets.token_hex(3)
    raw=base64.b32encode(secrets.token_bytes(10)).decode('ascii')
    code='-'.join(raw[i:i+4]for i in range(0,len(raw),4))
    obj['codes'][tag]=digest(code)
    return tag,code

def main():
    p=argparse.ArgumentParser(description='林风 · 管理自己的同游房间')
    sub=p.add_subparsers(dest='op',required=True)
    init=sub.add_parser('init',help='初始化域名；本机预演用 --dev')
    init.add_argument('host',nargs='?',default='')
    init.add_argument('--dev',action='store_true')
    init.add_argument('--limit',default=24,type=int,choices=range(2,33),metavar='2..32')
    for op,helptext in [('invite','另发一张长期邀请码'),('rotate','废止全部旧码及会话，生成新码'),('list','查看有效邀请码的编号，不显示口令')]:sub.add_parser(op,help=helptext)
    for op,h in [('revoke','收回某个码，并断开使用该码的连接'),('mute','禁言玩家'),('unmute','解除禁言'),('kick','断开并撤销玩家本次登录')]:
        sub.add_parser(op,help=h).add_argument('id',help='邀请码编号' if op=='revoke' else '玩家名字旁的 6 位编号')
    sub.add_parser('chat',help='全局聊天开关').add_argument('setting',choices=['on','off'])
    sub.add_parser('limit',help='调整最大同时在线数，现有连接不强制断开').add_argument('number',type=int,choices=range(2,33),metavar='2..32')
    a=p.parse_args()
    if PRIVATE.is_symlink() or CONFIG.is_symlink():raise SystemExit('private 必须是本目录下的普通目录，不能用符号链接。')
    PRIVATE.mkdir(mode=0o700,exist_ok=True)
    if os.name=='posix':
        # Lock the directory, not the JSON inode replaced during an update.
        import fcntl
        fd=os.open(PRIVATE,os.O_RDONLY);fcntl.flock(fd,fcntl.LOCK_EX)
    new=None
    if a.op=='init':
        if CONFIG.exists() or (BASE/'.env').exists():raise SystemExit('已有配置，不会覆盖。补发用 invite；废止旧码用 rotate。')
        host=a.host.lower().rstrip('.')
        if not ((a.dev and not host) or (not a.dev and valid_host(host))):
            raise SystemExit('请传真实域名（不含 https://、路径与端口），或单独使用 --dev。')
        uid,gid=identity()
        if hasattr(os,'getuid') and os.getuid()==0:os.chown(PRIVATE,uid,gid)
        os.chmod(PRIVATE,0o700)
        obj={'schema':1,'host':host,'limit':a.limit,'chat':True,'codes':{},'mute':[],'kick':[]}
        if host:
            with (BASE/'.env').open('x',encoding='utf8') as f:
                f.write(f'SITE_HOST={host}\nAPP_UID={uid}\nAPP_GID={gid}\n')
        new=add_code(obj)
    else:
        if not CONFIG.is_file():raise SystemExit('请先运行 init。')
        obj=load()
        if a.op=='list':
            print('站点：',obj['host'] or '仅本机预演','  同时在线上限：',obj['limit'],'  聊天：',obj['chat'])
            print('邀请码编号：',', '.join(sorted(obj['codes'])) or '未启用')
            print('禁言：',', '.join(obj['mute']) or '无')
            return
        if a.op=='rotate':
            obj.update(codes={},mute=[],kick=[]);new=add_code(obj)
        if a.op=='invite':new=add_code(obj)
        if a.op=='limit':obj['limit']=a.number
        if a.op=='chat':obj['chat']=a.setting=='on'
        if a.op=='revoke':
            if not obj['codes'].pop(a.id.lower(),None):raise SystemExit('邀请码编号不存在。')
        if a.op in ('mute','unmute','kick'):
            tag=a.id.lower()
            if not re.fullmatch('[a-f0-9]{6}',tag):raise SystemExit('玩家编号为 6 位十六进制。')
            k='mute' if a.op=='unmute' else a.op
            if a.op=='unmute':obj[k]=[x for x in obj[k] if x!=tag]
            elif tag not in obj[k]:
                if len(obj[k])>=1024:raise SystemExit('管理名单已满，请轮换所有邀请码。')
                obj[k].append(tag)
    write_config(obj)
    print('配置已保存。运行中的服务会在数秒内载入。')
    if new:
        print('编号：',new[0])
        print('邀请码：',new[1])
        print('仅此一次显示，请私下保存并转发。服务器只保存摘要。')
    if a.op=='init':print('下一步：', 'python3 build.py && python3 server.py --dev' if a.dev else 'docker compose up -d --build')
if __name__=='__main__':main()

