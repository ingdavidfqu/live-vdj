const MAX_DPR = 2;

export function createGlContext(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  if (!gl) {
    throw new Error('WebGL2 no está disponible en este navegador.');
  }
  return gl;
}

export function bufferSize(canvas, renderScale) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const scale = renderScale || 1;
  const width = Math.max(2, Math.floor(rect.width * dpr * scale));
  const height = Math.max(2, Math.floor(rect.height * dpr * scale));
  return { width, height };
}

export function applyCanvasSize(canvas, size) {
  if (canvas.width !== size.width || canvas.height !== size.height) {
    canvas.width = size.width;
    canvas.height = size.height;
    return true;
  }
  return false;
}
