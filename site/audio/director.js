(() => {
  'use strict';

  const engine = window.ChengmingAudioEngine;
  if (!engine) return;

  const body = document.body;
  const {room, record, center} = body.dataset;
  const corridor = document.getElementById('corridor');
  const glassDoor = corridor && document.querySelector('.door-sequence');
  const attendance = corridor && document.getElementById('end');
  const homeNight = corridor && document.getElementById('night');
  const showroom = body.classList.contains('showroom');
  const showroomNight = showroom && document.getElementById('shift');
  const showroomNightEnd = showroom && (document.querySelector('.closing') || document.getElementById('afterFilm'));
  const recordPools = {'r-03': 'R03', 'w-17': 'W17', 'b-07': 'B07', 'a-04': 'A04'};
  const quietRooms = new Set(['library', 'exhibit', 'auditorium', 'lounge']);
  const lifeRooms = new Set(['dorm', 'laundry', 'canteen', 'pantry', 'gym', 'clinic', 'massage', 'salon', 'washroom']);
  const nightQuietRooms = new Set(['lift', 'stairs', 'booth', 'library']);
  const crisisMeals = new Set(['meal-unreported', 'meal-off-menu']);
  const mealDialog = document.getElementById('meal-receipt');
  const standaloneMeal = body.classList.contains('ending-page');
  const staffTickets = center === 'staff' ? new Map([
    [document.querySelector('#staffRecords details[data-mark="cupReceipt"]'), 'R03'],
    [document.querySelector('#staffRecords details[data-mark="leave"]'), 'A04']
  ].filter(([ticket]) => ticket)) : new Map();

  let latestTicket;
  let flashPlayback = false;
  let appliedPool;
  let scrollFrame;

  function visibleTicket(ticket) {
    return ticket?.open && !ticket.closest('[hidden]');
  }

  function atViewportMiddle(section, last = section) {
    const middle = window.innerHeight * .5;
    return section && section.getBoundingClientRect().top <= middle && last.getBoundingClientRect().bottom > middle;
  }

  function selectedPool() {
    const employee = window.CMEmployee?.read().kind === 'employee';
    const shift = employee && window.CMClock?.shift(window.CMClock.now());
    const roomPool = employee && room ? window.CMRoomAudioPool?.() : null;
    const meal = standaloneMeal ? body.dataset.disposition : mealDialog?.open && mealDialog.dataset.disposition;
    const unlocked = employee && body.dataset.reelState === 'film';

    const homeCrisis = body.hasAttribute('data-cm-attendance-takeover') ||
      atViewportMiddle(corridor, glassDoor || corridor) || atViewportMiddle(attendance);
    const employeeCrisis = employee && (body.hasAttribute('data-cm-case-frozen') ||
      crisisMeals.has(meal) || roomPool === 'CRISIS_TERMINATION' || (record === 'r-03' && unlocked && flashPlayback));
    if (homeCrisis || employeeCrisis) return 'CRISIS_TERMINATION';

    if (shift?.focus || roomPool === 'HORROR_BREACH' || (room === 'washroom' && shift?.night)) return 'HORROR_BREACH';

    // The home page visibly replaces its public copy as the visitor scrolls.
    if (corridor) {
      if (body.classList.contains('s3') || atViewportMiddle(homeNight) || shift?.night) return 'NIGHT_GENERAL';
      return employee ? 'DAY_OFFICE' : 'PUBLIC_HOME';
    }
    if (atViewportMiddle(showroomNight, showroomNightEnd || showroomNight)) return 'NIGHT_GENERAL';
    if (!employee) return showroom ? 'PUBLIC_SHOWROOM' : 'PUBLIC_CAMPUS';

    if (roomPool) return roomPool;
    if (record) return unlocked ? recordPools[record] || 'A04' : 'A04';
    if (room === 'server') return 'B07';
    if (staffTickets.size) {
      if (visibleTicket(latestTicket)) return staffTickets.get(latestTicket);
      for (const [ticket, pool] of staffTickets) {
        if (visibleTicket(ticket)) return pool;
      }
    }

    if (shift?.night) return nightQuietRooms.has(room) ? 'NIGHT_QUIET' : 'NIGHT_GENERAL';
    if (quietRooms.has(room)) return 'DAY_QUIET';
    if (lifeRooms.has(room) || standaloneMeal) return 'DAY_LIFE';
    return 'DAY_OFFICE';
  }

  function refresh() {
    const pool = selectedPool();
    if (pool === appliedPool) return;
    appliedPool = pool;
    engine.setPool(pool);
  }

  function refreshScroll() {
    if (scrollFrame !== undefined) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = undefined;
      refresh();
    });
  }

  if (corridor || showroomNight) {
    window.addEventListener('scroll', refreshScroll, {passive: true});
    window.addEventListener('resize', refreshScroll);
    window.addEventListener('load', refreshScroll, {once: true});
    window.addEventListener('hashchange', refreshScroll);
  }

  if (staffTickets.size) {
    document.addEventListener('toggle', event => {
      const ticket = event.target;
      if (!staffTickets.has(ticket)) return;
      if (ticket.open) latestTicket = ticket;
      refresh();
    }, true);
  }

  if (record === 'r-03') {
    document.addEventListener('cm:localreceipt', event => {
      if (event.detail.id !== 'H06') return;
      flashPlayback = event.detail.active;
      refresh();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) flashPlayback = false;
    });
  }

  for (const type of ['cmidentitychange', 'cmclockchange', 'cmreelchange', 'cmcasefreeze',
    'cm:homeaudio', 'cm:mealreceipt', 'cm:roomaudio', 'visibilitychange']) {
    document.addEventListener(type, refresh);
  }
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === window.CMEmployee?.key) refresh();
  });
  refresh();
})();
