"""Independent two-context smoke. Test only against your own isolated instance and test code."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys,time
url=os.environ.get('WILLOW_TEST_URL','http://127.0.0.1:8878')
code=os.environ['WILLOW_TEST_CODE']
tls=url=='https://localhost:51443'
assert url=='http://127.0.0.1:8878' or tls
out=Path(os.environ.get('WILLOW_RESULTS','run'));out.mkdir(exist_ok=True)
pw=sync_playwright().start()
args=['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if tls:args+=['--host-resolver-rules=MAP localhost 127.0.0.1','--no-proxy-server']
if os.environ.get('WILLOW_TEST_SANDBOX')=='isolated':args+=['--no-sandbox']
b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=args)
errors=[]
def init(m):
  ctx=b.new_context(viewport={'width':390 if m else 1060,'height':844 if m else 686},
    device_scale_factor=.54,is_mobile=m,has_touch=m,ignore_https_errors=tls)
  page=ctx.new_page()
  page.set_default_timeout(180000)
  page.on('response',lambda v:print(v.status,v.url,flush=True) if '/leave' in v.url or v.status>=400 else None)
  page.on('requestfailed',lambda r:print('failed',r.url,r.failure))
  page.on('console',lambda v:print(v.type,v.text[:156]) if v.type=='error' else None)
  page.on('pageerror',lambda v:(errors.append(v.name),print('error',v.name,str(v)[:166])))
  page.add_init_script("""const raf=window.requestAnimationFrame.bind(window);let t=100;
  window.requestAnimationFrame=fn=>{if(fn.name==='animate'){window.willowFrameD=fn;if(t===100)raf(()=>fn(t+=100));return 1}return raf(fn)};
  window.tickGame=()=>willowFrameD(t+=100);""")
  page.goto(url+'/')
  page.wait_for_function("document.querySelector('#online').textContent.includes('人在线')",timeout=10000)
  return page
def click(pg,s):
  if pg.viewport_size['width']<500:pg.locator(s).tap()
  else:pg.locator(s).click()
def show(pg,key):
  pg.screenshot(path=str(out/(key+'.jpg')),type='jpeg',quality=87)
def step(pg,n=1):
  for _ in range(n):pg.evaluate('tickGame()')
def enter(pg,name):
  pg.fill('#name',name);pg.fill('#code',code);click(pg,'#join')
  pg.wait_for_url('**/play',wait_until='commit',timeout=45000)
  pg.wait_for_selector('#splash',state='hidden')
  pg.wait_for_function("document.getElementById('meet').textContent.startsWith('同游 ')",timeout=30000)
  print('entered',name,pg.url,pg.locator('#meet').inner_text(),flush=True)
def say(pg,txt):
  pg.fill('#draft',txt);pg.press('#draft','Enter')
def text(pg,needle):
  pg.wait_for_function("s=>document.getElementById('letters').textContent.includes(s)",arg=needle,timeout=16000)
def travel(pg,dest):
  click(pg,'#map');click(pg,f'#quick button[data-stop="{dest}"]');step(pg)
def close(pg):
  click(pg,'#collapse')
def near(pg,n):
  pg.wait_for_function("n=>document.querySelector('#where').textContent.includes('附近 '+n+' 人')",arg=n,timeout=23000)
try:
  L=init(False);R=init(True)
  show(L,'landing');show(R,'phone')
  enter(L,'小祺');enter(R,'阿岚')
  near(L,1);near(R,1)
  for pg in (L,R):
    step(pg)
    show(pg,'arrive-phone' if pg==R else 'arrive')
    assert pg.locator('.traveller:visible').count()==1
  click(L,'#meet');click(R,'#meet')
  say(L,'在二号门见！');text(R,'二号门见')
  say(R,'<b>一起走</b>');text(L,'一起走');assert L.locator('#letters b').count()==0
  show(R,'chat-phone');show(L,'chat')
  print('nearby and visible text',L.locator('#where').inner_text(),flush=True)
  close(L);close(R)
  before=R.locator('.traveller').first.get_attribute('data-look')
  L.keyboard.press('k');step(L)
  R.wait_for_function("s=>document.querySelector('.traveller[data-look]:not([data-look=\"'+s+'\"])')!==null",arg=before,timeout=13000)
  print('avatar propagated',flush=True)
  L.keyboard.down('w');step(L,3);L.keyboard.up('w');step(L);time.sleep(.45);step(R)
  show(R,'walk-phone')
  click(L,'#meet');L.locator('#draft').blur();L.keyboard.press('m')
  assert L.locator('#sheet').is_visible() and not L.locator('#talk').is_visible()
  L.keyboard.press('Escape');assert L.locator('#talk').is_visible()
  close(L);print('map inert return',flush=True)
  for d in ([41] if 'short' in sys.argv else [41,42,55,56]):
    for j,pg in enumerate([L,R]):
      travel(pg,d);click(pg,'#visit');step(pg)
      near(L,j)
    for pg in (L,R):
      step(pg);assert pg.locator('.traveller:visible').count()==0
    print('isolated and together, entrance',d,flush=True)
  click(L,'#meet');say(L,'到馆了');text(R,'到馆了')
  print('exiting',flush=True);click(L,'#exitRoom')
  try:L.wait_for_url(url+'/',wait_until='commit',timeout=45000)
  except Exception:
    print(L.url,L.evaluate("document.getElementById('letters')?.textContent"),flush=True)
    raise
  L.wait_for_selector('#join');near(R,0)
  assert not errors
  print('PASS join, two sessions, mobile taps, cross-client chat, avatar, map, isolation, exit.')
finally:b.close();pw.stop()
