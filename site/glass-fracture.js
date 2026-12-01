(() => {
  'use strict';

  const turn = Math.PI * 2;
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (from, to, amount) => from + (to - from) * amount;
  const between = (from, to, amount) => ({x: mix(from.x, to.x, amount), y: mix(from.y, to.y, amount)});
  const distance = (from, to) => Math.hypot(to.x - from.x, to.y - from.y);
  const step = (from, angle, length) => ({x: from.x + Math.cos(angle) * length, y: from.y + Math.sin(angle) * length});
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new WeakMap();

  function sampleImpact(random = Math.random) {
    return Object.freeze({x: .25 + .5 * random(), y: .25 + .5 * random(), seed: Math.floor(random() * 2 ** 32)});
  }

  function seeded(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 2 ** 32;
    };
  }

  function boundary(from, angle, width, height) {
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const toVertical = ((x < 0 ? 0 : width) - from.x) / x;
    const toHorizontal = ((y < 0 ? 0 : height) - from.y) / y;
    return Math.min(toVertical, toHorizontal);
  }

  function trace(points, width, light, start, span) {
    const marks = [0];
    for (let index = 1; index < points.length; index++) {
      marks.push(marks.at(-1) + distance(points[index - 1], points[index]));
    }
    return {points, marks, width, light, start, span, length: marks.at(-1)};
  }

  function pointAlong(line, length) {
    if (length >= line.length) return line.points.at(-1);
    const index = line.marks.findIndex(mark => mark > length);
    return between(line.points[index - 1], line.points[index], (length - line.marks[index - 1]) / (line.marks[index] - line.marks[index - 1]));
  }

  function perimeter(point, width, height) {
    const edges = [point.y, width - point.x, height - point.y, point.x];
    const edge = edges.indexOf(Math.min(...edges));
    return [point.x, width + point.y, width * 2 + height - point.x, (width + height) * 2 - point.y][edge];
  }

  function paneSectors(rays, width, height) {
    const perimeterLength = (width + height) * 2;
    const corners = [{x: 0, y: 0}, {x: width, y: 0}, {x: width, y: height}, {x: 0, y: height}];
    const positions = [0, width, width + height, width * 2 + height];
    return rays.map((ray, index) => {
      const next = rays[(index + 1) % rays.length];
      const start = perimeter(ray.points.at(-1), width, height);
      const end = perimeter(next.points.at(-1), width, height);
      const span = (end - start + perimeterLength) % perimeterLength;
      const edge = corners.map((point, corner) => ({point, gap: (positions[corner] - start + perimeterLength) % perimeterLength}));
      const intermediate = edge.filter(({gap}) => gap > 0 && gap < span).sort((first, second) => first.gap - second.gap).map(({point}) => point);
      return [...ray.points, ...intermediate, ...next.points.slice(1).reverse()];
    });
  }

  function model(impact, width, height, variant) {
    const random = seeded(impact.seed);
    const range = (from, to) => mix(from, to, random());
    const pane = variant === 'case';
    const center = {x: impact.x * width, y: impact.y * height};
    const size = Math.min(width, height);
    const rotation = random() * turn;

    function ray(from, angle, length, count, bend) {
      const points = [from];
      let wander = 0;
      for (let index = 1; index < count; index++) {
        const fraction = (index + range(-.24, .24)) / count;
        wander = Math.max(-1, Math.min(1, wander * .41 + range(-.83, .83)));
        const drift = wander * length * bend * Math.sin(fraction * Math.PI) * (.44 + fraction * .41);
        const point = step(step(from, angle, fraction * length), angle + Math.PI / 2, drift);
        points.push({x: Math.max(0, Math.min(width, point.x)), y: Math.max(0, Math.min(height, point.y))});
      }
      points.push(step(from, angle, length));
      return points;
    }

    const primaryCount = pane ? 4 : 9;
    const primary = Array.from({length: primaryCount}, (_, index) => {
      const angle = rotation + (index + range(-.32, .32)) / primaryCount * turn;
      const edge = boundary(center, angle, width, height);
      const length = edge * (pane || index % 3 === 0 ? 1 : range(.59, .98));
      const line = trace(ray(center, angle, length, Math.max(4, Math.min(12, Math.round(length / size * 14))), .128),
        range(1.04, 1.66), range(.72, .98), range(.018, .16), range(.29, .54));
      return {...line, angle};
    });

    const shortCount = pane ? primaryCount : 5;
    const spokes = primary.map((line, index) => {
      const next = primary[(index + 1) % primary.length];
      const angle = line.angle + ((next.angle - line.angle + turn) % turn) * range(.21, .76);
      return {angle, length: Math.min(boundary(center, angle, width, height) * .84, size * range(.2, .52))};
    }).slice(0, shortCount).map(({angle, length}) => ({...trace(ray(center, angle, length, pane ? 5 : 6, .24), range(.59, 1.02),
      range(.52, .86), range(.04, .16), range(.25, .42)), angle}));
    if (pane) {
      for (let index = 0; index < 3; index++) {
        const angle = primary[index].angle + .18 + range(.04, .17);
        const length = Math.min(boundary(center, angle, width, height) * .72, size * range(.12, .28));
        spokes.push({...trace(ray(center, angle, length, 4, .31), range(.52, .78), range(.58, .84), range(.08, .16), .38), angle});
      }
    }

    const forks = [];
    for (const line of [...primary, ...spokes]) {
      const count = primary.includes(line) ? 2 : 1;
      for (let index = 0; index < count; index++) {
        const fork = line.length * range(.19 + index * .32, .43 + index * .32);
        const origin = pointAlong(line, fork);
        const angle = line.angle + (index % 2 ? -1 : 1) * (random() < .72 ? 1 : -1) * range(.33, .91);
        const length = Math.min(boundary(origin, angle, width, height) * .94, size * range(.085, .27));
        const start = line.start + line.span * fork / line.length + range(.015, .1);
        const branch = trace(ray(origin, angle, length, 4, .26), range(.53, .98), range(.42, .82), start, range(.18, .32));
        forks.push(branch);
        if (length > size * .16 && random() < .4) {
          const offshoot = pointAlong(branch, length * range(.34, .61));
          const direction = angle + range(-.83, .62);
          const reach = Math.min(boundary(offshoot, direction, width, height) * .85, length * range(.25, .55));
          forks.push(trace(ray(offshoot, direction, reach, 3, .35), .49, range(.34, .6), start + .13, .24));
        }
      }
    }

    const rings = [];
    const faces = [];
    const radiants = [...primary, ...spokes].sort((first, second) => first.angle - second.angle);
    for (const [band, radius] of [.034, .076, .168, .295].entries()) {
      const nodes = radiants.map(line => ({line, at: size * radius * range(.69, 1.36)}));
      for (const [index, from] of nodes.entries()) {
        const to = nodes[(index + 1) % nodes.length];
        if (random() < [.08, .18, .31, .62][band] || from.at > from.line.length * .85 || to.at > to.line.length * .85) continue;
        const a = pointAlong(from.line, from.at);
        const b = pointAlong(to.line, to.at);
        const mid = between(between(a, b, range(.35, .65)), center, range(-.25, .12));
        const start = Math.max(from.line.start + from.line.span * from.at / from.line.length,
          to.line.start + to.line.span * to.at / to.line.length) + range(.06, .16) + band * .016;
        rings.push(trace([a, mid, b], range(.54, .83), range(.46, .83), start, range(.14, .24)));
        if ((band === 1 || band === 2) && random() < .61) {
          const far = pointAlong(to.line, Math.min(to.at * range(1.35, 2.3), to.line.length * .9));
          faces.push({points: [a, mid, b, far, between(a, far, range(.2, .7))], start, light: range(.07, .22)});
        }
      }
    }

    const chips = Array.from({length: pane ? 21 : 34}, () => {
      const angle = random() * turn;
      const scatter = random();
      const size = range(.7, pane ? 3.1 : 4.8);
      const start = range(.09, .37);
      const reach = range(4, 12) + scatter * scatter * (pane ? 41 : 82);
      return {angle, size, start, reach, spin: range(-4, 5), fall: range(1, pane ? 12 : 32), light: range(.2, .89), loose: random() < .62};
    });

    return {center, size, cracks: [...primary, ...spokes, ...forks, ...rings], faces, chips,
      sectors: pane ? paneSectors(primary, width, height) : []};
  }

  function outline(context, points) {
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    for (const point of points.slice(1)) context.lineTo(point.x, point.y);
    context.closePath();
  }

  function paintCrack(context, crack, progress, strength, lineScale) {
    const {points, marks, length, light} = crack;
    const time = clamp((progress - crack.start) / crack.span);
    const front = length * (1 - (1 - time) ** 2.1);
    for (let index = 1; index < points.length && marks[index - 1] < front; index++) {
      const begin = points[index - 1];
      const end = points[index];
      const segment = marks[index] - marks[index - 1];
      if (segment < .04) continue;
      const tip = front >= marks[index] ? end : between(begin, end, (front - marks[index - 1]) / segment);
      const taper = mix(1.07, .43, marks[index - 1] / length);
      const width = crack.width * taper * lineScale;
      const pitch = (end.x - begin.x) / segment;
      const fall = (end.y - begin.y) / segment;
      const flair = .72 + (index * 13 % 7) * .064;

      context.beginPath();
      context.moveTo(begin.x, begin.y);
      context.lineTo(tip.x, tip.y);
      context.lineWidth = width * 2.16;
      context.strokeStyle = `rgba(5,18,24,${strength * light * flair * .81})`;
      context.stroke();

      const lip = width * .55;
      context.beginPath();
      context.moveTo(begin.x - fall * lip, begin.y + pitch * lip);
      context.lineTo(tip.x - fall * lip, tip.y + pitch * lip);
      context.lineWidth = width * .83;
      context.strokeStyle = `rgba(222,247,245,${strength * light * flair})`;
      context.stroke();

      context.beginPath();
      context.moveTo(begin.x + fall * lip, begin.y - pitch * lip);
      context.lineTo(tip.x + fall * lip, tip.y - pitch * lip);
      context.lineWidth = width * .44;
      context.strokeStyle = `rgba(122,178,189,${strength * light * .57})`;
      context.stroke();
    }
  }

  function paint(context, scene, progress, variant) {
    if (progress <= 0) return;
    const {center, chips, cracks, faces, size} = scene;
    const pane = variant === 'case';
    const strength = variant === 'ambient' ? .83 : 1;
    const lineScale = pane ? .91 : Math.max(.86, Math.min(1.26, Math.sqrt(size / 610)));
    const halo = Math.max(pane ? 13 : 22, size * .053);
    const glare = context.createRadialGradient(center.x, center.y, 0, center.x, center.y, halo);
    const flare = Math.sin(Math.PI * clamp(progress / .29)) * .2;
    glare.addColorStop(0, `rgba(228,250,242,${(.28 + flare) * strength})`);
    glare.addColorStop(.21, `rgba(149,207,217,${(.1 + flare * .4) * strength})`);
    glare.addColorStop(1, 'rgba(36,69,88,0)');
    context.fillStyle = glare;
    context.fillRect(center.x - halo, center.y - halo, halo * 2, halo * 2);

    for (const face of faces) {
      const settle = clamp((progress - face.start - .12) / .43);
      if (!settle) continue;
      const [first, , ridge, end] = face.points;
      const reflection = context.createLinearGradient(first.x, first.y, end.x, end.y);
      reflection.addColorStop(0, 'rgba(18,41,54,0)');
      reflection.addColorStop(.62, `rgba(16,39,51,${face.light * settle})`);
      reflection.addColorStop(.81, `rgba(8,20,28,${face.light * settle * 1.55})`);
      reflection.addColorStop(.87, `rgba(183,232,239,${face.light * settle * .69})`);
      reflection.addColorStop(1, 'rgba(114,156,163,0)');
      outline(context, face.points);
      context.fillStyle = reflection;
      context.fill();

      context.beginPath();
      context.moveTo(first.x, first.y);
      context.lineTo(ridge.x, ridge.y);
      context.strokeStyle = `rgba(155,217,231,${face.light * settle * .7})`;
      context.lineWidth = lineScale * .48;
      context.stroke();
    }

    context.lineCap = 'round';
    for (const crack of cracks) paintCrack(context, crack, progress, strength, lineScale);

    for (const chip of chips) {
      const travel = clamp((progress - chip.start) / .65);
      if (!travel) continue;
      const settle = 1 - (1 - travel) ** 2;
      const movement = chip.loose ? mix(.13, 1, settle) : 1;
      const point = step(center, chip.angle, chip.reach * movement);
      const tilt = chip.angle + chip.spin * movement;
      point.y += chip.loose ? chip.fall * travel ** 2 : 0;
      const points = [point, step(point, tilt, chip.size * 1.9), step(point, tilt + 1.46, chip.size * .79)];
      outline(context, points);
      context.fillStyle = `rgba(63,105,124,${chip.light * strength * .48})`;
      context.fill();
      context.strokeStyle = `rgba(214,241,235,${chip.light * strength * mix(.74, .43, travel)})`;
      context.lineWidth = lineScale * .49;
      context.stroke();
    }
  }

  function mount(host, {impact = sampleImpact(), variant = 'breach', reduced = false, size} = {}) {
    active.get(host)?.destroy();
    const canvas = document.createElement('canvas');
    canvas.dataset.cmGlassFracture = variant;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none';
    host.style.setProperty('--cm-glass-x', `${impact.x * 100}%`);
    host.style.setProperty('--cm-glass-y', `${impact.y * 100}%`);
    host.append(canvas);

    const context = canvas.getContext('2d');
    let scene;
    let progress = 0;
    let animation;
    let width = 0;
    let height = 0;
    let observer;

    function draw() {
      if (!scene || !context) return;
      context.clearRect(0, 0, width, height);
      paint(context, scene, progress, variant);
    }

    function resize() {
      const [nextWidth, nextHeight] = size || [host.clientWidth, host.clientHeight];
      if (!context || nextWidth <= 0 || nextHeight <= 0) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1, 2300 / Math.max(nextWidth, nextHeight));
      const pixelWidth = Math.max(1, Math.round(nextWidth * ratio));
      const pixelHeight = Math.max(1, Math.round(nextHeight * ratio));
      if (!scene) {
        width = nextWidth;
        height = nextHeight;
        scene = model(impact, width, height, variant);
      }
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
      draw();
    }

    function render(value) {
      cancelAnimationFrame(animation);
      progress = clamp(value);
      draw();
    }

    function destroy() {
      cancelAnimationFrame(animation);
      observer?.disconnect();
      canvas.remove();
      if (active.get(host) !== handle) return;
      active.delete(host);
      host.style.removeProperty('--cm-glass-x');
      host.style.removeProperty('--cm-glass-y');
    }

    resize();
    const handle = {impact, render, destroy, sectors: scene?.sectors || []};
    active.set(host, handle);
    if (size) return handle;

    observer = new ResizeObserver(resize);
    observer.observe(host);
    if (reduced || systemMotion.matches) render(1);
    else {
      const started = performance.now();
      const delay = variant === 'ambient' ? 110 : 210;
      function tick(now) {
        if (!canvas.isConnected) {
          destroy();
          return;
        }
        progress = systemMotion.matches ? 1 : clamp((now - started - delay) / 930);
        draw();
        if (progress < 1) animation = requestAnimationFrame(tick);
      }
      animation = requestAnimationFrame(tick);
    }
    return handle;
  }

  window.CMGlass = {sampleImpact, mount};
})();
