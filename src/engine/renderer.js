import { createHydraEngine } from '../hydra/hydraEngine.js';
import vertSource from '../shaders/fullscreen.vert.glsl?raw';
import compositeSource from '../shaders/composite.frag.glsl?raw';
import hydraBlitSource from '../shaders/hydraBlit.frag.glsl?raw';
import { scenes } from '../shaders/sceneRegistry.js';
import { palettes } from '../shaders/palettes.js';
import { applyCanvasSize, bufferSize, createGlContext } from './glContext.js';
import { blitTarget, createTarget, destroyTarget } from './framebuffer.js';
import { createProgram } from './shaderProgram.js';

const CROSSFADE_SECONDS = 0.45;
const STROBE_SECONDS = 0.1;

export function createRenderer(canvas, { getState, onBeforeFrame, onHydraError } = {}) {
  const gl = createGlContext(canvas);
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const composite = createProgram(gl, vertSource, compositeSource);
  const hydraBlit = createProgram(gl, vertSource, hydraBlitSource);
  const programs = scenes.map((scene) => ({
    ...scene,
    gpu: scene.kind === 'hydra' ? null : createProgram(gl, vertSource, scene.frag),
  }));
  let hydra = null;
  let hydraTexture = null;
  let hydraFailed = false;

  let ping = [];
  let direct = null;
  let prev = null;
  let present = null;
  let size = { width: 2, height: 2 };
  let readIndex = 0;
  let fade = 1;
  let strobe = 0;
  let seenStrobe = null;
  let lastScene = -1;
  let lastTime = performance.now();
  let elapsed = 0;
  let running = true;
  let frameId = 0;

  function allocate(nextSize) {
    for (const target of [...ping, direct, prev, present]) destroyTarget(gl, target);
    size = nextSize;
    ping = [createTarget(gl, size.width, size.height), createTarget(gl, size.width, size.height)];
    direct = createTarget(gl, size.width, size.height);
    prev = createTarget(gl, size.width, size.height);
    present = createTarget(gl, size.width, size.height);
    readIndex = 0;
    fade = 1;
    lastScene = -1;
  }

  function ensureSize(renderScale) {
    const next = bufferSize(canvas, renderScale);
    const changed = applyCanvasSize(canvas, next);
    if (changed || !present || present.width !== next.width || present.height !== next.height) {
      allocate(next);
    }
  }

  function draw(program, target, setup) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
    gl.viewport(0, 0, size.width, size.height);
    gl.useProgram(program.program);
    gl.bindVertexArray(vao);
    setup(program.uniforms);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function ensureHydra() {
    if (hydra || hydraFailed) return hydra;
    try {
      hydra = createHydraEngine({
        onError(error) {
          onHydraError?.(error);
        },
      });
      hydraTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, hydraTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindTexture(gl.TEXTURE_2D, null);
    } catch (error) {
      hydraFailed = true;
      hydra = null;
      console.error(error);
      onHydraError?.(error);
    }
    return hydra;
  }

  function clearTarget(target) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, size.width, size.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  function drawHydra(scene, state, dt) {
    const engine = ensureHydra();
    if (!engine) {
      clearTarget(direct);
      return;
    }
    engine.resize(size.width, size.height);
    const palette = palettes[state.paletteIndex] || palettes[0];
    engine.setPalette(palette.colors, elapsed);
    const code = scene.live ? (state.hydraCode || scene.code) : scene.code;
    const error = engine.load(scene.id, code);
    if (error !== undefined) onHydraError?.(error);
    engine.setAudio(state.audio);
    engine.tick(dt * 1000 * (state.speed || 1));
    gl.bindTexture(gl.TEXTURE_2D, hydraTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, engine.canvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    draw(hydraBlit, direct, (uniforms) => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, hydraTexture);
      gl.uniform1i(uniforms.uTex, 0);
      if (uniforms.uIntensity) gl.uniform1f(uniforms.uIntensity, state.intensity);
    });
  }

  function setCommon(uniforms, state) {
    const audio = state.audio || {};
    const palette = palettes[state.paletteIndex] || palettes[0];
    if (uniforms.uTime) gl.uniform1f(uniforms.uTime, elapsed);
    if (uniforms.uResolution) gl.uniform2f(uniforms.uResolution, size.width, size.height);
    if (uniforms.uBass) gl.uniform1f(uniforms.uBass, audio.bass || 0);
    if (uniforms.uMid) gl.uniform1f(uniforms.uMid, audio.mid || 0);
    if (uniforms.uTreble) gl.uniform1f(uniforms.uTreble, audio.treble || 0);
    if (uniforms.uBeat) gl.uniform1f(uniforms.uBeat, audio.beat || 0);
    if (uniforms.uIntensity) gl.uniform1f(uniforms.uIntensity, state.intensity);
    if (uniforms.uSpeed) gl.uniform1f(uniforms.uSpeed, state.speed);
    if (uniforms.uFeedback) gl.uniform1f(uniforms.uFeedback, state.feedback);
    if (uniforms.uPalA) gl.uniform3fv(uniforms.uPalA, palette.colors[0]);
    if (uniforms.uPalB) gl.uniform3fv(uniforms.uPalB, palette.colors[1]);
    if (uniforms.uPalC) gl.uniform3fv(uniforms.uPalC, palette.colors[2]);
    if (uniforms.uPalD) gl.uniform3fv(uniforms.uPalD, palette.colors[3]);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;
    onBeforeFrame?.(dt);

    const state = getState();
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) {
      frameId = requestAnimationFrame(frame);
      return;
    }
    ensureSize(state.renderScale);

    if (seenStrobe === null) {
      seenStrobe = state.strobeSeq;
    } else if (state.strobeSeq !== seenStrobe) {
      seenStrobe = state.strobeSeq;
      strobe = 1;
    }
    strobe = Math.max(0, strobe - dt / STROBE_SECONDS);

    const sceneIndex = Math.max(0, Math.min(programs.length - 1, state.sceneIndex | 0));
    if (sceneIndex !== lastScene) {
      if (lastScene >= 0 && present) {
        blitTarget(gl, present, prev, size.width, size.height);
        fade = 0;
      }
      lastScene = sceneIndex;
    }
    fade = Math.min(1, fade + dt / CROSSFADE_SECONDS);

    const scene = programs[sceneIndex];
    let current = direct;
    if (scene.kind === 'hydra') {
      drawHydra(scene, state, dt);
      current = direct;
    } else if (scene.usesFeedback) {
      const writeIndex = 1 - readIndex;
      draw(scene.gpu, ping[writeIndex], (uniforms) => {
        setCommon(uniforms, state);
        if (uniforms.uPrev) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, ping[readIndex].texture);
          gl.uniform1i(uniforms.uPrev, 0);
        }
      });
      current = ping[writeIndex];
      readIndex = writeIndex;
    } else {
      draw(scene.gpu, direct, (uniforms) => setCommon(uniforms, state));
      current = direct;
    }

    draw(composite, present, (uniforms) => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, current.texture);
      gl.uniform1i(uniforms.uCurrent, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, prev.texture);
      gl.uniform1i(uniforms.uPrev, 1);
      gl.uniform1f(uniforms.uFade, fade);
      gl.uniform1f(uniforms.uStrobe, strobe);
    });

    blitTarget(gl, present, null, size.width, size.height);
    frameId = requestAnimationFrame(frame);
  }

  allocate(bufferSize(canvas, getState().renderScale));
  applyCanvasSize(canvas, size);
  frameId = requestAnimationFrame(frame);

  return {
    stop() {
      running = false;
      cancelAnimationFrame(frameId);
    },
  };
}
