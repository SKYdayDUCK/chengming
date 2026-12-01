(() => {
  'use strict';

  const METER_MARKS = 50;
  const CLOCK_MARKS = 50;
  const CLOCK_MAJOR_INTERVAL = 5;
  const BAND_COUNT = 4;
  const METER_INTERVAL = 1000 / 30;
  const BAR_STEPS = 60;
  const randomBetween = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function blendBands(markCount) {
    return Array.from({length: markCount}, (_, index) => {
      const position = index * BAND_COUNT / markCount;
      const lower = Math.floor(position);
      const fraction = position - lower;
      return {lower, upper: (lower + 1) % BAND_COUNT, mix: fraction * fraction * (3 - 2 * fraction)};
    });
  }

  function addMarks(scale, className, count, {offset = 0, majorInterval = 0} = {}) {
    const marks = Array.from({length: count}, (_, index) => {
      const mark = document.createElement('span');
      mark.className = className;
      mark.toggleAttribute('data-major', majorInterval > 0 && index % majorInterval === 0);
      mark.style.setProperty('--cm-mark-angle', `${(index + offset) * 360 / count}deg`);
      return mark;
    });
    scale.append(...marks);
    return marks;
  }

  function addNumbers(scale) {
    for (let value = 10; value <= 100; value += 10) {
      const label = document.createElement('span');
      const angle = value * Math.PI / 50;
      label.style.left = `${50 + Math.sin(angle) * 35}%`;
      label.style.top = `${50 - Math.cos(angle) * 35}%`;
      label.textContent = value;
      scale.append(label);
    }
  }

  function mount(host, getLevels) {
    host.insertAdjacentHTML('beforeend', `
      <button class="cm-eye-button" type="button" data-cm-audio-toggle aria-label="开启背景音乐 · 音量 0%"
        aria-pressed="false" aria-expanded="false" aria-controls="cm-eye-projection">
        <span class="cm-eye-ring" aria-hidden="true"></span>
        <span class="cm-eye-globe" aria-hidden="true">
          <span class="cm-eye-iris"><span class="cm-eye-iris-data"></span></span>
          <span class="cm-eye-lid cm-eye-lid-upper"></span>
          <span class="cm-eye-lid cm-eye-lid-lower"></span>
        </span>
      </button>
      <div class="cm-eye-projection" id="cm-eye-projection" popover="manual" hidden>
        <div class="cm-eye-dial" role="slider" tabindex="0" aria-label="背景音乐音量"
          aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="0%"
          aria-describedby="cm-eye-hint cm-eye-track">
          <div class="cm-eye-face" aria-hidden="true">
            <div class="cm-eye-clock-scale"></div>
            <div class="cm-eye-clock-labels"></div>
            <span class="cm-eye-hand"></span>
            <span class="cm-eye-hub"></span>
            <span class="cm-eye-readout cm-eye-percent"><b>0</b><small>%</small></span>
            <span class="cm-eye-readout cm-eye-seconds"><b>0</b><small>秒</small></span>
          </div>
        </div>
        <div class="cm-eye-hint" id="cm-eye-hint">每 2 秒降 2% · 拖动调音量</div>
        <span id="cm-eye-track" hidden></span>
      </div>
    `);

    const button = host.querySelector('.cm-eye-button');
    const clock = host.querySelector('.cm-eye-projection');
    const slider = clock.querySelector('.cm-eye-dial');
    const track = clock.querySelector('#cm-eye-track');
    const iris = button.querySelector('.cm-eye-iris');
    const percentage = clock.querySelector('.cm-eye-percent b');
    const seconds = clock.querySelector('.cm-eye-seconds b');
    const ringScale = button.querySelector('.cm-eye-ring');
    const ring = addMarks(ringScale, 'cm-eye-ring-mark', METER_MARKS, {offset: .5});
    const face = addMarks(clock.querySelector('.cm-eye-clock-scale'), 'cm-eye-clock-mark', CLOCK_MARKS,
      {majorInterval: CLOCK_MAJOR_INTERVAL});
    addNumbers(clock.querySelector('.cm-eye-clock-labels'));

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const viewport = window.visualViewport;
    const events = new AbortController();
    const eventOptions = {signal: events.signal};
    const bands = new Float32Array(BAND_COUNT);
    const barSteps = new Uint8Array(METER_MARKS);
    let enabled = false;
    let open = false;
    let moving = false;
    let volumeLevel;
    let volumePercent = -1;
    let secondsValue = -1;
    let pointer;
    let glancesUntilRelease = 0;
    let eyeVisible = true;
    let blinkTimer;
    let distortionTimer;
    let gazeTimer;
    let positionFrame;
    let meterFrame;
    let lastMeterTime;
    let bandBlends = [];

    function positionClock() {
      const bounds = button.getBoundingClientRect();
      const width = viewport?.width ?? document.documentElement.clientWidth;
      const height = viewport?.height ?? document.documentElement.clientHeight;
      const leftEdge = viewport?.offsetLeft ?? 0;
      const topEdge = viewport?.offsetTop ?? 0;
      const margin = 8;
      const inset = 10;
      const verticalPadding = 42;
      const below = topEdge + height - bounds.bottom - margin;
      const above = bounds.top - topEdge - margin;
      const flip = below < 144 && above > below;
      const available = flip ? above : below;
      const size = Math.max(0, Math.min(194, width - 2 * (margin + inset), available - verticalPadding));
      const panelWidth = size + 2 * inset;
      const center = bounds.left + bounds.width / 2;
      const left = clamp(center - panelWidth / 2, leftEdge + margin, leftEdge + width - panelWidth - margin);
      const top = clamp(flip ? bounds.top - size - verticalPadding : bounds.bottom,
        topEdge + margin, topEdge + height - size - verticalPadding - margin);

      clock.toggleAttribute('data-above', flip);
      clock.style.setProperty('--cm-projection-size', `${size}px`);
      clock.style.setProperty('--cm-projection-source', `${center - left}px`);
      clock.style.width = `${panelWidth}px`;
      clock.style.left = `${left}px`;
      clock.style.top = `${top}px`;
    }

    function updateClockPosition() {
      if (!open || positionFrame) return;
      positionFrame = window.requestAnimationFrame(() => {
        positionFrame = undefined;
        if (open) positionClock();
      });
    }

    function setOpen(next) {
      if (open === next) return;
      open = next;
      host.toggleAttribute('data-eye-open', open);
      button.setAttribute('aria-expanded', String(open));
      if (open) {
        positionClock();
        clock.hidden = false;
        clock.showPopover?.();
      } else {
        clock.hidePopover?.();
        clock.hidden = true;
      }
    }

    function waitForBlink() {
      blinkTimer = window.setTimeout(() => {
        if (host.hasAttribute('data-eye-distorting')) updateDistortion();
        host.setAttribute('data-eye-blinking', '');
        blinkTimer = window.setTimeout(() => {
          host.removeAttribute('data-eye-blinking');
          waitForBlink();
        }, 126);
      }, randomBetween(3000, 20000));
    }

    function waitForDistortion() {
      distortionTimer = window.setTimeout(() => {
        if (host.hasAttribute('data-eye-blinking')) {
          waitForDistortion();
          return;
        }
        host.setAttribute('data-eye-distorting', '');
      }, randomBetween(3400, 10800));
    }

    function updateDistortion() {
      window.clearTimeout(distortionTimer);
      host.removeAttribute('data-eye-distorting');
      if (moving && eyeVisible) waitForDistortion();
    }

    function lookAround() {
      const bounds = button.getBoundingClientRect();
      const dx = pointer ? pointer.x - (bounds.left + bounds.width / 2) : 0;
      const dy = pointer ? pointer.y - (bounds.top + bounds.height / 2) : 0;
      const distance = Math.hypot(dx, dy);
      const reach = clamp(distance / 620, 0, 1);
      const bearing = Math.atan2(dy, dx);
      let direction = randomBetween(0, Math.PI * 2);
      let glance = randomBetween(.38, .88) * (1.4 + reach * 2.4) * .72;
      if (distance > 14 && glancesUntilRelease > 0) {
        direction = bearing + randomBetween(-.72, .72);
        glancesUntilRelease -= 1;
      } else if (distance > 14) {
        direction = bearing + Math.PI + randomBetween(-.72, .72);
        if (Math.random() < .35) glance *= .31;
        glancesUntilRelease = Math.floor(randomBetween(2, 5));
      }
      const moveTime = Math.round(randomBetween(100, 160) - reach * 55);

      iris.style.setProperty('--cm-saccade-time', `${moveTime}ms`);
      iris.style.setProperty('--cm-gaze-x', `${(Math.cos(direction) * glance).toFixed(2)}px`);
      iris.style.setProperty('--cm-gaze-y', `${(Math.sin(direction) * glance * .79).toFixed(2)}px`);
      gazeTimer = window.setTimeout(lookAround, moveTime + randomBetween(820, 1780) - reach * 455);
    }

    function updateMeter(time) {
      meterFrame = window.requestAnimationFrame(updateMeter);
      const elapsed = lastMeterTime === undefined ? METER_INTERVAL : time - lastMeterTime;
      if (elapsed < METER_INTERVAL - 1) return;
      lastMeterTime = time;

      const levels = getLevels();
      const attack = 1 - Math.exp(-elapsed / 48);
      const release = 1 - Math.exp(-elapsed / 110);
      for (let band = 0; band < bands.length; band += 1) {
        const delta = levels[band] - bands[band];
        bands[band] += delta * (delta > 0 ? attack : release);
      }

      const compactArc = bandBlends.length <= 2;
      const combinedLevel = compactArc ? Math.hypot(...bands) / Math.sqrt(BAND_COUNT) : 0;
      for (let index = 0; index < bandBlends.length; index += 1) {
        const {lower, upper, mix} = bandBlends[index];
        const signal = compactArc ? combinedLevel : bands[lower] + (bands[upper] - bands[lower]) * mix;
        const level = Math.min(volumeLevel, signal);
        const steps = Math.round(level ** .78 * BAR_STEPS);
        if (steps === barSteps[index]) continue;
        barSteps[index] = steps;
        ring[index].style.setProperty('--cm-bar-progress', steps / BAR_STEPS);
      }
    }

    function updateMotion() {
      const next = enabled && bandBlends.length > 0 && !document.hidden && !reduced.matches;
      if (moving === next) return;
      moving = next;
      updateDistortion();
      if (moving) {
        waitForBlink();
        gazeTimer = window.setTimeout(lookAround, 360);
        meterFrame = window.requestAnimationFrame(updateMeter);
      } else {
        window.clearTimeout(blinkTimer);
        window.clearTimeout(gazeTimer);
        window.cancelAnimationFrame(meterFrame);
        lastMeterTime = undefined;
        bands.fill(0);
        barSteps.fill(0);
        ring.forEach(mark => mark.style.removeProperty('--cm-bar-progress'));
        host.removeAttribute('data-eye-blinking');
        iris.style.removeProperty('--cm-gaze-x');
        iris.style.removeProperty('--cm-gaze-y');
      }
    }

    function render({enabled: awake, volume, remaining, open: expanded, channel, title}) {
      const nextVolume = clamp(volume, 0, 1);
      const percent = Math.round(nextVolume * 100);
      const remainingSeconds = clamp(Math.round(remaining), 0, 100);
      if (enabled !== Boolean(awake) || percent !== volumePercent) {
        enabled = Boolean(awake);
        host.toggleAttribute('data-eye-awake', enabled);
        button.setAttribute('aria-pressed', String(enabled));
        button.setAttribute('aria-label', `${enabled ? '暂停' : '开启'}背景音乐 · 音量 ${percent}%`);
      }
      if (percent !== volumePercent) {
        volumePercent = percent;
        percentage.textContent = percent;
        slider.setAttribute('aria-valuenow', String(percent));
        slider.setAttribute('aria-valuetext', `${percent}%`);
        slider.style.setProperty('--cm-volume-angle', `${percent * 3.6}deg`);
        const filled = Math.floor(percent * CLOCK_MARKS / 100);
        face.forEach((mark, index) => mark.toggleAttribute('data-lit', (index || CLOCK_MARKS) <= filled));
      }
      if (volumeLevel !== nextVolume) {
        volumeLevel = nextVolume;
        ringScale.style.setProperty('--cm-volume-angle', `${volumeLevel * 360}deg`);
        const visibleMarks = Math.ceil(volumeLevel * METER_MARKS);
        for (let index = visibleMarks; index < bandBlends.length; index += 1) {
          barSteps[index] = 0;
          ring[index].style.removeProperty('--cm-bar-progress');
        }
        if (visibleMarks !== bandBlends.length) bandBlends = blendBands(visibleMarks);
      }
      updateMotion();
      if (remainingSeconds !== secondsValue) {
        secondsValue = remainingSeconds;
        seconds.textContent = remainingSeconds;
      }
      const nowPlaying = title ? `${channel} · ${title}` : (channel || '');
      if (track.textContent !== nowPlaying) {
        track.textContent = nowPlaying;
        button.title = nowPlaying;
      }
      setOpen(Boolean(expanded));
    }

    window.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse') pointer = {x: event.clientX, y: event.clientY};
    }, {...eventOptions, passive: true});
    document.documentElement.addEventListener('pointerleave', () => { pointer = undefined; }, eventOptions);
    window.addEventListener('resize', updateClockPosition, eventOptions);
    window.addEventListener('scroll', updateClockPosition, {...eventOptions, capture: true, passive: true});
    viewport?.addEventListener('resize', updateClockPosition, eventOptions);
    viewport?.addEventListener('scroll', updateClockPosition, eventOptions);
    document.addEventListener('visibilitychange', updateMotion, eventOptions);
    reduced.addEventListener('change', updateMotion, eventOptions);
    iris.addEventListener('animationend', event => {
      if (event.animationName === 'cm-eye-iris-distortion' && host.hasAttribute('data-eye-distorting')) {
        updateDistortion();
      }
    }, eventOptions);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      if (eyeVisible === entry.isIntersecting) return;
      eyeVisible = entry.isIntersecting;
      updateDistortion();
    });
    visibilityObserver.observe(button);

    return {
      button,
      clock,
      slider,
      render,
      destroy() {
        setOpen(false);
        enabled = false;
        updateMotion();
        visibilityObserver.disconnect();
        window.cancelAnimationFrame(positionFrame);
        events.abort();
        host.removeAttribute('data-eye-awake');
        button.remove();
        clock.remove();
      }
    };
  }

  window.CMEyeDial = {mount};
})();
