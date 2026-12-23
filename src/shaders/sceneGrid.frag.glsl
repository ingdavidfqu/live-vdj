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
  vec2 uv = vUv * 2.0 - 1.0;
  uv.x *= uResolution.x / max(uResolution.y, 1.0);

  float depth = 1.0 / max(abs(uv.y) + 0.08, 0.035);
  vec2 gridUv = vec2(uv.x * depth, depth + uTime * (1.4 + uSpeed) + uBass * 0.8);
  vec2 cell = abs(fract(gridUv) - 0.5);
  float line = min(cell.x, cell.y);
  float grid = smoothstep(0.09, 0.0, line);
  grid *= smoothstep(0.0, 0.08, abs(uv.y));

  vec3 color = palette(fract(gridUv.y * 0.04 + uTime * 0.05)) * grid * (0.9 + uIntensity * 0.6);
  color += palette(0.15) * smoothstep(0.25, 0.0, abs(uv.y)) * 0.35;

  float beam = 0.0;
  for (int i = 0; i < 7; i++) {
    float ang = float(i) / 7.0 * 6.2831853 + uTime * 0.28 * uSpeed + uBeat;
    vec2 dir = vec2(cos(ang), sin(ang));
    float dist = abs(uv.x * dir.y - uv.y * dir.x);
    beam += smoothstep(0.03, 0.0, dist) * smoothstep(1.5, 0.02, length(uv));
  }

  color += palette(0.62 + uTreble * 0.4) * beam * (0.75 + uTreble) * uIntensity;
  color += palette(0.05 + uBass) * exp(-length(uv) * 3.2) * (0.35 + uBeat);
  color *= smoothstep(1.9, 0.1, length(uv));
  fragColor = vec4(color, 1.0);
}
