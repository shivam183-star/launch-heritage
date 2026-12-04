/*
 * WebGL "cloth" for the stage curtain: a pretend-physics take on PowerPoint's Curtains transition.
 *
 * Each curtain is a grid mesh (u across, v down). The vertex shader bends it every frame:
 *  - the top is drawn back first and the hem trails, so the inner edge sweeps into a diagonal;
 *  - the fabric gathers toward the outer edge and its folds get steeper (deeper shading) as it bunches;
 *  - a wave rolls down the cloth while it moves, then a damped sway settles it; the hem lifts and ripples;
 *  - at rest it pinches into a tied-back shape (top / tie / bottom widths come from `final`).
 * The fragment shader lights the folds as wine velvet (crest highlight, trough shadow, soft sheen, grain).
 * No real simulation; everything is a function of progress and time.
 */

const VERT = `
attribute vec2 a_uv;
uniform float u_p;      // eased opening progress, 0..1
uniform float u_time;   // seconds, drives the waves
uniform float u_side;   // 1 = left curtain, -1 = right
uniform float u_sway;   // extra sway (idle breathing / settle)
uniform vec3 u_final;   // gathered width at top, tie and bottom (fraction of half the screen)
varying float v_phi;
varying float v_amp;
varying float v_w;
varying vec2 v_uv;
const float NF = 9.0;
const float TAU = 6.2831853;
const float TIE = 0.6;

void main() {
  float u = a_uv.x;   // 0 = outer screen edge, 1 = inner (centre) edge
  float v = a_uv.y;   // 0 = top, 1 = hem

  // top leads, hem trails
  float lag = 0.32;
  float pv = clamp(u_p * (1.0 + lag) - lag * v, 0.0, 1.0);
  pv = pv * pv * (3.0 - 2.0 * pv);

  // tied-back silhouette once gathered
  float f = v < TIE ? mix(u_final.x, u_final.y, smoothstep(0.0, TIE, v))
                    : mix(u_final.y, u_final.z, smoothstep(TIE, 1.0, v));
  float w = mix(1.02, f, pv);

  // fabric bunches toward the outer edge as it gathers
  float uu = mix(u, pow(u, 1.3), pv);

  // a wave rolls down the cloth while it moves; damped sway afterwards
  float moving = sin(3.14159 * clamp(u_p, 0.0, 1.0));
  float wave = sin(TAU * (v * 0.85 - u_time * 0.42) + u * 2.6);
  float sway = (0.07 * moving + u_sway) * wave * v * u;

  float x = (uu + sway) * w;

  // fold phase; folds curve a little and converge on the tie as the cloth gathers
  // uneven fold widths (two slow warps), slight curve, converging on the tie as the cloth gathers
  float phi = u * NF * TAU + 2.2 * sin(u * 17.0) + 1.2 * sin(u * 41.0 + 1.0)
            + 1.1 * sin(v * 3.1 + u * 5.5) * pv + sway * 10.0;

  // hem lifts and ripples while the cloth is pulled
  float y = v - pv * (1.0 - pv * 0.6) * 0.07 * pow(v, 7.0) * (0.55 + 0.45 * sin(phi))
              - pv * 0.012 * pow(v, 3.0);

  float sx = x * 0.5;                       // fraction of the full screen width
  sx = u_side > 0.0 ? sx : 1.0 - sx;
  gl_Position = vec4(sx * 2.0 - 1.0, 1.0 - y * 2.0, 0.0, 1.0);

  v_phi = phi;
  v_amp = mix(0.62, 1.0, pv);
  v_w = w;
  v_uv = vec2(u, v);
}`;

const FRAG = `
precision mediump float;
varying float v_phi;
varying float v_amp;
varying float v_w;
varying vec2 v_uv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  // compressed fabric -> steeper folds -> stronger contrast
  float c = clamp(v_amp * (0.58 + 0.07 / max(v_w, 0.04)), 0.0, 0.93);
  float crest = 0.5 + 0.5 * sin(v_phi + 0.6);
  float shade = 1.0 - c * (1.0 - pow(crest, 0.85));
  float sheen = pow(max(sin(v_phi + 1.05), 0.0), 10.0) * 0.32 * v_amp;

  // stage light: dark at the top, warm toward the floor
  float light = mix(0.40, 1.08, smoothstep(0.0, 1.0, v_uv.y));

  vec3 dark = vec3(0.065, 0.008, 0.028);
  vec3 wine = vec3(0.46, 0.06, 0.15);
  vec3 glow = vec3(0.80, 0.26, 0.35);
  vec3 col = mix(dark, wine, shade * light) + glow * sheen * light;

  // shadow along the inner (meeting / gathered) edge, soft falloff at the outer edge
  col *= 1.0 - 0.38 * smoothstep(0.88, 1.0, v_uv.x);
  col *= 0.84 + 0.16 * smoothstep(0.0, 0.07, v_uv.x);

  // velvet grain
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.022;
  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader error');
  return s;
}

/** Returns a cloth renderer for the canvas, or null if WebGL isn't available. */
export function createCloth(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'link error');
  } catch {
    return null;
  }
  gl.useProgram(program);

  // grid mesh
  const COLS = 110;
  const ROWS = 70;
  const uv = new Float32Array((COLS + 1) * (ROWS + 1) * 2);
  let k = 0;
  for (let r = 0; r <= ROWS; r++) {
    for (let c = 0; c <= COLS; c++) {
      uv[k++] = c / COLS;
      uv[k++] = r / ROWS;
    }
  }
  const idx = new Uint16Array(COLS * ROWS * 6);
  k = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const a = r * (COLS + 1) + c;
      const b = a + 1;
      const d = a + COLS + 1;
      const e = d + 1;
      idx[k++] = a; idx[k++] = d; idx[k++] = b;
      idx[k++] = b; idx[k++] = d; idx[k++] = e;
    }
  }
  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

  const aUv = gl.getAttribLocation(program, 'a_uv');
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

  const U = {
    p: gl.getUniformLocation(program, 'u_p'),
    time: gl.getUniformLocation(program, 'u_time'),
    side: gl.getUniformLocation(program, 'u_side'),
    sway: gl.getUniformLocation(program, 'u_sway'),
    final: gl.getUniformLocation(program, 'u_final'),
  };

  return {
    /** Draw one frame. `final` = [top, tie, bottom] gathered widths as fractions of half the screen. */
    render({ p, time, sway, final, width, height }) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.p, p);
      gl.uniform1f(U.time, time);
      gl.uniform1f(U.sway, sway);
      gl.uniform3f(U.final, final[0], final[1], final[2]);
      for (const side of [1, -1]) {
        gl.uniform1f(U.side, side);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
    },
    destroy() {
      gl.deleteBuffer(uvBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteProgram(program);
    },
  };
}
