// Blink the firefly, drawn for Brightbug. The yellow light is the same one that marks your
// place on the route: bright when things go well, low when Blink is thinking or asleep.
const MOODS = (() => {
  const arms = { down: 'M31 57l-9 9M69 57l9 9', wave: 'M31 57l-9 9M69 55l14-13', up: 'M31 55L17 42M69 55l14-13', chin: 'M31 57l-9 9M70 58l-9-2.500' };
  const feelers = 'M41 14C39 7 34 4 28 5M59 14C61 7 66 4 72 5', bent = 'M41 14C39 7 34 4 28 5M59 14C62 8 68 8 71 14';
  const eyes = (x, y) => `<g class="eyes"><ellipse cx="40.500" cy="35" rx="7.500" ry="9"/><ellipse cx="59.500" cy="35" rx="7.500" ry="9"/></g><g class="look"><circle cx="${40.5 + x}" cy="${35 + y}" r="4.600"/><circle cx="${59.5 + x}" cy="${35 + y}" r="4.600"/></g><g class="shine"><circle cx="${42.3 + x}" cy="${33 + y}" r="1.600"/><circle cx="${61.3 + x}" cy="${33 + y}" r="1.600"/></g>`;
  const smile = '<path class="mouth" d="M44 49.500q6 5 12 0"/>';
  return {
    calm: { arms: arms.down, feelers, face: eyes(0, -2.6) + smile },
    hello: { arms: arms.wave, feelers, face: eyes(0, 0) + '<path class="open" d="M43 47.500h14c0 5.500-3 8-7 8s-7-2.500-7-8z"/>' },
    cheer: { arms: arms.up, feelers, rays: true, face: '<path class="mouth" d="M34 37q6.500-9 13 0M53 37q6.500-9 13 0"/><path class="open" d="M42 45h16c0 7-3.500 10-8 10s-8-3-8-10z"/>' },
    think: { arms: arms.chin, feelers: bent, low: true, face: eyes(2, -3) + '<path class="mouth" d="M45 50.500h9"/>' },
    sleep: { arms: arms.down, feelers: bent, low: true, face: '<path class="mouth" d="M34 36q6.500 6 13 0M53 36q6.500 6 13 0M47.500 49.500h5"/><path class="zz" d="M80 17h9l-9 10h9M92 4h6l-6 7h6"/>' }
  };
})();

// Always decoration: whatever Blink reacts to is also said in words.
const blink = mood => {
  const m = MOODS[mood];
  return `<svg class="blink ${mood}" viewBox="0 0 100 100" aria-hidden="true"><g class="wings"><ellipse cx="22" cy="49" rx="21" ry="11" transform="rotate(24 22 49)"/><ellipse cx="78" cy="49" rx="21" ry="11" transform="rotate(-24 78 49)"/></g>
    ${m.rays ? '<path class="rays" d="M25 75l-8 2.500M29 87l-6.500 5M75 75l8 2.500M71 87l6.500 5"/>' : ''}<path class="tail" d="M31 65c0-9 8-14 19-14s19 5 19 14c0 2.500-.1 4.500-.4 6.500-9 5-28.200 5-37.200 0C31.100 69.500 31 67.500 31 65z"/><path class="light${m.low ? ' low' : ''}" d="M31.500 70c9 5 28 5 37 0-1.500 14-8.500 25-18.500 25S33 84 31.500 70z"/>
    <path class="limbs" d="${m.arms}"/><path class="feelers" d="${m.feelers}"/><circle class="head" cx="50" cy="36" r="25"/><g class="cheeks"><ellipse cx="31.500" cy="46" rx="4.200" ry="3"/><ellipse cx="68.500" cy="46" rx="4.200" ry="3"/></g>${m.face}</svg>`;
};

// Whether things move. This follows the device's own setting until someone chooses here.
// Like the sound setting, it belongs to this device and is kept apart from progress.
const MOVE_KEY = 'ai-from-day-one-movement';
const deviceStill = matchMedia('(prefers-reduced-motion: reduce)');
let moveChoice = null;
const moving = () => moveChoice ? moveChoice === 'on' : !deviceStill.matches;
function readMovement() {
  try { moveChoice = localStorage.getItem(MOVE_KEY); } catch {}
  document.documentElement.classList.toggle('move', moveChoice === 'on');
  document.documentElement.classList.toggle('still', moveChoice === 'off');
}
function setMovement(on) {
  try { localStorage.setItem(MOVE_KEY, on ? 'on' : 'off'); } catch {}
  readMovement();
}
readMovement();
