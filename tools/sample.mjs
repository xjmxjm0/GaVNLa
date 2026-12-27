import {mkdir, writeFile, readFile, stat} from 'node:fs/promises';
import {setTimeout as sleep} from 'node:timers/promises';
const ids = [20424,2002,7771,12849,777,19073,12402,34,4,11,17909,24,562,5,2016,7014,1474,17,26987,18160,751,50283,38,15395].map(v=>'v'+v)
const source = 'https://api.vndb.org/kana/vn';
const path = 'preview/assets/';
await mkdir(path,{recursive:true})
const fields='title,alttitle,aliases,titles{lang,title,main,official},developers.name,released,languages,platforms,image{thumbnail,sexual,violence},rating,votecount,length_minutes,tags{id,rating,spoiler,lie}';
let list=[];
for(let i=0;i<ids.length;i+=8) {
 const batch=ids.slice(i,i+8);
 const res=await fetch(source,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filters:['or',...batch.map(id=>['id','=',id])],fields,results:batch.length}),signal:AbortSignal.timeout(25000)});
 if(!res.ok) throw Error((await res.text()).slice(0,250))
 list.push(...(await res.json()).results);
 await sleep(530);
}
const titles={v34:'星之梦',v20424:'夏日口袋',v17909:'月姬',v7014:'弹丸论破',v562:'樱之诗',v1474:'星空的记忆',v15395:'FLOWERS 夏篇'}
const topics={
 g96:'恋爱',g2:'奇幻',g147:'剧情',g104:'喜剧',g47:'校园',g19:'悬疑',g105:'科幻',g7:'恐怖',g322:'犯罪',g168:'生死',g542:'乙女',g148:'多结局',g145:'线性剧情',g709:'单线叙事',g137:'成年主角',g134:'女性主角',g143:'现代',g402:'语音',g632:'多视角',g60:'现代都市',g146:'单结局',g97:'百合'
};
const books=ids.map(id=>{
 const b=list.find(b=>b.id===id);
 if(!b || b.image?.sexual>=0.4 || b.image?.violence>=0.4) throw Error('Review cover '+id);
 const find=(lang)=>b.titles.find(t=>t.lang===lang)?.title;
 const title=titles[id]||find('zh-Hans')||b.title;
 const tags=b.tags.filter(t=>!t.spoiler&&!t.lie&&topics[t.id]).map(t=>topics[t.id]);
 const dev=b.developers.map(d=>d.name).join(' / ');
 console.log([b.id,title,b.title,dev,b.released,b.rating,b.votecount,b.length_minutes,tags.join(' ')].join(' | '));
 return {id,title,orig:find('ja')||b.alttitle||b.title,latin:b.title,dev,released:b.released,rating:b.rating,votes:b.votecount,minutes:b.length_minutes,platforms:b.platforms,languages:b.languages,tags,cover:b.image.thumbnail,sexual:b.image.sexual,violence:b.image.violence};
});
await writeFile('preview/sample.json',JSON.stringify({source,date:new Date().toISOString(),books},null,2));
const queue=[...books];
async function worker(){
 for(let b;(b=queue.shift());){
  const dest=path+b.id+'.jpg';
  if((await stat(dest).catch(()=>null))?.size>1000) continue;
  if(!b.cover.startsWith('https://t.vndb.org/'))throw Error('Unexpected CDN');
  for(let n=0;n<3;n++){
   try{
    const r=await fetch(b.cover,{signal:AbortSignal.timeout(18000)});
    if(!r.ok||!r.headers.get('content-type').startsWith('image/')) throw Error('HTTP '+r.status);
    await writeFile(dest,new Uint8Array(await r.arrayBuffer()));
    break;
   }catch(e){
    if(n===2) throw e;
    await sleep(1300);
   }
  }
 }
}
await Promise.all([worker(),worker(),worker()]);
