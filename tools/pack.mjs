import * as icons from 'lucide-react';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync,writeFileSync, mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const read=p=>readFileSync('preview/'+p,'utf8');
const app=read('app.js');
const styles=['style.css','index-view.css','responsive.css'].map(read).join('\n');
const vectors={};
for(const [,name] of app.matchAll(/'([A-Z]\w+)'/g))if(icons[name]){
 vectors[name]=renderToStaticMarkup(React.createElement(icons[name],{'aria-hidden':true})).replaceAll('"',"'");
}
const load=(file)=>'data:image/'+(file.endsWith('jpg')?'jpeg':file.split('.').at(-1))+';base64,'+readFileSync('preview/assets/'+file).toString('base64');
const safe=obj=>JSON.stringify(obj).replaceAll('<','\\u003c');
function build(mini){
 const sample=JSON.parse(read('sample.json'));
 sample.books=sample.books.map(({cover,sexual,violence,...b})=>({...b,src:load(b.id+(mini?'.webp':'.jpg'))}));
 const art={day:load(mini?'day.webp':'umi.webp'),night:load(mini?'night.webp':'yoru.webp')};
 return read('layout.html').replace('__STYLE__',()=>styles).replace('__INTERACTIONS__',()=>app).replace('__BOOKS__',()=>safe(sample)).replace('__ART__',()=>safe(art)).replace('__VECTORS__',()=>safe(vectors));
}
const local=read('local.html').replace('__FRAGMENT__',()=>build(false));
writeFileSync('青空-主页样例.html',local);
console.log('Local HTML',Buffer.byteLength(local),'bytes');
if(process.argv[2]){
 const folder=resolve(process.argv[2]);
 const fragment=build(true);
 if(Buffer.byteLength(fragment)>1000000) throw Error('Preview exceeds 1MB');
 mkdirSync(folder,{recursive:true});
 writeFileSync(resolve(folder,'aosora-home.html'),fragment);
 console.log('Comparison',Buffer.byteLength(fragment),'bytes');
}
