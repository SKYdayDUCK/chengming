(() => {
  'use strict';

  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('rule-particles.css', document.currentScript.src);
  style.addEventListener('load', start, {once:true});
  document.head.append(style);

  function start() {
    const list = '.paper-rule-list';
    const rowSelector = list+' > li';
    const readingSurface = ':is(.book-lines,.paper-body)';
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)');
    const observed = new Set();
    const fields = new Map();
    const attractionRange = 104;
    let frame = 0, previous = 0, pointer, lastPoint, releaseUntil = 0, printing = false;

    const visibility = new IntersectionObserver(entries => {
      for (const {target, isIntersecting, intersectionRatio} of entries) {
        if (observed.has(target) && isIntersecting && intersectionRatio > 0) openField(target);
        else closeField(target);
      }
      schedule();
    }, {threshold:[0,.001]});

    function openField(row) {
      if (fields.has(row)) return;
      const canvas = document.createElement('canvas');
      canvas.className = 'paper-rule-particles';
      canvas.setAttribute('aria-hidden', 'true');
      const pen = canvas.getContext('2d');
      if (!pen) return;
      row.prepend(canvas);
      fields.set(row, {canvas, pen, dots: []});
    }

    function closeField(row) {
      const field = fields.get(row);
      if (!field) return;
      field.canvas.remove();
      fields.delete(row);
    }

    function sync() {
      const modal = document.activeElement?.closest('dialog:modal') || [...document.querySelectorAll('dialog:modal')].at(-1);
      const rows = motion.matches || document.hidden || printing ? [] :
        [...document.querySelectorAll(readingSurface+' '+rowSelector)];
      const next = new Set(rows.filter(row => {
        const dialog = row.closest('dialog');
        return dialog ? dialog === modal : !modal;
      }));
      for (const row of observed) {
        if (next.has(row)) continue;
        visibility.unobserve(row);
        closeField(row);
        observed.delete(row);
      }
      for (const row of next) {
        if (observed.has(row)) continue;
        observed.add(row);
        visibility.observe(row);
      }
      schedule();
    }

    function sizeField(field) {
      const {canvas, pen, dots} = field;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      if (width < 6 || height < 6) return false;
      if (width === field.width && height === field.height && scale === field.scale) return true;
      for (const dot of dots) {
        dot.x *= width / field.width;
        dot.y *= height / field.height;
      }
      const count = Math.min(36, Math.max(9, Math.round(width * height / 1500)));
      dots.length = Math.min(dots.length, count);
      while (dots.length < count) {
        dots.push({x:3+Math.random()*(width-6), y:3+Math.random()*(height-6), vx:0, vy:0,
          angle:Math.random()*2*Math.PI, speed:10+Math.random()*16,
          radius:4+Math.random()*25, size:.7+Math.random()*.9, alpha:.22+Math.random()*.18});
      }
      canvas.width = Math.round(width*scale);
      canvas.height = Math.round(height*scale);
      pen.setTransform(canvas.width/width, 0, 0, canvas.height/height, 0, 0);
      pen.fillStyle = '#466778';
      Object.assign(field, {width, height, scale});
      return true;
    }

    function draw(field, point, dt) {
      if (!sizeField(field)) return;
      const {canvas, pen, dots, width, height} = field;
      let x, y;
      if (point) {
        const bounds = canvas.getBoundingClientRect();
        x = (point.x-bounds.left)*width/bounds.width;
        y = (point.y-bounds.top)*height/bounds.height;
      }
      pen.clearRect(0, 0, width, height);
      for (const dot of dots) {
        dot.angle += (Math.random()-.5)*.76;
        const cos = Math.cos(dot.angle), sin = Math.sin(dot.angle);
        const distance = point ? Math.hypot(x-dot.x, y-dot.y) : Infinity;
        const pull = Math.max(0, 1-distance/attractionRange);
        let vx = cos*dot.speed, vy = sin*dot.speed;
        if (pull) {
          const targetX = Math.max(3, Math.min(width-3, x+cos*dot.radius));
          const targetY = Math.max(3, Math.min(height-3, y+sin*dot.radius));
          vx = (targetX-dot.x)*(2.6+pull*4);
          vy = (targetY-dot.y)*(2.6+pull*4);
        }
        const drag = 1-Math.exp(-dt*(pull ? 10 : 5));
        dot.vx += (vx-dot.vx)*drag;
        dot.vy += (vy-dot.vy)*drag;
        dot.x += dot.vx*dt;
        dot.y += dot.vy*dt;
        if (dot.x < 3 || dot.x > width-3) {
          dot.x = Math.max(3, Math.min(width-3, dot.x));
          dot.vx = -dot.vx;
          dot.angle = Math.PI-dot.angle;
        }
        if (dot.y < 3 || dot.y > height-3) {
          dot.y = Math.max(3, Math.min(height-3, dot.y));
          dot.vy = -dot.vy;
          dot.angle = -dot.angle;
        }
        pen.globalAlpha = dot.alpha+pull*.16;
        pen.beginPath();
        pen.arc(dot.x, dot.y, dot.size, 0, 2*Math.PI);
        pen.fill();
      }
    }

    function nearbyRow(point) {
      const hit = document.elementFromPoint(point.x, point.y);
      const surface = hit?.closest(readingSurface);
      if (!surface) return null;
      const inside = hit.closest(rowSelector);
      if (fields.has(inside)) return inside;
      let nearest = null, nearestDistance = 15;
      for (const row of fields.keys()) {
        if (!surface.contains(row)) continue;
        const bounds = row.getBoundingClientRect();
        const dx = Math.max(bounds.left-point.x, point.x-bounds.right, 0);
        const dy = Math.max(bounds.top-point.y, point.y-bounds.bottom, 0);
        const distance = Math.hypot(dx, dy);
        if (distance < nearestDistance) {
          nearest = row;
          nearestDistance = distance;
        }
      }
      return nearest;
    }

    function paint(now) {
      frame = 0;
      if (now-previous >= 30) {
        const dt = previous ? Math.min(now-previous, 60)/1000 : .033;
        previous = now;
        const point = document.documentElement.hasAttribute('data-pointer-lag') ? window.CMPointerField?.point : pointer;
        if (point && lastPoint && Math.hypot(point.x-lastPoint.x, point.y-lastPoint.y) > attractionRange) {
          releaseUntil = now+180;
        }
        lastPoint = point;
        const row = point && now >= releaseUntil ? nearbyRow(point) : null;
        for (const [entry,field] of fields) draw(field, entry === row ? point : null, dt);
      }
      schedule();
    }

    function schedule() {
      if (fields.size) {
        if (!frame) frame = requestAnimationFrame(paint);
      } else {
        cancelAnimationFrame(frame);
        frame = previous = 0;
      }
    }

    function clearPointer() {
      pointer = lastPoint = null;
      releaseUntil = 0;
    }

    // A compatibility mouse event still arrives when the anomalous pointer
    // intercepts native pointermove. Its visible position comes from the tape.
    window.addEventListener('mousemove', event => {
      if (mouse.matches && !event.sourceCapabilities?.firesTouchEvents) pointer = {x:event.clientX, y:event.clientY};
    }, {capture:true, passive:true});
    window.addEventListener('mouseout', event => {if (!event.relatedTarget) clearPointer();}, true);
    window.addEventListener('pointerdown', event => {if (event.pointerType !== 'mouse') clearPointer();}, true);
    window.addEventListener('blur', clearPointer);
    window.addEventListener('keydown', clearPointer, true);
    window.addEventListener('pagehide', clearPointer);
    document.addEventListener('visibilitychange', () => {clearPointer(); sync();});
    document.addEventListener('focusin', sync);
    mouse.addEventListener('change', clearPointer);
    motion.addEventListener('change', sync);
    window.addEventListener('beforeprint', () => {printing = true; sync();});
    window.addEventListener('afterprint', () => {printing = false; sync();});
    new MutationObserver(changes => {
      if (changes.some(change => change.type === 'attributes' ? change.target instanceof HTMLDialogElement :
        [...change.addedNodes,...change.removedNodes].some(node => node instanceof Element &&
          (node.matches(list) || node.querySelector(list))))) sync();
    }).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['open']});
    sync();
  }
})();
