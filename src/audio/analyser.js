export function readBands(analyser, freq, sampleRate, gain) {
  analyser.getByteFrequencyData(freq);
  const nyquist = sampleRate * 0.5;
  const binHz = nyquist / freq.length;

  function measure(lowHz, highHz) {
    const start = Math.max(0, Math.floor(lowHz / binHz));
    const end = Math.min(freq.length - 1, Math.ceil(highHz / binHz));
    let sum = 0;
    let peak = 0;
    let count = 0;
    for (let i = start; i <= end; i += 1) {
      const value = freq[i];
      sum += value;
      if (value > peak) peak = value;
      count += 1;
    }
    const average = count ? sum / count / 255 : 0;
    const mixed = average * 0.35 + (peak / 255) * 0.65;
    return Math.max(0, Math.min(1, mixed * gain));
  }

  return {
    bass: measure(20, 150),
    mid: measure(150, 2000),
    treble: measure(2000, 16000),
  };
}
