import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {services} from '../services.mjs';
const reader=await import('../reader.mjs').catch(()=>({}));
test('read only valid public topics, board pages and VN reviews',()=>{
 for(const [body,path] of [
  [{type:'thread',id:'t12',page:2},'t12/2'],[{type:'thread',id:'w25'},'w25'],
  [{type:'reviews',id:'v2002'},'v2002/reviews'],[{type:'board',id:'v4'},'t/v4'],[{type:'board',id:'ge'},'t/ge']
 ])assert.equal(reader.readURL(body),'https://vndb.org/'+path);
 for(const body of [{type:'thread',id:'t0'},{type:'thread',id:'t3/../u'},{type:'thread',id:['t2']},{type:'board',id:'https://example.com'},{type:'board',id:'u2'},{type:'reviews',id:'v1',page:-1},{type:'reply',id:'t1'}])assert.throws(()=>reader.readURL(body));
});
test('two clicks use a single public read, no login or token passed to the reader',async()=>{
 const urls=[];
 const svc=services(fetch,async(url)=>{urls.push(url);return {title:'topic',posts:[]}});
 const r={kind:'read',body:{id:'t88',type:'thread',key:'fake'},token:'secret'};
 await Promise.all([svc.query(r),svc.query(r)]);await svc.query(r);
 assert.deepEqual(urls,['https://vndb.org/t88']);
 await assert.rejects(svc.query({kind:'read',body:{type:'board',id:'../t'}}));
});
test('VNDB text extraction handles real structures, page links, spoilers, deletions and quotes',async t=>{
 assert.equal(typeof reader.readDocument,'function');
 const browser=await chromium.launch({channel:'chrome'});t.after(()=>browser.close());
 const page=await browser.newPage();
 async function read(body,s){
  await page.setContent('<main><article><h1>Title</h1></article>'+s+'</main>');
  return page.evaluate(reader.readDocument,body);
 }
 const rows='<article class="thread"><table><tr id="p1"><td class="tc1"><a href="/t8.1">#1</a> by <a href="/u4">Alex</a><br>2026-11-11 at 01:02</td><td class="tc2"><small class="edit">report</small>one<br>two<span class="spoiler">secret</span><div class="quote">quote</div><small class="lastmod">edited</small></td></tr><tr id="p2" class="deleted"><td></td><td>removed</td></tr></table></article>';
 const r=await read('thread',rows+'<menu class="browsetabs"><a href="?p=2" rel="next">next</a></menu>');
 assert.equal(r.posts[0].author,'Alex');assert.ok(r.posts[0].text.includes('one\ntwo[spoiler]secret[/spoiler]'));
 assert.doesNotMatch(r.posts[0].text,/edited|report/);assert.ok(r.posts[1].deleted);assert.equal(r.more,true);
 const a=await read('reviews','<div class="reviews"><article><div><span>Short by <a href="/u4">Alex</a> on 2026-10-24</span><span>9/10</span></div><div></div><div><span><a href="/report/w5">report</a></span>Beautiful</div><div><a href="/w5#threadstart">7 comments</a></div></article></div>');
 assert.deepEqual([a.items[0].id,a.items[0].score,a.items[0].comments,a.items[0].text],['w5','9/10',7,'Beautiful']);
 const b=await read('board','<article class="discussions"><table><tr><td class="tc1"><a href="/t19">Topic</a></td><td class="tc2">2</td><td class="tc3">Joe</td><td class="tc4"><a href="/t19.3#last">date</a></td></tr></table></article>');
 assert.equal(b.items[0].id,'t19');assert.equal(b.items[0].comments,2);
 const c=await read('thread','<table class="fullreview"><tr><td>By</td><td><a href="/u9">Comet</a> on 2026-11-12</td></tr><tr><td>Review</td><td>Entire review</td></tr></table>'+rows);
 assert.equal(c.review.author,'Comet');assert.equal(c.review.text,'Entire review');assert.equal(c.posts.length,2);
 const spoiler=await read('thread','<table class="fullreview"><tr class="reviewspoil"><td>Review</td><td>the <span class="spoiler">end</span></td></tr></table>');
 assert.equal(spoiler.review.text,'[spoiler]the end[/spoiler]');
 const d=await read('thread',rows.replace('one<br>two','see <a href="/t24.4">answer</a>'));
 assert.match(d.posts[0].text,/answer/);
 assert.equal(d.posts[0].links[0].id,'t24.4');
 const e=await read('thread',rows.replace('one<br>two','<a href="javascript:alert(1)">link</a> <a href="//example.com">link2</a>'));
 assert.deepEqual(e.posts[0].links,[]);
});
