import React,{useEffect,useMemo,useRef,useState} from 'react';
import {
 ArrowLeft,ArrowRight,ArrowUpRight,Building2,ChevronLeft,ChevronRight,ChevronDown,
 CircleDot,GitBranch,GitFork,Maximize2,Minus,Network,Plus,
 RotateCcw,Search,Shapes,X,History,BookOpen,Waypoints
} from 'lucide-react';
import {useApp,External,number} from './ui.jsx';
import {languages} from './domain.mjs';
import {zoom,mapGesture} from './graph-gestures.mjs';
import {relations,network,buildGraph,findProducers,pathTo,radialMap} from './producer-graph.mjs';

const phone=typeof __PHONE__!=='undefined'&&__PHONE__;
const types={co:'公司',in:'个人',ng:'团体'};
const families={company:['公司',Building2],brand:['品牌',Shapes],origin:['源流',GitFork],history:['沿革',History]};
const order=Object.keys(relations);
const sortLinks=node=>Array.from(node?.links||[]).sort((a,b)=>order.indexOf(a[1])-order.indexOf(b[1]));
const labelFor=node=>[node.name,node.original,node.id].filter(Boolean).join(' · ');
const openMap=(id,graph=id)=>({page:'library',kind:'producer',id,graph});
let index,loading;
async function fetchIndex(){
 const res=await fetch('/producer-relations.json');
 if(!res.ok)throw Error('无法读取索引');
 return res.json();
}
async function readIndex(){
 const data=await (globalThis.gaAndroid?.producerIndex||fetchIndex)();
 index={db:buildGraph(data),date:data.date};
 return index;
}
function useIndex(){
 const [value,set]=useState(index),[error,fail]=useState(false),[attempt,retry]=useState(0);
 useEffect(()=>{
  if(index){set(index);return}
  let live=true;
  loading??=readIndex().catch(err=>{loading=null;throw err});
  loading.then(data=>{if(live)set(data)}).catch(()=>{if(live)fail(true)});
  return()=>{live=false};
 },[attempt]);
 const status=error?<div className="rg-error" role="alert">未能读取厂商索引。<button onClick={()=>{fail(false);retry(n=>n+1)}}><RotateCcw/>重试</button></div>
  :!value?<div className="rg-busy" role="status">正在读取厂商关系…</div>:null;
 return {...value,status};
}
function Badge({kind}){
 const {group,label}=relations[kind],Icon=families[group][1];
 return <span className="rg-badge" data-family={group}><Icon/>{label}</span>
}
function OtherName({node}){
 return <span className="rg-name"><strong>{node.name}</strong>{node.original&&<small>{node.original}</small>}</span>
}

export function ProducerHit({id,children}){
 const {go}=useApp(),{db}=useIndex();
 const item=db?.get(id);
 if(!item)return children;
 return <div className="rg-hit">
  {children}
  <button data-graph={id} title={item.name+' · '+item.links.size+' 家直接关联'} onClick={()=>go(openMap(id))}>
   <Waypoints/>关系图<span>{item.links.size}</span>
  </button>
 </div>
}

export function ProducerRelations({id}){
 const {go,open}=useApp(),{db,date,status}=useIndex();
 const [all,expand]=useState(false);
 const links=sortLinks(db?.get(id)),count=links.length;
 return <section className="producer-relations rg" aria-label="厂商关系">
  <div className="rg-summary">
   <h2><Network/>厂商关系{!!count&&<small>{count}</small>}</h2>
   {count?<button data-graph={id} className="rg-primary" onClick={()=>go(openMap(id))}><Waypoints/>展开关系图<ArrowRight/></button>
    :<External id={id+'/rg'} label="原站关系图"/>}
  </div>
  {status||(count?<div className="rg-links">
   {links.slice(0,all?count:4).map(([pid,kind])=>{
    const node=db.get(pid);
    return <button key={pid} data-relation={kind} data-open={pid} title={labelFor(node)} onClick={()=>open(pid)}>
     <Badge kind={kind}/><OtherName node={node}/><ChevronRight/>
    </button>
   })}
  </div>:<p>当前索引暂无这家厂商的关联记录。</p>)}
  {date&&<div className="rg-source">
   {count>4&&<button aria-expanded={all} onClick={()=>expand(!all)}>{all?'收起关联':'显示全部 '+count+' 家'}<ChevronDown/></button>}
   <span>VNDB 索引 · {date}</span>
  </div>}
 </section>
}

function Path({db,path,focus}){
 const ref=useRef(null);
 useEffect(()=>{if(ref.current)ref.current.scrollLeft=ref.current.scrollWidth},[path]);
 return <nav ref={ref} className="rg-path" aria-label="从起点到当前厂商的最短路径">
  {path.map((pid,i)=><React.Fragment key={pid}>
   {i>0&&<span><ArrowRight/>{relations[db.get(path[i-1]).links.get(pid)].label}</span>}
   <button aria-current={i===path.length-1?'step':undefined} onClick={()=>focus(pid)} title={labelFor(db.get(pid))}>{db.get(pid).name}</button>
  </React.Fragment>)}
 </nav>
}

function DirectMap({db,center,focus,hover,highlight}){
 const {open}=useApp(),node=db.get(center),links=sortLinks(node);
 const [page,move]=useState(0);
 const per=phone?4:8,pages=Math.ceil(links.length/per);
 const swipe=useRef(null),until=useRef(0);
 const slides=phone&&pages>1?{
  onTouchStart:e=>{swipe.current=e.touches.length===1?e.touches[0]:null},
  onTouchCancel:()=>{swipe.current=null},
  onTouchEnd:e=>{
   const from=swipe.current;
   swipe.current=null;
   if(!from||e.touches.length)return;
   const to=e.changedTouches[0],dx=to.clientX-from.clientX,dy=to.clientY-from.clientY;
   if(Math.abs(dx)>44&&Math.abs(dx)>1.4*Math.abs(dy)){
    until.current=Date.now()+300;
    move(n=>Math.max(0,Math.min(pages-1,n+(dx<0?1:-1))));
   }
  },
  onClickCapture:e=>{if(Date.now()<until.current&&e.detail){e.stopPropagation();e.preventDefault()}}
 }:{};
 const shown=links.slice(per*page,per*(page+1));
 const sides=[[],[]];
 for(const row of shown){
  const before=['par','ori','ipa','old'].includes(row[1]);
  sides[before?0:1].push(row);
 }
 // Keep the focal card centered, including studios with only parent relationships.
 while(Math.abs(sides[0].length-sides[1].length)>1){
  const from=sides[0].length>sides[1].length?0:1;
  sides[1-from].push(sides[from].pop());
 }
 if(shown.length===1&&sides[1].length)sides.reverse();
 const rows=Math.max(...sides.map(list=>list.length));
 return <div className="rg-direct" data-single={shown.length===1} data-stacked={shown.length>2}>
  <div className="rg-tree" {...slides} style={{'--rows':rows}} key={page}>
   {!phone&&<svg className="rg-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {sides.map((list,i)=>list.map(([id,rel],j)=>{
     const y=100*(j+.5)/list.length,x=i?100:0;
     return <path key={id} data-family={relations[rel].group} data-lit={id===hover}
      d={`M50 50 C${i?90:10} 50 ${i?60:40} ${y} ${x} ${y}`}/>
    }))}
   </svg>}
   <button className="rg-center" title={'打开资料 · '+labelFor(node)} data-profile={center} onClick={()=>open(center)}>
    <span className="rg-center-label"><CircleDot/>当前厂商{phone&&<span className="rg-id">{node.id} · {node.links.size} 家直连</span>}<ArrowUpRight/></span>
    <strong className={node.name.length>18?'rg-long':''}>{node.name}</strong>{node.original&&<small>{node.original}</small>}
    {!phone&&<span className="rg-serial">{node.id}　{types[node.type]} · {languages[node.lang]||node.lang}</span>}
   </button>
   {sides.map((list,i)=><div key={i} className={'rg-branch side'+i}>
    {list.map(([pid,kind],j)=>{
     const n=db.get(pid);
     return <button key={pid} data-focus={pid} className="rg-card" data-family={relations[kind].group}
       style={{'--delay':j*28+'ms'}} title={'以此为中心 · '+labelFor(n)} data-lit={pid===hover}
       onClick={()=>focus(pid)} onMouseEnter={()=>highlight(pid)} onMouseLeave={()=>highlight('')}
       onFocus={()=>highlight(pid)} onBlur={()=>highlight('')}>
      <span className="rg-card-top"><Badge kind={kind}/><small>{pid}</small></span>
      <OtherName node={n}/>
      <span className="rg-joint"/>
     </button>
    })}
   </div>)}
  </div>
  {pages>1&&<div className="rg-page">{phone&&<small>左右滑动翻页</small>}
   <button aria-label="上一组关联" disabled={!page} onClick={()=>move(page-1)}><ChevronLeft/></button>
   <span>{page+1} / {pages}</span>
   <button aria-label="下一组关联" disabled={page+1===pages} onClick={()=>move(page+1)}><ChevronRight/></button>
  </div>}
 </div>
}

function Directory({net,db,center,focus,highlight,hover,full}){
 const {open}=useApp(),node=db.get(center);
 const [input,type]=useState(''),[visible,more]=useState(40),[all,toggle]=useState(full);
 useEffect(()=>toggle(full),[full]);
 const q=input.trim(),entries=useMemo(()=>sortLinks(node).map(([id])=>id),[node]);
 const ids=useMemo(()=>q?findProducers(db,net.ids,q):all?net.ids.slice(1):entries,[db,net,entries,q,all]);
 const list=useRef(null);
 useEffect(()=>{more(40);list.current.scrollTop=0},[input,all]);
 return <aside className="rg-dir" aria-label="关联厂商">
  <div className="rg-dirhead">
   <h2>关联厂商<small>{number(ids.length)}</small></h2>
   {!q&&<button aria-pressed={all} onClick={()=>toggle(!all)}>{all?'只看直连':'查看全网'}<ChevronRight/></button>}
  </div>
  <form onSubmit={e=>{e.preventDefault();if(ids.length)focus(ids[0])}}>
   <Search/><input type="search" enterKeyHint="search" aria-label="在关系网中查找厂商" placeholder="搜厂商名、别名或 p 编号"
    value={input} onChange={e=>type(e.target.value)} onKeyDown={e=>{if(e.key==='Escape'){type('');e.preventDefault()}}}/>
   {q&&<button type="button" aria-label="清空厂商搜索" onClick={()=>type('')}><X/></button>}
  </form>
  <div ref={list} className="rg-results">
   {ids.slice(0,visible).map(id=>{
    const n=db.get(id),kind=node.links.get(id);
    return <div className="rg-row" key={id} data-lit={hover===id} onMouseEnter={()=>highlight(id)} onMouseLeave={()=>highlight('')}>
     <button className="rg-item" data-focus={id} onClick={()=>focus(id)} title={'定位到 '+labelFor(n)}>
      <span>{kind?<Badge kind={kind}/>:<small>{id===center?'当前厂商':net.depth.get(id)+' 步可达'}</small>}<small>{id}</small></span>
      <OtherName node={n}/>
     </button>
     <button data-profile={id} title={'查看资料 · '+n.name} aria-label={'查看 '+n.name+' 的资料'} onClick={()=>open(id)}><ArrowUpRight/></button>
    </div>
   })}
   {ids.length>visible&&<button className="rg-more" onClick={()=>more(n=>n+60)}>显示更多<ChevronDown/></button>}
   {!ids.length&&<p>当前关系网内没有匹配的厂商。</p>}
  </div>
 </aside>
}
const initial={x:0,y:0,scale:1};
// Only the full network uses a canvas. The same producers remain keyboard
// accessible through the directory even for components with over 1,000 nodes.
function WholeMap({db,net,center,hover,highlight,focus}){
 const {night,prefs}=useApp();
 const canvas=useRef(null),gesture=useMemo(mapGesture,[]),placed=useRef(new Map());
 const [view,set]=useState(initial),[size,resize]=useState({width:1,height:1});
 const points=useMemo(()=>radialMap(net),[net]);
 const hubs=useMemo(()=>[...net.ids].sort((a,b)=>db.get(a).links.size-db.get(b).links.size),[db,net]);
 const labels=useRef([]);
 const bounds=useMemo(()=>{
  const pointsList=[...points.values()];
  const xs=pointsList.map(n=>n.x),ys=pointsList.map(n=>n.y);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  return {x:(x1+x0)/2,y:(y1+y0)/2,width:x1-x0,height:y1-y0};
 },[points]);
 useEffect(()=>{
  const c=canvas.current;
  const observer=new ResizeObserver(([entry])=>resize(entry.contentRect));
  observer.observe(c);
  const wheel=e=>{
   if(e.ctrlKey||e.metaKey)return;
   e.preventDefault();
   const box=c.getBoundingClientRect();
   set(v=>zoom(v,v.scale*Math.exp(-.0018*e.deltaY),e.clientX-box.x-box.width/2,e.clientY-box.y-box.height/2));
  };
  c.addEventListener('wheel',wheel,{passive:false});
  return()=>{observer.disconnect();c.removeEventListener('wheel',wheel)};
 },[]);
 useEffect(()=>{
  const el=canvas.current,ctx=el.getContext('2d'),{width:w,height:h}=size;
  const ratio=Math.min(2,window.devicePixelRatio||1);
  if(el.width!==Math.round(w*ratio)||el.height!==Math.round(h*ratio)){
   el.width=Math.round(w*ratio);el.height=Math.round(h*ratio);
  }else ctx.clearRect(0,0,w,h);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const theme=getComputedStyle(el);
  const get=name=>theme.getPropertyValue(name).trim();
  const ink=get('--txt'),active=get('--aoac'),paper=get('--surface');
  const colors=Object.fromEntries(Object.keys(families).map(k=>[k,get('--rg-'+k)]));
  // On the handset the legend and zoom buttons are outside the canvas.
  const kx=(w-(phone?32:70))/Math.max(2.7,bounds.width);
  const ky=(h-(phone?48:126))/Math.max(2.7,bounds.height);
  const coords=new Map();
  for(const [id,p] of points)coords.set(id,{
   x:w/2+view.x+(p.x-bounds.x)*kx*view.scale,
   y:h/2+view.y+(p.y-bounds.y)*ky*view.scale
  });
  placed.current=coords;
  const path=new Set(pathTo(net,hover));
  const dense=coords.size>100,compact=phone&&dense&&w<560;
  for(const [a,b,rel] of net.edges){
   const start=coords.get(a),end=coords.get(b);
   const lit=path.has(a)&&path.has(b)||a===hover||b===hover;
   ctx.lineWidth=lit?2:dense?1:1.5;
   ctx.strokeStyle=lit?active:colors[relations[rel].group];
   ctx.globalAlpha=lit ? .94 : hover ? .1 : dense ? .37 : .52;
   ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.lineTo(end.x,end.y);ctx.stroke();
  }
  ctx.globalAlpha=1;
  const dots=hubs.filter(id=>id!==center&&id!==hover).concat(center);
  if(hover&&coords.has(hover))dots.push(hover);
  for(const id of dots){
   const {x,y}=coords.get(id);
   if(x<0||x>w||y<0||y>h)continue;
   const node=db.get(id),parent=net.parent.get(id),kind=parent&&db.get(parent).links.get(id);
   const lit=path.has(id)||hover===id||center===id;
   const radius=lit?5:Math.min(8,Math.max(.8,(dense?(compact ? .58 : 1.04):2.7)
     +Math.sqrt(node.links.size)*(compact ? .4 : .57)+Math.log2(view.scale)*.9));
   ctx.fillStyle=lit?active:colors[relations[kind].group];
   ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);ctx.fill();
   if(lit||radius>4){
    ctx.strokeStyle=paper;ctx.lineWidth=1.3;ctx.stroke();
   }
  }
  const drawn=[];
  labels.current=drawn;
  for(const id of new Set([hover,center,...hubs.slice().reverse()])){
   if(!coords.has(id)||!id)continue;
   const {x,y}=coords.get(id),node=db.get(id);
   if(x<0||x>w||y<0||y>h)continue;
   const main=id===center||id===hover;
   if(dense&&!main&&node.links.size<16/view.scale)continue;
   const name=node.name.length>24?node.name.slice(0,23)+'…':node.name;
   ctx.font=(main?'600 13px':'500 11px')+' system-ui, sans-serif';
   const width=Math.min(w-6,ctx.measureText(name).width+16);
   const left=Math.max(3,Math.min(w-width-3,x-width/2)),top=y<36?y+10:y-32;
   if(drawn.some(([a,b,right])=>left<right+4&&left+width+4>a&&Math.abs(b-top)<25))continue;
   drawn.push([left,top,left+width,id]);
   ctx.fillStyle=main?active:paper;
   ctx.beginPath();ctx.roundRect(left,top,width,22,6);ctx.fill();
   ctx.fillStyle=main?(night?'#23201f':'#fff'):ink;
   ctx.fillText(name,left+8,top+15,Math.max(1,width-16));
  }
 },[net,db,center,points,bounds,hubs,view,size,hover,night,prefs.accent]);
 function near(e){
  const rect=e.currentTarget.getBoundingClientRect();
  const x=e.clientX-rect.x,y=e.clientY-rect.y;
  for(const [left,top,right,id] of labels.current)if(x>left&&x<right&&y>top&&y<top+22)return id;
  let nearest='',distance=phone?17:12;
  for(const [id,p] of placed.current){
   const d=Math.hypot(p.x+rect.x-e.clientX,p.y+rect.y-e.clientY);
   if(d<distance){nearest=id;distance=d}
  }
  return nearest;
 }
 function local(e){
  const rect=e.currentTarget.getBoundingClientRect();
  return {x:e.clientX-rect.x-rect.width/2,y:e.clientY-rect.y-rect.height/2};
 }
 function press(e){
  e.currentTarget.setPointerCapture(e.pointerId);
  gesture.down(e.pointerId,local(e),near(e));
  highlight('');
 }
 function drag(e){
  if(!gesture.pressed(e.pointerId)){
   if(!phone&&e.pointerType==='mouse'){
    const id=near(e);highlight(id);e.currentTarget.style.cursor=id?'pointer':'';
   }
   return;
  }
  const update=gesture.move(e.pointerId,local(e));
  if(update){e.currentTarget.style.cursor='';set(update)}
 }
 function release(e){
  const pid=gesture.up(e.pointerId);
  if(pid){if(phone)highlight(pid);else focus(pid)}
 }
 function cancel(e){gesture.up(e.pointerId,true)}
 return <div className="rg-map">
  <canvas ref={canvas} aria-label={phone?'单指拖动，双指缩放，轻点节点预览厂商':'厂商关系网络，可拖动、滚轮缩放。也可用关联厂商列表定位。'}
   onPointerDown={press} onPointerMove={drag} onPointerUp={release}
   onPointerLeave={()=>{if(!phone)highlight('')}} onPointerCancel={cancel} onLostPointerCapture={cancel}/>
  <div className="rg-zoom">
   <button aria-label="缩小关系图" disabled={view.scale<=.7} onClick={()=>set(v=>zoom(v,v.scale/1.5))}><Minus/></button>
   {Math.round(view.scale*100)}%
   <button aria-label="放大关系图" disabled={view.scale>=50} onClick={()=>set(v=>zoom(v,v.scale*1.5))}><Plus/></button>
   <button aria-label="重置视图" onClick={()=>{highlight('');set(initial)}}><Maximize2/></button>
  </div>
   {phone&&hover&&db.has(hover)&&<div className="rg-peek">
   <button className="rg-pick" data-focus={hover} onClick={()=>focus(hover)}>
    <span><small>{hover===center?'当前厂商':net.depth.get(hover)+' 步可达'} · {hover}</small>
     <strong>{db.get(hover).name}</strong></span>
    <span>查看关系<ChevronRight/></span>
   </button>
   <button aria-label="关闭节点预览" onClick={()=>highlight('')}><X/></button>
  </div>}
  {!phone&&hover&&db.has(hover)&&<span className="rg-floating">{labelFor(db.get(hover))} · {net.depth.get(hover)} 步可达</span>}
 </div>
}

function Workbench({db,root,date}){
 const {go,r,open}=useApp();
 const [mode,change]=useState('direct'),[hover,highlight]=useState('');
 const start=useMemo(()=>network(db,root),[db,root]);
 const center=start.parent.has(r.graph)?r.graph:root;
 const node=db.get(center),net=useMemo(()=>center===root?start:network(db,center),[db,start,center,root]);
 const path=useMemo(()=>pathTo(start,center),[start,center]);
 function focus(pid){
  if(!start.parent.has(pid))return;
  if(phone)document.activeElement?.blur();
  highlight('');change('direct');go(openMap(root,pid),phone);
 }
 const full=mode==='network',find=phone&&mode==='find';
 function switchMode(next){
  highlight('');change(next);
  if(phone)window.scrollTo(0,0);
 }
 return <>
  <div className="rg-heading">
   <div><h1><Network/>厂商关系图</h1><small>VNDB 索引 · {date}</small></div>
   <div className="rg-mode">
    <button data-mode="direct" aria-pressed={mode==='direct'} onClick={()=>switchMode('direct')}><GitBranch/>直接关系</button>
    <button data-mode="network" aria-pressed={full} onClick={()=>switchMode('network')}><Waypoints/>全网概览</button>
    {phone&&<button data-mode="find" aria-pressed={find} onClick={()=>switchMode('find')}><Search/>查找</button>}
   </div>
  </div>
  <section className="rg-workbench" data-center={center} data-view={mode}>
   {!find&&<div className="rg-work">
    <div className="rg-top" data-root={center===root}>
     <Path {...{db,path,focus}}/>
     {center!==root&&<button className="rg-reset" onClick={()=>focus(root)} aria-label="回到起点"><RotateCcw/>回到起点</button>}
    </div>
    <div className="rg-art">
     {(!phone||full)&&<div className="rg-key">
      {Object.entries(families).map(([id,[name]])=><span key={id} data-family={id}><i/>{name}</span>)}
     </div>}
     {full?<WholeMap key={center} {...{db,net,center,focus,hover,highlight}}/>:<DirectMap key={center} {...{db,center,focus,hover,highlight}}/>}
    </div>
    <div className="rg-actions">
     <div><strong>{node.name}</strong><small>{node.links.size} 家直连　·　全网 {number(net.ids.length)} 家</small></div>
     <button className="rg-sub" data-profile={center} onClick={()=>open(center)}>厂商资料<ArrowUpRight/></button>
     <button className="rg-primary" data-works={center} onClick={()=>go({page:'tags',f:{dev:center}})}><BookOpen/>开发作品</button>
    </div>
   </div>}
   {(!phone||find)&&<Directory key={center} {...{net,db,center,focus,highlight,hover,full}}/>}
  </section>
  <div className="rg-notes">
   {phone?<span>{find?'可以用原名、别名或编号查找同一关系网内的厂商。':full?'单指拖动，双指缩放。点节点预览厂商。':'轻点关联厂商切换中心，点中间卡片查看资料。'}</span>:
   <span>{full?'拖动画布平移，滚轮缩放。悬停查看路径，点击节点查看直连关系。':'点击关联厂商切换中心，点击中心卡片打开资料。关系名称以当前厂商为准。'}</span>}
   <External id={center+'/rg'} label="VNDB 原站关系图"/>
  </div>
 </>
}

export function ProducerExplorer(){
 const {r,open,close}=useApp(),{db,date,status}=useIndex();
 return <section className="sheet rg rg-explorer">
  {!phone&&<div className="rg-back"><button onClick={()=>history.state?.inside?close():open(r.id)}><ArrowLeft/>返回</button>
   <button onClick={()=>open(r.id)}>{db?.get(r.id)?.name||r.id} · 制作商</button>
  </div>}
  {status||(db.has(r.id)?<Workbench root={r.id} db={db} date={date}/>:<div className="hint">
   当前索引暂无这家厂商的关系记录。<External id={r.id+'/rg'} label="原站关系图"/>
  </div>)}
 </section>
}
// The Android directory can search the complete snapshot without a Kana request.
export function OfflineProducers(){
 const {db,date,status}=useIndex(),{r,go}=useApp();
 const [visible,more]=useState(24);
 const ids=useMemo(()=>db?[...db.keys()].sort((a,b)=>db.get(b).links.size-db.get(a).links.size):[],[db]);
 const matches=useMemo(()=>findProducers(db,ids,r.q||''),[db,ids,r.q]);
 const type=q=>{more(24);go({...r,q},false,true)};
 function show(id){document.activeElement?.blur();go(openMap(id))}
 if(status)return <div className="rg">{status}</div>;
 return <div className="rg rg-dir rg-lookup">
  <div className="rg-dirhead"><h2><Network/>厂商关系图<small>{number(matches.length)}</small></h2><small>离线 · {date}</small></div>
  <form onSubmit={e=>{e.preventDefault();if(matches.length)show(matches[0])}}>
   <Search/><input aria-label="搜索离线厂商" type="search" enterKeyHint="search" value={r.q||''}
     onChange={e=>type(e.target.value)} placeholder="搜厂商名、别名或 p 编号"/>
   {r.q&&<button type="button" aria-label="清空离线搜索" onClick={()=>type('')}><X/></button>}
  </form>
  {matches.slice(0,visible).map(id=>{
   const node=db.get(id);
   return <button key={id} className="rg-offline-item" data-graph={id} onClick={()=>show(id)}>
    <OtherName node={node}/><small>{id} · {node.links.size} 家关联</small><ChevronRight/>
   </button>
  })}
  {!matches.length&&<p>离线索引仅收录有关联记录的厂商。可切回制作商查询完整资料。</p>}
  {matches.length>visible&&<button className="rg-more" onClick={()=>more(n=>n+40)}>显示更多<ChevronDown/></button>}
 </div>
}
