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
  vec2 p = vUv * 2.0 - 1.0;
  p.x *= uResolution.x / max(uResolution.y, 1.0);
  float t = uTime * (0.65 + uSpeed * 0.7);
  float warp = sin(p.y * 2.0 + t) * (0.15 + uBass * 0.25);

  float v = 0.0;
  v += sin(p.x * 3.2 + t + warp);
  v += sin(p.y * 4.1 - t * 0.72 + uBass * 2.4);
  v += sin((p.x + p.y) * (4.0 + uFeedback * 3.0) + t * 0.55);
  v += sin(length(p + warp) * (7.0 + uMid * 4.0) - t * 1.35);
  v += sin(p.x * p.y * 5.0 + uTreble * 3.0 + t * 0.3);
  v = v * 0.2 + uBeat * 0.18;

  vec3 color = palette(v * 0.45 + 0.55 + uTime * 0.02);
  float vein = smoothstep(0.55, 0.95, abs(sin(v * 9.0 + t)));
  color += palette(v + 0.3) * vein * (0.15 + uMid * 0.35);
  color *= 0.55 + uIntensity * 0.5;
  fragColor = vec4(color, 1.0);
}
