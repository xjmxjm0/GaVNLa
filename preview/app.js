const books=catalog.books;
const get=id=>books.find(b=>b.id===id);
const text=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const ico=name=>vectors[name]||'';
const score=b=>(b.rating/10).toFixed(2);
const primary=b=>b.dev.split(' / ')[0];
const count=n=>n.toLocaleString('en-US');
const duration=b=>(Math.round(b.minutes/60))+' 小时';
const year=b=>b.released.slice(0,4);
const colors=['#2381e8','#146956','#bbadff'];
const saved=new Set(), recent=[];
const desc={
 v20424:'暑假，羽依里独自前往濑户内海的鸟白岛，整理祖母留下的遗物。海风、旧相册，还有一群同样留在岛上的人，组成了这个夏天。',
 v34:'世界已成废墟，一座百货大楼的天象馆里，机器人星野梦美依然守着那台投影仪。三十年后，她终于等来了一位客人。',
 v2002:'秋叶原的一间小小实验室里，冈部伦太郎和伙伴们偶然发现，他们改装的微波炉竟然能把短信发往过去。',
 v7771:'学园祭临近，轻音乐同好会却只剩下最后一个人。某个放学后的傍晚，吉他、钢琴和歌声第一次重合。',
 v777:'在山丘上的洋馆里，两位少女和一个刚刚来到城市的少年，开始了一段不寻常的共同生活。',
 v12849:'反重力鞋让人类学会了飞行。在四岛列岛的上空，一场名为飞翔马戏团的竞技比赛即将开始。',
 v19073:'在一座温泉小镇，一把世代供奉的神刀被意外折断。为此，回到家乡的将臣不得不接受一桩意外的婚约。',
 v12402:'在一座陈旧的洋馆里醒来，你失去了记忆。女仆推开一扇扇门，向你讲述这里历代住客的故事。',
 v4:'在通向学校的樱花坡道上，冈崎朋也遇见了停步不前的古河渚。两人决定一起重建演剧部。',
 v11:'七名魔术师与七名从者为争夺圣杯聚集在冬木市，少年卫宫士郎也被卷入其中。',
 v17909:'回到久别的远野家后，志贵在街头与一位金发女子相遇。自那一刻起，他的日常开始偏离原来的轨道。',
 v24:'暴风雨将六轩岛与外界隔绝。右代宫家的亲属会议上，一封署名为黄金魔女的信出现了。',
 v562:'春天，草薙直哉失去了身为知名画家的父亲，搬进了好友家。新的学期，久别的青梅竹马也回到了这里。',
 v5:'从小一起长大的五位好友决定组建一支棒球队。理树开始在校园里寻找更多愿意加入的伙伴。',
 v2016:'在以武者和钢铁铠甲主宰战场的时代，身披红色劔胄的凑斗景明一直在追寻另一名武者的踪迹。',
 v7014:'一群拥有特殊才能的学生被困在希望之峰学园。离开这里的条件由神秘的校长宣布。',
 v1474:'重返故乡的少年再次登上观景台。过去与他一起看星星的女孩已经离去，那里却站着另一位少女。',
 v17:'海底主题乐园发生事故，几名游客和工作人员被困水下。他们必须在有限的时间里寻找出口。',
 v26987:'几段跨越时代的故事，各自沿着看似无关的轨迹展开。隐藏在白日梦中的联系渐渐浮现。',
 v18160:'新宿接连发生案件。一名年轻警察被戴上危险的项圈，与几位前警察共同寻找真相。',
 v751:'在绿意盎然的风祭市，天王寺瑚太朗加入了超自然研究会，开始追查街头流传的奇异事件。',
 v50283:'一群少女在与外界隔绝的监狱中醒来。魔法与证词交织，她们必须找出隐藏在彼此之中的魔女。',
 v38:'在雨声不断的音乐之城，临近毕业的音乐学院学生必须找到一位愿意和他一起登台的歌者。',
 v15395:'初夏的圣彗星兰学院，一名转学生走进了八重垣艾莉卡的生活。图书室里的日常随之改变。'
};
const groups=[['恋爱','Heart'],['悬疑','Search'],['奇幻','Sparkles'],['科幻','Orbit'],['校园','GraduationCap'],['剧情','Drama'],['喜剧','Smile'],['恐怖','Ghost']];
const pages={home:['发现','Compass'],hot:['热门作品','Flame'],top:['排行榜','Trophy'],tags:['分类浏览','LayoutGrid'],date:['发售日历','CalendarDays'],shelf:['我的书架','Bookmark'],history:['浏览历史','History'],find:['搜索结果','Search']};
const curated=['v12849','v2002','v7771','v777','v19073','v12402','v20424','v17909','v4','v50283','v11','v34'];
const sky=['v20424','v34','v12849'];
const stars=['v34','v1474','v20424'];
const logo=`<svg class="aomark" width="39" height="39" viewBox="0 0 44 43" fill="none" aria-hidden="true"><path d="M2 12.4 18.2 16.5 21.5 37.4 8.7 32Z" fill="currentColor" opacity=".64"/><path d="m18.2 16.5 24-13.1-13 28.4-7.7 5.6Z" fill="currentColor"/><path d="M9.1 5.3 19 12.2 17.8 4l2.6 9.6 8.9-5.9-10.4 8.4Z" fill="currentColor"/><path d="m13.2 21.9 23-13-16.8 15.4.1 6.7-3-5.1-5.8-2Z" fill="white"/><path d="m35 18.4 7.6-2.9-5.7 12.1-7.8 4Z" fill="currentColor" opacity=".55"/></svg>`;
const active=(a,b)=>a===b?' aria-pressed="true"':' aria-pressed="false"';
const ext=(b,label='在 VNDB 打开')=>`<a class="ao-ext" href="https://vndb.org/${b?.id||''}" target="_blank" rel="noopener noreferrer">${label}${ico('ArrowUpRight')}</a>`;
const rating=b=>`<span class="ao-score">${ico('Star')}${score(b)}</span>`;
const mark=(b,full=false)=>`<button type="button" class="mark${full?' fullmark':''}" data-save="${b.id}" aria-pressed="${saved.has(b.id)}" aria-label="${saved.has(b.id)?'移出书架':'加入书架'}">${ico(saved.has(b.id)?'BookmarkCheck':'Bookmark')}${full?(saved.has(b.id)?'已在书架':'加入书架'):''}</button>`;
const pic=b=>`<img src="${b.src}" alt="${text(b.title)}封面" draggable="false">`;
const shot=(b,idx=null)=>`<article class="ao-book"><button data-book="${b.id}" class="coverlink"><span class="coverpic">${pic(b)}${idx!==null?`<b class="pos">${idx+1}</b>`:''}${rating(b)}</span><strong>${text(b.title)}</strong><small>${text(primary(b))} <i>·</i> ${year(b)}</small></button>${mark(b)}</article>`;
function make(host,mode){
 const day=mode===0,ink=mode===1,night=mode===2;
 const start=ink?'top':'home';
 let page=start,query='',tag='',cn=false,platform='',min=0,period='',selected='v2002',feature=0,offset=0,overlay='',uploaded='',bg=night?'night':'day',filterOpen=false;
 const theme={corners:day?14:ink?8:12,tint:colors[mode],shade:night?12:day?5:0,blur:0};
 const pair=night?stars:sky;
 function setTheme(){
  const s=host.style;
  s.setProperty('--r',theme.corners+'px');
  s.setProperty('--aoac',theme.tint);
  s.setProperty('--fog',theme.shade/100);
  s.setProperty('--blur',theme.blur+'px');
  host.classList.toggle('inkwall',ink&&bg!=='paper');
  const frame=host.querySelector('.scene');
  if(frame){
   const src=bg==='custom'?uploaded:art[bg];
   if(src&&frame.dataset.kind!==bg){frame.src=src;frame.dataset.kind=bg}
   if(!src)frame.removeAttribute('src');
  }
 }
 if(ink)bg='paper';
 const nav=(key,short=false)=>`<button data-go="${key}" class="navitem"${active(page,key)}>${day?ico(pages[key][1]):''}<span>${short?({tags:'分类',hot:'热门',home:'首页',date:'发售表'}[key]||pages[key][0]):pages[key][0]}</span>${key==='shelf'&&saved.size?`<small>${saved.size}</small>`:''}</button>`;
 const brand=`<button data-home class="brand" aria-label="青空首页">${logo}<b>青空</b><span>VNDB</span></button>`;
 const appearance=`<button class="looks" data-look aria-label="自定义外观">${ico('Palette')}<span>自定义外观</span></button>`;
 const search=()=>`<form class="ao-search" role="search">${ico('Search')}<input type="search" aria-label="搜索作品、制作商、标签" placeholder="搜索作品、制作商、标签…" value="${text(query)}"><kbd>/</kbd></form>`;
 const header=()=>`<header class="ao-bar">${day?'':brand}${day?'':`<nav>${(ink?['top','hot','tags','date','shelf']:['home','hot','top','tags','date','shelf']).map(k=>nav(k,night)).join('')}</nav>`}${search()}<div class="bar-end">${day?`<button class="surprise" data-random>${ico('Dices')}<span>随便看看</span></button>`:''}${appearance}${day?ext(null,'VNDB'):''}${ink?`<button class="filterbtn" data-filters aria-label="筛选">${ico('SlidersHorizontal')}</button>`:''}</div></header>`;
 const side=()=>`<aside class="ao-rail">${brand}<nav>${['home','hot','top','tags','date'].map(k=>nav(k)).join('')}<div class="railhead">个人空间</div>${nav('shelf')}${nav('history')}</nav><div class="railend">${appearance}<div class="origin"><span></span>VNDB 数据快照</div></div></aside>`;
 const catrow=()=>`<div class="categories">${groups.map(([name,sym])=>`<button data-tag="${name}"${active(tag,name)}>${ico(sym)}${name}</button>`).join('')}</div>`;
 function list(){
  let rows=page==='shelf'?[...saved].map(get):page==='history'?recent.map(get):[...books];
  if(page==='home')rows=[...curated.map(get),...rows.filter(b=>!curated.includes(b.id))];
  if(page==='find')rows=rows.filter(b=>[b.id,b.title,b.orig,b.latin,b.dev,...b.tags].join(' ').toLowerCase().includes(query.toLowerCase()));
  if(tag)rows=rows.filter(b=>b.tags.includes(tag));
  if(cn)rows=rows.filter(b=>b.languages.includes('zh-Hans'));
  if(platform)rows=rows.filter(b=>b.platforms.includes(platform));
  if(min)rows=rows.filter(b=>b.rating>=min);
  if(period)rows=rows.filter(b=>period==='old'?year(b)<'2010':period==='new'?year(b)>='2020':year(b)>='2010'&&year(b)<'2020');
  if(page==='hot')rows.sort((a,b)=>b.votes-a.votes);
  if(page==='top'||page==='tags')rows.sort((a,b)=>b.rating-a.rating||b.votes-a.votes);
  if(page==='date')rows.sort((a,b)=>b.released.localeCompare(a.released));
  return rows;
 }
 const arrows=(key)=>`<div class="arrows"><button data-${key}="-1" aria-label="上一组">${ico('ChevronLeft')}</button><button data-${key}="1" aria-label="下一组">${ico('ChevronRight')}</button></div>`;
 const blank=()=>`<div class="emptystate">${ico('BookOpen')}<b>${page==='shelf'?'还没有收藏作品':page==='history'?'还没有浏览记录':'样例中没有匹配的作品'}</b><button data-home>返回首页</button></div>`;
 const featureBlock=()=>{
  const b=get(pair[feature]);
  return `<section class="ao-banner"><div class="heroart">${day?'<img class="scene" alt="">':''}</div><div class="featurecopy">
    <div class="labelmini">${ico(night?'Telescope':'Sparkles')}${night?'星空特辑':'今日精选'}<span></span>${night?'NIGHT PICKS':'FEATURED'}</div>
    <h1>${text(b.title)}</h1>
    ${night?`<div class="subtitle">${text(b.orig)}</div>`:''}
    <div class="metaline">${rating(b)}<i></i>${text(primary(b))}<i></i>${year(b)} 年<i></i>${duration(b)}</div>
    ${night?`<p>${text(desc[b.id])}</p>`:''}
    <div class="featureactions"><button data-book="${b.id}" class="mainact">${night?ico('BookOpen'):''}查看详情${night?'':ico('ArrowRight')}</button>${mark(b,night)}</div>
   </div><div class="switchfeature">${pair.map((id,n)=>`<button aria-label="推荐的${text(get(id).title)}" data-index="${n}"${active(feature,n)}><span></span></button>`).join('')}</div></section>`;
 };
 function gallery(rows){
  const n=night?7:6;
  if(page==='home'){
   const group=[...rows.slice(offset),...rows.slice(0,offset)].slice(0,n);
   return `${featureBlock()}<section class="aoshelf"><div class="shelftitle">
     <h2>${ico(night?'Sparkles':'Flame')}${night?'编辑精选':'热门精选'}</h2>
     <div class="subnav">${nav('hot',true)}${nav('top')}${nav('tags',true)}</div>
     ${arrows('slide')}</div>
     <div class="ao-grid frontgrid">${group.map(b=>shot(b)).join('')}</div></section>
     ${day?`<section class="quick"><div class="shelftitle"><h2>${ico('Shapes')}分类速览</h2><button data-go="tags">全部分类${ico('ChevronRight')}</button></div>${catrow()}</section>`:''}`;
  }
  return `<section class="browse"><div class="shelftitle"><h2>${ico(pages[page][1])}${pages[page][0]}</h2>
    <small>${page==='hot'?'按累计投票数':page==='top'?'按 VNDB 评分':page==='date'?'按首发日期倒序':page==='find'?text('“'+query+'”'):''} · ${rows.length} 部</small>
    <button data-zh aria-pressed="${cn}">${ico('Languages')}仅简中</button><button data-home>${ico('ArrowLeft')}首页</button></div>
    ${page==='tags'?catrow():''}
    ${rows.length?`<div class="ao-grid">${rows.map((b,n)=>shot(b,['top','hot'].includes(page)?n:null)).join('')}</div>`:blank()}</section>`;
 }
 const filters=()=>`<aside class="inkfilters ${filterOpen?'opened':''}"><div class="filtertitle">${ico('SlidersHorizontal')}筛选条件<button data-reset>重置</button></div>
    <h3>作品分类</h3><div class="filtertags">${groups.map(([n])=>`<button data-tag="${n}"${active(tag,n)}>${n}</button>`).join('')}</div>
    <h3>发行语言</h3><button class="check" data-zh aria-pressed="${cn}"><i>${ico('Check')}</i>有简体中文</button>
    <h3>游戏平台</h3>${[['win','Windows'],['swi','Switch'],['and','Android']].map(([v,n])=>`<button class="check" data-hw="${v}"${active(platform,v)}><i>${ico('Check')}</i>${n}</button>`).join('')}
    <h3>发行年代</h3><select aria-label="发行年代" data-era>${[['','全部年代'],['old','2009 年及以前'],['middle','2010 – 2019'],['new','2020 年起']].map(([v,n])=>`<option value="${v}" ${period===v?'selected':''}>${n}</option>`).join('')}</select>
    <h3>最低评分 <em>${min?min/10+' 分':'不限'}</em></h3><input type="range" min="0" max="95" step="5" data-min value="${min}" aria-label="最低评分">
    <button data-filters class="closefilters">查看作品</button></aside>`;
 function info(b,mini=false){
  return `<div class="recap ${mini?'mini':''}">
   <div class="focuspic"><div style="background-image:url(${b.src})"></div><button data-book="${b.id}" aria-label="展开详情">${pic(b)}</button></div>
   <div class="recapcopy"><div class="recaptitle"><h2>${text(b.title)}</h2>${rating(b)}</div><div class="original">${text(b.orig)}</div>
   <div class="recaptags">${b.tags.slice(0,4).map(t=>`<button data-tag="${t}">${text(t)}</button>`).join('')}</div>
   <p>${text(desc[b.id])}</p>
   <dl>${[['开发商',mini?primary(b):b.dev],['首发日期',b.released],['游玩时长','约 '+duration(b)],['中文版本',b.languages.filter(l=>l.startsWith('zh')).map(l=>l==='zh-Hans'?'简中':'繁中').join(' / ')||'暂无'],...mini?[]:[['投票人数',count(b.votes)],['平台',b.platforms.map(p=>({win:'Windows',ios:'iOS',and:'Android',lin:'Linux',swi:'Switch',mac:'macOS'}[p]||p.toUpperCase())).join(' / ')]]].map(([k,v])=>`<div><dt>${k}</dt><dd>${text(v)}</dd></div>`).join('')}</dl>
   <div class="infoacts">${mark(b,true)}${ext(b,mini?'VNDB':'在 VNDB 打开')}</div></div></div>`;
 }
 function table(rows){
  const b=rows.find(x=>x.id===selected)||rows[0];
  const pageSize=8;
  const shown=rows.slice(offset,offset+pageSize);
  return `<div class="database">${filters()}<section class="midcol"><div class="boardtitle"><h1>${page==='top'?'作品排行榜':pages[page][0]}</h1><span>${rows.length} 部作品</span>
  <button data-random>${ico('Shuffle')}随机一部</button></div>
  <div class="boardsorts">${[['top','综合评分'],['hot','人气票数'],['date','最新发售']].map(([k,v])=>`<button data-go="${k}"${active(page,k)}>${v}</button>`).join('')}<small>${tag||'全部分类'}</small></div>
  <div class="tablehead rankline"><span>#</span><span>作品名称</span><span class="when">发行日期</span><span class="votes">投票数</span><span>评分</span><span></span></div>
  ${shown.length?shown.map((v,n)=>`<div class="rankline rankrow ${v.id===b.id?'isrow':''}">
    <span class="ranknum">${String(offset+n+1).padStart(2,'0')}</span>
    <button data-book="${v.id}" class="titlecell">${pic(v)}<span><strong>${text(v.title)}</strong><small>${text(primary(v))}</small></span></button>
    <span class="when">${v.released.replaceAll('-','.')}</span><span class="votes">${count(v.votes)}</span><b class="grades">${score(v)}</b>${mark(v)}</div>`).join(''):blank()}
    <div class="pager">${Array.from({length:Math.ceil(rows.length/pageSize)},(_,i)=>`<button data-offset="${i*pageSize}"${active(offset,i*pageSize)}>${i+1}</button>`).join('')}</div>
  </section><aside class="quickinfo">${b?info(b,true):''}</aside></div>`;
 }
 function preferences(){
  return `<div class="settings"><h2>自定义外观</h2><h3>背景图片</h3><div class="backchoices">${[['day','海边'],['night','星空'],...(ink?[['paper','素纸']]:[])].map(([v,n])=>`<button data-art="${v}"${active(bg,v)} style="background-image:url(${art[v]||''})">${n}</button>`).join('')}<label>${ico('ImagePlus')}本地图片<input type="file" accept="image/png,image/jpeg,image/webp" aria-label="本地背景图片"></label></div>
    <h3>强调色</h3><div class="swatches">${[...colors,'#be597d','#c37732'].map(c=>`<button data-color="${c}" aria-label="颜色 ${c}"${active(theme.tint,c)} style="background:${c}">${ico('Check')}</button>`).join('')}</div>
    ${[['shade','背景遮罩',80,'%'],['blur','背景模糊',14,'px'],['corners','圆角',24,'px']].map(([k,n,max,u])=>`<label class="ranger">${n}<output>${theme[k]}${u}</output><input type="range" data-theme="${k}" data-unit="${u}" min="0" max="${max}" value="${theme[k]}"></label>`).join('')}
    <p>只在本次预览中生效，所选图片留在这台电脑上。</p><button class="mainact" data-close>完成</button></div>`;
 }
 function draw(){
  const rows=list();
  host.innerHTML=`${day?side():'<img class="scene" alt="">'}<div class="ao-main">${header()}${ink?table(rows):gallery(rows)}</div>${overlay?`<div class="ao-shade"><div role="dialog" aria-modal="true" aria-label="${overlay==='look'?'自定义外观':'作品详情'}" class="ao-modal"><button data-close class="ao-x" aria-label="关闭">${ico('X')}</button>${overlay==='look'?preferences():info(get(overlay))}</div></div>`:''}`;
  setTheme();
 }
 function clearFilters(){cn=false;platform='';min=0;period='';offset=0;tag=''}
 function go(next){
  page=next;overlay='';filterOpen=false;query='';offset=0;
  if(!ink||next==='shelf')clearFilters();
 }
 function visit(id){
  selected=id;
  const i=recent.indexOf(id);
  if(i!==-1) recent.splice(i,1);
  recent.unshift(id);
 }
 host.addEventListener('submit',e=>{
  e.preventDefault();
  const term=e.target.querySelector('input').value.trim();
  clearFilters();go(term?'find':start);query=term;draw();
 });
 host.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(e.target.classList.contains('ao-shade')){overlay='';draw();return}
  if(!btn)return;
  const d=btn.dataset;
  if('home'in d){clearFilters();go(start);selected='v2002';feature=0}
  else if('go'in d){go(d.go);if(ink&&d.go==='tags'&&host.clientWidth<900)filterOpen=true}
  else if(d.tag){const t=tag;overlay='';if(!ink||page==='find')go('tags');tag=d.tag===t?'':d.tag;offset=0}
  else if('zh'in d){cn=!cn;offset=0}
  else if(d.hw){platform=platform===d.hw?'':d.hw;offset=0}
  else if('filters'in d)filterOpen=!filterOpen;
  else if('reset'in d)clearFilters();
  else if('offset'in d){offset=Number(d.offset);selected=list()[offset]?.id}
  else if('index'in d){feature=Number(d.index);bg=pair[feature]==='v34'||pair[feature]==='v1474'?'night':'day'}
  else if('slide'in d){offset=(offset+list().length+Number(d.slide)*(night?7:6))%list().length}
  else if('random'in d){const rows=list();if(!rows.length)return;overlay=rows[Math.floor(Math.random()*rows.length)].id;visit(overlay)}
  else if('book'in d){
   const id=d.book;
   const expand=!ink||!host.querySelector('.quickinfo')?.offsetWidth||!!btn.closest('.recap')||selected===id;
   visit(id); if(expand)overlay=id
  }
  else if('save'in d){
   saved.has(d.save)?saved.delete(d.save):saved.add(d.save);
   for(const refresh of views)if(refresh!==draw)refresh();
  }
  else if('look'in d)overlay='look';
  else if('art'in d)bg=d.art;
  else if('color'in d)theme.tint=d.color;
  else if('close'in d)overlay='';
  else return;
  draw();
 });
 host.addEventListener('input',e=>{
  const el=e.target;
  if(el.dataset.theme){
   theme[el.dataset.theme]=Number(el.value);
   el.previousElementSibling.textContent=el.value+el.dataset.unit;
   setTheme()
  }
 });
 host.addEventListener('change',e=>{
  const el=e.target;
  if(el.type==='file'){
   const file=el.files[0];
   if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type))return;
   const reader=new FileReader();
   reader.onload=()=>{uploaded=reader.result;bg='custom';draw()};reader.readAsDataURL(file);
  }
  if('era'in el.dataset){period=el.value;offset=0;draw()}
  if('min'in el.dataset){min=Number(el.value);offset=0;draw()}
 });
 const keys=e=>{
  if(!host.getClientRects().length)return;
  if(e.key==='Escape'){
   if(overlay)overlay='';
   else if(filterOpen)filterOpen=false;
   else {clearFilters();go(start)}
   draw();
  }
  if(e.key==='/'&&!e.target.matches('input,select,textarea')){e.preventDefault();host.querySelector('input[type=search]').focus()}
 };
 document.addEventListener('keydown',keys);
 draw();
 if(globalThis.Tweak){
  const t=new Tweak({container:host.parentElement,onChange:setTheme});
  t.addSlider(theme,'corners',{label:'圆角',min:0,max:24,unit:'px'});
  t.addColorPicker(theme,'tint',{label:'强调色',reference:'--aoac'});
  if(!ink)t.addSlider(theme,'shade',{label:'背景遮罩',min:0,max:80,unit:'%'});
 }
 return draw;
}
const views=Array.from(root.querySelectorAll('.ao-shell')).map(make);
