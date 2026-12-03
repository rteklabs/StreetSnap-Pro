const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const url='https://www.google.com/maps/@3.1,101.6,3a,75y,306h,90t';
function harness({authorized=true,active=true,ack=true,fail=false,changed=false}={}){
 const calls=[];let listener,queries=0; const chrome={runtime:{id:'test-id',onMessage:{addListener(fn){listener=fn;}}},action:{onClicked:{addListener(){} }},storage:{local:{get:async()=>({authorized,format:'png'})}},tabs:{query:async()=>[{id:active&&!(changed&&++queries>1)?1:2}],captureVisibleTab:async()=>{calls.push('capture');if(fail)throw Error('capture error');return 'data:image/png;base64,AAAA';},sendMessage:async()=>{calls.push('restore');return {ok:ack};}},windows:{get:async()=>({focused:true})},downloads:{download:async opts=>{calls.push('download');assert.match(opts.filename,/\.png$/);return 123;}}};
 const context=vm.createContext({chrome,URL,Date,console});context.importScripts=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../extension',file),'utf8'),context);context.importScripts('worker.js');
 const request=(override={})=>new Promise(resolve=>listener({type:'capture',token:'abc',url},{id:'test-id',frameId:0,url,tab:{id:1,windowId:1},...override},resolve));return {calls,request};
}
test('worker captures, restores before download, returns id',async()=>{const h=harness();assert.equal((await h.request()).id,123);assert.deepEqual(h.calls,['capture','restore','download']);});
test('authorization missing means no capture, restore still runs',async()=>{const h=harness({authorized:false});assert.equal((await h.request()).ok,false);assert.deepEqual(h.calls,['restore']);});
test('inactive tab aborts',async()=>{const h=harness({active:false});assert.equal((await h.request()).ok,false);assert.deepEqual(h.calls,['restore']);});
test('changed tab discards captured bytes',async()=>{const h=harness({changed:true});assert.equal((await h.request()).ok,false);assert.deepEqual(h.calls,['capture','restore']);});
test('expired transaction prevents download',async()=>{const h=harness({ack:false});assert.equal((await h.request()).ok,false);assert.deepEqual(h.calls,['capture','restore']);});
test('capture API error restores without download',async()=>{const h=harness({fail:true});assert.equal((await h.request()).ok,false);assert.deepEqual(h.calls,['capture','restore']);});
test('untrusted sender rejected',async()=>{const h=harness();assert.equal((await h.request({id:'other'})).ok,false);assert.deepEqual(h.calls,[]);});

function activationHarness({failFile,probeRoot=true}={}){
 let click;const calls=[],badges=[],titles=[];const logs=[];
 const chrome={action:{onClicked:{addListener(fn){click=fn;}},setBadgeText:async x=>badges.push(x.text),setTitle:async x=>titles.push(x.title)},runtime:{onMessage:{addListener(){}}},scripting:{executeScript:async opts=>{if(opts.files){calls.push(opts.files[0]);if(opts.files[0]===failFile)throw Error('denied');return [];}calls.push('probe');return [{result:calls.includes('content.js')?{url,root:probeRoot}:url}];}}};
 const context=vm.createContext({chrome,URL,Date,console:{error:(...args)=>logs.push(args)}});
 context.importScripts=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../extension',file),'utf8'),context);
 context.importScripts('worker.js');return {click,calls,badges,titles,logs};
}
test('activation handles omitted tab URL and injects scripts in order',async()=>{const h=activationHarness();await h.click({id:1});assert.deepEqual(h.calls,['probe','core.js','adapter.js','content.js','probe']);assert.deepEqual(h.badges,['']);assert.match(h.titles[0],/toolbar injected/);});
test('activation reports the exact failing injection stage',async()=>{const h=activationHarness({failFile:'adapter.js'});await h.click({id:1,url});assert.deepEqual(h.calls,['core.js','adapter.js']);assert.deepEqual(h.badges,['!']);assert.match(h.titles[0],/injecting adapter.js: denied/);assert.equal(h.logs.length,1);});
test('activation rejects missing toolbar root',async()=>{const h=activationHarness({probeRoot:false});await h.click({id:1,url});assert.deepEqual(h.badges,['!']);assert.match(h.titles[0],/Toolbar root was not created/);});
test('activation does not inject into known non Maps URL',async()=>{const h=activationHarness();await h.click({id:1,url:'https://example.com/'});assert.deepEqual(h.calls,[]);assert.deepEqual(h.badges,['!']);});
