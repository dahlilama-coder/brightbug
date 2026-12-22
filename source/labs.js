// The guided exercises inside some lessons. Each one draws itself into the element it is given.
const LABS = {
  // Pick the next word and see how the odds change.
  next(el) {
    const odds = {
      The: [['dog', 46], ['weather', 31], ['bank', 23]],
      dog: [['barked', 52], ['slept', 33], ['sang', 15]], weather: [['is', 64], ['turned', 36]], bank: [['closed', 58], ['flooded', 42]],
      barked: [['loudly.', 61], ['twice.', 39]], slept: [['all day.', 70], ['outside.', 30]], sang: [['badly.', 55], ['opera.', 45]],
      is: [['lovely.', 57], ['awful.', 43]], turned: [['cold.', 68], ['strange.', 32]], closed: [['early.', 74], ['forever.', 26]], flooded: [['overnight.', 63], ['again.', 37]]
    };
    // The sentence stays in place and only its text changes, so screen readers announce it.
    el.innerHTML = `<div class="lab"><h2>Choose the next word</h2><p class="result" aria-live="polite"></p><div id="picks"></div>
      <p class="fine">A made-up miniature. Real models weigh a very large number of possible pieces.</p></div>`;
    let words = ['The'];
    const draw = () => {
      const choices = odds[words.at(-1)];
      el.querySelector('.result').textContent = words.join(' ') + (choices ? ' ...' : '');
      $('picks').innerHTML = choices ? `<div class="odds">${choices.map(([w, p]) => `<button data-word="${w}"><b>${w}</b><span style="width:${p}%"></span>${p}%</button>`).join('')}</div>`
        : `<p id="moral">Your sentence reads smoothly, but is it true? The model never had to check. That is why you do.</p><button class="btn" style="margin-top:14px" aria-describedby="moral">Try another</button>`;
    };
    el.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      words = b.dataset.word ? [...words, b.dataset.word] : ['The'];
      draw();
      el.querySelector('button').focus();
    };
    draw();
  },

  compare(el) {
    const tools = [
      ['Claude', 'Made by Anthropic. Chat, plus documents, web pages and small tools it builds beside the chat, called artifacts.', 'claude.ai'],
      ['ChatGPT', 'Made by OpenAI. Chat, voice and pictures, with projects for related work.', 'chatgpt.com'],
      ['Gemini', 'Made by Google. Chat, plus Gemini Live for talking and sharing your phone camera. Works with Google apps.', 'gemini.google.com']
    ];
    el.innerHTML = `<ul class="compare">${tools.map(([name, about, site]) => `<li><h2>${name}</h2><p>${about}</p><a href="https://${site}" target="_blank" rel="noopener">${site}</a></li>`).join('')}</ul>`;
  },

  // Four boxes that join into one prompt.
  prompt(el) {
    const parts = [
      ['task', 'Task: what do you want?', 'Write a text message to my neighbor', ''],
      ['back', 'Background: what should it know?', 'Their dog barks early in the morning. We get on well and I want to keep it that way', 'Background: '],
      ['shape', 'Shape: what should come back?', 'One friendly message, under 50 words', 'What I want back: '],
      ['limit', 'Limits: what should it avoid?', 'Do not sound angry or mention the landlord', 'Limits: ']
    ];
    el.innerHTML = `<div class="lab"><h2>Prompt builder</h2>${parts.map(([id, label, value]) => `<label class="field" for="pb-${id}">${label}<input type="text" id="pb-${id}" value="${value}" autocomplete="off"></label>`).join('')}
      <p class="result" id="pb-out"></p><div class="actions"><button class="btn primary" id="pb-copy">${icon('copy')}Copy this prompt</button><span id="pb-say" aria-live="polite"></span></div></div>`;
    const value = id => $('pb-' + id).value.trim().replace(/[.\s]+$/, '');
    const update = () => {
      const lines = parts.filter(p => value(p[0])).map(p => `${p[3]}${value(p[0])}.`);
      const empty = parts.filter(p => !value(p[0])).map(p => p[1].split(':')[0].toLowerCase());
      $('pb-out').textContent = lines.join('\n') || 'Fill in the task to start your prompt.';
      $('pb-copy').disabled = !lines.length;
      $('pb-say').textContent = empty.length ? `Still empty: ${empty.join(', ')}.` : '';
    };
    el.oninput = update;
    update();
    $('pb-copy').onclick = async () => {
      const text = $('pb-out').textContent;
      let copied = false;
      try { await navigator.clipboard.writeText(text); copied = true; }
      catch {
        const box = document.createElement('textarea');
        box.value = text;
        document.body.append(box);
        box.select();
        copied = document.execCommand('copy');
        box.remove();
      }
      $('pb-say').textContent = copied ? 'Copied. Now paste it into your assistant.' : 'Copying was blocked. Select the text above and copy it yourself.';
    };
  },

  // Find what should not be pasted. 1 = remove, 2 = fine to keep, 0 = plain text.
  secret(el) {
    const bits = [['Hello, please help me reply to my bank. ', 0], ['My name is Rosa Example', 1], [' and ', 0], ['my account number is 0000 1234', 1], ['. ', 0], ['They charged me a fee twice', 2], ['. ', 0], ['My online password is Sunflower1', 1], [' and ', 0], ['the code they texted me is 482 913', 1], ['. ', 0], ['I want to sound polite but firm', 2], ['.', 0]];
    const goal = bits.filter(b => b[1] === 1).length, found = new Set();
    el.innerHTML = `<div class="lab"><h2>What should come out?</h2><p class="message">${bits.map(([t, kind], i) => kind ? `<button data-bit="${i}" aria-pressed="false">${t}</button>` : t).join('')}</p><p id="found" aria-live="polite">Find ${goal} things.</p></div>`;
    el.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      const i = +b.dataset.bit, remove = bits[i][1] === 1;
      b.className = remove ? 'out' : 'stay';
      b.setAttribute('aria-pressed', remove);
      if (remove) found.add(i);
      $('found').textContent = !remove ? 'That one can stay. The AI needs it to help, and it does not identify you.'
        : found.size === goal ? `All ${goal} found. What is left is all the AI needs to help you.`
        : `Yes, take that out. ${goal - found.size} to go.`;
    };
  },

  // Branch, commit, pull request, merge, drawn as it happens.
  git(el) {
    const steps = [
      ['Create a branch', 'You have one version, called main. Make a safe copy to work on.'],
      ['Commit a change', 'Your branch is ready and main is untouched. Save a change to it with a note.'],
      ['Open a pull request', 'Your change is saved on the branch. Ask to bring it into main.'],
      ['Merge it', 'The request shows one line added. You have checked it and it looks right.'],
      ['Start again', 'Merged. Main now has your change, and its history shows how it got there.']
    ];
    let s = 0;
    const text = (x, y, t) => `<text x="${x}" y="${y}" fill="var(--ink)" font-size="16" text-anchor="middle">${t}</text>`;
    const line = (d, c, extra = '') => `<path d="${d}" fill="none" stroke="var(--${c})" stroke-width="5" ${extra}/>`;
    const dot = (x, y, c) => `<circle cx="${x}" cy="${y}" r="10" fill="var(--${c})"/>`;
    el.innerHTML = `<div class="lab"><h2>Practice the cycle</h2><div id="tree"></div><p id="stage" aria-live="polite" style="margin-bottom:14px"></p><button class="btn primary"></button></div>`;
    const draw = () => {
      $('tree').innerHTML = `<svg class="diagram" viewBox="0 0 420 160" role="img" aria-label="${steps[s][1]}">
        ${line(`M20 48H${s > 3 ? 400 : 230}`, 'ink')}${text(56, 24, 'main')}
        ${s > 0 ? line(`M56 48L112 110H${s > 1 ? 230 : 170}`, 'accent') + text(124, 142, 'your branch') : ''}${dot(56, 48, 'ink')}
        ${s > 2 ? line('M230 110H270L326 48', 'accent', s === 3 ? 'stroke-dasharray="8 7"' : '') : ''}${s === 3 ? text(356, 96, 'pull request') : ''}
        ${s > 1 ? dot(230, 110, 'accent') + text(230, 142, 'commit') : ''}${s > 3 ? dot(326, 48, 'accent') + text(326, 24, 'merged') : ''}</svg>`;
      $('stage').textContent = steps[s][1];
      el.querySelector('button').textContent = steps[s][0];
    };
    el.onclick = e => { if (e.target.closest('button')) { s = (s + 1) % steps.length; draw(); } };
    draw();
  }
};
