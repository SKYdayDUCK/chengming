window.CMStations.pantry = function pantry(ui) {
  const saucerLabel = ui.hired ? window.CMMid.saucer : '';
  const cups = Array.from({length:12}, (_, i) => {
    const number = String(i + 1).padStart(2, '0');
    return '<button type="button" class="tea-vessel" data-cup="'+number+'" aria-label="公杯 '+number+'" aria-pressed="'+(i === 0)+'"><i aria-hidden="true"></i><small>'+number+'</small></button>';
  }).join('');
  const island = document.createElement('div');
  island.className = 'tea-station';
  island.innerHTML = `
    <div class="tea-tray">
      <header><div><small>楼层行政 / 公杯</small><h2>白瓷器具架</h2></div><span>12 套</span></header>
      <div class="tea-grid">${cups}</div>
      ${ui.hired ? '<div class="tea-saucer-tools" id="tea-saucer"><div class="tea-positions" aria-hidden="true"><i></i><i></i><i></i></div><button type="button" class="tea-extra" aria-pressed="false"><span aria-hidden="true"></span><b>'+saucerLabel+'</b></button><i class="tea-clip" aria-hidden="true"></i></div>' : ''}
      <footer><b>取用 / 回收</b><output class="tea-cup-state" aria-live="polite">01 号公杯在架。</output></footer>
    </div>
    <div class="tea-devices">
      <div class="tea-dispenser"><div class="tea-plumb" aria-hidden="true"><i></i><b></b><span></span></div><div><small>直饮水 / 现磨咖啡</small><h3>饮品操作台</h3><p class="tea-filter">前置过滤 · 活性炭 · 膜过滤</p></div></div>
      <div class="tea-buttons"><button type="button" data-tea="water">接取直饮水</button><button type="button" data-tea="coffee">萃取浓缩</button><button type="button" data-tea="return">回收公杯</button></div>
      <output class="tea-read" aria-live="polite">出液阀待机。</output>
      ${ui.hired ? `
      <div class="tea-inspect">
        <button type="button" data-tea="test">查看出液柱和接水盘</button>
        <button type="button" data-tea="milk">选用含奶配方</button>
        <button type="button" class="tea-hot" data-tea="hot">红色热水键</button>
        <button type="button" data-tea="remove" hidden>移开咖啡杯</button>
      </div>
      <div class="tea-response" hidden>
        <button type="button" data-tea="clean">按下自清洁键并离开</button>
        <button type="button" data-tea="escort">请同事一起回工位处理工作</button>
        <button type="button" data-tea="warn">开口提醒后排同事</button>
        <button type="button" data-tea="drink">喝下变色饮液</button>
      </div>` : ''}
    </div>`;
  if (ui.hired) {
    const door = document.createElement('div');
    door.className = 'tea-door';
    door.id = 'tea-entry';
    door.innerHTML = '<button type="button" data-tea="door"></button><output class="tea-visit" aria-live="polite"></output>';
    island.prepend(door);
    island.insertAdjacentHTML('beforeend',`
      <div class="tea-services">
        <section class="tea-acoustic">
          <h3>岛台烟感</h3>
          <button type="button" data-tea="field" aria-pressed="false">查看烟感拾音覆盖</button>
          <svg viewBox="0 0 256 84" aria-label="中岛台与入口位置"><path d="M9 75V8H247V75H39 M12 75L32 53" fill="none" stroke="currentColor"/><rect x="67" y="24" width="130" height="42" rx="7" fill="none" stroke="currentColor"/><g class="tea-rings" fill="currentColor"><ellipse cx="137" cy="40" rx="47" ry="29" opacity=".15"/><ellipse cx="137" cy="40" rx="27" ry="19" opacity=".4"/></g><circle cx="137" cy="40" r="4" fill="currentColor"/></svg>
          <div class="tea-talk" hidden>
            <label>谈话位置 <select class="tea-position"><option value="under">岛台烟感正下方</option><option value="door">推拉门侧</option></select></label>
            <button type="button" data-tea="chat">日常闲谈</button>
            <button type="button" data-tea="private">谈内部管理事项</button>
          </div>
          <p class="tea-zone" role="status">烟感装置位于岛台上方。</p>
        </section>
        <section class="tea-microwave">
          <h3>微波炉</h3>
          <div class="tea-oven" aria-hidden="true"><i></i></div>
          <output class="tea-oven-state" aria-live="polite">电源待机。</output>
          <div class="tea-buttons tea-micro-start">
            <button type="button" data-tea="oven">查看运行窗</button>
            <button type="button" data-tea="sealed">加热未撕膜的密封盒</button>
            <button type="button" data-tea="smell">加热气味浓烈的食物</button>
          </div>
          <div class="tea-buttons tea-micro-fault" hidden>
            <button type="button" data-tea="isolate">关推拉门并退出</button>
            <button type="button" data-tea="approach">开炉门凑近查验</button>
            <button type="button" data-tea="wait">留在房内观察空转</button>
          </div>
        </section>
        <section class="tea-cabinet">
          <h3>柜隙</h3>
          <button type="button" data-tea="look" aria-pressed="false">查看柜隙</button>
          <div class="tea-lost" hidden>
            <p>陌生工牌、无主散装食品、折叠便签各在原位。</p>
            <div class="tea-buttons">
              <button type="button" data-tea="janitor">绕开并提交保洁工单</button>
              <button type="button" data-tea="badge">拾取无主工牌</button>
              <button type="button" data-tea="food">拾取无主散装食品</button>
              <button type="button" data-tea="note">拾取无主折叠便签</button>
            </div>
          </div>
        </section>
      </div>`);
  }
  ui.root.append(island);
  const at = s => island.querySelector(s);
  const saucerClue = '消杀夹托住杯碟边缘，釉下浮现 15:00。可与员工服务台的宋巡交接单对账。';
  const tray = ui.textSlot(at('.tea-cup-state'),['12 号公杯已送至回收托盘。',...(ui.hired?[saucerClue]:[])]);
  const reading = ui.textSlot(at('.tea-read'),['请先归还 12 号公杯。','浓缩完成，出液阀已关闭。','接水完成，出液阀已关闭。',...(ui.hired?['合规干预：请勿提醒后续排队人员。','流液色泽异常。设备等待处置。','冲洗程序已启动，本次取用结束。']:[])]);
  const coverage = '烟感正下方拾音最强，门侧覆盖较弱。';
  const zone = ui.hired ? ui.textSlot(at('.tea-zone'),[coverage,'烟感装置位于岛台上方。']) : null;
  const response = at('.tea-response');
  const emit = (id,variant,host,trigger,detail) => window.CMMid?.emit(id,variant,host,{trigger,...detail});
  const door = at('[data-tea="door"]'), visit = at('.tea-visit');
  const trayHost = at('.tea-tray'), drinks = at('.tea-devices'), appliances = at('.tea-services');
  const microwave = at('.tea-microwave'), cabinet = at('.tea-cabinet'), smoke = at('.tea-acoustic');
  let selected = '01', occupied = '', abnormal = false, filling = false, timer = 0, coffeeAt = null;
  let inside = !ui.hired, visitStart = 0, visitOver = false, checkedInDuringFocus = false;
  let microwaveAt = null, cabinetOpen = false, collected = false;
  const equipment = window.CMEquipment;
  const coffeeMachine = 'sticker-coffee', waterMachine = 'sticker-water';
  const now = () => CMClock.now().getTime();
  const drink = (id,key,trigger) => equipment?.drinkRule(id,key,drinks,trigger);
  function endPour() {
    clearTimeout(timer);
    filling = false;
    island.classList.remove('tea-pouring');
  }
  function clearCup() {
    if (occupied) at('[data-cup="'+occupied+'"]').classList.remove('tea-in-use');
    occupied = '';
    coffeeAt = null;
    if (ui.hired) at('[data-tea="remove"]').hidden=true;
  }
  function pick(button) {
    if (filling || abnormal) return;
    ui.setAudioTrack(0);
    selected = button.dataset.cup;
    island.querySelectorAll('[data-cup]').forEach(cup => cup.setAttribute('aria-pressed', String(cup === button)));
    tray.textContent = selected+' 号公杯'+(occupied === selected ? '已取用。' : '在架。');
  }
  function pour(type) {
    if (abnormal || filling) return;
    if (occupied) { reading.textContent = '请先归还 '+occupied+' 号公杯。'; return; }
    ui.setAudioTrack(0);
    const coffee = type === 'coffee' || type === 'milk';
    filling = true;
    occupied = selected;
    at('[data-cup="'+selected+'"]').classList.add('tea-in-use');
    island.classList.add('tea-pouring');
    island.classList.toggle('tea-coffee', coffee);
    reading.textContent = coffee ? '磨豆机启动，萃取中。' : '过滤完成，出水中。';
    tray.textContent = selected+' 号公杯已取用。';
    timer = setTimeout(() => {
      endPour();
      if (ui.hired && coffee) {
        coffeeAt=now();
        at('[data-tea="remove"]').hidden=false;
        reading.textContent='最后一滴已停。';
      } else reading.textContent = coffee ? '浓缩完成，出液阀已关闭。' : '接水完成，出液阀已关闭。';
    }, 1100);
  }
  function leave(copy) {
    inside=false;
    ui.setAudioTrack(0);
    endPour();clearCup();
    abnormal=false;response.hidden=true;island.classList.remove('tea-fault','tea-field');
    at('.tea-talk').hidden=true;at('[data-tea="field"]').setAttribute('aria-pressed','false');
    cabinetOpen=false;at('.tea-lost').hidden=true;at('[data-tea="look"]').setAttribute('aria-pressed','false');
    microwaveAt=null;microwave.classList.remove('tea-oven-on');
    at('.tea-micro-start').hidden=false;at('.tea-micro-fault').hidden=true;
    at('.tea-oven-state').textContent='电源待机。';
    visit.textContent=copy;
    paintDoor();
  }
  function paintDoor() {
    const closedBySchedule=CMClock.shift(ui.date).focus;
    door.textContent=inside?'关推拉门并退出':closedBySchedule?'离开工位并进入茶水间':'打开推拉门进入';
    for (const area of [trayHost,drinks,appliances]) {
      area.inert=!inside;
    }
  }
  function tick() {
    paintDoor();
    if (!inside) return;
    const now=performance.now();
    const mins=Math.floor((now-visitStart)/60000);
    if (!checkedInDuringFocus && !visitOver && mins>=10 && !document.querySelector('.cm-incident-dialog[open]')) {
      visitOver=emit('PA-06','late',at('.tea-door'),door);
      visit.textContent='已达到单次十分钟停留时限。';
    }
    if (microwaveAt!==null) {
      const seconds=30-Math.floor((now-microwaveAt)/1000)%30;
      const reading=String(seconds).padStart(2,'0');
      const ovenState=at('.tea-oven-state');
      const text='00:'+reading+' · 按键输入 0';
      if (ovenState.textContent!==text) ovenState.textContent=text;
    }
  }
  island.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (ui.hired && button===door) {
      if (inside) {
        if (microwaveAt!==null) {
          leave('推拉门已合拢，微波炉冷光留在门内。');
          emit('PA-03','exit',microwave,door);
        } else if (abnormal) reading.textContent='流液色泽异常，自清洁键仍在等待处置。';
        else leave('已离开茶水间。');
      } else {
        const date=ui.date;
        inside=true;visitStart=performance.now();visitOver=false;
        checkedInDuringFocus=CMClock.shift(date).focus;
        visit.textContent='门禁记录了本次开门时刻 '+CMClock.timeLabel(date)+'。';
        paintDoor();
        if (checkedInDuringFocus) {
          const saved=window.CMCaseState?.read().events[window.CMMid?.focusEventKey(date)];
          if (!saved) emit('PA-06','focus',at('.tea-door'),door,{date});
        }
      }
      return;
    }
    if (!inside) return;
    if (button.dataset.cup) { pick(button); return; }
    if (button.classList.contains('tea-extra')) {
      if (!emit('PA-05','saucer',trayHost,button)) return;
      button.setAttribute('aria-pressed','true');
      button.querySelector('span').textContent='15:00';
      tray.textContent=saucerClue;
      ui.setAudioTrack(4);
      ui.mark('saucer');
      return;
    }
    switch (button.dataset.tea) {
      case 'water':
        if (equipment?.machineStopped(waterMachine)) { reading.textContent='直饮水机已停用。'; break; }
        if (!abnormal && !filling && !occupied) {
          pour('water');
          drink(waterMachine,'room',button);
        }
        break;
      case 'coffee':
        if (equipment?.machineStopped(coffeeMachine)) { reading.textContent='咖啡机已停用。'; break; }
        pour('coffee'); break;
      case 'return':
        if (abnormal || filling) return;
        if (occupied) {
          ui.setAudioTrack(0);
          tray.textContent = occupied+' 号公杯已送至回收托盘。';
          if (coffeeAt!==null && drink(coffeeMachine,now()-coffeeAt<5000?'early':'cup',button) && now()-coffeeAt<5000) return;
          clearCup();
        }
        reading.textContent = '回收托盘就位。'; break;
      case 'remove':
        if (abnormal || coffeeAt===null) return;
        if (drink(coffeeMachine,now()-coffeeAt<5000?'early':'cup',button) && now()-coffeeAt<5000) return;
        coffeeAt=null;button.hidden=true;reading.textContent='公杯已移出出液阀下方。';break;
      case 'test':
        endPour(); abnormal = true;
        island.classList.add('tea-fault'); response.hidden = false;
        reading.textContent = '流液色泽异常。设备等待处置。'; break;
      case 'warn':
        if(abnormal) emit('PA-01','warn',drinks,button);
        break;
      case 'drink':
        if(abnormal) emit('PA-01','drink',drinks,button);
        break;
      case 'clean': case 'escort':
        if(!abnormal) return;
        reading.textContent='冲洗程序已启动，本次取用结束。';
        leave('已关闭推拉门，离开茶水间。');
        emit('PA-01',button.dataset.tea,drinks,door);break;
      case 'milk':
        if (abnormal || filling || occupied) return;
        if (equipment?.machineStopped(coffeeMachine)) { reading.textContent='咖啡机已停用。'; break; }
        if (!drink(coffeeMachine,'milk',button)) pour('milk');
        break;
      case 'hot':
        if (abnormal || filling || occupied) return;
        if (equipment?.machineStopped(waterMachine)) { reading.textContent='直饮水机已停用。'; break; }
        if (drink(waterMachine,'hot',button)) {
          if (equipment?.paper(waterMachine).kind !== 'layered-live') {
            drinks.classList.add('tea-hot-route');
            reading.textContent='水路回路告警，已记录红键动作。';
          }
        } else pour('hot');
        break;
      case 'field': {
        const show = !island.classList.contains('tea-field');
        island.classList.toggle('tea-field',show);
        button.setAttribute('aria-pressed',String(show));
        at('.tea-talk').hidden=!show;
        zone.textContent = show ? coverage : '烟感装置位于岛台上方。'; break;
      }
      case 'chat':
        zone.textContent='音量条有波动。拾音系统未亮起内部主题关键词。';break;
      case 'private':
        if(at('.tea-position').value==='under') {
          zone.textContent='拾音圈亮起关键词：内部管理。';
          emit('PA-02','talk',smoke,button);
        } else zone.textContent='门侧音量较弱，拾音圈未捕获谈话关键词。';
        break;
      case 'oven':
        if(microwaveAt!==null) return;
        microwaveAt=performance.now();
        microwave.classList.add('tea-oven-on');at('.tea-micro-start').hidden=true;at('.tea-micro-fault').hidden=false;
        tick();break;
      case 'isolate':
        if(microwaveAt===null) return;
        leave('推拉门已合拢，微波炉冷光留在门内。');
        emit('PA-03','exit',microwave,door);break;
      case 'approach': case 'wait':
        if(microwaveAt!==null) emit('PA-03',button.dataset.tea,microwave,button);
        break;
      case 'sealed': case 'smell':
        if(microwaveAt!==null) return;
        at('.tea-oven-state').textContent=button.dataset.tea==='sealed'?'加热记录 · 密封盒封膜完整。':'风道告警 · 气味超标。';
        emit('PA-03',button.dataset.tea,microwave,button);break;
      case 'look':
        cabinetOpen=!cabinetOpen;
        at('.tea-lost').hidden=!cabinetOpen || collected;
        button.setAttribute('aria-pressed',String(cabinetOpen));break;
      case 'janitor':
        if(!cabinetOpen || collected) return;
        if(emit('PA-04','clean',cabinet,at('[data-tea="look"]'))) {
          collected=true;at('.tea-lost').hidden=true;
          at('[data-tea="look"]').textContent='保洁工单已接收';
        }
        break;
      case 'badge': case 'food': case 'note':
        if(cabinetOpen && !collected) emit('PA-04',button.dataset.tea,cabinet,button);
        break;
    }
  });
  if (ui.hired) {
    tick();
    visit.textContent='推拉门外 · 尚未登记入场。';
    const monitor=setInterval(tick,500);
    ui.onDispose(()=>clearInterval(monitor));
  }
  ui.onDispose(endPour);
};
