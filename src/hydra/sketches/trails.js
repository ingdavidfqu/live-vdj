export default {
  id: 'trails',
  name: 'Trails',
  kind: 'hydra',
  usesPalette: true,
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

// o1: trails de la paleta activa. pal.c lo actualiza el deck cada frame.
src(o1)
  .scale(() => 1.008 + a.fft[0] * 0.012)
  .rotate(0.002)
  .modulate(src(o2), () => 0.02 + a.fft[0] * 0.12)
  .color(() => 0.93 + pal.c[0] * 0.07, () => 0.93 + pal.c[1] * 0.07, () => 0.93 + pal.c[2] * 0.07)
  .layer(src(o2).luma(0.15, 0.05).color(() => pal.c[0], () => pal.c[1], () => pal.c[2]))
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
