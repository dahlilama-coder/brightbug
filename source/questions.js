// How each kind of question looks and is checked. Each one draws itself into `el`, calls
// report.ready(true) when it can be checked, or report.done() when it finishes by itself.
// Matching pairs also calls report.tried(good) after each try that leaves some to go.
// It returns right() and reveal(), which locks the question and marks the right answer.
const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const keys = list => list.map((_, k) => k);
const mark = (el, good) => { el.classList.add(good ? 'right' : 'wrong'); el.insertAdjacentHTML('beforeend', icon(good ? 'check' : 'cross')); };

// Shared by multiple choice, fill in the blank, and true or false.
function pickOne(el, options, answer, order, report, onPick) {
  let picked = null;
  el.insertAdjacentHTML('beforeend', `<div class="opts" role="group" aria-label="Answers">${order.map((k, n) => `<button class="opt" data-k="${k}" aria-pressed="false"><span class="num" aria-hidden="true">${n + 1}</span><span class="words-in">${options[k]}</span></button>`).join('')}</div>`);
  const buttons = [...el.querySelectorAll('.opt')];
  el.onclick = e => {
    const b = e.target.closest('.opt');
    if (!b || b.disabled) return;
    picked = +b.dataset.k;
    for (const o of buttons) o.setAttribute('aria-pressed', o === b);
    onPick?.(options[picked]);
    report.ready(true);
  };
  return {
    right: () => picked === answer,
    reveal() {
      for (const b of buttons) { b.disabled = true; const k = +b.dataset.k; if (k === answer) mark(b, true); else if (k === picked) mark(b, false); }
      onPick?.(options[answer]);
    }
  };
}

const QUESTIONS = {
  choice: { draw: (el, [options, answer], report) => pickOne(el, options, answer, shuffle(keys(options)), report) },

  tf: { title: 'True or false?', draw: (el, [truth], report) => pickOne(el, ['True', 'False'], truth ? 0 : 1, [0, 1], report) },

  blank: {
    title: 'Fill in the blank',
    text: ask => ask.replace('___', '<span class="gap" id="gap"><span class="sr">blank</span></span>'),
    draw: (el, [options, answer], report) => pickOne(el, options, answer, shuffle(keys(options)), report, word => { $('gap').textContent = word; $('gap').classList.add('full'); })
  },

  // Choose one on each side. Finishes by itself when everything is matched.
  pairs: {
    draw(el, [pairs], report) {
      const side = s => `<div class="opts">${shuffle(keys(pairs)).map(k => `<button class="opt" data-side="${s}" data-k="${k}" aria-pressed="false"><span class="words-in">${pairs[k][s]}</span></button>`).join('')}</div>`;
      el.innerHTML = `<div class="pairs">${side(0)}${side(1)}</div>`;
      let first = null, left = pairs.length, slips = 0;
      el.onclick = e => {
        const b = e.target.closest('.opt');
        if (!b || b.disabled) return;
        for (const w of el.querySelectorAll('.wrong')) { w.classList.remove('wrong'); w.querySelector('.i').remove(); }
        first?.setAttribute('aria-pressed', false);
        if (!first || first.dataset.side === b.dataset.side) { first = first === b ? null : b; first?.setAttribute('aria-pressed', true); return report.note(''); }
        const good = first.dataset.k === b.dataset.k;
        for (const t of [first, b]) { mark(t, good); t.disabled = good; }
        first = null;
        if (good) left--; else slips++;
        report.note(good ? `Matched. ${left} to go.` : 'Those two do not go together. Try another.');
        left ? report.tried(good) : report.done();
      };
      return { right: () => !slips, reveal() {}, verdict: () => `All matched, with ${plural(slips, 'wrong try', 'wrong tries')}.` };
    }
  },

  // Choose the steps in order. Choosing a numbered step takes it out again.
  order: {
    hint: 'Choose them in order. Choose one again to take it out.',
    draw(el, [steps], report) {
      let order;
      do order = shuffle(keys(steps)); while (order.every((k, n) => k === n));
      let chosen = [];
      el.innerHTML = `<div class="opts">${order.map(k => `<button class="opt" data-k="${k}" aria-pressed="false"><span class="num"></span><span class="words-in">${steps[k]}</span></button>`).join('')}</div>`;
      el.onclick = e => {
        const b = e.target.closest('.opt');
        if (!b || b.disabled) return;
        const k = +b.dataset.k;
        chosen = chosen.includes(k) ? chosen.filter(c => c !== k) : [...chosen, k];
        for (const o of el.querySelectorAll('.opt')) { const at = chosen.indexOf(+o.dataset.k); o.querySelector('.num').textContent = at < 0 ? '' : at + 1; o.setAttribute('aria-pressed', at >= 0); }
        report.ready(chosen.length === steps.length);
      };
      return {
        right: () => chosen.every((k, n) => k === n),
        reveal() {
          const box = el.querySelector('.opts');
          for (const k of keys(steps)) { const b = box.querySelector(`[data-k="${k}"]`); b.disabled = true; b.setAttribute('aria-pressed', false); b.querySelector('.num').textContent = k + 1; if (chosen[k] === k) mark(b, true); else b.insertAdjacentHTML('beforeend', `<span class="yours">You put this ${['1st', '2nd', '3rd'][chosen.indexOf(k)] || chosen.indexOf(k) + 1 + 'th'}</span>`); box.append(b); }
        },
        verdict: () => 'Not quite. This is the right order.'
      };
    }
  },

  // Put each item under one of two labels.
  sort: {
    draw(el, [labels, items], report) {
      const picked = {};
      el.innerHTML = `<ul class="sorts">${shuffle(keys(items)).map(k => `<li data-k="${k}"><span class="words-in" id="item-${k}">${items[k][0]}</span><span class="two" role="group" aria-labelledby="item-${k}">${labels.map((t, s) => `<button data-s="${s}" aria-pressed="false">${t}</button>`).join('')}</span></li>`).join('')}</ul>`;
      el.onclick = e => {
        const b = e.target.closest('[data-s]');
        if (!b || b.disabled) return;
        picked[b.closest('li').dataset.k] = +b.dataset.s;
        for (const o of b.parentNode.children) o.setAttribute('aria-pressed', o === b);
        report.ready(Object.keys(picked).length === items.length);
      };
      const good = k => picked[k] === items[k][1];
      return {
        right: () => items.every((_, k) => good(k)),
        reveal() {
          for (const li of el.querySelectorAll('li')) {
            const k = +li.dataset.k;
            for (const b of li.querySelectorAll('button')) { b.disabled = true; const s = +b.dataset.s; if (s === items[k][1]) b.className = 'yes'; else if (s === picked[k]) b.className = 'no'; }
            mark(li, good(k));
          }
        },
        verdict: () => 'Not quite. The right ones are in green.'
      };
    }
  }
};
