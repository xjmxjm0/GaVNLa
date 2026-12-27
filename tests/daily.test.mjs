import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {edition,randomQuery,selectDaily} from '../src/daily.mjs';

const books=JSON.parse(readFileSync(new URL('../preview/sample.json',import.meta.url))).books;
const catalog=new Set(books.map(b=>b.id));
test('daily online draw reaches the entire current ID range and sends one bounded sample',()=>{
 const first=randomQuery('v85000',()=>0).body;
 const last=randomQuery('v85000',()=>.999999).body;
 const ids=body=>body.filters[1].slice(1).map(f=>f[2]);
 assert.ok(ids(first).includes('v1'));
 assert.ok(ids(last).includes('v85000'));
 assert.equal(new Set(ids(last)).size,256);
 assert.ok(last.results<=100);
 assert.ok(ids(last).every(id=>!catalog.has(id)));
});
test('daily selection keeps readable covers, avoids recent features, and varies with online candidates',()=>{
 const rows=Array.from({length:15},(_,i)=>({id:'v'+(81000+i),title:'工作室 '+i,rating:76,votecount:130,
   image:{url:'https://t.vndb.org/cv/01/'+(81000+i)+'.jpg',dims:[600,900],sexual:0,violence:0}}));
 rows[0].image.sexual=1;
 rows[1].image.violence=1.1;
 rows[2].image=null;
 rows[3].image.dims=[256,60];
 const draw=rng=>selectDaily([...rows,rows[7]],['v81004'],rng).map(b=>b.id);
 const a=draw(()=>.5),b=draw(()=>.99);
 assert.ok(a.length>=10);
 assert.equal(a.length,new Set(a).size);
 assert.ok(!a.some(id=>['v81000','v81001','v81002'].includes(id)));
 assert.ok(!a.slice(0,3).some(id=>['v81003','v81004'].includes(id)));
 assert.notDeepEqual(a.slice(0,3),b.slice(0,3));
 assert.ok(a.every(id=>!catalog.has(id)));
});
test('clear portrait covers take precedence over banner crops in the stack and first shelf',()=>{
 const rows=Array.from({length:20},(_,i)=>({id:'v'+(12000+i),title:'Game',rating:74,votecount:145,
  image:{url:'cover',sexual:0,violence:0,dims:i<10?[256,95]:[470,790]}}));
 const set=selectDaily(rows,[],()=>.99);
 assert.ok(set.slice(0,10).every(v=>v.image.dims[1]>v.image.dims[0]));
});
test('a local calendar day has one stable issue with three real covers and no duplicate picks',()=>{
 for(let i=0;i<400;i++){
  const date=new Date(Date.UTC(2026,11,27+i)).toISOString().slice(0,10);
  const issue=edition(date);
  assert.deepEqual(edition(date),issue);
  assert.equal(issue.ids.length,3);
  const list=[...issue.ids,...issue.picks];
  assert.equal(list.length,catalog.size);
  assert.deepEqual(new Set(list),catalog);
 }
});
test('each main cover appears exactly once before cycling, across leap day and new year',()=>{
 for(const start of ['2026-12-21','2028-02-23']){
  const issues=books.map((_,i)=>edition(new Date(Date.parse(start)+86400000*i).toISOString().slice(0,10)));
  assert.deepEqual(new Set(issues.map(item=>item.ids[0])),catalog);
  for(let i=1;i<issues.length;i++){
   assert.ok(issues[i].ids.every(id=>!issues[i-1].ids.includes(id)));
   assert.notDeepEqual(issues[i].picks.slice(0,7),issues[i-1].picks.slice(0,7));
  }
 }
});
