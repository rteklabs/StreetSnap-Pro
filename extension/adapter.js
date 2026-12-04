/* Consumer Maps DOM is undocumented. Keep candidate selectors isolated here. */
(() => {
  // Consumer DOM containers observed in the owner's v0.1.5 structural report.
  const selectors = ["div.C5SiJf[role=\"navigation\"]","div.F63Kk","div.GyRqef.RLEGzd","div.B5aTzc.bphBsc","div.TorxFf","div.PlF8V","button.S9kvJb[aria-label=\"Close\"]","div.b3vVFf","div.fBpDtb",'[role="search"]','form:has(input[aria-label="Search Google Maps"])','[aria-label="Close Street View"]','[aria-label="Exit Street View"]','[aria-label="Back"]','[aria-label="See more dates"]','[aria-label="Show imagery"]','[aria-label="Show map"]','[aria-label="Hide map"]','[aria-label="Expand map"]','[aria-label="Collapse map"]','[aria-label="Show satellite imagery"]','#titlecard','#image-header','#omnibox-container','#minimap','#zoom','#compass','#runway','#runway-expand-button','#play','.widget-image-header-close','.app-viewcard-strip','.widget-pane-toggle-button-container','.top-center-stack','[aria-label="Share"]','[aria-label="Close Street View"]','[aria-label="Previous image"]','[aria-label="Next image"]','#searchbox','#searchbox-container','.searchbox','.app-viewcard','.scene-footer-container','.widget-compass','.widget-zoom','.widget-minimap','.widget-expand-button','.widget-pane-toggle-button','.scene-exit-button','.scene-exit','.widget-scene-navigation','.widget-scene-navigation-arrow','.widget-scene-navigation-button','.widget-scene-street-name','.widget-scene-road-label','.app-horizontal-widget-holder','.app-vertical-widget-holder','.widget-settings-button','.widget-layer-button','.widget-layer-control','[aria-label="Exit Street View"]','[aria-label="Zoom in"]','[aria-label="Zoom out"]','[aria-label="Rotate view"]','[aria-label="Minimap"]'];
  const attributionSelectors=['#watermark','#imagery-attribution','[id*="copyright" i]','[id*="attribution" i]','.widget-legal','.widget-legal-notice','.widget-legal-container','.widget-watermark','.widget-imagery-attribution','.scene-footer','.scene-footer-copyright','[class*="attribution" i]','[class*="copyright" i]','[class*="watermark" i]','[aria-label*="copyright" i]','img[alt="Google"]','img[alt="Google Maps"]'];
  function visible(el){ if(!el?.isConnected)return false; const r=el.getBoundingClientRect(), s=getComputedStyle(el); return r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight&&s.visibility==='visible'&&s.display!=='none'&&Number(s.opacity)!==0; }
  // Prefer known selectors; fall back only to an unambiguous viewport-sized
  // canvas on a recognized panorama page. No canvas reads or renderer hooks.
  const sceneSelectors='canvas.widget-scene-canvas, canvas.scene-canvas, .widget-scene canvas, .scene-container canvas';
  function coversViewport(el){
    if(!visible(el))return false;
    const r=el.getBoundingClientRect();
    const w=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
    const h=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
    return w>=innerWidth*.8&&h>=innerHeight*.8;
  }
  // Capture requires an essentially full-tab panorama; the looser 80%
  // threshold is for discovery only, not permission to save a split layout.
  function fillsTab(el){
    if(!coversViewport(el))return false;
    const r=el.getBoundingClientRect(), tolerance=8;
    return r.left<=tolerance&&r.top<=tolerance&&r.right>=innerWidth-tolerance&&r.bottom>=innerHeight-tolerance;
  }
  const panelSelectors='#pane, #searchbox, #omnibox-container, [role="main"], .widget-pane';
  function largeSidePanels(canvas){
    return [...document.querySelectorAll(panelSelectors)].filter(e=>{
      if(!visible(e)||e===canvas||e.contains(canvas)||canvas.contains(e))return false;
      const r=e.getBoundingClientRect();
      return r.left<innerWidth*.08&&r.width>=innerWidth*.13&&r.height>=innerHeight*.45&&r.right<innerWidth*.65;
    });
  }
  function scene(){
    const known=[...document.querySelectorAll(sceneSelectors)].filter(visible);
    const fullKnown=known.filter(coversViewport);
    if(fullKnown.length===1)return fullKnown[0];
    if(fullKnown.length>1)return null;
    const all=[...document.querySelectorAll('canvas')].filter(coversViewport);
    if(all.length===1)return all[0];
    if(all.length>1)return null;
    return known.length===1?known[0]:null;
  }
  // Structural diagnostics only: no page text, URLs, data attributes, field
  // values, screenshots, location, HTML or browsing history.
  const safeNames=new Set(['Google Maps','Search Google Maps','Share','Zoom in','Zoom out','Back','Close','Exit Street View','Close Street View','See more dates','Minimap','Rotate view','Previous image','Next image','Show map','Hide map','Expand map','Collapse map']);
  function describe(e){
    const r=e.getBoundingClientRect(),s=getComputedStyle(e);
    const tokens=v=>String(v||'').split(/\s+/).filter(x=>/^[A-Za-z_][A-Za-z0-9_-]{0,79}$/.test(x)).slice(0,8);
    const label=e.getAttribute?.('aria-label');
    return {tag:e.tagName?.toLowerCase()||'',id:tokens(e.id)[0]||'',classes:tokens(e.getAttribute?.('class')),role:tokens(e.getAttribute?.('role'))[0]||'',
      label:safeNames.has(label)?label:label?'(other label)':'',rect:[r.left,r.top,r.width,r.height].map(Math.round),
      position:s.position||'',zIndex:s.zIndex||''};
  }
  function ancestry(e,limit=5){
    const result=[];for(let p=e;p&&result.length<limit;p=p.parentElement)result.push(describe(p));return result;
  }
  function overlayInventory(canvas){
    // Sample points around the viewport where native UI normally appears.
    // elementsFromPoint is read-only, and stops at the scene; no arbitrary hiding.
    if(!document.elementsFromPoint)return [];
    const samples=[],seen=new Set();
    const xs=[.025,.08,.18,.25,.5,.75,.86,.94,.975];
    const ys=[.025,.07,.13,.2,.35,.5,.7,.82,.91,.965];
    for(const y of ys)for(const x of xs){
      for(const e of document.elementsFromPoint(innerWidth*x,innerHeight*y)){
        if(e===canvas||e.contains(canvas))break;
        if(e.id==='streetsnap-pro-root'||e.closest?.('#streetsnap-pro-root')||!visible(e))continue;
        if(seen.has(e))continue;seen.add(e);
        if(samples.length<65)samples.push({hit:[Math.round(innerWidth*x),Math.round(innerHeight*y)],path:ancestry(e,4)});
      }
    }
    return samples;
  }
  // Read-only geometry scan supplements hit testing for pointer-transparent overlays.
  function transparentCandidates(x,y,canvas,p){
    const found=[];
    for(const e of document.querySelectorAll('*')){
      if(e===canvas||e.contains(canvas)||canvas.contains(e)||e.id==='streetsnap-pro-root'||e.closest?.('#streetsnap-pro-root'))continue;
      const r=e.getBoundingClientRect();
      if(r.width<=0||r.height<=0||r.width>320||r.height>240||x<r.left||x>r.right||y<r.top||y>r.bottom)continue;
      if(!visible(e)||getComputedStyle(e).pointerEvents!=='none')continue;
      found.push({path:ancestry(e,6),protection:p.protection(e),pointerEvents:'none'});
    }
    return {count:found.length,candidates:found.slice(0,30)};
  }
  function inspectPoint(x,y){
    const canvas=scene();
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=innerWidth||y>=innerHeight)return {error:'Point outside viewport'};
    const p=canvas?plan(canvas):null;
    const stack=(document.elementsFromPoint?.(x,y)||[]).filter(e=>e.id!=='streetsnap-pro-root'&&!e.closest?.('#streetsnap-pro-root'));
    const overlays=[];
    for(const e of stack){
      if(e===canvas)break;
      if(!visible(e)||(canvas&&e.contains(canvas)))continue;
      overlays.push({path:ancestry(e,6),protection:p?p.protection(e):[],recognizedControl:!!p?.hide.some(n=>n===e||n.contains(e))});
    }
    return {point:[Math.round(x),Math.round(y)],viewport:[innerWidth,innerHeight],sceneRecognized:!!canvas,canvasInHitStack:stack.includes(canvas),overlays:overlays.slice(0,20),transparentGeometry:canvas?transparentCandidates(x,y,canvas,p):null,note:'Hit testing may miss pointer-events:none or renderer-drawn graphics; absence of overlay is not proof of WebGL rendering.'};
  }
  function diagnostics(){
    const canvases=[...document.querySelectorAll('canvas')];
    const s=scene(),p=s?plan(s):null;
    return {viewport:{width:innerWidth,height:innerHeight},canvasCount:canvases.length,
      canvases:canvases.slice(0,20).map(e=>{const r=e.getBoundingClientRect();return {width:Math.round(r.width),height:Math.round(r.height),visible:visible(e),coversViewport:coversViewport(e),known:e.matches(sceneSelectors)};}),
      sceneRecognized:!!s,creditCount:attribution().length,
      fillsTab:!!s&&fillsTab(s),sidePanelCount:s?largeSidePanels(s).length:null,controls:p?{hide:p.hide.length,protected:p.blocked.length,matched:p.matched,blockedDetails:p.blocked.map(e=>({element:describe(e),reasons:p.protection(e)})),hideDetails:p.hide.map(describe)}:null,
      credits:p?p.credits.map(e=>({element:describe(e),containsScene:e===s||e.contains(s)})):[],
      broadGoogleMapsLabels:[...document.querySelectorAll('[aria-label="Google Maps"]')].filter(visible).map(e=>({element:describe(e),keptAsBrand:compactBrand(e,s)})),
      overlayInventory:s?overlayInventory(s):[]};
  }
  // The accessible name "Google Maps" can describe the entire application.
  // Only treat it as a logo candidate when it is a compact, independent node.
  function compactBrand(el,canvas){
    const r=el.getBoundingClientRect();
    return visible(el)&&r.width<=Math.min(innerWidth*.25,300)&&r.height<=80
      && (!canvas||el!==canvas&&!el.contains(canvas)&&!canvas.contains(el))
      && !el.querySelector?.('button,input,[role="button"],[role="search"],canvas');
  }
  function attribution(canvas=scene()){

    const nodes=new Set(document.querySelectorAll(attributionSelectors.join(',')));
    for(const e of document.querySelectorAll('[aria-label="Google Maps"]'))if(compactBrand(e,canvas))nodes.add(e);
    // Preserve small visible text nodes containing actual credit, not broad page containers.
    for(const e of document.querySelectorAll('span,a,div,small')) {
      if(e.childElementCount===0 && /(?:©|copyright|imagery\s*(?:by|from)|image\s*(?:credit|capture)|^\s*Google Maps\s*$)/i.test(e.textContent||'') && (e.textContent||'').trim().length<240 && visible(e))nodes.add(e);
    }
    return [...nodes].filter(visible);
  }
  function plan(canvas){
    const credits=attribution(canvas);
    function protection(e){
      const reasons=[];
      if(e===canvas||e.contains(canvas)||canvas.contains(e))reasons.push('scene');
      for(let i=0;i<credits.length;i++){
        const a=credits[i];
        if(a===e)reasons.push('credit '+i+' itself');
        else if(e.contains(a))reasons.push('contains credit '+i);
        else if(a.contains(e))reasons.push('inside credit '+i);
      }
      return reasons;
    }
    const isProtected=e=>protection(e).length>0;
    const matched={};
    const candidates=new Set();
    for(const selector of selectors){
      const nodes=[...document.querySelectorAll(selector)].filter(visible);
      if(nodes.length)matched[selector]=nodes.length;
      for(const node of nodes)candidates.add(node);
    }
    // The primary scene and credit ancestors/descendants must never be hidden.
    // A protected wrapper may contain safe individual controls, selected separately.
    const list=[...candidates];
    const hide=list.filter(e=>!isProtected(e));
    return {credits,hide,blocked:list.filter(isProtected),matched,protection};
  }
  function hideTemporarily(nodes){
    const prior=new Map(); const apply=e=>{if(prior.has(e))return; prior.set(e,{value:e.style.getPropertyValue('visibility'),priority:e.style.getPropertyPriority('visibility')}); e.style.setProperty('visibility','hidden','important');};
    nodes.forEach(apply);
    return {restore(){for(const [e,p] of prior){if(e.style.getPropertyValue('visibility')==='hidden'&&e.style.getPropertyPriority('visibility')==='important'){if(p.value)e.style.setProperty('visibility',p.value,p.priority);else e.style.removeProperty('visibility');}}prior.clear();}};
  }
  globalThis.StreetSnapAdapter={scene,plan,attribution,visible,hideTemporarily,diagnostics,coversViewport,fillsTab,largeSidePanels,inspectPoint};
})();
