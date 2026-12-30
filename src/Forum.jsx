import React,{useMemo,useState} from 'react';
import {MessagesSquare,Bookmark,BookmarkCheck,RefreshCw,MessageCircle,ArrowUpRight,Newspaper} from 'lucide-react';
import {persistent,useData} from './api.js';
import {useApp,Translation,AutoText,Status,External} from './ui.jsx';
import {threadDigest} from './read-public.mjs';
import {Board,ForumThread,topicId} from './Discussion.jsx';

const feeds={posts:'最新讨论',boards:'全部主题',announcements:'站务公告',saved:'我的收藏'};
const boards={all:'全部板块',ge:'综合讨论',v:'视觉小说',db:'VNDB 站务',p:'制作商',an:'公告',u:'用户'};
function summaryText(str){
 // Parse feed markup only as text. No remote HTML or embedded images enter the page.
 const entities={amp:'&',gt:'>',lt:'<',quot:'"',apos:"'",nbsp:' '};
 return str.replace(/<(?:br\b[^>]*|\/p)>/gi,'\n').replace(/<[^>]*>/g,'')
  .replace(/&(#x[\da-f]+|#\d+|\w+);/gi,(raw,k)=>{
   if(k[0]!=='#')return Object.hasOwn(entities,k)?entities[k]:raw;
   const code=k[1]==='x'?parseInt(k.slice(2),16):Number(k.slice(1));
   return code>=0&&code<=0x10ffff?String.fromCodePoint(code):raw;
  }).replace(/\n{3,}/g,'\n\n').trim();
}
function entries(xml){
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.querySelector('parsererror')||doc.documentElement.localName!=='feed')return null;
 return Array.from(doc.querySelectorAll('entry'),entry=>{
  const get=k=>entry.querySelector(k)?.textContent.trim()||'';
  const link=get('id').match(/^https:\/\/vndb\.org\/(t\d+)(?:\.(\d+))?$/);
  if(!link)return null;
  const [,thread,num]=link;
  return {id:thread+(num?'.'+num:''),thread,num,title:get('title').replace(/\s*\(#\d+\)$/,''),
   text:summaryText(get('summary')||get('content')),author:get('author name'),date:get('published')||get('updated')};
 }).filter(Boolean);
}
const date=iso=>new Date(iso).toLocaleString('zh-CN',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'});
function Post({post,marked,onToggle}){
 const [expanded,expand]=useState(false);
 const {r,go}=useApp();
 const read=(floor)=>go({...r,topic:post.thread,floor},true);
 return <article className="postcard">
  <header><span className="postavatar">{post.author.slice(0,1).toUpperCase()||'V'}</span>
  <b>{post.author||'VNDB'}</b><time dateTime={post.date}>{date(post.date)}</time>
  <button className="savepost" aria-pressed={marked} aria-label={marked?'取消收藏帖子':'收藏帖子'} title={marked?'取消收藏帖子':'收藏帖子'} onClick={onToggle}>{marked?<BookmarkCheck/>:<Bookmark/>}</button></header>
  <h2><button className="posttitle" data-read-id={post.thread} onClick={()=>read()}><AutoText content={post.title}/></button></h2>
  {post.text&&<div className={expanded?'posttext expanded':post.text.length>260?'posttext clipped':'posttext'}><Translation content={post.text}/></div>}
  <footer>{post.text.length>260&&<button onClick={()=>expand(!expanded)}>{expanded?'收起摘要':'展开摘要'}</button>}
   <button onClick={()=>read(Number(post.num)||undefined)}><MessageCircle/>{post.thread}{post.num?' · 跳到 #'+post.num:''}</button>
   <button className="readmore" onClick={()=>read()}>阅读原帖与回复</button>
   <External id={post.thread+'#last'} label="去原站回帖"/></footer>
 </article>
}
export default function Forum(){
 const {r,go,toast}=useApp();
 const [saved,save]=persistent('posts',[]),[input,type]=useState('');
 const feed=Object.hasOwn(feeds,r.feed)?r.feed:'posts',local=feed==='saved',browse=feed==='boards';
 const board=Object.hasOwn(boards,r.board)?r.board:'all',target=topicId(input);
 const state=useData(local||browse||r.topic&&!window.gaAndroid?null:{kind:'forum',body:{feed}});
 const records=useMemo(()=>state.data?entries(state.data.xml):[],[state.data]);
 const rows=(local?saved:records||[]).filter(p=>[p.title,p.author,p.text,p.id].join(' ').toLowerCase().includes(input.trim().toLowerCase()));
 function toggle(p,marked){
  save(old=>marked?old.filter(v=>v.id!==p.id):[p,...old]);
  toast(marked?'已取消收藏':'帖子摘要已保存在本机');
 }
 if(r.topic)return <section className="sheet forum"><ForumThread digest={window.gaAndroid?threadDigest(local?saved:records,r.topic):[]}/></section>;
 return <section className="sheet forum">
  <div className="sheettitle"><h1><MessagesSquare/>讨论区</h1>
   <External id={'t/'+(browse&&board==='db'?'db':'ge')+'/new'} label="去原站发帖"/></div>
  <div className="forumtools"><div className="tabs">{Object.entries(feeds).map(([key,text])=><button key={key} data-feed={key} aria-pressed={feed===key} onClick={()=>{type('');go({page:'forum',feed:key},false)}}>{text}{key==='saved'&&saved.length?' '+saved.length:''}</button>)}</div>
   <input type="search" placeholder="本页搜索 / 输入 t 或 w 编号" value={input} onChange={e=>type(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&target)go({...r,...target})}} aria-label="搜索帖子"/>
   {!local&&!browse&&<button className="reloadposts" disabled={state.loading} onClick={state.again} title="刷新订阅" aria-label="刷新订阅"><RefreshCw className={state.loading?'spin':''}/></button>}</div>
  {target&&<button className="readmore" data-read-id={target.topic} onClick={()=>go({...r,...target})}>在本地打开 {input}</button>}
  <div className="feednote"><Newspaper/>{local?'收藏的是公开摘要，点击标题可重新读取完整讨论。':'点击标题阅读完整讨论，楼层可能包含剧透。'}
  {!local&&state.data&&<time>读取于 {date(state.data.received)} · 缓存 30 秒</time>}</div>
  {browse?<><div className="reviewfilter">{Object.entries(boards).map(([id,name])=><button key={id} aria-pressed={board===id} onClick={()=>go({...r,board:id,bp:1},false)}>{name}</button>)}</div>
   <Board id={board} query={input}/></>:<Status state={records===null?{...state,error:'订阅格式异常，请稍后重试。'}:state}>
   <div className="postlist">{rows.map(p=>{
    const marked=saved.some(a=>a.id===p.id);
    return <Post key={p.id} post={p} marked={marked} onToggle={()=>toggle(p,marked)}/>;
   })}</div>
   {!rows.length&&<div className="hint">{input?'本栏没有匹配的帖子。':local?'点击帖子的书签图标，在这里保存摘要。':'暂时没有公开摘要。'}</div>}
  </Status>}
 </section>
}
