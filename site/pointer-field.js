(() => {
  'use strict';

  // Light and hover read the pointer's 900 ms trail. Native activation
  // uses the current mouse position shown by the dashed arrow.
  const delay = 900;
  const root = document.documentElement;
  const homeGhost = document.getElementById('ghost');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const tape = [];
  const replay = new WeakSet();
  let active = false, raw, point, pointed = [], present = false, pressed = false;
  let frame = 0, rehit = false;
  let surface, arrow, liveArrow, host, bounds;
  let layoutDirty = true;

  window.CMPointerField = {get point() {return active && present ? point : null;}};

  function anomalous() {
    if (homeGhost) return document.body.classList.contains('s4') && !document.body.classList.contains('locked');
    if (document.body.dataset.record) return !!document.querySelector('.record-main > img');
    return root.dataset.portalMode === 'night' || (document.body.classList.contains('showroom') && root.hasAttribute('data-night'));
  }
  function targetPath(el) {
    const path = [];
    for (; el && el !== root; el = el.parentElement) path.push(el);
    return path;
  }
  function emit(target,type,p,relatedTarget,bubbles) {
    if (!target?.isConnected) return;
    const event = new PointerEvent(type,{
      bubbles, composed:true, pointerId:p.id, pointerType:'mouse', isPrimary:true,
      clientX:p.x, clientY:p.y, relatedTarget:relatedTarget || null
    });
    replay.add(event);
    target.dispatchEvent(event);
  }
  function aim(p, move = true) {
    point = p;
    const target = document.elementFromPoint(p.x,p.y);
    const next = targetPath(target);
    const old = pointed;
    pointed = next;
    if (target !== old[0]) {
      emit(old[0],'pointerout',p,target,true);
      for (const node of old) if (!next.includes(node)) {
        node.classList.remove('cm-lag-hover');
        emit(node,'pointerleave',p,target,false);
      }
      for (const node of next) node.classList.add('cm-lag-hover');
      emit(target,'pointerover',p,old[0],true);
      for (const node of [...next].reverse()) if (!old.includes(node)) emit(node,'pointerenter',p,old[0],false);
    }
    if (move && !pressed) emit(target,'pointermove',p,null,true);
  }
  function clearPoint() {
    const old = pointed;
    pointed = [];
    for (const node of old) {
      node.classList.remove('cm-lag-hover');
      if (point) emit(node,'pointerleave',point,null,false);
    }
  }
  function mode() {
    const next = present && mouse.matches && !motion.matches && anomalous();
    if (next !== active) {
      active = next;
      tape.length = 0;
      root.toggleAttribute('data-pointer-lag',active);
      clearPoint();
      point = null;
      if (active && raw) tape.push({at:performance.now(),p:raw});
    }
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
  function container() {
    // The open drawer can sit on top of a wall notice. Select the actual
    // topmost modal so a transparent effect never intercepts either dialog.
    const open = [...document.querySelectorAll('dialog[open]')];
    return open.find(el => el.matches('#readerDrawer')) || open.find(el => el.contains(document.activeElement)) ||
      open.at(-1) || document.querySelector('.cm-eye-projection:not([hidden])');
  }
  function prepare(topDialog) {
    const nextHost = topDialog || document.body;
    if (!surface) {
      surface = document.createElement('div'); surface.className = 'cm-pointer-surface';
      surface.setAttribute('aria-hidden','true');
      if (homeGhost) arrow = homeGhost;
      else {
        arrow = document.createElementNS('http://www.w3.org/2000/svg','svg');
        arrow.setAttribute('viewBox','0 0 24 24');
        arrow.innerHTML = '<path d="M3 2l7.5 19 2.6-7.7L21 10.6z" fill="#17282a" stroke="#eaf0e7" stroke-width="1.4" stroke-linejoin="round"/>';
      }
      liveArrow = document.createElementNS('http://www.w3.org/2000/svg','svg');
      liveArrow.setAttribute('class','cm-pointer-live');
      liveArrow.setAttribute('viewBox','0 0 24 24');
      liveArrow.innerHTML = '<path d="M0 0l7.5 19 2.6-7.7 7.9-2.7z"/>';
      surface.append(arrow,liveArrow);
    }
    // A receipt can replace the contents of the same open dialog between frames.
    if (host !== nextHost || surface.parentElement !== nextHost) {
      host = nextHost;
      // A manual, noninteractive popover can paint on both the drawer and
      // its backdrop without being clipped by a sliding dialog's transform.
      if (surface.hidePopover && surface.matches(':popover-open')) surface.hidePopover();
      surface.toggleAttribute('popover',!!topDialog && !!surface.showPopover);
      if (surface.hasAttribute('popover')) surface.popover='manual';
      host.append(surface);
      layoutDirty = true;
    }
    if (surface.hasAttribute('popover') && !surface.matches(':popover-open')) {
      surface.showPopover();
      layoutDirty = true;
    }
    if (layoutDirty) {
      bounds = surface.getBoundingClientRect();
      layoutDirty = false;
    }
  }
  function hideArrows() {
    arrow?.setAttribute('hidden','');
    liveArrow?.setAttribute('hidden','');
    if (surface?.hidePopover && surface.matches(':popover-open')) surface.hidePopover();
  }
  function paint(now) {
    frame = 0;
    if (document.hidden || motion.matches || !mouse.matches) return;
    mode();
    let count=0;
    while (count<tape.length && tape[count].at+delay<=now) count++;
    const pending=count ? tape[count-1].p : null;
    if (count) tape.splice(0,count);
    if (active && (pending || (rehit && point))) aim(pending || point,!!pending);
    rehit=false;
    if (active && raw) {
      prepare(container());
      arrow.toggleAttribute('hidden',!point);
      if (point) arrow.style.transform='translate('+(point.x-bounds.left)+'px,'+(point.y-bounds.top)+'px)';
      liveArrow.removeAttribute('hidden');
      liveArrow.style.transform='translate('+(raw.x-bounds.left)+'px,'+(raw.y-bounds.top)+'px)';
    } else hideArrows();
    if (tape.length) schedule();
  }

  function updateRaw(e) {
    const now=performance.now();
    const p={x:e.clientX,y:e.clientY,id:e.pointerId || 1};
    raw=p;
    present=true;
    mode(); schedule(); return {at:now,p};
  }
  function reset() {
    tape.length=0;
    present=false; active=false; pressed=false;
    root.removeAttribute('data-pointer-lag'); clearPoint(); point=null; raw=null;
    cancelAnimationFrame(frame); frame=0;
    hideArrows();
  }
  window.addEventListener('pointermove',e=>{
    if (replay.has(e)) return;
    if (e.pointerType!=='mouse' || !mouse.matches || motion.matches) { if(present)reset();return; }
    const item=updateRaw(e);
    if (!active) return;
    const tail=tape.at(-1);
    if (tail && item.at-tail.at<6) tape[tape.length-1]=item; else tape.push(item);
    // Native dragging, selection and pointer capture retain their original events.
    if (!e.buttons) e.stopImmediatePropagation();
  },{capture:true,passive:true});
  for (const type of ['pointerover','pointerout','pointerenter','pointerleave']) {
    window.addEventListener(type,e=>{
      if (replay.has(e) || e.pointerType!=='mouse') return;
      if (type==='pointerout' && !e.relatedTarget) {reset();return;}
      if (type==='pointerover' && !present && mouse.matches && !motion.matches && anomalous()) updateRaw(e);
      if (active && !e.buttons) e.stopImmediatePropagation();
    },true);
  }
  window.addEventListener('pointerdown',e=>{
    if (e.pointerType!=='mouse') { reset(); return; }
    pressed=true;
    if (mouse.matches && !motion.matches) updateRaw(e);
  },{capture:true,passive:true});
  for (const type of ['pointerup','pointercancel']) {
    window.addEventListener(type,e=>{if (e.pointerType==='mouse') pressed=!!e.buttons;}, {capture:true,passive:true});
  }
  window.addEventListener('keydown',reset,true);
  window.addEventListener('blur',reset);
  window.addEventListener('pagehide',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  motion.addEventListener('change',reset); mouse.addEventListener('change',reset);
  const changed=()=>{layoutDirty=true;rehit=true;if(present)schedule();};
  window.addEventListener('resize',changed);
  window.addEventListener('scroll',changed,{capture:true,passive:true});
  document.addEventListener('toggle',changed,true);
  new MutationObserver(changed).observe(document.body,{attributes:true,attributeFilter:['class','data-edition','data-view']});
  new MutationObserver(changed).observe(root,{attributes:true,attributeFilter:['data-portal-mode','data-night']});
})();
