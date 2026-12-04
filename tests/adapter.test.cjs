const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function element({left=0,top=0,width=1000,height=800,known=false,hidden=false}={}){
 return {isConnected:true,clientWidth:width,clientHeight:height,known,hidden,getBoundingClientRect:()=>({left,top,width,height,right:left+width,bottom:top+height}),matches:()=>known,contains:()=>false};
}
function harness(canvases,credits=[],bySelector={},hits=[]){
 const document={elementsFromPoint:()=>hits,querySelectorAll:s=>Object.hasOwn(bySelector,s)?bySelector[s]:s==='canvas'?canvases:s.includes('canvas.widget-scene-canvas')?canvases.filter(e=>e.known):s==='span,a,div,small'?[]:s.includes('.widget-legal')?credits:[]};
 const ctx=vm.createContext({document,innerWidth:1000,innerHeight:800,getComputedStyle:e=>({visibility:e.hidden?'hidden':'visible',display:'block',opacity:'1',pointerEvents:e.pointerEvents||'auto'})});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../extension/adapter.js'),'utf8'),ctx);
 return ctx.StreetSnapAdapter;
}
test('renamed full viewport canvas is recognized, minimap ignored',()=>{const full=element(),mini=element({width:150,height:100});const a=harness([mini,full]);assert.equal(a.scene(),full);assert.equal(a.diagnostics().canvasCount,2);assert.equal(a.diagnostics().sceneRecognized,true);});
test('known panorama preferred over generic canvas',()=>{const known=element({known:true}),other=element();assert.equal(harness([known,other]).scene(),known);});
test('multiple unknown full-size canvases are ambiguous',()=>{assert.equal(harness([element(),element()]).scene(),null);});
test('hidden and offscreen canvases do not qualify',()=>{assert.equal(harness([element({hidden:true}),element({left:900}),element({width:100,height:100})]).scene(),null);});
test('known small pane is recognized but not full viewport',()=>{const small=element({known:true,width:500});const a=harness([small]);assert.equal(a.scene(),small);assert.equal(a.coversViewport(small),false);});
test('multiple known full-size canvases are ambiguous',()=>{assert.equal(harness([element({known:true}),element({known:true})]).scene(),null);});
test('fallback does not remove attribution requirement',()=>{const a=harness([element()]);assert.equal(a.diagnostics().creditCount,0);assert.equal(a.plan(a.scene()).credits.length,0);});

test('consumer UI identifiers are selected individually, credits protected',()=>{
 const canvas=element(),credit=element({width:100,height:20}),title=element({width:250,height:100}),mini=element({width:150,height:100}),zoom=element({width:40,height:60}),header=element({width:180,height:50});
 header.contains=e=>e===credit;
 const a=harness([canvas],[credit],{'#titlecard':[title],'#minimap':[mini],'#zoom':[zoom],'#image-header':[header]});
 const p=a.plan(canvas);assert.equal(p.hide.length,3);assert.ok(p.hide.includes(title));assert.ok(p.hide.includes(mini));assert.ok(p.hide.includes(zoom));assert.ok(p.blocked.includes(header));assert.ok(!p.hide.includes(credit));assert.equal(p.matched['#titlecard'],1);
});
test('split layout can pass discovery but cannot pass full-tab capture',()=>{const c=element({left:190,width:810}),a=harness([c]);assert.equal(a.coversViewport(c),true);assert.equal(a.fillsTab(c),false);});
test('large side panel is detected even when canvas spans viewport',()=>{const c=element(),p=element({width:240,height:800});const a=harness([c],[],{'#pane, #searchbox, #omnibox-container, [role="main"], .widget-pane':[p]});assert.equal(a.fillsTab(c),true);assert.equal(a.largeSidePanels(c).length,1);});

test('full application Google Maps accessible label is not treated as logo',()=>{
 const c=element(),wrapper=element(),credit=element({width:120,height:20}),share=element({width:90,height:40});
 wrapper.contains=e=>e===c||e===share||e===credit;
 const a=harness([c],[credit],{'[aria-label="Google Maps"]':[wrapper],'[aria-label="Share"]':[share]});
 const p=a.plan(c);assert.equal(p.credits.length,1);assert.ok(p.hide.includes(share));assert.ok(!p.credits.includes(wrapper));
});
test('compact Google Maps logo remains protected',()=>{
 const c=element(),logo=element({width:110,height:25}),share=element({width:90,height:40});
 const a=harness([c],[],{'[aria-label="Google Maps"]':[logo],'[aria-label="Share"]':[share,logo]});
 const p=a.plan(c);assert.ok(p.credits.includes(logo));assert.ok(p.blocked.includes(logo));assert.ok(p.hide.includes(share));assert.equal(p.protection(logo)[0],'credit 0 itself');
});
test('genuine attribution container still blocks removal of children',()=>{
 const c=element(),credit=element({width:300,height:50}),zoom=element({width:30,height:30});credit.contains=e=>e===zoom;
 const a=harness([c],[credit],{'[aria-label="Zoom in"]':[zoom]});const p=a.plan(c);
 assert.ok(p.blocked.includes(zoom));assert.equal(p.protection(zoom)[0],'inside credit 0');
});

test('observed consumer Maps container selectors hide whole controls while preserving credits',()=>{
 const canvas=element(),credit=element({width:100,height:20});
 const selectors=["div.C5SiJf[role=\"navigation\"]","div.F63Kk","div.GyRqef.RLEGzd","div.B5aTzc.bphBsc","div.TorxFf","div.PlF8V","button.S9kvJb[aria-label=\"Close\"]","div.b3vVFf","div.fBpDtb"];
 const nodes=selectors.map(()=>element({width:100,height:40}));
 const bySelector=Object.fromEntries(selectors.map((s,i)=>[s,[nodes[i]]]));
 const a=harness([canvas],[credit],bySelector);const p=a.plan(canvas);
 assert.equal(p.hide.length,nodes.length);assert.equal(p.blocked.length,0);
 assert.ok(!p.hide.includes(credit));assert.ok(!p.hide.includes(canvas));
 for(const s of selectors)assert.equal(p.matched[s],1);
});
test('observed parent container must remain if it contains an attribution element',()=>{
 const canvas=element(),credit=element({width:100,height:20}),panel=element({width:400,height:120});
 panel.contains=e=>e===credit;
 const a=harness([canvas],[credit],{'div.C5SiJf[role="navigation"]':[panel]});
 assert.ok(a.plan(canvas).blocked.includes(panel));assert.ok(!a.plan(canvas).hide.includes(panel));
});
test('observed right column must remain if it contains the scene',()=>{
 const canvas=element(),credit=element({width:100,height:20}),column=element({width:48,height:720});
 column.contains=e=>e===canvas;
 const a=harness([canvas],[credit],{'div.TorxFf':[column]});
 assert.ok(a.plan(canvas).blocked.includes(column));
});

test('targeted marker inspection reports overlay before canvas',()=>{const c=element(),m=element({left:400,top:300,width:40,height:40});m.tagName='DIV';const a=harness([c],[],{},[m,c]);const p=a.inspectPoint(420,320);assert.equal(p.canvasInHitStack,true);assert.equal(p.overlays.length,1);assert.equal(p.overlays[0].path[0].tag,'div');assert.equal(p.overlays[0].recognizedControl,false);});
test('targeted canvas-only hit is inconclusive, not proof of baked marker',()=>{const c=element();const p=harness([c],[],{},[c]).inspectPoint(500,400);assert.equal(p.overlays.length,0);assert.equal(p.canvasInHitStack,true);assert.match(p.note,/not proof/);});
test('targeted inspector rejects invalid coordinates',()=>{assert.match(harness([element()]).inspectPoint(-1,20).error,/outside/);});

test('geometry scan finds pointer-transparent marker outside hit stack',()=>{const c=element(),m=element({left:400,top:300,width:40,height:40});m.pointerEvents='none';m.tagName='IMG';const p=harness([c],[],{'*':[c,m]},[c]).inspectPoint(420,320);assert.equal(p.overlays.length,0);assert.equal(p.transparentGeometry.count,1);assert.equal(p.transparentGeometry.candidates[0].path[0].tag,'img');});
test('geometry scan excludes distant and oversized nodes',()=>{const c=element(),m=element({left:10,top:10,width:40,height:40}),big=element();m.pointerEvents=big.pointerEvents='none';const p=harness([c],[],{'*':[c,m,big]},[c]).inspectPoint(420,320);assert.equal(p.transparentGeometry.count,0);});
