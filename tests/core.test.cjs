const test=require('node:test'), assert=require('node:assert/strict');
const C=require('../extension/core.js');
const url='https://www.google.com/maps/@3.05876,101.68645,3a,75y,306.4h,90t/data=!3m1';
test('consumer heading and location',()=>{assert.deepEqual(C.parse(url),{pano:true,heading:306.4,coords:[3.05876,101.68645]});assert.equal(C.headingLabel(306.4),'306° NW');});
test('official panorama URL',()=>assert.deepEqual(C.parse('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=3.1%2C101.6&heading=-45'),{pano:true,heading:315,coords:[3.1,101.6]}));
test('heading missing or invalid is unknown',()=>{assert.equal(C.parse('https://www.google.com/maps/@3,101,3a,75y,90t').heading,null);assert.equal(C.headingLabel(null),'—° Unknown');assert.equal(C.parse('https://www.google.com/maps/@?map_action=pano&heading=').heading,null);});
test('wraparound and cardinals',()=>{assert.equal(C.headingLabel(359.9),'0° N');assert.equal(C.headingLabel(-90),'270° W');assert.equal(C.headingLabel(90),'90° E');assert.equal(C.headingLabel(180),'180° S');assert.equal(C.headingLabel(22.5),'23° NE');});
test('regular map does not count as panorama',()=>assert.equal(C.parse('https://www.google.com/maps/@3,101,15z').pano,false));
test('host and path restrictions',()=>{for(const u of [url,'https://www.google.com.my/maps/@3,101,3a,75y,0h','https://maps.google.co.uk/maps/'])assert.equal(C.mapsURL(u),true);for(const u of ['https://google.com.evil.test/maps/','http://www.google.com/maps/','https://www.google.com/search','https://evil.test/maps/'])assert.equal(C.mapsURL(u),false);});
test('filenames use camera coordinates, local timestamp, proper extension',()=>{assert.equal(C.filename(url,'jpeg',new Date(2026,11,3,18,1,2)),'StreetSnap Pro/StreetSnap_3.058760_101.686450_2026-12-03_18-01-02_306deg.jpg');assert.match(C.filename(url,'png'),/\.png$/);});
test('settings validate and default authorization off',()=>{assert.deepEqual(C.settings({format:'bmp',includeCompass:1,authorized:'yes'}),C.defaults);assert.equal(C.settings({format:'jpeg',authorized:true}).authorized,true);});

test('45a consumer Street View variant observed in Opera',()=>{const u='https://www.google.com/maps/@3.1,101.6,45a,75y,210.94h,90t/data=!3m7!1e1';assert.equal(C.mapsURL(u),true);const p=C.parse(u);assert.equal(p.pano,true);assert.ok(Math.abs(p.heading-210.94)<1e-9);assert.deepEqual(p.coords,[3.1,101.6]);assert.equal(C.headingLabel(p.heading),'211° SW');});
test('45a without panorama POV fields is not recognized',()=>{assert.equal(C.parse('https://www.google.com/maps/@3,101,45a,15z').pano,false);assert.equal(C.parse('https://www.google.com/maps/@3,101,45a,75y').pano,false);});

test('46a and other numeric panorama variants with POV',()=>{for(const a of ['46a','47a','99a']){const p=C.parse('https://www.google.com/maps/@3.1,101.6,'+a+',75y,296.94h,85.8t');assert.equal(p.pano,true);assert.equal(C.headingLabel(p.heading),'297° NW');}assert.equal(C.parse('https://www.google.com/maps/@3,101,46a,15z').pano,false);assert.equal(C.parse('https://www.google.com/maps/@3,101,46a,75y').pano,false);});
