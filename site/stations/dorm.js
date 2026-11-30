(() => {
let resident;

(window.CMStations ||= {}).dorm = function (ui) {
  const { root, hired, night } = ui;
  const residence = window.CMResidence;
  const zones = [
    ['latch', '玄关门闩', 19, 75], ['card', '床头工牌', 32, 27], ['curtain', '阳台窗帘', 69, 10],
    ['air', '中央空调', 83, 47], ['eye', '门镜', 28, 87], ['drain', '卫浴', 82, 77],
    ['second', '第二床', 57, 37], ['bedside', '入住门卡', 23, 54], ['hall', '走廊门牌', 48, 88]
  ];
  const publicZones = [['beds','床位',32,36], ['desk','共用书桌',52,22], ['store','储物柜',15,47], ['lift','电梯厅',28,83]];
  const publicNotes = {
    beds:'双人间配两张单人床，每个床头设独立阅读灯。', desk:'书桌设于阳台内侧，台面配电源与照明接口。',
    store:'两组独立储物柜沿玄关布置，床下可收纳行李。', lift:'由本层电梯厅可达公寓服务台及办公楼层。'
  };
  root.innerHTML = `<div class="res-plan"><div class="res-drawing"><div class="res-key"><b>15F</b><span>人才公寓 · 双人间</span></div><div class="res-map">
    <svg viewBox="0 0 480 286" aria-hidden="true"><defs><pattern id="res-hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="currentColor" opacity=".13"/></pattern></defs>
    <g fill="url(#res-hatch)" stroke="currentColor" stroke-width="3"><path d="M44 32H436V254H128V246H74V254H44Z"/><path d="M302 165H436V254H302Z"/></g>
    <g fill="var(--res-face)" stroke="currentColor" stroke-width="1.7"><rect x="119" y="58" width="75" height="102" rx="3"/><rect x="242" y="58" width="75" height="102" rx="3"/><rect x="129" y="67" width="55" height="22" rx="4"/><rect x="252" y="67" width="55" height="22" rx="4"/><path d="M119 100H194M242 100H317"/>
    <rect x="50" y="74" width="36" height="106"/><path d="M53 125H84"/><rect x="189" y="40" width="60" height="18"/><rect x="209" y="61" width="21" height="15" rx="3"/><rect x="322" y="191" width="30" height="43" rx="8"/><circle cx="394" cy="221" r="10"/><path d="M78 250v-48a48 48 0 0 1 48 48" fill="none"/></g>
    <g fill="none" stroke="currentColor" opacity=".45" stroke-width="1"><path d="M44 15H436M44 10v11M436 10v11M16 32v222m-5-222h10m-10 222h10"/><path d="M324 28h68" stroke-width="4"/></g></svg>
    ${(hired?zones:publicZones).map(([key,label,x,y])=>`<button type="button" class="res-pin" data-part="${key}" style="left:${x}%;top:${y}%" aria-pressed="false">${label}</button>`).join('')}</div></div><section class="res-ledger">
    <p class="res-category">${hired?'公寓管理':'房型资料'}</p><h2>${hired?'睡前自检':'户型与配置'}</h2>
    ${hired?'<p class="res-intro">点击平面图逐项核验。23:00 清退来访，23:30 走廊宵禁，00:00 切入低功耗暗灯。</p><p class="res-progress">已核验 0 项</p>':''}
    <h3 data-part-title></h3><div class="res-switches"></div><p class="res-sense" role="status"></p><p class="res-readout" aria-hidden="true"></p></section></div>`;
  const title = ui.textSlot(root.querySelector('[data-part-title]'),(hired?zones:publicZones).map(([,label])=>label));
  const controls = root.querySelector('.res-switches');
  controls.classList.toggle('res-employee-switches',hired);
  const coldRoom = ['室温降至 17.5℃。本层亮灯洗衣房可供短时暂避。','室温降至 17.5℃。前往亮灯公共区域。'];
  const mistookUniform = '旧版灰白马甲。退回床铺，保持安静，直至声响消失。';
  const note = ui.textSlot(root.querySelector('.res-sense'),hired?[
    '门闩已到位。卫生间照明已接通。','实体工牌已平扣，人像面朝下。','帘缝已收至两指以内。','温控面板已上线。',
    ...(night?[...coldRoom,mistookUniform,'新版深蓝制服，廊灯正常。配送人员已离去。','配送人员离去已满三分钟，可取回物品。']:[])
  ]:Object.values(publicNotes));
  const readout = hired ? ui.textSlot(root.querySelector('.res-readout'),['WC LIGHT  STANDBY','SET  28℃   /   ROOM  24℃',...(night?['等待取件   3:00']:[])]) : root.querySelector('.res-readout');
  const owner = CMEmployee.owner?.() ?? CMEmployee.read().name;
  if (!hired || resident?.owner !== owner) resident = null;
  const state = resident || {owner, locked:false, lamp:false, flipped:false, gap:night?3:1, temperature:24,
    covered:false, basin:false, waste:false, mirrorClosed:false, encounter:'', deadline:0, nextUniform:'gray',
    place:'bedroom', hallEvents:[], hallwayPasses:0, checked:new Set(), sleepTotal:0, sleepStart:null, alarmAt:null};
  if (hired) resident = state;
  const checked=state.checked;
  let selected = hired?'latch':'beds';
  const now = () => residence?.seconds() ?? CMClock.now().getTime()/1000;
  const shift = () => CMClock.shift(CMClock.now());
  const minute = () => CMClock.now().getHours()*60 + CMClock.now().getMinutes();
  const duration = seconds => residence?.duration(seconds) ?? String(seconds);
  const timer = () => Math.max(0,Math.ceil(state.deadline-now()));
  const segment = () => state.sleepStart === null ? 0 : Math.max(0,now()-state.sleepStart);
  function nightDate() {
    const date=new Date(CMClock.now());
    if(date.getHours()<6)date.setDate(date.getDate()-1);
    return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(value=>String(value).padStart(2,'0')).join('-');
  }
  const marks = sel => root.querySelector(sel);
  function check(part,complete=true) {
    if(complete)checked.add(part);else checked.delete(part);
    marks('.res-progress').textContent='已核验 '+checked.size+' 项';
    const pin=marks('[data-part="'+part+'"]');
    if(pin){pin.classList.toggle('res-checked',complete);pin.setAttribute('aria-label',pin.textContent+(complete?'，已核验':''));}
  }

  const btn = (label, act, key) => residence?.button(controls, label, act, key);
  const context = (trigger, values) => ({trigger, host:root, ...values});
  function choice(id, label, values) {
    btn(label, trigger => residence.open(id, context(trigger, values())), id);
  }
  function receipt(id,key,trigger,values) {
    return residence?.receipt(id,key,context(trigger,values));
  }
  function act(id,key,label,values=()=>({})) {
    btn(label,trigger=>receipt(id,key,trigger,values()),id+'-'+key);
  }
  function slider(label,min,max,value,act,unit) {
    const line=document.createElement('label'), input=document.createElement('input'), out=document.createElement('output');
    line.textContent=label; input.type='range'; input.min=min;input.max=max;input.value=value;out.textContent=value+unit;
    input.oninput=()=>{out.textContent=input.value+unit;act(Number(input.value));};
    line.append(input,out);controls.append(line);
  }
  function status() {
    readout.textContent='';
    if(!hired){ note.textContent=publicNotes[selected]; return; }
    const s = shift();
    const slippedLatch=selected==='latch'&&!state.locked&&s.between(14,360);
    const abnormalVisitor=selected==='eye'&&state.encounter==='seen';
    ui.setAudioTrack(s.night&&(selected==='air'||slippedLatch||abnormalVisitor)?8:0);
    switch(selected) {
      case 'latch':
        note.textContent=state.locked?'门闩已到位。':night?'门闩位置异常。黄铜插销停在锁孔外沿。':'门闩传感器待检。';
        readout.textContent=state.lamp?'WC LIGHT  ON':'WC LIGHT  STANDBY';break;
      case 'card':
        note.textContent=state.flipped?'实体工牌已平扣，人像面朝下。':'床头柜工牌朝向待核验。';
        readout.textContent='闭目累计 '+duration(state.sleepTotal+segment())+' · 连续 '+duration(segment())+(state.alarmAt!==null?' · 闹铃响应剩余 '+duration(state.alarmAt+180-now()):'');break;
      case 'curtain': note.textContent=state.gap<=2?'帘缝已收至两指以内。':'帘缝大于两指宽。';break;
      case 'air':
        note.textContent=night?coldRoom[s.curfew?0:1]:'温控面板已上线。';
        readout.textContent='SET  '+state.temperature+'℃   /   ROOM  '+(night?17.5:24)+'℃';break;
      case 'drain':note.textContent='垃圾'+(state.waste?'已清运':'待清运')+' · 洗手盆塞'+(state.basin?'已封':'待核验')+' · 地漏盖'+(state.covered?'已合':'待核验');break;
      case 'eye':
        if(!s.curfew){note.textContent='门外走廊照明正常。';break;}
        if(state.encounter==='quiet'){note.textContent=timer()?'退回床边后，敲击渐远。':'门外已安静。';readout.textContent=timer()?duration(timer()):'';break;}
        if(!state.encounter){note.textContent='门外传来敲门声。';break;}
        if(state.encounter==='seen'){note.textContent=s.lightsOut?'猫眼只看得见衣料。廊灯未亮。':mistookUniform;break;}
        if(state.encounter==='delivered'){note.textContent='配送订单已处理。';break;}
        if(timer()){
          note.textContent='新版深蓝制服，廊灯正常。配送人员已离去。';
          readout.textContent='等待取件 '+duration(timer());
        } else {note.textContent='配送人员离去已满三分钟，可取回物品。';}
        break;
      case 'second': note.textContent=s.lightsOut?'第二床的人背向室内反复念着工号。':minute()<540?'对床的生活物品已经清空，只剩床边压痕。':'陪验签收单仍夹在第二床的资产牌后。';break;
      case 'bedside': note.textContent='床卡保留入住床号和来访签退时间。';break;
      case 'hall':
        note.textContent=state.place==='foyer'?'候梯前厅照明正常，核销机处于在线状态。':state.place==='hall'?(s.lightsOut?'透过洗衣房玻璃可见亮灯，门缝边的砖缝正在冒白泡。':'候梯前厅和洗衣房亮灯，走廊已进入宵禁。'):'门牌可在房内读取。';
        readout.textContent=CMClock.timeLabel(CMClock.now())+' · 廊灯'+(s.lightsOut?'低功耗暗灯':'常亮');break;
    }
  }

  function doze() {
    state.sleepDate=nightDate();state.sleepStart=now();state.alarmAt=null;state.sleepViolations=new Set();render();
  }
  function endSegment() {
    state.sleepTotal+=segment();state.sleepStart=null;state.alarmAt=null;render();
  }
  function hallCross(key, trigger) {
    const eventKey = key==='cross'&&state.lastCross ? state.lastCross :
      'DO-01:'+key+':'+Math.round(now()*1000)+':'+(++state.hallwayPasses);
    receipt('DO-01',key,trigger,{eventKey,complete(_,result){
      if (!result.committed) return;
      if(!state.hallEvents.includes(eventKey))state.hallEvents.push(eventKey);
      if(key==='cross')state.lastCross=eventKey;
    },restore(){render();
      return controls.querySelector('[data-cm-case-focus="dorm-hall-cross"]');
    }});
  }
  function hallControls(s) {
    if(state.place==='bedroom'){
      if(s.curfew) {
        btn('整装，刷本人卡跨出房门', trigger=>hallCross('cross',trigger),'dorm-hall-cross');
        if(state.lastCross) btn('沿已登记的通道走向前厅',()=>{state.place='hall';render();},'dorm-hall-continue');
      }
      else act('DO-06','depart','沿亮灯走廊返回本人寝室');
      return;
    }
    if(state.place==='hall') {
      if(s.curfew) btn('留在走廊踱步或打电话', trigger=>hallCross('linger',trigger),'dorm-hall-linger');
      if(s.lightsOut) act('LW-05','pass','绕开洗衣房门缝泡沫');
      const laundry=document.createElement('a');laundry.href='laundry.html';laundry.textContent='进入亮灯洗衣房';controls.append(laundry,' ');
      btn('刷卡进入独立亮灯候梯前厅',()=>{state.place='foyer';render();},'dorm-hall-foyer');
      btn('折返回本人寝室',()=>{state.place='bedroom';state.lastCross=null;render();},'dorm-hall-return');
      return;
    }
    const status=window.CMCaseState?.read();
    for(const eventKey of state.hallEvents) {
      const entry=status?.events[eventKey];
      if(!entry) continue;
      const when=new Date(entry.at).toLocaleTimeString('zh-CN',{hour12:false});
      const action=eventKey.startsWith('DO-01:linger:')?'停留':'出廊';
      const label=entry.waived?'已核销 '+when+' '+action:'核销 '+when+' '+action+' 的本人走廊记录';
      const button=btn(label, trigger=>{
        if(state.place!=='foyer'||!window.CMCaseState?.redeem(eventKey)) return;
        receipt('DO-01','redeem',trigger,{eventKey,redeemed:true});render();
      },eventKey);
      button.disabled=!window.CMCaseState?.canRedeem(eventKey);
    }
    btn('返回走廊门口',()=>{state.place='hall';render();},'dorm-hall-return');
  }

  function render() {
    controls.replaceChildren();
    controls.dataset.residenceScene=selected==='second'?'second-bed':'';
    root.querySelectorAll('.res-pin').forEach(p=>{
      const on=p.dataset.part===selected;p.setAttribute('aria-pressed',String(on));if(on)title.textContent=p.textContent;
    });
    if(hired&&residence) {
      const s=shift();
      if(selected==='latch') {
        act('DO-03','lock','插紧黄铜插销并亮卫浴灯',()=>({complete(){state.locked=true;state.lamp=s.night;check('latch');status();}}));
        if(s.night&&!state.locked) act('DO-03','peek','开一条门缝查看');
      }
      if(selected==='card') {
        if(state.sleepStart===null) {
          btn('翻面平扣工牌',()=>{state.flipped=true;check('card');render();},'dorm-card-turn');
          if(s.night) {
            if(state.flipped) act('DO-04','check','闭目休息',()=>({complete:doze}));
            else {
              act('DO-04','lanyard','戴着挂绳入睡',()=>({complete:doze}));
              act('DO-04','face','把工牌正面朝上放到床头再入睡',()=>({complete:doze}));
            }
          }
          if(state.sleepTotal>0&&state.sleepTotal<14400) act('DO-04','short','结清本晚闭目时间',()=>({eventKey:'DO-04:short:'+state.sleepDate,complete(){state.sleepTotal=0;render();}}));
        } else {
          if(state.alarmAt===null) btn('启用床头闹钟',()=>{state.alarmAt=now()+60;render();},'dorm-card-alarm');
          btn('起身，保存这一段闭目记录',endSegment,'dorm-card-rise');
          if(state.alarmAt!==null&&now()>=state.alarmAt+180) act('DO-04','alarm','核对闹铃留档',()=>({eventKey:'DO-04:alarm:'+state.sleepStart}));
          if(segment()>28800) act('DO-04','overtime','核对连续闭目留档',()=>({eventKey:'DO-04:overtime:'+state.sleepStart}));
        }
      }
      if(selected==='drain') {
        choice('DO-08','核验垃圾与下水盖',()=>({hasWaste:!state.waste,complete(key){
          if(key==='check') state.waste=true;
          if(key==='check'||key==='seal') {state.basin=true;state.covered=true;check('drain');}
          if(key==='waste') state.waste=false;
          if(key==='basin') state.basin=false;
          if(key==='drain') {state.covered=false;check('drain',false);}
          render();
        }}));
        if(!state.mirrorClosed) choice('DO-11','检查盥洗镜与龙头',()=>({complete(key){if(key==='retreat'){state.mirrorClosed=true;render();}}}));
      }
      if(selected==='curtain') {
        slider('帘缝',0,6,state.gap,v=>{state.gap=v;check('curtain',v<=2);status();},' 指');
        choice('DO-07','核对帘缝与窗格',()=>({gap:state.gap,complete(key){if(key==='close'){state.gap=Math.min(state.gap,2);check('curtain');render();}}}));
      }
      if(selected==='air') {
        slider('设定温度',22,28,state.temperature,v=>{state.temperature=v;check('air');status();},'℃');
        choice('DO-10','复核设温与室温',()=>({complete(key){if(key==='leave'){state.place='foyer';selected='hall';render();}}}));
        if(s.curfew) btn('查看亮灯暂避路线',()=>{selected='hall';render();},'dorm-air-route');
      }
      if(selected==='eye') {
        if(s.curfew&&!state.encounter) btn('通过猫眼核验制服',()=>{
          state.encounter=s.lightsOut||state.nextUniform==='gray'?'seen':'blue';
          state.nextUniform=state.nextUniform==='gray'?'blue':'gray';
          state.deadline=now()+(state.encounter==='blue'?180:210);check('eye');render();
        },'dorm-eye-view');
        if(['seen','blue'].includes(state.encounter)) choice('DO-02','处理门外敲击和配送',()=>({abnormal:state.encounter==='seen',blue:state.encounter==='blue',deadline:state.deadline,complete(key){
          if(key==='silent') state.encounter='quiet';
          if(key==='collect'||key==='morning') state.encounter='delivered';
          render();
        }}));
        if(state.encounter==='delivered'||(state.encounter==='quiet'&&!timer())) btn('核对下一次敲门',()=>{state.encounter='';render();},'dorm-eye-next');
        choice('DO-09','核验门垫旁的包裹',()=>({}));
      }
      if(selected==='bedside') choice('DO-06','核对门卡与访客签退',()=>({}));
      if(selected==='hall') hallControls(s);
    }
    status();
  }
  root.querySelectorAll('.res-pin').forEach(pin=>pin.onclick=()=>{selected=pin.dataset.part;render();});
  if(hired) [...checked].forEach(part=>check(part));
  let timeBand, ready;
  function clock(){
    if(!hired) return;
    const s=shift();
    const nextBand=[s.curfew,s.lightsOut,minute()<180,minute()<540,minute()>=1320].join('/');
    const nextReady=!timer();
    if(!s.night) state.lamp=false;
    if(s.night&&state.sleepStart===null&&state.sleepDate&&nightDate()>state.sleepDate) {
      const deficient=state.sleepTotal>0&&state.sleepTotal<14400;
      if(!deficient||receipt('DO-04','short',null,{present:false,eventKey:'DO-04:short:'+state.sleepDate})) {
        state.sleepTotal=0;state.sleepDate=null;timeBand=undefined;
      }
    }
    if(state.encounter==='seen'&&nextReady) state.encounter='quiet';
    if(state.sleepStart!==null) {
      for(const [key,overdue] of [['alarm',state.alarmAt!==null&&now()>=state.alarmAt+180],['overtime',segment()>28800]]) {
        if(!overdue||state.sleepViolations.has(key)) continue;
        if(!receipt('DO-04',key,null,{present:false,eventKey:'DO-04:'+key+':'+state.sleepStart}))continue;
        state.sleepViolations.add(key);
        timeBand=undefined;
      }
    }
    if(nextBand!==timeBand||nextReady!==ready){
      if(!s.curfew||(s.lightsOut&&state.encounter==='blue')) state.encounter='';
      timeBand=nextBand;ready=nextReady;render();
    } else status();
  }
  document.addEventListener('cmclockchange',clock);
  const tick=setInterval(clock,1000);
  ui.onDispose(()=>{clearInterval(tick);document.removeEventListener('cmclockchange',clock);});render();
};
})();
