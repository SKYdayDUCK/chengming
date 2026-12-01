(() => {
  'use strict';

  const root = new URL('assets/', document.currentScript.src);
  const width = 1000;
  const height = 640;
  const assets = new Map();
  const plans = {
    backseat: {scene: 'booth-after.webp', day: 'booth.webp', match: /^booth(?:-after)?\.webp$/, crop: [190, 0, 645, 640], extra: 'desk-reflection.webp', still: .60, paint: backseat},
    'door-chain': {scene: 'door-night.webp', match: /^door-night\.webp$/, crop: [483, 81, 500, 492], still: .56, paint: doorChain},
    'blind-slat': {scene: 'incident-blinds.webp', match: /^incident-blinds\.webp$/, still: .57, paint: blindSlat},
    'under-door': {scene: 'dorm.webp', match: /^dorm\.webp$/, crop: [263, 172, 489, 450], still: .72, paint: underDoor},
    'lift-gap': {scene: 'lift-after.webp', match: /^lift-after\.webp$/, crop: [180, 75, 675, 510], extra: 'lift.webp', still: .61, paint: liftGap}
  };

  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, amount) => a + (b - a) * amount;
  const ease = (t, a, b) => {
    const x = clamp((t - a) / (b - a));
    return x * x * (3 - 2 * x);
  };

  function asset(file) {
    if (!assets.has(file)) {
      const img = new Image();
      img.decoding = 'async';
      img.fetchPriority = 'low';
      img.src = new URL(file, root).href;
      assets.set(file, img);
    }
    return assets.get(file);
  }

  function linear(ctx, x1, y1, x2, y2, stops) {
    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    return gradient;
  }

  function radial(ctx, x, y, radius, stops) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    return gradient;
  }

  function fill(ctx, path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  function stroke(ctx, path, color, lineWidth) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke(path);
  }

  function bar(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function clip(ctx, path, draw) {
    ctx.save();
    ctx.clip(path);
    draw();
    ctx.restore();
  }

  function imageRegion(ctx, image, [sx, sy, sw, sh], [x, y, w, h]) {
    ctx.drawImage(image, sx / width * image.naturalWidth, sy / height * image.naturalHeight,
      sw / width * image.naturalWidth, sh / height * image.naturalHeight, x, y, w, h);
  }

  const picture = new Path2D('M0 0H1000V640H0Z');
  const boothGlass = new Path2D('M435 51Q437 46 450 47L617 43V558L432 552Z');
  const boothChair = new Path2D('M612 346C598 345 572 353 561 371L541 397C524 403 504 400 503 416C505 433 539 442 559 437L559 494L537 523L540 529L573 511L589 529L593 521L577 496L575 448C594 439 608 429 617 409L617 347Z');
  const reflectedFigure = new Path2D('M489 143C492 121 507 102 530 102C557 102 575 118 579 141C582 167 573 192 565 208L569 226C598 239 616 267 620 301L617 420H452L457 319C459 263 472 239 507 221L507 202C496 191 487 166 489 143Z');

  function backseat(ctx, scene, extra, t) {
    const appear = ease(t, .22, .44) * (1 - ease(t, .80, .96));
    const drift = ease(t, .49, .77);
    clip(ctx, boothGlass, () => {
      ctx.save();
      ctx.translate(-14 + 17 * drift, 15 - 4 * drift);
      ctx.globalAlpha *= appear;
      ctx.shadowColor = '#101e22dd';
      ctx.shadowBlur = 11;
      fill(ctx, reflectedFigure, linear(ctx, 475, 147, 608, 326,
        [[0, '#3d4e4b'], [.40, '#1d2b2d'], [.78, '#101b1e'], [1, '#233639']]));
      ctx.shadowBlur = 0;
      clip(ctx, reflectedFigure, () => {
        ctx.filter = 'brightness(1.45) contrast(1.12) saturate(.52)';
        ctx.globalAlpha *= .88;
        imageRegion(ctx, extra, [434, 0, 470, 487], [436, 85, 201, 359]);
      });
      ctx.restore();

      // The room light and the empty chair are on the viewer's side of the reflection.
      ctx.save();
      ctx.globalAlpha *= appear * .50;
      fill(ctx, picture, linear(ctx, 462, 290, 615, 410,
        [[0, '#a3c5bb12'], [.18, '#b7d6c55b'], [.21, '#64817b15'], [.45, '#020e1600'], [.66, '#a1c0ad44'], [.70, '#809c8d12'], [1, '#060d1100']]));
      ctx.restore();
      clip(ctx, boothChair, () => ctx.drawImage(scene, 0, 0, width, height));
    });
  }

  const jamb = new Path2D('M922 70L949 61L950 580L917 601Z');
  const doorGlass = new Path2D('M243 80L927 69L925 570L230 578Z');

  function chainPlate(ctx, x, y) {
    const metal = linear(ctx, x - 15, y, x + 17, y, [[0, '#29312b'], [.19, '#a19974'], [.42, '#655f4a'], [.79, '#49483a'], [1, '#171e1b']]);
    ctx.beginPath();
    ctx.roundRect(x - 13, y - 24, 28, 48, [4, 5, 2, 4]);
    ctx.fillStyle = metal;
    ctx.fill();
    for (const offset of [-15, 15]) {
      const screw = new Path2D();
      screw.ellipse(x + 1, y + offset, 4, 3, -.1, 0, Math.PI * 2);
      fill(ctx, screw, '#292c23');
      stroke(ctx, screw, '#b0ad84', 1.1);
      stroke(ctx, new Path2D(`M${x - 1} ${y + offset - 1}l4 2`), '#aaa786', 1);
    }
  }

  function doorChain(ctx, scene, _extra, t) {
    const hit = ease(t, .34, .365);
    const strain = hit * (1 - ease(t, .76, .85));
    const recoil = Math.sin((t - .365) * 144) * Math.exp(-Math.max(0, t - .365) * 35) * hit;
    const flex = 8 * strain + 4 * recoil;
    clip(ctx, doorGlass, () => {
      ctx.save();
      ctx.translate(-flex, 0);
      ctx.drawImage(scene, 0, 0, width, height);
      ctx.restore();
      fill(ctx, picture, radial(ctx, 783, 386, 284, [[0, `rgba(6,16,14,${.56 - strain * .46})`], [1, '#09181400']]));
      const impact = radial(ctx, 702, 269, 129, [[0, `rgba(171,198,171,${.12 * strain})`], [1, '#839b8600']]);
      fill(ctx, picture, impact);
    });
    fill(ctx, jamb, linear(ctx, 918, 200, 951, 200, [[0, '#050c0a'], [.31, '#071310'], [.46, '#7a9580'], [.56, '#344a3e'], [.81, '#15231d'], [1, '#83958929']]));
    const opening = new Path2D(`M922 71L${923 - flex} 71L${923 - flex * 2} 572L926 583Z`);
    fill(ctx, opening, '#030908');
    const latchX = 719 - flex;
    const latchY = 365 + 3 * recoil;
    chainPlate(ctx, latchX, latchY);
    chainPlate(ctx, 935, 353);

    const span = 935 - latchX;
    const sag = 37 * (1 - strain) + recoil * 8;
    for (let index = 0; index < 15; index++) {
      const section = index / 14;
      const x = latchX + span * section;
      const y = mix(latchY, 353, section) + sag * 4 * section * (1 - section);
      const angle = Math.atan2(353 - latchY + sag * 4 * (1 - 2 * section), span);
      const link = new Path2D();
      link.ellipse(x, y, 12.1, index % 2 ? 3.5 : 7.7, angle, 0, Math.PI * 2);
      ctx.shadowColor = '#030605ba';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 4;
      stroke(ctx, link, '#202319', 5.5);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      stroke(ctx, link, linear(ctx, x, y - 8, x + 2, y + 8,
        [[0, '#c7c5a3'], [.26, '#8f8e74'], [.57, '#2b3129'], [.83, '#72795f'], [1, '#40493c']]), 3.8);
    }
  }

  const blindsOpening = new Path2D('M61 26L991 49L994 623L57 615Z');

  function blindSlat(ctx, scene, _extra, t) {
    const peek = ease(t, .16, .63) * (1 - ease(t, .78, .99));
    const open = ease(t, .25, .53) * (1 - ease(t, .72, .94));
    clip(ctx, blindsOpening, () => {
      // Advance the face behind fixed glazing. The near cord and slats never follow it.
      bar(ctx, 55, 22, 945, 607, '#151f1a');
      ctx.save();
      ctx.translate(289 - 411 * peek, -13 + 5 * peek);
      ctx.filter = 'brightness(1.59) saturate(.74)';
      ctx.drawImage(scene, 0, 0, 1139, 674);
      ctx.restore();
      fill(ctx, picture, linear(ctx, 52, 300, 961, 300,
        [[0, '#141d17'], [.16, '#0b110b93'], [.39, '#0a110d20'], [.80, '#070d0900'], [1, '#07100bc0']]));
      for (let row = 0; row < 14; row++) {
        const x = 57;
        const y = 19 + row * 45;
        const bowed = (row === 4 ? 13 : row === 5 ? -8 : 0) * open;
        const edge = 12 + bowed;
        const bottom = 29 - open * 5 - (row === 3 ? 7 * open : 0);
        const slat = new Path2D(`M${x} ${y} Q527 ${y + edge} 1000 ${y + 18} L1000 ${y + 18 + bottom}Q517 ${y + edge + bottom + 4} ${x} ${y + bottom}Z`);
        fill(ctx, slat, linear(ctx, 240, y + 2, 238, y + bottom + 11,
          [[0, '#424840'], [.18, '#242a24'], [.55, '#151c18'], [.86, '#333d32'], [1, '#0b110d']]));
        stroke(ctx, new Path2D(`M${x} ${y + 2} Q527 ${y + edge + 2} 1000 ${y + 20}`), '#aeb1a34b', 1.6);
        stroke(ctx, new Path2D(`M${x} ${y + bottom + 3} Q517 ${y + edge + bottom + 10} 1000 ${y + bottom + 23}`), '#020705b0', 3.1);
      }
      for (const cord of [186, 677, 933]) {
        const line = new Path2D(`M${cord} 20Q${cord + 4} 315 ${cord - 2} 636`);
        stroke(ctx, line, '#060b08aa', 6);
        stroke(ctx, line, '#b2b6a170', 1.7);
      }
    });
    bar(ctx, 34, 0, 30, 640, linear(ctx, 34, 140, 64, 140, [[0, '#0f1517'], [.75, '#263732'], [.91, '#7b87754c'], [1, '#161e1b']]));
    bar(ctx, 61, 18, 933, 9, '#101817');
  }

  const threshold = new Path2D('M482 472L598 470L598 480L481 488Z');
  const floor = new Path2D('M484 474L594 474L740 640H325Z');
  const fingerProfiles = [
    {x: 502, y: 475, spread: -26, length: 49, breadth: 4.1, cue: .31},
    {x: 521, y: 475, spread: 3, length: 83, breadth: 6.4, cue: .41},
    {x: 544, y: 474, spread: 30, length: 70, breadth: 7.5, cue: .51},
    {x: 578, y: 472, spread: 53, length: 40, breadth: 5.2, cue: .61}
  ];

  function underDoor(ctx, scene, _extra, t, state) {
    const dark = state.night || state.intensity === 'deep';
    if (dark) {
      ctx.save();
      ctx.filter = 'brightness(.47) contrast(1.16) saturate(.42)';
      ctx.drawImage(scene, 0, 0, width, height);
      ctx.restore();
      fill(ctx, picture, radial(ctx, 539, 476, 290, [[0, '#18201f00'], [.52, '#111b241c'], [1, '#07121d77']]));
    }
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const light = ease(t, .04, .23) * (1 - .45 * ease(t, .84, 1));
    ctx.globalAlpha *= light;
    ctx.filter = 'blur(3px)';
    fill(ctx, floor, radial(ctx, 537, 470, 166,
      dark ? [[0, '#c1dbc690'], [.28, '#9bb9a465'], [.52, '#65907b2a'], [1, '#45695700']] :
        [[0, '#f3d5a340'], [.24, '#e0c19730'], [.54, '#ac845217'], [1, '#99714300']]));
    ctx.filter = 'none';
    fill(ctx, threshold, linear(ctx, 535, 472, 535, 488, dark ?
      [[0, '#d4e8d8cb'], [.25, '#ecffe8'], [.51, '#aacbbe97'], [1, '#668a8100']] :
      [[0, '#e2bf86b8'], [.28, '#ffffef'], [.51, '#eed29a72'], [1, '#cea77500']]));
    if (dark) {
      const reflection = new Path2D('M487 484C502 486 507 494 526 495S557 487 579 486L592 491L568 500L573 506L520 507L488 493Z');
      ctx.filter = 'blur(1.35px)';
      fill(ctx, reflection, linear(ctx, 536, 484, 542, 507,
        [[0, '#dbf3df2a'], [.30, '#c5e2d336'], [.61, '#a7d2c00c'], [1, '#98b4a500']]));
    }
    ctx.restore();
    for (const {x, y, spread, length, breadth, cue} of fingerProfiles) {
      const reach = ease(t, cue, cue + .14) * (1 - ease(t, .84, .98));
      if (reach < .01) continue;
      const bend = ease(t, cue + .03, cue + .23) * 18;
      const end = y + length * reach;
      const aim = x + spread * reach - bend * reach;
      const knee = x + spread * .56 * reach;
      const edge = breadth * (.65 + reach * .35);
      const shadow = new Path2D(`M${x - edge} ${y + 4}C${x - edge * .9} ${y + 14}, ${knee - edge} ${y + length * .39 * reach}, ${knee - edge * 1.23} ${y + length * .62 * reach}Q${aim - edge * 2.11} ${end - 12} ${aim - edge * .5} ${end}Q${aim + edge * 1.48} ${end + 8} ${aim + edge * 1.34} ${end - 8}C${knee + edge * 1.75} ${y + length * .58 * reach}, ${x + edge} ${y + 15}, ${x + edge} ${y + 4}Z`);
      clip(ctx, floor, () => {
        ctx.filter = 'blur(3.5px)';
        fill(ctx, shadow, linear(ctx, x, y, aim, end,
          [[0, '#040807ed'], [.41, '#07110cb8'], [.72, '#17231d50'], [1, '#17241d00']]));
        ctx.filter = 'blur(.7px)';
        fill(ctx, shadow, linear(ctx, x, y, x, Math.max(y + 4, end),
          [[0, '#030807'], [.15, '#090d0bde'], [.40, '#11191257'], [.68, '#12221b00'], [1, '#12221b00']]));
      });
      const glint = y + 7 + reach * 5.8;
      const skin = new Path2D(`M${x - edge} ${y - 2}Q${x - edge * 1.2} ${y + 5} ${x - edge * .73} ${glint - 2}Q${x - edge * .15} ${glint + 1.6} ${x + edge * .63} ${glint - 1}Q${x + edge * 1.14} ${glint - 5} ${x + edge} ${y - 2}Z`);
      fill(ctx, skin, linear(ctx, x - edge, y + 2, x + edge, glint,
        [[0, '#0d120eee'], [.29, '#202318'], [.53, '#454035'], [.75, '#776653a6'], [1, '#322b2380']]));
    }
  }

  const liftOpening = new Path2D('M383 204L515 185L517 503L383 485Z');

  function steel(ctx, source, x, y, w, h, shade) {
    imageRegion(ctx, source, [701, 200, 90, 333], [x, y, w, h]);
    bar(ctx, x, y, w, h, linear(ctx, x, y, x + w, y, [[0, '#1e2528a9'], [.08, '#b1bfb875'], [.13, '#b7cab200'],
      [.85, '#131a1d25'], [.96, '#91a29a32'], [1, '#070b0c']]));
    bar(ctx, x, y, w, h, `rgba(5,14,13,${shade})`);
  }

  function liftGap(ctx, _scene, steelPhoto, t) {
    const gap = 1.5 + 43 * ease(t, .20, .41) * (1 - .58 * ease(t, .80, .94));
    const advance = ease(t, .43, .81);
    const center = 449;
    clip(ctx, liftOpening, () => {
      bar(ctx, 376, 177, 148, 331, '#030807');
      fill(ctx, new Path2D('M375 166L524 166L469 255L430 255Z'),
        linear(ctx, 449, 181, 451, 269, [[0, '#6b7565'], [.46, '#303e37'], [1, '#08110d']]));
      fill(ctx, new Path2D('M375 509L524 518L469 431L430 431Z'),
        linear(ctx, 449, 507, 451, 421, [[0, '#536458'], [.40, '#394c43'], [1, '#0a1612']]));
      stroke(ctx, new Path2D('M396 492L443 409M500 493L454 409M411 199L444 267M489 192L456 267'), '#bbc8af3c', 1.5);

      for (let row = 3; row >= 0; row--) {
        const depth = 1 - row * .21;
        const scale = depth * (.46 + advance * .80);
        const w = 74 * scale;
        const h = 278 * scale;
        const cy = 347 + row * 3 - advance * (3 - row) * 3;
        const cx = center + 7 - row * 4.4;
        const split = 3 + 24 * scale;
        const frame = '#afb7a1';
        bar(ctx, cx - w / 2 - 4, cy - h / 2 - 5, w + 8, h + 10, '#06100e');
        steel(ctx, steelPhoto, cx - w / 2, cy - h / 2, (w - split) / 2, h, .48 - advance * .12);
        steel(ctx, steelPhoto, cx + split / 2, cy - h / 2, (w - split) / 2, h, .51 - advance * .19);
        bar(ctx, cx - w / 2, cy - h / 2 - 2, w, 3.1, frame);
        bar(ctx, cx - w * .24, cy - h / 2 + 5, w * .31, 1.7, '#dbdbc09c');
        bar(ctx, cx - w / 2 - 1, cy - h / 2, 2.3, h, '#738480');
        bar(ctx, cx + w / 2 - 1, cy - h / 2, 2, h, '#354e47');
        bar(ctx, cx - w / 2, cy + h / 2, w, 1.1, '#9aa794');
      }

      steel(ctx, steelPhoto, center - gap - 90, 174, 90, 343, .17);
      steel(ctx, steelPhoto, center + gap, 174, 90, 343, .20);
      bar(ctx, center - gap - 3, 180, 2.4, 329, '#b5c1b196');
      bar(ctx, center + gap + 1, 180, 1.4, 329, '#adbbbfa9');
      bar(ctx, center - gap, 181, 2.7, 326, '#030908');
      bar(ctx, center + gap - 2, 181, 1.9, 328, '#101d19');
    });
    const sheen = new Path2D(`M${center - gap} 496L${center + gap} 500L${center + gap * 1.59} 568L${center - gap * 1.87} 552Z`);
    fill(ctx, sheen, linear(ctx, center, 494, center - 10, 559,
      [[0, '#bacab23c'], [.32, '#a5bda92b'], [1, '#9fb39b00']]));
  }

  function visibleMedia(plan) {
    const selectors = '#roomPhoto, .door-shot img, .cor-img img, .night-img img, .campus-window img, .room-picture img, .station-photo img, main figure img';
    let best;
    for (const host of document.querySelectorAll(selectors)) {
      if (host.closest('[hidden], [inert], dialog, [aria-hidden="true"]') ||
          host.checkVisibility?.({opacityProperty: true, visibilityProperty: true}) === false) continue;
      const box = host.getBoundingClientRect();
      const top = Math.max(76, box.top);
      const bottom = Math.min(innerHeight, box.bottom);
      const visibleWidth = Math.min(innerWidth, box.right) - Math.max(0, box.left);
      if (visibleWidth < 175 || bottom - top < 110 || (bottom - top) / box.height < .62) continue;
      const file = (host.currentSrc || host.src).split('/').pop();
      const exact = host.naturalWidth && plan.match.test(file);
      const score = (exact ? 180000 : 0) + Math.min(visibleWidth * (bottom - top), 160000);
      if (!best || score > best.score) best = {host, box, top, bottom, exact, file, score};
    }
    return best;
  }

  function objectFrame(media, scene, plan) {
    const {host, box, exact} = media;
    if (!exact && plan.crop) {
      const [x, y, w, h] = plan.crop;
      return {x: -x * box.width / w, y: -y * box.height / h, w: width * box.width / w, h: height * box.height / h};
    }
    const aspect = scene.naturalWidth / scene.naturalHeight;
    const style = getComputedStyle(host);
    if (exact && style.objectFit === 'fill') return {x: 0, y: 0, w: box.width, h: box.height};
    const cover = !exact || style.objectFit !== 'contain';
    const scale = (cover ? Math.max : Math.min)(box.width / aspect, box.height);
    const positions = style.objectPosition.match(/-?[\d.]+%/g) || ['50%', '50%'];
    const w = aspect * scale;
    const h = scale;
    return {x: (box.width - w) * parseFloat(positions[0]) / 100, y: (box.height - h) * parseFloat(positions[1] ?? '50%') / 100, w, h};
  }

  function start(layer, name, state) {
    const plan = plans[name];
    if (!plan) return null;
    const media = visibleMedia(plan);
    if (!media) return null;
    const {host, box, top, bottom, exact, file} = media;
    const sceneFile = exact ? file : !state.night && plan.day ? plan.day : plan.scene;
    const scene = asset(sceneFile);
    const extra = plan.extra ? asset(plan.extra) : null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx || !scene.naturalWidth || extra && !extra.naturalWidth) return null;
    canvas.className = 'cm-idle-intruder';
    canvas.dataset.idleScene = sceneFile;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.inert = true;
    const container = host.closest('.room-picture, .door-shot, figure, .campus-window') || host;
    const local = container.matches('.room-picture, .campus-window');
    const containerBox = local ? container.getBoundingClientRect() : {left: 0, top: 0};
    const parentStyle = getComputedStyle(container);
    const density = Math.min(2, devicePixelRatio || 1, 1500 / box.width, 1000 / box.height);
    canvas.width = Math.round(box.width * density);
    canvas.height = Math.round(box.height * density);
    Object.assign(canvas.style, {
      left: `${box.left - containerBox.left}px`, top: `${box.top - containerBox.top}px`, width: `${box.width}px`, height: `${box.height}px`,
      borderRadius: parentStyle.borderRadius,
      clipPath: `inset(${top - box.top}px 0 ${box.bottom - bottom}px 0 round ${parentStyle.borderTopLeftRadius})`
    });
    const controls = local ? [] : [...container.querySelectorAll('.room-overlay, .door-caption, .film-stamp, button, a[href], summary, [role="button"]')]
      .filter(node => node.checkVisibility?.({opacityProperty: true, visibilityProperty: true}) !== false)
      .map(node => node.getBoundingClientRect()).filter(rect => rect.width && rect.height);
    const started = performance.now();
    const life = state.life || 7600;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let nextFrame;
    let lastPaint = -Infinity;
    const frame = objectFrame(media, scene, plan);

    function render(now) {
      const still = state.reduced || layer.hasAttribute('data-static') || motion.matches;
      const elapsed = clamp((now - started) / life);
      if (elapsed < 1 && !still) nextFrame = requestAnimationFrame(render);
      if (now - lastPaint < 31 && !still) return;
      lastPaint = now;
      const t = still ? plan.still : elapsed;
      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.clearRect(0, 0, box.width, box.height);
      ctx.save();
      ctx.translate(frame.x, frame.y);
      ctx.scale(frame.w / width, frame.h / height);
      ctx.globalAlpha = still ? 1 : ease(t, .015, .22);
      if (name !== 'blind-slat' && (!exact || name === 'door-chain')) ctx.drawImage(scene, 0, 0, width, height);
      plan.paint(ctx, scene, extra, t, state);
      ctx.restore();
      for (const rect of controls) {
        ctx.clearRect(rect.left - box.left - 2, rect.top - box.top - 2, rect.width + 4, rect.height + 4);
      }
    }

    function refresh() {
      cancelAnimationFrame(nextFrame);
      render(performance.now());
    }

    layer.setAttribute('data-idle-intruder', '');
    if (local) canvas.classList.add('cm-idle-intruder--local');
    (local ? container : layer).append(canvas);
    refresh();
    return {
      refresh,
      dispose() {
        cancelAnimationFrame(nextFrame);
        layer.removeAttribute('data-idle-intruder');
        canvas.remove();
      }
    };
  }

  const warmAssets = () => {
    for (const plan of Object.values(plans)) {
      for (const file of [plan.scene, plan.day, plan.extra]) if (file) asset(file);
    }
  };
  function warmForEmployee({detail}) {
    if (!detail?.owner) return;
    document.removeEventListener('cm:ambientchange', warmForEmployee);
    warmAssets();
  }

  if (window.CMEmployee?.owner() || document.readyState === 'complete') warmAssets();
  else document.addEventListener('cm:ambientchange', warmForEmployee);

  window.CMIdleIntruder = {start};
})();
