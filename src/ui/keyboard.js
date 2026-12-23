export function bindDeckKeys({ onScene, onStrobe, sceneCount = 9 }) {
  const lastKey = Math.min(9, sceneCount);
  window.addEventListener('keydown', (event) => {
    const tag = event.target instanceof HTMLElement ? event.target.tagName : '';
    if (tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (event.target instanceof HTMLInputElement && event.target.type === 'text') return;

    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) onStrobe();
      return;
    }

    if (event.repeat) return;
    const index = Number(event.key);
    if (Number.isInteger(index) && index >= 1 && index <= lastKey) {
      onScene(index - 1);
    }
  });
}

export function bindOutputKeys(onToggleFullscreen) {
  window.addEventListener('keydown', (event) => {
    if (event.key === 'f' || event.key === 'F') {
      event.preventDefault();
      onToggleFullscreen();
    }
  });
}
