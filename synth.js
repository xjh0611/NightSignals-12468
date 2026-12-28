// Five sine partials paint each attack. No recording or network fetch is involved.
'use strict';

function soundNote(ac, destination, event, at, score) {
  const voice = score.voices[event.side];
  const release = voice.duration - voice.fade;
  const start = Math.max(ac.currentTime, at);

  for (const p of voice.partials) {
    const wave = ac.createOscillator();
    const level = ac.createGain();
    const peak = event.velocity * p.gain;
    const tail = peak * Math.exp(-p.decay * (release - p.attack));
    wave.frequency.value = event.hz * p.ratio;
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(peak, start + p.attack);
    level.gain.exponentialRampToValueAtTime(tail, start + release);
    level.gain.linearRampToValueAtTime(0, start + voice.duration);
    wave.connect(level);
    level.connect(destination);
    wave.start(start);
    wave.stop(start + voice.duration);
  }
}

// The PCM renderer uses the same linear attack, exponential decay and fade.
function noteSample(voice, event, t) {
  if (t < 0 || t >= voice.duration) return 0;
  const release = voice.duration - voice.fade;
  let sample = 0;
  for (const p of voice.partials) {
    const env = t < p.attack
      ? t / p.attack
      : Math.exp(-p.decay * (Math.min(t, release) - p.attack));
    const phase = 2 * Math.PI * event.hz * p.ratio * t;
    sample += p.gain * env * Math.sin(phase);
  }
  const fade = t <= release ? 1 : (voice.duration - t) / voice.fade;
  return sample * event.velocity * fade;
}

if (typeof module !== 'undefined') module.exports = {soundNote, noteSample};
