import React,{useState} from 'react';
import {CalendarDays,LibraryBig,Search,ChevronLeft,ChevronRight,ChevronRight as Next,BookOpen} from 'lucide-react';
import {entities,directory,calendar,tags,today,asList,languages,platforms,roles,plain,score} from './domain.mjs';
import {useApp,Cover,Pager,Status,number,bookTitle,Grid} from './ui.jsx';
import {useData} from './api.js';
import {ProducerHit,OfflineProducers} from './ProducerRelations.jsx';
export function Relations({rows,role=false}){
 const {open,prefs}=useApp();
 return <div className="linkcloud">{rows.filter(x=>x.id&&(!x.spoiler||prefs.spoilers)).map((x,i)=><button key={x.id+'-'+i} onClick={()=>open(x.id)}>{bookTitle(x)}{role&&x.role?' · '+(roles[x.role]||x.role):''}</button>)}</div>
}
export function ResultRows({state,kind,p=1,change}){
 const {open,prefs}=useApp();
 const {data}=state;
 return <Status state={state}>{kind==='vn'?<Grid rows={data?.results||[]}/>:<div className="entitylist">
 {data?.results?.map(b=>{
  const names=b.languages?.map(x=>(languages[x.lang]||x.lang)+(x.mtl?'（机翻）':'')).join(' / ');
  const meta={
   release:[b.released,names,asList(b.platforms,platforms),b.official?'官方':'非官方',b.patch?'补丁':'',[...new Set((b.vns||[]).map(v=>({complete:'完整版',partial:'部分版',trial:'试玩版'})[v.rtype]))].join(' / '),b.minage===0?'全年龄':b.minage!=null?b.minage+'+':''],
   character:[b.name,...(b.vns||[]).filter(v=>!v.spoiler||prefs.spoilers).slice(0,2).map(v=>v.title)],
   producer:[b.name,languages[b.lang]||b.lang,{co:'公司',in:'个人',ng:'团体'}[b.type]||b.type],
   staff:[b.name,languages[b.lang]||b.lang,b.ismain?'主名':'别名'],
   tag:[b.name,{cont:'内容',tech:'技术',ero:'成人内容'}[b.category],number(b.vn_count)+' 部作品'],
   trait:[b.group_name,number(b.char_count)+' 位角色'],quote:[b.vn?.title,b.character?.original||b.character?.name]
  }[kind];
  const label=kind==='quote'?plain(b.quote,prefs.spoilers):bookTitle(b);
  const row=<button key={b.aid||b.id} className="entityrow" data-open={b.id} onClick={()=>open(b.id)}>
   {kind==='character'&&<span className="characterpic"><Cover b={b}/></span>}
   <span><strong>{label}</strong><small>{[b.id,...meta].filter(v=>v&&v!==label).join('　·　')}</small></span><Next/></button>;
  return kind==='producer'?<ProducerHit key={b.id} id={b.id}>{row}</ProducerHit>:row;
 })}
 </div>}
 <Pager change={change} p={p} more={data?.more}/></Status>;
}
export function Linked({kind,filters,heading}){
 const [p,set]=useState(1);
 const state=useData(directory(kind,'',p,filters,18));
 return <section className="linked"><h2>{heading}</h2><ResultRows {...{state,kind,p,change:set}}/></section>
}
export default function Library(){
 const {r,go}=useApp(),date=r.page==='date',p=r.p||1;
 const kind=date?'release':Object.hasOwn(entities,r.kind)?r.kind:'character';
 const month=r.month||today().slice(0,7);
 const offline=!!globalThis.gaAndroid&&!date&&r.kind==='relations';
 const state=useData(offline?null:date?calendar(month,p,r.lang,r.platform):directory(kind,r.q||'',p));
 const jump=n=>{const [y,m]=month.split('-').map(Number);go({...r,month:new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7),p:1})};
 return <section className="sheet"><div className="sheettitle"><h1>{date?<CalendarDays/>:<LibraryBig/>}{date?'发售日历':'资料库'}</h1>{globalThis.gaAndroid&&!date?<button className="rg-library-btn" data-open-graph aria-pressed={offline} onClick={()=>go({page:'library',kind:offline?'producer':'relations'})}>{offline?'查询制作商':'厂商关系图'}<Next/></button>:<small>{date?'按发行版日期排列，包含移植、补丁和不同语言版本':'按名称或编号查询 VNDB 条目'}</small>}</div>
 {offline?<OfflineProducers/>:<>
 {date?<div className="toolrow calendartools">
 <button aria-label="上月" onClick={()=>jump(-1)}><ChevronLeft/></button><input type="month" aria-label="发行月份" value={month} onChange={e=>{if(e.target.value)go({...r,month:e.target.value,p:1})}}/><button aria-label="下月" onClick={()=>jump(1)}><ChevronRight/></button><button onClick={()=>go({...r,month:today().slice(0,7),p:1})}>本月</button>
 {[['lang','所有语言',{zh:'含中文',...languages}],['platform','所有平台',platforms]].map(([k,title,map])=><select key={k} aria-label={title} value={r[k]||''} onChange={e=>go({...r,[k]:e.target.value,p:1})}><option value="">{title}</option>{Object.entries(map).map(([v,n])=><option value={v} key={v}>{n}</option>)}</select>)}</div>:<>
 <div className="tabs">{Object.entries(entities).map(([id,n])=><button key={id} aria-pressed={kind===id} onClick={()=>go({page:'library',kind:id})}>{n}</button>)}</div>
 <form className="toolrow" key={kind+r.q} onSubmit={e=>{
  e.preventDefault();const text=e.target.elements.keyword.value.trim();
  const local=kind==='tag'&&Object.keys(tags).find(id=>tags[id]===text);
  go({page:'library',kind,q:local||text})
 }}><input type="search" name="keyword" aria-label={'查询'+entities[kind]} defaultValue={r.q||''} placeholder={kind==='quote'?'作品名或台词编号':'输入'+entities[kind]+'名称或编号'}/><button className="mainact"><Search/>查询{entities[kind]}</button>
 {r.q&&<button type="button" onClick={()=>go({page:'library',kind})}>清除</button>}</form>
 </>}
 <ResultRows state={state} kind={kind} p={p} change={n=>go({...r,p:n})}/> </>}
 </section>
}
