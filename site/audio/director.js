(() => {
  'use strict';

  const engine = window.ChengmingAudioEngine;
  if (!engine) return;

  const body = document.body;
  const {room, record, center} = body.dataset;
  const corridor = document.getElementById('corridor');
  const homeNight = corridor && document.getElementById('night');
  const homeSettleTime = 2400;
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
  let homeScene = 'day';
  let homeCandidate;
  let homeTimer;
  let homeCue;

  function visibleTicket(ticket) {
    return ticket?.open && !ticket.closest('[hidden]');
  }

  function atViewportMiddle(section, last = section) {
    const middle = window.innerHeight * .5;
    return section && section.getBoundingClientRect().top <= middle && last.getBoundingClientRect().bottom > middle;
  }

  function homePool(employee, shift) {
    if (!body.classList.contains('locked')) {
      // Read deeper before entering a scene, and scroll back farther before leaving it.
      const reached = (section, wasReached) =>
        section.getBoundingClientRect().top <= window.innerHeight * (wasReached ? .62 : .38);
      if (reached(corridor, homeScene === 'corridor')) homeScene = 'corridor';
      else if (reached(homeNight, homeScene !== 'day')) homeScene = 'night';
      else homeScene = 'day';
    }
    if (homeScene === 'corridor') return 'HORROR_BREACH';
    if (homeScene === 'night' || shift?.night) return 'NIGHT_GENERAL';
    return employee ? 'DAY_OFFICE' : 'PUBLIC_HOME';
  }

  function clearHomeCandidate() {
    clearTimeout(homeTimer);
    homeTimer = undefined;
    homeCandidate = undefined;
  }

  function applyPool(pool, options) {
    if (pool === appliedPool && !options?.fromStart) return;
    appliedPool = pool;
    engine.setPool(pool, options);
  }

  function incidentBreach() {
    return body.hasAttribute('data-cm-case-frozen') &&
      document.querySelector('.cm-incident-l3[open] [data-breach]');
  }

  function refreshHome(confirmedPool) {
    const employee = window.CMEmployee?.read().kind === 'employee';
    const cue = employee && incidentBreach() ? 'CRISIS_TERMINATION' :
      body.hasAttribute('data-cm-attendance-takeover') ? 'HORROR_BREACH' : undefined;
    if (cue) {
      clearHomeCandidate();
      if (cue !== homeCue) {
        homeCue = cue;
        applyPool(cue, {fromStart: true});
      }
      return;
    }

    const shift = employee && window.CMClock?.shift(window.CMClock.now());
    const pool = homePool(employee, shift);
    if (appliedPool === undefined || homeCue) {
      clearHomeCandidate();
      homeCue = undefined;
      applyPool(pool, {defer: true});
      return;
    }
    if (document.hidden) {
      clearHomeCandidate();
      return;
    }
    if (pool === homeCandidate && pool !== confirmedPool) return;
    clearHomeCandidate();
    if (pool === appliedPool) return;
    if (pool === confirmedPool) {
      applyPool(pool, {defer: true});
      return;
    }

    // Leaving a scene withdraws its queued preference before we settle on the next one.
    const activePool = engine.getState().currentPoolId;
    applyPool(activePool, {defer: true});
    if (pool === appliedPool) return;
    homeCandidate = pool;
    homeTimer = setTimeout(() => refreshHome(pool), homeSettleTime);
  }

  function selectedPool() {
    const employee = window.CMEmployee?.read().kind === 'employee';
    const shift = employee && window.CMClock?.shift(window.CMClock.now());
    const roomPool = employee && room ? window.CMRoomAudioPool?.() : null;
    const meal = standaloneMeal ? body.dataset.disposition : mealDialog?.open && mealDialog.dataset.disposition;
    const unlocked = employee && body.dataset.reelState === 'film';

    const employeeCrisis = employee && (incidentBreach() ||
      crisisMeals.has(meal) || roomPool === 'CRISIS_TERMINATION' || (record === 'r-03' && unlocked && flashPlayback));
    if (employeeCrisis) return 'CRISIS_TERMINATION';

    if (shift?.focus || roomPool === 'HORROR_BREACH' || (room === 'washroom' && shift?.night)) return 'HORROR_BREACH';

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
    if (corridor) refreshHome();
    else applyPool(selectedPool());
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

  if (corridor) {
    document.addEventListener('cm:homeaudio', () => {
      if (homeCue || body.hasAttribute('data-cm-attendance-takeover')) refreshHome();
    });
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
    'cm:homeenter', 'cm:mealreceipt', 'cm:roomaudio', 'visibilitychange']) {
    document.addEventListener(type, refresh);
  }
  document.addEventListener('cmcasestatechange', () => {
    if (body.hasAttribute('data-cm-case-frozen')) refreshScroll();
  });
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === window.CMEmployee?.key) refresh();
  });
  refresh();
})();
