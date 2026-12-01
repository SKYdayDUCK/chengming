(() => {
  'use strict';
  const prefix = 'chengming_paper_v2:';
  const snapshotPrefix = 'chengming_sticker_copy_v2:';
  const legacyPrefixes = ['chengming_paper_v1.', 'chengming_sticker_copy_v1.'];
  const visitor = 'visitor';
  const memory = new Map();
  const particleScript = new URL('rule-particles.js', document.currentScript.src);
  let particlesRequested = false;

  // These are the outer faces of the folded papers. They never use the titles
  // or wording of the internal attachments.
  const envelopes = {
    'company-1': ['报到核验存根', '浅灰卡纸封套正面加盖前台收件章，骑缝章边缘完整未拆。'],
    'company-2': ['文印归档留存联', '薄牛皮纸护套内存放着扫描件原稿，边缘留有淡蓝色复写印痕。'],
    'company-3': ['行政领用回执联', '回执按原折痕折叠平整，外侧盖有楼层库房日期章。'],
    'manager-slip': ['会议室运维签字联', '三折纸质单据封舌处加盖空间预约章，背面留有两道旧订书针痕。'],
    'mentor-slip': ['工位资产交接联', '交接联夹于软皮工作簿内侧，边缘露出一截浅蓝复写纸。'],
    'income-slip': ['公寓薪资与入住收件联', '白色窄口信封正面贴有行政内部递送签，封口胶线平整。'],
    'points-slip': ['行政服务存根', '窄幅收据折成三叠，外侧清晰印有楼层行政收文章。'],
    'performance-slip': ['会务归档联', '会务文件夹边缘微有磨损，内夹折页按会议编号封装整齐。'],
    'hidden-pipe': ['离线巡检防潮附袋', '灰黄防潮纸袋底边留有浅层水渍印痕，蜡绳封口保持完好。'],
    'hidden-time': ['考勤审计归档袋', '厚牛皮档案袋以棉线缠绕两枚纸扣，袋底压有一道陈旧折痕。']
  };
  const hiddenArchives = {
    'hidden-glass': 'w-17',
    'hidden-tea': 'r-03',
    'hidden-pipe': 'b-07',
    'hidden-time': 'a-04'
  };

  const owner = () => window.CMEmployee?.owner() || visitor;
  const keyFor = (base, scope, id = '') => base + encodeURIComponent(scope) + ':' + id;
  const publicEnvelope = id => Object.hasOwn(envelopes, id) && !id.startsWith('hidden-');

  function read(key) {
    if (memory.has(key)) return memory.get(key);
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, value);
      memory.delete(key);
      return true;
    } catch {
      memory.set(key, value);
      return false;
    }
  }
  function remove(key) {
    memory.delete(key);
    try { localStorage.removeItem(key); } catch {}
  }
  function keysStartingWith(start) {
    let stored = [];
    try { stored = Object.keys(localStorage).filter(key => key.startsWith(start)); } catch {}
    return new Set([...stored, ...[...memory.keys()].filter(key => key.startsWith(start))]);
  }
  function owns(id) {
    return read(keyFor(prefix, owner(), id)) === '1';
  }
  const changed = () => document.dispatchEvent(new Event('cmpaperschange'));
  const collected = () => document.dispatchEvent(new Event('cmpaperscollect'));
  function snapshot(key) {
    try { return JSON.parse(read(key)); } catch { return null; }
  }
  function datedCopies(key) {
    const saved = snapshot(key);
    if (!Array.isArray(saved)) return [];
    return saved[0]?.text ? [{day:'',rows:saved}] : saved;
  }
  function keep(id, rows) {
    const scope = owner();
    if (scope === visitor && !publicEnvelope(id)) return;
    const key = keyFor(prefix, scope, id);
    const versioned = id.startsWith('sticker-') && rows?.length;
    const known = read(key) === '1';
    if (versioned) {
      const copyKey = keyFor(snapshotPrefix, scope, id);
      const editions = datedCopies(copyKey);
      const signature = JSON.stringify(rows);
      if (!editions.some(edition => JSON.stringify(edition.rows) === signature)) {
        const date = window.CMClock?.now() || new Date();
        const stamp = [date.getFullYear(),date.getMonth()+1,date.getDate()].map(value => String(value).padStart(2,'0')).join('-');
        write(copyKey, JSON.stringify([...editions,{day:stamp,rows}]));
        if (known) {changed();collected();}
      }
    }
    if (known) return;
    write(key, '1');
    changed();collected();
  }
  function clearStickers() {
    const scope = owner();
    for (const key of keysStartingWith(keyFor(prefix, scope, 'sticker-'))) remove(key);
    for (const key of keysStartingWith(keyFor(snapshotPrefix, scope))) remove(key);
    changed();
  }
  function clearSession() {
    const scope = owner();
    const starts = new Set([
      keyFor(prefix, scope), keyFor(snapshotPrefix, scope),
      keyFor(prefix, visitor), keyFor(snapshotPrefix, visitor), ...legacyPrefixes
    ]);
    for (const start of starts) {
      for (const key of keysStartingWith(start)) remove(key);
    }
    changed();
  }
  function inheritVisitor() {
    const scope = owner();
    if (scope === visitor) return;
    for (const id of Object.keys(envelopes).filter(publicEnvelope)) {
      const source = keyFor(prefix, visitor, id);
      if (read(source) !== '1') continue;
      const key = keyFor(prefix, scope, id);
      if (read(key) === '1' || write(key, '1')) remove(source);
    }
    changed();
  }
  function migrateLegacy() {
    // Legacy keys have no owner. A hidden paper needs a matching verification
    // from the current badge before it can move into that employee's archive.
    const scope = owner();
    const verified = window.CM?.read().visits ?? [];
    for (const [index, start] of legacyPrefixes.entries()) {
      for (const source of keysStartingWith(start)) {
        const id = source.slice(start.length);
        const canMigrate = scope === visitor ? index === 0 && publicEnvelope(id) :
          !id.startsWith('hidden-') || verified.includes(hiddenArchives[id]);
        if (!canMigrate) {
          remove(source);
          continue;
        }
        const key = keyFor(index === 0 ? prefix : snapshotPrefix, scope, id);
        const value = read(source);
        if (value === null || read(key) !== null || write(key, value)) remove(source);
      }
    }
  }
  function hasPages() {
    return Object.keys(envelopes).some(owns);
  }
  function isEmployee() { return window.CMEmployee?.read().kind === 'employee'; }
  function envelope(id) { return envelopes[id]; }

  function active(id, date) {
    // Only the employee edition can resolve internal copy.
    if (!isEmployee() || !window.CMClock) return [];
    if (id.startsWith('sticker-') && owns(id)) {
      const editions = datedCopies(keyFor(snapshotPrefix, owner(), id));
      const rows = editions.flatMap(({day,rows}) => rows.map(row => ({...row,text:day ? `${day} 抄录　${row.text}` : row.text})));
      if (rows.length) return rows;
    }
    return CMClock.activeLines(id, date);
  }
  function numbered(id) {
    return window.CMRulePages[id].page > 0 && !id.startsWith('sticker-') && !id.startsWith('hidden-');
  }
  function list(rows, ordered=false, animate=true) {
    const lines=document.createElement(ordered?'ol':'ul');
    lines.className='paper-lines';
    for(const {n,text} of rows) {
      const li=document.createElement('li');
      if(ordered)li.value=n;
      li.textContent=text;
      lines.append(li);
    }
    if (animate && rows.length) {
      lines.classList.add('paper-rule-list');
      if (!particlesRequested) {
        particlesRequested = true;
        const script = document.createElement('script');
        script.src = particleScript.href;
        document.head.append(script);
      }
    }
    return lines;
  }
  function onChange(callback) {
    document.addEventListener('cmclockchange', callback);
    document.addEventListener('cmidentitychange', callback);
    document.addEventListener('cmpaperschange', callback);
    document.addEventListener('visibilitychange', () => { if(!document.hidden)callback(); });
    window.addEventListener('storage', callback);
    window.addEventListener('pageshow', callback);
    window.addEventListener('focus', callback);
  }
  function refreshService() {
    const entry=document.querySelector('#handbookService');
    if(!entry)return;
    entry.hidden=!isEmployee()&&!hasPages();
    const label=entry.querySelector('b');
    if(label) label.textContent=isEmployee()?'员工守则':'侧边合规手册';
  }
  migrateLegacy();
  window.CMPapers={owns,keep,clearStickers,clearSession,inheritVisitor,hasPages,isEmployee,envelope,active,list,numbered,onChange};
  onChange(refreshService);
  refreshService();
})();
