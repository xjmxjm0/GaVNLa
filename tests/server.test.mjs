import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const s=existsSync('services.mjs')?await import('../services.mjs'):{};
const app=existsSync('server.mjs')?await import('../server.mjs'):{};
test('MyMemory parts preserve unicode and fit quota per request',()=>{
 const t='A sentence. 海の近く。🎨\n'.repeat(100);
 const a=s.chunks(t);assert.equal(a.join(''),t);assert.ok(a.every(x=>Buffer.byteLength(x)<=500&&!x.includes('�')));
});
test('keyless DeepSeek never sends text, local Ollama and DeepSeek have fixed providers',async()=>{
 await assert.rejects(s.translate({text:'Test',engine:'deepseek'}),/密钥/);
 let sent;const f=async(url,init)=>{sent=[url,init];return Response.json({choices:[{message:{content:'测试'}}]})};
 const val=await s.translate({text:'Test',engine:'ollama',model:'test:1b'},f);
 assert.equal(val.text,'测试');assert.ok(sent[0].startsWith('http://127.0.0.1:11434/'));
 await s.translate({text:'Test',engine:'deepseek',key:'testkey'},f);assert.equal(sent[0],'https://api.deepseek.com/chat/completions');
 assert.equal(sent[1].headers.Authorization,'Bearer testkey');
});
test('public duplicate queries coalesce, private data cannot reach public cache',async()=>{
 let calls=0;
 const svc=s.services(async()=>{calls++;return Response.json({results:[{id:'v17'}]})});
 const q={kind:'vn',body:{filters:['id','=','v17']}};
 await Promise.all([svc.query(q),svc.query(q)]);await svc.query(q);
 assert.equal(calls,1);await assert.rejects(svc.query({kind:'../authinfo',body:{}}));
 await assert.rejects(svc.cloud({action:'patch',id:'../u',token:'abcdefgh',change:{}}));
 await assert.rejects(svc.query({kind:'ulist',body:{}}));
});
test('loopback serves only app files, refuses forged writes and invalid JSON',async t=>{
 const server=app.createServer();
 await new Promise(done=>server.listen(0,'127.0.0.1',done));t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const post=(url,origin,body='{}')=>fetch(base+url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body});
 assert.equal((await fetch(base+'/server.mjs')).status,404);
 assert.equal((await post('/api/cloud','https://vndb.org')).status,403);
 assert.equal((await post('/api/query',base,'bad')).status,400);
 assert.equal((await post('/api/query',base,JSON.stringify({kind:'../vn'}))).status,400);
 assert.equal((await fetch(base+'/api/ping')).status,200);
});
