(() => {
  'use strict';

  const incident = window.CMIncident;
  const objects = [];
  const actions = [];
  const owned = new WeakSet();
  const interactive = 'a[href], button, input, select, textarea, label, summary, [role="button"]';
  const adjacent = `${interactive}, audio, canvas, iframe, img, svg, video, table, thead, tbody, tfoot, tr, ul, ol, dl`;
  const transient = '.cm-incident-dialog, .cm-incident-local, .cm-pointer-surface';
  let nextId = 0;
  let frame = 0;
  let expanded;
  let observer;
  let local = [];
  let scopes = [];
  let selector = '';

  function inRoom(binding, room) {
    return !binding.room || (Array.isArray(binding.room) ? binding.room.includes(room) : binding.room === room);
  }

  function visible(element) {
    return element?.isConnected && !element.closest('[hidden], [inert]') &&
      element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
  }

  function optionsFor(binding, anchor, trigger, host) {
    if (!visible(anchor)) return false;
    const options = {host, ...binding.context?.(anchor), anchor, trigger};
    const ctx = incident.context(options);
    if (ctx.identity?.kind !== 'employee' || !inRoom(binding, ctx.room) || (binding.when && !binding.when(ctx))) return false;
    return options;
  }

  function matching(binding, options) {
    if (!options) return [];
    const ctx = incident.context(options);
    return binding.nodes.filter(id => incident.available(id, options)).map(id => {
      const {title} = incident.nodes.get(id);
      return {id, title: String(typeof title === 'function' ? title(ctx) : title || binding.label)};
    });
  }

  function liveOptions(binding, id, anchor, trigger, host) {
    // The station can close or change while the choice dialog is open.
    const current = () => {
      const options = optionsFor(binding, anchor, trigger, host);
      return options && incident.available(id, options) && options;
    };
    const options = current();
    return options && {...options, liveContext: current};
  }

  function button(label, className) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = className;
    control.textContent = label;
    return control;
  }

  function clearExpanded(mount) {
    if (expanded !== mount) return;
    expanded = undefined;
    mount.trigger.setAttribute('aria-expanded', 'false');
  }

  function closeList(mount) {
    if (mount.list.matches(':popover-open')) mount.list.hidePopover();
    clearExpanded(mount);
  }

  function positionList() {
    if (!expanded) return;
    const {list, trigger} = expanded;
    const screen = document.documentElement;
    const box = trigger.getBoundingClientRect();
    const edge = 8;
    if (!visible(trigger) || box.bottom <= 0 || box.top >= screen.clientHeight) {
      closeList(expanded);
      return;
    }

    const below = screen.clientHeight - box.bottom - edge * 2;
    const above = box.top - edge * 2;
    const upwards = list.scrollHeight > below && above > below;
    list.style.maxHeight = `${Math.max(0, upwards ? above : below)}px`;
    const width = list.offsetWidth;
    const left = Math.max(edge, Math.min(box.left, screen.clientWidth - width - edge));
    list.style.left = `${left}px`;
    list.style.top = `${upwards ? box.top - edge - list.offsetHeight : box.bottom + edge}px`;
  }

  function openNode(binding, mount, id) {
    const options = liveOptions(binding, id, mount.anchor, mount.trigger, mount.target);
    if (!options) {
      queueRefresh();
      return;
    }
    if (expanded === mount) closeList(mount);
    incident.open(id, options);
  }

  function updateList(binding, mount, entries) {
    if (entries.length === mount.entries.length && entries.every(({id, title}, i) => id === mount.entries[i].id && title === mount.entries[i].title)) return;
    if (entries.length <= 1) {
      if (expanded === mount) closeList(mount);
      mount.trigger.removeAttribute('aria-expanded');
      mount.trigger.removeAttribute('aria-controls');
      mount.list.replaceChildren();
      mount.entries = entries;
      return;
    }

    const previouslyFocused = document.activeElement;
    const index = [...mount.list.children].indexOf(previouslyFocused);
    const focusedId = mount.entries[index]?.id;
    const rows = entries.map(({id, title}) => {
      const row = button(title, 'cm-scene-task');
      row.addEventListener('click', () => openNode(binding, mount, id));
      return row;
    });
    mount.entries = entries;
    mount.trigger.setAttribute('aria-controls', mount.list.id);
    mount.trigger.setAttribute('aria-expanded', String(expanded === mount));
    mount.list.replaceChildren(...rows);
    if (index >= 0) (rows[entries.findIndex(({id}) => id === focusedId)] || rows[0])?.focus({preventScroll: true});
    if (expanded === mount) positionList();
  }

  function attach(binding, anchor, target, after) {
    const host = document.createElement('span');
    host.className = 'cm-scene-object';
    owned.add(host);
    const trigger = button(binding.label, 'cm-scene-trigger');
    trigger.id = `cm-scene-object-${binding.id}`;
    const list = document.createElement('span');
    list.className = 'cm-scene-list';
    list.id = `cm-scene-list-${binding.id}`;
    list.setAttribute('popover', 'auto');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', binding.label);
    const mount = {anchor, host, trigger, list, target, entries: []};
    list.addEventListener('beforetoggle', event => {
      if (event.newState === 'closed') clearExpanded(mount);
    });
    trigger.addEventListener('click', () => {
      const entries = matching(binding, optionsFor(binding, anchor, trigger, target));
      if (!entries.length) return queueRefresh();
      if (entries.length === 1) return openNode(binding, mount, entries[0].id);
      if (expanded === mount) return closeList(mount);
      if (expanded) closeList(expanded);
      updateList(binding, mount, entries);
      expanded = mount;
      trigger.setAttribute('aria-expanded', 'true');
      trigger.focus({preventScroll: true});
      list.showPopover({source: trigger});
      positionList();
      if (expanded === mount) list.firstElementChild?.focus({preventScroll: true});
    });
    host.append(trigger, list);
    if (after) target.after(host);
    else target.append(host);
    return mount;
  }

  function remove(binding) {
    const mount = binding.mount;
    if (!mount) return;
    binding.mount = undefined;
    if (expanded === mount) closeList(mount);
    mount.host.remove();
  }

  function update(binding) {
    binding.anchorElement = undefined;
    const mount = binding.mount;
    for (const anchor of document.querySelectorAll(binding.anchor)) {
      if (!visible(anchor)) continue;
      binding.anchorElement ||= anchor;
      let target = anchor.closest(adjacent) || anchor;
      while (target && !(target.parentElement instanceof HTMLElement)) target = target.parentElement;
      if (!target) continue;
      let enclosing = target.parentElement.closest(interactive);
      while (enclosing) {
        target = enclosing;
        enclosing = target.parentElement.closest(interactive);
      }
      const after = binding.after || target !== anchor || anchor.matches(adjacent);
      const current = mount?.host.isConnected && mount.anchor === anchor && mount.target === target &&
        mount.host.parentElement === (after ? target.parentElement : target) ? mount : undefined;
      const options = optionsFor(binding, anchor, current?.trigger || anchor, target);
      const entries = matching(binding, options);
      if (!entries.length) continue;
      if (!current) remove(binding);
      binding.anchorElement = anchor;
      binding.mount = current || attach(binding, anchor, target, after);
      updateList(binding, binding.mount, entries);
      return;
    }
    remove(binding);
  }

  function refresh() {
    frame = 0;
    const {identity, room} = incident.context();
    local = [];
    for (const binding of objects) {
      if (identity?.kind !== 'employee' || !inRoom(binding, room)) remove(binding);
      else {
        local.push(binding);
        update(binding);
      }
    }
    scopes = [...new Set(local.map(({anchorElement}) => anchorElement?.closest('#stationConsole') || anchorElement).filter(Boolean))];
    selector = local.map(({anchor}) => anchor).join(',');
  }

  function queueRefresh() {
    if (!frame && objects.length) frame = requestAnimationFrame(refresh);
  }

  function sceneChanged(records) {
    if (frame || !local.length) return;
    if (local.some(({mount}) => mount && (!mount.anchor.isConnected || !mount.host.isConnected))) return queueRefresh();

    // Ignore the object's own updates and the pointer effect's moving hover class.
    const withoutHover = value => value?.replace(/(?:^|\s)cm-lag-hover(?=\s|$)/g, '').trim() || '';
    const changed = records.some(record => {
      const {target} = record;
      if (!(target instanceof Element) || target.closest(`.cm-scene-object, ${transient}`)) return false;
      const related = scopes.some(scope => target.contains(scope) || scope.contains(target));
      if (record.type === 'attributes') {
        if (record.attributeName === 'class' && withoutHover(record.oldValue) === withoutHover(target.getAttribute('class'))) return false;
        return related || target.matches(selector) || Boolean(target.querySelector(selector));
      }
      const structural = node => node instanceof Element && !owned.has(node) && !node.matches(transient);
      const added = [...record.addedNodes].filter(structural);
      const removed = [...record.removedNodes].some(structural);
      return (related && (added.length || removed)) || added.some(node => node.matches(selector) || node.querySelector(selector));
    });
    if (changed) queueRefresh();
  }

  function onClick(event) {
    queueRefresh();
    if (event.defaultPrevented || !(event.target instanceof Element) || event.target.closest('.cm-scene-object')) return;
    for (const binding of actions) {
      const anchor = event.target.closest(binding.selector);
      if (!anchor || anchor.closest(':disabled, [aria-disabled="true"]')) continue;
      const options = liveOptions(binding, binding.id, anchor, anchor, anchor);
      if (!options) continue;
      const result = binding.action === undefined ? incident.open(binding.id, options) : incident.resolve(binding.id, binding.action, options);
      if (result) {
        event.preventDefault();
        return;
      }
    }
  }

  function start() {
    if (observer || !objects.length) return;
    observer = new MutationObserver(sceneChanged);
    observer.observe(document.body, {childList: true, subtree: true, attributes: true, attributeOldValue: true});
    queueRefresh();
  }

  window.CMScene = {
    object(binding) {
      objects.push({...binding, id: ++nextId, nodes: [...new Set(binding.nodes)]});
      if (document.readyState !== 'loading') start();
      queueRefresh();
    },
    action(selector, id, action, options) {
      actions.push({...options, selector, id, action});
    },
    refresh: queueRefresh
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  for (const event of ['cmclockchange', 'cmidentitychange', 'cmcasestatechange', 'cmshift', 'cmstationmark', 'change']) {
    document.addEventListener(event, queueRefresh);
  }
  document.addEventListener('click', onClick);
  window.addEventListener('storage', queueRefresh);
  window.addEventListener('pageshow', queueRefresh);
  window.addEventListener('resize', positionList);
  window.addEventListener('scroll', positionList, {capture: true, passive: true});
})();
