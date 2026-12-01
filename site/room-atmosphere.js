(() => {
  'use strict';

  const ambient = window.CMAmbient;
  if (!ambient) return;

  // Material, color temperature, light angle, and position of the dominant light.
  const profiles = {
    auditorium: ['threshold', 25, 112, 84],
    booth: ['glass', 188, 103, 89],
    canteen: ['metal', 34, 113, 82],
    clinic: ['water', 166, 72, 15],
    dorm: ['threshold', 38, 101, 91],
    exhibit: ['glass', 154, 107, 76],
    gym: ['water', 203, 68, 19],
    laundry: ['water', 179, 108, 79],
    library: ['paper', 41, 89, 16],
    lift: ['threshold', 222, 85, 15],
    lobby: ['glass', 206, 124, 84],
    lounge: ['threshold', 14, 112, 82],
    mail: ['paper', 42, 87, 15],
    massage: ['water', 27, 87, 76],
    meeting: ['glass', 223, 72, 16],
    pantry: ['metal', 164, 77, 18],
    print: ['paper', 350, 90, 82],
    salon: ['glass', 336, 79, 17],
    server: ['circuitry', 186, 93, 90],
    stairs: ['threshold', 147, 72, 10],
    store: ['paper', 64, 86, 18],
    washroom: ['water', 185, 69, 19],
    workstation: ['circuitry', 47, 94, 15],
    'a-04': ['paper', 354, 88, 79],
    'b-07': ['circuitry', 162, 96, 82],
    'r-03': ['metal', 32, 116, 86],
    'w-17': ['exterior', 116, 128, 19],
    campus: ['exterior', 207, 121, 84],
    handbook: ['paper', 13, 90, 83],
    showroom: ['glass', 209, 77, 14],
    staff: ['paper', 174, 90, 83],
    h14: ['threshold', 273, 77, 14],
    h15: ['circuitry', 319, 87, 16]
  };

  const hiddenProfiles = {H04: 'w-17', H07: 'r-03', H10: 'b-07', H13: 'a-04', H14: 'h14', H15: 'h15'};
  const body = document.body;
  const page = body.dataset.room || body.dataset.record || body.dataset.center ||
    (body.classList.contains('showroom') ? 'showroom' : body.classList.contains('binder') ? 'handbook' : '');
  if (!profiles[page]) return;

  const roomPhoto = document.getElementById('roomPhoto');
  const main = document.querySelector('main');
  const scroller = document.scrollingElement;
  const localTargets = {
    campus: '.campus-window',
    handbook: '#boundBook .book-sheet',
    showroom: '.cover, .film-screen',
    staff: '.housing-still, #staffRecords'
  };
  const chapters = {
    campus: '.residence-wing, .handover-zone',
    showroom: '#shift, #afterFilm, .closing',
    staff: '#staffRecords, .duty-desk'
  };
  const settle = [0, .24, .52, .75];
  const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
  const write = (layer, variable, value) => {
    if (layer.style.getPropertyValue(variable) !== value) layer.style.setProperty(variable, value);
  };

  let state;
  let frame;
  let viewport;
  let resize;
  let layout;
  let hiddenDirty = true;
  let hiddenScenes = [];
  const surfaces = new Map();
  const visibleSurfaces = new Set();
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visibleSurfaces.add(entry.target);
      else visibleSurfaces.delete(entry.target);
      const layer = surfaces.get(entry.target);
      if (layer && !entry.isIntersecting) layer.hidden = true;
    }
    schedule();
  });

  function createLayer(placement) {
    const layer = document.createElement('div');
    layer.className = `cm-room-light cm-room-light--${placement}`;
    layer.dataset.cmRoomAtmosphere = '';
    layer.hidden = true;
    layer.setAttribute('aria-hidden', 'true');
    const medium = document.createElement('div');
    const signal = document.createElement('div');
    medium.className = 'cm-room-medium';
    signal.className = 'cm-room-signal';
    layer.append(medium, signal);
    return layer;
  }

  function profileLayer(layer, key) {
    if (layer.dataset.space === key) return;
    const [material, hue, angle, origin] = profiles[key];
    layer.dataset.space = key;
    layer.dataset.material = material;
    layer.dataset.lightSide = origin > 50 ? 'right' : 'left';
    write(layer, '--cm-room-hue', String(hue));
    write(layer, '--cm-room-angle', `${angle}deg`);
    write(layer, '--cm-room-origin', `${origin}%`);
  }

  function registerSurface(host, key) {
    if (!host || surfaces.has(host)) return;
    const layer = createLayer('surface');
    profileLayer(layer, key);
    host.append(layer);
    surfaces.set(host, layer);
    visibility.observe(host);
  }

  function registerScenes() {
    hiddenDirty = false;
    hiddenScenes = [...document.querySelectorAll('.cm-hidden-scenes .cm-hidden-scene')].map(panel => {
      const incident = panel.querySelector('[data-cm-incident]')?.dataset.cmIncident;
      return [panel, hiddenProfiles[incident]];
    }).filter(([, key]) => key);
    const selection = localTargets[page];
    if (selection) for (const host of main.querySelectorAll(selection)) registerSurface(host, page);
    for (const [host, key] of hiddenScenes) registerSurface(host, key);
    for (const [host] of surfaces) {
      if (host.isConnected) continue;
      visibility.unobserve(host);
      surfaces.delete(host);
      visibleSurfaces.delete(host);
    }
  }

  function recordIsVisible() {
    return !body.dataset.record || body.dataset.reelState === 'film';
  }

  function available() {
    return state?.owner && !state.paused && !state.active && recordIsVisible();
  }

  function schedule() {
    if (frame === undefined && available()) frame = requestAnimationFrame(paint);
  }

  function markLayout() {
    hiddenDirty = true;
    schedule();
  }

  function inReadingBand(element, top = .27, bottom = .74) {
    const box = element.getBoundingClientRect();
    return box.top < innerHeight * bottom && box.bottom > innerHeight * top;
  }

  function paintLayer(layer, strength, stage, travel, phase, late) {
    if (layer.dataset.depth !== String(stage)) layer.dataset.depth = String(stage);
    if (layer.dataset.light !== late) layer.dataset.light = late;
    write(layer, '--cm-room-amount', strength.toFixed(3));
    write(layer, '--cm-room-travel', `${travel.toFixed(1)}px`);
    write(layer, '--cm-room-phase', `${phase.toFixed(1)}px`);
    layer.hidden = false;
  }

  function paint() {
    frame = undefined;
    if (!available()) return;
    if (hiddenDirty) registerScenes();

    const y = scroller.scrollTop;
    const height = innerHeight;
    const range = Math.max(1, scroller.scrollHeight - height);
    const documentDepth = y / range;
    const passageDepth = y / (height * 3.2);
    const depth = clamp(Math.max(documentDepth * .86, (.68 * passageDepth) + (.32 * documentDepth)));
    const chapter = chapters[page] && [...main.querySelectorAll(chapters[page])].some(element => inReadingBand(element));
    const hidden = hiddenScenes.find(([element]) => inReadingBand(element, .33, .67));
    const key = hidden?.[1] || page;
    const suspicious = Boolean(hidden || chapter || body.dataset.record ||
      (state.intensity === 'deep' && inReadingBand(roomPhoto || main) && (y > height * .23 || state.night)));
    const late = hidden ? 'sublevel' : state.night ? 'night' : 'day';
    const base = hidden ? .62 : state.night ? .36 : body.dataset.record ? .36 : .15;
    const strength = clamp(base + depth * (state.night ? .39 : .48) + (suspicious ? .12 : 0), 0, .9);
    const stage = settle.findLastIndex(point => depth >= point);
    const travel = state.reduced ? 0 : Math.round(depth * (state.coarse ? 21 : 37));
    // The same scroll position restores the same registration even when direction changes.
    const phase = state.reduced ? 0 : Math.floor(y / (height * .29)) % 5 * 4;

    profileLayer(viewport, key);
    paintLayer(viewport, strength, stage, travel, phase, late);

    for (const [host, layer] of surfaces) {
      if (!visibleSurfaces.has(host) || (host.matches('.room-picture') && host.classList.contains('media-loading'))) {
        layer.hidden = true;
        continue;
      }
      const box = host.getBoundingClientRect();
      const crossing = clamp((height * .85 - box.top) / Math.max(height * .75, box.height));
      const localTravel = state.reduced ? 0 : Math.round(crossing * (state.coarse ? 24 : 39));
      const dark = host.classList.contains('cm-hidden-scene');
      paintLayer(layer, clamp(strength + crossing * .18 + (dark ? .12 : .04), 0, dark ? .87 : .78),
        stage, localTravel, phase, dark ? 'sublevel' : late);
    }
  }

  function hideLayers() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    if (viewport) viewport.hidden = true;
    for (const layer of surfaces.values()) layer.hidden = true;
  }

  function releaseLayers() {
    hideLayers();
    resize?.disconnect();
    layout?.disconnect();
    visibility.disconnect();
    visibleSurfaces.clear();
    for (const layer of surfaces.values()) layer.remove();
    surfaces.clear();
    viewport?.remove();
    viewport = undefined;
  }

  function mountLayers() {
    viewport = createLayer('viewport');
    body.append(viewport);
    registerSurface(roomPhoto?.parentElement || (body.dataset.record ? main : null), page);
    resize ??= new ResizeObserver(schedule);
    resize.observe(main);
    layout ??= new MutationObserver(records => {
      if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
        node.nodeType === Node.ELEMENT_NODE && (node.matches('.cm-hidden-scenes, .cm-hidden-scene, .book-sheet') ||
          node.querySelector('.cm-hidden-scenes, .cm-hidden-scene, .book-sheet'))))) markLayout();
    });
    layout.observe(main, {childList: true, subtree: true});
    hiddenDirty = true;
  }

  function update(next) {
    const changedOwner = state?.owner !== next.owner;
    state = next;
    if (changedOwner) releaseLayers();
    if (!available()) {
      hideLayers();
      return;
    }
    if (!viewport) {
      mountLayers();
      paint();
    } else schedule();
  }

  document.addEventListener('cm:ambientchange', event => update(event.detail));
  document.addEventListener('cmreelchange', () => update(ambient.read()));
  document.addEventListener('cmhiddenready', markLayout);
  roomPhoto?.addEventListener('load', schedule);
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule, {passive: true});
  update(ambient.read());
})();
