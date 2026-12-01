(() => {
  'use strict';

  const incident = window.CMIncident;
  const ledger = window.CMCaseState;
  if (!incident || !ledger) return;

  const state = () => ledger.read();
  const now = () => window.CMClock?.now() || new Date();
  const isEmployee = () => window.CMEmployee?.read().kind === 'employee';
  const room = document.body.dataset.room;
  const onStaff = document.body.dataset.center === 'staff';
  const prefix = room ? '../' : '';
  const roomHref = name => `${prefix}rooms/${name}.html#personnel-exit`;
  const staffHref = anchor => `${prefix}staff.html#${anchor}`;
  const rotaryHref = `${prefix}rooms/lobby.html#rotary-door`;
  const flags = ctx => ctx.state.flags;
  const has = (ctx, key) => Boolean(flags(ctx)[key]);
  const at = (ctx, key) => flags(ctx)[key];
  const currentEmployee = ctx => ctx.identity?.kind === 'employee';
  const personnel = ctx => currentEmployee(ctx) && ctx.state.protection;
  const starts = ctx => personnel(ctx) && has(ctx, 'exitForm');
  const stampFlags = ['exitMentor', 'exitDirector', 'exitHR', 'exitAdmin', 'exitCompliance'];
  const signatures = ['直属导师', '部门总监', '人力资源部', '行政资产部', '合规中心'];
  const nextSignature = data => stampFlags.findIndex(key => !data.flags[key]);
  const canExit = (data = state()) => stampFlags.every(key => data.flags[key]) && Boolean(data.flags.exitPunched);
  const stage = (ctx, index) => starts(ctx) && nextSignature(ctx.state) === index;
  const needsHr = ctx => ctx.room === 'staff' && stage(ctx, 2) && !has(ctx, 'exitHRDeficiency');
  const interview = ctx => ctx.state.interview;
  const hasInterviewProof = ctx => Boolean(interview(ctx) && at(ctx, 'hrProof') === interview(ctx).id);
  const reviewedInterview = ctx => Boolean(interview(ctx) && at(ctx, 'hrOutcome') === interview(ctx).id);
  const haveAppealEvidence = ctx => has(ctx, 'dutyWorkOrder') && has(ctx, 'dutyApprovalRecord');

  function dateKey(date) {
    return ledger.dateKey(date);
  }

  const bookingRooms = {gym: '健身房', booth: '静音舱'};
  const bookingTimes = ['08:00', '12:30', '17:00'];
  const bookingMinutes = 30;
  const bookingKey = month => `attendanceBooking:${month}`;
  const bookingUseKey = month => `attendanceBookingUsed:${month}`;

  function bookingMonth(data, date) {
    const month = dateKey(date).slice(0, 7);
    return isEmployee() && data.protection && data.flags.attendanceBookingCredit === month ? month : null;
  }

  function bookingLabel(booking) {
    return `${bookingRooms[booking.room]} · ${dateKey(new Date(booking.start))} ${CMClock.timeLabel(new Date(booking.start))}–${CMClock.timeLabel(new Date(booking.end))}`;
  }

  function bookingReady(data = state(), date = now()) {
    const month = bookingMonth(data, date);
    if (!month || data.events[bookingUseKey(month)]) return null;
    const booking = data.flags[bookingKey(month)];
    if (!booking || booking.room !== room || +date < booking.start || +date >= booking.end) return null;
    const shift = CMClock.shift(date);
    return shift.night || (room === 'gym' && shift.gymClosed) ? null : booking;
  }

  function bookingTransaction(change) {
    const owner = window.CMEmployee.owner();
    const apply = () => owner && owner === window.CMEmployee.owner() && change();
    return navigator.locks?.request('chengming-attendance-booking', apply) ?? apply();
  }

  function reserveBooking(place, day, time) {
    return bookingTransaction(() => {
      const date = now();
      const data = state();
      const month = bookingMonth(data, date);
      if (!month || data.flags[bookingKey(month)] || data.events[bookingUseKey(month)]) {
        return '本月的预约资格已使用或失效。';
      }
      const start = new Date(`${day}T${time}:00`);
      if (!Object.hasOwn(bookingRooms, place) || !bookingTimes.includes(time) ||
          !day.startsWith(month + '-') || +start <= +date || dateKey(start) !== day) {
        return '请选择本月尚未开始的安全时段。';
      }
      const booking = {room: place, start: +start, end: +start + bookingMinutes * 60000};
      const committed = ledger.apply(bookingKey(month), {
        title: '全勤安全时段已预约', location: bookingRooms[place],
        flags: {[bookingKey(month)]: booking}
      }, {requireLocalStorage: true});
      return committed === false ? '本月的预约资格已使用或失效。' : '';
    });
  }

  function useBooking(canEnter, enter) {
    return bookingTransaction(() => {
      const date = now();
      const booking = bookingReady(state(), date);
      if (!booking || !canEnter(date)) return false;
      const key = bookingUseKey(dateKey(date).slice(0, 7));
      if (!ledger.apply(key, {title: '全勤安全时段已使用', location: bookingRooms[room]}, {requireLocalStorage: true})) return false;
      enter(booking, date);
      return true;
    });
  }

  function attendance(date = now(), data = state(), reference = now()) {
    const day = dateKey(date);
    const inAt = data.flags[`attendance:in:${day}`];
    const outAt = data.flags[`attendance:out:${day}`];
    const closed = day < dateKey(reference);
    const assessed = Boolean(inAt || outAt);
    const hour = date.getHours();
    const canPunch = data.protection && date.getDay() > 0 && date.getDay() < 6;
    return {
      day, inAt, outAt,
      inStatus: inAt ? (new Date(inAt).getHours() < 9 ? '正常' : '迟到') : closed && assessed ? '漏卡' : '未登记',
      outStatus: outAt ? (new Date(outAt).getHours() >= 18 ? '正常' : '早退') : closed && assessed ? '漏卡' : '未登记',
      complete: Boolean(inAt && outAt && new Date(inAt).getHours() < 9 && new Date(outAt).getHours() >= 18),
      canIn: Boolean(canPunch && hour >= 6 && hour < 18 && !inAt && !outAt),
      canOut: Boolean(canPunch && hour >= 9 && !outAt)
    };
  }

  function punch(type, date = now()) {
    if (!isEmployee()) return false;
    const data = state();
    const existing = attendance(date, data, date);
    if (!(type === 'in' ? existing.canIn : existing.canOut)) return false;
    const key = `attendance:${type}:${existing.day}`;
    const punches = {[key]: date.getTime()};
    if (type === 'out' && existing.inStatus === '正常' && date.getHours() >= 18) {
      const effective = payEffectiveDate(data);
      punches[`attendanceWage:${existing.day}`] = effective && existing.day >= effective ? reducedWagePerDay : wagePerDay;
    }
    return ledger.apply(key, {flags: punches, at: date.getTime(), location: '研发办公层', title: type === 'in' ? '上班打卡' : '下班打卡'});
  }

  const wagePerDay = 500;
  const reducedWagePerDay = 400; // Lower bound of the P0 pay range.
  const wagePerPoint = 10;
  const conversionTypes = {
    wage: {node: 'G25-wage', label: '工资转普通积分', receipt: '工资已换普通积分', balance: 'wage', spent: 'convertedWages', rate: wagePerPoint, unit: '元', output: '普通积分'},
    ordinary: {node: 'G25-ordinary', label: '普通积分转专用积分', receipt: '普通积分已转专用积分', balance: 'ordinary', spent: 'convertedOrdinary', rate: 1, unit: '点普通积分', output: '专用积分'}
  };

  const nextMonthStart = date => dateKey(new Date(date.getFullYear(), date.getMonth() + 1, 1));

  function payEffectiveDate(data) {
    let effective = data.flags.hrPayEffective;
    // Older saves replaced the date at each interview, but kept the signed drafts.
    for (const [key, event] of Object.entries(data.events)) {
      if (!key.startsWith('G22:second-draft:') || !event.applied) continue;
      const start = nextMonthStart(new Date(event.at));
      if (!effective || start < effective) effective = start;
    }
    return effective;
  }

  function pointBalances(data, date) {
    const wageSpent = data.flags.convertedWages || 0;
    const ordinarySpent = data.flags.convertedOrdinary || 0;
    const approvals = Object.values(data.events).filter(event => !event.rewound && event.leaveApproval).map(event => event.leaveApproval);
    let paidDays = 0;
    let grossWages = 0;
    for (const [key, stamp] of Object.entries(data.flags)) {
      if (!key.startsWith('attendance:out:') || stamp > +date) continue;
      const day = key.slice(-10);
      const check = attendance(new Date(`${day}T12:00:00`), data, date);
      if (check.complete && check.inAt < stamp && !approvals.some(leave => leave.start <= day && day <= leave.end)) {
        paidDays++;
        // Legacy punches already earned the rate used when they were saved.
        grossWages += data.flags[`attendanceWage:${day}`] ?? wagePerDay;
      }
    }
    return {
      paidDays,
      wage: Math.max(0, grossWages + (data.flags.attendanceCash || 0) - wageSpent),
      ordinary: Math.max(0, wageSpent / wagePerPoint + (data.flags.attendanceCredit || 0) - ordinarySpent),
      dedicated: data.points
    };
  }

  function conversionError(config, amount, balance) {
    if (!Number.isSafeInteger(amount) || amount <= 0) return '转换数量需为正整数。';
    if (amount % config.rate) return '工资按 10 元的整倍数提交。';
    if (amount > balance) return '当前余额不足。';
    return '';
  }

  function conversionAllowed(ctx, config) {
    if (!currentEmployee(ctx) || ctx.room !== 'staff' || !ctx.transfer) return false;
    const {amount, spent} = ctx.transfer;
    if ((flags(ctx)[config.spent] || 0) !== spent) return false;
    return !conversionError(config, amount, pointBalances(ctx.state, ctx.date)[config.balance]);
  }

  function conversionNode(config) {
    return {
      id: config.node, title: config.label, object: '员工服务中心 · 积分转换终端',
      when: ctx => conversionAllowed(ctx, config),
      prompt: ctx => `本次扣除 ${ctx.transfer.amount.toLocaleString('zh-CN')} ${config.unit}，转入 ${(ctx.transfer.amount / config.rate).toLocaleString('zh-CN')} 点${config.output}。请核对转换方向与数量。`,
      actions: [{
        label: `确认${config.label}`, level: 1, title: config.receipt,
        text: ctx => `扣除 ${ctx.transfer.amount.toLocaleString('zh-CN')} ${config.unit}，${config.output}增加 ${(ctx.transfer.amount / config.rate).toLocaleString('zh-CN')} 点。流水已入账。`,
        fx: 'A4', variant: 'personnel-cleared',
        eventKey: ctx => `${config.node}:${ctx.transfer.spent}`,
        change: ctx => ({
          flags: {[config.spent]: ctx.transfer.spent + ctx.transfer.amount},
          ...(config.balance === 'ordinary' ? {points: ctx.transfer.amount} : {})
        }),
        after: (_ctx, receipt) => {
          if (!receipt.committed) return;
          const input = document.getElementById('personnel-conversion-amount');
          if (input) input.value = '';
        }
      }]
    };
  }

  function recordEntries(data) {
    return Object.entries(data.events).filter(([, record]) => record.applied && record.violation && !record.waived);
  }

  function termIndex(date) {
    return date.getFullYear() * 2 + Number(date.getMonth() >= 6);
  }

  function termLabel(term) {
    return `${Math.floor(term / 2)} 年 ${term % 2 ? '下半年' : '上半年'}`;
  }

  function termEvent(id) {
    return ctx => `${id}:${termIndex(ctx.date)}`;
  }

  function interviewEvent(id) {
    return ctx => `${id}:${interview(ctx).id}`;
  }

  function assessment(ctx) {
    const term = termIndex(ctx.date);
    const business = Math.max(0, 78 + (at(ctx, `hrPerformance:${term}`) || 0) + (has(ctx, `workDelivery:${term}`) ? 5 : 0));
    const eligibleRecords = recordEntries(ctx.state).filter(([, record]) => record.at <= +ctx.date && termIndex(new Date(record.at)) === term);
    const behavior = Math.max(0, 100 - eligibleRecords.length * 30);
    const score = Math.round((business * .7 + behavior * .3) * 10) / 10;
    // The distribution is supplied by the company for this case's cohort.
    const grade = score < 65 ? 'C' : score < 77 ? 'B' : score < 88 ? 'B+' : score < 94 ? 'A' : 'S';
    return {term, business, behavior, score, grade};
  }

  function unpublished(ctx) {
    return personnel(ctx) && [5, 11].includes(ctx.date.getMonth()) && !has(ctx, `assessment:${termIndex(ctx.date)}`);
  }

  function repeatedC(ctx) {
    return assessment(ctx).grade === 'C' && at(ctx, `assessment:${termIndex(ctx.date) - 1}`)?.grade === 'C';
  }

  function fileAssessment(ctx) {
    const sheet = assessment(ctx);
    const latest = at(ctx, 'latestAssessment');
    return {flags: {
      [`assessment:${sheet.term}`]: sheet,
      ...(!latest || latest.term <= sheet.term ? {latestAssessment: sheet} : {}),
      ...(sheet.grade === 'C' ? {pipPending: sheet.term} : {})
    }, ...(repeatedC(ctx) ? {protection: false, flag: 'performanceDismissed'} : {})};
  }

  function missedPunch(ctx) {
    const end = dateKey(ctx.date);
    const days = new Set(Object.keys(flags(ctx)).filter(key => key.startsWith('attendance:')).map(key => key.slice(-10)));
    return [...days].sort().reverse().filter(day => day <= end).map(day => attendance(new Date(`${day}T12:00:00`), ctx.state, ctx.date))
      .find(item => (item.inStatus === '漏卡' || item.outStatus === '漏卡') && !has(ctx, `attendanceMiss:${item.day}`));
  }

  function monthStatus(data, year, month, reference) {
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const start = dateKey(first);
    const end = dateKey(last);
    const key = start.slice(0, 7);
    const interruptions = Object.values(data.events).some(({leaveApproval, attendance, rewound}) => !rewound && (
      (leaveApproval && leaveApproval.start <= end && leaveApproval.end >= start) ||
      attendance?.days?.some(day => day >= start && day <= end)));
    const days = Array.from({length: last.getDate()}, (_, index) => new Date(year, month, index + 1))
      .filter(date => date.getDay() > 0 && date.getDay() < 6 && dateKey(date) <= dateKey(reference));
    const entries = days.map(date => attendance(date, data, reference));
    const invalid = entries.some(item => [item.inStatus, item.outStatus].some(status => ['漏卡', '迟到', '早退'].includes(status)));
    if (interruptions || invalid) return {key, status: '未达全勤'};
    if (dateKey(reference) <= end) return {key, status: '待核齐'};
    return {key, status: entries.every(item => item.complete) ? '全勤' : '未达全勤'};
  }

  function monthlyReward(ctx) {
    return monthStatus(ctx.state, ctx.date.getFullYear(), ctx.date.getMonth() - 1, ctx.date);
  }

  function dispatch(node, target, extra = {}) {
    return incident.open(node, {trigger: target, ...extra});
  }

  const sign = (id, location, object, title, label, prompt, when, flag, description, extra = {}) => ({
    id, title, object, when: ctx => ctx.room === location && when(ctx), prompt,
    actions: [{label, level: 1, title, text: description, fx: 'A4', variant: 'personnel-cleared', change: {flag, ...extra}}]
  });
  const nodes = [
    ...Object.values(conversionTypes).map(conversionNode),
    sign('G16-form', 'lobby', '前台退册单据抽屉', '纸本五方单已领出', '领出本人纸本五方单', '抽屉里有一套五联薄纸。值班员把单据推过玻璃台沿，右上角标着需要核对的工号。', ctx => personnel(ctx) && !has(ctx, 'exitForm'), 'exitForm', '五个签章位依次排开。先找直属导师，原件随本人传递。'),
    sign('G16-mentor', 'workstation', '直属导师 · 工位交接台', '导师签字已留存', '把交接联和五方单交给导师', '导师核过了工位交接联，把原件翻到第一格。', ctx => stage(ctx, 0), 'exitMentor', '导师在第一格以蓝黑笔实签，底联可见签字压痕。'),
    sign('G16-director', 'meeting', '部门总监 · 审批席', '总监签字已留存', '将原件递到总监席', '总监首先翻看直属导师一栏，再对照部门同意交接的副联。', ctx => stage(ctx, 1), 'exitDirector', '部门总监在第二格亲笔签字，原件退还。下一站为人力资源部。'),
    sign('G16-asset-return', 'lobby', '总部大厅 · 资产归还台', '资产退还回执已签收', '交回工作设备并领取回执', '柜员逐项核对办公终端和领用编号，把可供人力资源部核验的退还联压在五方单下。', ctx => stage(ctx, 2) && has(ctx, 'exitHRDeficiency') && !has(ctx, 'exitAssetReceipt'), 'exitAssetReceipt', '资产工单记录了归还编号和时间。第三站仍等人力资源部本人签字。'),
    sign('G16-hr', 'staff', '人力资源部 · 当面签核窗口', '人力资源部签字已留存', '递交资产退还原始回执', '人力资源部核对资产退还联，把先前的缺件记录夹入附件，翻开第三格。', ctx => stage(ctx, 2) && has(ctx, 'exitHRDeficiency') && has(ctx, 'exitAssetReceipt'), 'exitHR', '人力资源部在第三格实签。下两格仍由对应经办人按顺序填写。'),
    sign('G16-admin', 'lobby', '行政资产部 · 库房柜台', '行政资产部签字已留存', '向资产经办人递交原件', '经办人从柜台内取出已经对账的底联，将编号同第三格后的附件一一核对。', ctx => stage(ctx, 3) && has(ctx, 'exitAssetReceipt'), 'exitAdmin', '资产经办人在第四格实签，同号回执装订在原件背面。'),
    sign('G16-compliance', 'staff', '合规中心 · 受理柜台', '合规中心签字已留存', '提交前四处实体签章供验印', '合规经办人将前四格的压印一一对齐，随后抬起台面右端的印章盒。', ctx => stage(ctx, 4), 'exitCompliance', '最后一格完成实签并盖验印章。带原件与本人实体工牌到总部大厅打孔。'),
    sign('G16-punch', 'lobby', '总部大厅 · 实体工牌注销台', '个人工牌注销已打孔', '将工牌和原件送入注销台', '柜员叠齐五联纸，再用编号核对仍挂在您胸前的工牌。', ctx => starts(ctx) && nextSignature(ctx.state) < 0 && !has(ctx, 'exitPunched'), 'exitPunched', '打孔器贯穿卡片右上角的注销位。前台将原件和已注销工牌一并交还，旋转门等待核验。', {protection: false}),
    {
      id: 'G16', title: '旋转门通行校验', object: '总部大厅 · 内侧门禁',
      when: ctx => currentEmployee(ctx) && ctx.room === 'lobby' && !canExit(ctx.state),
      prompt: '门禁读取了原件页码，指示灯仍指向楼内。',
      actions: [{label: '随门翼匀速走完一圈', level: 1, title: '五方签字缺项回导', text: '旋转门转满一圈。缺失的签章格或注销位保持空白，您重新站在大厅地砖上。', fx: 'B1', change: false}]
    },
    {
      id: 'G21', title: '核对工作安排', object: '团队任务分发台 · 正式派发联', when: personnel,
      prompt: ctx => has(ctx, `taskReturned1:${termIndex(ctx.date)}`) ? '第一联已退回。团队另送来新版书面安排，第二联保留了第一次退回的时间。' : '派发联写有执行范围、审批人和回执编号。普通员工仅能领取本人回执。',
      actions: [
        {label: '对照任务及流转凭据，办理交付', level: 1, title: '正式任务回执留存', text: '个人联带有任务号、审批人和交付时间。它可以与原始审批答复共同提交复核。', fx: 'A4', variant: 'personnel-cleared', eventKey: termEvent('G21:delivered'), change: ctx => ({flags: {dutyWorkOrder: true, [`workDelivery:${termIndex(ctx.date)}`]: true}})},
        {label: '退回首份正式安排', when: ctx => !has(ctx, `taskReturned1:${termIndex(ctx.date)}`) && !has(ctx, `workDelivery:${termIndex(ctx.date)}`), level: 1, title: '首次退回记录', text: '原联自行回到分发架。管理端保留退回时间，团队会另发一份书面安排。', fx: 'B1', eventKey: termEvent('G21:return'), change: ctx => ({flag: `taskReturned1:${termIndex(ctx.date)}`})},
        {label: '继续退回新版正式安排', when: ctx => has(ctx, `taskReturned1:${termIndex(ctx.date)}`) && !has(ctx, `taskEscalation:${termIndex(ctx.date)}`) && !has(ctx, `workDelivery:${termIndex(ctx.date)}`), level: 2, title: '只送人事的那一联', text: '团队负责人将两次退回事由附在管理者副本后，签转人力资源部。本人持有的任务回执仍能调取。', fx: 'A4', variant: '盖章', eventKey: termEvent('G21:forward'), change: ctx => ({flag: `taskEscalation:${termIndex(ctx.date)}`})}
      ]
    },
    {
      id: 'G21-transfer', title: '管理副联审核回放', object: '合规中心 · 低危异常台账', when: currentEmployee,
      prompt: '回放留存了 P8 总监月内首笔低危调令和第二笔拟调令。审计终端只读。',
      actions: [
        {label: '查看本月已签的调令', level: 1, title: '本月转嫁已用', text: '首笔低危工作异常的责任栏已更换，P8 当月唯一配额同步打孔。', fx: 'A4', variant: 'personnel-quota', change: false},
        {label: '核查再次申请的退件', level: 1, title: '第二笔仍在原责任栏', text: '调令退件保留原责任人。月度配额耗尽，高风险异常另循规则流转。', fx: 'B1', change: false}
      ]
    },
    {
      id: 'G21-manager', title: '核对人事收件副联', object: '人力资源部 · 管理岗送审台账', when: ctx => currentEmployee(ctx) && has(ctx, 'manager-report'),
      prompt: '人事台账已经接到管理岗送审件。本人工号对应的是提交方，附件中保留了下属的多次工作安排及原始记录。',
      actions: [{label: '核对 HR 收件号与原单', level: 1, title: '管理副联已签转人事', text: '案件材料已到 HR 专用队列。收件确认和个人行为分分别归档。', fx: 'A4', variant: 'personnel-cleared', change: false}]
    },
    {
      id: 'G22-proof', title: '调阅约谈原始留痕', object: 'HR 约谈桌 · 原始回执柜',
      when: ctx => personnel(ctx) && Boolean(interview(ctx) && !reviewedInterview(ctx)),
      prompt: '先把本次通知附件与本人留存的工作回执按时间排列。三份原始联的签收时刻仍然可辨。',
      actions: [{label: '附上原联和适用条款', level: 1, title: '原始留痕已装订', text: '原联、签收时刻和对应条款放在同一页，可在记录员笔下逐项核对。', fx: 'A4', variant: 'personnel-cleared', eventKey: interviewEvent('G22:proof'), change: ctx => ({flags: {hrProof: interview(ctx).id}})}]
    },
    {
      id: 'G22', title: '人力资源部约谈', object: 'HR 约谈桌 · 谈话记录',
      when: ctx => personnel(ctx) && Boolean(interview(ctx) && !reviewedInterview(ctx)),
      prompt: 'HR 微笑着问您收到哪三份通知，再问登记日期。记录员已铺好第二稿，等您回答。',
      actions: [
        {label: '摆出原始回执，逐项核对日期和原条款', when: hasInterviewProof, level: 1, title: '原始留痕复核完成', text: '被夹入第二稿底下的原始时间重新显出。HR 收回绩效调减页。既有签收记录继续依原回执存档。', fx: 'B1', eventKey: interviewEvent('G22:reviewed'), change: ctx => ({flags: {hrOutcome: interview(ctx).id}})},
        {label: '先按印象陈述，再修改自己刚刚的口径', level: 2, title: '谈话记录第二稿', text: '记录员划去上一行，写下绩效调减和次月降薪生效日。新岗位派工单同步送往机房，到岗需另行核验。', fx: 'A4', variant: 'personnel-cleared', eligible: false, receiptType: '人力资源部 · 谈话签收记录', eventKey: interviewEvent('G22:second-draft'), change: ctx => {
          const live = state();
          if (live.interview?.id !== interview(ctx).id || live.flags.hrOutcome === live.interview.id) return false;
          const performanceFlag = `hrPerformance:${termIndex(ctx.date)}`;
          const scheduled = payEffectiveDate(live);
          const nextMonth = nextMonthStart(ctx.date);
          const effective = scheduled && scheduled < nextMonth ? scheduled : nextMonth;
          return {violation: 0, flags: {hrOutcome: live.interview.id, hrTransfer: live.interview.id, hrPayReview: true, hrPayEffective: effective, [performanceFlag]: (live.flags[performanceFlag] || 0) - 14}};
        }}
      ]
    },
    {
      id: 'G22-transfer', title: '内部调岗实际到岗', object: '机房 · 隔间派工单',
      when: ctx => currentEmployee(ctx) && ctx.room === 'server' && has(ctx, 'hrTransfer'),
      prompt: '派工单把本次约谈编号印在最底下一行。隔间未验亮灯，夜班接班人仍未登记。',
      actions: [
        {label: '停在隔间门线外复核派工单', level: 1, title: '调岗仍待验收', text: '门线外的查阅记录正常。隔间的照明验收和到岗签字仍空白。', fx: 'B1', change: false},
        {label: '跨进断电隔间独自接班', level: 3, title: '接班登记在灭灯处中断', text: '到岗栏收到了感应签名，隔间顶灯却连续切断。记录最后一栏只剩下半个名字。', fx: 'E2', eventKey: ctx => `G22:danger:${at(ctx, 'hrTransfer')}`, change: {flag: 'hrTransferIncident'}}
      ]
    },
    {
      id: 'G23', title: '第三站签字会面', object: '人力资源部 · 自愿离职书', when: needsHr,
      prompt: '直属导师和部门总监已在纸本实签。人力资源部将一张单方自愿离职书放在上面，轻声说签完可以直接离楼。第三格审批仍空着。',
      actions: [
        {label: '退回单方文件，请把第三站缺件写在原单', level: 1, title: '第三站缺件记录已留存', text: '正式五方单的人力资源栏获得一条缺件批注，要求补交设备资产退还原始工单。第五联与仍在工作的实体工牌继续由本人持有。', fx: 'A4', variant: 'personnel-cleared', change: {flag: 'exitHRDeficiency'}},
        {label: '在单方自愿离职文件末尾签字', level: 3, title: '单方离职协议失保', text: '工牌的在册保护熄灭。留在桌上的五方单仍只有前两处签名，第三格缺件，后两格空白。旋转门的回导仍然有效。', fx: 'SP-05', change: {protection: false, flags: {exitHRDeficiency: true, hrUnilateral: true}}}
      ]
    },
    {
      id: 'G24', title: '法务与管理层申诉', object: '法务申诉收件台', when: personnel,
      prompt: ctx => haveAppealEvidence(ctx) ? '已查到同一派差的正式工单及原始审批答复，可用时间戳核对。' : '收件页只留下了申诉提要。正式派差工单与原始审批答复尚未齐备。',
      actions: [
        {label: '保全材料，先核对原始单据', level: 1, title: '申诉原始材料已保全', text: '派差时间及待补证件写入本人留存副联，正式收件栏仍空着。', fx: 'B1', change: {flag: 'dutyAppealDraftHeld'}},
        {label: '上传同一派差的工单与原审批答复', when: haveAppealEvidence, level: 1, title: '原始派差与审批答复已核验', text: '原始工单时间戳与审批答复一致。申诉退回考勤复核，派差主管被列入核验对象。', fx: 'A4', variant: 'personnel-cleared', change: {flag: 'dutyAppealVerified'}},
        {label: '以现有提要直接提交', when: ctx => !haveAppealEvidence(ctx), level: 2, title: '申诉材料逆向抄送', text: '收件栏翻出您举报的直属主管。法务随即按日期调出您的历史留档，原始工单与审批答复栏仍缺件。', fx: 'A4', variant: '盖章'}
      ]
    },
    {
      id: 'G25-exchange', title: '专用积分兑换', object: '员工服务中心 · 合规积分终端', when: currentEmployee,
      prompt: '使用 2,000 豁免权兑换积分，领取一次由本人提交的官方违规豁免权。持有额度为一次。',
      actions: [{
        label: '确认扣除 2,000 专用积分', when: ctx => ctx.state.points >= ledger.price && !ctx.state.waiver,
        level: 1, title: '官方违规豁免权到账', text: '兑换终端生成一张本人名下的豁免凭证。选择有效留档或在持续违规现场在线提交。', fx: 'A4', variant: 'personnel-cleared', change: false,
        after: () => ledger.exchange()
      }, {label: '保留积分，退出兑换', level: 1, title: '积分未扣除', text: '兑换终端保留原余额及持权状态。', fx: 'B1', change: false}]
    },
    {
      id: 'G25', title: '本人在线核销', object: '员工服务中心 · 行为留档台账',
      when: ctx => currentEmployee(ctx) && recordEntries(ctx.state).some(([key]) => key === ctx.recordKey),
      prompt: ctx => `核销目标为「${ctx.state.events[ctx.recordKey].title || '行为留档'}」。凭证一次有效，提交后该次违规标记才会变化。`,
      actions: [
        {label: '确认提交本人豁免权', when: ctx => ledger.canRedeem(ctx.recordKey), level: 1, title: '核销只盖这一格', text: '豁免核销章落在选中的一联。其余留档与门禁、灯光事件各自结算。', fx: 'A4', variant: 'personnel-waived', change: false,
          after: ctx => ledger.redeem(ctx.recordKey)},
        {label: '暂不提交', level: 1, title: '尚未提交', text: '终端退回一张空回执，留档及账户状态保持原样。', fx: 'B1', change: false}
      ]
    },
    {
      id: 'G26-missed', title: '本人工卡核对', object: '员工服务中心 · 当班考勤月历',
      when: ctx => currentEmployee(ctx) && Boolean(missedPunch(ctx)),
      prompt: ctx => { const item = missedPunch(ctx); return `${item.day} 已有一条正式刷卡记录，另一栏到结算仍为空。`; },
      actions: [
        {label: '核对当日门禁与 EHR 原始联', level: 1, title: '已调取考勤原联', text: '门禁和 EHR 两边同时展示，同日空栏已经定位。编制栏仍正常显示。', fx: 'B1', change: false},
        {label: '确认当班漏卡单', level: 2, breach: false, title: '月历少一枚章', text: '漏卡格保留空白，当月全勤券退回发放栏。该条打卡差异无其他旷工凭据。', fx: 'A4', variant: 'personnel-cleared', eligible: false, receiptType: '主楼 EHR · 月度考勤差异通知', eventKey: ctx => `G26:missed:${missedPunch(ctx).day}`, change: ctx => {
          const day = missedPunch(ctx).day;
          const latest = attendance(new Date(`${day}T12:00:00`), state(), ctx.date);
          if (latest.inStatus !== '漏卡' && latest.outStatus !== '漏卡') return false;
          return {violation: 0, flags: {[`attendanceMiss:${day}`]: true}};
        }}
      ]
    },
    {
      id: 'G26-month', title: '月度全勤福利', object: '主楼 EHR · 全勤核算单', when: currentEmployee,
      prompt: ctx => {
        const {key, status} = monthlyReward(ctx);
        return `${key} 月结状态为「${status}」。工作日每一班均需匹配上下班刷卡。全勤奖分列现金 1,000 元、普通积分 200 点和一次优先预约资格。`;
      },
      actions: [
        {label: '查阅月结原单', level: 1, title: '全勤月结原单已核对', text: '现金津贴、普通积分和编制状态使用独立栏位。法定考勤判定由主楼 EHR 单独处理。', fx: 'B1', change: false},
        {label: '签收本人上月全勤福利', when: ctx => personnel(ctx) && monthlyReward(ctx).status === '全勤' && !has(ctx, `attendanceAward:${monthlyReward(ctx).key}`),
          level: 1, title: '上月全勤福利已签收', text: '薪酬联记现金 1,000 元，普通积分栏记 200 点，次月优先预约联盖章。', fx: 'A4', variant: 'personnel-cleared',
          eventKey: ctx => `G26:attendance:${monthlyReward(ctx).key}`, change: ctx => ({flags: {
            [`attendanceAward:${monthlyReward(ctx).key}`]: true, attendanceCash: (at(ctx, 'attendanceCash') || 0) + 1000,
            attendanceCredit: (at(ctx, 'attendanceCredit') || 0) + 200, attendanceBookingCredit: dateKey(ctx.date).slice(0, 7)
          }})}
      ]
    },
    {
      id: 'G26', title: '核对半年绩效', object: '员工服务中心 · 半年考核单', when: currentEmployee,
      prompt: ctx => {
        const sheet = at(ctx, `assessment:${termIndex(ctx.date)}`) || assessment(ctx);
        return `${termLabel(sheet.term)}，业务业绩 ${sheet.business} 分 × 70%，合规与组织行为 ${sheet.behavior} 分 × 30%，加权 ${sheet.score} 分。${unpublished(ctx) ? `本批次分布档位为 ${sheet.grade}。` : ''}`;
      },
      actions: [
        {label: '核对业务、合规分项与月历', level: 1, title: '半年考核清单已核对', text: '业务占七成。组织行为占三成，生效留档逐条扣减行为分。六月和十二月发布半年考核。', fx: 'B1', change: false},
        {label: '签收本期考核单', when: ctx => unpublished(ctx) && assessment(ctx).grade !== 'C', level: 1, title: '半年考评已归档', text: '考评单归入本期档案，工牌编制继续有效。', fx: 'A4', variant: 'personnel-cleared', eventKey: termEvent('G26:assessment'), change: fileAssessment},
        {label: '签收本期考核单', when: ctx => unpublished(ctx) && assessment(ctx).grade === 'C' && !repeatedC(ctx), level: 2, breach: false, title: '首张 C 与约谈通知', text: '本期年终奖与晋升资格冻结，绩效改进约谈已有待办项。工牌在册灯仍亮。', fx: 'A4', variant: 'personnel-cleared', eligible: false, receiptType: '人力资源部 · 半年考评结果', eventKey: termEvent('G26:assessment'), change: ctx => {
          const current = {...ctx, state: state()};
          return unpublished(current) && assessment(current).grade === 'C' && !repeatedC(current) ? {violation: 0, ...fileAssessment(current)} : false;
        }},
        {label: '签收本期考核单', when: ctx => unpublished(ctx) && repeatedC(ctx), level: 3, title: '第二张 C', text: '相邻两次半年考核单叠合，连续两张 C。人员编制注销，工牌的绿色在册灯灭了。', fx: 'E4', eventKey: termEvent('G26:assessment'), change: fileAssessment}
      ]
    },
    {
      id: 'G26-pip', title: '绩效改进约谈', object: '人力资源部 · PIP 签收台', when: ctx => personnel(ctx) && at(ctx, 'pipPending') != null,
      prompt: '本期 C 档已归档。HR 把改进计划放在桌上，留下参与确认和拒绝配合两个处理栏。',
      actions: [
        {label: '核对目标并签收改进计划', level: 1, title: '改进计划已签收', text: '改进目标和回访日期各留一联，人员继续在册。下次半年考评按原规则办理。', fx: 'A4', variant: 'personnel-cleared', eventKey: ctx => `G26:pip:sign:${at(ctx, 'pipPending')}`, change: {flags: {pipPending: null}}},
        {label: '明确拒绝配合绩效改进约谈', level: 3, title: '改进约谈拒绝回执', text: '拒绝一栏签收后，系统按绩效考核条款解除编制。实体工牌的在册指示熄灭。', fx: 'E4', eventKey: ctx => `G26:pip:decline:${at(ctx, 'pipPending')}`, change: {protection: false, flag: 'performanceDismissed', flags: {pipPending: null}}}
      ]
    }
  ];

  incident.register(nodes);

  window.CMPersonnel = {canExit, attendance, clockIn: () => punch('in'), clockOut: () => punch('out'), bookingReady, useBooking};

  const staffRecords = document.getElementById('staffRecords');
  const consoleRoot = document.getElementById('stationConsole');
  if (!staffRecords && (!consoleRoot || !['lobby', 'workstation', 'meeting', 'server'].includes(room))) return;

  const desk = document.createElement('div');
  desk.id = 'personnelDesk';
  desk.className = 'personnel-desk';
  desk.hidden = true;
  (staffRecords || consoleRoot).after(desk);

  function element(tag, copy, className) {
    const item = document.createElement(tag);
    if (copy) item.textContent = copy;
    if (className) item.className = className;
    return item;
  }

  function panel(id, title, copy) {
    const section = element('section', '', 'personnel-panel');
    section.id = id;
    const heading = element('h2', title);
    heading.id = `${id}-title`;
    heading.tabIndex = -1;
    section.setAttribute('aria-labelledby', heading.id);
    section.append(heading);
    if (copy) section.append(element('p', copy));
    desk.append(section);
    return section;
  }

  function row(section) {
    const controls = element('div', '', 'personnel-controls');
    section.append(controls);
    return controls;
  }

  function action(controls, id, label, extra = {}) {
    const button = element('button', label);
    button.type = 'button';
    button.dataset.personnelAction = id + (extra.recordKey ? `:${extra.recordKey}` : '');
    button.dataset.cmCaseFocus = button.dataset.personnelAction;
    button.addEventListener('click', () => dispatch(id, button, extra));
    controls.append(button);
    return button;
  }

  function link(controls, label, href) {
    const tag = element('a', label);
    tag.href = href;
    tag.dataset.personnelAction = href;
    controls.append(tag);
  }

  function stampDesk(data) {
    const {flags: progress, protection} = data;
    if (!onStaff && room !== 'lobby' && !progress.exitForm) return;
    const section = panel('personnel-exit', '纸本五方签字与工牌注销', '原件依次在五处办理实体签字。签章齐全后，由大厅注销台核对本人实体工牌。');
    const list = element('ol', '', 'personnel-stamps');
    signatures.forEach((name, index) => {
      const marked = Boolean(progress[stampFlags[index]]);
      const status = marked ? '已实签' : index === 2 && progress.exitHRDeficiency ? '缺件登记' : '待签';
      const item = element('li', '', marked ? 'is-stamped' : '');
      item.append(element('span', name), element('strong', status));
      list.append(item);
    });
    section.append(list);
    const controls = row(section);
    if (canExit(data)) {
      section.append(element('p', progress.exitLeft ? '工牌已打孔。门禁留存正式离楼记录。' : '工牌已打孔。持原件与已注销工牌到主旋转门核验。', 'personnel-status'));
      link(controls, '前往总部大厅主旋转门 ↗', rotaryHref);
      return;
    }
    if (!protection) {
      section.append(element('p', '在册保护已经失效，纸本还有待签项目，大厅门禁继续回导。', 'personnel-status'));
      if (room === 'lobby') link(controls, '前往主旋转门核对回导 ↗', rotaryHref);
      return;
    }
    let node = 'G16-form';
    let location = 'lobby';
    let label = '到大厅前台领取本人实体签字单';
    if (progress.exitForm) {
      switch (nextSignature(data)) {
        case 0: [node, location, label] = ['G16-mentor', 'workstation', '到交接台找直属导师']; break;
        case 1: [node, location, label] = ['G16-director', 'meeting', '到审批席找部门总监']; break;
        case 2:
          if (!progress.exitHRDeficiency) [node, location, label] = ['G23', 'staff', '到人力资源部办理第三站'];
          else if (!progress.exitAssetReceipt) [node, location, label] = ['G16-asset-return', 'lobby', '到资产归还台补交设备'];
          else [node, location, label] = ['G16-hr', 'staff', '将原始回执带到人力资源部'];
          break;
        case 3: [node, location, label] = ['G16-admin', 'lobby', '到库房柜台核对行政资产联']; break;
        case 4: [node, location, label] = ['G16-compliance', 'staff', '到合规中心柜台逐格验印']; break;
        default: [node, location, label] = ['G16-punch', 'lobby', '到大厅注销台为本人实体工牌打孔'];
      }
    }
    if (location === (onStaff ? 'staff' : room) && !(onStaff && data.interview)) action(controls, node, label);
    else if (location !== (onStaff ? 'staff' : room)) link(controls, `${label} ↗`, location === 'staff' ? staffHref('personnel-exit') : roomHref(location));
    else link(controls, '处理当前人事约谈 ↗', '#hr-interview');
    if (room === 'lobby') link(controls, '前往主旋转门核对回导 ↗', rotaryHref);
  }

  function interviewDesk(data) {
    const pending = data.interview;
    if (!pending) return;
    const done = data.flags.hrOutcome === pending.id;
    const section = panel('hr-interview', '人力资源部 · 在册员工约谈', done ? '记录员收齐了谈话记录。离开约谈窗口后，将继续您原定的房间导航。' : '三份签收通知已送到人力资源部。谈话结束后继续您原定的房间导航。');
    const list = element('ol', '', 'personnel-ledger');
    for (const key of pending.events) {
      const event = data.events[key];
      if (!event) continue;
      list.append(element('li', `${event.title || '行为留档'} · ${new Date(event.at).toLocaleString('zh-CN')}`));
    }
    section.append(list);
    const controls = row(section);
    if (!done && data.protection) {
      if (data.flags.hrProof !== pending.id) action(controls, 'G22-proof', '调出原始留痕');
      action(controls, 'G22', '核对 HR 谈话记录');
      if (nextSignature(data) === 2 && !data.flags.exitHRDeficiency) action(controls, 'G23', '翻看第三站递来的文件');
    } else {
      const proceed = element('button', '离开约谈窗口，继续原定行程');
      proceed.type = 'button';
      proceed.dataset.personnelAction = 'hr-proceed';
      proceed.addEventListener('click', () => {
        const href = ledger.finishInterview();
        if (href) location.replace(href);
      });
      controls.append(proceed);
    }
  }

  function conversionDesk(section, data, date, draft, payEffective) {
    const balances = pointBalances(data, date);
    const lines = element('dl', '', 'personnel-balances');
    const totals = [
      ['工资可转换余额', `${balances.wage.toLocaleString('zh-CN')} 元`],
      ['普通积分', `${balances.ordinary.toLocaleString('zh-CN')} 点`],
      ['专用兑换积分', `${balances.dedicated.toLocaleString('zh-CN')} 点`]
    ];
    for (const [label, value] of totals) {
      const cell = element('div');
      cell.append(element('dt', label), element('dd', value));
      lines.append(cell);
    }
    const rates = payEffective ? `调减自 ${payEffective} 生效，此后新核对的完整工作日按 ${reducedWagePerDay} 元结算。已入账工资按当日金额保留。` : '';
    section.append(lines, element('p', `已核对 ${balances.paidDays} 个完整工作日。P0 常规日薪 ${wagePerDay} 元。${rates}`));

    const details = element('details', '', 'personnel-conversion');
    details.id = 'personnel-conversion';
    details.open = draft.open || false;
    const summary = element('summary', '办理工资和积分转换');
    summary.dataset.personnelAction = 'conversion-open';
    const form = element('form');
    const instruction = element('p', '每 10 元工资可转 1 点普通积分，1 点普通积分可转 1 点专用积分。转换均为单向。');
    instruction.id = 'personnel-conversion-instruction';
    const label = element('label', '转换数量');
    const input = element('input');
    input.id = 'personnel-conversion-amount';
    input.dataset.personnelAction = 'conversion-amount';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.setAttribute('aria-describedby', 'personnel-conversion-instruction personnel-conversion-feedback');
    label.htmlFor = input.id;
    input.value = draft.amount || '';
    const error = element('p', draft.error, 'personnel-conversion-feedback');
    error.id = 'personnel-conversion-feedback';
    error.setAttribute('role', 'status');
    form.append(instruction, label, input, error);
    const controls = row(form);
    for (const [type, config] of Object.entries(conversionTypes)) {
      const button = element('button', config.label);
      button.type = 'submit';
      button.value = type;
      button.dataset.personnelAction = config.node;
      button.dataset.cmCaseFocus = config.node;
      controls.append(button);
    }
    input.addEventListener('input', () => {
      error.textContent = '';
      input.removeAttribute('aria-invalid');
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!isEmployee()) return;
      const config = conversionTypes[event.submitter?.value || 'wage'];
      const raw = input.value.trim();
      const amount = /^\d+$/.test(raw) ? Number(raw) : NaN;
      const live = state();
      const message = conversionError(config, amount, pointBalances(live, now())[config.balance]);
      error.textContent = message;
      if (message) {
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      dispatch(config.node, event.submitter || input, {transfer: {amount, spent: live.flags[config.spent] || 0}});
    });
    details.append(summary, form);
    section.append(details);
  }

  function bookingDesk(section, data, date, draft) {
    const month = bookingMonth(data, date);
    if (!month) return;
    const booking = data.flags[bookingKey(month)];
    if (booking) {
      const status = data.events[bookingUseKey(month)] ? '已到场使用' : +date >= booking.end ? '已过期' : '已预约';
      section.append(element('p', `全勤优先预约${status} · ${bookingLabel(booking)}`));
      if (status === '已预约') {
        section.append(element('p', '请在所选时段到场刷工牌。'));
        link(row(section), `前往${bookingRooms[booking.room]}预约入口 ↗`, `rooms/${booking.room}.html#stationConsole`);
      }
      return;
    }

    const daysEnd = dateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0));
    const firstDay = new Date(date);
    const nextTime = bookingTimes.find(time => new Date(`${dateKey(date)}T${time}:00`) > date);
    if (!nextTime) firstDay.setDate(firstDay.getDate() + 1);
    if (dateKey(firstDay) > daysEnd) {
      section.append(element('p', '本月的安全时段已全部结束。'));
      return;
    }

    const details = element('details', '', 'personnel-conversion');
    details.id = 'personnel-booking';
    details.open = draft?.open || false;
    const summary = element('summary', '预约安全时段');
    summary.dataset.personnelAction = 'booking-open';
    const form = element('form');
    form.append(element('p', '本月可优先预约健身房或静音舱安全时段一次。时段为 30 分钟，确认预约即用掉本月资格。'));
    function field(name, text, tag) {
      const input = element(tag);
      input.id = `personnel-booking-${name}`;
      input.dataset.personnelAction = `booking-${name}`;
      const label = element('label', text);
      label.htmlFor = input.id;
      form.append(label, input);
      return input;
    }
    const place = field('room', '预约场所', 'select');
    for (const [key, label] of Object.entries(bookingRooms)) place.add(new Option(label, key));
    place.value = draft?.room || 'gym';
    const day = field('day', '预约日期', 'input');
    day.type = 'date';
    day.required = true;
    day.min = dateKey(firstDay);
    day.max = daysEnd;
    day.value = draft?.day || day.min;
    const time = field('time', '预约开始时间', 'select');
    for (const slot of bookingTimes) time.add(new Option(slot, slot));
    time.value = draft?.time || nextTime || bookingTimes[0];
    const feedback = element('p', draft?.feedback, 'personnel-conversion-feedback');
    feedback.setAttribute('role', 'status');
    form.append(feedback);
    const submit = element('button', '确认优先预约');
    submit.dataset.personnelAction = 'booking-submit';
    row(form).append(submit);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      submit.disabled = true;
      const message = await reserveBooking(place.value, day.value, time.value);
      feedback.textContent = message || '';
      submit.disabled = false;
    });
    details.append(summary, form);
    section.append(details);
  }

  function serviceDesk(data, conversionDraft, bookingDraft) {
    if (data.protection) {
      const tasks = panel('personnel-tasks', '团队任务与审核回放', '持本人工作任务回执核对正式安排。管理联以审计影印形式留存。');
      const taskActions = row(tasks);
      action(taskActions, 'G21', '核对团队正式派发联');
      action(taskActions, 'G21-transfer', '调阅总监本月调令影印');
      if (data.flags['manager-report']) action(taskActions, 'G21-manager', '核对本人管理副联送达');
      const appeals = panel('personnel-appeals', '法务与管理层申诉', `${data.flags.dutyWorkOrder ? '正式派差工单已入卷' : '待补正式派差工单'} · ${data.flags.dutyApprovalRecord ? '原始审批答复已入卷' : '待补原始审批答复'}`);
      if (data.flags.dutyAppealDraftHeld) appeals.append(element('p', '本人留存副联已保全。'));
      const appealActions = row(appeals);
      action(appealActions, 'G24', '打开法务申诉收件台');
      if (data.flags.dutyAppealVerified) link(appealActions, '复核相关派差考勤 ↗', '#leaveRequest');
      else if (data.flags.dutyWorkOrder && !data.flags.dutyApprovalRecord) link(appealActions, '核对派差审批原件 ↗', '#leaveRequest');
    }

    const date = now();
    const payEffective = payEffectiveDate(data);
    const waiver = panel('personnel-exemptions', '积分兑换与本人核销', `可用豁免权 ${data.waiver} 次`);
    conversionDesk(waiver, data, date, conversionDraft, payEffective);
    action(row(waiver), 'G25-exchange', '查看 2,000 积分兑换凭证');
    const entries = recordEntries(data);
    if (entries.length) {
      const list = element('ul', '', 'personnel-ledger personnel-records');
      entries.sort(([, a], [, b]) => b.at - a.at).forEach(([key, record]) => {
        const item = element('li');
        item.append(element('span', `${record.title || '行为留档'} · ${new Date(record.at).toLocaleString('zh-CN')}`));
        action(item, 'G25', '核对这一条', {recordKey: key});
        list.append(item);
      });
      waiver.append(list);
    } else waiver.append(element('p', '当前没有待核销的已签收留档。'));

    const latest = data.flags.latestAssessment;
    const today = attendance(date, data, date);
    const month = monthStatus(data, date.getFullYear(), date.getMonth(), date);
    const payStatus = payEffective
      ? `${today.day >= payEffective ? '调减已生效' : '调减将生效'} · ${payEffective} · ${reducedWagePerDay} 元/日`
      : `常规核算 · ${wagePerDay} 元/日`;
    const performance = panel('personnel-performance', '考勤福利与半年考核', latest ? `${termLabel(latest.term)} · ${latest.grade} 档，业务 ${latest.business} 分，行为 ${latest.behavior} 分。` : '六月、十二月发布半年考核。业务业绩占 70%，合规与组织行为占 30%。');
    const status = element('ul', '', 'personnel-ledger');
    status.append(
      element('li', `今日上班卡 ${today.inStatus} · 下班卡 ${today.outStatus}`),
      element('li', `${month.key} 月度全勤福利 ${month.status}`),
      element('li', `全勤现金津贴累计登记 ¥${(data.flags.attendanceCash || 0).toLocaleString('zh-CN')}`),
      element('li', `全勤普通积分累计发放 ${data.flags.attendanceCredit || 0} 点`),
      element('li', `薪档 ${payStatus} · 编制 ${data.protection ? '在册' : '保护已失效'}`)
    );
    if (data.flags.catInterviewDue) status.append(element('li', `人事咨询预留 ${new Date(data.flags.catInterviewDue).toLocaleString('zh-CN')}`));
    performance.append(status);
    bookingDesk(performance, data, date, bookingDraft);
    const controls = row(performance);
    action(controls, 'G26', '查看半年考核清单');
    action(controls, 'G26-month', '查看月度全勤核算单');
    if (missedPunch({date, state: data})) action(controls, 'G26-missed', '核对本人的打卡差异');
    if (data.protection && data.flags.pipPending != null) action(controls, 'G26-pip', '前往绩效改进约谈');
    if (data.flags.hrTransfer) link(controls, '查看机房调岗派工单 ↗', 'rooms/server.html#personnel-transfer');
    link(controls, '查看 EHR 请假与审批 ↗', '#ehr-leave-desk');
  }

  let deskOwner;
  function render() {
    const active = document.activeElement;
    const hadFocus = desk.contains(active);
    const focused = hadFocus && active.dataset.personnelAction;
    const previousHeading = hadFocus && active.closest('.personnel-panel')?.querySelector('h2').id;
    const owner = window.CMEmployee?.owner();
    const previous = owner && owner === deskOwner && desk.querySelector('#personnel-conversion');
    const previousBooking = owner && owner === deskOwner && desk.querySelector('#personnel-booking');
    const bookingDraft = previousBooking && {
      open: previousBooking.open, room: previousBooking.querySelector('#personnel-booking-room').value,
      day: previousBooking.querySelector('#personnel-booking-day').value,
      time: previousBooking.querySelector('#personnel-booking-time').value,
      feedback: previousBooking.querySelector('[role="status"]').textContent
    };
    const draft = previous ? {
      open: previous.open, amount: previous.querySelector('input').value,
      error: previous.querySelector('.personnel-conversion-feedback').textContent
    } : {};
    deskOwner = owner;
    desk.replaceChildren();
    desk.hidden = !isEmployee();
    if (desk.hidden) return;
    const data = state();
    if (onStaff) interviewDesk(data);
    stampDesk(data);
    if (onStaff) serviceDesk(data, draft, bookingDraft);
    if (room === 'server' && data.flags.hrTransfer) {
      const transfer = panel('personnel-transfer', '机房 · 调岗派工单', '门线尚未核准亮灯。');
      action(row(transfer), 'G22-transfer', '查看隔间接班派工单');
    }
    desk.hidden = !desk.childElementCount;
    if (hadFocus) {
      const controls = Array.from(desk.querySelectorAll('[data-personnel-action]'));
      const restored = focused && controls.find(control => control.dataset.personnelAction === focused);
      (restored || document.getElementById(previousHeading))?.focus({preventScroll: true});
    }
  }

  function scrollToRoute() {
    const hash = location.hash;
    if (!hash.startsWith('#personnel-') && hash !== '#hr-interview') return;
    const section = document.getElementById(hash.slice(1));
    if (onStaff && hash === '#hr-interview' && !section && !state().interview) {
      const staff = new URL(location.href);
      staff.hash = '';
      history.replaceState(history.state, '', staff);
    }
    if (!section || section.closest('[hidden]')) return;
    section.scrollIntoView({block: 'start'});
    section.querySelector('h2').focus({preventScroll: true});
  }

  let renderFrame;
  function requestRender() {
    if (renderFrame) return;
    renderFrame = requestAnimationFrame(() => {
      renderFrame = null;
      const atInterview = onStaff && location.hash === '#hr-interview';
      const hadInterview = atInterview && Boolean(document.getElementById('hr-interview'));
      render();
      if (atInterview && hadInterview !== Boolean(document.getElementById('hr-interview'))) scrollToRoute();
    });
  }

  document.addEventListener('cmcasestatechange', requestRender);
  document.addEventListener('cmclockchange', requestRender);
  window.addEventListener('pageshow', requestRender);
  window.addEventListener('storage', requestRender);
  window.addEventListener('hashchange', () => requestAnimationFrame(scrollToRoute));
  render();
  requestAnimationFrame(scrollToRoute);
})();
