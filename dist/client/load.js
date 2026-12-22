let boot;
function showTheme(value){
 document.documentElement.dataset.theme=value==='Dark'?'dark':'light';
}
try{showTheme(localStorage.getItem('lab-color-mode'))}catch{showTheme('Light')}

const root=document.querySelector('#app');
document.body.classList.add('auth-only');
const stopWaiting=showWaiting(root);

function entry(signup=false,message=''){
 document.body.classList.add('auth-only');
 root.replaceChildren();
 const layout=document.createElement('div');layout.className='entry-layout';
 const welcome=document.createElement('section');welcome.className='entry-welcome';
 welcome.innerHTML='<div class="entry-brand wordmark"><span class="wordmark-gate">GATE</span> <span class="wordmark-title">Practice Lab</span></div><h1>Build confidence for GATE.</h1><p>Practice past questions, take timed mock tests and track your progress in one place.</p><img src="/summit.svg" alt="" aria-hidden="true">';
 const box=document.createElement('section');box.className='entry-box';
 const title=document.createElement('h2');title.textContent=signup?'Create your account':'Welcome back';
 const sub=document.createElement('p');sub.textContent=signup?'Choose your username and password to get started.':'Sign in to continue your preparation.';
 const form=document.createElement('form');form.className='account-form entry-form';
 const field=(label,type,auto)=>{
   const wrap=document.createElement('label');wrap.textContent=label;
   const el=document.createElement('input');el.type=type;el.autocomplete=auto;el.required=true;
   wrap.append(el);form.append(wrap);return el;
 };
 const name=field('Username','text','username');
 name.minLength=3;name.maxLength=30;name.pattern='[A-Za-z0-9_]{3,30}';name.placeholder='Your username';
 const pass=field('Password','password',signup?'new-password':'current-password');
 pass.minLength=6;pass.maxLength=128;pass.placeholder='Your password';
 if(signup){
   const n=document.createElement('small');n.textContent='Use 6–128 password characters. Usernames use letters, numbers and underscores.';n.className='note';form.append(n);
 }
 const status=document.createElement('p');status.className='entry-status';status.setAttribute('role','status');
 status.textContent=message||(!boot?.connected?'Account service is not connected yet. Practice requires sign-in.':'');
 const submit=document.createElement('button');submit.textContent=signup?'Register':'Sign in';submit.type='submit';submit.className='primary';submit.disabled=!boot?.connected;
 form.append(status,submit);
 form.onsubmit=async e=>{
   e.preventDefault();submit.disabled=true;status.textContent=signup?'Creating account…':'Signing in…';
   try{await api(signup?'signup':'login',{name:name.value.trim(),password:pass.value});location.reload()}
   catch(e){status.textContent=e.message;submit.disabled=false}
 };
 const switcher=document.createElement('div');switcher.className='entry-switch';
 switcher.append(document.createTextNode(signup?'Already registered? ':'New here? '));
 const toggle=document.createElement('button');toggle.type='button';toggle.textContent=signup?'Sign in':'Register';toggle.onclick=()=>entry(!signup,message);switcher.append(toggle);
 box.append(title,sub,form,switcher);
 if(!boot?.connected){
   const retry=document.createElement('button');retry.type='button';retry.className='ghost';retry.textContent='Check connection again';retry.onclick=()=>location.reload();box.append(retry);
 }
 layout.append(welcome,box);root.append(layout);
}
async function connectLab(){
 if(new URLSearchParams(location.search).has('previewLoader')){
  const exit=document.createElement('button');exit.className='ghost';exit.textContent='Exit preview';
  exit.onclick=()=>location.replace(location.pathname+location.hash);root.querySelector('.wait-room').append(exit);return;
 }
 const deadline=Date.now()+95000;
 while(Date.now()<deadline){
  try{
   const response=await fetch('/api/boot',{headers:{'X-Lab-Request':'1'},credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(Math.max(1,deadline-Date.now()))});
   if(!response.ok&&response.status<500)break;
   if(response.ok){
    const data=await response.json();
    if(typeof data.connected==='boolean'){
     boot=data;await stopWaiting(data.connected);
     if(!data.user){entry();return}
     document.body.classList.remove('auth-only');
     const script=document.createElement('script');script.src='app.js';
     script.onerror=()=>entry(false,'The app could not load. Refresh to try again.');
     document.body.append(script);return;
    }
   }
  }catch{}
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,Math.min(3500,deadline-Date.now()))));
 }
 await stopWaiting();entry(false,'The server is taking longer than expected. Check your connection and try again.');
}
connectLab();
