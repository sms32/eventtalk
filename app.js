// Push-to-talk demo. The static is made here in the browser, the same way the app makes it.
const demo = document.querySelector('.demo'), stage = document.querySelector('.stage');
const ptt = demo.querySelector('.ptt'), soundButton = demo.querySelector('.sound');
const [label, title] = demo.querySelector('.status').children, word = ptt.querySelector('span');
let sound = true, audio, held = false, clock, replies = [], turn = 0;
const ANSWERS = [['Ben', 'Copy. Camera two is ready.'], ['Cara', 'Doors open at six.'], ['David', 'Sound check in five.']];

function burst(ms, click) {
  if (!sound) return;
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  const rate = audio.sampleRate, n = rate * ms / 1000 | 0, buffer = audio.createBuffer(1, n, rate), out = buffer.getChannelData(0);
  for (let i = 0, flutter = 1; i < n; i++) {
    if (i % 140 === 0) flutter = .7 + Math.random() * .6;
    out[i] = (Math.random() * 2 - 1) * flutter * Math.min(1, i / 90) * Math.min(1, (n - i) / 180) * (1 - .45 * i / n);
    if (click && i < rate / 125) out[i] += Math.sin(2 * Math.PI * 180 * i / rate) * .5;
  }
  const source = audio.createBufferSource(), band = audio.createBiquadFilter(), gain = audio.createGain();
  source.buffer = buffer; band.type = 'bandpass'; band.frequency.value = 2100; band.Q.value = .7; gain.gain.value = .22;
  source.connect(band).connect(gain).connect(audio.destination);
  source.start();
}

function show(state, small, strong, button) {
  demo.dataset.state = state;
  label.textContent = small; title.textContent = strong; word.textContent = button;
  stage.classList.toggle('on', state !== 'ready');
}

function press() {
  if (held) return;
  held = true;
  replies.forEach(clearTimeout);
  const start = Date.now();
  show('live', 'ON AIR', 'You are speaking', 'RELEASE TO STOP');
  burst(320, true);
  clock = setInterval(() => { word.textContent = `${((Date.now() - start) / 1000).toFixed(1)} s`; }, 100);
}

function release() {
  if (!held) return;
  held = false;
  clearInterval(clock);
  burst(200, false);
  show('ready', 'LINE FREE', 'The crew heard you', 'HOLD TO TALK');
  const [name, text] = ANSWERS[turn++ % ANSWERS.length];
  replies = [
    setTimeout(() => { show('busy', 'LINE BUSY', `${name} is speaking`, 'LINE BUSY'); burst(320, true); }, 1400),
    setTimeout(() => { show('ready', `${name.toUpperCase()} SAID`, text, 'HOLD TO TALK'); burst(200, false); }, 3600),
  ];
}

ptt.addEventListener('pointerdown', e => { if (e.button) return; ptt.setPointerCapture(e.pointerId); press(); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) ptt.addEventListener(t, release);
ptt.addEventListener('contextmenu', e => e.preventDefault());
ptt.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); } });
ptt.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') release(); });
soundButton.addEventListener('click', () => {
  sound = !sound;
  soundButton.textContent = sound ? 'Sound on' : 'Sound off';
  soundButton.setAttribute('aria-pressed', sound);
});

// iPads say they are a Mac, but a Mac has no touch screen.
if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) {
  document.body.classList.add('on-iphone');
}
