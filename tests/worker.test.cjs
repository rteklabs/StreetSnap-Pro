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
