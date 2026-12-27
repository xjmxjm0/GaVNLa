import {detailQuery,queryFor,directory,calendar,today,languages,platforms} from '../src/domain.mjs';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
const requests=[
 queryFor({page:'top',f:{tags:{g19:1,g96:-1},lang:['zh-Hans','zh-Hant'],platform:['win'],type:'complete',origin:'official',age:'15',length:['3','4']}}),
 queryFor({page:'hot',f:{period:365}}),
 queryFor({page:'top',f:{dev:'Key',store:'steam',noero:true,voice:'4',devstatus:'0',has_review:true}}),
 queryFor({page:'search',q:'命运石之门'}),
 calendar(today().slice(0,7)),
 ...Object.entries({vn:'v2002',release:'r12',character:'c1',staff:'s81',producer:'p1',tag:'g96',trait:'i1',quote:'q1'}).map(([k,v])=>detailQuery(k,v)),
 directory('character','',1,['vn','=', ['id','=','v2002']]),directory('release','',1,['vn','=', ['id','=','v2002']]),
 directory('trait','hair'),directory('tag','romance'),directory('staff','jun')
];
const schema=await (await fetch('https://api.vndb.org/kana/schema')).json();
for(const [k,map] of Object.entries({language:languages,platform:platforms}))assert.deepEqual(Object.keys(map).sort(),schema.enums[k].map(t=>t.id).sort());
for(const {kind,body} of requests){
 try{
  const r=await fetch('https://api.vndb.org/kana/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(22000)});
  const raw=await r.text();if(!r.ok)throw Error(r.status+' '+raw.slice(0,220));
  let x=JSON.parse(raw);if(!Array.isArray(x.results))throw Error(raw.slice(0,140));
  console.log(kind,body.sort||'detail',x.count??x.results.length,x.results[0]?.id);
 }catch(e){console.log(kind,body.sort||'detail',e.message);process.exitCode=1}
 await delay(540);
}
