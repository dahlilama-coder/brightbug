// Putting Brightbug on a phone, and keeping the installed copy up to date.
// None of this runs in the Windows copy, which opens from a file and is already installed.
const LATER_KEY = 'ai-from-day-one-install';
const onWeb = location.protocol !== 'file:';
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const android = /Android/.test(navigator.userAgent);
let offer = null, justInstalled = false;

const canInstall = () => onWeb && !installed() && !justInstalled && !!(offer || iphone || android);
const wantsInstall = () => canInstall() && recall(LATER_KEY) !== 'later';

function installCard(asked) {
  const steps = list => `<ol>${list.map(([name, text]) => `<li>${icon(name)}<span>${text}</span></li>`).join('')}</ol>`;
  const how = offer ? '' : iphone
    ? steps([['share', 'Tap <b>Share</b>. In some versions it is behind the three dots.'], ['add', 'Choose <b>Add to Home Screen</b>, then <b>Add</b>.']])
    : steps([['menu', "Open your browser's menu."], ['add', 'Choose <b>Install</b> or <b>Add to Home screen</b>.']]);
  const why = iphone ? 'Do this before you start. The home screen app keeps its own progress, and Safari can clear a website you have not opened for a week.' : 'It opens like any other app, and the lessons work without the internet.';
  return `<section class="install" aria-label="Install"><img src="icons/192.png" alt=""><div><h2>${iphone || android ? 'Put Brightbug on your phone' : 'Install Brightbug'}</h2><p>${why}</p>${how}
    <div class="actions">${offer ? '<button class="btn primary" data-install>Install</button>' : ''}${asked ? '' : '<button class="btn" data-later>Not now</button>'}</div></div></section>`;
}

async function install(changed) {
  const o = offer;
  offer = null;
  await o.prompt();
  justInstalled = (await o.userChoice).outcome === 'accepted';
  changed();
}

function startPhone(changed, updated) {
  if (!onWeb) return;
  if (iphone) addEventListener('touchstart', () => {}, { passive: true }); // without this, Safari does not show buttons being pressed
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; changed(); });
  addEventListener('appinstalled', () => { justInstalled = true; offer = null; changed(); });
  if (!('serviceWorker' in navigator)) return;
  const before = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (before) updated(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
