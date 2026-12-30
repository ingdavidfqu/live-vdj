import Hydra from 'hydra-synth';
import { trailColors } from '../shaders/palettes.js';

function installAudio(synth) {
  const audio = {
    fft: [0, 0, 0, 0],
    setBins(count) {
      const bins = Math.max(1, count | 0);
      this.fft = Array.from({ length: bins }, () => 0);
      for (let index = 0; index < bins; index += 1) {
        synth[`a${index}`] = (scale = 1, offset = 0) => () => audio.fft[index] * scale + offset;
      }
    },
    setSmooth() {},
    setScale() {},
    setCutoff() {},
    setMax() {},
    show() {},
    hide() {},
  };
  audio.setBins(4);
  synth.a = audio;
  synth.pal = { c: [1, 0.08, 0.05] };
}

export function createHydraEngine({ onError } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;

  const hydra = new Hydra({
    canvas,
    width: canvas.width,
    height: canvas.height,
    makeGlobal: false,
    detectAudio: false,
    autoLoop: false,
    enableStreamCapture: false,
    precision: 'highp',
  });
  const synth = hydra.synth;
  installAudio(synth);

  let activeId = null;
  let activeCode = null;
  let width = canvas.width;
  let height = canvas.height;

  return {
    canvas,
    resize(nextWidth, nextHeight) {
      const w = Math.max(2, nextWidth | 0);
      const h = Math.max(2, nextHeight | 0);
      if (w === width && h === height) return;
      width = w;
      height = h;
      hydra.setResolution(w, h);
    },
    load(id, code) {
      const source = code ?? '';
      if (id === activeId && source === activeCode) return undefined;
      activeId = id;
      activeCode = source;
      try {
        hydra.hush();
        const run = new Function('synth', `with (synth) { return (async () => {\n${source}\n})(); }`);
        const pending = run(synth);
        if (pending && typeof pending.then === 'function') {
          pending.catch((error) => {
            console.error(error);
            onError?.(error instanceof Error ? error : new Error(String(error)));
          });
        }
        return null;
      } catch (error) {
        console.error(error);
        return error instanceof Error ? error : new Error(String(error));
      }
    },
    setPalette(colors, time = 0) {
      const list = trailColors(colors);
      const index = ((Math.floor(time * 1.25) % list.length) + list.length) % list.length;
      const [r, g, b] = list[index];
      const color = synth.pal.c;
      color[0] = r;
      color[1] = g;
      color[2] = b;
    },
    setAudio(audio = {}) {
      const bass = audio.bass || 0;
      const mid = audio.mid || 0;
      const treble = audio.treble || 0;
      const beat = audio.beat || 0;
      synth.bass = bass;
      synth.mid = mid;
      synth.treble = treble;
      synth.beat = beat;
      const fft = synth.a && synth.a.fft;
      if (!fft) return;
      const values = [bass, mid, (mid + treble) * 0.5, treble];
      for (let index = 0; index < fft.length; index += 1) {
        fft[index] = values[Math.min(index, values.length - 1)];
      }
    },
    tick(dtMs) {
      try {
        hydra.tick(dtMs);
      } catch (error) {
        console.error(error);
      }
    },
  };
}
