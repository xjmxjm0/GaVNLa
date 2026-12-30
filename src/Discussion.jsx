import React,{useEffect,useState,useRef} from 'react';
import {ArrowLeft,MessagesSquare,PenLine,MessageCircle,ChevronRight,Clock,Eye,EyeOff,Quote,BookOpen} from 'lucide-react';
import {useData} from './api.js';
import {useApp,Translation,AutoText,Status,External,Pager} from './ui.jsx';

export function topicId(text){
 const parts=text.trim().match(/^(?:https?:\/\/vndb\.org\/)?([tw][1-9]\d{0,8})(?:\.(\d+)|\/(\d+))?\/?(?:[?#].*)?$/i);
 if(parts)return {topic:parts[1].toLowerCase(),floor:Number(parts[2])||undefined,tp:Number(parts[3])||undefined};
}
function PublicPage({state,children}){
 if(state.loading)return <div role="status" className="loadingpage">
  <span><BookOpen/>正在读取公开页面…</span><div className="waiting">{[0,1,2,3].map(i=><div key={i}><span/><i/><i/></div>)}</div></div>;
 return <Status state={state}>{children}</Status>
}
function Credit({author,date,score,children}){
 return <header className="postcredit"><span className="postavatar">{author?.slice(0,1).toUpperCase()||'V'}</span>
 <b>{author||'匿名用户'}</b><time>{date}</time>{score&&<strong className="reviewscore">{score.includes('/')?score:score+'/10'}</strong>}{children}</header>;
}
function Prose({body,links}){
 const {prefs,r,go,open}=useApp(),[show,expand]=useState(false);
 if(!body)return null;
 const hidden=/\[spoiler\]/i.test(body)&&!prefs.spoilers;
 return <>{hidden&&<button className="revealspoiler" onClick={()=>expand(!show)}>{show?<EyeOff/>:<Eye/>}{show?'隐藏本条剧透':'显示本条剧透'}</button>}
 <Translation key={String(show)} content={body} showSpoilers={show||prefs.spoilers}/>
 {!!links?.length&&<div className="postlinks"><small>文中提及</small>{links.map(({id})=><button key={id} onClick={()=>{
   if(id.startsWith('v'))open(id);
   else{
    const to=topicId(id);
    if(to?.topic===r.topic){
     const el=document.querySelector('[data-floor="'+(to.floor||1)+'"]');
     if(el){el.scrollIntoView({block:'start'});return}
    }
    if(to)go({...r,...to},false);
   }
  }}>{id}</button>)}</div>}
 </>
}
function Thread({inNovel,digest}){
 const {r,go}=useApp(),root=useRef(null),review=r.topic.startsWith('w');
 const state=useData({kind:'read',body:{type:'thread',id:r.topic,page:r.tp||1,post:r.floor}});
 const data=state.data;
 function back(){
  if(window.history.state?.reader)window.history.back();
  else go({...r,topic:undefined,floor:undefined,tp:undefined},false,true);
 }
 useEffect(()=>{
  if(!data)return;
  const target=root.current?.querySelector('[data-current=true]')||root.current;
  const timer=setTimeout(()=>target?.scrollIntoView({block:'start'}),90);
  return()=>clearTimeout(timer);
 },[data,r.floor]);
 const page=data?.page||1;
 const replyUrl=r.topic+(data?.pages>1?'/'+data.pages:'')+'#last';
 const jump=tp=>go({...r,tp,floor:undefined},false,true);
 return <section className="reader threadview" ref={root}>
  <div className="readbar"><button data-reader-back onClick={back}><ArrowLeft/>{review?'返回评论':inNovel?'返回主题':'返回讨论区'}</button>
   <External id={replyUrl} label={review?'去原站评论':'去原站回帖'}/></div>
  {state.error&&!!digest?.length&&<section className="feed-digest">
   <h2 className="threadtitle"><AutoText content={digest[0].title}/></h2>
   <small>以下是订阅中可用的摘要，可能缺少楼层或部分正文。</small>
   {digest.map(p=><article className="threadpost" key={p.id}>
    <Credit author={p.author} date={p.date?.slice(0,10)}><span className="floornum">#{p.num||1}</span></Credit>
    <Prose body={p.text}/>
   </article>)}
  </section>}
  <PublicPage state={state}>{data&&<>
   <h2 className="threadtitle"><AutoText content={data.title}/></h2>
   <div className="threadmeta"><MessagesSquare/>{r.topic} · 第 {page} / {data.pages} 页
   {page>1&&<button onClick={()=>jump(1)}>回到首楼</button>}</div>
   {data.review&&page===1&&<article className="fullreviewtext"><Credit {...data.review}/><Prose body={data.review.text} links={data.review.links}/></article>}
   {data.review&&<h3 className="replyhead">评论下的回复</h3>}
   {data.posts.map(post=><article key={post.num} className="threadpost" data-current={r.floor===post.num} data-floor={post.num}>
    <Credit {...post}><span className="floornum">{!review&&post.num===1?'楼主 · ':''}#{post.num}</span></Credit>
    {post.deleted?<small>此楼已被删除</small>:<Prose body={post.text} links={post.links}/>}
   </article>)}
   {!data.posts.length&&<p>还没有公开回复。</p>}
   <Pager p={page} more={data.more} total={data.pages} change={jump}/>
   <div className="readbar tail"><button onClick={back}><ArrowLeft/>返回列表</button><External id={replyUrl} label="去原站回复"/></div>
  </>}</PublicPage>
 </section>
}
export function ForumThread({digest}){
 const {r}=useApp();
 return <Thread key={r.topic} digest={digest}/>
}
const lengths={Short:'短评',Medium:'中评',Long:'长评'};
function Reviews({id}){
 const {r,go}=useApp(),[filter,set]=useState(''),[q,type]=useState('');
 const state=useData({kind:'read',body:{type:'reviews',id}});
 const matches=(state.data?.items||[]).filter(v=>(!filter||filter===v.length)&&(!q.trim()||v.author.toLowerCase().includes(q.trim().toLowerCase())));
 const p=r.rp||1;
 function reset(){if(p!==1)go({...r,rp:1},false,true)}
 return <PublicPage state={state}>
  <div className="reviewfilter">
   {Object.entries({'':'全部',...lengths}).map(([k,label])=><button key={k} onClick={()=>{set(k);reset()}} aria-pressed={filter===k}>{label} {state.data?.items.filter(v=>!k||v.length===k).length}</button>)}
   <input type="search" placeholder="按作者查找" aria-label="查找评论作者" value={q} onChange={e=>{type(e.target.value);reset()}}/></div>
  {!matches.length&&<div className="hint">没有匹配的公开评论。</div>}
  {matches.slice((p-1)*10,p*10).map(v=><article key={v.id} className="reviewcard">
   <Credit {...v}><small>{lengths[v.length]||'评论'}</small></Credit>
   <Prose body={v.text}/>
   <button className="readmore" data-read-id={v.id} onClick={()=>go({...r,topic:v.id},false)}><MessageCircle/>{v.truncated?'阅读全文 · ':''}{v.comments} 条回复<ChevronRight/></button>
  </article>)}
  <Pager p={p} more={matches.length>p*10} total={Math.ceil(matches.length/10)} change={rp=>go({...r,rp},true,true)}/>
 </PublicPage>
}
export function Board({id,query=''}){
 const {r,go}=useApp(),page=r.bp||1;
 const state=useData({kind:'read',body:{type:'board',id,page}});
 const items=state.data?.items.filter(v=>[v.title,v.author,v.id].join(' ').toLowerCase().includes(query.trim().toLowerCase()))||[];
 return <PublicPage state={state}>
  {!items.length&&<div className="hint">{query?'本页没有匹配的讨论。':'还没有公开的讨论主题。'}</div>}
  {items.map(v=><article className="topicrow" key={v.id}>
   <button data-read-id={v.id} onClick={()=>go({...r,topic:v.id},false)}><b><AutoText content={v.title}/></b>
    <small>{v.author} · {v.id}　{v.comments} 条回复</small></button>
   <button className="lastreply" onClick={()=>go({...r,topic:v.id,floor:v.last||undefined},false)} title="跳到最新一楼"><Clock/>{v.date||'最新回复'}<ChevronRight/></button>
  </article>)}
  <Pager p={page} total={state.data?.pages} more={state.data?.more} change={bp=>go({...r,bp},true,true)}/>
 </PublicPage>
}
export function NovelDiscussion({id}){
 const {r,go}=useApp(),board=r.discuss==='board';
 if(r.topic)return <Thread key={r.topic} inNovel/>;
 return <section className="workdiscussion">
  <div className="readbar">
   <button data-mode="reviews" aria-pressed={!board} onClick={()=>go({...r,discuss:undefined},false,true)}><Quote/>作品评论</button>
   <button data-mode="board" aria-pressed={board} onClick={()=>go({...r,discuss:'board'},false,true)}><MessagesSquare/>讨论主题</button>
   <External id={board?'t/'+id+'/new':id+'/addreview'} label={board?'去原站发帖':'去原站写评论'}/>
  </div>
  <p className="readingnote">来自 VNDB 的公开内容，未标注的文字也可能含有剧透。</p>
  {board?<Board id={id}/>:<Reviews id={id}/>}
 </section>
}
