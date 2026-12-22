function showWaiting(root){
 document.body.classList.add('connecting');
 root.innerHTML=`<section class="wait-room">
 <div class="wait-brand"><b>GATE</b> Practice Lab</div>
 <h1 role="status">Connecting to Practice Lab…</h1>
 <div class="wait-bar" role="progressbar" aria-label="Connecting"></div>
 <p class="wait-copy">We use a free server to keep practice accessible. It may take a little longer to wake up. Please wait or play a quick puzzle.</p>
 <button class="primary enter-lab" hidden>Continue to Practice Lab →</button>
 <div class="arcade"><div class="puzzle-bar"><select aria-label="Choose a game"></select><button aria-label="Restart game">↻ Restart</button></div>
 <p class="rules"></p><div class="puzzle"></div><div class="game-controls"></div>
 <div class="game-note" role="status"></div></div></section>`;
 const find=s=>root.querySelector(s);
 const board=find('.puzzle'),controls=find('.game-controls'),note=find('.game-note'),choice=find('select');
 const random=n=>Math.floor(Math.random()*n);
 function shuffled(a){
  for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a;
 }
 let timer,playing=false,done=false;
 const say=t=>note.textContent=t;
 function button(label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.onclick=()=>{if(!done){playing=true;fn()}};return b;
 }
 function grid(n,values,act){
  board.style.setProperty('--n',n);board.replaceChildren();
  return values.map((v,i)=>{
   const b=button(v,()=>act(i));b.setAttribute('aria-label','Tile '+(i+1)+(v?' · '+v:''));
   board.append(b);return b;
  });
 }
 function end(t){done=true;playing=false;say(t);board.classList.add('complete')}
 function tic(){
  const a=Array(9).fill('');
  const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const wins=v=>lines.some(l=>l.every(i=>a[i]===v));
  function place(i,v){
   a[i]=v;tiles[i].textContent=v;tiles[i].disabled=true;tiles[i].className=v;
   if(wins(v))end(v==='X'?'You win!':'The computer wins.');
   else if(!a.includes(''))end('Draw. Nicely played!');
  }
  const tiles=grid(3,a,i=>{
   if(a[i])return;
   place(i,'X');if(done)return;
   const empty=shuffled(a.map((v,i)=>v?-1:i).filter(i=>i>=0));
   const findMove=v=>empty.find(j=>{a[j]=v;const win=wins(v);a[j]='';return win});
   place(findMove('O')??findMove('X')??empty[0],'O');
  });
  say('Your turn · X');
 }
 function memory(){
  const deck=shuffled([...'◆★☀♣✿☂♞♥'.repeat(2)]);
  let first=null,matches=0,moves=0,locked=false;
  const tiles=grid(4,deck.map(()=>'?'),i=>{
   if(locked||tiles[i].disabled)return;
   const show=(j,on)=>{tiles[j].disabled=on;tiles[j].textContent=on?deck[j]:'?';tiles[j].classList.toggle('lit',on)};
   show(i,true);
   if(first===null){first=i;return}
   const j=first;first=null;moves++;
   if(deck[i]===deck[j])matches++;
   else{locked=true;timer=setTimeout(()=>{show(i,false);show(j,false);locked=false},660)}
   if(matches===8)end('All pairs found in '+moves+' moves!');
   else say(matches+' / 8 pairs · '+moves+' moves');
  });
  say('Find all eight pairs');
 }
 function slide(){
  let moves=0;
  const a=[1,2,3,4,5,6,7,8,''];
  const near=(i,j)=>Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))===1;
  const swap=i=>{const j=a.indexOf('');[a[i],a[j]]=[a[j],a[i]]};
  for(let k=0;k<90;k++)swap(shuffled(a.map((_,i)=>i)).find(i=>near(i,a.indexOf(''))));
  if(a.join('')==='12345678'&&a[8]==='')swap(7);
  function draw(){
   const tiles=grid(3,a,i=>{
    if(!near(i,a.indexOf('')))return;
    swap(i);moves++;draw();
    if(a.every((v,j)=>v===(j===8?'':j+1)))end('Solved in '+moves+' moves!');
   });
   tiles[a.indexOf('')].className='gap';say(moves+' moves');
  }
  draw();
 }
 function lights(){
  const a=Array(16).fill(false);let moves=0;
  const flip=i=>a.forEach((_,j)=>{if(Math.abs(i%4-j%4)+Math.abs((i>>2)-(j>>2))<=1)a[j]=!a[j]});
  for(let k=0;k<7;k++)flip(random(16));
  if(!a.some(Boolean))flip(5);
  function draw(){
   grid(4,a.map(on=>on?'☀':'·'),i=>{flip(i);moves++;draw();if(!a.some(Boolean))end('Lights out in '+moves+' moves!')})
   .forEach((b,i)=>b.classList.toggle('lit',a[i]));say(a.filter(Boolean).length+' lights · '+moves+' moves');
  }
  draw();
 }
 function sequence(){
  let next=1;const a=shuffled(Array.from({length:16},(_,i)=>i+1));
  const tiles=grid(4,a,i=>{
   if(a[i]!==next)return say('Look for '+next);
   tiles[i].disabled=true;tiles[i].className='gap';
   if(++next===17)end('All 16 in order!');else say('Next · '+next);
  });
  say('Start with 1');
 }
 function odd(){
  let level=1;
  function draw(){
   const n=Math.min(6,3+Math.floor(level/3)),odd=random(n*n),hue=random(360);
   grid(n,Array(n*n).fill(''),i=>{
    if(i!==odd)return say('Try another tile · Round '+level);
    if(level===10)end('All ten colours spotted!');else{level++;draw()}
   }).forEach((b,i)=>b.style.background='hsl('+hue+' 70% '+(46+(i===odd?32-level*2.5:0))+'%)');
   say('Round '+level+' / 10');
  }
  draw();
 }
 function merge(){
  let a=Array(16).fill(0),score=0;
  const spawn=()=>{const empty=a.flatMap((v,i)=>v?[]:[i]);if(empty.length)a[empty[random(empty.length)]]=random(10)?2:4};
  function draw(){
   grid(4,a.map(v=>v||''),()=>{}).forEach((b,i)=>{
    b.disabled=true;
    if(a[i]){b.style.background='hsl('+(262-11*Math.log2(a[i]))+' 65% '+Math.max(32,85-7*Math.log2(a[i]))+'%)';b.style.color=a[i]>=16?'white':'#20163f'}
   });
   say('Score '+score+' · Best tile '+Math.max(...a));
   if(a.includes(2048))end('2048! Score '+score);
   else if(!a.includes(0)&&a.every((v,i)=>(i%4===3||v!==a[i+1])&&v!==a[i+4]))end('No moves left · '+score);
  }
  function move(d){
   if(done)return;
   playing=true;
   const old=a.join();
   for(let k=0;k<4;k++){
    const line=[0,1,2,3].map(j=>d%2?j*4+k:k*4+j);
    if(d>=2)line.reverse();
    const v=line.map(i=>a[i]).filter(Boolean);
    for(let j=0;j<v.length-1;j++)if(v[j]===v[j+1]){v[j]*=2;score+=v[j];v.splice(j+1,1)}
    line.forEach((i,j)=>a[i]=v[j]||0);
   }
   if(old!==a.join())spawn();draw();
  }
  ['←','↑','→','↓'].forEach((s,i)=>controls.append(button(s,()=>move(i))));
  let origin;
  board.style.touchAction='none';
  board.onpointerdown=e=>{origin=[e.clientX,e.clientY];board.setPointerCapture(e.pointerId)};
  board.onpointerup=e=>{
   if(!origin)return;
   const x=e.clientX-origin[0],y=e.clientY-origin[1];origin=null;
   if(Math.max(Math.abs(x),Math.abs(y))>20)move(Math.abs(x)>Math.abs(y)?(x<0?0:2):(y<0?1:3));
  };
  spawn();spawn();draw();
 }
 const games=[
  ['Tic-tac-toe','You are X. Beat the computer with three in a row.',tic],
  ['2048','Swipe or use the arrows to merge equal tiles.',merge],
  ['Colour match','Find the tile with a different shade.',odd],
  ['Memory pairs','Turn over two tiles to find a matching pair.',memory],
  ['Sliding puzzle','Slide tiles into order from 1 to 8. Leave the last space empty.',slide],
  ['Lights out','Turn off every light. Each tap also flips adjacent lights.',lights],
  ['Number hunt','Tap the numbers in order from 1 to 16.',sequence]
 ];
 games.forEach(([name])=>choice.add(new Option(name)));
 function restart(){
  clearTimeout(timer);done=false;playing=false;board.classList.remove('complete');
  board.onpointerdown=board.onpointerup=null;board.style.touchAction='manipulation';controls.replaceChildren();
  const [,rule,start]=games[choice.selectedIndex];find('.rules').textContent=rule;start();
 }
 choice.selectedIndex=random(games.length);choice.onchange=restart;find('.puzzle-bar button').onclick=restart;restart();
 const slow=setTimeout(()=>find('h1').textContent='Still connecting…',25000);
 return async function stop(ready=false){
  clearTimeout(slow);
  if(ready&&playing&&location.hash!=='#mock'){
   find('h1').textContent='Practice Lab is ready';
   find('.wait-bar').remove();find('.wait-copy').textContent='Finish your round or continue now.';
   const enter=find('.enter-lab');enter.hidden=false;
   await new Promise(resolve=>{enter.onclick=resolve});
  }
  clearTimeout(timer);document.body.classList.remove('connecting');root.replaceChildren();
 };
}
