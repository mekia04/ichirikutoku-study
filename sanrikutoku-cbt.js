'use strict';
const sets=window.SANRIKUTOKU_CBT;
const $=id=>document.getElementById(id);
const storageKey='sanrikutoku-cbt-v1';
let records={},marked={},view='all',list=[],pos=0,orders=new Map(),retrying=new Set();
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');records=saved.records||{};marked=saved.marked||{}}catch{}
function save(){try{localStorage.setItem(storageKey,JSON.stringify({records,marked}))}catch{}}
function current(){return sets.find(s=>s.subject===$('subject').value&&s.set===Number($('set').value))}
function key(s,q){return s.id+':'+q.number}
function shuffle(){const a=[0,1,2,3];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function order(k){if(!orders.has(k))orders.set(k,shuffle());return orders.get(k)}
function valid(a){return Number.isInteger(a)&&a>=1&&a<=4}
function tally(ss){let done=0,right=0,total=0;for(const s of ss)for(const q of s.questions){total++;const a=records[key(s,q)];if(valid(a)){done++;if(a===q.answer)right++}}return{done,right,total}}
function start(){const s=current();list=s.questions.filter(q=>{const k=key(s,q),a=records[k];return view==='wrong'?valid(a)&&a!==q.answer:view==='new'?!valid(a):view==='mark'?!!marked[k]:true});pos=0;orders=new Map();retrying=new Set(view==='wrong'?list.map(q=>key(s,q)):[]);render()}
function go(i){if(!list.length)return;pos=Math.max(0,Math.min(list.length-1,i));render();$('questionTitle').focus({preventScroll:true});$('quiz').scrollIntoView({block:'start'})}
function render(){
const s=current(),a=tally(sets),t=tally([s]);$('totalDone').textContent=a.done+' / '+a.total+'問';$('totalRate').textContent=a.done?Math.round(a.right/a.done*100)+'%':'—';$('totalProgress').max=a.total;$('totalProgress').value=a.done;$('sessionStats').textContent='演習 '+t.done+'/'+t.total+'問　正解 '+t.right+'問';
$('modes').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.mode===view);b.setAttribute('aria-pressed',String(b.dataset.mode===view))});$('qnav').replaceChildren();
list.forEach((q,i)=>{const b=document.createElement('button'),r=records[key(s,q)];b.textContent=q.number;b.className=[pos===i?'active':'',valid(r)?r===q.answer?'ok':'bad':''].filter(Boolean).join(' ');b.setAttribute('aria-current',pos===i?'step':'false');b.onclick=()=>go(i);$('qnav').append(b)});
const q=list[pos];$('source').href=s.pdf;$('questionContent').hidden=!q;$('position').textContent=q?(pos+1)+' / '+list.length+'問':'';$('questionTitle').textContent=q?'第'+q.number+'問':'対象の問題はありません';$('choices').replaceChildren();$('feedback').textContent='';$('feedback').className='';if(!q)return;
const k=key(s,q),r=retrying.has(k)?undefined:records[k],answered=valid(r),o=order(k);$('stem').textContent=q.text;$('figure').hidden=!q.figure;if(q.figure)$('figure').src=q.figure;else $('figure').removeAttribute('src');$('choices').classList.toggle('with-images',!!q.choiceImages);
o.forEach((original,i)=>{const b=document.createElement('button'),num=document.createElement('span'),content=document.createElement('span');b.type='button';b.className='cbt-choice';num.className='choice-number';num.textContent=(i+1)+'.';content.className='choice-text';if(q.choiceImages){const im=document.createElement('img');im.className='choice-image';im.src=q.choiceImages[original];im.alt='選択肢 '+(i+1)+' の回路図';content.append(im)}else content.textContent=q.choices[original];b.append(num,content);b.disabled=answered;b.setAttribute('aria-pressed',String(answered&&r===original+1));if(answered){const correct=original+1===q.answer,wrong=r===original+1&&!correct;if(correct||wrong){b.classList.add(correct?'ok':'bad');const status=document.createElement('span');status.className='answer-status';status.textContent=correct?'○ 正答':'× 選択';b.append(status)}}b.onclick=()=>{if(answered)return;records[k]=original+1;retrying.delete(k);save();render();if(!$('next').disabled)$('next').focus({preventScroll:true})};$('choices').append(b)});
if(answered){const correct=r===q.answer;$('feedback').textContent=correct?'○ 正解！':'× 不正解　正答：'+(o.indexOf(q.answer-1)+1)+'番';$('feedback').className=correct?'ok':'bad'}
$('prev').disabled=pos===0;$('next').disabled=pos>=list.length-1;$('mark').textContent=marked[k]?'★ 保存済み':'☆ 保存';$('retry').hidden=!answered;
}
$('subject').onchange=$('set').onchange=()=>{view='all';start()};
$('modes').onclick=e=>{const b=e.target.closest('button[data-mode]');if(b){view=b.dataset.mode;start()}};
$('prev').onclick=()=>go(pos-1);$('next').onclick=()=>go(pos+1);
$('mark').onclick=()=>{const q=list[pos];if(!q)return;const k=key(current(),q);marked[k]=!marked[k];save();render()};
$('retry').onclick=()=>{const q=list[pos];if(!q)return;const k=key(current(),q);retrying.add(k);orders.delete(k);render();$('choices').querySelector('button')?.focus()};
$('reset').onclick=()=>{if(confirm('CBT公式例題の学習記録だけを削除しますか？')){records={};marked={};save();view='all';start()}};
start();