(() => {
  'use strict';

  const root = document.documentElement;
  const identity = window.CMEmployee;
  const clock = window.CMClock;
  if (!identity || !clock) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('.corp-header, #nav, .binder-header');
  const mount = header?.querySelector('[data-portal-readout], .bar-end, .nav-actions, .nav-right');
  let meter, caption, display, tickTimer, roomLight = 420, frame = 0;
  let employee = false;
  let edge;

  if (mount) {
    meter = document.createElement('span');
    meter.className = 'cm-instrument';
    caption = document.createElement('span');
    display = document.createElement('span');
    display.className = 'cm-reading';
    meter.append(caption, display);
    mount.prepend(meter);
  }

  function readout() {
    if (!meter) return;
    if (employee) {
      const date = clock.now();
      const hhmm = clock.timeLabel(date);
      const digits = n => String(n).padStart(2, '0');
      display.textContent = reduced.matches ? hhmm : hhmm + ':' + digits(date.getSeconds()) + '.' + String(date.getMilliseconds()).padStart(3, '0');
    } else {
      const range = document.documentElement.scrollHeight - innerHeight;
      const position = range > 0 ? Math.max(0, Math.min(1, scrollY / range)) : 0;
      const value = Math.round(roomLight * (1 - position * 0.28));
      display.textContent = value + ' lx';
    }
  }

  const desktop = matchMedia('(min-width: 1180px)');
  function timer() {
    clearInterval(tickTimer);
    if (employee && meter && desktop.matches && !reduced.matches && !document.hidden) {
      tickTimer = window.setInterval(readout, 207);
    }
    readout();
  }

  function refresh() {
    const wasEmployee = employee;
    employee = identity.read().kind === 'employee';
    const date = clock.now(), h = date.getHours();
    const mode = employee ? clock.isNight(date) ? 'night' : 'day' : 'public';
    const quiet = employee && (h >= 23 || h < 6);
    root.dataset.portalMode = mode;
    root.toggleAttribute('data-portal-quiet', quiet);
    root.toggleAttribute('data-portal-audit', mode === 'night');
    root.toggleAttribute('data-portal-lowlight', employee && h < 6);
    if (caption) {
      caption.textContent = employee ? '本地校时' : '照度模拟';
      if (employee) {
        meter.tabIndex = 0;
        meter.setAttribute('role', 'button');
        meter.setAttribute('aria-label', mode === 'night' ? '核对本地校时，内部审计 000000' : '核对本地校时');
      } else {
        meter.removeAttribute('tabindex');
        meter.removeAttribute('role');
        meter.removeAttribute('aria-label');
      }
      if (employee && !wasEmployee && !reduced.matches) {
        display.animate([{opacity:.35, transform:'translateY(-3px)'}, {opacity:1, transform:'none'}], {duration:680});
      }
    }
    if (quiet && !reduced.matches && !document.hidden && edge && Math.random() < .09) {
      edge.animate([{opacity:0}, {opacity:.15,offset:.55}, {opacity:0}], {duration:2800});
    }
    timer();
  }

  if (!document.body.dataset.record) {
    edge = document.createElement('div');
    edge.className = 'cm-light-edge';
    edge.setAttribute('aria-hidden', 'true');
    document.body.append(edge);
  }
  const facade = document.querySelector('#towerFrame, .showroom .cover, [data-facade], .campus-lead');
  if (facade) {
    const sheen = document.createElement('span');
    sheen.className = 'cm-facade-sheen';
    sheen.setAttribute('aria-hidden','true');
    facade.append(sheen);
    facade.addEventListener('pointermove', event => {
      if (employee || reduced.matches || event.pointerType === 'touch') return;
      const rect = facade.getBoundingClientRect();
      sheen.style.setProperty('--reflection', ((event.clientX - rect.left) / rect.width * 80 + 10) + '%');
    }, {passive:true});
  }
  addEventListener('scroll', () => {
    if (!meter || employee || frame) return;
    frame = requestAnimationFrame(() => { frame = 0; readout(); });
  }, {passive:true});
  document.addEventListener('input', event => {
    if (!employee && event.target.matches('#deskLight, [data-lux-input]')) {
      const value = Number(event.target.value);
      if (Number.isFinite(value) && value > 0) { roomLight = value; readout(); }
    }
  });
  addEventListener('storage', e => { if (!e.key || e.key === identity.key) refresh(); });
  function inspect(event) {
    if (!employee || (event.type === 'keydown' && !['Enter', ' '].includes(event.key))) return;
    if (event.type === 'keydown') event.preventDefault();
    window.CMPortal?.resolve('P21', 0, meter, meter);
  }
  meter?.addEventListener('click', inspect);
  meter?.addEventListener('keydown', inspect);
  addEventListener('pagehide', () => clearInterval(tickTimer));
  addEventListener('pageshow', refresh);
  addEventListener('focus', refresh);
  document.addEventListener('cmshift',refresh);
  document.addEventListener('cmclockchange',refresh);
  document.addEventListener('cmidentitychange',refresh);
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',refresh);
  desktop.addEventListener('change',timer);
  const badge = document.getElementById('badgeWrap');
  if (badge) new MutationObserver(refresh).observe(badge, {attributes:true, attributeFilter:['class']});
  refresh();
})();
