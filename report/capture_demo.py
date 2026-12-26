from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess as sp,os,time
out=Path(__file__).resolve().parent/'figures'
root=out.parents[1]
api='http://127.0.0.1:31841'
env=dict(os.environ,VITE_API_BASE=api,VITE_WS_URL=api.replace('http','ws'))
a=sp.Popen(['node','-e',"""require('./src/app').createSmartHomeServer({dbFilePath:':memory:',rpcUrl:'http://127.0.0.1:59999',autoBatchThreshold:0}).then(x=>x.server.listen(31841,'127.0.0.1'))"""],cwd=root/'backend')
v=sp.Popen(['node','node_modules/vite/bin/vite.js','--host','127.0.0.1','--strictPort','--port','31842'],cwd=root/'frontend',env=env)
try:
 with sync_playwright() as w:
  b=w.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
  time.sleep(4)
  assert a.poll()==v.poll()==None
  p=b.new_page(viewport=dict(width=1440,height=900))
  p.set_default_timeout(10000)
  p.on('pageerror',lambda e: print(str(e)[:100]))
  p.goto('http://127.0.0.1:31842')
  p.wait_for_timeout(6000)
  print(p.locator('body').inner_text()[:250])
  def snap(name):
   p.screenshot(path=out/(name+'.png'),timeout=20000)
  snap('desktop')
  p.set_viewport_size(dict(width=430,height=932))
  p.wait_for_timeout(2200)
  snap('mobile')
  p.set_viewport_size(dict(width=1440,height=900))
  p.get_by_title('Hibrit Blokzincir Denetimi').click()
  for label in ['Batch Mühürle','Manipüle Et','3. Doğrula']:
   with p.expect_response(lambda r: r.url.startswith(api) and r.request.method=='POST') as response:
    p.get_by_text(label,exact=False).first.click()
   print(response.value.status)
   p.wait_for_timeout(900)
  p.wait_for_timeout(3500)
  assert 'TAMPERED' in p.locator('body').inner_text()
  snap('audit')
  b.close()
finally:
 for proc in [a,v]: 
  if proc.poll() is None: proc.terminate()
