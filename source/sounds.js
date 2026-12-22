// Every sound is made here from a few notes, so there are no sound files. Whether sounds are on
// is a setting of this device, kept apart from progress: a backup or a fresh start leaves it alone.
const SOUND_KEY = 'ai-from-day-one-sound';
const readSound = () => { try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; } };
let soundOn = readSound(), speaker = null, resting = 0;

// Each note: when it starts, its pitch in hertz, how long it rings (both in seconds), how loud.
const SOUNDS = {
  match: [[0, 880, .22, .5]],
  right: [[0, 587, .2, .6], [.075, 740, .2, .6], [.15, 988, .5, .7]],
  wrong: [[0, 330, .22, .7], [.15, 277, .42, .7]],
  finish: [[.1, 440, .3, .5], [.32, 587, .3, .5], [.54, 740, .3, .5], [.76, 880, .35, .55], [1.1, 587, 1.1, .4], [1.1, 740, 1.1, .4], [1.1, 1175, 1.2, .55]],
  goal: [[1.5, 988, .4, .4], [1.62, 1175, .4, .4], [1.74, 1480, .9, .45]],
  course: [[1.5, 784, .4, .5], [1.7, 988, .4, .5], [1.9, 1175, .5, .5], [2.2, 784, 1.6, .4], [2.2, 988, 1.6, .4], [2.2, 1175, 1.6, .4], [2.2, 1568, 1.7, .45]]
};

// A soft wooden note: the pitch itself, plus a short bright knock at the start.
function ring(out, notes, from) {
  const at = out.context;
  for (const [start, pitch, length, loud] of notes) for (const [times, share, short] of [[1, 1, 1], [4, .22, .25]]) {
    const tone = at.createOscillator(), level = at.createGain(), t = from + start;
    tone.frequency.value = pitch * times;
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(loud * share * .3, t + .006);
    level.gain.exponentialRampToValueAtTime(.0001, t + length * short + .02);
    tone.connect(level).connect(out);
    tone.start(t);
    tone.stop(t + length * short + .04);
  }
}

// Sound is an extra. If this device cannot play it, the app carries on without it.
// The first start takes a moment, so opening a lesson calls this with no names to get ready.
function play(...names) {
  if (!soundOn) return;
  try {
    speaker ??= new AudioContext();
    if (speaker.state !== 'running') speaker.resume().catch(() => {});
    for (const name of names) ring(speaker.destination, SOUNDS[name], speaker.currentTime + .02);
    clearTimeout(resting);
    resting = setTimeout(() => speaker.suspend().catch(() => {}), 5000);
  } catch {}
}

function setSound(on) {
  soundOn = on;
  try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch {}
  if (on) play('right');
  else speaker?.suspend().catch(() => {});
}
