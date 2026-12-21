const reply=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
const anonymous=new Set(['/api/boot','/api/login','/api/signup','/api/logout']);
const publicAssets=new Set(['/','/index.html','/load.js','/account.js','/app.js','/exam.js','/admin.js','/lab.css','/exam.css','/summit.svg','/favicon.ico','/three.js','/cat.js','/waiting.css','/waiting.js']);
function upstream(request,env){
 const base=new URL(env.GATE_API_URL);
if (
    !(base.protocol === 'https:' ||
    (base.protocol === 'http:' && base.hostname === '127.0.0.1')) ||
    base.username ||
    base.password ||
    base.pathname !== '/' ||
    base.search ||
    base.hash ||
    !env.GATE_PROXY_SECRET
) {
    throw Error('Invalid backend configuration');
}
 const headers=new Headers({'content-type':'application/json','x-gate-proxy':env.GATE_PROXY_SECRET,'x-gate-client':request.headers.get('x-gate-client')||'public'});
 const session=request.headers.get('cookie')?.match(/(?:^|;\s*)(__Host-gatelab=[0-9a-f]{64})(?:;|$)/)?.[1];
 if(session)headers.set('cookie',session);
 return {base,headers,session};
}
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname;
 if(!path.startsWith('/api/')){
   if(publicAssets.has(path))return env.ASSETS.fetch(request);
   // The original scans and PDFs are only served to an authenticated session.
   if(!/^\/(?:archive-questions|questions-2025|pdfs)\//.test(path))return new Response(null,{status:404});
   try{
     const {base,headers,session}=upstream(request,env);
     if(!session)return reply({error:'Please sign in.'},401);
     const auth=await fetch(base.origin+'/api/session',{headers,redirect:'manual'});
     if(!auth.ok)return reply({error:'Please sign in.'},401);
     const asset=await env.ASSETS.fetch(request);
     const out=new Response(asset.body,asset);out.headers.set('cache-control','private, no-store');return out;
   }catch{return reply({error:'Sign-in service unavailable.'},503)}
 }
 if(!/^\/api\/[a-zA-Z0-9_/-]+$/.test(path)||!['GET','POST'].includes(request.method))return reply({error:'Invalid route'},400);
 if(request.method==='POST'&&(request.headers.get('origin')!==url.origin||request.headers.get('x-lab-request')!=='1'||!request.headers.get('content-type')?.startsWith('application/json')))return reply({error:'Invalid request origin.'},403);
 if(Number(request.headers.get('content-length'))>131072)return reply({error:'Request too large.'},413);
 if(!env.GATE_API_URL&&!env.GATE_PROXY_SECRET){
   if(path==='/api/boot')return reply({connected:false,user:null});
   return reply({error:'Sign-in is unavailable until the MongoDB service is connected.'},503);
 }
 try{
   const {base,headers,session}=upstream(request,env);
   if(!anonymous.has(path)&&!session)return reply({error:'Please sign in.'},401);
   const response=await fetch(base.origin+path,{headers,method:request.method,body:request.body,duplex:'half',redirect:'manual'});
   if(!response.headers.get('content-type')?.includes('application/json'))throw Error();
   const out=new Headers({'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'});
   const cookie=response.headers.get('set-cookie');
   if(cookie?.startsWith('__Host-gatelab='))out.set('set-cookie',cookie);
   if(path==='/api/boot'&&response.ok){
     const data=await response.json();
     return new Response(JSON.stringify(data.user?data:{connected:true,user:null}),{headers:out});
   }
   return new Response(response.body,{status:response.status,headers:out});
 }catch{return reply({error:'The sign-in service is unavailable. Please try again.'},503)}
}};
