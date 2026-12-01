(() => {
  "use strict";

  const scriptUrl = document.currentScript.src;
  const fileMode = location.protocol === "file:";
  const tracks = [
    ["5200K 黄金办公区.mp3", "5200K PUBLIC"],
    ["在册零件.mp3", "REGISTERED"],
    ["晚班时间 23_47.mp3", "NIGHT 23:47"],
    ["下午三点的茶位.mp3", "R-03 LOUNGE"],
    ["悬停水柱.mp3", "W-17 STILL"],
    ["冷通道.mp3", "B2 COLD AISLE"],
    ["神秘方向.mp3", "AUDIT ARCHIVE"],
    ["第六隔间.mp3", "BREACH"],
    ["离职手续.mp3", "TERMINATION"]
  ];
  const storageKey = "chengming_audio_v1";
  const defaultVolume = 0.75;
  const crossfadeTime = 1.8;
  const muteTime = 0.35;
  const resumeTime = 0.6;
  const releaseTime = 0.12;
  const bands = [[40, 200], [200, 900], [900, 3200], [3200, 9500]];
  const localBands = new Map();
  const queuedDetents = new Set();
  const silentLevels = Object.freeze([0, 0, 0, 0]);
  const clamp = value => Math.min(1, Math.max(0, value));
  const validTrack = value => Number.isInteger(value) && value >= 1 && value <= tracks.length;
  const read = name => {
    try { return JSON.parse(window[name].getItem(storageKey)); } catch { return null; }
  };
  const write = (name, value) => {
    try { window[name].setItem(storageKey, value); } catch {}
  };
  const setting = (value, fallback = defaultVolume) =>
    Number.isFinite(value) ? clamp(value) : fallback;
  const positionOf = snapshot => Number.isFinite(snapshot?.currentTime) ?
    Math.max(0, snapshot.currentTime) : 0;

  const previousPage = read("sessionStorage");
  // Use the local settings in a new tab, but only seek using this tab's session.
  const savedSettings = previousPage || read("localStorage");
  let volume = setting(savedSettings?.volume);
  let lastVolume = setting(savedSettings?.lastVolume, volume) || defaultVolume;
  let soundEnabled = savedSettings?.soundEnabled === true && volume > 0;
  let track = 1;
  let pendingResume = previousPage;
  let context, output, analyser, bins;
  let levelsRequested = false;
  let selectedDeck, retiringDeck, timer;
  let blockedTrack;
  let allowed = false;
  let pageHidden = false;
  let lastWake = -Infinity;
  const decks = [];
  const makeFader = value => ({ from: value, to: value, start: 0, end: 0, param: null });
  const muteFader = makeFader(0);
  const volumeFader = makeFader(volume);
  const now = () => performance.now() / 1000;

  function getState() {
    return {
      track,
      channel: `CH-${String(track).padStart(2, "0")} // ${tracks[track - 1][1]}`,
      soundEnabled,
      volume
    };
  }

  function publish() {
    save();
    document.dispatchEvent(new CustomEvent("cm:audiochange", { detail: getState() }));
  }

  function save() {
    if (pageHidden) return;
    const deck = decks.find(item => item.track === track);
    const currentTime = deck && Number.isFinite(deck.media.currentTime) ?
      (deck.cue ?? deck.media.currentTime) : positionOf(pendingResume?.currentTrack === track ? pendingResume : null);
    const data = JSON.stringify({ soundEnabled, volume, lastVolume, currentTrack: track, currentTime, timestamp: Date.now() });
    for (const name of ["sessionStorage", "localStorage"]) write(name, data);
  }

  function valueAt(fader, time) {
    if (time >= fader.end) return fader.to;
    return fader.from + (fader.to - fader.from) * clamp((time - fader.start) / (fader.end - fader.start));
  }

  function syncParam(fader, time) {
    if (!fader.param) return;
    const audioTime = context.currentTime;
    fader.param.cancelScheduledValues(audioTime);
    fader.param.setValueAtTime(valueAt(fader, time), audioTime);
    if (fader.end > time) fader.param.linearRampToValueAtTime(fader.to, audioTime + fader.end - time);
  }

  function ramp(fader, target, duration) {
    const time = now();
    fader.from = valueAt(fader, time);
    fader.to = target;
    fader.start = time;
    fader.end = time + (fader.from === target ? 0 : duration);
    syncParam(fader, time);
    if (!timer) timer = setTimeout(updateMix, 16);
  }

  function createGraph() {
    if (context) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try { context = new AudioContext(); } catch { return; }
    output = context.createGain();
    analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.75;
    analyser.minDecibels = -86;
    analyser.maxDecibels = -24;
    bins = new Uint8Array(analyser.frequencyBinCount);
    const volumeGain = context.createGain();
    const masterGain = context.createGain();
    volumeFader.param = volumeGain.gain;
    muteFader.param = masterGain.gain;
    output.connect(volumeGain);
    analyser.connect(volumeGain);
    volumeGain.connect(masterGain).connect(context.destination);
    const syncGraph = () => {
      const time = now();
      for (const fader of [volumeFader, muteFader, ...decks.map(deck => deck.fader)]) syncParam(fader, time);
    };
    syncGraph();
    context.addEventListener("statechange", () => { if (context.state === "running") syncGraph(); });
  }

  function createDeck() {
    const media = new Audio();
    media.preload = "none";
    media.loop = true;
    const fader = makeFader(0);
    // A file: media source can play natively even when the browser denies Web Audio access to its samples.
    if (context && !fileMode) {
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(analyser);
      context.createMediaElementSource(media).connect(gain);
      fader.param = gain.gain;
    }
    return { media, fader, track: 0, request: 0, starting: false, cue: null };
  }

  function applyNativeGain(deck, time) {
    if (deck.fader.param) return;
    const gain = valueAt(deck.fader, time) * valueAt(muteFader, time) * valueAt(volumeFader, time);
    deck.media.muted = gain === 0;
    deck.media.volume = gain;
  }

  function pauseDeck(deck) {
    deck.request += 1;
    deck.starting = false;
    deck.media.pause();
  }

  function updateMix() {
    timer = null;
    const time = now();
    for (const deck of decks) {
      applyNativeGain(deck, time);
      const muteFinished = muteFader.to === 0 && muteFader.end <= time;
      const fadeFinished = !deck.starting && deck !== selectedDeck && deck.fader.to === 0 && deck.fader.end <= time;
      if ((muteFinished || fadeFinished) && (deck.starting || !deck.media.paused)) pauseDeck(deck);
    }
    if (retiringDeck?.media.paused) {
      retiringDeck = null;
      selectTrack();
    }
    if ([muteFader, volumeFader, ...decks.map(deck => deck.fader)].some(fader => fader.end > time)) {
      timer ||= setTimeout(updateMix, 16);
    }
  }

  function crossTo(deck, resuming) {
    if (selectedDeck === deck && !resuming) return;
    const time = now();
    const hasPrevious = decks.some(other =>
      other !== deck && !other.media.paused && valueAt(other.fader, time) > 0);
    const duration = hasPrevious ? crossfadeTime : resuming ? resumeTime : 0;
    selectedDeck = deck;
    retiringDeck = null;
    for (const other of decks) ramp(other.fader, Number(other === deck), duration);
  }

  function startDeck(deck) {
    if (deck.starting) return;
    const isResume = pendingResume?.currentTrack === track;
    const { media } = deck;
    if (deck.track !== track) {
      pauseDeck(deck);
      if (selectedDeck === deck) selectedDeck = null;
      ramp(deck.fader, 0, 0);
      deck.track = track;
      media.preload = "auto";
      media.src = new URL(`../assets/music/${encodeURIComponent(tracks[track - 1][0])}`, scriptUrl).href;
    }
    const request = ++deck.request;
    if (isResume) {
      const cue = deck.cue = positionOf(pendingResume);
      try {
        media.currentTime = Number.isFinite(media.duration) && media.duration > 0 ?
          cue % media.duration : cue;
      } catch {
        media.addEventListener("loadedmetadata", () => {
          if (deck.request === request && media.duration > 0) media.currentTime = cue % media.duration;
        }, { once: true });
      }
    } else {
      deck.cue = null;
    }
    applyNativeGain(deck, now());
    deck.starting = true;
    media.play().then(() => {
      if (deck.request !== request) return;
      deck.starting = false;
      if (!soundEnabled || deck.track !== track || pageHidden) {
        pauseDeck(deck);
        return;
      }
      pendingResume = null;
      deck.cue = null;
      crossTo(deck, isResume);
      save();
    }).catch(error => {
      if (deck.request !== request) return;
      pauseDeck(deck);
      if (error.name === "NotAllowedError") allowed = false;
      else if (error.name !== "AbortError") blockedTrack = deck.track;
    });
  }

  function selectTrack() {
    if (!allowed || !soundEnabled || pageHidden || blockedTrack === track) return;
    if (!decks.length) decks.push(createDeck(), createDeck());
    const existing = decks.find(deck => deck.track === track);
    if (existing) {
      for (const deck of decks) {
        if (deck !== existing && deck.starting && valueAt(deck.fader, now()) === 0) pauseDeck(deck);
      }
      if (existing.starting) return;
      if (existing.media.paused) startDeck(existing);
      else crossTo(existing, false);
      return;
    }
    const time = now();
    const idle = decks.find(deck => valueAt(deck.fader, time) === 0) ||
      decks.find(deck => deck.media.paused && !deck.starting);
    if (idle) {
      if (idle.starting) pauseDeck(idle);
      startDeck(idle);
      return;
    }
    if (retiringDeck) return;
    // With both decks audible, release the quieter one before loading another track.
    retiringDeck = valueAt(decks[0].fader, time) <= valueAt(decks[1].fader, time) ? decks[0] : decks[1];
    selectedDeck = null;
    for (const deck of decks) ramp(deck.fader, Number(deck !== retiringDeck), releaseTime);
  }

  function requestLocalLevels() {
    if (!fileMode || levelsRequested || window.CMLocalMusicLevels) return;
    levelsRequested = true;
    const script = document.createElement("script");
    script.src = new URL("local-levels.js", scriptUrl).href;
    document.head.append(script);
  }

  function unlock() {
    allowed = true;
    createGraph();
    if (context && context.state !== "running") context.resume().catch(() => {});
    if (soundEnabled && muteFader.to === 0) ramp(muteFader, 1, muteTime);
    selectTrack();
  }

  function wake(event) {
    if (!event.isTrusted || !soundEnabled) return;
    if (!navigator.userActivation?.isActive) {
      if ((allowed && context?.state === "running") || performance.now() - lastWake < 750) return;
    }
    lastWake = performance.now();
    unlock();
  }

  function setTrack(value) {
    if (!validTrack(value) || value === track) return;
    track = value;
    blockedTrack = undefined;
    publish();
    selectTrack();
  }

  function changeEnabled(value) {
    if (value === soundEnabled) return;
    soundEnabled = value;
    blockedTrack = undefined;
    ramp(muteFader, Number(soundEnabled && allowed), muteTime);
    if (!soundEnabled && context) discardPendingDetents(context.currentTime);
    if (soundEnabled && (allowed || navigator.userActivation?.isActive)) unlock();
  }

  function setEnabled(value) {
    value = Boolean(value);
    if (value && volume === 0) {
      volume = lastVolume;
      ramp(volumeFader, volume, 0.05);
    }
    if (value === soundEnabled) {
      if (value && navigator.userActivation?.isActive) unlock();
      return;
    }
    changeEnabled(value);
    publish();
  }

  function discardPendingDetents(time) {
    let start = time;
    for (const detent of queuedDetents) {
      if (detent.start > time) {
        detent.tone.stop(time);
        queuedDetents.delete(detent);
      } else {
        start = Math.max(start, detent.start + 0.014);
      }
    }
    return start;
  }

  function playDetent(time) {
    const tone = context.createOscillator();
    const gain = context.createGain();
    const detent = { tone, start: time };
    queuedDetents.add(detent);
    tone.frequency.setValueAtTime(1800, time);
    tone.frequency.exponentialRampToValueAtTime(400, time + 0.012);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.017, time + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.012);
    tone.connect(gain).connect(output);
    tone.start(time);
    tone.stop(time + 0.012);
    tone.onended = () => {
      queuedDetents.delete(detent);
      tone.disconnect();
      gain.disconnect();
    };
  }

  function playDetents(count) {
    if (!count || !soundEnabled || !context ||
        (context.state !== "running" && !navigator.userActivation?.isActive)) return;
    // Replace taps that have yet to start when the slider moves again.
    const start = discardPendingDetents(context.currentTime);
    for (let i = 0; i < count; i += 1) playDetent(start + i * 0.014);
  }

  function setVolume(value, {automatic = false} = {}) {
    if (!Number.isFinite(value)) return;
    const previous = volume;
    volume = clamp(value);
    if (previous === volume && (volume === 0 || soundEnabled)) return;
    if (!automatic && volume > 0) lastVolume = volume;
    ramp(volumeFader, volume, 0.05);
    if (volume === 0) changeEnabled(false);
    else changeEnabled(true);
    if (!automatic) playDetents(Math.abs(Math.floor(volume * 50) - Math.floor(previous * 50)));
    publish();
  }

  function getLocalLevels(time, masterLevel) {
    const data = window.CMLocalMusicLevels;
    if (!data) return silentLevels;
    const levels = [0, 0, 0, 0];
    for (const deck of decks) {
      const gain = valueAt(deck.fader, time) * masterLevel;
      if (gain === 0 || deck.media.paused || deck.starting) continue;
      if (!localBands.has(deck.track)) localBands.set(deck.track, atob(data.tracks[deck.track] || ""));
      const samples = localBands.get(deck.track);
      if (!samples.length) continue;
      const position = Math.min(deck.media.currentTime * data.fps, samples.length / 4 - 1);
      const frame = Math.floor(position);
      const offset = frame * 4;
      const next = Math.min(offset + 4, samples.length - 4);
      for (let band = 0; band < levels.length; band += 1) {
        const first = samples.charCodeAt(offset + band);
        const second = samples.charCodeAt(next + band);
        levels[band] = clamp(levels[band] + gain * (first + (second - first) * (position - frame)) / 255);
      }
    }
    return levels;
  }

  function getLevels() {
    if (!soundEnabled || volume === 0) return silentLevels;
    const time = now();
    const masterLevel = valueAt(muteFader, time) * valueAt(volumeFader, time);
    if (fileMode) {
      requestLocalLevels();
      return getLocalLevels(time, masterLevel);
    }
    if (!analyser || context.state !== "running") return silentLevels;
    analyser.getByteFrequencyData(bins);
    const hzPerBin = context.sampleRate / analyser.fftSize;
    return bands.map(([low, high]) => {
      const end = Math.min(bins.length, Math.ceil(high / hzPerBin));
      let peak = 0;
      for (let i = Math.ceil(low / hzPerBin); i < end; i += 1) peak = Math.max(peak, bins[i]);
      return peak / 255 * masterLevel;
    });
  }

  function getAudioGraph() {
    if (navigator.userActivation?.isActive && !allowed) unlock();
    return context ? { context, output } : null;
  }

  window.ChengmingAudioEngine = {
    setTrack, setEnabled, toggle: () => setEnabled(!soundEnabled), setVolume,
    getState, getLevels, getAudioGraph
  };

  for (const event of ["pointerdown", "pointermove", "wheel", "scroll", "keydown", "click", "touchend"]) {
    window.addEventListener(event, wake, { capture: true, passive: true });
  }
  setInterval(() => {
    if (decks.some(deck => !deck.media.paused)) save();
  }, 1000);
  window.addEventListener("beforeunload", save);
  window.addEventListener("pagehide", () => {
    save();
    pageHidden = true;
    allowed = false;
    selectedDeck = null;
    retiringDeck = null;
    ramp(muteFader, 0, 0);
    for (const deck of decks) {
      pauseDeck(deck);
      ramp(deck.fader, 0, 0);
    }
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    pageHidden = false;
    pendingResume = read("sessionStorage");
    if (pendingResume) {
      volume = setting(pendingResume.volume);
      lastVolume = setting(pendingResume.lastVolume, volume) || defaultVolume;
      soundEnabled = pendingResume.soundEnabled === true && volume > 0;
      ramp(volumeFader, volume, 0);
    }
    document.dispatchEvent(new CustomEvent("cm:audiochange", { detail: getState() }));
  });
})();
