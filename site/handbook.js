(() => {
  'use strict';

  const shelf = window.CMPapers, catalog = window.CMRulePages;
  const tabs = {local:'本场所守则', company:'通用总则', research:'岗位规范', dorm:'公寓条例', archive:'归档'};
  const companyIds = ['company-1','company-2','company-3'];
  const dormIds = ['dorm-1','dorm-2','dorm-3'];
  const issued = new Set([1,7,8]);
  const issuedCompanyIds = companyIds.filter(id => {
    const {page,lines} = catalog[id];
    return lines.some((_,index) => issued.has(page + index));
  });

  function onsite() {
    const room = document.body.dataset.room;
    if (room === 'dorm') return dormIds;
    if (room && catalog[room]) return [room];
    const slug = document.body.dataset.record;
    if (slug && document.querySelector('.record-main > img') && window.CM?.read().visits.includes(slug) &&
        CMReels.matches(CMReels.reels.find(reel => reel.slug === slug))) {
      const sign = window.CMRuleObjects?.[slug]?.find(item => !item.kind);
      if (sign) return sign.sheets.filter(shelf.owns);
    }
    return [];
  }

  function part(id, date, allowed = () => true) {
    const rows = shelf.active(id,date).filter(({n}) => allowed(n));
    return {id, ordered:shelf.numbered(id), rows};
  }

  function postedDocument(ids, date, tab, source) {
    const first = ids[0];
    const sheet = catalog[first];
    const dorm = dormIds.includes(first);
    const named = first.startsWith('sticker-') || first.startsWith('hidden-') || first.endsWith('-slip');
    return {id:dorm ? 'dorm' : first, tab, title:named ? sheet.book+' · '+sheet.label : sheet.book,
      source:dorm ? '现场公示 · 澄明人才公寓' : source, parts:ids.map(id => part(id,date))};
  }

  function documents(hired, date) {
    const found = new Set(Object.keys(catalog).filter(shelf.owns));
    if (!hired) return [...found].filter(shelf.envelope).map(id => {
      const [title,text] = shelf.envelope(id);
      return {id, tab:'archive', title, source:'个人留存 · 行政收件联', parts:[{id, rows:[{n:0,text}]}]};
    });
    const all = [
      {id:'company', tab:'company', title:catalog['company-1'].book, source:'员工守则 · 全员通用制度',
        parts:companyIds.filter(id => found.has(id) || issuedCompanyIds.includes(id))
          .map(id => part(id,date,n => found.has(id) || issued.has(n)))},
      {id:'research', tab:'research', title:catalog['tech-1'].book, source:'员工守则 · 本岗位专属规范',
        parts:['tech-1','tech-2'].map(id => part(id,date))}
    ];
    const dorm = dormIds.filter(id => found.has(id));
    if (dorm.length) all.push(postedDocument(dorm,date,'dorm'));
    for (const id of found) {
      if (companyIds.includes(id) || dormIds.includes(id) || id.startsWith('tech-')) continue;
      const source = shelf.envelope(id) ? '个人留存 · 制度散页' : '个人留存 · 现场抄录';
      all.push(postedDocument([id],date,'archive',source));
    }
    return all;
  }
  function locate(entries,id) {
    return entries.find(entry => entry.id === id || entry.parts.some(part => part.id === id));
  }
  function printed(entry, date, animate = false) {
    const lists = [];
    for (const part of entry.parts) {
      if (!part.rows.length) continue;
      const list = shelf.list(part.rows,part.ordered,animate);
      if (part.ordered) {
        const folio = document.createElement('p');
        folio.className = 'book-folio';
        folio.textContent = catalog[part.id].label;
        lists.push(folio);
      }
      [...list.children].forEach((li,i) => {
        if (CMClock.isScheduled?.(part.id,part.rows[i].n)) li.classList.add('book-timed');
      });
      lists.push(list);
    }
    if (!lists.length) {
      const status = document.createElement('p');
      status.className = 'book-status';
      const fallback = '当前时段无特殊限行事项';
      const variants = animate ? CMClock.serviceOptions(entry.id) : [];
      const copy = variants.length ? CM.reserveText(status,[...variants,fallback]) : status;
      copy.textContent = CMClock.service(entry.id,date)?.title || fallback;
      lists.push(status);
    }
    return lists;
  }

  function mount(root, {drawer = false, initial = '', onSelect = () => {}, onRender = () => {}} = {}) {
    root.classList.add('cm-book');
    const prefix = drawer ? 'drawer' : 'bound';
    const id = name => drawer ? prefix+name : name;
    root.innerHTML = '<div class="book-cover"><div class="book-imprint">CHENGMING CENTER · COMPLIANCE MANUAL</div><'+(drawer?'h2':'h1')+' id="'+id('bookTitle')+'">员工守则与空间管理规范</'+(drawer?'h2':'h1')+'><p class="book-issued" id="'+id('issued')+'"></p></div><div class="book-layout"><div class="book-tabs" role="tablist" aria-label="制度目录" aria-orientation="vertical"></div><div class="book-stack"><div class="book-tools" hidden><label for="'+id('bookIndex')+'">制度目录</label><select id="'+id('bookIndex')+'" aria-label="切换已签收的规范章节"></select></div><article class="book-sheet" id="'+prefix+'Panel" aria-labelledby="'+id('sheetTitle')+'"><div class="book-topline"><span id="'+id('sheetSource')+'">行政与合规中心签发</span><time class="book-time"></time></div><p class="book-precedence" hidden>当前所处场所专属守则已置顶。依据总则第七条，身处本区域期间以本守则为最高优先级。</p><h2 id="'+id('sheetTitle')+'"></h2><div id="'+id('sheetLines')+'" class="book-lines"></div></article></div></div>';
    const get = s => root.querySelector(s);
    const rail = get('.book-tabs'), tools = get('.book-tools'), select = get('select');
    const paper = get('.book-sheet'), title = get('#'+id('sheetTitle')), lines = get('.book-lines');
    const preferred = {}, positions = {};
    let selectedTab = '', selectedId = '', pending = initial, menuKey, contentKey, lastIdentity = '';
    const currentChapter = () => selectedTab === 'local' ? 'local' : selectedId;
    const buttons = {};
    for (const [key,label] of Object.entries(tabs)) {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role','tab'); b.setAttribute('aria-controls',paper.id);
      b.id = prefix+'Tab-'+key; b.textContent = label; buttons[key] = b; rail.append(b);
      b.onclick = () => {
        positions[selectedTab] = paper.scrollTop;
        selectedTab = key; selectedId = preferred[key] || ''; pending = '';
        render(); paper.scrollTop = positions[key] || 0;
        onSelect(currentChapter());
      };
    }
    rail.addEventListener('keydown',e => {
      const available = Object.values(buttons).filter(b => !b.hidden);
      const from = available.indexOf(e.target);
      if (from < 0) return;
      const pos = {ArrowDown:from+1,ArrowUp:from-1,ArrowRight:from+1,ArrowLeft:from-1,Home:0,End:available.length-1}[e.key];
      if (pos === undefined) return;
      e.preventDefault();
      const b = available[(pos+available.length)%available.length];
      b.focus(); b.click();
    });

    function render() {
      const identity = CMEmployee.read(), hired = identity.kind === 'employee', date = CMClock.now();
      const identityKey = hired ? CMEmployee.owner() : identity.kind;
      const venue = drawer && hired ? onsite() : [];
      const archived = documents(hired,date);
      const local = venue.length ? postedDocument(venue,date,'local','澄明中心 / 场所最高优先级守则') : null;
      const entries = local ? [...archived,local] : archived;
      const available = new Set(entries.map(entry => entry.tab));
      if (lastIdentity !== identityKey) {
        lastIdentity = identityKey; selectedTab = ''; selectedId = '';
        for (const k of Object.keys(preferred)) { delete preferred[k]; delete positions[k]; }
      }
      if (pending) {
        const requested = locate(entries,pending);
        if (requested) {
          selectedTab = requested.tab; selectedId = requested.id;
        } else if (available.has(pending)) selectedTab = pending;
        pending = '';
      }
      if (!available.has(selectedTab)) selectedTab = hired ? (local?'local':'company') : 'archive';
      const options = entries.filter(entry => entry.tab === selectedTab);
      const current = locate(options,selectedId) || options[0];
      selectedId = current?.id || '';
      if (selectedId) preferred[selectedTab] = selectedId;
      root.dataset.edition = hired ? 'employee' : 'visitor';
      root.classList.toggle('book-late',hired && CMClock.isNight(date));
      if (drawer) get('#'+id('bookTitle')).textContent = '侧边合规手册';
      else document.title = (!hired && entries.length ? '侧边合规手册' : '员工守则')+' | 澄明科技';
      get('#'+id('issued')).textContent = hired ? (identity.name || '新员工')+' / 研发及技术岗 / 000000' : entries.length ? '个人电子签收版' : '';
      for (const [key,b] of Object.entries(buttons)) {
        b.hidden = !hired || !available.has(key);
        b.tabIndex = selectedTab === key ? 0 : -1;
        b.setAttribute('aria-selected',String(selectedTab === key));
      }
      rail.hidden = !hired;
      if (hired) {paper.setAttribute('role','tabpanel');paper.setAttribute('aria-labelledby',buttons[selectedTab].id);}
      else {paper.removeAttribute('role');paper.setAttribute('aria-labelledby',title.id);}
      const menu = JSON.stringify(options.map(({id,title}) => [id,title]));
      if (menu !== menuKey) {
        menuKey = menu; select.replaceChildren(...options.map(({id,title}) => new Option(title,id)));
      }
      tools.hidden = options.length < 2;
      select.value = selectedId;
      const clock = get('.book-time');
      clock.hidden = !hired; clock.textContent = hired ? '本地 '+CMClock.timeLabel(date) : '';
      get('.book-precedence').hidden = !(hired && local && selectedTab === 'local');
      const archiveChapter = archived.some(entry => entry.id === current?.id) ? current.id : '';
      onRender(currentChapter(),archiveChapter);
      const value = JSON.stringify([current,selectedTab,hired,current && !current.parts.some(p => p.rows.length) ? CMClock.service(current.id,date)?.title : '']);
      if (value === contentKey) return;
      contentKey = value;
      title.textContent = current?.title || '当前访客权限未下发本册。';
      get('#'+id('sheetSource')).textContent = current?.source || '行政与合规中心留存';
      lines.replaceChildren(...(current ? printed(current,date,hired) : []));
    }
    function openChapter(value) {
      pending = value; selectedTab = ''; selectedId = ''; render(); paper.scrollTop = 0;
    }
    select.onchange = () => { selectedId = select.value; render(); paper.scrollTop = 0; onSelect(currentChapter()); };
    shelf.onChange(render);
    document.addEventListener('cmreelchange',render);
    render();
    return {render, openChapter, current:currentChapter};
  }

  // Build a static edition from issued and physically collected documents only.
  function archive() {
    const now = CMClock.now();
    const entries = documents(shelf.isEmployee(),now);
    const doc = document.implementation.createHTMLDocument('员工守则 | 澄明科技');
    doc.documentElement.lang = 'zh-CN';
    const meta = doc.createElement('meta'); meta.charset = 'utf-8'; doc.head.prepend(meta);
    const style = doc.createElement('style');
    style.textContent = 'body{max-width:48rem;padding:2rem;margin:auto;color:#142633;font:16px/1.85 system-ui,sans-serif}h1,h2{line-height:1.4}article{margin:2rem 0}h2{border-top:1px solid #adb6b9;padding-top:1rem;break-after:avoid}li{margin:.5rem 0}ul{list-style:none;padding:0}@media print{body{max-width:none;padding:0}}';
    doc.head.append(style);
    const h = doc.createElement('h1'), stamp = doc.createElement('p');
    h.textContent = '员工守则与空间管理规范';
    stamp.textContent = '行政与合规中心签发　/　本机归档　'+now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0')+' '+CMClock.timeLabel(now);
    doc.body.append(h,stamp);
    for (const entry of entries) {
      const a = doc.createElement('article'), name = doc.createElement('h2');
      name.textContent = entry.title; a.append(name,...printed(entry,now)); doc.body.append(a);
    }
    if (!entries.length) {
      const empty = doc.createElement('p'); empty.textContent = '当前访客权限未下发本册。'; doc.body.append(empty);
    }
    return doc;
  }

  window.CMHandbook = {mount};
  const page = document.getElementById('boundBook');
  if (page) {
    let displayedHash = location.hash;
    function setHash(chapter) {
      const target = new URL(location.href);
      target.hash = chapter;
      if (target.href !== location.href) history.replaceState(history.state,'',target);
      displayedHash = target.hash;
    }
    const book = mount(page,{initial:displayedHash.slice(1),onSelect:setHash,onRender:chapter => {
      if (displayedHash && location.hash === displayedHash) setHash(chapter);
    }});
    window.addEventListener('hashchange',() => {
      displayedHash = location.hash;
      book.openChapter(displayedHash.slice(1));
    });
    const printArea = document.getElementById('printArchive');
    function preparePrint() { printArea.replaceChildren(...Array.from(archive().body.children)); }
    window.addEventListener('beforeprint',preparePrint);
    window.addEventListener('afterprint',() => printArea.replaceChildren());
    document.getElementById('bookPrint').onclick = () => {preparePrint();window.print();};
    document.getElementById('bookDownload').onclick = () => {
      const url = URL.createObjectURL(new Blob(['<!doctype html>\n'+archive().documentElement.outerHTML],{type:'text/html;charset=utf-8'}));
      const a = document.createElement('a'); a.href = url; a.download = '澄明科技-员工守则归档.html';
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url),60000);
    };
  }
})();
