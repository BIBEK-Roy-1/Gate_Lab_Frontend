const exams=['Rapid test','Chapter-wise','Subject-wise','Year-wise'];
const setup={mode:0,subject:'General Aptitude',chapter:'',year:'2026',paper:'1',size:'10'};
function sessionKey(){return 'gate-cbt-v2-'+(boot.user?'member-'+boot.user.name:'guest')}
const paletteLabels=['Not visited','Not answered','Answered','Marked for review','Answered & marked for review'];
const sectionOf=q=>q.topic==='General Aptitude'?'General Aptitude':'Computer Science';
const totalMarks=set=>set.reduce((sum,q)=>sum+q.marks,0);
const unique=arr=>[...new Set(arr)];
const displayScore=n=>String(Number(n.toFixed(2)));
const pad=n=>String(n).padStart(2,'0');
function restoreExam(){
  try{
    const data=JSON.parse(sessionStorage.getItem(sessionKey()));
    if(!data)return null;
    const byId=new Map(questions.map(q=>[q.id,q]));
    data.set=data.ids.map(id=>byId.get(id));
    if(data.set.some(q=>!q?.graded)||!data.set[data.index])return null;
    Object.assign(setup,data.settings);
    return data;
  }catch{return null}
}
function persist(){
  try{
    if(!mock)sessionStorage.removeItem(sessionKey());
    else sessionStorage.setItem(sessionKey(),JSON.stringify({...mock,set:undefined,ids:mock.set.map(q=>q.id)}));
  }catch{}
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
  if(!mode&&boot.connected)box.append(node('p',boot.user?.admin?'Admin attempts are unranked.':boot.user?'Your best on-time rapid score appears on the leaderboard.':'Sign in before starting to enter the leaderboard.','note'));
  if(yearMode&&marks!==100)box.append(node('p','Partial paper · Only questions with answer keys are included.','partial'));
  const instructions=node('details','','guide');
  instructions.append(node('summary','How the CBT works'),rules());
  box.append(instructions,node('p','Negative marking applies to MCQs. The countdown starts when you begin.','note'),start);
  const note=node('p','Only questions with answer keys are available for scored tests. Short tests use 1.8 minutes per mark.','note');
  const links=node('div','','setup-links');
  const official=node('a','Official GATE mock tests','source-link');
  official.href='https://gate2026.iitg.ac.in/mock-test-links.html';official.target='_blank';official.rel='noopener';
  links.append(button('Browse all papers',()=>go('year'),'ghost'),official);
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
    const report=await api('finish',{id:mock.id,ids:mock.set.map(q=>q.id),answers:mock.answers});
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
  title.prepend(glyph('logo',26));
  tools.append(button('Calculator',calculator,''),button('Question Paper',questionPaper,''),button('Instructions',()=>modal('Instructions',rules()),''),button('Exit',()=>{
    modal('Leave test?',node('p','The timer will keep running. Return to Mock Test in this tab to continue. Unsaved edits will be lost.'),()=>go('home'),'Leave test');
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
  user.append(glyph('logo',29),node('strong','Practice candidate'));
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
  if(mock.settings.mode===0&&mock.id)result.append(node('p',mock.report.ranked?'Rapid score recorded on the leaderboard.':'This attempt is unranked.','note'));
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
