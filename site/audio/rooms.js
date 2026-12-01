(() => {
  'use strict';

  const room = document.body.dataset.room;
  if (!room) return;

  const stationPools = new Map([
    [4, 'R03'], [5, 'W17'], [6, 'B07'], [7, 'A04'],
    [8, 'HORROR_BREACH'], [9, 'CRISIS_TERMINATION']
  ]);
  let prescriptionReceipt = false;
  window.CMRoomAudioPool = () => {
    const station = stationPools.get(Number(document.getElementById('stationConsole')?.dataset.roomAudio));
    if (station === 'CRISIS_TERMINATION') return station;
    if (prescriptionReceipt || document.querySelector('.duty-desk:not([hidden]) > details[data-room-breach][open]')) {
      return 'HORROR_BREACH';
    }
    return station;
  };

  if (room === 'clinic') {
    document.addEventListener('cm:localreceipt', ({detail}) => {
      if (detail.id !== 'CL-03' || detail.active === prescriptionReceipt) return;
      prescriptionReceipt = detail.active;
      document.dispatchEvent(new Event('cm:roomaudio'));
    });
    window.addEventListener('pagehide', () => { prescriptionReceipt = false; });
  }
})();
