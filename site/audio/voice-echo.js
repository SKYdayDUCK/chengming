(() => {
  'use strict';

  const engine = window.ChengmingAudioEngine;
  const identity = window.CMEmployee;
  const receipts = 'dialog.cm-incident-l2[open], dialog.cm-incident-l3[open], #meal-receipt[open], .cm-incident-local';
  const blockedPage = '.receipt-archive, [data-cm-case-frozen], [data-cm-attendance-takeover]';
  const roundWindow = 15000;
  const permissionWindow = 30000;
  const shortestInterval = 120000;
  const longestInterval = 300000;
  const overdueLimit = 30000;
  const roundDelay = () => shortestInterval + Math.random() * (longestInterval - shortestInterval);
  const playbackDelay = () => 20000 + Math.random() * 30000;
  const storageKey = owner => `chengming_voice_echo/${owner}`;
  const deadlinePrefix = 'chengming_voice_echo_deadline/';
  const deadlineKey = owner => deadlinePrefix + owner;
  const owner = () => identity?.owner() || '';

  let away = false;
  let microphoneRequest = false;
  let session;
  let round;
  let published;
  let deadlineOwner;

  function capabilityError() {
    if (!window.isSecureContext) return 'insecure';
    if (!navigator.mediaDevices?.getUserMedia || !engine?.getAudioGraph ||
        !window.CMVoiceCapture?.start || !(window.AudioContext || window.webkitAudioContext)) return 'unsupported';
    return '';
  }

  function pageIsClear() {
    return !away && !document.hidden && !document.body.matches(blockedPage) && !document.querySelector(receipts);
  }

  function read() {
    const currentOwner = owner();
    const eligible = Boolean(currentOwner);
    const current = session?.owner === currentOwner ? session : undefined;
    const phase = current?.phase || (eligible && !away ? 'consent' : 'off');
    const capability = eligible ? capabilityError() : '';
    return {
      eligible, phase, enabled: phase !== 'off', authorized: Boolean(current?.approved),
      available: eligible && !capability && pageIsClear() &&
        (!microphoneRequest || phase === 'requesting' || Boolean(current?.approved)),
      error: current?.error || capability
    };
  }

  function publish() {
    const state = read();
    if (published && Object.keys(state).every(key => state[key] === published[key])) return;
    published = state;
    document.dispatchEvent(new CustomEvent('cm:voicechange', {detail: {...state}}));
  }

  function choice(owner) {
    try { return window.sessionStorage.getItem(storageKey(owner)); } catch { return null; }
  }

  function saveChoice(owner, value) {
    try { window.sessionStorage.setItem(storageKey(owner), value); } catch {}
  }

  function clearDeadline(owner) {
    try { window.sessionStorage.removeItem(deadlineKey(owner)); } catch {}
  }

  function keepDeadlineFor(owner) {
    if (deadlineOwner === owner) return;
    deadlineOwner = owner;
    try {
      const storage = window.sessionStorage;
      for (let index = storage.length - 1; index >= 0; index--) {
        const key = storage.key(index);
        if (key?.startsWith(deadlinePrefix) && (!owner || key !== deadlineKey(owner))) storage.removeItem(key);
      }
    } catch {}
  }

  function planRound(current, delay = roundDelay()) {
    current.nextAt = performance.now() + delay;
    try { window.sessionStorage.setItem(deadlineKey(current.owner), String(Date.now() + delay)); } catch {}
  }

  function rememberedDelay(owner) {
    try {
      const stored = window.sessionStorage.getItem(deadlineKey(owner));
      const delay = Number(stored) - Date.now();
      if (stored && Number.isFinite(delay) && delay >= -overdueLimit && delay <= longestInterval) return delay;
    } catch {}
    return undefined;
  }

  function watchContext(current, context) {
    if (current.context === context) return;
    current.context?.removeEventListener('statechange', refresh);
    current.context = context;
    context?.addEventListener('statechange', refresh);
  }

  function stopTracks(stream) {
    for (const track of stream.getTracks()) track.stop();
  }

  function stopCapture(active) {
    clearTimeout(active.timer);
    active.timer = undefined;
    active.controller.abort();
    active.capture?.stop();
    active.capture = undefined;
    if (active.stream) {
      for (const track of active.stream.getTracks()) track.removeEventListener('ended', active.trackEnded);
      stopTracks(active.stream);
      active.stream = undefined;
      active.session.lastMicrophoneClose = performance.now();
    }
  }

  function discardRound() {
    if (!round) return;
    const active = round;
    round = undefined;
    stopCapture(active);
    if (active.source) {
      active.source.onended = null;
      try { active.source.stop(); } catch {}
      active.source.disconnect();
      active.source.buffer = null;
      active.source = undefined;
    }
    active.gain?.disconnect();
    active.gain = undefined;
    active.buffer?.getChannelData(0).fill(0);
    active.buffer = undefined;
    active.samples?.fill(0);
    active.samples = undefined;
  }

  function replaceSession(owner, phase, error = '') {
    const previous = session;
    session = owner ? {owner, phase, error, approved: false, nextAt: 0} : undefined;
    if (previous) {
      clearTimeout(previous.startTimer);
      clearTimeout(previous.permissionTimer);
      previous.permission?.removeEventListener('change', previous.permissionChanged);
      watchContext(previous);
    }
    discardRound();
    if (owner && (phase === 'off' || phase === 'consent')) clearDeadline(owner);
    return session;
  }

  function deviceError(error) {
    if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') return 'denied';
    if (error?.name === 'NotFoundError' || error?.name === 'OverconstrainedError') return 'no-device';
    return 'unavailable';
  }

  async function openMicrophone() {
    microphoneRequest = true;
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: {echoCancellation: true, noiseSuppression: true}, video: false
      });
    } finally {
      microphoneRequest = false;
    }
  }

  async function microphonePermission() {
    try { return await navigator.permissions?.query({name: 'microphone'}); } catch { return undefined; }
  }

  function watchPermission(current, permission) {
    if (!permission || session !== current) return;
    let previous = permission.state;
    current.permission = permission;
    current.permissionChanged = () => {
      const state = permission.state;
      const microphoneWasClosed = performance.now() - (current.lastMicrophoneClose ?? -Infinity) < 1000;
      // Some browsers report prompt again right after closing a one-time stream.
      const revoked = previous === 'granted' && state === 'prompt' && !microphoneWasClosed && !microphoneRequest;
      previous = state;
      if (session !== current || (state !== 'denied' && !revoked)) return;
      saveChoice(current.owner, 'disabled');
      replaceSession(current.owner, 'consent', state === 'denied' ? 'denied' : '');
      refresh();
    };
    permission.addEventListener('change', current.permissionChanged);
  }

  function approve(current, delay) {
    clearTimeout(current.permissionTimer);
    current.approved = true;
    planRound(current, delay);
    refresh();
  }

  async function restore(current) {
    current.permissionTimer = setTimeout(() => {
      if (session !== current) return;
      approve(current, rememberedDelay(current.owner));
    }, permissionWindow);
    const permission = await microphonePermission();
    if (session !== current || current.phase !== 'restoring') return;
    clearTimeout(current.permissionTimer);
    if (permission?.state !== 'denied') {
      watchPermission(current, permission);
      approve(current, rememberedDelay(current.owner));
      return;
    }
    saveChoice(current.owner, 'disabled');
    replaceSession(current.owner, 'consent', 'denied');
    refresh();
  }

  async function requestPermission(automatic) {
    if (!read().available || !pageIsClear() || microphoneRequest || session?.approved || session?.phase === 'requesting') return;
    const current = replaceSession(owner(), 'requesting');
    current.permissionTimer = setTimeout(() => {
      if (session !== current) return;
      replaceSession(current.owner, 'off', 'timeout');
      publish();
    }, permissionWindow);
    publish();
    if (session !== current) return;

    // A native prompt cannot be cancelled by JavaScript. Mark this automatic attempt before opening it.
    if (automatic) saveChoice(current.owner, 'disabled');
    try {
      const stream = await openMicrophone();
      const hasMicrophone = stream.getAudioTracks().some(track => track.readyState === 'live');
      stopTracks(stream);
      current.lastMicrophoneClose = performance.now();
      if (session !== current || owner() !== current.owner || away) {
        refresh();
        return;
      }
      if (!hasMicrophone) {
        replaceSession(current.owner, 'off', 'no-device');
        refresh();
        return;
      }
      saveChoice(current.owner, 'enabled');
      approve(current);
      watchPermission(current, await microphonePermission());
    } catch (error) {
      if (session === current) {
        const code = deviceError(error);
        const permission = automatic && code === 'denied' ? await microphonePermission() : undefined;
        if (session !== current) { refresh(); return; }
        const needsGesture = automatic && ((code === 'denied' && permission?.state !== 'denied') || error?.name === 'InvalidStateError');
        if (code === 'denied') saveChoice(current.owner, 'disabled');
        replaceSession(current.owner, needsGesture ? 'consent' : 'off', needsGesture ? '' : code);
      }
    }
    refresh();
  }

  function disable() {
    const currentOwner = owner();
    if (currentOwner) saveChoice(currentOwner, 'disabled');
    replaceSession(currentOwner, 'off');
    publish();
  }

  function readyGraph(current) {
    if (session !== current || !current?.approved || current.owner !== owner() || !pageIsClear()) return null;
    const state = engine.getState();
    if (!state.playing || !state.soundEnabled || state.muted || !(state.volume > 0)) return null;
    const graph = engine.getAudioGraph();
    watchContext(current, graph?.context);
    return graph?.output && graph.context.state === 'running' ? graph : null;
  }

  function canContinue(active, graph) {
    if (round !== active) return false;
    if (graph === undefined) graph = readyGraph(session);
    return graph?.context === active.context && graph.output === active.output;
  }

  function finishRound(active) {
    if (round !== active) return;
    discardRound();
    refresh();
  }

  function receiveClip(active, samples, sampleRate) {
    if (active.controller.signal.aborted) { samples.fill(0); return; }
    if (!canContinue(active) || !samples.length || !Number.isFinite(sampleRate) || sampleRate <= 0 ||
        samples.length > sampleRate * 4) {
      samples.fill(0);
      finishRound(active);
      return;
    }
    stopCapture(active);
    active.samples = samples;
    active.sampleRate = sampleRate;
    active.timer = setTimeout(() => playClip(active), playbackDelay());
    session.phase = 'pending';
    publish();
  }

  function playbackLevel(samples) {
    let peak = 0;
    let power = 0;
    for (const sample of samples) {
      peak = Math.max(peak, Math.abs(sample));
      power += sample * sample;
    }
    const rms = Math.sqrt(power / samples.length);
    return peak > 0 ? Math.min(8, 0.28 / peak, 0.075 / rms) : 0;
  }

  function playClip(active) {
    if (!canContinue(active)) { finishRound(active); return; }
    const {context, output, samples, sampleRate} = active;
    try {
      const level = playbackLevel(samples);
      const duration = samples.length / sampleRate;
      const edge = Math.min(0.015, duration / 4);
      const start = context.currentTime;
      const buffer = active.buffer = context.createBuffer(1, samples.length, sampleRate);
      buffer.copyToChannel(samples, 0);
      samples.fill(0);
      active.samples = undefined;
      const source = active.source = context.createBufferSource();
      const gain = active.gain = context.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + edge);
      gain.gain.setValueAtTime(level, start + duration - edge);
      gain.gain.linearRampToValueAtTime(0, start + duration);
      source.buffer = buffer;
      source.connect(gain).connect(output);
      source.onended = () => finishRound(active);
      source.start(start);
      active.timer = setTimeout(() => finishRound(active), duration * 1000 + 500);
    } catch {
      finishRound(active);
      return;
    }
    session.phase = 'playing';
    publish();
  }

  async function beginRound(current) {
    current.startTimer = undefined;
    const graph = readyGraph(current);
    if (session !== current || !graph || microphoneRequest) { refresh(); return; }
    if (current.nextAt < performance.now() - overdueLimit) { refresh(); return; }
    planRound(current);
    const active = round = {session: current, context: graph.context, output: graph.output, controller: new AbortController()};
    active.timer = setTimeout(() => {
      if (round !== active) return;
      if (current.phase === 'opening') {
        saveChoice(current.owner, 'disabled');
        replaceSession(current.owner, 'off', 'timeout');
        refresh();
      } else finishRound(active);
    }, roundWindow);
    current.phase = 'opening';
    publish();
    if (round !== active) return;

    try {
      const stream = await openMicrophone();
      if (!canContinue(active)) {
        stopTracks(stream);
        if (round === active) discardRound();
        refresh();
        return;
      }
      active.stream = stream;
      const tracks = stream.getAudioTracks();
      if (!tracks.length || tracks.some(track => track.readyState !== 'live')) {
        saveChoice(current.owner, 'disabled');
        replaceSession(current.owner, 'off', 'no-device');
        refresh();
        return;
      }
      active.trackEnded = () => finishRound(active);
      for (const track of tracks) track.addEventListener('ended', active.trackEnded);
      current.phase = 'listening';
      publish();
      if (!canContinue(active)) { finishRound(active); return; }

      const {signal} = active.controller;
      const capture = await window.CMVoiceCapture.start(active.context, stream, {
        signal,
        onSpeech() {
          if (signal.aborted) return;
          if (!canContinue(active)) { finishRound(active); return; }
          current.phase = 'recording';
          publish();
        },
        onClip: (samples, sampleRate) => receiveClip(active, samples, sampleRate),
        onEmpty: () => finishRound(active)
      });
      if (signal.aborted) capture.stop();
      else active.capture = capture;
    } catch (error) {
      if (round === active && !active.controller.signal.aborted) {
        const code = deviceError(error);
        if (current.phase === 'opening') saveChoice(current.owner, 'disabled');
        replaceSession(current.owner, code === 'denied' ? 'consent' : 'off', code);
      }
      refresh();
    }
  }

  function refresh() {
    const actualOwner = owner();
    keepDeadlineFor(actualOwner);
    const currentOwner = away ? '' : actualOwner;
    if ((session?.owner || '') !== currentOwner) {
      const preference = currentOwner && choice(currentOwner);
      const initial = preference === 'disabled' ? 'off' :
        preference === 'enabled' && !capabilityError() ? 'restoring' : 'consent';
      const current = replaceSession(currentOwner, initial);
      if (current?.phase === 'restoring') void restore(current);
      if (current && !preference) current.autoRequest = true;
    }

    const current = session;
    if (!current?.approved) {
      if (current?.autoRequest && read().available) {
        current.autoRequest = false;
        void requestPermission(true);
        return;
      }
      publish();
      return;
    }
    const graph = readyGraph(current);
    if (round && !canContinue(round, graph)) discardRound();
    if (!graph || (microphoneRequest && !round)) {
      clearTimeout(current.startTimer);
      current.startTimer = undefined;
      current.phase = 'standby';
    } else if (!round) {
      if (current.startTimer === undefined) {
        const now = performance.now();
        if (current.nextAt < now - overdueLimit) planRound(current);
        current.startTimer = setTimeout(() => beginRound(current), Math.max(0, current.nextAt - now));
      }
      current.phase = 'waiting';
    }
    publish();
  }

  window.CMVoiceEcho = {read, enable: () => requestPermission(false), disable};
  for (const type of ['cm:audiochange', 'cmidentitychange', 'cm:localreceipt', 'cm:mealreceipt', 'cmcasefreeze', 'visibilitychange']) {
    document.addEventListener(type, refresh);
  }
  new MutationObserver(records => {
    if (session && records.some(({target}) => target === document.body || target.matches('dialog'))) refresh();
  }).observe(document.body, {
    subtree: true, attributes: true, attributeFilter: ['open', 'class', 'data-cm-case-frozen', 'data-cm-attendance-takeover']
  });
  window.addEventListener('storage', event => { if (event.key === null || event.key === identity?.key) refresh(); });
  window.addEventListener('pagehide', () => { away = true; refresh(); });
  window.addEventListener('pageshow', () => { away = false; refresh(); });
  refresh();
})();
