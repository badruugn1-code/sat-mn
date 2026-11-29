
const $=id=>document.getElementById(id);
function showLayer(id){const el=$(id);if(!el)return;el.hidden=false;el.classList.add('active');}
function hideLayer(id){const el=$(id);if(!el)return;el.classList.remove('active');el.hidden=true;}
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
  if(typeof syncLearningProgress==='function') syncLearningProgress();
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
  ['navigator','review','breakScreen','results'].forEach(hideLayer);
  $('examTools').classList.remove('open');
  $('exam').hidden=false;$('exam').classList.add('active');document.body.style.overflow='hidden';startTimer();renderQuestion();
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
function toggleNavigator(){const el=$('navigator');const opening=el.hidden||!el.classList.contains('active');if(opening){showLayer('navigator');renderNavigator()}else hideLayer('navigator')}
function renderNavigator(){
  const g=$('navGrid');g.innerHTML='';
  state.questions.forEach((q,i)=>{
    const b=document.createElement('button');b.className='navQ';
    if(state.answers[q.id]!==undefined&&state.answers[q.id]!=='') b.classList.add('answered');
    if(state.marked[q.id]) b.classList.add('marked');
    b.textContent=i+1;b.onclick=()=>{state.index=i;hideLayer('navigator');renderQuestion();};g.appendChild(b);
  });
}
function openReview(){hideLayer('navigator');showLayer('review');renderReview()}
function closeReview(){hideLayer('review')}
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
  if(state.section==='rw'){$('exam').classList.remove('active');$('exam').hidden=true;showLayer('breakScreen');}
  else finishTest();
}
function continueMath(){hideLayer('breakScreen');state.section='math';state.module=1;state.index=0;state.elapsed=0;state.timeLeft=35*60;state.questions=makeMath(1,false);$('exam').hidden=false;$('exam').classList.add('active');startTimer();renderQuestion()}
function finishTest(){
  clearInterval(timerTick);$('exam').classList.remove('active');$('exam').hidden=true;$('examTools').classList.remove('open');
  const rp=state.rwCorrect/Math.max(1,state.rwTotal),mp=state.mathCorrect/Math.max(1,state.mathTotal);
  const rw=Math.round((200+600*rp)/10)*10,math=Math.round((200+600*mp)/10)*10;
  $('totalScore').textContent=rw+math;$('rwScore').textContent=rw;$('mathScore').textContent=math;
  $('rwRaw').textContent=state.rwCorrect+'/'+state.rwTotal+' correct';$('mathRaw').textContent=state.mathCorrect+'/'+state.mathTotal+' correct';
  const overallAccuracy=Math.round((state.rwCorrect+state.mathCorrect)/(state.rwTotal+state.mathTotal)*100);
  $('accuracy').textContent=overallAccuracy+'%';
  if(typeof saveTestResult==='function') saveTestResult({
    test_key:'mock_sat',
    test_title:'Mock SAT',
    difficulty:'adaptive',
    rw_correct:state.rwCorrect,
    rw_total:state.rwTotal,
    math_correct:state.mathCorrect,
    math_total:state.mathTotal,
    estimated_score:rw+math,
    accuracy:overallAccuracy
  });
  showLayer('results');document.body.style.overflow='hidden';
}
function finishHome(){hideLayer('results');document.body.style.overflow='';showPage('home')}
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


// ---------- Date-based SAT Test Packs ----------
const packData={
  easyPractice:{
    title:'Easy SAT Practice',
    subtitle:'Foundation • 18 questions • 22 minutes',
    minutes:22,
    level:'easy',
    questions:[
      {s:'R&W',d:'Craft & Structure',p:'Because clean drinking water was scarce in the region, residents carefully limited how much they used each day.',q:'As used in the text, “scarce” most nearly means:',c:['expensive','limited','polluted','unnecessary'],a:1,e:'“Scarce” means limited or not available in large amounts.'},
      {s:'R&W',d:'Information & Ideas',p:'A school added more tables to its cafeteria. After the change, more students were able to sit during lunch.',q:'Which conclusion is best supported?',c:['The additional tables increased available seating.','Students stopped eating lunch.','The cafeteria became smaller.','Every student preferred the new tables.'],a:0,e:'The text directly connects more tables with more students being able to sit.'},
      {s:'R&W',d:'Expression of Ideas',p:'Nara practiced typing for twenty minutes each day. ____ her typing speed increased over the next month.',q:'Which transition best completes the text?',c:['As a result,','In contrast,','For example,','Meanwhile,'],a:0,e:'The increased speed is a result of the daily practice.'},
      {s:'R&W',d:'Standard English Conventions',p:'The group of students ____ ready to begin the experiment.',q:'Which choice completes the sentence correctly?',c:['are','were','is','be'],a:2,e:'The subject is “group,” which is singular, so “is” is correct.'},
      {s:'R&W',d:'Standard English Conventions',p:'After the rain stopped ____ the players returned to the field.',q:'Which punctuation correctly completes the sentence?',c:['stopped,','stopped;','stopped:','stopped'],a:0,e:'An introductory dependent clause is followed by a comma.'},
      {s:'R&W',d:'Expression of Ideas',p:'Notes: • The library opened in 1924. • It still serves the community today.',q:'Which sentence best uses the notes?',c:['The library, which opened in 1924, continues to serve the community today.','Libraries contain books.','The community was founded in 1924.','The library closed many years ago.'],a:0,e:'Choice A accurately combines both notes into one clear sentence.'},
      {s:'Math',d:'Algebra',q:'If 3x + 2 = 14, what is x?',c:['3','4','5','6'],a:1,e:'3x=12, so x=4.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'What is 20% of 150?',c:['20','25','30','35'],a:2,e:'0.20 × 150 = 30.'},
      {s:'Math',d:'Algebra',q:'What is the slope of the line y = 2x + 5?',c:['2','5','−2','−5'],a:0,e:'In y=mx+b, m is the slope. Here m=2.'},
      {s:'Math',d:'Geometry',q:'A triangle has base 10 and height 6. What is its area?',c:['16','30','60','120'],a:1,e:'Area = 1/2 × base × height = 1/2 × 10 × 6 = 30.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'Three notebooks cost $12. At the same rate, how much does one notebook cost?',c:['$3','$4','$6','$9'],a:1,e:'12 ÷ 3 = 4 dollars per notebook.'},
      {s:'Math',d:'Algebra',q:'Solve 7x = 56. Enter x.',t:'spr',at:'8',e:'Divide both sides by 7: x=8.'},
      {s:'R&W',d:'Information & Ideas',p:'A neighborhood planted 120 new trees. Two years later, summer shade coverage had increased in several streets.',q:'Which conclusion is best supported?',c:['The new trees may have increased shade coverage.','Every street became cooler by the same amount.','All trees survived for two years.','The neighborhood removed old trees.'],a:0,e:'The passage supports a cautious link between the tree planting and increased shade.'},
      {s:'R&W',d:'Craft & Structure',p:'The teacher described the instructions as concise because they included only the most necessary information.',q:'As used in the text, “concise” most nearly means:',c:['brief','confusing','detailed','incorrect'],a:0,e:'Concise means brief and clear without unnecessary detail.'},
      {s:'R&W',d:'Standard English Conventions',p:'Lena packed a notebook, two pencils ____ a calculator.',q:'Which choice correctly completes the list?',c:['and','and,','; and',': and'],a:0,e:'A simple list uses “and” before the final item.'},
      {s:'Math',d:'Algebra',q:'If y = 4x + 1, what is y when x = 3?',c:['10','12','13','15'],a:2,e:'4(3)+1=13.'},
      {s:'Math',d:'Geometry',q:'A rectangle has length 9 and width 5. What is its perimeter?',c:['14','28','45','50'],a:1,e:'Perimeter = 2(9+5)=28.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A class has 30 students, and 18 are present. What percent are present?',t:'spr',at:'60',e:'18/30=0.60, so 60% are present.'}
    ]
  },
  mediumPractice:{
    title:'Medium SAT Practice',
    subtitle:'SAT Level • 18 questions • 27 minutes',
    minutes:27,
    level:'medium',
    questions:[
      {s:'R&W',d:'Information & Ideas',p:'Researchers tested two study methods. Students using spaced review remembered more terms after three weeks than students who studied the same terms in a single session.',q:'Which inference is best supported?',c:['Spaced review may improve long-term retention.','Single-session study never works.','All students should study exactly three weeks.','The spaced-review group studied fewer terms.'],a:0,e:'The evidence supports a cautious conclusion that spaced review may help retention over time.'},
      {s:'R&W',d:'Craft & Structure',p:'The new cooling system was designed to mitigate the risk of overheating during long periods of operation.',q:'As used in the text, “mitigate” most nearly means:',c:['measure','increase','reduce','predict'],a:2,e:'To mitigate a risk means to reduce its severity or likelihood.'},
      {s:'R&W',d:'Expression of Ideas',p:'The first prototype was inexpensive to produce. ____ it was too fragile for repeated use.',q:'Which transition best completes the text?',c:['Similarly,','However,','Therefore,','For example,'],a:1,e:'The second sentence contrasts with the positive point in the first.'},
      {s:'R&W',d:'Standard English Conventions',p:'The first trial failed to produce a clear pattern ____ the second trial produced consistent results.',q:'Which choice correctly completes the sentence?',c:[', however,','; however,',': however,',' however'],a:1,e:'Two independent clauses can be joined by a semicolon before “however,” followed by a comma.'},
      {s:'R&W',d:'Expression of Ideas',p:'Notes: • The species lives in deserts, grasslands, and coastal areas. • The student wants to emphasize the species’ adaptability.',q:'Which sentence best accomplishes the goal?',c:['The species lives in several very different habitats, demonstrating its adaptability.','Deserts are dry places.','Grasslands contain many grasses.','Coastal areas are close to oceans.'],a:0,e:'Choice A uses all the relevant notes to emphasize adaptability.'},
      {s:'R&W',d:'Information & Ideas',p:'A graph shows average battery life increasing from 9 hours for Model A to 12 hours for Model B.',q:'Which claim is most directly supported?',c:['Model B had 3 more hours of average battery life than Model A.','Model B cost less than Model A.','Model A charged faster.','Both models lasted the same amount of time.'],a:0,e:'12−9=3 hours; the other claims are not shown by the data.'},
      {s:'Math',d:'Algebra',q:'The lines y = 2x + 1 and y = −x + 10 intersect at a point. What is the x-coordinate of that point?',c:['2','3','4','5'],a:1,e:'Set 2x+1=−x+10. Then 3x=9, so x=3.'},
      {s:'Math',d:'Advanced Math',q:'What are the solutions to x² − 9x + 20 = 0?',c:['4 and 5','−4 and −5','2 and 10','1 and 20'],a:0,e:'x²−9x+20=(x−4)(x−5), so x=4 or x=5.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A value increases from 80 to 100. What is the percent increase?',c:['20%','25%','30%','40%'],a:1,e:'Increase=20. 20/80=0.25, so the percent increase is 25%.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A population of 200 increases by 5% in one year. What is the new population?',c:['205','210','215','220'],a:1,e:'5% of 200 is 10, so the new population is 210.'},
      {s:'Math',d:'Geometry',q:'Two similar triangles have corresponding side lengths 4 and 10. If another side of the smaller triangle is 6, what is the corresponding side of the larger triangle?',c:['12','15','16','18'],a:1,e:'Scale factor=10/4=2.5. Then 6×2.5=15.'},
      {s:'Math',d:'Algebra',q:'Solve 2(x − 3) + 5 = 17. Enter x.',t:'spr',at:'9',e:'2x−6+5=17 → 2x−1=17 → 2x=18 → x=9.'},
      {s:'R&W',d:'Information & Ideas',p:'A study found that students who reviewed material in several shorter sessions scored higher on average than students who studied for one long session.',q:'Which conclusion is best supported?',c:['Multiple shorter review sessions may be associated with better performance.','One long session always causes low scores.','The two groups studied different subjects.','All students should study for the same amount of time.'],a:0,e:'The safest conclusion is an association between spaced review and higher average performance.'},
      {s:'R&W',d:'Craft & Structure',p:'The author describes the new software as robust, noting that it continued to work reliably under heavy demand.',q:'As used in the text, “robust” most nearly means:',c:['expensive','reliable','temporary','complex'],a:1,e:'The context explains that the software remains reliable under heavy demand.'},
      {s:'R&W',d:'Standard English Conventions',p:'The project was completed on time ____ the team had faced several delays earlier in the month.',q:'Which choice best completes the sentence?',c:['although','because','therefore','for example'],a:0,e:'“Although” correctly signals contrast between delays and on-time completion.'},
      {s:'Math',d:'Advanced Math',q:'If x² + 6x + 9 = 0, what is x?',c:['−9','−6','−3','3'],a:2,e:'x²+6x+9=(x+3)², so x=−3.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A car travels 180 miles in 3 hours at a constant rate. How far will it travel in 5 hours?',c:['240','270','300','360'],a:2,e:'Rate=180/3=60 miles per hour. In 5 hours: 60×5=300.'},
      {s:'Math',d:'Geometry',q:'A right triangle has hypotenuse 13 and one leg 5. What is the other leg?',t:'spr',at:'12',e:'Using a²+b²=c²: 5²+b²=13² → b²=144 → b=12.'}
    ]
  },
  hardPractice:{
    title:'Hard SAT Practice',
    subtitle:'Challenge • 18 questions • 33 minutes',
    minutes:33,
    level:'hard',
    questions:[
      {s:'R&W',d:'Craft & Structure',p:'Although the report praised the program’s early results, its conclusion was qualified: the authors noted that the sample was small and that longer-term data were unavailable.',q:'As used in the text, “qualified” most nearly means:',c:['made less absolute by limitations','certified as correct','made more enthusiastic','rewritten in simpler language'],a:0,e:'Here “qualified” means the conclusion was limited or made less absolute by caveats.'},
      {s:'R&W',d:'Information & Ideas',p:'Study 1 found that participants who walked before a task performed better on average. Study 2 found no performance difference but used a much smaller sample.',q:'Which statement best integrates the findings?',c:['The studies provide mixed evidence, and the smaller sample in Study 2 may limit how confidently its result can be generalized.','Both studies prove walking always improves performance.','Study 2 disproves Study 1 completely.','Sample size is irrelevant when studies disagree.'],a:0,e:'The best synthesis acknowledges the conflicting findings and the sample-size limitation without overstating either study.'},
      {s:'R&W',d:'Standard English Conventions',p:'The committee considered three options: expanding the current building, moving to a larger site, and ____ a second location.',q:'Which choice completes the sentence so that the items are parallel?',c:['to open','opening','opened','it would open'],a:1,e:'The list uses gerunds: expanding, moving, and opening.'},
      {s:'R&W',d:'Standard English Conventions',p:'The device performed well in laboratory tests ____ whether it will remain reliable under extreme field conditions is still uncertain.',q:'Which choice correctly completes the sentence?',c:[', however,','; however,',', although',': however'],a:1,e:'The sentence contains two independent clauses. “; however,” correctly joins them.'},
      {s:'R&W',d:'Expression of Ideas',p:'Notes: • The 1998 telescope survey covered 12 square degrees. • A 2024 survey covered the same region at much higher resolution. • The student wants to emphasize technological improvement rather than area covered.',q:'Which sentence best uses the notes?',c:['Although both surveys covered the same region, the 2024 survey produced much higher-resolution observations, highlighting advances in telescope technology.','The 1998 survey covered 12 square degrees.','Both surveys examined the same region.','The 2024 survey took place after the 1998 survey.'],a:0,e:'Choice A directly uses the unchanged area to highlight the improvement in resolution and technology.'},
      {s:'R&W',d:'Information & Ideas',p:'A company reports that defects fell from 4.0% to 2.8% after a process change. Production volume also increased by 30% during the same period.',q:'Which claim is most defensible?',c:['The defect rate decreased after the process change, but the data alone do not establish that the process change caused the decrease.','The process change definitely caused all of the decrease.','The number of defective items must have decreased by 30%.','Production volume and defect rate are identical measures.'],a:0,e:'The data show a lower defect rate, but observational before/after data alone do not prove causation.'},
      {s:'Math',d:'Advanced Math',q:'For positive k, the equation x² − kx + 16 = 0 has exactly one real solution. What is k?',c:['4','8','16','32'],a:1,e:'Exactly one real solution means discriminant=0: k²−64=0. Since k is positive, k=8.'},
      {s:'Math',d:'Advanced Math',q:'The graphs y = x² − 5x + 4 and y = 0 intersect at two points. What is the sum of the x-coordinates of those points?',c:['1','4','5','9'],a:2,e:'x²−5x+4=(x−1)(x−4), so the roots are 1 and 4; their sum is 5.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A quantity is modeled by P(t)=500(1.08)^t, where t is years. What is P(2)?',c:['540','580','583.2','608'],a:2,e:'500(1.08)²=500(1.1664)=583.2.'},
      {s:'Math',d:'Geometry',q:'The equation (x − 3)² + (y + 2)² = 49 represents a circle. What is its radius?',c:['3','7','14','49'],a:1,e:'Circle form is (x−h)²+(y−k)²=r². Here r²=49, so r=7.'},
      {s:'Math',d:'Advanced Math',q:'If f(x)=2x+3 and g(x)=x², what is g(f(2))?',c:['25','35','49','64'],a:2,e:'f(2)=7, then g(7)=7²=49.'},
      {s:'Math',d:'Algebra',q:'If 3/(x − 1) = 6 and x ≠ 1, what is x? Enter your answer.',t:'spr',at:'1.5',e:'3=6(x−1) → 0.5=x−1 → x=1.5.'},
      {s:'R&W',d:'Information & Ideas',p:'One experiment found a strong effect, but a later replication with a larger and more diverse sample found a much smaller effect.',q:'Which interpretation is most reasonable?',c:['The original effect may have been overestimated.','The replication proves the original study was fraudulent.','Larger samples always produce smaller effects.','The two studies must have measured different variables.'],a:0,e:'A smaller effect in a larger replication can reasonably suggest the original estimate was too large, without implying misconduct.'},
      {s:'R&W',d:'Craft & Structure',p:'The historian characterizes the reform as incremental rather than revolutionary.',q:'What contrast does “incremental” establish?',c:['Gradual change versus sudden change','Economic change versus social change','Successful change versus failed change','Legal change versus illegal change'],a:0,e:'Incremental change happens gradually in small steps, unlike revolutionary change.'},
      {s:'R&W',d:'Expression of Ideas',p:'Notes: • A 2010 sensor recorded data every 10 minutes. • A 2025 sensor recorded data every 10 seconds. • The student wants to emphasize improved temporal resolution.',q:'Which sentence best accomplishes the goal?',c:['The 2025 sensor collected measurements far more frequently than the 2010 sensor, providing much finer temporal resolution.','Both sensors recorded data.','The 2010 sensor was used before the 2025 sensor.','Sensors can measure many things.'],a:0,e:'Choice A directly connects the higher measurement frequency to improved temporal resolution.'},
      {s:'Math',d:'Advanced Math',q:'For what value of k does x² + kx + 9 = 0 have exactly one real solution, assuming k is positive?',c:['3','6','9','18'],a:1,e:'Exactly one real solution means discriminant=0: k²−36=0. With k positive, k=6.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A population grows by 12% and then decreases by 12%. Compared with the original population, the final population is:',c:['the same','1.44% lower','12% lower','24% lower'],a:1,e:'1.12×0.88=0.9856, so the final value is 98.56% of the original, or 1.44% lower.'},
      {s:'Math',d:'Advanced Math',q:'If f(x)=x²−2x and f(a)=15, with a>0, what is a?',t:'spr',at:'5',e:'a²−2a=15 → a²−2a−15=0 → (a−5)(a+3)=0. Since a>0, a=5.'}
    ]
  },
  archive2025:{
    title:'2025 Digital SAT Review',
    subtitle:'Archive-style practice • 12 questions • 18 minutes',
    questions:[
      {s:'R&W',d:'Craft & Structure',p:'The researcher called the result “tentative,” explaining that more data would be needed before drawing a firm conclusion.',q:'As used in the text, “tentative” most nearly means:',c:['final','uncertain','obvious','unrelated'],a:1,e:'“Tentative” means not yet certain or final.'},
      {s:'R&W',d:'Information & Ideas',p:'A school extended library hours from 6 p.m. to 9 p.m. During the next month, evening attendance increased by 42 percent.',q:'Which conclusion is best supported?',c:['Longer hours may have increased evening library use.','All students prefer studying at night.','The library reduced its services.','Attendance fell after the change.'],a:0,e:'The evidence directly connects longer hours with higher evening attendance.'},
      {s:'R&W',d:'Standard English Conventions',p:'The experiment was inexpensive ____ it produced useful results.',q:'Which choice correctly completes the sentence?',c:['but','but,','; but',': but'],a:0,e:'A coordinating conjunction can join the two ideas here without extra punctuation in this structure.'},
      {s:'R&W',d:'Expression of Ideas',p:'The first design was durable but heavy. The second used a lighter material and kept the same strength.',q:'Which transition best begins the second sentence?',c:['For example,','In contrast,','As a result,','Similarly,'],a:1,e:'The second design contrasts with the first by being lighter.'},
      {s:'R&W',d:'Information & Ideas',p:'Plants grown under blue light averaged 18 cm in height, while plants under red light averaged 14 cm.',q:'Which statement is supported by the data?',c:['The blue-light group was taller on average.','Red light prevented all growth.','Both groups had identical heights.','Blue light doubled plant height.'],a:0,e:'18 cm is greater than 14 cm; the other claims go beyond the data.'},
      {s:'R&W',d:'Craft & Structure',p:'The author describes the old theater as “a memory preserved in brick and velvet.”',q:'What is the main effect of this phrase?',c:['It emphasizes the theater’s historical character.','It proves the theater is unsafe.','It gives exact construction costs.','It shows the theater is new.'],a:0,e:'The metaphor highlights history and preservation.'},
      {s:'Math',d:'Algebra',q:'If 4x + 7 = 31, what is x?',c:['4','5','6','7'],a:2,e:'4x=24, so x=6.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A jacket priced at $80 is discounted by 25%. What is the sale price?',c:['$20','$55','$60','$65'],a:2,e:'25% of 80 is 20, so 80−20=60.'},
      {s:'Math',d:'Advanced Math',q:'What are the solutions to x² − 7x + 12 = 0?',c:['3 and 4','−3 and −4','2 and 6','1 and 12'],a:0,e:'x²−7x+12=(x−3)(x−4).'},
      {s:'Math',d:'Geometry',q:'A circle has radius 5. What is its area?',c:['10π','20π','25π','50π'],a:2,e:'Area = πr² = 25π.'},
      {s:'Math',d:'Algebra',q:'For y = 3x + 2, what is y when x = 4?',c:['10','12','14','16'],a:2,e:'3(4)+2=14.'},
      {s:'Math',d:'Algebra',q:'Solve 6x = 54. Enter x.',t:'spr',at:'9',e:'Divide both sides by 6: x=9.'}
    ]
  },
  dec2026:{
    title:'December 5, 2026 Prep Pack',
    subtitle:'Final mixed practice • 12 questions • 18 minutes',
    questions:[
      {s:'R&W',d:'Standard English Conventions',p:'The scientist reviewed the data twice ____ she wanted to confirm the pattern.',q:'Which choice best completes the sentence?',c:['because','however','therefore,','for example,'],a:0,e:'“Because” correctly gives the reason for reviewing the data.'},
      {s:'R&W',d:'Craft & Structure',p:'The new policy was described as “pragmatic” because it focused on solutions that could be implemented immediately.',q:'“Pragmatic” most nearly means:',c:['theoretical','practical','temporary','controversial'],a:1,e:'Pragmatic means practical and focused on workable solutions.'},
      {s:'R&W',d:'Expression of Ideas',p:'The city added protected bike lanes. ____ bicycle commuting increased the following year.',q:'Which transition best fits?',c:['As a result,','In contrast,','For instance,','Meanwhile,'],a:0,e:'The second sentence describes a possible result of the first.'},
      {s:'R&W',d:'Information & Ideas',p:'A survey found that 68% of respondents preferred digital tickets, 21% preferred paper tickets, and 11% had no preference.',q:'Which claim is supported?',c:['A majority preferred digital tickets.','Paper tickets were the majority choice.','No option received more than half.','Exactly half preferred digital tickets.'],a:0,e:'68% is more than half.'},
      {s:'R&W',d:'Standard English Conventions',p:'The museum’s newest exhibit includes paintings, photographs ____ sculptures.',q:'Which choice completes the list?',c:['and','and,','; and',': and'],a:0,e:'A simple series uses “and” before the final item.'},
      {s:'R&W',d:'Information & Ideas',p:'In a study, students who used spaced review remembered more vocabulary after two weeks than students who studied all words in one session.',q:'Which inference is most reasonable?',c:['Spaced review may improve long-term retention.','One-session study always fails.','Vocabulary cannot be learned quickly.','All students studied for equal time.'],a:0,e:'The data supports a cautious claim that spaced review may help retention.'},
      {s:'Math',d:'Algebra',q:'If 5x − 8 = 27, what is x?',c:['5','6','7','8'],a:2,e:'5x=35, so x=7.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A quantity increases from 120 to 150. What is the percent increase?',c:['20%','25%','30%','35%'],a:1,e:'Increase is 30; 30/120=0.25=25%.'},
      {s:'Math',d:'Advanced Math',q:'Which expression is equivalent to x² + 8x + 16?',c:['(x+4)²','(x−4)²','(x+8)(x+2)','x(x+16)'],a:0,e:'x²+8x+16 is a perfect square: (x+4)².'},
      {s:'Math',d:'Geometry',q:'A right triangle has legs 6 and 8. What is the hypotenuse?',c:['9','10','12','14'],a:1,e:'6²+8²=36+64=100, so hypotenuse=10.'},
      {s:'Math',d:'Algebra',q:'The line y = −2x + 9 has what slope?',c:['−2','2','9','−9'],a:0,e:'In y=mx+b, m is the slope. Here m=−2.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A store sells 3 notebooks for $12. At the same rate, how much do 8 notebooks cost?',t:'spr',at:'32',e:'Each notebook costs $4, so 8 cost $32.'}
    ]
  },
  mar2027:{
    title:'March 6, 2027 Prep Pack',
    subtitle:'Spring mixed practice • 12 questions • 18 minutes',
    questions:[
      {s:'R&W',d:'Information & Ideas',p:'Researchers observed that a bird species began nesting earlier in years with warmer spring temperatures.',q:'Which conclusion is best supported?',c:['Warmer springs may be associated with earlier nesting.','All birds nest at the same time.','Temperature is the only factor affecting nesting.','Cold weather causes extinction.'],a:0,e:'The evidence supports an association, not a stronger causal claim.'},
      {s:'R&W',d:'Craft & Structure',p:'The critic described the novel’s ending as “ambiguous.”',q:'“Ambiguous” most nearly means:',c:['unclear or open to more than one interpretation','completely predictable','historically accurate','humorous'],a:0,e:'Ambiguous means unclear or having multiple possible meanings.'},
      {s:'R&W',d:'Expression of Ideas',p:'The first trial produced inconsistent results. ____ the researchers revised the procedure before the second trial.',q:'Which transition best fits?',c:['Consequently,','Likewise,','Nevertheless,','For example,'],a:0,e:'Revising the procedure is a consequence of inconsistent results.'},
      {s:'R&W',d:'Standard English Conventions',p:'After finishing the survey ____ the team analyzed the responses.',q:'Which punctuation is correct?',c:['survey,','survey;','survey:','survey'],a:0,e:'An introductory phrase is followed by a comma.'},
      {s:'R&W',d:'Information & Ideas',p:'A chart shows monthly water use dropping from 9,000 liters in June to 6,300 liters in September.',q:'Which statement accurately describes the trend?',c:['Water use decreased over the period.','Water use increased every month.','Water use stayed constant.','September use was greater than June use.'],a:0,e:'The values decrease from 9,000 to 6,300.'},
      {s:'R&W',d:'Craft & Structure',p:'The author includes a quote from a climate scientist after presenting temperature data.',q:'What is the most likely purpose of the quotation?',c:['To provide expert interpretation','To introduce an unrelated story','To contradict all earlier data','To give a fictional example'],a:0,e:'An expert quote commonly adds interpretation or authority.'},
      {s:'Math',d:'Algebra',q:'If 3(x + 4) = 27, what is x?',c:['3','5','7','9'],a:1,e:'x+4=9, so x=5.'},
      {s:'Math',d:'Advanced Math',q:'For f(x)=x²−4x+1, what is f(3)?',c:['−2','−1','1','4'],a:0,e:'9−12+1=−2.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'In a class, 18 of 24 students completed a survey. What percent completed it?',c:['60%','70%','75%','80%'],a:2,e:'18/24=0.75=75%.'},
      {s:'Math',d:'Geometry',q:'A rectangle has length 12 and width 7. What is its area?',c:['19','38','72','84'],a:3,e:'Area=12×7=84.'},
      {s:'Math',d:'Advanced Math',q:'If x² = 49 and x is positive, what is x?',c:['−7','0','7','49'],a:2,e:'The positive square root of 49 is 7.'},
      {s:'Math',d:'Algebra',q:'Solve 4x + 5 = 45. Enter x.',t:'spr',at:'10',e:'4x=40, so x=10.'}
    ]
  },
  may2027:{
    title:'May 1, 2027 Prep Pack',
    subtitle:'Late-spring mixed practice • 12 questions • 18 minutes',
    questions:[
      {s:'R&W',d:'Information & Ideas',p:'A company reduced the weight of its packaging by 15% while shipping the same number of products.',q:'Which claim is supported?',c:['The company used less packaging material per product on average.','The company shipped fewer products.','Packaging weight increased.','The company stopped using packaging.'],a:0,e:'The number of products stayed the same while packaging weight fell.'},
      {s:'R&W',d:'Expression of Ideas',p:'The device is more energy efficient than the previous model. ____ it has a longer battery life.',q:'Which transition best fits?',c:['Additionally,','In contrast,','Nevertheless,','For example,'],a:0,e:'The second sentence adds another benefit.'},
      {s:'R&W',d:'Standard English Conventions',p:'Neither the coach nor the players ____ ready to leave.',q:'Which verb is correct?',c:['was','were','is','be'],a:1,e:'With “neither...nor,” the verb agrees with the nearer plural subject “players.”'},
      {s:'R&W',d:'Craft & Structure',p:'The historian calls the discovery “a turning point” in the field.',q:'What does “turning point” suggest?',c:['A major change in direction or understanding','A minor spelling correction','A literal road intersection','A temporary delay'],a:0,e:'A turning point is an important moment of change.'},
      {s:'R&W',d:'Information & Ideas',p:'A trial found that seedlings receiving 8 hours of light grew an average of 2 cm more than seedlings receiving 4 hours.',q:'Which finding most directly supports the claim that more light promoted growth?',c:['The 8-hour group grew 2 cm more on average.','The pots were the same size.','The lamps were the same brand.','The 4-hour group used less electricity.'],a:0,e:'The height difference directly addresses growth.'},
      {s:'R&W',d:'Expression of Ideas',p:'The student wants to emphasize adaptability. Her notes say the species lives in deserts, grasslands, and coastal areas.',q:'Which sentence best uses the notes?',c:['The species occupies several very different habitats, demonstrating its adaptability.','Deserts receive little rain.','Grasslands contain many grasses.','Coastal areas are near oceans.'],a:0,e:'This sentence synthesizes the habitats to support adaptability.'},
      {s:'Math',d:'Algebra',q:'If y = 4x − 3, what is y when x = 5?',c:['14','17','20','23'],a:1,e:'4(5)−3=17.'},
      {s:'Math',d:'Advanced Math',q:'What are the zeros of x² − 9?',c:['−9 and 9','−3 and 3','0 and 9','3 only'],a:1,e:'x²−9=(x−3)(x+3).'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A $50 item is increased in price by 12%. What is the new price?',c:['$54','$55','$56','$62'],a:2,e:'12% of 50 is 6, so the new price is 56.'},
      {s:'Math',d:'Geometry',q:'A circle has diameter 14. What is its radius?',c:['7','14','28','49'],a:0,e:'Radius is half the diameter: 7.'},
      {s:'Math',d:'Algebra',q:'Two lines are y = x + 4 and y = −x + 10. What is the x-coordinate of their intersection?',c:['2','3','4','7'],a:1,e:'Set x+4=−x+10 → 2x=6 → x=3.'},
      {s:'Math',d:'Problem-Solving & Data Analysis',q:'A recipe uses 2.5 cups of flour for 5 servings. How many cups are needed for 12 servings?',t:'spr',at:'6',e:'2.5/5=0.5 cup per serving; 12×0.5=6.'}
    ]
  }
};

let packState=null,packTick=null;

function startPack(id){
  const pack=packData[id];if(!pack)return;
  hideLayer('packResults');if($('packDesmosPanel'))$('packDesmosPanel').hidden=true;
  packState={id,title:pack.title,questions:pack.questions,index:0,answers:{},time:(pack.minutes||18)*60,level:pack.level||'mixed'};
  $('packTitle').textContent=pack.title;$('packRunner').hidden=false;$('packRunner').classList.add('active');document.body.style.overflow='hidden';
  clearInterval(packTick);updatePackTimer();packTick=setInterval(()=>{packState.time--;updatePackTimer();if(packState.time<=0){finishPack();}},1000);
  renderPackQuestion();
}
function updatePackTimer(){
  if(!packState)return;
  $('packTimer').textContent=String(Math.floor(packState.time/60)).padStart(2,'0')+':'+String(packState.time%60).padStart(2,'0');
}
function renderPackQuestion(){
  const q=packState.questions[packState.index];
  $('packSub').textContent='Question '+(packState.index+1)+' of '+packState.questions.length;
  $('packSection').textContent=q.s==='R&W'?'Reading & Writing':'Math';$('packDomain').textContent=q.d;
  $('packPassage').textContent=q.p||'';$('packPassage').classList.toggle('hidden',!q.p);
  $('packPrompt').textContent=q.q;$('packExplanation').classList.add('hidden');
  const a=$('packAnswers'),spr=$('packSpr');a.innerHTML='';
  if(q.t==='spr'){
    a.classList.add('hidden');spr.classList.remove('hidden');$('packSprInput').value=packState.answers[packState.index]??'';
  }else{
    a.classList.remove('hidden');spr.classList.add('hidden');
    ['A','B','C','D'].forEach((L,i)=>{
      const b=document.createElement('button');b.className='answer'+(packState.answers[packState.index]===i?' selected':'');
      b.innerHTML='<span class="letter">'+L+'</span><span>'+q.c[i]+'</span>';
      b.onclick=()=>{packState.answers[packState.index]=i;renderPackQuestion();};a.appendChild(b);
    });
  }
  const n=Object.values(packState.answers).filter(v=>v!==undefined&&v!=='').length;
  $('packProgress').textContent=n+' / '+packState.questions.length+' answered';
}
function savePackSpr(){packState.answers[packState.index]=$('packSprInput').value.trim();renderPackProgressOnly()}
function renderPackProgressOnly(){const n=Object.values(packState.answers).filter(v=>v!==undefined&&v!=='').length;$('packProgress').textContent=n+' / '+packState.questions.length+' answered'}
function prevPackQuestion(){if(packState&&packState.index>0){packState.index--;renderPackQuestion()}}
function nextPackQuestion(){if(!packState)return;if(packState.index<packState.questions.length-1){packState.index++;renderPackQuestion()}else finishPack()}
function togglePackDesmos(){const p=$('packDesmosPanel');if(!p)return;p.hidden=!p.hidden;if(!p.hidden)setTimeout(()=>plotGraph('packGraphCanvas','packGraphExpr'),30)}
function exitPack(){clearInterval(packTick);$('packRunner').classList.remove('active');$('packRunner').hidden=true;if($('packDesmosPanel'))$('packDesmosPanel').hidden=true;document.body.style.overflow='';packState=null}
function finishPack(){
  if(!packState)return;clearInterval(packTick);
  let rwC=0,rwT=0,mC=0,mT=0,correct=0;
  packState.questions.forEach((q,i)=>{
    const val=packState.answers[i];const ok=q.t==='spr'?String(val??'').trim()===String(q.at).trim():val===q.a;
    if(q.s==='R&W'){rwT++;if(ok)rwC++;}else{mT++;if(ok)mC++;}if(ok)correct++;
  });
  $('packRunner').classList.remove('active');$('packRunner').hidden=true;if($('packDesmosPanel'))$('packDesmosPanel').hidden=true;showLayer('packResults');
  $('packScore').textContent=correct+' / '+packState.questions.length;
  $('packResultTitle').textContent=packState.title;$('packRW').textContent=rwC+' / '+rwT;$('packMath').textContent=mC+' / '+mT;
  const packAccuracy=Math.round(correct/packState.questions.length*100);
  $('packAccuracy').textContent=packAccuracy+'%';
  if(typeof saveTestResult==='function') saveTestResult({
    test_key:packState.id,
    test_title:packState.title,
    difficulty:packState.level,
    rw_correct:rwC,
    rw_total:rwT,
    math_correct:mC,
    math_total:mT,
    estimated_score:null,
    accuracy:packAccuracy
  });
  const list=$('packReviewList');list.innerHTML='';
  packState.questions.forEach((q,i)=>{
    const val=packState.answers[i];const ok=q.t==='spr'?String(val??'').trim()===String(q.at).trim():val===q.a;
    const d=document.createElement('div');d.className='packReviewItem '+(ok?'correct':'wrong');
    const correctText=q.t==='spr'?q.at:q.c[q.a];
    let yours='No answer';
    if(val!==undefined&&val!=='') yours=q.t==='spr'?String(val):q.c[val];
    d.innerHTML='<div class="packReviewHead"><b>Q'+(i+1)+' • '+q.d+'</b><span>'+(ok?'✓ Correct':'✕ Review')+'</span></div>'+
      '<p>'+q.q+'</p><small>Your answer: '+yours+'</small><small>Correct: '+correctText+'</small><div class="packWhy">'+q.e+'</div>';
    list.appendChild(d);
  });
}
function closePackResults(){hideLayer('packResults');document.body.style.overflow='';showPage('packs');packState=null}
