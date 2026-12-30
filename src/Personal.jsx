import React,{useState} from 'react';
import {ImagePlus,Trash2,Bookmark,Settings2,Cloud,ArrowUpRight,Download,History,Upload,Check,Palette,Search} from 'lucide-react';
import {useApp,Modal,External,engines,bookTitle,Cover,Grid,Status,Pager,Mark,Rating} from './ui.jsx';
import {send,db,useData} from './api.js';
import {names,listChange,plain} from './domain.mjs';
import {RecommendButton,Recommendations} from './Recommendations.jsx';

export function Preferences({type}){
 const {prefs:p,setup,defaults,dialog,apiKey,setKey,account,login,toast,custom,wallpaper,night,toggleTranslate,background,dailyArt}=useApp();
 const [token,setToken]=useState(''),[message,error]=useState(''),[busy,set]=useState(false);
 const style=type==='appearance',field=night?'nightBg':'dayBg';
 const check=(k,label)=><label className="option" key={k}><input type="checkbox" checked={!!p[k]} onChange={e=>setup({[k]:e.target.checked})}/>{label}</label>;
 const range=(k,label,max,unit)=><label className="ranger" key={k}>{label}<output>{p[k]}{unit}</output><input type="range" min="0" max={max} value={p[k]} onChange={e=>setup({[k]:Number(e.target.value)})}/></label>;
 const input=(k,label)=><label className="configlabel">{label}<input type="text" value={p[k]} onChange={e=>setup({[k]:e.target.value})}/></label>;
 async function upload(e){
  const file=e.target.files[0];if(!file)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>32*1024*1024){error('请选择不超过 32 MB 的 JPG、PNG 或 WebP 图片。');return}
  try{
   const img=new Image();img.src=URL.createObjectURL(file);await img.decode();
   await db('put','wall',file);if(custom)URL.revokeObjectURL(custom);
   wallpaper(img.src);setup({[field]:'custom'});error('');toast('背景已保存在本机');
  }catch{error('无法保存图片，请检查格式和剩余空间。')}
 }
 async function connect(){
  set(true);error('');
  try{const auth=await send('cloud',{action:'auth',token:token.trim()});login({...auth,token:token.trim()});setToken('');toast('已连接 '+auth.username)}
  catch(e){error(e.message)}finally{set(false)}
 }
 return <Modal title={style?'自定义外观':'翻译与账号'} close={()=>dialog('')}>
 {style?<>
 <label className="configlabel">应用名称<input type="text" maxLength={14} placeholder="旮VN旯" value={p.brand??'旮VN旯'} onChange={e=>setup({brand:e.target.value})}/></label>
 <h3>{night?'沉浸模式':'日间模式'}背景</h3>
 <div className="backchoices">{[['auto','每日封面',dailyArt],['plain','纯色'],...(custom?[['custom','我的图片',custom]]:[])].map(([k,label,src])=><button key={k} data-bg={k} style={src?{backgroundImage:'url('+src+')'}:undefined} aria-pressed={background===k} onClick={()=>setup({[field]:k})}>{label}</button>)}
 <label><ImagePlus/>本地图片<input aria-label="上传本地背景图片" accept="image/png,image/jpeg,image/webp" type="file" onChange={upload}/></label></div>
 {custom&&<button className="foldlink" onClick={async()=>{await db('delete','wall');URL.revokeObjectURL(custom);wallpaper('');setup({dayBg:p.dayBg==='custom'?'auto':p.dayBg,nightBg:p.nightBg==='custom'?'auto':p.nightBg})}}>删除本机背景</button>}
 <div className="choices">{check('night','沉浸首页与深色界面')}{check('paper','其他页面也使用背景')}</div>
 {range('shade','背景遮罩',85,'%')}{range('blur','背景模糊',18,'px')}{range('corners','圆角',24,'px')}
 <h3>强调色</h3><div className="swatches">{['','#2381e8','#146956','#a678e5','#c95487','#c47726'].map(c=><button key={c} aria-label={c||'书角朱红'} style={{background:c||(night?'#ff9680':'#bb3927')}} aria-pressed={p.accent===c} onClick={()=>setup({accent:c})}><Check/></button>)}<input type="color" aria-label="自选颜色" value={p.accent||'#bb3927'} onChange={e=>setup({accent:e.target.value})}/></div>
 <h3>布局与阅读</h3><div className="choices">
 {window.gaAndroid?check('quiet','减少动态效果'):check('narrow','收起侧栏')}{check('categories','首页分类速览')}{check('grid','结果用封面网格')}{window.gaAndroid?check('quick','长按作品速览'):<>{check('quick','右侧作品速览')}{check('hover','悬停更新速览')}</>}{check('safe','遮挡敏感图片')}{check('spoilers','显示剧透信息')}</div>
 <label className="flowlabel">每页作品<select value={p.per} onChange={e=>setup({per:+e.target.value})}>{[12,18,24,36,48].map(n=><option key={n} value={n}>{n} 部</option>)}</select></label>
 <button className="foldlink" onClick={()=>setup({...defaults,brand:'旮VN旯',engine:p.engine,deepseek:p.deepseek,ollama:p.ollama})}>恢复默认外观</button>
 </>:<>
 <h3>中文翻译</h3><div className="toolrow">{Object.entries(engines).filter(([k])=>!window.gaAndroid||['free','deepseek'].includes(k)).map(([k,label])=><button key={k} aria-pressed={p.engine===k} onClick={()=>setup({engine:k})}>{label}</button>)}</div>
 <label className="option"><input type="checkbox" checked={!!p.autoTranslate} onChange={toggleTranslate}/>自动汉化可见的正文与讨论</label>
 <p>开启后，屏幕内的作品资料、评论和论坛内容会自动交给所选引擎，优先读取已有译文。使用在线服务会消耗额度，DeepSeek 可能产生费用。单条仍可切回原文。</p>
 {p.engine==='free'&&<p>免密钥。手动或自动翻译的公开资料会发送给 MyMemory，匿名额度每天 5,000 字符。<External url="https://mymemory.translated.net/doc/usagelimits.php" label="额度说明"/></p>}
 {p.engine==='browser'&&<p>{globalThis.Translator?'浏览器支持本地翻译，首次使用可能下载语言包。':'当前浏览器不支持本地翻译，可使用新版桌面 Chrome 或其他引擎。'}</p>}
 {p.engine==='deepseek'&&<><p>手动或自动翻译时会把正文发送给 DeepSeek，按 API 用量计费。<External url="https://api-docs.deepseek.com/zh-cn/quick_start/pricing/" label="查看价格"/></p>
 <label className="configlabel">DeepSeek API 密钥<input type="password" autoComplete="off" placeholder="sk-…" value={apiKey} onChange={e=>setKey(e.target.value)}/></label>{input('deepseek','模型名称')}</>}
 {p.engine==='ollama'&&<><p>使用本机 127.0.0.1:11434，请先运行 Ollama 并下载所选模型。<External url="https://ollama.com/" label="Ollama"/></p>{input('ollama','本地模型名称')}</>}
 <p>{window.gaAndroid?'译文缓存在本机。密钥和令牌仅用于本次会话，应用进程结束后需重新输入。':'译文按引擎、模型及原文缓存在此浏览器。密钥与令牌仅在当前页面内存中，刷新即清空。'}</p>
 <h3>VNDB 账户</h3>{account?<><p>{account.username} · {account.id}　{account.permissions.includes('listwrite')?'可更新列表':'只读'}</p><button className="outline" onClick={()=>login(null)}>断开连接</button></>:<>
 <p>不登录即可查资料、使用本地书架。登录后可读取个人列表，写入需 listwrite 权限。<External id="u/tokens" label="生成令牌"/></p>
 <label className="configlabel">VNDB 令牌<input type="password" autoComplete="off" value={token} onChange={e=>setToken(e.target.value)}/></label><button className="outline" disabled={!token.trim()||busy} onClick={connect}>{busy?'正在验证…':'连接 VNDB'}</button></>}
 <div className="toolrow"><External label="VNDB 首页"/><External id="t" label="论坛"/><External id="u/new" label="注册"/></div>
 </>}
 {message&&<p className="warn" role="alert">{message}</p>}<button className="mainact done" onClick={()=>dialog('')}>完成</button>
 </Modal>
}
export function RecordEditor({b}){
 const {shelf,save,account,toast,dialog}=useApp(),record=shelf[b.id]||{};
 const [status,select]=useState(record.status||'5'),[vote,rate]=useState(record.vote||''),[notes,write]=useState(record.notes||''),[busy,set]=useState(false),[message,error]=useState('');
 async function sync(){
  let change;try{change=listChange(status,vote,notes)}catch(e){error(e.message);return}
  if(!confirm('将状态改为「'+names[status]+'」并移除其他默认状态。非空评分和笔记会覆盖 VNDB 上的对应内容，保留自定义标签。确认更新 '+account.username+' 的此条记录？'))return;
  set(true);error('');
  try{await send('cloud',{action:'patch',id:b.id,change:{status,vote,notes},token:account.token});save(b,{status,vote,notes});toast('已更新本地与 VNDB 记录')}
  catch(e){error(e.message)}finally{set(false)}
 }
 return <div className="record"><h2>我的记录</h2>
 <div className="toolrow">{Object.entries(names).map(([k,n])=><button key={k} aria-pressed={k===status} onClick={()=>select(k)}>{n}</button>)}</div>
 <label className="configlabel">我的评分<input type="number" min="1" max="10" step="0.1" value={vote} placeholder="1.0～10.0，可留空" onChange={e=>rate(e.target.value)}/></label>
 <label className="configlabel">笔记<textarea rows="5" value={notes} onChange={e=>write(e.target.value)}/></label>
 <div className="toolrow"><button className="mainact" onClick={()=>{try{listChange(status,vote,notes);save(b,{status,vote,notes});error('')}catch(e){error(e.message)}}}>保存到本地</button>
 {account?.permissions.includes('listwrite')?<button disabled={busy} onClick={sync}>更新 VNDB 列表</button>:<button onClick={()=>dialog('settings')}>连接有写入权限的令牌</button>}</div>
 <p>本地记录不会自动同步。向 VNDB 提交的笔记可能公开，请勿包含隐私。</p>{message&&<p role="alert" className="warn">{message}</p>}</div>
}
function Remote(){
 const {r,go,open,account,dialog,save}=useApp();
 const [value,set]=useState(r.user||'');
 const user=r.user||account?.id;
 const state=useData(user?{action:'list',user,label:r.label,page:r.p||1,token:user===account?.id?account.token:''}:null,true);
 return <>
 <form className="toolrow" onSubmit={e=>{e.preventDefault();go({page:'cloud',user:value.trim()})}}>
 <input required pattern="u[0-9]+" value={value} onChange={e=>set(e.target.value)} placeholder="用户编号，如 u2" aria-label="用户编号"/><button>查公开列表</button>
 {account?<button type="button" onClick={()=>{go({page:'cloud'});set('')}}>我的 VNDB</button>:<button type="button" onClick={()=>dialog('settings')}>连接我的账户</button>}
 </form>
 {user&&<><h2>{user===account?.id?account.username:user} 的列表 <External id={user}/></h2>
 <div className="tabs">{Object.entries({0:'全部',...names}).map(([k,n])=><button key={k} aria-pressed={k===(r.label||'0')} onClick={()=>go({...r,label:k==='0'?'':k,p:1})}>{n}</button>)}</div>
 <Status state={state}>{state.data?.results.map(x=><div className="cloudline" key={x.id}><button onClick={()=>open(x.id)}><span className="characterpic"><Cover b={x.vn}/></span><span>{bookTitle(x.vn)}<small>{x.labels.map(l=>names[l.id]||l.label).join(' · ')}　{x.vote?'评分 '+x.vote/10:''}</small></span></button><Mark b={x.vn}/></div>)}
 <Pager p={r.p} more={state.data?.more} change={p=>go({...r,p})}/></Status></>}
 </>;
}
export function Personal(){
 const {r,shelf,write,historyList,recent,toast,open,nav}=useApp();
 const [q,set]=useState(''),[label,filter]=useState('0');
 const history=r.page==='history',cloud=r.page==='cloud';
 const rows=(history?historyList:Object.values(shelf).filter(v=>label==='0'||v.status===label).sort((a,b)=>b.updated-a.updated).map(v=>v.book)).filter(b=>[bookTitle(b),b.title,b.id].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 function backup(){
  if(window.gaAndroid){
   window.gaAndroid.backup({format:1,shelf}).then(()=>toast('书架已导出')).catch(e=>toast(e.message));
   return;
  }
  const a=document.createElement('a');a.download='旮VN旯书架.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({format:1,shelf},null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 }
 async function restore(e){
  try{
   const file=e.target.files[0];if(!file||file.size>3500000)throw Error();
   const data=JSON.parse(await file.text());if(data.format!==1||!data.shelf)throw Error();
   for(const [k,v] of Object.entries(data.shelf))if(!/^v[1-9]\d*$/.test(k)||v?.book?.id!==k||typeof v.book.title!=='string'||!(v.status in names))throw Error();
   write({...data.shelf,...shelf});toast('已合并书架，原有记录优先');
  }catch{toast('无法读取备份文件，请选择本应用导出的书架 JSON。')}
  e.target.value='';
 }
 return <section className="sheet"><div className="sheettitle"><h1>{cloud?<Cloud/>:history?<History/>:<Bookmark/>}{cloud?'VNDB 列表':history?'浏览历史':'我的书架'}</h1>
 <small>{cloud?'可查看公开列表或使用令牌登录':window.gaAndroid?'仅保存在本机':'仅保存在此浏览器'}</small>{!history&&!cloud&&<RecommendButton source="shelf"/>}</div>
 {!history&&!cloud&&r.recommend&&<Recommendations/>}
 {cloud?<Remote/>:<>
 <div className="toolrow"><input type="search" value={q} placeholder="在记录中搜索" aria-label="搜索记录" onChange={e=>set(e.target.value)}/>
 {history?<button disabled={!rows.length} onClick={()=>{if(confirm('清空所有本地浏览历史？'))recent([])}}><Trash2/>清除历史</button>:<>
 <button onClick={backup}><Download/>导出书架</button><label className="import"><Upload/>合并备份<input type="file" accept="application/json" onChange={restore}/></label><button onClick={()=>nav('cloud')}><Cloud/>VNDB 列表</button></>}</div>
 {!history&&<div className="tabs">{Object.entries({0:'全部',...names}).map(([k,n])=><button key={k} aria-pressed={label===k} onClick={()=>filter(k)}>{n}</button>)}</div>}
 {rows.length?<Grid rows={rows}/>:<div className="hint">暂无记录。<button onClick={()=>nav('home')}>去发现作品</button></div>}</>}
 </section>
}
