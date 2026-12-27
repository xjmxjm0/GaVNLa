/** Public reading only. A click opens one page, never a profile, account or write URL. */
const error=(message,status=400)=>Object.assign(new Error(message),{status});
export function readURL({type,id,page=1,post}={}){
 const vn=/^v[1-9]\d{0,8}$/,topic=/^[tw][1-9]\d{0,8}$/;
 if(typeof id!=='string'||!Number.isSafeInteger(page)||page<1||page>10000)throw error('无效的讨论页码或编号。');
 const base='https://vndb.org/';
 if(type==='thread'&&topic.test(id)){
  if(post!==undefined){
   if(!Number.isSafeInteger(post)||post<1||post>9999999)throw error('无效的楼层。');
   return base+id+'.'+post;
  }
  return base+id+(page===1?'':'/'+page);
 }
 if(type==='board'&&(vn.test(id)||['all','ge','db','an','v','p','u'].includes(id)))return base+'t/'+id+(page===1?'':'?p='+page);
 if(type==='reviews'&&vn.test(id)&&page===1)return base+id+'/reviews';
 throw error('不支持此讨论地址。');
}

// Runs in the isolated public page. Only text and verified numeric IDs leave it.
export function readDocument(type){
 const one=(node,s)=>node?.querySelector(s);
 const all=(node,s)=>Array.from(node?.querySelectorAll(s)||[]);
 const text=node=>node?.textContent.trim()||'';
 const href=node=>node?.getAttribute('href')||'';
 const number=s=>Number(s.match(/\d+/)?.[0]||0);
 const date=node=>text(node).match(/\d{4}-\d\d-\d\d(?: at \d\d:\d\d)?/)?.[0]?.replace(' at ',' ')||'';
 function links(node){
  const ids=new Set();
  for(const a of all(node,'a[href]')){
   const id=href(a).match(/^(?:https:\/\/vndb\.org)?\/([tw]\d+(?:\.\d+)?|v\d+)(?:#.*)?$/)?.[1];
   if(id&&!a.closest('.edit,.spoiler,.reviewspoil,.review_spoil'))ids.add(id);
  }
  return Array.from(ids,id=>({id}));
 }
 function body(node){
  if(!node)return '';
  const root=node.cloneNode(true);
  for(const a of all(root,'a[href^="/report/"]'))a.parentElement?.tagName==='SPAN'?a.parentElement.remove():a.remove();
  for(const el of all(root,'script,style,small.edit,.lastmod,button,input,form,iframe,object,svg,template,.review_spoil>span,a[href$="#review"]'))el.remove();
  for(const br of all(root,'br'))br.replaceWith('\n');
  for(const img of all(root,'img'))img.replaceWith(img.alt||'〔图片〕');
  for(const q of all(root,'.quote,blockquote')){q.prepend('\n› ');q.append('\n')}
  for(const s of all(root,'p,li,div'))s.append('\n');
  const whole=node.closest('.reviewspoil');
  for(const s of all(root,'.spoiler,.review_spoil')){
   if(whole)continue;
   if(s.parentElement?.closest('.spoiler,.review_spoil'))continue;
   s.prepend('[spoiler]');s.append('[/spoiler]');
  }
  const clean=text(root).replace(/\n[ \t]+/g,'\n').replace(/\n{3,}/g,'\n\n');
  return whole?'[spoiler]'+clean+'[/spoiler]':clean;
 }
 const main=one(document,'main');
 const header=text(one(main,'h1'));
 const pager=one(main,'.browsetabs');
 const indices=all(pager,'a').map(a=>Number(text(a))).filter(Number.isFinite);
 const current=number(text(one(pager,'.highlightselected')))||1;
 const pages=Math.max(current,...indices);
 const base={title:header,page:current,pages,more:!!one(pager,'[rel="next"]')||current<pages};
 if(type==='board'){
  const items=all(main,'.discussions tr').flatMap(row=>{
   const a=one(row,'.tc1 a'),id=href(a).match(/^\/(t\d+)$/)?.[1];
   if(!id)return [];
   const last=one(row,'.tc4 a[href^="/t"]');
   return [{id,title:text(a),comments:number(text(one(row,'.tc2'))),author:text(one(row,'.tc3')),date:date(last),last:Number(href(last).match(/\.(\d+)/)?.[1]||0)}];
  });
  return {...base,items};
 }
 if(type==='reviews'){
  const items=all(main,'.reviews article').flatMap(article=>{
   const [meta,,description,footer]=article.children;
   const link=one(footer,'a[href$="#threadstart"]'),id=href(link).match(/^\/(w\d+)#/)?.[1];
   if(!id)return [];
   return [{id,author:text(one(meta,'a[href^="/u"]')),date:date(meta),score:text(meta?.lastElementChild).match(/^\d+(?:\.\d+)?\/10$/)?.[0]||'',
    length:text(meta).split(' ')[0],comments:number(text(link)),text:body(description),truncated:!!one(description,'a[href$="#review"]')}];
  });
  return {...base,items};
 }
 const posts=all(main,'article.thread tr[id^="p"]').flatMap(row=>{
  const meta=one(row,'.tc1'),n=Number(row.id.slice(1));
  if(!n)return [];
  const deleted=row.classList.contains('deleted');
  const content=one(row,'.tc2');
  return [{num:n,author:text(one(meta,'a[href^="/u"]')),date:date(meta),deleted,text:deleted?'':body(content),links:deleted?[]:links(content)}];
 });
 const rows=all(main,'table.fullreview tr');
 const field=name=>rows.find(row=>text(row.cells[0])===name)?.cells[1];
 const by=field('By'),review=field('Review');
 return {...base,posts,review:review?{author:text(one(by,'a[href^="/u"]')),date:date(by),score:text(one(by,'strong')).replace('Vote: ',''),text:body(review),links:links(review)}:null};
}

let session,idle,visits=0;
async function startReader(){
 const {chromium}=await import('playwright-core');
 let browser;
 for(const channel of ['chrome','msedge']){
  try{browser=await chromium.launch({channel,headless:true,timeout:12000});break}catch{}
 }
 if(!browser)throw error('本地阅读需要已安装的 Chrome 或 Edge。',502);
 const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:false});
 const current=session;
 browser.on('disconnected',()=>{if(session===current)session=undefined});
 await context.route('**/*',route=>{
  const req=route.request(),url=new URL(req.url());
  const official=['https://vndb.org','https://t.vndb.org','https://s.vndb.org'].includes(url.origin);
  const permitted=official&&req.method()==='GET'&&!['media','font'].includes(req.resourceType());
  return permitted?route.continue():route.abort();
 });
 return {browser,context};
}
export async function readPublic(url){
 if(visits>=3)throw error('正在读取其他讨论，请稍后重试。',429);
 clearTimeout(idle);visits++;
 let page;
 try{
  session??=startReader().catch(e=>{session=undefined;throw e});
  const {context}=await session;
  page=await context.newPage();
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:19000});
  await page.locator('main').first().waitFor({state:'attached',timeout:13000});
  const target=new URL(url),here=new URL(page.url());
  if(here.origin!==target.origin||here.pathname!==target.pathname)throw error('原站没有返回所请求的公开页面。',502);
  const type=target.pathname.startsWith('/t/')?'board':target.pathname.endsWith('/reviews')?'reviews':'thread';
  const data=await page.evaluate(readDocument,type);
  if(!data.title||type==='thread'&&!(data.posts.length||data.review)||
    type==='board'&&!await page.locator('.discussions,.browseopts').count()||
    type==='reviews'&&!await page.locator('.reviews, a[name=review], .browseopts').count())
    throw error('未找到这条公开内容，可能已删除或需要原站登录。',404);
  return data;
 }catch(e){
  if(e.status)throw e;
  throw error('本次未能读取公开页面。请检查网络，或稍后重试。',502);
 }finally{
  await page?.close().catch(()=>{});
  if(--visits===0)idle=setTimeout(async()=>{
   const current=session;session=undefined;
   try{(await current)?.browser.close().catch(()=>{})}catch{}
  },90000).unref();
 }
}
