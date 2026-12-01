(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const page = document.body.dataset.center;
  const clock = window.CMClock;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isEmployee = () => CMEmployee.read().kind === 'employee';
  const slots = new Map();
  const reserve = (id, variants, inline) => slots.set(id,CM.reserveText(byId(id),variants,inline));

  function text(id, value) {
    const node = slots.get(id) || byId(id);
    if (node.textContent !== value) node.textContent = value;
  }
  function image(id, file, alt) {
    const node = byId(id);
    if (node.getAttribute('src') !== 'assets/' + file) node.src = 'assets/' + file;
    node.alt = alt;
  }
  function link(id, title, href) {
    text(id, title);
    byId(id).href = href;
  }

  const reports = {
    exhibit: ["展厅开放日设备复位单已签收，西翼沙盘供电参数核对完毕。", "展厅已闭馆断电，底层传感后台仍上报局部待机功耗，严禁员工独自入内。"],
    auditorium: ["东翼大礼堂音控台完成例行自检，中区座椅回弹状态待二次复查。", "礼堂晚间熄灯闭馆，黑灯状态下严禁滞留，遗失物品请于次日至本层库房登记领取。"],
    canteen: ["B1 至 4F 食堂智能称重台已归零校准，28 至 29 层高层食堂仅限高职级权限刷卡。", "正餐档口已清场，B1 夜宵档口于 23:00 至 01:00 仅供应清汤细面和白粥，若见其余菜品切勿点单。"],
    workstation: ["标准办公层压力传感与门禁台账同步完成，10:00 与 15:00 全员专注时段正常生效。", "23:00 后工区切入夜间静音，严禁交谈与敲击键盘，闭眼满三分钟请保持闭眼至主照明亮起。"]
  };
  const publicStations = [
    ['lobby','总部大厅','1F',1], ['exhibit','企业展厅','1–2F',2],
    ['auditorium','东翼大礼堂','1F',1], ['canteen','员工食堂','B1–4F',-1],
    ['workstation','灵境工位','标准层',null]
  ];
  const routeMeals = ['五层阶梯式餐饮空间，覆盖早午晚正餐。','五层阶梯式餐饮空间，覆盖早午晚正餐，地下一层夜宵仅供应清汤细面和白粥。'];
  const reportAddenda = ['标准办公层压力传感与门禁台账同步完成。','标准办公层压力传感与门禁台账已同步。'];
  const residenceCaption = title => '十五层以上居住专享区域。'+title+'。';
  const residenceCurfew = '十五层以上居住专享区域，23:30 实行宵禁。';
  const residenceDark = '十五层以上居住专享区域，23:30 实行宵禁，00:00 至 06:00 走廊切入低功耗暗灯模式。';
  const campusHeadings = ['园区设施索引 · 白班时间','园区设施索引 · 晚班时间'];
  const campusLeads = [
    '当前处于常规办公时段。请遵守各功能区域最高优先级守则，随时通过右侧边栏查阅最新修订条文。',
    '公共区域已进入夜间管控模式。高危场所与未标注楼层严禁擅闯，如遇灯光无故高频闪烁请立即就近趴伏或面壁静止。'
  ];
  const staffHeadings = ['白班时间 · 服务中心运行中','晚班时间 · 应急值守在线'];
  const housingHeadings = ['双人间门禁卡及备用钥匙交接说明','夜间公寓能耗与床头照明异常记录'];
  const housingLeads = [
    '本房间仅登记您一位住户，但两张床位的床品与两把备用钥匙均已随交房单下发，请勿擅自清理空床位既有物品。',
    '公寓系统仅登记您本人入住，但能耗后台显示相邻空床位的阅读灯在 23:30 后曾短时开启。请确认门闩插紧并按规程倒扣工牌。'
  ];
  const summaryTitles = ['常规开放与日常办公节点','重点区域夜间监控摘要'];
  const summaryLeads = [
    '以下四个重点区域已完成白班设备交接，点击可查看现场细则与当班记录。',
    '物业工程部已同步本班巡检数据，带琥珀色标记的场所存在待核查异常日志。'
  ];
  const reportRows = [...document.querySelectorAll('[data-report]')].map(row=>({slug:row.dataset.report,copy:row.querySelector('p')}));

  function reserveShiftCopy(hired) {
    const meals = clock.mealOptions;
    if (page === 'staff') {
      reserve('staffTitle',hired ? staffHeadings : []);
      reserve('housingTitle',hired ? housingHeadings : []);
      reserve('housingDescription',hired ? housingLeads : []);
      reserve('currentMeal',meals.map(meal=>meal.title));
      return;
    }
    const dorm = clock.serviceOptions('dorm');
    const staffCopy = {
      campusTitle:campusHeadings,campusLead:campusLeads,shiftPhase:['白班时间','晚班时间'],
      shiftFocus:['常规通行','全员核心专注时段'],shiftDorm:dorm,
      summaryTitle:summaryTitles,summaryIntro:summaryLeads,
      residenceStatus:[residenceCurfew,residenceDark,...dorm.map(residenceCaption)]
    };
    for (const [id,variants] of Object.entries(staffCopy)) reserve(id,hired ? variants : [],id.startsWith('shift'));
    reportRows.forEach(row=>{
      const extra = row.slug === 'workstation' ? reportAddenda : row.slug === 'canteen'
        ? meals.filter(meal=>meal.key !== 'late').map(meal=>meal.title+'。'+meal.menu) : [];
      row.output = CM.reserveText(row.copy,hired ? [...reports[row.slug],...extra] : []);
    });
  }

  function connectCampus() {
    const tape = byId('levelTape');
    const ns = 'http://www.w3.org/2000/svg';
    // One continuous 87-floor elevation. The sample office is a floor type
    // and gets its own unnumbered section instead of an invented floor.
    for (let level = -3; level <= 88; level++) {
      if (!level) continue;
      const y = 124 - level * 16;
      const tick = document.createElementNS(ns,'path');
      tick.setAttribute('d', 'M21 '+y+'h'+(level % 5 === 0 ? 105 : 69));
      tape.append(tick);
      const number = document.createElementNS(ns,'text');
      number.setAttribute('x','139');number.setAttribute('y',String(y+4));
      number.textContent = level === 88 ? '标准层' : level < 0 ? 'B'+(-level) : level+'F';
      tape.append(number);
    }
    reserve('gaugeFloor',publicStations.map(([, ,floor])=>floor),true);
    reserve('gaugeName',publicStations.map(([,name])=>name),true);
    reserve('gaugeLink',publicStations.map(([,name])=>name+' ↗'),true);
    reserve('routeMealCopy',routeMeals);
    let position = 0;
    function select(index) {
      position = (index + publicStations.length) % publicStations.length;
      const [slug, name, label, floor] = publicStations[position];
      text('gaugeName', name);text('gaugeFloor',label);
      link('gaugeLink',name+' ↗','rooms/'+slug+'.html');
      tape.style.transform = 'translateY('+((floor ?? 88)*16)+'px)';
      document.querySelectorAll('[data-node]').forEach(item => item.classList.toggle('current-stop', item.dataset.node === slug));
    }
    document.querySelectorAll('[data-node]').forEach(item => {
      const activate = () => select(publicStations.findIndex(([slug])=>slug===item.dataset.node));
      item.addEventListener('pointerenter',activate);item.addEventListener('focus',activate);
    });
    byId('previousStop').onclick = () => select(position-1);
    byId('nextStop').onclick = () => select(position+1);
    select(0);

    function floorNumber(label) {
      const match = /^(?:b([1-9]\d*)|([1-9]\d*)(?:f|楼|层)?)$/.exec(label);
      if (!match) return NaN;
      return match[1] ? -Number(match[1]) : Number(match[2]);
    }
    function matchesFloor(item, lower, upper) {
      return item.dataset.floors?.split(' ').some(range => {
        const [start, end = start] = range.split(':').map(Number);
        return start <= upper && end >= lower;
      });
    }
    function filter() {
      const key = byId('findRoom').value.normalize('NFKC').trim().toLowerCase();
      const floors = key.replace(/\s+/g, '').split(/[-–—−]/).map(floorNumber);
      const isFloor = floors.length <= 2 && floors.every(Number.isSafeInteger);
      const [first, last = first] = floors;
      const lower = Math.min(first, last), upper = Math.max(first, last);
      let matches = 0;
      document.querySelectorAll('.matrix-group').forEach(group => {
        let count = 0;
        for (const item of group.querySelectorAll('[data-facility]')) {
          item.hidden = isFloor ? !matchesFloor(item, lower, upper) :
            !item.textContent.normalize('NFKC').toLowerCase().includes(key);
          if (!item.hidden) count++;
        }
        group.hidden = !count;
        matches += count;
      });
      byId('directoryEmpty').hidden = matches !== 0;
    }
    byId('findRoom').addEventListener('input',filter);
    const cover = document.querySelector('.campus-window');
    cover.addEventListener('pointermove',event=>{
      if (reduced.matches || event.pointerType === 'touch') return;
      const rect = cover.getBoundingClientRect();
      cover.style.setProperty('--offset',((event.clientX-rect.left)/rect.width*8-4)+'px');
    });
    cover.addEventListener('pointerleave',()=>cover.style.removeProperty('--offset'));
  }

  function campus(identity, date, night) {
    const hired = identity.kind === 'employee';
    const meal = clock.meal(date);
    byId('publicVisit').hidden = hired;
    byId('campusInternal').hidden = !hired;
    text('campusLabel', hired ? '物业运行中心 / CAMPUS OPERATIONS' : "园区导览 CHENGMING CENTER");
    if (hired) text('campusTitle',campusHeadings[Number(night)]);
    else if (!byId('campusTitle').querySelector('br')) slots.get('campusTitle').replaceChildren('上海澄明中心',document.createElement('br'),'公司参观路线');
    text('campusLead', hired ? campusLeads[Number(night)] : "面向预约访客开放的一楼大厅、西翼展厅、东翼礼堂、员工餐厅及标准办公层导览。");
    image('campusPhoto',hired ? (night ? 'center-after.webp' : 'center-day.webp') : 'hero-building.jpg',hired ? (night ? "夜间值班摄影机回传的澄明中心外立面" : "物业管理处留存的澄明中心日间外立面") : "上海澄明中心主楼及前广场");
    link('campusAction',hired ? (night ? "查看晚班设施状态 ↘" : "定位全部园区场所 ↘") : "查看开放节点 ↘",hired ? '#directory' : '#visit');
    text('welcomeTitle',hired ? (night ? "晚班值守与应急上报" : "白班行政接待") : "访客登记与入场说明");
    text('welcomeIntro',hired ? (night ? "夜间如遇设备损坏请立刻转身背对并上报，切勿自行排查。收到红色合规提示须在三分钟内回复已收到。" : "请全程佩戴本人实体工牌并确保照片朝外。各类资产领用、报修及违规申诉请统一通过员工服务台提交。") : "请提前十分钟抵达一楼总部大厅，凭预约短信于前台换取访客证。新员工入职报到与公寓入住请前往员工服务中心。");
    text('routeMealCopy',routeMeals[Number(meal.key === 'late')]);
    if (!hired) { byId('findRoom').value='';byId('findRoom').dispatchEvent(new Event('input')); return; }

    const { focus:focused, quiet, curfew, lightsOut:dark } = clock.shift(date);
    const dorm = clock.service('dorm',date).title;
    text('shiftPhase',night ? '晚班时间' : '白班时间');
    text('shiftFocus',focused ? '全员核心专注时段' : '常规通行');
    text('shiftDorm',dorm);
    text('summaryTitle',summaryTitles[Number(night)]);
    text('summaryIntro',summaryLeads[Number(night)]);
    text('residenceStatus',dark ? residenceDark : curfew ? residenceCurfew : residenceCaption(dorm));
    reportRows.forEach(({slug,output})=>{
      let caption = reports[slug][night ? 1 : 0];
      if (slug === 'canteen' && night && meal.key !== 'late') caption = meal.title+'。'+meal.menu;
      if (slug === 'workstation' && !(night ? quiet : focused)) caption = reportAddenda[Number(night)];
      if (output.textContent !== caption) output.textContent = caption;
    });
    const outstanding = new Set(night ? ['exhibit','auditorium', ...(meal.key==='late'?['canteen']:[]), ...(quiet?['workstation']:[]), ...(curfew?['dorm']:[])] : ['auditorium']);
    document.querySelectorAll('[data-report],[data-facility]').forEach(item=>{
      const flag = outstanding.has(item.dataset.report || item.dataset.facility);
      item.classList.toggle('pending-check',flag);
      const icon = item.querySelector('i');
      if (flag) { icon.removeAttribute('aria-hidden');icon.setAttribute('role','img');icon.setAttribute('aria-label','待核查'); }
      else { icon.setAttribute('aria-hidden','true');icon.removeAttribute('aria-label');icon.removeAttribute('role'); }
    });
  }

  function updateCacheEntry() {
    const hasCase = CM.read().marks.length || CM.read().visits.length;
    const hasSticker = Object.keys(window.CMRulePages).some(id=>id.startsWith('sticker-') && window.CMPapers.owns(id));
    byId('notebook').hidden = !isEmployee() || !(hasCase || hasSticker);
  }

  const receiptTime = new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'short', timeStyle: 'medium', hour12: false
  });

  function drawAccount() {
    const state = window.CMCaseState?.read();
    if (!state || !isEmployee()) return;
    const { stain, tracking } = state.pollution;
    const count = state.violations;
    text('caseStrikes', String(count));
    text('casePoints', state.points.toLocaleString('zh-CN'));
    text('caseWaiver', String(state.waiver));
    text('caseLeave', String(state.leave));
    text('casePollution', tracking ? (stain ? '污渍及追踪' : '异常气息追踪') : stain ? '沾染污渍' : '正常');
    text('caseProtection', (state.protection ? '在册保护生效。' : '在册保护已解除。') +
      '本期组织行为分扣减 ' + state.behaviorDeduction + '%。');
    byId('caseInterviewLink').hidden = !state.interview;
    byId('caseLeaveLink').hidden = !state.protection;
    const contacts = [];
    if (stain) {
      contacts.push('污渍来自' + stain.source + '，更衣期限为 ' + receiptTime.format(stain.deadline) + '。');
    }
    if (tracking) contacts.push('追踪气息来自' + tracking.source + '，接触时间为 ' + receiptTime.format(tracking.at) + '。');
    const contact = byId('caseContacts');
    contact.hidden = !contacts.length;
    text('caseContacts', contacts.join(' '));
    const rows = [];
    for (const event of Object.values(state.events).reverse()) {
      const changes = [];
      if (event.waived) changes.push('已核销');
      else if (event.violation) changes.push(event.reviewed == null ? '已签收' : '约谈已复核');
      if (event.points) changes.push('积分 ' + (event.points > 0 ? '+' : '') + event.points);
      if (event.waiver) changes.push('发放一次豁免权');
      if (event.leave) changes.push('年假 ' + (event.leave > 0 ? '+' : '') + event.leave + ' 天');
      if (event.leaveApproval) {
        const { start, end } = event.leaveApproval;
        changes.push(start === end ? start : start + ' 至 ' + end);
      }
      if (!changes.length) continue;
      const item = document.createElement('li');
      const name = document.createElement('strong');
      const detail = document.createElement('small');
      name.textContent = event.title;
      detail.textContent = [receiptTime.format(event.at), event.location, ...changes].filter(Boolean).join(' · ');
      item.append(name, detail);
      rows.push(item);
    }
    byId('caseEmpty').hidden = Boolean(rows.length);
    byId('caseActivityRows').replaceChildren(...rows);
  }

  function staff(identity, date, night) {
    const hired = identity.kind === 'employee';
    const offer = identity.kind === 'offer';
    const name = identity.name || "新员工";
    const dorm = clock.service('dorm',date).title;
    const { curfew } = clock.shift(date);
    text('staffTitle',hired ? staffHeadings[Number(night)] : "员工服务中心");
    text('staffLead',hired ? "〔姓名〕，您的公寓配房单、合规积分账户与当班流转件已按工号同步。".replace('〔姓名〕',()=>name) : offer ? "录用流程已就绪，请携有效证件于报到日领取实体工牌与入职资产联。" : "涵盖人才公寓入住、园区配套查询、日常报修及个人合规工单办理。");
    byId('accountSummary').hidden = !hired;
    byId('staffRecords').hidden = !hired;
    byId('reception').hidden = hired;
    byId('housingCenter').hidden = !hired;
    text('housingLabel',hired ? (night ? "公寓夜间巡检" : "公寓资产交接") : "人才公寓配套");
    text('housingTitle',hired ? housingHeadings[Number(curfew)] : "员工公寓住宿指引");
    text('housingDescription',hired ? housingLeads[Number(curfew)] : "实习生及初级正式员工享免费双人间住宿，电梯直达办公楼层。办理入住前可先了解房间配置与同层洗衣房。");
    image('housingImage',hired && night ? 'dorm-night.webp' : 'dorm.webp',hired ? (night ? "宿管夜间巡房留档的公寓低照度画面" : "入住确认联所附的双人间公寓实景") : "澄明人才公寓日间标准双人间实景");
    text('visitorDeskCopy',offer ? "〔姓名〕，请凭录用邮件前往一楼接待台办理报到，前台将同步激活您的门禁与宿舍权限。".replace('〔姓名〕',()=>name) : "首次来访嘉宾请于一楼旋转门内侧前台核验身份并佩戴访客证，由接待同事引导沿公司参观路线行进。");
    link('visitorDeskLink',offer ? "查看本人资产预配页 ↗" : "查看总部大厅指引",offer ? 'showroom.html?product=desk#products' : 'rooms/lobby.html');
    text('currentMeal',clock.meal(date).title);
    text('serviceDate',date.getFullYear()+'.'+String(date.getMonth()+1).padStart(2,'0')+'.'+String(date.getDate()).padStart(2,'0'));
    updateCacheEntry();
    drawAccount();
  }

  const clockNode = byId(page === 'campus' ? 'campusClock' : 'serviceTime');
  let timer = 0;
  function syncTimer() {
    clearInterval(timer);
    const highResolution = isEmployee() && !reduced.matches && !document.hidden;
    function tick() {
      const date = clock.now();
      const hm = clock.timeLabel(date);
      const hms = hm+':'+String(date.getSeconds()).padStart(2,'0');
      if (highResolution) {
        clockNode.innerHTML = hms+'<small>.'+String(date.getMilliseconds()).padStart(3,'0')+'</small>';
      } else clockNode.textContent = hm;
      clockNode.dateTime = hms;
      clockNode.setAttribute('aria-label',hm);
    }
    tick();
    if (highResolution) timer = setInterval(tick,160);
  }
  function refresh() {
    const identity = CMEmployee.read(), date = clock.now(), night = clock.isNight(date);
    const hired = identity.kind === 'employee';
    const edition = hired ? 'employee' : 'public';
    if (document.body.dataset.edition !== edition) reserveShiftCopy(hired);
    document.body.dataset.edition = edition;
    document.body.dataset.period = identity.kind === 'employee' && night ? 'night' : 'day';
    if (page === 'campus') campus(identity,date,night);
    else staff(identity,date,night);
    syncTimer();
  }

  if (page === 'campus') connectCampus();
  else {
    document.addEventListener('cmpaperschange',updateCacheEntry);
    document.addEventListener('cmcasestatechange',drawAccount);
    document.addEventListener('toggle',event=>{
      if (event.target.matches('[data-mark]')) updateCacheEntry();
    },true);
  }
  document.addEventListener('cmclockchange',refresh);
  document.addEventListener('cmidentitychange',refresh);
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',syncTimer);
  window.addEventListener('storage',refresh);
  window.addEventListener('focus',refresh);
  window.addEventListener('pageshow',refresh);
  refresh();
})();
