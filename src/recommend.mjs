import {byIds,queryFor,lite,tags} from './domain.mjs';
const tagFields='tags{id,name,category,spoiler,rating,lie}';
const genres=new Set(Object.keys(tags).slice(0,11));
const generic=new Set(['g32','g235','g402','g797','g52','g143','g60','g728','g1903','g133','g134','g28','g3561','g137','g544']);
const meaningful=t=>t.category==='cont'&&!t.lie&&!t.spoiler&&t.rating>=1&&!generic.has(t.id);
export function shelfSeeds(shelf){
 return Object.keys(shelf).filter(id=>!['4','6'].includes(String(shelf[id].status)))
  .sort((a,b)=>(shelf[b].updated||0)-(shelf[a].updated||0)).slice(0,24);
}
export function seedQuery(ids){
 if(!ids.length)return null;
 const req=byIds(ids);
 req.body.fields='id,'+tagFields;
 return req;
}
export function profileFor(books,shelf){
 const seen=new Map();
 for(const b of books){
  const record=shelf[b.id];
  if(!record||['4','6'].includes(String(record.status)))continue;
  for(const t of b.tags||[]){
   if(!meaningful(t))continue;
   const item=seen.get(t.id)||{id:t.id,name:tags[t.id]||t.name,count:0,weight:0};
   item.count++;
   item.weight+=t.rating*(genres.has(t.id)?1.55:1)*(record.vote?Math.max(0.2,Number(record.vote)/8):1);
   seen.set(t.id,item);
  }
 }
 return [...seen.values()].sort((a,b)=>b.weight-a.weight).slice(0,8);
}
export function recQuery({f={},q='',page},p=1){
 const req=queryFor({page:'top',sort:page==='tags'?'votecount':'rating',q,f,p,limit:24});
 req.body.fields=lite+','+tagFields;
 return req;
}
export function rankMatches(rows,shelf,profile=[]){
 return rows.filter(b=>!shelf[b.id]).map(b=>{
  const byTag=new Map((b.tags||[]).filter(meaningful).map(t=>[t.id,t]));
  const common=profile.filter(t=>byTag.has(t.id));
  const similarity=common.reduce((n,t)=>n+t.weight*byTag.get(t.id).rating,0);
  const weight=similarity+(b.rating||0)/10+Math.log10(1+(b.votecount||0))*0.7;
  const matches=common.length?common.map(t=>t.id):[...byTag.values()].sort((a,b)=>(Number(genres.has(b.id))-Number(genres.has(a.id)))||b.rating-a.rating).slice(0,2).map(t=>t.id);
  return {...b,matches,weight};
 }).filter(b=>!profile.length||b.matches.some(id=>profile.some(t=>t.id===id))).sort((a,b)=>b.weight-a.weight);
}
