'use strict';
(()=>{
 const get=id=>document.getElementById(id);
 const labels=window.SANRIKUTOKU_CATEGORIES.labels, data=window.SANRIKUTOKU_STUDY;
 const tabs=[...document.querySelectorAll('.study-tabs button')], panels={practice:get('practicePanel'),textbook:get('textbookPanel'),glossary:get('glossaryPanel')};
 const make=(tag,txt,cls)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el};
 // Only explicitly matched phrases are highlighted; keep content safe as text.
 function markText(tag,text,phrases=[]){
  const el=make(tag);
  const ranges=[];
  for(const phrase of phrases){if(!phrase)continue;const start=text.indexOf(phrase);if(start!==-1)ranges.push({start,end:start+phrase.length})}
  ranges.sort((a,b)=>a.start-b.start||b.end-a.end);
  let pos=0;
  for(const {start,end} of ranges){if(start<pos)continue;if(start>pos)el.append(document.createTextNode(text.slice(pos,start)));el.append(make('strong',text.slice(start,end),'exam-keyword'));pos=end}
  if(pos<text.length)el.append(document.createTextNode(text.slice(pos)));
  return el
 }
 function show(name,returnTop=false){
  if(!Object.prototype.hasOwnProperty.call(panels,name))return;
  Object.entries(panels).forEach(([key,el])=>el.hidden=key!==name);
  tabs.forEach(b=>{b.classList.toggle('active',b.dataset.study===name);b.setAttribute('aria-pressed',String(b.dataset.study===name))});
  const url=new URL(location.href);if(name==='practice')url.searchParams.delete('view');else url.searchParams.set('view',name);if(url.href!==location.href)history.replaceState(null,'',url);
  if(returnTop){tabs.find(b=>b.dataset.study===name)?.focus({preventScroll:true});document.querySelector('.study-tabs').scrollIntoView({block:'start'})}
 }
 document.querySelectorAll('[data-study]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.study,b.classList.contains('study-return'))));
 const textFilter=get('textbookFilter'), textOut=get('textbookTopics');
 for(const subject of ['法規','無線工学']){
  const group=make('optgroup');group.label=subject;
  labels.filter(l=>l.subject===subject).forEach(l=>{const opt=make('option',l.label);opt.value=l.id;group.append(opt)});
  textFilter.append(group)
 }
 function renderText(){
  textOut.replaceChildren();
  const chosen=textFilter.value;
  for(const subject of ['法規','無線工学']){
   const topics=labels.filter(l=>l.subject===subject&&(chosen==='all'||chosen===l.id));if(!topics.length)continue;
   textOut.append(make('h3',subject,'study-subject'));
   for(const l of topics){const details=make('details',undefined,'study-topic');details.open=chosen!=='all'||l.id===labels[0].id;details.append(make('summary',l.label));
    const body=make('dl',undefined,'study-points');for(const [name,bodyText,marks] of data[l.id].points){body.append(markText('dt',name,marks?.title),markText('dd',bodyText,marks?.body))}details.append(body);textOut.append(details)
   }
  }
 }
 const search=get('glossarySearch'), subjectFilter=get('glossarySubject'), glossaryOut=get('glossaryTerms');
 const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
 function renderGlossary(){
  const query=normalize(search.value), subject=subjectFilter.value;let count=0;glossaryOut.replaceChildren();
  for(const group of ['法規','無線工学']){
   if(subject!=='all'&&group!==subject)continue;const groups=[];
   for(const l of labels.filter(l=>l.subject===group)){
    const rows=data[l.id].terms.filter(([name,meaning])=>!query||normalize(name+' '+meaning).includes(query));
    if(!rows.length)continue;count+=rows.length;const area=make('div',undefined,'glossary-group');area.append(make('h4',l.label));const dl=make('dl',undefined,'glossary-list');
    for(const [term,meaning] of rows)dl.append(make('dt',term),make('dd',meaning));area.append(dl);groups.push(area)
   }
   if(groups.length)glossaryOut.append(make('h3',group,'study-subject'),...groups)
  }
  get('glossaryCount').textContent=count+'件';
  if(!count)glossaryOut.append(make('p','該当する用語がありません。検索語を変えてください。','muted'))
 }
 textFilter.addEventListener('change',renderText);search.addEventListener('input',renderGlossary);subjectFilter.addEventListener('change',renderGlossary);
 renderText();renderGlossary();const initial=new URLSearchParams(location.search).get('view');show(['textbook','glossary'].includes(initial)?initial:'practice');if(initial==='glossary'&&location.hash==='#formulaBook'){get('formulaBook').open=true;requestAnimationFrame(()=>get('formulaBook').scrollIntoView({block:'start'}))}
})();
