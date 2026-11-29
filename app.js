
const $=id=>document.getElementById(id);
const lessonKeys=['basics','setup','math','english','desmos','strategy','testday'];

function showPage(id){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  const page=$(id); if(page) page.classList.add('active');
  document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===id));
  window.scrollTo({top:0,behavior:'smooth'});
  updateProgress();
}
function showLesson(id){
  document.querySelectorAll('.lesson').forEach(x=>x.classList.remove('active'));
  const el=$('lesson-'+id); if(el) el.classList.add('active');
  document.querySelectorAll('[data-lesson]').forEach(b=>b.classList.toggle('active',b.dataset.lesson===id));
  window.scrollTo({top:0,behavior:'smooth'});
}
function completeLesson(key){
  localStorage.setItem('sat_lesson_'+key,'1');
  updateProgress();
  document.querySelectorAll('[data-complete="'+key+'"]').forEach(b=>{
    b.classList.add('done'); b.textContent='✓ Дууссан';
  });
}
function updateProgress(){
  const done=lessonKeys.filter(k=>localStorage.getItem('sat_lesson_'+k)==='1').length;
  const pct=Math.round(done/lessonKeys.length*100);
  if($('progressText')) $('progressText').textContent=pct+'%';
  if($('progressBar')) $('progressBar').style.width=pct+'%';
  if($('lessonDone')) $('lessonDone').textContent=done+' / '+lessonKeys.length;
  lessonKeys.forEach(k=>{
    document.querySelectorAll('[data-complete="'+k+'"]').forEach(b=>{
      const yes=localStorage.getItem('sat_lesson_'+k)==='1';
      b.classList.toggle('done',yes);
      if(yes) b.textContent='✓ Дууссан';
    });
  });
}
function goLesson(id){showPage('learn');showLesson(id)}

function toggleMobileNav(){
  const n=$('mobileNav');
  if(n) n.classList.toggle('hidden');
}

// Calculator Lab
let calcExpr='';
const calcKeys=['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','(',')','√','^','π','=','sin(','cos(','tan(','C'];
function safeCalcEval(raw){
  let e=raw.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-')
    .replace(/π/g,'Math.PI').replace(/√\(/g,'Math.sqrt(')
    .replace(/sin\(/g,'Math.sin(').replace(/cos\(/g,'Math.cos(').replace(/tan\(/g,'Math.tan(')
    .replace(/\^/g,'**');
  if(!/^[0-9+\-*/().,\sA-Za-z_]*$/.test(e)||/constructor|window|document|Function|eval/i.test(e)) throw Error('invalid');
  return Function('"use strict";return ('+e+')')();
}
function calcKey(k,prefix=''){
  if(k==='C') calcExpr='';
  else if(k==='='){try{calcExpr=String(safeCalcEval(calcExpr))}catch{}}
  else if(k==='√') calcExpr+='√(';
  else calcExpr+=k;
  const a=$(prefix+'calcExpr'),r=$(prefix+'calcResult');
  if(a) a.textContent=calcExpr||'0';
  if(r){try{r.textContent=calcExpr?String(safeCalcEval(calcExpr)):'0'}catch{r.textContent='';}}
}
function buildKeypad(id,prefix=''){
  const host=$(id); if(!host||host.dataset.ready) return;
  host.dataset.ready='1';
  calcKeys.forEach(k=>{
    const b=document.createElement('button'); b.textContent=k;
    if(['÷','×','−','=','√','^'].includes(k)) b.classList.add('op');
    b.onclick=()=>calcKey(k,prefix); host.appendChild(b);
  });
}
function graphFn(raw){
  let e=raw.trim().replace(/^y\s*=\s*/i,'').replace(/\^/g,'**')
   .replace(/sqrt\(/gi,'Math.sqrt(').replace(/sin\(/gi,'Math.sin(').replace(/cos\(/gi,'Math.cos(').replace(/tan\(/gi,'Math.tan(');
  if(!/^[0-9x+\-*/().,\sA-Za-z_]*$/.test(e)||/constructor|window|document|Function|eval/i.test(e)) throw Error('invalid');
  return Function('x','"use strict";return ('+e+')');
}
function plotGraph(canvasId,inputId){
  const c=$(canvasId),input=$(inputId); if(!c||!input) return;
  const ctx=c.getContext('2d'),W=c.width,H=c.height;
  const xMin=-10,xMax=10,yMin=-10,yMax=10;
  const X=x=>(x-xMin)/(xMax-xMin)*W, Y=y=>H-(y-yMin)/(yMax-yMin)*H;
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#e7ebf2';ctx.lineWidth=1;
  for(let i=-10;i<=10;i++){
    ctx.beginPath();ctx.moveTo(X(i),0);ctx.lineTo(X(i),H);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,Y(i));ctx.lineTo(W,Y(i));ctx.stroke();
  }
  ctx.strokeStyle='#94a3b8';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(X(0),0);ctx.lineTo(X(0),H);ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,Y(0));ctx.lineTo(W,Y(0));ctx.stroke();
  let f;try{f=graphFn(input.value)}catch{return}
  ctx.strokeStyle='#2e6cf6';ctx.lineWidth=3;ctx.beginPath();let started=false;
  for(let px=0;px<W;px++){
    const x=xMin+(px/W)*(xMax-xMin);let y;
    try{y=f(x)}catch{continue}
    if(!Number.isFinite(y)||Math.abs(y)>1e4){started=false;continue}
    const py=Y(y);
    if(py<-120||py>H+120){started=false;continue}
    if(!started){ctx.moveTo(px,py);started=true}else ctx.lineTo(px,py);
  }
  ctx.stroke();
}
function switchCalcTab(tab){
  $('sciencePane').classList.toggle('hidden',tab!=='science');
  $('graphPane').classList.toggle('hidden',tab!=='graph');
  document.querySelectorAll('[data-calc-tab]').forEach(b=>b.classList.toggle('active',b.dataset.calcTab===tab));
  if(tab==='graph') setTimeout(()=>plotGraph('graphCanvas','graphExpr'),30);
}

// Mini diagnostic
const diagAnswers={d1:'b',d2:'a',d3:'c',d4:'b'};
function gradeDiagnostic(){
  let total=0,answered=0;
  Object.entries(diagAnswers).forEach(([name,correct])=>{
    const chosen=document.querySelector('input[name="'+name+'"]:checked');
    if(chosen){answered++;if(chosen.value===correct)total++;}
  });
  const out=$('diagResult'); if(!out) return;
  if(answered<4){out.textContent='Эхлээд 4 асуултаа бүгдийг нь хариулаарай.';return;}
  let msg='';
  if(total<=1) msg='Сайн эхлэл. Чамд Basics → Math/English foundation гэсэн зам хамгийн тохирно.';
  else if(total<=3) msg='Суурь байна. Foundation-оо хурдан давтаад practice руу орж болно.';
  else msg='Суурь сайн байна. Mock test өгөөд сул сэдвээ олж эхэл.';
  out.textContent=total+'/4 зөв — '+msg;
}

// Mock SAT
const rwSeed=[
['Craft & Structure','The biologist described the newly observed behavior as novel, noting that no previous study had documented it in the species.','As used in the text, “novel” most nearly means:',['lengthy','unusual','fictional','careless'],1],
['Information & Ideas','A city planted trees along several busy streets. Five years later, summer surface temperatures on those streets were lower than on comparable streets without new trees.','Which conclusion is best supported by the text?',['Trees can reduce local surface temperatures.','All cities should remove paved streets.','Trees eliminate summer heat.','Only old trees provide shade.'],0],
['Standard English Conventions','The telescope was small ____ it produced remarkably clear images.','Which choice completes the text so that it conforms to Standard English conventions?',['but','because','and therefore','however,'],0],
['Expression of Ideas','Mina practiced the violin daily. ____ her control of difficult passages improved steadily.','Which transition best completes the text?',['As a result,','In contrast,','For example,','Meanwhile, although'],0],
['Information & Ideas','Researchers compared two groups. Group A slept eight hours before a memory test; Group B slept five hours. Group A recalled more items on average.','What does the evidence most strongly suggest?',['Longer sleep may support memory performance.','Memory tests cause people to sleep.','Five hours is ideal for everyone.','Group B studied more effectively.'],0],
['Craft & Structure','The author calls the old railway station “a stubborn survivor among glass towers.”','What is the primary effect of this phrase?',['It emphasizes the station’s endurance.','It proves the station is unsafe.','It gives the station an exact age.','It shows the towers are abandoned.'],0],
['Standard English Conventions','The collection includes maps, letters, photographs ____ diaries.','Which choice completes the text?',['and','and,','; and',': and'],0],
['Expression of Ideas','Solar panels have become cheaper. Installation can still be expensive.','Which transition best emphasizes the contrast?',['However,','Similarly,','Therefore,','For instance,'],0],
['Craft & Structure','In context, “retain” most nearly means “to keep.”','Which option is closest in meaning?',['discard','preserve','borrow','measure'],1]
];
function makeRW(module,hard){
  const out=[];
  for(let i=0;i<27;i++){
    const q=rwSeed[i%rwSeed.length],choices=[...q[3]],base=q[4];let ans=base;
    if(hard&&i%5===0){choices.reverse();ans=3-base;}
    out.push({id:'rw'+module+'-'+i,domain:q[0],passage:q[1],prompt:q[2],choices,answer:ans,type:'mc'});
  }
  return out;
}
function makeMath(module,hard){
  const out=[];
  for(let i=0;i<22;i++){
    const boost=hard?2:0,a=2+(i%5)+boost,x=2+(i%7),b=3+(i%4),c=a*x+b;
    if(i%4===0) out.push({id:'m'+module+'-'+i,domain:'Algebra',passage:'',prompt:'If '+a+'x + '+b+' = '+c+', what is the value of x?',choices:[String(x-1),String(x),String(x+1),String(x+2)],answer:1,type:'mc'});
    else if(i%4===1){const r=2+(i%4);out.push({id:'m'+module+'-'+i,domain:'Geometry',passage:'',prompt:'A circle has radius '+r+'. Which expression gives its area?',choices:[r+'π',(2*r)+'π',(r*r)+'π',(2*r*r)+'π'],answer:2,type:'mc'});}
    else if(i%4===2){const n=12+i,d=3+(i%3);out.push({id:'m'+module+'-'+i,domain:'Algebra',passage:'',prompt:'Solve for x: '+d+'x = '+(n*d)+'. Enter your answer.',answerText:String(n),type:'spr'});}
    else{const s=2+(i%4),k=1+(i%5),xx=3+(i%3),yy=s*xx+k;out.push({id:'m'+module+'-'+i,domain:'Algebra',passage:'',prompt:'For y = '+s+'x + '+k+', what is y when x = '+xx+'?',choices:[String(yy-2),String(yy-1),String(yy),String(yy+2)],answer:2,type:'mc'});}
  }
  return out;
}
let state={},timerTick=null;
function startTest(){
  state={mode:document.querySelector('input[name="mode"]:checked')?.value||'practice',section:'rw',module:1,index:0,questions:makeRW(1,false),answers:{},marked:{},elapsed:0,timeLeft:32*60,rwCorrect:0,rwTotal:0,mathCorrect:0,mathTotal:0};
  $('exam').classList.add('active');document.body.style.overflow='hidden';startTimer();renderQuestion();
}
function moduleSeconds(){return state.section==='rw'?32*60:35*60}
function startTimer(){
  clearInterval(timerTick);updateTimer();
  timerTick=setInterval(()=>{
    if(state.mode==='practice'){state.elapsed++;return;}
    state.timeLeft--;updateTimer();
    if(state.timeLeft<=0){clearInterval(timerTick);submitModule(true);}
  },1000);
}
function updateTimer(){
  const base=moduleSeconds();
  const s=state.mode==='practice'?base-Math.min(state.elapsed,base-1):state.timeLeft;
  if($('timer')) $('timer').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
function renderQuestion(){
  const q=state.questions[state.index];
  $('sectionLabel').textContent=(state.section==='rw'?'Reading & Writing':'Math')+' — Module '+state.module;
  $('moduleSub').textContent='Question '+(state.index+1)+' of '+state.questions.length;
  $('qBadge').textContent=state.index+1;$('domainLabel').textContent=q.domain;
  $('passage').textContent=q.passage||'';$('passage').classList.toggle('hidden',!q.passage);
  $('questionPrompt').textContent=q.prompt;
  $('markBtn').textContent=state.marked[q.id]?'★ Marked for Review':'☆ Mark for Review';
  const a=$('answers'),spr=$('spr');a.innerHTML='';
  if(q.type==='mc'){
    spr.classList.add('hidden');a.classList.remove('hidden');
    ['A','B','C','D'].forEach((L,i)=>{
      const b=document.createElement('button');b.className='answer'+(state.answers[q.id]===i?' selected':'');
      b.innerHTML='<span class="letter">'+L+'</span><span>'+q.choices[i]+'</span>';
      b.onclick=()=>{state.answers[q.id]=i;renderQuestion();};a.appendChild(b);
    });
  }else{
    a.classList.add('hidden');spr.classList.remove('hidden');$('sprInput').value=state.answers[q.id]??'';
  }
  updateAnswered();
}
function saveSPR(){const q=state.questions[state.index];state.answers[q.id]=$('sprInput').value.trim();updateAnswered()}
function toggleMark(){const q=state.questions[state.index];state.marked[q.id]=!state.marked[q.id];renderQuestion()}
function prevQuestion(){if(state.index>0){state.index--;renderQuestion()}}
function nextQuestion(){if(state.index<state.questions.length-1){state.index++;renderQuestion()}else openReview()}
function updateAnswered(){const n=state.questions.filter(q=>state.answers[q.id]!==undefined&&state.answers[q.id]!=='').length;$('answeredCount').textContent=n+' of '+state.questions.length+' answered'}
function toggleNavigator(){$('navigator').classList.toggle('active');renderNavigator()}
function renderNavigator(){
  const g=$('navGrid');g.innerHTML='';
  state.questions.forEach((q,i)=>{
    const b=document.createElement('button');b.className='navQ';
    if(state.answers[q.id]!==undefined&&state.answers[q.id]!=='') b.classList.add('answered');
    if(state.marked[q.id]) b.classList.add('marked');
    b.textContent=i+1;b.onclick=()=>{state.index=i;$('navigator').classList.remove('active');renderQuestion();};g.appendChild(b);
  });
}
function openReview(){$('navigator').classList.remove('active');$('review').classList.add('active');renderReview()}
function closeReview(){$('review').classList.remove('active')}
function renderReview(){
  const g=$('reviewGrid');g.innerHTML='';
  state.questions.forEach((q,i)=>{
    const b=document.createElement('button'),ok=state.answers[q.id]!==undefined&&state.answers[q.id]!=='';
    b.className='reviewQ '+(ok?'ok':'blank');b.textContent=i+1;
    b.onclick=()=>{state.index=i;closeReview();renderQuestion();};g.appendChild(b);
  });
}
function gradeCurrent(){
  let correct=0;
  state.questions.forEach(q=>{
    const a=state.answers[q.id];
    if(q.type==='mc'&&a===q.answer) correct++;
    if(q.type==='spr'&&String(a??'').trim()===String(q.answerText).trim()) correct++;
  });
  return {correct,total:state.questions.length};
}
function submitModule(){
  closeReview();clearInterval(timerTick);const g=gradeCurrent();
  if(state.section==='rw'){state.rwCorrect+=g.correct;state.rwTotal+=g.total}else{state.mathCorrect+=g.correct;state.mathTotal+=g.total}
  if(state.module===1){
    const hard=g.correct/g.total>=.70;state.module=2;state.index=0;state.elapsed=0;state.timeLeft=moduleSeconds();
    state.questions=state.section==='rw'?makeRW(2,hard):makeMath(2,hard);startTimer();renderQuestion();return;
  }
  if(state.section==='rw'){$('exam').classList.remove('active');$('breakScreen').classList.add('active');}
  else finishTest();
}
function continueMath(){$('breakScreen').classList.remove('active');state.section='math';state.module=1;state.index=0;state.elapsed=0;state.timeLeft=35*60;state.questions=makeMath(1,false);$('exam').classList.add('active');startTimer();renderQuestion()}
function finishTest(){
  clearInterval(timerTick);$('exam').classList.remove('active');
  const rp=state.rwCorrect/Math.max(1,state.rwTotal),mp=state.mathCorrect/Math.max(1,state.mathTotal);
  const rw=Math.round((200+600*rp)/10)*10,math=Math.round((200+600*mp)/10)*10;
  $('totalScore').textContent=rw+math;$('rwScore').textContent=rw;$('mathScore').textContent=math;
  $('rwRaw').textContent=state.rwCorrect+'/'+state.rwTotal+' correct';$('mathRaw').textContent=state.mathCorrect+'/'+state.mathTotal+' correct';
  $('accuracy').textContent=Math.round((state.rwCorrect+state.mathCorrect)/(state.rwTotal+state.mathTotal)*100)+'%';
  $('results').classList.add('active');
}
function finishHome(){$('results').classList.remove('active');document.body.style.overflow='';showPage('home')}
function toggleExamTools(){$('examTools').classList.toggle('open')}
function showExamTool(id){
  document.querySelectorAll('.examToolPane').forEach(x=>x.classList.remove('active'));$('examTool-'+id).classList.add('active');
  document.querySelectorAll('[data-exam-tool]').forEach(b=>b.classList.toggle('active',b.dataset.examTool===id));
}
function examCalcMode(tab){
  $('examScience').classList.toggle('hidden',tab!=='science');$('examGraph').classList.toggle('hidden',tab!=='graph');
  if(tab==='graph') setTimeout(()=>plotGraph('examGraphCanvas','examGraphExpr'),30);
}

document.addEventListener('DOMContentLoaded',()=>{
  buildKeypad('keypad');
  buildKeypad('examKeypad','exam');
  const notes=$('notesArea');if(notes){notes.value=localStorage.getItem('sat_notes')||'';notes.addEventListener('input',()=>localStorage.setItem('sat_notes',notes.value));}
  updateProgress();plotGraph('graphCanvas','graphExpr');plotGraph('examGraphCanvas','examGraphExpr');
});
