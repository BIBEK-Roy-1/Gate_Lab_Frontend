import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import worker from './dist/server/index.js';

const base=fileURLToPath(new URL('./dist/client',import.meta.url));
const {GATE_API_URL,GATE_PROXY_SECRET,PORT='5173'}=process.env;
const api=new URL(GATE_API_URL||'http://127.0.0.1:3000');
if (
    !(api.protocol === 'https:' ||
    (api.protocol === 'http:' && api.hostname === '127.0.0.1')) ||
    api.username ||
    api.password ||
    api.pathname !== '/' ||
    api.search ||
    api.hash
) {
    throw Error('GATE_API_URL must be HTTPS or local HTTP.');
}
if(!GATE_PROXY_SECRET||GATE_PROXY_SECRET.length<32)
 throw Error('Set the matching GATE_PROXY_SECRET in .env.');
const port=Number(PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
const types={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.pdf':'application/pdf','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon'};
const ASSETS={async fetch(request){
 const pathname=decodeURIComponent(new URL(request.url).pathname);
 const file=resolve(base,pathname==='/'?'index.html':'.'+pathname);
 if(!file.startsWith(base+sep))return new Response(null,{status:404});
 try{return new Response(await readFile(file),{headers:{'content-type':types[extname(file)]||'application/octet-stream','x-content-type-options':'nosniff'}})}
 catch{return new Response(null,{status:404})}
}};
const allowedHosts=new Set(['localhost:'+port,'127.0.0.1:'+port]);
createServer(async(req,res)=>{
 try{
  if(!allowedHosts.has(req.headers.host)){res.writeHead(403);return res.end('Forbidden host');}
  if(!['GET','HEAD','POST'].includes(req.method)){res.writeHead(405);return res.end();}
  const init={method:req.method,headers:req.headers};
  if(req.method==='POST'){
   const chunks=[];let size=0;
   for await(const chunk of req){
    size+=chunk.length;
    if(size>131072){res.writeHead(413);res.end('Request too large');return;}
    chunks.push(chunk);
   }
   init.body=Buffer.concat(chunks);
  }
  const path=new URL(req.url,'http://'+req.headers.host);
  if(path.origin!=='http://'+req.headers.host){res.writeHead(403);return res.end();}
  const response=await worker.fetch(new Request(path,init),{ASSETS,GATE_API_URL:api.origin,GATE_PROXY_SECRET});
  res.writeHead(response.status,Object.fromEntries(response.headers));
  res.end(req.method==='HEAD'?undefined:Buffer.from(await response.arrayBuffer()));
 }catch{
  if(!res.headersSent)res.writeHead(500,{'content-type':'application/json'});
  res.end(JSON.stringify({error:'Local relay error'}));
 }
}).listen(port,'127.0.0.1',()=>console.log('GATE Practice Lab: http://localhost:'+port));
