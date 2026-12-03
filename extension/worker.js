importScripts('core.js');
const C=globalThis.StreetSnapCore;
const pending=new Set();
async function activate(tab){
  if(!Number.isInteger(tab?.id))return;
  let stage='checking page';
  try{
    // Some Chromium variants may omit tab.url in the action event. Use a
    // user-initiated, activeTab-scoped probe only when that field is missing.
    let url=tab.url;
    if(!url){
      stage='reading current page URL';
      const result=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>location.href});
      url=result?.[0]?.result;
    }
    if(!C.mapsURL(url))throw Error('Open Google Maps first.');
    for(const file of ['core.js','adapter.js','content.js']){
      stage='injecting '+file;
      await chrome.scripting.executeScript({target:{tabId:tab.id},files:[file]});
    }
    stage='verifying toolbar';
    const result=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>({url:location.href,root:!!document.getElementById('streetsnap-pro-root')})});
    const probe=result?.[0]?.result;
    if(!probe?.root)throw Error('Toolbar root was not created.');
    const pano=C.parse(probe.url).pano;
    await chrome.action.setBadgeText({tabId:tab.id,text:pano?'':'MAP'});
    await chrome.action.setTitle({tabId:tab.id,title:pano?'StreetSnap Pro — toolbar injected':'StreetSnap Pro — enter Street View; toolbar will appear'});
  }catch(e){
    const message='StreetSnap Pro: '+stage+': '+String(e.message||e);
    console.error(message);
    try{await chrome.action.setBadgeText({tabId:tab.id,text:'!'});await chrome.action.setTitle({tabId:tab.id,title:message});}catch(err){console.error('StreetSnap Pro: badge/title update failed',err);}
  }
}
chrome.action.onClicked.addListener(activate);
async function active(tab){ const [a]=await chrome.tabs.query({active:true,windowId:tab.windowId}); const win=await chrome.windows.get(tab.windowId); return a?.id===tab.id && win.focused; }
async function capture(msg,sender){
  const t=sender.tab;
  if(sender.id!==chrome.runtime.id || sender.frameId!==0 || !t?.id || !C.mapsURL(sender.url) || !C.mapsURL(msg.url) || new URL(sender.url).origin!==new URL(msg.url).origin || !C.parse(msg.url).pano || typeof msg.token!=='string')throw Error('Invalid capture request.');
  if(pending.has(t.windowId))throw Error('Capture already running in this window.');
  pending.add(t.windowId);
  let restored=false;
  try{
    const s=C.settings(await chrome.storage.local.get(C.defaults));
    if(!s.authorized)throw Error('Confirm permitted use in settings first.');
    if(!await active(t))throw Error('Keep the Street View tab active.');
    const data=await chrome.tabs.captureVisibleTab(t.windowId,{format:s.format,...(s.format==='jpeg'?{quality:100}:{})});
    if(!await active(t))throw Error('Active tab changed; capture discarded.');
    // Restore before starting the download. An expired or changed page must reject the frame.
    const ack=await chrome.tabs.sendMessage(t.id,{type:'restore',token:msg.token,url:msg.url},{frameId:0});
    restored=true;
    if(!ack?.ok)throw Error('Scene changed or capture timed out; discarded.');
    if(!data?.startsWith(`data:image/${s.format};`))throw Error('Browser returned an unexpected image.');
    const id=await chrome.downloads.download({url:data,filename:C.filename(msg.url,s.format),saveAs:false,conflictAction:'uniquify'});
    return {ok:true,id};
  }finally{
    pending.delete(t.windowId);
    if(!restored)try{await chrome.tabs.sendMessage(t.id,{type:'restore',token:msg.token,url:msg.url},{frameId:0});}catch{}
  }
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(msg?.type!=='capture')return false;
  capture(msg,sender).then(reply,e=>reply({ok:false,error:String(e.message||e)}));return true;
});
