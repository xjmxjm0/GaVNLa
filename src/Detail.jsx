import React,{useEffect,useState} from 'react';
import {ArrowLeft,Languages,Eye,EyeOff,Expand,Search,ArrowUpRight} from 'lucide-react';
import {Ctx,useApp,CoverViewer,bookTitle,Status,Info,facts,Cover,External,Mark,Rating,Translation,number,Modal} from './ui.jsx';
import {calendar,entities,kindFor,detailQuery,directory,asList,languages,platforms,roles,linkMap,score,tags,chinese,plain} from './domain.mjs';
import {useData} from './api.js';
import {Relations,ResultRows,Linked} from './Library.jsx';
import {RecordEditor} from './Personal.jsx';
import {NovelDiscussion} from './Discussion.jsx';
import {ProducerRelations,ProducerExplorer} from './ProducerRelations.jsx';

function Outlets({b}){
 return <div className="linkcloud external-links">{b.extlinks?.map((l,i)=><External key={i} url={l.url} label={l.label}/>)}</div>
}
function TagList({b}){
 const {prefs,open,go}=useApp();
 const list=(b.tags||[]).filter(t=>!t.lie&&(!t.spoiler||prefs.spoilers)).sort((a,b)=>b.rating-a.rating);
 return <div className="taglist">{list.map(t=><div key={t.id}>
 <button title={t.name+' · 查看标签资料'} onClick={()=>open(t.id)}>{tags[t.id]||t.name} <i>{t.rating.toFixed(1)}</i></button>
 <button title="查找同类作品" aria-label={'查找 '+t.name} onClick={()=>go({page:'tags',f:{tags:{[t.id]:1},tagNames:{[t.id]:t.name}}})}><Search/></button></div>)}</div>;
}
function Pictures({images}){
 const {prefs}=useApp(),[pic,show]=useState(null);
 const visible=(images||[]).filter(i=>!prefs.safe||i.sexual<0.4&&i.violence<0.5);
 return <><div className="pictures">{visible.map((img,n)=><button key={img.url+n} onClick={()=>show(img)}><img loading="lazy" alt={'图片 '+(n+1)} src={img.thumbnail||img.url}/><span className="imagehint"><Expand/>查看原图</span></button>)}</div>
 {!visible.length&&<div className="hint">暂无可显示的图片。</div>}{visible.length<images.length&&<small>部分图片已根据显示设置隐藏。</small>}
 {pic&&<Modal title="查看图片" close={()=>show(null)}><img src={pic.url} className="largepic" alt="原尺寸图片"/></Modal>}</>
}
function SubList({kind,id}){
 const [p,set]=useState(1),[zh,language]=useState(false),[complete,only]=useState(false);
 const vn=['vn','=', ['id','=',id]],filters=[vn];
 if(zh)filters.push(['or',['lang','=','zh-Hans'],['lang','=','zh-Hant']]);
 if(complete)filters.push(['rtype','=','complete']);
 const request=directory(kind,'',p,filters.length>1?['and',...filters]:vn,20);
 if(kind==='character'){request.body.fields='name,original,image{url,sexual,violence}';request.body.reverse=false}
 const state=useData(request);
 return <>{kind==='release'&&<div className="toolrow"><button aria-pressed={zh} onClick={()=>{language(!zh);set(1)}}>只看中文</button><button aria-pressed={complete} onClick={()=>{only(!complete);set(1)}}>只看完整版</button></div>}
 <ResultRows state={state} kind={kind} p={p} change={set}/></>
}
function Team({b}){
 const {open}=useApp();
 return <><h2>制作人员</h2><div className="team">{b.staff.map((s,i)=><button key={s.id+i} onClick={()=>open(s.id)}>{bookTitle(s)} <small>{roles[s.role]||s.role} {s.note}</small></button>)}</div>
 <h2>声优</h2><div className="team">{b.va.map(({staff,character,note},i)=><div key={i}><button onClick={()=>open(staff.id)}>{bookTitle(staff)}</button> <span>配音</span> <button onClick={()=>open(character.id)}>{bookTitle(character)}</button> <small>{note}</small></div>)}</div>
 {!b.staff.length&&!b.va.length&&<div className="hint">暂无收录。</div>}</>
}
function Novel({b}){
 const {open,prefs,setup,go,r}=useApp();
 const tab=r.tab||'about',set=tab=>go({...r,tab,topic:undefined,tp:undefined,floor:undefined},false,true);
 const tabs={about:'作品资料',discussion:'讨论区',release:'发行与汉化',character:'角色',team:'制作与声优',pics:'截图',tags:'全部标签',related:'关联作品',quote:'台词',record:'书架记录'};
 return <div className="vncontent"><aside className="vnside">
 <CoverViewer b={b}/>
 <div className="infoacts"><Mark b={b} full/><button className="outline" onClick={()=>set('record')}>记录</button></div>
 <Info items={facts(b).slice(1)}/></aside>
 <div className="vnbody"><div className="titlerow"><h1>{bookTitle(b)}</h1><Rating b={b}/></div>
 <p className="orig-title">{[...new Set([b.alttitle,b.title])].filter(x=>x&&x!==bookTitle(b)).join('　/　')}</p>
 <div className="facts"><Relations rows={b.developers}/><span>{number(b.votecount)} 人评分</span><span>均分 {score(b.average)}</span>
 <button className="spoiler" title="全局剧透显示" onClick={()=>setup({spoilers:!prefs.spoilers})}>{prefs.spoilers?<Eye/>:<EyeOff/>}{prefs.spoilers?'显示剧透':'隐藏剧透'}</button></div>
 <nav className="tabs">{Object.entries(tabs).map(([k,n])=><button key={k} data-tab={k} aria-pressed={k===tab} onClick={()=>set(k)}>{n}</button>)}</nav>
 {tab==='about'&&<>
 <h2>故事简介</h2>{b.description?<Translation key={b.id} content={b.description}/>:<p>VNDB 暂无简介。</p>}
 <h2>标题与版本</h2><Info items={[['开发状态',['已完成','制作中','已取消'][b.devstatus]],['原作语言',languages[b.olang]||b.olang],['已发行语言',asList(b.languages,languages)],['别名',b.aliases.join('、')],['时长样本',number(b.length_votes)+' 票']]}/>
 <details><summary>所有标题 · {b.titles.length}</summary>{b.titles.map(t=><p key={t.lang}>{languages[t.lang]||t.lang}　{t.title} {t.official?'〔官方〕':''}</p>)}</details>
 <h2>主要标签</h2><TagList b={{tags:b.tags.filter(t=>!t.lie&&(!t.spoiler||prefs.spoilers)).sort((a,b)=>b.rating-a.rating).slice(0,12)}}/>
 <Outlets b={b}/>
 </>}
 {['release','character','quote'].includes(tab)&&<SubList key={tab} kind={tab} id={b.id}/>}
 {tab==='team'&&<Team b={b}/>}
 {tab==='pics'&&<Pictures images={b.screenshots}/>}
 {tab==='tags'&&<><p>标签后的数字为强度。点击名称查看说明，点击放大镜查找同类作品。</p><TagList b={b}/></>}
 {tab==='related'&&<div className="team">{b.relations.map(x=><button key={x.id} onClick={()=>open(x.id)}>{bookTitle(x)} <small>{linkMap[x.relation]||x.relation} {x.relation_official?'':'· 非官方'}</small></button>)}{!b.relations.length&&'暂无关联作品。'}</div>}
 {tab==='record'&&<RecordEditor b={b}/>}
 {tab==='discussion'&&<NovelDiscussion id={b.id}/>}
 </div></div>
}
function Entity({b,kind}){
 const {open,go,prefs}=useApp(),release=kind==='release';
 const names=b.languages?.map(l=>[languages[l.lang]||l.lang,l.mtl?'（机翻）':'',l.title?' '+l.title:''].join('')).join('、');
 const items={
  release:[['发布日期',b.released],['语言',names],['平台',asList(b.platforms,platforms)],['性质',[b.official?'官方':'非官方',b.patch?'补丁':'',b.freeware?'免费':''].filter(Boolean).join(' · ')],['年龄分级',b.minage===0?'全年龄':b.minage!=null?b.minage+'+':'未标注'],['配音',['','无配音','仅特定场景','部分配音','全语音'][b.voiced]],['引擎',b.engine],['分辨率',b.resolution?.join(' × ')],['发行媒介',b.media?.map(m=>m.medium+(m.qty?' × '+m.qty:'')).join('、')],['商品编号',b.gtin||b.catalog]],
  character:[['年龄',b.age],['生日',b.birthday?.join(' 月 ')],['身高',b.height&&b.height+' cm'],['血型',b.blood_type?.toUpperCase()]],
  producer:[['类型',({co:'公司',in:'个人',ng:'团体'})[b.type]||b.type],['语言',languages[b.lang]||b.lang]],
  staff:[['语言',languages[b.lang]||b.lang],['性别',({m:'男',f:'女',o:'其他'})[b.gender]]],
  tag:[['分类',{cont:'内容',tech:'技术',ero:'成人内容'}[b.category]],['作品数',number(b.vn_count)]],
  trait:[['特征分组',b.group_name],['角色数',number(b.char_count)]],quote:[['台词得分',b.score]]
 }[kind];
 return <div className="entitybody">{kind==='character'&&<div className="characterhero"><Cover b={b}/></div>}
 <h1>{kind==='quote'?'台词':bookTitle(b)}</h1><p>{[b.title,b.name,b.original,b.alttitle].filter(x=>x&&x!==bookTitle(b)).join(' / ')}</p>
 <Info items={[...items,['别名',b.aliases?.map(v=>v.name||v).join('、')]]}/>
 {kind==='producer'&&<ProducerRelations id={b.id}/>}
 <Translation content={b.description||b.notes||b.quote} source={kind==='quote'&&/[\u3040-\u30ff]/.test(b.quote)?'ja':'en'}/>
 {b.vns?.length>0&&<><h2>相关作品</h2><Relations rows={b.vns} role/></>}
 {kind==='quote'&&<Relations rows={[b.vn,b.character].filter(Boolean)}/>}
 {b.traits?.length>0&&<><h2>角色特征</h2><Relations rows={b.traits.filter(x=>!x.lie&&(!prefs.safe||!x.sexual))}/></>}
 {release&&<><h2>制作与发行</h2><Relations rows={b.producers}/><Outlets b={b}/>{b.images.length>0&&<Pictures images={b.images}/>}</>}
 {!release&&<Outlets b={b}/>}
 {['producer','staff','tag','character'].includes(kind)&&<button className="mainact" onClick={()=>go({page:'tags',f:kind==='tag'?{tags:{[b.id]:1},tagNames:{[b.id]:b.name}}:{[{producer:'dev',staff:'author',character:'person'}[kind]]:b.id}})}>按此条目筛选作品 <Search/></button>}
 {kind==='trait'&&<Linked heading="具有该特征的角色" kind="character" filters={['trait','=',b.id]}/>}
 {kind==='producer'&&<Linked heading="关联发行版" kind="release" filters={['producer','=', ['id','=',b.id]]}/>}
 {kind==='staff'&&<Linked heading="配音角色" kind="character" filters={['seiyuu','=', ['id','=',b.id]]}/>}
 </div>
}
export default function Detail(){
 const {r,close,remember,brandName}=useApp(),kind=kindFor(r.id);
 const graph=kind==='producer'&&!!r.graph;
 const state=useData(graph?null:detailQuery(kind,r.id)),b=state.data?.results[0];
 useEffect(()=>{if(b&&kind==='vn')remember(b)},[b]);
 useEffect(()=>{document.title=(graph?'厂商关系图 · '+r.id:b?bookTitle(b):r.id)+' · '+brandName},[b,r.id,brandName,graph]);
 if(graph)return <ProducerExplorer/>;
 return <section className="sheet details">
 <div className="trail"><button onClick={close}><ArrowLeft/>返回</button><span>{entities[kind]}　{r.id}</span><External id={r.id} label="在 VNDB 打开"/></div>
 <Status state={state} empty="VNDB 没有找到这个编号。">{b&&(kind==='vn'?<Novel b={b}/>:<Entity b={b} kind={kind}/>)}</Status></section>
}
