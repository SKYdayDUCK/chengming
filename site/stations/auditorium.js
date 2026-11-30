window.CMStations ||= {};
window.CMStations.auditorium = function (ui) {
  const {root,hired} = ui;
  const night=hired && ui.night;
  let blackout=night && !CMClock.shift(ui.date).meetingSetup;
  const names=['A01','A02','A03','A04','B01','B02','B03','B04'];
  const positions=[[26,43,-13],[42,46,-4],[58,46,4],[74,43,13],[17,66,-17],[37,72,-6],[63,72,6],[83,66,17]];
  const plan=ui.svg(`
    <defs><pattern id="auHatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7l7-7" stroke="currentColor" opacity=".1"/></pattern></defs>
    <path d="M74 19Q260 -5 446 19L469 55Q260 97 51 55Z" fill="url(#auHatch)" stroke="currentColor"/>
    <text x="260" y="44" text-anchor="middle" fill="currentColor" font-size="15">主讲台</text>
    <g fill="none" stroke="currentColor" opacity=".44"><path d="M53 83Q260 157 467 83M43 97Q260 170 477 97M26 147Q260 226 494 147M19 161Q260 240 501 161"/><path d="M15 208Q260 285 505 208M31 221Q260 293 489 221"/><path d="M247 71l-13 170m39-170 14 170" stroke-dasharray="3 6"/></g>
    <path d="M466 134h39v45h-39" stroke="currentColor" fill="none" opacity=".6"/><text x="485" y="154" text-anchor="middle" fill="currentColor" font-size="10">东门</text>
    <circle cx="45" cy="208" r="7" fill="none" stroke="currentColor"/><text x="58" y="215" fill="currentColor" font-size="12">无障碍席</text><path class="au-viewline" d="" stroke-width="1.6" stroke-dasharray="5 4" fill="none"/>`,'0 0 520 264');
  const buttons=names.map((name,i)=>'<button type="button" data-seat-index="'+i+'" style="left:'+positions[i][0]+'%;top:'+positions[i][1]+'%;--angle:'+positions[i][2]+'deg">'+name+'</button>').join('');
  const bars=Array.from({length:38},(_,i)=>'<i style="--level:'+(12+60*Math.abs(Math.sin(i*.74+.6)*Math.cos(i*.17)))+'%;--delay:-'+(i*.19%1.7).toFixed(2)+'s"></i>').join('');
  root.innerHTML=`<div class="au-station${blackout?' au-blackout':''}">${hired?'<div class="au-window"><strong>会务调试窗口</strong><span></span></div>':''}
    <div class="au-deck"><div class="au-map"><div class="au-label"><span>东翼主会场 · 席位示意</span><span>1F / 2F</span></div><div class="au-fan" role="group" aria-label="切换座席查看对应视角">${plan}${buttons}</div></div>
    <div class="au-comment"><h2>${hired?'会务联调':'扇形座席视线图'}</h2><output class="au-seat-code"></output><p class="au-seat-info" role="status"></p>${hired?'<p class="au-caution"'+(blackout?'':' hidden')+'>黑灯状态下严禁久留，遗失物品请于次日至本层库房领取。</p>':''}</div></div>
    <div class="au-meter"><span>声场电平</span><div class="au-channels"><div><em>L</em><div aria-hidden="true">${bars}</div></div><div><em>R</em><div aria-hidden="true">${bars}</div></div></div></div>
    ${hired?'<div class="au-applause"><button type="button" class="au-press" aria-pressed="false">长按模拟会场鼓掌</button><div><div class="au-duration"><output>0.0 s</output><span>10 s</span></div><progress aria-label="鼓掌时长" max="10" value="0"></progress></div><p role="status"></p></div>':''}</div>`;
  const seats=[...root.querySelectorAll('[data-seat-index]')];
  const seatCode=root.querySelector('.au-seat-code');
  const seatReadouts=!hired?[
    '靠近东门过道，便于快速进出与联系引导员。','前排中轴席位，可清晰查看主讲台演示与大屏细节。','中区标准听众席，视线越过前排椅背，直视主幕布中央。'
  ]:[
    '靠近东门拾音通道正常，黑西装引导员站位位于此排侧后方。','主讲台话筒与中区声场同步，大屏当前无跨频信号失真。','该席位下方传感器上报两次座椅回弹，会务员现场仅手动折起一次椅面。',
    '周围座椅均已翻起归位，过道监控画面在黑灯后出现明显颗粒雪花噪点。','该座号本场未开放预约，但压力后台持续上报在座信号，现场椅面呈放平状态。'
  ];
  const info=ui.textSlot(root.querySelector('.au-seat-info'),seatReadouts);
  const sightline=root.querySelector('.au-viewline');
  function select(i) {
    seats.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
    seatCode.textContent=names[i];
    const aisle=i%4===0 || i%4===3;
    info.textContent=seatReadouts[!hired?(aisle?0:i<4?1:2):blackout?3+Number(i===6):i===6?2:aisle?0:1];
    sightline.setAttribute('d','M'+positions[i][0]*5.2+' '+positions[i][1]*2.64+'L260 55');
  }
  const west = hired && window.CMWest?.auditorium(ui);
  seats.forEach((seat,i)=>seat.onclick=()=>{
    select(i);
    if(i===6)west?.seat?.(seat,blackout);
  });
  select(blackout?6:1);
  if(!hired) return;
  const tuningText=' · 总结会前三天固定设备调试期 · 亮灯开放';
  const windowLabel=ui.textSlot(root.querySelector('.au-window span'),['月末总结会'+tuningText,'月末总结会 · 距下次调试 31 天']);
  function updateWindow() {
    const date=window.CMClock?.now() || new Date();
    const year=date.getFullYear(), month=date.getMonth(), day=date.getDate();
    const finalDay=new Date(year, month+1, 0).getDate();
    const before=finalDay-day;
    const nextBlackout=night && !(before>=1 && before<=3);
    if (nextBlackout !== blackout) {
      blackout=nextBlackout;
      root.firstElementChild.classList.toggle('au-blackout',blackout);
      root.querySelector('.au-caution').hidden=!blackout;
      select(names.indexOf(seatCode.textContent));
    }
    const next=before>3?new Date(year,month,finalDay-3):new Date(year,month+2,-3);
    const end=before>0?month+1:(month+1)%12+1;
    const event=end===12?'年末总结会':end%3===0?'季末总结会':'月末总结会';
    if(before>=1 && before<=3) {
      windowLabel.textContent=event+tuningText;
    } else {
      const days=(Date.UTC(next.getFullYear(),next.getMonth(),next.getDate())-Date.UTC(year,month,day))/86400000;
      windowLabel.textContent=event+' · 距下次调试 '+days+' 天';
    }
  }
  updateWindow();document.addEventListener('cmclockchange',updateWindow);
  const press=root.querySelector('.au-press'), progress=root.querySelector('.au-applause progress');
  const elapsed=root.querySelector('.au-duration output');
  const shortApplause='当前时长不足十秒。依据礼堂守则第三条，鼓掌不足可能影响主管印象评估。';
  const response=ui.textSlot(root.querySelector('.au-applause p'),[shortApplause,'鼓掌已满十秒，会场礼仪校验通过。']);
  let start=null, timer=0;
  function finish(){
    if(start===null)return;
    const seconds=Math.min(10,(performance.now()-start)/1000);
    progress.value=seconds;elapsed.textContent=seconds.toFixed(1)+' s';
    response.textContent=seconds<10?shortApplause:'鼓掌已满十秒，会场礼仪校验通过。';
    press.setAttribute('aria-pressed','false');
    clearInterval(timer);start=null;
    west?.applause?.(press,seconds);
  }
  function begin(){
    if(start!==null)return;
    progress.value=0;elapsed.textContent='0.0 s';response.textContent='';
    start=performance.now();press.setAttribute('aria-pressed','true');
    timer=setInterval(()=>{const seconds=(performance.now()-start)/1000;if(seconds>=10){finish();return;}progress.value=seconds;elapsed.textContent=seconds.toFixed(1)+' s';},90);
  }
  press.onpointerdown=e=>{if(e.button!==0 || !e.isPrimary)return;press.setPointerCapture(e.pointerId);begin();};
  press.onpointerup=press.onpointercancel=press.onlostpointercapture=finish;
  const trigger=e=>e.key==='Enter'||e.key===' ';
  press.onkeydown=e=>{if(trigger(e)){e.preventDefault();if(!e.repeat)begin();}};
  press.onkeyup=e=>{if(trigger(e)){e.preventDefault();finish();}};
  press.onblur=finish;
  const visibility=()=>{if(document.hidden) finish();};
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('blur',finish);
  ui.onDispose(()=>{clearInterval(timer);document.removeEventListener('cmclockchange',updateWindow);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',finish);});
};
