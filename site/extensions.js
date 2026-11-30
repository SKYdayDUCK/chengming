(() => {
  'use strict';
  const id = name => document.getElementById(name);
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const door = document.querySelector('.door-shot');
  const instrument = id('navInstrument').querySelector('output');
  const noticeLabel = id('cmNoticeLabel');
  const noticeLead = id('cmNoticeLead');
  const dormQuote = id('cmDormQuote');
  const visitorLabel = noticeLabel.textContent;
  const visitorLead = noticeLead.textContent;
  const daytimeQuote = dormQuote.textContent;
  const nighttimeQuote = '“零点以后整层走廊都会切进低功耗暗灯模式，只有洗衣房那边还透着光。刚来的时候觉得挺贴心，后来才知道超时没拿出来的衣服第二天根本不能再去取。”';
  const floorStill = id('floorStill');
  let renderedAsEmployee, shiftQuote;

  function currentEdition() {
    const hired = CMEmployee.read().kind === 'employee';
    const now = CMClock.now();
    if (hired !== renderedAsEmployee) {
      renderedAsEmployee = hired;
      shiftQuote = CM.reserveText(dormQuote,hired ? [daytimeQuote,nighttimeQuote] : [daytimeQuote]);
    }
    root.toggleAttribute('data-home-employee', hired);
    root.toggleAttribute('data-home-tea', hired && CM.read().visits.includes('r-03'));
    root.dataset.homeShift = hired ? (CMClock.isNight(now) ? 'night' : 'day') : 'visitor';
    noticeLabel.textContent = hired ? '员工守则 · 当班生效摘录' : visitorLabel;
    noticeLead.textContent = hired
      ? '摘自本人已签收的澄明员工通用管理总则，违规记录将直接计入组织行为考核。'
      : visitorLead;
    shiftQuote.textContent = hired && now.getHours() < 6 ? nighttimeQuote : daytimeQuote;
    const quiet = hired && CMClock.activeLines('company-1',now).some(line => line.n === 2);
    for (const note of document.querySelectorAll('[data-field-note]')) {
      note.hidden = note.dataset.fieldNote === 'overnight' ? !quiet : !hired;
    }
    const photo = floorStill.parentElement.querySelector(':scope > img');
    if (hired && !photo) floorStill.after(floorStill.content.cloneNode(true));
    if (!hired && photo) photo.remove();
  }

  // Transfer the archived frames when the reader approaches their own sequence.
  const films = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const scene = entry.target;
      const images = [...scene.querySelectorAll('img[data-film-src]')];
      if (scene.id === 'end') images.push(id('scare').querySelector('img'));
      for (const image of images) {
        image.src = image.dataset.filmSrc;
        delete image.dataset.filmSrc;
      }
      films.unobserve(scene);
    }
  }, {rootMargin:'90% 0px'});
  for (const scene of document.querySelectorAll('#night,#corridor,.door-sequence,#end')) films.observe(scene);

  let pending = false;
  function updateScroll() {
    pending = false;
    const fraction = Math.min(1,scrollY / Math.max(1,document.documentElement.scrollHeight - innerHeight));
    instrument.textContent = Math.round(420 - fraction * 220);
    door.classList.toggle('near', door.parentElement.getBoundingClientRect().top < -innerHeight * .18);
  }
  function queueScroll() {
    if (!pending) { pending = true; requestAnimationFrame(updateScroll); }
  }
  addEventListener('scroll',queueScroll,{passive:true});
  addEventListener('resize',queueScroll);
  updateScroll();

  const tower = id('towerFrame');
  tower.addEventListener('pointermove',event => {
    if (motion.matches || event.pointerType !== 'mouse') return;
    const bounds = tower.getBoundingClientRect();
    tower.style.setProperty('--refraction', ((event.clientX - bounds.left) / bounds.width * 100).toFixed(1)+'%');
  });
  tower.addEventListener('pointerleave',() => tower.style.removeProperty('--refraction'));

  const entryPoint = ['#careers','#night','#rules','#manifesto','#people','#products','#security87'].includes(location.hash)
    ? document.querySelector(location.hash) : null;
  if (entryPoint || location.hash === '#security87') for (const button of [id('enterSound'),id('enterMute')]) {
    button.addEventListener('click',() => (entryPoint || document.querySelector('.shift-slip')).scrollIntoView(),{once:true});
  }

  const chosen = id('selectedJob');
  for (const anchor of document.querySelectorAll('.job-entry')) {
    anchor.addEventListener('click',() => {
      chosen.hidden=false;
      chosen.textContent=anchor.closest('.job').querySelector('b').textContent;
      if (!id('nameInput').disabled) id('nameInput').focus({preventScroll:true});
    });
  }

  // The original enrollment gate is reinitialized if another tab issues or revokes the badge.
  function resume() {
    if ((CMEmployee.read().kind === 'employee') !== document.body.classList.contains('infected')) {
      location.reload();
      return;
    }
    currentEdition();
  }
  addEventListener('storage',resume);
  addEventListener('pageshow',resume);
  addEventListener('focus',resume);
  document.addEventListener('visibilitychange',() => { if(!document.hidden) resume(); });
  document.addEventListener('cmclockchange',currentEdition);
  new MutationObserver(currentEdition).observe(id('badgeWrap'),{attributes:true,attributeFilter:['class']});
  currentEdition();
})();
