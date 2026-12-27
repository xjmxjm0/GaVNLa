import {test} from 'node:test';
import assert from 'node:assert/strict';
import {services} from '../services.mjs';
import * as d from '../src/domain.mjs';
const rec=await import('../src/recommend.mjs').catch(()=>({}));
test('forum accepts two public sources, coalesces calls, drops credentials and rejects redirects',async()=>{
 const calls=[],xml='<feed xmlns="http://www.w3.org/2005/Atom"><entry/></feed>';
 const svc=services(async(url,opts)=>{calls.push([url,opts]);return new Response(xml)});
 for(const feed of ['posts','announcements']){
  const q={kind:'forum',body:{feed},token:'ignore'};
  const [one]=await Promise.all([svc.query(q),svc.query(q)]);
  assert.equal(one.xml,xml);
  const [url,opts]=calls.at(-1);
  assert.equal(url,'https://vndb.org/feeds/'+feed+'.atom');
  assert.equal(opts.redirect,'error');assert.ok(!JSON.stringify(opts).includes('ignore'));
 }
 assert.equal(calls.length,2);
 for(const feed of ['../x','constructor','https://bad.example',null,['posts']])await assert.rejects(svc.query({kind:'forum',body:{feed}}));
 assert.equal(calls.length,2);
 await assert.rejects(services(async()=>new Response('<html>invalid</html>')).query({kind:'forum',body:{feed:'posts'}}));
});
test('mild VNDB cover scores display by default, masking still works',()=>{
 assert.equal(d.coverBlocked({sexual:0.47,violence:0},true),false);
 assert.equal(d.coverBlocked({sexual:1.6,violence:0},true),true);
 assert.equal(d.coverBlocked({sexual:0,violence:1.2},true),true);
 assert.equal(d.coverBlocked({sexual:1.6},false),false);
});
test('name suggestions search the intended entity and support exact IDs and voice actors',()=>{
 for(const [field,kind,id] of [['dev','producer','p1'],['author','staff','s81'],['person','character','c2']]){
  const q=d.suggestions(field,id);
  assert.equal(q.kind,kind);assert.deepEqual(q.body.filters,['id','=',id]);assert.ok(q.body.results<=8);
  assert.deepEqual(d.suggestions(field,' キー ').body.filters,['search','=','キー']);
 }
 assert.ok(JSON.stringify(d.suggestions('actor','jun').body.filters).includes('seiyuu'));
 assert.equal(d.suggestions('dev','  '),null);
 assert.deepEqual(d.vnFilters({dev:'p1',people:{dev:'Key'}}),['developer','=', ['id','=','p1']]);
});
const tag=(id,attrs={})=>({id,name:id,rating:2.4,spoiler:0,lie:false,category:'cont',...attrs});
test('book profile excludes spoilers, lies, sexual and generic tags, dropped and ignored books',()=>{
 const shelf={v1:{status:'5'},v2:{status:'2'},v3:{status:'6'},v4:{status:'4'}};
 assert.deepEqual(rec.shelfSeeds(shelf).sort(),['v1','v2']);
 const books=[{id:'v1',tags:[tag('g32'),tag('g19'),tag('g7',{spoiler:1}),tag('g2',{lie:true}),tag('g1',{category:'ero'})]},
  {id:'v2',tags:[tag('g19'),tag('g105')]}];
 const profile=rec.profileFor(books,shelf);
 assert.deepEqual(profile.map(x=>x.id),['g19','g105']);assert.equal(profile[0].count,2);
});
test('recommendations retain exact constraints, exclude all library records and explain matches',()=>{
 const f={tags:{g19:1,g7:-1},platform:['win'],lang:['zh-Hans'],lo:'7.5'};
 const q=rec.recQuery({f,q:'blue'},2);
 assert.deepEqual(q.body.filters,d.vnFilters(f,'blue'));assert.equal(q.body.page,2);
 const rows=[{id:'v1',tags:[tag('g19')]},{id:'v5',tags:[tag('g19')]},{id:'v6',tags:[tag('g105'),tag('g19')]},{id:'v4',tags:[tag('g105',{spoiler:2})]}];
 const result=rec.rankMatches(rows,{v1:{}},[{id:'g19',weight:5},{id:'g105',weight:3}]);
 assert.deepEqual(result.map(v=>v.id),['v6','v5']);assert.deepEqual(result[0].matches,['g19','g105']);
});
