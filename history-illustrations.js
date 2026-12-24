'use strict';
((root) => {
  const scenes = {
    book: { label: 'an open book', art: '<path d="M300 122c-39-29-82-32-127-17v120c45-15 88-12 127 17m0-120c39-29 82-32 127-17v120c-45-15-88-12-127 17"/><path d="M300 122v120m-99-91c24-5 46-2 66 7m-66 16c24-5 46-2 66 7m132-30c-24-5-46-2-66 7m66 16c-24-5-46-2-66 7"/>' },
    speech: { label: 'speech bubbles', art: '<path d="M165 116h170a26 26 0 0 1 26 26v70a26 26 0 0 1-26 26h-92l-49 36v-36h-29a26 26 0 0 1-26-26v-70a26 26 0 0 1 26-26z"/><path d="M300 166h112a24 24 0 0 1 24 24v48a24 24 0 0 1-24 24h-19v31l-42-31h-51"/><circle cx="198" cy="177" r="7"/><circle cx="242" cy="177" r="7"/><circle cx="286" cy="177" r="7"/>' },
    school: { label: 'a school building', art: '<path d="m144 157 156-73 156 73M164 157h272v133H164zM188 177v90m54-90v90m116-90v90m54-90v90M145 290h310M274 206h52v84h-52z"/><path d="M266 126h68v31h-68z"/>' },
    sound: { label: 'sound waves and a listening device', art: '<path d="M154 181c0-74 57-125 127-125 74 0 130 56 130 128v37c0 39-31 70-70 70h-32"/><path d="M253 179c0-23 16-41 37-41 23 0 39 18 39 41v53c0 20-15 35-35 35h-24"/><path d="M128 228c-17-17-17-45 0-62m345 0c17 17 17 45 0 62M285 308h89"/>' },
    people: { label: 'a group of people', art: '<circle cx="300" cy="123" r="42"/><path d="M222 286v-38a78 78 0 0 1 156 0v38z"/><circle cx="168" cy="164" r="31"/><path d="M112 281v-25a56 56 0 0 1 82-49m238 74v-25a56 56 0 0 0-82-49"/><circle cx="432" cy="164" r="31"/>' },
    protest: { label: 'a community megaphone', art: '<path d="m163 177 168-62v130l-168-62zM163 177v69h48l28 65h47l-37-76m112-80 31-32m-31 164 31 32m18-97h48"/><path d="M141 153v48"/>' },
    building: { label: 'a civic building', art: '<path d="m145 150 155-74 155 74M165 150h270M181 176v91m67-91v91m104-91v91m67-91v91M153 267h294v27H153zM135 294h330"/><path d="M273 104h54"/>' },
    theatre: { label: 'theatre masks', art: '<path d="M142 130c0-30 44-49 101-40 35 5 57 19 57 41v91c0 41-35 72-78 72s-80-31-80-72z"/><path d="M300 132c14-21 48-34 88-34 46 0 70 15 70 37v73c0 39-32 68-73 68-38 0-68-25-73-59"/><path d="M182 172h20m47 0h20m-73 50c18 19 37 19 55 0m50-27c19-19 38-19 57 0m-57 49c18-10 35-10 53 0"/>' },
    media: { label: 'a broadcast screen', art: '<rect x="126" y="101" width="348" height="191" rx="22"/><path d="M170 143h178v106H170zM377 148h55m-55 35h55m-55 35h55M215 292v34m170-34v34m-201 0h232"/><circle cx="305" cy="195" r="32"/><path d="m298 176 31 19-31 19z"/>' },
    sport: { label: 'a ball and laurel leaves', art: '<circle cx="300" cy="190" r="88"/><path d="m300 102 28 40-28 32-28-32zM212 190l46-7 15 36-34 29m149-58-46-7-15 36 34 29m-61-8 28 40m-56 0 28-40M123 290c35-36 55-81 59-136m-52 93 35 2m-24-43 34 10m-39-52 34 15m278 111c-35-36-55-81-59-136m52 93-35 2m24-43-34 10m39-52-34 15"/>' },
    globe: { label: 'a globe', art: '<circle cx="300" cy="190" r="112"/><path d="M188 190h224M300 78c-34 31-52 69-52 112s18 81 52 112m0-224c34 31 52 69 52 112s-18 81-52 112M211 120h178M211 260h178"/><path d="M267 319h66m-33-17v17m-64 18h128"/>' },
    network: { label: 'connected community circles', art: '<path d="M180 140 300 92l120 48v105l-120 51-120-51z"/><circle cx="180" cy="140" r="28"/><circle cx="300" cy="92" r="28"/><circle cx="420" cy="140" r="28"/><circle cx="420" cy="245" r="28"/><circle cx="300" cy="296" r="28"/><circle cx="180" cy="245" r="28"/><circle cx="300" cy="194" r="34"/><path d="m204 130 70-28m-70 57-2 58m28 39 45 22m50 0 45-22m28-39-2-58m-98 1 70-28m-70 46v-65m0 99v58m-34-58-62 44m130-44 62 44"/>' },
  };

  const categoryScene = {
    Technology: 'sound', Activism: 'protest', Education: 'school', Organisations: 'building',
    Rights: 'protest', Language: 'speech', People: 'people', Arts: 'theatre', Sport: 'sport',
    Media: 'media', Community: 'network', Global: 'globe',
  };

  const rules = [
    [/\b(ear trumpet|hearing aid|akouphone|acoustic|implant|eardrum|conduction|sound|vibration)\b/i, 'sound'],
    [/\b(sign language|signs|fingerspell\w*|interpreter|communicat\w*)\b/i, 'speech'],
    [/\b(school|academy|teacher|teach\w*|student|education|college|university|asylum)\b/i, 'school'],
    [/\b(publish\w*|book|pamphlet|alphabet|manual alphabet|chart|author|novel|story|print\w*)\b/i, 'book'],
    [/\b(society|association|congress|club|community|federation|institution|organisation)\b/i, 'network'],
    [/\b(act\b|rights|ban\w*|campaign\w*|protest\w*|resolution\w*|law|court|petition)\b/i, 'protest'],
    [/\b(film|television|media|radio|newspaper|broadcast|press|screen)\b/i, 'media'],
    [/\b(theatre|actor|artist|artwork|opera|performance|play\b|music|poem)\b/i, 'theatre'],
    [/\b(sport|football|cricket|tennis|olympic|athlete|match|champion)\b/i, 'sport'],
    [/\b(world|international|global|overseas|continent|country|countries)\b/i, 'globe'],
    [/\b(born|birth|person|people|princess|prince|queen|king|deaf man|deaf woman)\b/i, 'people'],
  ];

  function chooseScene(card) {
    const content = [card.title, card.description, card.significance, ...(card.categories || [])].join(' ');
    for (const [pattern, key] of rules) if (pattern.test(content)) return key;
    return categoryScene[card.categories?.[0]] || 'building';
  }

  function render(card) {
    const key = chooseScene(card);
    const scene = scenes[key];
    const category = card.categories?.[0] || 'History';
    const seed = [...String(card.id || card.title || '')].reduce((n, char) => (n * 31 + char.charCodeAt(0)) >>> 0, 7);
    const accents = Array.from({ length: 5 }, (_, i) => {
      const x = 76 + ((seed >>> (i * 4)) % 448);
      const y = 50 + ((seed >>> (i * 3 + 2)) % 260);
      return `<circle cx="${x}" cy="${y}" r="${i % 2 ? 3 : 5}" class="illustration-spark"/>`;
    }).join('');
    const svg = `<svg class="card-illustration" viewBox="0 0 600 360" aria-hidden="true" focusable="false"><rect x="20" y="20" width="560" height="320" rx="34" class="illustration-frame"/><path d="M74 306c101-28 160 16 226-4s136-43 226-5" class="illustration-horizon"/>${accents}<g class="illustration-main">${scene.art}</g></svg>`;
    return { key, label: `Temporary illustration of ${scene.label}, generated for a ${category} history card.`, svg };
  }

  root.BSLHistoryIllustrations = Object.freeze({ render, chooseScene });
})(window);
