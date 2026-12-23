const piano = document.querySelector('#piano');
const volume = document.querySelector('#volume');
const shortcuts = 'zsxdcvgbhnjm,l.;q2w3er5t6y7ui9o0';
const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const keys = [];
const voices = new Map();
const pressedKeys = new Map();
let audio;
let master;
let whiteCount = 0;

for (let index = 0; index < 32; index++) {
  const midi = 48 + index;
  const name = noteNames[midi % 12] + (Math.floor(midi / 12) - 1);
  const black = noteNames[midi % 12].includes('♯');
  const key = document.createElement('button');
  key.type = 'button';
  key.className = `key ${black ? 'black' : 'white'}`;
  key.setAttribute('aria-label', `${name}, keyboard ${shortcuts[index]}`);
  const label = document.createElement('span');
  label.className = 'key-label';
  label.textContent = shortcuts[index];
  key.append(label);
  if (black) {
    key.style.left = `calc(${whiteCount * 100 / 19}% - 1.7%)`;
  } else {
    whiteCount++;
  }
  key.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    key.setPointerCapture(event.pointerId);
    startNote(index, `pointer-${event.pointerId}`);
  });
  key.addEventListener('pointerup', event => stopNote(`pointer-${event.pointerId}`));
  key.addEventListener('pointercancel', event => stopNote(`pointer-${event.pointerId}`));
  key.addEventListener('lostpointercapture', event => stopNote(`pointer-${event.pointerId}`));
  key.addEventListener('click', event => {
    if (event.detail !== 0) return;
    const source = Symbol();
    startNote(index, source);
    setTimeout(() => stopNote(source), 250);
  });
  piano.append(key);
  keys.push(key);
}

function startNote(index, source) {
  if (voices.has(source)) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.gain.value = Number(volume.value) * 0.18;
    master.connect(audio.destination);
  }
  if (audio.state === 'suspended') audio.resume();
  const now = audio.currentTime;
  const gain = audio.createGain();
  const oscillator = audio.createOscillator();
  oscillator.type = 'triangle';
  oscillator.frequency.value = 440 * 2 ** ((48 + index - 69) / 12);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(1, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.45, now + 1);
  oscillator.connect(gain);
  gain.connect(master);
  oscillator.start(now);
  voices.set(source, { index, oscillator, gain });
  keys[index].classList.add('active');
}

function stopNote(source) {
  const voice = voices.get(source);
  if (!voice) return;
  voices.delete(source);
  const now = audio.currentTime;
  voice.gain.gain.cancelScheduledValues(now);
  voice.gain.gain.setValueAtTime(voice.gain.gain.value, now);
  voice.gain.gain.linearRampToValueAtTime(0, now + 0.12);
  voice.oscillator.stop(now + 0.12);
  voice.oscillator.onended = () => {
    voice.oscillator.disconnect();
    voice.gain.disconnect();
  };
  if (![...voices.values()].some(active => active.index === voice.index)) {
    keys[voice.index].classList.remove('active');
  }
}

volume.addEventListener('input', () => {
  if (master) master.gain.value = Number(volume.value) * 0.18;
});

document.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || (event.target !== volume && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))) return;
  if (event.key.length !== 1) return;
  const index = shortcuts.indexOf(event.key.toLowerCase());
  if (index === -1) return;
  event.preventDefault();
  pressedKeys.set(event.code, index);
  startNote(index, `keyboard-${index}`);
});

document.addEventListener('keyup', event => {
  const index = pressedKeys.get(event.code);
  if (index === undefined) return;
  pressedKeys.delete(event.code);
  stopNote(`keyboard-${index}`);
});

window.addEventListener('blur', () => {
  pressedKeys.clear();
  for (const source of voices.keys()) stopNote(source);
});
