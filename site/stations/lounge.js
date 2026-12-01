(() => {
let visit;
(window.CMStations ||= {}).lounge = function (ui) {
  const {root,hired,night}=ui;
  const residence=window.CMResidence, now=()=>CMClock.now().getTime()/1000;
  const owner=CMEmployee.owner?.() ?? CMEmployee.read().name;
  if(!hired||visit?.owner!==owner) visit=null;
  const visitState=visit||{owner,arrived:now(),outerSince:now(),outerWorkElapsed:0,workReason:false,selected:hired?'pod':'sofa',gap:2,podSince:null,
    trapped:false,knocks:0,releaseAt:null,cardOut:false};
  if(hired) visit=visitState;
  root.innerHTML=`<section class="rest-section"><header><div><span>综合休息室</span><h2>${hired?'午休舱控制台':'休憩分区'}</h2></div><output data-pod-time></output></header>
    <div class="rest-elevation"><svg viewBox="0 0 680 235" role="img" aria-label="临窗沙发、薄毯柜与内侧午休舱空间剖面"><defs>
    <linearGradient id="rest-daylight"><stop stop-color="#f4deae" stop-opacity=".8"/><stop offset="1" stop-color="#e4e4d7" stop-opacity=".05"/></linearGradient>
    <pattern id="rest-folds" width="7" height="8" patternUnits="userSpaceOnUse"><rect width="7" height="8" fill="#52746e"/><path d="M1 0v8" stroke="#8ca69b" stroke-width="2"/></pattern></defs>
    <g fill="none" stroke="currentColor" stroke-width="2"><path d="M26 36H650v153H26zM20 194h635M26 36v154m14-140v86m24-86v86m24-86v86m24-86v86m-72-76h76m-76 61h76"/><path d="M37 69L310 187H120L37 135Z" fill="url(#rest-daylight)" stroke="none" class="rest-sun"/>
    <g class="rest-sofa"><path d="M66 168v-35q0-10 12-10h91q9 0 9 10v35m-115-12h121v19H63zm9 20v10m99-10v10"/><path d="M79 150h84m-41-22v20"/></g>
    <g class="rest-cabinet"><rect x="218" y="114" width="61" height="71"/><path d="M221 137h55m-55 21h55m-43-30h26m-26 21h26m-26 20h26"/></g>
    <g class="rest-pod"><path d="M317 185v-58a50 50 0 0 1 100 0v58m12 0v-58a44 44 0 0 1 88 0v58m13 0v-58a50 50 0 0 1 100 0v58"/><path d="M328 172h77m36 0h65m35 0h78"/></g></g>
    <path d="M542 162v-35a37 37 0 0 1 74 0v35z" fill="url(#rest-folds)" class="rest-drape"/>
    <path d="M69 152q14-4 25-14t29-6q14 4 19 12t32 10" fill="#84958b" opacity=".85" class="rest-blanket"/></svg></div>
    <div class="rest-controls"><div class="rest-rooms" role="group" aria-label="选择分区"><button type="button" data-zone="sofa">临窗沙发</button><button type="button" data-zone="cabinet">薄毯柜</button><button type="button" data-zone="pod">三号午休舱</button></div><div class="rest-work"><h3></h3><div class="rest-action"></div><p data-rest-note role="status"></p><output data-unlock></output></div></div></section>`;
  const panel=root.querySelector('.rest-section'), work=root.querySelector('.rest-action');
  const blanket='清洁薄毯存放于上层，使用后请放入下层送洗格。';
  const windowSofa='沙发区薄毯下方长期没有起伏。请退出休息室并向物业登记。';
  const unlock='金属框回响清晰，外侧锁扣已释放。请静候满十秒后再拉开遮光帘离开。';
  const note=ui.textSlot(root.querySelector('[data-rest-note]'),[blanket,hired?'空间锚点偏移。请保留一拳宽帘缝。':'午休舱开放时段 12:00 至 14:00。',...(hired&&night?[windowSofa,unlock]:[])]);
  const wait=hired&&night?ui.textSlot(root.querySelector('[data-unlock]'),['锁扣延时　10 s']):root.querySelector('[data-unlock]');
  const timeLabel=ui.textSlot(root.querySelector('[data-pod-time]'),['午休舱开放中','午休舱关闭']);
  const state=visitState;
  const shift=()=>CMClock.shift(CMClock.now());
  const inside=()=>state.podSince!==null;
  const podOverdue=()=>inside()&&now()-state.podSince>=2400;
  const outerWorkTime=end=>CMClock.workOutsideLunchSeconds(state.outerSince,end);
  const restOverdue=()=>!inside()&&!state.workReason&&state.outerWorkElapsed+outerWorkTime(now())>=900;
  const remaining=()=>Math.max(0,Math.ceil(state.releaseAt-now()));
  const unlocked=()=>state.releaseAt!==null&&!remaining();
  function updateTime(){timeLabel.textContent=shift().lunch?'午休舱开放中':'午休舱关闭';}
  function feedback() {
    wait.textContent='';
    panel.classList.toggle('drift',hired&&state.selected==='pod'&&state.gap<1);
    if(state.selected==='sofa'){note.textContent=hired&&night?windowSofa:'沙发位于临窗开放区。';return;}
    if(state.selected==='cabinet'){note.textContent=blanket;return;}
    if(!hired){note.textContent='午休舱开放时段 12:00 至 14:00。';return;}
    if(state.releaseAt!==null&&state.trapped){
      const seconds=remaining();
      note.textContent=seconds?unlock:'延时结束，可以拉开遮光帘离开。';
      if(seconds)wait.textContent='锁扣延时　'+String(seconds).padStart(2,'0')+' s';
      return;
    }
    if(state.trapped){note.textContent='三号舱拉链从外部卡住。内框轻叩 '+state.knocks+' / 3。';return;}
    if(state.gap<1){note.textContent='空间锚点偏移。请保留一拳宽帘缝。';return;}
    note.textContent=inside()?'帘缝读数正常。舱内已用 '+residence.duration(now()-state.podSince)+' / 40:00。':'遮光帘滑轨可用，舱内计时从入舱开始。';
  }
  const btn=(label,fn,key)=>residence.button(work,label,fn,key);
  const context=(trigger,values)=>({trigger,host:root,...values});
  function receipt(id,key,trigger,values) {return residence?.receipt(id,key,context(trigger,values));}
  function action(id,key,label,values=()=>({})) {btn(label,trigger=>receipt(id,key,trigger,values()),id+'-'+key);}
  function choice(id,label,values=()=>({})) {btn(label,trigger=>residence.open(id,context(trigger,values())),id);}
  function enter(trapped) {
    state.podSince=now();state.outerWorkElapsed+=outerWorkTime(state.podSince);state.trapped=trapped;state.knocks=0;state.releaseAt=null;render();
  }
  function exit() {
    state.podSince=null;state.outerSince=now();state.trapped=false;state.gap=Math.max(state.gap,1);state.releaseAt=null;render();
  }
  function pod() {
    if(!inside()) {
      if(shift().lunch) btn('入舱，开始四十分钟计时',()=>enter(false),'lounge-pod-enter');
      else action('LG-01','closed','在关闭时段进入三号舱',()=>({complete(){enter(true);}}));
      return;
    }
    if(state.trapped) {
      if(state.knocks<3) btn('轻叩一次内侧金属框',()=>{state.knocks++;render();work.querySelector('button')?.focus({preventScroll:true});},'lounge-knock');
      else if(state.releaseAt===null) btn('平静报出本人姓名和工号',()=>{state.releaseAt=now()+10;render();},'lounge-name');
      if(unlocked()) action('LG-02','exit','拉开遮光帘退出',()=>({trapped:true,unlockReady:true,complete:exit}));
      else choice('LG-02','查看内框与外锁',()=>({trapped:true,unlockReady:false}));
      if(podOverdue())action('LG-01','overdue','查看舱内计时留档',()=>({podOverdue:true,eventKey:'LG-01:pod:'+state.podSince}));
      return;
    }
    const label=document.createElement('label');
    label.innerHTML='<span>底部帘缝 </span><input type="range" min="0" max="3" step="0.25"><output></output>';
    work.append(label);
    const range=label.querySelector('input'),value=label.querySelector('output');
    function position(){
      value.textContent=state.gap+' 拳';panel.style.setProperty('--rest-opening',String(1-state.gap*.19));
    }
    range.value=state.gap;
    range.oninput=()=>{state.gap=Number(range.value);position();feedback();};
    let previous=state.gap;
    range.onchange=()=>{
      if(state.gap){previous=state.gap;return;}
      receipt('LG-01','seal',range,{inside:true,restore(){state.gap=previous;render();return work.querySelector('input');}});
    };
    position();
    action('LG-01','open','留出一拳帘缝并退出',()=>({inside:true,complete:exit}));
    if(podOverdue()) action('LG-01','overdue','查看舱内计时留档',()=>({podOverdue:true,eventKey:'LG-01:pod:'+state.podSince}));
  }
  function render(){
    root.querySelectorAll('[data-zone]').forEach(b=>{const active=b.dataset.zone===state.selected;b.setAttribute('aria-pressed',String(active));if(active)root.querySelector('.rest-work h3').textContent=b.textContent;});
    panel.dataset.zone=state.selected;
    if(hired&&residence){
      work.replaceChildren();
      if(state.selected==='pod')pod();
      if(state.selected==='sofa') {
        if(night) choice('LG-03','查看沙发边缘的薄毯');
        choice('LG-04','查看沙发与工牌桌',()=>({cardOut:state.cardOut,complete(key){
          if(key==='table')state.cardOut=true;
          if(key==='report')state.cardOut=false;
          render();
        }}));
      }
      if(state.selected==='cabinet') action('LG-03','weigh','核对薄毯送洗磅单');
      if(!inside()&&shift().work&&!shift().lunch&&!state.workReason) {
        if(restOverdue()) action('LG-01','linger','查看外场停留记录',()=>({restOverdue:true,eventKey:'LG-01:rest:'+state.arrived}));
        else btn('登记设备检修工单',()=>{state.workReason=true;render();},'lounge-work-order');
      }
    }
    feedback();
  }
  root.querySelectorAll('[data-zone]').forEach(b=>b.onclick=()=>{
    if(state.trapped&&b.dataset.zone!=='pod')return;
    state.selected=b.dataset.zone;render();
  });
  let stamp;
  const settled=new Set();
  function logOnce(branch,key,metadata){
    if(!settled.has(key)&&receipt('LG-01',branch,null,{present:false,eventKey:key,...metadata}))settled.add(key);
  }
  function tick(){
    updateTime();
    if(!hired||!residence)return;
    if(podOverdue())logOnce('overdue','LG-01:pod:'+state.podSince,{podOverdue:true});
    if(restOverdue())logOnce('linger','LG-01:rest:'+state.arrived,{restOverdue:true});
    const next=[shift().lunch,shift().work,unlocked(),podOverdue(),restOverdue()].join('/');
    if(next!==stamp){stamp=next;render();}else feedback();
  }
  updateTime();render();const interval=setInterval(tick,250);document.addEventListener('cmclockchange',tick);
  ui.onDispose(()=>{clearInterval(interval);document.removeEventListener('cmclockchange',tick);});
};
})();
