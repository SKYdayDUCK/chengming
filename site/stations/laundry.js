(() => {
let visit;
(window.CMStations ||= {}).laundry = function (ui) {
  const {root,hired} = ui;
  const residence=window.CMResidence;
  const now=()=>CMClock.now().getTime()/1000;
  const midnight=date=>{const next=new Date(date);next.setHours(24,0,0,0);return next.getTime()/1000;};
  const currentDay=date=>{const start=new Date(date);start.setHours(0,0,0,0);return start.getTime()/1000;};
  const machines=[
    {program:'标准洗', temp:30, duration:0}, {program:'轻柔洗',temp:30,duration:0},
    {program:'标准洗',temp:40,duration:16}, {program:'低温烘干',temp:45,duration:8},
    {program:'漂洗',temp:25,duration:0}, {program:'低温烘干',temp:45,duration:0}
  ];
  const owner=CMEmployee.owner?.() ?? CMEmployee.read().name;
  if(!hired||visit?.owner!==owner) visit=null;
  const seed=now();
  const state=visit||{owner,current:0,reported:false,reached:false,entered:seed,inside:true,
    batches:machines.map(m=>m.duration?{start:seed,finish:seed+m.duration*60, expires:CMClock.shift(CMClock.now()).lightsOut?currentDay(CMClock.now()):midnight(CMClock.now())}:null)};
  if(hired) visit=state;
  let foamInspection=false;
  root.innerHTML=`<section class="wash-rack"><header class="wash-rail"><div><span>宿舍洗护设备</span><h2>${hired?'设备运行台账':'自助洗烘机位'}</h2></div>${hired?'<div class="wash-clock"><span>单次停留剩余</span><output>15:00</output><progress max="900" value="900"></progress></div>':''}</header><div class="wash-field">
  ${machines.map((m,i)=>`<button type="button" class="wash-unit" data-unit="${i}" aria-label="${i+1} 号机，${m.program}" aria-pressed="false"><span class="wash-top"><b>${String(i+1).padStart(2,'0')}</b><i></i></span><span class="wash-rim"><span class="wash-glass"><i></i></span></span><span class="wash-strip"><span>${m.program}</span><strong></strong></span></button>`).join('')}
  </div><div class="wash-console"><div><b data-machine></b><p data-mode></p></div><div class="wash-actions"></div></div><p class="wash-alert" role="status"></p><p class="wash-cutoff"></p>${hired?'<div class="wash-actions" data-door></div>':''}</section>`;
  const units=[...root.querySelectorAll('.wash-unit')],actions=root.querySelector('.wash-actions');
  const faultNotes=['二号机门锁未闭合。','故障报修工单已提交。请紧闭洗衣房房门并在十五分钟时限内离开本区域。','严禁伸手取回合不上门机器内的衣物。请立即撤离并点击上报报修，否则极易触发筒内高危事故。'];
  const noteElement=root.querySelector('.wash-alert');
  const note=ui.textSlot(noteElement,['本机待用。','当前时段暂停启动新程序。','本程序剩余 16 分钟。',...(hired?faultNotes:[])]);
  const cutoffNotes=['23:30 后锁定新程序，请于零时前取回在洗衣物。','零时已过，逾期衣物作废。',hired?'逾期衣物作废时间　00:00':'23:30 后暂停启动新程序。'];
  const cutoff=ui.textSlot(root.querySelector('.wash-cutoff'),cutoffNotes);
  const unitReadouts=units.map((unit,i)=>ui.textSlot(unit.querySelector('strong'),hired&&i===1?['已报修','门锁未闭']:['空闲',...(machines[i].duration?[machines[i].duration+' min']:[])]));
  const mode=ui.textSlot(root.querySelector('[data-mode]'),machines.map(m=>m.program+' · '+m.temp+'°C'));
  const door=root.querySelector('[data-door]');
  const batch=i=>state.batches[i];
  const ownBatch=i=>batch(i)?.owner===owner;
  const isExpired=i=>i!==3&&Boolean(batch(i)&&now()>=batch(i).expires);
  const activeDuration=i=>isExpired(i)?0:Math.max(0,Math.ceil(((batch(i)?.finish??seed)-now())/60));
  function phase(){
    const d=CMClock.now(), m=d.getHours()*60+d.getMinutes();
    return m<360?'overnight':m>=1410?'curfew':'day';
  }
  function updateAudio(stage=phase()) {
    const machineFault=state.current===1&&!state.reported&&(ui.night||state.reached);
    const foamInside=state.inside&&stage==='overnight';
    ui.setAudioTrack(hired&&(foamInspection||foamInside||(state.inside&&machineFault))?8:0);
  }
  const action=(label,fn,key,host=actions)=>residence.button(host,label,fn,key);
  const context=(trigger,values)=>({trigger,host:root,...values});
  function receipt(id,key,trigger,values) {return residence?.receipt(id,key,context(trigger,values));}
  function choice(id,label,values,host) {
    action(label,trigger=>residence.open(id,context(trigger,values())),id,host);
  }
  function act(id,key,label,values=()=>({}),host) {
    action(label,trigger=>receipt(id,key,trigger,values()),id+'-'+key,host);
  }
  function exit() {state.inside=false;state.reached=false;render();}
  function start(i) {
    const date=CMClock.now(), started=date.getTime()/1000;
    state.batches[i]={owner,start:started,finish:started+16*60,expires:midnight(date)};render();
  }
  function expiredReceipt(i,trigger,present) {
    return receipt('LW-02','expire',trigger,{present,expired:true,eventKey:'LW-02:expire:'+i+':'+batch(i).expires});
  }
  function machineControls(stage,i) {
    if(!state.inside) return;
    if(i===1) {
      if(state.reached) choice('LW-01','处理伸出机窗的袖口',()=>({reached:true,complete(key){
        if(key==='report'){state.reported=true;state.reached=false;render();}
        if(key==='break') render();
      }}));
      else if(!state.reported) {
        act('LW-01','report','立即上报停用',()=>({complete(){state.reported=true;render();}}));
        act('LW-01','start','绕过门扣启动');
        action('伸手取回筒内衣物',()=>{state.reached=true;render();},'laundry-reach');
      }
      return;
    }
    if(i===3) {
      choice('LW-04','查看烘干机视窗与转速',()=>({complete(key){if(key==='report')exit();}}));
      return;
    }
    if(isExpired(i)) {
      if(ownBatch(i)) action('查看本批次失效记录',trigger=>expiredReceipt(i,trigger,true),'laundry-expired');
      if(stage!=='overnight') act('LW-02','next','拉开机门取前一日衣物',()=>({expired:true}));
      return;
    }
    if(batch(i)) {
      act('LW-02','collect','取走本批次衣物',()=>({loaded:true,eventKey:'LW-02:collect:'+i+':'+batch(i).start,complete(){state.batches[i]=null;render();}}));
      return;
    }
    if(stage!=='day') act('LW-02','late','提交新程序');
    else choice('LW-03','检查衣袋并启动本机',()=>({episode:i+':'+Math.round(now()*1000),complete(key){if(key==='clear'||key==='cash')start(i);}}));
  }
  function doorControls(stage) {
    if(!state.inside) {
      action('从亮灯门口重新进入',()=>{state.entered=now();state.inside=true;render();},'laundry-door-enter',door);
    } else {
      act('LW-06','sit','倚靠机身',()=>({eventKey:'LW-06:sit:'+state.entered}),door);
      if(now()-state.entered>=900) {
        act('LW-06','overtime','查看暂避记录',()=>({overdue:true,eventKey:'LW-06:overtime:'+state.entered}),door);
        action('退出并关门',exit,'laundry-door-exit',door);
      } else act('LW-06','finish','结束暂避并关门',()=>({complete:exit}),door);
    }
    if(stage==='overnight') action('查看门槛与泡沫',trigger=>{
      const opened=residence.open('LW-05',context(trigger,{
        inside:state.inside,
        complete(key){
          if(key==='exit')exit();
          if(key==='step')render();
        },
        onClose(){foamInspection=false;updateAudio();}
      }));
      if(opened){foamInspection=true;updateAudio();}
    },'LW-05',door);
    if(window.CMCaseState?.read()?.pollution.tracking) {
      const link=document.createElement('a');link.href='gym.html';link.textContent='退出并前往 6F 健身房';door.append(link);
    }
  }
  function render(){
    const stage=phase();
    units.forEach((unit,i)=>{
      const fault=hired&&i===1;
      const left=activeDuration(i);
      unitReadouts[i].textContent=fault?(state.reported?'已报修':'门锁未闭'):isExpired(i)?'批次已失效':left?left+' min':batch(i)?'待取衣':'空闲';
      unit.classList.toggle('running',!!left);
      unit.toggleAttribute('data-wash-engaged',hired&&state.inside&&ownBatch(i)&&!!left);
      unit.classList.toggle('wash-fault',fault&&!state.reported);
      unit.setAttribute('aria-pressed',String(i===state.current));
    });
    const i=state.current,m=machines[i];
    updateAudio(stage);
    root.querySelector('[data-machine]').textContent=String(i+1).padStart(2,'0')+' 号机';
    mode.textContent=m.program+' · '+m.temp+'°C';
    noteElement.classList.toggle('danger',state.reached&&i===1);
    if(hired&&i===1){
      note.textContent=state.reached?'深蓝袖口逆着筒壁移向门缝。门扣仍断开，锁止灯显示闭合。':faultNotes[state.reported?1:0];
    }else if(hired&&i===3){
      note.textContent='四号机转速下降，撞击声加快，视窗里灰绿光带没有转动。';
    }else if(isExpired(i)){
      note.textContent='衣物标签日期不符。本批次已超过零点取衣期限。';
    }else if(activeDuration(i)){
      note.textContent='本程序剩余 '+activeDuration(i)+' 分钟。';
    }else{
      note.textContent=stage==='day'?'本机待用。': '当前时段暂停启动新程序。';
    }
    cutoff.textContent=cutoffNotes[stage==='curfew'?0:hired&&stage==='overnight'?1:2];
    if(hired&&residence) {actions.replaceChildren();door.replaceChildren();machineControls(stage,i);doorControls(stage);}
  }
  function select(i){if(i!==state.current){state.current=i;render();}}
  units.forEach((u,i)=>{
    u.onclick=()=>select(i);
    if(i===1&&hired){u.onpointerenter=()=>select(i);u.onfocus=()=>select(i);}
  });
  const clockEl=root.querySelector('.wash-clock output'),bar=root.querySelector('.wash-clock progress');
  let stamp;
  const settled=new Set();
  function tick(){
    const elapsed=Math.max(0,Math.floor(now()-state.entered));
    if(clockEl){
      const remain=Math.max(0,900-elapsed);
      clockEl.textContent=state.inside?(residence?.duration(remain)??'15:00'):'已退出';bar.value=state.inside?remain:0;
      clockEl.parentElement.classList.toggle('elapsed',state.inside&&!remain);
      const due='LW-06:overtime:'+state.entered;
      if(state.inside&&!remain&&!settled.has(due)&&receipt('LW-06','overtime',null,{present:false,overdue:true,eventKey:due})) settled.add(due);
      for(let i=0;i<machines.length;i++) {
        if(!ownBatch(i)||!isExpired(i))continue;
        const key=i+':'+batch(i).expires;
        if(!settled.has(key)&&expiredReceipt(i,null,false))settled.add(key);
      }
    }
    const next=[phase(),elapsed>=900,...machines.map((m,i)=>isExpired(i)?'expired':activeDuration(i))].join('/');
    if(next!==stamp){stamp=next;render();}
  }
  render();tick();
  const interval=setInterval(tick,1000);
  document.addEventListener('cmclockchange',tick);
  ui.onDispose(()=>{clearInterval(interval);document.removeEventListener('cmclockchange',tick);});
};
})();
