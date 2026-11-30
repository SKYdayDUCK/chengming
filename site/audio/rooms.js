(() => {
  'use strict';

  const room = document.body.dataset.room;
  if (!room) return;

  let prescriptionReceipt = false;
  window.CMRoomAudioTrack = () => {
    const station = Number(document.getElementById('stationConsole')?.dataset.roomAudio) || 0;
    if (station >= 8) return station;
    if (prescriptionReceipt || document.querySelector('.duty-desk:not([hidden]) > details[data-room-breach][open]')) {
      return 8;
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
