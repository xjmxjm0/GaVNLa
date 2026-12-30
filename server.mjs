import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {services} from './services.mjs';

const types={json:'application/json; charset=utf-8',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',jpg:'image/jpeg',webp:'image/webp'};
export function createServer(){
 const svc=services();
 const server=http.createServer(async(req,res)=>{
  const host='127.0.0.1:'+server.address().port;
  const path=req.url.split('?')[0];
  function reply(code,obj){
   res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
   res.end(JSON.stringify(obj));
  }
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data: blob: https://t.vndb.org https://s.vndb.org;connect-src 'self';frame-ancestors 'none';object-src 'none';base-uri 'none';form-action 'self'");
  if(req.headers.host!==host)return reply(403,{error:'仅限本机使用'});
  if(req.headers.origin&&req.headers.origin!=='http://'+host)return reply(403,{error:'请求来源不匹配'});
  try{
   if(req.method==='GET'){
    if(path==='/api/ping'){server.lastPing=Date.now();return reply(200,{name:'aosora-vndb'})}
    const file=path==='/'?'/index.html':path;
    if(!/^\/(app\.(js|css)|index\.html|producer-relations\.json|icon\.svg|wordmark\.svg|day\.webp|night\.webp|covers\/v[0-9]+\.jpg)$/.test(file))return reply(404,{error:'没有此文件'});
    const bytes=await readFile(new URL('./public'+file,import.meta.url));
    res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)],'Cache-Control':/\.(webp|jpg)$/.test(file)?'private,max-age=86400':'no-cache'});
    res.end(bytes);return;
   }
   if(req.method!=='POST'||!['/api/query','/api/translate','/api/cloud'].includes(path))return reply(404,{error:'接口不存在'});
   if(req.headers.origin!=='http://'+host||!req.headers['content-type']?.startsWith('application/json'))return reply(403,{error:'只接受本地网页请求'});
   server.lastPing=Date.now();const pieces=[];let size=0;
   for await(const piece of req){size+=piece.length;if(size>100000)return reply(413,{error:'内容过长'});pieces.push(piece)}
   let body;try{body=JSON.parse(Buffer.concat(pieces).toString())}catch{return reply(400,{error:'数据格式不正确'})}
   if(!body||typeof body!=='object')return reply(400,{error:'缺少参数'});
   return reply(200,await svc[path.slice(5)](body));
  }catch(e){reply(e.status|| (e.code==='ENOENT'?404:400),{error:e.status?e.message:'请求失败，请核对数据。'})}
 });
 server.lastPing=Date.now();
 return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const port=Number(process.env.AOSORA_PORT||24680);
 const server=createServer();
 server.listen(port,'127.0.0.1',()=>console.log('旮VN旯 VNDB http://127.0.0.1:'+port+'/'));
 if(process.argv.includes('--desktop'))setInterval(()=>{if(Date.now()-server.lastPing>20*60000)server.close()},60000).unref();
}
