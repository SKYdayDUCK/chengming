(() => {
  'use strict';

  const engine = window.ChengmingAudioEngine;
  const identity = window.CMEmployee;
  const clock = window.CMClock;
  if (!engine?.getAcousticTarget || !identity || !clock) return;

  const voiceBase = new URL('../assets/audio-fx/', document.currentScript.src);
  const receipts = 'dialog.cm-incident-l2[open], dialog.cm-incident-l3[open], #meal-receipt[open], .cm-incident-local';
  const microphonePhases = new Set(['opening', 'listening', 'recording', 'playing']);
  const intervals = [
    {first: [23000, 37000], rest: [70000, 115000]},
    {first: [14000, 23000], rest: [39000, 65000]}
  ];
  const events = {
    static: {duration: [1.05, 1.62], play: playStatic},
    pitch: {preservePitch: false, curves: [
      [[0, 1], [.48, .94], [1.24, .947], [1.96, 1]],
      [[0, 1], [.64, .865], [1.83, .885], [2.75, 1]]
    ]},
    stretch: {preservePitch: true, curves: [
      [[0, 1], [.58, .78], [1.69, .78], [2.5, 1]],
      [[0, 1], [.72, .64], [2.33, .64], [3.45, 1]]
    ]},
    level: {curves: [
      [[0, 1], [.28, .72], [.67, .98], [1.12, .84], [1.62, 1]],
      [[0, 1], [.38, .51], [.91, .97], [1.32, .68], [1.82, .91], [2.21, .76], [2.85, 1]]
    ]},
    whisper: {duration: [2.05, 2.05], play: playWhisper}
  };

  let owner = '';
  let night = 0;
  let away = false;
  let order = [];
  let lastEvent;
  let lastVoice;
  let nativeAudio;
  let nativePrepared = false;
  let nextAt = 0;
  let idleTimer;
  let active;
  const randomBetween = ([min, max]) => min + Math.random() * (max - min);

  function pickEvent() {
    if (!order.length) {
      order = Object.keys(events);
      for (let i = order.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      if (order.at(-1) === lastEvent) [order[0], order[order.length - 1]] = [order.at(-1), order[0]];
    }
    return order.at(-1);
  }

  function allowed(state) {
    return owner && !away && !document.hidden && state.playing && state.soundEnabled && state.volume > 0 &&
      !microphonePhases.has(window.CMVoiceEcho?.read().phase) &&
      !document.body.matches('.receipt-archive, [data-cm-case-frozen], [data-cm-attendance-takeover]') &&
      !document.querySelector(receipts);
  }

  const sampleRate = 24000;

  function staticSamples(seconds, strong) {
    const samples = new Float32Array(Math.round(sampleRate * seconds));
    const envelope = strong ? [0, .64, .21, 1, .38, .69, .19, 0] : [0, .58, .18, 1, .29, .38, 0];
    let low = 0;
    let band = 0;
    for (let i = 0; i < samples.length; i += 1) {
      const noise = Math.random() * 2 - 1;
      const position = i / (samples.length - 1);
      low += (noise - low) * (strong ? .115 : .19);
      band += (noise - low - band) * ((strong ? .29 : .51) - position * .14);
      const grain = Math.sin(i / sampleRate * (strong ? 38 : 27)) ** 4;
      const point = position * (envelope.length - 1);
      const index = Math.floor(point);
      const level = envelope[index] + (point - index) * ((envelope[index + 1] ?? 0) - envelope[index]);
      samples[i] = band * (strong ? .36 : .21) * (.73 + grain * .27) * level;
    }
    return samples;
  }

  function asWav(samples) {
    const wav = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const tag = (offset, name) => {
      for (let i = 0; i < name.length; i += 1) wav.setUint8(offset + i, name.charCodeAt(i));
    };
    tag(0, 'RIFF');
    wav.setUint32(4, wav.byteLength - 8, true);
    tag(8, 'WAVEfmt ');
    wav.setUint32(16, 16, true);
    wav.setUint16(20, 1, true);
    wav.setUint16(22, 1, true);
    wav.setUint32(24, sampleRate, true);
    wav.setUint32(28, sampleRate * 2, true);
    wav.setUint16(32, 2, true);
    wav.setUint16(34, 16, true);
    tag(36, 'data');
    wav.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i += 1) wav.setInt16(44 + i * 2, samples[i] * 32767, true);
    return URL.createObjectURL(new Blob([wav.buffer], {type: 'audio/wav'}));
  }

  function playStatic(seconds, strong, state) {
    const graph = engine.getAudioGraph();
    const samples = staticSamples(seconds, strong);
    if (graph?.context.state !== 'running') {
      const url = asWav(samples);
      return playNative(url, 1, state.volume, {dispose: () => URL.revokeObjectURL(url)});
    }
    const {context, output} = graph;
    const buffer = context.createBuffer(1, samples.length, sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(output);
    source.start();
    return {stop() { source.stop(); source.disconnect(); }};
  }

  function playNative(url, gain, volume, {dispose, fallback} = {}) {
    const media = nativeAudio ||= new Audio();
    const syncVolume = volume => { media.volume = volume * gain; };
    let stopped = false;
    let alternate;
    media.src = url;
    syncVolume(volume);
    media.play().catch(() => { if (!stopped) alternate = fallback?.(); });
    return {syncVolume, stop() {
      stopped = true;
      media.pause();
      if (media.currentTime > 0) media.currentTime = 0;
      alternate?.stop();
      if (dispose) {
        media.removeAttribute('src');
        media.load();
        dispose();
      }
    }};
  }

  function playDecoded(url, level) {
    const graph = engine.getAudioGraph();
    if (graph?.context.state !== 'running' || url.protocol === 'file:') return;
    const {context, output} = graph;
    const controller = new AbortController();
    const gain = context.createGain();
    gain.gain.value = level;
    let source;
    fetch(url, {signal: controller.signal}).then(response => response.ok && response.arrayBuffer()).then(async bytes => {
      if (!bytes || controller.signal.aborted) return;
      const buffer = await context.decodeAudioData(bytes);
      if (controller.signal.aborted || context.state !== 'running') return;
      source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(gain).connect(output);
      source.start();
    }).catch(() => {});
    return {stop() { controller.abort(); source?.stop(); source?.disconnect(); gain.disconnect(); }};
  }

  function prepareNative(event) {
    if (nativePrepared || active || !event.isTrusted || !owner || away || document.hidden ||
        !engine.getState().soundEnabled) return;
    nativePrepared = true;
    const media = nativeAudio ||= new Audio();
    // Prime the element in a gesture on browsers that grant autoplay per media element.
    const url = asWav(new Float32Array(240));
    media.src = url;
    media.volume = 0;
    media.play().then(() => { if (media.src === url) media.pause(); }, () => { nativePrepared = false; })
      .finally(() => URL.revokeObjectURL(url));
  }

  function playWhisper(_seconds, strong, state) {
    // A separate native media element can read a local WAV on file:// without a CORS fetch.
    const variants = ['whisper-01.wav', 'whisper-02.wav', 'whisper-03.wav'].filter(file => file !== lastVoice);
    lastVoice = variants[Math.floor(Math.random() * variants.length)];
    const url = new URL(lastVoice, voiceBase);
    const level = strong ? .47 : .31;
    return playNative(url.href, level, state.volume, {fallback: () => playDecoded(url, level)});
  }

  function curveValue(curve, seconds) {
    const right = curve.findIndex(([time]) => seconds <= time);
    if (right <= 0) return 1;
    const [start, from] = curve[right - 1];
    const [end, to] = curve[right];
    const t = (seconds - start) / (end - start);
    return from + (to - from) * t * t * (3 - 2 * t);
  }

  function stopActive() {
    if (!active) return;
    const event = active;
    active = undefined;
    clearTimeout(event.timer);
    event.sound?.stop();
    if (event.curve) event.target.release();
  }

  function tick(event) {
    const seconds = (performance.now() - event.start) / 1000;
    if (seconds >= event.duration) {
      stopActive();
      refresh();
      return;
    }
    const value = curveValue(event.curve, seconds);
    const effect = event.kind === 'level' ? {gain: value} : {rate: value, preservePitch: event.preservePitch};
    if (!event.target.apply(effect, .036)) {
      stopActive();
      refresh();
      return;
    }
    event.timer = setTimeout(() => tick(event), 32);
  }

  function start() {
    idleTimer = undefined;
    const state = engine.getState();
    if (!allowed(state) || identity.owner() !== owner) { refresh(); return; }
    const kind = pickEvent();
    const {curves, duration, preservePitch, play} = events[kind];
    const curve = curves?.[night];
    const life = curve?.at(-1)[0] ?? duration[night];
    const target = engine.getAcousticTarget();
    if (!target || target.remaining < life + 4) {
      nextAt = performance.now() + 6500;
      refresh();
      return;
    }
    const sound = play?.(life, night, state);
    order.pop();
    lastEvent = kind;
    const start = performance.now();
    nextAt = start + life * 1000 + randomBetween(intervals[night].rest);
    const event = active = {kind, target, curve, preservePitch, sound, start, duration: life};
    if (curve) tick(event);
    else event.timer = setTimeout(() => { stopActive(); refresh(); }, life * 1000);
  }

  function clearIdle() {
    clearTimeout(idleTimer);
    idleTimer = undefined;
  }

  function refresh() {
    const nextOwner = identity.owner();
    const nextNight = Number(clock.isNight());
    if (nextOwner !== owner || nextNight !== night) {
      if (nextOwner !== owner) { order = []; lastEvent = undefined; }
      owner = nextOwner;
      night = nextNight;
      nextAt = 0;
      clearIdle();
      stopActive();
    }
    const state = engine.getState();
    if (!allowed(state)) {
      clearIdle();
      stopActive();
      return;
    }
    if (active && engine.getAcousticTarget()?.trackKey !== active.target.trackKey) stopActive();
    if (active) active.sound?.syncVolume?.(state.volume);
    else if (idleTimer === undefined) {
      const now = performance.now();
      if (nextAt < now + 3000) nextAt = now + randomBetween(intervals[night].first);
      idleTimer = setTimeout(start, nextAt - now);
    }
  }

  for (const type of ['cm:audiochange', 'cm:voicechange', 'cmidentitychange', 'cmclockchange', 'cm:localreceipt', 'cm:mealreceipt',
    'cmcasefreeze', 'cm:homeaudio', 'visibilitychange']) document.addEventListener(type, refresh);
  // Second-level incident receipts reuse an already open choice dialog.
  new MutationObserver(records => {
    if (records.some(({target}) => target === document.body || target.matches('dialog.cm-incident-dialog'))) refresh();
  }).observe(document.body, {subtree: true, attributes: true, attributeFilter: ['open', 'class', 'data-cm-attendance-takeover']});
  for (const type of ['click', 'keydown', 'pointerdown', 'touchend']) window.addEventListener(type, prepareNative, {passive: true});
  window.addEventListener('storage', event => { if (event.key === null || event.key === identity.key) refresh(); });
  window.addEventListener('pagehide', () => { away = true; refresh(); });
  window.addEventListener('pageshow', () => { away = false; refresh(); });
  refresh();
})();
