export default {
  id: 'trails',
  name: 'Trails',
  kind: 'hydra',
  code: `await s0.initCam(2)

a.setBins(4)
a.setSmooth(0.9)
a.setScale(6)

// o3: previous frame (for motion detection)
src(s0).out(o3)

// o2: motion mask
src(s0)
  .diff(src(o3))
  .thresh(0.06, 0.02)
  .out(o2)

// o1: monochrome trails, driven by movement
src(o1)
  .scale(() => 1.008 + a.fft[0] * 0.012)
  .rotate(0.002)
  .modulate(src(o2), () => 0.02 + a.fft[0] * 0.12)
  .color(0.94, 0.97, 1.0)        // slow fade instead of a hard decay
  .layer(src(o2).luma(0.15, 0.05).color(0.15, 0.65, 0.95))  // trail tint
  .out(o1)

// final: trails underneath, you on top
src(o1)
  .add(
    src(s0)
      .saturate(0)
      .contrast(1.5)
      .brightness(-0.05)
      .posterize(4, 1),
    0.85
  )
  .out(o0)

render(o0)
`,
};
