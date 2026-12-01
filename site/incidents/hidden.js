(() => {
  'use strict';

  const root = new URL('../', document.currentScript.src);
  const record = document.body.dataset.record;
  const room = document.body.dataset.room || (document.getElementById('staffRecords') ? 'staff' : '');
  const page = record || room;
  const origin = room || new URLSearchParams(location.search).get('from');
  const state = window.CMCaseState;
  const incidents = window.CMIncident;
  if (!state || !incidents) return;

  const now = () => CMClock.now().getTime();
  const employee = () => CMEmployee.read().kind === 'employee';
  const reel = slug => window.CMReels?.reels.find(entry => entry.slug === slug);
  const paired = slug => employee() && Boolean(reel(slug) && CMReels.matches(reel(slug)));
  const verified = slug => paired(slug) && CM.read().visits.includes(slug);
  const playable = slug => verified(slug) && state.read().protection;
  const here = (slug, ...rooms) => record === slug || rooms.includes(room);
  const gate = (slug, ...rooms) => () => here(slug, ...rooms) && playable(slug);
  const scope = () => state.scope('state');
  const outcome = (level, label, title, text, fx, extra = {}) => ({
    label, level, title, text, fx, ...(level === 1 ? { change: false } : {}), ...extra
  });
  const node = (id, title, object, prompt, when, actions) => ({ id, title, object, prompt, when, actions });
  const findReel = ctx => ctx.slug === record && reel(ctx.slug);
  const canInspect = slug => () => record === slug && verified(slug);

  const reviews = {
    'w-17': ['H02', 'H03'],
    'r-03': ['H05', 'H06'],
    'b-07': ['H08', 'H09'],
    'a-04': ['H11', 'H12']
  };
  const reviewNodes = [
    node('H01', '离线档案交叉核验', '关联记录压痕', '两处记录须与封存卷对齐。',
      ctx => Boolean(findReel(ctx) && employee()), [
        outcome(1, '核对封存凭据', '凭据尚差半联', '核验槽里的空压痕仍待原件补齐。', 'A2', { when: ctx => !paired(ctx.slug) }),
        outcome(1, '复核所选答案', '凭据尚差半联', ctx => reel(ctx.slug).miss, 'A2', { when: ctx => paired(ctx.slug) && !verified(ctx.slug) }),
        outcome(1, '打开首帧', '核验后放映', '两处凭据合缝，封存录影的首帧已解锁。', 'A2', { when: ctx => verified(ctx.slug) })
      ]),
    node('H02', '西翼采光夹层勘查', '水壶与长椅', '复核窗内外连续两小时的采样。', canInspect('w-17'), [
      outcome(1, '观测外界日影', '温室静止与主楼日影', reel('w-17')?.outcomes[0] || '', 'SP-06')
    ]),
    node('H03', '采光夹层返程记录', '有效实体工牌', '门牌准许持有效工牌的员工进入并停留。', canInspect('w-17'), [
      outcome(1, '复核亮灯层门禁', '返程一笔正常通行', '照门牌使用本人的有效工牌。门禁吐出正常通行联，同机位回看，玻璃门已恢复为办公区隔板。', 'D2', { variant: 'normal' })
    ]),
    node('H05', '十三楼茶歇厅审计', '热茶与入口墙牌', '窗外日光始终停在午后。', canInspect('r-03'), [
      outcome(1, '对读入口条款与审计说明', '十三楼未覆盖禁入条款', '厅内备有热茶、点心、热食和床铺。墙牌未明文准许进入，总则第十条仍适用，处罚在层内暂缓。外部实体无法进入，主楼考勤照常计时。', 'B1')
    ]),
    node('H06', '宋巡返层监控', '轿厢内固定机位', '回放两次开门与工牌拾获单。', canInspect('r-03'), [
      outcome(1, '播放宋巡两次开门', '无豁免返层失联记录', '宋巡首次刷卡入梯后停在轿厢内。第二次才跨往正常办公层。三秒后，走廊灯闪，监控中断前只拍到他的工牌滑回轿厢。拾获单仅确认工牌归属，档案未查明死因。', 'SP-07', { variant: 'H06' })
    ]),
    node('H08', 'B2 与 20F 联动日志', '气密锁与第七排铝牌', '比对双人凭条附图和书架背板。', canInspect('b-07'), [
      outcome(1, '核对线路两端', '机房与图书馆双端互锁', reel('b-07')?.outcomes[0] || '', 'D2')
    ]),
    node('H09', '地下管廊执法仪', '第三组涉水录音', '可用波形和字幕核对未知声源。', canInspect('b-07'), [
      outcome(1, '剥离前两条现行声轨', '第三声轨步频重合', reel('b-07')?.outcomes[1] || '', 'SP-08')
    ]),
    node('H11', '主楼 EHR 时间差审计', '停钟与纸质假单', '核对 09:17 墙钟与主楼连续三个工作日。', canInspect('a-04'), [
      outcome(1, '核对时间差', '档案层两小时与主楼三日', reel('a-04')?.outcomes[0] || '', 'SP-09')
    ]),
    node('H12', '档案抽屉交接便签', '折缝内侧仍是白纸', '旧纸上的第二行墨迹仍泛亮。', canInspect('a-04'), [
      outcome(1, '借侧光近读便签', '第二行还没干', reel('a-04')?.outcomes[1] || '', 'A3')
    ])
  ];

  function element(tag, text, className) {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function button(label, run) {
    const control = element('button', label);
    control.type = 'button';
    control.addEventListener('click', () => run(control));
    return control;
  }

  function unique() {
    return `${now()}-${crypto.getRandomValues(new Uint32Array(1))[0]}`;
  }

  const teaGate = gate('r-03', 'pantry');
  const teaTrip = () => state.read().flags['r03-trip'];
  const teaPoint = '13F 返层轿厢';
  let decision;

  function teaPhase(trip, phase, extra = {}) {
    const { id } = trip;
    const step = (trip.step || 0) + 1;
    return state.apply(`${id}:${step}:${phase}`, {
      flags: { 'r03-trip': { ...trip, ...extra, phase, step } },
      title: phase === 'hall' ? '确认进入十三楼茶歇厅' : '返层轿门记录', location: teaPoint
    });
  }

  const teaEntry = trip => trip.entryId || trip.id;
  const teaViolation = trip => `${teaEntry(trip)}:threshold-violation`;
  const teaReceiptKey = (trip, result) => `${result === 'waived' ? teaEntry(trip) : trip.id}:${result}`;

  function settleTea(trip, submit) {
    const key = teaViolation(trip);
    if (teaTrip()?.id !== trip.id || teaTrip()?.phase !== 'crossed') return '';
    state.apply(key, {
      violation: 1, at: trip.enteredAt, title: '未标注楼层越界 · 总则第十条', location: teaPoint
    });
    if (submit && now() <= trip.deadline && state.canRedeem(key)) state.redeem(key);
    const {events} = state.read();
    const waived = events[key]?.waived;
    const result = waived ? 'waived' : 'failed';
    const receiptKey = teaReceiptKey(trip, result);
    const archived = Boolean(events[receiptKey]);
    const closed = state.apply(archived ? `${trip.id}:returned` : receiptKey, {
      clearFlag: 'r03-trip',
      title: archived ? '返层轿门记录' : waived ? '核销成于门槛外' : '第三秒之后',
      location: teaPoint
    });
    return closed ? result : '';
  }

  function showTeaReceipt(trip, trigger, result) {
    if (!result) return;
    incidents.resolve('H07', result === 'waived' ? 3 : 4, {
      trigger, eventKey: teaReceiptKey(trip, result), teaResult: result, teaId: trip.id,
      teaViolationKey: teaViolation(trip),
      restore: () => {
        if (!teaGate() || teaTrip()) return;
        teaPhase({ id: `H07:${unique()}`, enteredAt: trip.enteredAt, entryId: teaEntry(trip) }, 'cab');
        return trigger;
      }
    });
  }

  function resumeTea(trigger, trip = teaTrip()) {
    if (!teaGate() || trip?.phase !== 'crossed' || decision?.id === trip.id) return;
    if (state.read().events[teaViolation(trip)]?.waived) {
      showTeaReceipt(trip, trigger, settleTea(trip, false));
      return;
    }
    const owner = scope();
    const deadline = performance.now() + Math.max(0, Math.min(3000, trip.deadline - now()));
    const dialog = element('dialog', '', 'cm-incident-dialog');
    dialog.setAttribute('aria-label', '十三楼返层裁定');
    const content = element('div', '', 'cm-incident-choice-content');
    const stage = element('div');
    const time = element('output', '3.00 秒', 'cm-incident-timer');
    time.setAttribute('aria-label', '剩余提交时间');
    time.setAttribute('aria-live', 'off');
    const controls = element('div', '', 'cm-incident-buttons');
    const submit = button('本人提交官方豁免', () => {
      if (owner !== scope() || !teaGate()) { dispose(); return; }
      if (performance.now() >= deadline || now() > trip.deadline) finish(false);
      else if (state.canRedeem(teaViolation(trip))) finish(true);
    });
    submit.className = 'cm-incident-button';
    const note = element('p', '', 'cm-incident-copy');
    content.append(element('h2', '已跨出返层轿厢', 'cm-incident-title'), stage, time, note, controls);
    controls.append(submit);
    dialog.append(content);
    document.body.append(dialog);
    dialog.addEventListener('cancel', e => e.preventDefault());
    const clip = window.CMCaseFX?.play(stage, 'SP-07', { variant: 'decision', still: true });
    let animation, deadlineJob, lastCheck;
    let closed = false;

    function dispose() {
      if (closed) return;
      closed = true;
      clearTimeout(deadlineJob);
      cancelAnimationFrame(animation);
      clip?.dispose();
      dialog.close();
      dialog.remove();
      decision = undefined;
    }

    function finish(redeem) {
      if (closed) return;
      const authorized = owner === scope() && teaGate();
      const result = authorized ? settleTea(trip, redeem) : '';
      dispose();
      showTeaReceipt(trip, trigger, result);
    }

    function paint() {
      const moment = performance.now();
      if (lastCheck === undefined || moment - lastCheck >= 100) {
        lastCheck = moment;
        if (owner !== scope() || !teaGate() || teaTrip()?.id !== trip.id) { dispose(); return; }
        const hasRight = state.canRedeem(teaViolation(trip));
        submit.hidden = !hasRight;
        note.textContent = hasRight ? '请在倒计时内提交本人名下的豁免。' : '账户内没有可用的官方豁免。';
      }
      const remaining = Math.max(0, Math.min(deadline - moment, trip.deadline - now()));
      if (!remaining) { finish(false); return; }
      time.value = `${(remaining / 1000).toFixed(2)} 秒`;
      clip?.render(0, { decisionRemaining: remaining });
      animation = requestAnimationFrame(paint);
    }

    decision = { id: trip.id, owner, dispose };
    dialog.showModal();
    deadlineJob = setTimeout(() => finish(false), Math.max(0, deadline - performance.now()));
    paint();
    if (!submit.hidden) submit.focus();
  }

  const teaNode = node('H07', '茶歇厅返层轿厢', '刷卡位与轿门门槛',
    '厅内暖灯仍亮。返层梯需要本人刷卡。确认办公层楼牌后，才可选择是否跨出轿厢。', teaGate, [
      outcome(1, '确认跨入十三楼茶歇厅', '厅门仍开着', '你已跨入未标注层，总则第十条的处置在厅内暂缓。窗外仍是下午三点，主楼考勤继续运行。', 'B1', {
        when: () => !teaTrip(), after: () => teaPhase({ id: `H07:${unique()}`, enteredAt: now() }, 'hall')
      }),
      outcome(1, '留在厅内核查', '厅门仍开着', '你退回暖灯下。公共杯碟已收齐，主楼考勤钟仍在走。你可以先核对返层条件。', 'B1', {
        when: () => ['hall', 'cab'].includes(teaTrip()?.phase),
        after: () => { const trip = teaTrip(); if (trip?.phase === 'cab') teaPhase(trip, 'hall'); }
      }),
      outcome(1, '刷卡入梯并确认亮灯层', '轿门已开', '办公层楼牌可辨，脚尖还在轿厢内。本次越界待核销，三秒时限从踏出门槛起算。', 'D2', {
        when: () => teaTrip()?.phase === 'hall',
        after: () => { const trip = teaTrip(); if (trip?.phase === 'hall') teaPhase(trip, 'cab'); }
      }),
      outcome(3, '跨出门槛后提交本人豁免', '核销成于门槛外', '本次禁入违规已由本人核销。门槛灯恢复稳定，办公层拐角后的脚步仍需按外部规则处理。', 'SP-07', {
        breach: false,
        location: teaPoint,
        variant: 'H07', change: false, when: ctx => ctx.teaResult === 'waived' && Boolean(state.read().events[ctx.teaViolationKey]?.waived)
      }),
      outcome(3, '跨出轿厢后提交时限届满', '第三秒之后', '三秒已过。照明闪断，机位只拍到本人工牌沿地砖滑回轿厢。', 'SP-07', {
        location: teaPoint,
        variant: 'H06-live', change: false, when: ctx => ctx.teaResult === 'failed' && Boolean(state.read().events[`${ctx.teaId}:failed`])
      })
    ]);

  function crossTea(trigger) {
    const trip = teaTrip();
    if (!teaGate() || trip?.phase !== 'cab') return;
    if (teaPhase(trip, 'crossed', { deadline: now() + 3000 })) {
      incidents.dismissLocal?.();
      resumeTea(trigger);
    }
  }

  function nextDay(day, amount) {
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + amount);
    return date.toISOString().slice(0, 10);
  }

  function workDays(first, count) {
    const dates = [];
    for (let day = first; dates.length < count; day = nextDay(day, 1)) {
      const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
      if (weekday !== 0 && weekday !== 6) dates.push(day);
    }
    return dates;
  }

  const archiveGate = gate('a-04', 'print');
  const researchGate = gate('a-04', 'workstation');
  const tripOf = id => state.read().flags[`${id}-trip`];
  function enterTimeLayer(id, layer) {
    if (tripOf(id)) return;
    const trip = `${id}:${unique()}`;
    state.apply(`${trip}:entered`, {
      flags: { [`${id}-trip`]: { id: trip, day: state.dateKey(), entered: now(), elapsed: 0 } },
      title: '进入未标注层 · 待返层核查', location: layer
    });
  }

  function inspectTimeLayer(id, layer, days) {
    const trip = tripOf(id);
    if (!trip || days <= trip.elapsed) return;
    state.apply(`${trip.id}:elapsed-${days}`, {
      flags: { [`${id}-trip`]: { ...trip, elapsed: days } }, title: '卷内观测点已到达', location: layer
    });
  }

  function settleTimeLayer(id, layer, guard, trigger) {
    const trip = tripOf(id);
    if (!guard() || !trip) return;
    const days = workDays(trip.day, trip.elapsed);
    const key = `${trip.id}:EHR`;
    state.apply(`${trip.id}:crossing`, { violation: 1, title: '未标注楼层越界 · 总则第十条', location: layer });
    const balance = state.settleLeave(key, days, {
      title: '返层主楼考勤核销', location: layer, approvedBefore: trip.entered, reversible: true
    });
    if (!balance) return;
    if (!balance.uncovered) state.apply(`${trip.id}:return`, { clearFlag: `${id}-trip`, title: '返层记录', location: layer });
    const index = id === 'H13' ? (balance.uncovered ? 4 : 3) : (balance.uncovered ? 4 : balance.days.length ? 3 : 2);
    incidents.resolve(id, index, {
      trigger, eventKey: balance.uncovered ? `${trip.id}:dismissal` : key, attendanceKey: key, attendance: balance, timeLayer: id,
      restore: balance.uncovered ? () => { state.rewind?.(key); return trigger; } : undefined
    });
  }

  function attendanceText(ctx) {
    const { days, covered, used, uncovered } = ctx.attendance;
    const period = days.length ? `${days[0]} 至 ${days.at(-1)}` : '主楼未跨过完整工作日';
    return `${period}。主楼 EHR 记 ${days.length} 个完整工作日，已批假期覆盖 ${covered.length} 天，年假抵扣 ${used} 天。${uncovered ? `无故旷工 ${uncovered} 天，员工编制保护已解除。` : '考勤已经结清。'}总则第十条的禁入判定另行留档。`;
  }

  function leavePreview(days, approvedBefore = now()) {
    const profile = state.read();
    const periods = Object.values(profile.events).filter(event => event.leaveApproval && event.at <= approvedBefore);
    const covered = days.filter(day => periods.some(({ leaveApproval }) => day >= leaveApproval.start && day <= leaveApproval.end));
    return { covered: covered.length, balance: profile.leave, canCover: days.length - covered.length <= profile.leave };
  }

  const attendanceResult = (id, uncovered, title, level, fx, daysMatch = () => true) => outcome(level, '查看本人主楼考勤回执', title, attendanceText, fx, {
    breach: uncovered,
    change: uncovered ? { clearFlag: `${id}-trip` } : false,
    when: ctx => ctx.timeLayer === id && Boolean(state.read().events[ctx.attendanceKey]?.attendance) &&
      Boolean(ctx.attendance?.uncovered) === uncovered && daysMatch(ctx.attendance.days)
  });
  const archiveLayer = 'A-04 档案层';
  const archiveNode = node('H13', '档案层实地通行', '封存柜与主楼 EHR',
    '卷内钟停在 09:17。先到员工服务台办妥将来日期的休假，办公室 EHR 会另核总则第十条。',
    ctx => archiveGate() || (verified('a-04') && here('a-04', 'print') && ctx.timeLayer === 'H13'), [
      outcome(1, '确认踏入档案层', '档案柜间的九点十七分', '你已踏入禁入层。入层日期保存在主楼 EHR，出层时以主楼实际经过的工作日核账。', 'B1', {
        when: () => !tripOf('H13'), after: () => enterTimeLayer('H13', archiveLayer)
      }),
      outcome(1, '沿首排抽屉走到纸质假单取证点', '折缝留白', '执法仪显示卷内已经过去两小时零四分。主楼 EHR 已跨三个完整工作日。', 'B4', {
        when: () => tripOf('H13')?.elapsed === 0, after: () => inspectTimeLayer('H13', archiveLayer, 3)
      }),
      outcome(1, '继续去内侧柜核对交接便签', '档案便签仍在写', '抽屉内的墨迹仍湿。主楼 EHR 又翻过一日，返层时共计四个完整工作日。', 'A3', {
        when: () => tripOf('H13')?.elapsed === 3, after: () => inspectTimeLayer('H13', archiveLayer, 4)
      }),
      attendanceResult('H13', false, '备妥年假合规返层', 1, 'B1'),
      attendanceResult('H13', true, '年假不足超期解聘', 3, 'E4')
    ]);

  const researchLayer = '停滞旧研发层';
  const researchNode = node('H15', researchLayer, '日期停在昨天的测试终端',
    '归档日期与主楼日期相反。门口可短读版本签，继续登入会损耗主楼出勤。',
    ctx => (room === 'workstation' && researchGate()) || (room === 'workstation' && verified('a-04') && ctx.timeLayer === 'H15'), [
      outcome(1, '从旧研发门读测版签', '测试日期一直在昨天', '只读版本签。旧终端留在原时点，原楼层日期不再与它同步。', 'B4', {
        when: () => !tripOf('H15'), after: () => enterTimeLayer('H15', researchLayer)
      }),
      outcome(1, '登入旧测试机复核日期', '测试日期一直在昨天', '测试日历回翻，主楼日历已向前走过三个完整工作日。请按原楼层日期返岗。', 'B4', {
        when: () => tripOf('H15')?.elapsed === 0, after: () => inspectTimeLayer('H15', researchLayer, 3)
      }),
      attendanceResult('H15', false, '主楼有效回执', 1, 'B4', days => !days.length),
      attendanceResult('H15', false, '旧工区超时已抵扣', 2, 'A4', days => Boolean(days.length)),
      attendanceResult('H15', true, '旧工区旷工解聘', 3, 'E4')
    ]);

  const gardenGate = gate('w-17', 'exhibit', 'library');
  const gardenTrip = () => state.read().flags['w17-trip'];
  const gardenTime = trip => Math.max(now(), trip.at) + (trip.observed || 0) * 60000;
  function gardenAttendance(trip) {
    if (!trip) return { missed: false, days: [] };
    const days = [];
    const end = gardenTime(trip);
    let missed = false;
    for (let day = state.dateKey(new Date(trip.at)); day <= state.dateKey(new Date(end)); day = nextDay(day, 1)) {
      const shiftStart = new Date(`${day}T09:00:00`);
      const cutoff = new Date(`${day}T18:00:00`).getTime();
      if (!CMClock.shift(shiftStart).work || cutoff <= trip.at || cutoff > end) continue;
      missed = true;
      if (shiftStart.getTime() >= trip.at) days.push(day);
    }
    return { missed, days };
  }
  function gardenStatus() {
    const trip = gardenTrip();
    const { missed, days } = gardenAttendance(trip);
    const ready = trip && days.length ? leavePreview(days, trip.at).canCover : false;
    return { clean: Boolean(trip && (!missed || ready)), late: Boolean(trip && missed && !days.length), fire: Boolean(trip && days.length && !ready) };
  }
  const gardenNode = node('H04', '西翼采光夹层', '门牌、长椅与完整蕨叶',
    '门牌明示持本人有效实体工牌可进入停留。切勿采摘折断植物，卷内也没有食物和饮水。', gardenGate, [
      outcome(1, '刷本人有效工牌入内', '花房门禁正常', '花房门牌明示准入。警戒线外的实体、清洗机制与合规举报都无法越过门界，主楼考勤仍在计时。', 'D2', {
        when: () => !gardenTrip(), after: () => {
          if (gardenTrip()) return;
          const id = `H04:${unique()}`;
          state.apply(`${id}:entered`, { flags: { 'w17-trip': { id, at: now() } }, title: '花房本人准入', location: 'W-17 采光夹层' });
        }
      }),
      outcome(1, '只收走纸上拓印', '叶片留在长椅旁', '油墨把缺角蕨叶留在纸上，长椅旁的枝叶保持完整。', 'B4', { when: () => Boolean(gardenTrip()) }),
      outcome(1, '继续观察两小时', '水壶还没有倒完', '内景的水柱始终没有移动。此次留观推进主楼 EHR 两小时，下一次出门时按主楼时钟判断出勤。', 'SP-06', {
        when: () => Boolean(gardenTrip()), after: () => {
          const trip = gardenTrip();
          if (!trip) return;
          const observed = (trip.observed || 0) + 120;
          state.apply(`${trip.id}:observed-${observed}`, {
            flags: { 'w17-trip': { ...trip, observed } }, at: gardenTime(trip) + 120 * 60000,
            title: '花房驻留 · 主楼考勤续计', location: 'W-17 采光夹层'
          });
        }
      }),
      outcome(1, '刷本人牌返回亮灯层', '返程一笔正常通行', '门禁推出一张正常通行联。等门合上，透光玻璃的位置只余一道隔板。', 'D2', {
        when: () => gardenStatus().clean, after: () => {
          const trip = gardenTrip();
          if (!trip) return;
          const days = gardenAttendance(trip).days;
          if (days.length) state.settleLeave(`${trip.id}:EHR`, days, { title: '花房返程考勤抵扣', location: 'W-17 采光夹层', approvedBefore: trip.at });
          closeGarden('返程一笔正常通行');
        }
      }),
      outcome(2, '打卡超时后刷牌返层', '门里安全，外面的班已过', '壶口的水柱一动未动，主楼日程已越过本班打卡线。漏卡按考勤单确认。', 'A4', {
        when: () => gardenStatus().late, eventKey: () => gardenTrip() && `${gardenTrip().id}:late`,
        after: () => closeGarden('错过本班打卡')
      }),
      outcome(3, '跨过完整工作日后刷牌返层', '花房滞留超日解聘', '主楼 EHR 已越过至少一个完整工作日。已批假期和年假无法足额覆盖旷工。工牌仍划过门槽，员工编制的背灯已熄。', 'E4', {
        when: () => gardenStatus().fire,
        eventKey: () => gardenTrip() && `${gardenTrip().id}:dismissed`,
        change: () => ({ protection: false, clearFlag: 'w17-trip', leave: -state.read().leave })
      }),
      outcome(2, '折断蕨叶取样', '蕨叶取样留档', '门牌的禁采条款已随断口一并封入回执。玻璃门仍可用本人工牌退出。', 'A4', {
        when: () => Boolean(gardenTrip()), eventKey: () => `${gardenTrip()?.id}:cut-leaf`
      })
    ]);

  function closeGarden(title) {
    const trip = gardenTrip();
    if (trip) state.apply(`${trip.id}:return`, { clearFlag: 'w17-trip', title, location: 'W-17 采光夹层' });
  }

  const pipeGate = gate('b-07', 'server', 'library');
  const pipeTrip = () => state.read().flags['b07-trip'];
  const pipeNode = node('H10', '第七排背板检修通道', 'B2 气密门到 20F 书架',
    '气密门关严落栓后，书架背板才解锁。核对真实搭档，本路线没有覆盖禁入总则的明文许可。', pipeGate, [
      outcome(1, '只在原位复核互锁和双人凭条', '互锁回路已对齐', '在门前核准真实搭档的双人凭条。B2 气密门落栓后，20F 第七排才通电。', 'D2'),
      outcome(1, '与搭档核对凭条后实际跨门', '气密门已闭锁', '你与真实搭档进入通道。B2 气密门已经落栓，内网未登记这条检修路线，总则第十条的禁入已触发。', 'D2', {
        when: () => !pipeTrip(), after: () => {
          if (pipeTrip()) return;
          const id = `H10:${unique()}`;
          state.apply(`${id}:crossing`, {
            flags: { 'b07-trip': { id, from: origin === 'library' ? 'library' : 'server' } },
            violation: 1, title: '未标注楼层越界 · 总则第十条', location: 'B-07 双端互锁'
          });
        }
      }),
      outcome(1, '辨认搭档并沿编号到另一端', () => pipeTrip()?.from === 'library' ? '从七排书架回到气密门' : '从机房到了七排书架背后', () => {
        const detail = state.hasEffect('energy-gel') ? '跑过积水时，凝胶薄膜减轻了奔跑负担。' : '最后一段爬梯令双腿发沉。';
        return `你沿编号和陪你进门的搭档抵达${pipeTrip()?.from === 'library' ? '核心机房气密门' : '图书馆第七排背板'}。${detail}总则第十条的记录保留。`;
      }, 'D2', { when: () => Boolean(pipeTrip()), after: () => closePipe(true) }),
      outcome(3, '跟上没出示凭条的第三人', '口令从身后回来', '前方的人报出搭档口令，脚步却回到你身后。门禁最后只留下气密门的一端。', 'D4', {
        when: () => Boolean(pipeTrip()), eventKey: () => pipeTrip() && `${pipeTrip().id}:double`,
        change: () => ({ clearFlag: 'b07-trip', ...(state.hasEffect('badge-shield') ? {} : { pollution: 'tracking' }) })
      })
    ]);

  function closePipe(arrived) {
    const trip = pipeTrip();
    if (!trip) return;
    state.apply(`${trip.id}:crossed`, {
      clearFlag: 'b07-trip', flags: arrived ? { 'b07-exit': trip.from === 'library' ? 'server' : 'library' } : {},
      title: '联通门两端已对齐', location: 'B-07 双端互锁'
    });
  }

  const passageGate = () => room === 'dorm' && playable('b-07');
  const passageTrip = () => state.read().flags['h14-trip'];
  const passageNode = node('H14', '寝室异常门后的旧工区', '缺号宿舍门牌和米黄隔板',
    '隔板逐格重复。每个路口先核对独有门牌。方格玻璃外透出第六层的健身房灯。', passageGate, [
      outcome(1, '确认从寝室异变门进入旧工区', '格间尽头的第六层', '门内是重复办公格，其中一块门牌少了尾数。记住异样位置，另一端方格玻璃可见健身房灯。', 'E2', {
        when: () => !passageTrip(), after: () => {
          if (passageTrip()) return;
          const id = `H14:${unique()}`;
          state.apply(`${id}:crossing`, {
            flags: { 'h14-trip': id }, violation: 1, title: '未标注楼层越界 · 总则第十条', location: '宿舍旧工区暗门'
          });
        }
      }),
      outcome(1, '认准缺号门牌走到方格玻璃', '第六层在旧工区后面', '你用缺号门牌排除重复隔板。六层健身房灯从玻璃里照亮第二道门。', 'E2', {
        when: () => Boolean(passageTrip()), after: () => {
          state.apply(`${passageTrip()}:exit`, { clearFlag: 'h14-trip', flag: 'h14-gym', title: '穿越旧工区到六层', location: '6F 健身房附近' });
        }
      }),
      outcome(3, '追上动作慢半拍的同事', '隔板后还有一个人', '米黄色隔板重复一次。一侧的人影依然背向你，另一侧正在向你靠近。', 'C2', {
        when: () => Boolean(passageTrip()), eventKey: () => passageTrip() && `${passageTrip()}:double`,
        change: () => ({ clearFlag: 'h14-trip', ...(state.hasEffect('badge-shield') ? {} : { pollution: 'tracking' }) })
      })
    ]);

  const items = [
    { id: 'H16', scene: 'b-07', key: 'energy-gel', name: '能量凝胶', title: '鞋底的半小时', fx: 'D3', minutes: 30, use: '涂于双鞋鞋底',
      gate: pipeGate, found: pipeTrip, place: '气密门内的挂具', effect: '跑步、爬楼和剧烈运动消耗显著减轻，鞋跟声稍低。' },
    { id: 'H17', scene: 'r-03', key: 'energy-drink', name: '特制能量饮料', title: '二十分钟清醒', fx: 'D3', minutes: 20, use: '饮用一剂',
      gate: teaGate, found: () => teaTrip()?.phase === 'hall', place: '茶歇厅的餐台下层', effect: '体力与精力恢复速度加快，重度困倦与迟钝消退。' },
    { id: 'H18', scene: 'h14', key: 'silencer-patch', name: '静默隔音贴片', title: '少掉的二十分贝', fx: 'D4', minutes: 10, use: '贴于鞋跟或咽喉',
      gate: passageGate, found: passageTrip, place: '米黄隔板的回形针盒', effect: '拾音刻度下降约 20 dB，静音工位的发声禁令仍照动作判定。' },
    { id: 'H19', scene: 'b-07', key: 'badge-shield', name: '微弱屏蔽卡套', title: '屏蔽卡套与照片露明', fx: 'E4', minutes: 15, use: '套在本人工牌上并露出照片',
      gate: pipeGate, found: pipeTrip, place: '检修箱的卡具袋', effect: '降低低阶实体察觉体表轻微异常气息的可能，门禁仍检查工牌人像。' },
    { id: 'H20', scene: 'w-17', key: 'smelling-salts', name: '浓缩清神嗅盐', title: '把焦点移开', fx: 'C4', minutes: 5, use: '捏碎后嗅闻',
      gate: gardenGate, found: gardenTrip, place: '长椅下的封装袋', effect: '轻度认知干扰、幻听和凝视僵直退去。' },
    { id: 'H21', scene: 'r-03', key: 'anti-pollution-gum', name: '纯净抗污口香糖', title: '污染暂时停在边缘', fx: 'E1', minutes: 10, use: '咀嚼一片',
      gate: teaGate, found: () => teaTrip()?.phase === 'hall', place: '茶歇厅点心旁的独立封袋', effect: '轻度精神和数据污染暂时减缓，可配合有清理效果的食物。' }
  ];

  function usable(item) {
    return item.gate() && state.read().flags[`supply:${item.key}`];
  }

  function findItem(item, trigger) {
    if (!item.gate() || !item.found() || usable(item)) return;
    if (state.apply(`${item.id}:pick`, { flag: `supply:${item.key}`, title: `拾获${item.name}`, location: item.place })) {
      incidents.resolve(item.id, 0, { trigger, discovery: true });
    }
  }

  const itemNodes = items.map(item => {
    const when = () => usable(item);
    const choices = [
      outcome(1, '收好封装物件', `拾获${item.name}`, `封装物件原在${item.place}。收起后可在当前通道用品栏使用。`, 'A3', { when: ctx => ctx.discovery === true }),
      outcome(1, item.use, item.title, `${item.effect}有效期 ${item.minutes} 分钟。`, item.fx, {
        when: () => when() && !state.read().events[`${item.id}:use`], eventKey: `${item.id}:use`,
        change: () => ({ effect: { id: item.key, until: now() + item.minutes * 60000 }, clearFlag: `supply:${item.key}` })
      })
    ];
    if (item.id === 'H19') choices.push(outcome(2, '把卡套拉过照片', '照片栏被遮挡', '门禁镜框检出照片被卡套遮住。请依总则第一条照常展示本人工牌并签收本次留档。', 'A4', { when }));
    return node(item.id, item.name, item.place, '核对剂量、使用位置与有效时限。', when, choices);
  });

  incidents.register([...reviewNodes, gardenNode, teaNode, pipeNode, archiveNode, passageNode, researchNode, ...itemNodes]);

  function review(trigger, slug, index) {
    const id = reviews[slug]?.[index];
    if (id && record === slug && verified(slug)) return incidents.resolve(id, 0, { trigger, slug });
    return false;
  }

  function awardVerification() {
    if (!employee() || state.read().events['hidden-cross-verification'] || !Object.keys(reviews).every(verified)) return;
    state.apply('hidden-cross-verification', {
      points: 80, waiver: 1, leave: 2, title: '四份离线勘查档案联合核验', location: '员工服务台'
    });
  }

  function verification(trigger, slug, result) {
    if (record !== slug || !employee()) return;
    if (result === 'sealed') {
      if (!paired(slug)) incidents.resolve('H01', 0, { trigger, slug });
      return;
    }
    if (!paired(slug)) return;
    if (result === 'accepted') awardVerification();
    incidents.resolve('H01', result === 'accepted' ? 2 : 1, { trigger, slug });
  }

  function addAction(container, incident, text) {
    const control = button(text, trigger => incidents.open(incident.id, { trigger }));
    control.dataset.cmCaseFocus = incident.id;
    control.dataset.cmIncident = incident.id;
    container.append(control);
    return control;
  }

  function addLink(container, href, copy) {
    const anchor = element('a', copy);
    anchor.href = new URL(href, root).href;
    container.append(anchor);
  }

  function timeNotes(id, region, layer, guard) {
    const trip = tripOf(id);
    const start = trip?.day || state.dateKey();
    const expected = 3;
    const days = workDays(start, trip?.elapsed || expected);
    const estimate = leavePreview(days, trip?.entered);
    const text = trip
      ? `已记入 ${trip.elapsed} 个完整工作日。`
      : `主楼入层日期 ${start}。预计前段观测将跨 ${expected} 个完整工作日。`;
    region.append(element('p', `${text}${trip?.elapsed === 0 ? '若沿前段深入，' : ''}核对范围 ${days[0]} 至 ${days.at(-1)}，已批假期覆盖 ${estimate.covered} 天，可用年假 ${estimate.balance} 天。`));
    if (trip) addStep(region, '返回主楼并结算本人考勤', trigger => settleTimeLayer(id, layer, guard, trigger));
    else addLink(region, 'staff.html#ehr-leave-desk', '查看 EHR 休假审批 ↗');
  }

  function addStep(region, label, run) {
    const actions = element('div', '', 'record-actions');
    actions.append(button(label, run));
    region.append(actions);
  }

  const scenes = [
    { id: 'w-17', when: gardenGate, label: '西翼的玻璃门', active: gardenTrip, incident: gardenNode,
      details(region) {
        if (!gardenTrip()) return;
        const trip = gardenTrip();
        const mainTime = new Date(gardenTime(trip));
        const minutes = Math.floor((mainTime.getTime() - trip.at) / 60000);
        region.append(element('p', `主楼 EHR ${state.dateKey(mainTime)} ${CMClock.timeLabel(mainTime)}，入层后已过 ${minutes} 分钟。`));
      } },
    { id: 'r-03', when: teaGate, label: '返层梯停在杯碟间', active: teaTrip, incident: teaNode,
      details(region, anchor) {
        const trip = teaTrip();
        if (!trip) return;
        if (trip.phase === 'cab') addStep(region, '踏出轿厢，进入亮灯办公层', crossTea);
        if (trip.phase === 'crossed') resumeTea(anchor, trip);
        if (trip.phase === 'hall') {
          const awakened = state.hasEffect('energy-drink');
          region.append(element('p', awakened ? '起身时脚步和目光已稳定。茶歇厅考勤仍在运行。' : '饭菜保温。墙上的时刻没有变化，主楼考勤仍在运行。'));
        }
      } },
    { id: 'b-07', when: pipeGate, label: '气密门与第七排背板', active: pipeTrip, incident: pipeNode,
      details(region) {
        const exit = state.read().flags['b07-exit'];
        if (exit && !pipeTrip()) addLink(region, `rooms/${exit}.html`, exit === 'library' ? '走出第七排书架背板 ↗' : '走出核心机房气密门 ↗');
        if (pipeTrip()) region.append(element('p', state.hasEffect('silencer-patch') ? '搭档的鞋跟清晰可闻，你自己的拾音回落了约 20 dB。' : '持灯者仍只有两人，脚步声偶尔出现第三拍。'));
      } },
    { id: 'a-04', when: archiveGate, label: '印稿缺页的编号抽屉', active: () => tripOf('H13'), incident: archiveNode,
      details: region => timeNotes('H13', region, archiveLayer, archiveGate) },
    { id: 'h14', when: passageGate, label: '寝室内侧异变门', active: passageTrip, incident: passageNode,
      details(region) {
        if (state.read().flags['h14-gym'] && !passageTrip()) addLink(region, 'rooms/gym.html', '从方格玻璃门走到第六层健身房 ↗');
      } },
    { id: 'h15', when: () => room === 'workstation' && researchGate(), label: '旧研发区的测试工位', active: () => tripOf('H15'), incident: researchNode,
      details(region) {
        timeNotes('H15', region, researchLayer, researchGate);
        if (tripOf('H15') && state.hasEffect('anti-pollution-gum')) region.append(element('p', '纸面预览的轻度渗色停在隔离框边缘。'));
        if (tripOf('H15') && state.hasEffect('smelling-salts')) region.append(element('p', '假终端退成一层反光，真正的门框恢复清楚。'));
      } }
  ];

  function mountScenes(parent) {
    if (record) awardVerification();
    const candidates = record ? scenes.filter(scene => scene.id === record) : scenes;
    const sections = new Map();
    const region = element('div', '', 'cm-hidden-scenes');
    region.style.gridColumn = '2';
    parent.append(region);
    let timer;
    let frame;

    function render() {
      const profile = state.read();
      for (const scene of candidates) {
        let entry = sections.get(scene.id);
        if (!scene.when()) {
          entry?.panel.remove();
          sections.delete(scene.id);
          continue;
        }
        if (!entry) {
          const panel = element('section', '', 'cm-hidden-scene');
          panel.style.marginBlock = '1.25rem';
          panel.setAttribute('aria-label', scene.label);
          const heading = element('h2', scene.label);
          const actions = element('div', '', 'record-actions');
          const control = addAction(actions, scene.incident, '查看现场');
          const content = element('div');
          panel.append(heading, actions, content);
          region.append(panel);
          entry = { panel, content, control, key: '' };
          sections.set(scene.id, entry);
        }
        const key = JSON.stringify([scene.active(), profile.leave,
          Object.keys(profile.events).length, profile.flags['b07-exit'], profile.flags['h14-gym'],
          items.map(item => state.hasEffect(item.key)), state.dateKey(), scene.id === 'w-17' && Math.floor(now() / 60000)]);
        if (key === entry.key) continue;
        entry.key = key;
        entry.content.replaceChildren();
        scene.details(entry.content, entry.control);
      }
      region.hidden = !sections.size;
      for (const item of items) {
        const entry = sections.get(item.scene);
        if (!entry) continue;
        const active = state.hasEffect(item.key);
        const mode = active ? 'active' : usable(item) ? 'held' : item.found() && !profile.events[`${item.id}:pick`] ? 'nearby' : '';
        let supply = entry.content.querySelector(`[data-supply="${item.id}"]`);
        if (supply?.dataset.mode !== mode) { supply?.remove(); supply = null; }
        if (!mode) continue;
        if (!supply) {
          supply = element('div', '', 'record-actions');
          supply.dataset.supply = item.id;
          supply.dataset.mode = mode;
          if (mode === 'held') addAction(supply, { id: item.id }, item.name);
          if (mode === 'nearby') supply.append(button(`检查${item.place}`, trigger => findItem(item, trigger)));
          entry.content.append(supply);
        }
        if (active) {
          const expiry = profile.effects[item.key];
          const remaining = Math.ceil((expiry - now()) / 1000);
          const clock = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
          supply.textContent = `${item.name} · 有效剩余 ${clock}`;
        }
      }
      const showEffects = items.some(item => sections.has(item.scene) && state.hasEffect(item.key));
      if (!timer && showEffects && !document.hidden) timer = setInterval(render, 1000);
      else if (timer && !showEffects) stopClock();
    }

    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(render);
    }
    function guard() {
      if (decision && (decision.owner !== scope() || !teaGate())) decision.dispose();
      render();
    }
    function stopClock() {
      clearInterval(timer);
      timer = undefined;
    }
    function visibility() {
      if (document.hidden) stopClock();
      else guard();
    }
    document.addEventListener('cmcasestatechange', schedule);
    document.addEventListener('cmidentitychange', guard);
    document.addEventListener('cmclockchange', schedule);
    document.addEventListener('cmstationmark', guard);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('storage', guard);
    window.addEventListener('focus', guard);
    window.addEventListener('pageshow', guard);
    render();
    return () => {
      decision?.dispose();
      stopClock();
      cancelAnimationFrame(frame);
      document.removeEventListener('cmcasestatechange', schedule);
      document.removeEventListener('cmidentitychange', guard);
      document.removeEventListener('cmclockchange', schedule);
      document.removeEventListener('cmstationmark', guard);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('storage', guard);
      window.removeEventListener('focus', guard);
      window.removeEventListener('pageshow', guard);
      region.remove();
    };
  }

  function mountLeaveDesk() {
    const anchor = document.getElementById('staffRecords');
    if (!anchor) return;
    const section = element('section', '', 'leave-desk');
    section.id = 'ehr-leave-desk';
    section.hidden = true;
    const header = element('header', '', 'leave-desk__header');
    const intro = element('div');
    const title = element('h2', '休假审批与考勤核销');
    title.id = 'ehr-leave-title';
    section.setAttribute('aria-labelledby', title.id);
    const instructions = element('p', '请提前三天提交申请，单次可申请一至两天。返岗考勤以主楼 EHR 为准。', 'leave-desk__instructions');
    instructions.id = 'ehr-leave-rules';
    intro.append(element('p', '人力资源 / 主楼 EHR', 'center-eyebrow'), title, instructions);
    const allowance = element('dl', '', 'leave-desk__allowance');
    const allowanceValue = element('dd');
    const balance = element('strong');
    allowanceValue.append(balance, element('span', '天'));
    allowance.append(element('dt', '可用年假'), allowanceValue);
    header.append(intro, allowance);

    const form = element('form', '', 'leave-desk__form');
    form.setAttribute('aria-label', '休假申请');
    form.setAttribute('aria-describedby', instructions.id);
    const fields = element('div', '', 'leave-desk__fields');
    const start = element('input');
    start.type = 'date';
    start.name = 'start';
    start.max = '9999-12-31';
    start.required = true;
    const earliest = element('time');
    const hint = element('p', '最早可选日期 ', 'leave-desk__hint');
    hint.id = 'ehr-leave-earliest';
    hint.append(earliest);
    start.setAttribute('aria-describedby', hint.id);
    const days = element('select');
    days.name = 'days';
    for (const count of [1, 2]) {
      const option = element('option', `${count} 天`);
      option.value = count;
      days.append(option);
    }
    const first = element('label');
    first.append(element('span', '休假首日'), start);
    const length = element('label');
    length.append(element('span', '休假天数'), days);
    const submit = element('button', '提交本人休假申请', 'center-cta');
    submit.type = 'submit';
    fields.append(first, length, hint, submit);
    const status = element('p', '', 'leave-desk__status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-atomic', 'true');
    form.append(fields, status);

    const history = element('div', '', 'leave-desk__history');
    const empty = element('p', '暂无获批假单。', 'leave-desk__empty');
    const receipts = element('ul', '', 'leave-desk__receipts');
    receipts.setAttribute('role', 'list');
    history.append(element('h3', '休假审批记录'), empty, receipts);
    section.append(header, form, history);
    anchor.after(section);
    let owner;
    let receiptKey;

    function clearStatus() {
      status.replaceChildren();
      delete status.dataset.result;
    }

    function dateLabel(value) {
      const date = element('time', value);
      date.dateTime = value;
      return date;
    }

    function showPeriod(target, start, end) {
      target.append(dateLabel(start));
      if (start !== end) target.append(' 至 ', dateLabel(end));
    }

    function render() {
      const identity = scope();
      const profile = state.read();
      section.hidden = !identity || !profile.protection;
      if (owner !== identity) {
        owner = identity;
        form.reset();
        clearStatus();
      }
      if (section.hidden) {
        receipts.replaceChildren();
        balance.textContent = '';
        receiptKey = null;
        return;
      }
      const min = nextDay(state.dateKey(), 3);
      if (start.min !== min) {
        start.min = min;
        earliest.textContent = min;
        earliest.dateTime = min;
      }
      const available = String(profile.leave);
      if (balance.textContent !== available) balance.textContent = available;
      const approvals = Object.values(profile.events).filter(event => event.leaveApproval).sort((a, b) => b.at - a.at);
      const next = JSON.stringify(approvals.map(({ leaveApproval, at }) => [leaveApproval.start, leaveApproval.end, at]));
      if (receiptKey === next) return;
      receiptKey = next;
      empty.hidden = approvals.length > 0;
      receipts.hidden = !approvals.length;
      receipts.replaceChildren(...approvals.map(({ leaveApproval, at }) => {
        const row = element('li');
        const period = element('span', '', 'leave-desk__period');
        showPeriod(period, leaveApproval.start, leaveApproval.end);
        const filed = element('span', '申请于 ', 'leave-desk__filed');
        filed.append(dateLabel(state.dateKey(new Date(at))));
        row.append(period, element('span', '已批准', 'leave-desk__approved'), filed);
        return row;
      }));
    }

    form.addEventListener('input', clearStatus);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!scope() || !state.read().protection || !form.reportValidity()) return;
      const firstDay = start.value;
      const end = nextDay(firstDay, Number(days.value) - 1);
      const eventKey = `EHR:leave:${firstDay}:${end}`;
      const ok = state.requestLeave(eventKey, firstDay, end);
      const detail = element('span', ok ? '批准日期 ' : '请核对申请日期是否提前三天，以及是否与已有假单重叠。');
      if (ok) {
        showPeriod(detail, firstDay, end);
        detail.append('。');
      }
      status.dataset.result = ok ? 'approved' : 'declined';
      status.replaceChildren(element('strong', ok ? '休假已批准' : '申请未获批准'), ' ', detail);
      window.CMCompany?.leaveReceipt?.({ start: firstDay, end }, ok, { anchor: form, trigger: submit, eventKey });
      render();
    });
    document.addEventListener('cmcasestatechange', render);
    document.addEventListener('cmidentitychange', render);
    document.addEventListener('cmclockchange', render);
    window.addEventListener('storage', render);
    window.addEventListener('focus', render);
    render();
  }

  window.CMHidden = { review, verification, mountScenes };
  document.dispatchEvent(new CustomEvent('cmhiddenready'));
  if (page === 'staff') mountLeaveDesk();
  else if (!record && ['exhibit', 'library', 'pantry', 'server', 'print', 'dorm', 'workstation'].includes(room)) {
    const console = document.getElementById('stationConsole');
    if (console) {
      const holder = element('div');
      console.after(holder);
      mountScenes(holder);
    }
  }
})();
