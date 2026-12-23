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
  float radius = length(uv);
  float angle = atan(uv.y, uv.x);
  float depth = 1.0 / max(radius, 0.02);
  float travel = uTime * (0.85 + uSpeed * 0.8) + uBeat * 1.4 + uBass * 0.6;

  float rings = sin(depth * (3.2 + uFeedback) - travel * 5.5);
  float spokes = sin(angle * (6.0 + floor(uMid * 4.0)) + depth * 0.35 + uTime * 0.4);
  float bands = sin(depth * 0.7 - travel);
  float pattern = rings * 0.55 + spokes * 0.3 + bands * 0.25;
  pattern += uBeat * 0.45;

  vec3 color = palette(pattern * 0.22 + depth * 0.02 + uTime * 0.03);
  float fog = smoothstep(1.55, 0.04, radius);
  color *= (0.25 + fog) * (0.45 + uIntensity * 0.7);
  color += palette(0.15 + uTreble) * pow(fog, 2.0) * uBeat * 0.65;
  color *= smoothstep(1.35, 0.15, radius);
  fragColor = vec4(color, 1.0);
}
