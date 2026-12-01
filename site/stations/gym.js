(() => {
let visit;
let persistOnPageHide;
// Save before stations/mount.js releases the controls on pagehide.
window.addEventListener('pagehide',()=>persistOnPageHide?.());
const visitKey='chengming_gym_visit_v1';
const demoLimit=900;
const exerciseAreas=['cardio','weights'];
const lockerNumbers=Array.from({length:16},(_,i)=>i+1).filter(n=>n!==4&&n!==14);
const occupiedLockers=new Set([3,7,11,16]);
const lockerNumber=n=>String(n).padStart(2,'0');

function newVisit(owner) {
  return {owner,area:'cardio',pace:6,phase:null,elapsed:{wash:0,exercise:0},rate:60,
    cloth:false,locker:null,missing:false,left:false,enteredAt:null,priorityUntil:null,
    poolSite:'orange',poolIn:false,poolAlone:false,trackEvent:null};
}

function savedVisit(owner) {
  try {
    const saved=JSON.parse(sessionStorage.getItem(visitKey));
    if(saved?.owner===owner)return saved;
    sessionStorage.removeItem(visitKey);
  } catch {}
  return newVisit(owner);
}
const trainingDemo=`<div class="sport-demo" hidden>
  <h3>训练演示</h3>
  <p id="sport-demo-info">用约 15 秒体验跑步机的 15 分钟计时。演示进度仅显示在此面板。</p>
  <div class="sport-track" data-demo-track hidden><div><label for="sport-demo-progress">演示计时</label><output>00:00 / 15:00</output></div><progress id="sport-demo-progress" max="${demoLimit}" value="0"></progress><p data-demo-result role="status"></p></div>
  <div class="sport-step"><button type="button" data-demo-toggle aria-describedby="sport-demo-info">开始训练演示</button><button type="button" data-demo-repeat hidden>再练一次</button></div>
</div>`;

function mountDemo(ui,state) {
  const panel=ui.root.querySelector('.sport-demo'),track=panel.querySelector('[data-demo-track]');
  const toggle=panel.querySelector('[data-demo-toggle]'),repeat=panel.querySelector('[data-demo-repeat]');
  const progress=track.querySelector('progress'),output=track.querySelector('output'),status=track.querySelector('[data-demo-result]');
  let available;
  function paint(show=available) {
    available=show;
    const started=state.demoStarted!==undefined;
    panel.hidden=!show&&!started;
    track.hidden=!started;
    const label=started?'返回运动中心':'开始训练演示';
    if(toggle.textContent!==label)toggle.textContent=label;
    if(!started){repeat.hidden=true;return;}
    const elapsed=Math.min(demoLimit,Math.floor((performance.now()-state.demoStarted)*60/1000));
    const minutes=String(Math.floor(elapsed/60)).padStart(2,'0');
    const seconds=String(elapsed%60).padStart(2,'0');
    progress.value=elapsed;
    output.textContent=`${minutes}:${seconds} / 15:00`;
    const done=elapsed>=demoLimit;
    repeat.hidden=!done;
    const message=done?'演示完成，已模拟 15 分钟有效锻炼。':'跑步机演示正在计时。';
    if(status.textContent!==message)status.textContent=message;
  }
  function start(){state.demoStarted=performance.now();paint();}
  toggle.onclick=()=>{
    if(state.demoStarted===undefined)return start();
    delete state.demoStarted;
    paint();
    if(!available)ui.root.querySelector('[data-gym-schedule]')?.focus();
  };
  repeat.onclick=()=>{toggle.focus();start();};
  return paint;
}

(window.CMStations ||= {}).gym = function (ui) {
  const {root,hired}=ui;
  const residence=window.CMResidence;
  const now=()=>CMClock.now().getTime()/1000;
  const owner=CMEmployee.owner?.() ?? CMEmployee.read().name;
  if(!hired&&visit){
    try { sessionStorage.removeItem(visitKey); } catch {}
  }
  if(!hired||visit?.owner!==owner) visit=null;
  const state=visit||(hired?savedVisit(owner):newVisit(owner));
  if(hired) visit=state;
  const areas={cardio:['有氧区','临窗跑台及椭圆机。'],weights:['力量区','自由力量器械及墙镜。'],pool:['恒温泳池','07:00 至 09:00、18:00 至 21:00 开放，橙色制服救生员值守。'],shower:['独立淋浴','由更衣区进入独立淋浴单元。']};
  root.innerHTML=`<section class="sport-station"><div class="sport-plan"><header><span>运动中心</span><b>6F</b></header><h2>运动分区</h2>
  <svg viewBox="0 0 380 306" aria-hidden="true"><defs><pattern id="sport-floor" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8l8-8" stroke="currentColor" opacity=".15"/></pattern></defs>
  <g fill="url(#sport-floor)" stroke="currentColor" stroke-width="2"><path d="M19 30h341v233H212v23h-76v-23H19Z"/><g data-space="cardio"><path d="M29 40h142v96H29Z"/><g fill="none">${[41,68,95,122].map(x=>`<rect x="${x}" y="57" width="15" height="43" rx="3"/><path d="M${x-2} 65h20"/>`).join('')}</g></g>
  <g data-space="weights"><path d="M29 158h142v93H29Z"/>${[52,92,132].map(x=>`<path d="M${x-7} 184h14m-11-7v14m8-14v14m-11 24h14m-11-7v14m8-14v14"/>`).join('')}</g>
  <g data-space="pool"><path d="M194 40h155v96H194Z"/><path d="M204 53h136v69H204z" fill="#6bafc5" opacity=".4"/><path d="M208 69h128m-128 17h128m-128 17h128" stroke-dasharray="3 3"/></g>
  <g data-space="shower"><path d="M194 158h155v93H194Z"/><path d="M202 170v66h35v-66m4 0v66h35v-66m4 0v66h35v-66m4 0v66h20v-66" fill="none"/></g></g>
  <path class="sport-route" d="M174 277v-131h97v-10m-96 11H99v-12m77 13H99v11m76-12h98v12" stroke="currentColor" fill="none" stroke-width="2.5" stroke-dasharray="3 5"/>
  </svg><div class="sport-zones" role="group" aria-label="运动楼层分区">${Object.entries(areas).map(([id,[label]])=>`<button type="button" data-area="${id}">${label}</button>`).join('')}</div><p class="sport-guide" role="status"></p>${hired?'<div class="sport-step" data-area-actions></div>':''}</div>
  <div class="sport-instruments">${hired?`<div class="sport-speed"><label for="sport-pace">跑步机配速</label><div class="sport-dial"><output>6.0</output><span>km/h</span></div><input id="sport-pace" type="range" min="2" max="16" step=".1" value="6"><p role="status" data-pace-msg></p></div>
  <div class="sport-cycle"><h3>手环与离场闸机</h3><p data-gym-schedule tabindex="-1"></p><p id="sport-help" class="sport-help" role="status"></p>
  <div class="sport-step"><button type="button" class="sport-primary" data-booking-admit hidden>刷工牌使用健身房预约</button><button type="button" class="sport-primary" data-admit hidden>刷工牌领取手环</button></div>
  <div class="sport-thermo"><label>水温 <input type="number" min="35" max="45" step="1" value="40"> ℃</label><label>计时速度 <select><option value="1">实时</option><option value="60">60 倍速</option></select></label></div>
  <div class="sport-track"><div><span>闭眼冲洗</span><output data-bath-count>00:00 / 10:00</output></div><progress max="600" value="0"></progress></div><div class="sport-track"><div><span>有效锻炼</span><output data-run-count>00:00 / 15:00</output></div><progress max="900" value="0"></progress></div>
  <div class="sport-step"><button type="button" data-phase="wash" aria-describedby="sport-help">开始闭眼冲洗</button><button type="button" data-phase="interrupt" hidden>隔间的响动</button><button type="button" data-phase="clothes" hidden>换上洁净衣物</button><button type="button" data-phase="skip" hidden>穿回原来的衣物</button><button type="button" class="sport-primary" data-phase="exercise" aria-describedby="sport-help">开始锻炼</button><button type="button" data-phase="leave" aria-describedby="sport-help">刷手环离场</button></div><p class="sport-result" role="status"></p></div>
  ${trainingDemo}
  <div class="sport-lock"><h3>更衣柜</h3><div class="sport-lockers" role="group" aria-label="更衣柜柜位">${lockerNumbers.map(n=>`<button type="button" class="sport-locker" data-locker="${n}" aria-pressed="false" disabled><span class="sport-locker-number">${lockerNumber(n)}</span><span class="sport-locker-status"></span></button>`+(n===13?'<button type="button" class="sport-ghost" aria-label="十三号柜旁的柜门轮廓" hidden>14</button>':'')).join('')}</div><p data-lock-msg role="status"></p><p data-lock-alert role="status" hidden></p><div class="sport-step" data-lock-actions></div></div>`:`<div class="sport-admit"><h3>手环入场</h3><p>实体工牌和手环限员工使用。</p><ol><li>前台换领手环</li><li>更衣区寄存</li><li>归还手环</li></ol></div><div class="sport-aqua"><h3>泳池值班</h3><dl><div><dt>水温</dt><dd>28 <small>℃</small></dd></div><div><dt>水质监测</dt><dd>正常</dd></div></dl><p data-pool-status></p></div>${trainingDemo}`}</div></section>`;
  const plan=root.querySelector('.sport-plan');
  const guide=ui.textSlot(plan.querySelector('.sport-guide'),Object.values(areas).map(([,copy])=>copy));
  function selectArea(id){
    state.area=id;plan.dataset.current=id;
    plan.querySelectorAll('[data-area]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.area===id)));
    plan.querySelectorAll('[data-space]').forEach(g=>g.classList.toggle('selected',g.dataset.space===id));
    guide.textContent=areas[id][1];
  }
  selectArea(state.area);
  const paintDemo=mountDemo(ui,state);
  if(!hired||!residence){
    plan.querySelectorAll('[data-area]').forEach(b=>b.onclick=()=>selectArea(b.dataset.area));
    paintDemo(true);
    const demoTimer=setInterval(()=>paintDemo(true),200);
    ui.onDispose(()=>clearInterval(demoTimer));
    if(hired)return;
    const pool=ui.textSlot(root.querySelector('[data-pool-status]'),CMClock.serviceOptions('gym'));
    function update(){pool.textContent=CMClock.service('gym',CMClock.now()).title;}
    update();document.addEventListener('cmclockchange',update);
    ui.onDispose(()=>document.removeEventListener('cmclockchange',update));return;
  }
  const pace=root.querySelector('#sport-pace'),speed=root.querySelector('.sport-speed');
  const resonanceWarning='检测到共振禁区配速 9.9 或 13.0。请立刻调离该数值并离开跑步机区域。';
  const notice=ui.textSlot(speed.querySelector('[data-pace-msg]'),[resonanceWarning,'配速反馈正常。']);
  const resonating=()=>state.pace===9.9||state.pace===13;
  function gauge(){
    speed.querySelector('output').textContent=state.pace.toFixed(1);
    speed.style.setProperty('--pace',((state.pace-2)/14*100)+'%');
    speed.classList.toggle('resonance',resonating());
    notice.textContent=resonating()?resonanceWarning:'配速反馈正常。';
  }
  const ghost=root.querySelector('.sport-ghost'),lockMessage=root.querySelector('[data-lock-msg]');
  const lockAlert=root.querySelector('[data-lock-alert]'),lockerButtons=[...root.querySelectorAll('[data-locker]')];
  const temp=root.querySelector('.sport-thermo input'),rateControl=root.querySelector('.sport-thermo select');
  const progress=[...root.querySelectorAll('.sport-track progress')];
  const washed='四十摄氏度闭眼冲洗已满十分钟。请换上洁净衣物。';
  const clean='已更换洁净衣物。运动达标并刷闸离场后结清本次清洗。';
  const result=root.querySelector('.sport-result');
  const msg=ui.textSlot(result,[washed,clean]);
  const buttons=Object.fromEntries([...root.querySelectorAll('[data-phase]')].map(b=>[b.dataset.phase,b]));
  const limit={wash:600,exercise:900};
  const schedule=root.querySelector('[data-gym-schedule]'),help=root.querySelector('.sport-help');
  const admit=root.querySelector('[data-admit]');
  const bookingAdmit=root.querySelector('[data-booking-admit]');
  const personnel=window.CMPersonnel;
  let booking=personnel?.bookingReady();
  const areaActions=root.querySelector('[data-area-actions]'),lockerActions=root.querySelector('[data-lock-actions]');
  const date=()=>CMClock.now();
  const shift=()=>CMClock.shift(date());
  const entered=()=>state.enteredAt!==null;
  const expired=()=>entered()&&(state.cutoffReached||+date()>=state.cutoff*1000);
  const active=()=>entered()&&!state.left&&!expired();
  const canEnter=()=>!shift().gymClosed&&(!entered()||state.left||(state.closureShown&&now()>=state.cutoff));
  const priority=()=> {
    const time=now();
    return active()&&time>=state.enteredAt&&time*1000<state.priorityUntil;
  };
  const washDone=()=>state.elapsed.wash>=limit.wash;
  const trainingDone=()=>state.elapsed.exercise>=limit.exercise;
  const needsClothes=()=>washDone()&&!state.cloth&&!state.skipClothes;
  const ready=()=>active()&&state.locker!==null&&!state.missing;
  const available=()=>ready()&&!state.phase&&!state.poolIn;
  const canWash=()=>available()&&!washDone();
  const canExercise=()=>available()&&!trainingDone()&&!needsClothes();
  const canTune=()=>ready()&&state.area==='cardio';
  const canUseLocker=()=>active()&&!state.phase&&!state.poolIn&&!state.missing;
  const tracking=()=>window.CMCaseState?.read()?.pollution.tracking;
  const context=(trigger,values)=>({trigger,host:root,date:date(),...values});
  const receipt=(id,key,trigger,values)=>residence.receipt(id,key,context(trigger,values));
  const action=(host,label,fn,key)=>residence.button(host,label,fn,key);
  let stamp,openNode;
  rateControl.value=state.rate;
  temp.value=state.temperature??40;
  pace.value=state.pace;
  gauge();

  function open(id,trigger,valid,values={}){
    if(!valid())return;
    function live(){
      return schedule.isConnected&&valid()?context(trigger,values):false;
    }
    if(residence.open(id,{...live(),liveContext:live,onClose(){openNode=null;}}))openNode=id;
  }
  function current(){
    const seconds=Math.max(0,(performance.now()-state.started)/1000);
    const beforeCutoff=Math.max(0,state.cutoff-state.startedWall);
    return Math.min(limit[state.phase],state.base+Math.min(seconds,beforeCutoff)*state.rate);
  }
  function setMessage(text){
    state.message=text;
  }
  function saveVisit(){
    const elapsed={...state.elapsed};
    if(state.phase)elapsed[state.phase]=current();
    const washing=state.phase==='wash'&&elapsed.wash<limit.wash;
    if(washing)elapsed.wash=0;
    const {demoStarted,started,startedWall,base,...saved}=state;
    try {
      sessionStorage.setItem(visitKey,JSON.stringify({...saved,phase:null,elapsed,
        trackEvent:washing?null:state.trackEvent,
        message:washing?'冲洗已中断，请重新开始。':state.phase==='exercise'?'手环已保存累计运动时间。':state.message}));
    } catch {}
  }
  function stop(){
    const phase=state.phase;
    if(!phase)return;
    state.elapsed[phase]=current();
    state.phase=null;
  }
  function interruptWash(){
    stop();
    state.elapsed.wash=0;
    state.trackEvent=null;
  }
  function pauseExercise(message){
    stop();
    setMessage(trainingDone()?'手环已记录十五分钟有效锻炼。':message);
  }
  function update(){
    paint();
    const next=[active(),priority(),shift().pool,state.phase,state.area,state.locker,state.missing,state.missingEvidence,
      state.poolIn,state.poolAlone,state.poolSite,trainingDone(),needsClothes()].join('/');
    if(next!==stamp){stamp=next;renderActions();}
  }
  function change(){
    saveVisit();
    update();
  }
  function markLeft(){
    const locker=state.locker;
    state.left=true;state.locker=null;
    setMessage('手环已归还，已从 '+lockerNumber(locker)+' 号柜取回工牌，闸机放行。');
    change();
    if(admit.getClientRects().length)admit.focus({preventScroll:true});
    else schedule.focus({preventScroll:true});
  }
  function admissionHelp(inVisit,opening) {
    if(!inVisit){
      if(opening)return state.left||state.closureShown?'可以重新刷工牌领取手环。':'请先刷工牌领取手环。';
      if(entered()&&!state.left&&expired())return '已到 21:40 离场截止时间，本次手环计时已停止。';
      if(shift().gymClearing)return '运动中心正在清场，手环暂停发放。';
      return '闭馆期间停止发放手环。06:00 开馆后可入场。';
    }
    if(state.phase==='wash')return '闭眼冲洗进行中，冲洗结束后可继续锻炼。';
    if(state.phase==='exercise')return '手环正在累计运动时间，暂停锻炼后可冲洗或刷闸。';
    if(state.poolIn)return '请先上岸，再开始锻炼或刷手环离场。';
    if(state.missing)return '闸机未检测到本人手环，手环计时与离场均暂停。';
    if(needsClothes())return '请先换上洁净衣物，再继续本次清洗流程。';
    if(trainingDone())return '有效锻炼已满 15 分钟，可以刷手环离场。';
    if(state.locker===null)return '请在下方更衣区选择一个空闲柜位，将工牌锁入柜内。';
    if(state.elapsed.exercise>0)return '手环已保存累计运动时间，可继续补足 15 分钟。';
    return '开始锻炼后，手环将累计 15 分钟有效运动时间。';
  }
  function setText(element,text){
    if(element.textContent!==text)element.textContent=text;
  }
  function paintLockers(){
    for(const button of lockerButtons){
      const number=Number(button.dataset.locker);
      const own=number===state.locker, occupied=occupiedLockers.has(number);
      button.dataset.lockerState=own?'own':occupied?'occupied':'empty';
      button.setAttribute('aria-pressed',String(own));
      button.disabled=!canUseLocker()||occupied||state.locker!==null;
      setText(button.lastElementChild,own?'本人':occupied?'已占用':'空闲');
    }
    setText(lockMessage,state.locker!==null
      ?'本人柜位：'+lockerNumber(state.locker)+' 号。归还手环时取回工牌。'
      :active()?'选择标有「空闲」的更衣柜寄存工牌。':'领取手环后可使用空闲更衣柜。');
    ghost.hidden=!active()||!shift().night;
    ghost.disabled=Boolean(state.phase)||state.poolIn;
    if(ghost.hidden)lockAlert.hidden=true;
  }
  function paint(){
    const counts=[state.elapsed.wash,state.elapsed.exercise];
    for(let i=0;i<2;i++){
      const v=Math.floor(counts[i]);
      progress[i].value=v;
      setText(progress[i].previousElementSibling.querySelector('output'),residence.duration(v)+(i?' / 15:00':' / 10:00'));
    }
    const inVisit=active(),opening=canEnter(),exercising=state.phase==='exercise';
    buttons.wash.disabled=!canWash();
    buttons.interrupt.hidden=!inVisit||state.phase!=='wash';
    buttons.exercise.disabled=!inVisit||(!exercising&&!canExercise());
    setText(buttons.exercise,exercising?'暂停锻炼':state.elapsed.exercise>0&&!trainingDone()?'继续锻炼':'开始锻炼');
    buttons.clothes.hidden=!washDone()||state.cloth||!inVisit;
    buttons.clothes.disabled=!available();
    buttons.skip.hidden=buttons.clothes.hidden||state.skipClothes;
    buttons.skip.disabled=!available();
    buttons.leave.disabled=!inVisit||!!state.phase||state.poolIn||state.missing;
    for(const button of areaButtons)button.disabled=(state.phase==='wash'||state.poolIn)&&button.dataset.area!==state.area;
    pace.disabled=!canTune();
    temp.disabled=!canWash();rateControl.disabled=!inVisit;
    admit.hidden=!opening;
    bookingAdmit.hidden=!opening||!booking;
    admit.classList.toggle('sport-primary',bookingAdmit.hidden);
    setText(admit,opening&&state.locker!==null?'取回工牌并重新领取手环':'刷工牌领取手环');
    paintLockers();
    const priorityNote=priority()?'预约的巡检跑台已保留。':'';
    setText(help,priorityNote+admissionHelp(inVisit,opening));
    setText(msg,state.message||'');
    result.hidden=!state.message;
    const time=date();
    setText(schedule,CMClock.timeLabel(time)+' · '+CMClock.service('gym',time).title);
    paintDemo(shift().gymClosed&&!inVisit);
  }
  function tick(){
    if(entered()&&!state.left&&expired()&&!state.cutoffReached){
      state.cutoffReached=true;
      if(state.phase==='wash'&&current()<limit.wash)interruptWash();
      else stop();
      setMessage('');
      saveVisit();
    }
    if(state.cutoffReached&&!state.closureShown){
      if(openNode&&document.querySelector('dialog.cm-incident-choice[open]'))window.CMIncident?.close(openNode);
      const key='GY-08:stay:'+state.enteredAt;
      if(receipt('GY-08','stay',schedule,{closedInside:true,eventKey:key,date:new Date(state.cutoff*1000)})){
        state.closureShown=true;
        saveVisit();
      }
    }
    if(state.phase){
      const phase=state.phase;
      state.elapsed[phase]=current();
      if(state.elapsed[phase]>=limit[phase]){
        stop();
        setMessage(phase==='wash'?washed:'手环已记录十五分钟有效锻炼。');
        saveVisit();
      }
    }
    update();
  }
  function begin(phase){
    state.phase=phase;
    state.started=performance.now();
    state.startedWall=now();
    state.base=state.elapsed[phase];
  }
  function startWash(){
    if(!canWash())return;
    selectArea('shower');
    if(Number(temp.value)!==40){
      update();
      receipt('GY-06','temp',buttons.wash,{wrongTemp:true});
      return;
    }
    state.trackEvent=tracking()?.eventKey??null;
    begin('wash');
    setMessage('七号隔间 · 已闭眼。水温 40℃。门外有人敲门，脚边有东西落地。');
    change();
  }
  function startExercise(){
    if(state.phase==='exercise'&&active()){
      pauseExercise('锻炼已暂停，手环保留累计运动时间。');
      change();
      return;
    }
    if(!canExercise())return;
    if(!exerciseAreas.includes(state.area))selectArea(state.exerciseArea??'cardio');
    if(state.area==='cardio'&&resonating()){
      update();
      receipt('GY-02','resonance',buttons.exercise,{resonance:true,pace:state.pace});
      return;
    }
    state.exerciseArea=state.area;
    begin('exercise');
    setMessage('手环正在累计有效锻炼时间。');
    change();
  }
  function endPool(){
    state.poolIn=false;state.poolAlone=false;
    change();
  }
  function poolControls(){
    if(state.poolIn){
      const inPool=()=>active()&&state.poolIn;
      if(!state.poolAlone){
        action(areaActions,'沿池边上岸',()=>{if(inPool())endPool();},'gym-pool-leave');
        if(shift().pool)action(areaActions,'同伴上岸，核对池内人数',()=>{
          if(!inPool()||!shift().pool)return;
          state.poolAlone=true;
          change();
        },'gym-pool-count');
      } else {
        action(areaActions,'扶墙核对近侧上岸路线',trigger=>open('GY-04',trigger,()=>inPool()&&state.poolAlone,{
          poolAlone:true,complete(key){if(key==='edge')endPool();}
        }),'gym-pool-edge');
      }
      action(areaActions,'近侧扶手下有牵拉感',trigger=>open('GY-05',trigger,inPool,{
        poolIn:true,complete(key){if(key==='go')endPool();}
      }),'gym-pool-pull');
      guide.textContent=!shift().pool?'泳池开放时段已结束，请沿近侧池边上岸。'
        :state.poolAlone?'两名同伴离开。池内员工 1 人，近侧扶手仍可用。':'橙色制服救生员值守。池内还有两名员工。';
      return;
    }
    const guards={orange:'橙色制服',dark:'深色制服',none:'无人值守'};
    const cycle={orange:'dark',dark:'none',none:'orange'};
    guide.textContent=(shift().pool?'开放窗口内。':'开放牌已熄灭，泳道封闭。')+'本侧：'+guards[state.poolSite]+' · 池内员工 '+(state.poolSite==='orange'&&shift().pool?2:0)+' 人。';
    if(shift().pool)action(areaActions,'沿池边核对下一处值守岗',()=>{
      if(!available()||!shift().pool)return;
      state.poolSite=cycle[state.poolSite];
      change();
    },'gym-pool-guard');
    action(areaActions,'从当前梯口下水',trigger=>{
      if(!available())return;
      if(!shift().pool)return receipt('GY-04','closed',trigger);
      if(state.poolSite!=='orange')return receipt('GY-04',state.poolSite,trigger,{lifeguard:state.poolSite});
      state.poolIn=true;
      change();
    },'gym-pool-enter');
  }
  function renderActions(){
    const focused=document.activeElement?.dataset.cmCaseFocus;
    areaActions.replaceChildren();
    lockerActions.replaceChildren();
    selectArea(state.area);
    if(active()){
      if(canUseLocker()&&state.locker===null)action(lockerActions,'不锁工牌就开始锻炼',trigger=>{
        if(canUseLocker()&&state.locker===null)receipt('GY-01','card',trigger);
      },'gym-bypass-card');
      if(state.missing){
        action(lockerActions,'到前台申请补办手环',trigger=>{
          if(active()&&state.missing)receipt('GY-01','desk',trigger,{wristMissing:true});
        },'gym-wrist-desk');
      } else if(!state.phase&&!state.poolIn){
        action(lockerActions,'查看空置的手环托槽',trigger=>{
          if(!active()||state.phase||state.poolIn)return;
          receipt('GY-01','missing',trigger,{
            complete(){state.missingEvidence=true;change();},
            restore(){
              return root.querySelector('[data-cm-case-focus="gym-wrist-check"]');
            }
          });
        },'gym-wrist-check');
        if(state.missingEvidence)action(lockerActions,'核实手环确已缺失',()=>{
          if(!active()||state.phase||state.poolIn)return;
          state.missing=true;
          change();
        },'gym-wrist-confirm');
      }
      if(ready()&&state.phase!=='wash')renderAreaActions();
    }
    if(focused)root.querySelector('[data-cm-case-focus="'+focused+'"]')?.focus({preventScroll:true});
  }
  function renderAreaActions(){
    if(state.area==='cardio'&&!priority())action(areaActions,'核对玻璃倒影与跑带',trigger=>{
      const atTreadmill=()=>ready()&&!priority()&&state.area==='cardio'&&!state.poolIn&&state.phase!=='wash';
      const running=()=>state.phase==='exercise'&&state.exerciseArea==='cardio';
      if(!atTreadmill())return;
      const values={get running(){return running();},complete(key){
        if(key!=='change')return;
        if(running())pauseExercise('跑台已停机，手环保留累计运动时间。');
        selectArea('weights');
        change();
      }};
      open('GY-02',trigger,atTreadmill,values);
    },'gym-treadmill-glass');
    if(state.area==='weights'){
      guide.textContent='器械旁两人。墙镜里有三道站立的轮廓。';
      action(areaActions,'查看力量区墙镜',trigger=>open('GY-03',trigger,()=>ready()&&state.area==='weights'&&state.phase!=='wash',{
        complete(key){
          if(key!=='exit')return;
          if(state.phase==='exercise')pauseExercise('已离开墙镜，手环保留累计运动时间。');
          selectArea('cardio');
          change();
        }
      }),'gym-weight-mirror');
    }
    if(state.area==='pool'&&!state.phase)poolControls();
  }

  function enter(entry, reservation) {
    const closing=new Date(entry);
    closing.setHours(21,40,0,0);
    const enteredAt=entry.getTime()/1000;
    Object.assign(state,newVisit(owner),{enteredAt,cutoff:closing.getTime()/1000,
      rate:state.rate,pace:state.pace,temperature:state.temperature,exerciseArea:null,
      cutoffReached:false,closureShown:false,missingEvidence:false,skipClothes:false,
      priorityUntil:reservation?.end??null});
    selectArea(state.area);
    setMessage(reservation?'已核销健身房预约，手环入场记录已建立。':'手环入场记录已建立。');
    change();
    lockerButtons.find(button=>!button.disabled)?.focus();
  }
  admit.onclick=()=>{
    if(!canEnter())return tick();
    enter(date());
  };
  bookingAdmit.onclick=()=>{
    personnel?.useBooking(()=>bookingAdmit.isConnected&&canEnter(),(reservation,entry)=>enter(entry,reservation));
  };
  lockerButtons.forEach(button=>button.onclick=()=>{
    const number=Number(button.dataset.locker);
    if(!canUseLocker()||state.locker!==null||occupiedLockers.has(number))return;
    state.locker=number;
    setMessage('工牌已锁入 '+lockerNumber(number)+' 号更衣柜。');
    change();
    buttons.exercise.focus({preventScroll:true});
  });
  const revealGhost=()=>{
    if(ghost.hidden)return;
    setText(lockAlert,'十四号柜出现。请勿窥视或触碰。');
    lockAlert.hidden=false;
  };
  ghost.onpointerenter=revealGhost;
  ghost.onfocus=revealGhost;
  ghost.onclick=()=>{
    revealGhost();
    open('GY-07',ghost,()=>active()&&shift().night&&!state.phase&&!state.poolIn);
  };
  const areaButtons=[...plan.querySelectorAll('[data-area]')];
  areaButtons.forEach(button=>button.onclick=()=>{
    const area=button.dataset.area;
    if(area===state.area||state.phase==='wash'||state.poolIn)return;
    if(state.phase==='exercise')pauseExercise('已切换分区，手环保留累计运动时间。');
    selectArea(area);
    change();
  });
  pace.oninput=()=>{
    if(!canTune())return;
    state.pace=Number(pace.value);
    gauge();
    if(state.phase==='exercise'&&resonating())pauseExercise('跑台已停机，手环保留累计运动时间。');
    change();
  };
  pace.onchange=()=>{
    if(canTune()&&resonating())receipt('GY-02','resonance',pace,{resonance:true,pace:state.pace});
  };
  temp.onchange=()=>{
    state.temperature=Number(temp.value);
    saveVisit();
  };
  rateControl.onchange=()=>{
    if(!active())return tick();
    if(state.phase){
      const nowElapsed=current();
      state.base=nowElapsed;
      state.started=performance.now();
      state.startedWall=now();
    }
    state.rate=Number(rateControl.value);
    tick();
    saveVisit();
  };
  buttons.wash.onclick=startWash;
  buttons.exercise.onclick=startExercise;
  buttons.interrupt.onclick=()=>{
    const washing=()=>active()&&state.phase==='wash'&&current()<limit.wash;
    let before;
    const startedAt=state.enteredAt;
    open('GY-06',buttons.interrupt,washing,{
      washing:true,
      complete(){
        before={elapsed:current(),trackEvent:state.trackEvent};
        interruptWash();
        setMessage('连续冲洗已中止，计时重新归零。');
        change();
      },
      restore(){
        if(!before||!active()||state.enteredAt!==startedAt||state.phase)return;
        state.elapsed.wash=before.elapsed;
        state.trackEvent=before.trackEvent;
        begin('wash');
        setMessage('七号隔间 · 已闭眼。水温 40℃。水声仍在。');
        change();
        return schedule.isConnected?buttons.interrupt:root.querySelector('[data-phase="interrupt"]');
      }
    });
  };
  buttons.clothes.onclick=()=>{
    if(!available()||!washDone()||state.cloth)return;
    state.cloth=true;state.skipClothes=false;
    setMessage(clean);
    change();
  };
  function skipClothes(trigger){
    if(!available()||!needsClothes())return;
    receipt('GY-06','clothes',trigger,{unclothed:true,complete(){
      if(!active())return;
      state.skipClothes=true;
      change();
    }});
  }
  buttons.skip.onclick=()=>skipClothes(buttons.skip);
  buttons.leave.onclick=()=>{
    if(!active())return tick();
    if(state.poolIn||state.phase||state.missing)return;
    if(!trainingDone())return receipt('GY-01','short',buttons.leave);
    if(state.locker===null)return receipt('GY-01','card',buttons.leave);
    if(needsClothes())return skipClothes(buttons.leave);
    if(state.cloth&&washDone()&&state.trackEvent&&tracking()?.eventKey===state.trackEvent){
      return receipt('GY-06','done',buttons.leave,{clearReady:true,clearEvent:state.trackEvent,
        eventKey:'GY-06:clear:'+state.trackEvent,complete:markLeft});
    }
    return receipt('GY-08','exit',buttons.leave,{exitReady:true,complete:markLeft});
  };

  function pagehide(){
    if(state.phase==='exercise')pauseExercise('手环已保存累计运动时间。');
    if(state.phase==='wash'){
      if(current()>=limit.wash){
        stop();
        setMessage(washed);
      } else {
        interruptWash();
        setMessage('冲洗已中断，请重新开始。');
      }
    }
    saveVisit();
  }
  function syncBooking(){
    booking=personnel?.bookingReady();
    bookingAdmit.hidden=!canEnter()||!booking;
  }
  function clockChange(){
    syncBooking();
    tick();
  }
  tick();
  const interval=setInterval(tick,200);
  document.addEventListener('cmclockchange',clockChange);
  document.addEventListener('cmcasestatechange',syncBooking);
  persistOnPageHide=pagehide;
  ui.onDispose(()=>{
    clearInterval(interval);
    document.removeEventListener('cmclockchange',clockChange);
    document.removeEventListener('cmcasestatechange',syncBooking);
    persistOnPageHide=null;
    if(openNode&&document.querySelector('dialog.cm-incident-choice[open]'))window.CMIncident?.close(openNode);
  });
};
})();
