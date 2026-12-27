export const entities={vn:'作品',release:'发行版',character:'角色',producer:'制作商',staff:'制作人员',tag:'标签',trait:'角色特征',quote:'台词'};
export const prefixes={vn:'v',release:'r',producer:'p',character:'c',staff:'s',tag:'g',trait:'i',quote:'q'};
export const tags={g96:'恋爱',g19:'悬疑',g2:'奇幻',g105:'科幻',g47:'校园',g147:'剧情',g104:'喜剧',g7:'恐怖',g542:'乙女',g97:'百合',g98:'男男恋爱',g148:'多结局',g146:'单结局',g709:'单线叙事',g134:'女主角',g133:'男主角',g235:'无色情内容',g137:'成年主角',g268:'单女主',g322:'犯罪',g632:'多视角',g143:'现代',g157:'暴力',g168:'生死题材',g402:'配音',g145:'线性剧情',g21:'其他玩法',g32:'ADV',g672:'坏结局',g1056:'同人',g60:'现代地球',g373:'学生女主',g544:'学生主角',g253:'心理问题',g3561:'学生',g996:'怪物',g202:'幻想生物',g797:'事件插画',g169:'情感问题',g167:'健康问题',g123:'非人类女主',g3560:'3D 画面',g1947:'Game Jam',g203:'主角可改名',g465:'成年女主',g447:'自定义要素',g52:'地球',g728:'主角有面部描绘',g1903:'主角有立绘',g3564:'高中生',g3171:'高中生女主',g28:'组织'};
export const platforms={win:'Windows',swi:'Switch',and:'Android',ios:'iOS',mac:'macOS',lin:'Linux',web:'网页',ps4:'PS4',ps5:'PS5',psv:'PS Vita',psp:'PSP',ps3:'PS3',ps2:'PS2',nds:'NDS',sw2:'Switch 2',sfc:'SFC',ps1:'PS',xbo:'Xbox One',drc:'Dreamcast',xb1:'Xbox',xb3:'Xbox 360',xxs:'Xbox X/S',vnd:'VNDS',mob:'其他移动端',oth:'其他平台',tdo:'3DO',bdp:'蓝光机',dos:'DOS',dvd:'DVD 播放器',nes:'FC',fm7:'FM-7',fm8:'FM-8',fmt:'FM Towns',gba:'GBA',gbc:'GBC',msx:'MSX',wii:'Wii',wiu:'Wii U',n3d:'3DS',p88:'PC-88',p98:'PC-98',pce:'PC Engine',pcf:'PC-FX',smd:'Mega Drive',scd:'Mega-CD',sat:'世嘉土星',x1s:'Sharp X1',x68:'X68000'};
export const languages={'zh-Hans':'简中','zh-Hant':'繁中',ja:'日语',en:'英语',ko:'韩语',fr:'法语',de:'德语',ru:'俄语',es:'西语',it:'意语','pt-br':'巴西葡语','pt-pt':'欧洲葡语',vi:'越南语',th:'泰语',pl:'波兰语',tr:'土耳其语',id:'印尼语',uk:'乌克兰语',ar:'阿拉伯语',eu:'巴斯克语',be:'白俄语',bg:'保加利亚语',bs:'波斯尼亚语',ca:'加泰语',ck:'切罗基语',zh:'中文',hr:'克罗地亚语',cs:'捷克语',da:'丹麦语',nl:'荷兰语',eo:'世界语',et:'爱沙尼亚语',fi:'芬兰语',gl:'加利西亚语',el:'希腊语',he:'希伯来语',hi:'印地语',hu:'匈牙利语',ga:'爱尔兰语',iu:'因纽特语',kk:'哈萨克语',la:'拉丁语',lv:'拉脱维亚语',lt:'立陶宛语',mk:'马其顿语',ms:'马来语',ne:'尼泊尔语',no:'挪威语',fa:'波斯语',ro:'罗马尼亚语',gd:'苏格兰盖尔语',sr:'塞尔维亚语',sk:'斯洛伐克语',sl:'斯洛文尼亚语',sv:'瑞典语',ta:'他加禄语',ur:'乌尔都语'};
export const durations={1:'不到 2 小时',2:'2～10 小时',3:'10～30 小时',4:'30～50 小时',5:'超过 50 小时'};
export const names={1:'在玩',2:'已通关',3:'搁置',4:'已弃',5:'想玩',6:'不感兴趣'};
export const roles={scenario:'剧本',director:'监督',chardesign:'角色设计',art:'原画',music:'音乐',songs:'演唱',translator:'翻译',editor:'编辑',qa:'测试',staff:'其他',seiyuu:'声优',main:'主角',primary:'主要角色',side:'配角',appears:'客串'};
export const linkMap={seq:'续作',preq:'前作',set:'相同世界观',char:'相同角色',fan:'同人',orig:'原作',ser:'系列',alt:'其他版本',side:'外传',par:'本篇',sum:'总集篇',full:'完整版',comp:'合集',part:'收录作品',spinoff:'衍生作',same:'同系列',oth:'关联作品'};
export const picFields='url,thumbnail,sexual,violence';
export const lite='id,title,alttitle,titles{lang,title,official,main},developers{id,name,original},released,languages,platforms,olang,rating,votecount,length,length_minutes,image{'+picFields+'}';
const extralinks='extlinks{url,label}';
const briefs={
 vn:lite,release:'title,alttitle,released,languages{lang,mtl},official,patch,platforms,minage,vns{id,title,rtype}',character:'name,original,image{url,sexual,violence},vns{id,title,role,spoiler}',
 producer:'name,original,lang,type',staff:'name,original,lang,gender,aid,ismain',tag:'name,category,vn_count',trait:'name,group_name,char_count,sexual',quote:'quote,score,vn{id,title},character{id,name,original}'
};
const extras={
 vn:'aliases,description,devstatus,length_votes,average,tags{id,name,category,spoiler,rating,lie},screenshots{'+picFields+',release.id},relations{id,title,alttitle,relation,relation_official},editions{eid,name,lang,official},staff{id,name,original,eid,role,note},va{staff{id,name,original},character{id,name,original},note},'+extralinks,
 release:'engine,voiced,freeware,uncensored,has_ero,notes,gtin,catalog,resolution,languages{title,main},media{medium,qty},producers{id,name,original,developer,publisher},images{url,thumbnail,sexual,violence,type},'+extralinks,
 character:'age,birthday,aliases,description,gender,height,weight,blood_type,traits{id,name,group_name,spoiler,lie,sexual}',
 producer:'description,aliases,'+extralinks,staff:'description,aliases{aid,name,latin,ismain},'+extralinks,
 tag:'aliases,description,searchable,applicable',trait:'aliases,description,searchable,applicable,group_id'
};
export const title=b=>b?.titles?.find(t=>t.lang==='zh-Hans')?.title||b?.titles?.find(t=>t.lang==='zh-Hant')?.title||b?.alttitle||b?.original||b?.title||tags[b?.id]||b?.name||b?.id||'未知';
export const score=n=>n==null?'—':(n/10).toFixed(2);
export const coverBlocked=(img,safe)=>!!(safe&&img&&(img.sexual>=1||img.violence>=1));
export const duration=b=>b?.length_minutes?(b.length_minutes<60?b.length_minutes+' 分钟':Math.round(b.length_minutes/6)/10+' 小时'):durations[b?.length]||'时长未知';
export const chinese=b=>b?.languages?.some(l=>(l.lang||l).startsWith('zh-'));
export const today=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
export const asList=(values,map)=>values?.map(i=>map[i]||i).join('、')||'—';
export const plain=(str='',show=false)=>String(str||'').replace(/\[spoiler\]([\s\S]*?)(?:\[\/spoiler\]|$)/gi,(_,body)=>show?body:'〔剧透已隐藏〕').replace(/\[\/?(?:b|i|u|url|s|quote|raw|code|spoiler)(?:=[^\]]*)?\]/gi,'').trim();
export function cycle(old,id){const out={...old};if(out[id]===-1)delete out[id];else out[id]=out[id]?-1:1;return out}
export const identify=q=>String(q||'').trim().match(/^(?:https?:\/\/(?:www\.)?vndb\.org\/)?([vrcspgiqu]\d+)\/?(?:[?#].*)?$/i)?.[1].toLowerCase();
export const kindFor=id=>Object.keys(prefixes).find(k=>prefixes[k]===id?.[0]);
const idOf=(kind,id)=>Object.hasOwn(prefixes,kind)&&new RegExp('^'+prefixes[kind]+'[1-9][0-9]*$').test(id);
const join=(arr,mode='and')=>arr.length>1?[mode,...arr]:arr[0]||[];
const options=(a,k,convert=x=>x)=>join(a.map(x=>[k,'=',convert(x)]),'or');
const search=(kind,q)=>idOf(kind,identify(q))?['id','=',identify(q)]:['search','=',q.trim()];
export function invalid(f={}){
 for(const [k,label,lo,hi] of [['lo','最低评分',1,10],['hi','最高评分',1,10],['votes','投票数',0,9999999],['year','起始年份',1900,2199],['until','结束年份',1900,2199]]){
  if(f[k]!==''&&f[k]!=null&&(!Number.isInteger(Number(f[k])*(k==='lo'||k==='hi'?10:1))||Number(f[k])<lo||Number(f[k])>hi))return label+'应在 '+lo+'～'+hi+' 之间';
 }
 if(f.lo&&f.hi&&+f.lo>+f.hi)return '最低评分不能超过最高评分';
 if(f.year&&f.until&&+f.year>+f.until)return '起始年份不能晚于结束年份';
 return '';
}
export function vnFilters(f={},q='',date=today()){
 const a=[],rel=[];
 if(q.trim())a.push(search('vn',q));
 const incl=[],excl=[];
 for(const [id,val] of Object.entries(f.tags||{})){
  if(!idOf('tag',id))continue;
  const value=f.strength||f.spoiler?[id,Number(f.spoiler||0),Number(f.strength||0)]:id;
  (val===1?incl:excl).push(['tag',val===1?'=':'!=',value]);
 }
 if(incl.length)a.push(join(incl,f.any?'or':'and'));
 a.push(...excl);
 if(f.lo)a.push(['rating','>=',Math.round(+f.lo*10)]);
 if(f.hi)a.push(['rating','<=',Math.round(+f.hi*10)]);
 if(f.votes)a.push(['votecount','>=',+f.votes]);
 if(f.year)a.push(['released','>=',f.year+'-01-01']);
 if(f.until)a.push(['released','<',(+f.until+1)+'-01-01']);
 if(f.period){
  const start=new Date(Date.parse(date)-(Number(f.period)-1)*86400000).toISOString().slice(0,10);
  a.push(['released','>=',start],['released','<=',date]);
 }
 if(f.length?.length)a.push(options(f.length,'length',Number));
 if(f.olang)a.push(['olang','=',f.olang]);
 if(f.devstatus!=null&&f.devstatus!=='')a.push(['devstatus','=',+f.devstatus]);
 for(const k of ['has_anime','has_review','has_description','has_screenshot'])if(f[k])a.push([k,'=',1]);
 if(f.lang?.length){const lang=options(f.lang,'lang');a.push(lang);rel.push(lang)}
 if(f.platform?.length)rel.push(options(f.platform,'platform'));
 if(f.type)rel.push(['rtype','=',f.type]);
 if(['official','fan'].includes(f.origin))rel.push(['official',f.origin==='official'?'=':'!=',1]);
 if(f.origin==='patch')rel.push(['patch','=',1]);
 if(f.age)rel.push(['minage','<=',+f.age]);
 if(f.free)rel.push(['freeware','=',1]);
 if(f.voice)rel.push(['voiced','=',+f.voice]);
 if(f.store)rel.push(['extlink','=',f.store]);
 if(f.noero)rel.push(['has_ero','!=',1]);
 // VNDB can match language and platform on different releases unless nested together.
 if(rel.length>1||rel.length===1&&!f.lang?.length&&!f.platform?.length)a.push(['release','=',join(rel)]);
 else if(f.platform?.length)a.push(rel[0]);
 if(f.dev?.trim())a.push(['developer','=',search('producer',f.dev)]);
 if(f.author?.trim())a.push(['staff','=',search('staff',f.author)]);
 if(f.person?.trim())a.push(['character','=',search('character',f.person)]);
 if(f.actor?.trim())a.push(['character','=',['seiyuu','=',search('staff',f.actor)]]);
 return join(a);
}
export function queryFor({page,q='',f={},p=1,sort,asc,limit=18},date){
 const type=sort||(page==='hot'?'votecount':q&&!identify(q)?'searchrank':'rating');
 return {kind:'vn',body:{filters:vnFilters(f,q,date),fields:lite+',description',sort:type,reverse:['rating','votecount','released','id'].includes(type)!==!!asc,page:p,results:limit,count:true}};
}
export function directory(kind,q='',p=1,filters=[],limit=18){
 if(!Object.hasOwn(entities,kind))throw Error('未知类型');
 const byId=idOf(kind,identify(q));
 const a=filters.length?[filters]:[];
 if(q.trim())a.push(kind==='quote'&&!byId?['vn','=',search('vn',q)]:search(kind,q));
 const type=q&&!byId&&kind!=='quote'?'searchrank':({quote:'score',trait:'char_count',tag:'vn_count',release:'released'}[kind]||'id');
 return {kind,body:{filters:join(a),fields:briefs[kind],sort:type,reverse:type!=='searchrank',results:limit,page:p}};
}
export function calendar(month,p=1,lang='',platform=''){
 const [y,m]=month.split('-').map(Number);
 const end=new Date(Date.UTC(y,m,1)).toISOString().slice(0,10);
 const a=[['released','>=',month+'-01'],['released','<',end]];
 if(lang)a.push(lang==='zh'?options(['zh-Hans','zh-Hant'],'lang'):['lang','=',lang]);
 if(platform)a.push(['platform','=',platform]);
 const r=directory('release','',p,join(a),40);r.body.reverse=false;return r;
}
export function suggestions(field,input){
 const kind={dev:'producer',person:'character',actor:'staff',author:'staff'}[field];
 if(!input?.trim()||!kind)return null;
 const req=directory(kind,input.trim(),1,field==='actor'?['role','=','seiyuu']:[],7);
 req.body.fields='id,name,original'+(kind==='character'?',vns{id,title,spoiler}':kind==='staff'?',aid,ismain':'');
 return req;
}
export function detailQuery(kind,id){
 if(!idOf(kind,id))throw Error('无效条目编号');
 const filters=[['id','=',id]];if(kind==='staff')filters.push(['ismain','=',1]);
 return {kind,body:{filters:join(filters),results:1,fields:[briefs[kind],extras[kind]].filter(Boolean).join(',')}};
}
export function listChange(status,vote,notes){
 const payload={};
 if(status){if(!Object.hasOwn(names,status))throw Error('无效状态');payload.labels_set=[+status];payload.labels_unset=Object.keys(names).map(Number).filter(x=>x!==+status)}
 if(vote!==''){const n=Number(vote)*10;if(!Number.isInteger(n)||n<10||n>100)throw Error('请输入 1.0～10.0 的评分');payload.vote=n}
 if(notes)payload.notes=notes;
 return payload;
}
export function byIds(ids){return {kind:'vn',body:{fields:lite,filters:options(ids,'id'),results:ids.length}}}
