// The type is always read from the subject to the linked producer.
export const relations={
 par:{label:'母公司',reverse:'sub',group:'company'},
 sub:{label:'子公司',reverse:'par',group:'company'},
 ipa:{label:'母品牌',reverse:'imp',group:'brand'},
 imp:{label:'子品牌',reverse:'ipa',group:'brand'},
 ori:{label:'源自',reverse:'spa',group:'origin'},
 spa:{label:'衍生',reverse:'ori',group:'origin'},
 old:{label:'前身',reverse:'new',group:'history'},
 new:{label:'后继',reverse:'old',group:'history'}
};

export function graphId(value){
 return String(value).trim().match(/^(?:https?:\/\/(?:www\.)?vndb\.org\/)?(p[1-9]\d{0,8})\/rg\/?(?:[?#].*)?$/i)?.[1].toLowerCase()||null;
}
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s.'’・,]+/g,'');
export function buildGraph({nodes,edges}){
 const db=new Map();
 for(const [id,[name,original,type,lang,aliases]] of Object.entries(nodes)){
  if(!/^p[1-9]\d*$/.test(id)||!name)throw Error('无效的厂商编号或名称');
  const terms=[name,original,...aliases.split('\n')].filter(Boolean).map(norm);
  db.set(id,{id,name,original,type,lang,terms,links:new Map()});
 }
 for(const [a,rel,b] of edges){
  if(!db.has(a)||!db.has(b)||a===b||!Object.hasOwn(relations,rel))throw Error('无效的厂商关系');
  db.get(a).links.set(b,rel);
  db.get(b).links.set(a,relations[rel].reverse);
 }
 return db;
}

export function network(db,root){
 const ids=[],parent=new Map(),edges=[],depth=new Map();
 if(db.has(root)){ids.push(root);parent.set(root,null);depth.set(root,0)}
 // Keep a shortest path tree for navigation and every unique edge for drawing.
 for(let i=0;i<ids.length;i++){
  const a=ids[i];
  for(const [b,rel] of db.get(a).links){
   if(!parent.has(b)){
    parent.set(b,a);depth.set(b,depth.get(a)+1);ids.push(b);
   }
   if(a<b)edges.push([a,b,rel]);
  }
 }
 return {ids,parent,depth,edges};
}

export function pathTo(net,id){
 if(!net.parent.has(id))return [];
 const path=[];
 for(let n=id;n;n=net.parent.get(n))path.push(n);
 return path.reverse();
}
export function findProducers(db,ids,input){
 const query=norm(input);
 if(!query)return ids;
 if(/^p\d+$/.test(query))return ids.includes(query)?[query]:[];
 const exact=[],prefix=[],part=[];
 for(const id of ids){
  const {terms}=db.get(id);
  if(terms.includes(query))exact.push(id);
  else if(terms.some(t=>t.startsWith(query)))prefix.push(id);
  else if(terms.some(t=>t.includes(query)))part.push(id);
 }
 return [...exact,...prefix,...part];
}

// Allocate angular space by branch size. Nodes at the same depth stay in the
// same order as their parents. Redistributing some width avoids crowded fans.
export function radialMap({ids,parent,depth,edges}){
 const points=new Map(),sizes=new Map(),levels=[];
 for(let i=ids.length-1;i>=0;i--){
  const id=ids[i],p=parent.get(id);
  sizes.set(id,(sizes.get(id)||0)+1);
  if(p)sizes.set(p,(sizes.get(p)||0)+sizes.get(id));
 }
 for(const id of ids)(levels[depth.get(id)]??=[]).push(id);
 let total=0;
 levels.forEach((row,level)=>{
  if(level===0){points.set(row[0],{x:0,y:0});return}
  total+=row.length;
  const radius=ids.length<22?level:Math.sqrt(total)*.85;
  const sum=row.reduce((a,id)=>a+Math.sqrt(sizes.get(id)),0);
  let pos=0;
  for(const id of row){
   const width=.57/row.length+.43*Math.sqrt(sizes.get(id))/sum;
   const angle=(pos+width/2)*Math.PI*2-Math.PI/2;
   points.set(id,{x:Math.cos(angle)*radius*(ids.length<22?1:1.6),y:Math.sin(angle)*radius});
   pos+=width;
  }
 });
 if(ids.length>=22)separateBranches(points,edges);
 return points;
}
// Relax neighboring branches, then enforce a minimum hit area. Compare only
// nearby points in a spatial grid and stop pulling links before the final pass.
function separateBranches(points,edges){
 const nodes=Array.from(points.values());
 for(const node of nodes)node.degree=0;
 const pairs=edges.map(([a,b])=>{
  const src=points.get(a),dst=points.get(b);
  src.degree++;dst.degree++;
  return [src,dst];
 });
 for(const p of nodes)p.radius=.54+.1*Math.sqrt(p.degree);
 const grid=new Map(),cell=4,base=10000;
 function move(a,b,dx,dy,factor){
  const weight=b.degree/(a.degree+b.degree);
  a.x+=dx*factor*weight;a.y+=dy*factor*weight;
  b.x-=dx*factor*(1-weight);b.y-=dy*factor*(1-weight);
 }
 for(let step=0;step<160;step++){
  const pull=.18*Math.max(0,1-step/134);
  if(pull)for(const [a,b] of pairs){
   const x=a.x-b.x,y=a.y-b.y,d=Math.sqrt(x*x+y*y);
   if(d>0)move(a,b,x,y,pull*((a.radius+b.radius)*1.42/d-1));
  }
  grid.clear();
  for(const a of nodes){
   const key=Math.floor(a.x/cell)+Math.floor(a.y/cell)*base;
   for(let offset=-base;offset<=base;offset+=base)for(let j=-1;j<=1;j++){
    const bucket=grid.get(key+offset+j);
    if(!bucket)continue;
    for(const b of bucket){
     const x=a.x-b.x,y=a.y-b.y,d2=x*x+y*y,target=a.radius+b.radius;
     if(d2>0&&d2<target*target)move(a,b,x,y,(target/Math.sqrt(d2)-1)*.84);
    }
   }
   if(!grid.has(key))grid.set(key,[]);
   grid.get(key).push(a);
  }
 }
}
