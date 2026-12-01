const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

const lifecycle = readFileSync(join(__dirname, '../site/audio/voice-echo.js'), 'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));

// Simulate the first badge being issued while the native permission dialog is open.
// No audio device, browser profile or network connection is used.
function employeePage(permission) {
  let employee = '';
  let requests = 0;
  let returnStream;
  let receipt = false;
  const choice = new Map();
  const document = Object.assign(new EventTarget(), {
    hidden: false, body: {matches: () => false}, querySelector: () => receipt
  });
  const window = Object.assign(new EventTarget(), {
    isSecureContext: true, AudioContext: class {}, CMVoiceCapture: {start() {}},
    CMEmployee: {owner: () => employee},
    ChengmingAudioEngine: {getState: () => ({playing: false}), getAudioGraph: () => null},
    sessionStorage: {
      get length() { return choice.size; },
      key: i => [...choice.keys()][i], getItem: k => choice.get(k) ?? null,
      setItem: (k, v) => choice.set(k, v), removeItem: k => choice.delete(k)
    }
  });
  const navigator = {
    permissions: permission && {query: async () => permission},
    mediaDevices: {getUserMedia() { requests++; return new Promise(resolve => { returnStream = resolve; }); }}
  };
  runInNewContext(lifecycle, {
    document, window, navigator, performance, CustomEvent, clearTimeout,
    setTimeout: (fn, ms) => setTimeout(fn, ms).unref(), MutationObserver: class { observe() {} }
  });
  return {
    voice: window.CMVoiceEcho, requests: () => requests,
    hire() { employee = 'one-employee'; document.dispatchEvent(new Event('cmidentitychange')); },
    cover(open) {
      receipt = open;
      document.hidden = open;
      document.dispatchEvent(new Event('cm:localreceipt'));
      document.dispatchEvent(new Event('visibilitychange'));
    },
    grant() {
      const track = {readyState: 'live', stop() { this.readyState = 'ended'; }};
      returnStream({getAudioTracks: () => [track], getTracks: () => [track]});
      return track;
    }
  };
}

for (const mode of ['prompt', 'no-query']) {
  test('successful microphone access survives badge issuance and ' + mode, async () => {
    const status = mode === 'prompt' ? Object.assign(new EventTarget(), {state: 'prompt'}) : null;
    const page = employeePage(status);
    assert.equal(page.requests(), 0);
    page.hire();
    assert.equal(page.requests(), 1);
    page.cover(true);
    const track = page.grant();
    await settle();
    assert.equal(track.readyState, 'ended');
    page.cover(false);
    assert.equal(page.voice.read().phase, 'standby');
    assert.equal(page.voice.read().authorized, true);
    await page.voice.enable();
    page.voice.disable();
    assert.equal(page.voice.read().phase, 'off');
    assert.equal(page.requests(), 1);
  });
}

test('closing before the browser replies discards the late stream', async () => {
  const page = employeePage(null);
  page.hire();
  page.voice.disable();
  const track = page.grant();
  await settle();
  assert.equal(track.readyState, 'ended');
  assert.equal(page.voice.read().authorized, false);
  assert.equal(page.requests(), 1);
});
