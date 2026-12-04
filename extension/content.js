(() => {
  if(globalThis.__streetSnapPro){globalThis.__streetSnapPro.refresh();return;}
  const C=globalThis.StreetSnapCore,A=globalThis.StreetSnapAdapter;
  // Remove orphaned toolbar DOM left by an extension reload, before creating our own.
  document.querySelectorAll('#streetsnap-pro-root').forEach(e=>e.remove());
  const host=document.createElement('div');host.id='streetsnap-pro-root';host.style.cssText='all:initial;position:fixed;top:67px;right:18px;z-index:2147483647;pointer-events:none;';
  const shadow=host.attachShadow({mode:'open'});
  shadow.innerHTML=`<style>
    :host{color-scheme:dark} *{box-sizing:border-box} .row{display:flex;align-items:center;gap:6px;justify-content:flex-end;pointer-events:auto;font:600 13px system-ui;color:#f3f7fb} button,.compass{background:#142a3e;color:#f3f7fb;border:1px solid #52717e;border-radius:9px;padding:9px 11px;box-shadow:0 2px 9px #0005} button{cursor:pointer;font:inherit} button:hover{background:#245268} button:disabled{opacity:.5;cursor:wait} button:focus-visible{outline:2px solid #54e4d7} .camera{background:#126c67} .compass{font-variant-numeric:tabular-nums;min-width:95px;text-align:center;pointer-events:none} .panel,.status{pointer-events:auto;margin-top:8px;background:#142a3e;color:#f3f7fb;border:1px solid #52717e;border-radius:10px;padding:12px;font:13px/1.45 system-ui;width:min(290px,calc(100vw - 36px));box-shadow:0 4px 20px #0006} .panel{max-height:calc(100vh - 120px);overflow:auto} .panel label{display:block;margin:9px 0} input,select{accent-color:#35c4b8} .panel p{color:#c0d4dc;margin:8px 0} a{color:#7be7de} .status{width:290px;margin-left:auto} [hidden]{display:none!important} .tools{display:flex;gap:6px}
    </style><div class="row"><span class="compass" title="Heading reported by the Maps URL; can lag the camera.">—° Unknown</span><div class="tools"><button class="camera" title="Capture after a 3.5-second idle period (authorized use only)" aria-label="Capture screenshot">📷 Snap</button><button class="gear" title="Settings" aria-label="Settings">⚙</button></div></div><div class="panel" hidden><strong>StreetSnap Pro · settings</strong><label>Format <select class="format"><option value="png">PNG (lossless)</option><option value="jpeg">JPG (quality 100)</option></select></label><label><input class="include" type="checkbox"> Include compass in image</label><p>Google prohibits ordinary Street View screenshots. Only enable capture if you have an independent legal right or authorization. Attribution stays visible. Snap waits 3.5 seconds for transient markers to settle. Move the pointer into the browser toolbar and keep the view still. Rendered markers may remain.</p><label><input class="authorized" type="checkbox"> I have a permitted basis to capture</label><p><a href="https://about.google/brand-resource-center/products-and-services/geo-guidelines/#street-view" target="_blank" rel="noopener noreferrer">Google imagery guidelines</a></p><button class="copy">Copy current Maps link</button> <button class="close">Close</button><p><button class="preview">Preview clean view</button> <button class="diagnostics">Copy diagnostics</button></p><p><button class="inspect">Inspect marker</button> <button class="copyinspect" hidden>Copy marker report</button></p></div><div class="status" role="status" hidden></div>`;
  document.documentElement.append(host);
  const $=s=>shadow.querySelector(s), camera=$('.camera'), compass=$('.compass'), tools=$('.tools'), panel=$('.panel'), status=$('.status');
  let settings=C.defaults, transaction=null,busy=false,statusTimer=null,inspector=null,lastInspection=null;
  const say=message=>{status.textContent=message;status.hidden=false;clearTimeout(statusTimer);statusTimer=setTimeout(()=>status.hidden=true,7500);};
  function refresh(){const info=C.parse(location.href);const on=C.mapsURL(location.href)&&info.pano;host.style.display=on?'block':'none';if(on)compass.textContent=C.headingLabel(info.heading);}
  function sync(){ $('.format').value=settings.format;$('.include').checked=settings.includeCompass;$('.authorized').checked=settings.authorized; }
  chrome.storage.local.get(C.defaults).then(v=>{settings=C.settings(v);sync();}).catch(e=>say(String(e)));
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'){const v={...settings};for(const k of Object.keys(C.defaults))if(changes[k])v[k]=changes[k].newValue;settings=C.settings(v);sync();}});
  for(const [sel,key,field] of [['.format','format','value'],['.include','includeCompass','checked'],['.authorized','authorized','checked']])$(sel).addEventListener('change',async e=>{try{await chrome.storage.local.set({[key]:e.target[field]});}catch(err){say(String(err));}});
  $('.gear').onclick=()=>panel.hidden=!panel.hidden;$('.close').onclick=()=>panel.hidden=true;
  $('.copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);say('Maps link copied.');}catch{say('Clipboard unavailable; copy the address bar URL.');}};
  $('.diagnostics').onclick=async()=>{const report={version:chrome.runtime.getManifest().version,panoramaURLRecognized:C.parse(location.href).pano,...A.diagnostics()};console.info('StreetSnap Pro diagnostics',report);try{await navigator.clipboard.writeText(JSON.stringify(report,null,2));say('Diagnostics copied (no URL or location).');}catch{say('Clipboard unavailable. Diagnostics printed in page console.');}};
  function stopInspector(){
    if(!inspector)return;
    clearTimeout(inspector.timer);inspector.layer.remove();inspector=null;
  }
  $('.inspect').onclick=()=>{
    if(busy||transaction||inspector)return;
    panel.hidden=true;
    const layer=document.createElement('div');
    layer.style.cssText='position:fixed;inset:0;z-index:2147483647;pointer-events:auto;cursor:crosshair;background:transparent;touch-action:none;';
    layer.setAttribute('aria-label','Select marker to inspect; Escape cancels');
    // Put the temporary interaction shield inside our shadow root.
    shadow.append(layer);
    inspector={layer,timer:setTimeout(()=>{stopInspector();say('Marker inspection timed out.');},20000)};
    say('Click directly on the unwanted marker. Escape cancels.');
    layer.addEventListener('pointerdown',e=>{e.preventDefault();e.stopImmediatePropagation();},true);
    layer.addEventListener('pointerup',e=>{e.preventDefault();e.stopImmediatePropagation();},true);
    layer.addEventListener('contextmenu',e=>{e.preventDefault();e.stopImmediatePropagation();},true);
    layer.addEventListener('wheel',e=>{e.preventDefault();e.stopImmediatePropagation();},{passive:false,capture:true});
    layer.addEventListener('click',e=>{
      e.preventDefault();e.stopImmediatePropagation();
      const x=e.clientX,y=e.clientY;
      // Disable hit testing on shield during read-only inspection, then remove it.
      layer.style.pointerEvents='none';
      try{
        lastInspection={version:chrome.runtime.getManifest().version,...A.inspectPoint(x,y)};
        console.info('StreetSnap marker inspection',lastInspection);
        $('.copyinspect').hidden=false;
        panel.hidden=false;
        navigator.clipboard.writeText(JSON.stringify(lastInspection,null,2)).then(()=>say('Marker report copied. Paste it into chat.')).catch(()=>say('Use Copy marker report or page console.'));
      }catch(err){say('Marker inspection failed: '+String(err.message||err));}
      finally{stopInspector();}
    },true);
  };
  $('.copyinspect').onclick=async()=>{if(!lastInspection)return;try{await navigator.clipboard.writeText(JSON.stringify(lastInspection,null,2));say('Marker report copied.');}catch{say('Clipboard unavailable; report is in page console.');}};
  // A local visual-only preview uses exactly the same safe DOM hide plan,
  // with no screenshot, download or change to renderer state.
  $('.preview').onclick=async()=>{
    if(busy||transaction)return;
    const scene=A.scene();
    if(!scene){say('Scene not recognized. Copy diagnostics.');return;}
    if(A.largeSidePanels(scene).length||!A.fillsTab(scene)){say('Collapse the left Maps panel using its arrow first.');return;}
    const p=A.plan(scene);
    if(!p.credits.length){say('Attribution not recognized. Preview blocked.');return;}
    if(!p.hide.length){say('No removable controls recognized. Copy diagnostics.');return;}
    panel.hidden=true;status.hidden=true;
    const token=crypto.randomUUID();
    transaction={token,dom:A.hideTemporarily(p.hide),url:location.href,scene,credits:p.credits,timer:setTimeout(()=>restore(token),4500)};
    tools.hidden=true;compass.hidden=!settings.includeCompass;
    await paint();
    if(transaction?.token===token&&(!A.visible(scene)||!p.credits.every(A.visible)))restore(token);
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&inspector){e.preventDefault();e.stopImmediatePropagation();stopInspector();say('Marker inspection cancelled.');}else if(e.key==='Escape'&&transaction&&!busy)restore(transaction.token);});
  function restore(token){if(transaction?.token!==token)return false;const tx=transaction;transaction=null;clearTimeout(tx.timer);tx.dom.restore();tools.hidden=false;compass.hidden=false;return true;}
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{if(msg?.type==='restore'&&sender.id===chrome.runtime.id){const tx=transaction;const valid=tx?.token===msg.token&&tx.url===location.href&&msg.url===tx.url&&document.visibilityState==='visible'&&A.visible(tx.scene)&&tx.credits.every(A.visible);const done=restore(msg.token);reply({ok:!!valid&&done});}return false;});
  const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const settle=()=>new Promise(resolve=>setTimeout(resolve,3500));
  camera.onclick=async()=>{
    if(busy||inspector||transaction)return;
    if(!settings.authorized){panel.hidden=false;say('Review the usage restriction and confirm a permitted basis first.');return;}
    busy=true;camera.disabled=true;panel.hidden=true;status.hidden=true;
    let token;
    try{
      const url=location.href;if(!C.parse(url).pano)throw Error('Street View URL not recognized. No image saved.');
      say('Preparing capture… move pointer to browser toolbar; keep view still.');
      await settle();status.hidden=true;
      if(url!==location.href||document.visibilityState!=='visible')throw Error('View changed during preparation. Retry Snap.');
      const scene=A.scene();if(!scene)throw Error('Street View scene not recognized. No image saved. Open Settings > Copy diagnostics.');
      const p=A.plan(scene);if(!p.credits.length)throw Error('Attribution not recognized. No image saved.');
      if(A.largeSidePanels(scene).length||!A.fillsTab(scene))throw Error('Collapse the left Maps panel using its arrow, then retry. Panorama must fill the tab.');
      if(!p.hide.length)throw Error('No removable Maps controls recognized. No image saved. Copy diagnostics.');
      token=crypto.randomUUID(); const dom=A.hideTemporarily(p.hide);
      transaction={token,dom,url,scene,credits:p.credits,timer:setTimeout(()=>restore(token),6000)};
      tools.hidden=true;compass.hidden=!settings.includeCompass;
      await paint();
      if(transaction?.token!==token||url!==location.href||document.visibilityState!=='visible'||!A.fillsTab(scene)||!p.credits.every(A.visible))throw Error('Scene or credits changed; no image saved.');
      const current=A.plan(scene);if(current.hide.length||A.largeSidePanels(scene).length)throw Error('Visible removable controls or sidebar remain. No image saved. Copy diagnostics.');
      const response=await chrome.runtime.sendMessage({type:'capture',token,url});
      if(!response?.ok)throw Error(response?.error||'Capture failed.');
      say(`Download started · ${p.hide.length} DOM controls hidden. ${p.blocked.length?'Some protected controls retained. ':''}Unverified: rendered markers or other UI may remain. Check the saved file.`);
    }catch(e){say(String(e.message||e));}finally{if(token)restore(token);busy=false;camera.disabled=false;}
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopInspector();if(transaction)restore(transaction.token);}});
  globalThis.__streetSnapPro={refresh};refresh();setInterval(refresh,250);
})();
