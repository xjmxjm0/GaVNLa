import React,{useState} from 'react';
import {Grid2X2,List,ArrowUpDown,SlidersHorizontal,Shuffle,Search,X} from 'lucide-react';
import {useData} from './api.js';
import {queryFor,chinese,tags,duration} from './domain.mjs';
import {useApp,useReveal,bookTitle,Cover,Grid,Status,Pager,Quick,Mark,Rating,number} from './ui.jsx';
import {score} from './domain.mjs';
import {Filters,Conditions,applied} from './Filters.jsx';
import {RecommendButton,Recommendations} from './Recommendations.jsx';
import {Heart,Sparkles,Orbit,GraduationCap,Drama,Smile,Ghost,Trophy,Flame,LayoutGrid} from 'lucide-react';
import {PhoneBrowse,PhoneResults} from '../android/Phone.jsx';
const phone=typeof __PHONE__!=='undefined'&&__PHONE__;
const genres=[Heart,Search,Sparkles,Orbit,GraduationCap,Drama,Smile,Ghost];
const symbols={top:Trophy,hot:Flame,tags:LayoutGrid,search:Search};
const headings={hot:'热门作品',top:'作品排行榜',search:'高级搜索',tags:'分类浏览'};
function GenreCard({v,choose,active}){
 const {open,prefs}=useApp(),[reveal,toggle]=useReveal(v);
 return <article className={'genrerow'+(active?' selected':'')} onMouseEnter={()=>{if(prefs.hover)choose(v.id)}}>
  <button className="genrelink" data-open={v.id} title={bookTitle(v)} onFocus={()=>choose(v.id)} onClick={()=>open(v.id)}>
   <span className="genrecover"><Cover b={v} reveal={reveal}/></span>
   <span className="genretext"><strong>{bookTitle(v)}</strong>
    <small>{v.developers?.[0]?.name||v.title}</small>
    <small>{v.released?.slice(0,4)||'未定'} · {duration(v)}</small>
    <span><Rating b={v}/>{chinese(v)&&<i className="cnflag">中文</i>}</span>
   </span>
  </button>{toggle}<Mark b={v}/>
 </article>
}
function Waiting(){
 return <div className="waiting" role="status" aria-label="正在读取 VNDB">
  {Array.from({length:6},(_,i)=><div key={i}><span/><i/><i/></div>)}
 </div>
}
export default function Browse(){
 const {r,go,open,prefs,setup}=useApp();
 const [show,drawer]=useState(phone&&!!r.drawer),[chosen,choose]=useState(''),f=r.f||{},p=r.p||1;
 const query=queryFor({...r,limit:prefs.per});
 const state=useData(query),data=state.data,rows=data?.results||[];
 const b=rows.find(x=>x.id===chosen)||rows[0];
 const sort=query.body.sort,page=r.page,start=(p-1)*prefs.per,Symbol=symbols[page];
 function edit(delta,up=false){choose('');go({...r,drawer:undefined,p:1,...delta},up)}
 function change(f){edit({f})}
 const sortOptions={...r.q&&!/^v\d+$/i.test(r.q)?{searchrank:'相关度'}:{},rating:'综合评分',votecount:'人气票数',released:'首发日期',title:'名称',id:'收录顺序'};
 return <div className={'database '+(prefs.grid?'asgrid':'')+(!prefs.quick?' noquick':'')}>
 <Filters f={f} change={change} show={show} setShow={drawer}/>
 <section className="midcol">
 {phone&&<PhoneBrowse {...{page,sort,f,drawer,change,edit,rows,sortOptions}} total={data?.count}/>}
 <div className="boardtitle"><h1><Symbol/>{headings[page]}</h1><span>{data?number(data.count)+' 部作品':''}</span>
 <button className="openfilters" onClick={()=>drawer(true)}><SlidersHorizontal/>筛选 {applied(f).length||''}</button>
 {page==='tags'?<RecommendButton source="tags"/>:<button disabled={!rows.length} title="从当前页随机选一部" onClick={()=>open(rows[Math.floor(Math.random()*rows.length)].id)}><Shuffle/>本页随机</button>}</div>
 {page==='hot'&&<div className="periods">{[[0,'全部'],[30,'近 30 天'],[90,'近 90 天'],[365,'近一年']].map(([days,t])=><button key={t} aria-pressed={Number(f.period||0)===days} onClick={()=>change({...f,period:days||undefined})}>{t}</button>)}<small>按首发时间限定，票数为累计值</small></div>}
 {page==='tags'&&<div className="genregrid">{Object.entries(tags).slice(0,8).map(([id,t],i)=>{
  const Icon=genres[i];
  return <button key={id} data-genre={id} aria-pressed={f.tags?.[id]===1} onClick={()=>{const tags={...f.tags};if(tags[id]===1)delete tags[id];else tags[id]=1;change({...f,tags})}}><Icon/>{t}</button>
 })}</div>}
 {r.q&&<div className="queryline"><Search/> {r.q}<button onClick={()=>edit({q:'',sort:''})} aria-label="清除关键词"><X/></button></div>}
 <Conditions f={f} change={change}/>
 {page==='tags'&&r.recommend&&<Recommendations/>}
 <div className="boardsorts">
 {Object.entries(sortOptions).slice(0,3).map(([k,v])=><button key={k} aria-pressed={sort===k} onClick={()=>edit({sort:k,asc:sort===k?!r.asc:false})}>{v}{sort===k?(query.body.reverse?' ↓':' ↑'):''}</button>)}
 <select aria-label="排序依据" value={sort} onChange={e=>edit({sort:e.target.value,asc:false})}>{Object.entries(sortOptions).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select>
 <button title="反转排序" aria-label="反转排序" onClick={()=>edit({asc:!r.asc})}><ArrowUpDown/></button>
 <button aria-label="切换封面和列表" title="切换封面和列表" onClick={()=>setup({grid:!prefs.grid})}>{prefs.grid?<List/>:<Grid2X2/>}</button></div>
 {state.loading?<Waiting/>:<Status state={state}>
 {prefs.grid?<div className="resultsgrid"><Grid rows={rows} start={page==='tags'?0:start+1}/></div>:
 page==='tags'?<div className="genreresults">{rows.map(v=><GenreCard key={v.id} v={v} choose={choose} active={v.id===b?.id&&prefs.quick}/>)}</div>:phone?<PhoneResults {...{rows,start,page}}/>:<>
 <div className="tablehead rankline"><span>#</span><span>作品名称</span><span className="when">发行日期</span><span className="votes">投票数</span><span>评分</span><span/></div>
 {rows.map((v,i)=><div key={v.id} className={'rankline rankrow '+(v.id===b?.id?'isrow':'')} onMouseEnter={()=>{if(prefs.hover)choose(v.id)}}>
 <span className="ranknum">{page==='top'&&start+i<3?<b className={'medal place'+(start+i+1)}>{start+i+1}</b>:String(start+i+1).padStart(2,'0')}</span>
 <button className="titlecell" data-open={v.id} title={bookTitle(v)+' · 查看详情'} onFocus={()=>choose(v.id)} onClick={()=>open(v.id)}>
 <Cover b={v}/><span><strong>{bookTitle(v)}</strong><small>{chinese(v)&&<i className="cnflag">中</i>}{v.developers?.[0]?.name||v.title}</small></span></button>
 <span className="when">{v.released?.replaceAll('-','.')||'未定'}</span><span className="votes">{number(v.votecount)}</span><b className="grades">{score(v.rating)}</b><Mark b={v}/></div>)}</>}
 <Pager p={p} total={Math.ceil((data?.count||0)/prefs.per)} more={data?.more} change={i=>edit({p:i},true)}/>
 </Status>}
 {data&&!rows.length&&<button className="wide-link" onClick={()=>go({page})}>重置查询</button>}
 </section>
 {!phone&&prefs.quick&&!prefs.grid&&<aside className="quickinfo" key={b?.id} tabIndex={0} aria-label="作品速览"><Quick b={b}/></aside>}
 </div>
}
