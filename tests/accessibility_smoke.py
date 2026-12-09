"""Optional real Chromium WCAG audit using axe-core installed only as a test dependency."""
import os,pathlib,subprocess,time,urllib.request,json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]; axe=ROOT/'node_modules'/'axe-core'/'axe.min.js'
if not axe.is_file():raise SystemExit('Install test dependency: npm install --no-save --package-lock=false axe-core@4.10.3')
server=subprocess.Popen(['node','server.mjs'],cwd=ROOT,stdout=subprocess.DEVNULL,env={**os.environ,'PORT':'4197','AI_PROVIDER':'none'});url='http://127.0.0.1:4197'
try:
 for _ in range(50):
  try:urllib.request.urlopen(url,timeout=1).close();break
  except Exception:time.sleep(.1)
 else:raise RuntimeError('Server failed to start.')
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1440,'height':1000});page.set_default_timeout(10000);page.goto(url)
  failures=[]
  def audit(label):
   page.evaluate(axe.read_text(encoding='utf-8'))
   report=page.evaluate("async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})")
   failures.extend({'route':label,'rule':v['id'],'impact':v['impact'],'nodes':[n['target'] for n in v['nodes']]} for v in report['violations'])
  audit('landing');page.get_by_role('button',name='Explore demo').click();page.get_by_role('heading',name='Your network, activated.').wait_for();audit('dashboard');page.get_by_role('button',name='Start session',exact=True).click();audit('session');
  for route in ['Network','Opportunities','Activity','Settings']:
   page.get_by_role('navigation').get_by_role('button',name=route,exact=True).click();audit(route)
  page.set_viewport_size({'width':390,'height':844});audit('mobile settings');browser.close()
  assert not failures,json.dumps(failures,indent=2);print('PASS: axe WCAG 2.0/2.1 A/AA automated checks; manual accessibility review still required.')
finally:server.terminate();server.wait(timeout=5)
