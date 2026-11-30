(() => {
  'use strict';

  const base = new URL('.', document.currentScript.src);
  const canteen = new URL('rooms/canteen.html', base);
  const ending = new URL('ending.html', base);
  const key = 'chengming_meal_ending_v1';
  const namePrefix = key + ':';
  const endings = new Set(['meal-unreported', 'meal-off-menu', 'meal-reported']);
  const url = () => new URL(location.href);
  const onPage = page => location.origin === page.origin && location.pathname === page.pathname;
  let fromCache = false;
  window.addEventListener('pageshow', event => { fromCache = event.persisted; }, true);

  // Older standalone receipts may have been carried in the tab name on file://.
  function matching(ref) {
    const owner = window.CMEmployee?.owner();
    if (!ref || !owner) return null;
    let session, tab;
    try { session = sessionStorage.getItem(key); } catch {}
    if (window.name.startsWith(namePrefix)) tab = window.name.slice(namePrefix.length);
    for (const data of [tab, session]) {
      if (!data) continue;
      try {
        const receipt = JSON.parse(data);
        if (receipt?.ref === ref && typeof receipt.owner === 'string' &&
            (receipt.owner === owner || 'legacy/' + receipt.owner === owner) &&
            endings.has(receipt.id) && receipt.snapshot && typeof receipt.snapshot === 'object') {
          return { ...receipt, snapshot: { ...receipt.snapshot, owner } };
        }
      } catch {}
    }
    return null;
  }

  function current() {
    return onPage(ending) ? matching(url().searchParams.get('ref')) : null;
  }

  function back() {
    const receipt = current();
    const dest = new URL(canteen);
    if (receipt) {
      dest.search = receipt.search;
      dest.hash = receipt.hash;
      dest.searchParams.set('cm-resume', receipt.ref);
    }
    location.replace(dest.href);
  }

  function resume() {
    if (!onPage(canteen)) return null;
    const here = url();
    const viaHistory = fromCache || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    const ref = here.searchParams.get('cm-resume') || (viaHistory && history.state?.cmMealDeparture);
    if (!ref) return null;
    const receipt = matching(ref);
    const state = { ...history.state };
    delete state.cmMealDeparture;
    here.searchParams.delete('cm-resume');
    history.replaceState(state, '', here.href);
    if (!receipt) return null;
    try { sessionStorage.removeItem(key); } catch {}
    if (window.name.startsWith(namePrefix)) window.name = '';
    const restoreScroll = () => requestAnimationFrame(() => window.scrollTo({top: receipt.scroll, behavior: 'instant'}));
    if (document.readyState === 'complete') restoreScroll();
    else window.addEventListener('load', restoreScroll, {once: true});
    return receipt.snapshot;
  }

  window.CMEnding = { current, back, resume };
})();
