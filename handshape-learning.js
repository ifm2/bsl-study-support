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
  const imageFile = {
    flat: 'flat-hand.webp', index: 'index-finger.webp', y: 'y-handshape.webp', l: 'l-handshape.webp',
    o: 'o-handshape.webp', 'full-o': 'full-o-handshape.webp', fist: 'closed-fist.webp',
    'irish-t': 'irish-t-handshape.webp', 'flat-open': 'flat-open-hand.webp', n: 'n-handshape.webp',
    v: 'v-handshape.webp', little: 'little-finger.webp', 'bent-hand': 'bent-hand.webp',
    c: 'c-handshape.webp', 'full-c': 'full-c-handshape.webp', 'closed-hand': 'closed-hand.webp',
    claw: 'claw-handshape.webp', 'thumb-up': 'thumb-up.webp', m: 'm-handshape.webp',
    'open-pinch': 'open-pinch.webp', 'bent-v': 'bent-v.webp'
  };
  function illustration(shape) {
    const filename = imageFile[shape.id];
    if (!filename) return '';
    return `<img class="handshape-illustration" src="assets/handshapes/${filename}" alt="Anime-style illustration of ${shape.name.toLowerCase()} handshape">`;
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
