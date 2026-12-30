import {build} from 'esbuild';
import {readFileSync as read,writeFileSync as write,copyFileSync as copy,mkdirSync as mkdir} from 'node:fs';
import {readDocument} from '../src/read-public.mjs';
const out='output/android/assets/site';
mkdir(out+'/covers',{recursive:true});
for(const b of JSON.parse(read('preview/sample.json')).books)copy('preview/assets/'+b.id+'.jpg',out+'/covers/'+b.id+'.jpg');
for(const name of ['icon.svg','wordmark.svg','index.html'])copy('public/'+name,out+'/'+name);
const base=['style.css','index-view.css','responsive.css'].map(p=>read('preview/'+p,'utf8').replaceAll('#aosora-vn-preview','#sky')).join('\n');
await build({entryPoints:['android/entry.jsx'],define:{__PHONE__:'true'},bundle:true,jsx:'automatic',target:'chrome100',minify:true,outfile:out+'/app.js',legalComments:'eof',
 plugins:[{name:'base-css',setup(api){api.onLoad({filter:/src[\\/].+\.css$/},({path})=>{
  // WebView 124 treats an inline-size container as the fixed-position viewport.
  // The application always fills this window, so use the same breakpoints on the viewport.
  const css=(path.endsWith('style.css')?base+'\n':'')+read(path,'utf8');
  return {contents:css.replaceAll('@container ','@media ').replaceAll('cqw','vw'),loader:'css'};
 })}}]});
write(out+'/../extract.js',`(type=>{
 if(!document.querySelector('main'))return null;
 const data=(${readDocument.toString()})(type);
 if(!data.title)return null;
 if(type==='thread'&&!data.posts.length&&!data.review)return null;
 if(type==='board'&&!document.querySelector('.discussions,.browseopts'))return null;
 if(type==='reviews'&&!document.querySelector('.reviews,a[name=review],.browseopts'))return null;
 return data;
})`);
