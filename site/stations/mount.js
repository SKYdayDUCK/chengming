(() => {
  'use strict';
  const room = document.body.dataset.room;
  const root = document.getElementById('stationConsole');
  const mount = window.CMStations[room];
  const evidence = {exhibit:['pane'], pantry:['saucer'], library:['leaf','shelf'], print:['stamp'], server:['rack']};
  if (!mount || !root) return;
  let edition;
  let cleanups = [];
  function reserveChoices(controls, choices) {
    const stack = document.createElement('div');
    stack.className = 'station-choice-stack';
    controls.replaceWith(stack);
    stack.append(controls);
    for (const labels of choices) {
      const sample = controls.cloneNode(false);
      sample.classList.add('station-choice-sample');
      sample.inert = true;
      sample.setAttribute('aria-hidden','true');
      for (const label of labels) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.stationChoice = label;
        sample.append(button);
      }
      stack.append(sample);
    }
  }
  function release() {
    for (const cleanup of cleanups.splice(0)) cleanup();
    root.replaceChildren();
    setAudioTrack(0);
  }
  function setAudioTrack(track) {
    if ((Number(root.dataset.roomAudio) || 0) === track) return;
    if (track) root.dataset.roomAudio = String(track);
    else delete root.dataset.roomAudio;
    document.dispatchEvent(new Event('cm:roomaudio'));
  }
  function render() {
    const hired = CMEmployee.read().kind === 'employee';
    const night = hired && CMClock.isNight();
    const key = [CMEmployee.owner?.() || '', hired, night].join('/');
    if (key === edition) return;
    release();
    edition = key;
    mount({
      root, hired, night, textSlot: CM.reserveText, reserveChoices, setAudioTrack,
      get date() { return CMClock.now(); },
      onDispose: cleanup => cleanups.push(cleanup),
      svg: (inner, viewBox = '0 0 500 300') => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+viewBox+'" aria-hidden="true">'+inner+'</svg>',
      mark(key) {
        if (!evidence[room]?.includes(key) || CMEmployee.read().kind !== 'employee') return;
        CM.mark(key);
        document.dispatchEvent(new Event('cmstationmark'));
      }
    });
  }
  document.addEventListener('cmshift',render);
  document.addEventListener('cmidentitychange',render);
  window.addEventListener('storage',event => {
    if (event.key === CMEmployee.key || event.key === null) render();
  });
  window.addEventListener('pagehide',() => {release();edition=undefined;});
  window.addEventListener('pageshow',render);
  render();
})();
