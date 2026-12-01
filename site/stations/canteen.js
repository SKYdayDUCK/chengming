(() => {
  const mealLabels = { breakfast: '早餐', lunch: '午餐', dinner: '晚餐', late: '夜宵' };
  const regularMealGrace = 10 * 60 * 1000;
  const permittedLateMeals = ['白粥', '清汤细面'];
  const lateVariants = [...permittedLateMeals, '百粥', '白弼', '清汤細面', '青汤细面', '清汤细靣'];
  const lateSuffixes = ['面', '饭', '汤', '拼盘', '果切', '布丁', '羹', '汁', '菜', '锅', '炖', '小炒', '粉', '煲', '拌'];
  const stepLabels = ['当前供应和选择餐食', '称重和检查餐食', '取餐，祝您用餐愉快'];
  const floorLabel = floor => floor === 'B1' ? floor : floor + 'F';
  const randomIndex = length => Math.floor(Math.random() * length);
  const trayWeight = portions => portions.reduce((sum, portion) => sum + portion.grams, 0);
  const publicMenu = meal => meal.title + '　·　' + meal.menu;
  const offZero = '二次校准仍有 8 g 底数。转人工核销。';
  const ordinaryAccess = '普通工牌可用楼层 · B1 / 1F / 2F';
  const allowedFloors = [ordinaryAccess, '工牌可用楼层 · B1 至 4F', '工牌可用楼层 · B1 至 4F / 28F / 29F'];
  const publicFloors = ['4', '3', '2', '1', 'B1'];
  const employeeFloors = ['29', '28', ...publicFloors];
  const defects = ['盘边压着一根毛发', '餐食里夹着一小片硬质异物', '切开后能看到尚未熟透的食材'];
  const denied = [
    '权限不足。此餐区仅向 P6 及以上职级开放。',
    '权限不足。28F 至 29F 高层食堂仅限 P8 及以上或报备人员刷卡进入，普通员工与实习生严禁擅闯。'
  ];

  function employeeRank() {
    try {
      const badge = JSON.parse(localStorage.getItem(CMEmployee.key) || 'null');
      const rank = String(badge?.rank ?? '').trim().match(/^P?(\d{1,2})$/i);
      return rank ? Number(rank[1]) : 0;
    } catch {
      return 0;
    }
  }

  function floorRank(floor) {
    return Number(floor) >= 28 ? 8 : Number(floor) >= 3 ? 6 : 0;
  }

  function makeLateMenu() {
    const pool = lateVariants.map(name => ({ name, weight: 1 }));
    for (const length of [3, 4, 5]) {
      const tail = lateSuffixes[randomIndex(lateSuffixes.length)];
      let head = '';
      // Sample directly from the original assigned CJK Unified Ideographs block.
      for (let index = Array.from(tail).length; index < length; index++) {
        head += String.fromCodePoint(0x4e00 + randomIndex(0x9fa5 - 0x4e00 + 1));
      }
      let candidate = head + tail;
      // Advance the first code point if a rare draw duplicates an existing dish.
      let first = head.codePointAt(0);
      while (pool.some(dish => dish.name === candidate)) {
        first = first === 0x9fa5 ? 0x4e00 : first + 1;
        candidate = String.fromCodePoint(first) + head.slice(1) + tail;
      }
      pool.push({ name: candidate, weight: 3 });
    }
    const choices = [];
    const size = 2 + randomIndex(9);
    while (choices.length < size) {
      const draw = randomIndex(pool.reduce((total, dish) => total + dish.weight, 0));
      let bound = 0;
      const index = pool.findIndex(dish => {
        bound += dish.weight;
        return draw < bound;
      });
      const [{ name }] = pool.splice(index, 1);
      choices.push(name);
    }
    for (let index = choices.length - 1; index > 0; index--) {
      const swap = randomIndex(index + 1);
      [choices[index], choices[swap]] = [choices[swap], choices[index]];
    }
    return choices;
  }

  function newTray() {
    return { step: 1, portions: [], nextId: 1, selectedId: null, message: '', receipt: null };
  }

  function newVisit(owner, windowId = '', floor = 'B1') {
    return {
      schema: 1, owner, floor, windowId, lateMenu: null, tray: newTray(),
      ticketScroll: 0, scale: { loaded: false, tested: false, tared: false, message: '称重台待机。' }
    };
  }

  // Keep canteen progress in the employee's existing reset scope.
  function progressKey(owner, windowId, part) {
    return 'chengming_case_v1:' + encodeURIComponent(owner) + ':canteen:' + windowId + ':' + part;
  }

  function readProgress(key) {
    for (const area of ['sessionStorage', 'localStorage']) {
      try {
        const saved = window[area].getItem(key);
        if (saved !== null) return JSON.parse(saved);
      } catch {}
    }
    return null;
  }

  function writeProgress(key, value) {
    const data = JSON.stringify(value);
    try {
      localStorage.setItem(key, data);
    } catch {
      try { sessionStorage.setItem(key, data); } catch {}
      return;
    }
    try { sessionStorage.removeItem(key); } catch {}
  }

  const visits = new Map();
  const legacyFloors = new Map();
  const bonusRolls = new Set();

  function loadVisit(owner, windowId, floor, fallback = null) {
    const key = progressKey(owner, windowId, floor);
    if (visits.has(key)) return visits.get(key);
    const saved = windowId && readProgress(key);
    const visit = saved?.schema === 1 && saved.owner === owner && saved.windowId === windowId && saved.floor === floor
      ? saved : fallback || newVisit(owner, windowId, floor);
    visits.set(key, visit);
    return visit;
  }

  function saveVisit(visit) {
    if (!visit.owner || !visit.windowId) return;
    // Reopening after an exit starts at the counter again, with no tray to recover.
    const tray = visit.tray.withdrawn ? { ...visit.tray, withdrawn: undefined } : visit.tray;
    // The empty night counter draws a new card on a new page. A tray in play keeps its draw.
    const lateMenu = tray.portions.length ? visit.lateMenu : null;
    writeProgress(progressKey(visit.owner, visit.windowId, visit.floor), { ...visit, tray, lateMenu });
  }

  function keepLegacyReturn(owner, returned) {
    if (returned?.schema !== 1 || returned.owner !== owner || !returned.windowId ||
        !employeeFloors.includes(returned.floor)) return;
    const visit = loadVisit(owner, returned.windowId, returned.floor, returned);
    saveVisit(visit);
    legacyFloors.set(progressKey(owner, returned.windowId, 'floor'), returned.floor);
    if (returned.bonusRoll) writeProgress(progressKey(owner, returned.windowId, 'bonus'), true);
  }

  function closingTime(meal, date) {
    const end = serviceHours(meal).split('–')[1];
    if (!end) return null;
    const time = new Date(date);
    time.setHours(...end.split(':').map(Number), 0, 0);
    if (meal.key === 'late' && time < date) time.setDate(time.getDate() + 1);
    return time.getTime();
  }

  function serviceId(service, date) {
    if (service.key === 'closed') return '';
    const started = new Date(date);
    if (service.key === 'late' && started.getHours() < 1) started.setDate(started.getDate() - 1);
    return [service.key, started.getFullYear(), started.getMonth(), started.getDate()].join('/');
  }

  function serviceHours(meal) {
    return meal.title.match(/\d\d:\d\d-\d\d:\d\d/)?.[0].replace('-', '–') || '';
  }

  const schedule = CMClock.mealOptions.filter(meal => mealLabels[meal.key])
    .sort((a, b) => serviceHours(a).localeCompare(serviceHours(b)));
  let employeeVisit;
  let seating;
  // A station remount can occur at shift change while the same meal is in progress.
  // Clear the page cache after navigation so an empty night counter can draw again.
  window.addEventListener('pagehide', () => {
    employeeVisit = null;
    visits.clear();
    legacyFloors.clear();
    bonusRolls.clear();
    seating = null;
  });

  const stepStrip = stepLabels.map((name, index) =>
    '<li data-dining-indicator="' + (index + 1) + '"><b>0' + (index + 1) + '</b><span>' + name + '</span></li>'
  ).join('');

  const workflow = [
    '<div class="dining-workflow">',
    '<ol class="dining-progress" aria-label="取餐进度">' + stepStrip + '</ol>',
    '<div class="dining-phase" data-dining-step="1" aria-labelledby="dining-step-1">',
    '<h3 id="dining-step-1" tabindex="-1">' + stepLabels[0] + '</h3>',
    '<p class="dining-caption dining-supply"></p>',
    '<ul class="dining-choices" aria-label="当前餐牌"></ul>',
    '<p class="dining-feedback" aria-live="polite"></p>',
    '<button type="button" class="dining-tool" data-dining-act="fruit" hidden>查看自取水果筐</button>',
    '<div class="dining-phase-actions">',
    '<a class="dining-exit" href="../campus.html">离开餐区</a>',
    '<button type="button" class="dining-primary" data-dining-act="check">下一步 · 称重检查</button>',
    '<button type="button" class="dining-back dining-abandon" data-dining-act="abandon" hidden>餐牌菜品不符，放弃取餐并离场</button>',
    '</div></div>',
    '<div class="dining-phase" data-dining-step="2" aria-labelledby="dining-step-2" hidden>',
    '<h3 id="dining-step-2" tabindex="-1">' + stepLabels[1] + '</h3>',
    '<p class="dining-caption">称重完成。可逐份查看餐盘里的餐食。</p>',
    '<ul class="dining-checks" aria-label="餐盘检查"></ul>',
    '<div class="dining-portion-actions" aria-live="polite">',
    '<button type="button" class="dining-discard" data-dining-act="discard" hidden>丢弃</button>',
    '<button type="button" class="dining-report" data-dining-act="report" hidden>上报</button>',
    '</div>',
    '<p class="dining-inspected" aria-live="polite"></p>',
    '<button type="button" class="dining-tool" data-dining-act="counter">查看打餐窗口</button>',
    '<div class="dining-phase-actions">',
    '<button type="button" class="dining-back" data-dining-act="edit">返回选餐</button>',
    '<button type="button" class="dining-primary" data-dining-act="submit">确认取餐</button>',
    '</div></div>',
    '<div class="dining-phase" data-dining-step="3" aria-labelledby="dining-step-3" hidden>',
    '<h3 id="dining-step-3" tabindex="-1">' + stepLabels[2] + '</h3>',
    '<div class="dining-receipt">',
    '<p class="dining-receipt-status">取餐已登记</p>',
    '<p class="dining-receipt-meta"></p><ul class="dining-receipt-lines"></ul>',
    '<p class="dining-receipt-total"></p>',
    '<p class="dining-receipt-benefit" hidden></p>',
    '</div>',
    '<div class="dining-phase-actions">',
    '<a class="dining-exit" href="../campus.html">离开餐区</a>',
    '<button type="button" class="dining-back" data-dining-act="seat">端盘前往餐桌</button>',
    '<button type="button" class="dining-primary" data-dining-act="reset">再取一盘</button>',
    '</div></div></div>',
    '<div class="dining-withdrawn" hidden><h3 tabindex="-1"></h3><p></p><a class="dining-exit" href="../campus.html">离开餐区</a></div>'
  ].join('');

  const sceneTools = [
    '<div class="dining-floor-gate" hidden><button type="button" class="dining-tool" data-scene="access">查看餐区门禁</button></div>',
    '<section class="dining-seating" aria-labelledby="dining-seating-title" hidden>',
    '<h3 id="dining-seating-title">就餐区</h3>',
    '<ol class="dining-tables" aria-label="从靠窗到出口排列的五张餐桌">',
    '<li>靠窗<br>已就座</li><li>空桌</li><li>空桌</li><li>空桌</li><li>出口侧</li></ol>',
    '<p class="dining-countdown" role="status"></p>',
    '<div class="dining-scene-actions">',
    '<button type="button" class="dining-tool" data-scene="seats">查看靠窗食客</button>',
    '<button type="button" class="dining-tool" data-scene="leave">送回餐盘并离席</button>',
    '<button type="button" class="dining-tool" data-scene="overdue" hidden>核对滞留桌号</button>',
    '</div></section>',
    '<div class="dining-archive" hidden><button type="button" class="dining-tool" data-scene="archive">核对收档出餐联</button></div>'
  ].join('');

  const closedPanel = [
    '<div class="dining-gate" hidden><h3>当前供餐时段</h3>',
    '<p class="dining-gate-copy"></p><ul class="dining-schedule">',
    ...schedule.map(meal => '<li><span>' + mealLabels[meal.key] + (meal.key === 'late' ? ' · B1' : '') + '</span><b>' + serviceHours(meal) + '</b></li>'),
    '</ul><a class="dining-exit" href="../campus.html">离开餐区</a></div>'
  ].join('');

  const trayTicket = [
    '<div class="dining-ticket" aria-label="当前餐盘">',
    '<div class="dining-ticket-head"><h3>当前餐盘</h3><output class="dining-count" aria-live="polite">0 份</output></div>',
    '<ul class="dining-ticket-lines" aria-label="已选份次"></ul>',
    '<div class="dining-ticket-bottom"><span>餐食净重</span><output class="dining-net">—</output></div>',
    '</div>'
  ].join('');

  window.CMStations.canteen = function canteen(ui) {
    const owner = ui.hired ? CMEmployee.owner() : '';
    const returned = ui.hired && window.CMEnding?.resume();
    if (!ui.hired || employeeVisit?.owner !== owner) {
      employeeVisit = ui.hired ? newVisit(owner) : null;
      seating = null;
    }
    if (returned) keepLegacyReturn(owner, returned);
    let visit = ui.hired ? employeeVisit : newVisit(owner);
    const floors = ui.hired ? employeeFloors : publicFloors;
    const machine = document.createElement('div');
    machine.className = 'dining-terminal' + (ui.hired ? ' dining-staff' : '');
    machine.innerHTML = [
      '<nav class="dining-levels" aria-label="餐区楼层"><small>餐区楼层</small>',
      ...floors.map(floor => '<button type="button" data-level="' + floor + '" aria-pressed="false"><b>' + floorLabel(floor) + '</b><span>' +
        (Number(floor) >= 28 ? '高层食堂' : Number(floor) >= 3 && ui.hired ? '骨干餐区' : '公共餐饮') + '</span></button>'),
      '</nav><section class="dining-service"><header class="dining-header"><div><small>' +
        (ui.hired ? '园区餐饮管理部' : '楼层餐饮服务') + '</small><h2>' + (ui.hired ? '员工取餐终端' : '楼层餐牌') +
        '</h2></div><div class="dining-window"><strong class="dining-landing">B1</strong>' +
        (ui.hired ? '<span class="dining-window-state"></span>' : '') + '</div></header>',
      '<div class="dining-slip"' + (ui.hired ? ' hidden' : '') + '></div>',
      ui.hired ? '<p class="dining-access" role="status"></p>' + workflow + closedPanel + sceneTools :
        '<div class="dining-line" aria-label="取餐流线"><i>01</i>入场<b></b><i>02</i>取餐<b></b><i>03</i>回收</div>',
      '</section><aside class="dining-side">',
      ui.hired ? trayTicket : '',
      '<div class="dining-scale">',
      '<div class="dining-pole"><small>三号智能称重台</small><div><output class="dining-weight" aria-live="polite">0</output> <span>g</span></div></div>',
      '<div class="dining-pan" aria-hidden="true"><i></i></div>',
      '<div class="dining-scale-keys"><button type="button" data-weigh="load">放置空盘</button><button type="button" data-weigh="zero">执行归零</button></div>',
      '<output class="dining-inspection" aria-live="polite">称重台待机。</output>',
      ui.hired ? '<button type="button" class="dining-tool" data-scene="scale" hidden>转人工核销</button>' : '',
      '</div></aside>'
    ].join('');
    ui.root.append(machine);
    const at = selector => machine.querySelector(selector);
    const slipHost = at('.dining-slip');
    const legacySlip = document.getElementById('mealSlip');
    const legacy = legacySlip?.closest('.facility-tool');
    let anchor;
    if (legacy) {
      anchor = document.createComment('current meal');
      legacy.before(anchor);
      slipHost.append(legacy);
    }
    let publicSlot;
    if (ui.hired && legacySlip) legacySlip.replaceChildren();
    if (!ui.hired) {
      const menu = legacySlip || document.createElement('p');
      if (!legacySlip) {
        menu.className = 'dining-menu';
        slipHost.append(menu);
      }
      publicSlot = ui.textSlot(menu, CMClock.mealOptions.map(publicMenu));
    }
    const access = at('.dining-access');
    const accessSlot = access && ui.textSlot(access, [...allowedFloors, ...denied]);
    const weightDisplay = at('.dining-weight');
    const loadLabel = ui.textSlot(at('[data-weigh="load"]'), ['放置空盘', '移走空盘']);
    const scaleKeys = [...machine.querySelectorAll('[data-weigh]')];
    const scaleInspection = ui.textSlot(at('.dining-inspection'), [
      '称重台待机。', '托盘已放稳。', '托盘已移出秤面。', '传感器已完成归零。',
      ...(ui.hired ? [offZero, '已记录餐盘净重。'] : [])
    ]);
    let menu = [];
    let meal;
    let open = false;
    let accessMessage = '';
    let deniedFloor;
    let seenService;
    let menuWindow;
    const ticket = at('.dining-ticket-lines');
    const menuList = at('.dining-choices');
    const checkList = at('.dining-checks');
    const discard = at('.dining-discard');
    const report = at('.dining-report');
    ticket?.addEventListener('scroll', () => {
      if (open && machine.isConnected && visit.ticketScroll !== ticket.scrollTop) {
        visit.ticketScroll = ticket.scrollTop;
        saveVisit(visit);
      }
    });

    function renderScale() {
      const { loaded, tested, tared, message } = visit.scale;
      const drift = ui.hired && !ui.night && tested ? 8 : 0;
      const weighing = ui.hired && open && visit.tray.step === 2;
      const measured = weighing ? trayWeight(visit.tray.portions) : (loaded && !tared ? 286 : drift);
      if (weightDisplay.textContent !== String(measured)) weightDisplay.textContent = String(measured);
      loadLabel.textContent = loaded ? '移走空盘' : '放置空盘';
      scaleInspection.textContent = weighing ? '已记录餐盘净重。' : message;
      scaleKeys.forEach(key => { key.disabled = weighing; });
      machine.classList.toggle('dining-loaded', weighing || loaded);
      if (ui.hired) at('[data-scene="scale"]').hidden = weighing || loaded || !tared || drift !== 8;
    }

    function operateScale(action) {
      const scale = visit.scale;
      if (action === 'load') {
        if (scale.loaded) scale.tested = true;
        scale.loaded = !scale.loaded;
        scale.tared = false;
        scale.message = scale.loaded ? '托盘已放稳。' : '托盘已移出秤面。';
      }
      if (action === 'zero') {
        scale.tared = true;
        if (!scale.loaded) scale.tested = true;
        scale.message = ui.hired && !ui.night && scale.tested ? offZero : '传感器已完成归零。';
      }
      saveVisit(visit);
      renderScale();
    }

    function createButton(action, value, text) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.diningAct = action;
      button.value = value;
      if (text) button.textContent = text;
      return button;
    }

    function renderChoices() {
      if (menuWindow !== visit.windowId) {
        menuWindow = visit.windowId;
        menuList.replaceChildren(...menu.map((name, index) => {
          const row = document.createElement('li');
          const button = createButton('add', index);
          const title = document.createElement('span');
          title.className = 'dining-choice-name';
          title.textContent = name;
          const quantity = document.createElement('span');
          quantity.className = 'dining-choice-quantity';
          quantity.setAttribute('aria-hidden', 'true');
          button.append(title, quantity);
          row.append(button);
          return row;
        }));
      }
      const locked = visit.tray.portions.some(portion => portion.checked && portion.problem);
      [...menuList.children].forEach((row, index) => {
        const name = menu[index];
        const button = row.firstElementChild;
        const count = visit.tray.portions.filter(portion => portion.name === name).length;
        button.disabled = locked;
        button.lastElementChild.textContent = count ? count + ' ＋' : '＋';
        button.setAttribute('aria-label', '取一份' + name + (count ? '，已选 ' + count + ' 份' : ''));
      });
    }

    function renderTicket() {
      const { portions, step, message } = visit.tray;
      const editable = open && step === 1 && !portions.some(portion => portion.checked && portion.problem);
      at('.dining-count').textContent = portions.length + ' 份';
      at('.dining-net').textContent = step > 1 ? trayWeight(portions) + ' g' : '—';
      const feedback = at('.dining-feedback');
      if (feedback.textContent !== message) feedback.textContent = message;
      ticket.replaceChildren(...portions.map(portion => {
        const row = document.createElement('li');
        const name = document.createElement('span');
        name.textContent = portion.name;
        const id = document.createElement('small');
        id.textContent = formatPortion(portion.id);
        row.append(id, name);
        if (editable) {
          const button = createButton('remove', portion.id, '−');
          button.setAttribute('aria-label', '减少一份' + portion.name + '，第 ' + portion.id + ' 份');
          row.append(button);
        }
        return row;
      }));
      if (!portions.length) {
        const empty = document.createElement('li');
        empty.className = 'dining-ticket-empty';
        empty.textContent = '尚未选取餐食';
        ticket.append(empty);
      }
      ticket.scrollTop = visit.ticketScroll;
    }

    function formatPortion(id) {
      return String(id).padStart(2, '0');
    }

    function renderChecks() {
      checkList.replaceChildren(...visit.tray.portions.map(portion => {
        const row = document.createElement('li');
        const button = createButton('select', portion.id);
        button.className = 'dining-piece';
        if (portion.problem) button.classList.add('dining-piece-problem');
        const meta = document.createElement('small');
        meta.textContent = '第' + formatPortion(portion.id) + '份 · ' + portion.grams + '\u00a0g';
        const name = document.createElement('span');
        name.textContent = portion.name;
        button.setAttribute('aria-label', name.textContent + '，' + meta.textContent + (portion.problem ? '，餐食有异常' : ''));
        button.append(meta, name);
        row.append(button);
        return row;
      }));
      renderSelection();
    }

    function renderSelection() {
      const { portions, selectedId } = visit.tray;
      checkList.querySelectorAll('button').forEach(button => {
        button.setAttribute('aria-pressed', String(Number(button.value) === selectedId));
      });
      const selected = portions.find(portion => portion.id === selectedId);
      discard.hidden = report.hidden = !selected?.problem;
      at('.dining-inspected').textContent = selected
        ? selected.problem ? selected.defect ?? defects[0] : '本份餐食抽检正常。'
        : '';
    }

    function restoreSelectionFocus() {
      const restored = visit;
      const { selectedId } = visit.tray;
      if (!open || visit.tray.step !== 2 || selectedId === null) return;
      const focus = () => requestAnimationFrame(() => {
        if (visit !== restored || !open || visit.tray.step !== 2 || visit.tray.selectedId !== selectedId) return;
        checkList.querySelector('button[value="' + selectedId + '"]')?.focus({ preventScroll: true });
      });
      if (document.readyState === 'complete') focus();
      else window.addEventListener('load', focus, { once: true });
    }

    function renderReceipt() {
      const { portions, receipt } = visit.tray;
      at('.dining-receipt-meta').textContent = receipt.floor + ' · ' + receipt.meal + ' · ' + receipt.time;
      at('.dining-receipt-lines').replaceChildren(...portions.map(portion => {
        const row = document.createElement('li');
        const dish = document.createElement('span');
        dish.textContent = formatPortion(portion.id) + '  ' + portion.name;
        const weight = document.createElement('span');
        weight.textContent = portion.grams + ' g';
        row.append(dish, weight);
        return row;
      }));
      at('.dining-receipt-total').textContent = portions.length + ' 份　合计 ' + trayWeight(portions) + ' g';
      renderBonus(CMClock.now());
    }

    function renderBonus(date) {
      const bonus = visit.tray.bonus;
      const field = at('.dining-receipt-benefit');
      field.hidden = !bonus;
      if (!bonus) return;
      const detail = bonus.until ? Number(date) < bonus.until
        ? ' · 有效至 ' + CMClock.timeLabel(new Date(bonus.until)) : ' · 已到期'
        : '';
      field.textContent = '食堂加餐 · ' + bonus.label + detail;
    }

    function renderTray({ focusStep = false } = {}) {
      const { step, portions, nextId } = visit.tray;
      machine.dataset.step = String(step);
      const receiptFocus = [visit.windowId, visit.floor, nextId].join('/');
      report.dataset.receiptFocus = receiptFocus + '/report';
      at('[data-dining-act="submit"]').dataset.receiptFocus = receiptFocus + '/submit';
      if (step === 1 && open) renderChoices();
      if (step === 2 && open) renderChecks();
      if (step === 3 && open) renderReceipt();
      machine.querySelectorAll('[data-dining-step]').forEach(panel => {
        panel.hidden = Number(panel.dataset.diningStep) !== step;
      });
      machine.querySelectorAll('[data-dining-indicator]').forEach(indicator => {
        const number = Number(indicator.dataset.diningIndicator);
        if (number === step) indicator.setAttribute('aria-current', 'step');
        else indicator.removeAttribute('aria-current');
        indicator.classList.toggle('dining-step-complete', number < step);
      });
      at('[data-dining-act="check"]').disabled = !portions.length;
      at('[data-dining-act="abandon"]').hidden = meal.key !== 'late';
      at('[data-dining-act="fruit"]').hidden = meal.key === 'late';
      at('[data-dining-act="seat"]').hidden = hasSeat();
      renderTicket();
      renderScale();
      if (focusStep) at('#dining-step-' + step).focus();
    }

    function renderFloor() {
      const unavailable = meal.key === 'late' && visit.floor !== 'B1';
      open = meal.key !== 'closed' && !unavailable;
      at('.dining-landing').textContent = floorLabel(visit.floor);
      machine.querySelectorAll('[data-level]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.level === visit.floor));
      });
      if (!ui.hired) {
        slipHost.classList.toggle('dining-slip-closed', unavailable);
        publicSlot.textContent = publicMenu(meal);
        return;
      }
      const rank = employeeRank();
      accessSlot.textContent = accessMessage || (Number(visit.floor) >= 3 ? floorLabel(visit.floor) + ' · 本餐次通行' :
        allowedFloors[rank >= 8 ? 2 : rank >= 6 ? 1 : 0]);
      access.classList.toggle('dining-access-warning', Boolean(accessMessage));
      at('.dining-window-state').textContent = open ? '供餐中' : '已收档';
      machine.classList.toggle('dining-window-open', open);
      at('.dining-floor-gate').hidden = !deniedFloor || !open || meal.key === 'late';
      at('.dining-archive').hidden = !open || meal.key !== 'late';
      at('.dining-workflow').hidden = !open || Boolean(visit.tray.withdrawn);
      at('.dining-gate').hidden = open;
      at('.dining-ticket').hidden = !open || Boolean(visit.tray.withdrawn);
      const exit = at('.dining-withdrawn');
      exit.hidden = !open || !visit.tray.withdrawn;
      if (!exit.hidden) {
        exit.querySelector('h3').textContent = visit.tray.withdrawn.title;
        exit.querySelector('p').textContent = visit.tray.withdrawn.text;
      }
      if (open) at('.dining-supply').textContent = mealLabels[meal.key] + ' · ' + serviceHours(meal);
      else at('.dining-gate-copy').textContent = unavailable ? '本层档口已收档。夜间供餐设在 B1。' : meal.title + '。' + meal.menu;
      renderTray();
    }

    function refreshService() {
      const date = CMClock.now();
      const nextMeal = CMClock.meal(date);
      const nextId = serviceId(nextMeal, date);
      const signature = nextId + '/' + nextMeal.title;
      if (signature === seenService) {
        if (ui.hired) {
          renderSeating(date);
          if (open && visit.tray.step === 3) renderBonus(date);
        }
        return;
      }
      seenService = signature;
      meal = nextMeal;
      let restored = false;
      if (ui.hired) {
        const key = progressKey(visit.owner, nextId, 'floor');
        const legacyFloor = legacyFloors.get(key);
        if (legacyFloor || visit.windowId !== nextId) {
          legacyFloors.delete(key);
          const preferred = (nextId && readProgress(key)) || visit.floor;
          const regularFloor = employeeFloors.includes(preferred) && employeeRank() >= floorRank(preferred) ? preferred : 'B1';
          const floor = seating?.owner === visit.owner ? seating.floor :
            nextMeal.key === 'late' ? 'B1' : legacyFloor || regularFloor;
          visit = employeeVisit = loadVisit(visit.owner, nextId, floor);
          menuWindow = undefined;
          accessMessage = '';
          deniedFloor = undefined;
          restored = true;
        }
        if (meal.key === 'late') {
          if (visit.floor === 'B1') visit.lateMenu ||= makeLateMenu();
          menu = visit.lateMenu || [];
        } else {
          menu = meal.key === 'closed' ? [] : meal.menu.split('/').map(name => name.trim());
        }
      }
      renderFloor();
      if (ui.hired) renderSeating(date);
      if (restored) restoreSelectionFocus();
    }

    function syncEmployee() {
      if (!ui.hired) return true;
      const identity = CMEmployee.read();
      const owner = CMEmployee.owner();
      if (identity.kind === 'employee' && owner === visit.owner) return true;
      window.CMMealReceipt?.close();
      seating = null;
      if (identity.kind !== 'employee') {
        employeeVisit = null;
        return false;
      }
      visit = employeeVisit = newVisit(owner);
      seenService = undefined;
      menuWindow = undefined;
      accessMessage = '';
      deniedFloor = undefined;
      refreshService();
      return false;
    }

    function showFloor(floor, admitted = false, trigger) {
      if (ui.hired && Number(floor) >= 3 && floor !== visit.floor && !admitted) {
        const high = Number(floor) >= 28;
        if (employeeRank() < floorRank(floor)) {
          deniedFloor = floor;
          accessMessage = denied[Number(high)];
          accessSlot.textContent = accessMessage;
          access.classList.add('dining-access-warning');
          at('.dining-floor-gate').hidden = !open || meal.key === 'late';
          return;
        }
        if (open && meal.key !== 'late') window.CMIncident?.resolve('CA-01', 4,
          diningContext(trigger, 'badge', 'CA-01/' + floor + '/badge', {
            floorLabel: floorLabel(floor), eventKey: mealEventKey('CA-01/' + floor + '/badge')
          }));
      }
      if (ui.hired && floor !== visit.floor) {
        leaveSeat(trigger, false);
        visit = employeeVisit = loadVisit(visit.owner, visit.windowId, floor);
        if (visit.windowId && meal.key !== 'late') writeProgress(progressKey(visit.owner, visit.windowId, 'floor'), floor);
        if (meal.key === 'late' && floor === 'B1') {
          visit.lateMenu ||= makeLateMenu();
          menu = visit.lateMenu;
        }
      }
      accessMessage = '';
      deniedFloor = undefined;
      if (!ui.hired) visit.floor = floor;
      renderFloor();
    }

    function mealEventKey(key) {
      return ['canteen', visit.windowId, key].join('/');
    }

    function floorEventKey(source, key) {
      const floor = source.floor === 'B1' ? '' : 'floor/' + source.floor + '/';
      return ['canteen', source.windowId, floor + key].join('/');
    }

    function diningContext(trigger, stage, key, options = {}) {
      return {
        trigger, stage, host: machine,
        eventKey: floorEventKey(visit, key),
        owner: visit.owner,
        ...options
      };
    }

    function returnTray() {
      visit.tray = { ...newTray(), nextId: visit.tray.nextId };
      visit.ticketScroll = 0;
    }

    function withdraw(title, text) {
      returnTray();
      visit.tray.withdrawn = { title, text };
      saveVisit(visit);
      renderFloor();
      at('.dining-withdrawn h3').focus();
    }

    function seatContext(trigger, key, options) {
      return diningContext(trigger, 'closing', key, {
        eventKey: floorEventKey(seating, key),
        ...options
      });
    }

    function hasSeat() {
      return seating?.owner === visit.owner && seating.floor === visit.floor;
    }

    function renderSeating(date = CMClock.now()) {
      const panel = at('.dining-seating');
      const seated = hasSeat();
      panel.hidden = !seated;
      if (!seated) return;
      const closing = Number(date) >= seating.closesAt;
      const remaining = Math.ceil((seating.closesAt + regularMealGrace - Number(date)) / 60000);
      const overdue = !seating.late && closing && remaining <= 0;
      const attention = at('[data-scene="overdue"]');
      at('[data-scene="seats"]').hidden = closing;
      attention.hidden = !overdue;
      const message = !closing ? '' : seating.late ? 'B1 夜宵已收档，请送回餐盘并离席。'
        : overdue ? '结束铃已响满十分钟。当前桌位尚未销号。'
        : '正餐结束铃已响。距离清场还剩 ' + remaining + ' 分钟。';
      const countdown = at('.dining-countdown');
      if (countdown.textContent !== message) countdown.textContent = message;
      if (closing && seating.late && document.querySelector('dialog.cm-incident-choice[open]') &&
          window.CMIncident?.close('CA-03')) at('[data-scene="leave"]').focus({ preventScroll: true });
      if (!overdue || seating.noticePresented || document.querySelector('dialog[open]')) return;
      seating.noticePresented = window.CMIncident?.resolve('CA-08', 1,
        seatContext(attention, 'CA-08/overdue', {overdue: true}));
    }

    function leaveSeat(trigger, show = true) {
      if (!hasSeat()) return;
      renderSeating();
      if (!seating.late && Number(CMClock.now()) < seating.closesAt + regularMealGrace) {
        window.CMIncident?.resolve('CA-08', 0, seatContext(trigger, 'CA-08/leave', { present: show, overdue: false }));
      }
      seating = null;
      renderSeating();
      at('[data-dining-act="seat"]').hidden = false;
      if (show && open && visit.tray.step === 3) at('[data-dining-act="seat"]').focus({ preventScroll: true });
    }

    function receiveFruit() {
      if (!machine.isConnected || !open || visit.tray.step !== 1 || visit.tray.portions.length >= 10) return;
      const tray = visit.tray;
      const id = tray.nextId++;
      tray.portions.push({ id, name: '苹果', grams: 142, problem: true,
        defect: '果皮破损，细孔正在渗出透明液滴', checked: true });
      tray.portions.forEach(portion => { portion.checked = true; });
      tray.selectedId = id;
      tray.step = 2;
      saveVisit(visit);
      renderTray({ focusStep: true });
    }

    function interactScene(action, trigger) {
      refreshService();
      const withCase = window.CMIncident;
      if (!withCase) return;
      if (action === 'access' && deniedFloor && open && meal.key !== 'late') {
        const floor = deniedFloor;
        withCase.open('CA-01', diningContext(trigger, 'access', 'CA-01/' + floor, {
          eventKey: mealEventKey('CA-01/' + floor),
          high: Number(floor) >= 28,
          available: () => machine.isConnected && open && deniedFloor === floor,
          enter: () => {
            if (machine.isConnected && open && deniedFloor === floor) showFloor(floor, true);
          }
        }));
      } else if (action === 'seats' && hasSeat() && Number(CMClock.now()) < seating.closesAt) {
        const seated = seating;
        withCase.open('CA-03', seatContext(trigger, 'CA-03', {
          stage: 'seats', available: () => seating === seated && hasSeat() && Number(CMClock.now()) < seated.closesAt
        }));
      } else if (action === 'leave') {
        leaveSeat(trigger);
      } else if (action === 'overdue' && hasSeat() && !seating.late &&
          Number(CMClock.now()) >= seating.closesAt + regularMealGrace) {
        withCase.resolve('CA-08', 1, seatContext(trigger, 'CA-08/overdue', { overdue: true }));
      } else if (action === 'archive' && open && meal.key === 'late') {
        withCase.open('CA-07', diningContext(trigger, 'archive', 'CA-07', {
          available: () => machine.isConnected && open && meal.key === 'late'
        }));
      } else if (action === 'scale' && !trigger.hidden) {
        withCase.resolve('CA-09', 0, diningContext(trigger, 'scale', 'CA-09', {
          host: at('.dining-scale'), eventKey: 'canteen/CA-09/' + CMClock.now().toDateString()
        }));
      }
    }

    function grantBonus(button) {
      if (!window.CMIncident) return;
      const key = progressKey(visit.owner, visit.windowId, 'bonus');
      if (bonusRolls.has(key) || readProgress(key)) return;
      bonusRolls.add(key);
      writeProgress(key, true);
      const high = Number(visit.floor) >= 28;
      const upper = Number(visit.floor) >= 3;
      const ctx = diningContext(button, 'bonus', 'CA-01/bonus', {
        host: at('.dining-receipt'), eventKey: mealEventKey('CA-01/bonus')
      });
      const account = window.CMCaseState?.read();
      if (account?.events[ctx.eventKey]) return;
      const draw = Math.random();
      if (draw >= (high ? 0.35 : upper ? 0.2 : 0.08)) return;
      const minutes = high ? 20 : upper ? 15 : 10;
      const clearance = draw < (high ? 0.025 : 0.005) && account?.pollution.tracking;
      const benefit = clearance ? '异常气息清除' : high ? '精力充沛' : upper ? '精力恢复' : '疲惫缓解';
      const until = clearance ? null : Number(CMClock.now()) + minutes * 60000;
      const issued = CMIncident.resolve('CA-01', 3, {
        ...ctx,
        bonus: {
          text: '加餐项目 · ' + benefit + '。' + (clearance ? '窗口复检已通过。' : '有效时间 ' + minutes + ' 分钟。'),
          change: clearance ? { clear: 'tracking', clearEvent: clearance.eventKey } :
            { effect: { id: '餐饮补给 · ' + benefit, until } }
        }
      });
      if (issued) {
        visit.tray.bonus = { label: benefit, until };
        saveVisit(visit);
        renderBonus(CMClock.now());
      }
    }

    function showMealReceipt(id, trigger, subject) {
      const { portions, selectedId } = visit.tray;
      const problems = portions.filter(portion => portion.problem);
      const reported = id === 'meal-reported';
      const offMenu = id === 'meal-off-menu';
      const [caseId, choice, key] = reported ? ['CA-04', 0, 'CA-04/report'] :
        offMenu ? ['CA-06', 1, 'CA-06/off-menu/' + subject] : ['CA-04', 1, 'CA-04/unreported'];
      const ctx = diningContext(trigger, 'inspection', key, { dish: subject, present: false });
      if (reported) ctx.eventKey = mealEventKey(key);
      const account = window.CMCaseState?.read();
      const summary = {
        mealLabel: mealLabels[meal.key],
        dishes: portions.map(portion => portion.name),
        selected: subject || portions.find(portion => portion.id === selectedId)?.name || '',
        problemCount: problems.length,
        problemDishes: problems.map(portion => portion.name),
        reward: reported && account && (account.events[ctx.eventKey] ? '本餐次的上报奖已发放' :
          '合规加分 1 分' + (account.waiver ? '，账户已持有可用豁免权' : '，官方违规豁免权 1 次'))
      };
      if (window.CMMealReceipt?.show(id, summary, trigger)) {
        window.CMIncident?.resolve(caseId, choice, ctx);
      }
    }

    function handleMealAction(action, button) {
      const previous = visit;
      refreshService();
      if (visit !== previous || !open || visit.tray.withdrawn) return;
      const tray = visit.tray;
      const { portions, step } = tray;
      const value = Number(button.value);
      if (action === 'abandon' && step === 1 && meal.key === 'late') {
        const noPermittedDish = !menu.some(dish => permittedLateMeals.includes(dish));
        const ctx = diningContext(button, 'selection', 'CA-06/leave', {
          noPermittedDish, host: at('.dining-withdrawn')
        });
        withdraw(noPermittedDish ? '空盘离场' : '已放弃取餐',
          noPermittedDish ? '本轮餐牌没有清汤细面和白粥。空盘已退回，未扣餐费。' : '餐盘已退回，未扣餐费。');
        if (noPermittedDish) window.CMIncident?.resolve('CA-06', 0, ctx);
        return;
      }
      if (action === 'fruit' && step === 1 && meal.key !== 'late') {
        window.CMIncident?.open('CA-05', diningContext(button, 'fruit', 'CA-05', {
          canReceiveFruit: portions.length < 10, receiveFruit,
          available: () => machine.isConnected && open && visit.tray === tray && tray.step === 1
        }));
        return;
      }
      if (action === 'counter' && step === 2) {
        window.CMIncident?.open('CA-02', diningContext(button, 'counter', 'CA-02', {
          eventKey: mealEventKey('CA-02'),
          available: () => machine.isConnected && open && visit.tray === tray && tray.step === 2,
          leave: () => {
            if (machine.isConnected && visit.tray === tray) withdraw('丢盘上报', '整盘餐食已交给门外的值班员。');
          }
        }));
        return;
      }
      if (action === 'seat' && step === 3 && !hasSeat()) {
        seating = { owner: visit.owner, windowId: visit.windowId, floor: visit.floor, late: meal.key === 'late',
          closesAt: closingTime(meal, CMClock.now()) };
        button.hidden = true;
        renderSeating();
        at('[data-scene="seats"]').focus({ preventScroll: true });
        return;
      }
      if (action === 'add' || action === 'remove') {
        if (step !== 1 || portions.some(portion => portion.checked && portion.problem)) return;
        if (action === 'add' && portions.length === 10) {
          tray.message = mealLabels[meal.key] + '虽好，可不要贪多哦';
          saveVisit(visit);
          renderTicket();
          return;
        }
        if (action === 'add') {
          const id = tray.nextId++;
          const problem = Math.random() < 0.2;
          portions.push({ id, name: menu[value], grams: 90 + id * 37 % 151,
            problem, checked: false, defect: problem ? defects[(id - 1) % defects.length] : '' });
        } else {
          tray.portions = portions.filter(portion => portion.id !== value);
          if (tray.selectedId === value) tray.selectedId = null;
        }
        tray.message = '';
        saveVisit(visit);
        renderTray();
        if (action === 'remove') {
          (ticket.querySelector('button[value="' + value + '"]') || ticket.querySelector('button') ||
            menuList.querySelector('button'))?.focus({ preventScroll: true });
        }
        return;
      }
      if (action === 'check' && step === 1 && portions.length) {
        portions.forEach(portion => { portion.checked = true; });
        tray.step = 2;
      } else if (action === 'edit' && step === 2) {
        tray.step = 1;
      } else if (action === 'select' && step === 2) {
        tray.selectedId = value;
        saveVisit(visit);
        renderSelection();
        return;
      } else if ((action === 'discard' || action === 'report') && step === 2) {
        const index = portions.findIndex(portion => portion.id === tray.selectedId && portion.problem);
        if (index < 0) return;
        if (action === 'report') {
          showMealReceipt('meal-reported', button);
          return;
        }
        window.CMIncident?.resolve('CA-04', 2, diningContext(button, 'inspection',
          'CA-04/discard/' + portions[index].id, {present: false}));
        portions.splice(index, 1);
        const next = portions[index] || portions[index - 1];
        tray.selectedId = null;
        if (!next) {
          tray.step = 1;
          visit.ticketScroll = 0;
        }
        saveVisit(visit);
        renderTray({ focusStep: !next });
        if (next) checkList.querySelector('button[value="' + next.id + '"]').focus({ preventScroll: true });
        return;
      } else if (action === 'submit' && step === 2 && portions.length) {
        if (portions.some(portion => portion.problem)) {
          showMealReceipt('meal-unreported', button);
          return;
        }
        const offMenu = meal.key === 'late' && portions.find(portion => !permittedLateMeals.includes(portion.name));
        if (offMenu) {
          showMealReceipt('meal-off-menu', button, offMenu.name);
          return;
        }
        tray.receipt = { floor: floorLabel(visit.floor), meal: mealLabels[meal.key], time: CMClock.timeLabel() };
        tray.step = 3;
      } else if (action === 'reset' && step === 3) {
        leaveSeat(button, false);
        returnTray();
      } else {
        return;
      }
      visit.tray.message = '';
      saveVisit(visit);
      if (action === 'submit' && meal.key === 'late') window.CMIncident?.resolve('CA-06', 2,
        diningContext(button, 'inspection', 'CA-06/registered/' + tray.nextId, {present: false}));
      renderTray({ focusStep: true });
      if (action === 'submit') grantBonus(button);
    }

    machine.addEventListener('click', event => {
      const exit = event.target.closest('.dining-exit');
      if (exit && ui.hired) leaveSeat(exit, false);
      const button = event.target.closest('button');
      if (!button || !syncEmployee()) return;
      if (button.dataset.level) {
        refreshService();
        showFloor(button.dataset.level, false, button);
      } else if (button.dataset.weigh) {
        operateScale(button.dataset.weigh);
      } else if (button.dataset.diningAct) {
        handleMealAction(button.dataset.diningAct, button);
      } else if (button.dataset.scene) {
        interactScene(button.dataset.scene, button);
      }
    });
    refreshService();
    if (!ui.hired) renderScale();
    document.addEventListener('cmclockchange', refreshService);
    document.addEventListener('cmidentitychange', syncEmployee);
    window.addEventListener('storage', syncEmployee);
    window.addEventListener('focus', syncEmployee);
    ui.onDispose(() => {
      const identity = CMEmployee.read();
      if (identity.kind !== 'employee' || CMEmployee.owner() !== visit.owner) window.CMMealReceipt?.close();
      document.removeEventListener('cmclockchange', refreshService);
      document.removeEventListener('cmidentitychange', syncEmployee);
      window.removeEventListener('storage', syncEmployee);
      window.removeEventListener('focus', syncEmployee);
      if (anchor?.parentNode && legacy) anchor.replaceWith(legacy);
    });
  };
})();
