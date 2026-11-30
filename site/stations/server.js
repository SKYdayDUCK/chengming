window.CMStations ||= {};
window.CMStations.server = function (ui) {
  const {root,hired,night}=ui;
  // The vanishing point and the aisle lights share the same perspective projection.
  function project(side,z,level){
    const scale=1/(1+z*.38);
    return [(300+side*246*scale).toFixed(1),(124+level*scale).toFixed(1)].join(',');
  }
  const quad=(side,a,b,top,bottom)=>[project(side,a,top),project(side,b,top),project(side,b,bottom),project(side,a,bottom)].join(' ');
  let corridor='';
  for(let z=7;z>=0;z--){
    const far=z+.94;
    corridor+='<path d="M'+project(-1,z,121)+' L'+project(1,z,121)+' M'+project(-1,z,-108)+' L'+project(1,z,-108)+'" stroke="#4e6970" fill="none" opacity=".65"/>';
    for(const side of [-1,1]){
      const amber=hired&&z===5&&side===1;
      corridor+='<g class="'+(amber?'sv-amber':'sv-live')+'"><polygon points="'+quad(side,z,far,-95,103)+'" fill="'+(z%2?'#203238':'#26383c')+'" stroke="#759096" stroke-width=".8"/>';
      corridor+='<polygon points="'+quad(side,z+.09,far-.08,-83,91)+'" fill="#0f2228" stroke="#466168" stroke-width=".7"/>';
      if(amber) corridor+='<polygon points="'+quad(side,z+.1,far-.1,-83,91)+'" fill="#a97539" opacity=".24"/><path d="M'+project(side,z+.14,-79)+' L'+project(side,z+.14,85)+'" stroke="#eeb16b" stroke-opacity=".66" stroke-width="1.8"/>';
      for(let tray=0;tray<9;tray++){
        const y=-73+tray*17;
        corridor+='<path d="M'+project(side,z+.13,y+7)+' L'+project(side,far-.12,y+7)+'" stroke="#37535b"/>';
        corridor+='<path class="sv-led sv-led-'+(z+tray)%3+'" d="M'+project(side,z+.19,y)+' L'+project(side,z+.26,y)+'" stroke="'+(amber?'#ffb14e':tray%2?'#71bcbb':'#81d1a0')+'" stroke-width="'+(z<3?2:1.25)+'"/>';
      }
      corridor+='</g>';
    }
  }
  const aisle=ui.svg(`<defs><linearGradient id="sv-air" x2="0" y2="1"><stop stop-color="#15272e"/><stop offset="1" stop-color="#536768"/></linearGradient><radialGradient id="sv-glass"><stop stop-color="#d0e8db"/><stop offset="1" stop-color="#374d51"/></radialGradient></defs>
    <rect width="600" height="274" fill="#13262a"/><path d="M0 0h600L336 102h-71z" fill="#33474c"/><path d="M0 274h600l-264-132h-72z" fill="url(#sv-air)"/>
    <rect x="270" y="97" width="59" height="58" fill="#50676b"/><rect x="282" y="107" width="36" height="43" fill="#20383c" stroke="#87a1a0"/><rect x="287" y="111" width="25" height="16" fill="url(#sv-glass)"/>
    ${corridor}<g stroke="#bccfc7" opacity=".75"><path d="M92 0l182 100M508 0L326 100"/><path d="M64 268l205-116m267 116L330 152" opacity=".4"/></g>
    <g class="sv-airflow" fill="none" stroke="#9be1d0" stroke-width="1.7" stroke-dasharray="5 6"><path d="M121 274q56-70 158-124m197 124q-53-68-157-124"/></g>
    <g class="sv-floor" stroke="#c4d4ab" fill="none"><path d="M158 274l122-123m167 123L320 151m-97 48h155m-182 23h210"/></g>`,'0 0 600 274');
  const annex=ui.svg('<rect width="310" height="91" fill="#d2d8c6"/><g fill="none" stroke="#778878" stroke-width="1"><path d="M10 10h133v18h55V10h102v70H198V59h-52v22H10z"/><path d="M19 22h63v47H19zm74 0h38v47H93zm114 0h80v47h-80z"/></g><path d="M241 46h-66v-9h-61v16H53" fill="none" stroke="#8d5940" stroke-width="3" stroke-dasharray="5 2"/><g fill="#444e43" font-family="monospace" font-size="10"><text x="25" y="42">B2/R-07</text><text x="216" y="39">20F-07</text></g>','0 0 310 91');
  root.innerHTML=`<section class="sv-rig ${hired?'sv-internal':''} ${night?'sv-night':''}">
    <header><span><i></i> FACILITIES / COLD AISLE</span><span>B2 – B3　核心总机房</span></header>
    <div class="sv-console"><div class="sv-viewport"><div class="sv-heading"><h2>冷通道监控</h2><span>CAM 02</span></div>
      <div class="sv-picture">${aisle}<div class="sv-coords"><b>B2 / N</b><span data-lens>机柜指示灯</span></div></div>
      <div class="sv-modes" aria-label="机房设施视图"><button type="button" data-mode="rack" aria-pressed="true">机柜阵列</button><button type="button" data-mode="air" aria-pressed="false">冷通道</button><button type="button" data-mode="floor" aria-pressed="false">架空地板</button></div>
    </div><aside class="sv-instruments"><span class="sv-caption">ENVIRONMENT LOG</span><h3>环境记录</h3>
      <div class="sv-gauge"><strong data-temp>19.0</strong><small>°C</small><div class="sv-curve">${ui.svg('<path d="M0 24h20l4-1 8 2 10-4 12 2 10-1 15 2 8-2 12 2 11-2 14 2 16-2h20" stroke="#9bd0b5" stroke-width="1.6" fill="none"/>','0 0 160 43')}</div></div>
      <dl><div><dt>控制范围</dt><dd>18—20 °C</dd></div><div><dt>区域</dt><dd>B2 / 北侧</dd></div><div><dt>访问级别</dt><dd>${hired?'运维交接':'门外展示'}</dd></div></dl>
      <p data-observation aria-live="polite">${hired?'过道尽头的一列灯呈琥珀色常亮。':'绿色与蓝色指示灯交替显示机柜运行状态。'}</p></aside></div>
    ${hired?`<section class="sv-access sv-racklog"><div><span class="sv-caption">ACCESS CONTROL</span><h3>气密门准入</h3></div><div class="sv-safety"><button type="button" data-entry>查验准入凭条</button></div><p data-access role="status">工单未核验　/　鞋套未核验　/　搭档未刷卡</p></section>
      <section class="sv-racklog sv-rack-controls"><div><span class="sv-caption">RACK / NORTH</span><h3>区域读数</h3></div><div class="sv-safety"><button type="button" data-rack="serial">处置琥珀色常亮机柜</button><button type="button" data-rack="report">记录区号，撤离上报</button></div><p data-report role="status"></p></section>
      <div class="sv-lower"><section class="sv-gate"><span class="sv-caption">ACCESS CONTROL</span><h3>双人离场</h3><div class="sv-display"><div><small>在场计数</small><b data-count>02</b></div><div class="sv-contacts"><i></i><i></i></div></div>
      <button type="button" data-exit="pair" disabled>双人刷卡离场</button><div class="sv-exit-actions" hidden><button type="button" data-exit="reopen">查看异常门禁处置</button><button type="button" data-exit="lock">锁闭外门并上报</button></div><p data-exit-log role="status"></p><p data-contact-log></p></section>
      <section class="sv-receipt"><div class="sv-fastener" aria-hidden="true"></div><span class="sv-caption">HANDOVER / COUNTERFOIL</span><h3>双人交接凭条</h3><p>设施运维组　/　门外终端留存</p><button type="button" class="sv-open" aria-expanded="false">展开凭条附图　＋</button><div class="sv-annex" hidden>${annex}<p>B2 / R-07　地下废弃管廊。另一端固定编码由二十楼图书馆保管。</p></div></section></div>`:''}
    </section>`;
  const rig=root.querySelector('.sv-rig');
  const find=s=>rig.querySelector(s);
  const views={rack:['机柜指示灯','绿色与蓝色指示灯交替显示机柜运行状态。'],air:['冷风送风路径','精密空调沿冷通道送风，回风经柜体后方返回。'],floor:['防静电地板','防静电架空地板下方为管线层，地板由设施运维组检修。']};
  const amber='北侧末列 · 琥珀色持续点亮。';
  const observation=ui.textSlot(find('[data-observation]'),[...Object.values(views).map(([,copy])=>copy),...(hired?[amber]:[])]);
  const report=find('[data-report]');
  const exitLog=find('[data-exit-log]');
  const annexLabels=['展开凭条附图　＋','收起凭条附图　－'];
  const annexLabel=hired?ui.textSlot(find('.sv-open'),annexLabels):null;
  let left=false, inside=false, mismatch=false, order=false, covers=false, pair=false;
  let rackReported=false, raisedFloor=false, coldSince=null;
  const ready=()=>order && covers && pair;
  const remaining=()=>coldSince===null?60:Math.max(0,60-Math.floor((ui.date.getTime()-coldSince)/1000));
  function showAccess() {
    find('[data-access]').textContent=[
      order?'工单已核验':'工单未核验',
      covers?'鞋套已核验':'鞋套未核验',
      pair?'搭档已刷卡':'搭档未刷卡'
    ].join('　/　');
  }
  function setExit() {
    if (!inside || !ready()) return;
    inside=false;left=true;mismatch=true;raisedFloor=false;
    find('[data-exit="pair"]').disabled=true;
    find('[data-entry]').disabled=true;
    find('[data-count]').textContent='01';
    rig.classList.add('sv-mismatch');
    find('.sv-exit-actions').hidden=false;
    exitLog.textContent='刷卡离场：2 人 / 室内滞留：1 人';
    find('[data-contact-log]').textContent='门磁闭锁。双人凭条只有两枚工号：000000 / 021376。';
  }
  function showAnnex(open) {
    const button=find('.sv-open');
    button.setAttribute('aria-expanded',String(open));
    annexLabel.textContent=annexLabels[open?1:0];
    find('.sv-annex').hidden=!open;
    if(open)ui.mark('rack');
  }
  function showCold() {
    if (!inside || coldSince===null) return;
    const elapsed=60-remaining();
    const temperature=Math.max(-3.2,17.5-elapsed*0.68).toFixed(1);
    const note='低于 18℃；柜门凝滴。撤离余时 '+remaining()+' 秒。';
    if(find('[data-temp]').textContent!==temperature)find('[data-temp]').textContent=temperature;
    if(rig.dataset.view==='air' && observation.textContent!==note)observation.textContent=note;
  }
  function perform(command) {
    switch(command) {
      case 'verifyOrder':
        order=true;showAccess();
        break;
      case 'putCovers':
        covers=true;showAccess();
        break;
      case 'pairBadge':
        pair=true;showAccess();
        break;
      case 'enterServer':
        inside=true;
        find('[data-count]').textContent='02';
        find('[data-access]').textContent='审批工单、鞋套与搭档均已核验。刷卡入场：2 人。';
        find('[data-exit="pair"]').disabled=false;
        break;
      case 'reportRack':
        rackReported=true;
        if(inside)setExit();
        report.textContent='已登记 B2 北侧末列及灯色。核验人员位于气密门外。';
        rig.querySelectorAll('[data-rack]').forEach(button=>button.disabled=true);
        break;
      case 'coldExit':
        setExit();
        break;
      case 'leaveFloor':
        raisedFloor=false;
        observation.textContent='已跨步离开该排过道，等待设施组固定翘起的地板。';
        break;
      case 'lockAirlock':
        mismatch=false;
        exitLog.textContent='刷卡离场：2 人 / 室内滞留：1 人。外门已锁闭上报。';
        find('[data-contact-log]').textContent='门磁闭锁期间短跳一次。双人凭条仍只有两枚工号：000000 / 021376。';
        rig.querySelectorAll('[data-exit]').forEach(button=>button.disabled=true);
        break;
      case 'reopenAirlock':
        find('[data-contact-log]').textContent='第三次门磁开启：跳变 1 次 / 刷卡工号空白。';
        break;
      case 'readAnnex':
        showAnnex(true);
        break;
    }
  }
  root.logisticsContext=trigger=>({
    room:'server',night,trigger,
    liveContext:()=>trigger?.isConnected && root.logisticsContext(trigger),
    host:trigger?.closest('.sv-gate, .sv-racklog, .sv-receipt, .sv-instruments, .sv-viewport') || rig,
    restore:()=>{
      if(left && mismatch) find('[data-contact-log]').textContent='门磁闭锁。双人凭条只有两枚工号：000000 / 021376。';
    },
    station:{
      get inside(){return inside;},
      get left(){return left;},
      get order(){return order;},
      get covers(){return covers;},
      get pair(){return pair;},
      get ready(){return ready();},
      get rackReported(){return rackReported;},
      get mismatch(){return mismatch;},
      get raisedFloor(){return raisedFloor;},
      get cold(){return coldSince!==null;},
      get coldRemaining(){return remaining();},
      perform
    }
  });
  const timer=hired?setInterval(showCold,250):null;
  ui.onDispose(()=>{
    clearInterval(timer);
    delete root.logisticsContext;
  });
  rig.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b || b.disabled)return;
    if(b.dataset.mode){
      const mode=b.dataset.mode;
      rig.dataset.view=mode;
      rig.querySelectorAll('[data-mode]').forEach(other=>other.setAttribute('aria-pressed',String(other===b)));
      find('[data-lens]').textContent=views[mode][0];
      observation.textContent=hired && mode==='rack'?amber:views[mode][1];
      if(inside && mode==='air'){
        coldSince ??= ui.date.getTime();
        showCold();
      }
      if(inside && mode==='floor'){
        raisedFloor=true;
        observation.textContent='近端一块防静电板已经翘起。';
      }
    }
    if(!hired)return;
    const ctx=root.logisticsContext(b);
    if(b.hasAttribute('data-entry'))window.CMIncident.open('SV-01',ctx);
    if(b.dataset.rack){
      if(b.dataset.rack==='report')window.CMIncident.resolve('SV-02',0,ctx);
      else window.CMIncident.open('SV-02',ctx);
    }
    if(b.dataset.exit==='pair'){
      if(coldSince!==null)window.CMIncident.open('SV-03',ctx);
      else setExit();
    }
    if(left && b.dataset.exit==='reopen')window.CMIncident.open('SV-06',ctx);
    if(left && b.dataset.exit==='lock')window.CMIncident.resolve('SV-06',0,ctx);
    if(b.classList.contains('sv-open')){
      const open=b.getAttribute('aria-expanded')==='false';
      if(open)window.CMIncident.resolve('SV-07',0,ctx);
      else showAnnex(false);
    }
  });
};
