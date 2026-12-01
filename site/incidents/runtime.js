(() => {
  'use strict';

  const nodes = new Map();
  const localNotices = new Map();
  const state = () => window.CMCaseState;
  const employee = () => window.CMEmployee?.read();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const assets = new URL('../assets/', document.currentScript.src);
  const breachStyles = {
    A1: 'ink', A2: 'tear', A3: 'tear', A4: 'ink',
    B1: 'signal', B2: 'signal', B3: 'fog', B4: 'tear',
    C1: 'glass', C2: 'signal', C3: 'fog', C4: 'fog',
    D1: 'signal', D2: 'threshold', D3: 'fog', D4: 'acoustic',
    E1: 'ink', E2: 'blackout', E3: 'fog', E4: 'tear',
    'SP-02': 'threshold', 'SP-03': 'tear', 'SP-05': 'ink', 'SP-06': 'fog',
    'SP-07': 'threshold', 'SP-08': 'acoustic', 'SP-09': 'ink', 'SP-10': 'threshold',
    'SP-11': 'threshold', 'SP-12': 'threshold'
  };
  const breachByIncident = {
    'GY-04': 'water', 'GY-05': 'water',
    'LF-01': 'threshold', 'LF-02': 'threshold', 'LF-03': 'threshold'
  };
  const locationStills = {
    'w-17': 'glasshouse', 'r-03': 'tearoom', 'b-07': 'conduit', 'a-04': 'archives',
    showroom: 'exhibit-after', staff: 'workstation-after'
  };
  let dialog;
  let session;

  function context(options = {}) {
    const body = document.body;
    const page = location.pathname.split('/').pop()?.replace(/\.html$/, '');
    const clock = window.CMClock;
    const date = options.date instanceof Date ? new Date(options.date) : clock?.now() || new Date();
    const identity = employee();
    const room = body?.dataset.room || body?.dataset.record || body?.dataset.center || page || 'index';
    const night = clock?.isNight(date) ?? (date.getHours() < 6 || date.getHours() >= 18);
    return {body, room, date, night, shift: clock?.shift(date), state: state()?.read(),
      employee: identity?.name || (identity?.kind === 'employee' ? '新员工' : ''), ...options, date, identity};
  }

  function register(entries) {
    for (const node of entries) {
      if (node?.id) nodes.set(node.id, node);
    }
  }

  function create(tag, className, copy) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (copy !== undefined) el.textContent = copy;
    return el;
  }

  function text(value, ctx) {
    return typeof value === 'function' ? value(ctx) : value;
  }

  function allowed(condition, ctx) {
    return condition === undefined || Boolean(text(condition, ctx));
  }

  function button(label, handler, secondary = false) {
    const el = create('button', secondary ? 'cm-incident-button cm-incident-secondary' : 'cm-incident-button', label);
    el.type = 'button';
    el.addEventListener('click', handler);
    return el;
  }

  function targetFor(ctx) {
    const active = document.activeElement;
    return ctx.trigger instanceof HTMLElement ? ctx.trigger : active === document.body ? null : active;
  }

  function focus(el) {
    if (!el?.isConnected || el.closest('[hidden], [inert]') || el.matches(':disabled')) return;
    el.focus({preventScroll: true});
  }

  function focusKey(trigger) {
    if (trigger?.id) return {attribute: 'id', value: trigger.id};
    const attributes = ['data-cm-case-focus', 'data-receipt-focus', 'data-cm-incident'];
    const attribute = attributes.find(name => trigger?.hasAttribute(name));
    return attribute && {attribute, value: trigger.getAttribute(attribute)};
  }

  function restoreFocus(trigger, key, parentDialog) {
    const replacement = key && [...(parentDialog || document).querySelectorAll(`[${key.attribute}]`)]
      .find(el => el.getAttribute(key.attribute) === key.value && el.getClientRects().length);
    focus(trigger?.getClientRects().length ? trigger : replacement || parentDialog?.querySelector('button:not(:disabled)'));
  }

  function latestDialog() {
    return [...document.querySelectorAll('dialog:modal')].at(-1);
  }

  function activeOwner() {
    const identity = employee();
    if (identity?.kind !== 'employee') return '';
    return window.CMEmployee.owner?.() || `legacy/${identity.name || ''}`;
  }

  function getDialog() {
    if (!dialog) {
      dialog = create('dialog', 'cm-incident-dialog');
      dialog.setAttribute('aria-labelledby', 'cm-incident-title');
      dialog.addEventListener('cancel', event => {
        event.preventDefault();
        back();
      });
      dialog.addEventListener('close', () => {
        if (!dialog.open && session) finish({reason: 'cancel'});
      });
      dialog.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) back();
          return;
        }
        if (event.key !== 'Tab') return;
        const buttons = [...dialog.querySelectorAll('button:not(:disabled)')].filter(el => el.getClientRects().length);
        const index = buttons.indexOf(document.activeElement);
        const wrap = event.shiftKey ? index <= 0 : index < 0 || index === buttons.length - 1;
        if (!buttons.length || !wrap) return;
        event.preventDefault();
        focus(event.shiftKey ? buttons.at(-1) : buttons[0]);
      });
    }

    // The pointer renderer also identifies the active native dialog in document order.
    if (!dialog.open) document.body.append(dialog);
    return dialog;
  }

  function freeze(record, active) {
    const body = document.body;
    body.toggleAttribute('data-cm-case-frozen', active);
    document.dispatchEvent(new CustomEvent('cmcasefreeze', {detail: {id: record.node.id, active}}));
  }

  function clearReceipt(record) {
    clearInterval(record.countdown);
    record.fx?.dispose();
    record.fracture?.destroy();
    record.fracture = null;
    if (record.level === 3) freeze(record, false);
    record.level = null;
    record.fx = null;
    record.waiverDeadline = null;
  }

  function onClose(record, reason, receipt = record.receipt) {
    const ctx = receipt?.ctx || record.ctx;
    ctx.onClose?.(ctx, {id: record.node.id, reason, eventKey: receipt?.eventKey, level: receipt?.action.level});
  }

  function finish({restore = true, reason = 'back'} = {}) {
    if (!session) return;
    const closed = session;
    session = null;
    clearReceipt(closed);
    if (dialog.open) dialog.close();
    dialog.replaceChildren();
    if (restore) restoreFocus(closed.trigger, closed.triggerKey, closed.parentDialog);
    if (reason) onClose(closed, reason);
  }

  function newSession(node, ctx) {
    const trigger = targetFor(ctx);
    return {node, ctx, trigger, triggerKey: focusKey(trigger), parentDialog: trigger?.closest('dialog:modal') || latestDialog(),
      owner: activeOwner()};
  }

  function display(record, kind, content, initialFocus) {
    const host = getDialog();
    host.classList.remove('cm-incident-choice', 'cm-incident-l2', 'cm-incident-l3');
    host.classList.add(`cm-incident-${kind}`);
    host.replaceChildren(content);
    session = record;
    if (!host.open) host.showModal();
    host.scrollTop = 0;
    focus(initialFocus);
  }

  function heading(title) {
    const el = create('h2', 'cm-incident-title', title);
    el.id = 'cm-incident-title';
    el.tabIndex = -1;
    return el;
  }

  function showChoices(record, selected) {
    if (!record.choice) {
      const {node, ctx} = record;
      const content = create('article', 'cm-incident-choice-content');
      const object = text(node.object, ctx);
      if (object) content.append(create('p', 'cm-incident-kicker', object));
      const title = heading(text(node.title, ctx));
      const prompt = text(node.prompt, ctx);
      content.append(title);
      if (prompt) content.append(create('p', 'cm-incident-copy', prompt));
      const controls = create('div', 'cm-incident-buttons');
      if (!ctx.observe) {
        (node.actions || []).forEach((action, index) => {
          if (!allowed(action.when, ctx)) return;
          const el = button(text(action.label, ctx), () => {
            if (session !== record || record.level) return;
            const live = record.options.liveContext?.();
            if (live === false || activeOwner() !== record.owner) {
              finish({reason: 'cancel'});
              return;
            }
            const current = context({...record.options, ...live, trigger: record.trigger});
            if (!allowed(node.when, current) || !allowed(action.when, current)) {
              finish({reason: 'cancel'});
              return;
            }
            settle(record, action, index, current, el);
          }, true);
          controls.append(el);
        });
      }
      controls.append(button('返回现场', () => finish(), true));
      content.append(controls);
      record.choice = {content, title};
    }
    display(record, 'choice', record.choice.content, selected || record.choice.title);
    if (selected) dialog.scrollTop = record.choiceScroll;
  }

  function open(id, options = {}) {
    const node = nodes.get(id);
    const ctx = context(options);
    if (session || !node || !activeOwner() || !allowed(node.when, ctx)) return false;
    const record = newSession(node, ctx);
    record.options = options;
    showChoices(record);
    return true;
  }

  function available(id, options = {}) {
    const node = nodes.get(id);
    return Boolean(node && activeOwner() && allowed(node.when, context(options)));
  }

  function close(id) {
    if (!session || (id && session.node.id !== id)) return false;
    finish({reason: 'cancel'});
    return true;
  }

  function resolve(id, indexOrAction, options = {}) {
    const node = nodes.get(id);
    const ctx = context(options);
    if (session || !node || !allowed(node.when, ctx)) return false;
    const actions = node.actions || [];
    let index;
    let action;
    if (typeof indexOrAction === 'number') {
      index = indexOrAction;
      action = actions[index];
    } else if (typeof indexOrAction === 'string') {
      index = actions.findIndex(item => text(item.label, ctx) === indexOrAction);
      action = actions[index];
    } else if (indexOrAction && typeof indexOrAction === 'object') {
      const {key, label} = indexOrAction;
      index = actions.findIndex(item => item === indexOrAction || (key && item.key === key) ||
        (label && text(item.label, ctx) === text(label, ctx)));
      if (index >= 0) action = {...actions[index], ...indexOrAction};
    }
    if (!action || (!activeOwner() && !(node.public === true && actions[index].level === 1 && action.level === 1)) ||
        !allowed(action.when, ctx) || !allowed(actions[index]?.when, ctx)) return false;
    return settle(newSession(node, ctx), action, index, ctx);
  }

  function settle(record, action, index, ctx, selected) {
    if (![1, 2, 3].includes(action.level) || action.before?.(ctx) === false) return false;
    const {node} = record;
    const eventKey = text(action.eventKey, ctx) || ctx.eventKey || `${node.id}:${action.key ?? (index < 0 ? text(action.title, ctx) : index)}`;
    const prior = state()?.read()?.events?.[eventKey];
    const title = text(action.title, ctx) || text(node.title, ctx);
    const meta = {
      title,
      location: text(action.location, ctx) || ctx.location || text(node.location, ctx) || document.title.split('|')[0].trim(),
      at: prior?.at ?? ctx.date.getTime(),
    };
    const contactId = crypto.getRandomValues(new Uint32Array(3)).join('-');
    const receipt = {action, ctx, eventKey, meta, prior, selected, contactId};
    const immediate = action.level !== 2 || ctx.present === false;
    const committed = immediate && commit(record, receipt);
    if (committed === null) return false;

    if (ctx.present === false) {
      if (record.choice) finish({reason: null});
      notify(record, receipt, action.level === 2 ? 'signed' : 'resolved', Boolean(committed));
      if (record.choice) onClose(record, 'resolved', receipt);
      return true;
    }
    if (action.level === 1) {
      const marks = window.CM?.read().marks.length;
      if (record.choice) finish({reason: null});
      notify(record, receipt, 'resolved', Boolean(committed));
      localReceipt(record, receipt);
      if (window.CM?.read().marks.length > marks) signalArchive();
      if (record.choice) onClose(record, 'resolved', receipt);
      return true;
    }
    if (record.choice) record.choiceScroll = dialog.scrollTop;
    record.level = action.level;
    record.receipt = receipt;
    showReceipt(record);
    if (record.level === 3) {
      freeze(record, true);
      notify(record, receipt, 'resolved', Boolean(committed));
    }
    return true;
  }

  function notify(record, receipt, result, committed) {
    const {action, ctx, eventKey, contactId} = receipt;
    action.after?.(ctx, {id: record.node.id, eventKey, level: action.level, owner: record.owner, result, committed, contactId});
  }

  function commit(record, receipt) {
    const {action, ctx, eventKey, meta, contactId} = receipt;
    const change = text(action.change, ctx);
    const defaults = action.level === 2 ? {violation: 1} : {};
    const reversible = action.level === 3 && action.reversible !== false;
    if (!record.owner || record.owner !== activeOwner() || change === false) return false;
    return state()?.apply(eventKey, {...defaults, ...change, reversible, ...meta, contactId, contactAt: ctx.date.getTime()});
  }

  function play(host, receipt) {
    const {action, ctx, eventKey} = receipt;
    const code = text(action.fx, ctx);
    if (!code || !window.CMCaseFX) return null;
    const variant = text(action.variant, ctx);
    const value = text(action.fxText, ctx) ?? (code === 'SP-03' ? ctx.dish : ctx.employee);
    return window.CMCaseFX.play(host, code, {variant, text: value, seed: eventKey, glassImpact: receipt.glassImpact,
      fromDecision: action.level > 1, reduce: reducedMotion.matches, decorative: true});
  }

  const time = new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });

  function row(fields, term, value) {
    if (!value) return;
    fields.append(create('dt', '', term), create('dd', '', value));
  }

  function offerWaiver(receipt) {
    const {action, eventKey, ctx} = receipt;
    const eligible = action.level === 2 ? allowed(action.eligible, ctx) : Boolean(text(action.eligible, ctx));
    return eligible && Boolean(state()?.canRedeem(eventKey));
  }

  function stageBreach(record, content, title) {
    const {action, ctx, prior} = record.receipt;
    if (text(action.breach, ctx) === false || (action.level === 2 && prior?.waived)) return;
    const style = breachByIncident[record.node.id] || breachStyles[text(action.fx, ctx)] || 'signal';
    const room = ctx.body.dataset.room;
    let still = locationStills[ctx.room] || 'center-after';
    if (room) still = room === 'dorm' ? 'dorm-night' : room + '-after';
    if (style === 'water') still = 'incident-pool';
    content.dataset.breach = style;
    content.dataset.night = String(window.CMClock?.isNight() ?? ctx.night);
    content.style.setProperty('--breach-photo', `url("${new URL(still + '.webp', assets).href}")`);
    const scene = create('div', 'cm-breach-scene');
    scene.setAttribute('aria-hidden', 'true');
    scene.append(create('div', 'cm-breach-plate'));
    for (let i = 0; i < 3; i++) scene.append(create('i', 'cm-breach-fragment'));
    scene.append(create('i', 'cm-breach-trace'));
    content.prepend(scene);
    if (style === 'ink' || style === 'tear') {
      const label = title.textContent;
      const chars = Array.from(label);
      const last = chars.pop();
      if (last) {
        title.setAttribute('aria-label', label);
        title.replaceChildren(chars.join(''), create('span', 'cm-breach-last', last));
      }
    }
  }

  function showReceipt(record) {
    const receipt = record.receipt;
    const {action, ctx, meta, prior} = receipt;
    const notice = action.level === 2;
    const content = create('article', 'cm-incident-receipt');
    const rail = create('header', 'cm-incident-rail');
    const form = text(action.receiptType, ctx) || (notice ? '行政合规中心 · 行为留档通知单' : '澄明科技 · 现场处置回执');
    rail.append(create('p', 'cm-incident-kicker', form));
    if (notice) rail.append(button('关闭并返回', back, true));
    content.append(rail);

    const layout = create('div', 'cm-incident-receipt-layout');
    const paper = create('div', 'cm-incident-paper');
    const title = heading(meta.title);
    paper.append(title);
    const fields = create('dl', 'cm-incident-fields');
    row(fields, '签发时间', time.format(meta.at));
    row(fields, '场所', meta.location);
    row(fields, '本人动作', text(action.label, ctx) || ctx.actionLabel);
    if (notice) row(fields, '监控依据', text(action.basis, ctx) || text(record.node.basis, ctx) || text(record.node.object, ctx) || meta.location);
    paper.append(fields);
    const copy = text(action.text, ctx);
    if (copy) paper.append(create('p', 'cm-incident-copy', copy));
    if (notice && (prior?.waived || prior?.applied)) {
      paper.append(create('p', 'cm-incident-stamp', prior.waived ? '已核销' : '已签收'));
    }
    layout.append(paper);

    const fxHost = create('div', 'cm-incident-fx');
    fxHost.setAttribute('aria-hidden', 'true');
    layout.append(fxHost);
    content.append(layout);

    const controls = create('footer', 'cm-incident-buttons');
    controls.append(notice ? button('确认签收', () => acknowledge(record)) : button('返回触发前一刻', back, true));
    const waiver = offerWaiver(receipt) && button(notice ? '使用官方豁免权抵消本条' : '紧急提交豁免权核销', () => redeem(record));
    if (waiver) controls.append(waiver);
    record.waiverButton = waiver;
    content.append(controls);
    stageBreach(record, content, title);
    display(record, notice ? 'l2' : 'l3', content, title);
    if (content.dataset.breach === 'glass' && window.CMGlass) {
      receipt.glassImpact ??= CMGlass.sampleImpact();
      record.fracture = CMGlass.mount(content.querySelector('.cm-breach-trace'), {
        impact: receipt.glassImpact, variant: 'breach', reduced: reducedMotion.matches
      });
    }
    record.fx = play(fxHost, receipt);
    if (!record.fx) fxHost.remove();
    else record.fx.ready?.then(loaded => { if (!loaded) fxHost.remove(); });
    watchWaiver(record, waiver, controls);
  }

  function watchWaiver(record, waiver, controls) {
    const duration = Number(record.receipt.action.waiverWindow);
    if (!waiver || !Number.isFinite(duration) || duration <= 0) return;
    const timer = create('span', 'cm-incident-timer');
    timer.setAttribute('role', 'timer');
    controls.append(timer);
    record.waiverDeadline = performance.now() + duration;
    const tick = () => {
      const timeLeft = record.waiverDeadline - performance.now();
      timer.textContent = timeLeft > 0 ? `剩余 ${Math.ceil(timeLeft / 1000)} 秒` : '核销时限已过';
      if (timeLeft > 0) return;
      if (document.activeElement === waiver) focus(controls.querySelector('button'));
      waiver.remove();
      timer.setAttribute('role', 'status');
      clearInterval(record.countdown);
    };
    tick();
    record.countdown = setInterval(tick, 100);
  }

  function acknowledge(record) {
    if (session !== record || record.level !== 2 || record.owner !== activeOwner()) return;
    const committed = commit(record, record.receipt);
    if (committed === null) return;
    finish({reason: null});
    notify(record, record.receipt, 'signed', Boolean(committed));
    onClose(record, 'signed');
  }

  function redeem(record) {
    if (session !== record || record.owner !== activeOwner()) return;
    const {receipt} = record;
    if (!offerWaiver(receipt) || (record.waiverDeadline && record.waiverDeadline <= performance.now()) ||
        !state()?.redeem(receipt.eventKey, receipt.meta)) return;
    notify(record, receipt, 'waived', true);
    if (record.level === 2) {
      finish({reason: null});
      localReceipt(record, {...receipt, action: {title: '官方豁免权已核销', text: '本条留档已抵消。'},
        meta: {...receipt.meta, title: '官方豁免权已核销'}});
      onClose(record, 'waived');
      return;
    }

    clearInterval(record.countdown);
    record.fx?.dispose();
    record.fracture?.destroy();
    record.fracture = null;
    const {action, ctx} = receipt;
    record.receipt = {...receipt, action: {...action,
      eligible: false, breach: false, receiptType: '澄明科技 · 官方豁免权核销回执',
      fx: action.waiverFx ?? action.fx, variant: action.waiverVariant ?? (action.fx === 'SP-07' ? 'H07' : action.variant),
      text: text(action.waiverText, ctx) || '本次提交已核销，处置记录已归档。'},
      meta: {...receipt.meta, title: text(action.waiverTitle, ctx) || '官方豁免权已核销'}};
    showReceipt(record);
  }

  function back() {
    if (!session) return;
    const record = session;
    const {receipt} = record;
    const terminal = record.level === 3;
    if (terminal && receipt.action.reversible !== false && record.owner === activeOwner()) {
      state()?.rewind?.(receipt.eventKey);
    }
    if (record.choice && record.level) {
      clearReceipt(record);
      showChoices(record, receipt.selected);
    } else {
      finish({reason: terminal ? null : 'back'});
    }
    if (terminal) {
      const restored = receipt.ctx.restore?.(receipt.ctx);
      if (restored instanceof HTMLElement) focus(restored);
      else if (!record.choice) restoreFocus(record.trigger, record.triggerKey, record.parentDialog);
      if (!record.choice) onClose(record, 'back');
    }
  }

  function localReceipt(record, receipt) {
    const anchor = receipt.ctx.host || receipt.ctx.anchor || record.trigger;
    const target = anchor instanceof HTMLElement ? anchor : document.body;
    const modal = target.closest('dialog:modal') || (record.parentDialog?.open ? record.parentDialog : null);
    const parent = modal || document.body;
    localNotices.get(parent)?.dismiss();
    const notice = create('div', 'cm-incident-local');
    const topLayer = modal && typeof notice.showPopover === 'function';
    if (topLayer) notice.popover = 'manual';
    else if (modal) notice.style.position = 'absolute';
    const copy = create('div', 'cm-incident-local-copy');
    copy.setAttribute('role', 'status');
    const fxHost = create('div', 'cm-incident-local-fx');
    fxHost.setAttribute('aria-hidden', 'true');
    notice.append(copy, fxHost);
    parent.append(notice);
    // Keep the receipt in viewport coordinates without extending a transformed drawer's scroll area.
    if (topLayer) notice.showPopover();

    let lastBox = {left: 12, top: 12, bottom: 12};
    const place = () => {
      if (target.isConnected) lastBox = target.getBoundingClientRect();
      const frame = modal?.getBoundingClientRect() || {left: 0, top: 0, right: innerWidth, bottom: innerHeight};
      const margin = 12;
      const left = Math.max(margin, frame.left + margin);
      const right = Math.min(innerWidth, frame.right) - margin;
      const top = Math.max(margin, frame.top + margin);
      const bottom = Math.min(innerHeight, frame.bottom) - margin;
      notice.style.maxWidth = `${Math.max(0, right - left)}px`;
      const x = Math.max(left, Math.min(lastBox.left, right - notice.offsetWidth));
      const below = lastBox.bottom + 8;
      const preferredY = below + notice.offsetHeight <= bottom ? below : lastBox.top - notice.offsetHeight - 8;
      const y = Math.max(top, Math.min(preferredY, bottom - notice.offsetHeight));
      notice.style.left = `${topLayer || !modal ? x : x - frame.left + modal.scrollLeft - modal.clientLeft}px`;
      notice.style.top = `${topLayer || !modal ? y : y - frame.top + modal.scrollTop - modal.clientTop}px`;
    };
    const player = play(fxHost, receipt);
    if (!player) fxHost.remove();
    else player.ready?.then(loaded => {
      if (!loaded) fxHost.remove();
      if (notice.isConnected) place();
    });
    copy.append(create('p', 'cm-incident-local-title', receipt.meta.title));
    const detail = text(receipt.action.text, receipt.ctx);
    if (detail) copy.append(create('p', 'cm-incident-local-detail', detail));
    place();
    // Do not move the page or focus during local confirmation.
    const lifetime = setTimeout(dismiss, 4200);
    const announce = active => document.dispatchEvent(new CustomEvent('cm:localreceipt', {
      detail: {id: record.node.id, eventKey: receipt.eventKey, active, target}
    }));
    function dismiss() {
      clearTimeout(lifetime);
      player?.dispose();
      if (topLayer && notice.matches(':popover-open')) notice.hidePopover();
      notice.remove();
      localNotices.delete(parent);
      modal?.removeEventListener('close', dismiss);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      announce(false);
    }
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    modal?.addEventListener('close', dismiss, {once: true});
    localNotices.set(parent, {target, dismiss});
    announce(true);
  }

  let archiveTimer;
  function signalArchive() {
    const tab = document.querySelector('.reader-call');
    if (!tab) return;
    clearTimeout(archiveTimer);
    tab.classList.add('cm-incident-archived');
    archiveTimer = setTimeout(() => tab.classList.remove('cm-incident-archived'), 800);
  }

  document.addEventListener('cmpaperscollect', signalArchive);
  document.addEventListener('cmclockchange', event => {
    if (!session?.level || !dialog?.open) return;
    const content = dialog.querySelector('[data-breach]');
    if (content) content.dataset.night = String(CMClock.isNight(event.detail.date));
  });

  document.addEventListener('cmcasestatechange', () => {
    const waiver = session?.level && session.waiverButton;
    if (!waiver?.isConnected || offerWaiver(session.receipt)) return;
    if (document.activeElement === waiver) focus(waiver.parentElement.querySelector('button'));
    waiver.remove();
    clearInterval(session.countdown);
    dialog.querySelector('.cm-incident-timer')?.remove();
  });

  function verifyOwner() {
    const owner = activeOwner();
    if (session && session.owner !== owner) finish({restore: false, reason: 'identity'});
    dismissLocal();
  }

  function dismissLocal(host) {
    for (const [parent, {target, dismiss}] of localNotices) {
      if (!host || host === target || host === parent || host.contains?.(target)) dismiss();
    }
  }

  document.addEventListener('cmidentitychange', verifyOwner);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === window.CMEmployee?.key) verifyOwner();
  });
  window.CMIncident = {register, nodes, context, available, open, resolve, close, dismissLocal};
})();
