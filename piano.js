const piano = document.querySelector('#piano');
const volume = document.querySelector('#volume');
const shortcuts = 'zsxdcvgbhnjm,l.;q2w3er5t6y7ui9o0';
const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const keys = [];
const voices = new Map();
const pressedKeys = new Map();
const practiceSong = document.querySelector('#practice-song');
const practiceSpeed = document.querySelector('#practice-speed');
const practiceStart = document.querySelector('#practice-start');
const practiceStatus = document.querySelector('#practice-status');
const practiceSource = Symbol('practice');
const songs = {
  twinkle: [
    [12, 1], [12, 1], [19, 1], [19, 1], [21, 1], [21, 1], [19, 2],
    [17, 1], [17, 1], [16, 1], [16, 1], [14, 1], [14, 1], [12, 2],
    [19, 1], [19, 1], [17, 1], [17, 1], [16, 1], [16, 1], [14, 2],
    [19, 1], [19, 1], [17, 1], [17, 1], [16, 1], [16, 1], [14, 2],
    [12, 1], [12, 1], [19, 1], [19, 1], [21, 1], [21, 1], [19, 2],
    [17, 1], [17, 1], [16, 1], [16, 1], [14, 1], [14, 1], [12, 2]
  ],
  ode: [
    [16, 1], [16, 1], [17, 1], [19, 1], [19, 1], [17, 1], [16, 1], [14, 1],
    [12, 1], [12, 1], [14, 1], [16, 1], [16, 1.5], [14, 0.5], [14, 2],
    [16, 1], [16, 1], [17, 1], [19, 1], [19, 1], [17, 1], [16, 1], [14, 1],
    [12, 1], [12, 1], [14, 1], [16, 1], [14, 1.5], [12, 0.5], [12, 2]
  ]
};
let audio;
let master;
let whiteCount = 0;
let practiceTimer;
let practiceReleaseTimer;
let practiceIndex;
let practicing = false;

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

function releasePracticeNote() {
  stopNote(practiceSource);
  if (practiceIndex !== undefined) keys[practiceIndex].classList.remove('practice-active');
  practiceIndex = undefined;
}

function stopPractice(message) {
  clearTimeout(practiceTimer);
  clearTimeout(practiceReleaseTimer);
  releasePracticeNote();
  practicing = false;
  practiceStart.textContent = 'Start practice';
  practiceStatus.textContent = message;
}

function playPracticeNote(position) {
  const song = songs[practiceSong.value];
  if (position === song.length) {
    stopPractice('Practice complete. Ready to play again.');
    return;
  }
  const [index, beats] = song[position];
  const duration = beats * 500 / Number(practiceSpeed.value);
  practiceIndex = index;
  keys[index].classList.add('practice-active');
  const scroll = piano.parentElement;
  if (keys[index].offsetLeft < scroll.scrollLeft) {
    scroll.scrollLeft = keys[index].offsetLeft;
  } else if (keys[index].offsetLeft + keys[index].offsetWidth > scroll.scrollLeft + scroll.clientWidth) {
    scroll.scrollLeft = keys[index].offsetLeft + keys[index].offsetWidth - scroll.clientWidth;
  }
  startNote(index, practiceSource);
  practiceReleaseTimer = setTimeout(releasePracticeNote, duration * 0.85);
  practiceTimer = setTimeout(() => playPracticeNote(position + 1), duration);
}

practiceStart.addEventListener('click', () => {
  if (practicing) {
    stopPractice('Practice stopped.');
    return;
  }
  practicing = true;
  practiceStart.textContent = 'Stop practice';
  practiceStatus.textContent = 'Playing. Follow the highlighted keys.';
  piano.parentElement.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  playPracticeNote(0);
});

practiceSong.addEventListener('change', () => {
  if (practicing) stopPractice('Song changed. Start practice when ready.');
});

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
  if (practicing) stopPractice('Practice stopped.');
  pressedKeys.clear();
  for (const source of voices.keys()) stopNote(source);
});
