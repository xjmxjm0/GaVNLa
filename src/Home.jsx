import React,{useEffect,useState} from 'react';
import {Heart,Search,Sparkles,Orbit,GraduationCap,Drama,Smile,Ghost,Flame,BookOpen,ChevronLeft,ChevronRight,Shapes,RefreshCw,Bookmark,Dices} from 'lucide-react';
import {load,useData} from './api.js';
import {queryFor,tags,duration,chinese,platforms} from './domain.mjs';
import {copy,fallback} from './editorial.js';
import {useApp,Grid,Rating,Mark,bookTitle,Status,number} from './ui.jsx';
import {PhoneDaily} from '../android/Phone.jsx';
import {coverURL} from './useDaily.js';
const icons=[Heart,Search,Sparkles,Orbit,GraduationCap,Drama,Smile,Ghost];
const localTitles=new Map(fallback.map(b=>[b.id,b.title]));
const headline=b=>localTitles.get(b.id)||bookTitle(b);

function Jacket({b,pos,choose}){
 const {daily}=useApp();
 const [failed,fail]=useState('');
 const [width,height]=b.image?.dims||[b.id==='v562'?366:180,256];
 const thumb=coverURL(b);
 const full=b.image?.url||thumb;
 const src=failed===full?thumb:failed===thumb||pos==='front'?full:thumb;
 function missing(){
  if(failed||thumb===full)daily.pictureFailed();
  else fail(src);
 }
 return <button className={'jacket '+(width>height?'landscape':'')} data-cover={b.id} data-pos={pos}
   aria-label={(pos==='front'?'查看详情 ':'切换到 ')+headline(b)} title={headline(b)} onClick={choose}>
  <span><img src={src} alt={headline(b)+'封面'} draggable="false" onError={missing}/></span>
 </button>
}

function DailyCover(){
 const {daily,open,wall,background}=useApp();
 const {date,stack,feature,select,redraw,pending}=daily;
 const b=stack[feature],name=headline(b);
 const original=[b.alttitle,b.title].find(t=>t&&t.toLowerCase()!==name.toLowerCase());
 const week='日一二三四五六'[new Date(date+'T12:00:00').getDay()];
 const shift=n=>select(stack[(feature+n+stack.length)%stack.length].id);
 const topics=[...(chinese(b)?['有中文版']:[]),...(b.themes||[])];
 if(topics.length<2&&b.platforms?.length)topics.push(...b.platforms.map(p=>platforms[p]).filter(Boolean).slice(0,2));
 return <section className="ao-banner daily" aria-label="每日封面" data-date={date} data-bg={background}>
  <div className="heroart" aria-hidden="true">{wall&&<img className="scene" key={wall} alt="" src={wall}/>}</div>
  <div className="featurecopy">
   <div className="labelmini"><Bookmark/>每日封面<i/><time dateTime={date}>{date.slice(5).replace('-','.')}　周{week}</time>
    <button onClick={redraw} disabled={pending} aria-label="重新抽取今日封面" title="从 VNDB 重新抽取今天的封面">
     {pending?<RefreshCw className="spin"/>:<Dices/>}{pending?'抽取中':'重抽'}</button>
   </div>
   <div className="dailytext" key={b.id} aria-live="polite">
    <h1 className={name.length>22?'long':name.length>12?'medium':''}>{name}</h1>
    {original&&<div className="subtitle">{original}</div>}
    <div className="metaline"><Rating b={b}/>{[b.developers?.[0]?.name,b.released?.slice(0,4),duration(b)].map((v,i)=>v&&<span key={i}>{v}{i===1?' 年':''}</span>)}</div>
    {copy[b.id]?<p>{copy[b.id]}</p>:<div className="daytopics">{topics.slice(0,5).map(t=><span key={t}>{t}</span>)}</div>}
   </div>
   <div className="featureactions"><button className="mainact" data-open={b.id} onClick={()=>open(b.id)}><BookOpen/>查看详情</button><Mark b={b} full/></div>
  </div>
  <div className="bookdisplay">
   <div className="coverstage">
    {stack.map((v,i)=><Jacket key={v.id} b={v} pos={['front','right','left'][(i-feature+3)%3]} choose={()=>i===feature?open(v.id):select(v.id)}/>)}
   </div>
   <div className="editionnav">
    <button aria-label="上一部封面" onClick={()=>shift(-1)}><ChevronLeft/></button>
    <div className="issuecount"><b>0{feature+1}</b><i><span style={{transform:'translateX('+feature*100+'%)'}}/></i>03</div>
    <button aria-label="下一部封面" onClick={()=>shift(1)}><ChevronRight/></button>
   </div>
  </div>
 </section>
}
// Keep the exact order of shuffled cards for this tab when returning from a detail.
let front={};
export default function Home(){
 const {night,prefs,go,daily,nav,toast}=useApp();
 const previous=front.date===daily.date?front:{};
 const [offset,move]=useState(previous.offset||0),[type,select]=useState(previous.type||'picks');
 const [batches,setBatches]=useState(previous.batches||{}),[busy,spin]=useState(false);
 useEffect(()=>{front={date:daily.date,offset,type,batches}},[daily.date,offset,type,batches]);
 const stats=useData(daily.live?{kind:'stats'}:null);
 const batch=batches[type];
 const extra=useData(type==='picks'||batch?null:queryFor({page:type,limit:24,sort:type==='fresh'?'released':undefined,f:type==='fresh'?{period:90}:{}}));
 const rows=batch?.rows||(type==='picks'?daily.picks:extra.data?.results||[]);
 const phone=typeof __PHONE__!=='undefined'&&__PHONE__;
 const count=night&&!phone?7:6;
 const shown=[...rows.slice(offset),...rows.slice(0,offset)].slice(0,count);
 async function refresh(){
  spin(true);
  try{
   const p=(batch?.page??(type==='picks'?Math.floor(Math.random()*12):1))%32+1;
   const q=queryFor({page:type==='picks'?'hot':type,limit:24,p,sort:type==='fresh'?'released':undefined,f:type==='fresh'?{period:90}:type==='picks'?{lo:'7'}:{}});
   const data=await load(q);
   const available=data.results.filter(v=>!shown.some(s=>s.id===v.id)&&!daily.stack.some(s=>s.id===v.id));
   if(!available.length){setBatches(old=>({...old,[type]:undefined}));move(0);toast('已经到最后一批，回到开头');return}
   if(type==='picks')for(let i=available.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [available[i],available[j]]=[available[j],available[i]];
   }
   setBatches(old=>({...old,[type]:{page:p,rows:available}}));
   move(0);
  }catch(e){toast(e.message)}finally{spin(false)}
 }
 const advance=n=>move(o=>(o+rows.length+n*count)%rows.length);
 return <>
 {phone?<PhoneDaily/>:<DailyCover/>}
 <section className="aoshelf"><div className="shelftitle"><h2>{night?<Sparkles/>:<Flame/>}热门精选</h2>
 <div className="subnav">{[['picks','精选'],['hot','人气'],['top','高分'],['fresh','新作']].map(([key,v])=><button className="navitem" aria-pressed={type===key} key={key} onClick={()=>{move(0);select(key)}}>{v}</button>)}</div>
 <div className="arrows"><button className="refreshpicks" aria-label="刷新热门精选" title="从 VNDB 换一批新作品" onClick={refresh} disabled={busy||extra.loading}><RefreshCw className={busy?'spin':''}/><span>换一批</span></button>
 <button aria-label="上一组" disabled={busy||!rows.length} onClick={()=>advance(-1)}><ChevronLeft/></button><button aria-label="下一组" disabled={busy||!rows.length} onClick={()=>advance(1)}><ChevronRight/></button></div></div>
 {daily.error&&type==='picks'&&!batch&&<div className="warn">暂时未能抽取在线封面，正在展示本地精选。<button onClick={daily.redraw} disabled={daily.pending}>重新加载</button></div>}
 <Status state={extra}><Grid key={type+':'+batch?.page+':'+offset} rows={shown} front/></Status>
 {phone&&rows.length>count&&<div className="ph-pick-pages">
  <button disabled={busy} onClick={()=>advance(-1)}><ChevronLeft/>上一组</button>
  <button disabled={busy} onClick={()=>advance(1)}>下一组<ChevronRight/></button>
 </div>}</section>
 {prefs.categories&&<section className="quick"><div className="shelftitle"><h2><Shapes/>分类速览</h2><button onClick={()=>nav('tags')}>全部分类<ChevronRight/></button></div>
 <div className="categories">{Object.entries(tags).slice(0,8).map(([id,n],i)=>{const Icon=icons[i];return <button key={id} onClick={()=>go({page:'tags',f:{tags:{[id]:1}}})}><Icon/>{n}</button>})}</div></section>}
 <div className="sourcefoot" data-connected={daily.live?'yes':'no'}>{daily.live?'VNDB · 今日随机精选':daily.error?'本地备用数据':'正在连接 VNDB'}{stats.data?' · '+number(stats.data.vn)+' 部作品 · '+number(stats.data.releases)+' 个发行版':''}<button onClick={()=>nav('library')}>浏览资料库<ChevronRight/></button></div>
 </>;
}
