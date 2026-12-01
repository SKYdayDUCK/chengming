(() => {
  'use strict';

  const voicePhases = {
    off: '已关闭',
    consent: '待授权',
    requesting: '等待授权',
    restoring: '检查权限',
    standby: '待命',
    waiting: '等待下次',
    opening: '准备采音',
    listening: '正在监听',
    recording: '正在录音',
    pending: '等待倒放',
    playing: '正在倒放'
  };
  const voiceIssues = {
    insecure: '需要安全连接',
    unsupported: '浏览器不支持',
    denied: '授权被拒',
    'no-device': '未找到麦克风',
    unavailable: '麦克风不可用',
    timeout: '授权超时'
  };

  function mountVoiceControls(host, eye) {
    const voice = window.CMVoiceEcho;
    if (!voice) return null;
    const hint = eye.clock.querySelector('.cm-eye-hint');
    eye.clock.insertAdjacentHTML('beforeend', `
      <div class="cm-voice-entry" hidden>
        <button class="cm-voice-trigger" type="button">
          <span class="cm-voice-name">麦克风回声</span>
          <span class="cm-voice-status" aria-hidden="true"></span>
        </button>
      </div>
    `);
    host.insertAdjacentHTML('beforeend', `
      <span class="cm-voice-capture" aria-hidden="true" hidden></span>
      <span class="cm-voice-announcement" role="status"></span>
    `);
    const entry = eye.clock.querySelector('.cm-voice-entry');
    const trigger = entry.querySelector('.cm-voice-trigger');
    const name = entry.querySelector('.cm-voice-name');
    const status = entry.querySelector('.cm-voice-status');
    const capture = host.querySelector('.cm-voice-capture');
    const announcement = host.querySelector('.cm-voice-announcement');
    const canStop = ({authorized, enabled, phase}) => authorized || (enabled && phase !== 'consent');

    function render() {
      const state = voice.read();
      const {eligible, available, authorized, phase, error} = state;
      if (!eligible) {
        if (!entry.hidden) entry.before(hint);
        entry.hidden = capture.hidden = true;
        announcement.textContent = '';
        eye.clock.removeAttribute('data-voice-controls');
        host.removeAttribute('data-voice-phase');
        return;
      }

      if (entry.hidden) {
        entry.prepend(hint);
        entry.hidden = false;
        eye.clock.setAttribute('data-voice-controls', '');
      }
      host.dataset.voicePhase = phase;
      const label = voiceIssues[error] || voicePhases[phase];
      let action = '';
      if (canStop(state)) action = '关闭';
      else if (available) action = error ? '重试' : phase === 'consent' ? '授权' : '开启';
      const authorization = authorized && !error ? '已授权' : '';
      name.textContent = authorized ? '关闭麦克风回声' : '麦克风回声';
      status.textContent = authorized
        ? [phase === 'playing' ? '' : authorization, label].filter(Boolean).join(' · ')
        : [label, action].filter(Boolean).join(' · ');
      const accessibleLabel = [`${action}麦克风回声`, authorization, label].filter(Boolean).join('，');
      trigger.setAttribute('aria-label', accessibleLabel);
      trigger.setAttribute('aria-disabled', String(!action));
      capture.hidden = phase !== 'listening' && phase !== 'recording';
      capture.textContent = phase === 'recording' ? '录音' : '监听';
      const announcementText = capture.hidden ? '' : `麦克风回声，${label}`;
      if (announcement.textContent !== announcementText) announcement.textContent = announcementText;
    }

    trigger.addEventListener('click', () => {
      const state = voice.read();
      if (canStop(state)) voice.disable();
      else if (state.available) voice.enable();
    });
    for (const event of ['cm:voicechange', 'cmidentitychange', 'visibilitychange']) {
      document.addEventListener(event, render);
    }
    return {render, isControl: target => trigger.contains(target)};
  }

  function mount() {
    const engine = window.ChengmingAudioEngine;
    const nav = document.querySelector(
      '#nav .nav-right, #nav .nav-actions, .corp-header .bar-end, .binder-header, .record-bar, .archive-bar-inner'
    );
    if (!engine || !window.CMEyeDial || !nav || nav.querySelector('.cm-acoustic')) return;
    const host = document.createElement('div');
    host.className = 'cm-acoustic';
    host.setAttribute('role', 'group');
    host.setAttribute('aria-label', '音乐与音量');
    nav.insertBefore(host, nav.querySelector(':scope > .mobile-nav'));
    const eye = CMEyeDial.mount(host, engine.getLevels);
    const skip = document.createElement('button');
    skip.className = 'cm-eye-next';
    skip.type = 'button';
    skip.setAttribute('data-cm-audio-next', '');
    skip.setAttribute('aria-label', '下一首');
    const controls = document.createElement('div');
    controls.className = 'cm-eye-controls';
    eye.slider.before(controls);
    controls.append(eye.slider, skip);
    const isEyeTarget = target => eye.button.contains(target) || eye.clock.contains(target);
    const isVolumeTarget = target => isEyeTarget(target) && target !== skip && !voiceControls?.isControl(target);
    let state = engine.getState();
    let open = false, hovering = false, keyboardFocus = false, touchOpen = false;
    let dismissed = false, usingKeyboard = false, pointer = null;
    let timeout, leaveTimeout, changingFromClock = false;
    let startTime = 0, startVolume = 0;
    const voiceControls = mountVoiceControls(host, eye);
    const percent = () => Math.round(state.volume * 100);
    const canCountDown = () => open && state.playing && pointer === null && !document.hidden &&
      (hovering || keyboardFocus || touchOpen);
    const secondsLeft = () => Math.max(0, Math.ceil(startVolume - (performance.now() - startTime) / 1000));

    function paint(seconds = percent()) {
      host.dataset.track = state.track;
      skip.disabled = !state.canSkip;
      eye.render({
        enabled: state.playing, volume: state.volume, remaining: seconds, open,
        channel: state.channel, title: state.title
      });
    }

    function advance() {
      if (!canCountDown()) return;
      const elapsed = Math.max(0, (performance.now() - startTime) / 1000);
      const seconds = Math.max(0, Math.ceil(startVolume - elapsed));
      const target = seconds === 0 ? 0 : startVolume - 2 * Math.floor(elapsed / 2);
      if (percent() !== target) {
        changingFromClock = true;
        try { engine.setVolume(target / 100, {automatic: true}); }
        finally { changingFromClock = false; }
      }
      paint(seconds);
      if (seconds > 0 && canCountDown()) {
        const nextSecond = Math.floor(elapsed) + 1;
        timeout = setTimeout(advance, Math.max(1, startTime + nextSecond * 1000 - performance.now()));
      }
    }

    function resetClock() {
      clearTimeout(timeout);
      startTime = performance.now();
      startVolume = percent();
      if (canCountDown()) advance();
      else paint();
    }

    function syncOpen() {
      const next = !dismissed && !document.hidden && (hovering || keyboardFocus || touchOpen || pointer !== null);
      if (next === open) return;
      open = next;
      resetClock();
    }

    document.addEventListener('cm:audiochange', () => {
      const previous = state;
      state = engine.getState();
      if (changingFromClock) return;
      if (previous.volume !== state.volume || previous.playing !== state.playing) resetClock();
      else paint(canCountDown() ? secondsLeft() : percent());
    });

    function enterProjection(event) {
      if (event.pointerType === 'touch') return;
      clearTimeout(leaveTimeout);
      const returning = open && !hovering && !keyboardFocus && !touchOpen;
      hovering = true;
      dismissed = false;
      if (returning && canCountDown()) {
        clearTimeout(timeout);
        advance();
      } else syncOpen();
    }
    function leaveProjection(event) {
      if (event.pointerType === 'touch') return;
      hovering = false;
      // Allow the pointer to cross the projection beam without spending another tick.
      if (!keyboardFocus && !touchOpen && pointer === null) clearTimeout(timeout);
      clearTimeout(leaveTimeout);
      leaveTimeout = setTimeout(syncOpen, 160);
    }
    for (const surface of [eye.button, eye.clock]) {
      surface.addEventListener('pointerenter', enterProjection);
      surface.addEventListener('pointerleave', leaveProjection);
    }

    function dismiss() {
      clearTimeout(leaveTimeout);
      hovering = keyboardFocus = touchOpen = false;
      dismissed = true;
      if (pointer !== null && eye.slider.hasPointerCapture(pointer)) eye.slider.releasePointerCapture(pointer);
      pointer = null;
      syncOpen();
    }

    document.addEventListener('keydown', event => {
      if (event.key === 'Tab') {
        usingKeyboard = true;
        if (isEyeTarget(document.activeElement)) { dismissed = false; keyboardFocus = true; syncOpen(); }
      }
      if (event.key === 'Escape' && open) {
        if (eye.clock.contains(document.activeElement)) eye.button.focus({preventScroll: true});
        dismiss();
      }
    }, true);
    document.addEventListener('pointerdown', event => {
      usingKeyboard = keyboardFocus = false;
      if (!isEyeTarget(event.target)) { dismiss(); return; }
      if (event.pointerType === 'touch') { dismissed = false; touchOpen = true; syncOpen(); }
    }, true);
    host.addEventListener('focusin', event => {
      if (isEyeTarget(event.target) && (usingKeyboard || event.target.matches(':focus-visible'))) {
        dismissed = false; keyboardFocus = true; syncOpen();
      }
    });
    host.addEventListener('focusout', event => {
      if (isEyeTarget(event.target) && !isEyeTarget(event.relatedTarget)) { keyboardFocus = false; syncOpen(); }
    });
    eye.button.addEventListener('click', () => engine.toggle());
    skip.addEventListener('click', () => engine.nextTrack());

    function adjust(value) {
      engine.setVolume(Math.min(100, Math.max(0, value)) / 100);
    }
    host.addEventListener('wheel', event => {
      if (!isVolumeTarget(event.target) || !event.deltaY || event.ctrlKey) return;
      event.preventDefault();
      adjust(percent() - Math.sign(event.deltaY) * 2);
    }, {passive: false});
    host.addEventListener('keydown', event => {
      if (!isVolumeTarget(event.target)) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') adjust(percent() - 2);
      else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') adjust(percent() + 2);
      else if (event.target === eye.slider && event.key === 'Home') adjust(0);
      else if (event.target === eye.slider && event.key === 'End') adjust(100);
      else if (event.target === eye.slider && (event.key === ' ' || event.key === 'Enter')) engine.toggle();
      else return;
      event.preventDefault();
    });

    function dialAngle(event) {
      const rect = eye.slider.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      if (Math.hypot(x,y) < Math.min(rect.width,rect.height) * .12) return null;
      return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    }
    let lastAngle = 0, dialPercent = 0;
    eye.slider.addEventListener('pointerdown', event => {
      if (event.button !== 0 || pointer !== null) return;
      const angle = dialAngle(event);
      if (angle === null) return;
      pointer = event.pointerId;
      eye.slider.setPointerCapture(pointer);
      eye.slider.focus({preventScroll: true});
      lastAngle = angle;
      dialPercent = Math.round(angle / 7.2) * 2;
      if (angle < 3.6 || angle > 356.4) dialPercent = percent() >= 50 ? 100 : 0;
      resetClock();
      adjust(dialPercent);
      event.preventDefault();
    });
    eye.slider.addEventListener('pointermove', event => {
      if (pointer !== event.pointerId) return;
      const angle = dialAngle(event);
      if (angle === null) return;
      const delta = (angle - lastAngle + 540) % 360 - 180;
      dialPercent = Math.min(100,Math.max(0,dialPercent + delta / 3.6));
      lastAngle = angle;
      adjust(2 * Math.round(dialPercent / 2));
    });
    eye.slider.addEventListener('lostpointercapture', event => {
      if (pointer !== event.pointerId) return;
      pointer = null;
      syncOpen();
      if (open) resetClock();
    });

    window.addEventListener('blur', dismiss);
    window.addEventListener('pagehide', dismiss);
    document.addEventListener('visibilitychange', () => { if (document.hidden) dismiss(); });
    voiceControls?.render();
    paint();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once: true});
  else mount();
})();
