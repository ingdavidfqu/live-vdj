import acidBusSeat from '../hydra/sketches/acidBusSeat.js';
import liveSketch from '../hydra/sketches/liveSketch.js';
import multiverse from '../hydra/sketches/multiverse.js';
import trails from '../hydra/sketches/trails.js';
import tryingToGetCloser from '../hydra/sketches/tryingToGetCloser.js';
import feedback from './sceneFeedback.frag.glsl?raw';
import fractal from './sceneFractal.frag.glsl?raw';
import grid from './sceneGrid.frag.glsl?raw';
import plasma from './scenePlasma.frag.glsl?raw';
import tunnel from './sceneTunnel.frag.glsl?raw';

// Para dejar un sketch de Hydra en el set: crea src/hydra/sketches/nombre.js
// con { id, name, kind: 'hydra', code } e impórtalo al final de esta lista.
export const scenes = [
  { id: 'feedback', name: 'Feedback', kind: 'glsl', frag: feedback, usesFeedback: true },
  { id: 'tunnel', name: 'Túnel', kind: 'glsl', frag: tunnel, usesFeedback: false },
  { id: 'plasma', name: 'Plasma', kind: 'glsl', frag: plasma, usesFeedback: false },
  { id: 'grid', name: 'Rejilla', kind: 'glsl', frag: grid, usesFeedback: false },
  { id: 'fractal', name: 'Fractal', kind: 'glsl', frag: fractal, usesFeedback: false },
  acidBusSeat,
  tryingToGetCloser,
  liveSketch,
  multiverse,
  trails,
];
