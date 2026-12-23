#version 300 es
precision highp float;

uniform float uTime;
uniform vec2 uResolution;
uniform float uBass;
uniform float uMid;
uniform float uTreble;
uniform float uBeat;
uniform float uIntensity;
uniform float uSpeed;
uniform float uFeedback;
uniform vec3 uPalA;
uniform vec3 uPalB;
uniform vec3 uPalC;
uniform vec3 uPalD;

in vec2 vUv;
out vec4 fragColor;

vec3 palette(float t) {
  t = fract(t) * 3.0;
  vec3 color = mix(uPalA, uPalB, clamp(t, 0.0, 1.0));
  color = mix(color, uPalC, clamp(t - 1.0, 0.0, 1.0));
  color = mix(color, uPalD, clamp(t - 2.0, 0.0, 1.0));
  return color;
}

void main() {
  vec2 uv = (vUv * 2.0 - 1.0) * (1.55 - uBeat * 0.22 - uBass * 0.08);
  uv.x *= uResolution.x / max(uResolution.y, 1.0);

  vec2 z = uv;
  vec2 c = vec2(
    -0.72 + sin(uTime * 0.17 * uSpeed) * (0.18 + uFeedback * 0.12) + uBass * 0.08,
    0.27015 + cos(uTime * 0.13 * uSpeed) * 0.22 + uMid * 0.05
  );

  float iter = 0.0;
  const float maxIter = 56.0;
  for (int i = 0; i < 56; i++) {
    z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
    if (dot(z, z) > 16.0) break;
    iter += 1.0;
  }

  float shade = iter / maxIter;
  float mag = max(dot(z, z), 1.0001);
  float smoothIter = shade - log2(log2(mag)) * 0.08;
  vec3 color = palette(smoothIter * 1.4 + uTime * 0.04 + uTreble * 0.15);
  color *= 0.08 + shade * (0.7 + uIntensity);
  color += palette(0.25 + uMid) * exp(-length(uv) * 1.35) * (0.12 + uBeat * 0.55);
  color += palette(0.7) * pow(shade, 4.0) * uBeat * 0.8;
  fragColor = vec4(color, 1.0);
}
