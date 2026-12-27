import React,{useState} from 'react';
import {RefreshCw,Sparkles,X} from 'lucide-react';
import {useApp,Book,Status} from './ui.jsx';
import {useData} from './api.js';
import {tags} from './domain.mjs';
import {shelfSeeds,seedQuery,profileFor,recQuery,rankMatches} from './recommend.mjs';

export function RecommendButton({source}){
 const {r,go}=useApp();
 return <button className="recbutton" data-recommend={source} aria-expanded={!!r.recommend} onClick={()=>go({...r,recommend:!r.recommend},false)}>
 <Sparkles/>{r.recommend?'收起推荐':source==='tags'?'推荐作品':'按书架标签推荐'}</button>
}
export function Recommendations(){
 const {r,go,shelf,nav}=useApp(),personal=r.page==='shelf';
 const [seeds]=useState(()=>personal?shelfSeeds(shelf):[]);
 const state=useData(seedQuery(seeds));
 const profile=profileFor(state.data?.results||[],shelf);
 const [focus,select]=useState('');
 const included=focus?profile.filter(t=>t.id===focus):profile.slice(0,5);
 return <section className="discoveries">
  <header><h3><Sparkles/>{personal?'根据你的书架':'从当前分类里挑选'}</h3>
   <button aria-label="关闭推荐" onClick={()=>go({...r,recommend:false},false)}><X/></button></header>
  {personal&&<Status state={state}>
   {profile.length?<><p>来自最近收藏或更新的 {seeds.length} 部作品，已跳过弃作和不感兴趣的作品。点标签可单独推荐。</p>
    <div className="profiletags"><button onClick={()=>select('')} aria-pressed={!focus}>综合偏好</button>
    {profile.map(t=><button aria-pressed={focus===t.id} key={t.id} onClick={()=>select(focus===t.id?'':t.id)}>{t.name} <small>×{t.count}</small></button>)}</div></>
    :<p>{seeds.length?'未找到可用的非剧透题材标签。':'先把喜欢的作品加入书架，再来获取推荐。'} <button onClick={()=>nav('tags')}>去分类挑选</button></p>}
  </Status>}
  {(!personal||included.length>0)&&<Candidates key={personal?focus:JSON.stringify([r.q,r.f])} profile={included}/>}
 </section>
}
function Candidates({profile}){
 const {r,shelf}=useApp(),[batch,change]=useState(0);
 const personal=r.page==='shelf',size=personal?5:3;
 const query=personal?{f:{tags:Object.fromEntries(profile.map(t=>[t.id,1])),any:true,strength:'1',spoiler:'0'}}:r;
 const [p,setPage]=useState(1);
 const state=useData(recQuery(query,p)),rows=state.data?.results||[];
 const picks=rankMatches(rows,shelf,profile);
 // Mix developers within each set while keeping the best match first.
 const pool=[],later=[],seen=new Set();
 for(const b of picks){
  const id=b.developers?.[0]?.id;
  if(id&&seen.has(id))later.push(b);else{pool.push(b);seen.add(id)}
 }
 pool.push(...later);
 const count=Math.max(1,Math.ceil(pool.length/size));
 const offset=Math.min(batch,count-1)*size;
 const shown=pool.slice(offset,offset+size);
 const more=state.data?.more;
 function next(){
  if(offset+size<pool.length)change(batch+1);
  else{setPage(more?p+1:1);change(0)}
 }
 const positives=Object.keys(r.f?.tags||{}).filter(id=>r.f.tags[id]===1);
 function reason(b){
  const explanation=personal?b.matches:!r.f?.any?positives:positives.filter(id=>b.tags?.some(t=>t.id===id&&!t.spoiler&&!t.lie));
  const ids=explanation.length?explanation:b.matches;
  const names=ids.slice(0,2).map(id=>tags[id]||r.f?.tagNames?.[id]||b.tags?.find(t=>t.id===id)?.name).filter(Boolean);
  return names.join(' · ')||'符合当前条件';
 }
 return <>
  <div className="recintro"><small>{personal?'按标签匹配度和口碑排序':'保留已应用的筛选，优先展示不同制作商'} · 已排除书架作品</small>
  <button className="newset" onClick={next} disabled={!!state.loading||(!more&&count===1&&p===1)}><RefreshCw/>换一批</button></div>
  <Status state={{...state,data:undefined}}>
  {shown.length?<div className="recgrid" key={p+'-'+batch}>{shown.map(b=><div key={b.id}><Book b={b}/><div className="why" title={reason(b)}>{reason(b)}</div></div>)}</div>
   :<p>这批没有未收藏的匹配作品。{more?'点「换一批」继续查找。':'试试放宽条件或更换标签。'}</p>}
  </Status>
 </>
}
