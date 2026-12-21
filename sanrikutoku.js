'use strict';
const {subjects,examples}=window.SANRIKUTOKU_DATA;
const $=id=>document.getElementById(id);
const storageKey='sanrikutoku-past-v1';
let records={};let marked={};let view='all';let index=0;let list=[];
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');records=saved.records||{};marked=saved.marked||{}}catch{}
function save(){try{localStorage.setItem(storageKey,JSON.stringify({records,marked}))}catch{}}
const years=[...new Set(subjects.map(s=>s.year))];
years.forEach(y=>{const o=document.createElement('option');o.textContent=y;$('year').append(o)});
examples.forEach(e=>{const li=document.createElement('li'),a=document.createElement('a');a.textContent=e.label+' PDF';a.href=e.pdf;a.target='_blank';a.rel='noopener';li.append(a);$('examples').append(li)});
function current(){return subjects.find(s=>s.year===$('year').value&&s.subject===$('subject').value)}
function qid(s,i){return s.id+':'+i}
function tally(ss){let done=0,right=0,total=0;for(const s of ss){s.key.forEach((k,i)=>{total++;const a=records[qid(s,i)];if(Number.isInteger(a)&&a>=1&&a<=4){done++;if(a===k)right++}})}return{done,right,total}}
function filtered(s){return s.key.map((_,i)=>i).filter(i=>{const key=qid(s,i),a=records[key];return view==='wrong'?a!==undefined&&a!==s.key[i]:view==='new'?a===undefined:view==='mark'?!!marked[key]:true})}
function start(){index=0;list=filtered(current());render()}
function refreshPreview(s,i){const url=s.questions+'#page='+String(Math.floor(i/6)+1);$('questionPdf').href=url;const frame=$('paper');if($('preview').open&&frame.getAttribute('src')!==url)frame.src=url}
function render(){const s=current(),all=tally(subjects),one=tally([s]);$('totalDone').textContent=all.done+' / '+all.total+'問';$('totalRate').textContent=all.done?Math.round(all.right/all.done*100)+'%':'—';$('totalProgress').max=all.total;$('totalProgress').value=all.done;$('sessionStats').textContent='演習 '+one.done+'/12問　正解 '+one.right+'問　得点 '+one.right*5+'/60点';$('modes').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.mode===view);b.setAttribute('aria-pressed',String(b.dataset.mode===view))});$('qnav').replaceChildren();$('choices').replaceChildren();$('feedback').textContent='';$('answerPdf').href=s.answers;$('fallback').href=s.fallback;const i=list[index];$('quiz').hidden=false;
list.forEach((n,j)=>{const b=document.createElement('button'),a=records[qid(s,n)];b.textContent=s.first+n;b.className=[j===index?'active':'',a===undefined?'':a===s.key[n]?'ok':'bad'].filter(Boolean).join(' ');b.setAttribute('aria-current',j===index?'step':'false');b.onclick=()=>{index=j;render()};$('qnav').append(b)});
$('prev').disabled=index<=0||i===undefined;$('next').disabled=i===undefined||index>=list.length-1;$('mark').disabled=i===undefined;
if(i===undefined){$('questionTitle').textContent='対象の問題はありません';$('questionPdf').href=s.questions;$('preview').open=false;$('mark').textContent='☆ 保存';return}
$('questionTitle').textContent='第'+(s.first+i)+'問';refreshPreview(s,i);const k=qid(s,i),a=records[k];$('mark').textContent=marked[k]?'★ 保存済み':'☆ 保存';for(let n=1;n<=4;n++){const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-label','選択肢 '+n);b.setAttribute('aria-pressed',String(a===n));b.className=a===n?(n===s.key[i]?'ok':'bad'):'';b.onclick=()=>{records[k]=n;save();render()};$('choices').append(b)}if(a!==undefined){$('feedback').textContent=a===s.key[i]?'正解！':'不正解　正答：'+s.key[i]}}
$('year').onchange=()=>{view='all';start()};$('subject').onchange=()=>{view='all';start()};$('modes').onclick=e=>{const b=e.target.closest('button[data-mode]');if(b){view=b.dataset.mode;start()}};$('prev').onclick=()=>{index=Math.max(0,index-1);render()};$('next').onclick=()=>{index=Math.min(list.length-1,index+1);render()};
$('mark').onclick=()=>{const i=list[index];if(i===undefined)return;const k=qid(current(),i);marked[k]=!marked[k];save();render()};$('preview').ontoggle=()=>{const i=list[index];if($('preview').open&&i!==undefined)refreshPreview(current(),i)};$('reset').onclick=()=>{if(confirm('三陸特の学習記録だけを削除しますか？')){records={};marked={};save();view='all';start()}};start();