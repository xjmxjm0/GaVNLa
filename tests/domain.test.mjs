import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const d=existsSync('src/domain.mjs')?await import('../src/domain.mjs'):{};
const q=(r,t)=>d.queryFor(r,t).body;
test('translated choices use actual VNDB platform and Portuguese language codes',()=>{
 assert.ok(d.languages['pt-br']&&d.languages['pt-pt']&&d.languages.uk);
 assert.equal(d.languages.pt,undefined);
 assert.equal(d.platforms.xb3,'Xbox 360');assert.equal(d.platforms.vnd,'VNDS');
});
test('same-release checks and distinct language alternatives',()=>{
 assert.deepEqual(q({f:{platform:['and','win']}}).filters,['or',['platform','=','and'],['platform','=','win']]);
 assert.deepEqual(q({f:{lang:['zh-Hans']}}).filters,['lang','=','zh-Hans']);
 assert.deepEqual(q({f:{origin:'fan'}}).filters,['release','=', ['official','!=',1]]);
});
test('rank, popularity and time windows have distinct API semantics',()=>{
 assert.equal(q({page:'top'}).sort,'rating');assert.equal(q({page:'hot'}).sort,'votecount');
 const window=q({page:'hot',f:{period:30}},'2026-01-02');
 assert.deepEqual(window.filters,['and',['released','>=','2025-12-04'],['released','<=','2026-01-02']]);
 assert.equal(q({page:'search',q:'Ever17'}).sort,'searchrank');
 assert.deepEqual(q({q:'https://vndb.org/v2002'}).filters,['id','=','v2002']);
});
test('positive, negative, reset tags and OR across inclusions',()=>{
 const one=d.cycle({},'g96');assert.deepEqual(one,{g96:1});
 const two=d.cycle(one,'g96');assert.deepEqual(two,{g96:-1});assert.deepEqual(d.cycle(two,'g96'),{});
 const a=q({page:'tags',f:{tags:{g96:1,g2:1,g19:-1},any:true}}).filters;
 assert.deepEqual(a,['and',['or',['tag','=','g96'],['tag','=','g2']],['tag','!=','g19']]);
});
test('language, platform, edition and age visibly constrain a single release',()=>{
 const r=q({page:'hot',f:{lang:['zh-Hans','zh-Hant'],platform:['win'],type:'complete',origin:'official',age:'15',free:true}});
 const release=r.filters.find(x=>x[0]==='release');
 assert.deepEqual(release,['release','=', ['and',['or',['lang','=','zh-Hans'],['lang','=','zh-Hant']],['platform','=','win'],['rtype','=','complete'],['official','=',1],['minage','<=',15],['freeware','=',1]]]);
 assert.deepEqual(r.filters[1],['or',['lang','=','zh-Hans'],['lang','=','zh-Hant']]);
});
test('precision, boundaries, normalised numeric values and validation',()=>{
 const r=q({page:'top',p:3,f:{lo:'7.5',hi:'9',votes:'100',year:'2014',until:'2022',length:['4','5']}});
 assert.equal(r.page,3);assert.deepEqual(r.filters,['and',['rating','>=',75],['rating','<=',90],['votecount','>=',100],['released','>=','2014-01-01'],['released','<','2023-01-01'],['or',['length','=',4],['length','=',5]]]);
 assert.ok(d.invalid({lo:8,hi:7}));assert.ok(d.invalid({year:'2020',until:'2010'}));assert.equal(d.invalid({lo:'8',year:'2019'}),'');
});
test('calendar includes all of December excluding next January',()=>{
 assert.deepEqual(d.calendar('2025-12').body.filters,['and',['released','>=','2025-12-01'],['released','<','2026-01-01']]);
});
test('Chinese naming and spoiler-safe text',()=>{
 assert.equal(d.title({titles:[{lang:'ja',title:'原'},{lang:'zh-Hans',title:'中文'}]}),'中文');
 assert.equal(d.plain('A [spoiler]secret[/spoiler] [b]B[/b]'),'A 〔剧透已隐藏〕 B');
 assert.equal(d.plain('A [spoiler]secret[/spoiler]',true),'A secret');
 assert.equal(d.score(90.2),'9.02');assert.equal(d.score(null),'—');
});
test('details cover all entity types and prevent accidental broad queries',()=>{
 for(const [kind,id] of Object.entries({vn:'v17',release:'r1',character:'c1',staff:'s1',producer:'p1',tag:'g1',trait:'i1',quote:'q1'})){
  assert.equal(d.detailQuery(kind,id).kind,kind);assert.ok(d.directory(kind,'').body.fields);
 }
 assert.throws(()=>d.detailQuery('vn','p1'));
});
test('list update sends only the selected changes and preserves custom labels',()=>{
 assert.deepEqual(d.listChange('2','8.5','hello'),{labels_set:[2],labels_unset:[1,3,4,5,6],vote:85,notes:'hello'});
 assert.deepEqual(d.listChange('','',''),{});
 assert.throws(()=>d.listChange('8','11',''));
});
