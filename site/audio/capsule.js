(() => {
  'use strict';

  function mountCapsule() {
    const engine = window.ChengmingAudioEngine;
    const host = document.querySelector(
      '#nav .nav-right, #nav .nav-actions, .corp-header .bar-end, .binder-header, .record-bar, .archive-bar-inner'
    );
    if (!engine || !host || host.querySelector('.cm-acoustic')) return;

    const capsule = document.createElement('div');
    capsule.className = 'cm-acoustic';
    capsule.setAttribute('role', 'group');
    capsule.setAttribute('aria-label', '背景音乐');
    capsule.innerHTML = `
      <div class="cm-acoustic-row">
        <button class="cm-acoustic-mute" type="button" aria-label="背景音乐声效" aria-pressed="false">
          <span class="cm-acoustic-spectrum" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span class="cm-acoustic-label" aria-hidden="true">静音</span>
        </button>
        <div class="cm-acoustic-slider" id="cm-acoustic-volume" role="slider" tabindex="0"
          aria-label="背景音乐音量" aria-valuemin="0" aria-valuemax="100">
          <span class="cm-acoustic-scale" aria-hidden="true"></span>
        </div>
        <span class="cm-acoustic-value" aria-hidden="true">0%</span>
        <button class="cm-acoustic-expand" type="button" aria-controls="cm-acoustic-volume"
          aria-expanded="false" aria-label="展开音量刻度"></button>
      </div>
      <span class="cm-acoustic-channel" lang="en"></span>
    `;
    const mute = capsule.querySelector('.cm-acoustic-mute');
    const label = capsule.querySelector('.cm-acoustic-label');
    const slider = capsule.querySelector('.cm-acoustic-slider');
    const scale = capsule.querySelector('.cm-acoustic-scale');
    const value = capsule.querySelector('.cm-acoustic-value');
    const expand = capsule.querySelector('.cm-acoustic-expand');
    const channel = capsule.querySelector('.cm-acoustic-channel');
    const frequency = [...capsule.querySelectorAll('.cm-acoustic-spectrum i')];
    const segments = Array.from({length: 16}, () => document.createElement('i'));
    scale.append(...segments);

    const replace = host.querySelector('#soundBtn, #soundToggle, .sound-control');
    if (replace) replace.replaceWith(capsule);
    else host.insertBefore(capsule, host.querySelector(':scope > .mobile-nav'));

    let percent = 0;
    let frame = 0;
    let lastFrame = -Infinity;
    let peak = -1;
    let dragPointer = null;
    let touch = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = matchMedia('(hover: hover) and (pointer: fine)');

    function updateLevels(levels) {
      for (let i = 0; i < frequency.length; i++) {
        const magnitude = levels[i] || 0;
        frequency[i].style.setProperty('--cm-acoustic-level', (3 + magnitude * 10).toFixed(1) + 'px');
      }
      const nextPeak = Math.ceil(Math.max(0, ...levels) * segments.length) - 1;
      if (nextPeak === peak) return;
      segments[peak]?.removeAttribute('data-peak');
      segments[nextPeak]?.setAttribute('data-peak', '');
      peak = nextPeak;
    }

    function animate(now) {
      if (now - lastFrame >= 32) {
        updateLevels(engine.getLevels());
        lastFrame = now;
      }
      frame = requestAnimationFrame(animate);
    }

    function updateAnimation() {
      if (capsule.hasAttribute('data-audible') && !document.hidden && !reduced.matches) {
        if (!frame) frame = requestAnimationFrame(animate);
        return;
      }
      cancelAnimationFrame(frame);
      frame = 0;
      updateLevels([]);
    }

    function render() {
      const {track, channel: channelName, soundEnabled, volume} = engine.getState();
      const audible = soundEnabled && volume > 0;
      percent = soundEnabled ? Math.round(volume * 100) : 0;
      capsule.dataset.track = track;
      capsule.toggleAttribute('data-audible', audible);
      mute.setAttribute('aria-pressed', String(audible));
      label.textContent = audible ? '声效' : '静音';
      value.textContent = percent + '%';
      slider.setAttribute('aria-valuenow', percent);
      slider.setAttribute('aria-valuetext', percent + '%');
      channel.textContent = channelName;
      const filled = audible ? Math.floor(volume * segments.length) : 0;
      segments.forEach((segment, i) => segment.toggleAttribute('data-lit', i < filled));
      updateAnimation();
    }

    function setVolume(next) {
      engine.setVolume(Math.min(100, Math.max(0, next)) / 100);
    }

    function setExpanded(open) {
      capsule.toggleAttribute('data-expanded', open);
      expand.setAttribute('aria-expanded', String(open));
      expand.setAttribute('aria-label', open ? '收起音量刻度' : '展开音量刻度');
    }

    function setFromPointer(event) {
      const bounds = scale.getBoundingClientRect();
      setVolume(Math.round((event.clientX - bounds.left) / bounds.width * 100));
    }

    mute.addEventListener('click', () => engine.toggle());
    expand.addEventListener('click', () => {
      const open = !capsule.hasAttribute('data-expanded');
      setExpanded(open);
      if (!open && touch) expand.blur();
    });
    capsule.addEventListener('pointerdown', event => {
      touch = event.pointerType !== 'mouse';
      capsule.toggleAttribute('data-touch', touch);
    }, true);
    capsule.addEventListener('focusin', event => {
      if (event.target.matches(':focus-visible')) capsule.setAttribute('data-keyboard', '');
    });
    capsule.addEventListener('focusout', event => {
      if (!capsule.contains(event.relatedTarget)) capsule.removeAttribute('data-keyboard');
    });
    window.addEventListener('pointerdown', event => {
      if (!capsule.contains(event.target)) setExpanded(false);
    }, true);

    slider.addEventListener('pointerdown', event => {
      if (event.button !== 0 || dragPointer !== null) return;
      dragPointer = event.pointerId;
      slider.setPointerCapture(dragPointer);
      slider.focus({preventScroll: true});
      setFromPointer(event);
      event.preventDefault();
    });
    slider.addEventListener('pointermove', event => {
      if (event.pointerId === dragPointer) setFromPointer(event);
    });
    slider.addEventListener('lostpointercapture', event => {
      if (event.pointerId === dragPointer) dragPointer = null;
    });

    capsule.addEventListener('wheel', event => {
      if (!event.deltaY || event.ctrlKey) return;
      event.preventDefault();
      setVolume(percent - Math.sign(event.deltaY) * 5);
    }, {passive: false});

    capsule.addEventListener('keydown', event => {
      switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
          setVolume(percent - 5);
          break;
        case 'ArrowRight':
        case 'ArrowUp':
          setVolume(percent + 5);
          break;
        case 'Home':
        case 'End':
          if (event.target !== slider) return;
          setVolume(event.key === 'Home' ? 0 : 100);
          break;
        case ' ':
        case 'Enter':
          if (event.target !== slider) return;
          engine.toggle();
          break;
        default:
          return;
      }
      event.preventDefault();
    });
    desktop.addEventListener('change', () => setExpanded(false));
    reduced.addEventListener('change', updateAnimation);
    document.addEventListener('visibilitychange', updateAnimation);
    document.addEventListener('cm:audiochange', render);
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountCapsule, {once: true});
  } else {
    mountCapsule();
  }
})();
