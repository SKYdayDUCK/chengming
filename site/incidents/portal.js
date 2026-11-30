(() => {
  'use strict';

  const incident = window.CMIncident;
  if (!incident) return;
  const employee = () => window.CMEmployee?.read().kind === 'employee';
  const name = () => window.CMEmployee?.read().name || '新员工';
  const date = () => window.CMClock?.now() || new Date();
  const byId = id => document.getElementById(id);
  const find = selector => document.querySelector(selector);
  const local = (label, title, text, fx, extra = {}) => ({label, title, text, fx, level: 1, ...extra});
  const read = (label, title, text, fx, extra = {}) => local(label, title, text, fx, {change: false, ...extra});
  const node = (id, title, object, actions, extra = {}) => ({id, title, object, actions, ...extra});

  incident.register([
    node('P01', '内网接管确认', '首页导航与终端声明', [
      read('核对离楼签退', '无离楼记录', '员工在册编制持续有效。离楼前须完成五方注销。', 'B1', {variant: 'home'})
    ], {public: true}),
    node('P02', 'A-17 入职登记与门禁考勤', '首页考勤终端', [
      read('提交入职登记', '工位已预配', ctx => `${ctx.applicant}名下预配工位 A-17，通行权限待考勤终端核验。`),
      local('领取实体工牌', '在册生效', ctx => `${ctx.employee || '新员工'}　P0 见习　000000。入楼已记，签退栏留白。`, 'SP-01', {when: employee, fxText: name})
    ], {public: true}),
    node('P03', '回访考勤并联', '首页考勤终端', [
      local('核对回访考勤', '昨天并入今天', 'A-17 照明及门禁权限保持在线。上期未签退记录已并入今日，今日入楼仍只记一笔。', 'B1', {variant: 'attendance'})
    ]),
    node('P04', '安防复核单 87-C', '87F 走廊 C 门磁与红外计数', [
      read('核对清场计数', '清场后增员', '23:45 断电。23:46 清场人数 0。23:47 红外重启，人数升至 1，门磁与刷卡记录均未变化。', 'D2', {variant: 'corridor'}),
      local('读取物业安防单', '清场后增员', '第二处签收笔迹与第一行错位重叠。巡检附记为连续驻楼第 1096 天，检测到同终端访问记录。', 'D2', {variant: 'corridor', when: employee})
    ], {public: true}),
    node('P05', '门外同等通行权限', '87F 走廊 C 内侧玻璃门', [
      read('回看三次断电', '门外同等通行权限', '门外人影先后停在 4.2、1.8、0.4 米。三次断电期间，门外卡套折痕与内侧把手同步变化。', 'SP-02', {variant: 'observe', after: fileCorridor}),
      read('查看趴伏视角', '照明回路已稳定', '镜头降到桌沿。工牌仍贴在玻璃外，门内把手独自下压。', 'SP-02', {variant: 'crouch', after: fileCorridor}),
      read('查看面壁视角', '照明回路已稳定', '镜头贴近墙面。照明复稳时，门内把手仍在下压。', 'SP-02', {variant: 'wall', after: fileCorridor})
    ], {public: true}),
    node('P06', '宋巡访谈与内转岗位', '在册名录与招聘栏', [
      local('对照内部校订', '在职，地点空白', '宋巡仍登记在职。他留信请行政核对 13 楼门禁，说明工牌刷不出记录，且本人没有豁免权。', 'B1', {variant: 'song'}),
      local('查阅 13F 招聘交接', '免打卡的岗位', '13F 茶歇运维可跳转报名。审批编号仍为空，部门编号与永昼复古茶歇厅留档一致。', 'B1',
        {variant: 'job', when: () => window.CM?.read().visits.includes('r-03')})
    ]),
    node('P07', '西翼白班预约释放', '体验馆电子门牌', [
      local('结束并释放', '两份占用确认', ctx => `门牌与日历各收到一份占用确认。两份都由${ctx.employee || '本人'}提交，门牌继续显示占用。`, 'B1', {variant: 'booking'})
    ]),
    node('P08', '西翼夜班会议恢复', '体验馆室内控制面板', [
      local('强制结束会议', '室内面板驳回释放', ctx => `外部麦克风与投屏已断开。室内面板重新上线，驳回人${ctx.employee || '本人'}，工号 000000。`, 'B4', {variant: 'meeting-restore'}),
      read('核对恢复回执', '恢复回执仍在续时', '门禁无新增刷卡。会议确认人数为 1；室内面板已退回解除时刻。', 'B4', {variant: 'meeting-restore'})
    ]),
    node('P09', '白班阅读灯断电', '体验馆 A-17 桌灯', [
      local('手动断电', '六十二点四公斤', '桌灯读数短暂归零，座面压力全程为 62.4 kg。防误关保护将桌面照度补回 420 lx。', 'D1', {variant: 'desk-light'})
    ]),
    node('P10', '夜班桌灯断电', '体验馆 A-17 夜间总闸与桌灯继电器', [
      local('切断桌灯回路', '总闸下的阅读灯', '23:46 总闸断开记录仍有效。新的桌灯断电联显示照度回零后，座垫重新确认本人在岗，桌灯回到 420 lx。', 'D1', {variant: 'night-light'})
    ]),
    node('P11', '白班工位资产签收', '体验馆 A-17 纸质签收联', [
      local('确认本人签收', '同号提前签收记录', ctx => `A-17 昨日落款与今日登记都是${ctx.employee || '本人'}。两联的笔锋和收笔位置重合。`, 'A3', {variant: 'asset'}),
      read('比对两天签收联', '落款完全重合', '交付日期相差一天。昨日联已通过系统校验，今日联仅作留存。', 'A3', {variant: 'asset'})
    ]),
    node('P12', '夜班离席登记', '体验馆 A-17 座垫压力回路', [
      local('人工登记离席', '两人共用一把椅子', '人工清零后，座面负载返回 124.8 kg。门禁与桌沿感应均为有效回执，座垫报告有两名同名员工。', 'D1', {variant: 'double-seat'})
    ]),
    node('P13', '大厅访客证核对', '体验馆内部邮件与前台接待簿', [
      local('打开前台核对邮件', '本人为本人担保', ctx => `来访人与内部担保人均为${ctx.employee || '本人'}。事由空白，归还夹中的访客证卡槽空置。`, 'A3', {variant: 'visitor'})
    ]),
    node('P14', 'B1 夜宵账单与称重', '体验馆内部结算邮件', [
      local('打开夜宵扣费回执', '同桌双份核销回执', '同一工号在十四秒内核销两份清汤细面。两只碗回收称重均已归零，仅留一双未拆封筷子。', 'A3', {variant: 'meal'})
    ]),
    node('P15', '工位交付前验收影像', '体验馆 A-17 验收照片', [
      local('打开交付照片和时间戳', '验收请让座', '影像拍于报到前一日。照片中的空椅留有久坐凹痕，验收备注请坐着的人让开两分钟。', 'D1', {variant: 'inspection-seat'})
    ]),
    node('P16', '同秒门内外影像', '体验馆 A-17 桌沿留档', [
      local('并排核对 23:47:00', '锁屏后仍在座', ctx => `玻璃外有本人卡套折痕，锁屏工位内另有手臂和工牌。门磁仍闭合；内侧工牌印有${ctx.employee || '本人'}及 000000。`)
    ]),
    node('P17', '园区巡检摘要', '园区中心夜巡与点席记录', [
      local('核对展厅停机与功耗', '断电的展厅仍待机', '展厅总闸已断开，底层传感器仍在上报待机功耗。此记录来自物业仪表。', 'D1', {variant: 'exhibit-power', when: ctx => ctx.night}),
      local('核对礼堂点席记录', ctx => ctx.night ? '黑灯未清点' : '中区椅位仍待复查', ctx => ctx.night ? '大礼堂已黑灯闭馆。中区椅位仍待清点，详细回执在礼堂。' : '中区座椅回弹待二次复查。点席台仍保留该椅位。', 'B1', {variant: 'auditorium'})
    ]),
    node('P18', '双人间住户、钥匙与阅读灯', '人才公寓交接联', [
      local('核对入住交接联', '钥匙交付两把', '入住人只占一个签名栏。门锁配发两把备用钥匙，两张床已铺齐，空床留有既有物品。', 'E3', {variant: 'housing'}),
      local('核对空床阅读灯', '相邻床位阅读灯已启动', '宿管后台在 23:30 后收录了空床的阅读灯记录。两盏床头灯均已入账，住户签名只有一人。', 'E3', {variant: 'housing-night'})
    ]),
    node('P19', '两处纸联缺页', '员工服务台交接与考勤副本', [
      local('展开宋巡杯具交接单', '半联的十五点', '盖着 15:00 的 R-03 半联已收录。请到当班茶水间核对剩余领用联。', 'A2', {variant: 'cup-receipt'}),
      local('展开休假审批副本', '两天批条，第三格已扣', '批准天数为两天，核销联却有第三格。A-04 缺页转存于文印室。', 'A2', {variant: 'leave-receipt'})
    ]),
    node('P20', '员工守则归档', '侧边手册及独立归档', [
      read('展开侧边合规手册', ctx => ctx.onsite ? '本场所守则已置顶' : '出门后恢复总则', ctx => ctx.onsite ? '按本机时刻展示现场适用条文。' : '当前适用页为公司总则，留存件可从归档目录继续查阅。'),
      read('保存离线副本', '本机归档副本已生成', '当前生效条文及已收录材料已整理入册。')
    ]),
    node('P21', '时钟归入名下', '内网页眉本地校时仪', [
      read('核对内网本地校时', '时钟归入名下', ctx => ctx.night ? '本机校时已同步。内部审计 000000。' : '本机校时已替换访客照度模拟。')
    ])
  ]);

  function fileCorridor() {
    if (!employee()) return;
    window.CM?.mark('corridor87');
    window.CMCaseState?.apply('P05:87-C:footage', {flag: 'corridor87Evidence', title: '87-C 原始监控取证', location: '87F 走廊 C'});
  }

  function resolve(id, index, host, trigger, extra) {
    if (!host?.isConnected) return false;
    const current = date();
    return incident.resolve(id, index, {host, trigger, date: current, ...extra});
  }

  const shown = new WeakMap();
  function showOnce(id, index, host, trigger, extra) {
    if (!host) return;
    const key = id + ':' + index;
    const entries = shown.get(host) || new Set();
    if (entries.has(key)) return;
    if (resolve(id, index, host, trigger, extra)) {
      entries.add(key);
      shown.set(host, entries);
    }
  }

  function control(label, callback, id) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cm-portal-action';
    button.textContent = label;
    if (id) button.id = id;
    button.addEventListener('click', () => callback(button));
    return button;
  }

  function takeover(progress) {
    if (progress < .88) return;
    const nav = byId('homeSections');
    if (!nav) return;
    const attendance = find('#foot .cm-portal-action');
    if (attendance) attendance.hidden = false;
    showOnce('P01', 0, byId('nav'));
  }

  function attendanceRows(host) {
    if (!host || host.querySelector('.cm-attendance-rows')) return;
    const rows = document.createElement('dl');
    rows.className = 'cm-attendance-rows';
    for (const [day, value] of [['上期考勤', '离楼：未签退'], ['今日考勤', '入楼：1 笔　离楼：未签退']]) {
      const line = document.createElement('div');
      const name = document.createElement('dt');
      const detail = document.createElement('dd');
      name.textContent = day;
      detail.textContent = value;
      line.append(name, detail);
      rows.append(line);
    }
    host.append(rows);
  }

  function returnAttendance(host) {
    attendanceRows(host);
    showOnce('P03', 0, host);
  }

  function issueBadge(host) {
    const photo = host?.querySelector('.badge-photo');
    if (photo && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      photo.classList.add('cm-badge-scan');
      photo.addEventListener('animationend', () => photo.classList.remove('cm-badge-scan'), {once: true});
    }
    showOnce('P02', 1, host);
  }

  function home() {
    const form = byId('applyForm');
    form.addEventListener('submit', () => {
      const identity = window.CMEmployee?.read();
      const submitted = byId('nameInput').value.trim().slice(0, 12);
      if (identity?.kind === 'offer' && submitted === identity.name) {
        showOnce('P02', 0, byId('applyMsg'), byId('applyBtn'), {applicant: identity.name});
      }
    });
    const foot = byId('foot');
    const attendance = control('核对编制状态', button => resolve('P01', 0, foot, button));
    attendance.hidden = !employee();
    foot.insertBefore(attendance, byId('resetBtn'));
    const shift = find('.shift-record');
    if (shift) {
      shift.closest('section').id ||= 'security87';
      shift.append(control('核对门磁与红外计数', button => resolve('P04', 0, shift, button)));
    }
    const shot = find('.door-shot');
    if (shot) {
      const panel = document.createElement('div');
      panel.className = 'cm-corridor-controls';
      panel.append(
        control('重放三次断电', button => resolve('P05', 0, panel, button)),
        control('查看趴伏视角', button => resolve('P05', 1, panel, button)),
        control('查看面壁视角', button => resolve('P05', 2, panel, button))
      );
      const live = control('现场灯路再次闪烁 · 查看处置', trigger => {
        if (window.CMCompany?.flashing) CMCompany.flashing({source: 'corridor', anchor: panel, trigger});
        else incident.open('G05', {source: 'corridor', anchor: panel, trigger});
      });
      live.dataset.employeeOnly = '';
      panel.append(live);
      shot.append(panel);
      const approach = new MutationObserver(() => {
        if (shot.classList.contains('near')) showOnce('P05', 0, panel);
      });
      approach.observe(shot, {attributes: true, attributeFilter: ['class']});
    }
    const song = find('#people .person.odd');
    if (song) {
      const proof = control('核对访谈校订', button => resolve('P06', 0, song, button));
      proof.dataset.employeeOnly = '';
      song.append(proof);
    }
    const hiddenJob = find('#careers .job:nth-child(3)');
    hiddenJob?.querySelector('.job-entry').addEventListener('click', event => {
      const chosen = byId('selectedJob');
      resolve('P06', 1, chosen, event.currentTarget);
      let approval = byId('teaApproval');
      if (approval) return;
      approval = document.createElement('p');
      approval.id = 'teaApproval';
      approval.className = 'cm-portal-attachment';
      const link = document.createElement('a');
      link.href = 'records/r-03.html?from=staff';
      link.textContent = '回查 R-03 茶歇厅档案 ↗';
      approval.append('审批编号：________　', link);
      chosen.after(approval);
    });
  }

  function desk() {
    for (const [selector, id, index] of [
      ['[data-mark="cupReceipt"]', 'P19', 0],
      ['[data-mark="leave"]', 'P19', 1],
      ['#securityTicket', 'P04', 1]
    ]) {
      const ticket = find(selector);
      ticket?.addEventListener('toggle', () => {
        if (ticket.open && employee()) resolve(id, index, ticket, ticket.querySelector('summary'));
      });
    }
    const housing = find('.housing-card');
    if (housing) {
      const button = control('核对公寓交接联', trigger => housingReceipt(housing, trigger));
      button.dataset.employeeOnly = '';
      housing.append(button);
    }
  }

  function housingReceipt(host, trigger) {
    const night = window.CMClock?.shift(date()).curfew;
    return resolve('P18', night ? 1 : 0, host, trigger);
  }

  function campus() {
    const exhibit = find('[data-report="exhibit"]');
    const auditorium = find('[data-report="auditorium"]');
    if (!exhibit || !auditorium) return;
    const exhibitLog = control('核对展厅功耗', button => resolve('P17', 0, exhibit, button));
    exhibitLog.dataset.shift = 'night';
    const seatLog = control('核对礼堂点席', button => resolve('P17', 1, auditorium, button));
    for (const [report, action] of [[exhibit, exhibitLog], [auditorium, seatLog]]) {
      const holder = document.createElement('div');
      holder.className = 'cm-report-entry';
      report.replaceWith(holder);
      holder.append(report, action);
    }
  }

  function readBook(panel, trigger) {
    if (!employee()) return;
    const onsite = Boolean(panel.querySelector('.book-precedence:not([hidden])'));
    showOnce('P20', 0, panel.querySelector('.book-sheet'), trigger, {onsite});
  }

  window.CMPortal = {resolve, showOnce, control, takeover, returnAttendance, issueBadge, housingReceipt, readBook};
  function ready() {
    if (byId('applyForm')) home();
    if (byId('staffRecords')) desk();
    if (byId('campusInternal')) campus();
    byId('bookDownload')?.addEventListener('click', event => {
      if (employee()) resolve('P20', 1, event.currentTarget, event.currentTarget);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, {once: true});
  else ready();
})();
