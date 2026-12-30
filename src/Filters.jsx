import React,{useEffect,useState,useRef} from 'react';
import {SlidersHorizontal,ChevronDown,Plus,Minus,Search,Save,Trash2,X,Check,RotateCcw} from 'lucide-react';
import {tags,languages,platforms,durations,directory,cycle,invalid,suggestions} from './domain.mjs';
import {useData,persistent} from './api.js';
import {useApp,Modal} from './ui.jsx';

const editions={official:'官方发行',fan:'非官方发行',patch:'补丁'};
const types={complete:'完整版',partial:'部分版',trial:'试玩版'};
const voicing={1:'无配音',2:'仅特定场景',3:'部分配音',4:'全语音'};
const stores={steam:'Steam',dlsite:'DLsite',itch:'itch.io',gog:'GOG'};
const flags={free:'免费发行',noero:'无成人场景版本',has_anime:'有动画关联',has_review:'有评论',has_description:'有简介',has_screenshot:'有截图'};
const stages={0:'已完成',1:'制作中',2:'已取消'};
export const compact=f=>Object.fromEntries(Object.entries(f).filter(([k,v])=>v!=null&&v!==''&&v!==false&&(typeof v!=='object'||Object.keys(v).length)));
export function applied(f={}){
 const items=[];
 function add(k,text,value){items.push({k,text,value})}
 for(const [id,v] of Object.entries(f.tags||{}))add('tags',(v<0?'排除 ':'')+(tags[id]||f.tagNames?.[id]||id),id);
 for(const [k,map] of [['lang',languages],['platform',platforms],['length',durations]])for(const v of f[k]||[])add(k,map[v]||v,v);
 for(const [k,map] of Object.entries({origin:editions,type:types,olang:languages,voice:voicing,store:stores,devstatus:stages}))if(f[k]!=null&&f[k]!=='')add(k,(k==='olang'?'原作 ':'')+(map[f[k]]||f[k]));
 for(const [k,label] of Object.entries({lo:'评分 ≥ ',hi:'评分 ≤ ',votes:'投票 ≥ ',year:'首发起 ',until:'首发止 ',age:'分级 ≤ ',dev:'制作商 ',author:'制作人员 ',person:'角色 ',actor:'声优 ',strength:'标签强度 ≥ ',spoiler:'标签剧透等级 '}))if(f[k])add(k,label+(f.people?.[k]||f[k]));
 for(const [k,t] of Object.entries(flags))if(f[k])add(k,t);
 if(f.period)add('period','近 '+f.period+' 天首发');
 if(f.any&&Object.keys(f.tags||{}).length>1)add('any','任一正向标签');
 return items;
}
export function Conditions({f,change}){
 const items=applied(f);
 const remove=({k,value})=>{
  let next={...f};
  if(k==='tags'){
   next.tags={...f.tags};delete next.tags[value];next.tagNames={...f.tagNames};delete next.tagNames[value];
   if(!Object.keys(next.tags).length)for(const key of ['any','strength','spoiler','tagNames'])delete next[key];
  }else if(value)next[k]=f[k].filter(x=>x!==value);
  else {delete next[k];if(next.people?.[k]){next.people={...next.people};delete next.people[k]}}
  change(compact(next));
 };
 return <div className="conditions">{items.map(c=><button key={c.k+(c.value||'')} onClick={()=>remove(c)}>{c.text}<X/></button>)}{items.length>0&&<button data-clear onClick={()=>change({})}>全部清空</button>}</div>
}
const quickTags=Object.keys(tags).slice(0,12);
function TagLookup({f,pick}){
 const [input,set]=useState(''),[term,search]=useState(''),[all,more]=useState(false);
 useEffect(()=>{const t=setTimeout(()=>search(input.trim()),550);return ()=>clearTimeout(t)},[input]);
 const local=Object.keys(tags).filter(k=>tags[k].includes(input.trim())||k===input.trim());
 const {data,loading,error}=useData(term&&!/[\u3400-\u9fff]/.test(term)?directory('tag',term,1,[],10):null);
 const ids=input.trim()?[...new Set([...local,...(data?.results||[]).map(x=>x.id)])]:[...new Set([...(all?Object.keys(tags):quickTags),...Object.keys(f.tags||{})])];
 return <>
 <div className="taglookup"><Search/><input aria-label="检索标签" placeholder="搜标签 / English / g96" value={input} onChange={e=>set(e.target.value)}/>{input&&<button onClick={()=>set('')}><X/></button>}</div>
 <div className="pickers">{ids.map(id=>{
  const name=tags[id]||f.tagNames?.[id]||data?.results?.find(b=>b.id===id)?.name||id;
  const val=f.tags?.[id];
  return <button key={id} data-filtertag={id} className={val===1?'keep':val===-1?'drop':''} title={name+' · '+id+'，点击包含，再点排除'} onClick={()=>pick(id,name)} onContextMenu={e=>{e.preventDefault();pick(id,name,true)}}>
  {val===1?<Plus/>:val===-1?<Minus/>:null}{name}</button>
 })}</div>
 {loading?<small>正在查标签…</small>:error?<small>{error}</small>:!ids.length?<small>换用英文标签名或 VNDB 标签编号试试。</small>:null}
 {!input&&<button className="foldlink" onClick={()=>more(!all)}>{all?'收起标签':'更多分类'}<ChevronDown/></button>}
 </>
}
function Suggest({field,label,f,set}){
 const [open,show]=useState(false),[term,search]=useState(''),[active,highlight]=useState(-1),[composing,compose]=useState(false);
 const selected=f.people?.[field],value=selected||f[field]||'',id='matches-'+field;
 const query=open&&!selected&&!composing?value.trim():'';
 const panel=useRef(null);
 useEffect(()=>{
  if(!query){search('');return}
  const timer=setTimeout(()=>search(query),320);
  return()=>clearTimeout(timer);
 },[query]);
 const state=useData(term===query?suggestions(field,term):null);
 const options=(state.data?.results||[]).filter((v,i,all)=>all.findIndex(x=>x.id===v.id)===i);
 useEffect(()=>{
  const list=panel.current;
  if(!list||!options.length)return;
  if(active>=0)list.children[active]?.scrollIntoView({block:'nearest'});
  else{
   const box=list.closest('.inkfilters');
   const delta=list.getBoundingClientRect().top+130-box.getBoundingClientRect().bottom+box.querySelector('.applybar').offsetHeight;
   if(delta>0)box.scrollTop+=delta;
  }
 },[state.data,active]);
 function update(text,name){
  set(old=>{
   const people={...old.people};if(name)people[field]=name;else delete people[field];
   return {...old,[field]:text,people};
  });
  highlight(-1);show(!name&&!!text);
 }
 function pick(v){update(v.id,v.original||v.name)}
 function key(e){
  if(composing||e.nativeEvent.isComposing){e.stopPropagation();return}
  if(e.key==='Escape'&&open){e.stopPropagation();show(false);highlight(-1);return}
  if(!options.length)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();e.stopPropagation();
   highlight(e.key==='ArrowDown'?(active+1)%options.length:(active<=0?options.length:active)-1);
  }else if(e.key==='Enter'&&options[active]){
   e.preventDefault();e.stopPropagation();pick(options[active]);
  }
 }
 return <div className="suggest" data-suggest={field}>
  <div><input type="text" autoComplete="off" role="combobox" aria-label={label} placeholder={label} aria-expanded={!!query} aria-autocomplete="list" aria-controls={id} aria-activedescendant={options[active]?id+'-'+active:undefined}
  value={value} onCompositionStart={()=>compose(true)} onCompositionEnd={()=>compose(false)} onFocus={()=>show(true)} onBlur={()=>{show(false);highlight(-1)}} onChange={e=>update(e.target.value)} onKeyDown={key}/>
  {value&&<button className="clearname" aria-label={'清除'+label} onClick={()=>update('')}><X/></button>}</div>
  {selected&&<small className="pickedname"><Check/>{f[field]}</small>}
  {!!query&&<div ref={panel} id={id} role="listbox" className="suggestlist" aria-label={label+'候选'}>
  {options.map((v,i)=><button key={v.id} type="button" tabIndex={-1} role="option" id={id+'-'+i} aria-selected={active===i} onMouseDown={e=>e.preventDefault()} onClick={()=>pick(v)}>
   <b>{v.original||v.name}</b><small>{v.id} · {v.vns?.find(b=>!b.spoiler)?.title||v.name}</small></button>)}
  {!options.length&&<small>{term!==query||state.loading?'正在查找…':state.error||'未找到候选，可直接按名称筛选。'}</small>}
  </div>}
 </div>
}
function Multi({label,field,dict,fold=0,f,on}){
 const [full,expand]=useState(false);
 const selected=f[field]||[];
 const entries=Object.entries(dict);
 return <div className="filterpart"><h3>{label}</h3><div className="pickers">
 {entries.map(([key,v],i)=>!fold||i<fold||full||selected.includes(key)?<button key={key} data-pick={key} className={selected.includes(key)?'keep':''} onClick={()=>on(field,selected.includes(key)?selected.filter(x=>x!==key):[...selected,key])}>{selected.includes(key)&&<Check/>}{v}</button>:null)}
 {fold>0&&<button onClick={()=>expand(!full)}>{full?'收起':'更多'}</button>}</div></div>
}
export function Filters({f,change,show,setShow}){
 const {toast}=useApp(),[draft,set]=useState(f),[presets,write]=persistent('presets',[]),[saving,save]=useState(false),[name,setName]=useState('');
 const err=invalid(draft),stamp=JSON.stringify(f);
 useEffect(()=>set(f),[stamp]);
 const clean=d=>{
  const out=compact(d);
  if(!out.tags)delete out.tagNames;
  return out;
 };
 const setOne=(k,val)=>set(x=>({...x,[k]:val}));
 const panel=useRef(null);
 function closeDrawer(){
  // The same panel becomes a sticky desktop column after a resize.
  if(show&&panel.current)panel.current.scrollTop=0;
  setShow(false);
 }
 const commit=()=>{if(!err){change(clean(draft));closeDrawer()}};
 function clear(){set({});change({})}
 function pick(id,label,reverse=false){
  const next=reverse?{...draft.tags,[id]:-1}:cycle(draft.tags,id);
  const ns={...draft.tagNames};if(next[id])ns[id]=label;else delete ns[id];
  set({...draft,tags:next,tagNames:ns});
 }
 const choose=(k,title,options)=> <label className="flowlabel" key={k}>{title}<select aria-label={title} value={draft[k]??''} onChange={e=>setOne(k,e.target.value)}><option value="">不限</option>{Object.entries(options).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>;
 const field=(k,label,type='text',hint=label)=> <input type={type} aria-label={label} placeholder={hint} value={draft[k]||''} onChange={e=>setOne(k,e.target.value)} step={['lo','hi'].includes(k)?'0.1':1}/>;
 const multi=(label,field,dict,fold)=><Multi {...{label,field,dict,fold,f:draft,on:setOne}}/>;
 const dirty=stamp!==JSON.stringify(clean(draft));
 return <>
 {show&&<button className="backdrop" aria-label="关闭筛选" onClick={closeDrawer}/>}
 <aside ref={panel} className={'inkfilters '+(show?'opened':'')} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.target.tagName==='INPUT'){e.preventDefault();commit()}}}>
 <div className="filtertitle"><SlidersHorizontal/>筛选条件<button onClick={clear}><RotateCcw/>重置</button>{window.gaAndroid&&<button aria-label="收起筛选" onClick={closeDrawer}><X/></button>}</div>
 <div className="presetrow">
 <select aria-label="已保存的筛选" value="" onChange={e=>{const v=JSON.parse(e.target.value);set(v);change(v);closeDrawer()}}>
 <option value="">常用筛选</option>{presets.map(x=><option key={x.name} value={JSON.stringify(x.f)}>{x.name}</option>)}
 <option value='{"lang":["zh-Hans","zh-Hant"],"platform":["win"],"type":"complete"}'>中文 PC 完整版</option>
 <option value='{"lo":"8","votes":"500"}'>高分并有 500 票</option>
 <option value='{"length":["1","2"],"lang":["zh-Hans"]}'>简中短篇</option>
 <option value='{"free":true,"type":"complete"}'>免费完整版</option>
 </select><button data-preset-save title="保存或管理筛选" aria-label="保存或管理筛选" disabled={!!err} onClick={()=>save(true)}><Save/></button></div>
 <div className="filterpart">
 <h3>分类标签 <button className="matchkind" onClick={()=>setOne('any',!draft.any)}>{draft.any?'满足任一':'同时满足'} ⇄</button></h3>
 <small>依次点击包含、排除、清除。{!window.gaAndroid&&'右键直接排除。'}</small>
 <TagLookup f={draft} pick={pick}/>
 </div>
 {multi('发行语言','lang',languages,4)}
 {multi('游戏平台','platform',platforms,5)}
 <details><summary>发行版本与分级</summary>
 <small>语言、平台和以下限制匹配同一发行版。</small>
 {choose('origin','发行来源',editions)}{choose('type','发行类型',types)}{choose('age','最高分级',{0:'全年龄',12:'12+',15:'15+',17:'17+',18:'18+'})}{choose('voice','配音',voicing)}{choose('store','商店',stores)}
 {['free','noero'].map(k=><label className="check" key={k}><input type="checkbox" checked={!!draft[k]} onChange={e=>setOne(k,e.target.checked)}/>{flags[k]}</label>)}
 </details>
 <div className="filterpart"><h3>评分与投票</h3><div className="two">{field('lo','最低评分','number','最低分')}<span>–</span>{field('hi','最高评分','number','最高分')}</div>
 <div className="pickers tight">{[7,8,8.5,9].map(v=><button key={v} className={+draft.lo===v?'keep':''} onClick={()=>setOne('lo',+draft.lo===v?'':String(v))}>{v}+</button>)}</div>
 {field('votes','最低投票数','number','至少多少人评分')}</div>
 <div className="filterpart"><h3>首发时间</h3><div className="two">{field('year','起始年份','number','起始年')}<span>–</span>{field('until','结束年份','number','结束年')}</div>
 {choose('period','最近首发',{30:'30 天',90:'90 天',180:'半年',365:'一年'})}</div>
 {multi('游玩时长','length',durations)}
 <details><summary>制作商、角色与人员</summary>
 <small>输入部分名称即可联想，↑ ↓ 选择，回车确认。</small>
 {Object.entries({dev:'制作商名称或 p 编号',person:'角色名或 c 编号',author:'制作人员或 s 编号',actor:'声优名或 s 编号'}).map(([field,label])=><Suggest key={field} field={field} label={label} f={draft} set={set}/>)}</details>
 <details><summary>语言、状态与标签强度</summary>
 {choose('olang','原作语言',languages)}{choose('devstatus','开发状态',stages)}
 {choose('strength','标签强度',{1:'≥ 1',2:'≥ 2','2.5':'≥ 2.5'})}
 {choose('spoiler','含剧透标签',{1:'轻微',2:'全部'})}
 {Object.entries(flags).slice(2).map(([k,v])=><label key={k} className="check"><input type="checkbox" checked={!!draft[k]} onChange={e=>setOne(k,e.target.checked)}/>{v}</label>)}</details>
 <div className="applybar">{err&&<span role="alert" className="warn">{err}</span>}<button disabled={!!err} className="mainact" data-apply onClick={commit}>{dirty?'应用筛选':'查看结果'}{applied(draft).length?' · '+applied(draft).length:''}</button></div>
 </aside>
 {saving&&<Modal title="我的筛选方案" close={()=>save(false)}><form className="preset-save" onSubmit={e=>{e.preventDefault();if(!name.trim())return;write([{name:name.trim(),f:clean(draft)},...presets.filter(v=>v.name!==name.trim())]);setName('');save(false);toast('方案已保存到本机')}}>
 <p>保存当前面板里的条件，在热门、分类或排行中都可以套用。同名方案会被更新。</p>
 <input required maxLength={30} autoFocus placeholder="筛选方案名" value={name} onChange={e=>setName(e.target.value)}/><button data-preset-confirm className="mainact">保存方案</button>
 </form>{presets.map(v=><div key={v.name} className="planline">{v.name}<button aria-label={'删除'+v.name} onClick={()=>write(presets.filter(x=>x.name!==v.name))}><Trash2/></button></div>)}</Modal>}
 </>
}
