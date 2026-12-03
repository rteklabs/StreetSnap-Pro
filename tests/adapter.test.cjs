const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function element({left=0,top=0,width=1000,height=800,known=false,hidden=false}={}){
 return {isConnected:true,clientWidth:width,clientHeight:height,known,hidden,getBoundingClientRect:()=>({left,top,width,height,right:left+width,bottom:top+height}),matches:()=>known,contains:e=>e===this};
}
function harness(canvases,credits=[]){
 const document={querySelectorAll:s=>s==='canvas'?canvases:s.includes('canvas.widget-scene-canvas')?canvases.filter(e=>e.known):s==='span,a,div,small'?[]:s.includes('.widget-legal')?credits:[]};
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
