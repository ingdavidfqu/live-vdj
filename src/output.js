import './styles/output.css';
import { createRenderer } from './engine/renderer.js';
import { applyPatch, createState } from './state/appState.js';
import { createSync } from './state/syncChannel.js';
import { bindOutputKeys } from './ui/keyboard.js';

const state = createState();
const canvas = document.getElementById('stage');
const fullscreenButton = document.getElementById('fs');
let hideTimer = 0;

function showFullscreenButton() {
  fullscreenButton.classList.add('visible');
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => fullscreenButton.classList.remove('visible'), 2000);
}

function toggleFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen();
    return;
  }
  document.documentElement.requestFullscreen().catch(() => {});
  fullscreenButton.classList.remove('visible');
}

fullscreenButton.addEventListener('click', toggleFullscreen);
window.addEventListener('mousemove', showFullscreenButton);
bindOutputKeys(toggleFullscreen);
showFullscreenButton();

let started = false;

function start() {
  if (started) return;
  started = true;
  try {
    createRenderer(canvas, { getState: () => state });
  } catch (error) {
    const node = document.getElementById('gl-error');
    node.hidden = false;
    node.textContent = error.message || 'No se pudo iniciar WebGL2';
    console.error(error);
  }
}

createSync({
  onSnapshot(snapshot) {
    applyPatch(state, snapshot);
    start();
  },
  onPatch(patch) {
    applyPatch(state, patch);
  },
  onAudio(audio) {
    state.audio = { ...state.audio, ...audio };
  },
}).hello();

window.setTimeout(start, 400);
