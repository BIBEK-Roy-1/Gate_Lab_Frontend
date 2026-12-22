const gatePapers=boot.papers;
const questions=boot.questions.sort((a,b)=>b.year-a.year||a.set-b.set||a.number-b.number);
const app=document.querySelector("#app");
const nav=document.querySelector("#nav");
const mobileLabels={home:"Home",topic:"Practice",year:"Papers",mock:"Tests",board:"Ranking"};
const labels={home:"Home",topic:"Topic Practice",year:"Previous Year Papers",mock:"Mock Test"};
const topics=[...new Set(questions.map(q=>q.topic))].sort((a,b)=>a==='General Aptitude'?-1:b==='General Aptitude'?1:a.localeCompare(b));
const subjectRoutes=new Map(topics.map(subject=>["topic/"+encodeURIComponent(subject),subject]));
const colors=[['#6537ce','#f0eaff'],['#007867','#dcf8f0'],['#b34a0b','#fff0dc'],['#2559bf','#e6efff'],['#b43278','#ffeaf5']];
function tint(el,i){
  const [tone,tint]=colors[i%colors.length];
  el.style.setProperty('--tone',tone);
  el.style.setProperty('--tint',tint);
}
function glyph(name,size=19){
  const paths={
    home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
    topic:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    year:'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6m-6 4h6',
    mock:'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 13l3-4M10 2h4m-2 0v3m6 2 2-2',
    star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    play:'M6 4v16l13-8z',
    check:'M4 12l5 5L20 6',
    code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 3l-4 18',
    math:'M4 6h6M7 3v6M15 6h6M4 15l6 6m0-6-6 6m11-5h6m-6 4h6',
    chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
    net:'M9 3h6v6H9zM2 16h6v5H2zm14 0h6v5h-6zM12 9v4M5 16v-3h14v3',
    db:'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 1 0 16 0V6M4 12a8 3 0 1 0 16 0'
  };
  const span=node('span');
  span.setAttribute('aria-hidden','true');
  span.innerHTML='<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[name]+'"/></svg>';
  return span;
}
const solved=new Set(boot.solved||[]);
function storeAnswer(id,answer){
  subjectAnswers.delete(id);
  if(answer!==undefined)subjectAnswers.set(id,answer);
}
function meter(bank,label='',small=false){
  const box=node('div','','meter'),row=node('div','','row'),track=node('div','','track'),fill=node('i');
  const title=node('span'),value=node('span');
  track.setAttribute('role','progressbar');
  track.setAttribute('aria-label',label||'Questions attempted');
  track.setAttribute('aria-valuemin',0);
  track.setAttribute('aria-valuemax',bank.length||1);
  row.setAttribute('aria-live','polite');
  row.append(title,value);track.append(fill);box.append(row,track);
  box.update=()=>{
    const done=bank.filter(q=>subjectAnswers.has(q.id)).length;
    const pct=100*done/(bank.length||1);
    title.textContent=label;
    const fraction=done.toLocaleString('en-US')+' / '+bank.length.toLocaleString('en-US');
    value.textContent=fraction+(small?'':' attempted');
    track.setAttribute('aria-valuenow',done);
    track.setAttribute('aria-valuetext',fraction+' attempted');
    fill.style.width=pct+'%';
    fill.style.minWidth=done?'5px':'0';
  };
  box.update();
  return box;
}
const layoutDefaults={theme:'Light',view:'Cards',space:'Comfortable',accent:'Violet',size:'Standard',order:['progress','tools','topic','mock','year'],hidden:[]};
let layout={...structuredClone(layoutDefaults),...boot.layout,theme:boot.layout?.theme==='Dark'?'Dark':'Light'};
const widgetLabels={progress:'Progress banner',tools:'Score calculator & history',topic:'Topic practice',mock:'Mock test',year:'Previous papers'};
function applyLayout(){
 showTheme(layout.theme);
 // Cache only the appearance for the next loading screen, never account data.
 try{localStorage.setItem('lab-color-mode',layout.theme)}catch{}
 const el=document.body;
 el.dataset.view=layout.view;el.dataset.space=layout.space;el.dataset.size=layout.size;
 el.style.setProperty('--accent',({Violet:'#5935ce',Ocean:'#1556ac',Forest:'#08755b',Berry:'#a02660'})[layout.accent]);
}
function editLayout(){
 const draft=structuredClone(layout);
 const content=node('div','','layout-editor');
 function draw(){
  content.replaceChildren();
  const fields=node('div','','score-fields');
  for(const [key,label,options] of [['view','Home layout',['Cards','List']],['space','Spacing',['Comfortable','Compact']],['accent','Accent',['Violet','Ocean','Forest','Berry']],['size','Reading size',['Standard','Large']]]){
   const wrap=node('label',label),el=node('select');
   options.forEach(v=>el.append(node('option',v)));el.value=draft[key];el.onchange=()=>{draft[key]=el.value;};
   wrap.append(el);fields.append(wrap);
  }
  content.append(fields,node('strong','Home sections'),node('p','Choose what to show and move sections up or down. Navigation stays available.','note'));
  draft.order.forEach((key,i)=>{
   const row=node('div','','widget-choice'),wrap=node('label',widgetLabels[key]),box=node('input');
   box.type='checkbox';box.checked=!draft.hidden.includes(key);wrap.prepend(box);
   box.onchange=()=>{draft.hidden=draft.hidden.filter(v=>v!==key);if(!box.checked)draft.hidden.push(key)};
   row.append(wrap);
   for(const dir of [-1,1]){
    const j=i+dir;
    const move=button(dir<0?'↑':'↓',()=>{
     [draft.order[i],draft.order[j]]=[draft.order[j],draft.order[i]];draw();
     content.querySelectorAll('.widget-choice')[j].querySelector('input').focus();
    },'ghost',j<0||j>=draft.order.length);
    move.setAttribute('aria-label','Move '+widgetLabels[key]+(dir<0?' up':' down'));row.append(move);
   }
   content.append(row);
  });
  const error=node('p','','minus');error.setAttribute('role','alert');
  const save=button('Save layout',async()=>{
   if(draft.hidden.length===draft.order.length){error.textContent='Keep at least one section visible.';return}
   save.disabled=true;
   try{const result=await api('layout',draft);layout=result.layout;applyLayout();render()}
   catch(e){error.textContent=e.message;save.disabled=false}
  });
  content.append(error,save,button('Restore defaults',()=>{Object.assign(draft,structuredClone(layoutDefaults),{theme:layout.theme});draw()},'ghost'));
 }
 draw();modal('Customise layout',content);

}
applyLayout();

function greetingAt(hour){
 return hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';
}
function refreshGreeting(){
 const text=document.querySelector('.home-greeting');
 if(text)text.textContent=greetingAt(new Date().getHours())+', ';
}
setInterval(refreshGreeting,60000);
document.addEventListener('visibilitychange',refreshGreeting);
function renderHome(){
  const hero=node('section','','hero'),art=node('img'),copy=node('div');
  art.src='summit.svg';art.alt='';
  const years=questions.map(q=>q.year);
  const tag=node('div','GATE CS & IT'+(years.length?' · '+Math.min(...years)+'–'+Math.max(...years):''),'tag');
  const lastId=[...subjectAnswers.keys()].at(-1);
  const last=questions.find(q=>q.id===lastId);
  const remaining=last?questions.filter(q=>q.topic===last.topic&&!subjectAnswers.has(q.id)):[];
  const next=remaining.find(q=>q.year===last.year&&q.set===last.set&&q.number>last.number)
    ||remaining.find(q=>q.year===last.year)||remaining[0];
  const start=button(next?'Resume practice':'Start practice',()=>{
    if(!next)return go('topic');
    go('topic/'+encodeURIComponent(next.topic));
    const index=questions.filter(q=>q.topic===next.topic).indexOf(next);
    subjectPage=Math.floor(index/20)+1;
    render();
    app.querySelectorAll('.panel')[index%20]?.scrollIntoView({block:'start'});
  });
  start.prepend(glyph('play',16));
  const greeting=node('h1');
  greeting.append(node('span',greetingAt(new Date().getHours())+', ','home-greeting'),node('span',boot.user.name+'!','home-username'));
  copy.append(tag,greeting,meter(questions,'Your progress'),start);
  hero.append(art,copy);
  const grid=node('div','','grid home-grid'),widgets={};
  const modes=[
    ['topic','topic',topics.length+' subjects','Pick a subject and narrow it down by category, year or question type.','Explore subjects'],
    ['year','year',gatePapers.length+' papers','Open or download original GATE papers from the last 20 years.','Browse papers'],
    ['mock','mock','4 modes','Take a rapid test or practise by chapter, subject or year in a timed CBT.','Take a mock test']
  ];
  modes.forEach(([mode,icon,count,description,action],i)=>{
    const card=node('section','','card'),symbol=glyph(icon,31);
    tint(card,i);symbol.className='icon';
    card.append(symbol,node('span',count,'count'),node('h2',labels[mode]),node('p',description),button(action,()=>go(mode),'mode-btn'));
    widgets[mode]=card;
  });
  const strip=node('section','','panel study-strip');
  strip.append(node('strong',solved.size+' questions solved'),button('Test history',()=>go('history'),'ghost'));
  const tools=node('div','','home-actions');
  tools.append(button('Manual score & rank',()=>go('analysis'),'ghost'),button('Customise layout',editLayout,'ghost'));
  widgets.progress=hero;widgets.tools=strip;
  for(const key of layout.order)if(!layout.hidden.includes(key))grid.append(widgets[key]);
  app.append(tools,grid);
}

const subjectAnswers=new Map(boot.attempts.map(([id,a])=>[id,a]));
const solutions=new Map(boot.attempts.map(([id,,r])=>[id,r]));
const examYears=[...new Set(gatePapers.map(paper=>paper.year))];
const marksTotal=10;
const all="All";
let practiceStatus="All";
let aptitudeCategory=all, aptitudeType=all, practiceYear=all, practiceSet=all, subjectPage=1;
let page="home", topic, year=examYears.includes(2025)?2025:examYears[0], mock=restoreExam();

function node(tag,label="",className=""){
  const element=document.createElement(tag);
  element.textContent=label;
  if(className) element.className=className;
  return element;
}
function button(label,action,className="primary",disabled=false){
  const element=node("button",label,className);
  element.type="button";
  element.disabled=disabled;
  element.addEventListener("click",action);
  return element;
}
function showRoute(){
  const route=location.hash.slice(1);
  const nextTopic=subjectRoutes.get(route);
  if(topic!==nextTopic){
    practiceStatus=all;
    aptitudeCategory=all;
    aptitudeType=all;
    practiceSet=all;
    practiceYear=all;
    subjectPage=1;
  }
  topic=nextTopic;
  page=topic?"topic":route==="analysis"||route==="history"||route==="board"||route==="admin"&&boot.user?.admin||Object.hasOwn(labels,route)?route:"home";
  render();
}
function go(target){
  const hash=target==="home"?"":"#"+target;
  if(location.hash!==hash) history.pushState(null,"",hash||location.pathname+location.search);
  showRoute();
  window.scrollTo(0,0);
  const title=app.querySelector("h1");
  title.tabIndex=-1;
  title.focus({preventScroll:true});
}
window.addEventListener("popstate",showRoute);
function heading(title,control){
  const section=node("div","","section-head");
  section.append(node("h1",title));
  if(control) section.append(control);
  app.append(section);
}
function select(items,value,description,onChange){
  const control=node("select");
  control.setAttribute("aria-label",description);
  for(const item of items){
    const option=node("option",String(item));
    option.value=String(item);
    control.append(option);
  }
  control.value=String(value);
  control.onchange=()=>{onChange(control.value);subjectPage=1;render();app.querySelector('select[aria-label="'+description+'"]')?.focus();};
  return control;
}
function renderQuestionFilters(list){
  const filters=node("div","","filters");
  const years=[...new Set(list.map(q=>q.year))];
  const yearLabel=node("label","Practice year");
  yearLabel.append(select([all,...years],practiceYear,"Practice year",value=>{
    practiceYear=value;
    practiceSet=all;
    aptitudeCategory=all;
    aptitudeType=all;
  }));
  const yearList=practiceYear===all?list:list.filter(q=>String(q.year)===practiceYear);
  const sets=[...new Set(yearList.map(q=>q.set))].sort((a,b)=>a-b);
  const setLabel=node("label","Set");
  setLabel.append(select([all,...sets],practiceSet,"Practice set",value=>{
    practiceSet=value;
    aptitudeCategory=all;
    aptitudeType=all;
  }));
  filters.append(yearLabel,setLabel);
  const setList=practiceSet===all?yearList:yearList.filter(q=>String(q.set)===practiceSet);
  const categories=[...new Set(setList.map(q=>q.category))].sort();
  const categoryList=aptitudeCategory===all?setList:setList.filter(q=>q.category===aptitudeCategory);
  const types=[...new Set(categoryList.map(q=>q.filterType))].sort();
  const categoryLabel=node("label","Category");
  categoryLabel.append(select([all,...categories],aptitudeCategory,"Category",value=>{
    aptitudeCategory=value;
    aptitudeType=all;
  }));
  const typeLabel=node("label","Question type");
  typeLabel.append(select([all,...types],aptitudeType,"Question type",value=>aptitudeType=value));
  const state=node('label','Progress');
  state.append(select([all,'Unattempted','Attempted','Incorrect'],practiceStatus,'Progress',v=>practiceStatus=v));
  filters.append(categoryLabel,typeLabel,state);
  app.append(filters);
  const matches=aptitudeType===all?categoryList:categoryList.filter(q=>q.filterType===aptitudeType);
  const progress=meter(matches,'Practice progress');
  progress.classList.add('tray');
  app.append(progress);
  return matches.filter(q=>{
    const done=subjectAnswers.has(q.id);
    if(practiceStatus==='Incorrect')return q.graded&&done&&solutions.has(q.id)&&!isCorrect(q,subjectAnswers.get(q.id));
    return practiceStatus===all||done===(practiceStatus==='Attempted');
  });
}
function questionMeta(q){
  return [q.year,"CS Set "+q.set,q.category,q.type!=="Practice"?q.filterType:null,q.marks?q.marks+" "+(q.marks===1?"mark":"marks"):null].filter(Boolean).join(" · ");
}
function isCorrect(q,answer){return !!(q.review||solutions.get(q.id))?.correct}
function questionImages(q,container){
  if(!q.images.length){container.append(node("p",q.text,"custom-question"));return}
  for(const path of q.images){
    const image=node("img","","paper-image");
    image.src=path;
    image.loading="lazy";
    image.alt="Original exam content for question "+q.number;
    container.append(image);
  }
  if(q.text.trim().length<55)return;
  const transcript=node("details","","transcript");
  transcript.append(node("summary","Question text"),node("div",q.text));
  container.append(transcript);
}
function solutionContent(q){
  const details=q.review||solutions.get(q.id)||{};
  const worked=details.explanation?details:null;
  const exact=details.discussion,video=details.video,paper=null;
  if(!worked&&!exact&&!paper&&!video) return null;

  const content=node("div","","solution-content");
  if(worked){
    content.append(node("h3","Worked explanation"),node("p",worked.explanation),
      ...(worked.shortcut?[node("h3","Shortcut"),node("p",worked.shortcut)]:[]));
  }
  const links=node("div","","solution-links");
  const resources=[
    [video&&"https://www.youtube.com/watch?v="+video,"Watch video solution"],
    [exact??paper,exact?"Read question discussion":"Browse this paper’s discussions"]
  ];
  for(const [url,label] of resources){
    if(!url) continue;
    const link=node("a",label,"source-link");
    link.href=url;
    link.target="_blank";
    link.rel="noopener";
    links.append(link);
  }
  if(links.childElementCount) content.append(links);
  return content;
}
function renderQuestion(q,selected,reveal,onAnswer,progressText,progressValue,progressMax){
  const panel=node("section","","panel");
  panel.append(node("div",questionMeta(q),"meta"));
  if(progressMax){
    const progress=node("progress");
    progress.max=progressMax;
    progress.value=progressValue;
    progress.setAttribute("aria-label","Question progress");
    panel.append(node("div",progressText,"note"),progress);
  }
  const title=node("h2","Question "+q.number,"question");
  title.tabIndex=-1;
  panel.append(title);
  questionImages(q,panel);
  if(q.paper){
    const source=node("a","View original PDF page","source-link");
    source.href="pdfs/"+q.paper+".pdf#page="+q.paperPage;
    source.target="_blank";
    source.rel="noopener";
    panel.append(source);
  }
  if(!q.graded){
    const field=node("textarea");
    field.rows=2;
    field.value=selected??"";
    field.setAttribute("aria-label","Your response");
    const status=node("span","","note");
    status.setAttribute("role","status");
    const form=node("div","","archive-response");
    form.append(node("p","Official grading unavailable for this question.","note"),field,button("Save response",async()=>{
      if(!field.value.trim()){status.textContent="Enter a response first.";return;}
      if(!await onAnswer(field.value.trim()))return;
      status.textContent="Response saved to your account.";
    }),status);
    panel.append(form);
    const content=solutionContent(q);
    if(content){
      const resources=node("details","","solution-disclosure");
      resources.append(node("summary","Solution references"),content);
      panel.append(resources);
    }
    return panel;
  }
  if(reveal){
    const feedback=node("div","","feedback");
    feedback.tabIndex=-1;
    feedback.append(
      node("strong",q.bonus?"Marks to all":selected===undefined?"Unattempted":isCorrect(q,selected)?"Correct":"Incorrect"),
      node("p","Your answer: "+(selected??"No saved answer")),
      node("p",q.bonus?"Official key: Marks to All":"Official answer: "+(q.review||solutions.get(q.id)).key.replaceAll(";",", ").replaceAll(" | "," or "))
    );
    if(isCorrect(q,selected)){
      feedback.classList.add('good');
      feedback.querySelector('strong').prepend(glyph('check'));
    }
    const solution=solutionContent(q);
    if(solution) feedback.append(solution);
    panel.append(feedback);
    return panel;
  }
  const form=node("form","","answer-form");
  const group=node("fieldset");
  group.append(node("legend",q.type==="NAT"?"Enter a numerical answer":q.type==="MSQ"?"Select all correct options":"Select one option"));
  if(q.type==="NAT"){
    const field=node("input");
    field.type="number";
    field.step="any";
    field.required=true;
    field.name="response";
    field.value=selected??"";
    field.setAttribute("aria-label","Numerical answer");
    group.append(field);
  }else{
    const options=node("div","","exam-options");
    for(const letter of "ABCD"){
      const label=node("label","","exam-choice");
      const field=node("input");
      field.type=q.type==="MCQ"?"radio":"checkbox";
      field.name="response";
      field.value=letter;
      field.checked=Boolean(selected?.split(";").includes(letter));
      label.append(field,node("span",letter));
      options.append(label);
    }
    group.append(options);
  }
  const submit=node("button","Check answer","primary");
  submit.type="submit";
  const status=node("span","","note");
  status.setAttribute("role","status");

  form.append(group,submit,status);
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const answer=new FormData(form).getAll("response").join(";");
    if(!answer){status.textContent="Select an option before continuing.";return;}
    onAnswer(answer);
  });
  if(q.type==="MCQ"){
    submit.hidden=true;
    form.addEventListener("change",()=>form.requestSubmit());
  }
  panel.append(form);
  return panel;
}
function renderSubjects(){
  const keyLink=node("a","Official answer keys","ghost");
  keyLink.href="https://gate2026.iitg.ac.in/download.html";
  keyLink.target="_blank";
  keyLink.rel="noopener";
  heading("Topic Practice",keyLink);
  app.classList.add('wide');
  const progress=meter(questions,'Overall progress');
  progress.classList.add('tray');
  app.append(progress);
  const list=node("div","","subject-list");
  for(const [route,subject] of subjectRoutes){
    const bank=questions.filter(q=>q.topic===subject);
    const card=node("a","","subject-card");
    card.href="#"+route;
    const idx=topics.indexOf(subject);
    tint(card,idx);
    const icon=glyph(['star','net','code','net','chip','net','db','chip','math','math','chip','code','year','topic'][idx],23);
    icon.className='icon';
    const name=node('strong',subject);
    name.prepend(icon);
    card.append(name,meter(bank,'Attempted',true));
    card.addEventListener("click",event=>{
      if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey) return;
      event.preventDefault();
      go(route);
    });
    list.append(card);
  }
  app.append(list,node("p","Some subject labels are based on text extracted from older scans.","note"));
}
function renderSubject(){
  heading(topic,button("All subjects",()=>go("topic"),"ghost"));
  const list=questions.filter(q=>q.topic===topic);
  const filtered=list.some(q=>q.category)?renderQuestionFilters(list):list;
  const perPage=20;
  subjectPage=Math.min(subjectPage,Math.max(1,Math.ceil(filtered.length/perPage)));
  const start=(subjectPage-1)*perPage;
  const end=Math.min(start+perPage,filtered.length);
  const count=node("p",filtered.length?("Showing "+(start+1)+"–"+end+" of "+filtered.length+" questions"):"No questions match these filters.","note center");
  count.setAttribute("role","status");
  app.append(count);
  function practiceCard(q){
    const selected=subjectAnswers.get(q.id);
    const card=renderQuestion(q,selected,selected!==undefined&&solutions.has(q.id),async index=>{
      if(card.inert)return false;
      card.inert=true;
      try{
        const answer=await api('practice',{id:q.id,answer:index});
        if(answer.correct&&!q.bonus)solved.add(q.id);solutions.set(q.id,answer);storeAnswer(q.id,index);
        if(!card.isConnected)return true;
        app.querySelector('.meter').update();
        const answered=practiceCard(q);
        card.replaceWith(answered);
        if(q.graded){
          const feedback=answered.querySelector('.feedback');
          feedback.focus({preventScroll:true});feedback.scrollIntoView({block:'nearest'});
        }
        return true;
      }catch(e){notifyError(e);return false}finally{card.inert=false}
    },'');
    if(selected!==undefined&&!q.graded)card.append(node('span','Response saved','note'));
    if(selected!==undefined&&q.graded){
      if(!solutions.has(q.id))card.append(button('Show previous result',async()=>{
        try{solutions.set(q.id,await api('practice',{id:q.id,answer:selected}));card.replaceWith(practiceCard(q))}catch(e){notifyError(e)}
      },'ghost'));
      card.append(button('Try again',async()=>{
        try{
          await api('practice',{id:q.id,answer:null});
          storeAnswer(q.id,undefined);solutions.delete(q.id);
          if(!card.isConnected)return;
          app.querySelector('.meter').update();
          const fresh=practiceCard(q);card.replaceWith(fresh);fresh.querySelector('input')?.focus();
        }catch(e){notifyError(e)}
      },'ghost'));
    }
    return card;
  }
  for(const q of filtered.slice(start,end)) app.append(practiceCard(q));
  if(filtered.length>perPage){
    const pager=node("div","","row filters");
    const move=offset=>{
      subjectPage+=offset;
      render();
      const title=app.querySelector("h1");
      title.tabIndex=-1;
      title.focus();
      window.scrollTo(0,0);
    };
    const pages=Math.ceil(filtered.length/perPage);
    pager.append(button("Previous page",()=>move(-1),"ghost",subjectPage===1),
      node("span","Page "+subjectPage+" of "+pages,"note"),
      button("Next page",()=>move(1),"primary",subjectPage===pages));
    app.append(pager);
  }
}
function renderArchive(){
  heading(labels.year,select(examYears,year,"Exam year",value=>year=Number(value)));
  const papers=gatePapers.filter(paper=>paper.year===year).sort((a,b)=>(a.set??0)-(b.set??0));
  for(const paper of papers){
    const card=node("section","","panel");
    const title=paper.year+" GATE CS & IT"+(paper.set?" · Set "+paper.set:"");
    const actions=node("div","","pdf-actions");
    const url=paper.url||"pdfs/"+paper.id+".pdf";
    const view=node("a","View PDF","primary");
    view.href=url;
    view.target="_blank";
    view.rel="noopener";
    const download=node("a","Download PDF","ghost");
    download.href=url;
    download.download="GATE-"+paper.id+".pdf";
    actions.append(view,download);
    card.append(node("h2",title),node("p",paper.pages+" pages","note"),actions);
    app.append(card);
  }
}
function shuffle(items){
  const shuffled=[...items];
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  return shuffled;
}
function mockSet(bank){
  const sets=new Map([[0,[]]]);
  for(const q of shuffle(bank.filter(q=>q.graded && !q.bonus))){
    for(let total=marksTotal;total>=q.marks;total--){
      if(!sets.has(total)&&sets.has(total-q.marks)) sets.set(total,[...sets.get(total-q.marks),q]);
    }
    if(sets.has(marksTotal)) return sets.get(marksTotal);
  }
  return null;
}
function render(){
  showTheme(layout.theme);
  document.body.classList.toggle("in-test",page==="mock"&&!!mock&&!mock.finished);
  document.querySelector("dialog")?.remove();
  nav.replaceChildren();
  for(const [key,label] of Object.entries(labels)){
    const link=button(label,()=>{
      go(key);
    },"");
    link.replaceChildren(glyph(key),node("span",label,"nav-label"),node("span",mobileLabels[key],"nav-short"));
    link.setAttribute("aria-label",label);
    if(page===key) link.setAttribute("aria-current","page");
    nav.append(link);
  }
  accountNav();
  app.replaceChildren();
  app.classList.remove("wide");
  if(page==="analysis")scorePage();
  else if(page==="history")historyPage();
  else if(page==="admin")adminPanel();
  else if(page==="board")leaderboard();
  else if(page==="home") renderHome();
  else if(page==="mock") renderMock();
  else if(page==="year") renderArchive();
  else if(topic) renderSubject();
  else renderSubjects();
}
showRoute();
setInterval(updateClock,500);
