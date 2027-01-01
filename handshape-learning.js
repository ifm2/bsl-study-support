'use strict';
(() => {
  const shapes = [
    { id: 'flat', name: 'Flat hand', description: 'Four fingers and thumb are straight and held close together.', fingers: ['up','up','up','up'], thumb: 'side', spread: false },
    { id: 'index', name: 'Index finger', description: 'Index finger extended; the other fingers fold into the palm.', fingers: ['up','fold','fold','fold'], thumb: 'tucked' },
    { id: 'y', name: 'Y handshape', description: 'Thumb and little finger extended; the middle three fingers fold into the palm.', fingers: ['fold','fold','fold','up'], thumb: 'side' },
    { id: 'l', name: 'L handshape', description: 'Index finger points up and the thumb extends sideways to form an L.', fingers: ['up','fold','fold','fold'], thumb: 'side' },
    { id: 'o', name: 'O handshape', description: 'Thumb and index fingertips meet to make a small circle; the other fingers fold in.', fingers: ['touch','fold','fold','fold'], thumb: 'touch' },
    { id: 'full-o', name: 'Full O handshape', description: 'All fingertips curve around and meet the thumb to form a closed circle.', fingers: ['round','round','round','round'], thumb: 'round' },
    { id: 'fist', name: 'Closed fist', description: 'Fingers curl into the palm and the thumb wraps over them.', fingers: ['fold','fold','fold','fold'], thumb: 'wrap' },
    { id: 'irish-t', name: 'Irish T handshape', description: 'A bent index finger crosses over the top of the extended thumb; the other fingers stay closed.', fingers: ['t-bent','fold','fold','fold'], thumb: 't-under' },
    { id: 'flat-open', name: 'Flat open hand', description: 'Four fingers and thumb are straight and held slightly apart.', fingers: ['up','up','up','up'], thumb: 'side', spread: true },
    { id: 'n', name: 'N handshape', description: 'Index and middle fingers extend together; the other fingers fold into the palm.', fingers: ['up','up','fold','fold'], thumb: 'tucked', spread: false },
    { id: 'v', name: 'V handshape', description: 'Index and middle fingers extend apart; the other fingers fold into a fist.', fingers: ['up','up','fold','fold'], thumb: 'tucked', spread: true },
    { id: 'little', name: 'Little finger', description: 'Little finger extends from a closed hand.', fingers: ['fold','fold','fold','up'], thumb: 'tucked' },
    { id: 'bent-hand', name: 'Bent hand', description: 'The fingers stay together and bend forward at the knuckles.', fingers: ['bent','bent','bent','bent'], thumb: 'side', spread: false },
    { id: 'c', name: 'C handshape', description: 'Index finger and thumb curve toward each other to make a C; the other fingers fold in.', fingers: ['c-curve','fold','fold','fold'], thumb: 'c-curve' },
    { id: 'full-c', name: 'Full C handshape', description: 'All fingers and the thumb curve into one broad, open C shape.', fingers: ['c-curve','c-curve','c-curve','c-curve'], thumb: 'c-curve', spread: false },
    { id: 'closed-hand', name: 'Closed hand', description: 'Fingers make a fist and the thumb rests gently over the index finger.', fingers: ['fold','fold','fold','fold'], thumb: 'rest' },
    { id: 'claw', name: 'Claw handshape', description: 'Fingers curve forward as if gently grasping an object.', fingers: ['claw','claw','claw','claw'], thumb: 'claw' },
    { id: 'thumb-up', name: 'Good thumb', description: 'The thumb points upward while the other fingers close into the palm.', fingers: ['fold','fold','fold','fold'], thumb: 'up' },
    { id: 'm', name: 'M handshape', description: 'The first three fingers extend together; the thumb and little finger tuck in.', fingers: ['up','up','up','fold'], thumb: 'tucked', spread: false },
    { id: 'open-pinch', name: 'Open pinch', description: 'Index finger and thumb extend as if ready to pinch; the other fingers fold in.', fingers: ['pinch-up','fold','fold','fold'], thumb: 'pinch' },
    { id: 'bent-v', name: 'Bent V handshape', description: 'Index and middle fingers form a V and bend slightly; the other fingers fold in.', fingers: ['bent','bent','fold','fold'], thumb: 'tucked', spread: true }
  ];
  const $ = id => document.getElementById(id);
  const positions = [88, 109, 131, 153];
  function pathFinger(x, kind, height, width = 18) {
    const top = 57 + (153 - x) * 0.1;
    if (kind === 'fold') return `<path d="M${x-8} 157 C${x-12} 147 ${x-5} 137 ${x+5} 140 C${x+13} 143 ${x+10} 153 ${x+3} 155" fill="none" stroke="#634536" stroke-width="4" stroke-linecap="round"/><path d="M${x-7} 162 Q${x} 166 ${x+7} 162" fill="none" stroke="#edc6a6" stroke-width="3"/>`;
    if (kind === 'bent') return `<path d="M${x-8} 150 L${x-8} 104 Q${x-8} 91 ${x} 92 Q${x+8} 92 ${x+8} 103 L${x+8} 124 Q${x+8} 132 ${x+15} 134 Q${x+20} 137 ${x+16} 145 L${x+9} 157 Z" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/><path d="M${x-7} 116 Q${x} 121 ${x+7} 116" fill="none" stroke="#80583f" stroke-width="2"/>`;
    if (kind === 'c-curve' || kind === 'round') return `<path d="M${x-9} 150 L${x-9} 93 Q${x-9} 79 ${x} 78 Q${x+9} 78 ${x+9} 91 L${x+9} 118 Q${x+9} 128 ${x+4} 136 L${x+11} 145 Q${x+14} 151 ${x+7} 156 Z" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/><path d="M${x-6} 104 Q${x} 108 ${x+6} 104" fill="none" stroke="#80583f" stroke-width="2"/>`;
    if (kind === 'claw') return `<path d="M${x-8} 153 L${x-8} 104 Q${x-8} 91 ${x} 91 Q${x+8} 91 ${x+8} 103 L${x+8} 120 Q${x+8} 130 ${x+14} 132 Q${x+20} 135 ${x+14} 142 Q${x+7} 150 ${x-7} 153 Z" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/><path d="M${x-7} 120 Q${x} 125 ${x+7} 120" fill="none" stroke="#80583f" stroke-width="2"/>`;
    if (kind === 'pinch-up') return `<path d="M${x-9} 151 L${x-9} 106 Q${x-9} 93 ${x} 92 Q${x+9} 92 ${x+9} 104 L${x+9} 121 Q${x+9} 130 ${x+17} 133 Q${x+22} 136 ${x+17} 144 L${x+9} 153 Z" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/>`;
    if (kind === 't-bent') return `<path d="M${x-9} 151 L${x-9} 111 Q${x-9} 99 ${x} 99 Q${x+9} 99 ${x+9} 110 L${x+9} 125 Q${x+9} 132 ${x+16} 134 Q${x+21} 137 ${x+16} 145 L${x+8} 155 Z" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/>`;
    const h = height || top;
    return `<path d="M${x-width/2} 151 L${x-width/2} ${h+12} Q${x-width/2} ${h} ${x} ${h} Q${x+width/2} ${h} ${x+width/2} ${h+12} L${x+width/2} 151 Z" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/>`;
  }
  function thumbSvg(kind) {
    if (kind === 'side') return '<path d="M84 158 Q72 153 62 140 L48 126 Q42 119 48 113 Q54 108 61 115 L82 132" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/>';
    if (kind === 'up') return '<path d="M82 158 Q75 146 76 130 L78 97 Q79 84 88 83 Q98 83 98 96 L97 123" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/>';
    if (kind === 'wrap') return '<path d="M80 157 Q67 148 68 136 Q69 126 80 129 L102 140 Q113 145 111 154 Q108 163 99 162 L89 157 Q83 166 80 157 Z" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/>';
    if (kind === 'rest') return '<path d="M89 149 Q95 138 105 137 Q117 136 121 144 Q124 151 117 155 L101 161 Q92 162 89 156 Z" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/>';
    if (kind === 't-under') return '<path d="M80 158 Q69 151 72 142 Q75 135 83 139 L101 150" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/>';
    if (kind === 'tucked') return '<path d="M82 155 Q87 145 97 148" fill="none" stroke="#543a2e" stroke-width="4" stroke-linecap="round"/>';
    if (kind === 'pinch') return '<path d="M82 157 Q75 145 81 134 Q88 124 99 127 Q106 130 103 137" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/><path d="M96 131 L103 136" stroke="#543a2e" stroke-width="2" stroke-dasharray="2 3"/>';
    if (kind === 'touch') return '<path d="M82 156 Q76 137 85 123 Q91 114 100 119 Q108 125 101 134 Q95 143 95 151" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/>';
    if (kind === 'round' || kind === 'c-curve') return '<path d="M82 157 Q71 135 77 113 Q81 95 99 92" fill="none" stroke="#543a2e" stroke-width="14" stroke-linecap="round"/><path d="M82 157 Q71 135 77 113 Q81 95 99 92" fill="none" stroke="#c98e69" stroke-width="9" stroke-linecap="round"/>';
    if (kind === 'claw') return '<path d="M81 157 Q73 145 77 133 Q82 124 92 134" fill="#c98e69" stroke="#543a2e" stroke-width="3" stroke-linejoin="round"/>';
    return '';
  }
  function loopIllustration(shape) {
    const isLarge = shape.id === 'full-o' || shape.id === 'full-c';
    const isC = shape.id === 'c' || shape.id === 'full-c';
    const radius = isLarge ? 45 : 25;
    const cx = isLarge ? 125 : 116, cy = isLarge ? 104 : 108;
    const gesture = isC
      ? `<path d="M${cx+27} ${cy-radius+3} A${radius} ${radius} 0 1 0 ${cx+27} ${cy+radius-3}" fill="none" stroke="#543a2e" stroke-width="21" stroke-linecap="round"/><path d="M${cx+27} ${cy-radius+3} A${radius} ${radius} 0 1 0 ${cx+27} ${cy+radius-3}" fill="none" stroke="#c98e69" stroke-width="15" stroke-linecap="round"/>`
      : `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#543a2e" stroke-width="19"/><circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#c98e69" stroke-width="13"/>`;
    const palm = '<path d="M75 145 Q75 132 86 129 L158 129 Q174 132 177 147 L174 196 Q170 212 155 217 L101 217 Q82 212 78 195 Z" fill="#c98e69" stroke="#543a2e" stroke-width="4" stroke-linejoin="round"/><path d="M100 216 L101 235 M153 216 L152 235" stroke="#543a2e" stroke-width="4" stroke-linecap="round"/>';
    const folds = isLarge ? '' : '<path d="M83 161 Q90 148 99 158 M130 159 Q140 147 150 158" fill="none" stroke="#634536" stroke-width="4" stroke-linecap="round"/>';
    return `<svg class="handshape-illustration" viewBox="0 0 240 250" role="img" aria-label="Illustration of ${shape.name}" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="5" width="230" height="240" rx="20" fill="#f4f8f7"/>${palm}${folds}${gesture}</svg>`;
  }
  function illustration(shape) {
    if (['o','full-o','c','full-c'].includes(shape.id)) return loopIllustration(shape);
    const xs = shape.spread ? [78, 105, 135, 164] : positions;
    const fingers = shape.fingers.map((kind, i) => pathFinger(xs[i], kind, kind === 'up' ? [60,48,53,68][i] : 0, shape.spread ? 19 : 20)).join('');
    const palm = '<path d="M75 145 Q75 132 86 129 L158 129 Q174 132 177 147 L174 196 Q170 212 155 217 L101 217 Q82 212 78 195 Z" fill="#c98e69" stroke="#543a2e" stroke-width="4" stroke-linejoin="round"/><path d="M100 216 L101 235 M153 216 L152 235" stroke="#543a2e" stroke-width="4" stroke-linecap="round"/><path d="M94 169 Q116 178 157 168" fill="none" stroke="#9b694d" stroke-width="3" stroke-linecap="round"/>';
    const thumb = thumbSvg(shape.thumb);
    const accent = shape.id === 'full-o' ? '<ellipse cx="124" cy="104" rx="27" ry="29" fill="none" stroke="#543a2e" stroke-width="8"/>' : '';
    return `<svg class="handshape-illustration" viewBox="0 0 240 250" role="img" aria-label="Illustration of ${shape.name}" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="5" width="230" height="240" rx="20" fill="#f4f8f7"/>${fingers}${palm}${thumb}${accent}</svg>`;
  }
  let studyIndex = 0, quizDeck = [], quizIndex = 0, quizScore = 0, answered = false;
  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  const studyCard = $('handshape-study-card'), studyPosition = $('handshape-study-position');
  function showStudy() {
    const shape = shapes[studyIndex];
    studyPosition.textContent = `Handshape ${studyIndex + 1} of ${shapes.length}`;
    studyCard.replaceChildren();
    const art = document.createElement('div'); art.className = 'handshape-art'; art.innerHTML = illustration(shape);
    const name = document.createElement('h3'); name.textContent = shape.name;
    const description = document.createElement('p'); description.textContent = shape.description;
    studyCard.append(art, name, description);
    $('handshape-study-prev').disabled = studyIndex === 0;
    $('handshape-study-next').disabled = studyIndex === shapes.length - 1;
  }
  function startQuiz() {
    quizDeck = shuffle(shapes); quizIndex = 0; quizScore = 0;
    $('handshape-quiz-results').hidden = true; $('handshape-quiz-question').hidden = false;
    showQuestion();
  }
  function showQuestion() {
    if (quizIndex >= quizDeck.length) {
      $('handshape-quiz-question').hidden = true; $('handshape-quiz-results').hidden = false;
      $('handshape-quiz-score').textContent = `You identified ${quizScore} of ${quizDeck.length} handshapes correctly.`;
      $('handshape-quiz-restart').focus(); return;
    }
    answered = false;
    const target = quizDeck[quizIndex];
    $('handshape-quiz-progress').textContent = `Question ${quizIndex + 1} of ${quizDeck.length} · ${quizScore} correct so far`;
    $('handshape-quiz-art').innerHTML = illustration(target);
    $('handshape-quiz-art').setAttribute('aria-label', `Handshape illustration, question ${quizIndex + 1}`);
    $('handshape-quiz-feedback').textContent = '';
    $('handshape-quiz-next').hidden = true;
    const wrong = shuffle(shapes.filter(item => item.id !== target.id)).slice(0, 3);
    const options = shuffle([target, ...wrong]);
    const host = $('handshape-quiz-options'); host.replaceChildren();
    options.forEach(option => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'handshape-quiz-option'; button.textContent = option.name;
      button.addEventListener('click', () => {
        if (answered) return; answered = true;
        const correct = option.id === target.id; if (correct) quizScore++;
        host.querySelectorAll('button').forEach(item => { item.disabled = true; if (item.textContent === target.name) item.classList.add('correct'); });
        if (!correct) button.classList.add('incorrect');
        $('handshape-quiz-feedback').textContent = correct ? 'Correct.' : `Not quite. This is ${target.name}.`;
        $('handshape-quiz-progress').textContent = `Question ${quizIndex + 1} of ${quizDeck.length} · ${quizScore} correct so far`;
        $('handshape-quiz-next').hidden = false;
      });
      host.append(button);
    });
  }
  document.querySelectorAll('[data-handshape-view]').forEach(button => button.addEventListener('click', () => {
    const practice = button.dataset.handshapeView === 'practice';
    document.querySelectorAll('[data-handshape-view]').forEach(tab => { const active = tab === button; tab.setAttribute('aria-pressed', String(active)); });
    $('handshape-study-panel').hidden = practice; $('handshape-practice-panel').hidden = !practice;
    if (practice && !quizDeck.length) startQuiz();
  }));
  $('handshape-study-prev').addEventListener('click', () => { if (studyIndex > 0) studyIndex--; showStudy(); });
  $('handshape-study-next').addEventListener('click', () => { if (studyIndex < shapes.length - 1) studyIndex++; showStudy(); });
  $('handshape-quiz-next').addEventListener('click', () => { quizIndex++; showQuestion(); });
  $('handshape-quiz-restart').addEventListener('click', startQuiz);
  showStudy();
})();
