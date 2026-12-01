(() => {
  'use strict';
  const assets = new URL('.',document.currentScript.src);
  const archive = new URL('handbook.html',assets);
  const style = name => {
    const url = new URL(name,assets).href;
    if (![...document.styleSheets].some(sheet => sheet.href === url)) {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = url;
      const drawerStyle = document.querySelector('link[data-reader-style]');
      if (name === 'reader-drawer.css') css.dataset.readerStyle = '';
      document.head.insertBefore(css,drawerStyle);
    }
  };
  style('reader-drawer.css');
  const tab = document.createElement('button');
  tab.type = 'button'; tab.className = 'reader-call'; tab.textContent = '员工守则';
  tab.title = '员工守则 · Alt+M'; tab.setAttribute('aria-keyshortcuts','Alt+M');
  tab.setAttribute('aria-controls','readerDrawer'); tab.setAttribute('aria-haspopup','dialog');
  tab.setAttribute('aria-expanded','false');
  const panel = document.createElement('dialog');
  panel.id = 'readerDrawer'; panel.className = 'reader-drawer'; panel.setAttribute('aria-label','侧边合规手册');
  panel.innerHTML = '<div class="reader-top"><span>行政与合规中心签发</span><button type="button" class="reader-x" aria-label="收起守则" autofocus>×</button></div><div class="reader-pages"></div><div class="reader-foot"><a class="reader-archive">打开独立归档页 ↗</a><button type="button" class="reader-close">收起守则</button></div>';
  const pages = panel.querySelector('.reader-pages'), go = panel.querySelector('.reader-archive');
  go.href = archive.href; go.dataset.standalone = '';
  document.body.append(tab,panel);
  let book, loading, returnTo, queuedOpen, serial = 0;
  let closing = false, backPending = false;

  function motion() {
    return panel.getAnimations({subtree:true}).filter(({animationName}) =>
      animationName === 'reader-slide' || animationName === 'reader-shade');
  }

  function requireLocal(name) {
    return new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.onload = resolve; script.onerror = () => {script.remove();reject(new Error(name));};
      script.src = new URL(name,assets); document.head.append(script);
    });
  }
  async function prepare() {
    style('handbook.css');
    if (!window.CMEmployee) await requireLocal('identity.js');
    if (!window.CMRulePages) await requireLocal('rule-text.js');
    if (!window.CMClock) await requireLocal('local-clock.js');
    if (!window.CMPapers) await requireLocal('rule-shelf.js');
    if (!window.CMHandbook) await requireLocal('handbook.js');
  }
  function updateArchive(chapter, archivedChapter) {
    const target = new URL(archive.href);
    target.hash = archivedChapter;
    if (go.href !== target.href) go.href = target.href;
    const saved = history.state?.cmReader;
    if (panel.open && saved && saved.chapter !== chapter) {
      history.replaceState({...history.state,cmReader:{chapter}},'');
    }
  }
  async function open(chapter,trigger,push) {
    if (document.body.classList.contains('locked')) return;
    if (push && backPending) {
      queuedOpen = {chapter,trigger};
      return;
    }
    const request = ++serial;
    const reversing = closing;
    closing = false;
    if (push && !history.state?.cmReader) history.pushState({...history.state,cmReader:{chapter}},'');
    if (!panel.open) {
      returnTo = trigger || document.activeElement;
      panel.showModal();
      document.documentElement.classList.add('reader-open');
      tab.setAttribute('aria-expanded','true');
    } else if (reversing) {
      motion().forEach(animation => animation.reverse());
    }
    try {
      if (!book) {
        loading ??= prepare().catch(error => {loading=null; throw error;});
        await loading;
      }
      if (!panel.open || request !== serial) return;
      if (!book) book = CMHandbook.mount(pages,{drawer:true,initial:chapter,onRender:updateArchive});
      else if (!reversing || chapter !== book.current()) book.openChapter(chapter);
      window.CMPortal?.readBook(panel, trigger);
    } catch {
      if (panel.open && request === serial) pages.textContent = '归档服务暂不可用。';
    }
  }
  function close(fromHistory) {
    if (!panel.open || closing) return;
    closing = true;
    const request = ++serial;
    const finish = () => {
      if (request !== serial) return;
      closing = false;
      panel.close();
      document.documentElement.classList.remove('reader-open'); tab.setAttribute('aria-expanded','false');
      const focus = returnTo?.isConnected && returnTo.getClientRects().length ? returnTo : tab;
      focus.focus({preventScroll:true});
      if (!fromHistory && history.state?.cmReader) {
        backPending = true;
        history.back();
      }
    };
    const active = motion().filter(animation => animation.currentTime > 0);
    if (!active.length) {
      finish();
      return;
    }
    active.forEach(animation => animation.reverse());
    // The opening animation's finished promise can still be resolved until the direction changes.
    Promise.allSettled(active.map(animation => animation.ready.then(() => animation.finished))).then(finish);
  }
  panel.querySelectorAll('button.reader-close,button.reader-x').forEach(b => b.onclick = () => close(false));
  panel.addEventListener('cancel',e => {e.preventDefault();close(false);});
  panel.addEventListener('click',e => {
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(false);
  });
  tab.addEventListener('click',() => open('',tab,true));
  document.addEventListener('keydown',e => {
    if (document.body.classList.contains('locked')) return;
    if (e.isComposing || e.repeat || e.ctrlKey || e.metaKey || e.shiftKey || !e.altKey || e.code !== 'KeyM') return;
    if (e.target.matches?.('input,textarea,select,[contenteditable=true]')) return;
    e.preventDefault();
    if (panel.open && !closing) close(false);
    else open(closing ? book?.current() || history.state?.cmReader?.chapter || '' : '',document.activeElement,true);
  });
  document.addEventListener('click',e => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.hasAttribute('download') || a.hasAttribute('data-standalone') || (a.target && a.target !== '_self')) return;
    const target = new URL(a.href);
    if (target.protocol !== archive.protocol || target.host !== archive.host || target.pathname !== archive.pathname) return;
    e.preventDefault(); open(target.hash.slice(1),a,true);
  });
  window.addEventListener('popstate',e => {
    const next = queuedOpen;
    backPending = false;
    queuedOpen = null;
    if (next) open(next.chapter,next.trigger,true);
    else if (e.state?.cmReader) open(e.state.cmReader.chapter || '',null,false);
    else close(true);
  });
  function restoreReader() {
    if (history.state?.cmReader) open(history.state.cmReader.chapter || '',null,false);
  }
  window.addEventListener('pageshow',restoreReader);
  document.addEventListener('cm:homeenter',restoreReader);
})();
