(() => {
  'use strict';

  const body = document.body;
  const ambient = window.CMAmbient;
  if (!ambient || document.getElementById('corridor')) return;

  const activation = 'a[href], button, summary, [role="button"], [role="link"]';
  const protectedTarget = 'dialog, [role="dialog"], .cm-acoustic, .cm-eye-projection, .reader-call, ' +
    '.receipt-archive, .cm-incident-local, [data-cm-incident], [data-receipt-focus], ' +
    '[data-dining-step="3"], [data-ambient-pause], input, textarea, select, label, [contenteditable], ' +
    '[role="textbox"], [role="slider"]';
  const protectedPage = 'dialog[open], .cm-incident-local, [data-ambient-pause]:not([hidden]), ' +
    '.dining-phase[data-dining-step="3"]:not([hidden])';
  const paper = '#mealSlip, .dining-slip, .dining-ticket, .dining-choices, .dining-choice-name, ' +
    '.dining-caption, .dining-supply, .station-notice, .station-paperwork, .paper-sheet, .paper-object';
  const terminal = '.desk-input, .dispatch-lcd, .dispatch-keys, .dining-scale, .mt-tablet, ' +
    '.facility-tool:has(input[type="range"])';
  const glass = '.bt-station, .mt-glass, .sr-glass, .ce-optic-figure, .ce-partners';
  const materialByPage = {
    booth: 'glass', exhibit: 'glass', lobby: 'glass', meeting: 'glass', salon: 'glass', showroom: 'glass',
    workstation: 'circuitry', server: 'circuitry', 'b-07': 'circuitry',
    washroom: 'water', laundry: 'water', clinic: 'water', gym: 'water', massage: 'water',
    stairs: 'threshold', dorm: 'threshold', lift: 'threshold', lounge: 'threshold', auditorium: 'threshold',
    pantry: 'metal', canteen: 'metal', 'r-03': 'metal', campus: 'exterior', 'w-17': 'exterior'
  };
  const pacing = {
    day: {life: 620, gap: 2100, rest: 10500},
    night: {life: 770, gap: 1680, rest: 8500},
    deep: {life: 900, gap: 1450, rest: 6900}
  };

  let active;
  let frame = 0;
  let timer;
  let quietUntil = 0;
  let recent = [];

  function blocked() {
    return body.hasAttribute('data-cm-case-frozen') || body.hasAttribute('data-cm-attendance-takeover') ||
      body.classList.contains('locked') || body.matches('.receipt-archive[data-disposition]') ||
      document.querySelector(protectedPage);
  }

  function materialAt(target) {
    const surface = target.closest(`${paper}, ${terminal}, ${glass}`);
    if (surface?.matches(paper)) return 'paper';
    if (surface?.matches(terminal)) return 'circuitry';
    if (surface?.matches(glass)) return 'glass';
    const atmosphere = document.querySelector('.cm-room-light--viewport[data-cm-room-atmosphere]');
    const page = body.dataset.room || body.dataset.record || body.dataset.center ||
      (body.classList.contains('showroom') ? 'showroom' : '');
    return atmosphere?.dataset.material || materialByPage[page] || 'paper';
  }

  function pointOf(event, target) {
    if (event.detail > 0 || event.pointerType) return {x: event.clientX, y: event.clientY};
    const control = target.closest(activation);
    if (!control?.matches(':focus-visible')) return null;
    const box = control.getBoundingClientRect();
    const left = Math.max(0, box.left);
    const right = Math.min(innerWidth, box.right);
    const top = Math.max(0, box.top);
    const bottom = Math.min(innerHeight, box.bottom);
    if (right <= left || bottom <= top) return null;
    return {x: (left + right) / 2, y: (top + bottom) / 2};
  }

  function glyphAt({x, y}, target) {
    const caret = document.caretPositionFromPoint?.(x, y);
    const fallback = !caret && document.caretRangeFromPoint?.(x, y);
    const text = caret?.offsetNode ?? fallback?.startContainer;
    const offset = caret?.offset ?? fallback?.startOffset;
    if (text?.nodeType !== Node.TEXT_NODE || !target.contains(text)) return null;
    const range = document.createRange();
    for (const start of [offset - 1, offset]) {
      const glyph = text.data[start];
      if (!glyph?.trim() || /[\uD800-\uDFFF]/.test(glyph)) continue;
      range.setStart(text, start);
      range.setEnd(text, start + 1);
      const box = range.getBoundingClientRect();
      if (box.width && box.height && x >= box.left - 2 && x <= box.right + 2 && y >= box.top - 3 && y <= box.bottom + 3) {
        return {glyph, box, style: getComputedStyle(text.parentElement)};
      }
    }
    return null;
  }

  function fragment(className) {
    const node = document.createElement('span');
    node.className = `cm-contact-${className}`;
    return node;
  }

  function addInk(patch, point, glyph) {
    if (!glyph) return;
    const ink = fragment('ink');
    const {box, style} = glyph;
    ink.textContent = glyph.glyph;
    for (const property of ['font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'font-feature-settings', 'color']) {
      ink.style.setProperty(property, style.getPropertyValue(property));
    }
    ink.style.setProperty('--ink-x', `${box.left - point.x}px`);
    ink.style.setProperty('--ink-y', `${box.top - point.y}px`);
    ink.style.lineHeight = `${box.height}px`;
    patch.append(ink);
  }

  function addReflection(patch, point, photo) {
    if (!photo?.complete || !photo.naturalWidth) return;
    const rect = photo.getBoundingClientRect();
    if (point.x < rect.left || point.x > rect.right || point.y < rect.top || point.y > rect.bottom) return;
    const view = fragment('reflection');
    const image = document.createElement('img');
    const style = getComputedStyle(photo);
    image.alt = '';
    image.src = photo.currentSrc || photo.src;
    image.style.width = `${rect.width}px`;
    image.style.height = `${rect.height}px`;
    image.style.left = `calc(50% + ${rect.left - point.x}px)`;
    image.style.top = `calc(50% + ${rect.top - point.y}px)`;
    image.style.objectFit = style.objectFit;
    image.style.objectPosition = style.objectPosition;
    view.append(image);
    patch.append(view);
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(timer);
    active?.remove();
    active = undefined;
  }

  function hold() {
    quietUntil = performance.now() + 2200;
    clear();
  }

  function paint(contact) {
    frame = 0;
    const state = ambient.read();
    if (state.owner !== contact.owner || state.paused || state.active || blocked()) return;
    const timing = pacing[state.intensity];
    const now = performance.now();
    recent = recent.filter(time => now - time < timing.rest);
    if (recent.length >= 2 || (recent.length && now - recent.at(-1) < timing.gap) || now < quietUntil) return;
    recent.push(now);

    const {kind, point, target} = contact;
    const patch = document.createElement('div');
    patch.className = 'cm-contact-echo';
    patch.dataset.material = kind;
    patch.dataset.intensity = state.intensity;
    patch.toggleAttribute('data-static', state.reduced);
    patch.setAttribute('aria-hidden', 'true');
    patch.inert = true;
    patch.style.left = `${point.x}px`;
    patch.style.top = `${point.y}px`;
    const life = state.reduced ? 290 : timing.life;
    patch.style.setProperty('--contact-life', `${life}ms`);
    patch.style.setProperty('--contact-hand', point.x < innerWidth / 2 ? '-1' : '1');
    patch.append(fragment('surface'), fragment('edge'), fragment('trace'));
    if (kind === 'paper' && target.isConnected) addInk(patch, point, contact.glyph);
    if (kind === 'glass' || kind === 'water' || kind === 'circuitry') addReflection(patch, point, contact.photo);
    body.append(patch);
    active = patch;
    timer = setTimeout(clear, life + 35);
  }

  document.addEventListener('click', event => {
    const target = event.target;
    if (!event.isTrusted || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        !(target instanceof Element) || target.closest(protectedTarget) || frame || active || blocked() ||
        performance.now() < quietUntil) return;
    const state = ambient.read();
    if (state.paused || state.active) return;
    const point = pointOf(event, target);
    if (!point) return;
    const kind = materialAt(target);
    const glyph = kind === 'paper' && glyphAt(point, target);
    const photo = target.closest('img') || target.closest('.room-picture, .record-main')?.querySelector('img');
    // Read the real click here, then let native activation and any incident it starts finish first.
    frame = requestAnimationFrame(() => paint({point, kind, glyph, photo, target, owner: state.owner}));
  }, {capture: true, passive: true});

  for (const event of ['cm:localreceipt', 'cm:mealreceipt', 'cmpaperscollect', 'cmcasefreeze']) {
    document.addEventListener(event, hold);
  }
  document.addEventListener('cm:ambientchange', ({detail}) => {
    if (detail.paused || detail.active || (active && active.hasAttribute('data-static') !== detail.reduced)) clear();
  });
  document.addEventListener('visibilitychange', clear);
  for (const event of ['pagehide', 'hashchange', 'resize', 'scroll']) {
    window.addEventListener(event, clear, {capture: true, passive: true});
  }
})();
