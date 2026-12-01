(() => {
  'use strict';

  const identity = window.CMEmployee;
  const clock = window.CMClock;
  if (!identity || !clock) return;

  const body = document.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse), (max-width: 600px)');
  const shutterFrame = new URL('assets/incident-shutter.webp', document.currentScript.src).href;
  const home = document.getElementById('corridor');
  const homeZones = home && [...document.querySelectorAll('.shift-slip, #night, #corridor, .door-sequence, #end')];
  const showroomShift = body.classList.contains('showroom') && document.getElementById('shift');
  const showroomEnd = showroomShift && document.querySelector('.closing');
  const roomPhoto = document.getElementById('roomPhoto');
  const editor = 'input:not([type="hidden"]), textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="slider"]';
  const controls = `${editor}, button, a[href], summary, [role="button"], [tabindex="0"]`;
  const protectedScene = 'dialog[open], .cm-incident-local, [data-ambient-pause]:not([hidden])';
  const stationTimers = '.wash-unit[data-wash-engaged], .au-press[aria-pressed="true"], .bt-station[data-bt-engaged], .dining-seating:not([hidden]), .dispatch-keys [data-lift="turn"], [data-cm-case-focus="LG-01-open"]';
  const copyEffects = new Set(['afterimage', 'ink', 'reflection', 'crease']);
  const glyphEffects = new Set(['garble', 'ink-eye']);
  const photoEffects = new Set(['reflection', 'crease', 'scan', 'lines']);
  const historyKey = 'chengming_ambient_order_v1';

  const effects = {
    melt: 5600, glass: 5200, afterimage: 4200, lines: 4600, crease: 4900,
    ink: 6100, reflection: 5700, shadow: 6100, door: 6500, footsteps: 5200,
    hand: 5900, fog: 6500, breath: 5900, shutter: 5400, scan: 4700, eye: 8400,
    garble: 5200, 'ink-eye': 6400
  };
  const dayEffects = ['melt', 'glass', 'afterimage', 'lines', 'crease', 'ink', 'reflection', 'fog', 'breath', 'scan', 'garble'];
  const lateEffects = Object.keys(effects);
  const strongEffects = new Set(['eye', 'ink-eye', 'shadow', 'door', 'hand', 'shutter']);
  const fade = 420;
  const randomBetween = (from, to) => from + Math.random() * (to - from);
  const clamp = (value, lower, upper) => Math.max(lower, Math.min(upper, value));
  const percent = (value, size) => `${clamp(value / Math.max(size, 1) * 100, 0, 100).toFixed(2)}%`;
  const formatURL = url => `url("${url.replace(/["\\\n\r]/g, char => `\\${char.codePointAt(0).toString(16)} `)}")`;

  let owner = '';
  let pageAway = false;
  let headlineZone;
  let zoneDirty = true;
  let zoneScroll;
  let lastInput = performance.now();
  let idleGap = 0;
  let cooldown = 0;
  let holdUntil = 0;
  let wakeTimer;
  let wakeAt = Infinity;
  let latest;
  let active;
  let history = [];
  let pointer;
  const heldPointers = new Set();

  function patrolZone() {
    if (!zoneDirty && zoneScroll === scrollY) return headlineZone;
    zoneDirty = false;
    zoneScroll = scrollY;
    const middle = innerHeight * .5;
    headlineZone = Boolean(homeZones?.some(section => {
      const box = section.getBoundingClientRect();
      return box.top <= middle && box.bottom > middle;
    }) || (showroomShift && showroomEnd && showroomShift.getBoundingClientRect().top <= middle && showroomEnd.getBoundingClientRect().bottom > middle) ||
      (roomPhoto && /(?:-after|dorm-night)\.webp$/.test(roomPhoto.getAttribute('src') ?? '') && presentBox(roomPhoto, 95, 72)));
    return headlineZone;
  }

  function gamesInProgress() {
    const exercise = body.dataset.room === 'gym' && document.querySelector('[data-phase="exercise"]');
    return Boolean(document.querySelector(stationTimers) ||
      document.querySelector('[data-phase="interrupt"]:not([hidden])') || exercise?.textContent === '暂停锻炼' ||
      document.querySelector('[data-demo-track]:not([hidden]) progress[value]:not([value="900"])') ||
      document.querySelector('[data-unlock]')?.textContent.startsWith('锁扣延时'));
  }

  function protectedNow() {
    return body.classList.contains('locked') || body.matches('.receipt-archive[data-disposition]') ||
      body.hasAttribute('data-cm-attendance-takeover') || body.hasAttribute('data-cm-case-frozen') ||
      heldPointers.size > 0 || Boolean(document.activeElement?.closest(editor)) ||
      window.getSelection()?.isCollapsed === false || Boolean(document.querySelector(protectedScene)) || gamesInProgress();
  }

  function read() {
    const current = identity.owner();
    const night = clock.isNight();
    const unsettled = current && (patrolZone() || (home && body.classList.contains('s3')) ||
      body.dataset.reelState === 'film' ||
      document.querySelector('.cm-hidden-scenes:not([hidden]) .cm-hidden-scene, .duty-desk:not([hidden]) details[data-room-breach][open], .dispatch-lcd[data-alarm="true"]') ||
      ['HORROR_BREACH', 'CRISIS_TERMINATION'].includes(window.CMRoomAudioPool?.()));
    return {
      owner: current, night, intensity: unsettled ? 'deep' : night ? 'night' : 'day',
      paused: !current || document.hidden || pageAway || protectedNow(),
      active: Boolean(active), reduced: reduced.matches, coarse: coarse.matches
    };
  }

  function publish(state) {
    if (latest && Object.keys(state).every(key => latest[key] === state[key])) return;
    latest = state;
    document.dispatchEvent(new CustomEvent('cm:ambientchange', {detail: state}));
  }

  function idleFor(state) {
    if (state.intensity === 'deep') return state.night ? randomBetween(12000, 23000) : randomBetween(15000, 27000);
    return state.night ? randomBetween(24000, 42000) : randomBetween(45000, 75000);
  }

  function restFor(state) {
    if (state.intensity === 'deep') return randomBetween(49000, 83000);
    return state.night ? randomBetween(64000, 105000) : randomBetween(84000, 144000);
  }

  function restoreOrder() {
    history = [];
    if (!owner) return;
    try {
      const record = JSON.parse(sessionStorage.getItem(historyKey));
      if (record?.owner === owner && Array.isArray(record.order)) {
        history = record.order.filter(effect => Object.hasOwn(effects, effect)).slice(-lateEffects.length);
        if (Number.isFinite(record.until)) cooldown = clamp(record.until - performance.timeOrigin, 0, performance.now() + 155000);
      }
    } catch {}
  }

  function choose(state, target, skipped) {
    const pool = (state.intensity === 'day' ? dayEffects : lateEffects).filter(effect => {
      if (skipped.has(effect)) return false;
      if (effect === 'melt') return Boolean(window.CMTypeMelt?.start);
      if (effect === 'glass') return Boolean(window.CMGlass?.mount);
      if (glyphEffects.has(effect)) return Boolean(target && window.CMGlyphAnomalies?.start);
      return target || effect === 'crease' || !copyEffects.has(effect);
    });
    let choices = pool.filter(effect => !history.includes(effect));
    if (!choices.length) {
      const last = history.at(-1);
      history = pool.includes(last) ? [last] : [];
      choices = pool.filter(effect => effect !== last);
    }
    if (state.intensity === 'deep') choices = [...choices, ...choices.filter(effect => strongEffects.has(effect))];
    return choices[Math.floor(Math.random() * choices.length)];
  }

  function stopWake() {
    clearTimeout(wakeTimer);
    wakeTimer = undefined;
    wakeAt = Infinity;
  }

  function wakeBy(deadline) {
    if (wakeAt <= deadline) return;
    stopWake();
    wakeAt = deadline;
    wakeTimer = setTimeout(wake, Math.max(0, deadline - performance.now()));
  }

  function deadline() {
    return Math.max(lastInput + idleGap, cooldown, holdUntil);
  }

  function presentBox(element, minWidth, minHeight) {
    if (element.closest('[hidden], [inert]') || element.checkVisibility?.({opacityProperty: true, visibilityProperty: true}) === false) return null;
    const box = element.getBoundingClientRect();
    const clippedWidth = Math.min(box.right, innerWidth) - Math.max(box.left, 0);
    const clippedHeight = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
    return clippedWidth >= minWidth && clippedHeight >= minHeight ? box : null;
  }

  function visibleCopy(selector) {
    const candidates = document.querySelectorAll(selector);
    const aimY = clamp(pointer?.y ?? innerHeight * .46, innerHeight * .23, innerHeight * .78);
    let best;
    for (const title of candidates) {
      if (title.closest('dialog, .cm-incident-local, #stationConsole, a, button, summary, [aria-live], [contenteditable]')) continue;
      const box = presentBox(title, 75, 18);
      if (!box || box.top < Math.min(75, innerHeight * .13) || box.bottom > innerHeight - 14) continue;
      const score = Math.abs(box.top + box.height / 2 - aimY) + (title.matches('h1, [data-cm-ambient-target]') ? 0 : 38);
      if (best && score >= best.score) continue;
      const text = title.innerText.trim();
      if (text && text.length <= 130) best = {title, box, text, score};
    }
    return best;
  }

  function setBox(node, name, box) {
    for (const [axis, value] of Object.entries({x: box.left, y: box.top, w: box.width, h: box.height})) {
      node.style.setProperty(`--ambient-${name}-${axis}`, `${value.toFixed(2)}px`);
    }
  }

  function visiblePhoto(node) {
    let best;
    let area = 0;
    for (const candidate of document.querySelectorAll('main img')) {
      if (!candidate.complete || !candidate.naturalWidth || candidate.closest('#stationConsole, dialog')) continue;
      const box = presentBox(candidate, 100, 90);
      if (!box) continue;
      const width = Math.min(box.right, innerWidth) - Math.max(box.left, 0);
      const height = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
      if (width * height <= area) continue;
      best = {candidate, box};
      area = width * height;
    }
    if (!best) return;
    const computed = getComputedStyle(best.candidate);
    setBox(node, 'photo', best.box);
    node.style.setProperty('--ambient-photo', formatURL(best.candidate.currentSrc));
    node.style.setProperty('--ambient-photo-fit', computed.objectFit === 'fill' ? '100% 100%' : computed.objectFit);
    node.style.setProperty('--ambient-photo-position', computed.objectPosition);
  }

  function echoTitle(planes, detail, target, effect) {
    const copy = document.createElement('span');
    copy.className = 'cm-ambient-copy';
    copy.textContent = target.text;
    const computed = getComputedStyle(target.title);
    for (const rule of ['font-family', 'font-size', 'font-weight', 'font-stretch', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-transform', 'text-indent', 'text-shadow', 'text-wrap', 'overflow-wrap', 'direction', 'padding', 'color']) {
      copy.style.setProperty(rule, computed.getPropertyValue(rule));
    }
    copy.style.whiteSpace = target.text.includes('\n') ? 'pre-line' : computed.whiteSpace;
    if (effect === 'crease') {
      for (const plane of planes.slice(0, 2)) plane.append(copy.cloneNode(true));
      return;
    }
    if (effect !== 'reflection') for (const plane of planes) plane.append(copy.cloneNode(true));
    if (effect !== 'afterimage') detail.append(copy);
  }

  function inkAnchor(layer, title, fallback) {
    const textNodes = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    const word = document.createRange();
    let end;
    for (let item = textNodes.nextNode(); item; item = textNodes.nextNode()) {
      const length = item.textContent.trimEnd().length;
      if (!length || !item.textContent.trim() || item.parentElement.checkVisibility?.({opacityProperty: true, visibilityProperty: true}) === false) continue;
      word.setStart(item, Math.max(0, length - 3));
      word.setEnd(item, length);
      end = [...word.getClientRects()].at(-1) || end;
    }
    const box = end || fallback;
    layer.style.setProperty('--ambient-ink-x', `${(box.left + box.width * .5).toFixed(2)}px`);
    layer.style.setProperty('--ambient-ink-y', `${(box.bottom - box.height * .15).toFixed(2)}px`);
  }

  function adjustEye(x, y) {
    const shift = active?.node;
    if (!shift || shift.dataset.effect !== 'eye' || shift.hasAttribute('data-static')) return;
    shift.style.setProperty('--ambient-eye-x', `${((clamp(x / innerWidth, 0, 1) - .5) * 84).toFixed(1)}px`);
    shift.style.setProperty('--ambient-eye-y', `${((clamp(y / innerHeight, 0, 1) - .5) * 60).toFixed(1)}px`);
  }

  function begin(state, skipped = new Set()) {
    const target = visibleCopy('main [data-cm-ambient-target], main h1, main h2, .book-cover h1') ||
      visibleCopy('main h3, main p:not([role], [aria-hidden], .kicker, .eyebrow), footer small, footer p');
    const effect = choose(state, target, skipped);
    const life = effects[effect] + (state.intensity === 'deep' ? 600 : 0);
    const layer = document.createElement('div');
    layer.className = 'cm-ambient';
    layer.dataset.effect = effect;
    layer.dataset.intensity = state.intensity;
    layer.dataset.night = String(state.night);
    layer.toggleAttribute('data-static', state.reduced);
    layer.toggleAttribute('data-coarse', state.coarse);
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    layer.style.setProperty('--ambient-life', `${life}ms`);
    const box = target?.box;
    const x = box ? box.left + box.width * .5 : innerWidth * randomBetween(.38, .62);
    const y = box ? box.top + box.height * .5 : innerHeight * randomBetween(.43, .58);
    layer.style.setProperty('--cm-x', percent(x, innerWidth));
    layer.style.setProperty('--cm-y', percent(y, innerHeight));
    layer.style.setProperty('--ambient-seed', Math.random().toFixed(3));
    if (box) {
      setBox(layer, 'target', box);
      const textRange = document.createRange();
      textRange.selectNodeContents(target.title);
      const textBox = textRange.getBoundingClientRect();
      setBox(layer, 'text', textBox);
      if (effect === 'ink') inkAnchor(layer, target.title, textBox);
    }
    if (effect === 'shutter') layer.style.setProperty('--ambient-still', formatURL(shutterFrame));
    if (photoEffects.has(effect)) visiblePhoto(layer);
    const planes = ['backdrop', 'figure', 'light'].map(role => {
      const plane = document.createElement('div');
      plane.className = 'cm-ambient-plane';
      plane.dataset.role = role;
      return plane;
    });
    const detail = document.createElement('div');
    detail.className = 'cm-ambient-detail';
    const title = target && copyEffects.has(effect) ? target.title : null;
    if (title) echoTitle(planes, detail, target, effect);
    const source = effect === 'crease' ? null : title;
    if (source) {
      source.classList.add('cm-ambient-host');
      source.dataset.ambientEffect = effect;
    }
    layer.append(...planes, detail);
    body.append(layer);
    let artwork;
    if (effect === 'melt') artwork = window.CMTypeMelt.start(layer);
    else if (effect === 'glass') {
      const fracture = window.CMGlass.mount(layer, {variant: 'ambient', reduced: state.reduced});
      if (fracture) artwork = {
        dispose: () => fracture.destroy(),
        refresh: () => { if (layer.hasAttribute('data-static')) fracture.render(1); }
      };
    } else if (glyphEffects.has(effect)) artwork = window.CMGlyphAnomalies.start(layer, effect, target.title);
    if ((effect === 'melt' || effect === 'glass' || glyphEffects.has(effect)) && !artwork) {
      layer.remove();
      skipped.add(effect);
      begin(state, skipped);
      return;
    }

    history.push(effect);
    const until = performance.now() + life;
    cooldown = until + restFor(state);
    try { sessionStorage.setItem(historyKey, JSON.stringify({owner, order: history, until: performance.timeOrigin + cooldown})); } catch {}
    active = {node: layer, title: source, artwork, timer: setTimeout(beginFade, life - fade)};
    if (pointer) adjustEye(pointer.x, pointer.y);
    publish({...state, active: true});
  }

  function clearActive() {
    if (!active) return;
    clearTimeout(active.timer);
    active.artwork?.dispose();
    active.node.remove();
    if (active.title) {
      active.title.classList.remove('cm-ambient-host');
      delete active.title.dataset.ambientEffect;
    }
    active = undefined;
  }

  function beginFade() {
    active.node.classList.add('is-leaving');
    active.timer = setTimeout(() => { clearActive(); refresh(); }, fade);
  }

  function watch(on) {
    if (on) {
      sceneObserver.observe(body, {subtree: true, attributes: true, attributeFilter: [
        'open', 'hidden', 'data-ambient-pause', 'data-bt-engaged', 'data-wash-engaged',
        'data-cm-attendance-takeover', 'data-cm-case-frozen', 'data-reel-state', 'data-alarm'
      ]});
    } else sceneObserver.disconnect();
  }

  function refresh() {
    const state = read();
    const changedOwner = state.owner !== owner;
    const changedEdition = latest?.night !== state.night || latest?.intensity !== state.intensity ||
      latest?.reduced !== state.reduced || latest?.coarse !== state.coarse;
    if (changedOwner) {
      owner = state.owner;
      cooldown = holdUntil = 0;
      lastInput = performance.now();
      restoreOrder();
    }
    if (changedOwner || changedEdition || latest?.paused !== state.paused) {
      idleGap = idleFor(state);
      stopWake();
    }
    if (changedOwner || state.paused) clearActive();
    else if (active && changedEdition) {
      active.node.dataset.night = String(state.night);
      active.node.dataset.intensity = state.intensity;
      active.node.toggleAttribute('data-static', state.reduced);
      active.node.toggleAttribute('data-coarse', state.coarse);
      active.artwork?.refresh?.();
    }
    if (state.paused !== latest?.paused) lastInput = performance.now();
    if (changedOwner || document.hidden || pageAway) watch(Boolean(owner) && !document.hidden && !pageAway);
    if (state.paused) {
      stopWake();
      if (owner && !document.hidden && !pageAway && gamesInProgress()) wakeBy(performance.now() + 6500);
    } else if (!active) wakeBy(deadline());
    publish({...state, active: Boolean(active)});
    return state;
  }

  function wake() {
    stopWake();
    const state = refresh();
    if (state.paused || active || performance.now() + 1 < deadline()) return;
    stopWake();
    begin(state);
  }

  function input(interrupt) {
    if (!owner || document.hidden || pageAway) return;
    lastInput = performance.now();
    if (interrupt && active) {
      clearActive();
      refresh();
    }
  }

  function geometryChanged() {
    zoneDirty = true;
    input(true);
    if (owner && (home || showroomShift || roomPhoto)) refresh();
  }

  const sceneObserver = new MutationObserver(records => {
    if (records.some(({target, attributeName}) => {
      if (attributeName === 'open') return target.matches('dialog, details[data-room-breach]');
      if (attributeName === 'hidden') return target.matches('.cm-hidden-scenes, .dining-seating, [data-demo-track], [data-ambient-pause]');
      return true;
    })) refresh();
  });

  function movePointer(event) {
    if (!owner || !event.isTrusted) return;
    const substantial = !pointer || Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) >= 5;
    pointer = {x: event.clientX, y: event.clientY};
    const eye = active?.node.dataset.effect === 'eye';
    input(Boolean(event.buttons || event.target.closest?.(controls) || (!eye && substantial)));
    adjustEye(pointer.x, pointer.y);
  }

  // Mouse movement keeps its original coordinates through the site's delayed pointer replay.
  document.addEventListener('mousemove', movePointer, {passive: true});
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'pen') movePointer(event);
  }, {passive: true});
  document.addEventListener('pointerdown', event => {
    heldPointers.add(event.pointerId);
    input(true);
  }, {capture: true, passive: true});
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, event => {
    heldPointers.delete(event.pointerId);
    input(true);
    if (owner) refresh();
  }, {capture: true, passive: true});
  for (const type of ['wheel', 'touchstart', 'touchmove']) document.addEventListener(type, () => input(true), {capture: true, passive: true});
  for (const type of ['keydown', 'input', 'focusin', 'click']) document.addEventListener(type, () => input(true), true);
  for (const type of ['focusin', 'focusout', 'close', 'selectionchange']) document.addEventListener(type, () => {
    if (owner) queueMicrotask(refresh);
  }, true);

  for (const type of ['cmidentitychange', 'cmclockchange', 'cmreelchange', 'cmcasefreeze', 'cmcasestatechange',
    'cm:homeaudio', 'cm:homeenter', 'cm:mealreceipt', 'cm:roomaudio', 'cmhiddenready', 'cmshift']) document.addEventListener(type, () => {
    zoneDirty = true;
    refresh();
  });
  for (const type of ['cmpaperscollect', 'cm:localreceipt']) document.addEventListener(type, () => {
    holdUntil = performance.now() + 6500;
    input(true);
    refresh();
  });

  document.addEventListener('visibilitychange', () => {
    heldPointers.clear();
    pointer = undefined;
    zoneDirty = true;
    watch(Boolean(owner) && !document.hidden && !pageAway);
    refresh();
  });
  addEventListener('scroll', geometryChanged, {passive: true, capture: true});
  addEventListener('resize', geometryChanged);
  addEventListener('hashchange', geometryChanged);
  roomPhoto?.addEventListener('load', () => { zoneDirty = true; refresh(); });
  addEventListener('blur', () => { heldPointers.clear(); pointer = undefined; input(true); });
  addEventListener('focus', refresh);
  addEventListener('storage', event => {
    if (event.key === identity.key || event.key === null) refresh();
  });
  addEventListener('pagehide', () => {
    pageAway = true;
    heldPointers.clear();
    pointer = undefined;
    refresh();
  });
  addEventListener('pageshow', () => {
    pageAway = false;
    zoneDirty = true;
    watch(Boolean(owner) && !document.hidden);
    refresh();
  });
  reduced.addEventListener('change', refresh);
  coarse.addEventListener('change', refresh);

  window.CMAmbient = {read};
  refresh();
})();
