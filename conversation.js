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
 const grid = document.getElementById('bingo-grid');
 const levelSelect = document.getElementById('conversation-level');
 const heading = document.getElementById('bingo-heading');
 const progress = document.getElementById('bingo-progress');
 const dialog = document.getElementById('question-dialog');
 const options = document.getElementById('question-options');
 const questionIndex = skills.findIndex(item => typeof item === 'object' && item.id === 'questions');
 let orderedSkills = [];
 let complete = new Set();
 let questionComplete = new Set();
 let announcedBingo = false;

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
  for (let row = 0; row < 5; row++) lines.push(Array.from({length:5}, (_,col) => row * 5 + col));
  for (let col = 0; col < 5; col++) lines.push(Array.from({length:5}, (_,row) => row * 5 + col));
  lines.push([0,6,12,18,24],[4,8,12,16,20]);
  return lines;
 }
 function isComplete(index) {
  return index === questionIndex ? questionComplete.size === questionWords.length : complete.has(index);
 }
 function announceProgress() {
  const count = orderedSkills.reduce((total, _, index) => total + Number(isComplete(index)), 0);
  const winningLines = bingoLines().filter(line => line.every(isComplete));
  const winningCells = new Set(winningLines.flat());
  grid.querySelectorAll('.bingo-cell').forEach((button,index) => button.classList.toggle('is-in-bingo',winningCells.has(index)));
  if (winningLines.length) {
   progress.textContent = `Bingo! ${count} of 25 squares complete. You have five in a row, column or diagonal.`;
   if (!announcedBingo) { progress.setAttribute('data-bingo','true'); announcedBingo = true; }
  } else {
   progress.textContent = `${count} of 25 squares complete.`;
   progress.removeAttribute('data-bingo');
   announcedBingo = false;
  }
 }
 function renderQuestionOptions() {
  options.replaceChildren();
  questionWords.forEach(word => {
   const label = document.createElement('label');
   label.className = 'question-option';
   const input = document.createElement('input');
   input.type = 'checkbox';
   input.checked = questionComplete.has(word);
   input.addEventListener('change', () => {
    if (input.checked) questionComplete.add(word); else questionComplete.delete(word);
    updateCardStates();
   });
   const text = document.createElement('span');
   text.textContent = word;
   label.append(input,text);
   options.append(label);
  });
 }
 function updateCardStates() {
  grid.querySelectorAll('.bingo-cell').forEach((button,index) => {
   const skill = orderedSkills[index];
   const isQuestion = typeof skill === 'object' && skill.id === 'questions';
   const label = isQuestion ? skill.label : skill;
   const done = isComplete(index);
   button.classList.toggle('is-complete',done);
   button.setAttribute('aria-pressed',String(done));
   const accessibleName = isQuestion ? label + ', ' + questionComplete.size + ' of 6 question words included' : label;
   button.setAttribute('aria-label',accessibleName + (done ? ', complete' : ''));
   const count = button.querySelector('.bingo-cell-subcount');
   if (count) count.textContent = String(questionComplete.size) + '/6';
  });
  announceProgress();
 }
 function renderGrid() {
  grid.replaceChildren();
  orderedSkills.forEach((skill,index) => {
   const isQuestion = typeof skill === 'object' && skill.id === 'questions';
   const label = isQuestion ? skill.label : skill;
   const done = isComplete(index);
   const button = document.createElement('button');
   button.type = 'button';
   button.className = `bingo-cell${done?' is-complete':''}${isQuestion?' is-question':''}`;
   button.setAttribute('aria-pressed',String(done));
   button.setAttribute('aria-label',isQuestion ? `${label}, ${questionComplete.size} of 6 question words included${done?', complete':''}` : `${label}${done?', complete':''}`);
   const inner = document.createElement('span'); inner.className = 'bingo-cell-inner';
   const front = document.createElement('span'); front.className = 'bingo-cell-face bingo-cell-front'; front.setAttribute('aria-hidden','true');
   const frontLabel = document.createElement('span'); frontLabel.textContent = label; front.append(frontLabel);
   if (isQuestion) { const count = document.createElement('span'); count.className = 'bingo-cell-subcount'; count.textContent = String(questionComplete.size) + '/6'; front.append(count); }
   const back = document.createElement('span'); back.className = 'bingo-cell-face bingo-cell-back'; back.textContent = label; back.setAttribute('aria-hidden','true');
   inner.append(front,back); button.append(inner);
   button.addEventListener('click',() => {
    if (isQuestion) {
     renderQuestionOptions();
     if (typeof dialog.showModal === 'function') dialog.showModal();
     else dialog.setAttribute('open','');
     return;
    }
    if (complete.has(index)) complete.delete(index); else complete.add(index);
    updateCardStates();
   });
   grid.append(button);
  });
  announceProgress();
 }
 function newCard() {
  orderedSkills = shuffled(skills);
  complete = new Set();
  questionComplete = new Set();
  announcedBingo = false;
  heading.textContent = `Level ${levelSelect.value} Bingo`;
  renderGrid();
 }
 document.getElementById('new-bingo-card').addEventListener('click',newCard);
 levelSelect.addEventListener('change',() => { heading.textContent = `Level ${levelSelect.value} Bingo`; });
 newCard();
})();
