(() => {
  'use strict';
  const prefix = 'chengming_paper_v1.';
  const snapshotPrefix = 'chengming_sticker_copy_v1.';
  const memory = new Set();
  const copies = new Map();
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

  function owns(id) {
    try { return localStorage.getItem(prefix + id) === '1' || memory.has(id); }
    catch { return memory.has(id); }
  }
  const changed = () => document.dispatchEvent(new Event('cmpaperschange'));
  const collected = () => document.dispatchEvent(new Event('cmpaperscollect'));
  function snapshot(id) {
    try { return JSON.parse(localStorage.getItem(snapshotPrefix + id)) || copies.get(id); }
    catch { return copies.get(id); }
  }
  function datedCopies(id) {
    const saved = snapshot(id);
    if (!Array.isArray(saved)) return [];
    return saved[0]?.text ? [{day:'',rows:saved}] : saved;
  }
  function keep(id, rows) {
    const versioned = id.startsWith('sticker-') && rows?.length;
    const known = owns(id);
    if (versioned) {
      const editions = datedCopies(id);
      const signature = JSON.stringify(rows);
      if (!editions.some(edition => JSON.stringify(edition.rows) === signature)) {
        const date = window.CMClock?.now() || new Date();
        const stamp = [date.getFullYear(),date.getMonth()+1,date.getDate()].map(value => String(value).padStart(2,'0')).join('-');
        const next = [...editions,{day:stamp,rows}];
        copies.set(id,next);
        try { localStorage.setItem(snapshotPrefix + id,JSON.stringify(next)); } catch {}
        if (known) {changed();collected();}
      }
    }
    if (known) return;
    try { localStorage.setItem(prefix + id, '1'); }
    catch { memory.add(id); }
    changed();collected();
  }
  function clearStickers() {
    for (const id of memory) if (id.startsWith('sticker-')) memory.delete(id);
    copies.clear();
    try {
      const keys=Object.keys(localStorage).filter(key => key.startsWith(prefix+'sticker-') || key.startsWith(snapshotPrefix));
      for (const key of keys) localStorage.removeItem(key);
    } catch {}
    changed();
  }
  function hasPages() {
    return Object.keys(envelopes).some(owns);
  }
  function isEmployee() { return window.CMEmployee?.read().kind === 'employee'; }
  function envelope(id) { return envelopes[id]; }

  function active(id, date) {
    // Draft editions and visitors cannot resolve internal copy, even if a
    // fragment key survived a previous employee session.
    if (!isEmployee() || !window.CMClock) return [];
    if (id.startsWith('sticker-') && owns(id)) {
      const editions = datedCopies(id);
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
  window.CMPapers={owns,keep,clearStickers,hasPages,isEmployee,envelope,active,list,numbered,onChange};
  onChange(refreshService);
  refreshService();
})();
