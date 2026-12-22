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
 if(signup)form.append(node('small','Use 3–30 letters, digits or underscores for your public username and 6–128 characters for your password.','note'));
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
let themeSaving=false;
function updateThemeButton(){
 const control=document.querySelector('.theme-toggle');
 if(!control)return;
 const dark=document.documentElement.dataset.theme==='dark';
 control.disabled=themeSaving;
 control.title=dark?'Switch to light mode':'Switch to dark mode';
 control.setAttribute('aria-label',control.title);
 const icon=dark?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>':'<path d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z"/>';
 control.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icon+'</svg>';
}
async function toggleTheme(){
 if(themeSaving)return;
 themeSaving=true;
 const previous=layout.theme;
 layout.theme=previous==='Dark'?'Light':'Dark';
 applyLayout();updateThemeButton();
 try{await api('layout',layout)}
 catch(e){layout.theme=previous;applyLayout();notifyError(e)}
 finally{themeSaving=false;updateThemeButton()}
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
  content.append(button('Score & rank calculator',()=>go('analysis'),'ghost'),button('Test history',()=>go('history'),'ghost'),button('Customise layout',editLayout,'ghost'));
  if(boot.user.admin)content.append(button('Admin panel',()=>go('admin'),'primary'));
  content.append(button('Sign out',async()=>{
   try{await api('logout',{});sessionStorage.removeItem('lab-tab');location.hash='home';location.reload()}catch(err){notifyError(err)}
  },'ghost'));
  modal(boot.user.name,content);
 },'profile-trigger');
 const avatar=node('span',boot.user.name.slice(0,1).toUpperCase(),'profile-avatar');
 avatar.setAttribute('aria-hidden','true');
 const chevron=node('span','','profile-chevron');chevron.setAttribute('aria-hidden','true');
 account.append(avatar,node('span',boot.user.name,'profile-name'),chevron);
 account.setAttribute('aria-label','Account menu for '+boot.user.name);
 account.setAttribute('aria-haspopup','dialog');account.title=boot.user.name;
 slot.append(button('',toggleTheme,'theme-toggle'),account);
 updateThemeButton();
}
async function leaderboard(){
 heading('Leaderboard',button('Practise',()=>go('topic')));
 const box=node('section','','panel ranking');
 box.append(node('h2','Overall progress'),node('p','Each correct question counts once across practice and every mock test. Attempts break ties, then username. Bonus questions earn no solves.','note'));
 app.append(box);
 try{
  const rows=await api('board');
  if(!rows.length)box.append(node('p','Answer a question to join the board.'));
  rows.forEach((r,i)=>{
    const row=node('div','',r.name===boot.user?.name?'standing mine':'standing');
    row.append(node('b','#'+(i+1)),node('strong',r.name),node('span',r.attempted+' attempted','note'),node('strong',r.solved+' solved'));
    box.append(row);
  });
 }catch(e){box.append(node('p',e.message,'minus'))}
}
