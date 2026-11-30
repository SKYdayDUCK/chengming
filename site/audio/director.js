(() => {
  'use strict';

  const engine = window.ChengmingAudioEngine;
  if (!engine) return;

  const body = document.body;
  const {room, record, center} = body.dataset;
  const corridor = document.getElementById('corridor');
  const glassDoor = corridor && document.querySelector('.door-sequence');
  const showroomNight = body.classList.contains('showroom') && document.getElementById('shift');
  const recordTracks = {'r-03': 4, 'w-17': 5, 'b-07': 6, 'a-04': 7};
  const roomTracks = {server: 6, library: 7};
  const crisisMeals = new Set(['meal-unreported', 'meal-off-menu']);
  const mealDialog = document.getElementById('meal-receipt');
  const standaloneMeal = body.classList.contains('ending-page');
  const staffTickets = center === 'staff' ? new Map([
    [document.querySelector('#staffRecords details[data-mark="cupReceipt"]'), 4],
    [document.querySelector('#staffRecords details[data-mark="leave"]'), 7]
  ].filter(([ticket]) => ticket)) : new Map();

  let latestTicket;
  let flashPlayback = false;
  let appliedTrack;
  let scrollFrame;

  function visibleTicket(ticket) {
    return ticket?.open && !ticket.closest('[hidden]');
  }

  function selectedTrack() {
    const employee = window.CMEmployee?.read().kind === 'employee';
    const night = employee && window.CMClock?.isNight();
    const roomTrack = employee && room ? window.CMRoomAudioTrack?.() || 0 : 0;
    const viewportMiddle = window.innerHeight * .5;
    const inCorridor = corridor && corridor.getBoundingClientRect().top <= viewportMiddle &&
      (glassDoor || corridor).getBoundingClientRect().bottom > viewportMiddle;
    const meal = standaloneMeal ? body.dataset.disposition : mealDialog?.open && mealDialog.dataset.disposition;
    const unlocked = employee && body.dataset.reelState === 'film';

    if (roomTrack === 9 || body.hasAttribute('data-cm-case-frozen') ||
        body.hasAttribute('data-cm-attendance-takeover') || inCorridor || crisisMeals.has(meal) ||
        (record === 'r-03' && unlocked && flashPlayback)) return 9;

    if (roomTrack === 8 || (room === 'washroom' && night)) return 8;

    if (roomTrack >= 4 && roomTrack <= 7) return roomTrack;
    if (record) return unlocked ? recordTracks[record] || 7 : 7;
    if (employee && roomTracks[room]) return roomTracks[room];
    if (employee && staffTickets.size) {
      if (visibleTicket(latestTicket)) return staffTickets.get(latestTicket);
      for (const [ticket, track] of staffTickets) {
        if (visibleTicket(ticket)) return track;
      }
    }

    // The home page first replaces public copy at the third scroll stage.
    if (corridor) return body.classList.contains('s3') ? 3 : 1;
    if (showroomNight && showroomNight.getBoundingClientRect().top <= window.innerHeight * .4) return 3;
    return employee ? (night ? 3 : 2) : 1;
  }

  function refresh() {
    const track = selectedTrack();
    if (track === appliedTrack) return;
    appliedTrack = track;
    engine.setTrack(track);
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
