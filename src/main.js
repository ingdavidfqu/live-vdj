import './styles/deck.css';
import { createAudioEngine, listAudioInputs } from './audio/audioEngine.js';
import { createRenderer } from './engine/renderer.js';
import { createMidiEngine } from './midi/midiEngine.js';
import { BINDINGS, createMidiMap, formatMidiMessage } from './midi/midiMap.js';
import { scenes } from './shaders/sceneRegistry.js';
import { palettes } from './shaders/palettes.js';
import { applyPatch, createState, saveHydraCode, snapshotState } from './state/appState.js';
import { createSync } from './state/syncChannel.js';
import { mountDeck } from './ui/deck.js';
import { bindDeckKeys } from './ui/keyboard.js';

const state = createState();
const audio = createAudioEngine();
let learning = false;
let fileReady = false;

const sync = createSync({
  onHello() {
    sync.snapshot(snapshotState(state));
  },
});

const midiMap = createMidiMap({
  onChange() {
    ui?.refresh(state);
  },
});

function otherIndex(current, count) {
  if (count <= 1) return 0;
  let next = Math.floor(Math.random() * (count - 1));
  if (next >= current) next += 1;
  return next;
}

function commit(patch) {
  applyPatch(state, patch);
  if (Object.prototype.hasOwnProperty.call(patch, 'gain')) audio.setGain(state.gain);
  if (Object.prototype.hasOwnProperty.call(patch, 'smoothing')) audio.setSmoothing(state.smoothing);
  if (Object.prototype.hasOwnProperty.call(patch, 'bpm')) audio.setBpm(state.bpm);
  sync.patch(snapshotState(state));
  ui.refresh(state);
}

function strobe() {
  state.strobeSeq += 1;
  sync.patch({ strobeSeq: state.strobeSeq });
}

function applyBinding(result) {
  const { id } = result;
  if (id.startsWith('scene-')) commit({ sceneIndex: Number(id.split('-')[1]) });
  else if (id.startsWith('palette-')) commit({ paletteIndex: Number(id.split('-')[1]) });
  else if (id === 'strobe') strobe();
  else if (id === 'auto-random') commit({ autoRandom: { enabled: !state.autoRandom.enabled } });
  else if (id.startsWith('scale-')) commit({ renderScale: Number(id.slice('scale-'.length)) });
  else if (id === 'every-kicks') commit({ autoRandom: { everyNKicks: Math.round(result.value) } });
  else commit({ [id]: id === 'bpm' ? Math.round(result.value) : result.value });
}

async function ensureDemo() {
  if (state.audioMode !== 'demo') {
    await audio.resume();
    return;
  }
  await audio.resume();
  audio.startDemo();
  ui.setAudioStatus(`Demo ${Math.round(state.bpm)} BPM`);
}

const ui = mountDeck({
  state,
  actions: {
    patch: commit,
    touchAudio() {
      ensureDemo().catch((error) => ui.setAudioStatus(error.message || 'No se pudo iniciar el audio'));
    },
    strobe() {
      strobe();
      ensureDemo().catch((error) => ui.setAudioStatus(error.message || 'No se pudo iniciar el audio'));
    },
    async setMode(mode) {
      commit({ audioMode: mode });
      try {
        if (mode === 'demo') {
          audio.pauseFile();
          await ensureDemo();
          return;
        }
        audio.stopDemo();
        if (mode === 'file') {
          ui.setAudioStatus(fileReady ? 'Archivo listo' : 'Carga un archivo');
          return;
        }
        audio.pauseFile();
        const selected = document.getElementById('device-select').value;
        if (!selected) {
          ui.setAudioStatus('Elige una entrada');
          return;
        }
        await audio.selectDevice(selected);
        ui.setAudioStatus('Entrada activa');
      } catch (error) {
        ui.setAudioStatus(error.message || 'No se pudo cambiar el modo de audio');
      }
    },
    async activateDevice() {
      ui.setAudioStatus('Solicitando permiso…');
      try {
        await audio.resume();
        await audio.unlockLabels();
        const inputs = await listAudioInputs();
        ui.setInputs(inputs);
        audio.stopDemo();
        commit({ audioMode: 'device' });
        const selected = document.getElementById('device-select').value;
        if (!selected) {
          ui.setAudioStatus('No se encontró ninguna entrada');
          return;
        }
        await audio.selectDevice(selected);
        ui.setAudioStatus('Entrada activa');
      } catch (error) {
        ui.setAudioStatus(error.message || 'No se pudo abrir la entrada');
      }
    },
    async selectDevice(deviceId) {
      if (!deviceId) return;
      try {
        await audio.selectDevice(deviceId);
        commit({ audioMode: 'device' });
        ui.setAudioStatus('Entrada activa');
      } catch (error) {
        ui.setAudioStatus(error.message || 'No se pudo cambiar la entrada');
      }
    },
    async loadFile(file) {
      ui.setAudioStatus('Decodificando audio…');
      try {
        await audio.resume();
        await audio.loadFile(await file.arrayBuffer());
        fileReady = true;
        audio.playFile();
        commit({ audioMode: 'file' });
        ui.setFile(file.name, true);
        ui.setAudioStatus(`Reproduciendo ${file.name}`);
      } catch (error) {
        ui.setAudioStatus(error.message || 'No se pudo leer el archivo');
      }
    },
    async playFile() {
      if (!audio.hasFile()) return;
      await audio.resume();
      audio.playFile();
      commit({ audioMode: 'file' });
      ui.setFile(document.getElementById('file-name').textContent, true);
      ui.setAudioStatus('Reproduciendo archivo');
    },
    pauseFile() {
      audio.pauseFile();
      ui.setFile(document.getElementById('file-name').textContent, false);
      ui.setAudioStatus('Archivo en pausa');
    },
    startDemo() {
      ensureDemo();
    },
    async enableMidi() {
      ui.setMidiStatus('Solicitando MIDI…');
      try {
        await createMidiEngine({
          onDevices(names) {
            ui.setMidiDevices(names);
            ui.setMidiStatus(names.length ? `${names.length} puerto(s)` : 'Sin puertos');
          },
          onMessage(message) {
            ui.setLastMidi(`Último mensaje: ${formatMidiMessage(message)}`);
            const result = midiMap.handle(message);
            if (!result) return;
            if (result.learned) {
              ui.setLastMidi(`Guardado · ${BINDINGS[result.id]?.label || result.id}`);
              ui.refresh(state);
              return;
            }
            applyBinding(result);
          },
        });
      } catch (error) {
        ui.setMidiStatus(error.message || 'MIDI no disponible');
      }
    },
    isLearning() {
      return learning;
    },
    setLearning(next) {
      learning = next;
      if (!next) midiMap.arm(null);
    },
    arm(id) {
      midiMap.arm(id);
    },
    getMap() {
      return midiMap.map;
    },
    getArmed() {
      return midiMap.armed;
    },
    exportMidi() {
      const blob = new Blob([midiMap.exportJson()], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'live-vdj-midi.json';
      link.click();
      URL.revokeObjectURL(link.href);
    },
    async importMidi(text) {
      midiMap.importJson(text);
      ui.refresh(state);
    },
    resetMidi() {
      midiMap.reset();
      ui.refresh(state);
      ui.setLastMidi('Mapa MIDI borrado');
    },
    loadHydra(code) {
      saveHydraCode(code);
      commit({ hydraCode: code });
    },
  },
});

bindDeckKeys({
  sceneCount: scenes.length,
  onScene(index) {
    commit({ sceneIndex: index });
    ensureDemo().catch((error) => ui.setAudioStatus(error.message || 'No se pudo iniciar el audio'));
  },
  onStrobe() {
    strobe();
    ensureDemo().catch((error) => ui.setAudioStatus(error.message || 'No se pudo iniciar el audio'));
  },
});

audio.setGain(state.gain);
audio.setBpm(state.bpm);
audio.setSmoothing(state.smoothing);
ui.setAudioStatus(`Pulsa Iniciar pulso o una tecla 1–${Math.min(9, scenes.length)}`);

const preview = document.getElementById('preview');
try {
  createRenderer(preview, {
    getState: () => state,
    onHydraError(error) {
      ui.setHydraError(error ? error.message || 'El sketch de Hydra falló' : '');
    },
    onBeforeFrame() {
      const frame = audio.sample();
      if (!frame) return;
      state.audio = {
        bass: frame.bass,
        mid: frame.mid,
        treble: frame.treble,
        beat: frame.beat,
        bpm: state.bpm,
      };
      if (frame.kick) {
        state.kickCount += 1;
        const every = Math.max(1, state.autoRandom.everyNKicks | 0);
        if (state.autoRandom.enabled && state.kickCount % every === 0) {
          const sceneIndex = otherIndex(state.sceneIndex, scenes.length);
          const patch = { sceneIndex };
          if (scenes[sceneIndex]?.usesPalette) {
            patch.paletteIndex = otherIndex(state.paletteIndex, palettes.length);
          }
          commit(patch);
        }
      }
      sync.audio(state.audio);
      ui.meters(state.audio);
    },
  });
} catch (error) {
  ui.showError(error.message || 'No se pudo iniciar WebGL2');
  console.error(error);
}
