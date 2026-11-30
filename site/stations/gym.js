(() => {
let visit;
(window.CMStations ||= {}).gym = function (ui) {
  const {root,hired,night}=ui;
  const residence=window.CMResidence;
  const now=()=>CMClock.now().getTime()/1000;
  const owner=CMEmployee.owner?.() ?? CMEmployee.read().name;
  if(!hired||visit?.owner!==owner) visit=null;
  const state=visit||{owner,area:'cardio',pace:6,phase:null,elapsed:{wash:0,exercise:0},rate:60,cursor:now(),
    cloth:false,card:false,missing:false,left:false,entered:!CMClock.shift(CMClock.now()).gymClosed,
    poolSite:'orange',poolIn:false,poolAlone:false,trackEvent:null};
  if(hired) visit=state;
  const areas={cardio:['有氧区','临窗跑台及椭圆机。'],weights:['力量区','自由力量器械及墙镜。'],pool:['恒温泳池','07:00 至 09:00、18:00 至 21:00 开放，橙色制服救生员值守。'],shower:['独立淋浴','由更衣区进入独立淋浴单元。']};
  const lockers=Array.from({length:16},(_,i)=>i+1).filter(n=>n!==4&&n!==14);
  root.innerHTML=`<section class="sport-station"><div class="sport-plan"><header><span>运动中心</span><b>6F</b></header><h2>运动分区</h2>
  <svg viewBox="0 0 380 306" aria-hidden="true"><defs><pattern id="sport-floor" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8l8-8" stroke="currentColor" opacity=".15"/></pattern></defs>
  <g fill="url(#sport-floor)" stroke="currentColor" stroke-width="2"><path d="M19 30h341v233H212v23h-76v-23H19Z"/><g data-space="cardio"><path d="M29 40h142v96H29Z"/><g fill="none">${[41,68,95,122].map(x=>`<rect x="${x}" y="57" width="15" height="43" rx="3"/><path d="M${x-2} 65h20"/>`).join('')}</g></g>
  <g data-space="weights"><path d="M29 158h142v93H29Z"/>${[52,92,132].map(x=>`<path d="M${x-7} 184h14m-11-7v14m8-14v14m-11 24h14m-11-7v14m8-14v14"/>`).join('')}</g>
  <g data-space="pool"><path d="M194 40h155v96H194Z"/><path d="M204 53h136v69H204z" fill="#6bafc5" opacity=".4"/><path d="M208 69h128m-128 17h128m-128 17h128" stroke-dasharray="3 3"/></g>
  <g data-space="shower"><path d="M194 158h155v93H194Z"/><path d="M202 170v66h35v-66m4 0v66h35v-66m4 0v66h35v-66m4 0v66h20v-66" fill="none"/></g></g>
  <path class="sport-route" d="M174 277v-131h97v-10m-96 11H99v-12m77 13H99v11m76-12h98v12" stroke="currentColor" fill="none" stroke-width="2.5" stroke-dasharray="3 5"/>
  </svg><div class="sport-zones" role="group" aria-label="运动楼层分区">${Object.entries(areas).map(([id,[label]])=>`<button type="button" data-area="${id}">${label}</button>`).join('')}</div><p class="sport-guide" role="status"></p>${hired?'<div class="sport-step" data-area-actions></div>':''}</div>
  <div class="sport-instruments">${hired?`<div class="sport-speed"><label for="sport-pace">跑步机配速</label><div class="sport-dial"><output>6.0</output><span>km/h</span></div><input id="sport-pace" type="range" min="2" max="16" step=".1" value="6"><p role="status" data-pace-msg></p></div>
  <div class="sport-cycle"><h3>手环与离场闸机</h3><p data-gym-schedule></p><div class="sport-thermo"><label>水温 <input type="number" min="35" max="45" step="1" value="40"> ℃</label><label>计时速度 <select><option value="1">实时</option><option value="60">60 倍速</option></select></label></div>
  <div class="sport-track"><div><span>闭眼冲洗</span><output data-bath-count>00:00 / 10:00</output></div><progress max="600" value="0"></progress></div><div class="sport-track"><div><span>有效锻炼</span><output data-run-count>00:00 / 15:00</output></div><progress max="900" value="0"></progress></div>
  <div class="sport-step"><button type="button" data-phase="wash">开始闭眼冲洗</button><button type="button" data-phase="interrupt" hidden>隔间的响动</button><button type="button" data-phase="clothes" hidden>换上洁净衣物</button><button type="button" data-phase="skip" hidden>穿回原来的衣物</button><button type="button" data-phase="exercise">开始锻炼</button><button type="button" data-phase="leave">刷手环离场</button></div><p class="sport-result" role="status">手环入场记录已建立。</p></div>
  <div class="sport-lock"><h3>更衣柜</h3><div class="sport-lockers">${lockers.map(n=>`<span>${String(n).padStart(2,'0')}</span>`+(night&&n===13?'<button type="button" class="sport-ghost" aria-label="十三号柜旁的柜门轮廓">14</button>':'')).join('')}</div><p data-lock-msg role="status"></p><div class="sport-step" data-lock-actions></div></div>`:`<div class="sport-admit"><h3>手环入场</h3><ol><li>前台换领手环</li><li>更衣区寄存</li><li>归还手环</li></ol></div><div class="sport-aqua"><h3>泳池值班</h3><dl><div><dt>水温</dt><dd>28 <small>℃</small></dd></div><div><dt>水质监测</dt><dd>正常</dd></div></dl><p data-pool-status></p></div>`}</div></section>`;
  const plan=root.querySelector('.sport-plan');
  const guide=ui.textSlot(plan.querySelector('.sport-guide'),Object.values(areas).map(([,copy])=>copy));
  function selectArea(id){
    state.area=id;plan.dataset.current=id;
    plan.querySelectorAll('[data-area]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.area===id)));
    plan.querySelectorAll('[data-space]').forEach(g=>g.classList.toggle('selected',g.dataset.space===id));
    guide.textContent=areas[id][1];
  }
  selectArea(state.area);
  if(!hired||!residence){
    plan.querySelectorAll('[data-area]').forEach(b=>b.onclick=()=>selectArea(b.dataset.area));
    if(hired)return;
    const pool=ui.textSlot(root.querySelector('[data-pool-status]'),CMClock.serviceOptions('gym'));
    function update(){pool.textContent=CMClock.service('gym',CMClock.now()).title;}
    update();document.addEventListener('cmclockchange',update);
    ui.onDispose(()=>document.removeEventListener('cmclockchange',update));return;
  }
  const pace=root.querySelector('#sport-pace'),speed=root.querySelector('.sport-speed');
  const resonanceWarning='检测到共振禁区配速 9.9 或 13.0。请立刻调离该数值并离开跑步机区域。';
  const notice=ui.textSlot(speed.querySelector('[data-pace-msg]'),[resonanceWarning,'配速反馈正常。']);
  function gauge(){
    const v=state.pace,danger=v===9.9||v===13;
    speed.querySelector('output').textContent=v.toFixed(1);speed.style.setProperty('--pace',((v-2)/14*100)+'%');
    speed.classList.toggle('resonance',danger);notice.textContent=danger?resonanceWarning:'配速反馈正常。';
  }
  pace.value=state.pace;gauge();
  const ghost=root.querySelector('.sport-ghost');
  if(ghost){
    const lockWarning='十四号柜出现。请勿窥视或触碰。';
    const label=ui.textSlot(root.querySelector('[data-lock-msg]'),[lockWarning]);
    const reveal=()=>{label.textContent=lockWarning;};
    ghost.onpointerenter=reveal;ghost.onfocus=reveal;ghost.onclick=()=>{reveal();residence.open('GY-07',{trigger:ghost,host:root});};
  }
  const temp=root.querySelector('.sport-thermo input'),rateControl=root.querySelector('.sport-thermo select');
  const progress=[...root.querySelectorAll('.sport-track progress')];
  const washed='四十摄氏度闭眼冲洗已满十分钟。请换上洁净衣物并前往器械区补足十五分钟有效锻炼后刷手环离场。';
  const msg=ui.textSlot(root.querySelector('.sport-result'),[washed,'已更换洁净衣物。运动达标并刷闸离场后结清本次清洗。','请将本次冲洗水温调至 40℃。']);
  const buttons=Object.fromEntries([...root.querySelectorAll('[data-phase]')].map(b=>[b.dataset.phase,b]));
  const limit={wash:600,exercise:900};
  const schedule=root.querySelector('[data-gym-schedule]');
  const areaActions=root.querySelector('[data-area-actions]'),lockerActions=root.querySelector('[data-lock-actions]');
  const date=()=>new Date(Math.max(now(),state.phase?state.virtualStart+current()-state.base:state.cursor)*1000);
  const shift=()=>CMClock.shift(date());
  function cutoff(){
    const day=new Date(state.enteredAt*1000);
    day.setHours(21,40,0,0);
    return day;
  }
  const closed=()=>state.entered?date()>=cutoff():shift().gymClosed&&!shift().gymClearing;
  const active=()=>state.entered&&!state.left&&!closed();
  const washDone=()=>state.elapsed.wash>=limit.wash;
  const trainingDone=()=>state.elapsed.exercise>=limit.exercise;
  const tracking=()=>window.CMCaseState?.read()?.pollution.tracking;
  const context=(trigger,values)=>({trigger,host:root,date:date(),...values});
  const receipt=(id,key,trigger,values)=>residence.receipt(id,key,context(trigger,values));
  const open=(id,trigger,values)=>residence.open(id,context(trigger,values));
  const action=(host,label,fn,key)=>residence.button(host,label,fn,key);
  rateControl.value=state.rate;
  temp.value=state.temperature??40;
  pace.onchange=()=>{
    if(active()&&speed.classList.contains('resonance'))receipt('GY-02','resonance',pace,{resonance:true,pace:state.pace});
  };
  pace.oninput=()=>{
    state.pace=Number(pace.value);gauge();
    if(state.phase==='exercise'&&state.exerciseArea==='cardio'&&speed.classList.contains('resonance')){
      stop();msg.textContent='跑台已停机，手环暂停累计有效锻炼时间。';paint();
    }
  };
  function current(){
    return state.phase?Math.min(limit[state.phase],state.base+Math.max(0,now()-state.started)*state.rate):0;
  }
  function stop(resetWash=false){
    if(!state.phase)return;
    const elapsed=current();
    state.cursor=Math.max(now(),state.virtualStart+elapsed-state.base);
    state.elapsed[state.phase]=resetWash?0:elapsed;
    state.phase=null;
  }
  function markLeft(){
    state.left=true;state.card=false;state.poolIn=false;
    msg.textContent='手环归还完成，已取回工牌，闸机放行。';paint();renderActions();
  }
  function paint(){
    const counts=[state.elapsed.wash,state.elapsed.exercise];
    for(let i=0;i<2;i++){
      const v=Math.floor(counts[i]);
      progress[i].value=v;
      progress[i].previousElementSibling.querySelector('output').textContent=residence.duration(v)+(i?' / 15:00':' / 10:00');
    }
    buttons.wash.disabled=!active()||!!state.phase||washDone()||state.poolIn;
    buttons.interrupt.hidden=state.phase!=='wash';
    buttons.exercise.disabled=!active()||!!state.phase||trainingDone()||(washDone()&&!state.cloth&&!state.skipClothes)||state.poolIn||state.missing;
    buttons.clothes.hidden=!washDone()||state.cloth||!active();
    buttons.clothes.disabled=Boolean(state.phase);
    buttons.skip.hidden=buttons.clothes.hidden||state.skipClothes;
    buttons.leave.disabled=!state.entered||state.left||closed();temp.disabled=!!state.phase||state.left;rateControl.disabled=state.left;
    schedule.textContent=CMClock.timeLabel(date())+' · '+CMClock.service('gym',date()).title;
  }
  function tick(){
    if(state.entered&&!state.left&&closed()&&!state.closureShown) {
      const key='GY-08:stay:'+state.enteredAt;
      stop(state.phase==='wash');
      if(receipt('GY-08','stay',schedule,{closedInside:true,eventKey:key,date:cutoff()}))state.closureShown=true;
    }
    if(state.phase) {
      const phase=state.phase;
      state.elapsed[phase]=current();
      if(state.elapsed[phase]>=limit[phase]){
        stop();msg.textContent=phase==='wash'?washed:'有效锻炼已满十五分钟。';
      }
    }
    paint();
    const next=[state.entered,closed(),shift().gymClosed,shift().pool,state.phase,state.area].join('/');
    if(next!==stamp){stamp=next;renderActions();}
  }
  function start(which,trigger){
    if(!active()||state.phase||state.poolIn)return;
    if(which==='wash') {
      selectArea('shower');renderActions();
      if(Number(temp.value)!==40){receipt('GY-06','temp',trigger,{wrongTemp:true});return;}
      state.trackEvent=tracking()?.eventKey??null;
      if(state.trackEvent)state.elapsed.exercise=0;
    } else {
      if(!state.card) {
        receipt('GY-01','card',trigger);return;
      }
      if(!['cardio','weights'].includes(state.area))selectArea('cardio');
      state.exerciseArea=state.area;
      if(state.exerciseArea==='cardio'&&speed.classList.contains('resonance')){receipt('GY-02','resonance',trigger,{resonance:true,pace:state.pace});return;}
    }
    state.phase=which;state.started=now();state.virtualStart=Math.max(state.cursor,state.started);state.base=state.elapsed[which];
    msg.textContent=which==='wash'?'七号隔间 · 已闭眼。水温 40℃。门外有人敲门，脚边有东西落地。':'手环正在累计有效锻炼时间。';
    paint();renderActions();
  }
  function endPool(){state.poolIn=false;state.poolAlone=false;renderActions();paint();}
  function poolControls(){
    if(state.poolIn) {
      if(!state.poolAlone)action(areaActions,'同伴上岸，核对池内人数',()=>{state.poolAlone=true;renderActions();},'gym-pool-count');
      else action(areaActions,'扶墙核对近侧上岸路线',trigger=>open('GY-04',trigger,{poolAlone:true,complete(key){if(key==='edge')endPool();}}),'gym-pool-edge');
      action(areaActions,'近侧扶手下有牵拉感',trigger=>open('GY-05',trigger,{poolIn:true,complete(key){if(key==='go')endPool();}}),'gym-pool-pull');
      guide.textContent=state.poolAlone?'两名同伴离开。池内员工 1 人，近侧扶手仍可用。':'橙色制服救生员值守。池内还有两名员工。';
      return;
    }
    const guards={orange:'橙色制服',dark:'深色制服',none:'无人值守'};
    const cycle={orange:'dark',dark:'none',none:'orange'};
    guide.textContent=(shift().pool?'开放窗口内。':'开放牌已熄灭，泳道封闭。')+'本侧：'+guards[state.poolSite]+' · 池内员工 '+(state.poolSite==='orange'&&shift().pool?2:0)+' 人。';
    if(shift().pool)action(areaActions,'沿池边核对下一处值守岗',()=>{state.poolSite=cycle[state.poolSite];renderActions();},'gym-pool-guard');
    action(areaActions,'从当前梯口下水',trigger=>{
      if(!shift().pool)return receipt('GY-04','closed',trigger);
      if(state.poolSite!=='orange')return receipt('GY-04',state.poolSite,trigger,{lifeguard:state.poolSite});
      state.poolIn=true;paint();renderActions();
    },'gym-pool-enter');
  }
  function renderActions(){
    areaActions.replaceChildren();lockerActions.replaceChildren();
    if(!shift().gymClosed&&(!state.entered||state.closureShown)) {
      action(lockerActions,'刷工牌领取手环',()=>{
        Object.assign(state,{entered:true,enteredAt:now(),cursor:now(),closureShown:false,card:false,cloth:false,left:false,
          missing:false,missingEvidence:false,skipClothes:false,elapsed:{wash:0,exercise:0},trackEvent:null,poolIn:false,poolAlone:false});
        msg.textContent='手环入场记录已建立。';tick();renderActions();
      },'gym-admit');
    }
    if(!active())return;
    if(!state.card) action(lockerActions,'将工牌锁进本人储物柜',()=>{state.card=true;renderActions();paint();},'gym-lock-card');
    if(state.missing) action(lockerActions,'到前台申请补办手环',trigger=>receipt('GY-01','desk',trigger,{wristMissing:true}),'gym-wrist-desk');
    else {
      action(lockerActions,'查看空置的手环托槽',trigger=>receipt('GY-01','missing',trigger,{
        complete(){state.missingEvidence=true;},
        restore(){renderActions();return lockerActions.querySelector('[data-cm-case-focus="gym-wrist-check"]');}
      }),'gym-wrist-check');
      if(state.missingEvidence) action(lockerActions,'核实手环确已缺失',()=>{stop();state.missing=true;renderActions();paint();},'gym-wrist-confirm');
    }
    if(state.phase==='wash')return;
    if(state.area==='cardio') action(areaActions,'核对玻璃倒影与跑带',trigger=>{
      const running=()=>state.phase==='exercise'&&state.exerciseArea==='cardio';
      open('GY-02',trigger,{running:running(),liveContext:()=>context(trigger,{running:running()}),complete(key){
        if(key==='change'){stop();selectArea('weights');renderActions();paint();}
      }});
    },'gym-treadmill-glass');
    if(state.area==='weights') {
      guide.textContent='器械旁两人。墙镜里有三道站立的轮廓。';
      action(areaActions,'查看力量区墙镜',trigger=>open('GY-03',trigger,{complete(key){if(key==='exit'){stop();selectArea('cardio');renderActions();paint();}}}),'gym-weight-mirror');
    }
    if(state.area==='pool'&&!state.phase)poolControls();
  }
  if(state.entered&&state.enteredAt===undefined)state.enteredAt=now();
  plan.querySelectorAll('[data-area]').forEach(button=>button.onclick=()=>{
    if(state.phase==='wash'||(state.poolIn&&button.dataset.area!=='pool'))return;
    if(state.phase==='exercise')stop();
    selectArea(button.dataset.area);renderActions();paint();
  });
  temp.onchange=()=>{state.temperature=Number(temp.value);};
  rateControl.onchange=()=>{
    if(state.phase){
      const time=current();state.virtualStart+=time-state.base;state.base=time;state.started=now();
    }
    state.rate=Number(rateControl.value);tick();
  };
  buttons.wash.onclick=()=>start('wash',buttons.wash);
  buttons.exercise.onclick=()=>start('exercise',buttons.exercise);
  buttons.interrupt.onclick=()=>{
    if(state.phase!=='wash')return;
    let before;
    open('GY-06',buttons.interrupt,{
      washing:true,
      liveContext:()=>state.phase==='wash'?context(buttons.interrupt,{washing:true}):false,
      complete(){
        before={elapsed:current(), cursor:+date()/1000, trackEvent:state.trackEvent};
        stop(true);state.trackEvent=null;msg.textContent='连续冲洗已中止，计时重新归零。';paint();renderActions();
      },
      restore(){
        if(!before)return;
        state.phase='wash';state.started=now();state.virtualStart=before.cursor;state.base=before.elapsed;
        state.elapsed.wash=before.elapsed;state.trackEvent=before.trackEvent;
        msg.textContent='七号隔间 · 已闭眼。水温 40℃。水声仍在。';paint();renderActions();
      }
    });
  };
  buttons.clothes.onclick=()=>{
    if(state.phase||!washDone()||!active())return;
    state.cloth=true;state.skipClothes=false;
    if(state.trackEvent)state.elapsed.exercise=0;
    msg.textContent='已更换洁净衣物。运动达标并刷闸离场后结清本次清洗。';paint();
  };
  buttons.skip.onclick=()=>receipt('GY-06','clothes',buttons.skip,{unclothed:washDone()&&!state.cloth,complete(){state.skipClothes=true;paint();}});
  buttons.leave.onclick=()=>{
    if(closed())return tick();
    if(state.poolIn||state.phase){msg.textContent='当前流程仍在运行。';return;}
    if(state.missing){msg.textContent='闸机未检测到本人手环。';return;}
    if(!trainingDone())return receipt('GY-01','short',buttons.leave);
    if(washDone()&&!state.cloth&&!state.skipClothes)return receipt('GY-06','clothes',buttons.leave,{unclothed:true});
    if(state.cloth&&washDone()&&tracking()?.eventKey===state.trackEvent) {
      return receipt('GY-06','done',buttons.leave,{clearReady:true,clearEvent:state.trackEvent,eventKey:'GY-06:clear:'+state.trackEvent,complete:markLeft});
    }
    return receipt('GY-08','exit',buttons.leave,{exitReady:true,complete:markLeft});
  };
  let stamp;
  tick();const interval=setInterval(tick,200);document.addEventListener('cmclockchange',tick);
  ui.onDispose(()=>{clearInterval(interval);document.removeEventListener('cmclockchange',tick);});
};
})();
