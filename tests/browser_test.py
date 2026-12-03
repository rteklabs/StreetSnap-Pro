"""Runs a real Chromium MV3 worker, native capture and download, using synthetic fixture.
A temporary test build permits ONLY the local fixture via a test adapter plus <all_urls>
for captureVisibleTab. Never distribute the modified manifest. No Google imagery is captured.
"""
import json, tempfile, shutil, threading, time, functools
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        self.path='/fixture.html'; return super().do_GET()
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT/'tests')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/maps/@3.05876,101.68645,3a,75y,306.4h,90t'
with tempfile.TemporaryDirectory() as d, sync_playwright() as p:
    base=Path(d); ext=base/'extension'; shutil.copytree(ROOT/'extension',ext)
    manifest=json.loads((ext/'manifest.json').read_text());manifest['host_permissions']=['<all_urls>'];(ext/'manifest.json').write_text(json.dumps(manifest))
    core=ext/'core.js'; core.write_text(core.read_text().replace('function mapsURL(raw) {','function mapsURL(raw) { if(raw.startsWith("http://127.0.0.1:'+str(server.server_port)+'/maps/"))return true;'))
    context=p.chromium.launch_persistent_context(str(base/'profile'),executable_path=shutil.which('chromium'),headless=False,accept_downloads=True,args=['--no-sandbox',f'--disable-extensions-except={ext}',f'--load-extension={ext}','--disable-dev-shm-usage','--window-size=1000,800'],viewport=None,downloads_path=str(base/'downloads'))
    try:
        print('Browser launched',flush=True); worker=context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker',timeout=5000); print('Worker ready',flush=True)
        page=context.pages[0];page.goto(url,timeout=5000);print('Fixture loaded',flush=True);page.bring_to_front();page.wait_for_timeout(500)
        worker.evaluate('''async () => { const [t]=await chrome.tabs.query({active:true,currentWindow:true}); await chrome.scripting.executeScript({target:{tabId:t.id},files:['core.js','adapter.js','content.js']}); }''')
        assert page.locator('.compass').inner_text()=='306° NW'
        camera=page.get_by_role('button',name='Capture screenshot');camera.click();assert page.locator('.panel').is_visible();assert 'confirm' in page.locator('.status').inner_text();print('PASS: authorization gate')
        page.locator('.authorized').check();page.locator('.close').click();page.wait_for_timeout(300)
        def snap(format,include=False):
            page.get_by_role('button',name='Settings').click();page.locator('.format').select_option(format);page.locator('.include').set_checked(include);page.locator('.close').click();page.wait_for_timeout(300)
            # Extension downloads are exposed through chrome.downloads, not necessarily Playwright events.
            camera.click();page.wait_for_function("document.querySelector('#streetsnap-pro-root').shadowRoot.querySelector('.status').textContent.includes('Download started')",timeout=10000)
            assert page.locator('.app-viewcard').is_visible() and page.locator('.widget-minimap').is_visible() and camera.is_visible()
            assert page.locator('.app-viewcard').evaluate("e=>e.style.visibility")=='visible'
            files=worker.evaluate('''async()=>await chrome.downloads.search({orderBy:['-startTime'],limit:1})'''); assert files, 'download missing'
            for _ in range(40):
                files=worker.evaluate('''async()=>await chrome.downloads.search({orderBy:['-startTime'],limit:1})''');
                if files[0]['state']=='complete':break
                time.sleep(.1)
            f=Path(files[0]['filename']);assert f.exists(),str(files)
            im=Image.open(f).convert('RGB');w,h=im.size
            assert im.getpixel((20,20))[0]<150, 'DOM panel remained in image'
            assert im.getpixel((w//2,h//2))[0]>180, 'canvas-baked marker disappeared'
            assert im.getpixel((w-20,h-20))[0]<100, 'credit background missing'
            assert f.suffix==('.jpg' if format=='jpeg' else '.png')
            print(f'PASS: {format}, compass={include}, {w}x{h}, DOM restored, canvas marker retained: {f.name}')
            return im
        compass_box=page.locator('.compass').bounding_box();assert compass_box and compass_box['y']>=60
        a=snap('png');b=snap('jpeg',True)
        # Upper right compass is a dark patch in second capture, not in first.
        w,h=a.size; x=int(compass_box['x']+5);y=int(compass_box['y']+compass_box['height']/2);assert a.getpixel((x,y))!=b.getpixel((x,y))
        page.evaluate("document.querySelector('.scene-footer-container').remove()");camera.click();page.wait_for_function("document.querySelector('#streetsnap-pro-root').shadowRoot.querySelector('.status').textContent.includes('Attribution not recognized')");assert page.locator('.app-viewcard').is_visible();print('PASS: missing attribution blocks capture')
        assert worker.evaluate('''async()=> (await chrome.downloads.search({})).length''')==2
        print('PASS: settings persisted; two downloads only')
    finally:context.close();server.shutdown()
