import React,{useEffect,useRef,useState} from 'react';
import {CalendarDays,Compass,Shapes,MessagesSquare,UserRound,Bookmark,Search,LibraryBig,SlidersHorizontal,Trophy,Flame,Palette,History,Cloud,Settings2,Sun,Moon,Dices,Languages,X,ChevronLeft,ChevronRight,ArrowUpRight,BookOpen,ArrowDownWideNarrow,ArrowUpWideNarrow,List,Grid2X2,Shuffle,RotateCw,ArrowLeft} from 'lucide-react';
import {useApp,Rating,Mark,Modal,Quick,bookTitle,number,Cover,External,useReveal} from '../src/ui.jsx';
import {coverURL} from '../src/useDaily.js';
import {copy,heroNames} from '../src/editorial.js';
import {plain,chinese,duration,platforms} from '../src/domain.mjs';
import {applied} from '../src/Filters.jsx';
import {RecommendButton} from '../src/Recommendations.jsx';

const sections={home:['发现',Compass],tags:['分类',Shapes],forum:['讨论',MessagesSquare],shelf:['书架',Bookmark],me:['我的',UserRound],
 top:['排行榜',Trophy],hot:['热门作品',Flame],search:['高级搜索',Search],library:['资料库',LibraryBig],date:['发售日历',CalendarDays],history:['浏览历史',History],cloud:['VNDB 列表',Cloud]};
function activePage(page){return ['top','search','hot','library','date'].includes(page)?'tags':['history','cloud'].includes(page)?'me':page}
function motion(){return document.documentElement.dataset.quiet!=='on'&&!matchMedia('(prefers-reduced-motion: reduce)').matches}
function slideMode(btn,change){
 const el=document.documentElement,b=btn.getBoundingClientRect();
 el.style.setProperty('--mx',b.x+b.width/2+'px');el.style.setProperty('--my',b.y+b.height/2+'px');
 if(!motion()||!document.startViewTransition){change();return}
 if(el.classList.contains('mode-change'))return;
 el.classList.add('mode-change');
 const transition=change();
 const done=()=>el.classList.remove('mode-change');
 if(transition)transition.finished.then(done,done);else done();
}
function filters(go,r){
 if(['top','hot','tags','search'].includes(r.page)&&!r.id){window.dispatchEvent(new Event('phone-filter'));return}
 go({page:'search',drawer:true});
}
export function PhoneBar({brand,submit,search,toggleTranslate,changeMode}){
 const {night,prefs,r,go,close}=useApp();
 const [focus,set]=useState(false);
 const compact=!!r.id||!!r.topic||r.page!=='home'&&!['top','tags','search','hot'].includes(r.page)||night&&r.page==='home';
 useEffect(()=>{set(false)},[r]);
 return <header className={'phead'+(focus?' searching':'')}>
 <div className="mobile-line">
 {r.id||r.topic?<button className="phback" onClick={r.graph?()=>window.mobileReturn():close} aria-label="返回"><ArrowLeft/></button>:null}
 <div className="phone-brand">{brand}</div>
 {compact&&<button aria-label="显示搜索" onClick={()=>{set(true);setTimeout(()=>search.current?.focus(),30)}}><Search/></button>}
 <button className="phauto" role="switch" aria-checked={!!prefs.autoTranslate} aria-label="自动汉化" onClick={toggleTranslate}><Languages/><span>汉化</span><i/></button>
 <button className="phmode" aria-label={night?'退出沉浸模式':'切换沉浸模式'} onClick={e=>slideMode(e.currentTarget,()=>{window.scrollTo(0,0);changeMode()})}>{night?<Sun/>:<Moon/>}</button>
 </div>
 {(!compact||focus)&&<form className="phone-query" role="search" onSubmit={e=>{submit(e);set(false)}}>
 <button aria-label="搜索"><Search/></button><input ref={search} type="search" enterKeyHint="search" placeholder="搜作品、标签或 VNDB 编号" aria-label="搜索作品" defaultValue={r.q||''}/>
 {compact?<button type="button" className="phone-cancel" onClick={()=>set(false)} aria-label="关闭搜索"><X/></button>:<button type="button" onClick={()=>filters(go,r)} aria-label="高级筛选"><SlidersHorizontal/></button>}
 </form>}
 </header>
}
export function PhoneTabs({menu,toggle}){
 const {r,nav,night}=useApp();
 const key=menu?'me':activePage(r.page),onGallery=night&&r.page==='home'&&!r.id;
 const pages=['home',onGallery||r.page==='top'?'top':'tags','forum','shelf','me'];
 const index=key==='tags'?1:pages.indexOf(key);
 return <nav aria-label="底部导航" data-mobile-nav className="phone-tabs">
 <i className="ph-indicator" style={{transform:'translateX('+Math.max(0,index)*100+'%)'}}/>
 {pages.map((p,j)=>{
  const [label,Icon]=sections[p],title=p==='top'?'榜单':label;
  return <button key={p} data-nav={p} aria-current={j===index?'page':undefined} onClick={()=>{
   if(p==='me')toggle(!menu);else if(p===r.page&&!r.id&&!r.topic){window.scrollTo({top:0,behavior:motion()?'smooth':'auto'})}else nav(p);
  }}><Icon/>{title}</button>
 })}
 </nav>
}
export function PhoneMenu({toggle,random,busy}){
 const {nav,dialog}=useApp();
 const dismiss=()=>toggle(false);
 const manage=type=>{dismiss();dialog(type)};
 return <div className="phone-menu">
  <button className="phone-shade" aria-label="关闭菜单" onClick={dismiss}/>
  <section role="dialog" aria-label="我的" className="phone-drawer">
   <div className="ph-caption"><h2>我的</h2><button onClick={dismiss} aria-label="关闭"><X/></button></div>
   <div className="phone-tools">
   <button onClick={()=>manage('appearance')}><Palette/>外观与动效</button><button onClick={()=>manage('settings')}><Settings2/>翻译与账号</button>
   {['shelf','history','cloud','forum','top','hot','tags','search','date','library'].map(id=>{
    const [s,Icon]=sections[id];return <button key={id} data-nav={id} onClick={()=>nav(id)}><Icon/>{s}</button>
   })}
   <button onClick={()=>{dismiss();random()}} disabled={busy}><Dices/>随便看看</button><External label="VNDB 原站"/>
   </div>
  </section>
 </div>
}
function DailyCard({b,place,choose}){
 const {daily}=useApp();
 const focus=place==='front';
 return <button data-pos={place} data-cover={b.id} aria-label={(focus?'查看详情 ':'切换到 ')+bookTitle(b)} onClick={choose}>
  <img src={coverURL(b)} onError={()=>daily.pictureFailed()} draggable={false} alt=""/>
 </button>
}
export function PhoneDaily(){
 const {daily,open,night,background,wall,nav,r,go}=useApp();
 const {date,stack,feature,select,pending,redraw}=daily;
 const b=stack[feature],name=heroNames[b.id]||bookTitle(b);
 const original=[b.alttitle,b.title].find(t=>t&&t.toLowerCase()!==name.toLowerCase());
 const shift=n=>select(stack[(feature+n+3)%3].id);
 const touch=useRef(null),silent=useRef(0),fan=useRef();
 function down(e){touch.current=e.touches.length===1?e.touches[0]:null}
 function move(e){
  if(!touch.current)return;
  const delta=e.touches[0].clientX-touch.current.clientX;
  if(motion())fan.current.style.setProperty('--pull',Math.max(-28,Math.min(28,delta*.22))+'px');
 }
 function up(e){
  fan.current.style.removeProperty('--pull');
  if(!touch.current)return;
  const dx=e.changedTouches[0].clientX-touch.current.clientX,dy=e.changedTouches[0].clientY-touch.current.clientY;
  touch.current=null;
  if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)*1.3){silent.current=Date.now()+300;shift(dx<0?1:-1)}
 }
 const bg=background==='custom'?wall:background==='plain'?'':coverURL(b);
 const desc=copy[b.id]||plain(b.description||'',false).slice(0,120);
 return <>
 <section className={'phone-hero '+(night?'ph-cinema':'ph-day')+' '+background} data-date={date}
 onTouchStart={down} onTouchMove={move} onTouchEnd={up} onTouchCancel={()=>{touch.current=null;fan.current.style.removeProperty('--pull')}}
 onClickCapture={e=>{if(Date.now()<silent.current){e.preventDefault();e.stopPropagation()}}}>
 {bg&&<div className="ph-wall" aria-hidden><img key={bg} src={bg} alt=""/></div>}
 <div className="ph-label"><Bookmark/>每日封面<time>{date.slice(5).replace('-','.')}</time></div>
 <button className="ph-redraw" onClick={redraw} disabled={pending} aria-label="重新抽取今日封面">{pending?<RotateCw className="spin"/>:<Dices/>}{night&&(pending?'抽取中':'重抽')}</button>
 <div className="ph-fan" ref={fan}>
 {stack.map((v,i)=><DailyCard key={v.id} b={v} place={['front','right','left'][(i-feature+3)%3]} choose={()=>i===feature?open(b.id):select(v.id)}/>)}
 </div>
 <div className="ph-pages"><button aria-label="上一部封面" onClick={()=>shift(-1)}><ChevronLeft/></button><span>{[0,1,2].map(i=><i key={i} className={i===feature?'selected':''}/>)}</span><button aria-label="下一部封面" onClick={()=>shift(1)}><ChevronRight/></button></div>
 <div className="ph-intro" aria-live="polite" key={b.id}>
  <h1 className={name.length>5?'ph-long':''}>{name}</h1>
  {original&&<div className="ph-alt">{original}</div>}
  <div className="ph-meta"><Rating b={b}/><span>{b.developers?.[0]?.name||'未知'}</span><span>{b.released?.slice(0,4)||'未定'}</span></div>
  {night&&<p>{desc||[duration(b),chinese(b)?'有中文版':'原版资料',b.platforms?.map(p=>platforms[p]||p).slice(0,3).join(' · ')].filter(Boolean).join('　')}</p>}
 </div>
 <div className="ph-actions"><button onClick={()=>open(b.id)} data-open={b.id}>{night&&<BookOpen/>}查看详情{!night&&<ArrowUpRight/>}</button>{night&&<Mark b={b} full/>}</div>
 </section>
 <div className="ph-quick">
 {['top','date','library','search'].map(k=>{const [label,Symbol]=sections[k],Icon=k==='search'?SlidersHorizontal:Symbol;return <button key={k} data-nav={k} onClick={()=>k==='search'?filters(go,r):nav(k)}><span><Icon/></span>{k==='search'?'高级筛选':label}</button>})}
 </div></>
}
export function PhoneBrowse({page,sort,f,drawer,change,edit,rows,sortOptions,total}){
 const {go,r,nav,prefs,setup,open}=useApp();
 useEffect(()=>{const show=()=>drawer(true);window.addEventListener('phone-filter',show);return()=>window.removeEventListener('phone-filter',show)},[drawer]);
 const short=f.length?.length===2&&['1','2'].every(x=>f.length.includes(x));
 const cn=f.lang?.includes('zh-Hans'),high=Number(f.lo)===8;
 const newOnly=page==='hot'&&sort==='released'&&Number(f.period)===90;
 const picked=page==='search'?'search':newOnly?'new':page;
 return <div className="ph-board">
  <div className="ph-nav">{[['top','排行榜'],['hot','热门'],['new','新作'],['tags','分类'],['search','搜索']].map(([k,t])=><button key={k} aria-pressed={picked===k} onClick={()=>k==='new'?go({page:'hot',sort:'released',q:r.q,f:{...f,period:90}}):newOnly?go({page:k,q:r.q,f:{...f,period:undefined}}):nav(k)}>{t}</button>)}</div>
  <div className="ph-filters">
   <button aria-pressed={cn||false} onClick={()=>change({...f,lang:cn?f.lang.filter(x=>x!=='zh-Hans'):['zh-Hans']})}>有简中</button>
   <button aria-pressed={high} onClick={()=>change({...f,lo:high?undefined:'8'})}>8 分以上</button>
   <button aria-pressed={!!short} onClick={()=>change({...f,length:short?undefined:['1','2']})}>10h 内</button>
   <button aria-label="筛选" className="ph-all" onClick={()=>drawer(true)}><SlidersHorizontal/>筛选{applied(f).length||''}</button>
  </div>
  <div className="ph-sort">
  <span>{total==null?'作品列表':number(total)+' 部作品'}</span>
  {page==='tags'?<RecommendButton source="tags"/>:<button disabled={!rows.length} onClick={()=>open(rows[Math.floor(Math.random()*rows.length)].id)} aria-label="本页随机"><Shuffle/></button>}
  <label>{sortOptions[sort]||'排序'}<select aria-label="排序依据" value={sort} onChange={e=>edit({sort:e.target.value,asc:false})}>{Object.entries(sortOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
  <button aria-label="反转排序" onClick={()=>edit({asc:!r.asc})}>{r.asc?<ArrowUpWideNarrow/>:<ArrowDownWideNarrow/>}</button>
  <button aria-label="切换封面和列表" onClick={()=>setup({grid:!prefs.grid})}>{prefs.grid?<List/>:<Grid2X2/>}</button></div>
 </div>
}
function PhoneRow({v,index,peek}){
 const {open,prefs}=useApp();
 const [reveal,toggle]=useReveal(v);
 const hold=useRef(0),gesture=useRef(null);
 function cancel(){clearTimeout(gesture.current?.timer);gesture.current=null}
 useEffect(()=>cancel,[]);
 function preview(){
  cancel();
  if(!prefs.quick||hold.current>Date.now())return;
  hold.current=Date.now()+900;peek(v);
 }
 function begin(e){
  cancel();
  if(!prefs.quick||e.touches.length!==1)return;
  const {clientX:x,clientY:y}=e.touches[0];
  gesture.current={x,y,timer:setTimeout(preview,465)};
 }
 function drag(e){
  if(!gesture.current)return;
  const {x,y}=gesture.current,t=e.touches[0];
  if(!t||Math.hypot(t.clientX-x,t.clientY-y)>9)cancel();
 }
 return <article className="ph-row">
  <div className="ph-tile"><button aria-label={'打开'+bookTitle(v)} onClick={()=>open(v.id)}><Cover b={v} reveal={reveal}/></button>{toggle}</div>
  <button className="ph-open" data-open={v.id} onTouchStart={begin} onTouchMove={drag} onTouchCancel={cancel} onTouchEnd={cancel}
   onContextMenu={e=>{e.preventDefault();preview()}} onClick={()=>{if(Date.now()>hold.current)open(v.id)}}>
   <strong>{bookTitle(v)}</strong>
   <small>{v.developers?.[0]?.name||'制作商未知'} · {v.released?.slice(0,4)||'未定'}</small>
   <span>{chinese(v)&&<i>中文</i>}<i>{duration(v)}</i></span>
  </button>
  <span className="ph-num">{String(index).padStart(2,'0')}</span>
  <div className="ph-value"><Rating b={v}/><small>{number(v.votecount)} 票</small><Mark b={v}/></div>
 </article>
}
export function PhoneResults({rows,start}){
 const [preview,peek]=useState(null);
 const [guard,protect]=useState(false);
 useEffect(()=>{
  if(!preview)return;
  // Android retargets a native text selection to the sheet under the held finger.
  const timer=setTimeout(()=>protect(false),950);
  return()=>clearTimeout(timer);
 },[preview]);
 function show(v){protect(true);peek(v)}
 return <div className="ph-rows">{rows.map((v,i)=><PhoneRow key={v.id} v={v} index={start+i+1} peek={show}/>)}
 {preview&&<Modal title="作品速览" close={()=>peek(null)}><div className="ph-preview" data-guard={guard}><Quick b={preview}/></div></Modal>}</div>
}
