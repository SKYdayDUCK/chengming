(() => {
  'use strict';

  const prefix = 'chengming_case_v1:';
  const price = 2000;
  const dayMs = 86400000;
  const stainTimeout = 15 * 60000;
  const site = new URL('../', document.currentScript.src);
  const hr = new URL('staff.html#hr-interview', site);
  let interviewReturn = '';
  let storageError;
  const now = () => window.CMClock?.now() || new Date();
  const stamp = () => now().getTime();
  const integer = value => Number.isSafeInteger(value) ? value : 0;
  const types = new Set(['stain', 'tracking']);
  const bookingReceipt = /^attendanceBooking(?:Used)?:\d{4}-\d{2}$/;

  function scope(namespace) {
    const owner = window.CMEmployee?.owner?.();
    return owner ? prefix + encodeURIComponent(owner) + ':' + namespace : '';
  }

  function empty() {
    return {
      points: 0, waiver: 0, leave: 0, protection: true,
      pollution: { stain: null, tracking: null },
      events: Object.create(null), flags: Object.create(null), effects: Object.create(null),
      fieldOwners: { protection: null, flags: Object.create(null) },
      exchangeCount: 0, interview: null, interviews: 0
    };
  }

  function readStorage(area, key) {
    try {
      return JSON.parse(window[area].getItem(key));
    } catch {
      return null;
    }
  }

  function stored(key = scope('state')) {
    const defaults = empty();
    if (!key) return defaults;
    const local = readStorage('localStorage', key);
    const session = readStorage('sessionStorage', key);
    // A newer tab copy is present when the last write could not fit in local storage.
    const data = session && integer(session.revision) >= integer(local?.revision) ? session : local;
    if (!data) return defaults;
    const state = {
      ...defaults, ...data,
      pollution: { ...defaults.pollution, ...data.pollution },
      events: Object.assign(Object.create(null), data.events),
      flags: Object.assign(Object.create(null), data.flags),
      effects: Object.assign(Object.create(null), data.effects),
      fieldOwners: {
        protection: data.fieldOwners?.protection || null,
        flags: Object.assign(Object.create(null), data.fieldOwners?.flags)
      }
    };
    // Booking receipts belong to all tabs, even when this one has newer ordinary progress.
    if (data === session && local) {
      for (const [eventKey, event] of Object.entries(local.events || {})) {
        if (!bookingReceipt.test(eventKey)) continue;
        state.events[eventKey] = event;
        if (local.flags?.[eventKey]) {
          state.flags[eventKey] = local.flags[eventKey];
          state.fieldOwners.flags[eventKey] = local.fieldOwners?.flags?.[eventKey] || eventKey;
        }
      }
    }
    return state;
  }

  function counted(state) {
    return Object.values(state.events).filter(event => event.violation && !event.waived);
  }

  const termIndex = date => date.getFullYear() * 2 + Number(date.getMonth() >= 6);

  function termRecords(records) {
    const term = termIndex(now());
    return records.filter(event => termIndex(new Date(event.at)) === term).length;
  }

  function encounterChance(base) {
    if (base === 0 || base === 1) return base;
    return Math.min(0.85, base + 0.08 * termRecords(counted(stored())));
  }

  function read() {
    const state = stored();
    const records = counted(state);
    return {
      ...state,
      violations: Math.min(3, records.filter(event => event.reviewed == null).length),
      behaviorDeduction: Math.min(100, 30 * termRecords(records))
    };
  }

  function syncAmbient(state = read()) {
    const { stain, tracking } = state.pollution;
    const html = document.documentElement;
    if (tracking || stain) html.dataset.casePollution = tracking ? 'tracking' : 'stain';
    else delete html.dataset.casePollution;
  }

  function publish() {
    const state = read();
    syncAmbient(state);
    document.dispatchEvent(new CustomEvent('cmcasestatechange', { detail: state }));
  }

  function reportStorageError(retry) {
    if (!storageError) {
      storageError = document.createElement('dialog');
      storageError.className = 'cm-case-storage-error';
      storageError.setAttribute('aria-label', '记录保存失败');
      storageError.setAttribute('aria-describedby', 'cm-case-storage-error-message');
      storageError.innerHTML = '<p id="cm-case-storage-error-message">未能保存这次操作。请检查浏览器的存储空间和权限，再重试。</p><form method="dialog"><button>关闭</button><button type="button">重试</button></form>';
    }
    const retryButton = storageError.querySelector('button[type="button"]');
    retryButton.hidden = !retry;
    retryButton.onclick = retry && (() => {
      storageError.close();
      retry();
    });
    if (!storageError.open) {
      document.body.append(storageError);
      storageError.showModal();
    }
  }

  function commit(key, state, retry, requireLocalStorage = false) {
    if (key !== scope('state')) return false;
    const data = JSON.stringify({...state, revision: integer(state.revision) + 1});
    try {
      localStorage.setItem(key, data);
      try { sessionStorage.removeItem(key); } catch {}
    } catch {
      if (requireLocalStorage) {
        reportStorageError(retry);
        return null;
      }
      try {
        sessionStorage.setItem(key, data);
      } catch {
        reportStorageError(retry);
        return null;
      }
    }
    publish();
    return true;
  }

  function receipt(state, key, change) {
    return state.events[key] = {
      at: Number.isFinite(change.at) ? change.at : stamp(),
      title: change.title || key,
      location: change.location || '',
      applied: false,
      violation: false,
      waived: false
    };
  }

  function project(state, event, eventKey, change, leaveDelta = 0) {
    // Keep the issued receipt and its rewards. Only the ending's affected fields rewind.
    const rewind = change.reversible ? {
      leave: Math.min(leaveDelta, 0), flags: Object.create(null)
    } : null;
    if (typeof change.protection === 'boolean') {
      if (rewind) rewind.protection = { value: state.protection, owner: state.fieldOwners.protection };
      state.protection = change.protection;
      state.fieldOwners.protection = eventKey;
    }
    const changes = Object.create(null);
    if (typeof change.flag === 'string' && change.flag) changes[change.flag] = true;
    Object.assign(changes, change.flags);
    if (typeof change.clearFlag === 'string') changes[change.clearFlag] = undefined;
    for (const [flag, value] of Object.entries(changes)) {
      if (rewind) rewind.flags[flag] = { value: state.flags[flag], owner: state.fieldOwners.flags[flag] };
      if (value === undefined) delete state.flags[flag];
      else state.flags[flag] = value;
      state.fieldOwners.flags[flag] = eventKey;
    }
    if (rewind) {
      event.rewind = rewind;
      event.rewound = false;
    }
  }

  function rewind(eventKey) {
    const key = scope('state');
    if (!key) return false;
    const state = stored(key);
    const event = state.events[eventKey];
    if (!event?.rewind || event.rewound) return false;
    const { protection, flags, leave } = event.rewind;
    if (protection && state.fieldOwners.protection === eventKey) {
      state.protection = protection.value;
      state.fieldOwners.protection = protection.owner;
    }
    for (const [flag, previous] of Object.entries(flags)) {
      if (state.fieldOwners.flags[flag] !== eventKey) continue;
      if (Object.hasOwn(previous, 'value')) state.flags[flag] = previous.value;
      else delete state.flags[flag];
      if (previous.owner) state.fieldOwners.flags[flag] = previous.owner;
      else delete state.fieldOwners.flags[flag];
    }
    if (leave < 0) state.leave = Math.min(2, state.leave - leave);
    event.rewound = true;
    delete event.rewind;
    return commit(key, state);
  }

  function applyPollution(state, event, eventKey, change, contactId) {
    const type = change.pollution;
    if (!types.has(type)) return;
    const current = state.pollution[type];
    if (contactId) (event.contacts ||= []).push(contactId);
    else if (current) return;
    const mark = {
      eventKey: contactId ? `${eventKey}:contact:${contactId}` : eventKey,
      source: change.source || change.title || eventKey,
      at: Number.isFinite(change.contactAt) ? change.contactAt : event.at
    };
    // A new contact invalidates older cleanup without extending an existing deadline.
    if (type === 'stain') mark.deadline = Math.min(mark.at + stainTimeout, current?.deadline ?? Infinity);
    state.pollution[type] = mark;
  }

  function apply(eventKey, change = {}, {requireLocalStorage = false} = {}) {
    const key = scope('state');
    if (!key || typeof eventKey !== 'string' || !eventKey) return false;
    const state = stored(key);
    if (types.has(change.clear) && change.clearEvent &&
        state.pollution[change.clear]?.eventKey !== change.clearEvent) return false;
    const previous = state.events[eventKey];
    const contactId = types.has(change.pollution) && typeof change.contactId === 'string' ? change.contactId : '';
    const replay = previous?.rewound && change.reversible && !previous.waived;
    if (contactId && previous?.contacts?.includes(contactId)) return false;
    if (previous && !replay && !contactId) return false;
    const event = previous || receipt(state, eventKey, change);
    let leaveDelta = 0;
    if (!previous || replay) {
      const beforeLeave = state.leave;
      const leaveChange = integer(change.leave);
      if (leaveChange < 0 || !previous) state.leave = Math.max(0, Math.min(state.leave + leaveChange, 2));
      leaveDelta = state.leave - beforeLeave;
      project(state, event, eventKey, change, leaveDelta);
    }
    if (previous) {
      if (contactId) applyPollution(state, event, eventKey, change, contactId);
      return commit(key, state, undefined, requireLocalStorage);
    }
    event.applied = true;
    event.violation = Boolean(change.violation || change.strikes);
    event.points = Math.max(-state.points, integer(change.points));
    state.points += event.points;
    event.leave = leaveDelta;
    if (change.waiver === 1 && state.waiver === 0) {
      state.waiver = 1;
      event.waiver = 1;
    }
    const effect = change.effect;
    if (effect?.id && Number.isFinite(effect.until) && effect.until > event.at) {
      state.effects[effect.id] = effect.until;
      event.effect = effect;
    }
    if (types.has(change.clear)) state.pollution[change.clear] = null;
    applyPollution(state, event, eventKey, change, contactId);
    if (state.pollution.stain && integer(change.stainTravelMs) > 0 &&
        (!change.stainEvent || change.stainEvent === state.pollution.stain.eventKey)) {
      state.pollution.stain.deadline -= change.stainTravelMs;
    }
    return commit(key, state, undefined, requireLocalStorage);
  }

  const hasWaiver = () => stored().waiver === 1;
  function hasEffect(id, date = now()) {
    const state = stored();
    if (+date >= state.effects[id] || !state.effects[id]) return false;
    return Object.values(state.events).some(event =>
      event.effect?.id === id && event.effect.until === state.effects[id] && event.at <= +date);
  }
  const canRedeem = eventKey => {
    const state = stored();
    return Boolean(eventKey && state.waiver === 1 && !state.events[eventKey]?.waived);
  };

  function redeem(eventKey, metadata = {}) {
    const key = scope('state');
    if (!key || typeof eventKey !== 'string' || !eventKey) return false;
    const state = stored(key);
    if (!state.waiver || state.events[eventKey]?.waived) return false;
    const event = state.events[eventKey] || receipt(state, eventKey, metadata);
    state.waiver = 0;
    event.waived = true;
    event.waivedAt = stamp();
    return commit(key, state);
  }

  function exchange() {
    const key = scope('state');
    if (!key) return false;
    const state = stored(key);
    if (state.waiver || state.points < price) return false;
    state.exchangeCount++;
    const event = receipt(state, 'EHR:exchange:' + state.exchangeCount, {
      title: '官方违规豁免权兑换', location: '员工服务台'
    });
    event.applied = true;
    event.points = -price;
    event.waiver = 1;
    state.points -= price;
    state.waiver = 1;
    return commit(key, state);
  }

  function dateKey(date = now()) {
    return [
      String(date.getFullYear()).padStart(4, '0'),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-');
  }

  function dateIndex(day) {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return NaN;
    const date = new Date(day + 'T00:00:00Z');
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) return NaN;
    return date.getTime() / dayMs;
  }

  function requestLeave(eventKey, start, end = start, date = now()) {
    const key = scope('state');
    if (!key || typeof eventKey !== 'string' || !eventKey) return false;
    const state = stored(key);
    if (state.events[eventKey]) return false;
    const first = dateIndex(start);
    const last = dateIndex(end);
    const today = dateIndex(dateKey(date));
    if (!Number.isFinite(first) || !Number.isFinite(last) || !Number.isFinite(today) ||
        first - today < 3 || last < first || last - first > 1) return false;
    const conflict = Object.values(state.events).some(event => event.leaveApproval &&
      first <= dateIndex(event.leaveApproval.end) && last >= dateIndex(event.leaveApproval.start));
    if (conflict) return false;
    const event = receipt(state, eventKey, {
      title: '休假审批通过', location: '主楼 EHR', at: date.getTime()
    });
    event.applied = true;
    event.leaveApproval = { start, end };
    return commit(key, state);
  }

  function settleLeave(eventKey, dates, metadata = {}) {
    const key = scope('state');
    if (!key || typeof eventKey !== 'string' || !eventKey ||
        !Array.isArray(dates) || dates.some(day => !Number.isFinite(dateIndex(day)))) return null;
    const state = stored(key);
    const previous = state.events[eventKey];
    if (previous && !previous.rewound) return previous.attendance || null;
    const days = [...new Set(dates)].sort();
    const approved = Object.values(state.events)
      .filter(event => event.leaveApproval && (!Number.isFinite(metadata.approvedBefore) || event.at <= metadata.approvedBefore))
      .map(event => event.leaveApproval);
    const covered = days.filter(day => approved.some(period => day >= period.start && day <= period.end));
    const outstanding = days.length - covered.length;
    const used = Math.min(outstanding, state.leave);
    const uncovered = outstanding - used;
    const event = previous || receipt(state, eventKey, { title: '主楼考勤核销', location: '主楼 EHR', ...metadata });
    if (event.attendance) {
      event.attendanceHistory ||= [];
      event.attendanceHistory.push(event.attendance);
    }
    event.applied = true;
    event.leave = -used;
    event.attendance = { days, covered, used, uncovered };
    state.leave -= used;
    if (uncovered) project(state, event, eventKey, { protection: false, reversible: metadata.reversible }, -used);
    else event.rewound = false;
    return commit(key, state) ? event.attendance : null;
  }

  function destination(href) {
    let target;
    try { target = new URL(href, location.href); } catch { return null; }
    if (target.protocol !== site.protocol || target.host !== site.host ||
        !target.pathname.startsWith(site.pathname) ||
        !/^(?:(?:rooms|records)\/)?[a-z0-9-]+\.html$/i.test(target.pathname.slice(site.pathname.length)) ||
        (target.pathname === hr.pathname && target.hash === hr.hash)) return null;
    return target;
  }

  function beginInterview(href) {
    const key = scope('state');
    const target = destination(href);
    if (!key || !target) return '';
    const state = stored(key);
    if (state.interview) return '';
    const open = Object.entries(state.events).filter(([, event]) =>
      event.violation && !event.waived && event.reviewed == null);
    if (open.length < 3) return '';
    state.interviews++;
    state.interview = {
      id: state.interviews, at: stamp(), destination: target.href,
      events: open.map(([id]) => id)
    };
    return commit(key, state, () => navigateTo(target.href)) ? hr.href : null;
  }

  function finishInterview() {
    const key = scope('state');
    if (!key) return '';
    const state = stored(key);
    if (!state.interview) return '';
    const target = destination(state.interview.destination);
    const at = stamp();
    for (const id of state.interview.events) {
      if (state.events[id]) state.events[id].reviewed = at;
    }
    const event = receipt(state, 'EHR:interview:' + state.interview.id, {
      title: '谈话记录第二稿 · 约谈完成', location: '人事办公室', at
    });
    event.applied = true;
    state.interview = null;
    if (!commit(key, state) || !target) return '';
    interviewReturn = target.href;
    return interviewReturn;
  }

  function clear() {
    const key = scope('state');
    if (!key) return;
    const ownerPrefix = key.slice(0, -'state'.length);
    for (const area of ['localStorage', 'sessionStorage']) {
      try {
        const storage = window[area];
        for (let index = storage.length - 1; index >= 0; index--) {
          const item = storage.key(index);
          if (item?.startsWith(ownerPrefix)) storage.removeItem(item);
        }
      } catch {}
    }
    publish();
  }

  function detourToInterview(href) {
    const target = destination(href);
    if (!target || (target.pathname === location.pathname && target.search === location.search)) return '';
    const fromRoom = Boolean(document.body.dataset.room);
    const toRoom = target.pathname.slice(site.pathname.length).startsWith('rooms/');
    return fromRoom || toRoom ? beginInterview(target.href) : '';
  }

  function navigateTo(href) {
    const detour = detourToInterview(href);
    if (detour !== null) location.assign(detour || href);
  }

  function guardAnchor(event) {
    if (event.defaultPrevented || event.button > 0 ||
        event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    const link = event.target?.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const detour = detourToInterview(link.href);
    if (detour === '') return;
    event.preventDefault();
    if (detour) location.assign(detour);
  }

  window.CMCaseState = {
    read, apply, rewind, scope, clear, hasWaiver, hasEffect, canRedeem, redeem, exchange, price,
    dateKey, requestLeave, settleLeave, navigateTo, finishInterview, encounterChance
  };
  // Run after page interactions such as links that open the handbook drawer.
  window.addEventListener('click', guardAnchor);
  window.navigation?.addEventListener('navigate', event => {
    // Finish the saved trip before newer records can trigger another interview.
    if (event.navigationType === 'replace' && event.destination.url === interviewReturn) {
      interviewReturn = '';
      return;
    }
    if (!event.cancelable || event.hashChange || event.downloadRequest || event.navigationType === 'reload') return;
    const detour = detourToInterview(event.destination.url);
    if (detour === '') return;
    event.preventDefault();
    if (detour) queueMicrotask(() => location.assign(detour));
  });
  document.addEventListener('cmidentitychange', publish);
  window.addEventListener('pageshow', publish);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === window.CMEmployee?.key || event.key === scope('state')) publish();
  });
  syncAmbient();
})();
