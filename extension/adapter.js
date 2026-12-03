/* Consumer Maps DOM is undocumented. Keep candidate selectors isolated here. */
(() => {
  const selectors = ['#searchbox','#searchbox-container','.searchbox','.app-viewcard','.scene-footer-container','.widget-compass','.widget-zoom','.widget-minimap','.widget-expand-button','.widget-pane-toggle-button','.scene-exit-button','.scene-exit','.widget-scene-navigation','.widget-scene-navigation-arrow','.widget-scene-navigation-button','.widget-scene-street-name','.widget-scene-road-label','.app-horizontal-widget-holder','.app-vertical-widget-holder','.widget-settings-button','.widget-layer-button','.widget-layer-control','[aria-label="Exit Street View"]','[aria-label="Zoom in"]','[aria-label="Zoom out"]','[aria-label="Rotate view"]','[aria-label="Minimap"]'];
  const attributionSelectors=['.widget-legal','.widget-legal-notice','.widget-legal-container','.widget-watermark','.widget-imagery-attribution','.scene-footer','.scene-footer-copyright','[class*="attribution" i]','[class*="copyright" i]','[class*="watermark" i]','[aria-label*="copyright" i]','[aria-label="Google Maps"]','img[alt="Google"]','img[alt="Google Maps"]'];
  function visible(el){ if(!el?.isConnected)return false; const r=el.getBoundingClientRect(), s=getComputedStyle(el); return r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight&&s.visibility==='visible'&&s.display!=='none'&&Number(s.opacity)!==0; }
  function scene(){ return [...document.querySelectorAll('canvas.widget-scene-canvas, .widget-scene canvas')].filter(visible).sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]||null; }
  function attribution(){
    const nodes=new Set(document.querySelectorAll(attributionSelectors.join(',')));
    // Preserve small visible text nodes containing actual credit, not broad page containers.
    for(const e of document.querySelectorAll('span,a,div,small')) {
      if(e.childElementCount===0 && /(?:©|copyright|imagery\s*(?:by|from)|image\s*credit)/i.test(e.textContent||'') && (e.textContent||'').trim().length<240 && visible(e))nodes.add(e);
    }
    return [...nodes].filter(visible);
  }
  function plan(canvas){
    const credits=attribution();
    const isProtected=e=>e===canvas||e.contains(canvas)||canvas.contains(e)||credits.some(a=>a===e||e.contains(a)||a.contains(e));
    const candidates=[...new Set(document.querySelectorAll(selectors.join(',')))].filter(visible);
    const hide=candidates.filter(e=>!isProtected(e));
    return {credits,hide,blocked:candidates.filter(isProtected)};
  }
  function hideTemporarily(nodes){
    const prior=new Map(); const apply=e=>{if(prior.has(e))return; prior.set(e,{value:e.style.getPropertyValue('visibility'),priority:e.style.getPropertyPriority('visibility')}); e.style.setProperty('visibility','hidden','important');};
    nodes.forEach(apply);
    return {restore(){for(const [e,p] of prior){if(e.style.getPropertyValue('visibility')==='hidden'&&e.style.getPropertyPriority('visibility')==='important'){if(p.value)e.style.setProperty('visibility',p.value,p.priority);else e.style.removeProperty('visibility');}}prior.clear();}};
  }
  globalThis.StreetSnapAdapter={scene,plan,attribution,visible,hideTemporarily};
})();
