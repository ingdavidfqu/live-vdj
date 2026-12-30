const HISTORY = 48;
const MIN_DB = -62;

function median(values, count) {
  const copy = values.slice(0, count);
  copy.sort((a, b) => a - b);
  return copy[count >> 1] || 0;
}

function positivePeak(spectrum, previous, binHz, lowHz, highHz) {
  const start = Math.max(1, Math.floor(lowHz / binHz));
  const end = Math.min(spectrum.length - 1, Math.ceil(highHz / binHz));
  let peak = 0;
  for (let i = start; i <= end; i += 1) {
    const current = spectrum[i];
    const before = previous[i];
    if (!Number.isFinite(current) || !Number.isFinite(before) || current < MIN_DB) continue;
    const diff = current - before;
    if (diff > peak) peak = diff;
  }
  return peak;
}

export function createBeatDetector() {
  let previous = null;
  let envelope = 0;
  let lastHit = -1;
  let prevOnset = 0;
  const history = [];

  function reset() {
    previous = null;
    envelope = 0;
    lastHit = -1;
    prevOnset = 0;
    history.length = 0;
  }

  return {
    get envelope() {
      return envelope;
    },
    reset,
    update(spectrum, time, binHz) {
      if (!spectrum || !binHz) {
        envelope *= 0.88;
        return false;
      }
      if (!previous || previous.length !== spectrum.length) {
        previous = new Float32Array(spectrum);
        envelope *= 0.88;
        return false;
      }

      const sub = positivePeak(spectrum, previous, binHz, 25, 130);
      const body = positivePeak(spectrum, previous, binHz, 130, 280);
      previous.set(spectrum);

      const onset = sub > body * 0.85 ? sub : 0;
      history.push(onset);
      if (history.length > HISTORY) history.shift();

      const level = median(history, history.length);
      const threshold = Math.max(13, level * 2.4 + 1.5);
      const cooled = lastHit < 0 || time - lastHit > 0.32;
      const hit = history.length > 16 && onset > threshold && onset > prevOnset && cooled;
      prevOnset = onset;

      if (hit) {
        lastHit = time;
        envelope = 1;
      } else {
        envelope *= 0.88;
      }
      return hit;
    },
  };
}
