(() => {
  'use strict';

  const names = ['星衡资本','NOVA LABS','北辰云','青岚集团','ORBIT','万象智能','远山医疗','云栖数科','HALCYON'];
  const logos = [
    'M4 24l9-18 9 18-9-5z M10 21l3-7 3 7',
    'M4 22V7l9 12V7l9 15V6',
    'M2 19l8-14 5 8 2-4 7 12H2 M9 16l5-3',
    'M3 21l8-15 3 7 3-5 7 13z M8 20l4-7',
    'M3 17c0-8 20-13 20-6 0 8-20 13-20 6z M8 19c-4-8 3-17 9-11 6 7 0 18-6 12',
    'M3 7l9 5 10-5v12l-10 5-9-5z M3 7l9-5 10 5 M12 12v12',
    'M2 20l6-11 5 9 4-12 7 14 M3 23h20',
    'M2 9l10-5 12 5-12 5z M2 14l10 5 12-5 M2 19l10 5 12-5',
    'M3 23V4l10 16L23 4v19 M6 16h13',
    'M4 21l8-18 10 18-15-6 5-8 7 11-13 3z M13 3v17',
    'M3 14l8-11 5 8 7-6-4 15-6-4-7 7 2-9z',
    'M3 12l9-9 11 9-6 4-5-7-4 7 7 4 8-8-11 12z'
  ];
  const readouts = [
    '2018 年手动采样 · 双档校准。',
    '2019 年初版两档刻度：300 lx / 500 lx，需人工巡检记录采样。',
    '2020 年样机 · 分区采样。',
    '2021 年全光谱采样 · 照明回路自动补偿。'
  ];
  const partnerIntro = '收录接入澄明空间操作系统的核心行业伙伴。';
  const partnerLabel = name => name+' · 客户名录';
  const geometry = (x, y, z) => [177 + x - y, 339 + (x + y) * 0.39 - z];
  const pair = p => p.map(n => n.toFixed(1)).join(',');
  const poly = vertices => vertices.map(vertex => pair(geometry(...vertex))).join(' ');
  const line = (a,b) => 'M'+pair(geometry(...a))+'L'+pair(geometry(...b));
  const bottom = (floor) => floor * 3.08 + (floor > 13 ? 2.4 : 0);
  const towers = [
    {l:-40,r:28,b:-24,f:29,from:4,to:64},
    {l:-37,r:26,b:-21,f:27,from:64,to:80},
    {l:-33,r:21,b:-18,f:23,from:80,to:87}
  ];
  function layerBox({l,r,b,f},z0,z1) {
    return '<polygon class="ce-west" points="'+poly([[l,f,z0],[r,f,z0],[r,f,z1],[l,f,z1]])+'"/>'+
      '<polygon class="ce-south" points="'+poly([[r,b,z0],[r,f,z0],[r,f,z1],[r,b,z1]])+'"/>'+
      '<polygon class="ce-roof" points="'+poly([[l,b,z1],[r,b,z1],[r,f,z1],[l,f,z1]])+'"/>';
  }
  function lattice(tier, lo, hi, ghost) {
    if (hi <= lo) return '';
    const {l,r,b,f} = tier, rows = [], columns = [];
    for (let floor=lo+1; floor<=hi; floor++) {
      const z=bottom(floor);
      rows.push(line([l,f,z],[r,f,z]),line([r,f,z],[r,b,z]));
    }
    for (let x=l; x<=r; x+=7) columns.push(line([x,f,bottom(lo)],[x,f,bottom(hi)]));
    for (let y=b; y<=f; y+=6) columns.push(line([r,y,bottom(lo)],[r,y,bottom(hi)]));
    return '<g class="'+(ghost?'ce-ghost':'ce-frame')+'">'+layerBox(tier,bottom(lo),bottom(hi))+
      '<path class="ce-floors" d="'+rows.join('')+'"/><path class="ce-mullions" d="'+columns.join('')+'"/></g>';
  }
  function planGrid() {
    let lines='';
    for (let i=-88;i<=88;i+=11) lines+=line([i,-86,0],[i,86,0])+line([-86,i,0],[86,i,0]);
    return '<path class="ce-drawing-grid" d="'+lines+'"/>';
  }
  function floorUse(floor) {
    if (floor <= 2) return '公共接待与展陈';
    if (floor <= 4) return '园区餐饮';
    if (floor === 6) return '员工运动中心';
    if (floor === 20) return '图书馆';
    if (floor === 28 || floor === 29) return '高区餐饮';
    if (floor === 87) return '顶部设备层';
    return '标准层';
  }
  function model(floor, hired) {
    const nearCavity = hired && (floor===13 || floor>=40 && floor<=44);
    let structure='';
    for (const tier of towers) {
      structure+=lattice(tier,tier.from,Math.min(floor,tier.to),false);
      structure+=lattice(tier,Math.max(floor,tier.from),tier.to,true);
    }
    const active = towers.find(t=>floor<=t.to) || towers[2];
    const z = bottom(floor);
    const slab = poly([[active.l-3,active.b-3,z],[active.r+3,active.b-3,z],[active.r+3,active.f+3,z],[active.l-3,active.f+3,z]]);
    const cursor=geometry(active.r,active.b,z);
    const cavityZ=bottom(floor)-3;
    const anchor=geometry(-18,30,cavityZ);
    return '<g class="ce-project">'+planGrid()+
      layerBox({l:-70,r:38,b:-48,f:58},0,4)+layerBox({l:-63,r:37,b:-44,f:48},4,10)+
      structure+
      '<polygon class="ce-cut" points="'+slab+'"/>'+
      '<path class="ce-leader" d="M'+pair(cursor)+'l18,-8h25"/>'+
      '<text class="ce-floor-tag" x="'+(cursor[0]+20)+'" y="'+(cursor[1]-12)+'">'+floor+'F</text>'+
      (nearCavity?'<g class="ce-cavity" tabindex="0" role="img" aria-label="西翼中段，侧面剖切面" data-void><polygon points="'+poly([[-35,30,cavityZ],[-5,30,cavityZ],[-5,30,cavityZ+5],[-35,30,cavityZ+5]])+'"/><rect x="'+(anchor[0]-23)+'" y="'+(anchor[1]-13)+'" width="46" height="25" fill="transparent" stroke="none"/></g>':'')+
      '<path class="ce-residual" d="'+line([-32,48,7],[-14,48,7])+'"/></g>';
  }
  // Curve samples use a common daylight input so the four revisions can be compared.
  const daylight=[0,0,0,0,.03,.10,.28,.49,.71,.86,.95,1,.94,.83,.68,.53,.40,.18,.06,0,0,0,0,0];
  function energyCurve(version) {
    const intensity=daylight.map((v,i) => version===0 ? (i<7?.60:i<17?1:.60) :
      version===1 ? (v>.6?.60:1) : version===2 ? (1-Math.round(v*4)/8) : (1-v*.53));
    let path='';
    intensity.forEach((q,i)=>{const x=12+i*9.6,y=72-q*50;path+=i===0?'M'+x+','+y:version<2?'H'+x+'V'+y:'L'+x+','+y;});
    return {path,relative:Math.round(100*intensity.reduce((a,b)=>a+b,0)/intensity.length)};
  }
  function fern() {
    let strokes='M185 98Q204 80 229 43';
    for(let i=0;i<9;i++) {
      const x=191+i*4.2,y=91-i*5.3,len=18-i*1.25;
      strokes+='M'+x+' '+y+'q'+(len*.88)+' '+(len*.09)+' '+len+' '+(-len*.42);
      if(i<6) strokes+='M'+x+' '+y+'q'+(-len*.64)+' '+(-len*.55)+' '+(-len*.45)+' '+(-len*1.13);
    }
    return strokes;
  }
  const svg = (viewBox, inner) => '<svg aria-hidden="true" viewBox="'+viewBox+'" xmlns="http://www.w3.org/2000/svg">'+inner+'</svg>';
  function partnerMatrix(hired) {
    const total=hired?12:9;
    return Array.from({length:total},(_,i) => {
      const label=names[i]||('馆藏编号 '+(i+1));
      return '<button type="button" data-logo="'+i+'" aria-label="'+label+'" aria-pressed="false">'+
        svg('0 0 26 26','<path d="'+logos[i]+'" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>')+
        (i<names.length?'<span>'+label+'</span>':'<span aria-hidden="true">···</span>')+'</button>';
    }).join('');
  }
  const curveSVG=svg('0 0 248 86','<path d="M12 12V70h226M12 46h225M12 23h225" class="ce-plot-grid"/><path data-reference class="ce-compare"/><path data-curve class="ce-curve"/><g class="ce-chart-text"><text x="12" y="82">00</text><text x="117" y="82">12</text><text x="223" y="82">24 h</text></g>');
  const raySVG=svg('0 0 300 132','<g class="ce-optic-grid"><path d="M26 114H281M47 110l105-88 97 84M150 14v103M16 87h271"/></g><path class="ce-glass" d="M125 108l42-89h12l-40 89z"/><path data-beam class="ce-beam"/><path class="ce-foliage" d="'+fern()+'"/>');
  const statuses = {
    gap:'检测到当前光标悬停于未标注夹层模型前。请立即移开，严禁长时间驻足或记录尺寸。',
    logo:'警告：您已注视非公开客户徽标超过两秒。若感头晕目眩或视觉重影，请立刻移开光标并离开本页。',
    normal:'当前入射角下仅见常规西翼立面反光，未捕获异常图样。',
    pane:'入射角 42 度对齐成功。玻璃内侧映出缺角蕨叶轮廓与编号 20F 馆藏夹页，已记入本地核验缓存。',
    log:'调取 2021 年 5 月封存日志：设备在无人工干预下自行切入持续高频采样，工号字段写入 000000。'
  };
  window.CMStations = window.CMStations || {};
  window.CMStations.exhibit = function(ui) {
    const root=ui.root, hired=ui.hired;
    const isClosed=()=>hired&&!CMClock.shift(ui.date).exhibitOpen;
    let closed=isClosed();
    const stage=document.createElement('div');
    stage.className='ce-station'+(hired?' ce-internal':'')+(closed?' ce-closed':'');
    const floorInitial=closed?13:36;
    stage.innerHTML=(hired?'<div class="ce-closed-strip" role="status"'+(closed?'':' hidden')+'>展厅已闭馆 · 严禁独自入内 <small>12 W</small></div>':'')+
      `<div class="ce-layout">
        <article class="ce-model-panel">
          <header><p class="ce-index">MODEL · 1:100</p><h2>1:100 总部动态沙盘 · 垂直剖面</h2><p>拖动楼层标尺，检视标准层照度与结构分布</p></header>
          <div class="ce-model-screen">
            <svg data-model viewBox="0 0 355 414" role="group" aria-label="总部建筑剖面" xmlns="http://www.w3.org/2000/svg"></svg>
            <div class="ce-zoom"><button type="button" data-zoom="-1" aria-label="缩小沙盘">−</button><output data-scale>100%</output><button type="button" data-zoom="1" aria-label="放大沙盘">+</button></div>
          </div>
          <div class="ce-floor-console"><div class="ce-floor-heading"><label>剖切楼层 <output data-floor-label></output><input data-floor type="range" min="1" max="87" value="`+floorInitial+`"></label></div>
          <div class="ce-scale"><span>1F</span><span>44F</span><span>87F</span></div>
          <dl class="ce-readings"><div><dt>空间索引</dt><dd data-room-use></dd></div><div><dt>模型标高</dt><dd>+348.5 m</dd></div><div><dt>表面照度</dt><dd data-lux></dd></div></dl>
          `+(hired?'<p class="ce-gap-slot" role="status" data-gap-alert></p>':'')+`</div>
        </article>
        <article class="ce-hardware">
          <header><p class="ce-index">HARDWARE · CM-01</p><h2>展柜 01 · CM-01 光感核心原型</h2></header>
          <div class="ce-dial-row"><div class="ce-dial-surround"><button type="button" data-dial aria-label="切换 CM-01 采样年份"><i></i></button></div><div><output data-year-label>2019</output><span>采样档案</span></div></div>
          <label class="ce-year-slider">采样年份<input data-year type="range" min="2018" max="2021" value="2019"></label>
          <div class="ce-scale"><span>2018</span><span>2021</span></div>
          <div class="ce-chart">`+curveSVG+`</div><div class="ce-chart-key"><span>当年曲线</span><span>2018 基线</span></div>
          <div class="ce-energy"><span>相对能耗</span><output data-energy></output></div><p class="ce-detail" data-history aria-live="polite"></p>
        </article>
        <article class="ce-partners">
          <header><p class="ce-index">PARTNER DIRECTORY</p><h2>展柜 02 · 合作伙伴名录墙</h2></header>
          <div class="ce-logowall" role="group" aria-label="客户徽标">`+partnerMatrix(hired)+`</div>
          <p class="ce-detail" data-partner-status aria-live="polite">`+partnerIntro+`</p>
        </article>
        <article class="ce-optics">
          <div class="ce-optic-copy"><header><p class="ce-index">OPTICAL BENCH</p><h2>展柜 03 · 沙盘玻璃侧向透光校准</h2></header>
            <label class="ce-angle">入射角 <output data-angle-label></output><input data-angle type="range" min="0" max="90" value="28"></label><div class="ce-scale"><span>0°</span><span>90°</span></div>
          </div><div class="ce-optic-figure">`+raySVG+`<p class="ce-detail" data-optics-status aria-live="polite"></p></div>
        </article></div>`;
    root.append(stage);
    const el=s=>stage.querySelector(s);
    const floor=el('[data-floor]'), modelSurface=el('[data-model]'), screen=el('.ce-model-screen');
    const closure=el('.ce-closed-strip'), lux=el('[data-lux]');
    const year=el('[data-year]'), dial=el('[data-dial]'), angle=el('[data-angle]');
    const useReadout=ui.textSlot(el('[data-room-use]'),[1,3,6,20,28,36,87].map(floorUse));
    const yearReadout=hired?[...readouts.slice(0,3),statuses.log]:readouts;
    const history=ui.textSlot(el('[data-history]'),yearReadout);
    const gapAlert=hired?ui.textSlot(el('[data-gap-alert]'),[{text:statuses.gap,className:'ce-alert'}]):null;
    if(gapAlert)gapAlert.className='ce-alert';
    const partnerReadouts=[partnerIntro,...names.map(partnerLabel)];
    if(hired)partnerReadouts.push(partnerLabel('非公开客户'),{text:statuses.logo,className:'ce-warning'});
    const partnerStatus=ui.textSlot(el('[data-partner-status]'),partnerReadouts);
    const opticsStatus=ui.textSlot(el('[data-optics-status]'),hired?[statuses.pane,statuses.normal]:['西翼立面反射 · 90°']);
    const west = hired && window.CMWest?.exhibit(ui, stage, changeYear);
    let zoom=1, illumination=.5, gapTimer, logoTimer,logoTarget, wasAligned=false, disposed=false;
    function updateAudio(preferLog=false) {
      if (!hired) return;
      const logVisible=year.value==='2021';
      ui.setAudioTrack(logVisible&&(preferLog||!wasAligned)?7:wasAligned?5:0);
    }
    function paintLux() {
      lux.textContent=(closed?0:Math.round(220+illumination*194+Number(floor.value)*.72))+' lx';
    }
    function updateSchedule() {
      const next=isClosed();
      if(next===closed)return;
      closed=next;
      stage.classList.toggle('ce-closed',closed);
      closure.hidden=!closed;
      paintLux();
    }
    function relight(x=.5,y=.5) {
      illumination=Math.max(0,Math.min(1,.7*x+.3*(1-y)));
      screen.style.setProperty('--lamp-x',(x*100).toFixed(1)+'%');
      screen.style.setProperty('--lamp-y',(y*100).toFixed(1)+'%');
      screen.style.setProperty('--shaft',(0.34+illumination*.60).toFixed(2));
      paintLux();
    }
    function stopGap() {
      clearTimeout(gapTimer);gapTimer=0;
      if(gapAlert)gapAlert.textContent='';
    }
    function floorChange() {
      stopGap();
      west?.clearGap?.();
      const level=Number(floor.value);
      modelSurface.innerHTML=model(level,hired);
      el('[data-floor-label]').textContent=String(level).padStart(2,'0')+'F';
      floor.setAttribute('aria-valuetext',level+' 层，'+floorUse(level));
      useReadout.textContent=floorUse(level);
      paintLux();
      const cavity=modelSurface.querySelector('[data-void]');
      if (cavity) {
        const start=()=>{if(gapTimer)return;gapTimer=setTimeout(()=>{
          if(disposed||document.hidden)return;
          gapAlert.textContent=statuses.gap;
          west?.warnGap?.();
        },4000);};
        cavity.addEventListener('pointerenter',start);
        cavity.addEventListener('pointerdown',start);
        cavity.addEventListener('focus',start);
        cavity.addEventListener('pointerleave',stopGap);
        cavity.addEventListener('pointercancel',stopGap);
        cavity.addEventListener('blur',stopGap);
      }
    }
    floor.addEventListener('input',floorChange);
    screen.addEventListener('pointermove',e=>{
      const r=screen.getBoundingClientRect();if(r.width&&r.height)relight((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    });
    screen.addEventListener('pointerleave',()=>relight());
    const zoomButtons=Array.from(stage.querySelectorAll('[data-zoom]'));
    zoomButtons.forEach(button=>button.addEventListener('click',()=>{
      zoom=Math.max(.8,Math.min(1.6,Math.round((zoom+Number(button.dataset.zoom)*.2)*10)/10));
      modelSurface.style.setProperty('--zoom',zoom);
      el('[data-scale]').textContent=Math.round(zoom*100)+'%';
      zoomButtons.forEach(b=>b.disabled=Number(b.dataset.zoom)<0?zoom<=.8:zoom>=1.6);
    }));
    function changeYear(value, trigger) {
      const sample=Math.max(2018,Math.min(2021,Math.round(value)));
      const version=sample-2018, record=energyCurve(version);
      const previous = el('[data-year-label]').textContent;
      year.value=sample;el('[data-year-label]').textContent=sample;
      year.setAttribute('aria-valuetext',sample+' 年');
      dial.style.setProperty('--turn',(-111+version*74)+'deg');
      el('[data-curve]').setAttribute('d',record.path);
      el('[data-energy]').textContent=record.relative+'%';
      history.textContent=yearReadout[version];
      updateAudio(true);
      if (trigger && sample === 2021 && previous !== '2021') west?.historic?.(trigger);
    }
    el('[data-reference]').setAttribute('d',energyCurve(0).path);
    year.addEventListener('input',()=>changeYear(Number(year.value),year));
    let drag=null,skipClick=false;
    dial.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,year:Number(year.value),id:e.pointerId};
      skipClick=false;dial.setPointerCapture(e.pointerId);
    });
    dial.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const delta=e.clientX-drag.x+(drag.y-e.clientY)*.55;
      if(Math.abs(delta)>7)skipClick=true;
      if(skipClick)changeYear(drag.year+Math.round(delta/23),dial);
    });
    dial.addEventListener('pointerup',()=>{drag=null;});
    dial.addEventListener('pointercancel',()=>{drag=null;skipClick=true;});
    dial.addEventListener('click',e=>{if(!e.detail||!skipClick)changeYear(year.value==='2021'?2018:Number(year.value)+1,dial);skipClick=false;});
    const logosPanel=el('.ce-logowall');
    const logoObject=logosPanel.closest('.ce-partners');
    let selected=null, choosingLogo=false;
    const lens=document.createElement('div');
    lens.className='ce-lens';lens.setAttribute('aria-hidden','true');
    function stopLogo() {
      clearTimeout(logoTimer);logoTimer=0;logoTarget=null;
      if(lens.isConnected)lens.remove();
      logoObject.classList.remove('ce-interference');
      partnerStatus.classList.remove('ce-warning');
      partnerStatus.textContent=selected?partnerLabel(names[Number(selected.dataset.logo)]||'非公开客户'):partnerIntro;
    }
    function moveAway(trigger) {
      if (choosingLogo || logoTarget !== trigger) return;
      const hadWarning = lens.isConnected;
      stopLogo();
      if (hadWarning) west?.recover?.(trigger);
    }
    function inspectLogo(b) {
      if(!hired||Number(b.dataset.logo)<names.length||logoTarget===b)return;
      stopLogo();logoTarget=b;
      logoTimer=setTimeout(()=>{
        if(disposed||document.hidden||logoTarget!==b)return;
        logoObject.append(lens);logoObject.classList.add('ce-interference');
        partnerStatus.classList.add('ce-warning');partnerStatus.textContent=statuses.logo;
      },2500);
    }
    for (const b of logosPanel.querySelectorAll('button')) {
      b.addEventListener('click',()=>{
        if (logoTarget === b && lens.isConnected && west) {
          choosingLogo = true;
          const opened = west.focusLogo(b,()=>{choosingLogo=false;stopLogo();});
          if (opened) return;
          choosingLogo = false;
        }
        if (selected) selected.setAttribute('aria-pressed','false');
        selected=b;b.setAttribute('aria-pressed','true');
        if(!lens.isConnected)partnerStatus.textContent=partnerLabel(names[Number(b.dataset.logo)]||'非公开客户');
        inspectLogo(b);
      });
      b.addEventListener('pointerenter',()=>inspectLogo(b));
      b.addEventListener('focus',()=>inspectLogo(b));
      b.addEventListener('blur',()=>moveAway(b));
      b.addEventListener('pointerleave',()=>moveAway(b));
      b.addEventListener('pointercancel',()=>moveAway(b));
      b.addEventListener('keydown',e=>{if(e.key==='Escape')moveAway(b);});
    }
    function setAngle() {
      const deg=Number(angle.value), theta=deg*Math.PI/180;
      const x=150-104*Math.cos(theta), y=91-78*Math.sin(theta);
      el('[data-angle-label]').textContent=deg+'°';angle.setAttribute('aria-valuetext',deg+' 度');
      el('[data-beam]').setAttribute('d','M'+x+','+y+'L150,91L'+(300-x)+','+y);
      const aligned=hired&&deg===42;
      el('.ce-optic-figure').classList.toggle('ce-aligned',aligned);
      opticsStatus.textContent=aligned?statuses.pane:hired?statuses.normal:'西翼立面反射 · '+deg+'°';
      if(aligned&&!wasAligned) {
        ui.mark('pane');
        west?.aligned?.(angle);
      }
      wasAligned=aligned;
      updateAudio();
    }
    angle.addEventListener('input',setAngle);
    const leave=()=>{stopGap();stopLogo();};
    const visibility=()=>{if(document.hidden)leave();};
    window.addEventListener('blur',leave);
    document.addEventListener('visibilitychange',visibility);
    if(hired) document.addEventListener('cmclockchange',updateSchedule);
    ui.onDispose(()=>{
      disposed=true;leave();
      window.removeEventListener('blur',leave);
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('cmclockchange',updateSchedule);
    });
    floorChange();relight();changeYear(2019);setAngle();
  };
})();
