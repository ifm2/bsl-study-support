'use strict';
(() => {
 const skills = [
  ['Animals',6],['Weather',3],['Clothes',9],['Colours',6],['Food & Drink',11],
  ['Holidays',3],['Fingerspelling (Names)',0],['Fingerspelling (Places)',0],
  ['Home',12],['Travel',7],['Work',13],['Hobbies',12],
  ['Explain a Sign',0],['NMF (Non Manual Feature)',13],['Use Placement',13],
  ['Numbers (Money)',2],['Numbers (Age)',1],['Numbers (Time)',2],
  ['Feelings (Positive)',3],['Feelings (Negative)',3],['Family',8],
  ['Days of Week',4],['Months',4],['Classifier (shape / size with hands)',13],
  ...['What','Why','How','When','Who','Where','Which'].map(word=>['Questions ('+word+')',1])
 ];
 const questionWords=['What','Why','How','When','Who','Where','Which'];
 const skillEmojis={
  'Animals':'🐾','Weather':'🌤️','Clothes':'👕','Colours':'🎨','Food & Drink':'🍽️',
  'Holidays':'🏖️','Fingerspelling (Names)':'🔤','Fingerspelling (Places)':'🔤',
  'Home':'🏠','Travel':'🚆','Work':'💼','Hobbies':'⚽','Explain a Sign':'💡',
  'NMF (Non Manual Feature)':'😐','Use Placement':'👉','Numbers (Money)':'💷',
  'Numbers (Age)':'🎂','Numbers (Time)':'⏰','Feelings (Positive)':'😊',
  'Feelings (Negative)':'🙁','Family':'👪','Days of Week':'📅','Months':'🗓️',
  'Classifier (shape / size with hands)':'🖐️'
 };
 const questionSkillLabels=questionWords.map(word=>'Questions ('+word+')');
 const questionSkillSet=new Set(questionSkillLabels);
 const skillLabels=skills.map(([label])=>label);
 const chartSkillLabels=[...skillLabels,...questionSkillLabels,'Questions'];
 const displayNames = {'Use Placement':'Placement'};
 const grid = document.getElementById('bingo-grid');
 const levelSelect = document.getElementById('conversation-level');
 const heading = document.getElementById('bingo-heading');
 const progress = document.getElementById('bingo-progress');
 const timerDisplay = document.getElementById('conversation-timer');
 const scoreDisplay = document.getElementById('bingo-score');
 const scoreRule = document.querySelector('.score-rule');
 const settingsToggleButton = document.getElementById('bingo-settings-toggle');
 const settingsPanel = document.getElementById('bingo-settings-panel');
 const trackMultiplesInput = document.getElementById('track-multiples');
 const gridSizeSelect = document.getElementById('bingo-grid-size');
 const scoreSettingSelect = document.getElementById('bingo-score-setting');
 const timerToggleButton = document.getElementById('timer-toggle');
 const hideTimerButton = document.getElementById('timer-hide');
 const timelineGraph = document.getElementById('timeline-graph');
 const timelineEvents = document.getElementById('timeline-events');
 const timelineEmpty = document.getElementById('timeline-empty');
 const timelineEndpoint = document.getElementById('timeline-endpoint');
 const timelineCaption = document.getElementById('timeline-caption');
 const lessonSelect = document.getElementById('conversation-lesson');
 const summaryDialog = document.getElementById('session-summary');
 const toast = document.getElementById('game-toast');
 const confettiLayer = document.getElementById('confetti-layer');
 let orderedSkills = [];
 let boardSize = 4;
 let requestedBoardSize = 4;
 let trackMultiples = false;
 let scoreEnabled = false;
 let lines = [];
 let skillCounts = new Map();
 let questionCounts = new Map();
 let completedLines = new Set();
 let lineTimes = new Map();
 let milestones = {row:null,column:null,diagonal:null};
 let events = [];
 let score = 0;
 let startedAt = 0;
 let finishedAt = null;
 let pausedAt = null;
 let pausedTotalMs = 0;
 let isPaused = false;
 let timerHandle = null;
 let toastHandle = null;
 let summaryHandle = null;
 let finishToastHandle = null;
 let confettiHandle = null;
 const svgNS = 'http://www.w3.org/2000/svg';

 function shuffled(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
   const j = Math.floor(Math.random() * (i + 1));
   [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
 }
 function bingoLines(size) {
  const result = [];
  for (let row=0;row<size;row++) result.push({id:'row-'+row,type:'row',label:'Row '+(row+1),indices:Array.from({length:size},(_,col)=>row*size+col)});
  for (let col=0;col<size;col++) result.push({id:'column-'+col,type:'column',label:'Column '+(col+1),indices:Array.from({length:size},(_,row)=>row*size+col)});
  result.push({id:'diagonal-0',type:'diagonal',label:'Diagonal 1',indices:Array.from({length:size},(_,i)=>i*size+i)});
  result.push({id:'diagonal-1',type:'diagonal',label:'Diagonal 2',indices:Array.from({length:size},(_,i)=>i*size+(size-1-i))});
  return result;
 }
 function elapsedMs() {
  const end = finishedAt !== null ? finishedAt : isPaused ? pausedAt : performance.now();
  return Math.max(0,end-startedAt-pausedTotalMs);
 }
 function clockTime(ms) {
  const total=Math.floor(ms/1000), hours=Math.floor(total/3600), minutes=Math.floor((total%3600)/60), seconds=total%60;
  if (hours) return String(hours).padStart(2,'0')+':'+String(minutes).padStart(2,'0')+':'+String(seconds).padStart(2,'0');
  return String(minutes).padStart(2,'0')+':'+String(seconds).padStart(2,'0');
 }
 function spokenTime(ms) {
  const total=Math.floor(ms/1000), hours=Math.floor(total/3600), minutes=Math.floor((total%3600)/60), seconds=total%60;
  if (hours) return hours+' hr '+minutes+' min '+seconds+' sec';
  if (minutes) return minutes+' min '+String(seconds).padStart(2,'0')+' sec';
  return seconds+' sec';
 }
 function isQuestionCard(skill) { return typeof skill==='object'&&skill.id==='questions'; }
 function skillLabelAt(index) { const skill=orderedSkills[index];return isQuestionCard(skill)?skill.label:skill; }
 function emojiForSkill(skill,label) { if(isQuestionCard(skill)||questionSkillSet.has(label))return '❓';return skillEmojis[label]||'✨'; }
 function appendCardLabel(target,emoji,label) { const content=document.createElement('span');content.className='bingo-card-label';const icon=document.createElement('span');icon.className='bingo-card-emoji';icon.setAttribute('aria-hidden','true');icon.textContent=emoji;const text=document.createElement('span');text.className='bingo-card-text';text.textContent=label;content.append(icon,text);target.append(content); }
 function isComplete(index) { const skill=orderedSkills[index];return isQuestionCard(skill)?questionWords.every(word=>(questionCounts.get(word)||0)>0):(skillCounts.get(skill)||0)>0; }
 function completedSquareCount() {
  return orderedSkills.reduce((total,_,index)=>total+Number(isComplete(index)),0);
 }
 function updateTimerButtons() {
  timerToggleButton.hidden=timerDisplay.hidden;
  timerToggleButton.disabled=finishedAt!==null;
  timerToggleButton.textContent=isPaused?'▶':'Ⅱ';
  timerToggleButton.title=isPaused?'Resume':'Pause';
  timerToggleButton.setAttribute('aria-label',isPaused?'Resume conversation timer':'Pause conversation timer');
  hideTimerButton.textContent=timerDisplay.hidden?'Show':'Hide';
  hideTimerButton.setAttribute('aria-label',timerDisplay.hidden?'Show conversation timer':'Hide conversation timer');
 }
 function updateTimerDisplay() {
  const time=clockTime(elapsedMs());
  timerDisplay.textContent=isPaused?'Paused · '+time:time;
  timerDisplay.setAttribute('aria-label',isPaused?'Conversation timer paused at '+time:'Elapsed conversation time '+time);
  timelineEndpoint.querySelector('time').textContent=time;
  renderTimeline(false);
 }
 function updateScore() {
  scoreDisplay.hidden=!scoreEnabled;
  scoreRule.hidden=!scoreEnabled;
  scoreDisplay.textContent='Score: '+score;
 }
 function addEvent(label,type,skill,useCount) {
  const event={label,type,skill:skill||null,useCount:useCount||0,elapsed:elapsedMs()};
  events.push(event);
  return event;
 }
 function createSvgElement(tag,attributes) {
  const node=document.createElementNS(svgNS,tag);
  Object.keys(attributes).forEach(key=>node.setAttribute(key,String(attributes[key])));
  return node;
 }
 function renderTimeline(includeEventList=true) {
  const plotEvents=events.filter(event=>event.skill);
  const laneTop=22, laneHeight=31, width=1200, plotLeft=252, plotRight=1180;
  const axisY=laneTop+chartSkillLabels.length*laneHeight+6;
  const chartHeight=axisY+55;
  const duration=Math.max(elapsedMs(),1000);
  timelineGraph.setAttribute('viewBox','0 0 '+width+' '+chartHeight);
  timelineGraph.replaceChildren();
  const axisTitle=createSvgElement('text',{x:8,y:14,class:'timeline-axis-title'});
  axisTitle.textContent='Skill';
  timelineGraph.append(axisTitle);
  chartSkillLabels.forEach((label,index)=>{
   const y=laneTop+index*laneHeight;
   const text=createSvgElement('text',{x:8,y:y+19,class:'timeline-skill-label'});
   text.textContent=displayNames[label]||label;
   const lane=createSvgElement('line',{x1:plotLeft,y1:y+laneHeight-3,x2:plotRight,y2:y+laneHeight-3,class:'timeline-lane'});
   timelineGraph.append(text,lane);
  });
  for (let tick=0;tick<=4;tick++) {
   const x=plotLeft+(plotRight-plotLeft)*(tick/4);
   timelineGraph.append(createSvgElement('line',{x1:x,y1:laneTop-4,x2:x,y2:axisY,class:'timeline-time-grid'}));
   const label=createSvgElement('text',{x:x,y:axisY+23,class:'timeline-time-label','text-anchor':tick===0?'start':tick===4?'end':'middle'});
   label.textContent=clockTime(duration*(tick/4));
   timelineGraph.append(label);
  }
  timelineGraph.append(createSvgElement('line',{x1:plotLeft,y1:axisY,x2:plotRight,y2:axisY,class:'timeline-time-axis'}));
  const xTitle=createSvgElement('text',{x:(plotLeft+plotRight)/2,y:axisY+45,class:'timeline-axis-title','text-anchor':'middle'});
  xTitle.textContent='Time from start';
  timelineGraph.append(xTitle);
  const counts=new Map();
  plotEvents.forEach(event=>{
   const skill=event.skill;
   const laneIndex=chartSkillLabels.indexOf(skill);
   if (laneIndex<0) return;
   const count=(counts.get(skill)||0)+1;
   counts.set(skill,count);
   const x=plotLeft+Math.min(1,event.elapsed/duration)*(plotRight-plotLeft);
   const laneY=laneTop+laneIndex*laneHeight+laneHeight-4;
   const height=Math.min(laneHeight-5,5+count*4);
   const bar=createSvgElement('rect',{x:x-3,y:laneY-height,width:6,height:height,rx:2,class:'timeline-bar '+event.type});
   const title=createSvgElement('title',{});
   title.textContent=skill+' use '+count+' at '+clockTime(event.elapsed);
   bar.append(title);
   timelineGraph.append(bar);
  });
  timelineEmpty.hidden=plotEvents.length>0;
  timelineCaption.textContent=isPaused
   ? 'Timer paused at '+clockTime(elapsedMs())+'. Bar height shows the number of times each skill has been used.'
   : finishedAt!==null
    ? 'Conversation finished after '+spokenTime(elapsedMs())+'. Bar height shows the number of times each skill was used.'
    : 'Time runs from start to now. Each skill use adds a bar; bar height shows its use count.';
  const endpointWord=finishedAt!==null?'Finish ':isPaused?'Paused ':'Now ';
  timelineEndpoint.firstChild.textContent=endpointWord;
  timelineEndpoint.querySelector('time').textContent=clockTime(elapsedMs());
  if (!includeEventList) return;
  timelineEvents.replaceChildren();
  plotEvents.forEach(event=>{
   const item=document.createElement('li');
   const time=document.createElement('time');
   time.textContent=clockTime(event.elapsed);
   const min=Math.floor(event.elapsed/60000), sec=Math.floor(event.elapsed/1000)%60;
   time.dateTime='PT'+min+'M'+sec+'S';
   const label=document.createElement('span');
   label.textContent=event.label;
   item.append(time,label);
   timelineEvents.append(item);
  });
 }
 function showCelebration(message) {
  toast.textContent=message;
  toast.hidden=false;
  toast.classList.remove('is-visible');
  requestAnimationFrame(()=>toast.classList.add('is-visible'));
  clearTimeout(toastHandle);
  toastHandle=setTimeout(()=>{toast.classList.remove('is-visible');setTimeout(()=>{toast.hidden=true},250)},2400);
  clearTimeout(confettiHandle);
  confettiLayer.replaceChildren();
  for(let i=0;i<42;i++) {
   const piece=document.createElement('span');
   piece.className='confetti-piece';
   piece.style.setProperty('--dx',(Math.round(Math.random()*800-400))+'px');
   piece.style.setProperty('--dy',(-100-Math.round(Math.random()*450))+'px');
   piece.style.setProperty('--turn',(Math.round(Math.random()*1000-500))+'deg');
   piece.style.setProperty('--delay',(Math.random()*0.25)+'s');
   piece.style.setProperty('--colour',['#147d79','#e8ae38','#e27659','#7096cf','#7ab887'][i%5]);
   confettiLayer.append(piece);
  }
  confettiLayer.classList.remove('is-bursting');
  requestAnimationFrame(()=>confettiLayer.classList.add('is-bursting'));
  confettiHandle=setTimeout(()=>{confettiLayer.classList.remove('is-bursting');confettiLayer.replaceChildren()},1800);
 }
 function announceProgress() {
  const count=completedSquareCount();
  const winning=lines.filter(line=>line.indices.every(isComplete));
  const winners=new Set(winning.flatMap(line=>line.indices));
  grid.querySelectorAll('.bingo-cell').forEach(button=>button.classList.toggle('is-in-bingo',winners.has(Number(button.dataset.index))));
  const total=orderedSkills.length;
  progress.textContent=finishedAt===null?count+' of '+total+' squares complete.':'Full House! All '+total+' squares complete.';
 }
 function useCountForSkill(index) { const skill=orderedSkills[index];return isQuestionCard(skill)?questionWords.reduce((sum,word)=>sum+(questionCounts.get(word)||0),0):(skillCounts.get(skill)||0); }
 function totalCategoryUses(category) {
  let total=0;
  for(const [label,count] of skillCounts) if(label===category||label.startsWith(category+' (')) total+=count;
  return total;
 }
 function updateCardStates() {
  grid.querySelectorAll('.bingo-tile').forEach(tile=>{
   const index=Number(tile.dataset.index),skill=orderedSkills[index],label=skillLabelAt(index),isQuestion=isQuestionCard(skill),button=tile.querySelector('.bingo-cell'),done=isComplete(index),count=useCountForSkill(index);
   button.classList.toggle('is-complete',done);
   button.setAttribute('aria-pressed',String(done));
   button.disabled=isPaused||finishedAt!==null;
   button.setAttribute('aria-label',label+(isQuestion?' · '+questionWords.filter(word=>(questionCounts.get(word)||0)>0).length+' of 7 question words used':count?' · '+count+' uses':'')+(done?', complete':''));
   const controls=tile.querySelector('.repeat-controls'),counter=controls.querySelector('.repeat-count'),addButton=controls.querySelector('.repeat-add');
   counter.textContent='×'+count;counter.hidden=!trackMultiples||count===0;
   controls.hidden=!trackMultiples;
   addButton.hidden=isQuestion||!trackMultiples;
   addButton.disabled=isPaused||finishedAt!==null;
   addButton.setAttribute('aria-label','Log another '+label+' use');
   tile.querySelectorAll('.question-word-button').forEach(wordButton=>{const word=wordButton.dataset.word,wordCount=questionCounts.get(word)||0;wordButton.textContent=wordCount?word+' · '+wordCount:word;wordButton.disabled=isPaused||finishedAt!==null;wordButton.setAttribute('aria-label','Log '+word+(wordCount?' · '+wordCount+' uses':''));});
  });
  announceProgress();updateScore();
 }
 function addSkillUse(label) {
  if (isPaused||finishedAt!==null) return;
  const previous=skillCounts.get(label)||0;
  const count=previous+1;
  skillCounts.set(label,count);
  if(scoreEnabled)score+=10;
  addEvent(label+(count>1?' (use '+count+')':''),count>1?'repeat':'skill',label,count);
  updateCardStates();
  renderTimeline();
  processCompletedLines();
 }
 function addQuestionUse(word) {
  if(isPaused||finishedAt!==null)return;
  const previous=questionCounts.get(word)||0,count=previous+1;
  questionCounts.set(word,count);if(scoreEnabled)score+=10;
  const key='Questions ('+word+')';
  addEvent(key+(count>1?' (use '+count+')':''),count>1?'repeat':'skill',key,count);
  updateCardStates();renderTimeline();processCompletedLines();
 }
 function renderGrid() {
  grid.replaceChildren();grid.classList.toggle('has-question-card',orderedSkills.some(isQuestionCard));grid.style.gridTemplateColumns='repeat('+boardSize+',minmax(0,1fr))';
  orderedSkills.forEach((skill,index)=>{
   const isQuestion=isQuestionCard(skill),label=skillLabelAt(index),done=isComplete(index),tile=document.createElement('div');
   tile.className='bingo-tile has-repeat'+(isQuestion?' question-tile':'');tile.dataset.index=index;
   const button=document.createElement('button');button.type='button';button.className='bingo-cell'+(done?' is-complete':'')+(isQuestion?' is-question':'');button.dataset.index=index;
   button.setAttribute('aria-pressed',String(done));button.setAttribute('aria-label',label);
   const inner=document.createElement('span');inner.className='bingo-cell-inner';
   const front=document.createElement('span');front.className='bingo-cell-face bingo-cell-front';front.setAttribute('aria-hidden','true');
   const emoji=emojiForSkill(skill,label),frontLabel=document.createElement('span');appendCardLabel(frontLabel,emoji,label);front.append(frontLabel);
   if(isQuestion){const sub=document.createElement('span');sub.className='bingo-cell-subcount';sub.textContent='0/7';front.append(sub)}
   const back=document.createElement('span');back.className='bingo-cell-face bingo-cell-back';back.setAttribute('aria-hidden','true');appendCardLabel(back,emoji,label);
   inner.append(front,back);button.append(inner);
   button.addEventListener('click',()=>{if(isPaused||finishedAt!==null)return;if(isQuestion){tile.querySelector('.question-word-button')?.focus();return}if((skillCounts.get(label)||0)===0)addSkillUse(label)});
   tile.append(button);
   if(isQuestion){const words=document.createElement('div');words.className='question-inline-words';words.setAttribute('role','group');words.setAttribute('aria-label','Log question words used');questionWords.forEach(word=>{const wordButton=document.createElement('button');wordButton.type='button';wordButton.className='question-word-button';wordButton.dataset.word=word;wordButton.textContent=word;wordButton.setAttribute('aria-label','Log '+word);wordButton.addEventListener('click',()=>addQuestionUse(word));words.append(wordButton)});tile.append(words)}
   const controls=document.createElement('div');controls.className='repeat-controls';
   const count=document.createElement('span');count.className='repeat-count';count.textContent='×'+useCountForSkill(index);count.hidden=useCountForSkill(index)===0;
   const addButton=document.createElement('button');addButton.type='button';addButton.className='repeat-add';addButton.textContent='+';addButton.disabled=isPaused||finishedAt!==null;addButton.hidden=isQuestion||!trackMultiples;addButton.setAttribute('aria-label','Log another '+label+' use');addButton.addEventListener('click',()=>addSkillUse(label));
   controls.append(count,addButton);tile.append(controls);grid.append(tile);
  });
  announceProgress();updateScore();
 }
 function fillList(node,values) {
  node.replaceChildren();
  values.forEach(value=>{const item=document.createElement('li');item.textContent=value;node.append(item)});
 }
 function openSummary() {
  const summaryScore=document.getElementById('summary-score');summaryScore.hidden=!scoreEnabled;if(scoreEnabled)summaryScore.textContent='Final score: '+score+' points · Total conversation time: '+spokenTime(elapsedMs())+'.';
  const milestoneRows=[
   ['First row',milestones.row],
   ['First column',milestones.column],
   ['First diagonal',milestones.diagonal]
  ].map(([name,line])=>name+': '+(line?spokenTime(lineTimes.get(line.id)):'not completed'));
  milestoneRows.push('Full House: all '+orderedSkills.length+' squares at '+spokenTime(elapsedMs()));
  fillList(document.getElementById('summary-milestones'),milestoneRows);
  const counts=document.getElementById('summary-counts');
  counts.replaceChildren();
  ['Fingerspelling','Numbers','Use Placement'].forEach(name=>{
   const term=document.createElement('dt'); term.textContent=displayNames[name]||name;
   const value=document.createElement('dd'); value.textContent=String(name==='Fingerspelling'||name==='Numbers'?totalCategoryUses(name):(skillCounts.get(name)||0))+' uses';
   counts.append(term,value);
  });
  const eventList=document.getElementById('summary-events');
  eventList.replaceChildren();
  events.filter(event=>event.skill).forEach(event=>{
   const item=document.createElement('li');
   const time=document.createElement('time'); time.textContent=clockTime(event.elapsed);
   const label=document.createElement('span'); label.textContent=event.label;
   item.append(time,label); eventList.append(item);
  });
  if (typeof summaryDialog.showModal==='function') summaryDialog.showModal();
  else summaryDialog.setAttribute('open','');
 }
 function finishGame(bingoAlreadyShown) {
  if (finishedAt!==null) return;
  finishedAt=performance.now();
  if(scoreEnabled)score+=100;
  addEvent('Full House','finish');
  if (timerHandle!==null) { clearInterval(timerHandle); timerHandle=null; }
  updateTimerButtons();
  updateCardStates();
  updateTimerDisplay();
  renderTimeline();
  clearTimeout(summaryHandle);
  const pause=bingoAlreadyShown?1100:0;
  finishToastHandle=setTimeout(()=>showCelebration(scoreEnabled?'FULL HOUSE! +100 points.':'FULL HOUSE!'),pause);
  summaryHandle=setTimeout(openSummary,pause+1500);
 }
 function processCompletedLines() {
  const newly=lines.filter(line=>!completedLines.has(line.id)&&line.indices.every(isComplete));
  if (!newly.length) return;
  const time=elapsedMs();
  newly.forEach(line=>{
   completedLines.add(line.id);
   lineTimes.set(line.id,time);
   if(scoreEnabled)score+=50;
   if (!milestones[line.type]) milestones[line.type]=line;
   addEvent(line.label+' complete','bingo');
  });
  renderTimeline();
  updateCardStates();
  showCelebration('Bingo! '+newly.map(line=>line.label).join(', ')+' complete.'+(scoreEnabled?' +'+(newly.length*50)+' points.':''));
  if (completedSquareCount()===orderedSkills.length) finishGame(true);
 }
 function pauseSession() {
  if (isPaused||finishedAt!==null) return;
  pausedAt=performance.now();
  isPaused=true;
  if (timerHandle!==null) { clearInterval(timerHandle); timerHandle=null; }
  updateTimerButtons();
  updateTimerDisplay();
  updateCardStates();
 }
 function resumeSession() {
  if (!isPaused||finishedAt!==null) return;
  pausedTotalMs+=performance.now()-pausedAt;
  pausedAt=null;
  isPaused=false;
  timerHandle=setInterval(updateTimerDisplay,1000);
  updateTimerButtons();
  updateTimerDisplay();
  updateCardStates();
 }
 function toggleTimerVisibility() {
  timerDisplay.hidden=!timerDisplay.hidden;
  updateTimerButtons();
 }
 function beginSession() {
  const lesson=Number(lessonSelect.value);
  const otherCards=skills.filter(([label,skillLesson])=>skillLesson<=lesson&&!questionSkillSet.has(label)).map(([label])=>label);
  const useGroupedQuestions=lesson>=1&&otherCards.length>=15;
  const questionCards=lesson<1?[]:useGroupedQuestions?[{id:'questions',label:'Questions'}]:questionSkillLabels;
  const available=[...otherCards,...questionCards];
  const availableGridSize=available.length>=25?5:available.length>=16?4:available.length>=9?3:Math.max(1,Math.floor(Math.sqrt(available.length)));
  boardSize=Math.min(requestedBoardSize,availableGridSize);
  const cardTotal=boardSize*boardSize;
  orderedSkills=shuffled([...questionCards,...shuffled(otherCards).slice(0,Math.max(0,cardTotal-questionCards.length))]);
  lines=bingoLines(boardSize);
  startedAt=performance.now();
  finishedAt=null;
  pausedAt=null;
  pausedTotalMs=0;
  isPaused=false;
  skillCounts=new Map();
  questionCounts=new Map();
  completedLines=new Set();
  lineTimes=new Map();
  milestones={row:null,column:null,diagonal:null};
  events=[];
  score=0;
  clearTimeout(summaryHandle);
  clearTimeout(finishToastHandle);
  clearTimeout(confettiHandle);
  clearTimeout(toastHandle);
  toast.hidden=true;
  confettiLayer.classList.remove('is-bursting');
  confettiLayer.replaceChildren();
  if (timerHandle!==null) clearInterval(timerHandle);
  timerHandle=setInterval(updateTimerDisplay,1000);
  heading.textContent='Level '+levelSelect.value+' Bingo · Lesson '+lessonSelect.value;
  const rule=document.querySelector('.bingo-rule');
  rule.textContent='Bingo is '+boardSize+' completed cards in a row, column or diagonal.'+(boardSize<requestedBoardSize?' Only a '+boardSize+'×'+boardSize+' grid is available at this lesson.':'')+(orderedSkills.some(isQuestionCard)?' Use the buttons on the Questions card to log each question word.':'');
  updateTimerButtons();
  updateTimerDisplay();
  renderGrid();
  renderTimeline();
 }
 for(let lesson=0;lesson<=13;lesson++){const option=document.createElement('option');option.value=String(lesson);option.textContent='Lesson '+lesson;lessonSelect.append(option)}
 const completeOption=document.createElement('option');completeOption.value='14';completeOption.textContent='Lesson 14 · completed course';completeOption.selected=true;lessonSelect.append(completeOption);
 document.getElementById('new-bingo-card').addEventListener('click',beginSession);
 settingsToggleButton.addEventListener('click',()=>{const open=settingsPanel.hidden;settingsPanel.hidden=!open;settingsToggleButton.setAttribute('aria-expanded',String(open));});
 trackMultiplesInput.addEventListener('change',()=>{trackMultiples=trackMultiplesInput.checked;updateCardStates();});
 gridSizeSelect.addEventListener('change',()=>{requestedBoardSize=Number(gridSizeSelect.value);});
 scoreSettingSelect.addEventListener('change',()=>{scoreEnabled=scoreSettingSelect.value==='on';updateScore();});
 levelSelect.addEventListener('change',()=>{heading.textContent='Level '+levelSelect.value+' Bingo · Lesson '+lessonSelect.value;});
 lessonSelect.addEventListener('change',beginSession);
 timerToggleButton.addEventListener('click',()=>isPaused?resumeSession():pauseSession());
 hideTimerButton.addEventListener('click',toggleTimerVisibility);
 beginSession();
})();
