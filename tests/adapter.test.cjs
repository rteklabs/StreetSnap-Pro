const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function element({left=0,top=0,width=1000,height=800,known=false,hidden=false}={}){
 return {isConnected:true,clientWidth:width,clientHeight:height,known,hidden,getBoundingClientRect:()=>({left,top,width,height,right:left+width,bottom:top+height}),matches:()=>known,contains:()=>false};
}
function harness(canvases,credits=[],bySelector={}){
 const document={querySelectorAll:s=>Object.hasOwn(bySelector,s)?bySelector[s]:s==='canvas'?canvases:s.includes('canvas.widget-scene-canvas')?canvases.filter(e=>e.known):s==='span,a,div,small'?[]:s.includes('.widget-legal')?credits:[]};
 const ctx=vm.createContext({document,innerWidth:1000,innerHeight:800,getComputedStyle:e=>({visibility:e.hidden?'hidden':'visible',display:'block',opacity:'1'})});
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
