// The sound clock is authoritative. Animation frames only sample the transport.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('scene') || document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const seek = $('seek'), play = $('play');
  const {frames, fps, cycle} = score;
  const groups = Array.from({length: frames}, () => []);
  for (const note of score.events) groups[note.frame].push(note);
  const wrap = value => ((value % frames) + frames) % frames;
  const digits = (n, width = 2) => String(n).padStart(width, '0');
  const muted = [false, false];
  let audio, session, position = 0, speed = 1, shown = -1;
  let generation = 0, resumeDrag = false, dragging = false;

  function paint() {
    const f = Math.floor(position);
    seek.value = f;
    if (f === shown) return;
    shown = f;
    draw(ctx, f);
    const simultaneous = groups[f].length === 2;
    const label = simultaneous ? '双塔同亮' : !groups[f].length ? '余辉'
      : groups[f][0].side === 0 ? '左塔起音' : '右塔起音';
    const cs = Math.round(f * 100 / fps);
    $('read').textContent = digits(f, 3) + ' / ' + digits(frames - 1, 3);
    $('cycle').textContent = digits(1 + Math.floor(f / cycle)) + ' / ' + digits(frames / cycle);
    $('event').textContent = label;
    $('time').textContent = '00:' + digits(Math.floor(cs / 100)) + '.' + digits(cs % 100);
    seek.style.setProperty('--pct', 100 * f / (frames - 1) + '%');
    seek.setAttribute('aria-valuetext', '第 ' + f + ' 帧，' + label);
    if (window.updateChart) window.updateChart(f);
  }

  function indicator(running) {
    const label = running ? '暂停' : '播放';
    play.setAttribute('aria-pressed', String(running));
    play.setAttribute('aria-label', label);
    play.querySelector('span').textContent = label;
  }

  function pause() {
    generation++;
    const old = session;
    if (!old) return;
    const at = audio.currentTime;
    position = wrap(old.now(at));
    session = null;
    cancelAnimationFrame(old.animation);
    clearInterval(old.timer);
    // Silence this bus before the next attack, even when a seek starts
    // less than five milliseconds before an already queued note.
    const boundary = Math.ceil(position);
    const fade = groups[boundary % frames].length
      ? Math.min(.005, (boundary - position) / (fps * speed)) : .005;
    old.master.gain.setValueAtTime(fade ? 1 : 0, at);
    if (fade) old.master.gain.linearRampToValueAtTime(0, at + fade);
    setTimeout(() => old.master.disconnect(), 35);
    indicator(false);
    paint();
  }

  function run() {
    const master = audio.createGain();
    master.connect(audio.destination);
    const merge = audio.createChannelMerger(2);
    merge.connect(master);
    const bus = muted.map((mute, i) => {
      const gain = audio.createGain();
      gain.gain.value = mute ? 0 : 1;
      gain.connect(merge, 0, i);
      return gain;
    });
    const origin = position, anchor = audio.currentTime + .04, rate = fps * speed;
    const now = (time = audio.currentTime) => origin + Math.max(0, time - anchor) * rate;
    const current = session = {master, bus, now};
    // Fractional frames survive pause & speed changes. An onset already heard
    // in the current frame is never retriggered by resume.
    let next = Math.ceil(origin);
    function schedule() {
      if (current !== session) return;
      const time = audio.currentTime;
      next = Math.max(next, Math.floor(now()));
      while (anchor + (next - origin) / rate < time + .22) {
        const at = anchor + (next - origin) / rate;
        if (at >= time - .012) {
          for (const note of groups[next % frames]) {
            soundNote(audio, bus[note.side], note, at, score);
          }
        }
        next++;
      }
    }
    function animate() {
      if (current !== session) return;
      position = wrap(now());
      paint();
      current.animation = requestAnimationFrame(animate);
    }
    indicator(true);
    schedule();
    current.timer = setInterval(schedule, 40);
    animate();
  }

  play.onclick = async () => {
    if (session) return pause();
    const id = ++generation;
    try {
      audio ||= new AudioContext();
      await audio.resume();
      if (id === generation && !dragging) run();
    } catch (error) {
      pause();
      $('event').textContent = '请允许音频播放';
      console.error(error);
    }
  };

  function jump(f) {
    if (!Number.isFinite(f)) return;
    resumeDrag = false;
    pause();
    position = wrap(Math.trunc(f));
    paint();
  }
  window.seekFrame = jump;
  $('reset').onclick = () => jump(0);
  $('prev').onclick = () => jump(shown - 1);
  $('next').onclick = () => jump(shown + 1);
  $('reveal').onclick = () => jump(shown + cycle - shown % cycle);

  function beginDrag() {
    if (dragging) return;
    dragging = true;
    resumeDrag = !!session;
    pause();
  }
  function finishDrag() {
    dragging = false;
    if (resumeDrag) {
      resumeDrag = false;
      run();
    }
  }
  seek.onpointerdown = e => { if (e.button === 0) beginDrag(); };
  seek.oninput = () => {
    const target = Number(seek.value);
    beginDrag();
    position = target;
    paint();
  };
  seek.onchange = seek.onblur = finishDrag;
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);

  ['left','right'].forEach((key, i) => {
    $(key).onclick = () => {
      muted[i] = !muted[i];
      $(key).setAttribute('aria-pressed', String(muted[i]));
      if (session) session.bus[i].gain.setTargetAtTime(muted[i] ? 0 : 1, audio.currentTime, .003);
    };
  });
  $('speed').onclick = () => {
    const playing = !!session;
    pause();
    speed = speed === 1 ? .5 : 1;
    ($('speed').querySelector('span') || $('speed')).textContent = speed + '×';
    $('speed').setAttribute('aria-pressed', String(speed === .5));
    if (playing) run();
  };
  const clean = () => document.body.classList.contains('clean');
  function cleanMode(flag) {
    document.body.classList.toggle('clean', flag);
    $('soloMode').setAttribute('aria-pressed', String(flag));
  }
  $('soloMode').onclick = () => cleanMode(!clean());
  canvas.addEventListener('click', () => { if (clean()) cleanMode(false); });
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.isContentEditable) return;
    if (e.target !== seek && e.target.matches('input, select, textarea')) return;
    const key = e.key.toLowerCase();
    if (key === 'escape') return cleanMode(false);
    if (key === ' ' && !clean() && e.target.matches('button, a')) return;
    const control = {' ': play, l: $('left'), r: $('right'), home: $('reset'),
      arrowleft: $('prev'), arrowright: $('next')}[key];
    if (!control) return;
    e.preventDefault();
    if (!e.repeat || key.startsWith('arrow')) control.click();
  });
  indicator(false);
  paint();
})();
