#version 300 es
precision highp float;

uniform sampler2D uTex;
uniform float uIntensity;

in vec2 vUv;
out vec4 fragColor;

void main() {
  vec3 color = texture(uTex, vUv).rgb * uIntensity;
  fragColor = vec4(color, 1.0);
}
