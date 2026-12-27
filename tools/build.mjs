import {build} from 'esbuild';
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
mkdirSync('public/covers',{recursive:true});
for(const b of JSON.parse(readFileSync('preview/sample.json')).books)copyFileSync('preview/assets/'+b.id+'.jpg','public/covers/'+b.id+'.jpg');
for(const [a,b] of [['umi','day'],['yoru','night']])copyFileSync('preview/assets/'+a+'.webp','public/'+b+'.webp');
const base=['style.css','index-view.css','responsive.css'].map(p=>readFileSync('preview/'+p,'utf8').replaceAll('#aosora-vn-preview','#sky')).join('\n');
const own=readFileSync('src/style.css','utf8');
await build({entryPoints:['src/App.jsx'],bundle:true,jsx:'automatic',target:'chrome120',minify:true,outfile:'public/app.js',legalComments:'eof',
 plugins:[{name:'sky',setup(api){api.onLoad({filter:/src[\\/]style\.css$/},()=>({contents:base+'\n'+own,loader:'css'}))}}]});
console.log('Built public/app.js and public/app.css');
