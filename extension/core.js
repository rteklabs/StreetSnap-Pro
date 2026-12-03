/* Shared pure functions; imported in the worker and injected in the isolated world. */
(() => {
  const defaults = Object.freeze({format:'png', includeCompass:false, authorized:false});
  const normalize = n => Number.isFinite(n) ? ((n % 360) + 360) % 360 : null;
  function headingLabel(n) {
    n = normalize(n); if (n === null) return '—° Unknown';
    return `${Math.round(n)%360}° ${['N','NE','E','SE','S','SW','W','NW'][Math.round(n/45)%8]}`;
  }
  function mapsURL(raw) {
    try { const u = new URL(raw); return u.protocol === 'https:' && /^(?:www\.|maps\.)?google\.(?:com|[a-z]{2}|(?:com|co)\.[a-z]{2})$/i.test(u.hostname) && (u.pathname === '/maps' || u.pathname.startsWith('/maps/')); } catch { return false; }
  }
  function parse(raw) {
    const u = new URL(raw); const segment = u.pathname.match(/\/@([^/]+)/)?.[1] || '';
    const parts = segment.split(','); // Consumer Maps has variable numeric a tokens (3a, 45a, 46a observed). For variants require panorama POV fields.
    const panoPath = parts.includes('3a') || (/^\d+a$/.test(parts[2] || '') && parts.some(v => /^\d+(?:\.\d+)?y$/.test(v)) && parts.some(v => /^-?\d+(?:\.\d+)?[ht]$/.test(v)));
    const panoQuery = u.searchParams.get('map_action') === 'pano';
    let heading = null, coords = null;
    if (panoPath) { const h = parts.find(v => /^-?\d+(?:\.\d+)?h$/.test(v)); if (h) heading = normalize(Number(h.slice(0,-1))); coords = parts.slice(0,2); }
    else if (panoQuery) { const h=u.searchParams.get('heading'); if (h !== null && /^-?\d+(?:\.\d+)?$/.test(h)) heading=normalize(Number(h)); coords=u.searchParams.get('viewpoint')?.split(','); }
    if (coords?.length === 2 && coords.every(v=>/^-?\d+(?:\.\d+)?$/.test(v)) && Math.abs(Number(coords[0]))<=90 && Math.abs(Number(coords[1]))<=180) coords=coords.map(Number); else coords=null;
    return {pano:panoPath||panoQuery,heading,coords};
  }
  function settings(v={}) { return {format:v.format==='jpeg'?'jpeg':'png',includeCompass:v.includeCompass===true,authorized:v.authorized===true}; }
  function filename(raw,format,now=new Date()) {
    const {coords,heading}=parse(raw); const loc=coords ? coords.map(v=>v.toFixed(6)).join('_') : 'unknown-location';
    const date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    const time=[now.getHours(),now.getMinutes(),now.getSeconds()].map(v=>String(v).padStart(2,'0')).join('-');
    return `StreetSnap Pro/StreetSnap_${loc}_${date}_${time}${heading===null?'':`_${Math.round(heading)%360}deg`}.${format==='jpeg'?'jpg':'png'}`;
  }
  const api={defaults,normalize,headingLabel,mapsURL,parse,settings,filename};
  globalThis.StreetSnapCore=api; if(typeof module!=='undefined')module.exports=api;
})();
