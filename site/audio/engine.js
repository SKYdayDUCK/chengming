(() => {
  "use strict";

  const scriptUrl = document.currentScript.src;
  const fileMode = location.protocol === "file:";
  // Track numbers also index the measured spectrum used for direct-file playback.
  const tracks = [null,
    "5200K 黄金办公区.mp3", "晴空样板.mp3", "连廊午后.mp3", "在册零件.mp3",
    "空床与旧走廊.mp3", "二十层静区.mp3", "二十一层静区.mp3", "二十二层死寂.mp3",
    "晚班时间 23_47.mp3", "玻璃真空.mp3", "悬停水柱.mp3", "下午三点的茶位.mp3",
    "冷通道.mp3", "神秘方向.mp3", "第六隔间.mp3", "门缝下.mp3", "离职手续.mp3"
  ];
  const pools = {
    PUBLIC_HOME:     { playlist: [1, 2, 3],         channel: "CH-01 // 5200K PUBLIC" },
    PUBLIC_SHOWROOM: { playlist: [2, 3, 1],         channel: "CH-01 // 5200K PUBLIC" },
    PUBLIC_CAMPUS:   { playlist: [3, 1, 2],         channel: "CH-01 // 5200K PUBLIC" },
    DAY_OFFICE:      { playlist: [4, 6, 5, 7, 14],   channel: "CH-02 // DAY OFFICE" },
    DAY_QUIET:       { playlist: [6, 7, 8, 14, 10],  channel: "CH-02 // DAY QUIET" },
    DAY_LIFE:        { playlist: [5, 4, 6, 7, 12],   channel: "CH-02 // CAMPUS LIFE" },
    NIGHT_GENERAL:   { playlist: [9, 10, 8, 13, 7],  channel: "CH-03 // NIGHT 23:47" },
    NIGHT_QUIET:     { playlist: [10, 9, 8, 13, 7],  channel: "CH-03 // NIGHT 23:47" },
    W17:             { playlist: [11, 10, 6],       channel: "CH-05 // W-17 STILL" },
    R03:             { playlist: [12, 3, 5, 7],     channel: "CH-04 // R-03 15:00" },
    B07:             { playlist: [13, 16, 8, 15],    channel: "CH-06 // B2 COLD AISLE" },
    A04:             { playlist: [14, 7, 8, 4],      channel: "CH-07 // A-04 ARCHIVE" },
    HORROR_BREACH:   { playlist: [15, 16, 8, 13],    channel: "CH-08 // ANOMALY BREACH" },
    CRISIS_TERMINATION: { playlist: [17, 16, 15],    channel: "CH-09 // TERMINATION" }
  };
  const quietChannels = {
    6: "CH-02 // 20F QUIET", 7: "CH-02 // 21F QUIET", 8: "CH-02 // 22F SILENCE"
  };
  const legacyPools = [null, "PUBLIC_HOME", "DAY_OFFICE", "NIGHT_GENERAL", "R03", "W17",
    "B07", "A04", "HORROR_BREACH", "CRISIS_TERMINATION"];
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
  const read = name => {
    try { return JSON.parse(window[name].getItem(storageKey)); } catch { return null; }
  };
  const write = (name, value) => {
    try { window[name].setItem(storageKey, value); } catch {}
  };
  const setting = (value, fallback = defaultVolume) =>
    Number.isFinite(value) ? clamp(value) : fallback;
  const positionOf = value => Number.isFinite(value) ? Math.max(0, value) : 0;
  const enabledIn = snapshot => typeof snapshot?.muted === "boolean" ?
    !snapshot.muted : snapshot?.soundEnabled === true;

  function readSession() {
    const saved = read("sessionStorage");
    if (!saved) return null;
    const legacyPool = Number.isInteger(saved.currentTrack) && legacyPools[saved.currentTrack];
    const id = legacyPool ? pools[legacyPool].playlist[0] : tracks.indexOf(saved.currentTrack);
    const currentTime = positionOf(saved.currentTime);
    return { ...saved, track: id > 0 && (currentTime > 0 || saved.queued === true) ? id : null, currentTime };
  }

  const previousPage = readSession();
  // Use the local settings in a new tab, but only seek using this tab's session.
  const savedSettings = previousPage || read("localStorage");
  let volume = setting(savedSettings?.volume);
  let lastVolume = setting(savedSettings?.lastVolume, volume) || defaultVolume;
  let soundEnabled = enabledIn(savedSettings) && volume > 0;
  let currentPoolId = "PUBLIC_HOME";
  let currentIndex = Math.max(0, pools.PUBLIC_HOME.playlist.indexOf(previousPage?.track));
  let track = pools.PUBLIC_HOME.playlist[currentIndex];
  let poolApplied = false;
  let preferredPoolId;
  let selectionFade = 0;
  let pendingResume = previousPage?.queued === true ? null : previousPage;
  // An explicit skip stays selected at zero until its deck starts, including across pages.
  let queuedTrack = previousPage?.queued === true ? previousPage.track : null;
  let pendingTail;
  let context, output, analyser, bins;
  let levelsRequested = false;
  let selectedDeck, retiringDeck, timer;
  let blockedTrack;
  let allowed = false;
  let pageHidden = false;
  let reportedPlaying = false;
  let lastWake = -Infinity;
  const decks = [];
  const makeFader = value => ({ from: value, to: value, start: 0, end: 0, param: null });
  const muteFader = makeFader(0);
  const volumeFader = makeFader(volume);
  const now = () => performance.now() / 1000;

  function playbackPosition() {
    if (queuedTrack === track) return 0;
    if (selectedDeck?.track === track) return positionOf(selectedDeck.media.currentTime);
    if (pendingResume?.track === track) return pendingResume.currentTime;
    return 0;
  }

  function canHear(deck) {
    return !deck.media.paused && !deck.media.ended &&
      (!deck.fader.param || context.state === "running");
  }

  function getState() {
    const pool = pools[currentPoolId];
    const channel = (currentPoolId === "DAY_QUIET" && quietChannels[track]) || pool.channel;
    const currentTrack = tracks[track];
    return {
      track: Number(channel.slice(3, 5)),
      currentPoolId, currentTrack, currentIndex, currentTime: playbackPosition(),
      channel, title: currentTrack.slice(0, -4),
      canSkip: pool.playlist.length > 1,
      playing: soundEnabled && decks.some(deck => !deck.starting && deck.playing && canHear(deck)),
      soundEnabled, volume, muted: !soundEnabled
    };
  }

  function publish() {
    const state = getState();
    reportedPlaying = state.playing;
    save(state);
    document.dispatchEvent(new CustomEvent("cm:audiochange", { detail: state }));
  }

  function save({ currentPoolId, currentTrack, currentIndex, currentTime, muted } = getState()) {
    if (pageHidden) return;
    const data = JSON.stringify({ currentPoolId, currentTrack, currentIndex, currentTime, queued: queuedTrack === track,
      volume, muted, soundEnabled, lastVolume, timestamp: Date.now() });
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
      for (const fader of [volumeFader, muteFader, ...decks.flatMap(deck => [deck.fader, deck.acousticFader])]) {
        syncParam(fader, time);
      }
    };
    syncGraph();
    context.addEventListener("statechange", () => {
      if (context.state === "running") syncGraph();
      notifyPlayback();
    });
  }

  function createDeck() {
    const media = new Audio();
    media.preload = "none";
    const fader = makeFader(0);
    const acousticFader = makeFader(1);
    // A file: media source can play natively even when the browser denies Web Audio access to its samples.
    if (context && !fileMode) {
      const gain = context.createGain();
      gain.gain.value = 0;
      const acousticGain = context.createGain();
      gain.connect(analyser);
      context.createMediaElementSource(media).connect(acousticGain).connect(gain);
      fader.param = gain.gain;
      acousticFader.param = acousticGain.gain;
    }
    const deck = { media, fader, acousticFader, acousticOwner: null, acousticEpoch: 0, track: 0, request: 0,
      starting: false, playing: false, cue: null,
      objectUrl: null, transfer: null };
    media.addEventListener("loadedmetadata", () => seekCue(deck));
    media.addEventListener("playing", () => {
      deck.playing = !media.paused;
      notifyPlayback();
      rotateAtEnd(deck);
    });
    for (const event of ["waiting", "pause", "ended"]) {
      media.addEventListener(event, () => {
        if (event === "ended" && !media.ended) return;
        deck.playing = false;
        if (event === "ended") rotateAtEnd(deck);
        notifyPlayback();
      });
    }
    for (const event of ["timeupdate", "seeked"]) {
      media.addEventListener(event, () => rotateAtEnd(deck));
    }
    return deck;
  }

  function notifyPlayback() {
    if (!pageHidden && getState().playing !== reportedPlaying) publish();
  }

  function rotateAtEnd(deck) {
    const {media} = deck;
    if (!soundEnabled || pageHidden || deck !== selectedDeck || deck.track !== track || deck.starting || queuedTrack === track) return;
    const remaining = (media.duration - media.currentTime) / media.playbackRate;
    if (!media.ended && (!deck.playing || deck.acousticOwner || media.paused || media.seeking ||
        media.duration <= 0 || !Number.isFinite(remaining) || remaining > crossfadeTime)) return;
    advancePlaylist();
  }

  function advancePlaylist(manual = false) {
    const poolId = preferredPoolId || currentPoolId;
    const playlist = pools[poolId].playlist;
    const index = poolId === currentPoolId ? currentIndex : playlist.indexOf(track);
    if (pageHidden || !playlist.length || (playlist.length === 1 && index >= 0)) return false;
    clearAcoustics();
    currentPoolId = poolId;
    preferredPoolId = undefined;
    currentIndex = (index + 1) % playlist.length;
    track = playlist[currentIndex];
    selectionFade = crossfadeTime;
    pendingResume = null;
    if (manual) {
      queuedTrack = track;
      blockedTrack = undefined;
      for (const deck of decks) {
        if (deck.starting) pauseDeck(deck);
      }
    }
    publish();
    if (manual && soundEnabled && (!navigator.userActivation || navigator.userActivation.isActive)) unlock();
    else selectTrack();
    return true;
  }

  function nextTrack() {
    return advancePlaylist(true);
  }

  function cuePosition({media, cue}) {
    const maxPosition = Math.max(0, media.duration - 0.05);
    return Number.isFinite(maxPosition) ? Math.min(cue, maxPosition) : cue;
  }

  function seekCue(deck) {
    if (deck.cue === null) return;
    const {media} = deck;
    const position = cuePosition(deck);
    if (media.currentTime !== position) {
      try { media.currentTime = position; } catch {}
    }
  }

  function applyNativeGain(deck, time) {
    if (deck.fader.param) return;
    const gain = valueAt(deck.fader, time) * valueAt(deck.acousticFader, time) *
      valueAt(muteFader, time) * valueAt(volumeFader, time);
    deck.media.muted = gain === 0;
    deck.media.volume = gain;
  }

  function pauseDeck(deck) {
    clearAcousticEffect(deck);
    deck.request += 1;
    deck.starting = false;
    deck.playing = false;
    deck.cue = null;
    deck.transfer?.abort();
    deck.transfer = null;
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
    notifyPlayback();
    if (muteFader.end > time || volumeFader.end > time ||
        decks.some(deck => deck.fader.end > time || deck.acousticFader.end > time)) {
      timer ||= setTimeout(updateMix, 16);
    }
  }

  function crossTo(deck, duration) {
    selectedDeck = deck;
    retiringDeck = null;
    for (const other of decks) ramp(other.fader, Number(other === deck), duration);
  }

  function prepareDeck(deck, number, cue) {
    const { media } = deck;
    if (deck.track !== number) {
      pauseDeck(deck);
      if (selectedDeck === deck) selectedDeck = null;
      if (deck.objectUrl) URL.revokeObjectURL(deck.objectUrl);
      deck.objectUrl = null;
      deck.track = number;
      media.preload = "auto";
      media.src = new URL(`../assets/music/${encodeURIComponent(tracks[number])}`, scriptUrl).href;
    }
    deck.cue = cue;
    if (cue !== null) {
      ramp(deck.fader, 0, 0);
      seekCue(deck);
    }
    applyNativeGain(deck, now());
    deck.playing = false;
    deck.starting = true;
    return ++deck.request;
  }

  async function playPrepared(deck, request) {
    const {media} = deck;
    await media.play();
    if (deck.request !== request || fileMode || deck.objectUrl || !deck.cue) return;
    const position = cuePosition(deck);
    for (let i = 0; i < media.seekable.length; i += 1) {
      if (position >= media.seekable.start(i) && position <= media.seekable.end(i)) return;
    }

    // A server that ignores Range can leave the stream unseekable until it is downloaded.
    const transfer = new AbortController();
    deck.transfer = transfer;
    let blob;
    try {
      const response = await fetch(media.src, {signal: transfer.signal});
      if (response.ok) blob = await response.blob();
    } catch {} finally {
      if (deck.transfer === transfer) deck.transfer = null;
    }
    if (deck.request !== request || !blob?.size) return;
    deck.objectUrl = URL.createObjectURL(blob);
    media.src = deck.objectUrl;
    seekCue(deck);
    await media.play();
  }

  function startTail(deck, snapshot) {
    const target = track;
    const {media} = deck;
    const request = prepareDeck(deck, snapshot.track, snapshot.currentTime);
    return playPrepared(deck, request).then(() => {
      if (deck.request !== request) return;
      deck.starting = false;
      deck.cue = null;
      const remaining = selectedDeck ? selectedDeck.fader.end - now() : crossfadeTime;
      if (!soundEnabled || pageHidden || target !== track || remaining < crossfadeTime - 0.25) {
        pauseDeck(deck);
        return;
      }
      deck.playing = !media.paused && !media.ended;
      ramp(deck.fader, clamp(remaining / crossfadeTime), 0);
      if (selectedDeck) ramp(deck.fader, 0, remaining);
      notifyPlayback();
    }).catch(() => {
      if (deck.request === request) pauseDeck(deck);
    });
  }

  async function waitForTail(tail) {
    let timeout;
    const deadline = new Promise(resolve => { timeout = setTimeout(resolve, crossfadeTime * 1000); });
    try { await Promise.race([tail, deadline]); } finally { clearTimeout(timeout); }
  }

  function startDeck(deck, tail) {
    if (deck.starting) return;
    const isResume = pendingResume?.track === track;
    const wasSelected = deck === selectedDeck && deck.track === track;
    const restarting = queuedTrack === track;
    const { media } = deck;
    const request = prepareDeck(deck, track, isResume ? pendingResume.currentTime : wasSelected && !restarting ? null : 0);
    playPrepared(deck, request).then(async () => {
      if (tail) await waitForTail(tail);
      if (deck.request !== request) return;
      deck.starting = false;
      if (!soundEnabled || deck.track !== track || pageHidden) {
        pauseDeck(deck);
        return;
      }
      // Both play requests start in the gesture. Rewind the silent deck after waiting for the old cue.
      if (tail && media.currentTime > 0) media.currentTime = 0;
      pendingResume = null;
      pendingTail = null;
      queuedTrack = null;
      deck.cue = null;
      deck.playing = !media.paused && !media.ended;
      if (!wasSelected || isResume || restarting) crossTo(deck, isResume ? resumeTime : selectionFade);
      publish();
      rotateAtEnd(deck);
    }).catch(error => {
      if (deck.request !== request) return;
      pauseDeck(deck);
      if (pendingTail) pauseDeck(decks[0]);
      if (error.name === "NotAllowedError") allowed = false;
      else if (error.name !== "AbortError") blockedTrack = deck.track;
      notifyPlayback();
    });
  }

  function selectTrack() {
    if (!allowed || !soundEnabled || pageHidden || blockedTrack === track) return;
    if (!fileMode && context?.state === "suspended" && navigator.userActivation && !navigator.userActivation.isActive) return;
    if (!decks.length) decks.push(createDeck(), createDeck());
    if (pendingTail && !selectedDeck) {
      if (!decks.some(deck => deck.starting)) {
        const tail = decks[0].playing ? null : startTail(decks[0], pendingTail);
        startDeck(decks[1], tail);
      }
      return;
    }
    if (selectedDeck?.track === track && selectedDeck.media.ended && queuedTrack !== track) {
      rotateAtEnd(selectedDeck);
      return;
    }
    const existing = decks.find(deck => deck.track === track && deck.starting) ||
      (selectedDeck?.track === track ? selectedDeck : decks.find(deck => deck.track === track));
    const time = now();
    // A rapid wrap can return to a song that is still audible. Cue it on the other deck.
    const replayingAudible = queuedTrack === track && existing && !existing.starting &&
      canHear(existing) && valueAt(existing.fader, time) > 0;
    if (existing && !replayingAudible) {
      for (const deck of decks) {
        if (deck !== existing && deck.starting && valueAt(deck.fader, time) === 0) pauseDeck(deck);
      }
      if (existing.starting) return;
      if (existing.media.paused || existing.media.ended) startDeck(existing);
      else if (existing !== selectedDeck || retiringDeck || queuedTrack === track) {
        if (queuedTrack === track) {
          existing.media.currentTime = 0;
          queuedTrack = null;
        }
        crossTo(existing, selectionFade);
        publish();
      }
      return;
    }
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
    selectedDeck = decks.find(deck => deck !== retiringDeck);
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
    if (context && context.state !== "running") context.resume().then(selectTrack, () => {});
    if (soundEnabled && muteFader.to === 0) ramp(muteFader, 1, muteTime);
    selectTrack();
  }

  function wake(event) {
    if (!event.isTrusted || !soundEnabled ||
        event.target?.closest?.("[data-cm-audio-toggle], [data-cm-audio-next]")) return;
    if (!navigator.userActivation?.isActive) {
      if ((allowed && context?.state === "running") || performance.now() - lastWake < 750) return;
    }
    lastWake = performance.now();
    unlock();
  }

  function setPool(id, {defer = false, fromStart = false} = {}) {
    if (typeof id !== "string" || !Object.hasOwn(pools, id)) return;
    const playlist = pools[id].playlist;
    if (poolApplied) {
      if (id === currentPoolId && (!fromStart || track === playlist[0])) {
        preferredPoolId = undefined;
        return;
      }
      if (defer && !fromStart && (soundEnabled || playbackPosition() > 0 || queuedTrack === track)) {
        preferredPoolId = id;
        return;
      }
    }
    preferredPoolId = undefined;
    clearAcoustics();
    // An unopened, muted page has no playback position to carry into another pool.
    const initial = !poolApplied;
    const activeDeck = selectedDeck || decks.find(deck => deck.playing && !deck.media.paused);
    const active = activeDeck?.media;
    const hasPosition = active && !active.ended &&
      (!active.paused || (activeDeck.track === track && active.currentTime > 0));
    const previousPositionTrack = hasPosition ? activeDeck.track : pendingResume?.track || pendingTail?.track;
    const previousTrack = playlist.includes(queuedTrack) ? queuedTrack : previousPositionTrack;
    const index = fromStart && previousTrack !== playlist[0] ? -1 : playlist.indexOf(previousTrack);
    const nextTrack = playlist[Math.max(0, index)];
    if (previousTrack && (index < 0 || nextTrack !== track)) selectionFade = crossfadeTime;
    if (nextTrack !== track && pendingTail) {
      for (const deck of decks) {
        if (deck.starting) pauseDeck(deck);
      }
    }
    if (initial && soundEnabled && pendingResume?.track && index < 0) pendingTail = pendingResume;
    else if (pendingTail?.track === nextTrack) {
      if (!hasPosition) pendingResume = pendingTail;
      pendingTail = null;
    }
    currentPoolId = id;
    currentIndex = Math.max(0, index);
    track = nextTrack;
    poolApplied = true;
    if (queuedTrack !== track) queuedTrack = null;
    if (pendingResume?.track !== track) pendingResume = null;
    blockedTrack = undefined;
    publish();
    if (initial && soundEnabled) unlock();
    else selectTrack();
  }

  function setTrack(value) {
    if (Number.isInteger(value)) setPool(legacyPools[value]);
  }

  function changeEnabled(value) {
    if (value === soundEnabled) return;
    soundEnabled = value;
    blockedTrack = undefined;
    ramp(muteFader, Number(soundEnabled && allowed), muteTime);
    if (!soundEnabled) {
      clearAcoustics();
      if (context) discardPendingDetents(context.currentTime);
    }
    if (soundEnabled) unlock();
  }

  function setEnabled(value) {
    value = Boolean(value);
    if (value && volume === 0) {
      volume = lastVolume;
      ramp(volumeFader, volume, 0.05);
    }
    if (value === soundEnabled) {
      if (value) {
        blockedTrack = undefined;
        unlock();
      }
      return;
    }
    changeEnabled(value);
    publish();
  }

  function toggle() {
    // A saved preference can be enabled while the browser is still waiting for a gesture.
    const active = decks.some(deck => !deck.starting && canHear(deck));
    setEnabled(!soundEnabled || !active);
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

  function setVolume(value, {automatic = false, detents} = {}) {
    if (!Number.isFinite(value)) return;
    const previous = volume;
    volume = clamp(value);
    if (previous === volume && (volume === 0 || soundEnabled)) return;
    if (!automatic && volume > 0) lastVolume = volume;
    ramp(volumeFader, volume, 0.05);
    if (volume === 0) changeEnabled(false);
    else changeEnabled(true);
    if (!automatic) {
      const steps = Number.isFinite(detents) ? Math.floor(Math.max(0, Math.min(50, detents))) :
        Math.abs(Math.floor(volume * 50) - Math.floor(previous * 50));
      playDetents(steps);
    }
    publish();
  }

  function getLocalLevels(time, masterLevel) {
    const data = window.CMLocalMusicLevels;
    if (!data) return silentLevels;
    const levels = [0, 0, 0, 0];
    for (const deck of decks) {
      const gain = valueAt(deck.fader, time) * valueAt(deck.acousticFader, time) * masterLevel;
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

  function clearAcousticEffect(deck) {
    deck.acousticEpoch += 1;
    if (!deck.acousticOwner) return;
    deck.acousticOwner = null;
    deck.media.playbackRate = 1;
    deck.media.preservesPitch = true;
    ramp(deck.acousticFader, 1, 0);
    applyNativeGain(deck, now());
  }

  function clearAcoustics() {
    for (const deck of decks) clearAcousticEffect(deck);
  }

  function getAcousticTarget() {
    const deck = selectedDeck;
    if (!soundEnabled || pageHidden || document.hidden || !deck || deck.track !== track ||
        !deck.playing || !canHear(deck)) return null;
    const {media, request, acousticEpoch} = deck;
    const remaining = media.duration - media.currentTime;
    if (!Number.isFinite(remaining) || remaining <= 0) return null;
    const owner = {};
    return {
      trackKey: `${currentPoolId}/${track}/${decks.indexOf(deck)}/${request}`,
      remaining,
      apply({gain = 1, rate = 1, preservePitch = true} = {}, rampSeconds = 0) {
        if (deck.acousticEpoch !== acousticEpoch || selectedDeck !== deck || deck.track !== track ||
            !soundEnabled || pageHidden || document.hidden || !canHear(deck) ||
            (deck.acousticOwner && deck.acousticOwner !== owner)) return false;
        deck.acousticOwner = owner;
        const nextRate = Number.isFinite(rate) ? Math.max(0.5, Math.min(2, rate)) : 1;
        if (media.playbackRate !== nextRate) media.playbackRate = nextRate;
        if (media.preservesPitch !== preservePitch) media.preservesPitch = preservePitch;
        const duration = Number.isFinite(rampSeconds) ? Math.max(0, rampSeconds) : 0;
        ramp(deck.acousticFader, setting(gain, 1), duration);
        return true;
      },
      release() {
        if (deck.acousticOwner === owner) clearAcousticEffect(deck);
      }
    };
  }

  window.ChengmingAudioEngine = {
    setPool, setTrack, setEnabled, toggle, setVolume, nextTrack,
    getState, getLevels, getAudioGraph, getAcousticTarget
  };

  for (const event of ["pointerdown", "pointermove", "wheel", "scroll", "keydown", "click", "touchend"]) {
    window.addEventListener(event, wake, { capture: true, passive: true });
  }
  setInterval(() => {
    if (decks.some(deck => !deck.media.paused)) save();
  }, 1000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearAcoustics();
  });
  window.addEventListener("beforeunload", () => save());
  window.addEventListener("pagehide", () => {
    save();
    pageHidden = true;
    allowed = false;
    selectedDeck = null;
    retiringDeck = null;
    pendingTail = null;
    preferredPoolId = undefined;
    ramp(muteFader, 0, 0);
    for (const deck of decks) {
      pauseDeck(deck);
      ramp(deck.fader, 0, 0);
    }
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    pageHidden = false;
    const resume = readSession();
    pendingResume = resume?.queued === true ? null : resume;
    queuedTrack = resume?.queued === true ? resume.track : null;
    if (resume) {
      volume = setting(resume.volume);
      lastVolume = setting(resume.lastVolume, volume) || defaultVolume;
      soundEnabled = enabledIn(resume) && volume > 0;
      ramp(volumeFader, volume, 0);
    }
    poolApplied = false;
    selectionFade = 0;
    setTimeout(() => {
      if (!pageHidden && !poolApplied) setPool(currentPoolId);
    }, 0);
  });
})();
