import {useEffect,useState} from 'react';
import {load,read,store} from './api.js';
import {today} from './domain.mjs';
import {fallback} from './editorial.js';
import {edition,randomQuery,selectDaily} from './daily.mjs';

const cacheKey='daily-v1';
const valid=(issue,date)=>issue?.date===date&&Array.isArray(issue.books)&&issue.books.length>=3;
const cached=()=>read(cacheKey,null);
const localBooks=new Map(fallback.map(b=>[b.id,b]));
export const coverURL=b=>b.image?.thumbnail||b.image?.url||'/covers/'+b.id+'.jpg';

function useLocalDate(){
 const [date,set]=useState(today);
 useEffect(()=>{
  let timer;
  function sync(){
   clearTimeout(timer);
   set(today());
   const next=new Date();
   next.setHours(24,0,0,0);
   timer=setTimeout(sync,Math.max(100,next-Date.now()+50));
  }
  sync();
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('focus',sync);
  return()=>{
   clearTimeout(timer);
   document.removeEventListener('visibilitychange',sync);
   window.removeEventListener('pageshow',sync);
   window.removeEventListener('focus',sync);
  };
 },[]);
 return date;
}

async function draw(date,replace){
 const prior=cached();
 if(!replace&&valid(prior,date))return prior;
 const latest=await load({kind:'vn',body:{sort:'id',reverse:true,results:1}});
 const {results}=await load(randomQuery(latest.results[0]?.id));
 const recent=prior?.recent||[];
 const books=selectDaily(results,recent);
 if(!books.length)throw Error('这次没找到合适的封面，可以再试一次。');
 const issue={date,books,recent:[...books.slice(0,3).map(b=>b.id),...recent].slice(0,21)};
 if(date===today()){
  try{store(cacheKey,issue)}catch{console.warn('当日封面仅在当前页面保留')}
 }
 return issue;
}

export function useDaily(active,toast){
 const date=useLocalDate();
 const [issue,publish]=useState(cached),[pending,setPending]=useState(false),[error,fail]=useState('');
 const [selected,select]=useState(null),[broken,markBroken]=useState(null);
 const current=valid(issue,date);
 const live=current&&broken!==issue;
 useEffect(()=>{
  let disposed=false;
  function sync(event){
   if(event.key!==('sky:'+cacheKey))return;
   const saved=cached();
   if(valid(saved,date))publish(saved);
  }
  window.addEventListener('storage',sync);
  if(active&&!current){
   setPending(true);fail('');
   const task=()=>draw(date,false);
   // Two startup tabs must share a single draw.
   const work=navigator.locks?navigator.locks.request('sky-daily',task):task();
   work.then(data=>{if(!disposed)publish(data)}).catch(e=>{if(!disposed)fail(e.message)})
    .finally(()=>{if(!disposed)setPending(false)});
  }else setPending(false);
  return()=>{disposed=true;window.removeEventListener('storage',sync)};
 },[date,active,current]);
 async function redraw(){
  if(pending)return;
  setPending(true);
  try{
   const next=await draw(date,true);
   if(date===today()){publish(next);select(null);fail('')}
  }catch(e){if(!live)fail(e.message);toast('没有换掉当前封面。'+e.message)}
  finally{setPending(false)}
 }
 const offline=edition(date);
 const books=live?issue.books:[...offline.ids,...offline.picks].map(id=>localBooks.get(id));
 const stack=books.slice(0,3);
 const picks=books.slice(3);
 if(picks.length<7){
  for(const id of offline.picks)if(!books.some(b=>b.id===id))picks.push(localBooks.get(id));
 }
 const feature=Math.max(0,stack.findIndex(b=>b.id===selected));
 return {date,stack,feature,select,picks,live,pending,redraw,
  error:!live&&(error||current),pictureFailed:()=>{if(live)markBroken(issue)}};
}
