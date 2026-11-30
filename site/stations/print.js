window.CMStations ||= {};
window.CMStations.print = function (ui) {
  const {root,hired,night} = ui;
  const machine = ui.svg(`
    <defs><pattern id="pr-vents" width="5" height="6" patternUnits="userSpaceOnUse"><path d="M1 0v4" stroke="#606771" stroke-width="1.5"/></pattern><pattern id="pr-graph" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#aaa2bb" stroke-width=".65"/></pattern></defs>
    <rect width="438" height="290" fill="url(#pr-graph)"/><path d="M42 237l183 38 188-81-169-36z" fill="#767483" opacity=".22"/>
    <g stroke="#464752" stroke-width="1.8" stroke-linejoin="round">
      <path d="M95 112l119 21v116L95 225z" fill="#c5c3cb"/><path d="M214 133l112-44v112l-112 48z" fill="#999aa8"/>
      <path d="M95 112l111-43 120 20-112 44z" fill="#ededeb"/><path d="M104 155l100 19v26l-100-20zm0 32l100 19v25l-100-21z" fill="#d8d4dc"/>
      <path d="M139 169l37 7m-37 21l37 7" fill="none" stroke-width="3"/><path d="M228 172l85-32v42l-85 35z" fill="url(#pr-vents)"/>
      <path d="M88 101l120 23v31L88 132z" fill="#e4e1e4"/><path d="M208 124l126-48v28l-126 51z" fill="#767785"/>
      <path d="M88 101l119-48 127 23-126 48z" fill="#f4f1ed"/><path d="M115 101l84-34 84 15-85 35z" fill="#6d6978"/>
      <path d="M126 86l-5-14 70-29 98 16 1 15-80 32z" fill="#9b98a5"/><path d="M121 72l70-30 98 17-79 32z" fill="#f4f1ee"/>
      <path d="M236 110l35-13 17 8-37 15z" fill="#393a48"/><path d="M245 109l19-7 9 4-19 7z" fill="#b0c2c3"/>
      <path d="M116 125l63 12v12l-63-12z" fill="#323443"/>
      <g class="pr-sheet"><path d="M122 135l51 10-29 24-58-10z" fill="#faf8ed"/><path d="M124 142l32 6m-38-2l29 6" stroke="#a7a2ab" stroke-width="1"/></g>
    </g><g fill="none" stroke="#716684" stroke-dasharray="3 3"><path d="M73 72h39m206 47h66M75 216h20"/></g>
    <g fill="#625a72" font-family="monospace" font-size="10"><text x="23" y="76">ADF 01</text><text x="351" y="132">A4</text><text x="27" y="220">TRAY 2</text></g>`,'0 0 438 290');
  root.innerHTML = `<section class="pr-console ${hired?'pr-internal':''}">
    <header class="pr-head"><span>CM / DOCUMENT SERVICES</span><span>办公层　云文印</span></header>
    <div class="pr-grid"><section class="pr-body"><div class="pr-caption"><h2>文印工作台</h2><span>CM–P04</span></div>
      <div class="pr-machine">${machine}</div><div class="pr-legend"><span>01　双面输出</span><span>02　骑缝装订</span><span>03　保密销毁</span></div></section>
      <section class="pr-spool"><div class="pr-spool-title"><h3>作业队列</h3><i></i></div>
        <div class="pr-selectors"><button type="button" data-job="双面输出" aria-pressed="true">双面输出</button><button type="button" data-job="装订" aria-pressed="false">装订</button><button type="button" data-job="碎纸" aria-pressed="false">碎纸</button></div>
        <div class="pr-slip"><span>SPOOL / 01</span><strong data-job-name>双面输出</strong><div><small>纸型</small><b>A4 · 80 g</b></div><div><small>计数器</small><b data-counter>${night?'286':'024'}</b></div><div><small>认证</small><b data-auth>${hired?'等待读卡':'样张演示'}</b></div></div>
        <button type="button" class="pr-run">${hired?'刷卡办理':'运行样张'}</button>
        <p class="pr-result" role="status">${hired?'终端就绪。':'请选择一项文印工序。'}</p></section></div>
      ${night?`<section class="pr-stray" hidden><div><b>—— / 保密作业</b><p>工牌记录空白。末页计数仍为 286。</p></div><div><button type="button" data-orphan="feed">处置未认证出纸</button><button type="button" data-orphan="jam" hidden>处置卡停纸带</button><button type="button" data-orphan="leave">离室报修</button></div><p class="pr-warning" role="status"></p></section>`:''}
      ${hired?`<section class="pr-archive"><div><small>RETENTION COPY</small><h3>文印归档留存联</h3></div><button type="button" class="pr-copy" aria-pressed="false" aria-label="翻阅文印归档留存联"><i>A-04</i><span>文控归档副本</span><b>考勤留存</b></button><p data-archive-status aria-live="polite">正面　/　扫描留底</p></section>`:''}
    </section>`;
  const panel=root.querySelector('.pr-console');
  const pending={双面输出:'样张已送入队列。',装订:'样本已对齐，左上角单钉。',碎纸:'保密废页已送入销毁队列。'};
  const finished={双面输出:'双面样张已输出，托盘共一张。',装订:'样本已完成装订。',碎纸:'销毁完毕。碎纸机已停转。'};
  const result=ui.textSlot(panel.querySelector('.pr-result'),[...Object.values(pending),...Object.values(finished),'请选择一项文印工序。']);
  const warning=night?panel.querySelector('.pr-warning'):null;
  const archiveNotes=['文控归档副本','缺页随同批休假审批副本留存于员工服务台。'];
  const archive=hired?ui.textSlot(panel.querySelector('.pr-copy > span'),archiveNotes):null;
  const run=root.querySelector('.pr-run');
  let busy=false, feeding=false, jam=false, closed=false, job='双面输出', total=night?286:24;
  let tray='empty', shred='idle', runs=0, jobKey;
  let runTimer, orphanTimer, jamTimer;
  let phaseDeadline=0, pausedPhase=0;
  function setLocked() {
    run.disabled=busy || feeding || jam || closed || tray==='ready' || tray==='missing';
    panel.querySelectorAll('[data-job]').forEach(b=>b.disabled=run.disabled);
  }
  function showArchive(back) {
    const button = panel.querySelector('.pr-copy');
    button.setAttribute('aria-pressed',String(back));
    archive.textContent=archiveNotes[back?1:0];
    panel.querySelector('[data-archive-status]').textContent=back?'背面　/　移交记录':'正面　/　扫描留底';
    ui.setAudioTrack(back?7:0);
    if(back)ui.mark('stamp');
  }
  function showStopped() {
    clearTimeout(runTimer);
    busy=false;
    shred='stopped';
    panel.classList.remove('pr-operating');
    result.textContent=finished.碎纸;
    setLocked();
  }
  function jamFeed() {
    feeding=false;jam=true;
    panel.classList.remove('pr-feeding');
    panel.querySelector('[data-orphan="feed"]').hidden=true;
    panel.querySelector('[data-orphan="jam"]').hidden=false;
    warning.textContent='约两米空纸卡停，计数仍为 286。';
    setLocked();
  }
  function queuePhase(duration, phase) {
    phaseDeadline=performance.now()+duration;
    if (phase==='feed') jamTimer=setTimeout(jamFeed,duration);
    else runTimer=setTimeout(showStopped,duration);
  }
  function freezePhase(event) {
    const phase=feeding?'feed':shred==='running'?'shred':null;
    if (!phase) return;
    if (event.detail.active) {
      pausedPhase=Math.max(1,phaseDeadline-performance.now());
      clearTimeout(phase==='feed'?jamTimer:runTimer);
    } else if (pausedPhase) {
      queuePhase(pausedPhase,phase);
      pausedPhase=0;
    }
  }
  function perform(command) {
    switch (command) {
      case 'collectPrint':
      case 'verifyPrint':
        tray='empty';
        result.textContent=command==='collectPrint'?'取件清点完成。托盘已清空。':'缺失底页已交文控核验。';
        setLocked();
        break;
      case 'leavePrint':
        ui.setAudioTrack(0);
        clearTimeout(runTimer);
        clearTimeout(orphanTimer);
        clearTimeout(jamTimer);
        tray='empty';shred='idle';busy=false;closed=true;
        panel.classList.remove('pr-operating');
        result.textContent='离室时的作业状态已写入文控联。';
        setLocked();
        break;
      case 'reportPrint':
        ui.setAudioTrack(0);
        clearTimeout(jamTimer);
        feeding=false;jam=false;closed=true;
        tray='empty';shred='idle';
        panel.classList.remove('pr-feeding');
        panel.querySelectorAll('[data-orphan]').forEach(button=>button.disabled=true);
        warning.textContent='报修已登记。室内无人，设备等候检修。';
        result.textContent='终端已退出。';
        setLocked();
        break;
      case 'finishShredding':
        if (shred==='running') showStopped();
        break;
      case 'returnTools':
        result.textContent='重型裁切与装订台归位确认。';
        break;
      case 'readStamp':
        showArchive(true);
        break;
    }
    window.CMScene.refresh();
  }
  root.logisticsContext = trigger => ({
    room:'print', night, trigger,
    liveContext:()=>trigger?.isConnected && root.logisticsContext(trigger),
    host:trigger?.closest('.pr-machine, .pr-spool, .pr-stray, .pr-archive, .pr-body') || panel,
    station:{
      get tray(){return tray;},
      get feeding(){return feeding;},
      get jam(){return jam;},
      get shred(){return shred;},
      get jobKey(){return jobKey;},
      perform
    }
  });
  if (night) {
    orphanTimer=setTimeout(()=>{
      if (closed) return;
      clearTimeout(runTimer);
      busy=false;feeding=true;
      if (shred==='running') showStopped();
      panel.querySelector('[data-counter]').textContent='286';
      panel.classList.remove('pr-operating');
      panel.classList.add('pr-feeding');
      panel.querySelector('.pr-stray').hidden=false;
      panel.querySelector('[data-auth]').textContent='无刷卡记录';
      result.textContent='机器正在自行出纸。';
      setLocked();
      queuePhase(12000,'feed');
    },2800);
  }
  panel.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.job) {
      job=button.dataset.job;
      panel.querySelector('[data-job-name]').textContent=job;
      panel.querySelectorAll('[data-job]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      result.textContent=pending[job];
    }
    if (button===run) {
      jobKey=ui.date.getTime()+'-'+runs;
      busy=true;setLocked();panel.classList.add('pr-operating');
      result.textContent='作业处理中…';
      if(hired && job==='碎纸') {
        shred='running';
        result.textContent='碎纸机运转中。请在机旁等候停转。';
        panel.querySelector('[data-auth]').textContent='刷卡已核验';
        queuePhase(10000,'shred');
        return;
      }
      shred='idle';
      runTimer=setTimeout(()=>{
        busy=false;panel.classList.remove('pr-operating');
        if(hired && job==='双面输出') {
          runs++;
          tray=runs%2?'ready':'missing';
          total+=2;
        } else if(job==='双面输出') total++;
        setLocked();
        panel.querySelector('[data-counter]').textContent=String(total).padStart(3,'0');
        result.textContent=tray==='ready'?'本单登记两张，托盘实有两张，请清点。':tray==='missing'?'本单登记两张，托盘实有一张，请留下核验。':finished[job];
        if(hired)panel.querySelector('[data-auth]').textContent='刷卡已核验';
      },650);
    }
    if (night && button.dataset.orphan) {
      const id=jam?'PR-03':'PR-02';
      if (button.dataset.orphan==='leave') {
        window.CMIncident.resolve(id,0,root.logisticsContext(button));
      } else window.CMIncident.open(id,root.logisticsContext(button));
    }
    if (hired && button.classList.contains('pr-copy')) {
      const back=button.getAttribute('aria-pressed')==='false';
      if(back) window.CMIncident.resolve('PR-06',0,root.logisticsContext(button));
      else showArchive(false);
    }
  });
  if (hired) document.addEventListener('cmcasefreeze',freezePhase);
  ui.onDispose(()=>{
    clearTimeout(runTimer);clearTimeout(orphanTimer);clearTimeout(jamTimer);
    document.removeEventListener('cmcasefreeze',freezePhase);
    delete root.logisticsContext;
  });
};
