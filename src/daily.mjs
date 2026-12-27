import {byIds,coverBlocked,tags} from './domain.mjs';

// This order is only used when the live catalogue isn't available.
const local=['v12849','v2002','v777','v19073','v12402','v20424','v26987','v1474',
 'v562','v17909','v4','v50283','v11','v34','v38','v7014','v18160','v24',
 'v751','v17','v5','v15395','v7771','v2016'];

export function edition(date){
 // The input already represents the user's local day. No DST offsets in the index.
 const day=Date.parse(date)/86400000;
 const at=n=>local[(n%local.length+local.length)%local.length];
 const ids=[at(day),at(day+7),at(day-8)];
 const picks=local.map((_,i)=>at(day*5+i)).filter(id=>!ids.includes(id));
 return {ids,picks};
}

export function randomQuery(high,random=Math.random){
 const last=Number(high?.slice(1));
 if(!Number.isSafeInteger(last)||last<3)throw Error('未能取得 VNDB 作品编号');
 // Floyd sampling gives each ID a chance without enumerating the entire catalogue.
 const sample=new Set();
 for(let i=Math.max(1,last-255);i<=last;i++){
  const id=1+Math.floor(random()*i);
  sample.add(sample.has(id)?i:id);
 }
 const query=byIds([...sample].map(id=>'v'+id));
 const {body}=query;
 body.filters=['and',body.filters,['votecount','>=',10]];
 body.fields+=',image.dims,tags{id,spoiler,rating,lie}';
 body.results=Math.min(sample.size,100);
 return query;
}

const genres=new Set(Object.keys(tags).slice(0,15));
function prepare({tags:raw=[],...b}){
 const themes=raw.filter(t=>!t.spoiler&&!t.lie&&t.rating>=1&&genres.has(t.id))
  .sort((a,b)=>b.rating-a.rating).slice(0,4).map(t=>tags[t.id]);
 return {...b,themes};
}

export function selectDaily(rows,recent=[],random=Math.random){
 const unique=new Set(),ranked=[];
 for(const b of rows){
  if(!b.image?.url||coverBlocked(b.image,true)||unique.has(b.id)||!b.title)continue;
  unique.add(b.id);
  ranked.push(prepare(b));
 }
 // Shuffle before the stable sort so equivalent entries don't favor older IDs.
 for(let i=ranked.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [ranked[i],ranked[j]]=[ranked[j],ranked[i]];
 }
 const scored=ranked.map(b=>{
  const [w,h]=b.image.dims||[256,360],ratio=w/h;
  const localized=b.titles?.some(t=>t.lang.startsWith('zh'));
  const quality=Math.log10(1+(b.votecount||0))+(b.rating||50)/30;
  const portrait=ratio>.52&&ratio<.94&&h>=300;
  const weight=quality+(localized?1.9:0)+(b.olang==='ja'?0.7:0)+random()*1.6+(w>=360?0.6:0);
  return {b,weight,portrait};
 });
 scored.sort((a,b)=>Number(b.portrait)-Number(a.portrait)||b.weight-a.weight);
 const stack=scored.filter(({b})=>!recent.includes(b.id)&&b.image.sexual<.5&&b.image.violence<.5).slice(0,3);
 if(stack.length<3)return [];
 return [...stack,...scored.filter(x=>!stack.includes(x))].slice(0,24).map(x=>x.b);
}
