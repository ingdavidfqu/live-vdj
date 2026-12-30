import { scenes } from '../shaders/sceneRegistry.js';
import { paletteCss, palettes } from '../shaders/palettes.js';
import { BINDINGS, formatMapping } from '../midi/midiMap.js';

function formatValue(id, value) {
  if (id === 'bpm' || id === 'every-kicks') return String(Math.round(value));
  return Number(value).toFixed(2);
}

function setRange(id, value) {
  const input = document.getElementById(id);
  const label = document.getElementById(`${id}-val`);
  if (!input) return;
  if (document.activeElement !== input) input.value = String(value);
  if (label) label.textContent = formatValue(id, value);
}

export function mountDeck({ state, actions }) {
  const sceneGrid = document.getElementById('scene-grid');
  const paletteGrid = document.getElementById('palette-grid');
  const audioStatus = document.getElementById('audio-status');
  const midiStatus = document.getElementById('midi-status');
  const learnButton = document.getElementById('midi-learn');

  const sceneKeys = Math.min(9, scenes.length);
  const keyHint = document.getElementById('key-hint');
  if (keyHint) {
    keyHint.textContent = `1–${sceneKeys} escenas · Espacio strobe · F pantalla completa en la salida`;
  }

  scenes.forEach((scene, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.bind = `scene-${index}`;
    button.dataset.scene = String(index);
    const keyLabel = index < sceneKeys ? `Tecla ${index + 1}` : 'MIDI';
    const kindLabel = scene.kind === 'hydra' ? 'Hydra' : '';
    const detail = [kindLabel, keyLabel].filter(Boolean).join(' · ');
    button.innerHTML = `<span class="scene-index" aria-hidden="true">${index + 1}</span><span class="scene-copy"><strong>${scene.name}</strong><small>${detail}</small></span>`;
    sceneGrid.append(button);
  });

  palettes.forEach((palette, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.bind = `palette-${index}`;
    button.dataset.palette = String(index);
    button.textContent = palette.name;
    button.style.background = paletteCss(palette);
    paletteGrid.append(button);
  });

  function showMode(mode) {
    for (const name of ['device', 'file', 'demo']) {
      document.getElementById(`mode-${name}`).hidden = name !== mode;
      document.querySelector(`[data-mode="${name}"]`).classList.toggle('is-active', name === mode);
    }
  }

  function refreshMap() {
    const map = actions.getMap();
    const armed = actions.getArmed();
    document.querySelectorAll('[data-bind]').forEach((element) => {
      const id = element.dataset.bind;
      element.classList.toggle('is-armed', id === armed);
      element.classList.toggle('is-mapped', Boolean(map[id]));
      const label = BINDINGS[id]?.label || id;
      element.title = `${label} — ${formatMapping(map[id])}`;
    });
    const list = document.getElementById('midi-map');
    list.replaceChildren();
    const entries = Object.entries(map);
    if (!entries.length) {
      const item = document.createElement('li');
      item.textContent = 'Sin mapeos';
      list.append(item);
      return;
    }
    for (const [id, mapping] of entries) {
      const item = document.createElement('li');
      item.textContent = `${BINDINGS[id]?.label || id} → ${formatMapping(mapping)}`;
      list.append(item);
    }
  }

  const hydraEditor = document.getElementById('hydra-editor');
  const hydraCode = document.getElementById('hydra-code');

  function refresh(next = state) {
    const scene = scenes[next.sceneIndex] || scenes[0];
    document.getElementById('scene-label').textContent = scene.name;
    if (hydraEditor) hydraEditor.hidden = !scene.live;
    if (scene.live && hydraCode && document.activeElement !== hydraCode && hydraCode.value !== next.hydraCode) {
      hydraCode.value = next.hydraCode || '';
    }
    const palettePanel = document.getElementById('palette-panel');
    if (palettePanel) palettePanel.hidden = !scene.usesPalette;
    document.querySelectorAll('[data-scene]').forEach((button) => {
      button.classList.toggle('is-active', Number(button.dataset.scene) === next.sceneIndex);
    });
    document.querySelectorAll('[data-palette]').forEach((button) => {
      button.classList.toggle('is-active', Number(button.dataset.palette) === next.paletteIndex);
    });
    document.querySelectorAll('[data-scale]').forEach((button) => {
      button.classList.toggle('is-active', Number(button.dataset.scale) === next.renderScale);
    });
    document.getElementById('auto-random').classList.toggle('is-active', next.autoRandom.enabled);
    document.getElementById('strobe').classList.toggle('is-active', false);
    setRange('intensity', next.intensity);
    setRange('speed', next.speed);
    setRange('feedback', next.feedback);
    setRange('gain', next.gain);
    setRange('smoothing', next.smoothing);
    setRange('bpm', next.bpm);
    setRange('every-kicks', next.autoRandom.everyNKicks);
    showMode(next.audioMode);
    learnButton.classList.toggle('is-active', actions.isLearning());
    refreshMap();
  }

  document.getElementById('hydra-load').addEventListener('click', () => {
    actions.loadHydra(hydraCode.value);
  });
  hydraCode.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      actions.loadHydra(hydraCode.value);
    }
  });

  document.getElementById('open-output').addEventListener('click', () => {
    const popup = window.open('output.html', 'vdj-output', 'popup=yes,width=1280,height=720');
    if (!popup) setAudioStatus('El navegador bloqueó la ventana de proyección');
  });

  document.body.addEventListener('click', (event) => {
    const scene = event.target.closest('[data-scene]');
    if (scene) {
      actions.patch({ sceneIndex: Number(scene.dataset.scene) });
      actions.touchAudio();
    }
    const palette = event.target.closest('[data-palette]');
    if (palette) actions.patch({ paletteIndex: Number(palette.dataset.palette) });
    const scale = event.target.closest('[data-scale]');
    if (scale) actions.patch({ renderScale: Number(scale.dataset.scale) });
    if (event.target.closest('#strobe')) actions.strobe();
    if (event.target.closest('#auto-random')) {
      actions.patch({ autoRandom: { enabled: !state.autoRandom.enabled } });
    }
    const mode = event.target.closest('[data-mode]');
    if (mode) actions.setMode(mode.dataset.mode);
  });

  document.addEventListener('click', (event) => {
    if (!actions.isLearning()) return;
    const bindable = event.target.closest('[data-bind]');
    if (!bindable) return;
    actions.arm(bindable.dataset.bind);
    refreshMap();
  }, true);

  document.body.addEventListener('input', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.dataset.bind) return;
    const id = input.dataset.bind;
    const value = Number(input.value);
    const label = document.getElementById(`${id}-val`);
    if (label) label.textContent = formatValue(id, value);
    if (id === 'every-kicks') actions.patch({ autoRandom: { everyNKicks: Math.round(value) } });
    else actions.patch({ [id]: id === 'bpm' ? Math.round(value) : value });
  });

  document.getElementById('enable-device').addEventListener('click', () => actions.activateDevice());
  document.getElementById('device-select').addEventListener('change', (event) => {
    actions.selectDevice(event.target.value);
  });

  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') fileInput.click();
  });
  dropzone.addEventListener('dragover', (event) => {
    event.preventDefault();
    dropzone.classList.add('drag');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag'));
  dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    dropzone.classList.remove('drag');
    const file = event.dataTransfer.files?.[0];
    if (file) actions.loadFile(file);
  });
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) actions.loadFile(file);
  });
  document.getElementById('file-play').addEventListener('click', () => actions.playFile());
  document.getElementById('file-pause').addEventListener('click', () => actions.pauseFile());
  document.getElementById('demo-start').addEventListener('click', () => actions.startDemo());

  document.getElementById('midi-enable').addEventListener('click', () => actions.enableMidi());
  learnButton.addEventListener('click', () => {
    actions.setLearning(!actions.isLearning());
    refresh(state);
  });
  document.getElementById('midi-export').addEventListener('click', () => actions.exportMidi());
  document.getElementById('midi-import').addEventListener('click', () => {
    document.getElementById('midi-file').click();
  });
  document.getElementById('midi-file').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await actions.importMidi(await file.text());
      setLastMidi('Mapa MIDI importado');
    } catch (error) {
      setLastMidi(error.message || 'No se pudo importar el mapa');
    }
    event.target.value = '';
  });
  document.getElementById('midi-reset').addEventListener('click', () => {
    if (window.confirm('¿Borrar el mapa MIDI guardado?')) actions.resetMidi();
  });

  function setAudioStatus(text) {
    audioStatus.textContent = text;
  }

  function setInputs(devices) {
    const select = document.getElementById('device-select');
    const current = select.value;
    select.replaceChildren();
    if (!devices.length) {
      const option = document.createElement('option');
      option.textContent = 'No hay entradas';
      option.value = '';
      select.append(option);
      return;
    }
    for (const device of devices) {
      const option = document.createElement('option');
      option.value = device.deviceId;
      option.textContent = device.label || 'Entrada de audio';
      select.append(option);
    }
    if (current && [...select.options].some((option) => option.value === current)) {
      select.value = current;
    }
  }

  function setFile(name, playing) {
    document.getElementById('file-name').textContent = name || 'Sin archivo';
    document.getElementById('file-play').disabled = !name;
    document.getElementById('file-pause').disabled = !playing;
  }

  function setMidiStatus(text) {
    midiStatus.textContent = text;
  }

  function setMidiDevices(names) {
    document.getElementById('midi-devices').textContent = names.length
      ? names.join(' · ')
      : 'Ningún dispositivo';
  }

  function setLastMidi(text) {
    document.getElementById('midi-last').textContent = text;
  }

  function meters(audio) {
    document.getElementById('meter-bass').style.width = `${Math.round(audio.bass * 100)}%`;
    document.getElementById('meter-mid').style.width = `${Math.round(audio.mid * 100)}%`;
    document.getElementById('meter-treble').style.width = `${Math.round(audio.treble * 100)}%`;
  }

  function showError(message) {
    const error = document.getElementById('gl-error');
    error.hidden = false;
    error.textContent = message;
  }

  function setHydraError(message) {
    const error = document.getElementById('hydra-error');
    if (!error) return;
    error.hidden = !message;
    error.textContent = message || '';
  }

  refresh(state);
  setFile('', false);
  return {
    refresh,
    meters,
    setAudioStatus,
    setInputs,
    setFile,
    setMidiStatus,
    setMidiDevices,
    setLastMidi,
    showError,
    setHydraError,
  };
}
