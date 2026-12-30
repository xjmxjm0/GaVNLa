import {readURL,readDocument} from './src/read-public.mjs';
export {readURL,readDocument};
const error=(message,status=400)=>Object.assign(new Error(message),{status});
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
