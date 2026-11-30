window.CMStations ||= {};
window.CMStations.store = function (ui) {
  const {root,hired,night} = ui;
  const stock = {
    office:[['备用工服','按尺码分放','S / M / L / XL','folds'],['办公外设','行政备品','键盘 / 鼠标 / 转接线','boxes'],['日常文具','按盒领用','订书钉 / 便签 / 文件夹','folders']],
    residence:[['换洗床品','按套领用','床单 / 被套 / 枕套','folds'],['日用品','住宿服务','衣架 / 晾衣夹 / 洗衣袋','boxes'],['待领物品','失物登记','所属楼层登记后核领','folders']]
  };
  const ledgerPages=[
    ['当日领用','09:16','工服 M 码','当班登记','工服一件，领用联存门口登记簿。'],
    ['前一页','15:04—15:11','订书钉一盒','两人签名','昨日下午，两名同事连续七分钟滞留库内领取同一盒订书钉。'],
    ['前两页','15:12','深色污渍工服','换领登记','紧随其后登记换衣的员工刚好超出十五分钟时限。']
  ];
  root.innerHTML=`<section class="sr-depot ${hired?'sr-staff':''}">
    <header><span>FLOOR SUPPLY</span><span>行政资产组　·　物资领用</span></header>
    <div class="sr-main"><div class="sr-inventory"><div class="sr-tabs"><button type="button" data-area="office">办公层库房</button><button type="button" data-area="residence">宿舍层库房</button></div>
      <h2 data-department></h2><div class="sr-aisle"><div class="sr-rack" aria-label="物资货架"></div>${night?'<button type="button" class="sr-glass" data-mirror aria-label="查看货架尽头的镜面"></button>':''}</div>
      <div class="sr-stockline" role="status"><b data-code></b><span data-contents></span></div>
    </div><aside class="sr-desk"><div class="sr-holes" aria-hidden="true"><i></i><i></i></div>
      <span class="sr-tag">ADMINISTRATION / ISSUE</span><h3>物资领用登记</h3>
      ${hired?`<div class="sr-meters"><div><small>当前人数</small><b data-people>1 / 2</b></div><div><small>单次停留</small><b data-clock>08:00</b></div><div data-uniform-meter hidden><small>换衣余时</small><b data-uniform-time></b></div></div>
      <button type="button" class="sr-entry">登记入库</button><p data-attendance aria-live="polite">登记簿在门外。</p><p data-door-state></p>`:`<ol class="sr-process"><li>选取所属楼层</li><li>核对品类与规格</li><li>门口实名登记</li></ol><p>请亲笔填写工号、用途及领用数量。</p>`}
    </aside></div>
    ${hired?`<div class="sr-drawers"><section class="sr-ledger"><div class="sr-ledgerhead"><h3>门口登记簿</h3><div><button type="button" data-page="-1" aria-label="向前翻一页">←</button><button type="button" data-page="1" aria-label="向后翻一页">→</button></div></div>
      <div class="sr-ledgerpage" aria-live="polite"><small data-leaf></small><strong data-item></strong><p data-hand></p></div></section>
      <section class="sr-old"><span>封存货位　/　03</span><h3>封存旧批次</h3><div><button type="button" data-file="old">批次 2021.04</button></div><p data-file-state aria-live="polite">箱底有一圈褪去颜色的水印。</p></section></div>
      ${night?'<div class="sr-mirror"><button type="button" data-mirror>查看货架尽头</button><p data-reflect role="status"></p><button type="button" data-adjacent hidden>退出本层并转往邻层库房</button></div>':''}`:''}
    </section>`;
  const depot=root.querySelector('.sr-depot');
  const find=selector=>depot.querySelector(selector);
  const contents=ui.textSlot(find('[data-contents]'),Object.values(stock).flat().map(([,,text])=>text));
  const leafDetails=([date,time,item,note,hand])=>[date+'　'+time,item+'　/　'+note,hand];
  const pages=hired?['[data-leaf]','[data-item]','[data-hand]'].map((selector,i)=>ui.textSlot(find(selector),ledgerPages.map(leaf=>leafDetails(leaf)[i]))):null;
  const attendance=hired?find('[data-attendance]'):null;
  const fileRecord='2021 年 4 月，原核心研究院。封箱胶带完好未拆，已按规程原样归位。';
  const file=hired?ui.textSlot(find('[data-file-state]'),[fileRecord,'箱底有一圈褪去颜色的水印。']):null;
  const mirrorWarning='检测到货架尽头存在非在册落地镜。严禁在此更衣，请立刻退出并前往邻层库房。';
  const mirrorStatus=night?find('[data-reflect]'):null;
  let area=location.hash==='#residence'?'residence':'office', slot=0, page=0;
  let enteredAt=null, adjacent=location.hash==='#adjacent', doorReleased=false, uniformStep=0;
  let enteredClock=0, frozenClock=null;
  let uniformOwner=null;
  const stayDuration=480;
  const state=()=>window.CMCaseState?.read();
  const stain=()=>state()?.pollution.stain;
  const outsideFull=()=>!adjacent && !doorReleased && (night || area==='residence');
  const hasMirror=()=>night && !adjacent;
  let mirrorRevealed=false, mirrorChoice=false;
  const elapsed=()=>enteredAt===null?0:((frozenClock ?? performance.now())-enteredClock)/1000;
  const remaining=()=>Math.max(0,Math.ceil(stayDuration-elapsed()));
  const uniformTime=()=>Math.max(0,Math.ceil(((stain()?.deadline ?? 0)-ui.date.getTime())/1000));
  const uniformExpiry=()=>Boolean(state()?.events['G13:expiry:'+stain()?.eventKey]);
  const doorVisitor=()=>enteredAt!==null && !night && elapsed()>=15 && elapsed()<30;
  const dark=()=>enteredAt!==null && night && !hasMirror() && elapsed()>=30;
  const timeText = seconds => String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  const entry=find('.sr-entry');
  function renderStock() {
    const items=stock[area];
    find('[data-department]').textContent=area==='residence'?'宿舍层物资':'办公层物资';
    depot.querySelectorAll('[data-area]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.area===area)));
    find('.sr-rack').innerHTML=items.map(([title,subtitle,,material],i)=>
      '<button type="button" class="sr-bin" data-slot="'+i+'" aria-pressed="'+(i===slot)+'"><span class="sr-shelf '+material+'" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sr-bin-title"><small>0'+(i+1)+'</small><b>'+title+'</b></span><span>'+subtitle+'</span></button>'
    ).join('');
    depot.querySelectorAll('.sr-bin').forEach((bin,i)=>{
      const alternatives=Object.values(stock).map(items=>items[i]);
      ui.textSlot(bin.querySelector('.sr-bin-title b'),alternatives.map(([title])=>title));
      ui.textSlot(bin.lastElementChild,alternatives.map(([,subtitle])=>subtitle));
    });
    stockReadout();
  }
  function stockReadout(){
    find('[data-code]').textContent=(area==='office'?'OF':'RS')+'—0'+(slot+1);
    contents.textContent=stock[area][slot][2];
    depot.querySelectorAll('[data-slot]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.slot)===slot)));
  }
  function readLedger(){
    const details=leafDetails(ledgerPages[page]);
    pages.forEach((field,i)=>field.textContent=details[i]);
    depot.querySelectorAll('[data-page]').forEach(b=>b.disabled=page+Number(b.dataset.page)<0 || page+Number(b.dataset.page)>=ledgerPages.length);
  }
  function clock(){
    if(!hired)return;
    const blocked=enteredAt===null&&outsideFull()||doorVisitor();
    ui.setAudioTrack(blocked||dark()||mirrorRevealed||mirrorChoice?8:0);
    const seconds=remaining();
    const mark=stain();
    if (uniformOwner!==mark?.eventKey) {
      uniformOwner=mark?.eventKey;
      uniformStep=0;
    }
    const setReadout=(selector,value) => {
      const el=find(selector);
      if (el.textContent!==value) el.textContent=value;
    };
    setReadout('[data-clock]',timeText(seconds));
    setReadout('[data-people]',enteredAt!==null || outsideFull()?'2 / 2':'1 / 2');
    const entryLabel=enteredAt===null?'登记入库':'登记出库';
    if (entry.textContent!==entryLabel) entry.textContent=entryLabel;
    depot.classList.toggle('sr-expired',seconds===0);
    depot.toggleAttribute('data-sensor-dark',dark());
    depot.toggleAttribute('data-door-visitor',doorVisitor());
    depot.toggleAttribute('data-uniform-expired',Boolean(mark) && uniformTime()===0);
    const doorState=!seconds ? '八分钟已到。请登记超时并出库。' :
      dark() ? '感应灯无故熄灭。' :
      doorVisitor() ? '门外有未刷卡人员驻留。' :
      outsideFull() ? '库内已满两人，请在门外等候。' : '';
    setReadout('[data-door-state]',doorState);
    find('[data-uniform-meter]').hidden=!mark;
    if (mark) setReadout('[data-uniform-time]',timeText(uniformTime()));
  }
  function freezeVisit(event){
    if(enteredAt===null || !event.detail.id.startsWith('SR-'))return;
    const now=performance.now();
    if(event.detail.active)frozenClock=now;
    else if(frozenClock!==null){
      enteredClock+=now-frozenClock;
      frozenClock=null;
    }
    clock();
  }
  function changeFloor(){
    const next=location.hash==='#residence'?'residence':'office';
    const nextAdjacent=location.hash==='#adjacent';
    if(next===area && nextAdjacent===adjacent)return;
    area=next;adjacent=nextAdjacent;slot=0;doorReleased=false;mirrorRevealed=false;renderStock();
    if(hired){
      enteredAt=null;
      clock();
      attendance.textContent='登记簿在门外。';
      depot.classList.toggle('sr-next-floor',adjacent);
    }
  }
  function addLedgerEntry() {
    const identity=window.CMEmployee.read();
    const date=ui.date;
    ledgerPages[0]=['当日领用',window.CMClock.timeLabel(date),stock[area][slot][0],identity.name+' / 000000','物件、经手员工与领用时刻已存入门口登记簿。'];
    page=0;readLedger();
  }
  function transfer(mirror, previousExpiry) {
    const mark=stain();
    const deduct=mirror && mark && (!previousExpiry || previousExpiry==='G13:expiry:'+mark.eventKey);
    if (deduct) {
      window.CMCaseState.apply('SR-06:travel:'+mark.eventKey,{
        title:'邻层库房转移',location:'楼层库房',stainTravelMs:90000,stainEvent:mark.eventKey
      });
    }
    history.replaceState(history.state,'',location.pathname+location.search+'#adjacent');
    changeFloor();
    depot.classList.remove('sr-reflection');
    attendance.textContent=deduct ? '已到邻层，跨层扣减 90 秒计入原时限。请按原余时登记。' : '已抵达邻层，等候登记。';
    if (mirrorStatus) mirrorStatus.textContent='已到邻层。三组货架、四枚衣帽钩。';
    depot.querySelectorAll('[data-mirror]').forEach(button=>button.disabled=true);
    if (find('[data-adjacent]')) find('[data-adjacent]').hidden=true;
  }
  function perform(command, receipt) {
    switch (command) {
      case 'readLedger':
        page=1;readLedger();
        break;
      case 'registerStock':
        if (enteredAt===null && !outsideFull()) {
          enteredAt=ui.date.getTime();
          enteredClock=performance.now();
          frozenClock=null;
        }
        addLedgerEntry();
        if (hasMirror()) {
          perform('readMirror');
          attendance.textContent='门槛内发现落地镜，请查看邻层转移联。';
        } else attendance.textContent='姓名、工号、物件及时间已登记。';
        break;
      case 'leaveStore':
        enteredAt=null;
        mirrorRevealed=false;
        attendance.textContent='出库时间已登记，库门已关闭。';
        break;
      case 'readOldStock':
        file.textContent=fileRecord;
        find('[data-file]').setAttribute('aria-pressed','true');
        break;
      case 'waitStock':
        doorReleased=true;
        attendance.textContent='一人已经出库，请按序登记入库。';
        break;
      case 'transferStock':
        transfer(false);
        break;
      case 'readMirror':
        mirrorRevealed=true;
        depot.classList.add('sr-reflection');
        mirrorStatus.textContent=mirrorWarning;
        find('[data-adjacent]').hidden=false;
        break;
      case 'transferMirror':
        transfer(true,receipt?.eventKey?.startsWith('G13:expiry:') ? receipt.eventKey : null);
        break;
      case 'changeUniform':
        uniformOwner=stain()?.eventKey;
        uniformStep=1;
        attendance.textContent='已换上备用工服，旧工服待装袋。';
        break;
      case 'bagUniform':
        uniformStep=2;
        attendance.textContent='旧工服已进入底层黑袋，袋口仍敞开。';
        break;
      case 'tieUniform':
        uniformStep=3;
        attendance.textContent='黑袋袋口已系紧。';
        break;
      case 'disposeUniform':
        uniformStep=0;
        attendance.textContent='红箱回收完成，换衣登记已核销。';
        break;
      case 'ackUniformExpiry':
        attendance.textContent='换衣总时限用尽，超时联已核对。';
        break;
    }
    clock();
    window.CMScene.refresh();
  }
  root.logisticsContext=trigger=>({
    room:'store',night,trigger,
    liveContext:()=>trigger?.isConnected && root.logisticsContext(trigger),
    host:trigger?.closest('.sr-desk, .sr-ledger, .sr-old, .sr-mirror, .sr-aisle, .sr-inventory') || depot,
    station:{
      get inside(){return enteredAt!==null;},
      get entryKey(){return enteredAt;},
      get full(){return enteredAt===null && outsideFull();},
      get expired(){return remaining()===0;},
      get dark(){return dark();},
      get visitorAtDoor(){return doorVisitor();},
      get mirror(){return hasMirror();},
      get stain(){return stain();},
      get hasStain(){return Boolean(stain());},
      get uniformStep(){return uniformStep;},
      get changeRemaining(){return uniformTime();},
      get uniformExpiryFiled(){return uniformExpiry();},
      perform
    }
  });
  renderStock();
  if(adjacent)depot.classList.add('sr-next-floor');
  window.addEventListener('hashchange',changeFloor);
  ui.onDispose(()=>{
    window.removeEventListener('hashchange',changeFloor);
    document.removeEventListener('cmcasefreeze',freezeVisit);
    delete root.logisticsContext;
  });
  if(hired){
    readLedger();clock();
    document.addEventListener('cmcasefreeze',freezeVisit);
    const timer=setInterval(clock,500);
    ui.onDispose(()=>clearInterval(timer));
  }
  depot.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b || b.disabled)return;
    if(b.dataset.area && (b.dataset.area!==area || adjacent)){
      history.pushState(null,'',location.pathname+location.search+(b.dataset.area==='residence'?'#residence':'#office'));
      changeFloor();
    }
    if(b.hasAttribute('data-slot')){slot=Number(b.dataset.slot);stockReadout();}
    if(!hired)return;
    const ctx=root.logisticsContext(b);
    if(b===entry && enteredAt===null){
      if(outsideFull())window.CMIncident.open('SR-05',ctx);
      else window.CMIncident.resolve('SR-01','以本人姓名和工号如实登记领用',ctx);
    } else if(b===entry) {
      if(doorVisitor() && remaining()>0)window.CMIncident.open('SR-05',ctx);
      else if(dark() || !remaining())window.CMIncident.open('SR-03',ctx);
      else perform('leaveStore');
    }
    if(b.hasAttribute('data-page')){
      const next=page+Number(b.dataset.page);
      if(next===1)window.CMIncident.resolve('SR-01',0,ctx);
      else {page=next;readLedger();}
    }
    if(b.dataset.file){
      window.CMIncident.resolve('SR-04',0,ctx);
    }
    if(night && b.hasAttribute('data-mirror') && !adjacent){
      mirrorChoice=window.CMIncident.open('SR-06',{
        ...ctx,
        onClose(){mirrorChoice=false;clock();}
      });
      clock();
    }
    if(night && b.hasAttribute('data-adjacent')){
      const selection=stain() && uniformTime()<=90 ? uniformExpiry()?3:2 : 1;
      window.CMIncident.resolve('SR-06',selection,ctx);
    }
  });
};
