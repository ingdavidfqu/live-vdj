import { readBands } from './analyser.js';
import { createBeatDetector } from './beatDetector.js';

export async function listAudioInputs() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((device) => device.kind === 'audioinput');
}

export function createAudioEngine() {
  let ctx = null;
  let analyser = null;
  let detect = null;
  let detectFreq = null;
  let detectMute = null;
  let input = null;
  let monitor = null;
  let freq = null;
  let noiseBuffer = null;
  let mode = 'demo';
  let demoOn = false;
  let demoNext = 0;
  let bpm = 128;
  let gainValue = 1.6;
  let smoothingValue = 0.65;
  let deviceStream = null;
  let deviceSource = null;
  let fileBuffer = null;
  let fileSource = null;
  let fileOffset = 0;
  let fileStartedAt = 0;
  let filePlaying = false;
  const beat = createBeatDetector();

  function ensure() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = smoothingValue;
    analyser.minDecibels = -90;
    analyser.maxDecibels = -18;
    freq = new Uint8Array(analyser.frequencyBinCount);
    detect = ctx.createAnalyser();
    detect.fftSize = 2048;
    detect.smoothingTimeConstant = 0;
    detect.minDecibels = -100;
    detect.maxDecibels = 0;
    detectFreq = new Float32Array(detect.frequencyBinCount);
    detectMute = ctx.createGain();
    detectMute.gain.value = 0;
    input = ctx.createGain();
    monitor = ctx.createGain();
    monitor.gain.value = 0;
    input.connect(analyser);
    input.connect(detect);
    detect.connect(detectMute);
    detectMute.connect(ctx.destination);
    analyser.connect(monitor);
    monitor.connect(ctx.destination);

    const length = Math.floor(ctx.sampleRate * 0.2);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }

  function stopNode(node) {
    if (!node) return;
    try {
      node.stop();
    } catch {
      /* already stopped */
    }
    try {
      node.disconnect();
    } catch {
      /* already disconnected */
    }
  }

  function stopFile() {
    if (filePlaying && ctx && fileBuffer && fileBuffer.duration > 0) {
      const elapsed = ctx.currentTime - fileStartedAt;
      fileOffset = (fileOffset + elapsed) % fileBuffer.duration;
    }
    stopNode(fileSource);
    fileSource = null;
    filePlaying = false;
  }

  function stopDevice() {
    stopNode(deviceSource);
    deviceSource = null;
    if (deviceStream) {
      deviceStream.getTracks().forEach((track) => track.stop());
      deviceStream = null;
    }
  }

  function envelope(param, time, peak, duration) {
    param.cancelScheduledValues(time);
    param.setValueAtTime(0.0001, time);
    param.exponentialRampToValueAtTime(peak, time + 0.008);
    param.exponentialRampToValueAtTime(0.0001, time + duration);
  }

  function triggerDemo(time) {
    const kick = ctx.createOscillator();
    const kickGain = ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(170, time);
    kick.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    envelope(kickGain.gain, time, 0.95, 0.24);
    kick.connect(kickGain);
    kickGain.connect(input);
    kick.start(time);
    kick.stop(time + 0.26);

    const mid = ctx.createOscillator();
    const midGain = ctx.createGain();
    mid.type = 'triangle';
    mid.frequency.setValueAtTime(320 + Math.random() * 40, time);
    envelope(midGain.gain, time, 0.18, 0.1);
    mid.connect(midGain);
    midGain.connect(input);
    mid.start(time);
    mid.stop(time + 0.12);

    const noise = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();
    noise.buffer = noiseBuffer;
    filter.type = 'highpass';
    filter.frequency.value = 3800;
    envelope(noiseGain.gain, time, 0.35, 0.07);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(input);
    noise.start(time);
    noise.stop(time + 0.09);

    const release = () => {
      stopNode(kick);
      stopNode(mid);
      stopNode(noise);
      kickGain.disconnect();
      midGain.disconnect();
      noiseGain.disconnect();
      filter.disconnect();
    };
    kick.onended = release;
  }

  function scheduleDemo() {
    if (!demoOn || !ctx) return;
    if (demoNext < ctx.currentTime) demoNext = ctx.currentTime + 0.02;
    const horizon = ctx.currentTime + 0.25;
    while (demoNext < horizon) {
      triggerDemo(demoNext);
      demoNext += 60 / bpm;
    }
  }

  return {
    get mode() {
      return mode;
    },
    get filePlaying() {
      return filePlaying;
    },
    hasFile() {
      return Boolean(fileBuffer);
    },
    async resume() {
      ensure();
      if (ctx.state === 'suspended') await ctx.resume();
    },
    setGain(value) {
      gainValue = value;
    },
    setSmoothing(value) {
      smoothingValue = value;
      if (analyser) analyser.smoothingTimeConstant = value;
    },
    setBpm(value) {
      bpm = value;
    },
    startDemo() {
      ensure();
      stopFile();
      stopDevice();
      mode = 'demo';
      monitor.gain.value = 0.32;
      if (!demoOn) demoNext = ctx.currentTime + 0.05;
      demoOn = true;
      beat.reset();
    },
    stopDemo() {
      demoOn = false;
      demoNext = 0;
    },
    async unlockLabels() {
      ensure();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });
      stream.getTracks().forEach((track) => track.stop());
    },
    async selectDevice(deviceId) {
      await this.resume();
      this.stopDemo();
      stopFile();
      stopDevice();
      mode = 'device';
      monitor.gain.value = 0;
      deviceStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });
      deviceSource = ctx.createMediaStreamSource(deviceStream);
      deviceSource.connect(input);
      beat.reset();
    },
    async loadFile(arrayBuffer) {
      await this.resume();
      stopFile();
      fileOffset = 0;
      fileBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
      beat.reset();
    },
    playFile() {
      if (!fileBuffer || filePlaying) return;
      ensure();
      this.stopDemo();
      stopDevice();
      mode = 'file';
      monitor.gain.value = 0.45;
      fileSource = ctx.createBufferSource();
      fileSource.buffer = fileBuffer;
      fileSource.loop = true;
      fileSource.connect(input);
      fileStartedAt = ctx.currentTime;
      fileSource.start(0, fileOffset % fileBuffer.duration);
      filePlaying = true;
    },
    pauseFile() {
      if (!filePlaying) return;
      stopFile();
    },
    sample() {
      if (!analyser || !ctx || ctx.state !== 'running') return null;
      if (mode === 'demo') scheduleDemo();
      const bands = readBands(analyser, freq, ctx.sampleRate, gainValue);
      detect.getFloatFrequencyData(detectFreq);
      const kick = beat.update(detectFreq, ctx.currentTime, ctx.sampleRate / detect.fftSize);
      return {
        bass: bands.bass,
        mid: bands.mid,
        treble: bands.treble,
        beat: beat.envelope,
        kick,
        bpm,
      };
    },
  };
}
