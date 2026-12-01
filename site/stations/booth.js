window.CMStations ||= {};
window.CMStations.booth = function (ui) {
  const {root,hired}=ui, night=hired && ui.night;
  const model=ui.svg(`
    <defs><pattern id="btGrid" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="matrix(1 .36 -1 .36 0 0)"><path d="M0 0H18V18" fill="none" stroke="#7c9aab" opacity=".28"/></pattern><linearGradient id="btPane" x2="1" y2="1"><stop stop-color="#b9d9e2" stop-opacity=".48"/><stop offset="1" stop-color="#7aafc0" stop-opacity=".13"/></linearGradient></defs>
    <rect x="8" y="223" width="378" height="60" fill="url(#btGrid)"/>
    <g class="bt-shell" stroke-linejoin="round"><path d="M91 87l122-51 98 38-122 55z" fill="#99b8c5" stroke="#526e7e"/><path d="M91 87l98 42v133l-98-45z" fill="#88a9bb" opacity=".48" stroke="#526e7e"/><path d="M189 129l122-55v135l-122 53z" fill="url(#btPane)" stroke="#537889" stroke-width="2"/>
    <path d="M101 91v116l88 41 112-46V80M189 129v119M218 103V50" fill="none" stroke="#698b98"/><path d="M119 166l69-27 64 23-68 30z" fill="#a6bdc3" stroke="#597d89"/><path d="M131 173v39m99-42v29" fill="none" stroke="#597d89" stroke-width="3"/>
    <g class="bt-cup" fill="#eef1df" stroke="#718788"><path d="M169 152l2 11q5 4 10 0l2-11z"/><ellipse cx="176" cy="152" rx="7" ry="2.5"/></g>
    <g class="bt-chair" fill="#789aa8" stroke="#62828b"><ellipse cx="164" cy="206" rx="15" ry="5"/><path d="M163 210v19m-10 2 10-4 10 4" fill="none"/></g><g class="bt-chair-two" fill="#789aa8" stroke="#62828b"><ellipse cx="217" cy="200" rx="14" ry="4"/><path d="M217 204v16" fill="none"/></g>
    <g class="bt-door"><path d="M199 130l49-21v115l-49 22z" fill="url(#btPane)" stroke="#477480"/><path d="M235 171v13" stroke="#395767" stroke-width="3"/></g>
    <path class="bt-frost" d="M189 129l122-55v135l-122 53zM91 87l98 42v133l-98-45z" fill="#f0f5f6" opacity="0"/>
    <g class="bt-air" fill="none" stroke-linecap="round"><path d="M162 90c29 12 15 12 10 31s13 27 5 39M185 83c29 12 16 17 9 32s9 25 7 35M206 77c29 12 20 18 12 32s10 25 7 36"/></g></g>
    <g stroke="#728c9d" fill="none"><path d="M94 222l-13 8 101 46 9-6M314 74l15-6m-14 143 14-7M325 76v124" stroke-dasharray="2 3"/></g><g fill="currentColor" font-family="monospace" font-size="12"><text x="104" y="262" class="bt-width" transform="rotate(23 104 262)">1 100 mm</text><text x="338" y="145" transform="rotate(-90 338 145)" text-anchor="middle">2 200 mm</text></g>`,'0 0 390 290');
  const employeePanel=`
    <dl class="bt-spec"><div><dt>舱内 CO₂</dt><dd><output class="bt-co2">450</output> <small>ppm</small></dd></div><div><dt>使用剩余时间</dt><dd><output class="bt-timer">30:00</output></dd></div></dl>
    <div class="bt-keys">
      <button type="button" class="bt-exit">推门离开</button>
      <button type="button" class="bt-booking" hidden>刷工牌使用静音舱预约</button>
      <button type="button" class="bt-vent">开启应急通风</button>
      <button type="button" class="bt-figure">查看舱外玻璃</button>
      <button type="button" class="bt-respond" hidden>与舱外身影互动</button>
      <button type="button" class="bt-admit" hidden>确认开门让身影进入</button>
      <button type="button" class="bt-force" hidden>强拉贴有停用标识的外门</button>
    </div>
    <p class="bt-booking-notice" role="status" hidden></p>
    <div class="bt-keys bt-usage">
      <label>下轮入舱人数 <input type="number" class="bt-members" min="1" max="4" value="1"></label>
      <button type="button" class="bt-glaze" aria-pressed="false">电子雾化玻璃</button>
      <button type="button" class="bt-cover" aria-pressed="false">以衣物遮住玻璃</button>
    </div>
    <div class="bt-call">
      <h3>座席通话</h3>
      <div class="bt-channels" aria-label="通话输入电平"><span>01</span><span>02</span><span class="bt-third" hidden>03</span></div>
      <div class="bt-keys">
        <button type="button" class="bt-call-start">接通通话</button><button type="button" class="bt-call-end" hidden>结束本次通话</button>
        <button type="button" class="bt-hangup" hidden>挂断并离开</button><button type="button" class="bt-ask" hidden>追问话筒里的声音</button>
      </div>
    </div>`;
  const visitorPanel='<dl class="bt-spec"><div><dt>舱体外廓 · 毫米</dt><dd class="bt-dim"></dd></div><div><dt>新风量 · 立方米／小时</dt><dd class="bt-flow"></dd></div></dl><div class="bt-keys"><button type="button" class="bt-glaze" aria-pressed="false">电子雾化玻璃</button><button type="button" class="bt-close" aria-pressed="true">舱门闭合</button></div>';
  root.innerHTML=`<div class="bt-station${night?' bt-late':''}"><div class="bt-model"><div class="bt-model-head"><b>B / ${hired?'运维':'舱型'}</b><div role="group" aria-label="选择舱型"><button type="button" data-model="1" aria-pressed="true">单人舱</button><button type="button" data-model="2" aria-pressed="false">双人舱</button></div></div><div class="bt-viewport">${model}<div class="bt-mist" aria-hidden="true"></div></div></div>
   <div class="bt-desk"><h2>${hired?'新风监测':'舱体参数'}</h2>${hired?employeePanel:visitorPanel}<div class="bt-db"><span>${hired?'走廊／舱内':'隔音演示 · 走廊／舱内'}</span><output>62 / 36 dB</output><div aria-hidden="true"><i></i></div></div><p class="bt-response" role="status"></p></div></div>`;
  const q=selector=>root.querySelector(selector);
  const station=q('.bt-station');
  const warned='身影就在门外，门缝与走廊仍被挡住。';
  const aired='顶阀应急风路已启动。';
  const response=ui.textSlot(q('.bt-response'),hired?[warned,aired,'门外有一道与本人高度相似的身影，正停在玻璃前。','连续使用已满三十分钟，请离舱。']:['舱门闭合，顶部新风自动启动。','舱门开启，舱内外声级接近。','雾化玻璃已开启。','玻璃恢复通透。']);
  const sizes=['1 100 × 1 100 × 2 200','1 800 × 1 200 × 2 200'];
  const dimension=hired?null:ui.textSlot(q('.bt-dim'),sizes);
  let modelSize=1,closed=true,frosted=false,since=performance.now();
  function setSound(){
    q('.bt-db output').textContent=closed?'62 / 36 dB':'62 / 59 dB';
    station.classList.toggle('bt-open',!closed);
  }
  function pick(size){
    modelSize=size;station.classList.toggle('bt-double',size===2);
    root.querySelectorAll('[data-model]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.model)===size)));
    q('.bt-width').textContent=size===1?'1 100 mm':'1 800 mm';
    if(!hired){dimension.textContent=sizes[size-1];q('.bt-flow').textContent=size===1?'90':'160';}
  }
  root.querySelectorAll('[data-model]').forEach(b=>b.onclick=()=>pick(Number(b.dataset.model)));
  pick(modelSize);setSound();
  if(!hired){
    q('.bt-glaze').onclick=()=>{frosted=!frosted;station.classList.toggle('bt-pdlc',frosted);q('.bt-glaze').setAttribute('aria-pressed',String(frosted));response.textContent=frosted?'雾化玻璃已开启。':'玻璃恢复通透。';};
    q('.bt-close').onclick=()=>{closed=!closed;setSound();q('.bt-close').setAttribute('aria-pressed',String(closed));q('.bt-close').textContent=closed?'舱门闭合':'舱门开启';response.textContent=closed?'舱门闭合，顶部新风自动启动。':'舱门开启，舱内外声级接近。';};
    return;
  }
  const vent=q('.bt-vent'),exit=q('.bt-exit'),watch=q('.bt-figure'),glaze=q('.bt-glaze');
  const cover=q('.bt-cover'),force=q('.bt-force'),admit=q('.bt-admit'),memberInput=q('.bt-members');
  const bookingEntry=q('.bt-booking'),bookingNotice=q('.bt-booking-notice');
  const personnel=window.CMPersonnel;
  let booking=personnel?.bookingReady(), reservation;
  if(booking)closed=false;
  const call=q('.bt-call');
  const emit=(id,variant,host=station,detail)=>window.CMMid?.emit(id,variant,host,detail);
  let round=night?'inside':'outside', hazard='', activeSince=0, watchUntil=0;
  let departurePending=false, stopped=false, callStatus='off', covered=false;
  let entered=false;
  const format=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  function priority(date=CMClock.now()) {
    return closed&&reservation&&+date>=reservation.start&&+date<reservation.end;
  }
  function bookingStatus() {
    bookingEntry.hidden=!booking;
    bookingEntry.disabled=closed||stopped;
    const text=priority()?('预约安全舱使用中，请于 '+CMClock.timeLabel(new Date(reservation.end))+' 前离舱。')
      :booking&&stopped?'本舱已停用，预约无法在此使用。'
      :booking&&closed?'请先离开当前舱位，再使用预约。':'';
    if(bookingNotice.textContent!==text)bookingNotice.textContent=text;
    bookingNotice.hidden=!text;
  }
  function paint() {
    const mist=closed && hazard==='inside';
    const figure=closed && (hazard==='outside' || hazard==='ventilating');
    // The initial preview runs its clock, but only an entered session or a live incident owns the scene.
    station.toggleAttribute('data-bt-engaged',closed&&(entered||mist||figure||callStatus!=='off'));
    ui.setAudioTrack(mist||figure?8:0);
    station.classList.toggle('bt-condensing',mist);
    station.classList.toggle('bt-watched',figure);
    station.classList.toggle('bt-looking-down',hazard==='ventilating');
    station.classList.toggle('bt-covered',covered);
    q('.bt-cup').classList.toggle('bt-crumpled',mist);
    vent.disabled=watch.disabled=glaze.disabled=cover.disabled=!closed;
    vent.textContent=figure?'开启应急通风并低头避视':'开启应急通风';
    exit.textContent=closed?(mist?'立即推门离开':'推门离开'):(stopped?'静音舱已停用':'重新进入静音舱');
    exit.disabled=hazard==='ventilating'||(!closed&&stopped);
    watch.setAttribute('aria-pressed',String(figure));
    q('.bt-respond').hidden=hazard!=='outside';
    admit.hidden=hazard!=='outside' || !departurePending;
    force.hidden=closed || !stopped;
    q('.bt-call-start').hidden=callStatus!=='off';
    q('.bt-call-start').disabled=!closed || Boolean(hazard);
    q('.bt-call-end').hidden=callStatus!=='connected';
    q('.bt-third').hidden=q('.bt-hangup').hidden=q('.bt-ask').hidden=callStatus!=='third';
    call.dataset.line=callStatus;
    bookingStatus();
    setSound();
  }
  function leave(message) {
    closed=false;
    entered=false;
    hazard=''; callStatus='off'; departurePending=false; covered=false; frosted=false; reservation=null;
    glaze.setAttribute('aria-pressed','false');
    cover.setAttribute('aria-pressed','false');
    cover.textContent='以衣物遮住玻璃';
    station.classList.remove('bt-pdlc','bt-expired');
    response.textContent=message;
    paint();tick();
  }
  function enter(slot) {
    if(stopped) return;
    closed=true;
    entered=true;
    reservation=slot;
    since=performance.now();
    round=round==='inside'?'outside':'inside';
    response.textContent=slot?'已核销静音舱预约，舱门关闭，新风流线正常。':'舱门已关闭，新风流线正常。';
    paint();tick();
    if(slot)exit.focus({preventScroll:true});
    if (Number(memberInput.value)>modelSize) emit('BO-04','capacity',q('.bt-usage'),{trigger:exit});
  }
  function tick(){
    const time=performance.now();
    const age=time-since, seconds=Math.max(0,1800-Math.floor(age/1000));
    q('.bt-timer').textContent=closed?format(seconds):'空闲';
    if (!closed) {
      q('.bt-co2').textContent='450';
      return;
    }
    if (document.querySelector('.cm-incident-dialog[open]')) return;
    if (round==='inside' && !priority() && !hazard && age>=12000 && callStatus==='off') {
      hazard='inside';activeSince=time;
      response.textContent='顶部新风骤停。玻璃从内侧起雾，空纸杯瘪陷，走廊空无一人。';
      paint();
    }
    q('.bt-co2').textContent=hazard==='inside'?String(Math.min(1820,451+Math.floor((time-activeSince)*1369/25000))):'450';
    if (hazard==='ventilating' && time>=watchUntil) {
      hazard='withdrawn';
      response.textContent='影子已沿走廊退出，门缝外无人。';
      paint();
    }
    if (hazard==='inside' && time-activeSince>=25000) {
      emit('BO-01','wait',station,{trigger:exit,restore(){activeSince=performance.now();return exit;}});
    } else if (seconds===0 && !station.classList.contains('bt-expired')) {
      station.classList.add('bt-expired');
      response.textContent='连续使用已满三十分钟。门闩无响应。';
      emit('BO-04','overstay',station,{trigger:exit,restore(){
        since=performance.now()-1790000;
        station.classList.remove('bt-expired');tick();return exit;
      }});
    }
  }
  vent.onclick=()=>{
    if (!closed) return;
    if (hazard==='inside') {
      emit('BO-01','vent',station,{trigger:vent,restore(){activeSince=performance.now();return exit;}});
    } else if (hazard==='outside') {
      hazard='ventilating';watchUntil=performance.now()+1600;departurePending=false;
      response.textContent='应急风路开始运转。低头等候身影离开。';
      paint();
    } else if (hazard!=='ventilating') response.textContent=aired;
  };
  watch.onclick=()=>{
    if (!closed) return;
    if (priority()) {response.textContent='预约舱新风运转正常，走廊空无一人。';return;}
    if (hazard==='outside' || hazard==='ventilating') {response.textContent=warned;return;}
    if (round==='inside' || hazard==='withdrawn' || callStatus!=='off') {response.textContent=hazard==='withdrawn'?'走廊空无一人。':round==='inside'?'走廊空无一人。':'通话输入占用座席。';return;}
    hazard='outside';
    response.textContent='新风仍在运转。门外有一道与本人高度相似的身影，正停在玻璃前。';
    paint();
  };
  exit.onclick=()=>{
    if (!closed) {enter();return;}
    if (hazard==='outside') {departurePending=true;response.textContent=warned;paint();return;}
    if (hazard==='ventilating') return;
    if (hazard==='inside') {
      stopped=true;leave('已离舱。物业将故障门标记为停用。');
      emit('BO-01','exit',station,{trigger:exit});
    } else if (hazard==='withdrawn') {
      leave('身影已离开，你推门回到走廊。');
      emit('BO-02','exit',station,{trigger:exit});
    } else if (callStatus==='third') response.textContent='三号输入仍在通话中。听筒尚未挂断。';
    else leave('舱门已打开，舱内无人。');
  };
  bookingEntry.onclick=()=>{
    personnel?.useBooking(()=>{
      if(!bookingEntry.isConnected||closed||stopped)return false;
      const members=Number(memberInput.value);
      if(Number.isInteger(members)&&members>=1&&members<=modelSize)return true;
      response.textContent='入舱人数须符合所选舱型，预约仍可在本时段内使用。';
      memberInput.focus();
      return false;
    },enter);
  };
  q('.bt-respond').onclick=()=>{if(hazard==='outside') emit('BO-02','respond',station);};
  admit.onclick=()=>{if(hazard==='outside' && departurePending) emit('BO-02','admit',station);};
  force.onclick=()=>{if(!closed && stopped) emit('BO-01','force',station);};
  q('.bt-call-start').onclick=()=>{
    if(!closed || hazard || callStatus!=='off') return;
    callStatus='connected';response.textContent='两路通话已接通。';paint();
  };
  q('.bt-call-end').onclick=()=>{
    if(!closed || callStatus!=='connected') return;
    if(priority()) {
      callStatus='off';response.textContent='两路通话均已断开。';paint();return;
    }
    callStatus='third';response.textContent='原定两路通话已结束，三号输入仍在拾音。';paint();
  };
  q('.bt-hangup').onclick=()=>{
    if(callStatus!=='third') return;
    leave('三号输入断开，通话已挂断。');emit('BO-03','hangup',call,{trigger:exit});
  };
  q('.bt-ask').onclick=()=>{if(callStatus==='third') emit('BO-03','ask',call);};
  glaze.onclick=()=>{
    if(!closed) return;
    frosted=!frosted;
    station.classList.toggle('bt-pdlc',frosted);
    glaze.setAttribute('aria-pressed',String(frosted));
    response.textContent=frosted?'电子雾化玻璃均匀变白。':'电子雾化玻璃恢复通透。';
  };
  cover.onclick=()=>{
    if(!closed) return;
    covered=!covered;paint();
    cover.setAttribute('aria-pressed',String(covered));
    cover.textContent=covered?'取下遮窗衣物':'以衣物遮住玻璃';
    if(covered) emit('BO-04','cover',q('.bt-usage'),{trigger:cover});
  };
  function syncBooking(){
    booking=personnel?.bookingReady();
    bookingStatus();
  }
  document.addEventListener('cmclockchange',syncBooking);
  document.addEventListener('cmcasestatechange',syncBooking);
  paint();
  tick();const timer=setInterval(tick,250);
  ui.onDispose(()=>{
    clearInterval(timer);
    document.removeEventListener('cmclockchange',syncBooking);
    document.removeEventListener('cmcasestatechange',syncBooking);
  });
};
