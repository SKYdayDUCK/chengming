(() => {
  'use strict';

  const hiddenCopy = 'data-cm-type-melt-copy';
  const protectedContent = [
    'script', 'style', 'noscript', 'template', 'canvas', 'video', 'audio', 'img', 'object', 'iframe',
    'textarea', '[inert]', 'dialog', '[role="dialog"]', '.cm-incident-local',
    '[contenteditable]:not([contenteditable="false"])', '[role="textbox"]', '[data-ambient-pause]',
    '[data-no-type-melt]', 'defs', 'symbol', 'title', 'desc', 'clipPath', 'mask', 'pattern'
  ].join(',');
  const blockContainers = 'main, section, article, aside, footer, header, nav, div, table, tbody, tr, ol, ul, li, p';
  const generatedCopy = '.paper-lines li[value], .cm-security-sign dd[data-imprint], .cm-instrument';
  const hiddenAfter = 'data-cm-type-melt-after';
  const clippedOverflow = /^(auto|clip|hidden|scroll)$/;
  const asciiSpace = /[\t\n\f\r ]/;
  const iconOnly = /^[\s×☰⌄↗↘↖↙⌃＋+−‹›«»→←▲▼▸▾●○◉★☆✓✕✦•]+$/u;
  const segmenter = window.Intl?.Segmenter ? new Intl.Segmenter('zh-CN', {granularity: 'grapheme'}) : null;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const unit = value => clamp(value, 0, 1);
  const smooth = value => unit(value) ** 2 * (3 - 2 * unit(value));
  const wave = value => value - Math.floor(value);
  const transparent = color => color === 'transparent' || /^rgba\([^)]*,\s*0\)$/.test(color);

  function intersects(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  function intersection(a, b) {
    return {
      left: Math.max(a.left, b.left), top: Math.max(a.top, b.top),
      right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom)
    };
  }

  function copyVisible(box, clip) {
    if (!intersects(box, clip)) return false;
    const visible = intersection(box, clip);
    return !clip.holes?.some(hole => hole.left <= visible.left && hole.right >= visible.right &&
      hole.top <= visible.top && hole.bottom >= visible.bottom);
  }

  function lowerClip(clip, element, style) {
    if ((style.display === 'inline' && element.localName !== 'svg') || style.display === 'contents' || style.display.startsWith('table-')) return clip;
    if (!clippedOverflow.test(style.overflowX) && !clippedOverflow.test(style.overflowY)) return clip;
    const box = element.getBoundingClientRect();
    return intersection(clip, {
      left: clippedOverflow.test(style.overflowX) ? box.left : clip.left,
      top: clippedOverflow.test(style.overflowY) ? box.top : clip.top,
      right: clippedOverflow.test(style.overflowX) ? box.right : clip.right,
      bottom: clippedOverflow.test(style.overflowY) ? box.bottom : clip.bottom
    });
  }

  function applyTypography(context, style) {
    const variant = style.fontVariantCaps === 'small-caps' ? 'small-caps ' : '';
    context.font = `${style.fontStyle} ${variant}${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.direction = style.direction;
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
    if ('letterSpacing' in context) context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
    if ('wordSpacing' in context) context.wordSpacing = style.wordSpacing === 'normal' ? '0px' : style.wordSpacing;
    if ('fontKerning' in context) context.fontKerning = style.fontKerning;
    if ('fontStretch' in context) context.fontStretch = style.fontStretch;
  }

  function transformed(value, style) {
    if (style.textTransform.includes('uppercase')) return value.toLocaleUpperCase();
    if (style.textTransform.includes('lowercase')) return value.toLocaleLowerCase();
    if (style.textTransform.includes('capitalize')) return value.replace(/(^|\s)(\p{L})/gu, (_, gap, letter) => gap + letter.toLocaleUpperCase());
    return value;
  }

  function horizontalFragments(value, range, visit) {
    let start = 0;
    while (start < value.length) {
      range.setStart(range.startContainer, start);
      range.setEnd(range.startContainer, value.length);
      const remaining = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
      if (!remaining.length) return;
      if (remaining.length === 1) {
        visit(start, value.length, remaining[0]);
        return;
      }
      let low = start + 1;
      let high = value.length;
      const first = remaining[0];
      // A range ending on the next line adds a second strip. Locate that boundary by offsets.
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        range.setEnd(range.startContainer, middle);
        const onLine = [...range.getClientRects()].every(rect =>
          rect.width === 0 || rect.height === 0 || Math.abs(rect.top - first.top) < 1);
        if (onLine) low = middle;
        else high = middle - 1;
      }
      const end = Math.max(start + 1, low);
      const bounds = value.charCodeAt(end) >= 0xdc00 && value.charCodeAt(end) <= 0xdfff ? end + 1 : end;
      visit(start, bounds, first);
      start = bounds;
    }
  }

  function inkGradient(context, style, box, width) {
    const colors = style.backgroundImage.match(/(?:rgba?|hsla?|oklch|color)\([^)]*\)|#[\da-f]{3,8}\b/gi);
    if (!colors?.length) return '#5265a6';
    if (colors.length === 1 || !width) return colors[0];
    const fill = context.createLinearGradient(0, 0, width, box.height * .15);
    colors.forEach((color, index) => fill.addColorStop(index / (colors.length - 1), color));
    return fill;
  }

  function clipCanvas(context, clip) {
    context.beginPath();
    context.rect(clip.left, clip.top, clip.right - clip.left, clip.bottom - clip.top);
    context.clip();
    for (const hole of clip.holes ?? []) {
      const cut = intersection(clip, hole);
      if (cut.right <= cut.left || cut.bottom <= cut.top) continue;
      context.beginPath();
      context.rect(clip.left, clip.top, clip.right - clip.left, clip.bottom - clip.top);
      context.rect(cut.left, cut.top, cut.right - cut.left, cut.bottom - cut.top);
      context.clip('evenodd');
    }
  }

  function paintLine(context, value, box, style, clip, opacity, gradient, turn = false) {
    if (!value || !copyVisible(box, clip)) return false;
    context.save();
    clipCanvas(context, clip);
    applyTypography(context, style);
    const metrics = context.measureText(value);
    if (!metrics.width) {
      context.restore();
      return false;
    }
    const fontSize = parseFloat(style.fontSize);
    const ascent = metrics.fontBoundingBoxAscent ?? fontSize * .81;
    const descent = metrics.fontBoundingBoxDescent ?? fontSize * .19;
    const logicalWidth = turn ? box.height : box.width;
    const logicalHeight = turn ? box.width : box.height;
    const height = Math.max(1, ascent + descent);
    const stretch = clamp(logicalHeight / height, .65, 1.65);
    context.translate(turn ? box.right : box.left, box.top);
    if (turn) context.rotate(Math.PI / 2);
    context.scale(clamp(logicalWidth / metrics.width, .45, 2.4), stretch);
    context.globalAlpha = opacity;
    context.fillStyle = gradient ? inkGradient(context, style, box, metrics.width) : style.webkitTextFillColor || style.color;
    context.fillText(value, 0, ascent + (logicalHeight / stretch - height) / 2);
    context.restore();
    return true;
  }

  function paintHTML(context, node, range, info, runs) {
    const {style, clip, opacity} = info;
    const value = node.data;
    const writingVertical = /^(vertical|sideways)/.test(style.writingMode);
    const gradient = style.backgroundClip.includes('text') && style.backgroundImage !== 'none';
    if (!gradient && transparent(style.webkitTextFillColor || style.color)) return false;
    const fontSize = parseFloat(style.fontSize);
    if (fontSize < 2) return false;
    const collapse = !['pre', 'pre-wrap', 'break-spaces'].includes(style.whiteSpace);
    let painted = false;
    const paint = (start, end, initialBox, turn) => {
      let from = start;
      let to = end;
      if (collapse) {
        while (from < to && asciiSpace.test(value[from])) from++;
        while (to > from && asciiSpace.test(value[to - 1])) to--;
      }
      if (from === to) return;
      let box = initialBox;
      if (!box || from !== start || to !== end) {
        const measure = range.cloneRange();
        measure.setStart(node, from);
        measure.setEnd(node, to);
        box = measure.getBoundingClientRect();
      }
      const raw = value.slice(from, to);
      const text = transformed(collapse ? raw.replace(/[\t\n\f\r ]+/g, ' ') : raw.replace(/\t/g, '    '), style);
      if (paintLine(context, text, box, style, clip, opacity, gradient, turn)) {
        runs.push({box: intersection(box, clip), holes: clip.holes, fontSize});
        painted = true;
      }
    };
    range.selectNodeContents(node);
    if (writingVertical) {
      const graphemes = segmenter?.segment(value) || Array.from(value);
      let offset = 0;
      for (const grapheme of graphemes) {
        const glyph = grapheme.segment ?? grapheme;
        paint(offset, offset + glyph.length, null, style.textOrientation !== 'upright' && /[\p{Script=Latin}\d]/u.test(glyph));
        offset += glyph.length;
      }
    } else {
      horizontalFragments(value, range, (from, to, box) => paint(from, to, box, false));
    }
    return painted && (gradient ? 'gradient' : 'html');
  }

  function paintSVG(context, node, info, runs) {
    const element = node.parentElement;
    const {style, clip, opacity} = info;
    const box = element.getBoundingClientRect();
    if (!copyVisible(box, clip) || !element.getNumberOfChars || !element.getScreenCTM) return false;
    const matrix = element.getScreenCTM();
    const value = transformed(node.data.trim().replace(/[\t\n\f\r ]+/g, ' '), style);
    const count = Math.min(value.length, element.getNumberOfChars());
    const hasFill = style.fill !== 'none' && !transparent(style.fill);
    const hasStroke = style.stroke !== 'none' && parseFloat(style.strokeWidth) > 0 && !transparent(style.stroke);
    if (!matrix || !count || (!hasFill && !hasStroke)) return false;
    context.save();
    clipCanvas(context, clip);
    context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
    applyTypography(context, style);
    context.fillStyle = style.fill.startsWith('url(') ? style.color : style.fill;
    context.strokeStyle = style.stroke.startsWith('url(') ? style.color : style.stroke;
    context.lineWidth = parseFloat(style.strokeWidth) || 1;
    for (let index = 0; index < count;) {
      const glyph = String.fromCodePoint(value.codePointAt(index));
      const point = element.getStartPositionOfChar(index);
      const rotation = element.getRotationOfChar(index);
      context.save();
      context.translate(point.x, point.y);
      if (rotation) context.rotate(rotation * Math.PI / 180);
      if (hasStroke) {
        context.globalAlpha = opacity * Number(style.strokeOpacity);
        context.strokeText(glyph, 0, 0);
      }
      if (hasFill) {
        context.globalAlpha = opacity * Number(style.fillOpacity);
        context.fillText(glyph, 0, 0);
      }
      context.restore();
      index += glyph.length;
    }
    context.restore();
    runs.push({box: intersection(box, clip), holes: clip.holes, fontSize: parseFloat(style.fontSize) * Math.hypot(matrix.a, matrix.b)});
    return 'svg';
  }

  const pixels = value => parseFloat(value) || 0;

  function paintAligned(context, value, style, bounds, info, runs) {
    const fontSize = parseFloat(style.fontSize);
    const height = bounds.bottom - bounds.top;
    const width = bounds.right - bounds.left;
    if (!value || !fontSize || width <= 0 || height <= 0 || !copyVisible(bounds, info.clip)) return false;
    applyTypography(context, style);
    const metrics = context.measureText(value);
    const glyphWidth = Math.min(metrics.width, width);
    const glyphHeight = Math.min(height, (metrics.fontBoundingBoxAscent ?? fontSize * .81) + (metrics.fontBoundingBoxDescent ?? fontSize * .19));
    const align = style.textAlign;
    const factor = align === 'center' ? .5 : align === 'right' || (align === 'end' && style.direction === 'ltr') ||
      (align === 'start' && style.direction === 'rtl') ? 1 : 0;
    const left = bounds.left + (width - glyphWidth) * factor;
    const top = bounds.top + (height - glyphHeight) * .5;
    const box = {left, top, width: glyphWidth, height: glyphHeight, right: left + glyphWidth, bottom: top + glyphHeight};
    const clipped = {...intersection(info.clip, bounds), holes: info.clip.holes};
    if (!paintLine(context, value, box, style, clipped, info.opacity, false)) return false;
    runs.push({box: intersection(box, info.clip), holes: info.clip.holes, fontSize});
    return true;
  }

  function paintControl(context, element, info, runs) {
    if (document.activeElement === element) return false;
    const type = element.type;
    const isSelect = type === 'select-one';
    const isButton = ['button', 'submit', 'reset'].includes(type);
    const isDefaultNumber = type === 'number' && element.value === element.defaultValue;
    const isPlaceholder = !element.value && ['search', 'text', 'tel', 'url', 'email'].includes(type);
    const value = (isSelect ? element.selectedOptions[0]?.label
      : isButton || isDefaultNumber ? element.value : isPlaceholder ? element.placeholder : '')?.trim();
    if (!value) return false;
    const box = element.getBoundingClientRect();
    const control = info.style;
    const style = isPlaceholder ? getComputedStyle(element, '::placeholder') : control;
    const trailing = isSelect && control.appearance !== 'none' ? 16 : 0;
    return paintAligned(context, transformed(value, style), style, {
      left: box.left + pixels(control.borderLeftWidth) + pixels(control.paddingLeft),
      top: box.top + pixels(control.borderTopWidth) + pixels(control.paddingTop),
      right: box.right - pixels(control.borderRightWidth) - pixels(control.paddingRight) - trailing,
      bottom: box.bottom - pixels(control.borderBottomWidth) - pixels(control.paddingBottom)
    }, {...info, opacity: info.opacity * (isPlaceholder ? Number(style.opacity) : 1)}, runs);
  }

  function paintGenerated(context, element, info, runs) {
    const style = getComputedStyle(element, '::after');
    const opacity = info.opacity * Number(style.opacity);
    if (!opacity || style.visibility !== 'visible' || style.position !== 'absolute' || !style.content.startsWith('"')) return false;
    const value = style.content.slice(1, -1);
    if (!value || iconOnly.test(value) || transparent(style.webkitTextFillColor || style.color)) return false;
    const box = element.getBoundingClientRect();
    const innerWidth = pixels(style.width);
    const innerHeight = pixels(style.height);
    if (!innerWidth || !innerHeight) return false;
    const insetLeft = pixels(info.style.borderLeftWidth) + pixels(style.marginLeft);
    const insetTop = pixels(info.style.borderTopWidth) + pixels(style.marginTop);
    const leftInset = pixels(style.borderLeftWidth) + pixels(style.paddingLeft);
    const rightInset = pixels(style.borderRightWidth) + pixels(style.paddingRight);
    const topInset = pixels(style.borderTopWidth) + pixels(style.paddingTop);
    const bottomInset = pixels(style.borderBottomWidth) + pixels(style.paddingBottom);
    const width = style.boxSizing === 'border-box' ? innerWidth - leftInset - rightInset : innerWidth;
    const height = style.boxSizing === 'border-box' ? innerHeight - topInset - bottomInset : innerHeight;
    const left = style.left === 'auto'
      ? box.right - pixels(info.style.borderRightWidth) - pixels(style.right) - width - rightInset
      : box.left + insetLeft + pixels(style.left) + leftInset;
    const top = style.top === 'auto'
      ? box.bottom - pixels(info.style.borderBottomWidth) - pixels(style.bottom) - height - bottomInset
      : box.top + insetTop + pixels(style.top) + topInset;
    return paintAligned(context, transformed(value, style), style, {left, top, right: left + width, bottom: top + height},
      {...info, opacity}, runs);
  }

  function rasterText(context, viewport, layer, runs, generated) {
    const copies = new Map();
    const cache = new WeakMap();
    const range = document.createRange();
    const foreground = [...document.querySelectorAll('#nav, .corp-header, .room-topbar, .mobile-nav[open] nav, .reader-call')]
      .filter(element => {
        const style = getComputedStyle(element);
        return ['sticky', 'fixed', 'absolute'].includes(style.position) && style.visibility === 'visible' && style.display !== 'none';
      })
      .map(element => ({element, box: element.getBoundingClientRect()}))
      .filter(({box}) => intersects(box, viewport));

    function styleFor(element) {
      if (!element || element === document.documentElement) return {clip: viewport, opacity: 1};
      const current = cache.get(element);
      if (current) return current;
      const parent = styleFor(element.parentElement);
      const style = getComputedStyle(element);
      const clip = lowerClip(parent.clip, element, style);
      const info = {style, clip, opacity: parent.opacity * Number(style.opacity)};
      cache.set(element, info);
      return info;
    }

    function visibleStyle(element) {
      const info = styleFor(element);
      if (!info.opacity || info.style.visibility !== 'visible' || info.style.display === 'none' ||
          info.clip.left >= info.clip.right || info.clip.top >= info.clip.bottom) return null;
      // An overlay owns its text surface. Cut it out of the scrolling copy beneath it.
      const index = foreground.findIndex(({element: owner}) => owner.contains(element));
      const owner = foreground[index]?.element;
      const holes = foreground.filter(({element: front}) => front !== owner && !front.contains(element) &&
        (!owner || owner.contains(front))).map(({box}) => box);
      return {...info, clip: {...info.clip, holes}};
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
        if (node === layer || node.matches(protectedContent)) return NodeFilter.FILTER_REJECT;
        if (node.matches('input, select')) {
          const info = visibleStyle(node);
          if (info && paintControl(context, node, info, runs)) copies.set(node, 'control');
          return NodeFilter.FILTER_REJECT;
        }
        if (node.matches(generatedCopy)) {
          const info = visibleStyle(node);
          if (info && paintGenerated(context, node, info, runs)) generated.add(node);
        }
        if (node.namespaceURI === 'http://www.w3.org/2000/svg' || !node.matches(blockContainers)) return NodeFilter.FILTER_SKIP;
        const box = node.getBoundingClientRect();
        if (box.width && box.height && !intersects(box, viewport) && getComputedStyle(node).position !== 'sticky') return NodeFilter.FILTER_REJECT;
        if (node.checkVisibility?.({opacityProperty: true, contentVisibilityAuto: true}) === false && getComputedStyle(node).display !== 'contents') {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_SKIP;
      }
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const value = node.data;
      const element = node.parentElement;
      if (!value.trim() || (iconOnly.test(value) && (element.matches('button, summary, [aria-hidden="true"]') || element.closest('button, summary')))) continue;
      const paintInfo = visibleStyle(element);
      if (!paintInfo) continue;
      const svg = element.namespaceURI === 'http://www.w3.org/2000/svg';
      if (svg && !['text', 'tspan', 'textPath'].includes(element.localName)) continue;
      // Use the existing element's glyph positioning. Painting and clipping occur on a text-only surface.
      const copy = svg ? paintSVG(context, node, paintInfo, runs) : paintHTML(context, node, range, paintInfo, runs);
      if (copy) copies.set(element, copy);
    }
    return copies;
  }

  function findDrips(surface, ratio, runs) {
    const {width, height} = surface.canvas;
    const {data} = surface.getImageData(0, 0, width, height);
    const drips = [];
    const occupied = new Set();
    for (const {box, holes, fontSize} of runs) {
      const left = Math.max(0, Math.floor(box.left * ratio));
      const right = Math.min(width, Math.ceil(box.right * ratio));
      const top = Math.max(0, Math.floor(box.top * ratio));
      const bottom = Math.min(height, Math.ceil(box.bottom * ratio));
      const step = Math.max(5, Math.ceil(fontSize * .35 * ratio));
      const occlusion = holes?.filter(hole => intersects(hole, box));
      for (let start = left; start < right; start += step) {
        const end = Math.min(start + step, right);
        let point;
        // Use the lowest painted part of the stroke as the source of the meniscus.
        for (let y = bottom - 1; y >= top && !point; y--) {
          for (let x = start; x < end; x++) {
            if (occlusion?.length && occlusion.some(hole => x >= hole.left * ratio && x < hole.right * ratio &&
              y >= hole.top * ratio && y < hole.bottom * ratio)) continue;
            const pixel = (y * width + x) * 4;
            if (data[pixel + 3] < 58) continue;
            if (!point || data[pixel + 3] > data[point.pixel + 3]) point = {x, y, pixel};
          }
        }
        if (!point) continue;
        const {x, y, pixel} = point;
        const key = `${Math.round(x / 2)},${Math.round(y / 2)}`;
        if (occupied.has(key)) continue;
        occupied.add(key);
        const chance = wave(Math.sin((x * .173 + y * .419) * 3.771) * 43758.5453);
        const widthInPixels = clamp(fontSize * (.052 + chance * .09), .85, 8.5);
        const quantize = offset => Math.min(255, Math.round(data[pixel + offset] / 16) * 16);
        drips.push({
          x: (x + .5) / ratio, y: (y + .5) / ratio,
          em: fontSize, width: widthInPixels, phase: chance,
          cut: clamp((y - top + 1) / ratio, 1, fontSize),
          length: clamp((5 + fontSize * .58) * (.67 + chance * .87), 7, 76),
          red: quantize(0), green: quantize(1), blue: quantize(2)
        });
      }
    }
    return drips;
  }

  function liquidColors(drips, night) {
    const colors = new Map();
    const ink = night ? [84, 15, 25] : [16, 32, 50];
    const reflectedLight = night ? [190, 93, 100] : [124, 148, 174];
    return drips.map(drip => {
      const key = drip.red * 65536 + drip.green * 256 + drip.blue;
      if (!colors.has(key)) {
        const source = [drip.red, drip.green, drip.blue];
        const bright = (source[0] * .2126 + source[1] * .7152 + source[2] * .0722) > 135;
        const weight = bright ? .54 : .68;
        const tone = bright ? reflectedLight : ink;
        const mixed = source.map((channel, index) => Math.round(channel * (1 - weight) + tone[index] * weight));
        colors.set(key, `rgb(${mixed.join(',')})`);
      }
      return {...drip, ink: colors.get(key)};
    });
  }

  function stretchInk(context, x, y, bottom, width, drift) {
    context.moveTo(x - width * .64, y);
    context.bezierCurveTo(x - width * .68, y + (bottom - y) * .32, x + drift - width * .13, bottom - width, x + drift, bottom);
    context.bezierCurveTo(x + drift + width * .23, bottom, x + width * .33, y + (bottom - y) * .4, x + width * .55, y);
    context.closePath();
  }

  function start(layer) {
    const canvas = document.createElement('canvas');
    canvas.className = 'cm-type-melt__canvas';
    const source = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const surface = source.getContext('2d', {willReadFrequently: true});
    if (!context || !surface) return null;
    layer.append(canvas);

    let ratio = 1;
    let frame = 0;
    let contentTimer = 0;
    let lastDraw = -Infinity;
    let disposed = false;
    let dirty = true;
    let tintedDrips = [];
    let painted = new Map();
    const generated = new Set();
    const began = performance.now();
    const passive = {passive: true};
    const media = window.visualViewport;

    function releaseCopies() {
      for (const element of painted.keys()) element.removeAttribute(hiddenCopy);
      painted.clear();
      for (const element of generated) element.removeAttribute(hiddenAfter);
      generated.clear();
    }

    function capture() {
      releaseCopies();
      const box = canvas.getBoundingClientRect();
      const pixelBudget = Math.sqrt(4_000_000 / Math.max(1, box.width * box.height));
      ratio = Math.min(window.devicePixelRatio || 1, 1.6, pixelBudget);
      const width = Math.max(1, Math.round(box.width * ratio));
      const height = Math.max(1, Math.round(box.height * ratio));
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = source.width = width;
        canvas.height = source.height = height;
      } else {
        surface.setTransform(1, 0, 0, 1, 0, 0);
        surface.clearRect(0, 0, width, height);
      }
      surface.setTransform(ratio, 0, 0, ratio, 0, 0);
      const runs = [];
      painted = rasterText(surface, {left: 0, top: 0, right: box.width, bottom: box.height}, layer, runs, generated);
      const drips = findDrips(surface, ratio, runs);
      tintedDrips = liquidColors(drips, layer.dataset.night === 'true');
      for (const [element, kind] of painted) element.setAttribute(hiddenCopy, kind);
      for (const element of generated) element.setAttribute(hiddenAfter, '');
      dirty = false;
    }

    function draw(now, still, trailsOnly = false) {
      const seconds = Math.max(0, (now - began) / 1000);
      const strength = layer.dataset.intensity === 'deep' ? 1.17 : layer.dataset.night === 'true' ? 1.04 : .94;
      const onset = still ? .68 : smooth((seconds - .05) / .92);
      const soften = still ? 1 : 1 - smooth((seconds - 4.68) / .43) * .55;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (!trailsOnly) {
        context.globalAlpha = 1 - onset * .09 * soften;
        context.drawImage(source, 0, 0);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!trailsOnly) {
        context.globalCompositeOperation = 'destination-out';
        for (const drip of tintedDrips) {
          const release = still ? onset : smooth((seconds - drip.phase * .59) / .97);
          const bite = drip.cut * (.24 + drip.phase * .42) * release;
          context.globalAlpha = .65 * release * soften;
          context.fillRect(drip.x - drip.width * .59, drip.y - bite, drip.width * 1.23, bite + 1);
        }
        context.globalCompositeOperation = 'source-over';
      }
      for (const drip of tintedDrips) {
        const release = still ? onset : smooth((seconds - drip.phase * .58) / 1.08);
        if (release < .07) continue;
        const pulse = still ? .68 : wave(seconds * (.42 + drip.phase * .29) + drip.phase * .81);
        const extent = drip.length * release * strength * soften;
        const attached = extent * (.38 + .42 * smooth(Math.min(pulse * 1.18, 1)));
        const pull = (drip.phase - .5) * Math.min(2.6, drip.em * .12) * release;
        const y = drip.y - Math.min(2, drip.cut * .2);
        context.fillStyle = drip.ink;
        context.globalAlpha = release * (.78 - drip.phase * .16) * soften;
        context.beginPath();
        stretchInk(context, drip.x, y, y + attached, drip.width, pull);
        context.fill();
        const fall = pulse ** 2 * extent;
        if (fall >= 1.25 && drip.phase > .26) {
          context.globalAlpha *= 1 - smooth((pulse - .83) / .17);
          const end = y + attached + fall;
          const radius = Math.max(.53, drip.width * (.31 + .16 * (1 - pulse)));
          context.beginPath();
          context.ellipse(drip.x + pull, end, radius, radius * (1.26 + pulse), -.16, 0, Math.PI * 2);
          context.fill();
        }
      }
      context.globalAlpha = 1;
    }

    function tick(now) {
      frame = 0;
      if (disposed) return;
      if (!layer.isConnected || layer.classList.contains('is-leaving')) {
        releaseCopies();
        return;
      }
      const still = layer.hasAttribute('data-static');
      const recaptured = dirty;
      if (recaptured) capture();
      if (recaptured || still || now - lastDraw >= 23) {
        draw(now, still);
        lastDraw = now;
      }
      if (!still) frame = requestAnimationFrame(tick);
    }

    function queueCapture() {
      dirty = true;
      if (!disposed && !frame) frame = requestAnimationFrame(tick);
    }

    function refresh() {
      if (disposed) return;
      queueCapture();
    }

    const changes = new MutationObserver(records => {
      if (contentTimer || layer.classList.contains('is-leaving')) return;
      if (records.some(({target}) => {
        const element = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
        if (!element || layer.contains(element)) return false;
        if (painted.has(element) || generated.has(element)) return true;
        const box = element.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && box.top < canvas.clientHeight && box.bottom > 0;
      })) {
        contentTimer = setTimeout(() => {
          contentTimer = 0;
          queueCapture();
        }, 140);
      }
    });
    const leaving = new MutationObserver(() => {
      if (layer.classList.contains('is-leaving')) {
        releaseCopies();
        draw(performance.now(), layer.hasAttribute('data-static'), true);
        clearTimeout(contentTimer);
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    changes.observe(document.body, {childList: true, characterData: true, subtree: true});
    leaving.observe(layer, {attributes: true, attributeFilter: ['class']});
    window.addEventListener('resize', queueCapture, passive);
    document.addEventListener('scroll', queueCapture, {capture: true, passive: true});
    media?.addEventListener('resize', queueCapture, passive);
    document.fonts?.addEventListener('loadingdone', queueCapture);

    tick(began);
    return {
      refresh,
      dispose() {
        disposed = true;
        clearTimeout(contentTimer);
        cancelAnimationFrame(frame);
        changes.disconnect();
        leaving.disconnect();
        window.removeEventListener('resize', queueCapture);
        document.removeEventListener('scroll', queueCapture, true);
        media?.removeEventListener('resize', queueCapture);
        document.fonts?.removeEventListener('loadingdone', queueCapture);
        releaseCopies();
        canvas.remove();
      }
    };
  }

  window.CMTypeMelt = {start};
})();
