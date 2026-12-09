"""Offline visual/layout checks using actual templates, CSS and mesh JS. Not full app integration."""
import os,pathlib,tempfile,subprocess
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
out=pathlib.Path(os.environ.get('DESIGN_SCREENSHOTS',tempfile.mkdtemp(prefix='networkos-review-')));out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
 subprocess.run(['node','tests/design_snapshots.mjs',tmp],cwd=root,check=True)
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),headless=True,args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  for route in ['landing','today','network','opportunities','session','activity','settings']:
   page.set_viewport_size({'width':1440,'height':900});page.set_content((pathlib.Path(tmp)/(route+'.html')).read_text());page.wait_for_timeout(120)
   assert page.locator('main h1').count()==1,route
   assert page.locator('.environment').evaluate('(el)=>getComputedStyle(el).position')=='fixed'
   assert page.locator('#environment').evaluate('(el)=>el.width>0 && el.height>0'),route
   page.screenshot(path=str(out/(route+'-desktop.png')))
   if route=='landing':
    scene=page.locator('#environment')
    read_frame=lambda: scene.evaluate('(el)=>el.toDataURL()')
    before=read_frame()
    page.wait_for_timeout(250)
    assert before!=read_frame(),'the ribbon did not rotate at rest'
    page.mouse.move(900,200)
    page.mouse.move(1300,500,steps=8)
    before=read_frame()
    page.wait_for_timeout(350)
    assert before!=read_frame(),'the ribbon stopped when the pointer stopped'
    assert page.locator('#motion-toggle').count()==0
   for width in [320,390,768,1024,1440]:
    page.set_viewport_size({'width':width,'height':844});page.wait_for_timeout(100)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),f'{route} horizontal overflow at {width}'
    if width==390:page.screenshot(path=str(out/(route+'-mobile.png')))
   page.emulate_media(reduced_motion='reduce')
   page.wait_for_timeout(100)
   scene=page.locator('#environment')
   frozen=scene.evaluate('(el)=>el.toDataURL()')
   page.mouse.move(250,450,steps=5)
   page.wait_for_timeout(200)
   assert frozen==scene.evaluate('(el)=>el.toDataURL()'),'reduced motion did not stop the ribbon'
   page.emulate_media(reduced_motion='no-preference')
  assert not errors,errors;browser.close()
print('PASS: 7 offline view templates × 5 widths; full viewport scene, continuous ribbon rotation and reduced motion. Screenshots:',out)
