(() => {
  'use strict';

  const room = document.body.dataset.room || 'staff';
  const employee = () => window.CMEmployee?.read().kind === 'employee';
  const box = document.getElementById('roomCrossref');

  function refreshReferences() {
    document.querySelectorAll('.shift-files [data-requires-mark]').forEach(entry => {
      entry.hidden = !employee() || !CM.read().marks.includes(entry.dataset.requiresMark);
    });
    if (!box) return;
    const matched = employee()
      ? CMReels.reels.filter(reel => reel.places.includes(room) && CMReels.matches(reel))
      : [];
    box.hidden = !matched.length;
    box.replaceChildren();
    if (!matched.length) return;
    const note = document.createElement('p');
    note.textContent = '两处记录已交叉对齐，内网终端解密了一条关联离线勘查档案。';
    box.append(note);
    for (const reel of matched) {
      const link = document.createElement('a');
      link.href = (room === 'staff' ? '' : '../') + 'records/' + reel.slug + '.html?from=' + encodeURIComponent(room);
      link.textContent = reel.ref + ' ↗';
      box.append(link);
    }
  }

  document.addEventListener('toggle', event => {
    const entry = event.target;
    if (employee() && entry.open && entry.matches('details[data-mark]') && !entry.closest('[hidden]')) {
      CM.mark(entry.dataset.mark);
      refreshReferences();
    }
  }, true);
  document.addEventListener('cmstationmark', refreshReferences);
  if (room === 'staff') {
    const refresh = () => {
      document.querySelectorAll('[data-mark]').forEach(entry => {
        entry.hidden = !employee();
        if (entry.hidden) entry.open = false;
      });
      refreshReferences();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh, {once:true});
    else refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    return;
  }

  const photo = document.getElementById('roomPhoto');
  const label = document.getElementById('shotLabel');
  const summary = document.querySelector('.room-description');
  const kicker = document.querySelector('.room-intro .kicker');
  const publicDevices = document.getElementById('devices');
  const source = document.getElementById('staffAttachments');
  const dayDesk = CMDayDesk[room];
  const lateDesk = CMShifts[room];
  const publicView = {photo:photo.getAttribute('src'), alt:photo.alt, summary:summary.textContent, tag:kicker.innerHTML, caption:label.textContent};
  const staffPhoto = photo.dataset.staffSrc || publicView.photo;
  const staffAlt = photo.dataset.staffAlt || publicView.alt;
  const afterPhoto = '../assets/' + (room === 'dorm' ? 'dorm-night' : room + '-after') + '.webp';
  const media = photo.parentElement;
  let showEntrance = false;
  let mediaChange = 0;

  function displayMedia(src, alt) {
    photo.alt = alt;
    if (photo.getAttribute('src') === src) return;
    const change = ++mediaChange;
    // Browsers may continue painting the old bitmap until the replacement decodes.
    media.classList.add('media-loading');
    photo.src = src;
    photo.decode().then(() => {
      if (change === mediaChange) media.classList.remove('media-loading');
    }).catch(() => {
      // A superseded request may reject. Keep unconfirmed frames covered.
    });
  }

  function displayPlan() {
    displayMedia(publicView.photo + (showEntrance ? '-entry' : ''), publicView.alt);
  }

  if (photo.dataset.staffSrc) {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'plan-entry';
    toggle.textContent = '入口动线';
    toggle.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-controls', 'roomPhoto');
    toggle.addEventListener('click', () => {
      if (employee()) return;
      showEntrance = !showEntrance;
      toggle.setAttribute('aria-pressed', String(showEntrance));
      displayPlan();
    });
    media.append(toggle);
  }
  const status = document.createElement('p');
  status.className = 'service-time';
  const watch = document.createElement('time');
  const service = document.createElement('span');
  status.append(watch, service);
  document.querySelector('.room-intro .location').after(status);

  const desk = document.createElement('section');
  desk.className = 'duty-desk';
  desk.hidden = true;
  publicDevices.after(desk);

  function paragraph(text, className) {
    const p = document.createElement('p');
    p.textContent = text;
    if (className) p.className = className;
    return p;
  }
  function inspection(title, text) {
    const entry = document.createElement('details');
    entry.className = 'device';
    const name = document.createElement('summary');
    name.textContent = title;
    const fold = document.createElement('span');
    fold.setAttribute('aria-hidden','true');
    name.append(fold);
    entry.append(name, paragraph(text));
    return entry;
  }
  function lateInspections(onDuty = false) {
    const entries = [];
    for (let i = 2; i < lateDesk.length; i += 2) entries.push(inspection(lateDesk[i], lateDesk[i+1]));
    if (onDuty && room === 'dorm') {
      for (const entry of entries) {
        entry.dataset.roomBreach = '';
        entry.addEventListener('toggle', () => document.dispatchEvent(new Event('cm:roomaudio')));
      }
    }
    if (room === 'canteen') entries[0].append(paragraph('巡检存档 ' + lateDesk[0] + '　' + lateDesk[1]));
    return entries;
  }

  // Archives open in their own figure. Nothing here changes the room's local time or its current shift.
  const dayCapture = {
    lobby:'09:08', workstation:'10:41', canteen:'11:42', dorm:'10:26', lift:'08:36',
    server:'09:18', washroom:'10:24', stairs:'11:07', booth:'14:18', library:'14:26',
    gym:'08:17', lounge:'13:24', exhibit:'10:52', auditorium:'14:43', meeting:'10:45',
    massage:'14:32', salon:'13:56', laundry:'11:16', pantry:'15:34', clinic:'09:42',
    mail:'15:08', print:'11:28', store:'10:12'
  };
  function recording(previousDay) {
    const archive = document.createElement('details');
    archive.className = 'recording-folder';
    const name = document.createElement('summary');
    name.textContent = '调阅上一班巡检留档';
    archive.append(name);
    archive.addEventListener('toggle', () => {
      if (!archive.open || archive.querySelector('figure') || !employee()) return;
      if (room === 'canteen' && CMClock.meal(CMClock.now()).key !== 'late') return;
      const shot = document.createElement('figure');
      const still = document.createElement('img');
      const description = previousDay ? dayDesk[1] : lateDesk[1];
      still.src = previousDay ? staffPhoto : afterPhoto;
      still.alt = previousDay ? staffAlt : lateDesk[1];
      const caption = document.createElement('figcaption');
      caption.textContent = '历史巡检 · 拍摄时刻 ' + (previousDay ? dayCapture[room] : lateDesk[0]) + ' · 上一班留档';
      shot.append(still, caption);
      archive.append(shot, paragraph(description));
      if (previousDay) archive.append(inspection(dayDesk[2],dayDesk[3]));
      else archive.append(...lateInspections());
    });
    return archive;
  }

  const closedCanteen = '不锈钢隔断已落下，称重台切入待机。餐饮组正在核销上一时段回收集装箱。';
  const mealDesk = {
    breakfast:'晨间蒸箱启封，豆浆与点心按批次称重入台。自取水果区已逐枚核查表皮完好度。',
    lunch:'热食档口全线开放。楼层越高菜品配比越精细，请严格按工牌对应职级楼层刷卡进入。',
    dinner:'晚市保温槽全部开启。请与着装或进食方式明显异于常人的食客保持三张餐桌以上距离。',
    late:'B1 夜宵供应时间为 23:00 至凌晨 01:00，仅供应清汤细面和白粥。每份餐食单独称重，取餐回执按本人工牌登记。',
    closed:closedCanteen
  };
  function buildDuty(night, mealKey) {
    desk.replaceChildren();
    desk.append(paragraph(dayDesk[0] + (night ? ' / 晚班时间巡检日志' : ' / 白班时间巡检日志'), 'duty-line'));
    const lateWindow = room !== 'canteen' || mealKey === 'late';
    if (night && lateWindow) {
      desk.append(...lateInspections(true));
    } else if (room === 'canteen' && mealKey === 'closed') {
      desk.append(inspection('查验收档后残余台面','隔断密封完整，称重台归零熄屏。水果回收筐内发现三枚带有细小渗液孔洞的苹果，已封袋销毁。'));
    } else {
      desk.append(inspection(dayDesk[2],dayDesk[3]));
    }
    const attachments = source.content.cloneNode(true);
    // Marked originals remain accessible at every employee shift. Unmarked day
    // inspections stay with the crew that actually made them.
    if (night) attachments.querySelectorAll('details:not([data-mark]):not([data-requires-mark])').forEach(entry => entry.remove());
    if (attachments.querySelector('details')) {
      const group = document.createElement('div');
      group.className = 'shift-files';
      group.append(paragraph(night ? '晚班交接留档附件' : '本班巡检核验附件', 'duty-subtitle'), attachments);
      desk.append(group);
    }
    if (lateWindow) desk.append(recording(night));
  }

  const regularServices = {
    lobby:['访客预约接待与换证','夜间门禁管控与安防值守'],
    workstation:['示范工区开放体验','夜间留岗合规管控中'],
    canteen:['按职级分楼层供餐','餐饮供应'],
    dorm:['公寓入住与门卡办理','宿管夜间值班监控'],
    lift:['高峰智能分流调度','夜间低频值守模式'],
    server:['门外工单受理与双人巡检','核心算力值守监控'],
    washroom:['公共设施保障','公共设施服务'],
    stairs:['消防通道常闭巡检中','疏散通道开放'],
    booth:['即时免预约使用','夜间通风联检中'],
    library:['馆藏借阅与终端检索','闭馆归档管控中'],
    gym:['手环换领与康体接待','闭馆清场与设备消杀'],
    lounge:['员工午休与工间休憩','员工休息区'],
    exhibit:['预约参观与讲解接待','闭馆断电管控中'],
    auditorium:['预约会务与调试开放','黑灯闭馆 · 严禁滞留'],
    meeting:['办公日历实时预约中','夜间远程审批预约'],
    massage:['在册员工预约理疗','线上次日排班开放'],
    salon:['员工免费理发预约','线上预约次日场次'],
    laundry:['住户刷卡自助洗护','夜间锁机管控中'],
    pantry:['咖啡直饮与公杯服务','夜间自助饮水管控'],
    clinic:['常规诊疗与基础用药','紧急联络值班前台'],
    mail:['实名取件与敞口寄件','盘点清场管控中'],
    print:['云打印与装订保障','员工凭卡自助文印'],
    store:['耗材领用与工服补给','夜间自助刷卡登记']
  };

  // The exterior directory carries opening information. Operational instructions
  // belong to the on-duty copy of the same counter.
  const visitorServices = {
    exhibit: [[s => s.exhibitOpen,'日间预约参观开放中'],[null,'展厅已闭馆']],
    library: [[s => s.libraryClosed,'图书馆已闭馆'],[null,'静区阅览开放中']],
    gym: [[s => s.gymClosed,'运动中心已闭馆'],[s => s.pool,'恒温泳池开放中'],[null,'器械与淋浴开放']],
    mail: [[s => s.mailInventory,'收发室盘点中'],[null,'园区收发服务']],
    pantry: [[s => s.focus,'茶水间暂停开放'],[null,'饮水服务开放中']],
    washroom: [[s => s.focus,'保洁巡检作业中'],[null,'公共设施服务']],
    laundry: [[s => s.curfew,'本时段暂停启动设备'],[null,'住户自助洗护']],
    lounge: [[s => s.lunch,'午休舱预约开放中'],[null,'沙发区休憩服务']],
    dorm: [[s => s.night,'公寓晚间接待'],[null,'公寓入住与门卡办理']],
    auditorium: [[s => s.meetingSetup,'会务设备调试中'],[s => s.night,'会场已闭馆'],[null,'预约会务与参观']]
  };
  const visitorHours = visitorServices[room] || [[null,regularServices[room][0]]];
  const notice = document.querySelector('.station-notice-body');
  const signedNotice = notice?.textContent;
  const publicNotices = {
    workstation:'示范工区展示桌面照明、阅读预设和办公座椅。',
    library:'全馆保持静音，21:00 闭馆。馆藏可通过入口终端检索。',
    canteen:'园区餐厅按用餐时段供应，凭本人实体工牌进入对应楼层。',
    washroom:'本层标准配置五个隔间。',
    pantry:'饮水设备与公杯由本层行政维护。',
    dorm:'公寓入住及床位分配由宿舍管理中心办理。',
    laundry:'洗烘一体设备按机号编排，供本楼住户使用。'
  };
  const focusNotice = [s => !s.focus,publicNotices[room]];
  const notices = {
    dorm:[s => !s.between(18*60,22*60),'严禁私自调换床位或留宿他人。'],
    laundry:[s => !s.curfew,'洗烘一体设备按机号编排，严禁赤脚入内。'],
    canteen:[s => !s.mealBell,'请凭本人实体工牌刷卡进入对应职级楼层就餐。'],
    pantry:focusNotice,workstation:focusNotice,washroom:focusNotice
  };
  const [useAlternative,alternativeNotice] = notices[room] || [];
  const shotLabels = ['白班时间 · 常规设施巡检','白班留存 · 设施参照图','晚班时间 · 异常监测在线'];
  const visitorLabel = photo.dataset.staffSrc ? '园区导览 · 空间架构示意' : publicView.caption;
  let shown = '';
  let sizedAsEmployee,serviceCopy,noticeCopy,labelCopy,summaryCopy;
  function render() {
    const date = CMClock.now();
    const access = employee();
    const night = CMClock.isNight(date);
    const meal = room === 'canteen' ? CMClock.meal(date) : null;
    const mealKey = meal?.key;
    if (sizedAsEmployee !== access) {
      sizedAsEmployee = access;
      const serviceVariants = meal ? CMClock.serviceOptions(room) : access
        ? [...CMClock.serviceOptions(room),...regularServices[room]] : visitorHours.map(([,title])=>title);
      serviceCopy = CM.reserveText(service,serviceVariants);
      labelCopy = CM.reserveText(label,access ? shotLabels : [visitorLabel],true);
      summaryCopy = CM.reserveText(summary,access
        ? [dayDesk[1],lateDesk[1],...(meal ? Object.values(mealDesk) : [])] : [publicView.summary]);
      if (notice) noticeCopy = CM.reserveText(notice,access
        ? [signedNotice,alternativeNotice].filter(Boolean) : [publicNotices[room] || signedNotice]);
    }
    watch.textContent = '园区时间 ' + CMClock.timeLabel(date);
    watch.dateTime = CMClock.timeLabel(date);
    const shift = CMClock.shift(date);
    serviceCopy.textContent = meal?.title || (access
      ? CMClock.service(room,date)?.title || regularServices[room][night ? 1 : 0]
      : visitorHours.find(([during])=>!during || during(shift))[1]);
    if (noticeCopy) noticeCopy.textContent = access
      ? useAlternative?.(shift) ? alternativeNotice : signedNotice
      : publicNotices[room] || signedNotice;
    const stateKey = [access,night,mealKey].join('|');
    if (shown === stateKey) return;
    shown = stateKey;
    const useLateFrame = access && night && (room !== 'canteen' || mealKey === 'late');
    document.body.classList.toggle('after-hours', access && night);
    document.body.classList.toggle('employee-room', access);
    document.body.dataset.view = access && night ? 'night' : 'day';
    document.body.dataset.edition = access ? 'employee' : 'visitor';
    const plan = !access && !!photo.dataset.staffSrc;
    media.classList.toggle('public-plan', plan);
    if (plan) displayPlan();
    else displayMedia(useLateFrame ? afterPhoto : staffPhoto, useLateFrame ? (meal ? '地下餐区晚班窗口现场' : lateDesk[1]) : staffAlt);
    labelCopy.textContent = !access ? visitorLabel : shotLabels[useLateFrame ? 2 : Number(night)];
    kicker.innerHTML = access ? '澄明内网 <i></i> FACILITY PORTAL' : publicView.tag;
    summaryCopy.textContent = !access ? publicView.summary :
      meal ? mealDesk[mealKey] : useLateFrame ? lateDesk[1] : dayDesk[1];
    publicDevices.hidden = access;
    desk.hidden = !access;
    if (access) buildDuty(night,mealKey);
    else desk.replaceChildren();
    refreshReferences();
    document.dispatchEvent(new CustomEvent('cmshift', {detail:document.body.dataset.view}));
  }

  function suspendMedia() {
    if (document.body.dataset.edition === 'employee') document.body.classList.add('room-media-suspended');
  }
  function resumeMedia() {
    render();
    refreshReferences();
    document.body.classList.remove('room-media-suspended');
  }
  document.addEventListener('cmclockchange', render);
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspendMedia(); else resumeMedia(); });
  window.addEventListener('pagehide', suspendMedia);
  window.addEventListener('pageshow', resumeMedia);
  window.addEventListener('focus', () => {render();refreshReferences();});
  window.addEventListener('storage', () => {render();refreshReferences();});
  render();
})();
