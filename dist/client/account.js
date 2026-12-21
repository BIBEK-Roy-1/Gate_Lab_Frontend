async function api(path,data){
  const r=await fetch('/api/'+path,{method:data?'POST':'GET',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Lab-Request':'1'},body:data?JSON.stringify(data):undefined});
  const result=await r.json();
  if(r.status===401&&boot?.user){location.reload();throw Error('Please sign in again.')}
  if(!r.ok)throw Error(result.error||'Unable to complete the request.');
  return result;
}
function notifyError(e){
 const note=node('div',e.message,'notice');
 note.setAttribute('role','alert');document.body.append(note);setTimeout(()=>note.remove(),5500);
}
function loginBox(signup=false){
 const form=node('form','','account-form');
 const msg=node('p','','minus');msg.setAttribute('role','alert');
 const field=(label,type,autocomplete)=>{
   const el=node('input');el.type=type;el.autocomplete=autocomplete;el.required=true;
   const row=node('label',label);row.append(el);form.append(row);return el;
 };
 const name=field('Username','text','username'),password=field('Password','password',signup?'new-password':'current-password');
 name.maxLength=30;name.minLength=3;name.pattern='[A-Za-z0-9_]{3,30}';password.minLength=6;password.maxLength=128;
 if(signup)form.append(node('small','Use 3–30 letters, digits or underscores for your public username and at least 6 characters for your password.','note'));
 const submit=node('button',signup?'Create account':'Sign in','primary');submit.type='submit';
 form.append(msg,submit,button(signup?'Already registered? Sign in':'Create an account',()=>{
   form.closest('dialog').remove();loginBox(!signup);
 },'ghost'));
 form.onsubmit=async e=>{
   e.preventDefault();submit.disabled=true;
   try{await api(signup?'signup':'login',{name:name.value.trim(),password:password.value});location.reload()}
   catch(err){msg.textContent=err.message;submit.disabled=false}
 };
 modal(signup?'Create an account':'Sign in',form);
}
function accountNav(){
 const slot=document.querySelector('#account-slot');slot.replaceChildren();
 const board=button('',()=>go('board'),'');
 board.append(glyph('star'),node('span','Leaderboard','nav-label'),node('span','Ranking','nav-short'));
 board.setAttribute('aria-label','Leaderboard');if(page==='board')board.setAttribute('aria-current','page');nav.append(board);
 if(!boot.connected)return;
 if(!boot.user){slot.append(button('Sign in',()=>loginBox(),'login-btn'));return}
 const account=button('',()=>{
  const content=node('div','','account-form account-actions');
  content.append(node('p',boot.user.admin?'Administrator':'Student account','note'));
  if(boot.user.admin)content.append(button('Admin panel',()=>go('admin'),'primary'));
  content.append(button('Sign out',async()=>{
   try{await api('logout',{});sessionStorage.removeItem(sessionKey());sessionStorage.removeItem('lab-tab');location.hash='home';location.reload()}catch(err){notifyError(err)}
  },'ghost'));
  modal(boot.user.name,content);
 },'profile-trigger');
 const avatar=node('span',boot.user.name.slice(0,1).toUpperCase(),'profile-avatar');
 avatar.setAttribute('aria-hidden','true');
 const chevron=node('span','','profile-chevron');chevron.setAttribute('aria-hidden','true');
 account.append(avatar,node('span',boot.user.name,'profile-name'),chevron);
 account.setAttribute('aria-label','Account menu for '+boot.user.name);
 account.setAttribute('aria-haspopup','dialog');account.title=boot.user.name;
 slot.append(account);
}
async function leaderboard(){
 heading('Leaderboard',button('Rapid test',()=>{setup.mode=0;go('mock')}));
 const box=node('section','','panel ranking');
 box.append(node('h2','Rapid test · Best scores'),node('p','Each student’s best score out of 10 counts. Earlier finishes break ties. Other tests are for practice.','note'));
 app.append(box);
 if(!boot.connected){box.append(node('p','Ranked tests and accounts will open when the database is connected. You can still practise as a guest.','partial'));return}
 if(!boot.user)box.append(button('Sign in to compete',()=>loginBox(),'ghost'));
 try{
  const rows=await api('board');
  if(!rows.length)box.append(node('p','No ranked tests yet. Complete a rapid test to join the board.'));
  rows.forEach((r,i)=>{
    const row=node('div','',r.name===boot.user?.name?'rank mine':'rank');
    row.append(node('b',String(i+1)),node('strong',r.name),node('span',r.tests+' test'+(r.tests===1?'':'s'),'note'),node('strong',r.score+' / 10'));
    box.append(row);
  });
 }catch(e){box.append(node('p',e.message,'minus'))}
}
