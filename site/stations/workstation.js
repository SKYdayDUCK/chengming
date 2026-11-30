window.CMStations ||= {};
window.CMStations.workstation = function workstation(ui) {
  const bench = document.createElement('div');
  bench.className = 'desk-station';
  bench.innerHTML = `
    <div class="desk-console">
      <header><div><small>灵境 / 桌边控制台</small><h2>分区照明</h2></div><span class="desk-mode">屏幕档</span></header>
      <div class="desk-view" aria-hidden="true">
        <div class="desk-light-pool"></div>
        <div class="desk-screen desk-left"><i></i><b></b><span></span></div>
        <div class="desk-screen desk-right"><i></i><b></b></div>
        <div class="desk-base"><div class="desk-keys"></div><div class="desk-book"></div></div>
      </div>
      <div class="desk-edge">
        <div class="desk-dial" role="slider" aria-label="桌沿调光旋钮" tabindex="0"><i></i></div>
        <div class="desk-edge-read"><small>桌面光感</small><output>420 lx</output></div>
        <div class="desk-presets"><button type="button" data-desk-preset="380">屏幕档</button><button type="button" data-desk-preset="520">阅读档</button></div>
      </div>
      <div class="desk-control-slot"></div>
    </div>
    <div class="desk-inspector">
      <header><small>${ui.hired ? '研发工区 / 当班' : '工位配置 / 样板位'}</small><h3>${ui.hired ? '设备监测' : '桌面结构'}</h3></header>
      ${ui.hired ? `
        <div class="desk-shift-patch"><b class="desk-pilot"></b><span></span></div>
        <div class="desk-input">
          <div class="desk-wave" aria-hidden="true"></div>
          <button type="button" class="desk-key-test">模拟一次键入</button>
          <output aria-live="polite">键盘活动　0</output>
        </div>
        <fieldset class="desk-release" hidden><legend>离席自检</legend><label><input type="checkbox"> 清理桌面</label><label><input type="checkbox"> 终端锁屏</label><label><input type="checkbox"> 保持主机供电</label><output aria-live="polite"></output></fieldset>
      ` : '<div class="desk-section"><svg viewBox="0 0 250 94" role="img" aria-label="照度探头与桌后走线槽剖面"><g fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14 34h218v6H14z M40 40v42 M198 40v42 M160 41v22h46V41 M43 62h121 M177 48v9h13V46"/><path d="M30 31v-4h8v4 M34 24V11h49" stroke-dasharray="3 3"/></g><circle cx="34" cy="26" r="3" fill="currentColor"/></svg><dl><dt>探头</dt><dd>靠窗与过道独立采样</dd><dt>配线</dt><dd>强弱电独立走线槽</dd></dl></div><button type="button" class="desk-trace" aria-pressed="false">查看线槽剖面</button>'}
    </div>`;
  ui.root.append(bench);
  const at = s => bench.querySelector(s);
  const slot = at('.desk-control-slot');
  const legacy = document.getElementById('deskLight')?.closest('.facility-tool');
  let anchor;
  if (legacy) {
    anchor = document.createComment('light control');
    legacy.before(anchor); slot.append(legacy);
  } else {
    slot.innerHTML = '<label>调节工位桌面照度 <input type="range" min="220" max="620" step="10" value="420"></label>';
  }
  const light = slot.querySelector('input[type="range"]');
  light.step = '10';
  const min = Number(light.min), max = Number(light.max);
  const dial = at('.desk-dial');
  const mode = ui.textSlot(at('.desk-mode'),['屏幕档','阅读档']);
  dial.setAttribute('aria-valuemin',String(min)); dial.setAttribute('aria-valuemax',String(max));
  function paint() {
    const value = Number(light.value);
    const ratio = Math.max(0,Math.min(1,(value-min)/(max-min)));
    bench.style.setProperty('--desk-angle',(-130+260*ratio)+'deg');
    bench.style.setProperty('--desk-glow',String(.1+.8*ratio));
    at('.desk-edge-read output').textContent = value+' lx';
    mode.textContent = value > 420 ? '阅读档' : '屏幕档';
    dial.setAttribute('aria-valuenow',String(value));dial.setAttribute('aria-valuetext',value+' 勒克斯');
    bench.querySelectorAll('[data-desk-preset]').forEach(b=>b.setAttribute('aria-pressed', String(value===Number(b.dataset.deskPreset))));
  }
  function setLight(value) {
    light.value = Math.max(min,Math.min(max,Math.round(value/10)*10));
    light.dispatchEvent(new Event('input',{bubbles:true}));
  }
  let pointerId = null;
  function turn(e) {
    if (e.pointerId !== pointerId) return;
    const r=dial.getBoundingClientRect();
    const angle=Math.atan2(e.clientX-r.left-r.width/2, r.top+r.height/2-e.clientY)*180/Math.PI;
    setLight(min+(Math.max(-130,Math.min(130,angle))+130)/260*(max-min));
  }
  dial.onpointerdown=e=>{ if(e.button!==0) return; pointerId=e.pointerId;dial.setPointerCapture(e.pointerId);turn(e); };
  dial.onpointermove=turn;
  dial.onlostpointercapture=()=>{pointerId=null;};
  dial.onkeydown=e=>{
    const now=Number(light.value);
    const keys={ArrowLeft:now-10,ArrowDown:now-10,ArrowRight:now+10,ArrowUp:now+10,Home:min,End:max,PageUp:now+50,PageDown:now-50};
    if (Object.hasOwn(keys,e.key)) { e.preventDefault();setLight(keys[e.key]); }
  };
  light.addEventListener('input',paint); paint();
  const keyTest = at('.desk-key-test');
  const countLabel = (number, quiet) => quiet ? '夜间静音监测：键入 '+number+' 次，已记录。' : '键盘活动　'+number;
  const maxCounter = Number.MAX_SAFE_INTEGER;
  const keyOutput = ui.hired ? ui.textSlot(at('.desk-input output'),[countLabel(maxCounter,false),...(ui.night?[countLabel(maxCounter,true)]:[])]) : null;
  const shifts = ['夜间静音 · 键盘待机','核心专注时段 · 禁止离席','标准办公层 · 正常运行'];
  const shift = ui.hired ? ui.textSlot(at('.desk-shift-patch span'),shifts) : null;
  const checkedLabel = '三项已核对，供电保持接通。';
  const release = ui.hired ? ui.textSlot(at('.desk-release output'),[checkedLabel,'2 / 3 项已核对。']) : null;
  const west = ui.hired && window.CMWest?.workstation(ui,bench);
  let inputCount=0, pulseTimer=0, quiet=false;
  function recordInput(event) {
    if (!quiet && window.CMWork?.keyInput(event?.type === 'click' ? keyTest : undefined,bench)) return;
    inputCount++;
    keyOutput.textContent = countLabel(inputCount,quiet);
    bench.classList.add('desk-signal');
    clearTimeout(pulseTimer);
    pulseTimer = setTimeout(()=>bench.classList.remove('desk-signal'),800);
    if (quiet) {
      if (west) west.key(keyTest);
      else window.CMCompany?.keyInput({anchor: at('.desk-input'), trigger: event?.type === 'click' ? keyTest : undefined});
    }
  }
  function recordKeydown(event) {
    if (!event.isTrusted || event.defaultPrevented || event.repeat || event.isComposing ||
        event.ctrlKey || event.metaKey || event.altKey) return;
    const buttonActivation = event.key === 'Enter' || event.key === ' ';
    if (!buttonActivation && event.key !== 'Backspace' && !/^[\p{L}\p{M}\p{N}\p{P}\p{S}]$/u.test(event.key)) return;
    if (document.hidden || !document.hasFocus() || document.querySelector('dialog[open]')) return;
    const target = event.target;
    if (target === keyTest && buttonActivation) return;
    if (target instanceof Element && target !== keyTest && (target.isContentEditable ||
        target.closest('input, textarea, select, button, a[href], summary, [role="button"], [role="slider"], [role="textbox"], [role="combobox"], [role="menuitem"]'))) return;
    recordInput(event);
  }
  if (keyTest) {
    keyTest.addEventListener('click',recordInput);
    document.addEventListener('keydown',recordKeydown);
  }
  function refresh() {
    if (!ui.hired) return;
    const date = CMClock.now();
    const current = CMClock.activeLines('company-1',date);
    quiet = current.some(row=>row.n===2);
    const focused = current.some(row=>row.n===6);
    const departure = CMClock.activeLines('company-2',date).some(row=>row.n===9);
    shift.textContent = shifts[quiet ? 0 : focused ? 1 : 2];
    at('.desk-release').hidden = !departure;
    bench.classList.toggle('desk-quiet',quiet);bench.classList.toggle('desk-focused',focused);
  }
  bench.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.deskPreset) {setLight(Number(btn.dataset.deskPreset));return;}
    if (btn.matches('.desk-trace')) {
      const on=btn.getAttribute('aria-pressed')!=='true';
      btn.setAttribute('aria-pressed',String(on));
      bench.classList.toggle('desk-crosslight',on);
    }
  });
  at('.desk-release')?.addEventListener('change',()=>{
    const checked=at('.desk-release').querySelectorAll('input:checked').length;
    release.textContent = checked===3 ? checkedLabel : checked+' / 3 项已核对。';
  });
  refresh(); document.addEventListener('cmclockchange',refresh);
  ui.onDispose(()=>{
    clearTimeout(pulseTimer);document.removeEventListener('cmclockchange',refresh);
    if (keyTest) {
      keyTest.removeEventListener('click',recordInput);
      document.removeEventListener('keydown',recordKeydown);
    }
    light.removeEventListener('input',paint);
    if (anchor?.parentNode && legacy) anchor.replaceWith(legacy);
  });
};
