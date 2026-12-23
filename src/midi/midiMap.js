import { scenes } from '../shaders/sceneRegistry.js';

const sceneBindings = Object.fromEntries(scenes.map((scene, index) => [
  `scene-${index}`,
  { kind: 'trigger', label: `Escena ${index + 1} ${scene.name}` },
]));

export const BINDINGS = {
  ...sceneBindings,
  'palette-0': { kind: 'trigger', label: 'Paleta Cyberpunk' },
  'palette-1': { kind: 'trigger', label: 'Paleta Ácido / Neón' },
  'palette-2': { kind: 'trigger', label: 'Paleta Fuego' },
  'palette-3': { kind: 'trigger', label: 'Paleta Vaporwave' },
  'palette-4': { kind: 'trigger', label: 'Paleta B&N' },
  strobe: { kind: 'trigger', label: 'Strobe' },
  'auto-random': { kind: 'trigger', label: 'Auto-Random' },
  'scale-0.5': { kind: 'trigger', label: 'Escala 0.5×' },
  'scale-0.75': { kind: 'trigger', label: 'Escala 0.75×' },
  'scale-1': { kind: 'trigger', label: 'Escala 1.0×' },
  intensity: { kind: 'value', min: 0, max: 1.5, label: 'Intensidad' },
  speed: { kind: 'value', min: 0.2, max: 2.5, label: 'Velocidad' },
  feedback: { kind: 'value', min: 0.55, max: 0.98, label: 'Feedback' },
  gain: { kind: 'value', min: 0.2, max: 4, label: 'Gain' },
  smoothing: { kind: 'value', min: 0, max: 0.95, label: 'Smoothing' },
  bpm: { kind: 'value', min: 70, max: 180, label: 'BPM' },
  'every-kicks': { kind: 'value', min: 1, max: 32, label: 'Cada N kicks' },
};

const STORAGE_KEY = 'live-vdj-midi-map';

function emptyMap() {
  return {};
}

function readMap() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyMap();
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : emptyMap();
  } catch {
    return emptyMap();
  }
}

function sameMessage(mapping, message) {
  return mapping
    && mapping.type === message.type
    && mapping.channel === message.channel
    && mapping.number === message.number;
}

export function createMidiMap({ onChange } = {}) {
  let map = readMap();
  let armed = null;

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    onChange?.();
  }

  return {
    get map() {
      return map;
    },
    get armed() {
      return armed;
    },
    arm(id) {
      armed = id && BINDINGS[id] ? id : null;
      onChange?.();
    },
    handle(message) {
      if (armed) {
        const id = armed;
        for (const key of Object.keys(map)) {
          if (key !== id && sameMessage(map[key], message)) delete map[key];
        }
        map[id] = { type: message.type, channel: message.channel, number: message.number };
        armed = null;
        save();
        return { learned: true, id };
      }

      const id = Object.keys(map).find((key) => sameMessage(map[key], message));
      if (!id || !BINDINGS[id]) return null;
      const binding = BINDINGS[id];
      if (binding.kind === 'trigger') {
        if (message.value <= 0) return null;
        return { id, kind: 'trigger' };
      }
      const value = binding.min + (message.value / 127) * (binding.max - binding.min);
      return { id, kind: 'value', value };
    },
    exportJson() {
      return JSON.stringify(map, null, 2);
    },
    importJson(text) {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('El JSON no contiene un mapa MIDI.');
      }
      const next = {};
      for (const [id, mapping] of Object.entries(parsed)) {
        if (!BINDINGS[id]) continue;
        if (!mapping || (mapping.type !== 'note' && mapping.type !== 'cc')) continue;
        next[id] = {
          type: mapping.type,
          channel: mapping.channel & 0xf,
          number: mapping.number & 0x7f,
        };
      }
      map = next;
      armed = null;
      save();
    },
    reset() {
      map = emptyMap();
      armed = null;
      save();
    },
  };
}

export function formatMidiMessage(message) {
  const channel = message.channel + 1;
  if (message.type === 'note') {
    return `Nota ${message.number} · ch ${channel} · vel ${message.value}`;
  }
  return `CC ${message.number} · ch ${channel} · val ${message.value}`;
}

export function formatMapping(mapping) {
  if (!mapping) return 'sin mapa';
  const channel = mapping.channel + 1;
  return mapping.type === 'note'
    ? `Nota ${mapping.number} ch ${channel}`
    : `CC ${mapping.number} ch ${channel}`;
}
