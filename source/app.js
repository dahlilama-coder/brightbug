/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id);
const icon = name => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

const lessons = DAYS.flatMap((day, d) => day.l.map(lesson => {
  const [question, options, right, why] = lesson.q, more = EXERCISES[lesson.id];
  // The lesson's main question comes second, so each round opens with a quick one.
  const all = [[lesson.id + '-1', more[0]], [lesson.id + '-q', ['choice', question, options, right, why]], ...more.slice(1).map((x, k) => [`${lesson.id}-${k + 2}`, x])];
  return { ...lesson, d, asks: all.map(([id, [type, ask, ...rest]]) => ({ id, type, ask, rest, why: rest.at(-1) })) };
}));
const total = lessons.length;
const byId = Object.fromEntries(lessons.map(l => [l.id, l]));
const askById = Object.fromEntries(lessons.flatMap(l => l.asks).map(x => [x.id, x]));

// A calendar day in local time, as 2026-12-22. day(1) is tomorrow.
const day = (offset = 0) => {
  const d = new Date();
  d.setHours(12);
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/* ---------- Saved progress ----------
   Same key and version as before, so earlier progress and backups still open. Newer parts:
   days {date: points}, goal, miss {question: {box, due}}, round (the one in progress). */
const KEY = 'ai-from-day-one';
const GOALS = { 10: 'about one lesson a day', 20: 'about two lessons a day', 40: 'about three or four lessons a day' };
const GAPS = [1, 3, 7, 14]; // days until a missed question comes back, longer each time it goes well
const fresh = () => ({ v: 1, at: lessons[0].id, done: {}, ticks: {}, days: {}, goal: 20, miss: {}, round: null });

// Keeps only what this version of the course understands.
function clean(raw) {
  const s = fresh(), whole = n => Number.isInteger(n) && n >= 0;
  if (byId[raw?.at]) s.at = raw.at;
  if (GOALS[raw?.goal]) s.goal = +raw.goal;
  for (const l of lessons) {
    if (raw?.done?.[l.id]) s.done[l.id] = 1;
    const ticks = raw?.ticks?.[l.id];
    if (Array.isArray(ticks) && l.tryit) s.ticks[l.id] = [...new Set(ticks)].filter(k => whole(k) && k < l.tryit.length);
  }
  for (const [date, points] of Object.entries(raw?.days || {})) if (/^\d{4}-\d\d-\d\d$/.test(date) && whole(points) && points) s.days[date] = points;
  for (const [id, m] of Object.entries(raw?.miss || {})) if (askById[id] && whole(m?.box) && m.box < GAPS.length && /^\d{4}-\d\d-\d\d$/.test(m.due)) s.miss[id] = { box: m.box, due: m.due };
  const r = raw?.round, asks = list => Array.isArray(list) && list.every(id => askById[id]);
  if (r && whole(r.i) && asks(r.again) && asks(r.missed) && (byId[r.id] || (asks(r.list) && r.list.length))) {
    s.round = { id: byId[r.id] ? r.id : null, list: byId[r.id] ? null : r.list, i: r.i, again: r.again, missed: r.missed };
    if (r.i > steps(s.round).length) s.round = null;
  }
  return s;
}

function load() {
  let text = null;
  try {
    text = localStorage.getItem(KEY);
    localStorage.setItem(KEY + '-test', '1');
    localStorage.removeItem(KEY + '-test');
  } catch { warnNotSaving(); }
  if (!text) return fresh();
  try {
    const raw = JSON.parse(text);
    if (typeof raw?.done !== 'object') throw new Error('not saved progress');
    return clean(raw);
  } catch {
    try { localStorage.setItem(KEY + '-damaged', text); } catch {}
    notice('Your saved progress could not be read, so Brightbug has started from the beginning. If you have a backup, you can open it.');
    return fresh();
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { warnNotSaving(); }
}

function notice(text, button = '<button class="btn" data-view="progress">Go to backup</button>', tip = false) {
  $('notice').innerHTML = `${icon(tip ? 'check' : 'alert')}<p>${text}</p>${button}<button class="btn" data-dismiss>Dismiss</button>`;
  $('notice').className = tip ? 'tip' : '';
  $('notice').hidden = false;
}
const warnNotSaving = () => notice('Your progress is not being saved on this device right now. Save a backup before you close Brightbug.');

let state = load();
let view = 'learn', reading = null, chosenStop = null, result = null, asking = null, shownDay = day();

const isDone = l => !!state.done[l.id];
const doneCount = (list = lessons) => list.filter(isDone).length;
const inDay = d => lessons.filter(l => l.d === d);
const firstOpen = () => lessons.find(l => !isDone(l));
const nextUp = () => byId[state.round?.id] || (isDone(byId[state.at]) ? lessons.slice(lessons.indexOf(byId[state.at])).find(l => !isDone(l)) || firstOpen() : byId[state.at]);
const ticksOf = id => state.ticks[id] || [];
const hasProgress = () => doneCount() || Object.keys(state.days).length || Object.values(state.ticks).some(t => t.length);

/* ---------- Streak, points and review ---------- */
const pointsToday = () => state.days[day()] || 0;
function streak() {
  let back = pointsToday() ? 0 : 1, n = 0;
  while (state.days[day(-back)]) { n++; back++; }
  return n;
}
function longest() {
  let best = 0, run = 0, last = null;
  for (const date of Object.keys(state.days).sort()) {
    const at = Date.parse(date + 'T00:00Z');
    run = at - last === 864e5 ? run + 1 : 1;
    last = at;
    best = Math.max(best, run);
  }
  return best;
}
const due = () => Object.keys(state.miss).filter(id => state.miss[id].due <= day()).sort((a, b) => state.miss[a].due.localeCompare(state.miss[b].due));

// Missed questions come back tomorrow. Each time one goes well it waits longer, then it is learned.
function schedule(id, good) {
  const m = state.miss[id];
  if (!good) state.miss[id] = { box: 0, due: day(GAPS[0]) };
  else if (m && m.due <= day()) {
    if (m.box + 1 < GAPS.length) state.miss[id] = { box: m.box + 1, due: day(GAPS[m.box + 1]) };
    else delete state.miss[id];
  }
}

/* ---------- Rounds: one small step per screen ---------- */
function plain(html) { return html.replace(/<[^>]+>/g, ''); }

// Short paragraphs share a screen. A guided exercise keeps the paragraph that introduces it.
function cardsOf(l) {
  const cards = [], texts = l.lab ? l.p.slice(0, -1) : l.p;
  for (const p of texts) {
    const last = cards.at(-1);
    if (last && plain(last.html).length + plain(p).length < 330) last.html += `<p>${p}</p>`;
    else cards.push({ html: `<p>${p}</p>` });
  }
  if (l.lab) cards.push({ html: `<p>${l.p.at(-1)}</p>`, lab: l.lab });
  return cards;
}
function steps(r) {
  const l = byId[r.id], asks = [...(l ? l.asks.map(x => x.id) : r.list), ...r.again].map(ask => ({ ask }));
  return l ? [...cardsOf(l), ...asks, ...(l.tryit ? [{ todo: l.tryit }] : [])] : asks;
}
const minutes = l => Math.max(2, Math.round(plain(l.p.join(' ')).split(' ').length / 180 + 1.8 + (l.lab ? 1 : 0)));

function startLesson(id) {
  if (state.round?.id !== id) state.round = { id, list: null, i: 0, again: [], missed: [] };
  state.at = id;
  save();
  openView('round');
}
function startReview(list) {
  state.round = { id: null, list, i: 0, again: [], missed: [] };
  save();
  openView('round');
}

const react = mood => { $('guide').innerHTML = blink(mood); };
function drawSound() {
  $('sound').innerHTML = icon(soundOn ? 'sound' : 'mute');
  $('sound').setAttribute('aria-pressed', soundOn);
  $('sound').title = soundOn ? 'Sounds are on' : 'Sounds are off';
}

function drawStep() {
  const r = state.round, all = steps(r), step = all[r.i], l = byId[r.id];
  if (!step) return finishRound(); // closed right after the last question
  react('calm');
  drawSound();
  asking = null;
  $('main').className = 'c' + (l ? l.d % 5 : 4);
  $('steps').style.width = `${100 * r.i / all.length}%`;
  $('steps').parentNode.setAttribute('aria-valuenow', Math.round(100 * r.i / all.length));
  $('count').textContent = `${r.i + 1} of ${all.length}`;
  $('bar').className = '';
  $('say').innerHTML = '';
  $('prev').hidden = !(r.i > 0 && !step.ask && !all[r.i - 1].ask);
  setGo(r.i === all.length - 1 && !step.ask ? 'Finish' : 'Continue');
  if (step.ask) drawAsk(askById[step.ask], r.again.includes(step.ask) && r.i >= all.length - r.again.length - (l?.tryit ? 1 : 0));
  else if (step.todo) {
    $('view').innerHTML = `<div class="step"><h1 tabindex="-1">Try it for real</h1><p class="lead">Do these now, or finish the lesson and come back to them later.${l.desk ? DESK : ''}</p>${todoList(l)}</div>`;
  } else {
    $('view').innerHTML = `<div class="step"><h1 tabindex="-1">${l.t}</h1><div class="card">${step.html}</div>${step.lab ? '' : `<div class="talk">${blink(r.i ? 'calm' : 'hello')}</div>`}<div id="lab"></div></div>`;
    if (step.lab) LABS[step.lab]($('lab'));
    else $('guide').innerHTML = '';
  }
}

function drawAsk(x, again) {
  const kind = QUESTIONS[x.type];
  $('view').innerHTML = `<div class="step"><h1 tabindex="-1">${kind.title || x.ask}</h1>${kind.title ? `<p class="sentence">${kind.text ? kind.text(x.ask) : x.ask}</p>` : ''}${again ? '<p class="lead">You missed this one earlier. Have another go.</p>' : kind.hint ? `<p class="lead">${kind.hint}</p>` : ''}<div id="ask"></div></div>`;
  setGo('Check', false);
  asking = { x, ...kind.draw($('ask'), x.rest, { ready: on => setGo('Check', on), done: checkAnswer, note: text => { $('say').textContent = text; }, tried: good => { react(good ? 'hello' : 'think'); play(good ? 'match' : 'wrong'); } }) };
}

const PRAISE = ["That's right!", 'Yes, exactly!', "You've got it!", 'Spot on!'];
const DESK = ' The steps describe the menus on a computer. On a phone, the same things may be in a different place.';

function setGo(text, on = true) { $('go').textContent = text; $('go').disabled = !on; }

function checkAnswer() {
  const r = state.round, { x } = asking, good = asking.right();
  asking.reveal();
  schedule(x.id, good && !r.missed.includes(x.id));
  if (!good) { r.again.push(x.id); if (!r.missed.includes(x.id)) r.missed.push(x.id); }
  r.i++;
  save();
  $('bar').className = good ? 'right' : 'wrong';
  react(good ? 'cheer' : 'think');
  play(good ? 'right' : 'wrong');
  $('say').innerHTML = `<b>${good ? PRAISE[r.i % PRAISE.length] : asking.verdict?.() || 'Not quite.'}</b> ${x.why}`;
  asking = null;
  setGo(r.i === steps(r).length ? 'Finish' : 'Continue');
  $('steps').style.width = `${100 * r.i / steps(r).length}%`;
  $('go').dataset.checked = '1';
  $('go').focus({ preventScroll: true });
  letScroll();
}

function goOn() {
  const r = state.round;
  if (asking) return checkAnswer();
  if ($('go').dataset.checked) delete $('go').dataset.checked;
  else r.i++;
  if (r.i >= steps(r).length) return finishRound();
  save();
  drawStep();
  $('view').scrollTop = 0;
  focusTitle();
}

function finishRound() {
  const r = state.round, l = byId[r.id], count = l ? l.asks.length : r.list.length;
  const points = 2 * (count - r.missed.length) + r.missed.length + 6, before = pointsToday();
  state.days[day()] = before + points;
  const courseDone = l && !isDone(l) && doneCount() === total - 1;
  if (l) state.done[l.id] = 1;
  state.round = null;
  if (installed()) navigator.storage?.persist?.().catch(() => {}); // ask the phone not to clear it
  chosenStop = null;
  result = { l, points, count, missed: r.missed.length, goalMet: before < state.goal && before + points >= state.goal, courseDone };
  save();
  openView('finish');
  play('finish', ...(courseDone ? ['course'] : result.goalMet ? ['goal'] : []));
}

/* ---------- Moving around ---------- */
function openView(name) {
  view = name;
  if (view === 'round') play();
  else if (updateReady) tellUpdated();
  delete $('go').dataset.checked;
  render();
  $('view').scrollTop = 0;
  if (view === 'learn' && doneCount()) toNextStop();
  focusTitle();
  keepBack();
}

// A phone's Back button goes to the Learn page first, and closes the app only from there. For that,
// the browser remembers one extra step whenever another page is open.
let stepping = false;
const away = () => history.state === 'away';
function keepBack() {
  if (view !== 'learn') { if (!away()) history.pushState('away', ''); }
  else if (away()) { stepping = true; history.back(); }
}
addEventListener('popstate', () => {
  if (stepping) { stepping = false; keepBack(); }
  else if (view !== 'learn') openView('learn');
});

// Puts the keyboard at the top of the page, so Tab, arrows and Page Down work from there.
const focusTitle = () => $('view').querySelector('h1')?.focus({ preventScroll: true });

/* ---------- Drawing ---------- */
function render() {
  shownDay = day();
  const inRound = view === 'round';
  document.body.classList.toggle('in-round', inRound);
  $('top').hidden = $('bar').hidden = !inRound;
  renderSide();
  try { VIEWS[view](); }
  catch (e) {
    console.error(e);
    $('top').hidden = $('bar').hidden = true;
    document.body.classList.remove('in-round');
    $('view').innerHTML = '<div class="sheet"><h1 tabindex="-1">This page could not be shown</h1><p class="lead">Your progress is safe. Choose another page from the menu, or close Brightbug and open it again.</p></div>';
  }
  tintBar();
  letScroll();
}

// With nothing in it to tab to, the scrolling area itself takes the keyboard.
function letScroll() {
  const v = $('view');
  v.querySelector('button:enabled,a[href],input,summary') ? v.removeAttribute('tabindex') : v.tabIndex = 0;
}

function renderSide() {
  const n = doneCount(), waiting = due().length;
  $('total').textContent = n === total ? `All ${total} lessons done` : `${n} of ${total} lessons done`;
  $('totalbar').style.width = `${100 * n / total}%`;
  $('waiting').hidden = !waiting;
  $('waiting').innerHTML = `${waiting}<span class="sr"> ready</span>`;
  const fresh = unseen().length;
  $('unread').hidden = !fresh;
  $('unread').innerHTML = `${fresh}<span class="sr"> new</span>`;
  const here = { read: 'learn', finish: 'learn' }[view] || view;
  for (const b of $('side').querySelectorAll('[data-view]')) b.dataset.view === here ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
}

const todoList = l => `<div class="steps">${l.tryit.map((t, k) => `<label><input type="checkbox" data-of="${l.id}" data-step="${k}"${ticksOf(l.id).includes(k) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;

// The phone's own status bar takes the color of the top of the page.
const night = matchMedia('(prefers-color-scheme: dark)');
const tintBar = () => { document.querySelector('meta[name=theme-color]').content = getComputedStyle($('view').querySelector('.hero,.party') || document.body).backgroundColor; };
night.addEventListener('change', tintBar);
const banner = (color, mood, title, text, more = '') => `<header class="hero tone ${color}"><div class="hi">${blink(mood)}<div><h1 tabindex="-1">${title}</h1><p>${text}</p>${more}</div></div></header>`;
// On a short screen the open stop goes to the top, so that all of it can be seen.
const toNextStop = () => document.querySelector('.stop.open')?.scrollIntoView({ block: $('view').clientHeight < 460 ? 'start' : 'center' });
const longDate = date => new Date(date + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const WORDMARK = '<svg class="mark" viewBox="0 0 582 140" aria-hidden="true"><use href="#wordmark"/></svg>';
const LOOP = 'M40 72C130 78 236 66 236 6C236 -38 172 -38 172 6C172 66 300 78 396 40'; // the same path as .flyer in styles.css

function week() {
  const letters = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return `<ol class="week">${[6, 5, 4, 3, 2, 1, 0].map(back => { const date = day(-back), name = letters[new Date(date + 'T12:00').getDay()], on = !!state.days[date]; return `<li class="${on ? 'on' : ''}${back ? '' : ' now'}"><span aria-hidden="true">${name[0]}</span><span class="sr">${back ? name : 'Today'}: ${on ? 'done' : 'not done'}</span></li>`; }).join('')}</ol>`;
}

const VIEWS = {
  learn() {
    const n = doneCount(), next = nextUp(), days = streak(), points = pointsToday(), waiting = due().length;
    const open = chosenStop || (n && next?.id), launch = unseen().find(x => x.model && x.date >= day(-14));
    const [mood, title, text] = !n ? ['hello', "Hi, I'm Blink!", "I'll light the way, one short lesson at a time. You don't need to know anything yet."]
      : !next ? ['cheer', 'You lit up the whole route!', 'Come back to any stop, or keep your streak going with a review.']
      : points >= state.goal ? ['cheer', 'Goal reached!', 'Anything more today is a bonus.']
      : points ? ['cheer', 'Nice work today!', `${plural(state.goal - points, 'more point')} and you reach your goal.`]
      : days ? ['hello', 'Keep your light on!', 'Do one lesson or review today to keep your streak.']
      : ['hello', 'Welcome back!', 'One short lesson starts a new streak.'];
    $('view').innerHTML = `<div class="sheet"><section class="hero" aria-label="Today">${WORDMARK}
        <div class="hi">${blink(mood)}<div><h1 tabindex="-1">${title}</h1><p>${text}</p>${n ? '' : `<button class="btn primary" data-start="${next.id}">${state.round ? 'Continue' : 'Start the first lesson'}</button>`}</div></div>
        ${n ? `<div class="today"><div><p>${days ? `${days}-day streak` : 'No streak yet'}</p>${week()}</div><div><p>${points} of ${state.goal} points today</p><div class="bar"><b style="width:${Math.min(100, 100 * points / state.goal)}%"></b></div></div></div>` : ''}</section>
      ${wantsInstall() ? installCard() : ''}
      ${waiting ? `<button class="strip redo" data-view="review">${icon('again')}<span>${plural(waiting, 'question')} ready to review</span>${icon('right')}</button>` : ''}
      ${launch ? `<button class="strip news" data-view="news">${icon('news')}<span>${safe(launch.title)}</span>${icon('right')}</button>` : ''}
      <div class="line" id="line"><svg class="rail" aria-hidden="true"><path class="ahead"/><path class="behind"/></svg>
      ${DAYS.map((part, d) => { const list = inDay(d); return `<section class="c${d % 5}"><h2 class="part-name">Day ${d + 1}: ${part.t}<span>${doneCount(list)} of ${list.length}</span></h2><ol>${list.map((l, k) => stop(l, k + 1, l.id === open, l === next)).join('')}</ol></section>`; }).join('')}</div></div>`;
    drawRail();
    watchLine.disconnect();
    watchLine.observe($('line'));
  },

  round: drawStep,

  finish() {
    const { l, points, count, missed, goalMet, courseDone } = result, next = l && nextUp(), days = streak();
    const sparks = [...Array(13)].map((_, k) => { const turn = k * .52 + 1.7, far = 66 + k % 3 * 17; return `<circle class="spark" style="--s:var(--${['sun', 'pink', 'sky', 'violet', 'mint'][k % 5]})" cx="${Math.round(396 + far * Math.cos(turn))}" cy="${Math.round(-20 + far * Math.sin(turn))}" r="${5 + k % 3 * 1.5}"/>`; }).join('');
    $('view').innerHTML = `<div class="step finish c${l ? l.d % 5 : 4}"><div class="party"><h1 tabindex="-1">${courseDone ? 'You finished the course!' : l ? 'Lesson done!' : 'Review done!'}</h1>
      <svg class="ride" viewBox="0 -104 440 200" aria-hidden="true">${sparks}<path class="ahead" d="${LOOP}"/><path class="behind" pathLength="1" d="${LOOP}"/><circle class="from" cx="40" cy="72" r="17"/><path class="tick" d="M32 72.500l6 6 10.500-11.500"/><circle class="to" cx="396" cy="40" r="20"/><g class="flyer"><svg x="-46" y="-108" width="92" height="92">${blink('cheer')}</svg></g></svg></div>
      <ul class="earned"><li><b>${points} points</b> ${missed ? `${count - missed} of ${count} right the first time` : 'everything right the first time'}</li>
        <li><b>${days}-day streak</b> ${days > 1 ? 'keep it going tomorrow' : 'come back tomorrow to make it two'}</li>
        <li><b>${goalMet ? 'Daily goal reached' : `${pointsToday()} of ${state.goal} points today`}</b> ${goalMet ? `${pointsToday()} points today` : pointsToday() >= state.goal ? 'past your daily goal' : 'toward your daily goal'}</li></ul>
      ${missed ? `<p class="lead">${plural(missed, 'question')} you missed will come back for review tomorrow.</p>` : ''}
      ${l ? `<section class="keep"><h2>Remember</h2><p>${l.key}</p></section>` : ''}
      <div class="actions">${next ? `<button class="btn primary" data-start="${next.id}">Next: ${next.t}${icon('right')}</button>` : ''}<button class="btn${next ? '' : ' primary'}" data-view="learn">Back to your route</button></div></div>`;
  },

  // The whole lesson on one page, to look something up or print it.
  read() {
    const l = byId[reading];
    $('view').innerHTML = `<article class="sheet"><h1 tabindex="-1">${l.t}</h1>
      <div class="prose">${l.p.map(p => `<p>${p}</p>`).join('')}</div><div id="lab"></div>
      ${l.tryit ? `<section class="part"><h2>Try it for real</h2>${l.desk ? `<p class="lead">${DESK}</p>` : ''}${todoList(l)}</section>` : ''}
      <section class="keep"><h2>Remember</h2><p>${l.key}</p></section>
      <div class="actions part"><button class="btn primary" data-start="${l.id}">${startWord(l)}</button><button class="btn" data-view="learn">Back to your route</button></div></article>`;
    if (l.lab) LABS[l.lab]($('lab'));
  },

  review() {
    const ready = due(), saved = Object.keys(state.miss), going = state.round && !state.round.id, finished = lessons.filter(isDone);
    const soonest = saved.map(id => state.miss[id].due).sort()[0], when = soonest === day(1) ? 'tomorrow' : soonest && new Date(soonest + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const lead = going ? 'You have a review in progress.' : ready.length ? `${plural(ready.length, 'question')} you missed ${ready.length === 1 ? 'is' : 'are'} ready to try again.`
      : saved.length ? `Nothing to review right now. ${plural(saved.length, 'missed question')} ${saved.length === 1 ? 'is' : 'are'} saved, and the next one comes back ${when}.` : 'Nothing to review. When you miss a question in a lesson, it comes back here the next day.';
    $('view').innerHTML = `<div class="sheet">${banner('c1', going || ready.length ? 'hello' : 'sleep', 'Review', lead, going ? '<button class="btn primary" data-resume>Continue review</button>' : ready.length ? `<button class="btn primary" data-review>Review ${plural(Math.min(10, ready.length), 'question')}</button>` : '')}
      <section class="part"><div class="setting"><div><h2>Mixed practice</h2><p>${finished.length ? 'Eight questions from the lessons you have finished.' : 'Finish your first lesson to unlock this. It mixes questions from the lessons you have done.'}</p></div><button class="btn" data-mix${finished.length ? '' : ' disabled'}>Start practice</button></div></section>
      <section class="part"><h2>How review works</h2><div class="prose"><p>A missed question comes back the next day. Each time you get it right, it waits longer: 3 days, then 7, then 14. After that, it counts as learned.</p></div></section></div>`;
  },

  news() {
    for (const n of unseen()) freshNews.add(n.id);
    markSeen();
    renderSide();
    const monday = day(-((new Date().getDay() + 6) % 7)), before = day(-((new Date().getDay() + 6) % 7) - 7), age = (Date.parse(day()) - Date.parse(news.checked)) / 864e5;
    const groups = [['This week', n => n.date >= monday], ['Last week', n => n.date < monday && n.date >= before], ['Earlier', n => n.date < before]];
    const link = (n, text) => `<a href="${safe(n.url)}" target="_blank" rel="noopener">${text}</a>`, host = n => new URL(n.url).hostname.replace(/^www\./, '');
    const status = onWeb && online === false ? `Can't get newer news right now, so this is from ${longDate(news.checked)}.` : `Last checked ${longDate(news.checked)}.${age > 9 ? " That was a while ago, so look at the makers' own pages for anything newer." : ''}`;
    $('view').innerHTML = `<div class="sheet">${banner('c4', 'hello', 'AI news', `Picked for beginners from the makers' own pages. <span id="checked">${status}</span>`)}
      ${news.newest.length ? `<section class="newest"><h2>Newest models</h2><ul>${news.newest.map(n => `<li><b>${safe(n.tool)}</b><div><p class="model">${safe(n.model)}</p><p>${safe(n.note)} ${link(n, longDate(n.date))}</p></div></li>`).join('')}</ul></section>` : ''}
      ${groups.map(([name, fits]) => { const list = news.items.filter(fits); return list.length ? `<section class="part"><h2>${name}</h2>${list.map(n => `<article class="item"><h3>${safe(n.title)}</h3><p>${n.model ? '<span class="chip">New model</span>' : ''}${freshNews.has(n.id) ? '<span class="chip new">New to you</span>' : ''}${safe(n.text)}</p>${n.you ? `<p><strong>For you:</strong> ${safe(n.you)}</p>` : ''}<p class="from">${safe(n.by)}, ${longDate(n.date)}. ${link(n, `Read it at ${safe(host(n))}`)}</p></article>`).join('')}</section>` : ''; }).join('')}</div>`;
  },

  progress() {
    const n = doneCount(), next = nextUp(), points = Object.values(state.days).reduce((a, b) => a + b, 0);
    const lead = !n ? 'You have not finished a lesson yet. Each one takes a few minutes, and your place is saved as you go.'
      : next ? `${n} of ${total} lessons done. Next up: ${next.t}.` : `You have finished all ${total} lessons. Come back to any of them whenever you like.`;
    $('view').innerHTML = `<div class="sheet">${banner('c3', next ? 'calm' : 'cheer', 'Your progress', lead)}
      <dl class="record"><div class="c3"><dt>Streak now</dt><dd>${plural(streak(), 'day')}</dd></div><div class="c1"><dt>Longest streak</dt><dd>${plural(longest(), 'day')}</dd></div><div class="c0"><dt>Points in all</dt><dd>${points}</dd></div></dl>
      <section class="part"><h2 class="sr">Lessons done each day</h2><ol class="days">${DAYS.map((part, d) => { const list = inDay(d), k = doneCount(list); return `<li class="c${d % 5}"><span>Day ${d + 1}: ${part.t}</span><div class="bar"><b style="width:${100 * k / list.length}%"></b></div><span>${k} of ${list.length}</span></li>`; }).join('')}</ol></section>
      <fieldset class="part goals"><legend>Daily goal</legend>${Object.entries(GOALS).map(([g, what]) => `<label><input type="radio" name="goal" value="${g}"${+g === state.goal ? ' checked' : ''}><span><b>${g} points</b> ${what}</span></label>`).join('')}</fieldset>
      <section class="part goals"><h2>Sounds and movement</h2><label><input type="checkbox" name="sound"${soundOn ? ' checked' : ''}><span>Play a sound when you answer a question or finish a lesson</span></label>
        <label><input type="checkbox" name="move"${moving() ? ' checked' : ''}><span>Let Blink move${!moveChoice && deviceStill.matches ? '. This is off because your device is set to show less movement.' : ''}</span></label></section>
      ${canInstall() ? `<section class="part">${installCard(true)}</section>` : ''}
      <section class="part"><h2>Backup</h2>
        <div class="setting"><div><h3>Save a backup</h3><p>Makes a small file with your progress. Use it to move to another phone, computer or browser.</p></div><button class="btn" id="save">Save a backup</button></div>
        <div class="setting" id="restore"><div><h3>Open a backup</h3><p>Replaces the progress here with the progress in the file.</p></div><button class="btn" id="load">Open a backup</button></div>
        <div class="setting" id="wipe"><div><h3>Start over</h3><p>Clears your lessons, streak, points and saved questions on this device.</p></div><button class="btn danger" id="reset">Start over</button></div>
        <p id="told" aria-live="polite"></p></section>
      <section class="part"><div class="setting"><div><h2>About Brightbug</h2><p>How points work, your privacy, and how current the lessons are.</p></div><button class="btn" data-view="about">Open About</button></div></section></div>`;
  },

  words() {
    $('view').innerHTML = `<div class="sheet">${banner('c0', 'think', 'Word list', 'The words these lessons use, in plain language.')}<dl class="words">${WORDS.map(([w, d]) => `<div><dt>${w}</dt><dd>${d}</dd></div>`).join('')}</dl></div>`;
  },

  about() {
    const link = (url, name) => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;
    $('view').innerHTML = `<div class="sheet">${banner('c2', 'hello', 'About Brightbug', `Claude, ChatGPT, Gemini, GitHub and online safety for beginners, in ${total} short lessons and ${Object.keys(askById).length} questions.`)}
      <section class="part"><h2>Points and streaks</h2><div class="prose"><p>A question is worth 2 points the first time, or 1 if it takes another try. Finishing a lesson or a review adds 6. Finishing at least one a day keeps your streak.</p></div></section>
      <section class="part"><h2>Blink and the sounds</h2><div class="prose"><p>Blink is a firefly, drawn for Brightbug. The yellow light on your route is where the two of you are now. To turn sounds off, use the speaker button at the top of a lesson. The Progress page has switches for sounds and for Blink's movements.</p></div></section>
      <section class="part"><h2>Your privacy</h2><div class="prose"><p>Your progress is kept only on this device. Nothing you type here is sent anywhere. When you are online, Brightbug asks its own website for newer news and lessons, and that request does not include your progress. Like any website, the company that hosts it can see your internet address.</p><p>Clearing your browser's site data also clears your progress, so save a backup if you care about it.</p></div></section>
      <section class="part"><h2>Where the news comes from</h2><div class="prose"><p>Claude, an AI, reads the official pages of Anthropic, OpenAI, Google and GitHub and writes the short versions here. It can make mistakes, so every item links to the page it came from. Changes to the lessons are checked by a person first.</p></div></section>
      <section class="part"><h2>How current it is</h2><div class="prose"><p>Tool details in the lessons were checked on December 21, 2026 against the help pages of Anthropic, OpenAI, Google and GitHub. These tools change often. Trust the maker's help page over these lessons when they disagree: ${link('https://support.claude.com', 'Claude')}, ${link('https://help.openai.com', 'ChatGPT')}, ${link('https://support.google.com/gemini', 'Gemini')}, ${link('https://docs.github.com/en/get-started', 'GitHub')}.</p>
      <p>Not confirmed: the screens inside each tool after you sign in, exact prices and free-plan limits, whether skills in Gemini are free for everyone, and the details of Microsoft Copilot and Perplexity.</p></div></section></div>`;
  }
};

const startWord = l => state.round?.id === l.id ? 'Continue' : isDone(l) ? 'Practice again' : 'Start';

// One stop on the route. The open one shows its buttons.
function stop(l, number, open, next) {
  const bend = [0, 1, 2, 1][lessons.indexOf(l) % 4], left = isDone(l) && l.tryit ? l.tryit.length - ticksOf(l.id).length : 0, perch = open && next && doneCount();
  return `<li class="stop${isDone(l) ? ' done' : ''}${next ? ' next' : ''}${open ? ' open' : ''}${perch ? ' perch' : ''}" style="--bend:${bend}">
    <button data-stop="${l.id}" aria-expanded="${!!open}"><span class="dot" aria-hidden="true">${isDone(l) ? icon('check') : next ? icon('play') : number}</span><span>${l.t}</span>${isDone(l) ? '<span class="sr">, done</span>' : ''}</button>
    ${perch ? `<span class="here">${blink('hello')}</span>` : ''}
    ${open ? `<div class="board"><p>${isDone(l) ? l.key : `About ${minutes(l)} minutes, ${l.asks.length} questions`}</p>${left ? `<p>${plural(left, 'thing')} left to try for real.</p>` : ''}<div class="actions"><button class="btn${isDone(l) ? '' : ' primary'}" data-start="${l.id}">${startWord(l)}</button><button class="btn" data-read="${l.id}">Read it</button></div></div>` : ''}</li>`;
}

// Draws Blink's trail through the stops, in soft curves, after the page has laid them out.
function drawRail() {
  const line = $('line');
  if (!line) return;
  const box = line.getBoundingClientRect();
  const points = [...line.querySelectorAll('.dot')].map(dot => { const r = dot.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; });
  const path = list => list.map(([x, y], k) => { if (!k) return `M${x} ${y}`; const [px, py] = list[k - 1], half = (y - py) / 2; return `C${px} ${py + half} ${x} ${y - half} ${x} ${y}`; }).join('');
  const first = lessons.findIndex(l => !isDone(l));
  line.querySelector('.ahead').setAttribute('d', path(points));
  line.querySelector('.behind').setAttribute('d', first === 0 ? '' : path(points.slice(0, first < 0 ? total : first + 1)));
}
const watchLine = new ResizeObserver(drawRail);

/* ---------- Backup and start over ---------- */
function tell(text, good = true) { $('told').textContent = text; $('told').className = good ? 'yes' : 'no'; }

async function saveBackup() {
  const name = 'Brightbug progress.json', file = new File([JSON.stringify(state)], name, { type: 'application/json' });
  // An installed iPhone app has no downloads, so hand the file to the share menu there.
  if (iphone && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); tell('Backup made. If you chose Save to Files, look for "Brightbug progress.json" there.'); }
    catch (e) { tell(e.name === 'AbortError' ? 'No backup was saved.' : 'The share menu did not open, so no backup was saved. Try again.', false); }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  tell(`Backup sent to your Downloads folder as "${name}".`);
}

// Replacing or clearing progress cannot be undone, so ask in place first.
function ask(row, text, yes, action) {
  document.querySelector('.ask')?.remove();
  tell('');
  const box = document.createElement('div');
  box.className = 'ask';
  box.innerHTML = `<p>${text}</p><div class="actions"><button class="btn danger">${yes}</button><button class="btn">Keep my progress</button></div>`;
  const [ok, keep] = box.querySelectorAll('button'), opener = row.querySelector('.btn');
  ok.onclick = action;
  keep.onclick = () => { box.remove(); opener.focus(); };
  row.append(box);
  keep.focus();
  box.scrollIntoView({ block: 'nearest' });
}

function replaceProgress(next, message) {
  state = next;
  chosenStop = null;
  save();
  render();
  focusTitle();
  tell(message);
  $('told').scrollIntoView({ block: 'nearest' });
}

async function openBackup(file) {
  let next;
  try {
    const raw = JSON.parse(await file.text());
    if (raw?.v !== 1 || typeof raw.done !== 'object' || !raw.done) throw new Error('not a backup');
    next = clean(raw);
  } catch {
    tell('That file is not a Brightbug backup, so nothing was changed. Look for "Brightbug progress.json".', false);
    return;
  }
  const count = lessons.filter(l => next.done[l.id]).length;
  const apply = () => replaceProgress(next, `Backup opened. ${plural(count, 'lesson')} done.`);
  if (!hasProgress()) apply();
  else ask($('restore'), `The backup has ${plural(count, 'lesson')} done. You have ${doneCount()} done here. Replace what is here?`, 'Replace it', apply);
}

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.view) { chosenStop = null; openView(d.view); }
  else if (d.start) startLesson(d.start);
  else if (d.read) { reading = d.read; openView('read'); }
  else if (d.stop) { chosenStop = d.stop; VIEWS.learn(); document.querySelector(`[data-stop="${d.stop}"]`).focus({ preventScroll: true }); document.querySelector('.stop.open').scrollIntoView({ block: 'nearest' }); }
  else if ('review' in d) startReview(due().slice(0, 10));
  else if ('mix' in d) startReview(shuffle(lessons.filter(isDone).flatMap(l => l.asks.map(x => x.id))).slice(0, 8));
  else if ('resume' in d) openView('round');
  else if ('install' in d) install(redraw);
  else if ('later' in d) { remember(LATER_KEY, 'later'); redraw(); focusTitle(); }
  else if ('reload' in d) location.reload();
  else if ('dismiss' in d) { $('notice').hidden = true; focusTitle(); }
  else if (b.id === 'go') goOn();
  else if (b.id === 'prev') { state.round.i--; save(); drawStep(); $('view').scrollTop = 0; focusTitle(); }
  else if (b.id === 'sound') { setSound(!soundOn); drawSound(); }
  else if (b.id === 'leave') openView(state.round && !state.round.id ? 'review' : 'learn');
  else if (b.id === 'save') saveBackup();
  else if (b.id === 'load') $('file').click();
  else if (b.id === 'reset') ask($('wipe'), 'This clears all your progress on this device. It cannot be undone unless you have a backup.', 'Clear my progress', () => replaceProgress(fresh(), 'Progress cleared.'));
});
$('view').addEventListener('change', e => {
  const { of, step } = e.target.dataset;
  if (e.target.name === 'sound') return setSound(e.target.checked);
  if (e.target.name === 'move') { e.target.nextElementSibling.textContent = 'Let Blink move'; return setMovement(e.target.checked); }
  if (e.target.name === 'goal') state.goal = +e.target.value;
  else if (step) {
    const ticks = new Set(ticksOf(of));
    e.target.checked ? ticks.add(+step) : ticks.delete(+step);
    state.ticks[of] = [...ticks];
  } else return;
  save();
});
$('file').onchange = e => { const f = e.target.files[0]; if (f) openBackup(f).finally(() => { e.target.value = ''; }); };

// In a question: number keys choose, Enter checks and continues.
addEventListener('keydown', e => {
  if (view !== 'round' || e.ctrlKey || e.altKey || e.metaKey || e.target.matches('input')) return;
  if (asking && /^[1-9]$/.test(e.key) && $('ask').querySelector('.num[aria-hidden]')) $('ask').querySelectorAll('.opt')[e.key - 1]?.click();
  else if (e.key === 'Enter' && !e.target.closest('button,a') && !$('go').disabled) { e.preventDefault(); goOn(); }
});

// A second open window shares the same progress. Take its changes without interrupting this one.
addEventListener('storage', e => {
  if (e.key === SOUND_KEY) {
    soundOn = readSound();
    drawSound();
    const box = $('view').querySelector('[name=sound]');
    if (box) box.checked = soundOn;
  }
  if (e.key === MOVE_KEY) {
    readMovement();
    const box = $('view').querySelector('[name=move]');
    if (box) box.checked = moving();
  }
  if (e.key !== KEY || !e.newValue) return;
  try {
    const other = clean(JSON.parse(e.newValue));
    state = { ...other, at: state.at, round: view === 'round' ? state.round : other.round };
    if (view === 'round' || view === 'read') for (const box of $('view').querySelectorAll('[data-step]')) box.checked = ticksOf(box.dataset.of).includes(+box.dataset.step);
    else if (view !== 'finish') render();
  } catch {}
});

// Left open overnight: show the new day when the window is used again.
addEventListener('focus', () => { if (shownDay !== day() && !['round', 'finish', 'read'].includes(view)) render(); getNews(redraw); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) getNews(redraw); });

/* ---------- News and new versions arriving ---------- */
const freshNews = new Set();
let updateReady = false;

// Shows what changed without moving the page or losing the keyboard's place.
function redraw() {
  renderSide();
  if (!['learn', 'news', 'progress'].includes(view)) return;
  const top = $('view').scrollTop, inside = $('view').contains(document.activeElement);
  VIEWS[view]();
  $('view').scrollTop = top;
  if (inside) focusTitle();
}
function tellUpdated() {
  updateReady = view === 'round';
  if (!updateReady) notice('Brightbug has been updated.', '<button class="btn" data-reload>Show the new version</button>', true);
}


if (!Array.isArray(seen)) { if (hasProgress()) seen = []; else markSeen(); }
if (['review', 'news'].includes(location.hash.slice(1))) view = location.hash.slice(1); // from the app icon's own menu
render();
if (view === 'learn' && doneCount()) toNextStop();
focusTitle();
keepBack();
getNews(redraw);
startPhone(redraw, tellUpdated);
