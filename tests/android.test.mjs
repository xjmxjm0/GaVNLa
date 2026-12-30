import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
test('Android forwards only intended data through the local transport',async()=>{
 assert.ok(existsSync('android/runtime.mjs'),'missing mobile transport');
 const {connect}=await import('../android/runtime.mjs');
 const messages=[];
 const api=connect(async req=>{messages.push(req);return {status:200,raw:'{"results":[],"count":0}'}});
 const request={kind:'vn',body:{filters:['id','=','v2002'],fields:'id,title',results:1}};
 assert.deepEqual((await api('query',request)).results,[]);
 await api('query',request);
 assert.equal(messages.length,1);
 assert.equal(messages[0].url,'https://api.vndb.org/kana/vn');
 assert.equal(messages[0].method,'POST');
 assert.deepEqual(JSON.parse(messages[0].body),request.body);
 await assert.rejects(api('query',{kind:'read',body:{id:'https://test.invalid',type:'thread'}}),/不支持/);
 await assert.rejects(api('cloud',{action:'auth',token:'bad'}),/令牌/);
 await assert.rejects(api('query',{kind:'forum',body:{feed:'anything'}}));
 assert.equal(messages.length,1);
});
test('App sends and accepts only text for public discussion and supports translation',async()=>{
 assert.ok(existsSync('android/runtime.mjs'));
 const {connect}=await import('../android/runtime.mjs');
 const api=connect(async r=>{
  if(r.op==='read'){assert.equal(r.url,'https://vndb.org/t23603');return {title:'title',posts:[{num:1,text:'hello'}]}}
  assert.match(r.url,/^https:\/\/api\.mymemory\.translated\.net\/get\?/);
  return {status:200,raw:JSON.stringify({responseStatus:200,responseData:{translatedText:'夏日'}})}
 });
 assert.deepEqual(await api('translate',{engine:'free',text:'Summer'}),{text:'夏日'});
 assert.equal((await api('query',{kind:'read',body:{type:'thread',id:'t23603'}})).posts[0].num,1);
});
test('Android runs the real app with in-package assets and platform navigation',()=>{
 for(const p of ['AndroidManifest.xml','MainActivity.kt','build.py'])assert.ok(existsSync('android/'+p),'missing '+p);
 const xml=readFileSync('android/AndroidManifest.xml','utf8');
 assert.match(xml,/android.permission.INTERNET/);
 assert.doesNotMatch(xml,/WRITE_EXTERNAL_STORAGE|READ_EXTERNAL_STORAGE|MANAGE_EXTERNAL_STORAGE/);
 const kt=readFileSync('android/MainActivity.kt','utf8');
 assert.match(kt,/createWebMessageChannel/);
 assert.doesNotMatch(kt,/addJavascriptInterface|handler\.proceed\(/);
 assert.match(kt,/ACTION_CREATE_DOCUMENT/);
 assert.match(kt,/ACTION_OPEN_DOCUMENT/);
});
test('Phone UX covers navigation, gestures, filters and motion preferences',()=>{
 assert.ok(existsSync('android/Phone.jsx'));
 const component=readFileSync('android/Phone.jsx','utf8');
 for(const mark of ['onTouchEnd','data-mobile-nav','重抽','每日封面','8 分以上','高级筛选','书架'])assert.ok(component.includes(mark),mark);
 assert.match(readFileSync('android/phone.css','utf8'),/prefers-reduced-motion/);
});
test('When a public thread is unavailable, the app can show only its matching feed items in floor order',async()=>{
 const {threadDigest}=await import('../src/read-public.mjs');
 const posts=[{thread:'t42',num:'12',text:'last'},{thread:'t39',num:'1',text:'other'},{thread:'t42',num:'2',text:'first'}];
 assert.deepEqual(threadDigest(posts,'t42').map(v=>v.text),['first','last']);
 assert.equal(posts[0].num,'12');
 assert.deepEqual(threadDigest(posts,'w42'),[]);
 assert.deepEqual(threadDigest(null,'t42'),[]);
});
test('Map pinch scales around both fingers and cannot open a touched studio on lift',async()=>{
 assert.ok(existsSync('src/graph-gestures.mjs'),'touch input not implemented');
 const {mapGesture,zoom}=await import('../src/graph-gestures.mjs');
 const g=mapGesture();
 let view={x:5,y:-10,scale:1};
 g.down(1,{x:-20,y:20},'p24');
 g.down(2,{x:60,y:20},'p993');
 view=g.move(1,{x:-60,y:40})(view);
 view=g.move(2,{x:100,y:40})(view);
 assert.ok(Math.abs(view.x+10)<1e-6&&Math.abs(view.y+20)<1e-6&&Math.abs(view.scale-2)<1e-6);
 assert.equal(g.up(2),null);
 view=g.move(1,{x:-50,y:50})(view);
 assert.ok(Math.abs(view.x)<1e-6&&Math.abs(view.y+10)<1e-6);
 assert.equal(g.up(1),null);
 assert.equal(zoom(view,.001).scale,.7);
 assert.equal(zoom(view,1000).scale,50);
});
test('Touch taps survive slight jitter but drag, cancellation and extra pointers suppress clicks',async()=>{
 assert.ok(existsSync('src/graph-gestures.mjs'),'touch input not implemented');
 const {mapGesture}=await import('../src/graph-gestures.mjs');
 const g=mapGesture();
 g.down(5,{x:0,y:0},'p49');
 assert.equal(g.move(5,{x:2,y:2}),null);
 assert.equal(g.up(5),'p49');
 g.down(1,{x:0,y:0},'p49');
 assert.equal(g.up(1,true),null);
 g.down(1,{x:0,y:0},'p49');
 assert.equal(typeof g.move(1,{x:7,y:2}),'function');
 assert.equal(g.up(1),null);
 g.down(2,{x:0,y:0},'p24');
 g.down(3,{x:0,y:0},'p993');
 const v=g.move(3,{x:1,y:0})({x:4,y:2,scale:2});
 assert.ok(Number.isFinite(v.scale)&&Number.isFinite(v.x));
 assert.equal(g.up(2,true),null);
 assert.equal(g.up(3),null);
});
test('Android producer release keeps the preview application ID and derives the APK name from the manifest',()=>{
 const xml=readFileSync('android/AndroidManifest.xml','utf8');
 assert.match(xml,/package="io\.github\.xjmxjm0\.gavnla"/);
 assert.ok(Number(xml.match(/android:versionCode="(\d+)"/)?.[1])>=2,'needs a higher version than the first preview');
 assert.doesNotMatch(readFileSync('android/build.py','utf8'),/GaVNLa-0\.1\.0\.apk/);
});
