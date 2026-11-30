window.CMStations ||= {};
window.CMStations.meeting = function (ui) {
  const {root,hired}=ui, night=hired && ui.night;
  const svg=ui.svg(`
    <defs><linearGradient id="mtGlass" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#d8efee"/><stop offset=".55" stop-color="#aecbcb"/><stop offset="1" stop-color="#9ab8b8"/></linearGradient></defs>
    <rect x="8" y="8" width="384" height="170" rx="3" fill="url(#mtGlass)" stroke="#789696"/>
    <g stroke="#f2faf8" opacity=".37"><path d="M98 8L25 178M113 8L39 178M375 8L302 178" stroke-width="5"/></g>
    <g stroke="#638381" fill="none" opacity=".7"><path d="M35 148h126M35 148v-41M45 135l24-12 25 5 22-19 31 5"/></g>
    <text class="mt-writing" x="243" y="104" text-anchor="middle" transform="rotate(-4 243 104)">下次还是这些人</text>
    <text class="mt-agenda-writing" x="244" y="104" text-anchor="middle">本场 · 产品评审</text>
    <g fill="#628482"><rect x="34" y="172" width="68" height="3"/><rect x="38" y="169" width="23" height="2"/></g>`,'0 0 400 186');
  const agenda=[['09:00','产品评审','西翼会议室 · 现场演示'],['13:30','远程协作','全向拾音麦 · 跨楼层连线'],['16:00','项目交流','玻璃白板 · 小组讨论']];
  const equipment=[['投屏线盒','桌盒内配备标准高清投屏线，线缆经桌底接入主屏。'],['全向拾音麦','全向拾音麦位于长桌中央，支持远端参会。'],['玻璃白板','靠走廊一侧配置防眩光玻璃白板。']];
  const publicPlate='<p class="mt-label">当日演示议程</p><div class="mt-timeline" role="group" aria-label="选择演示议程">'+agenda.map(([time,title],i)=>'<button type="button" data-slot="'+i+'"><time>'+time+'</time><b>'+title+'</b></button>').join('')+'</div><output class="mt-slot" role="status"></output>';
  const staffPlate='<div class="mt-controls"><label>在场人员<select class="mt-members"><option value="1">单人</option><option value="2">两人</option><option value="remote">单人及远程参会者</option></select></label><button type="button" class="mt-book">关闭室门并开始预约</button><button type="button" class="mt-speak" disabled>话筒试音</button></div><div class="mt-timers"><label>单人封闭<output class="mt-alone">03:00</output><progress class="mt-alone-track" aria-label="单人封闭剩余时间" max="180" value="180"></progress></label><label>静默释放<output class="mt-quiet">03:00</output><progress class="mt-quiet-track" aria-label="静默释放剩余时间" max="180" value="180"></progress></label></div><p class="mt-access" role="status">电子门牌空闲。</p>';
  const publicBoard='<div class="mt-media-keys" role="group" aria-label="选择会议设施">'+equipment.map(([name],i)=>'<button type="button" data-kit="'+i+'">'+name+'</button>').join('')+'</div><p class="mt-media-copy" role="status"></p>';
  const staffBoard='<div class="mt-media-keys"><button type="button" class="mt-inspect">检视白板</button><button type="button" class="mt-wipe" hidden>擦拭白板</button><button type="button" class="mt-sit" hidden>在旧字迹前落座</button><button type="button" class="mt-close" hidden>退出并合门</button></div><p class="mt-media-copy" role="status"></p>';
  root.innerHTML=`<div class="mt-station${night?' mt-late':''}"><article class="mt-tablet"><div class="mt-header"><span>CM / WEST</span><span class="mt-pilot"><i></i><b>${hired?'空闲':'演示'}</b></span></div><h2>${hired?'预约权限':'会议预约屏'}</h2>${hired?staffPlate:publicPlate}</article><article class="mt-glass"><div class="mt-glass-head"><h2>${hired?'白板回传':'协作设施'}</h2><span>W • 02</span></div><div class="mt-whiteboard">${svg}</div>${hired?staffBoard:publicBoard}</article></div>`;
  const q=selector=>root.querySelector(selector), board=q('.mt-whiteboard');
  const writing=['玻璃白板中段留有一行工整黑笔字迹。','当前议程尚未闭合，清洁工单已驳回。'];
  const media=ui.textSlot(q('.mt-media-copy'),hired?writing:equipment.map(([,copy])=>copy));
  if(!hired){
    board.querySelector('.mt-writing').remove();
    board.querySelector('.mt-agenda-writing').remove();
    const slots=[...root.querySelectorAll('[data-slot]')], keys=[...root.querySelectorAll('[data-kit]')];
    const agendaDetail=ui.textSlot(q('.mt-slot'),agenda.map(([,,copy])=>copy));
    function chooseSlot(i){slots.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));agendaDetail.textContent=agenda[i][2];}
    function chooseKit(i){keys.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));media.textContent=equipment[i][1];board.dataset.kit=i;}
    slots.forEach((b,i)=>b.onclick=()=>chooseSlot(i));keys.forEach((b,i)=>b.onclick=()=>chooseKit(i));
    chooseSlot(0);chooseKit(0);return;
  }
  const tablet = q('.mt-tablet');
  const glass = q('.mt-glass');
  tablet.insertAdjacentHTML('beforeend',`
    <div class="mt-controls mt-room-actions" hidden><button type="button" class="mt-harm">推搡室内同事</button><button type="button" class="mt-offtopic">中止工作议程，继续闲谈</button></div>
    <div class="mt-controls"><button type="button" class="mt-hall">核对走廊另一场预约</button><button type="button" class="mt-knock" hidden>从走廊撞开红灯预约门</button></div>`);
  glass.insertAdjacentHTML('afterend',`
    <article class="mt-projection">
      <h2>会议大屏</h2><output class="mt-screen" aria-live="polite">无输入</output>
      <div class="mt-media-keys">
        <button type="button" class="mt-connect">接通本地投屏</button>
        <button type="button" class="mt-source" hidden>断开投屏线并核对信号源</button>
        <button type="button" class="mt-remote" hidden>使用遥控器关机</button>
        <button type="button" class="mt-unplug" hidden>直接拔下电源线</button>
      </div>
      <div class="mt-media-keys mt-emergency" hidden>
        <button type="button" class="mt-main-power">切断主电源并宣布散会</button>
        <button type="button" class="mt-repeat">复述屏幕内容</button>
        <button type="button" class="mt-keep">保持供电并继续会议</button>
      </div>
      <div class="mt-evacuation" hidden>
        <label>全员撤离剩余时间 <output class="mt-evac-time">01:00</output><progress aria-label="全员撤离剩余时间" max="60" value="60"></progress></label>
        <div class="mt-media-keys"><button type="button" class="mt-evac">组织全员撤出</button></div>
      </div>
    </article>
    <details class="mt-manager">
      <summary>查看管理岗位签字联</summary>
      <p>提交权限 · P7 带团队及以上</p>
      <fieldset><legend>多次原始记录</legend>
        <label><input type="checkbox"> 11 月 26 日 · 工作指令：复核设备回执 · 员工回复：未执行</label>
        <label><input type="checkbox"> 11 月 27 日 · 工作指令：补交回执复核结果 · 员工回复：拒绝执行</label>
      </fieldset>
      <div class="mt-media-keys">
        <button type="button" class="mt-review" disabled>送交指令合规复核</button>
        <button type="button" class="mt-submit" disabled>提交多次记录至 HR</button>
      </div><output class="mt-manager-state" aria-live="polite"></output>
    </details>`);

  const emit = (id, variant, anchor, detail) => window.CMMid?.emit(id,variant,anchor,detail);
  let booked=false, soloStart=null, silenceStart=0, legacyVisible=night, ordinaryNotes=false;
  let screen='off', evacuateAt=null, otherBooking=false;
  const dial=q('.mt-members'), book=q('.mt-book'), speak=q('.mt-speak');
  const bookedMessage='预约红灯亮起。室内保护对人类与非人类员工同等有效。';
  const releaseMessages=['单人封闭已满三分钟。静默计时结束，预约已释放。','单人封闭已满三分钟。使用结束，室门已打开。','连续静默满三分钟，会议室已自动释放。'];
  const status=ui.textSlot(q('.mt-access'),[bookedMessage,...releaseMessages,'室内一人，单人封闭计时已开始。','室内两人，单人封闭计时已停止。','话筒收到声音，静默计时已重置。']);
  const bookLabels=['关闭室门并开始预约','结束使用并开门'];
  const bookLabel=ui.textSlot(book,bookLabels);
  const format=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  const remaining=(start,duration)=>Math.max(0,duration-Math.floor((performance.now()-start)/1000));
  const projection = q('.mt-projection');
  const display = q('.mt-screen');
  const evacuation = q('.mt-evacuation');
  function paintBoard() {
    board.classList.toggle('mt-marked',legacyVisible && !booked);
    board.classList.toggle('mt-current',ordinaryNotes && booked);
    q('.mt-wipe').hidden=!(ordinaryNotes && booked || legacyVisible && !booked);
    q('.mt-wipe').textContent=booked?'擦除本场议程':'执意擦拭旧字迹';
    q('.mt-sit').hidden=q('.mt-close').hidden=booked || !legacyVisible;
  }
  function paintProjection() {
    projection.dataset.signal=screen;
    q('.mt-connect').disabled=!booked;
    q('.mt-connect').hidden=screen!=='off';
    q('.mt-source').hidden=q('.mt-unplug').hidden=screen!=='normal';
    q('.mt-remote').hidden=screen!=='normal' && screen!=='abnormal';
    q('.mt-emergency').hidden=screen!=='abnormal';
    evacuation.hidden=screen!=='evacuating';
    dial.disabled=screen==='evacuating';
    speak.disabled=!booked || screen==='evacuating';
    q('.mt-room-actions').hidden=!booked || screen==='evacuating';
    const readings = {
      off:'无输入', normal:'HDMI 1 · 本地终端已接通',
      abnormal:'无源杂音 · 灰纹 · 线盒 0 路输入', evacuating:'主电源已切断 · 已宣布散会'
    };
    display.textContent=readings[screen];
  }
  function grant(active){
    booked=active;tablet.classList.toggle('mt-occupied',active || otherBooking);
    q('.mt-pilot b').textContent=active || otherBooking?'使用中':'空闲';
    bookLabel.textContent=bookLabels[active?1:0];
    book.disabled=otherBooking;
    speak.disabled=!active;
    q('.mt-room-actions').hidden=!active;
    q('.mt-harm').disabled=dial.value!=='2';
    q('.mt-hall').hidden=active;
    q('.mt-knock').hidden=!otherBooking;
    paintBoard();
    paintProjection();
  }
  function endMeeting() {
    screen='off';
    evacuateAt=null;
    soloStart=null;
    ordinaryNotes=false;
    grant(false);
  }
  function finishNormal() {
    const notes = ordinaryNotes;
    endMeeting();
    status.textContent='使用结束，室门已打开。';
    if (notes) emit('MT-02','leave-notes',glass);
  }
  function render(){
    if (document.querySelector('.cm-incident-dialog[open]')) return;
    if (screen==='evacuating') {
      const seconds=remaining(evacuateAt,60);
      q('.mt-evac-time').textContent=format(seconds);
      evacuation.querySelector('progress').value=seconds;
      if (seconds===0) {
        status.textContent='撤离计时结束，末席未核对。';
        endMeeting();
        emit('MT-03','late',projection,{
          trigger:q('.mt-evac'),
          restore() {
            const time = performance.now();
            screen='evacuating'; evacuateAt=time; silenceStart=time;
            grant(true); render();
            return q('.mt-evac');
          }
        });
      }
      return;
    }
    const soloLimit=booked && soloStart!==null;
    const one=soloLimit?remaining(soloStart,180):180, quiet=booked?remaining(silenceStart,180):180;
    q('.mt-alone').textContent=booked && !soloLimit?(dial.value==='remote'?'远程连线':'多人在场'):format(one);
    q('.mt-quiet').textContent=format(quiet);
    q('.mt-alone-track').value=one;q('.mt-quiet-track').value=quiet;
    if(booked && screen!=='abnormal' && (one===0 || quiet===0)){
      endMeeting();
      status.textContent=releaseMessages[one===0&&quiet===0?0:one===0?1:2];
      emit('MT-01',one===0?'solo':'quiet',tablet);
    }
  }
  dial.onchange=()=>{
    q('.mt-harm').disabled=dial.value!=='2';
    if(booked){
      soloStart=dial.value==='1'?performance.now():null;
      status.textContent=dial.value==='remote'?'远程连线已接通。':dial.value==='1'?'室内一人，单人封闭计时已开始。':'室内两人，单人封闭计时已停止。';
    }
    render();
  };
  book.onclick=()=>{
    if (booked) {
      if (screen==='normal') { status.textContent='大屏仍在投放，请使用遥控器关机。'; return; }
      if (screen==='abnormal') { status.textContent='大屏出现无源杂音，主电源仍接通。'; return; }
      if (screen==='evacuating') { q('.mt-evac').click(); return; }
      finishNormal();
    } else {
      if (legacyVisible) { media.textContent=writing[1]; return; }
      const t=performance.now();
      silenceStart=t; soloStart=dial.value==='1'?t:null;
      ordinaryNotes=true; grant(true);status.textContent=bookedMessage;
    }
    render();
  };
  speak.onclick=()=>{if(booked){silenceStart=performance.now();status.textContent='话筒收到声音，静默计时已重置。';render();}};
  q('.mt-harm').onclick=()=>{
    if (booked && dial.value==='2') emit('MT-01','harm',tablet);
    else status.textContent='室内没有第二名参会者。';
  };
  q('.mt-offtopic').onclick=()=>{
    if (!booked || screen==='abnormal' || screen==='evacuating') return;
    endMeeting();
    status.textContent='议程结束，门牌已释放。';
    emit('MT-01','off-topic',tablet);
  };
  q('.mt-hall').onclick=()=>{
    otherBooking=!otherBooking;
    q('.mt-hall').textContent=otherBooking?'返回本室门牌':'核对走廊另一场预约';
    status.textContent=otherBooking?'邻室红灯亮起。你的工号不在参会名单中。':'电子门牌空闲。';
    grant(false);
  };
  q('.mt-knock').onclick=()=>{if(otherBooking) emit('MT-01','knock',tablet);};
  q('.mt-inspect').onclick=()=>{
    if (!booked) legacyVisible=true;
    paintBoard();
    media.textContent=booked?(ordinaryNotes?'白板上是本场产品评审议程。':'本场议程已擦净。'):writing[0];
  };
  q('.mt-wipe').onclick=()=>{
    if (booked) {
      ordinaryNotes=false;
      paintBoard();
      media.textContent='本场议程已擦净。';
    } else if (legacyVisible) {
      board.classList.remove('mt-marked');
      board.getBoundingClientRect();
      paintBoard();
      media.textContent=writing[1];
      emit('MT-02','wipe',glass);
    }
  };
  q('.mt-sit').onclick=()=>{
    if(!legacyVisible || booked) return;
    board.classList.add('mt-last-seat');
    const restore=()=>{board.classList.remove('mt-last-seat');return q('.mt-sit');};
    if(!emit('MT-02','sit',glass,{restore})) restore();
  };
  q('.mt-close').onclick=()=>{
    if (!legacyVisible || booked) return;
    legacyVisible=false;
    paintBoard();
    media.textContent='室门已合上，旧字迹留在门内。';
    emit('MT-02','leave',glass);
  };
  q('.mt-connect').onclick=()=>{if(booked && screen==='off'){screen='normal';paintProjection();}};
  q('.mt-source').onclick=()=>{if(screen==='normal'){screen='abnormal';paintProjection();}};
  q('.mt-remote').onclick=()=>{
    if (screen==='abnormal') { display.textContent='无源杂音 · 灰纹 · 遥控无响应';return; }
    if (screen!=='normal') return;
    screen='off';paintProjection();
    emit('MT-03','remote',projection);
  };
  q('.mt-unplug').onclick=()=>{
    if(screen!=='normal') return;
    screen='off';paintProjection();
    emit('MT-03','unplug',projection);
  };
  q('.mt-main-power').onclick=()=>{
    if (screen!=='abnormal') return;
    screen='evacuating';evacuateAt=performance.now();paintProjection();render();
  };
  q('.mt-repeat').onclick=()=>{if(screen==='abnormal') emit('MT-03','echo',projection);};
  q('.mt-keep').onclick=()=>{if(screen==='abnormal') emit('MT-03','on',projection);};
  q('.mt-evac').onclick=()=>{
    if (screen!=='evacuating' || remaining(evacuateAt,60)===0) return;
    endMeeting();
    status.textContent='撤离完成。门禁确认室内已经清空。';
    emit('MT-03','left',projection);
  };

  const manager=q('.mt-manager'), managerState=q('.mt-manager-state');
  const review=q('.mt-review'), submit=q('.mt-submit');
  const checked=()=>manager.querySelectorAll('input:checked').length;
  const hasManagerAccess=()=>{
    let profile;
    try { profile=JSON.parse(localStorage.getItem(CMEmployee.key)); } catch {}
    const rank=Number(String(profile?.rank || '').replace(/^P/i,''));
    return Number.isSafeInteger(rank) && rank>=7 && profile?.managesTeam===true;
  };
  function drawManagerStatus(){
    const maySubmit=hasManagerAccess();
    review.disabled=checked()<2;
    submit.disabled=checked()<2 || !maySubmit;
    const received=window.CMCaseState?.read().flags['manager-report'];
    if (!received) {
      managerState.textContent=checked()===2 && !maySubmit?'本人工号可送交合规复核，提交 HR 需要管理权限。':'';
      return;
    }
    if (managerState.querySelector('a')) return;
    const link=document.createElement('a');
    link.href='../staff.html#personnel-tasks';
    link.textContent='查看 HR 受理进度';
    managerState.replaceChildren(link);
  }
  manager.querySelector('summary').onclick=()=>{if(!manager.open) emit('MT-04','inspect',manager);};
  manager.addEventListener('change',drawManagerStatus);
  document.addEventListener('cmcasestatechange',drawManagerStatus);
  review.onclick=()=>{if(checked()>=2) emit('MT-04','review',manager);};
  submit.onclick=()=>{
    if(checked()<2 || !hasManagerAccess()) return;
    emit('MT-04','submit',manager);
  };
  drawManagerStatus();
  grant(false);
  const timer=setInterval(()=>{if(booked)render();},200);
  ui.onDispose(()=>{
    clearInterval(timer);
    document.removeEventListener('cmcasestatechange',drawManagerStatus);
  });
};
