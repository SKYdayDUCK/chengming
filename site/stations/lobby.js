window.CMStations ||= {};
window.CMStations.lobby = function (ui) {
  const {root, hired} = ui;
  const night = hired && ui.night;
  const visitorRoutes = [
    ['预约换证','主入口 → 旋转门 → 左侧接待前台','请提前十分钟抵达一楼大厅，凭预约短信与有效证件于前台换取访客证。','M209 289V234Q211 203 194 181L132 134H64'],
    ['无障碍通道','主入口 → 右侧宽体通道 → 等候区','大厅入口右侧设有访客短时等候沙发，靠内侧设有宽体平缓无障碍通道。','M300 287V206Q300 191 316 191H344V94'],
    ['西翼展厅','接待前台 → 西翼连廊 → 企业展厅','沿西侧标识步行二十米即可抵达企业展厅入口。','M64 135H104V76H31']
  ];
  const employeeRoutes = [
    ['入楼记录','旋转门 A · 入楼计数 01','工程部更换第三片玻璃防撞贴后执行空转测试。门翼旋转完整一圈，门禁后台却记入一次有效入楼，无对应离楼记录。','M210 291V215Q258 179 214 138L161 100'],
    ['离楼记录','旋转门 A · 离楼计数 00','当班测试员全程立于门外。后台回传的抓拍画面里，玻璃内侧反光映出一名佩戴旧版灰白挂绳的人员正穿门返回大厅。','M164 99L203 127C284 149 260 238 205 225S151 169 201 146L167 99'],
    ['立柱监控','一楼中央 · 立柱后方','若大厅出现未佩戴工牌且情绪失控的陌生人员，请立即退至立柱后方保持安静，严禁上前阻拦或搭话，等待物业处置。','M209 287V235Q171 202 145 204H90V188']
  ];
  const routes = hired ? employeeRoutes : visitorRoutes;
  if (night) {
    routes[0][2]='主旋转门已锁闭并切断驱动电源。凌晨清点当日签发的四十二张访客证时，回收箱内共计四十三张。';
    routes[1][2]='第四十三张访客证无条码信息，背面印着当班值守人员的姓名与工号。前台台账查无此证的签发记录。';
  }
  const ticks = Array.from({length:60},(_,i)=>'<path d="M210 63v'+(i%5===0?'11':'5')+'" transform="rotate('+i*6+' 210 164)"/>').join('');
  const arms = [0,120,240].map(a=>'<g transform="rotate('+a+' 210 164)"><path d="M210 164L210 78"/><path d="M215 155V80" opacity=".42"/></g>').join('');
  const diagram = ui.svg(`
    <defs><pattern id="lbDots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="currentColor" opacity=".19"/></pattern></defs>
    <rect width="420" height="319" fill="url(#lbDots)"/>
    <g class="lb-structure"><path d="M18 87H103V34H311V70H394M17 256H121V291M311 291V244H394M26 99H113M310 80H394"/><path d="M76 179h20v25H76zM324 179h20v25h-20z"/><path d="M24 131h60v17H24zM326 94h46v37h-46z"/></g>
    <g class="lb-ticks">${ticks}</g>
    <g class="lb-rim"><path d="M150 99a88 88 0 0 0 0 131M270 99a88 88 0 0 1 0 131"/><path d="M145 94a96 96 0 0 0 0 141M275 94a96 96 0 0 1 0 141"/></g>
    <g class="lb-rotor">${arms}</g><circle cx="210" cy="164" r="7" class="lb-hub"/>
    ${night?'<path class="lb-loop" d="M193 260C291 214 243 110 193 136C142 155 181 228 216 221Q249 209 253 190"/>':''}
    <path class="lb-trace" d=""/><circle class="lb-endpoint" r="4"/>
    <g class="lb-annotations"><text x="22" y="122">接待前台</text><text x="322" y="85">等候区</text><text x="25" y="68">西翼</text><text x="211" y="311" text-anchor="middle">主入口</text></g>`, '0 0 420 319');
  root.innerHTML = `<div class="lb-station${night?' lb-late':''}"><div class="lb-plate"><div class="lb-strip"><span>1F / A</span><span>${hired?'门禁安防监测':'主入口通行动线'}</span></div>${diagram}</div><div class="lb-manual"><h2>${hired?'门禁记录':'来访指引'}</h2><div class="lb-route-buttons" role="group" aria-label="${hired?'选择监测记录':'选择通行路线'}">${routes.map(([title],i)=>'<button type="button" data-route="'+i+'">'+title+'</button>').join('')}</div><div class="lb-readout" role="status"><b></b><p></p></div>${hired?'<div class="lb-clock" hidden><div><b>中央雕塑投影</b><time></time></div><progress aria-label="正午投影时段" max="1800" value="0"></progress><p>切勿站立于中央雕塑投射的阴影中心。</p></div>':''}</div></div>`;
  const buttons = [...root.querySelectorAll('[data-route]')];
  const plot = root.querySelector('.lb-trace');
  const end = root.querySelector('.lb-endpoint');
  const routeLabel = ui.textSlot(root.querySelector('.lb-readout b'), routes.map(([,label])=>label));
  const routeCopy = ui.textSlot(root.querySelector('.lb-readout p'), routes.map(([,,copy])=>copy));
  function route(index) {
    const [,label,copy,path] = routes[index];
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    routeLabel.textContent=label;
    routeCopy.textContent=copy;
    plot.setAttribute('d',path);
    const point = plot.getPointAtLength(plot.getTotalLength());
    end.setAttribute('cx',point.x);end.setAttribute('cy',point.y);
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>route(i)));
  route(night?1:0);
  if (!hired) return;
  window.CMWest?.lobby(ui, route, routeLabel);
  const shadow = root.querySelector('.lb-clock');
  function update() {
    const date = window.CMClock?.now() || new Date();
    const seconds = date.getMinutes()*60 + date.getSeconds();
    shadow.hidden = date.getHours() !== 12 || seconds>=1800;
    if (shadow.hidden) return;
    shadow.querySelector('progress').value=seconds;
    shadow.querySelector('time').textContent='12:00–12:30';
  }
  update();
  const id=setInterval(update,1000);
  ui.onDispose(()=>clearInterval(id));
};
