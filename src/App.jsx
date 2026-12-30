import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Search,Palette,Compass,Flame,Trophy,LayoutGrid,CalendarDays,Bookmark,History,LibraryBig,Settings2,Moon,Sun,Dices,SearchCheck,Menu,Cloud,MessagesSquare,PanelLeftClose,PanelLeftOpen} from 'lucide-react';
import {parseRoute,routeLink,persistent,db,load} from './api.js';
import {Ctx,External,engines} from './ui.jsx';
import {Languages} from 'lucide-react';
import {prepareBrowser} from './translate.js';
import {useDaily,coverURL} from './useDaily.js';
import {identify,kindFor,tags} from './domain.mjs';
import Home from './Home.jsx';
import Browse from './Browse.jsx';
import Detail from './Detail.jsx';
import Library from './Library.jsx';
import Forum from './Forum.jsx';
import {topicId} from './Discussion.jsx';
import {graphId} from './producer-graph.mjs';
import {Personal,Preferences} from './Personal.jsx';
import './style.css';
import './responsive.css';
import './continuity.css';
import './reader.css';
import './daily.css';
import './producer.css';
import {PhoneBar,PhoneTabs,PhoneMenu} from '../android/Phone.jsx';
const phone=typeof __PHONE__!=='undefined'&&__PHONE__;

const pages={home:['发现',Compass],hot:['热门作品',Flame],top:['排行榜',Trophy],tags:['分类浏览',LayoutGrid],search:['高级搜索',SearchCheck],date:['发售日历',CalendarDays],library:['资料库',LibraryBig],forum:['讨论区',MessagesSquare],shelf:['我的书架',Bookmark],history:['浏览历史',History],cloud:['VNDB 列表',Cloud]};
const searching=['hot','top','tags','search'];
let queuedChange;
function animate(change,back=false){
 // Keep the handset navigation bar live while only the page moves.
 if(phone&&!document.documentElement.classList.contains('mode-change')){
  flushSync(change);
  if(!document.hidden&&document.documentElement.dataset.quiet!=='on'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const page=document.querySelector('#sky .pagebody');
   page?.getAnimations().filter(a=>a.id==='phone-page').forEach(a=>a.cancel());
   page?.animate([{opacity:.36,transform:'translateX('+(back?-13:16)+'px)'},{opacity:1,transform:'translateX(0)'}],
    {id:'phone-page',duration:260,easing:'cubic-bezier(.2,.84,.22,1)'});
  }
  return;
 }
 if(queuedChange){queuedChange=change;return}
 if(!document.hidden&&!(phone&&document.documentElement.dataset.quiet==='on')&&document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  queuedChange=change;
  const transition=document.startViewTransition(()=>{
   const next=queuedChange;queuedChange=null;
   flushSync(next);
  });
  // Keep navigation committed even if Chromium drops an interrupted or late animation.
  const deadline=setTimeout(()=>transition.skipTransition(),420);
  transition.ready.catch(e=>{
   if(!['AbortError','TimeoutError'].includes(e.name))throw e;
  }).finally(()=>clearTimeout(deadline));
  return transition;
 }else change();
}
export const defaults={night:false,dayBg:'auto',nightBg:'auto',paper:false,shade:8,blur:0,corners:13,accent:'',grid:false,per:18,quick:true,hover:true,categories:true,safe:true,spoilers:false,engine:'free',deepseek:'deepseek-flash',ollama:'qwen2.5:7b',narrow:false};
function Glass({page}){
 const layer=useRef(null);
 useLayoutEffect(()=>{
  const glass=layer.current,nav=glass.parentElement;
  const item=nav.querySelector('[aria-current=page]');
  if(!item)return;
  function align(){
   const rect=item.getBoundingClientRect();
   if(!rect.height)return;
   glass.style.height=rect.height+'px';
   glass.style.transform='translateY('+(rect.top-nav.getBoundingClientRect().top)+'px)';
  }
  align();
  const observer=new ResizeObserver(align);
  observer.observe(item);observer.observe(nav);
  return()=>observer.disconnect();
 },[page]);
 return <div ref={layer} aria-hidden="true" className="railglass"/>;
}
function App(){
 const [r,route]=useState(parseRoute),[stored,update]=persistent('preferences',{}),prefs={...defaults,...stored};
 const [shelf,write]=persistent('shelf',{}),[historyList,recent]=persistent('recent',[]);
 const [popup,dialog]=useState(''),[info,notify]=useState(''),[menu,toggle]=useState(false),[busy,spin]=useState(false);
 const [custom,wallpaper]=useState(''),[apiKey,setKey]=useState(''),[account,login]=useState(null);
 const lastFilter=useRef({}),timer=useRef(),search=useRef();
 const night=prefs.night,home=r.page==='home'&&!r.id,searchPage=searching.includes(r.page)&&!r.id;
 const brandName=prefs.brand?.trim()||'旮VN旯';
 const theme=home?(night?'night':'day'):'ink';
 const backdrop=night?prefs.nightBg:prefs.dayBg;
 const daily=useDaily(home||prefs.paper,toast);
 const dailyArt=coverURL(daily.stack[daily.feature]);
 const background=backdrop==='custom'&&custom?'custom':backdrop==='plain'?'plain':'auto';
 const wall=background==='custom'?custom:background==='plain'?'':dailyArt;
 const setup=v=>update(prev=>({...prev,...v}));
 function toggleTranslate(){
  const enabled=!prefs.autoTranslate;
  if(enabled&&prefs.engine==='deepseek'&&!apiKey){dialog('settings');toast('请先在翻译设置中填写 DeepSeek 密钥');return}
  if(enabled&&prefs.engine==='browser')prepareBrowser().catch(()=>toast('本地语言包未就绪，可以在正文下重试。'));
  setup({autoTranslate:enabled});
  toast(enabled?'已开启自动汉化 · '+engines[prefs.engine]:'已关闭自动汉化');
 }
 function toast(t){clearTimeout(timer.current);notify(t);timer.current=setTimeout(()=>notify(''),3200)}
 function go(next,up=true,replace=false){
  const link=routeLink(next);
  const change=()=>{
   if(location.hash!==link){
    window.history[replace?'replaceState':'pushState']({inside:true,reader:!!next.topic&&(!r.topic||!!window.history.state?.reader)},'',link);
    route(next);
   }
   dialog('');toggle(false);if(up)window.scrollTo(0,0);
  };
  if(next.page!==r.page||next.id!==r.id||next.topic!==r.topic||!!next.graph!==!!r.graph)animate(change);else change();
 }
 function target(page){
  if(searching.includes(page)){
   const base=searching.includes(r.page)?r:lastFilter.current;
   return {page,f:base.f||{},q:base.q||''};
  }
  return {page};
 }
 const nav=page=>go(target(page));
 const open=id=>{if(kindFor(id))go({...r,id,graph:undefined,tab:undefined,sub:undefined,topic:undefined,tp:undefined,floor:undefined,bp:undefined,rp:undefined,discuss:undefined})};
 const close=()=>{if(history.state?.inside)history.back();else go({...r,id:undefined,graph:undefined,tab:undefined})};
 const save=(b,value)=>{
  const next={...shelf};
  if(value){
   const {id,title,alttitle,titles,image,developers,languages,platforms,rating,votecount,released,length,length_minutes}=b;
   next[b.id]={...shelf[b.id],...value,book:{id,title,alttitle,titles,image,developers,languages,platforms,rating,votecount,released,length,length_minutes},updated:Date.now()};
   toast(shelf[b.id]?'书架记录已保存':'已加入本地书架');
  }else{if((next[b.id]?.notes||next[b.id]?.vote)&&!confirm('移出书架也会删除这部作品的本地笔记和评分，确认移除？'))return;delete next[b.id];toast('已从本地书架移除')}
  write(next);
 };
 function remember(b){
  const {id,title,alttitle,titles,image,developers,released,rating}=b;
  recent(old=>[{id,title,alttitle,titles,image,developers,released,rating},...old.filter(v=>v.id!==id)].slice(0,100));
 }
 useEffect(()=>{
  if(searching.includes(r.page))lastFilter.current={f:r.f,q:r.q};
  if(search.current)search.current.value=searching.includes(r.page)?r.q||'':'';
  if(!r.id)document.title=(pages[r.page]?.[0]||'发现')+' · '+brandName;
 },[r,brandName]);
 useLayoutEffect(()=>{
  // Subscribe before the first paint, including immediate hash navigation on startup.
  const initial=parseRoute();
  if(routeLink(initial)!==routeLink(r))route(initial);
  db('get','wall').then(blob=>{if(blob)wallpaper(URL.createObjectURL(blob))}).catch(()=>{});
  const pop=()=>{const next=parseRoute();animate(()=>{route(next);dialog('');toggle(false)},true)};
  const key=e=>{
   if(e.key==='/'&&!e.target.matches('input,select,textarea')){e.preventDefault();search.current?.focus()}
   if(e.key==='Escape'){toggle(false);dialog('')}
  };
  window.addEventListener('popstate',pop);window.addEventListener('keydown',key);
  const ping=()=>fetch('/api/ping').catch(()=>{});
  if(!phone)ping();
  const handle=phone?null:setInterval(ping,55000);
  return()=>{window.removeEventListener('popstate',pop);window.removeEventListener('keydown',key);clearInterval(handle)};
 },[]);
 async function random(){
  spin(true);
  try{
   const high=(await load({kind:'vn',body:{sort:'id',reverse:true,results:1}})).results[0].id;
   const seed=Math.floor(Math.random()*Number(high.slice(1)))+1;
   const rand=await load({kind:'vn',body:{filters:['id','>=','v'+seed],sort:'id',results:1}});
   open(rand.results[0].id);
  }catch(e){toast(e.message)}finally{spin(false)}
 }
 function submit(e){
  e.preventDefault();if(phone)search.current.blur();const q=search.current.value.trim(),id=identify(q);
  const graph=graphId(q);
  if(graph){go({page:'library',kind:'producer',id:graph,graph});return}
  if(topicId(q)){go({page:'forum',...topicId(q)});return}
  if(id&&kindFor(id)){open(id);return}
  const tag=Object.entries(tags).find(([,v])=>q===v);
  if(tag){go({page:'tags',f:{tags:{[tag[0]]:1}}});return}
  go({page:'search',q,f:searchPage?r.f:{}});
 }
 function link(key){
  const [title,Icon]=pages[key];
  return <a key={key} className="navitem" href={routeLink(target(key))} title={title} data-nav={key} aria-label={title} aria-current={key===r.page?'page':undefined} aria-pressed={key===r.page} onClick={e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();nav(key)}}}>
  <Icon/><span>{title}</span></a>
 }
 const brand=<a href="#home" data-nav="home" className="brand" aria-label={brandName+'首页'} onClick={e=>{e.preventDefault();nav('home')}}><img src="/icon.svg" className="aomark" alt=""/>{brandName==='旮VN旯'?<img src="/wordmark.svg" className="wordmark" alt={brandName}/>:<b>{brandName}</b>}</a>;
 const looks=<button onClick={()=>dialog('appearance')} className="looks" aria-label="自定义外观" title="自定义外观"><Palette/><span>自定义外观</span></button>;
 useLayoutEffect(()=>{if(phone){document.documentElement.dataset.quiet=prefs.quiet?'on':'off';window.gaAndroid?.bars(night)}},[night,prefs.quiet]);
 const mode=night?'退出沉浸模式':'切换沉浸模式';
 const settings=<button aria-label="翻译与账号" title="翻译与账号" onClick={()=>dialog('settings')} className="settingslink"><Settings2/><span>翻译与账号</span></button>;
 const toolbar=<header className="ao-bar"><button className="hamburger" aria-label="导航菜单" onClick={()=>toggle(!menu)}><Menu/></button>
 <button className="rail-toggle" aria-label={prefs.narrow?'展开侧栏':'收起侧栏'} title={prefs.narrow?'展开侧栏':'收起侧栏'} onClick={()=>setup({narrow:!prefs.narrow})}>{prefs.narrow?<PanelLeftOpen/>:<PanelLeftClose/>}</button>
 <form role="search" className="ao-search" onSubmit={submit}><Search/><input ref={search} type="search" placeholder="搜作品、标签或 VNDB 编号…" aria-label="搜索作品"/><kbd>/</kbd></form>
 <div className="bar-end">
 <button role="switch" aria-label="自动汉化" aria-checked={!!prefs.autoTranslate} className="autotranslate" onClick={toggleTranslate} title={'自动汉化 · '+engines[prefs.engine]+' · '+(prefs.autoTranslate?'已开启':'已关闭')+'，仅翻译屏幕内的公开内容'}><Languages/><span>自动汉化</span><i/></button>
 <button disabled={busy} aria-label="随便看看" className="surprise" onClick={random}><Dices/><span>随便看看</span></button>
 <button aria-label={mode} title={mode} onClick={()=>animate(()=>setup({night:!night}))}>{night?<Sun/>:<Moon/>}</button>
 {looks}<External/></div></header>;
 const value={r,go,nav,open,close,prefs,setup,night,wall,background,daily,dailyArt,custom,wallpaper,shelf,write,save,historyList,recent,remember,toast,dialog,apiKey,setKey,account,login,defaults,brandName,toggleTranslate,editingSettings:popup==='settings'};
 return <Ctx.Provider value={value}><div className={'ao-shell unified '+theme+(night?' dark':'')+(prefs.narrow?' narrow':'')+(prefs.paper&&!home?' wallpaper':'')} style={{'--r':prefs.corners+'px','--aoac':prefs.accent||(night?'#ff9680':'#bb3927'),'--fog':prefs.shade/100,'--blur':prefs.blur+'px'}}>
 {prefs.paper&&!home&&wall&&<img alt="" className={'scene '+background} src={wall}/>}
 <aside className="ao-rail">{brand}<nav><Glass page={r.page}/>{['home','hot','top','tags','search','date','library','forum'].map(k=>link(k))}<div className="railhead">个人空间</div>{['shelf','history','cloud'].map(k=>link(k))}</nav>
 <div className="railend">{looks}{settings}</div></aside>
 <main className="ao-main">
 {phone?<PhoneBar {...{brand,submit,search,toggleTranslate}} changeMode={()=>animate(()=>setup({night:!night}))} />:toolbar}
 <div className="pagebody" data-page={r.page}>
 {r.id?<Detail key={r.id}/>:home?<Home key={daily.date}/>:searchPage?<Browse/>:r.page==='forum'?<Forum/>:['library','date'].includes(r.page)?<Library key={r.page}/>:<Personal key={r.page}/>}
 </div>
 </main>
 {phone&&<PhoneTabs menu={menu} toggle={toggle}/>}
 {phone&&menu&&<PhoneMenu toggle={toggle} random={random} busy={busy}/>}
 {!phone&&menu&&<><button className="backdrop" aria-label="关闭菜单" onClick={()=>toggle(false)}/><aside className="morepanel">{brand}{Object.keys(pages).map(k=>link(k))}{looks}{settings}<External label="VNDB 原站"/></aside></>}
 {popup&&<Preferences key={popup} type={popup}/>}
 {info&&<div className="notice" role="status">{info}</div>}
 </div></Ctx.Provider>
}
class Boundary extends React.Component{
 state={bad:false};static getDerivedStateFromError(){return {bad:true}}
 render(){return this.state.bad?<div style={{padding:40}}>暂时无法显示此页面。<a href="/" >返回首页</a></div>:this.props.children}
}
createRoot(document.getElementById('app')).render(<Boundary><App/></Boundary>);
