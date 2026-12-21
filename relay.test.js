import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';

test('relay forwards auth and protects bank and scans',async t=>{
 const secret=randomBytes(32).toString('hex'),token=randomBytes(32).toString('hex');
 const cookie='__Host-gatelab='+token;
 let active=false;
 const api=createServer(async(req,res)=>{
  const json=(status,body,headers={})=>{res.writeHead(status,{'content-type':'application/json',...headers});res.end(JSON.stringify(body))};
  if(req.headers['x-gate-proxy']!==secret)return json(403,{error:'Forbidden'});
  const valid=active&&req.headers.cookie===cookie;
  if(req.url==='/api/boot')return json(200,valid?{connected:true,user:{name:'test',admin:true},questions:[{id:'test'}]}:{connected:true,user:null});
  if(req.url==='/api/login'){
   const chunks=[];for await(const chunk of req)chunks.push(chunk);
   assert.deepEqual(JSON.parse(Buffer.concat(chunks)),{name:'test',password:'test1234'});
   active=true;return json(200,{name:'test',admin:true},{'set-cookie':cookie+'; Secure; HttpOnly; Path=/; SameSite=Strict'});
  }
  if(req.url==='/api/logout'){active=false;return json(200,{ok:true})}
  if(!valid)return json(401,{error:'Please sign in.'});
  if(req.url==='/api/session')return json(200,{name:'test',admin:true});
  if(req.url==='/api/admin/question/test')return json(200,{key:'A'});
  return json(404,{error:'Not found'});
 });
 api.listen(0,'127.0.0.1');await once(api,'listening');t.after(()=>api.close());
 // Find a free relay port (the subprocess binds it immediately after).
 const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;await new Promise(r=>probe.close(r));
 const proc=spawn(process.execPath,['relay.js'],{env:{...process.env,PORT:String(port),GATE_API_URL:'http://127.0.0.1:'+api.address().port,GATE_PROXY_SECRET:secret},stdio:['ignore','pipe','inherit']});
 t.after(()=>proc.kill());await once(proc.stdout,'data');
 const root='http://localhost:'+port;
 const get=(path,authenticated=false)=>fetch(root+path,{headers:authenticated?{cookie}:{}});
 const post=(path,body,authenticated=false,origin=root)=>fetch(root+path,{method:'POST',headers:{'content-type':'application/json','x-lab-request':'1',origin,...(authenticated?{cookie}:{})},body:JSON.stringify(body)});
 assert.match(await (await get('/')).text(),/load\.js/);
 assert.deepEqual(await (await get('/api/boot')).json(),{connected:true,user:null});
 assert.equal((await get('/api/admin/question/test')).status,401);
 assert.equal((await get('/questions-2025/1-1-1.webp')).status,401);
 assert.equal((await post('/api/login',{},false,'http://example.org')).status,403);
 const login=await post('/api/login',{name:'test',password:'test1234'});
 assert.equal(login.status,200);assert.match(login.headers.get('set-cookie'),/HttpOnly/);assert.match(login.headers.get('set-cookie'),/Secure/);
 assert.equal((await (await get('/api/boot',true)).json()).questions.length,1);
 assert.equal((await (await get('/api/admin/question/test',true)).json()).key,'A');
 assert.equal((await get('/questions-2025/1-1-1.webp',true)).status,200);
 assert.equal((await post('/api/logout',{},true)).status,200);
 assert.equal((await get('/api/session',true)).status,401);
});
