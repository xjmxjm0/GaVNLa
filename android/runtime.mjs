import {services} from '../src/services-core.mjs';
export function connect(request) {
 const api=services(async (url,init={})=>{
  const {status,raw}=await request({op:'http',url,method:init.method||'GET',body:init.body||'',auth:init.headers?.Authorization||''});
  return {ok:status>=200&&status<300,status,text:async()=>raw};
 },url=>request({op:'read',url}));
 return async (endpoint,data)=>{
  if(!['query','translate','cloud'].includes(endpoint))throw Error('不可用的请求');
  return api[endpoint](data);
 };
}
export function attach(){
 const queue=new Map();
 let active,seq=0;
 const ready=new Promise(res=>{active=res});
 window.addEventListener('message',e=>{
  if(e.data!=='gavnla-port'||!e.ports?.[0]||e.source&&e.source!==window)return;
  const port=e.ports[0];
  port.onmessage=e=>{
   const {id,error,value}=JSON.parse(e.data);
   const item=queue.get(id);
   if(item){queue.delete(id);clearTimeout(item.timer);error?item.reject(Error(error)):item.resolve(value)}
  };
  port.start?.();active(port);
 });
 const request=data=>new Promise((resolve,reject)=>{
  const id=++seq;
  const timer=setTimeout(()=>{queue.delete(id);reject(Error('请求超时，请检查网络或重试。'))},data.op==='backup'?300000:data.op==='read'?55000:116000);
  queue.set(id,{resolve,reject,timer});
  ready.then(port=>{if(queue.has(id))port.postMessage(JSON.stringify({...data,id}))});
 });
 window.gaAndroid={send:connect(request),bars:night=>request({op:"bars",night}).catch(()=>{}),backup:data=>request({op:'backup',data:JSON.stringify(data,null,2)})};
 window.mobileReturn=()=>{
  const close=document.querySelector('.viewer [aria-label="关闭"],.lightbox [aria-label*="关闭"],.veil .paneltitle button,.pictureview [aria-label*="关闭"],[aria-label="关闭筛选"],[aria-label="关闭菜单"],.phone-shade,.phone-cancel');
  if(close){close.click();return true}
  if(document.querySelector('.veil,.gallery-modal,.imageviewer,[role="dialog"]')){
   window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return true;
  }
  const graphBack=document.querySelector('.rg-peek [aria-label="关闭节点预览"]')||
    document.querySelector('.rg-mode [data-mode="direct"][aria-pressed="false"]');
  if(graphBack){graphBack.click();return true}
  if(history.state?.inside){history.back();return true}
  if(location.hash&&location.hash!=='#home'){location.hash='home';return true}
  if(scrollY>50){window.scrollTo({top:0,behavior:'smooth'});return true}
  return false;
 };
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[href]');
  if(!a||!/^https?:\/\//i.test(a.href)||a.origin===location.origin)return;
  e.preventDefault();request({op:'external',url:a.href}).catch(()=>alert('请安装浏览器后重试。'));
 },true);
}
