"""Real installed MV3 Chromium extension; synthetic data only; no LinkedIn visits or sends."""
import os, pathlib, tempfile, subprocess, json, datetime, uuid
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]; EXT=ROOT/'dist'/'extension'
subprocess.run(['node','scripts/build.mjs'],cwd=ROOT,check=True)
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    kwargs={'headless':True,'args':['--disable-extensions-except='+str(EXT),'--load-extension='+str(EXT)],'viewport':{'width':360,'height':900},'accept_downloads':True}
    if os.getenv('CHROMIUM'):kwargs['executable_path']=os.environ['CHROMIUM']
    else:kwargs['channel']='chromium'
    context=p.chromium.launch_persistent_context(tmp,**kwargs)
    try:
        worker=context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker',timeout=10000)
        extension_id=worker.url.split('/')[2];url=f'chrome-extension://{extension_id}/sidepanel.html';page=context.new_page();page.set_default_timeout(10000);page.on('dialog',lambda d:d.accept());errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url);page.get_by_role('heading',name='Import a session').wait_for()
        now=datetime.datetime.now(datetime.timezone.utc);iso=lambda d:d.isoformat(timespec='milliseconds').replace('+00:00','Z')
        bundle={'schemaVersion':2,'bundleType':'networkos.session','workspaceId':str(uuid.uuid4()),'sessionId':str(uuid.uuid4()),'issueId':str(uuid.uuid4()),'createdAt':iso(now),'expiresAt':iso(now+datetime.timedelta(minutes=55)),'items':[{'actionId':str(uuid.uuid4()),'revision':1,'contactLabel':'Synthetic Person','profileUrl':'https://www.linkedin.com/in/networkos-test-fictional/','draft':'Original synthetic draft','intent':'career_conversation','reason':'Synthetic test only','channel':'linkedin_manual'}]}
        fixture=pathlib.Path(tmp)/'session.json';fixture.write_text(json.dumps(bundle));page.locator('#file').set_input_files(str(fixture));page.get_by_role('button',name='Load queue').click();page.get_by_role('heading',name='Synthetic Person').wait_for();page.locator('#draft').fill('Edited synthetic message');page.wait_for_function("document.querySelector('#draft')?.value === 'Edited synthetic message'");page.wait_for_timeout(500)
        # Lock must prevent second view from executing concurrently.
        second=context.new_page();second.goto(url);second.get_by_text('Companion unavailable.',exact=False).wait_for();second.close()
        page.reload();page.get_by_role('heading',name='Synthetic Person').wait_for();assert page.locator('#draft').input_value()=='Edited synthetic message'
        # Mark a synthetic action as skipped, never send or open real LinkedIn.
        page.get_by_role('button',name='Skip',exact=True).click();page.get_by_role('heading',name='Session closed').wait_for()
        with page.expect_download() as d:page.get_by_role('button',name='Export results').click()
        result=json.loads(pathlib.Path(d.value.path()).read_text());assert result['issueId']==bundle['issueId'];assert len(result['events'])==1;assert result['events'][0]['type']=='skipped';assert result['events'][0]['draft']=='Edited synthetic message'
        page.get_by_role('button',name='Remove local queue').click();page.get_by_role('heading',name='Import a session').wait_for();page.locator('#file').set_input_files(str(fixture));page.get_by_role('button',name='Load queue').click();page.get_by_text('This issue was already loaded.',exact=False).wait_for();assert not errors,errors
        print('PASS: installed MV3 extension import, lock, draft persistence, skip, sealed export, clear and replay rejection.')
    finally:context.close()
