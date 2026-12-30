import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createServer} from '../server.mjs';

const file='public/producer-relations.json';
const atlas=()=>JSON.parse(readFileSync(file,'utf8'));
test('The standalone web edition includes a dated, minimal VNDB relation index',()=>{
 assert.ok(existsSync(file),'Missing producer relationship data');
 const {date,nodes,edges,source}=atlas();
 assert.match(date,/^\d{4}-\d\d-\d\d$/);
 assert.match(source,/^https:\/\/dl\.vndb\.org\/dump\//);
 assert.ok(Object.keys(nodes).length>4000);
 assert.ok(edges.length>3500);
 assert.equal(nodes.p24[0],'Key');
 const seen=new Set();
 for(const [a,kind,b] of edges){
  assert.ok(nodes[a]&&nodes[b]&&a!==b);
  assert.ok(['spa','sub','imp','new'].includes(kind));
  const pair=[a,b].sort().join('-');
  assert.ok(!seen.has(pair));seen.add(pair);
 }
 assert.deepEqual(edges.filter(e=>e.includes('p24')).sort(),[['p49','spa','p24'],['p993','sub','p24']].sort());
 assert.ok(Object.values(nodes).every(n=>n.length===5));
});
test('The local server serves the relationship JSON and no other data file',async t=>{
 const server=createServer();
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port+'/';
 const index=await fetch(base+'producer-relations.json');
 assert.equal(index.status,200);
 assert.match(index.headers.get('Content-Type'),/^application\/json/);
 assert.equal((await index.json()).nodes.p24[0],'Key');
 assert.equal((await fetch(base+'package.json')).status,404);
});
const graph=async()=>{
 assert.ok(existsSync('src/producer-graph.mjs'),'Missing producer graph');
 return import('../src/producer-graph.mjs');
};
test('A relation describes the target from the current producer, including the reverse of every edge',async()=>{
 const {buildGraph,relations}=await graph(),db=buildGraph(atlas());
 assert.equal(db.get('p24').links.get('p49'),'ori');
 assert.equal(db.get('p24').links.get('p993'),'par');
 assert.equal(db.get('p49').links.get('p24'),'spa');
 assert.equal(db.get('p993').links.get('p24'),'sub');
 assert.equal(db.get('p24').links.size,2);
 assert.ok(db.get('p993').links.size>60);
 assert.equal(relations.par.label,'母公司');
 assert.equal(relations.ipa.label,'母品牌');
 assert.equal(relations.ori.label,'源自');
 assert.equal(relations.old.label,'前身');
 for(const [a,item] of db){
  for(const [b,kind] of item.links)assert.equal(db.get(b).links.get(a),relations[kind].reverse);
 }
});
test('Networks terminate on cycles, preserve non-tree links, and keep disconnected publishers out of paths',async()=>{
 const {buildGraph,network,pathTo}=await graph();
 const nodes=Object.fromEntries(['p1','p2','p3','p4','p5','p6'].map(id=>[id,[id,'','co','ja','']]));
 const db=buildGraph({nodes,edges:[['p1','sub','p2'],['p2','imp','p3'],['p1','spa','p3'],['p3','new','p4'],['p5','new','p6']]});
 const net=network(db,'p1');
 assert.equal(net.ids.length,4);
 assert.equal(net.edges.length,4);
 assert.deepEqual(pathTo(net,'p4'),['p1','p3','p4']);
 assert.deepEqual(pathTo(net,'p6'),[]);
 assert.deepEqual(pathTo(net,'p1'),['p1']);
 assert.deepEqual(network(db,'p80').ids,[]);
});
test('The connected component can be searched by producer ID, kanji, alias and romanized name',async()=>{
 const {buildGraph,network,pathTo,findProducers}=await graph(),db=buildGraph(atlas());
 const net=network(db,'p24');
 assert.ok(net.ids.length>1000);
 assert.deepEqual(pathTo(net,'p26'),['p24','p993','p26']);
 for(const q of ['  p993 ','VISUAL ARTS','株式会社ビジュアルアーツ','视艺动漫有限公司',"Visual Art's"]){
  assert.equal(findProducers(db,net.ids,q)[0],'p993',q);
 }
 assert.equal(findProducers(db,net.ids,'p5').length,0);
 assert.deepEqual(findProducers(db,net.ids,'nonsense-123456'),[]);
});
test('Public graph links and direct local addresses open the right producer only',async()=>{
 const {graphId}=await graph();
 for(const q of ['https://vndb.org/p24/rg','p24/rg','HTTPS://VNDB.ORG/P24/RG/#start'])assert.equal(graphId(q),'p24');
 for(const q of ['p24','p0/rg','v1/rg','p24/rg/x','https://example.org/p24/rg','p3/../p24/rg'])assert.equal(graphId(q),null);
});
test('Full graph overview keeps all connected nodes and only finite coordinates',async()=>{
 const {buildGraph,network,radialMap}=await graph(),db=buildGraph(atlas());
 for(const id of ['p24','p993','p5',Array.from(db.keys()).find(v=>network(db,v).ids.length===2)]){
  const net=network(db,id),points=radialMap(net);
  assert.equal(points.size,net.ids.length);
  const seen=new Set();
  for(const [k,{x,y}] of points){
   assert.ok(net.ids.includes(k)&&Number.isFinite(x)&&Number.isFinite(y));
   const key=x.toFixed(5)+'/'+y.toFixed(5);
   assert.ok(!seen.has(key));seen.add(key);
  }
 }
});
test('At a desktop overview size, large networks keep the dots distinct even near a parent with 80 subsidiaries',async()=>{
 const {buildGraph,network,radialMap}=await graph(),db=buildGraph(atlas());
 for(const root of ['p24','p993']){
  const positions=[...radialMap(network(db,root)).values()];
  const xs=positions.map(p=>p.x),ys=positions.map(p=>p.y);
  const kx=720/(Math.max(...xs)-Math.min(...xs)),ky=380/(Math.max(...ys)-Math.min(...ys));
  for(let a=0;a<positions.length;a++){
   for(let b=0;b<a;b++){
    const dx=(xs[a]-xs[b])*kx,dy=(ys[a]-ys[b])*ky;
    assert.ok(dx*dx+dy*dy>=9,'Two producers are closer than 3px near '+root);
   }
  }
 }
});
