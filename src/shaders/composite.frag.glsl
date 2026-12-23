#version 300 es
precision highp float;

uniform sampler2D uCurrent;
uniform sampler2D uPrev;
uniform float uFade;
uniform float uStrobe;

in vec2 vUv;
out vec4 fragColor;

void main() {
  vec3 previous = texture(uPrev, vUv).rgb;
  vec3 current = texture(uCurrent, vUv).rgb;
  float fade = smoothstep(0.0, 1.0, clamp(uFade, 0.0, 1.0));
  vec3 color = mix(previous, current, fade);
  color = mix(color, vec3(1.0), clamp(uStrobe, 0.0, 1.0));
  fragColor = vec4(color, 1.0);
}
