const exams=['Rapid test','Chapter-wise','Subject-wise','Year-wise'];
const setup={mode:0,subject:'General Aptitude',chapter:'',year:'2026',paper:'1',size:'10'};
const paletteLabels=['Not visited','Not answered','Answered','Marked for review','Answered & marked for review'];
const sectionOf=q=>q.topic==='General Aptitude'?'General Aptitude':'Computer Science';
const totalMarks=set=>set.reduce((sum,q)=>sum+q.marks,0);
const unique=arr=>[...new Set(arr)];
const displayScore=n=>String(Number(n.toFixed(2)));
const pad=n=>String(n).padStart(2,'0');
let draftQueue=Promise.resolve();
function restoreExam(){
 const data=boot.draft;
 if(!data)return null;
 const set=data.ids.map(id=>questions.find(q=>q.id===id));
 if(set.some(q=>!q?.graded))return null;
 setup.mode=data.mode;
 return {index:0,answers:{},visited:{0:true},flags:{},...data,set,settings:{...setup}};
}
function persist(){
 const current=mock;
 if(!current||current.finished||current.finishing||current.retry)return;
 const {id,index,answers,visited,flags}=current;
 const payload=structuredClone({id,index,answers,visited,flags});
 current.saving=true;
 const pending=draftQueue=draftQueue.then(async()=>{
   const saved=await api('draft',{...payload,revision:current.revision??0});
   current.revision=saved.revision;
   current.syncError=false;
 }).catch(e=>{current.syncError=true;notifyError(e)}).finally(()=>{
   if(pending===draftQueue){
    current.saving=false;
    const status=document.querySelector('#sync-state');
    if(status)status.textContent=current.syncError?'Save failed · reload to sync':'Saved to account';
   }
 });
}
function rules(){
  const list=node('ul','','cbt-rules');
  for(const line of [
    'Use Save & Next to record a response. Mark for Review & Next also saves any answer you selected.',
    'Jumping with the palette or section tabs discards unsaved edits. Clear Response removes a saved answer.',
    'A wrong MCQ costs one third of its marks. MSQ and NAT have no penalty. MSQ requires the exact set of options.',
    'Skipped questions earn zero. Questions marked “Marks to all” receive full credit. The timer submits saved answers automatically.'
  ])list.append(node('li',line));
  return list;
}
function setupScreen(){
  app.classList.add('wide');
  heading('Mock Test');
  const grid=node('div','','mode-grid');
  exams.forEach((name,i)=>{
    const tile=button('',()=>{setup.mode=i;render()},'mode-tile');
    tint(tile,i);
    tile.setAttribute('aria-pressed',setup.mode===i);
    const icon=glyph(['mock','topic','net','year'][i],24);
    icon.className='icon';
    tile.append(icon,node('strong',name),node('span',['A random 10-mark sprint','Focus on one chapter','Mix chapters in one subject','Sit a previous paper'][i],'note'));
    grid.append(tile);
  });
  const box=node('section','','panel exam-setup'),fields=node('div','','setup-fields');
  const mode=setup.mode,yearMode=mode===3;
  let bank=questions.filter(q=>q.graded&&(yearMode||!q.bonus));
  let title=exams[mode];
  if(!bank.length){app.append(grid,node('p','No graded questions are available.'));return}
  function pick(key,label,items){
    if(!items.includes(setup[key]))setup[key]=items[0];
    const field=node('label',label);
    field.append(select(items,setup[key],label,v=>setup[key]=v));
    fields.append(field);
    return setup[key];
  }
  if(yearMode){
    const y=pick('year','Exam year',unique(bank.map(q=>String(q.year))));
    bank=bank.filter(q=>String(q.year)===y);
    const paper=pick('paper','CS set',unique(bank.map(q=>String(q.set))));
    bank=bank.filter(q=>String(q.set)===paper);
    title='GATE '+y+' · CS Set '+paper;
  }else if(mode){
    const sub=pick('subject','Subject',topics.filter(t=>bank.some(q=>q.topic===t)));
    bank=bank.filter(q=>q.topic===sub);
    title=sub;
    if(mode===1){
      const chapter=pick('chapter','Chapter',unique(bank.map(q=>q.category)).sort());
      bank=bank.filter(q=>q.category===chapter);
      title=chapter;
    }
    const sizes=[5,10,15,20,30].filter(n=>n<bank.length).map(String);
    const size=pick('size','Questions',[...sizes,'All ('+bank.length+')']);
    bank=shuffle(bank).slice(0,parseInt(size)||bank.length);
  }else bank=mockSet(bank);
  if(!bank?.length){app.append(grid,node('p','No test available for this selection.'));return}
  bank.sort((a,b)=>Number(sectionOf(a)!=='General Aptitude')-Number(sectionOf(b)!=='General Aptitude')||(yearMode?a.number-b.number:0));
  const marks=totalMarks(bank),minutes=Math.ceil(marks*1.8);
  const info=node('div','','exam-stats');
  for(const [v,t] of [[bank.length,'Questions'],[marks,'Marks'],[minutes,'Minutes']]){
    const cell=node('div');
    cell.append(node('strong',String(v)),node('span',t));
    info.append(cell);
  }
  const start=button('Start test',async()=>{
    start.disabled=true;
    try{
      const attempt=boot.user?await api('start',{mode,ids:bank.map(q=>q.id)}):null;
      if(attempt)bank=attempt.ids.map(id=>questions.find(q=>q.id===id));
      if(bank.some(q=>!q))throw Error('The bank changed. Reload this page.');
      mock={id:attempt?.id,title,settings:{...setup},set:bank,index:0,answers:{},visited:{},flags:{},deadline:attempt?.deadline||Date.now()+minutes*60000,finished:false};
      openQuestion(0);
    }catch(e){notifyError(e);start.disabled=false}
  });
  start.prepend(glyph('play',16));
  if(!mode&&boot.user){
    info.firstChild.querySelector('strong').textContent='5–10';
  }
  box.append(node('h2',exams[mode]),fields,info);
  if(boot.connected)box.append(node('p',boot.user?.admin?'Admin attempts are unranked.':boot.user?'Each unique correct answer counts toward your overall ranking.':'Sign in before starting to enter the leaderboard.','note'));
  if(yearMode&&marks!==100)box.append(node('p','Partial paper · Only questions with answer keys are included.','partial'));
  const instructions=node('details','','guide');
  instructions.append(node('summary','How the CBT works'),rules());
  box.append(instructions,node('p','Negative marking applies to MCQs. The countdown starts when you begin.','note'),start);
  const note=node('p','Wait for “Saved to account” before switching devices. Reopen Mock Test on the other device. Short tests use 1.8 minutes per mark.','note');
  const links=node('div','','setup-links');
  const official=node('a','Official GATE mock tests','source-link');
  official.href='https://gate2026.iitg.ac.in/mock-test-links.html';official.target='_blank';official.rel='noopener';
  links.append(button('Test history',()=>go('history'),'ghost'),button('Browse all papers',()=>go('year'),'ghost'),official);
  box.append(note,links);
  app.append(grid,box);
}
function openQuestion(index){
  if(Date.now()>=mock.deadline)return finishTest(true);
  mock.index=index;
  mock.visited[index]=true;
  persist();render();window.scrollTo(0,0);
  app.querySelector('.q-title')?.focus({preventScroll:true});
}
function updateClock(){
  if(!mock||mock.finished||mock.finishing||mock.retry)return;
  const s=Math.ceil((mock.deadline-Date.now())/1000);
  if(s<=0)return finishTest(true);
  const clock=document.querySelector('#exam-time');
  if(clock){
    clock.textContent=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(pad).join(':');
    clock.classList.toggle('urgent',s<=300);
  }
}
function stateOf(i){
  if(mock.flags[i])return mock.answers[i]!==undefined?4:3;
  return mock.answers[i]!==undefined?2:mock.visited[i]?1:0;
}
function dot(i,label,interactive=false){
  const el=interactive?button(String(label),()=>openQuestion(label-1),'dot'):node('span',String(label),'dot');
  el.classList.add('s'+i);
  if(interactive){
    el.setAttribute('aria-label','Question '+label+', '+paletteLabels[i]);
    if(label===mock.index+1)el.setAttribute('aria-current','true');
  }
  return el;
}
function legend(indices){
  const keys=node('div','','legend');
  [2,1,0,3,4].forEach(k=>{
    const row=node('div');
    row.append(dot(k,indices.filter(i=>stateOf(i)===k).length),node('span',paletteLabels[k]));
    keys.append(row);
  });
  return keys;
}
function modal(title,content,action,confirmText){
  const d=node('dialog','','exam-dialog'),head=node('div','','row');
  const close=button('Close',()=>d.close(),'ghost');
  head.append(node('h2',title),close);d.append(head,content);
  if(action)d.append(button(confirmText,()=>{d.close();action()},'primary'));
  d.addEventListener('close',()=>d.remove());
  document.body.append(d);d.showModal();
}
function confirmSubmit(dirty){
  const content=node('div');
  content.append(node('p',Object.keys(mock.answers).length+' of '+mock.set.length+' answers saved.'),legend(mock.set.map((_,i)=>i)));
  if(dirty)content.append(node('p','The current edit is unsaved. Close this window and use Save & Next to include it.','partial'));
  content.append(node('p','Submitting ends the test and opens your results.'));
  modal('Submit test?',content,()=>finishTest(false),'Confirm submission');
}
async function finishTest(expired){
  if(!mock||mock.finished||mock.finishing)return;
  mock.finishing=true;
  const attempt=mock;
  if(page==='mock')render();
  try{
    await draftQueue;
    const report=await api('finish',{id:mock.id,revision:mock.revision??0,ids:mock.set.map(q=>q.id),answers:mock.answers});
    attempt.answers=report.answers||attempt.answers;
    report.results.forEach((r,i)=>{
      const answer=attempt.answers[i];
      if(answer===undefined)return;
      solutions.set(r.id,r);storeAnswer(r.id,answer);
      if(r.correct&&r.key!=='MTA')solved.add(r.id);
    });
    attempt.report=report;attempt.finished=true;attempt.expired=expired;attempt.retry=false;
  }catch(e){attempt.retry=true;notifyError(e)}
  finally{attempt.finishing=false;persist();if(page==='mock'){render();window.scrollTo(0,0)}}
}
function questionPaper(){
  const list=node('div','','all-paper');
  mock.set.forEach((q,i)=>{
    const entry=node('section');
    entry.append(button('Question '+(i+1)+' · '+q.type,()=>openQuestion(i),'ghost'));
    questionImages(q,entry);list.append(entry);
  });
  modal('Question paper',list);
}
function questionInput(q,value){
  const form=node('div','','response');
  if(q.type==='NAT'){
    const input=node('input');
    input.inputMode='decimal';input.value=value??'';input.autocomplete='off';
    input.setAttribute('aria-label','Numerical answer');
    const keys=node('div','','number-pad');
    for(const key of ['7','8','9','4','5','6','1','2','3','−','0','.','Clear','Backspace']){
      keys.append(button(key,()=>{
        const s=input.value;
        input.value=key==='Clear'?'':key==='Backspace'?s.slice(0,-1):key==='−'?(s.startsWith('-')?s.slice(1):'-'+s):key==='.'&&s.includes('.')?s:s+key;
      },'key'));
    }
    form.append(node('strong','Enter a numerical answer'),input,keys);
    form.read=()=>input.value.trim();
  }else{
    form.append(node('strong',q.type==='MCQ'?'Select one option':'Select all correct options'));
    for(const letter of 'ABCD'){
      const label=node('label'),field=node('input');
      field.type=q.type==='MCQ'?'radio':'checkbox';field.name='answer';field.value=letter;
      field.checked=!!value?.split(';').includes(letter);
      label.append(field,node('span',letter));form.append(label);
    }
    form.read=()=>[...form.querySelectorAll('input:checked')].map(x=>x.value).join(';');
  }
  return form;
}
function examScreen(){
  const {index,set,answers}=mock,q=set[index],section=sectionOf(q);
  const allIndices=set.map((_,i)=>i),indices=allIndices.filter(i=>sectionOf(set[i])===section);
  const screen=node('div','','exam');
  const banner=node('div','','exam-banner'),tools=node('div','','exam-tools');
  const title=node('h1','GATE CS & IT');
  const sync=node('span',mock.saving?'Saving…':mock.syncError?'Save failed':'Saved to account');sync.id='sync-state';tools.append(sync);
  tools.append(button('Calculator',calculator,''),button('Question Paper',questionPaper,''),button('Instructions',()=>modal('Instructions',rules()),''),button('Exit',()=>{
    modal('Leave test?',node('p','The timer will keep running. Return to Mock Test on any device after saving to continue. Unsaved edits will be lost.'),()=>go('home'),'Leave test');
  },''));
  banner.append(title,tools);
  const strip=node('div','','exam-strip'),clock=node('strong');
  clock.id='exam-time';
  const time=node('span','Time left  ');time.append(clock);
  strip.append(node('strong',mock.title),time);
  const main=node('div','','exam-main'),tabs=node('div','','exam-tabs');
  for(const name of unique(set.map(sectionOf))){
    const tab=button(name,()=>{if(name!==section)openQuestion(set.findIndex(x=>sectionOf(x)===name))},'');
    tab.setAttribute('aria-pressed',name===section);tabs.append(tab);
  }
  const mark=node('div','','exam-mark');
  mark.append(node('strong','Question type · '+q.type),node('span','Marks  +'+q.marks,'plus'),node('span','Negative marks  '+(q.type==='MCQ'?'−'+displayScore(q.marks/3):'0'),'minus'));
  const sheet=node('div','','exam-sheet'),heading=node('h2','Question No. '+(index+1),'q-title');
  heading.tabIndex=-1;
  sheet.append(heading);
  questionImages(q,sheet);
  const form=questionInput(q,answers[index]),error=node('p','','minus');
  error.setAttribute('role','alert');
  if(q.type==='NAT')sheet.append(form,error);
  function commit(flag){
    if(Date.now()>=mock.deadline)return finishTest(true);
    const answer=form.read();
    if(answer&&q.type==='NAT'&&!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(answer)){
      error.textContent='Enter a valid number.';error.scrollIntoView({block:'nearest'});return;
    }
    if(answer)answers[index]=answer;else delete answers[index];
    mock.flags[index]=flag;
    openQuestion((index+1)%set.length);
  }
  const controls=node('div','','exam-controls');
  controls.append(button('Mark for Review & Next',()=>commit(true),''),button('Clear Response',()=>{
    if(Date.now()>=mock.deadline)return finishTest(true);
    delete answers[index];mock.flags[index]=false;openQuestion(index);
  },''),button('Save & Next',()=>commit(false),'blue'));
  main.append(tabs,mark,sheet);
  if(q.type!=='NAT'){
    form.classList.add('fixed-options');
    main.append(form);
  }
  main.append(controls);
  const side=node('aside','','palette');
  const user=node('div','','candidate');
  user.append(node('strong',boot.user.name));
  const list=node('div','','numbers');
  for(const i of indices)list.append(dot(stateOf(i),i+1,true));
  const submit=()=>confirmSubmit(form.read()!==(answers[index]??''));
  const bottom=node('div','','submit-row');
  bottom.append(button('Submit',submit,'blue'));
  side.append(user,legend(indices),node('strong',section,'section-name'),list,bottom);
  const mobile=node('div','','mobile-tools');
  mobile.append(button('Palette · '+Object.keys(answers).length+'/'+set.length,()=>{
    const panel=node('div','','mobile-palette');
    const buttons=node('div','','numbers');
    allIndices.forEach(i=>buttons.append(dot(stateOf(i),i+1,true)));
    panel.append(legend(allIndices),buttons);modal('Question palette',panel);
  },''),button('Submit',submit,'blue'));
  screen.append(banner,strip,mobile,main,side);app.append(screen);
  const current=list.querySelector('[aria-current]');
  if(current&&list.clientHeight)list.scrollTop=Math.max(0,current.getBoundingClientRect().top-list.getBoundingClientRect().top-list.clientHeight/2);
  updateClock();
}
function examResults(){
  const {set,answers}=mock;
  heading('Test results',button('Choose another test',()=>{mock=null;persist();render();window.scrollTo(0,0)},'ghost'));
  const earned=mock.report.results.map(r=>r.points);
  const score=mock.report.score;
  const result=node('section','','panel');
  const skipped=set.filter((q,i)=>answers[i]===undefined&&!q.bonus).length;
  const correct=earned.filter(x=>x>0).length;
  result.append(node('h2',mock.title),node('div',displayScore(score)+' / '+totalMarks(set),'score'),
    node('p',correct+' credited · '+(set.length-correct-skipped)+' incorrect · '+skipped+' skipped'),
    node('p',(mock.expired?'Time expired. ':'')+'MCQ deductions: '+displayScore(-earned.filter(n=>n<0).reduce((s,v)=>s+v,0))+' marks.','note'));
  result.append(breakdown(set,mock.report.results.map((r,i)=>({...r,answered:answers[i]!==undefined}))));
  if(totalMarks(set)===100)result.append(button('Estimate GATE score & rank',()=>openEstimate(score,set[0].year)));
  result.append(button('Test history',()=>go('history'),'ghost'));
  const filter=node('select');
  filter.setAttribute('aria-label','Review questions');
  for(const t of ['All questions','Incorrect','Skipped','Marked for review'])filter.append(node('option',t));
  const reviews=node('div');
  function showReview(){
    reviews.replaceChildren();
    set.forEach((q,i)=>{
      if(filter.selectedIndex===1&&(answers[i]===undefined||earned[i]>0))return;
      if(filter.selectedIndex===2&&(answers[i]!==undefined||q.bonus))return;
      if(filter.selectedIndex===3&&!mock.flags[i])return;
      const row=node('details','','panel review');
      row.open=true;
      row.append(node('summary','Q'+(i+1)+' · '+q.topic+' · '+displayScore(earned[i])+' / '+q.marks+(mock.flags[i]?' · Marked for review':'')),
        renderQuestion({...q,review:mock.report.results[i]},answers[i],true,undefined,''));
      reviews.append(row);
    });
    if(!reviews.childElementCount)reviews.append(node('p','No questions match this filter.','note center'));
  }
  filter.onchange=showReview;showReview();
  result.append(filter);app.append(result,reviews);
}
function renderMock(){
  if(!mock)setupScreen();
  else if(mock.finishing||mock.retry){
    const box=node('div','','panel');
    box.append(node('h1',mock.finishing?'Submitting…':'Submission pending'));
    if(!mock.finishing)box.append(button('Retry submission',()=>finishTest(Date.now()>=mock.deadline)));
    app.append(box);
  }
  else if(mock.finished)examResults();
  else examScreen();
}
// Scientific calculator with standard precedence and no script evaluation.
function compute(expression,degrees){
  let pos=0;
  const take=token=>expression.startsWith(token,pos)&&!!(pos+=token.length);
  function atom(){
    if(take('(')){
      const n=sum();if(!take(')'))throw Error();return n;
    }
    if(take('π'))return Math.PI;
    const number=expression.slice(pos).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/);
    if(number){pos+=number[0].length;return Number(number[0])}
    if(take('e'))return Math.E;
    for(const f of ['sin','cos','tan','asin','acos','atan','log','ln','sqrt','abs']){
      if(take(f+'(')){
        const x=sum();if(!take(')'))throw Error();
        const unit=degrees?Math.PI/180:1;
        if(['sin','cos','tan'].includes(f)){
          if(f==='tan'&&Math.abs(Math.cos(x*unit))<1e-14)throw Error();
          return Math[f](x*unit);
        }
        if(['asin','acos','atan'].includes(f))return Math[f](x)/unit;
        if(f==='log')return Math.log10(x);
        if(f==='ln')return Math.log(x);
        return Math[f](x);
      }
    }
    throw Error();
  }
  function power(){
    if(take('-'))return -power();
    if(take('+'))return power();
    let x=atom();
    while(take('!')){
      if(!Number.isInteger(x)||x<0||x>170)throw Error();
      let n=1;for(let i=2;i<=x;i++)n*=i;x=n;
    }
    return take('^')?x**power():x;
  }
  function product(){
    let x=power();
    for(;;){
      if(take('×'))x*=power();
      else if(take('÷'))x/=power();
      else if(take('mod'))x%=power();
      else return x;
    }
  }
  function sum(){
    let x=product();
    for(;;){
      if(take('+'))x+=product();
      else if(take('-'))x-=product();
      else return x;
    }
  }
  const n=sum();if(pos!==expression.length||!Number.isFinite(n))throw Error();
  return String(Number(n.toPrecision(13)));
}
let expression='',degrees=true;
function calculator(){
  const wrap=node('div','','calculator'),display=node('input'),keys=node('div');
  display.readOnly=true;display.value=expression;display.setAttribute('aria-label','Calculation');
  let done=false;
  for(const key of ['DEG','(',')','DEL','AC','sin','cos','tan','ln','log','asin','acos','atan','sqrt','^','7','8','9','÷','!','4','5','6','×','mod','1','2','3','-','π','0','.','e','+','=']){
    const k=button(key==='DEG'&&!degrees?'RAD':key,()=>{
      if(key==='DEG'){degrees=!degrees;k.textContent=degrees?'DEG':'RAD';return}
      if(key==='AC')expression='';
      else if(key==='DEL')expression=expression.replace(/(a?(sin|cos|tan)\(|sqrt\(|log\(|ln\(|mod|.)$/,'');
      else if(key==='='){
        try{expression=compute(expression,degrees)}
        catch{display.value='Invalid expression';return}
      }else{
        if(done&&!['+','-','×','÷','^','!','mod'].includes(key))expression='';
        expression+=key+(['sin','cos','tan','asin','acos','atan','ln','log','sqrt'].includes(key)?'(':'');
      }
      done=key==='=';
      display.value=expression;display.scrollLeft=display.scrollWidth;
    },key==='='?'blue':'key');
    keys.append(k);
  }
  wrap.append(display,keys);modal('Scientific calculator',wrap);
}

// IIT statistical reports. freq and sf are counts in the negative bin,
// then bands of 10 marks and 100 score points. official gives the published
// start/end AIR pairs for the six highest score bands of qualified candidates.
const gatePapersData={"CS":{"2023":{"cuts":[32.5,29.2,21.6],"top":81.320526,"peak":93.67,"n":75679,"qualified":14797,"freq":[1356,14797,27091,18895,8315,3184,1353,495,150,40,3],"sf":[],"official":[3067,6923,1267,2986,460,1210,139,448,38,135,1,34]},
"2024":{"cuts":[27.6,24.8,18.4],"top":78.03,"peak":90,"n":123967,"qualified":21949,"freq":[6219,46197,38416,18573,8337,3609,1695,686,205,29,1],"sf":[891,22175,47156,27733,13672,6727,3156,1501,669,240,47],"official":[5614,12153,2458,5543,957,2416,288,941,48,280,1,45]},
"2025":{"cuts":[29.2,26.2,19.4],"top":83.24,"peak":100,"n":170825,"qualified":27518,"freq":[12894,57356,54496,25594,11038,5060,2536,1305,424,114,8],"sf":[2157,32672,63685,39554,17829,7967,3755,1907,949,278,72],"official":[6962,14740,3207,6858,1300,3156,351,1282,73,342,1,70]},
"2026":{"cuts":[30,27,20],"top":77.03,"peak":92.57,"n":211020,"qualified":40661,"freq":[6243,39077,83614,52475,19271,6685,2485,875,253,38,4],"sf":[6817,29726,68723,59684,27469,10940,4473,2018,805,281,84],"official":[7662,18337,3189,7514,1171,3124,366,1157,85,360,1,77]}},
"DA":{"2024":{"cuts":[37.1,33.3,24.7],"top":76.99,"peak":90,"n":39210,"qualified":8377,"freq":[399,5841,11603,9955,6255,3368,1325,386,73,4,1],"sf":[8337,8312,7973,5844,4049,2406,1376,614,221,62,16],"official":[2290,4559,914,2210,300,871,79,282,17,75,1,15]},
"2025":{"cuts":[29,26.1,19.3],"top":75.89,"peak":96.33,"n":57054,"qualified":11007,"freq":[1534,15365,20311,12098,5173,1784,546,176,55,11,1],"sf":[1253,10673,18606,13705,7383,3443,1228,492,176,68,27],"official":[1992,5246,764,1911,272,729,96,261,28,90,1,25]},
"2026":{"cuts":[26.4,23.7,17.5],"top":72.01,"peak":90,"n":69242,"qualified":12849,"freq":[2121,21175,26668,12272,4595,1644,556,173,34,3,1],"sf":[843,10134,24630,18337,8725,3866,1635,696,260,88,28],"official":[2708,6358,1073,2604,377,1030,117,362,29,111,1,26]}},
"EC":{"2023":{"cuts":[29.9,26.9,19.9],"top":74.086087,"peak":90,"n":45833,"qualified":8817,"freq":[1360,13270,16199,8318,3705,1905,833,204,37,2,0],"sf":[],"official":[2528,4879,1077,2450,337,1028,81,322,17,78,1,16]},
"2024":{"cuts":[25,22.5,16.6],"top":61.95,"peak":84.67,"n":63092,"qualified":13260,"freq":[742,15034,29356,13531,3291,897,206,32,2,1,0],"sf":[1515,9849,19812,17482,8792,3481,1313,544,207,70,27],"official":[2162,5377,849,2085,305,817,98,289,28,87,1,26]},
"2025":{"cuts":[25,22.5,16.6],"top":71.92,"peak":82.67,"n":81475,"qualified":14112,"freq":[1627,26889,35239,11031,4043,1772,649,172,49,4,0],"sf":[197,5871,33399,26038,8868,3889,1902,843,334,101,33],"official":[3214,6905,1312,3103,469,1275,135,453,34,125,1,33]},
"2026":{"cuts":[26.4,23.7,17.5],"top":71.59,"peak":95.67,"n":95752,"qualified":17392,"freq":[3776,34650,33227,13676,6008,2985,1112,269,41,5,3],"sf":[1575,19165,35169,20152,9802,5055,2703,1451,518,129,33],"official":[4835,9636,2132,4697,681,2060,163,653,34,149,1,33]}},
"EE":{"2023":{"cuts":[25,22.5,16.6],"top":57.238571,"peak":66,"n":55292,"qualified":6213,"freq":[3595,26932,17179,5283,1682,512,97,12,0,0,0],"sf":[],"official":[1471,2946,648,1417,257,622,82,239,21,78,1,19]},
"2024":{"cuts":[25.7,23.1,17.1],"top":67.48,"peak":77,"n":59599,"qualified":12596,"freq":[620,14378,28160,11467,3391,1133,351,85,14,0,0],"sf":[451,6723,20924,18668,7683,3034,1200,593,224,76,23],"official":[2117,4975,917,2044,324,885,100,316,24,92,1,22]},
"2025":{"cuts":[25,22.5,16.6],"top":71.55,"peak":81.67,"n":67701,"qualified":11902,"freq":[5263,25312,23161,8679,3172,1329,575,171,38,1,0],"sf":[1393,11774,24334,17554,6996,2992,1527,699,309,100,23],"official":[2659,5473,1132,2586,433,1096,124,415,24,116,1,23]},
"2026":{"cuts":[27.7,24.9,18.4],"top":75.45,"peak":92,"n":65801,"qualified":13726,"freq":[1763,16464,27282,12743,4789,1890,643,168,47,10,2],"sf":[664,8115,23193,19332,8260,3747,1587,616,198,65,24],"official":[2491,6054,904,2410,288,871,90,278,25,88,1,23]}},
"ME":{"2023":{"cuts":[28.4,25.5,18.9],"top":76.6975,"peak":90.67,"n":63489,"qualified":11401,"freq":[2062,21068,23281,9416,3913,2178,1119,375,65,11,1],"sf":[],"official":[3425,6183,1521,3345,510,1481,119,489,24,114,1,23]},
"2024":{"cuts":[28.6,25.7,19],"top":73.49,"peak":84.67,"n":65546,"qualified":11922,"freq":[57,10562,35062,12470,3997,1925,1016,390,64,3,0],"sf":[57,6296,28607,18581,6073,2774,1546,965,471,150,26],"official":[3159,5764,1613,3084,648,1555,177,621,27,168,1,24]},
"2025":{"cuts":[35.8,32.2,23.8],"top":88.84,"peak":95.33,"n":62015,"qualified":10664,"freq":[1567,17230,21672,10018,4627,2798,1790,1271,762,263,17],"sf":[3299,19574,19482,8748,4223,2659,1717,1235,766,287,25],"official":[4031,6573,2314,3959,1079,2273,313,1043,26,296,1,23]},
"2026":{"cuts":[25.2,22.6,16.7],"top":74.58,"peak":96.67,"n":59612,"qualified":10970,"freq":[3225,24909,18329,7339,3289,1633,669,180,26,10,3],"sf":[222,7825,25345,13772,6480,3148,1651,812,270,67,20],"official":[2821,5811,1170,2747,358,1132,88,340,21,84,1,20]}},
"CE":{"2023":{"cuts":[26.6,23.9,17.7],"top":72.810369,"peak":85.33,"n":83187,"qualified":15785,"freq":[2693,30104,29942,11907,4806,2229,1063,369,69,5,0],"sf":[],"official":[3971,7825,1904,3930,778,1869,219,762,30,214,1,29]},
"2024":{"cuts":[28.3,25.4,18.8],"top":77.34,"peak":87.33,"n":85869,"qualified":16604,"freq":[2161,27891,31710,13900,5706,2476,1274,596,137,18,0],"sf":[605,14082,33022,20779,9376,4071,2009,1141,559,187,38],"official":[3935,7904,1926,3889,785,1904,226,770,39,213,1,37]},
"2025":{"cuts":[29.2,26.2,19.4],"top":79.25,"peak":89.02,"n":79951,"qualified":15108,"freq":[3685,23302,29611,13743,5355,2356,1131,543,195,30,0],"sf":[1563,13724,29886,19623,8156,3586,1807,912,474,187,33],"official":[3414,6911,1607,3364,695,1585,221,690,34,212,1,33]},
"2026":{"cuts":[28.7,25.8,19.1],"top":83.23,"peak":94.54,"n":76385,"qualified":13949,"freq":[1459,23992,30302,11831,4551,2136,1191,645,224,47,7],"sf":[60,6154,33267,22060,8151,3353,1728,954,497,128,33],"official":[3341,6621,1613,3298,659,1591,162,641,34,156,1,32]}},
"IN":{"2023":{"cuts":[34.8,31.3,23.2],"top":73.565,"peak":78.33,"n":8746,"qualified":1982,"freq":[100,1760,2805,1993,1132,664,235,47,10,0,0],"sf":[],"official":[563,1083,194,535,63,180,18,61,4,17,1,2]},
"2024":{"cuts":[32.7,29.4,21.8],"top":76.07,"peak":82.67,"n":9900,"qualified":1978,"freq":[210,2171,3505,2107,1053,538,211,88,16,1,0],"sf":[1045,2426,2681,1678,927,580,337,124,75,24,3],"official":[564,1111,227,539,103,220,28,95,4,24,1,3]},
"2025":{"cuts":[25.6,23,17],"top":59.31,"peak":65,"n":11935,"qualified":2570,"freq":[183,2817,5375,2539,784,203,30,4,0,0,0],"sf":[808,2363,3583,2615,1350,713,297,139,48,13,6],"official":[504,1172,207,476,68,196,20,61,7,19,1,6]},
"2026":{"cuts":[39.8,35.8,26.5],"top":79.87,"peak":93,"n":12424,"qualified":2823,"freq":[243,2157,3498,2628,1760,1128,705,256,45,3,1],"sf":[3995,2424,1886,1448,1005,748,490,288,115,21,4],"official":[919,1626,429,897,141,405,26,129,5,25,1,4]}},
"CH":{"2023":{"cuts":[32.1,28.8,21.4],"top":78.928571,"peak":92.67,"n":13607,"qualified":2732,"freq":[775,3763,4037,2598,1328,665,306,115,16,3,1],"sf":[],"official":[760,1452,311,746,108,301,18,97,6,17,1,5]},
"2024":{"cuts":[25,22.5,16.6],"top":62.36,"peak":73.33,"n":13937,"qualified":1933,"freq":[1078,6292,4201,1371,628,284,71,11,1,0,0],"sf":[1627,4423,3960,1879,944,489,325,188,73,24,5],"official":[616,1077,291,605,103,280,30,98,6,25,1,5]},
"2025":{"cuts":[27.7,24.9,18.4],"top":65.2,"peak":75.33,"n":14843,"qualified":3002,"freq":[568,4996,4824,2567,1249,481,136,21,1,0,0],"sf":[1973,3992,3585,2218,1416,843,472,228,87,25,4],"official":[817,1608,345,792,117,333,30,108,5,29,1,4]},
"2026":{"cuts":[25,22.5,16.6],"top":68.82,"peak":87.33,"n":14077,"qualified":2555,"freq":[1215,5464,4295,1903,792,304,81,18,3,2,0],"sf":[493,3433,4479,2828,1517,744,374,143,50,11,5],"official":[584,1290,210,563,67,202,17,64,6,16,1,5]}}};
const paperNames={CS:'Computer Science & IT',DA:'Data Science & AI',EC:'Electronics & Communication',EE:'Electrical Engineering',ME:'Mechanical Engineering',CE:'Civil Engineering',IN:'Instrumentation',CH:'Chemical Engineering'};
const gateSources={
 2026:'https://gate2026.iitg.ac.in/doc/report/GATE%202026%20Statistical%20And%20Performance%20Report%20Web%20Version.pdf',
 2025:'https://gate2025.iitr.ac.in/doc/download/GATE2025StatisticalAndPerformanceReportWebVersion.pdf',
 2024:'https://gate2024.iisc.ac.in/wp-content/uploads/2026/04/GATE2024StatisticalAndPerformanceReportWebVersion.pdf',
 2023:'https://gate.iitk.ac.in/GATE2023/doc/GATE2023_Statistical_Report_WEB.pdf'
};
const gateMath=(()=>{
 const score=(m,c)=>Math.min(1000,Math.round(350+550*(m-c.cuts[0])/(c.top-c.cuts[0])));
 const marks=(s,c)=>c.cuts[0]+(s-350)*(c.top-c.cuts[0])/550;
 const normalize=(m,local,localTop,global,globalTop)=>global+(m-local)*(globalTop-global)/(localTop-local);
 const bracket=(s,c)=>{
  const offset=c.sf.length?0:1;
  if(s<400+offset||s>1000)return null;
  const i=Math.min(5,Math.floor((s-400-offset)/100));
  const [first,last]=c.official.slice(i*2,i*2+2);
  return first&&last?{first,last,start:400+i*100+offset,end:i===5?1000:499+i*100+offset}:null;
 };
 const curves=new WeakMap();
 function curve(c){
  if(curves.has(c))return curves.get(c);
  const points=[];
  const sum=a=>a.reduce((s,n)=>s+n,0);
  for(let i=0;i<10;i++){
   const m=i*10,n=sum(c.freq.slice(i+1));
   if(m<c.peak&&n>1)points.push({m,n});
  }
  points.push({m:c.peak,n:1});
  // Add finer score thresholds only if they preserve the marks ordering.
  // 2023 reports 401–500 etc., without an appeared-score histogram.
  for(let i=0;i<10;i++){
   const m=marks(i*100+(c.sf.length?-0.5:0.5),c);
   const n=c.sf.length?sum(c.sf.slice(i+1)):i>=4?c.official[(i-4)*2+1]:0;
   const j=points.findIndex(p=>p.m>=m);
   if(j>0&&n>points[j].n&&n<points[j-1].n&&m-points[j-1].m>0.15&&points[j].m-m>0.15)
    points.splice(j,0,{m,n});
  }
  curves.set(c,points);return points;
 }
 function predict(m,c){
  if(m<0||m>c.peak)return null;
  const pts=curve(c);
  const i=pts.findIndex(p=>p.m>m);
  const b=pts[i<0?pts.length-1:i],a=pts[i<0?pts.length-2:i-1];
  const t=(m-a.m)/(b.m-a.m);
  const rank=Math.round(Math.exp(Math.log(a.n)+t*Math.log(b.n/a.n)));
  return {rank,percent:100*(c.n-rank)/c.n,a,b};
 }
 function required(rank,c){
  const pts=curve(c);
  if(rank<1||rank>pts[0].n)return null;
  const i=Math.max(1,pts.findIndex(p=>p.n<=rank));
  const a=pts[i-1],b=pts[i];
  return a.m+(b.m-a.m)*Math.log(rank/a.n)/Math.log(b.n/a.n);
 }
 return {score,marks,normalize,bracket,curve,predict,required};
})();
let pendingEstimate;
function openEstimate(m,year){
 pendingEstimate={m,year};go('analysis');
}
// SVG coordinates span 0–100 marks. Equal vertical intervals represent
// equal ratios of ranks so the top of the curve remains legible.
function rankPlot(c,slider){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 340 184');svg.setAttribute('class','gp-curve');
 svg.setAttribute('role','img');svg.setAttribute('aria-label','Estimated rank versus marks on a logarithmic rank scale. Use the slider below to explore.');
 const x=m=>46+2.78*m,y=n=>12+144*Math.log(n)/Math.log(c.n);
 function draw(tag,props,txt){
  const el=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(props))el.setAttribute(k,v);
  if(txt!==undefined)el.textContent=txt;
  svg.append(el);return el;
 }
 for(let n=1;n<=c.n;n*=10){
  draw('line',{x1:46,x2:324,y1:y(n),y2:y(n),stroke:'var(--line)'});
  draw('text',{x:39,y:y(n)+4,'text-anchor':'end'},n>=1000?n/1000+'k':n);
 }
 for(let n=0;n<=100;n+=20)draw('text',{x:x(n),y:176,'text-anchor':'middle'},n);
 const d=gateMath.curve(c).map(p=>x(p.m)+','+y(p.n)).join(' ');
 draw('polyline',{points:d,stroke:'var(--gp-text)','stroke-width':2.5,fill:'none','stroke-linejoin':'round'});
 const guide=draw('line',{y1:10,y2:157,stroke:'var(--gp-text)','stroke-dasharray':'4 3'});
 const dot=draw('circle',{r:5,fill:'var(--gp-text)',stroke:'var(--gp-bg)','stroke-width':2});
 svg.onclick=e=>{
  const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;
  slider.value=(pt.matrixTransform(svg.getScreenCTM().inverse()).x-46)/2.78;
  slider.dispatchEvent(new Event('input'));
 };
 function update(m,pred){
  guide.setAttribute('x1',x(m));guide.setAttribute('x2',x(m));
  dot.setAttribute('cx',x(m));dot.setAttribute('cy',pred?y(pred.rank):-10);
 }
 return {svg,update};
}
function scorePage(){
 heading('GATE score & rank',button('Test history',()=>go('history'),'ghost'));
 const math=gateMath,fmt=n=>n.toLocaleString('en-IN'),num=n=>String(+n.toFixed(2));
 const wrap=(cls,...kids)=>{const d=node('div','',cls);d.append(...kids);return d};
 const note=t=>node('p',t,'note'),title=t=>node('h3',t);
 const field=(label,input)=>{const l=node('label',label);if(label)input.setAttribute('aria-label',label);l.append(input);return l};
 function selectEl(values){
  const s=node('select');for(const [key,v] of Object.entries(values))s.add(new Option(v,key));return s;
 }
 const categories=['General','OBC-NCL','EWS','SC','ST','PwD'],groups=[0,1,1,2,2,2];
 const modes=['Marks','GATE score','Target AIR','Answer counts'];
 const container=wrap('gate-planner'),form=node('form','','panel gp-form'),tabs=wrap('gp-tabs'),inputBox=wrap('gp-input'),results=wrap('gp-results'),more=wrap('gp-more');
 results.setAttribute('aria-label','Calculation results');results.setAttribute('role','region');
 const paper=selectEl(Object.fromEntries(Object.entries(paperNames).map(([k,v])=>[k,k+' · '+v]))),year=node('select');
 const importBox=wrap('gp-import');
 const loadMocks=button('Use a saved 100-mark mock',async()=>{
  loadMocks.disabled=true;
  try{
   const rows=await api('history');
   const bank=new Map(questions.map(q=>[q.id,q]));
   const complete=rows.filter(row=>{
    const list=row.summary||row.results.map(r=>bank.get(r.id));
    return list.every(Boolean)&&totalMarks(list)===100;
   });
   if(!complete.length){
    importBox.replaceChildren(note('No full papers in your latest 30 tests.'),button('Open mock tests',()=>go('mock'),'ghost'));return;
   }
   const list=node('select');list.add(new Option('Choose a completed test',''));
   complete.forEach((row,i)=>list.add(new Option(row.title+' · '+num(row.score)+'/100 · '+new Date(row.finished).toLocaleDateString(),i)));
   list.onchange=()=>{
    if(list.value==='')return;
    const row=complete[+list.value],source=bank.get(row.results[0].id);
    mode=0;normalize=false;manual=false;paper.value='CS';
    fromMock={year:row.mode===3?source?.year||'':'',m:row.score};
    modesData[0].m=row.score;setYears(fromMock.year);list.value='';build();
   };
   importBox.replaceChildren(field('Saved mock',list));list.focus();
  }catch(e){importBox.replaceChildren(note(e.message),loadMocks)}
  finally{loadMocks.disabled=false}
 },'ghost');
 importBox.append(loadMocks);
 const categoryBox=node('fieldset','','category-picker'),categoryGrid=wrap('category-grid');
 categoryBox.append(node('legend','Qualifying category'),categoryGrid);
 const advanced=node('details','','custom-score'),controls=wrap('gp-options'),advancedFields=wrap('gp-pair');
 advanced.append(node('summary','Session normalisation & custom formula'),controls,advancedFields);
 const submit=button('Calculate score & rank',()=>{});submit.type='submit';
 const error=node('p','','minus');error.setAttribute('role','alert');
 const cohort=()=>gatePapersData[paper.value][year.value];
 const years=()=>Object.keys(gatePapersData[paper.value]).reverse();
 const stat=(label,value)=>wrap('gp-stat',node('span',label),node('strong',String(value)));
 const section=(label,...items)=>wrap('panel gp-block',node('h2',label),...items);
 const modesData=[{}, {}, {}, {}];
 let mode=0,category=0,fields={},manual=false,normalize=false,goal=1000,fromMock=pendingEstimate;
 pendingEstimate=null;
 function numeric(key,label,min,max,example,step='any',optional=false){
  const el=node('input');
  Object.assign(el,{type:'number',min,max,step,required:!optional,inputMode:step===1?'numeric':'decimal',placeholder:example});
  el.value=modesData[mode][key]??'';
  el.oninput=()=>modesData[mode][key]=el.value;
  fields[key]=el;
  return field(label,el);
 }
 function setYears(preferred){
  year.replaceChildren(...years().map(y=>new Option(y,y)));
  year.value=years().includes(String(preferred))?preferred:years()[0];
 }
 function updateCategories(){
  [...categoryGrid.children].forEach((el,i)=>{
   el.setAttribute('aria-pressed',String(category===i));
   el.replaceChildren(node('strong',categories[i]),node('span',cohort().cuts[groups[i]]+' marks'));
  });
 }
 categories.forEach((name,i)=>{
  const b=button('',()=>{category=i;updateCategories();compute()},'category-button');
  b.setAttribute('aria-label',name);categoryGrid.append(b);
 });
 function checkOption(text,checked,change){
  const el=node('input');el.type='checkbox';el.checked=checked;
  el.onchange=()=>{change(el.checked);build()};
  const l=node('label','','gp-check');l.append(el,node('span',text));return l;
 }
 function build(){
  importBox.hidden=mode!==0;fields={};const c=cohort(),v=modesData[mode];
  inputBox.replaceChildren();controls.replaceChildren();advancedFields.replaceChildren();
  [...tabs.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===mode)));
  updateCategories();
  if(mode===0){
   inputBox.append(numeric('m',normalize?'Raw marks out of 100':'Marks out of 100',-33.34,100,'e.g. 64.5'));
   const slider=node('input');Object.assign(slider,{type:'range',min:0,max:100,step:0.1,value:v.m||0});
   slider.setAttribute('aria-label','Adjust marks');
   slider.oninput=()=>{fields.m.value=v.m=slider.value;fromMock=null;inputBox.querySelector('.gp-origin')?.remove()};
   fields.m.addEventListener('input',()=>{slider.value=fields.m.value;fromMock=null;inputBox.querySelector('.gp-origin')?.remove()});
   inputBox.append(slider,note(normalize?'Enter session data under advanced settings.':'Use normalised marks for multi-session papers. A raw mock score is only a comparison.'));
   if(fromMock)inputBox.append(node('small','Imported CS mock '+fromMock.year+' · compared with '+year.value+'.','note gp-origin'));
  }
  if(mode===1)inputBox.append(numeric('s','GATE score out of 1,000',0,1000,'e.g. 750',1),note('The original marks may vary slightly because scores are rounded.'));
  if(mode===2){
   inputBox.append(numeric('r','Target All India Rank',1,c.n,'e.g. 500',1));
   const presets=wrap('gp-presets');
   for(const n of [100,500,1000,2000])presets.append(button(fmt(n),()=>{v.r=fields.r.value=String(n);compute()},'ghost'));
   inputBox.append(presets,numeric('current','Current marks (optional)',-33.34,100,'For your improvement plan','any',true));
  }
  if(mode===3){
   const grid=wrap('gp-counts',node('b','Responses'),node('b','1 mark'),node('b','2 marks'));
   for(const [key,label] of [['right','Correct'],['wrong','Wrong MCQ'],['other','Wrong MSQ / NAT'],['bonus','Marks to all']]){
    grid.append(node('span',label));
    for(const i of [1,2]){
     const id=key+i;
     const box=numeric(id,'',0,i===1?30:35,'0',1,true);
     fields[id].setAttribute('aria-label',label+' '+i+' mark');grid.append(box);
    }
   }
   inputBox.append(grid,note('For a 65-question paper with 30 one-mark and 35 two-mark questions. Count each question once. Leave skipped answers blank.'));
  }
  advanced.hidden=mode===2;
  const useCustom=manual&&mode!==2;
  categoryBox.hidden=useCustom;
  const useNorm=normalize&&(mode===0||mode===3);
  advanced.querySelector('summary').textContent=mode===1?'Custom score formula':'Session normalisation & custom formula';
  if(mode===0||mode===3)controls.append(checkOption('Normalise raw marks using session statistics',useNorm,state=>normalize=state));
  if(mode!==2)controls.append(checkOption('Use my own scoring parameters',manual,state=>manual=state));
  if(useNorm){
   controls.append(note('All four values are required. Use actual session statistics. For each group enter mean + standard deviation and the average of the top 0.1%.'));
   for(const [k,label] of [['l','Session mean + SD'],['lt','Session top mean'],['g','All sessions mean + SD'],['gt','All sessions top mean']])
    advancedFields.append(numeric(k,label,-33.34,100,'Required'));
  }
  if(useCustom){
   v.q??=c.cuts[0];v.t??=c.top;
   advancedFields.append(numeric('q','General cutoff (Mq)',0,100,'Required'),numeric('t','Top group mean (Mt)',0,100,'Required'));
   controls.append(note('Custom parameters calculate a score only. Historical AIR and category checks are disabled.'));
  }
  if(useNorm||useCustom)advanced.open=true;
  submit.textContent=useCustom?'Calculate custom result':['Calculate score & rank','Estimate marks & rank','Find target marks','Calculate marks & rank'][mode];
  compute();
 }
 function renderEmpty(){
  const c=cohort();
  results.replaceChildren(section(paper.value+' · '+year.value,
    note('Enter '+['marks','a score','a target rank','your answer counts'][mode]+' to see your personalised estimate.'),
    wrap('gp-stats',stat('Appeared',fmt(c.n)),stat('Qualified',fmt(c.qualified)),stat('Highest marks',c.peak)),
    title('Reference values'),note('General cutoff '+c.cuts[0]+' · Top group mean '+num(c.top)+' marks.'),
    note('Your category changes the qualifying cutoff. Everyone uses the same score formula and All India Rank distribution.')));
 }
 function compute(explicit=false){
  more.replaceChildren();error.textContent='';renderEmpty();
  const fail=t=>{error.textContent=t};
  if(!form.checkValidity()){
   const invalid=Object.values(fields).find(el=>!el.validity.valid&&!el.validity.valueMissing);
   if(invalid)fail('Check the highlighted value. Enter '+(invalid.step==='1'?'a whole number ':'')+'between '+invalid.min+' and '+fmt(+invalid.max)+'.');
   else if(explicit)fail('Complete all required fields.');
   return;
  }
  const v=Object.fromEntries(Object.entries(fields).map(([k,el])=>[k,el.value===''?null:el.valueAsNumber]));
  const y=year.value,c=cohort(),cut=c.cuts[groups[category]],custom=v.q!=null;
  let m=v.m,raw,examStats;
  if(mode===3){
   const used=i=>['right','wrong','other','bonus'].reduce((n,k)=>n+(v[k+i]||0),0);
   if(used(1)>30||used(2)>35)return fail('Maximum 30 one-mark and 35 two-mark questions. Check for double counting.');
   if(!used(1)&&!used(2)){if(explicit)fail('Enter at least one response.');return}
   const positive=v.right1+2*v.right2,penalty=(v.wrong1+2*v.wrong2)/3,bonus=v.bonus1+2*v.bonus2;
   const correct=v.right1+v.right2,attempts=correct+v.wrong1+v.wrong2+v.other1+v.other2;
   m=positive+bonus-penalty;
   examStats=wrap('gp-answer',title('Marking breakdown'),
    note(positive+' correct marks + '+bonus+' bonus − '+num(penalty)+' MCQ penalty = '+num(m)+' raw marks'),
    note(attempts+' attempted · '+(65-used(1)-used(2))+' skipped · '+(attempts?num(100*correct/attempts)+'% accuracy':'No scored attempts')),
    note('Only wrong MCQs lose one third of their marks. Accuracy excludes marks-to-all questions.'));
  }
  if(v.l!=null){
   if(v.lt-v.l<0.000001||v.gt-v.g<0.000001)return fail('Each top mean must exceed the corresponding mean + SD.');
   raw=m;m=math.normalize(m,v.l,v.lt,v.g,v.gt);
   if(m>100||m< -33.34)return fail('Normalised marks outside the test scale. Verify the session statistics.');
  }
  const scale=custom?{cuts:[v.q],top:v.t}:c;
  if(scale.top-scale.cuts[0]<0.000001)return fail('Top group mean must exceed the General cutoff.');
  if(mode===1)m=math.marks(v.s,scale);
  if(mode===2){
   m=math.required(v.r,c);
   if(m==null)return fail('This target falls in the negative-marks group. Enter AIR 1–'+fmt(math.curve(c)[0].n)+' for a marks estimate.');
  }
  const s=mode===1?v.s:math.score(m,scale),pred=custom?null:math.predict(m,c),band=custom?null:math.bracket(s,c);
  const result=wrap('panel gp-block gp-main');
  const air=mode===2,inverse=mode===1,capped=inverse&&s===1000;
  const status=node('p',custom?'Custom formula':paper.value+' · GATE '+y+'  /  '+categories[category],'gp-kicker');
  const rankLabel=pred?'≈ '+fmt(pred.rank):'—';
  const marksValue=(capped?'≥ ':'')+num(m);
  const focus=air?stat('Target marks out of 100','≈ '+num(m)):inverse?stat('Equivalent marks out of 100',marksValue):stat('Estimated GATE score',s+' / 1000');
  focus.classList.add('gp-focus');
  result.append(status,focus);
  const stats=wrap('gp-stats',air||inverse?stat(inverse?'Entered score':'Est. score',s):stat(raw!=null?'Normalised':'Marks',num(m)));
  if(!custom){
   stats.append(stat(air?'Target AIR':capped?'AIR at cap onset':'Estimated AIR',air?fmt(v.r):rankLabel),
    stat('Est. percentile',pred?(pred.percent>=99.995?'>99.99':pred.percent.toFixed(2)):'—'));
  }
  result.append(stats);
  if(raw!=null)result.append(note(num(raw)+' raw → '+num(m)+' normalised using the supplied statistics.'));
  if(inverse&&m>100)result.append(note('This score needs more than 100 marks under these parameters.'));
  if(capped)result.append(note('Scores cap at 1,000. The marks shown are the approximate threshold. Higher marks may share that score.'));
  if(s<0)result.append(note('The formula gives a negative score below the qualifying range.'));
  if(!custom){
   const uncertainty=inverse&&Math.abs(m-cut)<=(c.top-c.cuts[0])/1100+1e-8;
   const diff=m-cut;
   const message=uncertainty?'Near cutoff · confirm with normalised marks':diff>=0?'Meets cutoff':'Below cutoff';
   const statusBox=wrap('cutoff-result',node('strong',categories[category]+' cutoff · '+cut+' marks'),
    node('span',(air?'At target · ':'')+message+(uncertainty||Math.abs(diff)<0.005?'':' · '+num(Math.abs(diff))+(diff>0?' above':' short')),uncertainty?'note':diff>=0?'plus':'minus'));
   result.append(statusBox);
   if(!pred)result.append(note(m<0?'No AIR estimate for negative marks.':'Above the highest reported mark ('+c.peak+'). AIR is outside the model.'));
   if(pred){
    const {a,b}=pred;
    result.append(note('Model range · AIR '+fmt(b.n)+'–'+fmt(a.n)+' between '+num(a.m)+' and '+num(b.m)+' marks.'));
   }
   if(band&&pred)result.append(note('Published AIR for qualified candidates scoring '+band.start+'–'+band.end+' · '+fmt(band.first)+'–'+fmt(band.last)+'.'));
   result.append(note('Historical estimate, not an official result. Category changes the cutoff only. Ties and session difficulty affect rank.'));
  }
  if(examStats)result.append(examStats);
  results.replaceChildren(result);
  if(!custom){
   const base=air?v.current:m;
   const plan=section('Plan your target');
   const goalSelect=selectEl(Object.fromEntries([50,100,500,1000,2000,5000,10000].filter(n=>n<=math.curve(c)[0].n).map(n=>[n,'AIR '+fmt(n)])));
   goalSelect.value=String(goal);if(!goalSelect.value)goalSelect.selectedIndex=0;
   const summary=wrap('gp-goal');
   function planGoal(){
    const r=air?v.r:+goalSelect.value;
    const need=math.required(r,c);
    const aim=Math.max(need,cut);
    const history=years().map(t=>math.required(r,gatePapersData[paper.value][t])).filter(n=>n!=null);
    const high=Math.max(...history);
    summary.replaceChildren(node('strong','AIR '+fmt(r)+' · about '+num(need)+' marks in '+y));
    if(aim>need)summary.append(note('Your category cutoff is higher. Use '+cut+' as the minimum qualifying target.'));
    if(base!=null&&base<=100){
     const gap=aim-base;
     const bar=node('progress');bar.max=100;bar.value=Math.min(100,Math.max(0,base));bar.setAttribute('aria-label','Current marks');
     summary.append(bar,note(gap<=0?'You are '+num(-gap)+' marks above the model target.':'Gap of '+num(gap)+' marks · equivalent to '+Math.ceil(gap/2)+' more correct two-mark questions from skipped answers.'));
    }
    if(history.length>1)summary.append(note('Across '+history.length+' editions, AIR '+fmt(r)+' corresponds to about '+num(Math.min(...history))+'–'+num(high)+' marks. Aiming for '+Math.ceil(Math.max(high,cut))+' covers this historical range without guaranteeing a future rank.'));
   }
   if(!air)plan.append(field('Desired rank',goalSelect));
   goalSelect.onchange=()=>{goal=+goalSelect.value;planGoal()};
   plan.append(summary);planGoal();results.append(plan);
   const compare=section('Compare exam years',note(air?'Estimated marks for the same target AIR.':inverse?'Equivalent marks and estimated rank for the same score.':'Estimated performance for the same marks.'));
   const table=node('table','','gp-table');
   const head=table.createTHead().insertRow();
   for(const h of ['Year','Marks','Score','AIR ≈'])head.append(node('th',h));
   const tbody=table.createTBody();
   for(const t of years()){
    const ref=gatePapersData[paper.value][t];
    const n=air?math.required(v.r,ref):inverse?math.marks(s,ref):m;
    const prediction=n==null?null:math.predict(n,ref);
    const row=tbody.insertRow();if(t===y)row.className='gp-selected';
    for(const value of [t,n==null?'—':num(n),n==null?'—':inverse?s:math.score(n,ref),prediction?fmt(prediction.rank):'—'])row.insertCell().textContent=value;
   }
   compare.append(table,note('A dash means the input is outside the supported range.'));
   more.append(compare);
   const what=section('What if your marks change?');
   const slider=node('input');Object.assign(slider,{type:'range',min:0,max:100,step:0.01,value:Math.max(0,m)});
   slider.setAttribute('aria-label','Explore a different mark');
   const live=wrap('gp-stats');live.setAttribute('aria-live','polite');
   const steps=wrap('gp-presets');
   const plot=rankPlot(c,slider);
   const preview=()=>{
    const at=slider.valueAsNumber,sim=math.predict(at,c);
    plot.update(at,sim);
    live.replaceChildren(stat('Marks',num(at)),stat('Score',math.score(at,c)),stat('AIR ≈',sim?fmt(sim.rank):'—'));
   };
   slider.oninput=preview;
   for(const delta of [-5,0,2,5,10])steps.append(button(delta===0?'Reset':(delta>0?'+':'')+delta,()=>{slider.value=m+delta;preview()},'ghost'));
   what.append(live,plot.svg,slider,steps,note('Tap the curve or slide to explore. Marks run left to right. AIR uses a log scale, with rank 1 at the top.'));preview();more.append(what);
  }
  const detail=node('details','','panel gp-block gp-method');
  detail.append(node('summary','Detailed score analysis'),
   note('Score = 350 + 550 × (marks − '+scale.cuts[0]+') ÷ ('+scale.top+' − '+scale.cuts[0]+'). Rounded to the nearest integer and capped at 1,000. The General cutoff anchors 350. The mean of the top 0.1% or top ten, whichever group is larger, anchors 900.'));
  if(raw!=null)detail.append(note('Normalised marks = '+v.g+' + ('+raw.toFixed(2)+' − '+v.l+') × ('+v.gt+' − '+v.g+') ÷ ('+v.lt+' − '+v.l+').'));
  for(const target of [500,600,700,800,900,1000]){
   const n=math.marks(target,scale),bar=node('progress');bar.max=100;bar.value=n;
   bar.setAttribute('aria-label','Marks for score '+target);
   detail.append(wrap('target-line',node('b',target),bar,node('span',n>100?'Above 100':num(n)+' marks')));
  }
  if(!custom)detail.append(title('Where the estimate comes from'),note(fmt(c.n)+' appeared · '+fmt(c.qualified)+' qualified · highest mark '+c.peak+'.'),
   note('AIR is modelled between cumulative candidate counts at 10-mark boundaries. Compatible score thresholds refine the intervals. The model interpolates log rank between adjacent points, ending at AIR 1 at the reported maximum. The model range shows neighbouring points, not a confidence interval.'),
   note('The 2023 report uses qualified score ranks as extra boundaries. Other years use appeared score counts. Published bands can differ because of ties, rounding and qualification. Percentile ≈ 100 × (candidates − estimated AIR) ÷ candidates.'));
  more.append(detail);
 }
 for(const [i,name] of modes.entries())tabs.append(button(name,()=>{mode=i;build()},'ghost'));
 const source=node('details','','gp-sources');source.append(node('summary','Official reports & scoring rules'));
 const links=[['Score and normalisation formulas','https://gate2026.iitg.ac.in/doc/IB/GATE2026-IB-v22082025-1300.pdf#page=31'],['Marking rules','https://gate2026.iitg.ac.in/question-paper-pattern.html'],...Object.entries(gateSources).reverse().map(([y,url])=>[y+' statistical report',url])];
 for(const [label,url] of links){const link=node('a',label,'source-link');link.href=url;link.target='_blank';link.rel='noopener';source.append(link)}
 form.append(wrap('gp-paper',field('GATE paper',paper),field('Year',year)),tabs,inputBox,importBox,categoryBox,advanced,error,submit);
 container.append(form,results,more,source);app.append(container);
 function resetInputs(){
  normalize=false;manual=false;
  for(const entry of modesData)for(const key of ['l','lt','g','gt','q','t'])delete entry[key];
  build();
 }
 paper.onchange=()=>{fromMock=null;setYears(year.value);resetInputs()};
 year.onchange=resetInputs;
 form.oninput=e=>{if(e.target.type==='checkbox'||e.target.tagName==='SELECT')return;compute()};
 form.onsubmit=e=>{e.preventDefault();compute(true);if(!error.textContent)results.scrollIntoView({block:'start'})};
 form.addEventListener('invalid',e=>{if(advanced.contains(e.target))advanced.open=true},true);
 setYears(fromMock?.year);if(fromMock)modesData[0].m=fromMock.m;
 build();
}
function breakdown(set,results){
 const details=node('details','','analysis-detail');
 details.append(node('summary','Detailed test analysis'));
 const stats=items=>{
  const answered=items.filter(i=>results[i].answered&&!set[i].bonus);
  const right=answered.filter(i=>results[i].points>0).length;
  const possible=items.reduce((n,i)=>n+set[i].marks,0);
  const points=items.reduce((n,i)=>n+results[i].points,0);
  const skipped=items.filter(i=>!results[i].answered&&!set[i].bonus).length;
  return {possible,points,skipped,right,wrong:answered.length-right,accuracy:answered.length?Math.round(100*right/answered.length)+'%':'—'};
 };
 const indices=set.map((_,i)=>i);
 const allStats=stats(indices);
 details.append(node('p','Accuracy '+allStats.accuracy+' · '+allStats.right+' correct · '+allStats.wrong+' wrong · '+allStats.skipped+' skipped'),
  node('p',displayScore(-results.reduce((n,r)=>n+Math.min(0,r.points),0))+' marks deducted. Bonus questions contribute points only.','note'));
 for(const field of ['topic','type']){
  details.append(node('h3',field==='topic'?'By subject':'By question type'));
  const groups=unique(set.map(q=>q[field])).map(key=>({key,...stats(indices.filter(i=>set[i][field]===key))})).sort((a,b)=>(b.possible-b.points)-(a.possible-a.points));
  for(const g of groups){
   const row=node('div','','score-row');
   row.append(node('strong',g.key),node('b',displayScore(g.points)+' / '+g.possible),node('small',g.accuracy+' accuracy · '+g.wrong+' wrong · '+g.skipped+' skipped','note'));
   details.append(row);
  }
  if(field==='topic'&&groups[0]?.points<groups[0]?.possible)details.append(node('p','Most marks lost in '+groups[0].key+'.'),button('Practise this subject',()=>go('topic/'+encodeURIComponent(groups[0].key)),'ghost'));
 }
 return details;
}
async function historyPage(){
 heading('Test history',button('Score calculator',()=>go('analysis'),'ghost'));
 const list=node('div');app.append(list);
 list.append(node('p','Loading your latest tests…','note'));
 try{
  const rows=await api('history');
  list.replaceChildren(node('p',rows.length?'Your latest 30 completed tests across all devices.':'Complete a mock test to see your results here.','note'));
  for(const row of rows){
   const set=row.summary||row.results.map(r=>questions.find(q=>q.id===r.id));
   const card=node('section','','panel history-item');
   card.append(node('small',new Date(row.finished).toLocaleString()+' · '+(exams[row.mode]||'Archived'),'note'),node('h2',row.title));
   if(set.every(Boolean)){
    const total=totalMarks(set);
    card.append(node('strong',row.score+' / '+total,'score'),breakdown(set,row.results));
    if(total===100)card.append(button('Estimate score & rank',()=>openEstimate(row.score,questions.find(q=>q.id===row.results[0].id)?.year)));
   }else card.append(node('p',row.score+' marks · Some archived questions are unavailable.'));
   list.append(card);
  }
 }catch(e){list.replaceChildren(node('p',e.message,'minus'))}
}
