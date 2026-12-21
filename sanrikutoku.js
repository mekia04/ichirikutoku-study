'use strict';
const $=id=>document.getElementById(id);
const pastSubjects=window.SANRIKUTOKU_DATA.subjects;
const cbtSets=window.SANRIKUTOKU_CBT;
const categories=window.SANRIKUTOKU_CATEGORIES;const categoryLabels=new Map(categories.labels.map(c=>[c.id,c.label]));
const stores={past:'sanrikutoku-past-v1',cbt:'sanrikutoku-cbt-v1'};
const state={past:{records:{},marked:{}},cbt:{records:{},marked:{}}};
for(const type of Object.keys(stores)){try{const s=JSON.parse(localStorage.getItem(stores[type])||'{}');state[type]={records:s.records||{},marked:s.marked||{}}}catch{}}
function save(type){try{localStorage.setItem(stores[type],JSON.stringify(state[type]))}catch{}}
const past=pastSubjects.flatMap(s=>s.key.map((answer,i)=>({...window.SANRIKUTOKU_PAST_TEXT[s.id][i],type:'past',key:s.id+':'+i,range:s.year,origin:s.year,subject:s.subject,number:s.first+i,category:categories.past[s.id][i],answer,source:s.questions+'#page='+String(Math.floor(i/6)+1),answers:s.answers,fallback:s.fallback})));
const cbt=[...cbtSets].sort((a,b)=>a.set-b.set||({'法規':0,'無線工学':1}[a.subject]-{'法規':0,'無線工学':1}[b.subject])).flatMap(s=>s.questions.map(q=>({...q,type:'cbt',key:s.id+':'+q.number,category:categories.cbt[s.id][q.number-s.questions[0].number],range:'CBT No.'+s.set,origin:'CBT公式例題 No.'+s.set,subject:s.subject,source:s.pdf})));
const questions=[...past,...cbt].map(q=>({...q,explanation:window.SANRIKUTOKU_EXPLANATIONS[q.key]}));
const requestedType=new URLSearchParams(location.search).get('tab');
let type=['past','cbt'].includes(requestedType)?requestedType:'all',view='all',list=[],pos=0,orders=new Map(),retrying=new Set();
function typeQuestions(){return questions.filter(q=>type==='all'||q.type===type)}
function refreshRanges(){const pool=typeQuestions(),select=$('range');select.replaceChildren();const all=document.createElement('option');all.value='all';all.textContent='すべて（'+pool.length+'問）';select.append(all);for(const range of [...new Set(pool.map(q=>q.range))]){const o=document.createElement('option');o.value=range;o.textContent=range+'（'+pool.filter(q=>q.range===range).length+'問）';select.append(o)}select.value='all'}
const id=q=>q.type+':'+q.key;
const record=q=>state[q.type].records[q.key];
const marked=q=>!!state[q.type].marked[q.key];
const valid=a=>Number.isInteger(a)&&a>=1&&a<=4;
function tally(qs){let done=0,right=0;for(const q of qs){const a=record(q);if(valid(a)){done++;if(a===q.answer)right++}}return{done,right,total:qs.length}}
function scopeQuestions(){const r=$('range').value,s=$('subject').value;return typeQuestions().filter(q=>(r==='all'||q.range===r)&&(s==='all'||q.subject===s))}
function selected(){const c=$('category').value;return scopeQuestions().filter(q=>c==='all'||q.category===c)}
function refreshCategories(){const pool=scopeQuestions(),select=$('category'),previous=select.value;select.replaceChildren();const all=document.createElement('option');all.value='all';all.textContent='すべてのカテゴリ';select.append(all);const available=new Set();for(const c of categories.labels){const n=pool.filter(q=>q.category===c.id).length;if(!n)continue;available.add(c.id);const o=document.createElement('option');o.value=c.id;o.textContent=c.label+'（'+n+'問）';select.append(o)}select.value=available.has(previous)?previous:'all'}
function renderCategoryStats(){const pool=scopeQuestions(),container=$('categoryStats');container.replaceChildren();for(const subject of ['法規','無線工学']){const entries=categories.labels.filter(c=>c.subject===subject&&pool.some(q=>q.category===c.id));if(!entries.length)continue;const heading=document.createElement('h3');heading.textContent=subject;heading.className='category-heading';const table=document.createElement('table');table.className='category-table';const thead=document.createElement('thead'),head=document.createElement('tr');for(const label of ['カテゴリ','演習済み','正答率']){const th=document.createElement('th');th.scope='col';th.textContent=label;head.append(th)}thead.append(head);table.append(thead);const body=document.createElement('tbody');for(const c of entries){const t=tally(pool.filter(q=>q.category===c.id)),tr=document.createElement('tr'),name=document.createElement('th'),done=document.createElement('td'),rate=document.createElement('td');name.scope='row';name.textContent=c.label;done.textContent=t.done+' / '+t.total;rate.textContent=t.done?Math.round(t.right/t.done*100)+'%':'—';rate.title=t.right+'問正解 / '+t.done+'問回答';tr.append(name,done,rate);body.append(tr)}table.append(body);container.append(heading,table)}}
function shuffle(){const a=[0,1,2,3];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function order(q){if(q.type==='past')return[0,1,2,3];const k=id(q);if(!orders.has(k))orders.set(k,shuffle());return orders.get(k)}
function start(){list=selected().filter(q=>{const a=record(q);return view==='wrong'?valid(a)&&a!==q.answer:view==='new'?!valid(a):view==='mark'?marked(q):true});pos=0;orders=new Map();retrying=new Set(view==='wrong'?list.map(id):[]);render()}
function go(i){if(!list.length)return;pos=Math.max(0,Math.min(list.length-1,i));render();$('questionTitle').focus({preventScroll:true});$('quiz').scrollIntoView({block:'start'})}
function renderChoiceText(c,value){
const text=String(value),pattern=/(?:\d+|λ)\/\d+/g;let prev=0;
for(const match of text.matchAll(pattern)){const [num,den]=match[0].split('/');if(match.index>prev){const span=document.createElement('span');span.textContent=text.slice(prev,match.index);c.append(span)}const frac=document.createElement('span'),top=document.createElement('span'),bottom=document.createElement('span');frac.className='inline-fraction';frac.setAttribute('aria-label',den+'分の'+num);top.className='fraction-top';bottom.className='fraction-bottom';top.textContent=num;bottom.textContent=den;frac.append(top,bottom);c.append(frac);prev=match.index+match[0].length}
if(!prev)c.textContent=text;else if(prev<text.length){const span=document.createElement('span');span.textContent=text.slice(prev);c.append(span)}
}
function render(){
renderCategoryStats();const a=tally(questions),t=tally(selected());$('totalDone').textContent=a.done+' / '+a.total+'問';$('totalRate').textContent=a.done?Math.round(a.right/a.done*100)+'%':'—';$('totalProgress').max=a.total;$('totalProgress').value=a.done;$('sessionStats').textContent='絞り込み '+t.total+'問　演習 '+t.done+'問　正解 '+t.right+'問';
$('typeTabs').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.type===type);b.setAttribute('aria-pressed',String(b.dataset.type===type))});$('modes').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.mode===view);b.setAttribute('aria-pressed',String(b.dataset.mode===view))});
const nav=$('qnav');nav.replaceChildren();nav.disabled=!list.length;list.forEach((q,i)=>{const o=document.createElement('option'),r=record(q);o.value=String(i);o.textContent=(i+1)+'. '+q.origin+' '+q.subject+' 第'+q.number+'問'+(valid(r)?r===q.answer?' ○':' ×':'');nav.append(o)});if(list.length)nav.value=String(pos);else{const o=document.createElement('option');o.textContent='対象の問題なし';nav.append(o)}
const q=list[pos];$('questionContent').hidden=!q;$('sourceLinks').hidden=!q;$('questionOrigin').textContent=q?q.origin+' ／ '+q.subject+' ／ '+categoryLabels.get(q.category):'';$('position').textContent=q?(pos+1)+' / '+list.length+'問':'';$('questionTitle').textContent=q?'第'+q.number+'問':'対象の問題はありません';$('choices').replaceChildren();$('feedback').textContent='';$('feedback').className='';$('explanation').hidden=true;$('explanationText').textContent='';if(!q)return;
const isCbt=q.type==='cbt';$('source').href=q.source;$('source').textContent=isCbt?'出典PDF（正答の網掛けあり）':'問題PDF';$('pastLinks').hidden=isCbt;if(!isCbt){$('fallback').href=q.fallback;$('answerPdf').href=q.answers}
$('stem').hidden=false;$('stem').textContent=q.text;$('figure').hidden=!q.figure;if(q.figure)$('figure').src=q.figure;else $('figure').removeAttribute('src');
$('choices').className='cbt-choices'+(q.choiceImages?' with-images':'');
const k=id(q),r=retrying.has(k)?undefined:record(q),answered=valid(r),o=order(q);
o.forEach((original,i)=>{const b=document.createElement('button');b.type='button';b.className='cbt-choice';const num=document.createElement('span'),c=document.createElement('span');num.className='choice-number';num.textContent=(i+1)+'.';c.className='choice-text';if(q.choiceImages){const im=document.createElement('img');im.className='choice-image';im.src=q.choiceImages[original];im.alt='選択肢 '+(i+1)+' の回路図';c.append(im)}else renderChoiceText(c,q.choices[original]);b.append(num,c)
b.disabled=answered;b.setAttribute('aria-pressed',String(answered&&r===original+1));if(answered){const correct=original+1===q.answer,wrong=r===original+1&&!correct;if(correct||wrong){b.classList.add(correct?'ok':'bad');const label=document.createElement('span');label.className='answer-status';label.textContent=correct?'○ 正答':'× 選択';b.append(label)}}
b.onclick=()=>{if(answered)return;state[q.type].records[q.key]=original+1;retrying.delete(k);save(q.type);render();if(!$('next').disabled)$('next').focus({preventScroll:true})};$('choices').append(b)});
if(answered){const correct=r===q.answer;$('feedback').textContent=correct?'○ 正解！':'× 不正解　正答：'+(o.indexOf(q.answer-1)+1)+'番';$('feedback').className=correct?'ok':'bad';$('explanationText').textContent=q.explanation;$('explanation').hidden=!q.explanation}
$('prev').disabled=pos===0;$('next').disabled=pos>=list.length-1;$('mark').textContent=marked(q)?'★ 保存済み':'☆ 保存';$('retry').hidden=!answered;
}
$('typeTabs').onclick=e=>{const b=e.target.closest('button[data-type]');if(!b||type===b.dataset.type)return;type=b.dataset.type;const url=new URL(location.href);if(type==='all')url.searchParams.delete('tab');else url.searchParams.set('tab',type);history.replaceState(null,'',url);view='all';refreshRanges();refreshCategories();start()};
$('range').onchange=$('subject').onchange=()=>{view='all';refreshCategories();start()};$('category').onchange=()=>{view='all';start()};
$('modes').onclick=e=>{const b=e.target.closest('button[data-mode]');if(b){view=b.dataset.mode;start()}};
$('qnav').onchange=()=>go(Number($('qnav').value));$('prev').onclick=()=>go(pos-1);$('next').onclick=()=>go(pos+1);
$('mark').onclick=()=>{const q=list[pos];if(!q)return;state[q.type].marked[q.key]=!marked(q);save(q.type);render()};
$('retry').onclick=()=>{const q=list[pos];if(!q)return;retrying.add(id(q));orders.delete(id(q));render();$('choices').querySelector('button')?.focus()};
$('reset').onclick=()=>{if(confirm('三陸特の過去問とCBT公式例題の学習記録をすべて削除しますか？')){for(const type of Object.keys(stores)){state[type]={records:{},marked:{}};save(type)}view='all';start()}};
refreshRanges();refreshCategories();start();
