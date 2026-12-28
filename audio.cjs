// Usage: node audio.cjs [output.pcm]. Interleaved signed 16-bit little-endian L/R.
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {noteSample} = require('./synth.js');
const score = require('./score.js');

const rate = score.sampleRate;
const step = rate / score.fps;
assert(Number.isInteger(step), 'Use a whole number of samples per frame');
const pcm = Buffer.alloc(4 * score.frames * step);
const ends = [0, 0];
for (const event of score.events) {
  const voice = score.voices[event.side];
  const first = event.frame * step;
  const count = Math.round(rate * voice.duration);
  assert(first >= ends[event.side], 'Notes in a voice must not overlap');
  assert(first + count <= score.frames * step, 'Note crosses the loop boundary');
  for (let k = 0; k < count; k++) {
    const value = Math.round(32767 * noteSample(voice, event, k / rate));
    assert(value > -32768 && value < 32767, 'Clipped sample');
    pcm.writeInt16LE(value, 4 * (first + k) + 2 * event.side);
  }
  ends[event.side] = first + count;
}
fs.writeFileSync(process.argv[2] || 'mix.pcm', pcm);
