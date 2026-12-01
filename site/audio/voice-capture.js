(() => {
  'use strict';

  const processorName = 'cm-voice-capture';
  const waitMs = 15000;
  const clipSeconds = 4;
  const minimumLevel = 0.001;

  class VoiceSamples {
    constructor(rate, notify) {
      this.rate = rate;
      this.notify = notify;
      this.frame = new Float32Array(Math.round(rate * 0.02));
      this.preRoll = Array.from({length: 34}, () => new Float32Array(this.frame.length));
      this.preRollLevels = new Float32Array(this.preRoll.length);
      this.clip = null;
      this.frameNumber = 0;
      this.frameLength = 0;
      this.length = 0;
      this.lastVoiced = 0;
      this.lastSpeech = 0;
      this.noiseLevel = minimumLevel / 2;
      this.candidate = null;
      this.rumble = 0;
      this.speechBand = 0;
      this.lowVoiceBand = 0;
      this.rumbleFilter = 1 - Math.exp(-2 * Math.PI * 120 / rate);
      this.speechFilter = 1 - Math.exp(-2 * Math.PI * 3500 / rate);
      this.lowVoiceFilter = 1 - Math.exp(-2 * Math.PI * 650 / rate);
      this.pitchStride = Math.max(1, Math.round(rate / 8000));
      this.pitch = new Float32Array(Math.ceil(this.frame.length / this.pitchStride));
      this.shortestPitch = Math.floor(rate / this.pitchStride / 340);
      this.longestPitch = Math.ceil(rate / this.pitchStride / 75);
      this.done = false;
    }

    write(input) {
      for (let offset = 0; offset < input.length && !this.done;) {
        const count = Math.min(input.length - offset, this.frame.length - this.frameLength);
        this.frame.set(input.subarray(offset, offset + count), this.frameLength);
        this.frameLength += count;
        offset += count;
        if (this.frameLength === this.frame.length) {
          this.frameLength = 0;
          this.measureFrame();
          this.frameNumber++;
        }
      }
    }

    measureFrame() {
      let rawEnergy = 0;
      let bandEnergy = 0;
      let upperEnergy = 0;
      let peak = 0;
      let pitchIndex = 0;
      for (let index = 0; index < this.frame.length; index++) {
        const sample = this.frame[index];
        this.rumble += this.rumbleFilter * (sample - this.rumble);
        this.speechBand += this.speechFilter * (sample - this.rumble - this.speechBand);
        this.lowVoiceBand += this.lowVoiceFilter * (this.speechBand - this.lowVoiceBand);
        const upper = this.speechBand - this.lowVoiceBand;
        rawEnergy += sample * sample;
        bandEnergy += this.speechBand * this.speechBand;
        upperEnergy += upper * upper;
        peak = Math.max(peak, Math.abs(this.speechBand));
        if (index % this.pitchStride === 0) this.pitch[pitchIndex++] = this.speechBand;
      }

      const level = Math.sqrt(bandEnergy / this.frame.length);
      const aboveNoise = level >= (this.clip ? Math.max(0.7 * minimumLevel, this.noiseLevel * 1.3) :
        Math.max(minimumLevel, this.noiseLevel * 1.7));
      const speechBandPresent = bandEnergy > 0.12 * rawEnergy && peak < 8 * level;
      const active = aboveNoise && speechBandPresent;
      const voiced = active && this.hasVoicePitch();

      if (this.clip) {
        this.append(this.frame);
        if (voiced) this.lastVoiced = this.length;
        if (active && this.length - this.lastVoiced < this.rate * 0.16) this.lastSpeech = this.length;
        if (this.length === this.clip.length || this.length - this.lastVoiced >= this.rate * 0.42) {
          this.finish();
        }
        return;
      }

      const slot = this.frameNumber % this.preRoll.length;
      this.preRoll[slot].set(this.frame);
      this.preRollLevels[slot] = speechBandPresent ? level : 0;
      this.detectOnset(level, active, voiced, active ? Math.sqrt(upperEnergy / bandEnergy) : 0);
      if (!this.clip && this.frameNumber + 1 >= Math.ceil(waitMs / 20)) this.finish();
    }

    hasVoicePitch() {
      // A repeated waveform at a speech pitch distinguishes vowels from most ambient noise.
      for (let lag = this.shortestPitch; lag <= this.longestPitch; lag++) {
        let correlation = 0;
        let earlierEnergy = 0;
        let laterEnergy = 0;
        for (let index = lag; index < this.pitch.length; index++) {
          const earlier = this.pitch[index - lag];
          const later = this.pitch[index];
          correlation += earlier * later;
          earlierEnergy += earlier * earlier;
          laterEnergy += later * later;
        }
        if (correlation > 0.67 * Math.sqrt(earlierEnergy * laterEnergy)) return true;
      }
      return false;
    }

    detectOnset(level, active, voiced, upperShare) {
      if (this.candidate && this.frameNumber - this.candidate.lastFrame > 4) this.candidate = null;
      if (!active) {
        if (!this.candidate) {
          const speed = level > this.noiseLevel ? 0.15 : 0.045;
          this.noiseLevel = Math.max(minimumLevel / 3, this.noiseLevel + speed * (level - this.noiseLevel));
        }
        return;
      }

      const candidate = this.candidate ??= {
        firstFrame: this.frameNumber,
        lastFrame: this.frameNumber,
        frames: 0,
        voiced: 0,
        totalLevel: 0,
        minLevel: level,
        maxLevel: level,
        lastLevel: level,
        rising: false,
        falling: false,
        minUpperShare: upperShare,
        maxUpperShare: upperShare
      };
      candidate.lastFrame = this.frameNumber;
      candidate.frames++;
      candidate.voiced += Number(voiced);
      candidate.totalLevel += level;
      candidate.minLevel = Math.min(level, candidate.minLevel);
      candidate.maxLevel = Math.max(level, candidate.maxLevel);
      candidate.rising ||= level > candidate.lastLevel * 1.13;
      candidate.falling ||= level < candidate.lastLevel / 1.13;
      candidate.lastLevel = level;
      candidate.minUpperShare = Math.min(upperShare, candidate.minUpperShare);
      candidate.maxUpperShare = Math.max(upperShare, candidate.maxUpperShare);

      // Require a short sequence with changing spectral balance or a syllable-like envelope.
      const spectralChange = candidate.maxUpperShare - candidate.minUpperShare;
      const levelChange = candidate.maxLevel / candidate.minLevel;
      const shaped = spectralChange >= 0.12 || (spectralChange >= 0.055 && levelChange >= 1.4) ||
        (candidate.rising && candidate.falling && levelChange >= 1.75);
      const span = this.frameNumber - candidate.firstFrame + 1;
      if (voiced && span >= 6 && candidate.frames >= 5 && candidate.voiced >= 3 && shaped) {
        this.clip = new Float32Array(Math.floor(this.rate * clipSeconds));
        const oldest = Math.max(0, this.frameNumber - this.preRoll.length + 1);
        let start = Math.max(oldest, candidate.firstFrame - 5);
        // A quiet first consonant can precede the frames that establish speech.
        const onsetLevel = Math.max(0.5 * minimumLevel, 1.3 * this.noiseLevel);
        for (let index = oldest; index < start; index++) {
          if (this.preRollLevels[index % this.preRoll.length] >= onsetLevel &&
              this.preRollLevels[(index + 1) % this.preRoll.length] >= onsetLevel) {
            start = Math.max(oldest, index - 2);
            break;
          }
        }
        for (let index = start; index <= this.frameNumber; index++) {
          this.append(this.preRoll[index % this.preRoll.length]);
        }
        this.preRoll.forEach(frame => frame.fill(0));
        this.preRoll.length = 0;
        this.preRollLevels.fill(0);
        this.candidate = null;
        this.lastVoiced = this.lastSpeech = this.length;
        this.notify('speech');
      } else if (span >= 12) {
        // A steady signal above the initial floor becomes part of the local noise estimate.
        this.noiseLevel = Math.max(this.noiseLevel, 0.83 * candidate.totalLevel / candidate.frames);
        this.candidate = null;
      }
    }

    append(frame) {
      const count = Math.min(frame.length, this.clip.length - this.length);
      this.clip.set(frame.subarray(0, count), this.length);
      this.length += count;
    }

    finish() {
      let samples;
      if (this.clip) {
        const end = Math.min(this.length, this.lastSpeech + Math.round(this.rate * 0.08));
        samples = new Float32Array(end);
        for (let index = 0; index < end; index++) samples[index] = this.clip[end - index - 1];
      }
      this.clear();
      this.notify(samples ? 'clip' : 'empty', samples);
    }

    clear() {
      this.done = true;
      this.clip?.fill(0);
      this.clip = null;
      this.pitch.fill(0);
      this.frame.fill(0);
      this.preRoll.forEach(frame => frame.fill(0));
      this.preRoll.length = 0;
      this.preRollLevels.fill(0);
      this.candidate = null;
      this.rumble = this.speechBand = this.lowVoiceBand = 0;
    }
  }

  if (typeof AudioWorkletProcessor !== 'undefined') {
    registerProcessor(processorName, class extends AudioWorkletProcessor {
      constructor() {
        super();
        this.capture = new VoiceSamples(sampleRate, (type, samples) => {
          this.port.postMessage({type, samples}, samples ? [samples.buffer] : []);
        });
        this.port.onmessage = ({data}) => {
          if (data === 'stop') this.capture.clear();
        };
      }

      process(inputs, outputs) {
        this.capture.write(inputs[0][0] || outputs[0][0]);
        return !this.capture.done;
      }
    });
    return;
  }

  const scriptUrl = document.currentScript?.src;
  const processorLoads = new WeakMap();

  function loadProcessor(context) {
    if (!processorLoads.has(context)) {
      processorLoads.set(context, context.audioWorklet.addModule(scriptUrl).catch(error => {
        processorLoads.delete(context);
        throw error;
      }));
    }
    return processorLoads.get(context);
  }

  function abortError() {
    return new DOMException('Voice capture cancelled', 'AbortError');
  }

  async function start(context, stream, {onSpeech, onClip, onEmpty, signal} = {}) {
    if (signal?.aborted) throw abortError();
    let stopped = false;
    let source;
    let receiver;
    let mutedOutput;
    let localCapture;
    let timer;
    let cancelLoad;

    function stop() {
      if (stopped) return;
      stopped = true;
      cancelLoad?.();
      clearTimeout(timer);
      signal?.removeEventListener('abort', stop);
      source?.disconnect();
      if (receiver?.port) {
        receiver.onprocessorerror = null;
        receiver.port.onmessage = null;
        receiver.port.postMessage('stop');
        receiver.port.close();
      } else if (receiver) {
        receiver.onaudioprocess = null;
      }
      receiver?.disconnect();
      mutedOutput?.disconnect();
      localCapture?.clear();
      source = receiver = mutedOutput = localCapture = null;
    }

    function notify(type, samples) {
      if (stopped) {
        samples?.fill(0);
        return;
      }
      if (type === 'speech') {
        clearTimeout(timer);
        timer = setTimeout(() => notify('empty'), clipSeconds * 1000 + 500);
        onSpeech?.();
        return;
      }
      stop();
      if (samples && onClip) onClip(samples, context.sampleRate);
      else {
        samples?.fill(0);
        if (type === 'empty') onEmpty?.();
      }
    }

    signal?.addEventListener('abort', stop, {once: true});
    try {
      // The same script runs as a worklet on HTTP(S). Local files use the PCM fallback.
      if (context.audioWorklet && scriptUrl && /^https?:/.test(scriptUrl) && typeof AudioWorkletNode === 'function') {
        try {
          await new Promise((resolve, reject) => {
            cancelLoad = () => reject(abortError());
            loadProcessor(context).then(resolve, reject);
          });
          if (stopped) throw abortError();
          receiver = new AudioWorkletNode(context, processorName, {
            numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit'
          });
        } catch (error) {
          if (stopped) throw error;
        } finally {
          cancelLoad = null;
        }
      }

      if (receiver) {
        receiver.port.onmessage = ({data}) => notify(data.type, data.samples);
        receiver.onprocessorerror = () => notify('empty');
      } else {
        receiver = context.createScriptProcessor(1024, 1, 1);
        localCapture = new VoiceSamples(context.sampleRate, notify);
        receiver.onaudioprocess = ({inputBuffer}) => localCapture.write(inputBuffer.getChannelData(0));
      }

      source = context.createMediaStreamSource(stream);
      mutedOutput = context.createGain();
      mutedOutput.gain.value = 0;
      source.connect(receiver);
      receiver.connect(mutedOutput);
      mutedOutput.connect(context.destination);
      timer = setTimeout(() => notify('empty'), waitMs + 250);
      return {stop};
    } catch (error) {
      stop();
      throw error;
    }
  }

  window.CMVoiceCapture = {start};
})();
