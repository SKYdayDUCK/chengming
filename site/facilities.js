(() => {
  'use strict';

  const light = document.getElementById('deskLight');
  const photo = document.getElementById('roomPhoto');
  const mealSlip = document.getElementById('mealSlip');
  const seats = [...document.querySelectorAll('[data-seat]')];
  const seatGuide = document.getElementById('seatGuide');
  const staff = () => CMEmployee.read().kind === 'employee';
  const staffNight = () => staff() && CMClock.isNight(CMClock.now());
  const brightnessCopy = {
    visitor: ['把光调到手写本上，留意桌面和窗的明暗。'],
    day: ['已切入屏幕工作档，显示器反光减弱，窗边探头与桌面校准值一致。',
      '已切入阅读档，手写区照度随旋钮平滑抬升。同排压力垫后台读数未随离席归零。'],
    night: ['旋钮已切至低照度。后台监测到远端空置工位仍在以每分钟四十次的稳定频率上报空格键敲击。',
      '当前工位照度已上调。最内侧那张空工位的独立阅读灯未响应中控指令。']
  };
  const seatPrompts = {
    visitor: '轻点座位，查看会场视线。',
    day: '会务联调模式 · 点选席位查看座椅回弹与拾音电平自检。',
    night: '散场清点异常 · 八席签入，九次椅面回弹。当前处于黑灯闭馆态，严禁滞留。'
  };
  const lux = light && document.getElementById('lux');
  const brightnessNote = light?.closest('.facility-tool').querySelector('p');
  let lightCopy, seatCopy, hired;
  let selectedSeat = null;
  const edition = () => !staff() ? 'visitor' : staffNight() ? 'night' : 'day';

  function brightness() {
    if (!light) return;
    const value = Number(light.value);
    lux.textContent = value + ' lx';
    light.setAttribute('aria-valuetext',value + ' 勒克斯');
    photo.style.filter = 'brightness('+(0.66+(value-220)/600)+')';
    const copy = brightnessCopy[edition()];
    lightCopy.textContent = copy[Number(value > 420)] || copy[0];
  }
  light?.addEventListener('input',brightness);

  function showMeal() {
    if (!mealSlip || mealSlip.closest('#stationConsole') || mealSlip.querySelector('.cm-text-stack')) return;
    const meal = CMClock.meal(CMClock.now());
    mealSlip.textContent = meal.title + '　·　' + meal.menu;
  }

  function seatNote(seat, mode) {
    const aisle = seat.endsWith('1') || seat.endsWith('4');
    let text;
    if (mode === 'night') text = seat === 'B03' ? '该座号本场未开放预约，但压力后台持续上报在座信号，现场椅面呈放平状态。' : '周围座椅均已翻起归位，过道监控画面在黑灯后出现明显颗粒雪花噪点。';
    else if (mode === 'day') text = seat === 'B03' ? '该席位下方传感器上报两次座椅回弹，会务员现场仅手动折起一次椅面。' : aisle ? '靠近东门拾音通道正常，黑西装引导员站位位于此排侧后方。' : '主讲台话筒与中区声场同步，大屏当前无跨频信号失真。';
    else text = aisle ? '靠近东门过道，便于快速进出与联系引导员。' : seat.startsWith('A') ? '前排中轴席位，可清晰查看主讲台演示与大屏细节。' : '中区标准听众席，视线越过前排椅背，直视主幕布中央。';
    return seat + '　' + text;
  }
  function showSeat() {
    if (!seatCopy) return;
    const mode = edition();
    seatCopy.textContent = selectedSeat ? seatNote(selectedSeat.dataset.seat,mode) : seatPrompts[mode];
  }
  seats.forEach(button => button.addEventListener('click', () => {
    selectedSeat = button;
    seats.forEach(seat => seat.setAttribute('aria-pressed',String(seat === button)));
    showSeat();
  }));
  function render() {
    if (hired !== staff()) {
      hired = staff();
      const modes = hired ? ['day','night'] : ['visitor'];
      if (brightnessNote) lightCopy = CM.reserveText(brightnessNote, modes.flatMap(mode => brightnessCopy[mode]));
      if (seatGuide) seatCopy = CM.reserveText(seatGuide, modes.flatMap(mode => [
        seatPrompts[mode], ...seats.map(seat => seatNote(seat.dataset.seat,mode))
      ]));
    }
    brightness(); showMeal(); showSeat();
  }
  document.addEventListener('cmshift', render);
  document.addEventListener('cmclockchange', showMeal);
  window.addEventListener('pageshow',render);
  render();
})();
