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
uniform sampler2D uPrev;

in vec2 vUv;
out vec4 fragColor;

vec3 palette(float t) {
  t = fract(t) * 3.0;
  vec3 color = mix(uPalA, uPalB, clamp(t, 0.0, 1.0));
  color = mix(color, uPalC, clamp(t - 1.0, 0.0, 1.0));
  color = mix(color, uPalD, clamp(t - 2.0, 0.0, 1.0));
  return color;
}

vec2 rotate(vec2 p, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 uv = vUv - 0.5;
  uv.x *= aspect;

  float radius = length(uv);
  float angle = atan(uv.y, uv.x);
  float slice = 6.2831853 / 6.0;
  angle = mod(angle, slice);
  angle = abs(angle - slice * 0.5);
  angle += uTime * 0.12 * uSpeed + uMid * 0.35;

  vec2 folded = vec2(cos(angle), sin(angle)) * radius;
  folded = rotate(folded, sin(uTime * 0.2 * uSpeed) * 0.25);
  folded *= mix(0.994, 0.972, uFeedback) * (1.0 + uBass * 0.03 + uBeat * 0.02);
  vec2 sampleUv = vec2(folded.x / aspect, folded.y) + 0.5;

  float shift = 0.003 + uTreble * 0.012;
  float r = texture(uPrev, sampleUv + vec2(shift, 0.0)).r;
  float g = texture(uPrev, sampleUv).g;
  float b = texture(uPrev, sampleUv - vec2(shift, 0.0)).b;
  vec3 prev = vec3(r, g, b);

  float spokes = smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(angle * 14.0 + uMid));
  float rings = smoothstep(0.018, 0.0, abs(fract(radius * 3.2 - uTime * 0.4 * uSpeed) - 0.5) - 0.478);
  float filament = smoothstep(0.72, 1.0, 0.5 + 0.5 * sin(radius * 28.0 - uTime * 2.6 * uSpeed + angle * 6.0));
  float core = exp(-radius * 5.5);
  vec3 ink = palette(fract(angle * 2.2 + radius * 0.22 + uTime * 0.05 + uBass * 0.3));

  float inject = rings * 0.9 + filament * 0.45 + core * (0.45 + uBeat * 1.1) + spokes * 0.15;
  inject *= 0.8 * uIntensity;
  float decay = mix(0.86, 0.96, clamp(uFeedback, 0.0, 1.0));
  vec3 color = prev * decay + ink * inject;
  float peak = max(color.r, max(color.g, color.b));
  color *= 1.0 / (1.0 + max(peak - 0.8, 0.0) * 1.6);
  fragColor = vec4(color, 1.0);
}
