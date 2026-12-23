import { LIVE_SKETCH_CODE } from '../hydra/sketches/liveSketch.js';

const HYDRA_CODE_KEY = 'live-vdj-hydra-code';

function readHydraCode() {
  try {
    return localStorage.getItem(HYDRA_CODE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveHydraCode(code) {
  try {
    localStorage.setItem(HYDRA_CODE_KEY, code);
  } catch {
    // La ventana de proyección igual recibe el texto por el canal de estado.
  }
}

export function createState() {
  return {
    sceneIndex: 0,
    hydraCode: readHydraCode() || LIVE_SKETCH_CODE,
    paletteIndex: 0,
    renderScale: 1,
    intensity: 1,
    speed: 1,
    feedback: 0.9,
    gain: 1.6,
    smoothing: 0.65,
    bpm: 128,
    audioMode: 'demo',
    autoRandom: { enabled: false, everyNKicks: 8 },
    strobeSeq: 0,
    kickCount: 0,
    audio: { bass: 0, mid: 0, treble: 0, beat: 0, bpm: 128 },
  };
}

export function applyPatch(state, patch) {
  if (!patch) return state;
  for (const key of Object.keys(patch)) {
    if (key === 'autoRandom' && patch.autoRandom) {
      state.autoRandom = { ...state.autoRandom, ...patch.autoRandom };
    } else if (key === 'audio' && patch.audio) {
      state.audio = { ...state.audio, ...patch.audio };
    } else {
      state[key] = patch[key];
    }
  }
  return state;
}

export function snapshotState(state) {
  return {
    sceneIndex: state.sceneIndex,
    hydraCode: state.hydraCode,
    paletteIndex: state.paletteIndex,
    renderScale: state.renderScale,
    intensity: state.intensity,
    speed: state.speed,
    feedback: state.feedback,
    gain: state.gain,
    smoothing: state.smoothing,
    bpm: state.bpm,
    audioMode: state.audioMode,
    autoRandom: { ...state.autoRandom },
    strobeSeq: state.strobeSeq,
    kickCount: state.kickCount,
    audio: { ...state.audio },
  };
}
