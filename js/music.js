/* Island music: an original laid-back beach tune (ukulele-style strums, a steel-drum tune,
   soft bass, shaker and waves). The whole loop is rendered once into a sound buffer and then
   played on repeat, so it never stutters or breaks off when the game is busy. Small sound
   effects play through a limiter so they never distort. */
window.IslandMusic = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let ctx = null, out, musicGain, sfxGain, loopBuf = null, loopSrc = null, noise = null, rendering = null;
  let playing = false, wanted = false;
  const watchers = [];
  // 'on' = playing, 'waiting' = wanted but the browser needs a tap first, 'off'
  function state() { return !wanted ? 'off' : (ctx && ctx.state === 'running' && loopSrc) ? 'on' : 'waiting'; }
  function tell() { const s = state(); watchers.forEach(f => { try { f(s); } catch (e) { /* ignore */ } }); }
  const BPM = 96, S = 60 / BPM / 4, STEPS = 128, LOOP = STEPS * S;   // 8 bars, 20 seconds
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const CHORDS = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]]; // C, Am, F, G
  const BASS = [36, 33, 29, 31];
  const STRUM = [2, 0, 0, 0, 0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 1, 0];
  const TUNE = [
    76, 0, 0, 79, 0, 0, 81, 0, 79, 0, 76, 0, 74, 0, 0, 0,
    72, 0, 0, 74, 0, 0, 76, 0, 0, 0, 72, 0, 69, 0, 0, 0,
    69, 0, 72, 0, 74, 0, 72, 0, 69, 0, 0, 67, 0, 0, 69, 0,
    71, 0, 0, 74, 0, 0, 79, 0, 0, 0, 77, 0, 74, 0, 0, 0,
    76, 0, 0, 79, 0, 0, 84, 0, 81, 0, 79, 0, 76, 0, 79, 0,
    81, 0, 0, 79, 0, 0, 76, 0, 0, 0, 74, 0, 72, 0, 0, 0,
    77, 0, 76, 0, 74, 0, 72, 0, 69, 0, 72, 0, 74, 0, 0, 0,
    74, 0, 0, 76, 0, 0, 74, 0, 71, 0, 0, 0, 72, 0, 0, 0
  ];

  function makeNoise(c) {
    const b = c.createBuffer(1, Math.floor(c.sampleRate * 2), c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  // ----- instruments; each takes the context and where to send the sound -----
  function pluck(c, dest, t, f, vol) {
    const o1 = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), mix = c.createGain();
    o1.type = 'triangle'; o2.type = 'sawtooth'; o1.frequency.value = f; o2.frequency.value = f * 1.003; mix.gain.value = 0.3;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(2800, t); lp.frequency.exponentialRampToValueAtTime(650, t + 0.35);
    o1.connect(g); o2.connect(mix); mix.connect(g); g.connect(lp); lp.connect(dest);
    env(g, t, vol, 0.004, 0.5);
    o1.start(t); o2.start(t); o1.stop(t + 0.6); o2.stop(t + 0.6);
  }
  function steel(c, dest, t, f, vol) {
    const g = c.createGain(); g.connect(dest);
    [[1, 1], [2, 0.3], [3.01, 0.08]].forEach(([m, a]) => {
      const o = c.createOscillator(), og = c.createGain();
      o.type = 'sine'; o.frequency.value = f * m; og.gain.value = a;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + 0.8);
    });
    env(g, t, vol, 0.006, 0.65);
  }
  function bass(c, dest, t, f) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    o.connect(g); g.connect(dest); env(g, t, 0.5, 0.01, 0.38); o.start(t); o.stop(t + 0.45);
  }
  function shaker(c, dest, nb, t, vol) {
    const s = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = nb; hp.type = 'highpass'; hp.frequency.value = 6500;
    s.connect(hp); hp.connect(g); g.connect(dest); env(g, t, vol, 0.003, 0.06);
    s.start(t, (t * 7.3) % 1.5); s.stop(t + 0.1);
  }

  // Render the 20-second loop once, then fold the ringing tail back onto the start so it loops cleanly.
  function renderLoop() {
    if (rendering) return rendering;
    const sr = 44100, tail = 1;
    const oc = new OAC(2, Math.ceil((LOOP + tail) * sr), sr);
    const bus = oc.createGain(); bus.gain.value = 0.5; bus.connect(oc.destination);
    const nb = makeNoise(oc);
    for (let step = 0; step < STEPS; step++) {
      const t = step * S + 0.01, bar = Math.floor(step / 16) % 4, s16 = step % 16, ch = CHORDS[bar];
      if (STRUM[s16]) ch.forEach((n, i) => pluck(oc, bus, t + (STRUM[s16] === 2 ? i : ch.length - 1 - i) * 0.012, hz(n), STRUM[s16] === 2 ? 0.14 : 0.07));
      if (s16 === 0 || s16 === 10) bass(oc, bus, t, hz(BASS[bar]));
      if (s16 === 8) bass(oc, bus, t, hz(BASS[bar] + 7));
      if (s16 % 2 === 0) shaker(oc, bus, nb, t, s16 % 4 === 2 ? 0.08 : 0.035);
      if (TUNE[step]) steel(oc, bus, t, hz(TUNE[step]), 0.12);
    }
    // waves: soft noise that swells twice per loop
    const ws = oc.createBufferSource(), lp = oc.createBiquadFilter(), wg = oc.createGain(), lfo = oc.createOscillator(), lg = oc.createGain();
    ws.buffer = nb; ws.loop = true; lp.type = 'lowpass'; lp.frequency.value = 500;
    wg.gain.value = 0.05; lfo.frequency.value = 2 / LOOP; lg.gain.value = 0.045;
    lfo.connect(lg); lg.connect(wg.gain); ws.connect(lp); lp.connect(wg); wg.connect(oc.destination);
    ws.start(0); lfo.start(0);
    rendering = oc.startRendering().then(buf => {
      const len = Math.floor(LOOP * sr), loop = oc.createBuffer(2, len, sr);
      let peak = 0;
      for (let ch = 0; ch < 2; ch++) {
        const src = buf.getChannelData(ch), dst = loop.getChannelData(ch);
        for (let i = 0; i < len; i++) dst[i] = src[i] + (i < buf.length - len ? src[len + i] : 0);
        for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(dst[i]));
      }
      const k = peak > 0 ? 0.8 / peak : 1;                       // normalise so it can never clip
      for (let ch = 0; ch < 2; ch++) { const d = loop.getChannelData(ch); for (let i = 0; i < len; i++) d[i] *= k; }
      loopBuf = loop;
      return loop;
    });
    return rendering;
  }

  function init() {
    if (ctx) return true;
    if (!AC) return false;
    ctx = new AC();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6; limiter.knee.value = 6; limiter.ratio.value = 12; limiter.attack.value = 0.003; limiter.release.value = 0.2;
    out = ctx.createGain(); out.gain.value = 0.9;
    limiter.connect(out); out.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(limiter);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.45; sfxGain.connect(limiter);
    noise = makeNoise(ctx);
    ctx.addEventListener ? ctx.addEventListener('statechange', tell) : (ctx.onstatechange = tell);
    return true;
  }

  function resume() { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') { try { const p = ctx.resume(); if (p && p.then) p.then(tell, tell); } catch (e) { /* ignore */ } } }
  function start() {
    wanted = true;
    if (!init()) return false;
    resume();
    if (playing) { tell(); return true; }
    playing = true;
    if (!OAC) return true;
    renderLoop().then(buf => {
      if (!playing || loopSrc) { tell(); return; }
      loopSrc = ctx.createBufferSource();
      loopSrc.buffer = buf; loopSrc.loop = true;
      loopSrc.connect(musicGain);
      loopSrc.start();
      musicGain.gain.cancelScheduledValues(ctx.currentTime);
      musicGain.gain.setValueAtTime(0, ctx.currentTime);
      musicGain.gain.linearRampToValueAtTime(0.38, ctx.currentTime + 1.5);
      tell();
    }).catch(() => { playing = false; rendering = null; tell(); });   // try again on the next tap
    return true;
  }
  function stop() {
    wanted = false;
    if (!ctx || !playing) { tell(); return; }
    playing = false;
    const now = ctx.currentTime;
    musicGain.gain.cancelScheduledValues(now);
    musicGain.gain.setValueAtTime(musicGain.gain.value, now);
    musicGain.gain.linearRampToValueAtTime(0, now + 0.4);
    const s = loopSrc; loopSrc = null;
    if (s) setTimeout(() => { try { s.stop(); } catch (e) { /* already stopped */ } }, 500);
    tell();
  }

  function sfx(kind) {
    if (!init()) return;
    resume();
    if (ctx.state !== 'running') return;   // no sound until the browser allows it
    const t = ctx.currentTime + 0.01, d = sfxGain;
    if (kind === 'right') [84, 88, 91, 96].forEach((n, i) => steel(ctx, d, t + i * 0.08, hz(n), 0.22));
    else if (kind === 'win') [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => steel(ctx, d, t + i * 0.12, hz(n), 0.22));
    else if (kind === 'wrong') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(380, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.4);
      o.connect(g); g.connect(d); env(g, t, 0.35, 0.01, 0.45); o.start(t); o.stop(t + 0.5);
    } else if (kind === 'splash') {
      const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; lp.type = 'lowpass'; lp.frequency.setValueAtTime(2500, t); lp.frequency.exponentialRampToValueAtTime(300, t + 0.5);
      s.connect(lp); lp.connect(g); g.connect(d); env(g, t, 0.5, 0.01, 0.55); s.start(t); s.stop(t + 0.7);
    } else if (kind === 'chomp') {
      [0, 0.08].forEach(dt => {
        const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 2;
        s.connect(bp); bp.connect(g); g.connect(d); env(g, t + dt, 0.8, 0.002, 0.07); s.start(t + dt); s.stop(t + dt + 0.12);
      });
      const o = ctx.createOscillator(), g2 = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.25);
      o.connect(g2); g2.connect(d); env(g2, t, 0.5, 0.005, 0.3); o.start(t); o.stop(t + 0.4);
    } else if (kind === 'jump') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(700, t + 0.18);
      o.connect(g); g.connect(d); env(g, t, 0.2, 0.01, 0.2); o.start(t); o.stop(t + 0.3);
    } else if (kind === 'hint') {
      [0, 0.1, 0.2].forEach((dt, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(1500 + i * 300, t + dt); o.frequency.exponentialRampToValueAtTime(2600 + i * 300, t + dt + 0.07);
        o.connect(g); g.connect(d); env(g, t + dt, 0.15, 0.005, 0.08); o.start(t + dt); o.stop(t + dt + 0.12);
      });
    } else if (kind === 'growl') { // a low rumble as the croc closes in
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t); o.frequency.linearRampToValueAtTime(70, t + 0.9);
      o2.type = 'sawtooth'; o2.frequency.setValueAtTime(57, t); o2.frequency.linearRampToValueAtTime(66, t + 0.9);
      lp.type = 'lowpass'; lp.frequency.value = 260;
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(d); env(g, t, 0.35, 0.25, 0.7);
      o.start(t); o2.start(t); o.stop(t + 1.1); o2.stop(t + 1.1);
    } else if (kind === 'checkpoint') [79, 84, 88, 91].forEach((n, i) => steel(ctx, d, t + i * 0.1, hz(n), 0.2));
    else if (kind === 'lose') [67, 63, 60].forEach((n, i) => steel(ctx, d, t + i * 0.18, hz(n), 0.24));
    else if (kind === 'pop') steel(ctx, d, t, hz(91), 0.18);
    else if (kind === 'fire') {   // a whoosh of flame: noise swept through a filter
      const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; s.loop = true; bp.type = 'bandpass'; bp.Q.value = 0.8;
      bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(1800, t + 0.3); bp.frequency.exponentialRampToValueAtTime(600, t + 0.9);
      s.connect(bp); bp.connect(g); g.connect(d); env(g, t, 0.6, 0.06, 0.85); s.start(t); s.stop(t + 1.0);
    } else if (kind === 'cough') {
      [0, 0.16].forEach(dt => {
        const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = noise; lp.type = 'lowpass'; lp.frequency.value = 1200;
        s.connect(lp); lp.connect(g); g.connect(d); env(g, t + dt, 0.35, 0.005, 0.09); s.start(t + dt); s.stop(t + dt + 0.14);
      });
    }
  }

  // Browsers only let sound start after a tap or a key press. Listen for every one, so the music
  // starts (or comes back after the tab was hidden or the phone locked) whatever screen the student is on.
  const kick = () => { if (wanted) start(); else resume(); };
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, kick, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wanted) resume(); });
  addEventListener('focus', () => { if (wanted) resume(); });
  addEventListener('pageshow', () => { if (wanted) resume(); });
  // Try to start at once: browsers that allow sound before a tap (for example after earlier visits)
  // play straight away, and the rest start the moment the student first taps or presses a key.
  function want(on) { wanted = !!on; if (wanted) start(); tell(); }
  // Build the tune as soon as the page has loaded (no tap needed for that), so it can start
  // instantly instead of a few seconds after the first tap.
  if (OAC) {
    const pre = () => { try { renderLoop().catch(() => { rendering = null; }); } catch (e) { rendering = null; } };
    if (document.readyState === 'complete') setTimeout(pre, 200); else addEventListener('load', () => setTimeout(pre, 200));
  }
  function onState(f) { watchers.push(f); f(state()); }
  return { start, stop, sfx, want, onState, get state() { return state(); }, get playing() { return playing; }, supported: !!AC };
})();
