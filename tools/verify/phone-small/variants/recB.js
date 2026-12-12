const c = document.querySelector('[data-story-card] > div:nth-child(2) > div');
if (c && !c.dataset.cut) { const m = /^.*?[.!?](\s|$)/.exec(c.textContent); if (m) c.textContent = m[0].trim(); c.dataset.cut = '1'; }
