(() => {
  'use strict';

  const textBlocks = 'main :is(h1, h2, h3, h4, p, li, dt, dd, figcaption, th, td, blockquote), .book-cover h1';
  const protectedText = 'dialog, [role="dialog"], [hidden], [inert], [aria-hidden="true"], [aria-live], details:not([open]), button, label, summary, output, script, style, [contenteditable]:not([contenteditable="false"])';
  const fontProperties = ['font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch',
    'font-variant', 'font-feature-settings', 'font-variation-settings', 'font-kerning', 'text-transform', 'direction'];
  const segmenter = Intl.Segmenter && new Intl.Segmenter('zh', {granularity: 'grapheme'});
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const highlightName = 'cm-glyph-gap';
  const px = value => `${value.toFixed(2)}px`;
  const codes = ['縺繧譁隰濶', '螟驥繝莠譌', '乂斂滉劃縟'];
  const letter = /^[\p{L}\p{N}]/u;
  const atom = (className, content) => {
    const element = document.createElement('span');
    element.className = className;
    if (content) element.textContent = content;
    return element;
  };

  function* letters(text) {
    if (segmenter) {
      yield* segmenter.segment(text);
      return;
    }
    let index = 0;
    for (const segment of text) {
      yield {segment, index};
      index += segment.length;
    }
  }

  function overlaps(box, bounds) {
    return box.right > bounds.left && box.left < bounds.right &&
      box.bottom > bounds.top && box.top < bounds.bottom;
  }

  function within(box, bounds) {
    return box.left >= bounds.left && box.right <= bounds.right &&
      box.top >= bounds.top && box.bottom <= bounds.bottom;
  }

  function textStyle(element, eye) {
    if (element.closest(protectedText) ||
      element.checkVisibility?.({opacityProperty: true, visibilityProperty: true}) === false) return null;
    const style = getComputedStyle(element);
    const size = parseFloat(style.fontSize);
    if (size < (eye ? 15 : 12) || style.visibility !== 'visible' || style.writingMode !== 'horizontal-tb' ||
      style.backgroundClip.includes('text') || style.webkitTextFillColor === 'transparent' ||
      style.webkitTextFillColor === 'rgba(0, 0, 0, 0)') return null;
    return {style, size};
  }

  function exposed(element, box) {
    const surface = document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2);
    return surface && (element.contains(surface) || surface.contains(element));
  }

  function pickRun(node, bounds, eye, coarse, aimX) {
    const host = node.parentElement;
    const typography = textStyle(host, eye);
    if (!typography) return null;
    const {size} = typography;
    const cap = eye ? 5 : coarse ? 7 : 9;
    const minimum = eye ? 3 : 4;
    const maxWidth = Math.min(bounds.right - bounds.left - 20, eye ? 225 : 320);
    const source = document.createRange();
    const measure = document.createRange();
    source.selectNodeContents(node);
    if (![...source.getClientRects()].some(box => overlaps(box, bounds))) return null;

    let line = [];
    let best;
    for (const {segment, index} of letters(node.data)) {
      if (!letter.test(segment)) {
        line = [];
        continue;
      }
      measure.setStart(node, index);
      measure.setEnd(node, index + segment.length);
      const boxes = measure.getClientRects();
      const box = boxes[0];
      if (boxes.length !== 1 || box.width < 2 || !within(box, bounds)) {
        line = [];
        continue;
      }
      const previous = line.at(-1)?.box;
      if (previous && (Math.abs(previous.top - box.top) > 1 || box.left < previous.left ||
        box.left - previous.right > size * .5)) line = [];

      line.push({segment, index, box});
      while (line.length && (line.length > cap || box.right - line[0].box.left > maxWidth)) line.shift();
      if (line.length < minimum || (eye && box.right - line[0].box.left < size * 1.65)) continue;
      const left = line[0].box.left;
      const score = Math.abs((left + box.right) / 2 - aimX) * .09 - line.length * 8 + Math.random() * 3;
      if (best && score >= best.score) continue;
      if (!line.every(glyph => exposed(host, glyph.box))) continue;
      best = {score, glyphs: [...line], node, host, ...typography};
    }
    return best;
  }

  function findText(layer, eye, preferred) {
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft || 0;
    const top = viewport?.offsetTop || 0;
    const width = viewport?.width || document.documentElement.clientWidth;
    const height = viewport?.height || document.documentElement.clientHeight;
    const bounds = {left: left + 4, top: top + 5, right: left + width - 4, bottom: top + height - 5};
    const aimY = top + height * .44;
    const coarse = layer.hasAttribute('data-coarse');
    const blocks = new Set([preferred, ...document.querySelectorAll(textBlocks)]);
    const candidates = [];
    for (const element of blocks) {
      if (!element || !element.firstChild) continue;
      const box = element.getBoundingClientRect();
      if (!box.width || !box.height || !overlaps(box, bounds)) continue;
      const typography = textStyle(element, eye);
      if (!typography) continue;
      const score = Math.abs((box.top + box.bottom) / 2 - aimY) * .23 -
        Math.min(typography.size, 50) * (eye ? 2 : 1) - (element === preferred ? 42 : 0);
      candidates.push({element, box, score});
    }
    candidates.sort((a, b) => a.score - b.score);

    for (const {element, box} of candidates.slice(0, 24)) {
      const aimX = (Math.max(box.left, bounds.left) + Math.min(box.right, bounds.right)) / 2;
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.length < 3 || !node.data.trim()) continue;
        const run = pickRun(node, bounds, eye, coarse, aimX);
        if (run) return run;
      }
    }
    return null;
  }

  function buildStrip(layer, run) {
    const strip = atom('cm-glyph-strip');
    strip.setAttribute('aria-hidden', 'true');
    strip.inert = true;
    const left = run.glyphs[0].box.left;
    const right = run.glyphs.at(-1).box.right;
    const top = Math.min(...run.glyphs.map(({box}) => box.top));
    const bottom = Math.max(...run.glyphs.map(({box}) => box.bottom));
    Object.assign(strip.style, {left: px(left), top: px(top), width: px(right - left), height: px(bottom - top)});
    for (const property of fontProperties) strip.style.setProperty(property, run.style.getPropertyValue(property));
    strip.style.setProperty('--cm-glyph-source', run.style.color);
    strip.style.setProperty('--cm-glyph-size', px(run.size));
    const slots = run.glyphs.map(({box}, index) => {
      const slot = atom('cm-glyph-slot');
      Object.assign(slot.style, {
        left: px(box.left - left), top: px(box.top - top), width: px(box.width), height: px(box.height)
      });
      slot.style.setProperty('--cm-glyph-index', index);
      slot.style.setProperty('--cm-glyph-fit', px(box.width * 1.12));
      strip.append(slot);
      return slot;
    });
    layer.append(strip);
    return {strip, slots};
  }

  function buildEye(strip, slots, run) {
    slots.forEach((slot, index) => {
      const wash = atom('cm-glyph-wash');
      const letter = atom('cm-glyph-painted', run.glyphs[index].segment);
      const bristles = atom('cm-glyph-bristles');
      slot.append(wash, letter, bristles);
    });
    const bed = atom('cm-glyph-wet-bed');
    const edge = atom('cm-glyph-wet-edge');
    const eye = atom('cm-glyph-eye');
    const sclera = atom('cm-glyph-sclera');
    const iris = atom('cm-glyph-iris');
    const glint = atom('cm-glyph-glint');
    sclera.append(iris, glint);
    eye.append(sclera);
    strip.append(bed, edge, eye);
  }

  function revealCodes(slots, frames, hide) {
    const first = Math.max(0, Math.floor((slots.length - frames.length) / 2));
    const middle = Math.floor(slots.length / 2);
    slots.forEach((slot, index) => {
      const value = frames[index - first];
      const visible = typeof value === 'string';
      slot.classList.toggle('cm-glyph-fragment', value === '' && index !== middle);
      if (visible) slot.dataset.code = value;
      else delete slot.dataset.code;
      hide(index, visible);
    });
  }

  function start(layer, effect, preferred) {
    const highlights = window.CSS?.highlights;
    const eye = effect === 'ink-eye';
    if ((!eye && effect !== 'garble') || !highlights || !window.Highlight ||
      document.getSelection()?.isCollapsed === false || document.hidden) return null;
    const run = findText(layer, eye, preferred);
    if (!run) return null;

    const {strip, slots} = buildStrip(layer, run);
    strip.dataset.kind = effect;
    const ranges = run.glyphs.map(({index, segment}) => {
      const range = document.createRange();
      range.setStart(run.node, index);
      range.setEnd(run.node, index + segment.length);
      return range;
    });
    const mark = new Highlight();
    mark.priority = 10;
    highlights.set(highlightName, mark);
    const hide = (index, hidden) => hidden ? mark.add(ranges[index]) : mark.delete(ranges[index]);
    const smear = () => ranges.forEach(range => mark.add(range));
    const rawLife = getComputedStyle(layer).getPropertyValue('--ambient-life').trim();
    const life = parseFloat(rawLife) * (rawLife.endsWith('ms') ? 1 : 1000);
    const span = Math.max((Number.isFinite(life) ? life : (eye ? 6400 : 5200)) - 420, 1000);
    strip.style.setProperty('--cm-glyph-duration', `${span}ms`);
    const [a, b, c, d, e] = codes[Math.floor(Math.random() * codes.length)];
    const events = new AbortController();
    const timers = [];
    const date = performance.now();
    const mutation = new MutationObserver(dispose);
    const observer = window.ResizeObserver && new ResizeObserver(checkGeometry);
    let disposed = false;
    let isStatic;

    function checkGeometry() {
      const appearance = run.node.isConnected && layer.isConnected && textStyle(run.host, eye);
      if (!appearance) {
        dispose();
        return;
      }
      if (ranges.some((range, index) => {
        const box = range.getBoundingClientRect();
        const original = run.glyphs[index].box;
        return !exposed(run.host, box) ||
          ['top', 'left', 'height', 'width'].some(axis => Math.abs(box[axis] - original[axis]) > 1);
      })) {
        dispose();
        return;
      }
      strip.style.setProperty('--cm-glyph-source', appearance.style.color);
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      events.abort();
      observer?.disconnect();
      mutation.disconnect();
      timers.forEach(clearTimeout);
      if (highlights.get(highlightName) === mark) highlights.delete(highlightName);
      strip.remove();
    }

    function refresh() {
      if (disposed) return;
      checkGeometry();
      if (disposed) return;
      const reduced = layer.hasAttribute('data-static') || reducedMotion.matches;
      if (reduced === isStatic) return;
      isStatic = reduced;
      strip.toggleAttribute('data-still', reduced);
      timers.splice(0).forEach(clearTimeout);
      mark.clear();
      const elapsed = performance.now() - date;
      strip.style.setProperty('--cm-glyph-offset', `${-elapsed}ms`);
      if (span - elapsed < 80) {
        dispose();
        return;
      }
      const at = (fraction, action) => {
        const delay = span * fraction - elapsed;
        if (delay <= 0) action();
        else timers.push(setTimeout(() => {
          checkGeometry();
          if (!disposed) action();
        }, delay));
      };
      if (reduced) {
        if (eye) smear();
        else revealCodes(slots, [b, '', '〃', '', e], hide);
      } else if (eye) {
        at(.34, smear);
        ranges.forEach((_, index) => at(.74 + index * .044, () => hide(index, false)));
      } else {
        at(.14, () => revealCodes(slots, [a], hide));
        at(.30, () => revealCodes(slots, [b, a, '：'], hide));
        at(.46, () => revealCodes(slots, [c, e, '', '▚', '〃'], hide));
        at(.62, () => revealCodes(slots, [d, '', '', '', '', '╵'], hide));
        at(.77, () => revealCodes(slots, ['', '゜', '', e], hide));
        at(.88, () => revealCodes(slots, [a], hide));
        at(.95, () => revealCodes(slots, [], hide));
      }
      at(1, dispose);
    }

    if (eye) buildEye(strip, slots, run);
    const listeners = {capture: true, passive: true, signal: events.signal};
    for (const event of ['pointerdown', 'click', 'keydown', 'selectstart', 'scroll', 'visibilitychange']) {
      document.addEventListener(event, dispose, listeners);
    }
    document.addEventListener('selectionchange', () => {
      if (document.getSelection()?.isCollapsed === false) dispose();
    }, listeners);
    window.addEventListener('resize', dispose, listeners);
    window.addEventListener('pagehide', dispose, listeners);
    window.visualViewport?.addEventListener('resize', dispose, listeners);
    window.visualViewport?.addEventListener('scroll', dispose, listeners);
    reducedMotion.addEventListener('change', refresh, listeners);
    document.fonts?.addEventListener('loadingdone', checkGeometry, listeners);
    observer?.observe(run.host.closest('main') || run.host);
    observer?.observe(run.host);
    mutation.observe(run.host, {subtree: true, characterData: true, childList: true});
    refresh();
    return {dispose, refresh};
  }

  window.CMGlyphAnomalies = {start};
})();
