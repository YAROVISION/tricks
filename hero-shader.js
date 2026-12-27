/**
 * Hero WebGL2 Shader Flow — Domain-Warped Flow Field
 * Dynamically synced with all 4 site color themes
 */
(function () {
  'use strict';

  const SHADER_PALETTES = {
    mineral: [
      [0.000, 0.000, 0.000], // #000000
      [0.255, 0.278, 0.290], // #41474a
      [0.506, 0.518, 0.490], // #81847d
      [0.725, 0.757, 0.725], // #b9c1b9
      [0.949, 0.941, 0.925]  // #f2f0ec
    ],
    abyssal: [
      [0.008, 0.024, 0.031], // #020608
      [0.110, 0.145, 0.169], // #1C252B
      [0.282, 0.420, 0.522], // #486B85
      [0.576, 0.706, 0.737], // #93B4BC
      [0.792, 0.824, 0.796]  // #CAD2CB
    ],
    cobalt: [
      [0.047, 0.035, 0.043], // #0c090b
      [0.192, 0.169, 0.184], // #312b2f
      [0.318, 0.471, 0.729], // #5178ba
      [0.463, 0.498, 0.533], // #767f88
      [0.894, 0.914, 0.922]  // #e4e9eb
    ],
    original: [
      [0.000, 0.000, 0.000], // #000000
      [0.149, 0.149, 0.149], // #262626
      [0.353, 0.353, 0.353], // #5a5a5a
      [0.600, 0.600, 0.600], // #999999
      [1.000, 1.000, 1.000]  // #ffffff
    ],
    tactical: [
      [0.039, 0.051, 0.063], // #0a0d10
      [0.310, 0.369, 0.427], // #4f5e6d
      [0.400, 0.369, 0.145], // #665e25
      [0.475, 0.173, 0.141], // #792c24
      [0.651, 0.690, 0.573]  // #a6b092
    ],
    amber: [
      [0.012, 0.012, 0.000], // #030300
      [0.859, 0.514, 0.000], // #db8300
      [0.918, 0.627, 0.004], // #eaa001
      [0.976, 0.780, 0.000], // #f9c700
      [1.000, 0.882, 0.114]  // #ffe11d
    ],
    copper: [
      [0.122, 0.196, 0.235], // #1f323c
      [0.188, 0.173, 0.137], // #302c23
      [0.647, 0.333, 0.008], // #a55502
      [0.537, 0.651, 0.667], // #89a6aa
      [0.973, 0.973, 0.973]  // #f8f8f8
    ],
    ember: [
      [0.161, 0.020, 0.008], // #290502
      [0.482, 0.557, 0.122], // #7b8e1f
      [0.894, 0.475, 0.004], // #e47901
      [0.988, 0.671, 0.004], // #fcab01
      [0.996, 0.796, 0.004]  // #fecb01
    ],
    forest: [
      [0.071, 0.078, 0.094], // #121418
      [0.220, 0.388, 0.141], // #386324
      [0.439, 0.714, 0.310], // #70b64f
      [0.667, 0.424, 0.329], // #aa6c54
      [0.886, 0.976, 0.804]  // #e2f9cd
    ]
  };

  const canvas = document.getElementById('hero-shader');
  if (!canvas) return;

  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return; // Graceful fallback to solid canvas + SVG linework

  const frag = `#version 300 es
precision highp float;

uniform float u_time;
uniform vec2  u_resolution;
uniform float u_dpr;
uniform vec3  u_c0;
uniform vec3  u_c1;
uniform vec3  u_c2;
uniform vec3  u_c3;
uniform vec3  u_c4;
out vec4 fragColor;

// "Hash without sine" (Dave Hoskins) — stable across GPUs
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i),              hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

const mat2 ROT = mat2(0.80, 0.60, -0.60, 0.80);

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = ROT * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv01 = gl_FragCoord.xy / u_resolution;
  vec2 g = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_dpr;
  vec2 p = g / 600.0;
  float time = u_time + 40.0;
  float t = time * 0.035;

  vec2 q = vec2(fbm(p + vec2(0.0, t)),
                fbm(p + vec2(5.2, 1.3 - t * 0.7)));
  vec2 r = vec2(fbm(p + 3.5 * q + vec2(1.7, 9.2) + t * 0.6),
                fbm(p + 3.5 * q + vec2(8.3, 2.8) - t * 0.4));
  float f = fbm(p + 3.0 * r);

  vec3 col = mix(u_c0, u_c1, 0.62 * smoothstep(0.15, 0.58, f));
  col = mix(col, u_c2, 0.45 * smoothstep(0.35, 0.85, length(q)) * smoothstep(0.30, 0.80, f));
  col = mix(col, u_c3, 0.18 * smoothstep(0.55, 0.90, r.x) * smoothstep(0.42, 0.74, f));
  col = mix(col, u_c4, 0.08 * smoothstep(0.64, 0.94, f * (0.6 + 0.6 * r.y)));

  // Subtle topographic iso-lines
  float k = f * 32.0 + t * 1.5;
  float iso = abs(fract(k) - 0.5);
  float line = 2.0 - smoothstep(0.0, 2.0 * fwidth(k), iso);
  col += line * 0.04 * mix(u_c2, u_c4, 0.5) * smoothstep(0.45, 0.75, f);

  // Darken overall intensity toward base canvas & apply vignette
  col = mix(u_c0, col, 0.68);
  vec2 v = uv01 - 0.5;
  col *= 1.0 - 0.58 * dot(v, v);
  float bottomFade = smoothstep(0.0, 0.25, uv01.y);
  col = mix(u_c0, col, bottomFade);

  // Dither to prevent 8-bit banding
  col += (hash(g + fract(time) * 100.0) - 0.5) / 255.0 * 2.0;

  float fade = smoothstep(0.0, 1.8, u_time);
  col = mix(u_c0, col, fade);
  fragColor = vec4(col, 1.0);
}
`;

  const vert = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(s));
    }
    return s;
  }

  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog));
    }
  } catch (err) {
    console.warn('Hero shader disabled:', err);
    return;
  }

  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uRes = gl.getUniformLocation(prog, 'u_resolution');
  const uDpr = gl.getUniformLocation(prog, 'u_dpr');
  const uColors = [
    gl.getUniformLocation(prog, 'u_c0'),
    gl.getUniformLocation(prog, 'u_c1'),
    gl.getUniformLocation(prog, 'u_c2'),
    gl.getUniformLocation(prog, 'u_c3'),
    gl.getUniformLocation(prog, 'u_c4')
  ];

  function applyShaderPalette(themeId) {
    const palette = SHADER_PALETTES[themeId] || SHADER_PALETTES.mineral;
    for (let i = 0; i < 5; i++) {
      gl.uniform3fv(uColors[i], palette[i]);
    }
  }

  applyShaderPalette(document.documentElement.dataset.theme || 'mineral');

  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uDpr, dpr);
  }

  new ResizeObserver(resize).observe(canvas);
  resize();

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) {
    gl.uniform1f(uTime, 2.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    window.addEventListener('themechange', (e) => {
      applyShaderPalette(e.detail && e.detail.theme);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    return;
  }

  window.addEventListener('themechange', (e) => {
    applyShaderPalette(e.detail && e.detail.theme);
  });

  let rafId = null;
  let isVisible = true;
  const start = performance.now();

  function frame(now) {
    if (!isVisible || document.hidden) {
      rafId = null;
      return;
    }
    gl.uniform1f(uTime, (now - start) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (rafId === null && isVisible && !document.hidden) {
      rafId = requestAnimationFrame(frame);
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
      if (isVisible) startLoop();
    }, { threshold: 0.01 }).observe(canvas);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) startLoop();
  });

  startLoop();
})();
