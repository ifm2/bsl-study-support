'use strict';
(() => {
  const labels = [...document.querySelectorAll('[data-site-last-updated]')];
  if (!labels.length) return;

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });

  function display(date) {
    const parts = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, part.value]));
    return `Last updated: ${parts.day}-${parts.month}-${parts.year}, ${parts.hour}:${parts.minute}`;
  }

  function setAll(value) {
    labels.forEach(label => { label.textContent = value; });
  }

  async function update() {
    try {
      const response = await fetch('https://api.github.com/repos/ifm2/bsl-study-support/commits/main', {
        headers: { Accept: 'application/vnd.github+json' }, cache: 'default'
      });
      if (!response.ok) throw new Error('GitHub update lookup failed');
      const commit = await response.json();
      const date = new Date(commit.commit.committer.date || commit.commit.author.date);
      if (Number.isNaN(date.getTime())) throw new Error('Invalid commit date');
      setAll(display(date));
    } catch (_) {
      setAll('Last updated: unavailable');
    }
  }

  update();
})();
