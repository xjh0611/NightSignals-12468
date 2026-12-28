// Run with Node. The controller and score are real, clock and output nodes are doubles.
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const score = require('./score');
assert.deepEqual(score, require('./inputs/events.json'));
const beats = [0, 1].map(side => score.events.filter(e => e.side === side).map(e => e.frame));
for (const [i, n] of [16, 12].entries()) {
  assert.deepEqual(beats[i], Array.from({length: 384/n}, (_, k) => k*n));
}
const joint = beats[0].filter(f => beats[1].includes(f));
assert.deepEqual(joint, [0,48,96,144,192,240,288,336]);
console.log('Score PASS | L 24 | R 32 | together ' + joint.join(','));

const controls = {}, handlers = {}, notes = [];
const add = (event, callback) => { handlers[event] = callback; };
const get = id => controls[id] ||= {
  setAttribute(k, v) { this[k] = v; }, querySelector() { return this; },
  click() { return this.onclick(); }, getContext() {}, addEventListener: add,
  style: {setProperty() {}}, matches() { return false; }
};
let audio, animation, schedule, shown, clean;
const outputs = [];
class Clock {
  constructor() { audio = this; this.destination = {}; this.currentTime = 0; }
  resume() {}
  createGain() {
    return {
      gain: {
        value: 1,
        setValueAtTime(v) { this.value = v; },
        linearRampToValueAtTime(v, at) { this.value = v; this.end = at; },
        setTargetAtTime(v) { this.value = v; }
      },
      connect(dest, _, side) { if (dest.isMerge) outputs[side] = this; this.dest = dest; },
      disconnect() { this.closed = true; }
    };
  }
  createChannelMerger() { return {isMerge: true, connect(dest) { this.dest = dest; }}; }
}
const sandbox = {
  score, console, AudioContext: Clock, window: {addEventListener: add},
  document: {
    getElementById: get, addEventListener: add,
    body: {classList: {contains: () => clean, toggle: (_, value) => { clean = value; }}}
  },
  soundNote: (_, bus, event, at) => notes.push({bus, event, at}),
  setInterval: cb => { schedule = cb; }, clearInterval() {}, setTimeout: cb => cb(),
  requestAnimationFrame: cb => { animation = cb; }, cancelAnimationFrame() {},
  draw: (_, f) => { shown = f; }
};
vm.runInNewContext(fs.readFileSync(require.resolve('./player.js'), 'utf8'), sandbox);
function clock(t) { audio.currentTime = t; schedule(); animation(); }
function key(k) { handlers.keydown({key:k, target:get('body'), preventDefault() {}}); }
async function test() {
  assert.equal(shown, 0);
  assert.equal(audio, undefined);
  await get('play').click();
  const anchor = notes[0].at;
  for (let i=0; i<=1600; i++) {
    clock(anchor + i/100);
    if (i === 199) assert.equal(shown, 47);
    if (i === 200) assert.equal(shown, 48);
    if (i === 1599) assert.equal(shown, 383);
  }
  assert.equal(shown, 0);
  assert.equal(notes.length, 58);
  for (const [i, {event, at}] of notes.entries()) {
    assert.equal(event, score.events[i%56]);
    assert(Math.abs(at - anchor - event.frame/24 - (i >= 56 ? 16 : 0)) < 1e-10);
  }
  console.log('Transport PASS | 56 onsets + 2 after wrap | 47/48 and 383/0');
  key('L'); assert.deepEqual(outputs.map(o => o.gain.value), [0,1]);
  key('R'); assert.deepEqual(outputs.map(o => o.gain.value), [0,0]);
  key('L'); assert.deepEqual(outputs.map(o => o.gain.value), [1,0]);
  const stale = schedule, oldMaster = outputs[0].dest.dest;
  const seek = get('seek');
  seek.onpointerdown({button: 0});
  assert(oldMaster.closed);
  notes.length = 0;
  seek.value = '12';
  seek.oninput();
  assert.equal(get('event').textContent, '右塔起音');
  stale();
  assert.equal(notes.length, 0);
  handlers.pointerup();
  seek.onchange();
  assert.equal(notes[0].event.frame, 12);
  assert.equal(notes[0].bus.gain.value, 0);
  key('R');
  clock(notes[0].at + .01);
  await get('play').click();
  notes.length = 0;
  await get('play').click();
  assert.deepEqual(notes.map(n => n.event.frame), [16]);
  get('speed').click();
  assert.equal(get('speed').textContent, '0.5×');
  notes.length = 0;
  const slowAnchor = audio.currentTime + .04;
  clock(slowAnchor + .20);
  clock(slowAnchor + 4/12);
  assert.equal(shown, 16);
  assert.equal(notes[0].event.frame, 16);
  console.log('Audio scheduling PASS | mute L/R/both | drag | stale queue | resume | half speed');
  get('next').click(); assert.equal(shown,17);
  key('ArrowLeft'); assert.equal(shown,16);
  assert.equal(get('play')['aria-pressed'], 'false');
  get('reveal').click(); assert.equal(shown,48);
  assert.equal(get('cycle').textContent, '02 / 08');
  assert.equal(get('time').textContent, '00:02.00');
  key('Home'); key('ArrowLeft'); assert.equal(shown,383);
  key('ArrowRight'); assert.equal(shown,0);
  get('soloMode').click(); assert(clean);
  key('Escape'); assert(!clean);
  get('soloMode').click(); handlers.click(); assert(!clean);
  const pending = get('play').click();
  get('reset').click(); await pending;
  assert.equal(get('play')['aria-pressed'], 'false');
  sandbox.window.seekFrame(47);
  notes.length = 0;
  await get('play').click();
  const at = notes[0].at;
  const master = outputs[0].dest.dest;
  clock(at - .002);
  get('reset').click();
  assert(master.gain.end <= at + 1e-10);
  assert.equal(master.gain.value, 0);
  console.log('UI simulation PASS | step | keyboard | next sync | clean mode | reset race');
}
test().catch(error => { console.error(error); process.exitCode = 1; });
