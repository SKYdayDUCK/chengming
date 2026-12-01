/* 本机时钟。档案中的时刻由浏览器本地日历解释，影像的拍摄时刻不参与排班。 */
(() => {
  'use strict';

  const at = (hours, minutes = 0) => hours * 60 + minutes;
  const minuteOf = date => at(date.getHours(), date.getMinutes());
  const now = () => new Date();
  const isWeekday = date => date.getDay() >= 1 && date.getDay() <= 5;
  const timeLabel = (date = now()) =>
    [date.getHours(), date.getMinutes()].map(value => String(value).padStart(2, '0')).join(':');

  // 半开区间。跨零点的班次归同一场服务，完全由当前读数决定。
  function inWindow(minute, start, end) {
    return start <= end ? minute >= start && minute < end : minute >= start || minute < end;
  }

  // 网站的运营设定。原文未给出具体钟点的营业、昼夜与交班窗口集中在此。
  // 专注时段、夜宵、池/舱开放、宵禁、闭馆铃与宽限分钟直接取自原文。
  const operations = {
    daylight: [at(6), at(18)],
    morning: [at(6), at(9)],
    weekdayShift: [at(9), at(18)],
    shiftDeparture: [at(17, 30), at(18, 1)],
    lunchBreak: [at(12), at(14)],
    exhibitVisits: [at(9), at(18)],
    mailInventory: [at(21, 30), at(22)],
    libraryOpening: at(8),
    gymOpening: at(6),
    dormLightsOut: at(0),
    regularMeals: [
      { key: 'breakfast', title: '早餐 07:00-09:00', start: at(7), end: at(9), menu: '现磨豆浆 / 鲜肉包 / 茶叶蛋 / 清蒸玉米' },
      { key: 'lunch', title: '午市 11:30-13:30', start: at(11, 30), end: at(13, 30), menu: '番茄牛腩 / 白灼菜心 / 菌菇老鸡汤' },
      { key: 'dinner', title: '晚餐 17:30-19:30', start: at(17, 30), end: at(19, 30), menu: '葱油嫩鸡 / 清蒸南瓜 / 冬瓜排骨汤' }
    ]
  };

  const lateMeal = minute => inWindow(minute, at(23), at(1));
  const lateMenu = { key: 'late', title: 'B1 夜宵 23:00-01:00', menu: '仅限供应：白粥 / 清汤细面' };
  const closedMenu = { key: 'closed', title: '非供餐时段', menu: '当前窗口已关闭清场，请勿在餐区逗留。' };
  const clearingMenu = ({title}) => ({ key: 'closed', title: title + '已鸣铃收档', menu: '结束铃已响，请于十分钟内有序离开就餐区。' });
  const mealOptions = [lateMenu,closedMenu,...operations.regularMeals,...operations.regularMeals.map(clearingMenu)];
  const nightAt = minute => !inWindow(minute, ...operations.daylight);
  const isNight = (date = now()) => nightAt(minuteOf(date));
  const clearing = (minute, service) => inWindow(minute, service.end, service.end + 10);

  function meal(date = now()) {
    const minute = minuteOf(date);
    if (lateMeal(minute)) return {...lateMenu};
    for (const service of operations.regularMeals) {
      const { key, title, menu, start, end } = service;
      if (inWindow(minute, start, end)) return { key, title, menu };
      if (clearing(minute, service)) return clearingMenu(service);
    }
    return {...closedMenu};
  }

  function localShift(date) {
    const m = minuteOf(date);
    const weekday = isWeekday(date);
    const between = (start, end) => inWindow(m, start, end);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    return {
      between, night: nightAt(m), weekday, friday: date.getDay() === 5,
      work: weekday && between(...operations.weekdayShift),
      departure: weekday && between(...operations.shiftDeparture),
      lunch: between(...operations.lunchBreak),
      focus: between(at(10), at(10, 30)) || between(at(15), at(15, 30)),
      quiet: between(at(23), operations.daylight[0]),
      curfew: between(at(23, 30), operations.daylight[0]),
      lightsOut: between(operations.dormLightsOut, operations.daylight[0]),
      pool: between(at(7), at(9)) || between(at(18), at(21)),
      gymClearing: between(at(21, 30), at(21, 40)),
      gymClosed: between(at(21, 30), operations.gymOpening),
      libraryClearing: between(at(21), at(21, 5)),
      libraryClosed: between(at(21), operations.libraryOpening),
      exhibitOpen: between(...operations.exhibitVisits),
      mailInventory: between(...operations.mailInventory),
      lobbyShadow: between(at(12), at(12, 30)),
      nightMeal: lateMeal(m), dining: meal(date).key !== 'closed',
      mealBell: operations.regularMeals.some(service => clearing(m, service)),
      // 月末总结会排在当月最后一个本地日，包含季末和年末。
      meetingSetup: lastDay - date.getDate() >= 1 && lastDay - date.getDate() <= 3
    };
  }

  function workOutsideLunchSeconds(startSeconds, endSeconds) {
    if (endSeconds <= startSeconds) return 0;
    const [workStart, workEnd] = operations.weekdayShift;
    const [lunchStart, lunchEnd] = operations.lunchBreak;
    const periods = [[workStart, Math.min(workEnd, lunchStart)], [Math.max(workStart, lunchEnd), workEnd]];
    const day = new Date(startSeconds * 1000);
    day.setHours(0, 0, 0, 0);
    let seconds = 0;
    const boundary = minute => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute).getTime() / 1000;
    while (day.getTime() / 1000 < endSeconds) {
      if (isWeekday(day)) {
        for (const [from, to] of periods) {
          seconds += Math.max(0, Math.min(endSeconds, boundary(to)) - Math.max(startSeconds, boundary(from)));
        }
      }
      day.setDate(day.getDate() + 1);
    }
    return seconds;
  }

  // 服务牌与墙上的条款使用同一次排班判定。没有钟点依据的值守场所交给房间介绍。
  const serviceTitles = {
    gym: [
      [s => s.gymClearing,'21:30 闭馆音乐已响 · 十分钟内清场'],
      [s => s.gymClosed,'运动中心已闭馆 · 严禁滞留过夜'],
      [s => s.pool,'器械与淋浴开放 · 恒温泳池开放时段'],
      [null,'器械与淋浴开放 · 泳池非开放时段']
    ],
    library: [
      [s => s.libraryClearing,'21:00 闭馆铃已响 · 请于五分钟内离场'],
      [s => s.libraryClosed,'图书馆已闭馆 · 严禁架间逗留'],
      [null,'静区阅览开放中 · 每桌限两人']
    ],
    exhibit: [[s => s.exhibitOpen,'日间预约参观开放中'],[null,'展厅已闭馆 · 严禁独自入内']],
    mail: [[s => s.mailInventory,'收发室熄灯盘点中 · 严禁员工逗留']],
    pantry: [[s => s.focus,'全员核心专注时段 · 暂停入内'],[null,'常规开放 · 单次停留限十分钟']],
    washroom: [[s => s.focus,'专注时段 / 保洁巡检作业中 · 严禁入内'],[null,'常规开放 · 隔间内严禁回复消息']],
    lounge: [
      [s => s.lunch,'12:00-14:00 午休舱预约开放中'],
      [s => s.work,'工作时段 · 午休舱关闭 · 无故停留限十五分钟'],
      [null,'下班后沙发区开放 · 午休舱已关闭']
    ],
    dorm: [
      [s => s.lightsOut,'00:00-06:00 走廊暗灯宵禁中 · 严禁出廊停留'],
      [s => s.curfew,'23:30 公寓宵禁已生效'],
      [s => s.between(at(18),at(22)),'公寓晚间照明 · 22:00 前清理垃圾'],
      [s => s.night,'公寓晚间照明'],
      [null,'公寓日间常规时段']
    ],
    laundry: [[s => s.curfew,'23:30 后锁机 · 禁止启动新程序'],[null,'常规洗护开放 · 单次停留限十五分钟']],
    workstation: [
      [s => s.quiet,'23:00 夜间静音时段 · 严禁交谈与敲击键盘'],
      [s => s.focus,'全员核心专注时段 · 禁往卫生间与茶水间'],
      [s => s.departure,'日班下班清理与锁屏核查时段'],
      [s => s.work,'常规研发办公时段']
    ],
    auditorium: [[s => s.meetingSetup,'总结会前三天固定设备调试期 · 亮灯开放']],
    lobby: [[s => s.lobbyShadow,'12:00-12:30 中央雕塑正午投影时段']]
  };

  function service(room, date = now()) {
    if (room === 'canteen') return meal(date);
    if (!Object.hasOwn(serviceTitles, room)) return null;
    const shift = localShift(date);
    const title = serviceTitles[room].find(([during]) => !during || during(shift))?.[1];
    return title ? { title } : null;
  }
  function serviceOptions(room) {
    if (room === 'canteen') return mealOptions.map(({title}) => title);
    return Object.hasOwn(serviceTitles,room) ? serviceTitles[room].map(([,title]) => title) : [];
  }

  // 从档案原句切取连续原文，连续生效的部分保持原标点。若中段失效，
  // 两个仍适用的片段各自保留同一条号，避免接成原作没有的一句话。
  function portions(text, enabled, ...changes) {
    const result = [];
    let start = 0;
    for (const [prefix, next] of changes) {
      const cut = text.indexOf(prefix, start);
      if (cut < 0) throw new Error('未找到条款分界：' + prefix);
      if (enabled === next) continue;
      if (enabled) result.push(text.slice(start, cut).replace(/[，；]$/, ''));
      start = cut;
      enabled = next;
    }
    if (enabled) result.push(text.slice(start));
    return result;
  }

  // 条号是总则、岗位与各场所的原始编号。未列在这里的是常设或现场事件触发条款；
  // 例如邮件送达一小时、断网三分钟或房门外有动静，都不是每日固定钟点。
  const schedules = {
    'company-1': { 2: s => s.quiet, 3: s => s.quiet, 6: s => s.focus },
    'company-2': {
      8: (s, t) => portions(t, s.work, ['收到系统', true]),
      9: s => s.departure
    },
    'tech-1': {
      1: s => s.work || s.departure,
      3: s => s.work,
      6: (s, t) => portions(t, s.friday && s.work, ['周报中', true])
    },
    'tech-2': { 8: s => s.night },
    'dorm-1': {
      1: (s, t) => portions(t, s.curfew, ['零时整', s.lightsOut]),
      2: s => s.night,
      3: s => s.curfew,
      4: (s, t) => portions(t, s.night, ['单次连续睡眠', true]),
      5: (s, t) => portions(t, true, ['若夜间醒来', s.night])
    },
    'dorm-2': {
      6: (s, t) => portions(t, true, ['晚间二十三时后', s.quiet]),
      7: s => s.night,
      8: s => s.lightsOut,
      9: (s, t) => portions(t, s.between(operations.daylight[0], at(22)),
        ['严禁隔夜', true], ['每晚洗漱', s.night])
    },
    'dorm-3': {
      11: (s, t) => portions(t, true, ['若未调温', !s.curfew]),
      12: (s, t) => portions(t, s.between(at(0), at(3)), ['若洗漱时', true]),
      13: s => s.between(...operations.morning)
    },
    canteen: {
      1: s => s.dining, 2: s => s.dining, 3: s => s.dining,
      4: s => s.dining, 5: s => s.dining,
      6: (s, t) => portions(t, s.mealBell, ['地下一层', s.nightMeal])
    },
    washroom: { 3: s => s.focus, 6: s => s.focus },
    laundry: {
      2: (s, t) => portions(t, s.curfew, ['已运行设备', !s.lightsOut], ['逾期滞留', true])
    },
    pantry: { 1: s => !s.focus },
    lounge: {
      1: (s, t) => portions(t, s.lunch || !s.work, ['工作时段无故', s.work && !s.lunch]),
      2: s => s.lunch
    },
    gym: {
      5: s => s.pool,
      8: (s, t) => portions(t, true, ['二十一时三十分', s.gymClearing],
        ['严禁滞留过夜', s.gymClosed])
    },
    library: {
      5: (s, t) => portions(t, s.libraryClearing, ['严禁在书架间', s.libraryClosed])
    },
    auditorium: {
      2: (s, t) => portions(t, true, ['大会召开前三天', s.meetingSetup])
    },
    exhibit: {
      1: (s, t) => portions(t, s.exhibitOpen, ['严禁员工独自', !s.exhibitOpen])
    },
    mail: { 5: s => s.mailInventory },
    lobby: { 3: s => s.lobbyShadow }
  };

  function activeLines(id, date = now()) {
    const page = window.CMRulePages?.[id];
    if (!page?.lines) return [];
    const shift = localShift(date);
    const rows = [];
    page.lines.forEach((text, index) => {
      const n = page.page + index;
      const select = schedules[id]?.[n];
      const selected = select ? select(shift, text) : true;
      const fragments = Array.isArray(selected) ? selected : selected ? [text] : [];
      fragments.forEach(fragment => rows.push({ n, text: fragment }));
    });
    return rows;
  }

  let previousMinute;
  let previousOffset;
  let previousZone;
  function refresh() {
    const date = now();
    const minute = Math.floor(date.getTime() / 60000);
    const offset = date.getTimezoneOffset();
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (minute === previousMinute && offset === previousOffset && zone === previousZone) return;
    previousMinute = minute;
    previousOffset = offset;
    previousZone = zone;
    document.dispatchEvent(new CustomEvent('cmclockchange', { detail: { date } }));
  }

  const isScheduled = (id, number) => typeof schedules[id]?.[number] === 'function';
  window.CMClock = { now, timeLabel, meal, mealOptions, service, serviceOptions, shift:localShift, workOutsideLunchSeconds, activeLines, isScheduled, isNight, refresh };
  refresh();
  window.setInterval(refresh, 1000);
  window.addEventListener('focus', refresh);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', refresh);
})();
