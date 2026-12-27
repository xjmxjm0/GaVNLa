import React,{createContext,useContext,useEffect,useState} from 'react';
import {Star,Bookmark,BookmarkCheck,ArrowUpRight,ChevronRight,ChevronLeft,LoaderCircle,BookOpen,Languages,ExternalLink,ImageOff,RefreshCw,Settings2,X} from 'lucide-react';
import {title,score,duration,plain,asList,languages,platforms,chinese,coverBlocked} from './domain.mjs';
import {createPortal} from 'react-dom';
import {ZoomIn,ZoomOut} from 'lucide-react';
import {useTranslation} from './translate.js';
import {copy,heroNames,covers} from './editorial.js';
export const Ctx=createContext(null);
export const useApp=()=>useContext(Ctx);
export const bookTitle=b=>heroNames[b.id]||title(b);
export const number=n=>n==null?'—':n.toLocaleString('zh-CN');
export function External({id='',url,label='VNDB',className=''}) {
 const target=url||('https://vndb.org/'+id);
 return /^https?:\/\//.test(target)?<a className={'ao-ext '+className} href={target} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight/></a>:null;
}
export function Status({state,children,empty='没有匹配的条目，试试减少筛选条件。'}){
 if(state.loading)return <div className="hint"><LoaderCircle className="spin"/>正在读取 VNDB…</div>;
 if(state.error)return <div className="hint alert" role="alert">{state.error}<button onClick={state.again}><RefreshCw/>重试</button></div>;
 if(state.data?.results?.length===0)return <div className="hint"><BookOpen/>{empty}</div>;
 return children;
}
export function Rating({b}){return <span className="ao-score"><Star/>{score(b.rating)}</span>}
export function useReveal(b){
 const {prefs}=useApp(),[shown,show]=useState('');
 const id=b?.image?.url||b?.id;
 const visible=id===shown;
 const toggle=!visible&&coverBlocked(b?.image,prefs.safe)?<button className="showcover" onClick={()=>show(id)} aria-label={'显示封面 '+bookTitle(b)}>显示封面</button>:null;
 return [visible,toggle];
}
export function Cover({b,full=false,img=b.image,reveal=false}){
 const {prefs}=useApp();const [failure,set]=useState('');
 const blocked=!reveal&&coverBlocked(img,prefs.safe);
 const src=img?.[full?'url':'thumbnail']||img?.url||'';
 const local=covers.has(b.id)?'/covers/'+b.id+'.jpg':null;
 const preferLocal=local&&(!src||src===covers.get(b.id));
 const url=preferLocal&&failure!==local?local:src&&failure!==src?src:local&&failure!==local?local:null;
 if(blocked||!url||failure==='all')return <span className="nopicture"><ImageOff/>{blocked?'已遮挡':'暂无封面'}</span>;
 return <img src={url} alt={bookTitle(b)+'封面'} loading="lazy" onError={()=>set(url===local?'all':src)}/>;
}
export function Mark({b,full=false}){
 const {shelf,save}=useApp(),on=!!shelf[b.id];
 const label=on?'移出书架':'加入书架';
 return <button className={'mark'+(full?' fullmark':'')} title={label} aria-label={label} aria-pressed={on} onClick={()=>save(b,on?null:{status:'5'})}>{on?<BookmarkCheck/>:<Bookmark/>}{full&&(on?'已在书架':label)}</button>;
}
export function Book({b,index}){
 const {open}=useApp(),[reveal,toggle]=useReveal(b);
 return <article className="ao-book">
  <button className="coverlink" onClick={()=>open(b.id)} data-open={b.id} title={bookTitle(b)}>
   <span className="coverpic"><Cover b={b} reveal={reveal}/>{!!index&&<b className="pos">{index}</b>}<Rating b={b}/></span>
   <strong>{bookTitle(b)}</strong><small>{b.developers?.[0]?.name||'制作商未知'} <i>·</i> {b.released?.slice(0,4)||'未定'}</small>
  </button>{toggle}<Mark b={b}/>
 </article>
}
export function Grid({rows,start=0,front=false}){
 return <div className={'ao-grid '+(front?'frontgrid':'')}>{rows.map((b,i)=><Book key={b.id} b={b} index={start?start+i:0}/>)}</div>
}
export function Pager({p=1,more,total,change}){
 const [val,set]=useState(p);
 useEffect(()=>set(p),[p]);
 if(!more&&p<=1)return null;
 return <form className="pagination" onSubmit={e=>{e.preventDefault();if(+val>0&&(!total||+val<=total))change(+val)}}>
 <button disabled={p<=1} type="button" onClick={()=>change(p-1)}><ChevronLeft/>上一页</button>
 <input type="number" min="1" max={total||99999} aria-label="页码" value={val} onChange={e=>set(e.target.value)}/>{total?' / '+number(total):''}<button>跳转</button>
 <button disabled={!more} type="button" onClick={()=>change(p+1)}>下一页<ChevronRight/></button></form>;
}
export function Info({items}){
 return <dl>{items.filter(([,v])=>v!=null&&v!=='').map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
export const facts=b=>[['开发商',b.developers?.map(d=>d.name).join(' / ')||'未知'],['首发日期',b.released||'未定'],['游玩时长',duration(b)],['中文版本',chinese(b)?asList(b.languages.filter(l=>l.startsWith('zh')),languages):'未收录'],['游戏平台',asList(b.platforms,platforms)]];
export const engines={free:'MyMemory',deepseek:'DeepSeek',ollama:'Ollama',browser:'浏览器本地'};
export function AutoText({content}){
 const app=useApp(),{ref,show,state}=useTranslation(app,content);
 return <span ref={ref} title={content}>{app.prefs.autoTranslate&&show?state.translated:content}</span>;
}
export function Translation({content,compact=false,children,source,showSpoilers}){
 const app=useApp(),{dialog}=app;
 const {ref,raw,engine,state,show,run}=useTranslation(app,content,source,showSpoilers,compact);
 if(!raw&&!children)return null;
 return <div ref={ref} className={'translation '+(compact?'compact':'')}>
 <p>{show?state.translated:children||raw}</p>
 {raw&&<div className="trtools"><button disabled={state.pending} onClick={run}><Languages/>{state.pending?'翻译中…':show?'切回原文':state.translated?'查看译文':'翻译为中文'}</button><button onClick={()=>dialog('settings')} title="翻译设置">{engines[engine]}<Settings2/></button></div>}
 {state.error&&<p role="alert" className="warn">{state.error}</p>}
 </div>
}
export function CoverViewer({b,preview=false}){
 const [reveal,toggle]=useReveal(b),[view,set]=useState(false),[large,zoom]=useState(false);
 const image=<Cover b={b} full={!preview} reveal={reveal}/>;
 return <div className={preview?'focuspic':'portrait'}>
  {preview&&<div className="blurcover"><Cover b={b} reveal={reveal}/></div>}
  {toggle?<div className="covered">{image}{toggle}</div>:!b.image?.url?image:
   <button className="openimage" aria-label="查看原图" onClick={()=>{zoom(false);set(true)}}>{image}<span className="imagehint"><ZoomIn/>查看原图</span></button>}
  {view&&createPortal(<Modal title={bookTitle(b)+' · 封面原图'} close={()=>set(false)}>
   <div className={'imageviewer'+(large?' actual':'')}>
    <button title={large?'适应窗口':'原始尺寸'} onClick={()=>zoom(!large)}><Cover b={b} full reveal/></button>
   </div>
   <button className="wide-link" onClick={()=>zoom(!large)}>{large?<ZoomOut/>:<ZoomIn/>}{large?'适应窗口':'原始尺寸'}</button>
  </Modal>,document.querySelector('#sky .ao-shell'))}
 </div>
}
export function Quick({b}){
 const {open}=useApp();if(!b)return null;
 return <div className="recap mini">
  <CoverViewer b={b} preview/>
  <div className="recapcopy"><div className="recaptitle"><h2>{bookTitle(b)}</h2><Rating b={b}/></div>
  <div className="original">{b.alttitle||b.title}</div>
  {b.description?<Translation compact key={b.id} content={b.description}/>:copy[b.id]?<p>{copy[b.id]}</p>:null}
  <Info items={facts(b)}/>
  <div className="infoacts"><Mark b={b} full/><External id={b.id}/></div>
  <button className="wide-link" onClick={()=>open(b.id)}>查看完整资料 <ChevronRight/></button></div></div>
}
export function Modal({title:name,close,children}){
 useEffect(()=>{const fn=e=>{if(e.key==='Escape')close()};window.addEventListener('keydown',fn);return()=>window.removeEventListener('keydown',fn)},[]);
 return <div className="veil" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><section className="panel" role="dialog" aria-modal="true" aria-label={name}><div className="paneltitle"><h2>{name}</h2><button aria-label="关闭" onClick={close}><X/></button></div>{children}</section></div>
}
