(() => {
  'use strict';

  const ambient = window.CMAmbient;
  if (!ambient) return;

  const body = document.body;
  const rootScroller = document.scrollingElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const protectedArea = 'dialog, [role="dialog"], [hidden], [inert], [contenteditable]:not([contenteditable="false"])';
  const control = 'a, button, input, select, textarea, label, summary, output, [role="button"], [role="tab"], [role="status"], [aria-live]';
  const headlines = 'main :is(h1, h2, h3, h4)';
  const paragraphs = 'main :is(.room-description, .station-notice-body, .center-deck, .cover-deck, .lead, .book-lines p, article > p, section > p, .device > p, .ticket > p, .profile-copy p, .product-text p, .housing-card > p)';
  const excludedText = '.kicker, .center-eyebrow, .eyebrow, .eyeline, .micro, .overline, .book-status, .book-folio, .timecode, [aria-hidden="true"]';
  const photos = 'main.record-main:has(> img), main :is(.room-picture:not(.public-plan, .media-loading), .housing-still, .campus-window, #cover, .edition-art, .door-shot):has(> img)';
  const edges = 'main :is(table tr, .film-screen, .sv-picture, .mt-screen, .record-bar, .shift-record > p)';
  const highlights = CSS.highlights;
  const highlightName = 'cm-motion-imprint';
  const graphemes = highlights && Intl.Segmenter && new Intl.Segmenter('zh', {granularity: 'grapheme'});
  const scrollDecay = 150;
  const edgeDecay = 114;
  const reflectionDelay = 32;
  const pointerDecay = 121;
  const springLength = {day: 4.8, night: 9.2, deep: 14};
  const marked = {photo: [], edge: []};
  const positions = new WeakMap();
  const firstWheel = new WeakMap();
  let sharedState = ambient.read();
  let sample, scroll, pointerPoint, pointerSample, pointer;
  let frame = 0;

  const clamp = (value, upper = 1) => Math.max(0, Math.min(value, upper));
  const px = value => `${value.toFixed(2)}px`;
  const factor = value => value.toFixed(3);

  function status() {
    const state = ambient.read();
    if (!state.owner || state.paused || state.active || state.reduced || reducedMotion.matches || document.hidden) return null;
    if (document.getSelection()?.isCollapsed === false) return null;
    return state;
  }

  function position(node) {
    return {x: node.scrollLeft, y: node.scrollTop};
  }

  function requestPaint() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function uncover(kind, matches) {
    for (const node of marked[kind]) {
      if (matches.includes(node)) continue;
      node.removeAttribute(`data-cm-imprint-${kind}`);
      node.style.removeProperty('--cm-imprint-x');
      node.style.removeProperty('--cm-imprint-y');
      node.style.removeProperty('--cm-imprint-strength');
    }
    marked[kind] = matches;
  }

  function expose(kind, matches, x, y, strength) {
    uncover(kind, matches);
    const alpha = factor(strength);
    const horizontal = px(x);
    const vertical = px(y);
    for (const node of matches) {
      if (!node.hasAttribute(`data-cm-imprint-${kind}`)) node.setAttribute(`data-cm-imprint-${kind}`, '');
      node.style.setProperty('--cm-imprint-x', horizontal);
      node.style.setProperty('--cm-imprint-y', vertical);
      node.style.setProperty('--cm-imprint-strength', alpha);
    }
  }

  function clearText() {
    if (!body.hasAttribute('data-cm-imprint-text')) return;
    body.removeAttribute('data-cm-imprint-text');
    body.style.removeProperty('--cm-imprint-scroll-x');
    body.style.removeProperty('--cm-imprint-scroll-y');
    body.style.removeProperty('--cm-imprint-scroll-strength');
  }

  function exposeText(x, y, strength) {
    body.style.setProperty('--cm-imprint-scroll-x', px(x));
    body.style.setProperty('--cm-imprint-scroll-y', px(y));
    body.style.setProperty('--cm-imprint-scroll-strength', factor(strength));
    if (!body.hasAttribute('data-cm-imprint-text')) body.setAttribute('data-cm-imprint-text', '');
  }

  function clearScroll() {
    sample = scroll = null;
    clearText();
    uncover('photo', []);
    uncover('edge', []);
  }

  function clearPointer(resetPosition = false) {
    if (pointer) {
      highlights.delete(highlightName);
      const style = pointer.node.style;
      style.removeProperty('--cm-imprint-pointer-x');
      style.removeProperty('--cm-imprint-pointer-y');
      style.removeProperty('--cm-imprint-pointer-strength');
    }
    pointer = pointerSample = null;
    if (resetPosition) pointerPoint = null;
  }

  function reset() {
    clearScroll();
    clearPointer(true);
    body.removeAttribute('data-cm-imprint-tone');
    cancelAnimationFrame(frame);
    frame = 0;
    positions.set(rootScroller, position(rootScroller));
  }

  function visible(node, bounds) {
    if (node.closest(protectedArea) || node.closest('details:not([open])')) return false;
    if (node.checkVisibility && !node.checkVisibility({visibilityProperty: true, opacityProperty: true})) return false;
    const box = node.getBoundingClientRect();
    return box.height > 0 && box.width > 0 && box.bottom > bounds.top && box.top < bounds.bottom &&
      box.left < bounds.right && box.right > bounds.left;
  }

  function readable(node) {
    return node && !node.closest(`${control}, ${excludedText}`) &&
      !node.querySelector(control) && node.textContent.trim().length > 2;
  }

  function pick(scope, selector, bounds, limit) {
    const result = [];
    for (const node of scope.querySelectorAll(selector)) {
      if (!visible(node, bounds)) continue;
      result.push(node);
      if (result.length === limit) break;
    }
    return result;
  }

  function viewport(node) {
    const view = window.visualViewport;
    const bounds = {top: view?.offsetTop || 0, left: view?.offsetLeft || 0};
    bounds.right = bounds.left + (view?.width || innerWidth);
    bounds.bottom = bounds.top + (view?.height || innerHeight);
    if (node !== rootScroller) {
      const box = node.getBoundingClientRect();
      bounds.top = Math.max(bounds.top, box.top + node.clientTop);
      bounds.left = Math.max(bounds.left, box.left + node.clientLeft);
      bounds.right = Math.min(bounds.right, box.left + node.clientLeft + node.clientWidth);
      bounds.bottom = Math.min(bounds.bottom, box.top + node.clientTop + node.clientHeight);
    }
    return bounds;
  }

  function sampleScroll(event) {
    const node = event.target === document ? rootScroller : event.target;
    if (!(node instanceof Element) || node.closest(`${protectedArea}, ${control}`)) return;
    const next = position(node);
    const previous = positions.get(node) || next;
    positions.set(node, next);
    const wheel = firstWheel.get(node);
    firstWheel.delete(node);
    let dx = next.x - previous.x;
    let dy = next.y - previous.y;
    // A passive wheel can reach JS after the first compositor scroll of a new container.
    if (!dx && !dy && wheel && performance.now() - wheel.at < 120) {
      dx = wheel.x;
      dy = wheel.y;
    }
    if (!dx && !dy) return;
    if (!status()) {
      reset();
      return;
    }
    clearPointer(true);
    if (sample?.node === node) {
      sample.dx += dx;
      sample.dy += dy;
    } else {
      sample = {node, dx, dy};
    }
    requestPaint();
  }

  function startScroll(now) {
    const {node, dx, dy} = sample;
    sample = null;
    if (!dx && !dy) return;
    const same = scroll?.node === node && now - scroll.at < 126;
    const dt = same ? Math.min(55, Math.max(12, now - scroll.at)) : 23;
    const distance = Math.hypot(dx, dy);
    const direction = {x: dx / distance, y: dy / distance};
    const measuredSpeed = distance / dt;
    const turn = same ? direction.x * scroll.x + direction.y * scroll.y : 1;
    const speed = same && turn > .6 ? .73 * measuredSpeed + .27 * scroll.speed : measuredSpeed;
    const reversed = turn < -.5 && measuredSpeed > .25 && scroll.speed > .3;
    const slowing = same && turn > .6 && now - scroll.photoAt > 76 &&
      scroll.speed > Math.max(measuredSpeed + .16, measuredSpeed * 1.28);
    const bounds = viewport(node);
    const scope = node === rootScroller ? document : node;
    const edgeAt = reversed ? now : same ? scroll.edgeAt : -Infinity;
    const photoAt = slowing ? now : same ? scroll.photoAt : -Infinity;
    scroll = {
      node, at: now, speed, ...direction, edgeAt, photoAt,
      photos: pick(scope, photos, bounds, 2),
      edges: now - edgeAt < edgeDecay ? pick(scope, edges, bounds, 8) : []
    };
  }

  function paintScroll(now, {intensity, coarse}) {
    const age = now - scroll.at;
    const remaining = 1 - age / scrollDecay;
    if (remaining <= 0 || !scroll.node.isConnected) {
      clearScroll();
      return;
    }
    const {x, y, speed} = scroll;
    const speedScale = Math.sqrt(clamp(speed / 1.6));
    const tail = springLength[intensity] * (coarse ? .77 : 1) * speedScale * Math.pow(remaining, 1.55);
    const ink = (.43 + speedScale * .44) * Math.pow(remaining, 1.8);
    if (tail >= .42) exposeText(x * tail, y * tail, ink);
    else clearText();

    // Reflection crests after the image brakes, including the end of an inertial glide.
    const brakeAge = now - scroll.photoAt;
    const brake = brakeAge < 100 ? Math.sin(Math.PI * brakeAge / 100) * remaining : 0;
    const settle = age > reflectionDelay ? Math.sin(Math.PI * (age - reflectionDelay) / (scrollDecay - reflectionDelay)) * remaining : 0;
    const reflection = Math.max(brake, settle) * speedScale * (coarse ? .76 : 1);
    const drift = speedScale * (12 + 34 * remaining);
    expose('photo', reflection > .05 ? scroll.photos : [], x * drift, y * drift, reflection);

    const edge = clamp(1 - (now - scroll.edgeAt) / edgeDecay);
    expose('edge', edge > .05 ? scroll.edges : [], (x || Math.sign(y)) * edge * 5, y * edge * 2, edge);
  }

  function glyphAt(node, x, y) {
    const caret = document.caretPositionFromPoint?.(x, y);
    const fallback = !caret && document.caretRangeFromPoint?.(x, y);
    const text = caret?.offsetNode || fallback?.startContainer;
    const offset = caret?.offset ?? fallback?.startOffset;
    if (text?.nodeType !== Node.TEXT_NODE || !node.contains(text)) return null;

    const segments = graphemes.segment(text.data);
    const range = document.createRange();
    for (const segment of [segments.containing(offset), segments.containing(offset - 1)]) {
      if (!segment?.segment.trim()) continue;
      range.setStart(text, segment.index);
      range.setEnd(text, segment.index + segment.segment.length);
      const rect = range.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return range;
    }
    return null;
  }

  function samplePointer(event) {
    if (!graphemes || !event.isTrusted || event.sourceCapabilities?.firesTouchEvents || !finePointer.matches ||
      !sharedState.owner || sharedState.paused || sharedState.reduced || sharedState.intensity === 'day') return;
    const previous = pointerPoint;
    const x = event.clientX;
    const y = event.clientY;
    pointerPoint = {x, y};
    if (event.buttons || sample || scroll || !(event.target instanceof Element)) {
      clearPointer();
      return;
    }
    const node = event.target.closest(`${headlines}, ${paragraphs}`);
    if (!node || event.target.closest(`${protectedArea}, ${control}`)) {
      clearPointer();
      return;
    }
    if (!previous) return;
    const dx = x - previous.x;
    const dy = y - previous.y;
    if (Math.hypot(dx, dy) < 2) return;
    pointerSample = {node, x, y, dx, dy};
    requestPaint();
  }

  function paintPointer(now, {intensity}) {
    if (intensity === 'day') {
      clearPointer();
      return;
    }
    if (pointerSample) {
      const {node, x, y, dx, dy} = pointerSample;
      clearPointer();
      const range = readable(node) && glyphAt(node, x, y);
      if (!range) return;
      const speed = Math.hypot(dx, dy);
      const reach = clamp(speed * .19, intensity === 'deep' ? 7 : 4.6) / speed;
      pointer = {node, at: now, x: -dx * reach, y: -dy * reach};
      highlights.set(highlightName, new Highlight(range));
    }
    if (!pointer) return;
    const remaining = 1 - (now - pointer.at) / pointerDecay;
    if (remaining <= 0 || !pointer.node.isConnected) {
      clearPointer();
      return;
    }
    const style = pointer.node.style;
    style.setProperty('--cm-imprint-pointer-x', px(pointer.x * remaining));
    style.setProperty('--cm-imprint-pointer-y', px(pointer.y * remaining));
    style.setProperty('--cm-imprint-pointer-strength', factor(remaining * remaining));
  }

  function paint(now) {
    frame = 0;
    const state = status();
    if (!state) {
      reset();
      return;
    }
    if (sample) startScroll(now);
    if (scroll) paintScroll(now, state);
    else paintPointer(now, state);
    const active = Boolean(scroll || pointer);
    if (active && state.night) body.setAttribute('data-cm-imprint-tone', 'night');
    else body.removeAttribute('data-cm-imprint-tone');
    if (active) requestPaint();
  }

  function rememberScrollers(event) {
    for (const node of event.composedPath()) {
      if (!(node instanceof Element) || positions.has(node)) continue;
      const width = node.scrollWidth - node.clientWidth;
      const height = node.scrollHeight - node.clientHeight;
      if (width <= 0 && height <= 0) continue;
      positions.set(node, position(node));
      if (event.type === 'wheel') {
        const horizontalUnit = event.deltaMode === 2 ? node.clientWidth : event.deltaMode === 1 ? 16 : 1;
        const verticalUnit = event.deltaMode === 2 ? node.clientHeight : horizontalUnit;
        firstWheel.set(node, {
          at: performance.now(),
          x: Math.sign(event.deltaX) * clamp(Math.abs(event.deltaX) * horizontalUnit, Math.max(0, width)),
          y: Math.sign(event.deltaY) * clamp(Math.abs(event.deltaY) * verticalUnit, Math.max(0, height))
        });
      }
    }
  }

  positions.set(rootScroller, position(rootScroller));
  window.addEventListener('scroll', sampleScroll, {capture: true, passive: true});
  window.addEventListener('wheel', rememberScrollers, {capture: true, passive: true});
  window.addEventListener('pointerdown', event => {
    clearPointer(true);
    rememberScrollers(event);
  }, {capture: true, passive: true});
  window.addEventListener('keydown', event => {
    if (['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) rememberScrollers(event);
  }, true);
  // Use native mouse movement alongside the separately delayed flashlight pointer.
  window.addEventListener('mousemove', samplePointer, {capture: true, passive: true});
  window.addEventListener('mouseout', event => {
    if (event.isTrusted && !event.relatedTarget) clearPointer(true);
  }, {capture: true, passive: true});
  window.addEventListener('resize', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('pagehide', reset);
  window.addEventListener('storage', reset);
  document.addEventListener('visibilitychange', reset);
  document.addEventListener('selectionchange', () => {
    if (document.getSelection()?.isCollapsed === false) reset();
  });
  document.addEventListener('cm:ambientchange', ({detail}) => {
    sharedState = detail;
    if (detail.paused || detail.active || detail.reduced) reset();
    else if (detail.intensity === 'day') clearPointer(true);
  });
  reducedMotion.addEventListener('change', reset);
})();
