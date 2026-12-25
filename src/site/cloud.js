// Draws the particle cloud. All movement happens on the graphics card: each
// point knows where it sits in the current shape and in the next one.
import { poseOf, buildScene } from "./shapes";

const VERT = `
precision highp float;
attribute vec3 aFrom, aTo, aFromCol, aToCol;
attribute vec4 aSeed, aFromMove, aToMove;
uniform float uMix, uTime, uScale, uDpr, uAlpha, uBurst, uPush, uTiltA, uTiltB, uSwayA, uSwayB, uClockA, uClockB;
uniform vec2 uLean, uRes, uCenter, uMouse, uHit;
varying vec4 vCol;
vec3 turn(vec3 p, float yaw, float tilt) {
  float c = cos(yaw), s = sin(yaw);
  p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  c = cos(tilt); s = sin(tilt);
  return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
}
// How far through its run a shape is: assemble, sweep from 0 to 1, hold.
float sweep(float clock) { return clamp((clock - 1.9) / 5.6, 0.0, 1.0); }
// Movement inside a shape. w < 0: loop along xyz. w = 0: follow the sweep along
// xyz. w >= 2: stay put, and light up once the sweep reaches w - 2.
vec3 moved(vec3 p, vec4 m, float clock) {
  if (m.w < 0.0) return p + m.xyz * fract(clock * 0.42 - m.w);
  if (m.w < 1.0) return p + m.xyz * sweep(clock);
  return p;
}
float lit(vec4 m, float clock) {
  if (m.w < 1.5) return 1.0;
  float s = sweep(clock) * 1.06;
  return mix(0.2, 1.3, smoothstep(0.0, 0.05, s - (m.w - 2.0)));
}
void main() {
  float t = clamp(uMix * 1.55 - aSeed.x * 0.55, 0.0, 1.0);
  t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  float swing = sin(uTime * 0.32);
  vec3 a = turn(moved(aFrom, aFromMove, uClockA), swing * uSwayA + uLean.x, uTiltA + uLean.y);
  vec3 b = turn(moved(aTo, aToMove, uClockB), swing * uSwayB + uLean.x, uTiltB + uLean.y);
  vec3 p = mix(a, b, t);
  float air = sin(t * 3.14159);
  vec3 dir = aSeed.yzw * 2.0 - 1.0;
  p += air * (dir * 0.42 + 0.2 * vec3(sin(p.y * 4.0 + uTime + aSeed.y * 3.0), cos(p.x * 4.0 - uTime), sin(p.x * 3.0 + p.y * 3.0)));
  p += 0.0035 * sin(uTime * (0.6 + aSeed.y) + aSeed.z * 40.0) * dir;
  float persp = 1.0 / (1.0 - p.z * 0.24);
  vec2 q = uCenter + vec2(p.x, -p.y) * uScale * persp;
  vec2 d = q - uMouse;
  float reach = uScale * 0.30;
  q += normalize(d + 0.001) * exp(-dot(d, d) / (reach * reach)) * reach * 0.55 * uPush * (0.5 + aSeed.w);
  vec2 h = q - uHit;
  q += (normalize(h + 0.001) * 0.7 + dir.xy) * uBurst * uScale * (0.12 + 0.75 * exp(-dot(h, h) / (uScale * uScale * 0.5))) * (0.35 + aSeed.x);
  gl_Position = vec4(q.x / uRes.x * 2.0 - 1.0, 1.0 - q.y / uRes.y * 2.0, 0.0, 1.0);
  float glint = 0.82 + 0.18 * sin(uTime * (0.8 + aSeed.w * 2.0) + aSeed.y * 60.0);
  gl_PointSize = (1.15 + aSeed.z * aSeed.z * 1.25) * persp * uDpr * clamp(uScale / uDpr / 330.0, 0.8, 1.25);
  vCol = vec4(mix(aFromCol * lit(aFromMove, uClockA), aToCol * lit(aToMove, uClockB), t) * glint, uAlpha * clamp(0.62 + p.z * 0.42, 0.22, 1.0));
}`;

const FRAG = `
precision mediump float;
varying vec4 vCol;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float a = vCol.a * smoothstep(0.5, 0.28, r);
  gl_FragColor = vec4(vCol.rgb * a, a * 0.55);
}`;

export function createCloud(canvas, options) {
  const gl =
    canvas.getContext &&
    canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return null;

  const still = options.reducedMotion;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const N = small ? 15000 : 34000;

  const compile = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const uniforms = {};
  const u = (name) => {
    if (!(name in uniforms)) uniforms[name] = gl.getUniformLocation(program, name);
    return uniforms[name];
  };
  const attrib = (name, buffer, size, type) => {
    const at = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, type, type !== gl.FLOAT, 0, 0);
  };
  const upload = (data) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  };

  const seeds = new Float32Array(N * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  attrib("aSeed", upload(seeds), 4, gl.FLOAT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const built = {};
  const get = (name) => {
    if (!built[name]) {
      const data = buildScene(name, N);
      built[name] = { pos: upload(data.pos), col: upload(data.col), move: upload(data.move) };
    }
    return built[name];
  };

  // The page opens on loose dust, which then gathers into the first shape.
  const start = { pos: new Float32Array(N * 3), col: new Uint8Array(N * 3) };
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 1.9;
    start.pos[i * 3] = Math.cos(a) * r;
    start.pos[i * 3 + 1] = Math.sin(a) * r * 0.8;
    start.pos[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
    start.col[i * 3] = 96;
    start.col[i * 3 + 1] = 118;
    start.col[i * 3 + 2] = 178;
  }
  built.dust = { pos: upload(start.pos), col: upload(start.col), move: upload(new Float32Array(N * 4)) };

  const state = {
    from: "dust", to: null, next: null, mix: 0, alpha: 1, shown: 0, push: 0, over: 0,
    burst: 0, time: 0, clockA: 0, clockB: 0, lean: [0, 0], mouse: [-9999, -9999], aim: [-9999, -9999], hit: [0, 0],
    w: 0, h: 0, dpr: 1, cx: 0, cy: 0, scale: 1,
  };

  const bind = () => {
    const a = get(state.from);
    const b = get(state.to);
    attrib("aFrom", a.pos, 3, gl.FLOAT);
    attrib("aFromCol", a.col, 3, gl.UNSIGNED_BYTE);
    attrib("aTo", b.pos, 3, gl.FLOAT);
    attrib("aToCol", b.col, 3, gl.UNSIGNED_BYTE);
    attrib("aFromMove", a.move, 4, gl.FLOAT);
    attrib("aToMove", b.move, 4, gl.FLOAT);
    const sa = state.from === "dust" ? { tilt: 0, sway: 0.1 } : poseOf(state.from);
    const sb = poseOf(state.to);
    gl.uniform1f(u("uTiltA"), sa.tilt);
    gl.uniform1f(u("uTiltB"), sb.tilt);
    gl.uniform1f(u("uSwayA"), still ? 0 : sa.sway);
    gl.uniform1f(u("uSwayB"), still ? 0 : sb.sway);
  };

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.w = w;
    state.h = h;
    state.dpr = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (w > 900) {
      state.cx = w * 0.695;
      state.cy = h * 0.52;
      state.scale = Math.min(w * 0.262, h * 0.42);
    } else {
      state.cx = w * 0.5;
      state.cy = h * 0.29;
      state.scale = Math.min(w * 0.43, h * 0.21);
    }
    if (still) draw();
  };

  const draw = () => {
    if (!state.to) return;
    const k = state.dpr;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u("uMix"), state.mix);
    gl.uniform1f(u("uTime"), state.time);
    gl.uniform1f(u("uClockA"), state.clockA);
    gl.uniform1f(u("uClockB"), state.clockB);
    gl.uniform1f(u("uScale"), state.scale * k);
    gl.uniform1f(u("uDpr"), k);
    gl.uniform1f(u("uAlpha"), state.shown);
    gl.uniform1f(u("uBurst"), state.burst);
    gl.uniform1f(u("uPush"), state.push);
    gl.uniform2f(u("uLean"), state.lean[0], state.lean[1]);
    gl.uniform2f(u("uRes"), canvas.width, canvas.height);
    gl.uniform2f(u("uCenter"), state.cx * k, state.cy * k);
    gl.uniform2f(u("uMouse"), state.mouse[0] * k, state.mouse[1] * k);
    gl.uniform2f(u("uHit"), state.hit[0] * k, state.hit[1] * k);
    gl.drawArrays(gl.POINTS, 0, N);
  };

  const begin = (name) => {
    state.from = state.to || "dust";
    state.to = name;
    state.mix = 0;
    state.clockA = state.clockB;
    state.clockB = still ? 8 : 0;
    bind();
  };

  const step = (dt) => {
    state.time += dt;
    state.clockA += dt;
    state.clockB += dt;
    if (state.to) {
      // If the reader has already scrolled on, hurry the current change along.
      const seconds = state.next ? 0.55 : state.from === "dust" ? 2.2 : poseOf(state.to).quick ? 1.1 : 1.7;
      state.mix = Math.min(1, state.mix + dt / seconds);
      if (state.mix === 1 && state.next) {
        const n = state.next;
        state.next = null;
        if (n !== state.to) begin(n);
      }
    }
    const ease = 1 - Math.exp(-dt * 9);
    state.shown += (state.alpha - state.shown) * ease;
    state.push += (state.over - state.push) * ease * 0.6;
    state.mouse[0] += (state.aim[0] - state.mouse[0]) * ease;
    state.mouse[1] += (state.aim[1] - state.mouse[1]) * ease;
    // Shapes lean towards the cursor, wherever it is on the page.
    const slow = 1 - Math.exp(-dt * 3);
    const lx = state.over ? ((state.aim[0] - state.cx) / state.w) * 0.55 : 0;
    const ly = state.over ? ((state.aim[1] - state.cy) / state.h) * 0.36 : 0;
    state.lean[0] += (lx - state.lean[0]) * slow;
    state.lean[1] += (ly - state.lean[1]) * slow;
    state.burst *= Math.exp(-dt * 2.6);
    if (state.burst < 0.001) state.burst = 0;
  };

  let raf = 0;
  let last = 0;
  const frame = (now) => {
    raf = window.requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    step(dt);
    draw();
  };
  const play = () => {
    window.cancelAnimationFrame(raf);
    if (!still && !document.hidden) raf = window.requestAnimationFrame(frame);
  };

  const onMove = (e) => {
    if (e.pointerType === "touch") return;
    if (!state.over) state.mouse = [e.clientX, e.clientY];
    state.aim = [e.clientX, e.clientY];
    state.over = 1;
  };
  const onLeave = () => {
    state.over = 0;
  };
  const onClick = (e) => {
    if (e.target.closest && e.target.closest("a,button,summary,details")) return;
    state.hit = [e.clientX, e.clientY];
    state.burst = 1;
  };
  window.addEventListener("resize", resize);
  if (!still) {
    window.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", play);
  }
  resize();
  play();

  return {
    count: N,
    show(name) {
      if (still) {
        begin(name);
        state.mix = 1;
        state.shown = state.alpha;
        draw();
      } else if (!state.to) begin(name);
      else if (state.mix >= 1) {
        if (name !== state.to) begin(name);
        else state.clockB = 0; // picked again: replay it
      } else state.next = name;
    },
    fade(alpha) {
      state.alpha = alpha;
      if (still) {
        state.shown = alpha;
        draw();
      }
    },
    // Build a shape ahead of time so the first scroll to it does not stutter.
    prepare(name) {
      get(name);
    },
    // Lets a test advance the animation by hand.
    advance(seconds) {
      for (let t = 0; t < seconds; t += 0.04) step(0.04);
      draw();
    },
    destroy() {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", play);
    },
  };
}
