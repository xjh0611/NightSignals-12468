// Generate the editable event table and an identical file:// compatible script.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const score = {
  fps: 24,
  frames: 384,
  cycle: 48,
  sampleRate: 48000,
  voices: [
    {
      name: 'Cedar',
      duration: 0.640,
      fade: 0.060,
      partials: [
        {ratio: 1, gain: 0.478, attack: 0.006, decay: 5.2},
        {ratio: 0.5, gain: 0.160, attack: 0.014, decay: 6.8},
        {ratio: 2.004, gain: 0.125, attack: 0.004, decay: 11.0},
        {ratio: 3.01, gain: 0.056, attack: 0.003, decay: 19.0},
        {ratio: 5.32, gain: 0.048, attack: 0.002, decay: 61.0}
      ]
    },
    {
      name: 'Sea glass',
      duration: 0.480,
      fade: 0.050,
      partials: [
        {ratio: 1, gain: 0.292, attack: 0.005, decay: 6.3},
        {ratio: 1.003, gain: 0.071, attack: 0.011, decay: 7.1},
        {ratio: 2.009, gain: 0.062, attack: 0.004, decay: 12.5},
        {ratio: 2.765, gain: 0.038, attack: 0.002, decay: 17.0},
        {ratio: 4.017, gain: 0.022, attack: 0.003, decay: 29.0}
      ]
    }
  ],
  events: []
};

const pitch = [[220, 330, 275], [660, 880, 792, 990]];
const accent = [[1, 0.80, 0.88], [1, 0.76, 0.90, 0.78]];
const transpose = [1, 1, 1.125, 1, 1.2, 1.125, 1, 1];
const dynamics = [1, 0.94, 0.97, 0.93, 1, 0.97, 0.94, 0.91];

for (let frame = 0; frame < score.frames; frame++) {
  const round = Math.floor(frame / score.cycle);
  for (const side of [0, 1]) {
    const step = score.cycle / pitch[side].length;
    if (frame % step) continue;
    const index = (frame % score.cycle) / step;
    const hz = pitch[side][index] * transpose[round];
    const velocity = Number((accent[side][index] * dynamics[round]).toFixed(4));
    score.events.push({frame, side, hz, velocity});
  }
}

const data = JSON.stringify(score, null, 2);
fs.writeFileSync(path.join(__dirname, 'inputs/events.json'), data + '\n');
fs.writeFileSync(path.join(__dirname, 'score.js'),
  'const score = ' + data + ';\nif (typeof module !== "undefined") module.exports = score;\n');
