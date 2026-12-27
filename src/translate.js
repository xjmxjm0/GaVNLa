import {useEffect,useRef,useState} from 'react';
import {send,db} from './api.js';
import {plain} from './domain.mjs';

let queue=Promise.resolve();
const pending=new Map();

export async function prepareBrowser(){
 if(!globalThis.Translator?.availability)return;
 const options={sourceLanguage:'en',targetLanguage:'zh'};
 if(await Translator.availability(options)==='downloadable'){
  const session=await Translator.create(options);
  session.destroy();
 }
}

async function convert({engine,raw,source,apiKey,model}){
 if(engine==='browser'){
  if(!globalThis.Translator)throw Error('此浏览器不支持本地翻译，请在设置中切换。');
  const session=await Translator.create({sourceLanguage:source,targetLanguage:'zh'});
  try{return await session.translate(raw)}finally{session.destroy()}
 }
 return (await send('translate',{text:raw,source,engine,model,key:engine==='deepseek'?apiKey:''})).text;
}
function fetchTranslation(options){
 const {key}=options;
 if(!pending.has(key)){
  const work=convert(options).then(text=>{db('put',key,text).catch(()=>{});return text}).finally(()=>pending.delete(key));
  pending.set(key,work);
 }
 return pending.get(key);
}

export function useTranslation({prefs,apiKey,dialog,editingSettings},content,source,showSpoilers,compact){
 const raw=plain(content,showSpoilers??prefs.spoilers),engine=prefs.engine;
 const model=engine==='ollama'?prefs.ollama:engine==='deepseek'?prefs.deepseek:'';
 const kana=(raw.match(/[\u3040-\u30ff]/g)||[]).length;
 const english=(raw.match(/[a-z]+/gi)||[]).length;
 const lang=source||(kana>english?'ja':'en');
 const key=['tr',engine,model,lang,raw].join('|');
 const automatically=!!prefs.autoTranslate&&!editingSettings&&!!raw&&(/[a-z]{2,}|[\u3040-\u30ff]/i.test(raw))&&(engine!=='deepseek'||!!apiKey);
 const ref=useRef(null),[result,set]=useState({});
 const state=result.key===key?result:{};
 const manual=useRef(0);
 const current=useRef(key);current.current=key;
 async function translate(cancelled){
  if(cancelled())return;
  set({key,pending:true});
  try{
   const translated=await fetchTranslation({key,raw,engine,source:lang,apiKey,model});
   if(!cancelled())set({key,translated});
  }catch(e){if(!cancelled())set({key,error:e.message})}
 }
 useEffect(()=>{
  let live=true,visible=false,timer,observer;
  const version=manual.current;
  const cancelled=()=>!live||manual.current!==version;
  async function cached(){
   const translated=await db('get',key).catch(()=>null);
   if(translated&&!cancelled())set({key,translated});
   return translated;
  }
  if(!raw)return;
  // Wait for the cache and for a stable on-screen paragraph. One automatic job at a time.
  function schedule(){
   clearTimeout(timer);
   if(!visible||cancelled()||document.hidden)return;
   timer=setTimeout(()=>{
    queue=queue.then(async()=>{
     if(!visible||cancelled()||document.hidden||await cached()||!visible||cancelled())return;
     visible=false;
     observer.disconnect();
     await translate(cancelled);
    }).catch(()=>{});
   },compact?760:390);
  }
  cached().then(hit=>{
   if(hit||!automatically||cancelled()||!ref.current)return;
   observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()});
   document.addEventListener('visibilitychange',schedule);
   observer.observe(ref.current);
  });
  return()=>{live=false;clearTimeout(timer);observer?.disconnect();document.removeEventListener('visibilitychange',schedule)};
 },[key,automatically,apiKey]);
 useEffect(()=>{
  if(!automatically)set(old=>old.pending&&old.key===key?{}:old);
 },[automatically,key]);
 function run(){
  const id=++manual.current;
  if(state.translated){set({...state,original:!state.original});return}
  if(engine==='deepseek'&&!apiKey){dialog('settings');return}
  translate(()=>current.current!==key||manual.current!==id);
 }
 return {ref,raw,engine,state,show:state.translated&&!state.original,run};
}
