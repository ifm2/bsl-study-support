'use strict';
(() => {
 const skills = [
  'Animals','Weather','Clothes','Colours','Food & Drink',
  'Holidays','Names (people, places, etc.)','Rooms at Home','Travel','Work',
  'Hobbies','New Vocab (learn a new sign)','Non-manual Feature','Use of Placement','Fingerspelling',
  'Time','Money','Feelings','Family','Numbers',
  {id:'questions',label:'Questions'},'Days of Week','Months','Age','Classifier (shape / size with hands)'
 ];
 const questionWords = ['Who','What','Why','When','How','Where'];
 const repeatableSkills = new Set(['Fingerspelling','Numbers','Use of Placement']);
 const displayNames = {'Use of Placement':'Placement'};
 const grid = document.getElementById('bingo-grid');
 const levelSelect = document.getElementById('conversation-level');
 const heading = document.getElementById('bingo-heading');
 const progress = document.getElementById('bingo-progress');
 const timerDisplay = document.getElementById('conversation-timer');
 const scoreDisplay = document.getElementById('bingo-score');
 const timelineGraph = document.getElementById('timeline-graph');
 const timelineEvents = document.getElementById('timeline-events');
 const timelineEmpty = document.getElementById('timeline-empty');
 const timelineEndpoint = document.getElementById('timeline-endpoint');
 const timelineCaption = document.getElementById('timeline-caption');
 const questionDialog = document.getElementById('question-dialog');
 const questionOptions = document.getElementById('question-options');
 const summaryDialog = document.getElementById('session-summary');
 const toast = document.getElementById('game-toast');
 const confettiLayer = document.getElementById('confetti-layer');
 let orderedSkills = [];
 let complete = new Set();
 let questionComplete = new Set();
 let useCounts = new Map();
 let completedLines = new Set();
 let lineTimes = new Map();
 let milestones = {row:null,column:null,diagonal:null};
 let events = [];
 let score = 0;
 let startedAt = 0;
 let finishedAt = null;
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
 function bingoLines() {
  const lines = [];
  for (let row = 0; row < 5; row++) lines.push({id:'row-'+row,type:'row',label:'Row '+(row+1),indices:Array.from({length:5},(_,col)=>row*5+col)});
  for (let col = 0; col < 5; col++) lines.push({id:'column-'+col,type:'column',label:'Column '+(col+1),indices:Array.from({length:5},(_,row)=>row*5+col)});
  lines.push({id:'diagonal-0',type:'diagonal',label:'Diagonal 1',indices:[0,6,12,18,24]});
  lines.push({id:'diagonal-1',type:'diagonal',label:'Diagonal 2',indices:[4,8,12,16,20]});
  return lines;
 }
 const lines = bingoLines();
 function elapsedMs() {
  return Math.max(0,(finishedAt === null ? performance.now() : finishedAt)-startedAt);
 }
 function clockTime(ms) {
  const total = Math.floor(ms/1000);
  const hours = Math.floor(total/3600);
  const minutes = Math.floor((total%3600)/60);
  const seconds = total%60;
  if (hours) return String(hours).padStart(2,'0')+':'+String(minutes).padStart(2,'0')+':'+String(seconds).padStart(2,'0');
  return String(minutes).padStart(2,'0')+':'+String(seconds).padStart(2,'0');
 }
 function spokenTime(ms) {
  const total = Math.floor(ms/1000);
  const hours = Math.floor(total/3600);
  const minutes = Math.floor((total%3600)/60);
  const seconds = total%60;
  if (hours) return hours+' hr '+minutes+' min '+seconds+' sec';
  if (minutes) return minutes+' min '+String(seconds).padStart(2,'0')+' sec';
  return seconds+' sec';
 }
 function questionCellIndex() { return orderedSkills.findIndex(item=>typeof item==='object'&&item.id==='questions'); }
 function isComplete(index) {
  const skill=orderedSkills[index];
  return typeof skill==='object'&&skill.id==='questions' ? questionComplete.size===questionWords.length : complete.has(index);
 }
 function completedSquareCount() {
  return orderedSkills.reduce((total,_,index)=>total+Number(isComplete(index)),0);
 }
 function updateTimerDisplay() {
  const time = clockTime(elapsedMs());
  timerDisplay.textContent = time;
  timelineEndpoint.querySelector('time').textContent = time;
  renderTimeline(false);
 }
 function updateScore() {
  scoreDisplay.textContent = 'Score: '+score;
 }
 function addEvent(label,type) {
  const event = {label,type,elapsed:elapsedMs()};
  events.push(event);
  return event;
 }
 function createSvgElement(tag,attributes) {
  const node = document.createElementNS(svgNS,tag);
  Object.keys(attributes).forEach(key=>node.setAttribute(key,String(attributes[key])));
  return node;
 }
 function renderTimeline(includeEventList=true) {
  const baseline = timelineGraph.querySelector('.timeline-baseline');
  timelineGraph.replaceChildren(baseline);
  const duration = Math.max(elapsedMs(),1000);
  events.forEach((event,index) => {
   const x = 30+Math.min(1,event.elapsed/duration)*940;
   const height = event.type === 'finish' ? 82 : event.type === 'bingo' ? 68 : event.type === 'repeat' ? 48+(index%3)*7 : 30+(index%4)*8;
   const stem = createSvgElement('line',{x1:x,y1:91,x2:x,y2:91-height,class:'timeline-spike '+event.type});
   const circle = createSvgElement('circle',{cx:x,cy:91-height,r:event.type==='finish'?5:3.5,class:'timeline-dot '+event.type});
   const title = createSvgElement('title',{});
   title.textContent = event.label+' at '+clockTime(event.elapsed);
   stem.append(title);
   timelineGraph.append(stem,circle);
  });
  timelineEmpty.hidden = events.length > 0;
  timelineCaption.textContent = finishedAt === null
   ? 'Timer started when this page loaded. Each checked skill and repeat use makes a spike.'
   : 'Conversation finished after '+spokenTime(finishedAt)+'.';
  timelineEndpoint.firstChild.textContent = finishedAt === null ? 'Now ' : 'Finish ';
  timelineEndpoint.querySelector('time').textContent = clockTime(elapsedMs());
  if (!includeEventList) return;
  timelineEvents.replaceChildren();
  events.forEach(event => {
   const item = document.createElement('li');
   const time = document.createElement('time');
   time.textContent = clockTime(event.elapsed);
   const min = Math.floor(event.elapsed/60000);
   const sec = Math.floor(event.elapsed/1000)%60;
   time.dateTime = 'PT'+min+'M'+sec+'S';
   const label = document.createElement('span');
   label.textContent = event.label;
   item.append(time,label);
   timelineEvents.append(item);
  });
 }
 function showCelebration(message) {
  toast.textContent = message;
  toast.hidden = false;
  toast.classList.remove('is-visible');
  requestAnimationFrame(()=>toast.classList.add('is-visible'));
  clearTimeout(toastHandle);
  toastHandle = setTimeout(()=>{toast.classList.remove('is-visible');setTimeout(()=>{toast.hidden=true},250)},2400);
  clearTimeout(confettiHandle);
  confettiLayer.replaceChildren();
  for (let i=0;i<42;i++) {
   const piece = document.createElement('span');
   piece.className = 'confetti-piece';
   piece.style.setProperty('--dx',(Math.round(Math.random()*800-400))+'px');
   piece.style.setProperty('--dy',(-100-Math.round(Math.random()*450))+'px');
   piece.style.setProperty('--turn',(Math.round(Math.random()*1000-500))+'deg');
   piece.style.setProperty('--delay',(Math.random()*0.25)+'s');
   piece.style.setProperty('--colour',['#147d79','#e8ae38','#e27659','#7096cf','#7ab887'][i%5]);
   confettiLayer.append(piece);
  }
  confettiLayer.classList.remove('is-bursting');
  requestAnimationFrame(()=>confettiLayer.classList.add('is-bursting'));
  confettiHandle = setTimeout(()=>{confettiLayer.classList.remove('is-bursting');confettiLayer.replaceChildren()},1800);
 }
 function announceProgress() {
  const count = completedSquareCount();
  const winning = lines.filter(line=>line.indices.every(isComplete));
  const winners = new Set(winning.flatMap(line=>line.indices));
  grid.querySelectorAll('.bingo-cell').forEach(button=>button.classList.toggle('is-in-bingo',winners.has(Number(button.dataset.index))));
  progress.textContent = finishedAt === null ? count+' of 25 squares complete.' : 'Full House! All 25 squares complete.';
 }
 function updateCardStates() {
  grid.querySelectorAll('.bingo-tile').forEach(tile => {
   const index = Number(tile.dataset.index);
   const skill = orderedSkills[index];
   const label = typeof skill === 'object' ? skill.label : skill;
   const isQuestion = typeof skill === 'object' && skill.id === 'questions';
   const button = tile.querySelector('.bingo-cell');
   const done = isComplete(index);
   button.classList.toggle('is-complete',done);
   button.setAttribute('aria-pressed',String(done));
   const count = tile.querySelector('.bingo-cell-subcount');
   if (count) count.textContent = questionComplete.size+'/6';
   button.setAttribute('aria-label',isQuestion ? label+', '+questionComplete.size+' of 6 question words included'+(done?', complete':'') : label+(done?', complete':''));
   const controls = tile.querySelector('.repeat-controls');
   if (controls) {
    controls.hidden = !done;
    const n = useCounts.get(label)||0;
    controls.querySelector('.repeat-count').textContent = '×'+n;
    const addButton = controls.querySelector('.repeat-add');
    addButton.disabled = finishedAt !== null;
    addButton.setAttribute('aria-label','Record another '+label+' use');
   }
  });
  announceProgress();
  updateScore();
 }
 function renderQuestionOptions() {
  questionOptions.replaceChildren();
  questionWords.forEach(word => {
   const label = document.createElement('label');
   label.className = 'question-option';
   const input = document.createElement('input');
   input.type = 'checkbox';
   input.checked = questionComplete.has(word);
   input.disabled = input.checked || finishedAt !== null;
   input.addEventListener('change',() => {
    if (!input.checked) return;
    const wasComplete = isComplete(questionCellIndex());
    questionComplete.add(word);
    input.disabled = true;
    addEvent('Question word: '+word,'skill');
    if (!wasComplete && isComplete(questionCellIndex())) score += 10;
    updateCardStates();
    renderTimeline();
    processCompletedLines();
   });
   const text = document.createElement('span');
   text.textContent = word;
   label.append(input,text);
   questionOptions.append(label);
  });
 }
 function renderGrid() {
  grid.replaceChildren();
  orderedSkills.forEach((skill,index) => {
   const isQuestion = typeof skill === 'object' && skill.id === 'questions';
   const label = isQuestion ? skill.label : skill;
   const done = isComplete(index);
   const tile = document.createElement('div');
   tile.className = 'bingo-tile';
   tile.dataset.index = index;
   const button = document.createElement('button');
   button.type = 'button';
   button.className = 'bingo-cell'+(done?' is-complete':'')+(isQuestion?' is-question':'');
   button.dataset.index = index;
   button.setAttribute('aria-pressed',String(done));
   button.setAttribute('aria-label',isQuestion ? label+', '+questionComplete.size+' of 6 question words included'+(done?', complete':'') : label+(done?', complete':''));
   const inner = document.createElement('span'); inner.className = 'bingo-cell-inner';
   const front = document.createElement('span'); front.className = 'bingo-cell-face bingo-cell-front'; front.setAttribute('aria-hidden','true');
   const frontLabel = document.createElement('span'); frontLabel.textContent = label; front.append(frontLabel);
   if (isQuestion) { const count = document.createElement('span'); count.className = 'bingo-cell-subcount'; count.textContent = questionComplete.size+'/6'; front.append(count); }
   const back = document.createElement('span'); back.className = 'bingo-cell-face bingo-cell-back'; back.textContent = label; back.setAttribute('aria-hidden','true');
   inner.append(front,back); button.append(inner);
   button.addEventListener('click',() => {
    if (finishedAt !== null) return;
    if (isQuestion) {
     renderQuestionOptions();
     if (typeof questionDialog.showModal === 'function') questionDialog.showModal();
     else questionDialog.setAttribute('open','');
     return;
    }
    if (complete.has(index)) return;
    complete.add(index);
    if (repeatableSkills.has(label)) useCounts.set(label,1);
    score += 10;
    addEvent(label,'skill');
    updateCardStates();
    renderTimeline();
    processCompletedLines();
   });
   tile.append(button);
   if (repeatableSkills.has(label)) {
    tile.classList.add('has-repeat');
    const controls = document.createElement('div');
    controls.className = 'repeat-controls';
    controls.hidden = !done;
    const count = document.createElement('span');
    count.className = 'repeat-count';
    count.textContent = '×'+(useCounts.get(label)||0);
    const addButton = document.createElement('button');
    addButton.type = 'button';
    addButton.className = 'repeat-add';
    addButton.textContent = '+';
    addButton.setAttribute('aria-label','Record another '+label+' use');
    addButton.addEventListener('click',() => {
     if (!complete.has(index)||finishedAt!==null) return;
     const next = (useCounts.get(label)||0)+1;
     useCounts.set(label,next);
     score += 10;
     addEvent(label+' (repeat '+next+')','repeat');
     updateCardStates();
     renderTimeline();
    });
    controls.append(count,addButton);
    tile.append(controls);
   }
   grid.append(tile);
  });
  announceProgress();
  updateScore();
 }
 function fillList(node,values) {
  node.replaceChildren();
  values.forEach(value=>{
   const item = document.createElement('li');
   item.textContent = value;
   node.append(item);
  });
 }
 function openSummary() {
  document.getElementById('summary-score').textContent = 'Final score: '+score+' points · Total conversation time: '+spokenTime(finishedAt)+'.';
  const milestoneRows = [
   ['First row',milestones.row],
   ['First column',milestones.column],
   ['First diagonal',milestones.diagonal]
  ].map(([name,line])=>name+': '+(line ? line.label+' at '+spokenTime(lineTimes.get(line.id)) : 'not completed'));
  milestoneRows.push('Full House: all 25 squares at '+spokenTime(finishedAt));
  fillList(document.getElementById('summary-milestones'),milestoneRows);
  const counts = document.getElementById('summary-counts');
  counts.replaceChildren();
  ['Fingerspelling','Numbers','Use of Placement'].forEach(name=>{
   const term = document.createElement('dt'); term.textContent = displayNames[name]||name;
   const value = document.createElement('dd'); value.textContent = String(useCounts.get(name)||0)+' uses';
   counts.append(term,value);
  });
  const eventList = document.getElementById('summary-events');
  eventList.replaceChildren();
  events.forEach(event=>{
   const item = document.createElement('li');
   const time = document.createElement('time'); time.textContent = clockTime(event.elapsed);
   const label = document.createElement('span'); label.textContent = event.label;
   item.append(time,label); eventList.append(item);
  });
  if (typeof summaryDialog.showModal === 'function') summaryDialog.showModal();
  else summaryDialog.setAttribute('open','');
 }
 function finishGame(bingoAlreadyShown) {
  if (finishedAt !== null) return;
  finishedAt = elapsedMs();
  score += 100;
  addEvent('Full House','finish');
  if (timerHandle !== null) { clearInterval(timerHandle); timerHandle = null; }
  if (questionDialog.open) questionDialog.close();
  updateCardStates();
  updateTimerDisplay();
  renderTimeline();
  clearTimeout(summaryHandle);
  const pause = bingoAlreadyShown ? 1100 : 0;
  finishToastHandle = setTimeout(()=>showCelebration('FULL HOUSE! +100 points.'),pause);
  summaryHandle = setTimeout(openSummary,pause+1500);
 }
 function processCompletedLines() {
  const newly = lines.filter(line=>!completedLines.has(line.id)&&line.indices.every(isComplete));
  if (!newly.length) return;
  const time = elapsedMs();
  newly.forEach(line => {
   completedLines.add(line.id);
   lineTimes.set(line.id,time);
   score += 50;
   if (!milestones[line.type]) milestones[line.type] = line;
   addEvent(line.label+' complete','bingo');
  });
  renderTimeline();
  updateCardStates();
  showCelebration('Bingo! '+newly.map(line=>line.label).join(', ')+' complete. +'+(newly.length*50)+' points.');
  if (completedSquareCount() === 25) finishGame(true);
 }
 function beginSession() {
  orderedSkills = shuffled(skills);
  startedAt = performance.now();
  finishedAt = null;
  complete = new Set();
  questionComplete = new Set();
  useCounts = new Map();
  completedLines = new Set();
  lineTimes = new Map();
  milestones = {row:null,column:null,diagonal:null};
  events = [];
  score = 0;
  clearTimeout(summaryHandle);
  clearTimeout(finishToastHandle);
  clearTimeout(confettiHandle);
  clearTimeout(toastHandle);
  toast.hidden = true;
  confettiLayer.classList.remove('is-bursting');
  confettiLayer.replaceChildren();
  if (timerHandle !== null) clearInterval(timerHandle);
  timerHandle = setInterval(updateTimerDisplay,1000);
  heading.textContent = 'Level '+levelSelect.value+' Bingo';
  timelineEndpoint.firstChild.textContent = 'Now ';
  updateTimerDisplay();
  renderGrid();
  renderTimeline();
 }
 document.getElementById('new-bingo-card').addEventListener('click',beginSession);
 levelSelect.addEventListener('change',()=>{heading.textContent='Level '+levelSelect.value+' Bingo';});
 beginSession();
})();
