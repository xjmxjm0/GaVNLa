import {useEffect,useState} from 'react';
export async function send(endpoint,data){
 if(globalThis.gaAndroid)return globalThis.gaAndroid.send(endpoint,data);
 let r;
 try{
  r=await fetch('/api/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 }catch{throw Error('本地服务已断开。请双击「启动旮VN旯」重新打开。')}
 const reply=await r.json();
 if(!r.ok)throw Error(reply.error||'请求失败，请重试。');
 return reply;
}
const pool=new Map();
const valid=(hit,request)=>hit&&hit.time>Date.now()-(request?.kind==='forum'?30000:300000);
export function load(request){
 const key=JSON.stringify(request),hit=pool.get(key);
 if(valid(hit,request))return hit.promise;
 const entry={time:Date.now()};
 entry.promise=send('query',request).then(data=>{entry.data=data;return data}).catch(err=>{if(pool.get(key)===entry)pool.delete(key);throw err});
 if(pool.size>=140)pool.delete(pool.keys().next().value);
 pool.set(key,entry);return entry.promise;
}
export function useData(request,privateMode=false){
 const key=JSON.stringify(request),[result,set]=useState({}),[attempt,retry]=useState(0);
 useEffect(()=>{
  let live=true;if(!request)return;
  const timer=setTimeout(()=>{
   const r=privateMode?send('cloud',request):load(request);
   r.then(data=>{if(live)set({key,data})}).catch(e=>{if(live)set({key,error:e.message})});
  },65);
  return ()=>{live=false;clearTimeout(timer)};
 },[key,attempt]);
 const hit=privateMode?null:pool.get(key);
 const fast=valid(hit,request)&&hit.data;
 return {...(result.key===key?result:fast?{data:fast}:{loading:!!request}),again:()=>{set({});retry(v=>v+1)}};
}
export function store(key,data){localStorage.setItem('sky:'+key,JSON.stringify(data))}
export function read(key,fallback){try{return JSON.parse(localStorage.getItem('sky:'+key))??fallback}catch{return fallback}}
export function persistent(key,initial){
 const [value,set]=useState(()=>read(key,initial));
 useEffect(()=>{try{store(key,value)}catch{console.warn('本地存储空间不足')}},[key,value]);
 return [value,set];
}
export function db(method,key,data){
 return new Promise((res,rej)=>{
  const req=indexedDB.open('aosora',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('files');
  req.onerror=()=>rej(req.error);
  req.onsuccess=()=>{
   const connection=req.result;
   const t=connection.transaction('files',method==='get'?'readonly':'readwrite');
   const files=t.objectStore('files');
   const op=method==='put'?files.put(data,key):method==='delete'?files.delete(key):files.get(key);
   t.oncomplete=()=>{res(op.result);connection.close()};
   t.onabort=()=>{rej(t.error);connection.close()};
  };
 });
}
export function routeLink({page='home',...rest}){
 if(/^p[1-9]\d{0,8}$/.test(rest.id)&&/^p[1-9]\d{0,8}$/.test(rest.graph)){
  return '#'+rest.id+'/rg'+(rest.id===rest.graph?'':'?focus='+rest.graph);
 }
 const state=Object.fromEntries(Object.entries(rest).filter(([_,v])=>v!==''&&v!=null&&v!==false&&!(v===1&&_==='p')&&!(typeof v==='object'&&!Object.keys(v).length)));
 return '#'+page+(Object.keys(state).length?'?'+encodeURIComponent(JSON.stringify(state)):'');
}
export function parseRoute(){
 const [page,data]=location.hash.slice(1).split('?');
 const graph=page.match(/^(p[1-9]\d{0,8})\/rg\/?$/);
 if(graph){
  const focus=new URLSearchParams(data).get('focus');
  return {page:'library',kind:'producer',id:graph[1],graph:/^p[1-9]\d{0,8}$/.test(focus)?focus:graph[1]};
 }
 if(/^[vcrpstgiq]\d+$/.test(page))return {page:'home',id:page};
 try{
  const r=data?JSON.parse(decodeURIComponent(data)):{};
  if(!['home','top','hot','tags','search','shelf','history','library','date','cloud','forum'].includes(page))return {page:'home'};
  if(r.f&&(['lang','platform','length'].some(k=>r.f[k]&&!Array.isArray(r.f[k]))||typeof r.f!=='object'))throw Error();
  if(r.q&&typeof r.q!=='string'||r.id&&!/^[vcrpsgiq]\d+$/.test(r.id))throw Error();
  if(r.topic&&(typeof r.topic!=='string'||!/^[tw][1-9]\d{0,8}$/.test(r.topic)))throw Error();
  if(['bp','rp','tp','floor'].some(k=>r[k]!=null&&(!Number.isSafeInteger(r[k])||r[k]<1)))throw Error();
  return {...r,page};
 }catch{return {page:'home'}}
}
