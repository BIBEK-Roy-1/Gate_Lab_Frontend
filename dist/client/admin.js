function editor(title,fields,path,initial={}){
 const form=node('form','','account-form editor');
 const values={},read={};
 for(const [key,label,type='text',fallback='',optional=false] of fields){
   const row=node('label',label);
   const el=node(Array.isArray(type)?'select':type==='textarea'?'textarea':'input');
   if(Array.isArray(type))for(const choice of type)el.append(node('option',choice));
   else if(type==='textarea')el.rows=5;
   else el.type=type;
   const value=initial[key]??fallback;
   if(type==='checkbox'){el.checked=!!value;row.prepend(el)}
   else{el.value=String(value);el.required=!optional;row.append(el)}
   if(type==='number')el.min=1;
   if(key==='topic'||key==='category'){
     const list=node('datalist');list.id='choices-'+key;
     for(const name of unique(questions.map(q=>q[key])).sort())list.append(node('option',name));
     el.setAttribute('list',list.id);row.append(list);
   }
   form.append(row);
   read[key]=()=>type==='number'?Number(el.value):type==='checkbox'?el.checked:el.value.trim();
 }
 if(path==='question')form.append(node('p','Include the options in the question text. Use A for MCQ, A;C for MSQ, or 2 to 3 for a numerical range. Choose Practice to leave it ungraded.','note'));
 const err=node('p','','minus'),submit=node('button','Save changes','primary');submit.type='submit';form.append(err,submit);
 form.onsubmit=async e=>{
   e.preventDefault();submit.disabled=true;
   for(const [key,fn] of Object.entries(read))values[key]=fn();
   if(initial.id)values.id=initial.id;if(path==='reclassify')Object.assign(values,initial);
   try{await api('admin/'+path,values);location.reload()}
   catch(e){err.textContent=e.message;submit.disabled=false}
 };
 modal(title,form);
}
function editQuestion(q={}){
 const fields=[['topic','Subject'],['category','Chapter / category'],['year','Year','number',2026],['set','Set','number',1],['number','Question number','number',1],
 ['text','Question and choices','textarea'],['type','Question type',['MCQ','MSQ','NAT','Practice'],'MCQ'],['marks','Marks','number',1],
 ['key','Answer key','text','',true],['explanation','Worked explanation','textarea','',true],['shortcut','Shortcut','textarea','',true],
 ['discussion','Discussion URL (HTTPS)','url','',true],['video','YouTube video ID','text','',true]];
 if(q.images?.length)fields.splice(6,0,['useText','Replace the original scan with this text','checkbox',false,true]);
 editor(q.id?'Edit question':'Add question',fields,'question',q);
}
function editPaper(p={}){
 editor(p.id?'Edit paper':'Add paper',[['year','Year','number',2026],['set','Set','number',1],['pages','Pages','number',1],['url','PDF URL (HTTPS)','url','',!!p.id]],'paper',p);
}
function confirmChange(label,description,path,values){
 modal(label+'?',node('p',description),async()=>{
   try{await api('admin/'+path,values);location.reload()}catch(e){notifyError(e)}
 },label);
}
async function adminPanel(){
 if(!boot.user?.admin)return;
 const tabs=['Questions','Categories','Papers','Students'];
 const tab=tabs.find(t=>t===sessionStorage.getItem('lab-tab'))||tabs[0];
 heading('Admin panel');
 const bar=node('div','','filters row');
 for(const t of tabs)bar.append(button(t,()=>{sessionStorage.setItem('lab-tab',t);render()},tab===t?'primary':'ghost'));
 const panel=node('section','','panel manager');
 app.append(bar,panel);
 function row(label,info,...actions){
   const item=node('div','','manage-row');
   const text=node('div');text.append(node('strong',label),node('p',info,'note'));item.append(text,...actions);panel.append(item);
 }
 const remove=(kind,id,name)=>button('Remove',()=>confirmChange('Remove '+kind,name+' will be removed from the application.','delete',{kind,id}),'ghost danger');
 if(tab==='Questions'){
   const top=node('div','','row'),search=node('input');search.placeholder='Search by subject, year, topic or text';search.type='search';
   search.setAttribute('aria-label','Search questions');top.append(search,button('Add question',()=>editQuestion()));panel.append(top);
   function list(){
     panel.replaceChildren(top);
     const matches=questions.filter(q=>[q.id,q.topic,q.category,q.year,q.text].join(' ').toLowerCase().includes(search.value.toLowerCase()));
     panel.append(node('p',matches.length+' questions','note'));
     let offset=0;
     function more(){
       for(const q of matches.slice(offset,offset+25))row(q.year+' · Set '+q.set+' · Q'+q.number+' · '+q.category,q.topic+' — '+q.text.slice(0,110),
         button('Edit',async()=>{try{editQuestion(await api('admin/question/'+encodeURIComponent(q.id)))}catch(e){notifyError(e)}},'ghost'),remove('question',q.id,q.id));
       offset+=25;
       if(offset<matches.length)panel.append(button('Show more',e=>{e.currentTarget.remove();more()},'ghost'));
     }
     more();
   }
   search.oninput=()=>{list();search.focus()};list();
 }else if(tab==='Categories'){
   panel.append(node('p','New subjects and chapters appear when you add a question. Rename or merge a category by moving all its questions. Empty categories disappear automatically.','note'));
   for(const topic of topics){
     const qs=questions.filter(q=>q.topic===topic);
     row(topic,qs.length+' questions',button('Rename subject',()=>editor('Move all '+qs.length+' questions',[['newTopic','Destination subject','text',topic]],'reclassify',{topic}),'ghost'));
     for(const category of unique(qs.map(q=>q.category)).sort()){
       const count=qs.filter(q=>q.category===category).length;
       row(category,count+' questions',button('Move or rename',()=>editor('Move '+count+' questions',[['newTopic','Destination subject','text',topic],['newCategory','Destination category','text',category]],'reclassify',{topic,category}),'ghost'));
     }
   }
 }else if(tab==='Papers'){
   panel.append(button('Add paper',()=>editPaper()));
   for(const p of gatePapers)row(p.year+' · Set '+(p.set||1),p.pages+' pages',button('Edit',()=>editPaper(p),'ghost'),remove('paper',p.id,p.id));
 }else{
   try{
     const users=await api('admin/users');panel.append(node('p',users.length+' student accounts','note'));
     for(const u of users){
       const action=(text,action)=>button(text,()=>confirmChange(text,text+' for '+u.name+'? '+(action==='delete'?'All progress and scores will be deleted.':action==='reset'?'All test scores will be removed.':''),'user',{action,id:u._id}),'ghost');
       row(u.name,u.disabled?'Disabled':'Active',u.disabled?action('Enable','enable'):action('Disable','disable'),action('Reset scores','reset'),action('Delete','delete'));
     }
   }catch(e){notifyError(e)}
 }
}
