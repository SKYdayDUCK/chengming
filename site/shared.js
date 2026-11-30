(() => {
  'use strict';
  const legacyKey = 'chengming_fieldnotes_v1';
  const memory = new Map();
  const empty = () => ({ marks: [], visits: [] });
  const notesKey = owner => legacyKey + ':' + encodeURIComponent(owner);
  function decoded(entry) {
    try {
      const saved = JSON.parse(entry);
      return saved && Array.isArray(saved.marks) && Array.isArray(saved.visits) ? saved : empty();
    } catch {
      return empty();
    }
  }
  function read() {
    const owner = window.CMEmployee?.owner();
    if (!owner) return empty();
    const key = notesKey(owner);
    if (memory.has(key)) return decoded(memory.get(key));
    try {
      const saved = localStorage.getItem(key);
      if (saved) return decoded(saved);
      if (owner.startsWith('legacy/')) {
        const previous = localStorage.getItem(legacyKey);
        if (previous) {
          localStorage.setItem(key, previous);
          localStorage.removeItem(legacyKey);
          return decoded(previous);
        }
      }
    } catch {}
    return empty();
  }
  function remember(group, id) {
    const owner = window.CMEmployee?.owner();
    if (!owner) return;
    const key = notesKey(owner);
    const state = read();
    if (state[group].includes(id)) return;
    state[group].push(id);
    const data = JSON.stringify(state);
    try { localStorage.setItem(key, data); memory.delete(key); } catch { memory.set(key, data); }
  }
  function reserveText(element, variants, inline = false) {
    let stack = element.firstElementChild;
    if (!stack?.classList.contains('cm-text-stack')) {
      stack = document.createElement('span');
      stack.className = 'cm-text-stack';
      const current = document.createElement('span');
      current.append(...element.childNodes);
      stack.append(current);
      element.append(stack);
    }
    stack.classList.toggle('cm-text-inline', inline);
    // Alternatives contribute their wrapped size but stay out of visible and accessible text.
    const samples = [...new Set(variants)].map(variant => {
      const sample = document.createElement('span');
      sample.dataset.cmText = typeof variant === 'string' ? variant : variant.text;
      if (typeof variant !== 'string' && variant.className) sample.className = variant.className;
      sample.setAttribute('aria-hidden', 'true');
      return sample;
    });
    const current = stack.firstElementChild;
    stack.replaceChildren(current, ...samples);
    return current;
  }
  window.CM = { read, reserveText, mark: id => remember('marks', id), visit: id => remember('visits', id), clear() {
    const owner = window.CMEmployee?.owner();
    if (!owner) return;
    const key = notesKey(owner);
    memory.delete(key);
    try {
      localStorage.removeItem(key);
      if (owner.startsWith('legacy/')) localStorage.removeItem(legacyKey);
    } catch {}
  }};
  read();
  document.addEventListener('click', event => {
    for (const menu of document.querySelectorAll('.mobile-nav[open]')) {
      if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') document.querySelectorAll('.mobile-nav[open]').forEach(menu => { menu.open = false; menu.querySelector('summary').focus(); });
  });
})();
