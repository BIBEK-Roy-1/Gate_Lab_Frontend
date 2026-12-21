function showWaiting(root){
 document.body.classList.add('connecting');
 root.innerHTML='<section class="wait-room"><div class="wait-brand"><b>GATE</b> Practice Lab</div><button type="button" aria-label="Play with the cat" class="cat-stage"><span class="cat-flat" aria-hidden="true">🐱</span></button><p class="pet-hint">Tap the cat to play</p><h1 role="status">Connecting to the server…</h1><p>We use free hosting to keep practice accessible. After a period of inactivity, the server may take about a minute to start.</p><div class="wait-bar" role="progressbar" aria-label="Connecting to the server"></div></section>';
 const stage=root.querySelector('.cat-stage'),hint=root.querySelector('.pet-hint');
 let dispose,closed=false,i=0;
 stage.onclick=()=>{stage.firstChild.textContent=['😸','😻','😽','🐱'][i++%4]};
 const timer=setTimeout(async()=>{
  try{const {mountCat}=await import('./cat.js');if(!closed)dispose=mountCat(stage,hint)}catch{/* Keep the lightweight fallback. */}
 },350);
 const slow=setTimeout(()=>{root.querySelector('.wait-room h1').textContent='Still waiting for the server…'},25000);
 return ()=>{closed=true;clearTimeout(timer);clearTimeout(slow);dispose?.();document.body.classList.remove('connecting');root.replaceChildren()};
}
