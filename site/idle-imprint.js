(() => {
  'use strict';

  const film = 'main .film-screen, main .door-shot, main #roomPhoto, .record-main > img, main .night-img > img, main .cor-img > img, main .sv-picture img';
  const paper = 'main .receipt, main .book-sheet, main .shift-record, main .paper-sheet, main .station-paperwork, main .ticket, main .paper-object, main .paper-note';
  const prose = 'main .paper-lines > li, main .rules li, main p, main dd, main h1, main h2, main h3';
  const excluded = '[hidden], [inert], dialog, .cm-incident-local, [contenteditable], #stationConsole, [aria-live], a, button, summary';
  const scriptAssets = new URL('assets/', document.currentScript.src);
  const defaults = {'carbon-hand': 7800, 'type-sink': 8200, 'redaction-return': 7600, 'signal-backfeed': 8800};

  const clamp = (n, lower = 0, upper = 1) => Math.max(lower, Math.min(upper, n));
  const ramp = (phase, low, high) => {
    const x = clamp((phase - low) / (high - low));
    return x * x * (3 - 2 * x);
  };
  const isLate = state => state.night || state.intensity === 'night' || state.intensity === 'deep';

  function el(className, parent, copy) {
    const node = document.createElement('div');
    node.className = 'cm-idle-' + className;
    if (copy) node.textContent = copy;
    parent.append(node);
    return node;
  }

  function boxAt(node, box) {
    Object.assign(node.style, {left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px'});
  }

  function region(source) {
    if (!source.isConnected || source.closest(excluded) ||
        source.checkVisibility?.({opacityProperty: true, visibilityProperty: true}) === false) return null;
    const {left, top, right, bottom} = source.getBoundingClientRect();
    const l = Math.max(2, left);
    const t = Math.max(60, top);
    const r = Math.min(innerWidth - 2, right);
    const b = Math.min(innerHeight - 6, bottom);
    return {left: l, top: t, right: r, bottom: b, width: r - l, height: b - t};
  }

  function pick(selector, score) {
    let chosen;
    for (const source of document.querySelectorAll(selector)) {
      if (source.closest(excluded)) continue;
      const box = region(source);
      const rank = box && score(source, box);
      if (rank > (chosen?.rank ?? 0)) chosen = {source, box, rank};
    }
    return chosen;
  }

  function stock(source) {
    const ink = getComputedStyle(source).color;
    for (let host = source; host; host = host.parentElement) {
      const color = getComputedStyle(host).backgroundColor;
      if (/^rgb\(/.test(color) || /^color\(/.test(color)) return color;
    }
    const channels = ink.match(/[\d.]+/g)?.map(Number) || [];
    return channels.slice(0, 3).reduce((sum, value) => sum + value, 0) > 400 ? 'rgb(22, 27, 28)' : 'rgb(233, 233, 223)';
  }

  function visibleLines(source) {
    const walk = document.createTreeWalker(source, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const rows = [];
    let offset = 0;
    for (let item = walk.nextNode(); item && offset < 232; item = walk.nextNode()) {
      if (!item.textContent.trim() || item.parentElement.closest(excluded)) continue;
      const style = getComputedStyle(item.parentElement);
      if (style.visibility !== 'visible' || style.opacity === '0') continue;
      let index = 0;
      for (const char of item.textContent) {
        range.setStart(item, index);
        index += char.length;
        range.setEnd(item, index);
        const rect = range.getBoundingClientRect();
        if (++offset > 232) break;
        if (!rect.width || !rect.height || rect.left < 1 || rect.right > innerWidth - 1 ||
            rect.top < 58 || rect.bottom > innerHeight - 12) continue;
        const center = (rect.top + rect.bottom) / 2;
        let row = rows.find(other => Math.abs(other.center - center) < Math.max(rect.height * .32, 4));
        if (!row) {
          row = {center, glyphs: []};
          rows.push(row);
        }
        row.glyphs.push({char, rect, style});
      }
    }
    return rows.sort((a, b) => a.center - b.center).flatMap(({glyphs}) => {
      while (glyphs[0] && !glyphs[0].char.trim()) glyphs.shift();
      while (glyphs.at(-1) && !glyphs.at(-1).char.trim()) glyphs.pop();
      if (!glyphs.length) return [];
      return [makeLine(glyphs)];
    });
  }

  function makeLine(glyphs) {
    const rects = glyphs.map(glyph => glyph.rect);
    return {
      glyphs,
      text: glyphs.map(glyph => glyph.char).join(''),
      left: Math.min(...rects.map(rect => rect.left)), right: Math.max(...rects.map(rect => rect.right)),
      top: Math.min(...rects.map(rect => rect.top)), bottom: Math.max(...rects.map(rect => rect.bottom)),
      style: glyphs[0].style
    };
  }

  function typography(node, line) {
    for (const property of ['font-family', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'text-transform']) {
      node.style.setProperty(property, line.style.getPropertyValue(property));
    }
  }

  function findText(effect) {
    const candidates = [];
    for (const source of document.querySelectorAll(prose)) {
      const box = region(source);
      if (!box || box.width < 125 || box.height < 17 || source.textContent.trim().length < 12 ||
          source.matches('.kicker, .eyebrow, .overline, .eyeline, .micro, .timecode, .book-origin')) continue;
      if (effect === 'type-sink') {
        const bounds = source.getBoundingClientRect();
        if (bounds.top < 62 || bounds.bottom > innerHeight - 14 || source.textContent.trim().length > 210) continue;
      }
      const distance = Math.abs((box.top + box.bottom) / 2 - innerHeight * .49);
      const rank = 1200 - distance * 1.5 + (source.matches('p, dd, li') ? 100 : 0) +
        Math.min(source.textContent.trim().length, 95) * 1.7;
      candidates.push({source, rank});
    }
    candidates.sort((a, b) => b.rank - a.rank);
    let excerpt;
    for (const {source} of candidates.slice(0, 12)) {
      const lines = visibleLines(source);
      if (effect === 'type-sink') {
        const minimum = lines.length > 1 ? 10 : 17;
        if (lines.length <= 9 && lines.some(line => line.glyphs.length >= minimum && line.right - line.left > 115)) {
          return {source, lines};
        }
        continue;
      }
      const selection = redactionLine(lines);
      if (selection?.complete) return {source, line: selection.line};
      if (!excerpt && selection) excerpt = {source, line: selection.line};
    }
    return excerpt;
  }

  function redactionLine(lines) {
    const stop = /[。！？；.!?;]/;
    let excerpt;
    let atStart = true;
    for (const line of lines) {
      const glyphs = line.glyphs;
      let begin = atStart ? 0 : -1;
      atStart = stop.test(glyphs.at(-1).char);
      if (line.bottom + 33 > innerHeight || line.right - line.left <= 115) continue;
      for (let i = 0; i < glyphs.length; i++) {
        if (!stop.test(glyphs[i].char)) continue;
        if (begin >= 0 && i - begin >= 7) {
          const statement = makeLine(glyphs.slice(begin, i + 1));
          if (statement.right - statement.left > 100) return {line: statement, complete: true};
        }
        begin = i + 1;
      }
      if (!excerpt) excerpt = line;
    }
    if (excerpt) return {line: excerpt, complete: false};
  }

  const fingerShapes = [
    // Tip, proximal joint and the heel pull toward the edge of the actual sheet.
    {path: [[56, 71], [58, 59], [78, 52], [113, 56], [150, 67], [192, 96]], folds: [[[50, 66], [56, 58], [68, 57]], [[86, 52], [85, 62], [88, 71]]], width: 5.6},
    {path: [[64, 43], [71, 31], [91, 28], [122, 33], [153, 50], [186, 83]], folds: [[[63, 43], [69, 36], [80, 36]], [[95, 28], [95, 39], [92, 46]]], width: 6.4},
    {path: [[97, 30], [102, 18], [121, 17], [143, 28], [167, 49], [190, 76]], folds: [[[96, 28], [105, 23], [115, 25]], [[124, 20], [124, 27], [119, 34]]], width: 5.9},
    {path: [[131, 35], [137, 25], [152, 26], [168, 39], [182, 58], [194, 82]], folds: [[[130, 35], [139, 32], [146, 35]], [[153, 29], [150, 40], [146, 44]]], width: 4.8},
    {path: [[88, 111], [96, 118], [110, 113], [132, 102], [153, 101], [184, 119]], folds: [[[87, 115], [94, 109], [102, 109]], [[112, 106], [115, 117], [122, 121]]], width: 8.1}
  ];
  const stressFolds = [
    [[69, 20], [99, 14], [129, 17], [154, 25], [199, 51]],
    [[45, 69], [56, 87], [80, 89], [108, 82], [156, 89], [201, 120]],
    [[199, 129], [177, 101], [155, 77], [122, 56], [107, 41]],
    [[53, 119], [101, 128], [140, 127], [173, 136], [201, 145]],
    [[159, 15], [174, 30], [187, 54], [200, 63]]
  ];

  function distanceTo(path, x, y) {
    let least = Infinity;
    for (let i = 1; i < path.length; i++) {
      const [x0, y0] = path[i - 1];
      const [x1, y1] = path[i];
      const dx = x1 - x0;
      const dy = y1 - y0;
      const t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy));
      least = Math.min(least, (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2);
    }
    return least;
  }

  function* pressureMaps(width, height) {
    const ridge = (d, sigma) => Math.exp(-d / sigma);
    const heightAt = [...fingerShapes.map(({path, folds, width}) => (x, y) => {
      const [tipX, tipY] = path[0];
      const tip = ridge((x - tipX) ** 2 * .76 + (y - tipY) ** 2, width ** 2 * 1.6);
      const grip = ridge(distanceTo(path, x, y), width ** 2 * 1.5);
      const fade = clamp((180 - x) / 62, .16, 1);
      const nail = folds.reduce((depth, fold) => depth + ridge(distanceTo(fold, x, y), 1.65), 0);
      return (tip * 1.05 + grip * .47 - nail * .36) * fade;
    }), (x, y) => {
      const pull = ridge(((x - 167) / 2.1) ** 2 + (y - 90) ** 2, 760) * .97;
      const creases = stressFolds.reduce((depth, fold) => {
        const d = distanceTo(fold, x, y);
        return depth + ridge(d, 18) * .28 - ridge(d, 1.45) * .47;
      }, 0);
      return pull + creases * ramp(x, 30, 84) * (1 - ramp(x, 178, 200));
    }];

    const stride = width + 2;
    const relief = new Float32Array(stride * (height + 2));
    for (const sample of heightAt) {
      const light = new Float32Array(width * height);
      for (let iy = 0; iy < height + 2; iy++) {
        for (let ix = 0; ix < width + 2; ix++) {
          relief[iy * stride + ix] = sample((ix - 1) * 200 / width, (iy - 1) * 144 / height);
        }
      }
      for (let iy = 0; iy < height; iy++) {
        const y = iy * 144 / height;
        for (let ix = 0; ix < width; ix++) {
          const x = ix * 200 / width;
          const center = (iy + 1) * stride + ix + 1;
          const slopes = relief[center - stride - 1] - relief[center + stride + 1];
          const edge = ramp(x, 8, 38) * (1 - ramp(x, 187, 199)) * ramp(y, 2, 13) * (1 - ramp(y, 133, 144));
          light[iy * width + ix] = (slopes * 1.13 - relief[center] * .09) * edge;
        }
      }
      yield light;
    }
  }

  function paperBox(source) {
    const box = region(source);
    if (!box || box.width < 145 || box.height < 115) return null;
    const transformed = getComputedStyle(source).transform !== 'none';
    const inset = transformed ? 14 : 4;
    const width = Math.min(box.width - inset * 2, 550, (box.height - inset * 2) * 2);
    const height = Math.min(box.height - inset * 2, width * .72);
    return {
      left: box.right - width - inset,
      top: box.top + clamp((box.height - height) * .6, inset, box.height - height - inset),
      width, height
    };
  }

  function carbon(root, chosen, state) {
    const canvas = document.createElement('canvas');
    canvas.className = 'cm-idle-carbon';
    const w = canvas.width = 166;
    const h = canvas.height = 120;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    boxAt(canvas, paperBox(chosen.source));
    root.append(canvas);

    const [red, green, blue] = stock(chosen.source).match(/[\d.]+/g)?.map(Number) || [];
    const dark = red + green + blue < 350;
    const buildPressure = pressureMaps(w, h);
    const maps = [];
    const frameData = ctx.createImageData(w, h);
    const {data} = frameData;
    const start = performance.now();
    const duration = state.life || defaults['carbon-hand'];
    const offsets = [.10, .15, .21, .31, .45];
    const highlight = dark ? [203, 187, 153] : [255, 253, 240];
    const nightShadow = [31, 17, 20];
    const dayShadow = [68, 54, 39];
    let finish = state;
    let frame;
    let last = -Infinity;
    const mapCount = fingerShapes.length + 1;

    function paint(phase) {
      const night = isLate(finish);
      const strength = finish.intensity === 'deep' ? 1.04 : night ? .86 : .68;
      const shadow = night ? nightShadow : dayShadow;
      const tremor = phase > .58 ? (Math.sin(phase * 145) * .5 + .5) * .2 : 0;
      const fingers = offsets.map((delay, index) => {
        const curl = ramp(phase, delay, delay + .12) * (1 - .44 * ramp(phase, .64 + index * .025, .73 + index * .018));
        const lurch = ramp(phase, .76 - index * .019, .81 + index * .004);
        return (curl + (lurch + tremor) * (night ? .59 : .26)) * (1 - ramp(phase, .89, .97));
      });
      const tension = ramp(phase, .28, .60) * (1 - ramp(phase, .88, .96));
      for (let i = 0; i < w * h; i++) {
        const pressure = maps[0][i] * fingers[0] + maps[1][i] * fingers[1] + maps[2][i] * fingers[2] +
          maps[3][i] * fingers[3] + maps[4][i] * fingers[4] + maps[5][i] * tension;
        const tone = pressure > 0 ? highlight : shadow;
        const grain = .78 + ((i * 87 + Math.floor(i / w) * 37) % 29) / 69;
        const place = i * 4;
        data[place] = tone[0];
        data[place + 1] = tone[1];
        data[place + 2] = tone[2];
        data[place + 3] = Math.min(245, Math.abs(pressure) * 403 * grain * strength);
      }
      ctx.putImageData(frameData, 0, 0);
    }

    function tick(now) {
      frame = undefined;
      if (maps.length < mapCount) {
        maps.push(buildPressure.next().value);
        if (maps.length < mapCount) {
          frame = requestAnimationFrame(tick);
          return;
        }
        buildPressure.return();
      }
      if (finish.reduced) {
        paint(.82);
        return;
      }
      if (now - last >= 40) {
        paint(clamp((now - start) / duration));
        last = now;
      }
      if (now - start < duration) frame = requestAnimationFrame(tick);
    }

    function motion() {
      if (finish.reduced && maps.length === mapCount) {
        cancelAnimationFrame(frame);
        frame = undefined;
        paint(.82);
      } else if (frame === undefined && performance.now() - start < duration) frame = requestAnimationFrame(tick);
    }

    motion();
    return {
      dispose() {
        cancelAnimationFrame(frame);
        buildPressure.return();
        maps.length = 0;
        canvas.width = canvas.height = 0;
      },
      refresh(current) {
        finish = current;
        const box = paperBox(chosen.source);
        canvas.hidden = !box;
        if (box) boxAt(canvas, box);
        motion();
      }
    };
  }

  function locateText(source, root) {
    const current = source.isConnected && !source.closest(excluded);
    root.hidden = !current;
    if (!current) return null;
    const lines = visibleLines(source);
    if (!lines.length) root.hidden = true;
    return lines;
  }

  function typeSink(root, chosen) {
    const pit = el('shaft', root);
    pit.style.setProperty('--idle-stock', stock(chosen.source));
    const floor = el('shaft-floor', pit);
    for (const side of ['top', 'left', 'bottom', 'right']) el('shaft-wall cm-idle-shaft-wall--' + side, pit);
    el('shaft-lip', pit);
    const approaching = el('shaft-return', pit);
    const place = lines => {
      if (!lines?.length) return;
      const left = Math.max(3, Math.min(...lines.map(line => line.left)) - 8);
      const right = Math.min(innerWidth - 4, Math.max(...lines.map(line => line.right)) + 13);
      const lastBottom = Math.max(...lines.map(line => line.bottom));
      const rim = clamp((lastBottom - lines[0].top) * .14, 8, 26);
      const top = Math.max(52, lines[0].top - rim);
      const depth = lines.length === 1 ? Math.min(19, (innerHeight - lines[0].bottom) / 4) : 5;
      const bottom = Math.min(innerHeight - 3, lastBottom + depth + rim);
      boxAt(pit, {left, top, width: right - left, height: bottom - top});
      floor.replaceChildren();
      lines.forEach((line, index) => {
        const copy = el('shaft-line', floor, line.text);
        typography(copy, line);
        copy.style.left = line.left - left + 'px';
        copy.style.top = line.top - top + 'px';
        copy.style.lineHeight = line.bottom - line.top + 'px';
        copy.style.setProperty('--idle-sink-x', ((left + right - line.left - line.right) / 2) + 'px');
        copy.style.setProperty('--idle-sink-y', ((top + bottom - line.top - line.bottom) / 2) + 'px');
        copy.style.setProperty('--idle-sink-offset', index * .026);
      });
      const nearest = lines.reduce((best, line) => line.right - line.left > best.right - best.left ? line : best);
      approaching.textContent = nearest.text;
      typography(approaching, nearest);
    };
    place(chosen.lines);
    return {refresh() { place(locateText(chosen.source, root)); }};
  }

  function redaction(root, chosen) {
    const scene = el('redaction', root);
    const carbon = el('redaction-strip', scene);
    el('redaction-edge', carbon);
    const reverse = el('redaction-reverse', scene);
    const returned = el('redaction-returned', reverse);
    el('redaction-cursor cm-idle-redaction-cursor--near', reverse);
    el('redaction-cursor cm-idle-redaction-cursor--far', reverse);
    const place = line => {
      if (!line) return;
      const inkHeight = line.bottom - line.top;
      const width = line.right - line.left + 8;
      boxAt(scene, {left: line.left - 4, top: line.top - 2, width, height: inkHeight + 4});
      scene.style.setProperty('--idle-glyphs', line.glyphs.length);
      scene.style.setProperty('--idle-ink-height', inkHeight + 'px');
      returned.replaceChildren();
      typography(returned, line);
      for (const glyph of line.glyphs) {
        const mark = document.createElement('span');
        mark.textContent = glyph.char;
        mark.style.left = glyph.rect.left - line.left + 4 + 'px';
        returned.append(mark);
      }
    };
    place(chosen.line);
    return {
      refresh() {
        const lines = locateText(chosen.source, root);
        const current = lines && redactionLine(lines)?.line;
        root.hidden = !current;
        place(current);
      }
    };
  }

  function signalPhoto(source) {
    if (source instanceof HTMLImageElement) return source.complete && source.naturalWidth ? source : null;
    return [...source.querySelectorAll('img')].filter(img => img.complete && img.naturalWidth &&
      img.checkVisibility?.({visibilityProperty: true, opacityProperty: true}) !== false)
      .sort((a, b) => Number(getComputedStyle(b).opacity) - Number(getComputedStyle(a).opacity))[0];
  }

  function signal(root, chosen, state) {
    const sourceImage = signalPhoto(chosen.source);
    if (!sourceImage) return null;
    const viewport = el('signal-window', root);
    const roll = el('signal-roll', viewport);
    const before = document.createElement('img');
    before.alt = '';
    before.src = sourceImage.currentSrc;
    const currentStyle = getComputedStyle(sourceImage);
    before.style.objectFit = currentStyle.objectFit;
    before.style.objectPosition = currentStyle.objectPosition;
    roll.append(before);

    const feed = el('signal-feed', roll);
    const room = document.createElement('img');
    room.alt = '';
    const setFeed = current => {
      const image = new URL(isLate(current) ? 'workstation-after.webp' : 'office.jpg', scriptAssets).href;
      if (room.src !== image) room.src = image;
    };
    setFeed(state);
    feed.append(room);
    el('signal-first-light', feed);
    el('signal-second-light', feed);
    const desk = el('signal-desk', feed);
    const terminal = el('signal-terminal', desk);
    const screen = el('signal-screen', terminal);
    const desktop = el('signal-desktop', screen);
    const nav = [...document.querySelectorAll('header a')].map(link => link.textContent.trim()).filter(Boolean).slice(0, 3);
    el('signal-nav', desktop, nav.join('  ·  ') || document.title);
    const title = pick('main h1, main h2', (item, box) => box.width > 100 && box.height > 17 ?
      700 - Math.abs(box.top - chosen.box.top) : 0);
    const terminalCopy = el('signal-heading', desktop, title?.source.innerText || document.title);
    terminalCopy.style.color = getComputedStyle(title?.source || document.body).color;
    const mainStock = stock(title?.source || document.body);
    desktop.style.backgroundColor = mainStock;
    const mini = document.createElement('img');
    mini.alt = '';
    mini.src = sourceImage.currentSrc;
    desktop.append(mini);
    el('signal-reflected-light', screen);
    el('signal-camera-limit', viewport);
    el('signal-spill', root);
    const foreground = el('signal-foreground', root);
    const place = () => {
      const box = region(chosen.source);
      root.hidden = !box || box.width < 230 || box.height < 130;
      if (root.hidden) return;
      boxAt(viewport, box);
      const photoBox = sourceImage.getBoundingClientRect();
      boxAt(before, {left: photoBox.left - box.left, top: photoBox.top - box.top, width: photoBox.width, height: photoBox.height});
      const sourceX = box.left + box.width * .79;
      const sourceY = box.top + box.height * .62;
      const terminalX = clamp(box.left + box.width * .89, innerWidth * .15, innerWidth * .86);
      const run = terminalX - sourceX;
      const fall = innerHeight + 70 - sourceY;
      root.style.setProperty('--idle-signal-x', sourceX + 'px');
      root.style.setProperty('--idle-signal-y', sourceY + 'px');
      root.style.setProperty('--idle-beam-length', Math.hypot(run, fall) + 'px');
      root.style.setProperty('--idle-beam-tilt', -Math.atan2(run, fall) + 'rad');
      foreground.style.left = terminalX + 'px';
    };
    place();
    return {refresh(current) { setFeed(current); place(); }};
  }

  function find(effect) {
    if (effect === 'carbon-hand') return pick(paper, (source, box) =>
      paperBox(source) ? box.width * Math.min(box.height, 270) * (source.matches('.receipt, .book-sheet, .shift-record') ? 3 : 1) : 0);
    if (effect === 'signal-backfeed') return pick(film, (source, box) =>
      box.width >= 235 && box.height >= 144 && signalPhoto(source) ? box.width * box.height : 0);
    return findText(effect);
  }

  function start(layer, effect, state = {}) {
    if (!Object.hasOwn(defaults, effect)) return null;
    const chosen = find(effect);
    if (!chosen) return null;
    const root = el('imprint', layer);
    root.setAttribute('aria-hidden', 'true');
    root.inert = true;
    if (!Object.hasOwn(state, 'reduced')) state = {...state, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches};
    const setEdition = current => {
      root.dataset.edition = current.intensity === 'deep' ? 'deep' : isLate(current) ? 'night' : 'day';
      root.toggleAttribute('data-still', Boolean(current.reduced));
    };
    setEdition(state);
    root.style.setProperty('--idle-life', (state.life || defaults[effect]) + 'ms');
    const render = {'carbon-hand': carbon, 'type-sink': typeSink, 'redaction-return': redaction, 'signal-backfeed': signal}[effect];
    const artwork = render(root, chosen, state);
    if (!artwork) {
      root.remove();
      return null;
    }
    return {
      refresh(current = state) {
        setEdition(current);
        artwork.refresh?.(current);
      },
      dispose() {
        artwork.dispose?.();
        root.remove();
      }
    };
  }

  window.CMIdleImprint = {start};
})();
