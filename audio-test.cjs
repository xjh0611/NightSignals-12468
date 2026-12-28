// Independent smoke test for the note schedule and the dry stereo master.
'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {soundNote} = require('./synth.js');
const score = require('./score.js');
assert.deepEqual(score, require('./inputs/events.json'));

function checkSchedule() {
  const outputs = [{side: 0}, {side: 1}];
  const tones = [];
  // Record the automation instructions issued to the native Web Audio nodes.
  const ac = {
    currentTime: 0,
    createOscillator() {
      const tone = {
        frequency: {},
        connect(node) {this.node = node;},
        start(t) {this.begin = t;},
        stop(t) {this.end = t;}
      };
      tones.push(tone);
      return tone;
    },
    createGain() {
      const events = [];
      const add = (v, t) => events.push([v, t]);
      return {
        connect(node) {this.output = node;},
        events,
        gain: {
          setValueAtTime: add,
          linearRampToValueAtTime: add,
          exponentialRampToValueAtTime: add
        }
      };
    }
  };

  for (const e of score.events) {
    const start = e.frame / 24;
    const voice = score.voices[e.side];
    const offset = tones.length;
    soundNote(ac, outputs[e.side], e, start, score);
    assert.equal(tones.length - offset, 5);
    for (const [i, tone] of tones.slice(offset).entries()) {
      assert.equal(tone.node.output, outputs[e.side]);
      assert.equal(tone.frequency.value, e.hz * voice.partials[i].ratio);
      assert.equal(tone.begin, start);
      assert.equal(tone.end, start + voice.duration);
      const ramps = tone.node.events;
      assert.equal(ramps.length, 4);
      assert.deepEqual(ramps[0], [0, tone.begin]);
      assert.deepEqual(ramps[3], [0, tone.end]);
      assert(ramps[1][0] > ramps[2][0] && ramps[2][0] > 0);
      assert(ramps.slice(1).every((r, k) => r[1] > ramps[k][1]));
    }
  }
  assert.equal(tones.length, 280);
  console.log('PASS mock Web Audio: 56 notes, 280 partials, channel routing and envelopes');
}

function checkMaster() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'beacons-'));
  try {
    const target = path.join(dir, 'mix.pcm');
    execFileSync(process.execPath, [path.join(__dirname, 'audio.cjs'), target]);
    const pcm = fs.readFileSync(target);
    assert.equal(pcm.length, 48000 * 16 * 4);
    for (const side of [0, 1]) {
      const stride = [32000, 24000][side];
      const length = [30720, 23040][side];
      let attacks = 0;
      let peak = 0;
      for (let i = 0; i < 768000; ++i) {
        const phase = i % stride;
        const v = Math.abs(pcm.readInt16LE(4*i + 2*side));
        if (phase === 0 || phase >= length) assert.equal(v, 0);
        if (phase < 960) peak = Math.max(peak, v);
        if (phase === 959) {
          assert(peak > 4500);
          attacks++;
          peak = 0;
        }
      }
      assert.equal(attacks, [24, 32][side]);
    }
    console.log('PASS PCM: 768000 samples/channel, 24 L + 32 R attacks, silent gaps and loop seam');
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

checkSchedule();
checkMaster();
