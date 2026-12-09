"""Optional integration test. Requires Python playwright and Chromium; no network access needed."""
import os,subprocess,time,urllib.request,tempfile,pathlib,json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
server=subprocess.Popen([os.getenv('NODE_EXECUTABLE','node'),'server.mjs'],cwd=ROOT,stdout=subprocess.DEVNULL)
url='http://127.0.0.1:'+os.getenv('PORT','4173')
try:
 for i in range(50):
  try: urllib.request.urlopen(url,timeout=1).close();break
  except Exception: time.sleep(.1)
 else: raise RuntimeError('Server did not start')
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),headless=True,args=['--no-sandbox'])
  context=browser.new_context(viewport={'width':1440,'height':1000},permissions=['clipboard-read','clipboard-write'])
  page=context.new_page();errors=[];outgoing=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:outgoing.append(r.url) if not r.url.startswith(url) else None);page.on('dialog',lambda d:d.accept())
  page.set_default_timeout(10000);page.goto(url)
  landing=page.get_by_role('heading',name='Your network. In motion.')
  landing.wait_for()
  page.get_by_role('button',name='Explore demo').click()
  page.get_by_role('heading',name='Your network, activated.').wait_for()
  page.get_by_role('button',name='NetworkOS Home').click()
  landing.wait_for()
  page.get_by_role('button',name='Import your network').click()
  page.get_by_role('dialog').wait_for()
  page.keyboard.press('Escape')
  landing.wait_for()
  page.get_by_role('button',name='Continue to workspace').click()
  page.get_by_role('heading',name='Your network, activated.').wait_for()

  if os.getenv('SCREENSHOT'): page.screenshot(path=os.environ['SCREENSHOT'],full_page=True)
  canvas=page.locator('#orbit');canvas.focus();canvas.press('ArrowRight');canvas.press('+');canvas.press('Home');page.locator('#graph-mode').select_option('Engineers');page.locator('#graph-mode').select_option('All')
  for width in [320,390,768,1440]:
   page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),f'Horizontal overflow at {width}px'
  page.set_viewport_size({'width':1440,'height':1000});page.emulate_media(reduced_motion='reduce');assert page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
  second=context.new_page();second.goto(url);second.get_by_role('heading',name='Workspace already open.').wait_for();second.close()
  page.get_by_role('button',name='Start session',exact=True).click();page.get_by_role('heading',name='One conversation at a time.').wait_for();page.locator('#draft').fill('Hello, would you be open to a short professional conversation?');page.get_by_role('button',name='Copy draft').click();page.get_by_text('Copied. Not sent.',exact=True).wait_for();page.get_by_role('button',name='Simulate sent (demo)').click();page.get_by_role('button',name='Activity',exact=True).first.click();page.get_by_text('awaiting reply',exact=True).wait_for();page.get_by_role('button',name='Record reply').click();page.get_by_text('replied',exact=True).wait_for();page.reload();page.get_by_role('button',name='Activity',exact=True).first.click();page.get_by_text('replied',exact=True).wait_for()
  page.get_by_role('button',name='Settings',exact=True).click();page.get_by_role('button',name='Delete workspace').click();page.get_by_role('button',name='Import your network').click()
  csv='First Name,Last Name,URL,Email Address,Company,Position,Connected On\nAlex,Example,https://www.linkedin.com/in/example-test-only/,,ExampleCo,Software Engineer,01 Dec 2026\nJordan,Example,https://www.linkedin.com/in/example-test-2/,,ExampleCo,Recruiter,01 Dec 2026\n'
  f=pathlib.Path(tempfile.gettempdir())/'networkos-synthetic.csv';f.write_text(csv)
  archive=os.getenv('TEST_ARCHIVE',str(f));page.locator('#archive').set_input_files(archive);page.locator('#includeMessages').check();page.get_by_role('button',name='Preview import').click();page.get_by_role('heading',name='Review import').wait_for();page.get_by_role('button',name='Confirm local import').click();page.get_by_role('heading',name='Your network, activated.').wait_for();page.get_by_role('button',name='Network',exact=True).click();page.locator('#search').fill('Engineer');page.get_by_text('results',exact=False).first.wait_for();page.get_by_role('button',name='Today',exact=True).click();page.get_by_role('button',name='Start session').click();page.get_by_role('button',name='Export to companion').wait_for()
  page.get_by_role('button',name='AI rewrite').click();page.get_by_role('button',name='Consent and generate').click();page.get_by_text('AI unavailable.',exact=False).wait_for()
  with page.expect_download() as down: page.get_by_role('button',name='Export to companion').click()
  bundle=json.loads(pathlib.Path(down.value.path()).read_text());assert bundle['bundleType']=='networkos.session' and bundle['schemaVersion']==2 and 1<=len(bundle['items'])<=10
  page.get_by_role('heading',name='Session checked out.').wait_for()
  results={'schemaVersion':2,'bundleType':'networkos.results','workspaceId':bundle['workspaceId'],'sessionId':bundle['sessionId'],'issueId':bundle['issueId'],'events':[]}
  f2=pathlib.Path(tempfile.gettempdir())/'networkos-results-synthetic.json';f2.write_text(json.dumps(results));page.get_by_role('button',name='Import companion results').click();page.locator('#json-file').set_input_files(str(f2));page.get_by_role('button',name='Import',exact=True).click();page.get_by_text('Companion returned.',exact=False).wait_for()
  for width in [320,390,768,1440]:
   page.set_viewport_size({'width':width,'height':900})
   for route in ['Today','Network','Opportunities','Session','Activity','Settings']:
    page.get_by_role('navigation').get_by_role('button',name=route,exact=True).click();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),f'{route}: overflow at {width}px'
    assert page.locator('main h1').count()==1,route
  page.get_by_role('navigation').get_by_role('button',name='Settings',exact=True).click();page.get_by_role('button',name='Restore backup').click();page.keyboard.press('Escape');assert not page.locator('#modal').is_visible();assert page.get_by_role('button',name='Restore backup').evaluate('(el)=>el===document.activeElement')
  assert not errors,errors;assert not outgoing,outgoing
  browser.close();print('PASS: Chromium import, demo, clipboard, action tracking, persistence, filtering, queue export, AI fallback, no external requests.')
finally:
 server.terminate();server.wait(timeout=5)
