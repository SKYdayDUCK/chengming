window.CMStations ||= {};
window.CMStations.mail = function (ui) {
  const {root, hired, night} = ui;
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const racks = [...letters].map((letter, index) =>
    '<button type="button" class="ml-bay" data-bay="'+letter+'" aria-label="'+letter+' 区货架" aria-pressed="'+(index === 0)+'"><b>'+letter+'</b><span class="ml-parcels" aria-hidden="true"><i></i><i></i><i></i></span></button>'
  ).join('');
  root.innerHTML = `
    <section class="ml-bench ${hired?'ml-inside':''} ${night?'ml-late':''}">
      <header class="ml-cap"><span><i></i> B1 / NORTH DOCK</span><small>澄明中心　收发柜台</small></header>
      <div class="ml-layout">
        <section class="ml-racking"><div class="ml-title"><h2>收件分区</h2><span>A — Z</span></div>
          <div class="ml-racks">${racks}</div>
          <div class="ml-boundary"><span>取 件 黄 线</span></div>
          ${hired?'<button type="button" class="ml-hold" aria-label="从黄线外看封存架"><span>内侧封存架</span><b>HOLD</b></button>':''}
        </section>
        <section class="ml-docket"><div class="ml-ticket">
          <div class="ml-kicker">PARCEL ROUTING <i></i> 取件联</div>
          <div class="ml-address"><b data-letter>A</b><div>北侧收件柜<br><strong data-location>第一排 · 01 柜</strong></div></div>
          <div class="ml-bars" aria-hidden="true"></div>
          <p>收件人凭实体工牌与取件码至柜台核验。</p>
        </div>
        <div class="ml-scale"><div><span>寄件称重台</span><output aria-live="polite">0.000 <small>kg</small></output></div>
          <div class="ml-pads"><button type="button" data-weight="0.185" aria-pressed="false">文件袋</button><button type="button" data-weight="1.240" aria-pressed="false">标准箱</button><button type="button" data-weight="0.000" aria-pressed="true">归零</button></div>
        </div></section>
      </div>
      ${hired?`<section class="ml-intake"><div class="ml-label"><span>面单 / 收件人</span><strong data-name></strong><span>揽收记录　——</span></div>
        <div class="ml-options"><h3>待核件</h3><div><button type="button" data-choice="return">交管理员拒收退回</button><button type="button" data-choice="open">处理同名件</button><button type="button" data-choice="report" hidden>提交退回底联上报</button></div></div>
        <p class="ml-note" aria-live="polite">寄件人栏空白。签收底联尚未撕下。</p></section>`:''}
      <footer class="ml-foot"><span>B1 · 北侧包裹分区</span><span data-service>柜台查验</span>${hired?'<button type="button" data-inventory hidden>查看盘点卷帘</button>':''}</footer>
    </section>`;
  const station = root.querySelector('.ml-bench');
  const output = root.querySelector('.ml-scale output');
  const inspectionStates = {
    inventory:'卷帘门已锁闭。盘点期间请离开收发室。',
    hold:'黄线内侧 · 该排货架存放历年失联及解除编制人员的未认领遗物。管理员未拆封检查，直接贴上封条锁闭卷帘门。',
    returned:'拒收退回。物流承运方后台查无此件揽收源头。',
    reported:'核验完成。无寄件人、无揽收源、无待确认单号，退回底联已归档。',
    exited:'本人已退到北侧门外。卷帘内开始盘点。',
    resume:'柜台恢复查验。签收底联尚未撕下。'
  };
  const note = hired ? ui.textSlot(root.querySelector('.ml-note'),Object.values(inspectionStates)) : null;
  const service = ui.textSlot(root.querySelector('[data-service]'),['21:30–22:00　熄灯盘点','柜台查验']);
  const inventory = root.querySelector('[data-inventory]');
  const choices = [...root.querySelectorAll('[data-choice]')];
  function savedParcel() {
    const events = window.CMCaseState?.read().events;
    return events?.['ML-01:verified-return'] ? 'reported' : events?.['ML-01:return'] ? 'returned' : 'pending';
  }
  let parcel = savedParcel();
  let counting = false;
  let mailInside = hired;
  function syncParcel() {
    if (!hired) return;
    station.classList.toggle('ml-returned',parcel !== 'pending');
    for (const button of choices) {
      button.hidden = button.dataset.choice === 'report' ? parcel === 'pending' : parcel !== 'pending';
      button.disabled = counting || !mailInside;
      if (button.dataset.choice === 'report') button.textContent = parcel === 'reported' ? '查阅已核验的退回底联' : '提交退回底联上报';
    }
  }
  function syncService() {
    const time = ui.date;
    const minutes = time.getHours()*60 + time.getMinutes();
    counting = window.CMClock?.shift?.(time)?.mailInventory ?? (minutes >= 1290 && minutes < 1320);
    if (inventory) inventory.hidden = !counting;
    service.textContent = counting ? '21:30–22:00　熄灯盘点' : '柜台查验';
    station.classList.toggle('ml-counting',hired && counting);
    syncParcel();
    root.querySelectorAll('[data-weight]').forEach(button=>button.disabled = counting);
    if (note && counting) note.textContent = inspectionStates.inventory;
  }
  function syncSavedParcel() {
    const next = savedParcel();
    if (!hired || next === parcel) return;
    parcel = next;
    syncParcel();
    if (!counting) note.textContent = parcel === 'pending' ? inspectionStates.resume : inspectionStates[parcel];
  }
  function perform(command) {
    switch (command) {
      case 'returnParcel':
        parcel = 'returned';
        note.textContent = inspectionStates.returned;
        syncParcel();
        break;
      case 'reportParcel':
        parcel = 'reported';
        note.textContent = inspectionStates.reported;
        syncParcel();
        break;
      case 'returnPickup':
        station.querySelector('.ml-ticket p').textContent = '原取件联已交回柜台核验。';
        break;
      case 'approveShipment':
        output.innerHTML = '0.185 <small>kg</small>';
        service.textContent = '送验通过';
        break;
      case 'readHold':
        note.textContent = inspectionStates.hold;
        break;
      case 'leaveMail':
        mailInside = false;
        note.textContent = inspectionStates.exited;
        syncParcel();
        break;
    }
    window.CMScene.refresh();
  }
  root.logisticsContext = trigger => ({
    room: 'mail', night, trigger,
    liveContext: () => trigger?.isConnected && root.logisticsContext(trigger),
    host: trigger?.closest('.ml-intake, .ml-docket, .ml-racking, .ml-foot') || station,
    station: {
      get parcel(){return parcel;},
      get counting(){return counting;},
      get mailInside(){return mailInside;},
      perform
    }
  });
  syncService();
  if (parcel === 'reported' && hired && !counting) note.textContent = inspectionStates.reported;
  if (parcel === 'returned' && hired && !counting) note.textContent = inspectionStates.returned;
  if (hired) {
    root.querySelector('[data-name]').textContent = (window.CMEmployee?.read()?.name || '当班员工')+'　/　000000';
    const hold = root.querySelector('.ml-hold');
    const warn = () => {
      if (counting) return;
      station.classList.add('ml-intrusion');
      note.textContent = inspectionStates.hold;
    };
    hold.addEventListener('pointerenter',warn);
    hold.addEventListener('focus',warn);
    hold.addEventListener('click',warn);
    hold.addEventListener('pointerleave',()=>station.classList.remove('ml-intrusion'));
    hold.addEventListener('blur',()=>station.classList.remove('ml-intrusion'));
  }
  station.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.bay) {
      const index = letters.indexOf(button.dataset.bay);
      station.querySelectorAll('[data-bay]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      station.querySelector('[data-letter]').textContent = button.dataset.bay;
      station.querySelector('[data-location]').textContent = '第'+['一','二','三'][Math.floor(index/9)]+'排 · '+String(index%9+1).padStart(2,'0')+' 柜';
    }
    if (button.dataset.weight) {
      output.innerHTML = button.dataset.weight+' <small>kg</small>';
      station.querySelectorAll('[data-weight]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    }
    if (button === inventory) window.CMIncident.open('ML-05',root.logisticsContext(button));
    if (!hired || counting || !button.dataset.choice) return;
    const ctx = root.logisticsContext(button);
    if (button.dataset.choice === 'open') window.CMIncident.open('ML-01',ctx);
    if (button.dataset.choice === 'return') window.CMIncident.resolve('ML-01','交管理员拒收退回',ctx);
    if (button.dataset.choice === 'report') {
      window.CMIncident.resolve('ML-01',button.textContent === '查阅已核验的退回底联' ? button.textContent : '用退回联提交隐患上报',ctx);
    }
  });
  const refresh = () => {
    const wasCounting = counting;
    syncService();
    if (wasCounting && !counting && hired) {
      mailInside = true;
      syncParcel();
      note.textContent = parcel === 'reported' ? inspectionStates.reported : parcel === 'returned' ? inspectionStates.returned : inspectionStates.resume;
    }
  };
  document.addEventListener('cmclockchange',refresh);
  document.addEventListener('cmcasestatechange',syncSavedParcel);
  ui.onDispose(()=>{
    document.removeEventListener('cmclockchange',refresh);
    document.removeEventListener('cmcasestatechange',syncSavedParcel);
    delete root.logisticsContext;
  });
};
