// AI news. The app carries the news it was built with, and looks for a newer copy when it is online.
// That copy (docs/news.json) is written by the update job, so everything in it is treated as plain
// text, and only links to the makers' own sites are kept.
const SITE = '{{site}}'; // the public address, which the Windows copy reads news from
const BUILT_IN = /*{{newsdata}}*/;
const NEWS_KEY = 'ai-from-day-one-news', SEEN_KEY = 'ai-from-day-one-news-seen';
const MAKERS = /^https:\/\/([a-z0-9-]+\.)*(anthropic\.com|claude\.com|claude\.ai|openai\.com|chatgpt\.com|google\.com|blog\.google|gemini\.google|deepmind\.google|synthid\.com|github\.com|github\.blog)(\/|$)/;

const safe = text => text.replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const recall = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const remember = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

// Keeps only what this version understands. Returns null if the file is not news at all.
function cleanNews(raw) {
  const text = (x, most) => typeof x === 'string' && x.trim() !== '' && x.length <= most;
  const date = x => /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(Date.parse(x));
  const list = x => Array.isArray(x) ? x : [];
  if (!date(raw?.checked)) return null;
  const items = list(raw.items).filter(n => text(n?.id, 80) && date(n.date) && text(n.by, 30) && text(n.title, 120) && text(n.text, 700) && MAKERS.test(n.url))
    .map(({ id, date, by, title, text: body, you, url, model }) => ({ id, date, by, title, text: body, you: text(you, 400) ? you : '', url, model: model === true }))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  const newest = list(raw.newest).filter(n => text(n?.tool, 30) && text(n.model, 80) && text(n.note, 200) && date(n.date) && MAKERS.test(n.url)).slice(0, 6);
  return items.length ? { checked: raw.checked, newest, items } : null;
}

const saved = cleanNews(recall(NEWS_KEY));
let news = cleanNews(BUILT_IN), online = null;
if (saved && saved.checked > news.checked) news = saved;

// Someone new sees no badge. Someone who was here before gets one for everything they have not opened.
let seen = recall(SEEN_KEY);
const unseen = () => news.items.filter(n => !seen.includes(n.id));
function markSeen() { seen = news.items.map(n => n.id); remember(SEEN_KEY, seen); }

let askedAt = 0;
async function getNews(changed) {
  const from = location.protocol === 'file:' ? SITE : './';
  if (!from || Date.now() - askedAt < 36e5) return;
  askedAt = Date.now();
  try {
    const reply = await fetch(from + 'news.json', { cache: 'no-cache', signal: AbortSignal.timeout?.(10000) });
    const next = reply.ok && cleanNews(await reply.json());
    if (!next) throw new Error('no news there');
    online = true;
    if (next.checked >= news.checked) { news = next; remember(NEWS_KEY, next); }
  } catch { online = false; askedAt = 0; }
  changed();
}
