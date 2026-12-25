// Every scene on the page is a list of points in a roughly 2-unit box.
// Each shape below is drawn from simple parts (lines, panels, tubes), and the
// parts are then sampled into exactly N points so any shape can become any other.

const TAU = Math.PI * 2;

// Small seeded random generator, so the shapes look the same on every visit.
function seeded(seed) {
  let a = seed;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a) => mul(a, 1 / (len(a) || 1));

class Kit {
  constructor() {
    this.parts = [];
    this.move = null; // applied to every part added while it is set
  }
  // fn(random) returns a point; weight decides how many points the part gets.
  // move(point, random) optionally returns [x, y, z, mode], see cloud.js.
  part(weight, tone, fn, move) {
    this.parts.push({ weight, tone, fn, move: move || this.move });
    return this;
  }
  line(a, b, tone, w = 1) {
    const d = sub(b, a);
    return this.part(len(d) * w, tone, (r) => add(a, mul(d, r())));
  }
  path(points, tone, w = 1, closed = false) {
    for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
      this.line(points[i], points[(i + 1) % points.length], tone, w);
    }
    return this;
  }
  panel(o, u, v, tone, w = 1) {
    return this.part(len(cross(u, v)) * w * 4, tone, (r) =>
      add(o, add(mul(u, r()), mul(v, r())))
    );
  }
  box(c, s, tone, edge = 1, face = 0.5) {
    const h = mul(s, 0.5);
    const p = (x, y, z) => [c[0] + x * h[0], c[1] + y * h[1], c[2] + z * h[2]];
    [-1, 1].forEach((i) =>
      [-1, 1].forEach((j) => {
        this.line(p(-1, i, j), p(1, i, j), tone, edge);
        this.line(p(i, -1, j), p(i, 1, j), tone, edge);
        this.line(p(i, j, -1), p(i, j, 1), tone, edge);
      })
    );
    if (face) {
      [-1, 1].forEach((i) => {
        this.panel(p(-1, i, -1), [s[0], 0, 0], [0, 0, s[2]], tone, face);
        this.panel(p(-1, -1, i), [s[0], 0, 0], [0, s[1], 0], tone, face);
        this.panel(p(i, -1, -1), [0, s[1], 0], [0, 0, s[2]], tone, face);
      });
    }
    return this;
  }
  // Circle (or arc) of radius r around c, facing along the given normal.
  ring(c, normal, r, tone, w = 1, from = 0, to = TAU) {
    const n = unit(normal);
    const u = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const v = cross(n, u);
    return this.part(Math.abs(to - from) * r * w, tone, (q) => {
      const t = from + (to - from) * q();
      return add(c, add(mul(u, Math.cos(t) * r), mul(v, Math.sin(t) * r)));
    });
  }
  // Tube or cone between two points.
  tube(a, b, ra, rb, tone, w = 1) {
    const d = sub(b, a);
    const n = unit(d);
    const u = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const v = cross(n, u);
    this.part((len(d) * (ra + rb) * Math.PI + 0.01) * w * 3, tone, (q) => {
      const k = q();
      const t = q() * TAU;
      const r = ra + (rb - ra) * k;
      return add(
        add(a, mul(d, k)),
        add(mul(u, Math.cos(t) * r), mul(v, Math.sin(t) * r))
      );
    });
    this.ring(a, n, ra, tone, w * 1.6);
    this.ring(b, n, rb, tone, w * 1.6);
    return this;
  }
}

// ---------------------------------------------------------------- the shapes

function chip(k) {
  // Board, die with a grid of cores, memory stacks either side, traces out.
  k.box([0, 0, 0], [1.7, 0.06, 1.7], 0.15, 1.6, 0.12);
  k.box([0, 0.1, 0], [0.74, 0.12, 0.74], 0.75, 3, 0.25);
  const n = 7;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const s = 0.64 / n;
      const x = -0.32 + s * (i + 0.5);
      const z = -0.32 + s * (j + 0.5);
      const h = s * 0.36;
      const hot = (i * 5 + j * 3) % 7 < 2;
      k.path(
        [[x - h, 0.165, z - h], [x + h, 0.165, z - h], [x + h, 0.165, z + h], [x - h, 0.165, z + h]],
        hot ? 1 : 0.7, 1.5, true
      );
      if (hot) k.panel([x - h, 0.165, z - h], [2 * h, 0, 0], [0, 0, 2 * h], 1, 5);
    }
  }
  [-1, 1].forEach((side) => {
    [-0.25, 0.0, 0.25].forEach((z) => {
      for (let l = 0; l < 4; l++) {
        const y = 0.05 + l * 0.032;
        k.path(
          [[side * 0.46, y, z - 0.1], [side * 0.62, y, z - 0.1], [side * 0.62, y, z + 0.1], [side * 0.46, y, z + 0.1]],
          0.5, 1.1, true
        );
      }
      k.panel([side * 0.46, 0.147, z - 0.1], [side * 0.16, 0, 0], [0, 0, 0.2], 0.45, 1.4);
    });
  });
  // Traces fan out with 45-degree bends, ending in a pad.
  for (let s = 0; s < 4; s++) {
    const turn = (x, z) => [[x, z], [z, -x], [-x, -z], [-z, x]][s];
    for (let i = -6; i <= 6; i++) {
      const along = i * 0.052;
      const spread = i * 0.118;
      const start = s % 2 ? 0.64 : 0.39;
      const mid = start + 0.04 + (6 - Math.abs(i)) * 0.012;
      const bend = mid + Math.abs(spread - along) * 0.55;
      const pts = [[along, start], [along, mid], [spread, Math.min(bend, 0.76)], [spread, 0.8]].map((p) => {
        const t = turn(p[0], p[1]);
        return [t[0], 0.035, t[1]];
      });
      k.path(pts, 0.35, 1);
      k.ring(pts[3], [0, 1, 0], 0.016, 0.9, 4);
    }
  }
}

// Coarse coastlines, [longitude, latitude].
const LAND = [
  [[-168, 66], [-156, 71], [-125, 70], [-95, 69], [-82, 68], [-94, 60], [-82, 53], [-79, 60], [-65, 59], [-56, 52], [-66, 45], [-74, 40], [-81, 31], [-80, 25], [-84, 30], [-97, 27], [-96, 19], [-88, 21], [-84, 11], [-78, 8], [-94, 16], [-106, 22], [-113, 31], [-117, 33], [-124, 40], [-124, 48], [-135, 58], [-152, 59], [-164, 55]],
  [[-54, 60], [-44, 60], [-22, 70], [-18, 80], [-40, 83], [-68, 78], [-54, 69]],
  [[-78, 8], [-72, 12], [-60, 9], [-50, 1], [-35, -6], [-39, -15], [-48, -26], [-57, -37], [-65, -43], [-68, -53], [-74, -50], [-71, -30], [-70, -18], [-81, -5]],
  [[-17, 15], [-16, 24], [-6, 35], [10, 37], [20, 31], [32, 31], [37, 21], [43, 12], [51, 11], [40, -3], [40, -15], [35, -24], [27, -34], [18, -34], [12, -17], [9, 1], [8, 4], [-8, 4]],
  [[44, -16], [50, -15], [47, -25], [44, -23]],
  [[-9, 37], [-9, 43], [-1, 44], [-4, 48], [4, 52], [9, 55], [12, 54], [21, 55], [29, 60], [21, 63], [25, 66], [17, 61], [16, 56], [11, 59], [5, 60], [14, 68], [28, 71], [44, 67], [70, 73], [104, 77], [140, 73], [178, 69], [163, 60], [156, 52], [155, 60], [137, 54], [135, 44], [128, 39], [129, 35], [126, 37], [118, 39], [122, 31], [117, 23], [108, 21], [109, 12], [104, 10], [100, 13], [103, 2], [98, 9], [94, 17], [87, 21], [80, 15], [77, 8], [73, 17], [69, 22], [61, 25], [52, 28], [48, 30], [56, 25], [59, 22], [52, 16], [43, 13], [35, 28], [36, 36], [27, 37], [23, 37], [19, 42], [13, 45], [18, 40], [15, 38], [9, 44], [3, 42], [-2, 37]],
  [[-5, 50], [1, 51], [0, 53], [-3, 58], [-5, 57], [-3, 54]],
  [[130, 32], [135, 34], [140, 35], [142, 40], [145, 44], [141, 45], [139, 38], [132, 35]],
  [[95, 5], [104, -3], [106, -6], [101, -2]],
  [[106, -6], [114, -8], [114, -7], [108, -6]],
  [[109, 1], [117, 6], [118, 1], [115, -4], [110, -2]],
  [[131, -1], [141, -3], [150, -10], [141, -9], [137, -5]],
  [[80, 9], [82, 7], [80, 6]],
  [[114, -22], [122, -18], [131, -12], [136, -12], [140, -17], [142, -11], [146, -19], [153, -26], [150, -37], [141, -38], [131, -31], [116, -35]],
  [[173, -35], [178, -38], [174, -41], [167, -46], [172, -41]],
];

function onLand(lon, lat) {
  let inside = false;
  for (let p = 0; p < LAND.length; p++) {
    const ring = LAND[p];
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i];
      const b = ring[j];
      if (a[1] > lat !== b[1] > lat && lon < ((b[0] - a[0]) * (lat - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    if (hit) inside = true;
  }
  return inside;
}

function globe(k) {
  const R = 0.82;
  const at = (lon, lat, r) => {
    const a = ((lon - 58) * Math.PI) / 180; // India faces the reader
    const b = (lat * Math.PI) / 180;
    return [Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r];
  };
  k.part(26, 0.75, (r) => {
    for (let i = 0; i < 60; i++) {
      const lon = r() * 360 - 180;
      const lat = (Math.asin(r() * 2 - 1) * 180) / Math.PI;
      if (onLand(lon, lat)) return at(lon, lat, R);
    }
    return at(75, 20, R);
  });
  for (let lat = -60; lat <= 60; lat += 30) {
    k.part(Math.cos((lat * Math.PI) / 180) * 1.7, 0.1, (r) => at(r() * 360, lat, R));
  }
  for (let lon = 0; lon < 360; lon += 30) {
    k.part(0.8, 0.1, (r) => at(lon, r() * 180 - 90, R));
  }
  k.ring([0, 0, 0], [0.35, 1, 0.25], 1.02, 0.95, 0.7);
  k.ring([0, 0, 0], [-0.5, 1, 0.1], 0.95, 0.4, 0.45);
}

function car(k) {
  const lerpKeys = (keys, x) => {
    for (let i = 1; i < keys.length; i++) {
      if (x <= keys[i][0]) {
        const a = keys[i - 1];
        const b = keys[i];
        let t = (x - a[0]) / (b[0] - a[0]);
        t = t * t * (3 - 2 * t) * 0.35 + t * 0.65;
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return keys[keys.length - 1][1];
  };
  const roof = [[-1, -0.06], [-0.97, 0.02], [-0.8, 0.08], [-0.55, 0.13], [-0.42, 0.17], [-0.25, 0.29], [-0.1, 0.355], [0.08, 0.375], [0.28, 0.35], [0.5, 0.27], [0.72, 0.19], [0.92, 0.165], [0.98, 0.1], [1, -0.04]];
  const top = (x) => lerpKeys(roof, x);
  const belt = (x) => 0.1 + x * 0.045;
  const floor = -0.21;
  const wide = (x) => 0.42 * (1 - 0.34 * Math.pow(Math.abs(x), 5));
  // Height on the side of the car to a point on its skin.
  const skin = (x, y, side) => {
    const b = Math.min(belt(x), top(x));
    let w = wide(x);
    if (y > b) w *= 1 - 0.36 * Math.pow((y - b) / Math.max(0.375 - b, 0.01), 0.9);
    else w *= 1 - 0.1 * Math.pow((b - y) / (b - floor), 2);
    return [x, y, side * w];
  };
  const wheels = [-0.62, 0.6];
  const WY = -0.2;
  const inArch = (x, y) => wheels.some((w) => Math.hypot(x - w, y - WY) < 0.205);
  k.part(7, 0.3, (r) => {
    for (;;) {
      const x = r() * 2 - 1;
      const y = floor + r() * (top(x) - floor);
      if (!inArch(x, y)) return skin(x, y, r() < 0.5 ? 1 : -1);
    }
  });
  k.part(5, 0.35, (r) => {
    const x = r() * 2 - 1;
    const p = skin(x, top(x), 1);
    return [x, top(x) + 0.012 * Math.cos((r() - 0.5) * 3), p[2] * (r() * 2 - 1)];
  });
  [-1, 1].forEach((side) => {
    const curve = (w, tone, from, to, fy) =>
      k.part(w * (to - from), tone, (r) => {
        const x = from + (to - from) * r();
        return skin(x, fy(x), side);
      });
    curve(1.9, 0.9, -1, 1, top);
    curve(1.5, 0.75, -0.45, 0.95, belt);
    curve(1.3, 0.55, -0.4, 0.38, () => floor);
    curve(1.6, 1, -0.3, 0.55, (x) => Math.max(belt(x), top(x) - 0.035));
    [-0.12, 0.27].forEach((x) =>
      k.part(0.55, 0.6, (r) => skin(x + 0.02, floor + 0.03 + r() * (top(x) - floor - 0.05), side))
    );
    // Lights
    k.part(0.6, 1, (r) => skin(-0.96 + r() * 0.13, 0.015 + r() * 0.025, side));
    k.part(0.5, 1, (r) => skin(0.88 + r() * 0.1, 0.1 + r() * 0.02, side));
    wheels.forEach((w) => {
      const z = side * 0.375;
      k.ring([w, WY, z], [0, 0, 1], 0.17, 0.85, 3);
      k.ring([w, WY, z], [0, 0, 1], 0.155, 0.6, 1.5);
      k.ring([w, WY, z], [0, 0, 1], 0.12, 0.95, 2);
      k.ring([w, WY, z], [0, 0, 1], 0.03, 1, 3);
      k.ring([w, WY, z], [0, 0, 1], 0.205, 0.5, 1);
      for (let s = 0; s < 5; s++) {
        const t = (s / 5) * TAU + 0.3;
        k.line([w, WY, z], [w + Math.cos(t) * 0.12, WY + Math.sin(t) * 0.12, z], 0.9, 2);
      }
    });
  });
  k.part(1.2, 0.95, (r) => [0.985 - 0.02 * r(), 0.1, (r() * 2 - 1) * 0.27]);
  k.ring([0, -0.375, 0], [0, 1, 0], 1.12, 0.12, 0.35);
}

function robotArm(k) {
  // Welding-style arm over a line of parts.
  const base = [-0.42, -0.72, 0];
  k.tube([-0.42, -0.82, 0], base, 0.3, 0.3, 0.3, 0.7);
  k.tube(base, [-0.42, -0.52, 0], 0.22, 0.17, 0.5, 1);
  const shoulder = [-0.42, -0.4, 0];
  const elbow = [-0.62, 0.42, 0];
  const wrist = [0.2, 0.62, 0];
  const tool = [0.44, 0.3, 0];
  const joint = (p, r, w) => {
    k.tube([p[0], p[1], -w], [p[0], p[1], w], r, r, 0.85, 1);
    k.ring([p[0], p[1], w], [0, 0, 1], r * 0.5, 1, 2.5);
  };
  joint(shoulder, 0.17, 0.17);
  joint(elbow, 0.14, 0.15);
  joint(wrist, 0.085, 0.1);
  k.tube(shoulder, elbow, 0.12, 0.09, 0.45, 1.3);
  k.tube(elbow, wrist, 0.1, 0.06, 0.45, 1.4);
  k.tube(wrist, tool, 0.05, 0.045, 0.7, 1.8);
  // Hose along the arm
  k.part(1.4, 0.95, (r) => {
    const t = r();
    return [elbow[0] + (wrist[0] - elbow[0]) * t, elbow[1] + 0.13 + 0.2 * t + 0.12 * Math.sin(t * Math.PI), 0.03];
  });
  // Gripper
  k.box([0.5, 0.24, 0], [0.24, 0.05, 0.12], 0.9, 2.5, 1.5);
  [-1, 1].forEach((s) => k.box([0.5 + s * 0.11, 0.12, 0], [0.035, 0.2, 0.09], 0.9, 2, 1.5));
  k.box([0.5, 0.03, 0], [0.17, 0.17, 0.17], 1, 3.2, 1.4);
  // Conveyor
  const y = -0.42;
  k.box([0.42, y, 0], [1.16, 0.05, 0.46], 0.25, 1.6, 0.35);
  for (let i = 0; i < 12; i++) {
    const x = -0.12 + i * 0.098;
    k.line([x, y + 0.03, -0.22], [x, y + 0.03, 0.22], 0.4, 1.3);
  }
  [0.05, 0.78].forEach((x) => k.box([x, y + 0.12, 0], [0.17, 0.17, 0.17], 0.8, 2.4, 1));
  [-0.08, 0.92].forEach((x) =>
    [-0.2, 0.2].forEach((z) => k.line([x, y, z], [x, -0.82, z], 0.25, 1.8))
  );
}

function crane(k) {
  const m = 0.075; // half width of the mast
  const X = -0.3;
  const base = -0.88;
  const head = 0.42;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((c) => [X + c[0] * m, c[1] * m]);
  corners.forEach((c) => k.line([c[0], base, c[1]], [c[0], head, c[1]], 0.6, 2.2));
  const steps = 11;
  const h = (head - base) / steps;
  for (let i = 0; i <= steps; i++) {
    const y = base + i * h;
    k.path(corners.map((c) => [c[0], y, c[1]]), 0.5, 1.4, true);
    if (i < steps) {
      corners.forEach((c, j) => {
        const d = corners[(j + 1) % 4];
        k.line(i % 2 ? [c[0], y, c[1]] : [d[0], y, d[1]], i % 2 ? [d[0], y + h, d[1]] : [c[0], y + h, c[1]], 0.35, 1.3);
      });
    }
  }
  k.box([X, base - 0.03, 0], [0.5, 0.06, 0.5], 0.3, 1.5, 0.7);
  k.tube([X, head, 0], [X, head + 0.05, 0], 0.11, 0.11, 0.9, 2);
  k.box([X + 0.13, head - 0.05, 0.1], [0.13, 0.15, 0.12], 1, 2.4, 1.8);
  // Triangular jib
  const jib = (from, to, n, tone) => {
    const y = head + 0.07;
    k.line([from, y, -0.055], [to, y, -0.055], tone, 2);
    k.line([from, y, 0.055], [to, y, 0.055], tone, 2);
    k.line([from, y + 0.11, 0], [to, y + 0.11, 0], tone, 2);
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n;
      const b = from + ((to - from) * (i + 1)) / n;
      const c = (a + b) / 2;
      [-0.055, 0.055].forEach((z) => {
        k.line([a, y, z], [c, y + 0.11, 0], tone * 0.7, 1.2);
        k.line([c, y + 0.11, 0], [b, y, z], tone * 0.7, 1.2);
      });
      k.line([a, y, -0.055], [a, y, 0.055], tone * 0.7, 1.2);
    }
  };
  jib(X, 0.95, 16, 0.75);
  jib(X, -0.82, 6, 0.75);
  const peak = [X, 0.86, 0];
  corners.forEach((c) => k.line([c[0], head + 0.05, c[1]], peak, 0.8, 1.8));
  [[0.35, 0.6], [0.85, 0.6], [-0.78, 0.6]].forEach((p) => k.line(peak, [p[0], p[1], 0], 0.95, 1));
  [-0.76, -0.68, -0.6].forEach((x) => k.box([x, head - 0.03, 0], [0.06, 0.2, 0.15], 0.9, 1.6, 1.6));
  // Trolley, cable and load
  const tx = 0.52;
  k.box([tx, head + 0.045, 0], [0.12, 0.04, 0.12], 1, 2.2, 1);
  [-0.025, 0.025].forEach((d) => k.line([tx + d, head + 0.03, 0], [tx + d, -0.1, 0], 0.85, 1.1));
  k.box([tx, -0.12, 0], [0.07, 0.06, 0.04], 1, 2.4, 2);
  const load = [tx, -0.44, 0];
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => k.line([tx, -0.15, 0], [tx + a * 0.21, -0.34, b * 0.1], 0.9, 1)));
  k.box(load, [0.42, 0.2, 0.2], 1, 2.6, 1.1);
  for (let i = 1; i < 9; i++) {
    const x = tx - 0.21 + i * 0.0467;
    k.line([x, -0.54, 0.1], [x, -0.34, 0.1], 0.85, 1);
  }
}

function plan(k) {
  // A program plan that runs: the today line crosses, bars fill, milestones light.
  const W = 1.9;
  const L = -W / 2;
  const X = (t) => L + (t / 10) * W;
  const Y = (i) => 0.56 - i * 0.185;
  const when = (p) => [0, 0, 0, 2 + Math.min(1, Math.max(0, (p[0] - L) / W))];
  for (let i = 0; i <= 10; i++) {
    k.line([X(i), -0.74, -0.1], [X(i), 0.74, -0.1], 0.1, i % 5 ? 0.35 : 0.8);
  }
  k.path([[L, 0.74, -0.1], [-L, 0.74, -0.1], [-L, -0.74, -0.1], [L, -0.74, -0.1]], 0.3, 1, true);
  const rows = [[0.2, 2.8], [1.4, 3.8], [2.9, 6], [3.9, 5.4], [5.5, 7.6], [6.1, 8.2], [7.7, 9.3]];
  rows.forEach((r, i) => {
    const a = X(r[0]);
    const b = X(r[1]);
    k.box([(a + b) / 2, Y(i), 0], [b - a, 0.105, 0.12], 0.4, 1.7, 0.2);
    k.move = when;
    k.panel([a, Y(i) - 0.052, 0.062], [b - a, 0, 0], [0, 0.105, 0], 0.72, 13);
    k.move = null;
  });
  k.move = when;
  [[0, 2], [1, 3], [3, 4], [2, 5], [4, 6]].forEach((l) => {
    const x = X(rows[l[0]][1]);
    const to = X(rows[l[1]][0]);
    const mid = (x + to) / 2;
    k.path([[x, Y(l[0]), 0.03], [mid, Y(l[0]), 0.03], [mid, Y(l[1]), 0.03], [to, Y(l[1]), 0.03]], 0.8, 1.8);
  });
  [[3.8, 1], [6, 2], [8.2, 5], [9.6, 6]].forEach((d) => {
    const x = X(d[0]) + 0.06;
    const y = Y(d[1]);
    const s = 0.068;
    for (let q = 0.2; q <= 1; q += 0.2) {
      k.path([[x - s * q, y, 0.08], [x, y + s * q, 0.08], [x + s * q, y, 0.08], [x, y - s * q, 0.08]], 1, 3, true);
    }
  });
  // Today line, travelling the whole width
  k.move = () => [W, 0, 0, 0];
  k.line([L, -0.74, 0.14], [L, 0.84, 0.14], 1, 3.4);
  k.path([[L - 0.05, 0.92, 0.14], [L + 0.05, 0.92, 0.14], [L, 0.84, 0.14]], 1, 5, true);
  k.move = null;
}

// Packets marching along a curve. at(t) returns the point at t from 0 to 1.
function stream(k, at, packets, tone, w) {
  k.part(w, tone, (r) => {
    const t = Math.floor(r() * packets) / packets + r() * (0.3 / packets);
    const p = at(t);
    p.next = at(Math.min(1, t + 1 / packets));
    return p;
  }, (p) => sub(p.next, p).concat(-0.001));
}

function ops(k) {
  // A running operation: work circulates round an endless loop, driven by gears.
  const at = (u) => {
    const t = u * TAU;
    const d = 1 + Math.sin(t) * Math.sin(t);
    return [(1.02 * Math.cos(t)) / d, (1.5 * Math.sin(t) * Math.cos(t)) / d, 0.17 * Math.sin(t)];
  };
  // Track: two rails with sleepers between them
  [-0.085, 0.085].forEach((z) => k.part(9, 0.55, (r) => add(at(r()), [0, 0, z])));
  k.part(5, 0.2, (r) => add(at(Math.floor(r() * 110) / 110), [0, 0, (r() - 0.5) * 0.17]));
  // Parcels of work riding the track
  const n = 26;
  k.part(20, 1, (r) => {
    const u = Math.floor(r() * n) / n;
    const c = at(u);
    const h = 0.034;
    const p = [0, 0, 0].map(() => (r() < 0.5 ? -h : h));
    p[Math.floor(r() * 3)] = (r() * 2 - 1) * h;
    const out = add(add(c, [0, 0.0, 0]), p);
    out.step = sub(at(u + 1 / n), c);
    return out;
  }, (p) => p.step.concat(-0.001));
  // Gears: turning by one tooth looks like turning for ever
  const teeth = 14;
  [[-0.63, 1], [0.63, -1]].forEach((g) => {
    const cx = g[0];
    const spin = (p) => {
      const a = (g[1] * TAU) / teeth;
      const x = p[0] - cx;
      return [x * Math.cos(a) - p[1] * Math.sin(a) - x, x * Math.sin(a) + p[1] * Math.cos(a) - p[1], 0, -0.001];
    };
    [-0.05, 0.05].forEach((z) => {
      const rim = [];
      for (let i = 0; i < teeth; i++) {
        [[0, 0.2], [0.22, 0.2], [0.32, 0.25], [0.68, 0.25], [0.78, 0.2]].forEach((q) => {
          const a = ((i + q[0]) / teeth) * TAU;
          rim.push([cx + Math.cos(a) * q[1], Math.sin(a) * q[1], z]);
        });
      }
      k.move = spin;
      k.path(rim, 0.8, 2.6, true);
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        k.line([cx + Math.cos(a) * 0.075, Math.sin(a) * 0.075, z], [cx + Math.cos(a) * 0.15, Math.sin(a) * 0.15, z], 0.6, 1.8);
      }
      k.move = null;
      k.ring([cx, 0, z], [0, 0, 1], 0.155, 0.6, 2);
      k.ring([cx, 0, z], [0, 0, 1], 0.07, 1, 2.6);
    });
  });
}

function npi(k) {
  // A new product, exploded into its layers, coming together as the sweep runs.
  const layer = (from, to, draw) => {
    k.move = () => [0, to - from, 0, 0];
    draw(from);
    k.move = null;
  };
  const W = 1.3;
  const D = 0.86;
  const slab = (y, h, tone, edge, face) => k.box([0, y, 0], [W, h, D], tone, edge, face);
  // Base tray
  layer(-0.72, -0.13, (y) => {
    slab(y, 0.1, 0.35, 2.2, 0.35);
    k.path([[-0.58, y + 0.05, -0.36], [0.58, y + 0.05, -0.36], [0.58, y + 0.05, 0.36], [-0.58, y + 0.05, 0.36]], 0.5, 1.6, true);
  });
  // Power cells
  layer(-0.44, -0.07, (y) => {
    [-0.38, 0, 0.38].forEach((x) => k.box([x, y, 0], [0.32, 0.07, 0.62], 0.6, 2, 0.7));
  });
  // Circuit board with its parts
  layer(-0.14, 0, (y) => {
    k.box([0, y, 0], [1.16, 0.02, 0.72], 0.75, 2, 0.4);
    k.box([-0.16, y + 0.035, 0.02], [0.28, 0.05, 0.28], 1, 2.8, 2);
    [[0.2, -0.18], [0.2, 0.02], [0.2, 0.22], [0.42, -0.18], [0.42, 0.02]].forEach((c) =>
      k.box([c[0], y + 0.025, c[1]], [0.15, 0.03, 0.12], 0.95, 2, 0.8)
    );
    for (let i = 0; i < 9; i++) {
      const z = -0.3 + i * 0.075;
      k.path([[-0.54, y + 0.012, z], [-0.44, y + 0.012, z], [-0.32, y + 0.012, z * 0.45]], 0.85, 1.2);
    }
  });
  // Cooling fins
  layer(0.2, 0.07, (y) => {
    for (let i = 0; i < 13; i++) {
      const x = -0.5 + i * 0.083;
      k.path([[x, y - 0.03, -0.32], [x, y + 0.05, -0.32], [x, y + 0.05, 0.32], [x, y - 0.03, 0.32]], 0.65, 1.7, true);
    }
  });
  // Lid with a display and a dial
  layer(0.58, 0.15, (y) => {
    slab(y, 0.06, 0.9, 2.8, 0.22);
    k.path([[-0.52, y + 0.035, -0.3], [0.2, y + 0.035, -0.3], [0.2, y + 0.035, 0.3], [-0.52, y + 0.035, 0.3]], 1, 2.4, true);
    k.path([[-0.44, y + 0.035, 0.14], [-0.28, y + 0.035, -0.02], [-0.14, y + 0.035, 0.08], [0.1, y + 0.035, -0.18]], 1, 3.4);
    [0.13, 0.1, 0.035].forEach((q) => k.ring([0.42, y + 0.035, 0], [0, 1, 0], q, 1, 2.6));
  });
  // Screws
  layer(0.88, 0.2, (y) => {
    [-0.58, 0.58].forEach((x) =>
      [-0.37, 0.37].forEach((z) => {
        k.tube([x, y - 0.1, z], [x, y, z], 0.012, 0.012, 1, 5);
        k.ring([x, y, z], [0, 1, 0], 0.03, 1, 6);
      })
    );
  });
}

function racks(k) {
  // Two rows of server racks that come online as the sweep passes.
  const n = 5;
  const w = 0.3;
  const H = 0.98;
  const y0 = -0.55;
  [-0.46, 0.46].forEach((z, row) => {
    for (let i = 0; i < n; i++) {
      const x = -0.74 + i * 0.37;
      k.box([x, y0 + H / 2, z], [w, H, 0.36], 0.4, 1.7, 0.1);
      const f = z + 0.182;
      const start = (i + row * 0.5) / n;
      for (let u = 0; u < 13; u++) {
        const y = y0 + 0.055 + u * 0.071;
        k.line([x - w / 2 + 0.02, y, f], [x + w / 2 - 0.02, y, f], 0.35, 0.8);
        const on = 2 + Math.min(0.98, start * 0.86 + (u / 13) * 0.14);
        k.move = () => [0, 0, 0, on];
        for (let q = 0; q < 4; q++) {
          const lx = x - w / 2 + 0.05 + q * 0.028;
          k.line([lx, y + 0.03, f], [lx + 0.012, y + 0.03, f], 1, 14);
        }
        k.panel([x + 0.0, y + 0.018, f], [0.12, 0, 0], [0, 0.026, 0], 0.75, 9);
        k.move = null;
      }
    }
    // Overhead cable tray with traffic on it
    const ty = y0 + H + 0.16;
    k.line([-0.95, ty, z - 0.05], [0.95, ty, z - 0.05], 0.5, 1.3);
    k.line([-0.95, ty, z + 0.05], [0.95, ty, z + 0.05], 0.5, 1.3);
    stream(k, (t) => [-0.95 + t * 1.9, ty, z], 9, 1, 1.7);
    for (let i = 0; i < n; i++) {
      const x = -0.74 + i * 0.37;
      stream(k, (t) => [x, ty - t * 0.16, z], 2, 1, 0.35);
    }
  });
  const ty = y0 + H + 0.16;
  stream(k, (t) => [-0.95, ty, 0.46 - t * 0.92], 5, 1, 0.8);
  // Floor tiles
  for (let i = 0; i <= 8; i++) {
    const a = -1 + i * 0.25;
    k.line([a, y0, -0.9], [a, y0, 0.9], 0.08, 0.4);
    if (i < 8) k.line([-1, y0, -0.9 + i * 0.257], [1, y0, -0.9 + i * 0.257], 0.08, 0.4);
  }
}

function supply(k) {
  // Factory, port, warehouse and store, joined by moving shipments.
  const y = -0.45;
  for (let i = 0; i <= 10; i++) {
    const a = -1 + i * 0.2;
    k.line([a, y, -0.85], [a, y, 0.85], 0.08, 0.35);
    if (i <= 8) k.line([-1, y, -0.85 + i * 0.2125], [1, y, -0.85 + i * 0.2125], 0.08, 0.35);
  }
  // Factory: saw-tooth roof and chimney
  const fx = -0.68;
  const fz = -0.42;
  k.box([fx, y + 0.11, fz], [0.46, 0.22, 0.32], 0.55, 2.2, 0.4);
  for (let i = 0; i < 3; i++) {
    const x = fx - 0.23 + i * 0.153;
    [fz - 0.16, fz + 0.16].forEach((z) =>
      k.path([[x, y + 0.22, z], [x, y + 0.35, z], [x + 0.153, y + 0.22, z]], 0.85, 2.4)
    );
    k.line([x, y + 0.35, fz - 0.16], [x, y + 0.35, fz + 0.16], 0.85, 2);
    k.panel([x, y + 0.35, fz - 0.16], [0.153, -0.13, 0], [0, 0, 0.32], 0.5, 0.6);
  }
  k.tube([fx + 0.17, y + 0.22, fz - 0.08], [fx + 0.17, y + 0.6, fz - 0.08], 0.035, 0.028, 0.9, 2);
  // Port: ship with containers
  const sx = 0.58;
  const sz = -0.46;
  const deck = [[-0.36, 0.13], [0.24, 0.13], [0.4, 0], [0.24, -0.13], [-0.36, -0.13]];
  k.path(deck.map((p) => [sx + p[0], y + 0.15, sz + p[1]]), 0.9, 2.4, true);
  k.path(deck.map((p) => [sx + p[0] * 0.84, y + 0.02, sz + p[1] * 0.75]), 0.6, 1.8, true);
  deck.forEach((p) => k.line([sx + p[0], y + 0.15, sz + p[1]], [sx + p[0] * 0.84, y + 0.02, sz + p[1] * 0.75], 0.7, 1.8));
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < (i % 3 ? 3 : 2); j++) {
      k.box([sx - 0.13 + i * 0.105, y + 0.195 + j * 0.082, sz], [0.095, 0.075, 0.2], j === 1 ? 1 : 0.6, 1.9, 0.9);
    }
  }
  k.box([sx - 0.28, y + 0.29, sz], [0.09, 0.28, 0.2], 0.85, 2, 0.6);
  // Warehouse: pitched roof and dock doors
  const wx = 0.56;
  const wz = 0.48;
  k.box([wx, y + 0.12, wz], [0.56, 0.24, 0.36], 0.5, 2.2, 0.35);
  [wx - 0.28, wx + 0.28].forEach((x) =>
    k.path([[x, y + 0.24, wz - 0.18], [x, y + 0.37, wz], [x, y + 0.24, wz + 0.18]], 0.85, 2.4)
  );
  k.line([wx - 0.28, y + 0.37, wz], [wx + 0.28, y + 0.37, wz], 0.9, 2.4);
  for (let i = 0; i < 4; i++) {
    const x = wx - 0.235 + i * 0.125;
    k.path([[x, y, wz + 0.182], [x, y + 0.13, wz + 0.182], [x + 0.095, y + 0.13, wz + 0.182], [x + 0.095, y, wz + 0.182]], 1, 2.2);
  }
  // Delivery truck
  const tx = -0.62;
  const tz = 0.5;
  k.box([tx - 0.06, y + 0.17, tz], [0.38, 0.22, 0.18], 0.75, 2.4, 0.8);
  k.box([tx + 0.21, y + 0.13, tz], [0.12, 0.15, 0.17], 1, 2.4, 1);
  [-0.17, -0.06, 0.2].forEach((d) =>
    [-0.09, 0.09].forEach((z) => k.ring([tx + d, y + 0.04, tz + z], [0, 0, 1], 0.042, 1, 5))
  );
  // Routes
  const hop = (a, b, h) => {
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * h, a[2] + (b[2] - a[2]) * t];
    k.part(1.3, 0.3, (r) => at(r()));
    stream(k, at, 8, 1, 3);
  };
  const F = [fx, y + 0.38, fz];
  const P = [sx, y + 0.45, sz];
  const H = [wx, y + 0.38, wz];
  const T = [tx, y + 0.3, tz];
  hop(F, P, 0.62);
  hop(P, H, 0.42);
  hop(H, T, 0.62);
  hop(F, H, 0.95);
}

function hub(k) {
  // Teams around one program, with work moving in and out of the middle.
  const ball = (c, r, tone, w) =>
    k.part(w, tone, (q) => {
      const z = q() * 2 - 1;
      const a = q() * TAU;
      const s = Math.sqrt(1 - z * z);
      return [c[0] + Math.cos(a) * s * r, c[1] + z * r, c[2] + Math.sin(a) * s * r];
    });
  ball([0, 0, 0], 0.2, 0.9, 7);
  ball([0, 0, 0], 0.12, 1, 3);
  k.ring([0, 0, 0], [0.15, 1, 0.1], 0.3, 1, 2);
  k.ring([0, 0, 0], [0, 1, 0], 0.86, 0.25, 1.1);
  const n = 7;
  const spots = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.3;
    const p = [Math.cos(a) * 0.86, Math.sin(i * 2.4) * 0.3, Math.sin(a) * 0.86];
    spots.push(p);
    ball(p, 0.09, 0.55, 2.2);
    k.ring(p, [0, 1, 0], 0.14, 0.8, 2.4);
    k.line(mul(p, 0.25), mul(p, 0.88), 0.3, 0.9);
    const out = i % 2;
    stream(k, (t) => mul(p, out ? 0.25 + t * 0.62 : 0.87 - t * 0.62), 5, 1, 1.5);
    // Each team has a few people of its own
    for (let j = 0; j < 4; j++) {
      const b = a + (j - 1.5) * 0.24;
      const m = [Math.cos(b) * 1.06, p[1] + Math.sin(j * 2 + i) * 0.13, Math.sin(b) * 1.06];
      ball(m, 0.025, 0.75, 0.4);
      k.line(p, m, 0.25, 0.7);
    }
  }
  spots.forEach((p, i) => {
    const q = spots[(i + 1) % n];
    k.line(p, q, 0.4, 0.8);
  });
}

function dashboard(k) {
  // Reporting dashboard: bars, a trend, a ring and a status table.
  const frame = (x, y, w, h, z, tone = 0.45) => {
    k.path([[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], tone, 1.6, true);
    k.panel([x, y, z], [w, 0, 0], [0, h, 0], 0.08, 0.35);
  };
  frame(-0.98, -0.72, 1.96, 1.44, -0.08, 0.7);
  frame(-0.92, -0.02, 1.1, 0.66, 0.02);
  frame(0.26, -0.02, 0.66, 0.66, 0.1);
  frame(-0.92, -0.66, 0.66, 0.56, 0.1);
  frame(-0.18, -0.66, 1.1, 0.56, 0.02);
  const grow = (p) => [0, 0, 0, 2 + (p[0] + 0.92) / 1.9];
  k.move = grow;
  [0.2, 0.27, 0.24, 0.36, 0.33, 0.44, 0.52].forEach((h, i) => {
    k.box([-0.83 + i * 0.15, 0.03 + h / 2, 0.08], [0.085, h, 0.085], 0.62, 1.8, 0.9);
  });
  const trend = [0.1, 0.16, 0.13, 0.24, 0.21, 0.33, 0.3, 0.42];
  k.path(trend.map((v, i) => [-0.12 + i * 0.14, -0.63 + v, 0.1]), 1, 4.5);
  trend.forEach((v, i) => k.ring([-0.12 + i * 0.14, -0.63 + v, 0.1], [0, 0, 1], 0.018, 1, 6));
  k.move = null;
  for (let i = 1; i < 4; i++) k.line([-0.14, -0.63 + i * 0.12, 0.03], [0.88, -0.63 + i * 0.12, 0.03], 0.2, 0.7);
  const c = [0.59, 0.31, 0.16];
  [0.2, 0.215, 0.23, 0.245].forEach((r) => {
    k.ring(c, [0, 0, 1], r, 0.3, 1);
    k.ring(c, [0, 0, 1], r, 1, 3.2, -0.6, 3.6);
  });
  for (let i = 0; i < 5; i++) {
    const y = -0.18 - i * 0.1;
    k.ring([-0.84, y, 0.12], [0, 0, 1], 0.022, i === 3 ? 0.4 : 1, 8);
    k.line([-0.77, y, 0.12], [-0.46 + (i % 3) * 0.05, y, 0.12], 0.6, 2.4);
  }
}

function vest(k) {
  // Training vest with chest sensors and a heartbeat trace.
  const ax = (y) => 0.5 + 0.1 * Math.max(0, y) - 0.05 * Math.cos((y + 0.2) * 3);
  const az = (y) => 0.26 + 0.05 * Math.sin((y + 0.7) * 2);
  const top = (x) => 0.74 - 0.12 * Math.pow(Math.abs(x) / 0.4, 1.5);
  const at = (t, y, g = 1) => {
    // Shoulders close in above the armholes.
    const s = y > 0.2 ? 1 - 0.28 * Math.pow((y - 0.2) / 0.5, 1.2) : 1;
    const pinch = y > 0.45 ? 1 - 0.85 * Math.pow((y - 0.45) / 0.29, 2) : 1;
    return [Math.sin(t) * ax(y) * s * g, y, Math.cos(t) * az(y) * pinch * g];
  };
  const front = (p) => p[2] >= 0;
  const open = (p) => {
    const x = Math.abs(p[0]);
    const neckDepth = front(p) ? 0.36 : 0.62;
    if (x < 0.19 && p[1] > neckDepth + (0.74 - neckDepth) * Math.pow(x / 0.19, 2.2)) return true;
    const arm = Math.hypot((x - 0.56) / 0.17, (p[1] - 0.4) / 0.32);
    return arm < 1 || p[1] > top(p[0]);
  };
  k.part(9, 0.3, (r) => {
    for (;;) {
      const p = at(r() * TAU, -0.75 + r() * 1.5);
      if (!open(p)) return p;
    }
  });
  // Outline the openings by keeping only points right beside an edge.
  k.part(6, 0.85, (r) => {
    for (;;) {
      const t = r() * TAU;
      const y = 0.05 + r() * 0.7;
      const p = at(t, y);
      if (open(p)) continue;
      if (open(at(t + 0.035, y)) || open(at(t - 0.035, y)) || open(at(t, y + 0.02)) || open(at(t, y - 0.02))) return p;
    }
  });
  k.part(2.4, 0.8, (r) => at(r() * TAU, -0.75));
  k.part(1.4, 0.5, (r) => at(r() * TAU, -0.69));
  k.part(0.9, 0.55, (r) => at(0, -0.75 + r() * 1.1));
  [-1.05, 1.05].forEach((t) => k.part(0.9, 0.45, (r) => at(t, -0.75 + r() * 0.8)));
  // Heartbeat
  const beat = (u) => {
    const f = (u * 3) % 1;
    if (f < 0.3) return 0;
    if (f < 0.36) return -0.05 * ((f - 0.3) / 0.06);
    if (f < 0.44) return -0.05 + 0.27 * ((f - 0.36) / 0.08);
    if (f < 0.54) return 0.22 - 0.32 * ((f - 0.44) / 0.1);
    if (f < 0.6) return -0.1 + 0.1 * ((f - 0.54) / 0.06);
    return 0;
  };
  k.part(5, 1, (r) => {
    const u = r();
    return at(-1.15 + u * 2.3, -0.12 + beat(u), 1.05);
  });
  [[-0.5, 0.22], [0.5, 0.22], [-0.62, -0.42], [0.62, -0.42], [0, -0.42]].forEach((s) => {
    [0.02, 0.045, 0.062].forEach((q) =>
      k.part(0.75, 1, (r) => {
        const a = r() * TAU;
        return at(s[0] + Math.cos(a) * q * 1.9, s[1] + Math.sin(a) * q, 1.04);
      })
    );
  });
}

function cap(k) {
  const y = 0.22;
  const s = 0.95;
  const b = [[-s, y, 0], [0, y, -s], [s, y, 0], [0, y, s]];
  k.path(b, 0.95, 3, true);
  k.path(b.map((p) => [p[0], y - 0.05, p[2]]), 0.7, 1.8, true);
  k.panel(b[0], sub(b[1], b[0]), sub(b[3], b[0]), 0.3, 0.75);
  for (let i = 1; i < 4; i++) k.path(b.map((p) => [(p[0] * i) / 4, y, (p[2] * i) / 4]), 0.4, 0.5, true);
  k.tube([0, y - 0.05, 0], [0, y - 0.42, 0], 0.46, 0.5, 0.45, 1);
  k.ring([0, y - 0.42, 0], [0, 1, 0], 0.5, 0.85, 2.4);
  k.ring([0, y - 0.36, 0], [0, 1, 0], 0.495, 0.6, 1.2);
  k.tube([0, y, 0], [0, y + 0.03, 0], 0.045, 0.035, 1, 4);
  // Tassel
  const edge = [0.52, y + 0.015, 0.43];
  k.line([0, y + 0.03, 0], edge, 1, 3);
  k.line(edge, [0.53, y - 0.42, 0.45], 1, 3);
  k.tube([0.53, y - 0.42, 0.45], [0.53, y - 0.48, 0.45], 0.03, 0.035, 1, 5);
  k.part(2.2, 1, (r) => {
    const t = r();
    const a = Math.floor(r() * 14) * (TAU / 14);
    const q = 0.03 + t * 0.03;
    return [0.53 + Math.cos(a) * q, y - 0.48 - t * 0.28, 0.45 + Math.sin(a) * q];
  });
}

function plane(k) {
  const nose = [0.95, 0.42, 0];
  const keel = [-0.55, -0.32, 0];
  const l = [-0.75, 0.06, -0.62];
  const r = [-0.75, 0.06, 0.62];
  const il = [-0.6, 0, -0.1];
  const ir = [-0.6, 0, 0.1];
  const tri = (a, b, c, tone, w) =>
    k.part(len(cross(sub(b, a), sub(c, a))) * w * 2, tone, (q) => {
      let u = q();
      let v = q();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      return add(a, add(mul(sub(b, a), u), mul(sub(c, a), v)));
    });
  tri(nose, l, il, 0.5, 1.6);
  tri(nose, r, ir, 0.5, 1.6);
  tri(nose, il, keel, 0.25, 1.6);
  tri(nose, ir, keel, 0.25, 1.6);
  [[nose, l], [nose, r], [l, il], [r, ir], [il, keel], [ir, keel], [nose, keel], [nose, il], [nose, ir]].forEach((e) =>
    k.line(e[0], e[1], 0.95, 2.4)
  );
  // Dashed flight path
  k.part(2.6, 0.8, (q) => {
    const t = (Math.floor(q() * 15) + q() * 0.55) / 15;
    const a = -0.6 + t * 5.4;
    return [-0.72 - t * 0.35 + Math.sin(a) * 0.24 * t, -0.34 - t * 0.38 + Math.cos(a) * 0.14 * t, Math.sin(t * 5) * 0.1];
  });
}

// ---------------------------------------------------------------- colour

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function ramp(stops, t) {
  const c = stops.map(hex);
  const x = Math.min(0.9999, Math.max(0, t)) * (c.length - 1);
  const i = Math.floor(x);
  return c[i].map((v, n) => v + (c[i + 1][n] - v) * (x - i));
}

// shape: how to draw it; tilt/turn: resting pose; colors: shadow, body, highlight.
export const SCENES = {
  chip: { draw: chip, accent: "#86c5ff", colors: ["#2e55c9", "#5fa4ff", "#eaf6ff"], tilt: 0.72, turn: 0.62, sway: 0.2, zoom: 0.88 },
  globe: { draw: globe, accent: "#7f9dff", colors: ["#3c49a8", "#7d95ff", "#dfe6ff"], tilt: 0.24, turn: 0, sway: 0.34, zoom: 0.98 },
  car: { draw: car, accent: "#a990f5", colors: ["#5a43b5", "#a085f2", "#f1eaff"], tilt: 0.2, turn: 0.62, sway: 0.3, zoom: 0.93 },
  robot: { draw: robotArm, accent: "#cf88dc", colors: ["#75398f", "#c679d6", "#fde8ff"], tilt: 0.16, turn: -0.42, sway: 0.26, zoom: 1.08 },
  crane: { draw: crane, accent: "#e58a8f", colors: ["#93405c", "#df7f86", "#ffe9e0"], tilt: 0.06, turn: -0.4, sway: 0.28, zoom: 1.1 },
  plan: { draw: plan, accent: "#e8c06f", colors: ["#7c5c2e", "#e2b24f", "#fff6df"], tilt: 0.14, turn: -0.36, sway: 0.16, zoom: 1.02 },
  racks: { draw: racks, accent: "#86c5ff", colors: ["#2b4fb8", "#5fa4ff", "#f0f9ff"], tilt: 0.36, turn: 0.55, sway: 0.16, zoom: 0.84 },
  supply: { draw: supply, accent: "#80cfa4", colors: ["#2a6153", "#62be92", "#f0fff7"], tilt: 0.52, turn: -0.42, sway: 0.18, zoom: 0.96 },
  ops: { draw: ops, accent: "#c5d07c", colors: ["#5b6b38", "#b5c566", "#fdffe8"], tilt: 0.3, turn: -0.22, sway: 0.26, zoom: 0.98 },
  npi: { draw: npi, accent: "#e58a8f", colors: ["#93405c", "#e07c84", "#fff0ea"], tilt: 0.42, turn: 0.55, sway: 0.26, zoom: 0.96 },
  hub: { draw: hub, accent: "#74cbd0", colors: ["#1f6274", "#58b7c4", "#f2ffff"], tilt: 0.5, turn: 0.2, sway: 0.4, zoom: 0.92 },
  dashboard: { draw: dashboard, accent: "#e79a5f", colors: ["#8f4a2c", "#e08f50", "#ffeed6"], tilt: 0.1, turn: -0.38, sway: 0.2, zoom: 1.0 },
  vest: { draw: vest, accent: "#c5d07c", colors: ["#59683a", "#b3c268", "#fbffe0"], tilt: 0.06, turn: 0.3, sway: 0.4, zoom: 1.12 },
  cap: { draw: cap, accent: "#80cfa4", colors: ["#2e6b57", "#6cc49a", "#eafff3"], tilt: 0.5, turn: 0.25, sway: 0.3, zoom: 1.04 },
  plane: { draw: plane, accent: "#9fd0ff", colors: ["#3767a8", "#83bcf5", "#ffffff"], tilt: 0.3, turn: -0.35, sway: 0.3, zoom: 0.94 },
};

function pose(p, tilt, turn, zoom) {
  const cy = Math.cos(turn);
  const sy = Math.sin(turn);
  return [(p[0] * cy + p[2] * sy) * zoom, p[1] * zoom, (-p[0] * sy + p[2] * cy) * zoom, tilt];
}

// A word or number as a scene, for example "text:$8M|#e58a8f|Fira Sans".
export const textScene = (text, color, font) => ["text:" + text, color, font || "Fira Sans"].join("|");

const TEXT_POSE = { tilt: 0, sway: 0.12, quick: true };
export const poseOf = (name) => (name.indexOf("text:") === 0 ? TEXT_POSE : SCENES[name]);

function buildText(name, N) {
  const parts = name.slice(5).split("|");
  const size = 200;
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d");
  const script = parts[2] !== "Fira Sans";
  const font = (script ? "" : "500 ") + size + 'px "' + parts[2] + '"';
  g.font = font;
  const W = Math.ceil(g.measureText(parts[0]).width + size * 0.6);
  const H = Math.ceil(size * 1.7);
  canvas.width = W;
  canvas.height = H;
  g.font = font;
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = 5;
  g.fillText(parts[0], size * 0.3, H / 2);
  if (script) g.strokeText(parts[0], size * 0.3, H / 2);
  const px = g.getImageData(0, 0, W, H).data;
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 120;
  const body = [];
  const edge = [];
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!inside(x, y)) continue;
      const i = y * W + x;
      body.push(i);
      if (!(inside(x - 2, y) && inside(x + 2, y) && inside(x, y - 2) && inside(x, y + 2))) edge.push(i);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  const scale = Math.min(1.96 / (x1 - x0 || 1), 1.05 / (y1 - y0 || 1));
  const rand = seeded(5);
  const pos = new Float32Array(N * 3);
  const col = new Uint8Array(N * 3);
  const colors = ["#24305c", parts[1], "#ffffff"];
  for (let i = 0; i < N; i++) {
    const kind = rand();
    let p;
    let tone;
    if (kind < 0.05 || !body.length) {
      p = dust(rand);
      tone = 0.2;
    } else {
      // Bright outline at the front, a fainter one behind it, a light fill.
      const list = kind < 0.72 ? edge : body;
      const at = list[Math.floor(rand() * list.length)];
      const back = kind > 0.5 && kind < 0.72;
      const x = (at % W) + rand();
      const y = Math.floor(at / W) + rand();
      p = [(x - (x0 + x1) / 2) * scale, ((y0 + y1) / 2 - y) * scale, back ? -0.16 : 0.04];
      tone = back ? 0.3 : kind < 0.5 ? 0.85 : 0.5;
    }
    const c = ramp(colors, tone + (rand() - 0.5) * 0.14);
    for (let n = 0; n < 3; n++) {
      pos[i * 3 + n] = p[n];
      col[i * 3 + n] = c[n];
    }
  }
  return { pos, col, move: new Float32Array(N * 4) };
}

// Returns { pos: Float32Array(N*3), col: Uint8Array(N*3), move: Float32Array(N*4) }
export function buildScene(name, N) {
  if (name.indexOf("text:") === 0) return buildText(name, N);
  const scene = SCENES[name];
  const kit = new Kit();
  scene.draw(kit);
  const rand = seeded(7);
  const total = kit.parts.reduce((s, p) => s + p.weight, 0);
  const pos = new Float32Array(N * 3);
  const col = new Uint8Array(N * 3);
  const move = new Float32Array(N * 4);
  const loose = Math.floor(N * 0.035);
  // Shuffled order, so neighbours in one shape end up scattered across the next.
  const order = new Uint32Array(N);
  for (let i = 0; i < N; i++) order[i] = i;
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const t = order[i];
    order[i] = order[j];
    order[j] = t;
  }
  let part = 0;
  let upTo = kit.parts[0].weight;
  for (let i = 0; i < N; i++) {
    const at = order[i] * 3;
    const at4 = order[i] * 4;
    let p;
    let tone;
    if (i < loose) {
      p = dust(rand);
      tone = 0.2;
    } else {
      const want = ((i - loose + 0.5) / (N - loose)) * total;
      while (want > upTo && part < kit.parts.length - 1) upTo += kit.parts[++part].weight;
      const raw = kit.parts[part].fn(rand);
      const go = kit.parts[part].move;
      if (go) {
        const m = go(raw, rand);
        const d = pose(m, 0, scene.turn, scene.zoom);
        for (let n = 0; n < 3; n++) move[at4 + n] = d[n];
        move[at4 + 3] = m[3];
      }
      tone = kit.parts[part].tone;
      if (typeof tone === "function") tone = tone(raw);
      p = pose(raw, 0, scene.turn, scene.zoom);
      for (let n = 0; n < 3; n++) p[n] += (rand() - 0.5) * 0.007;
      tone += (rand() - 0.5) * 0.14;
    }
    const c = ramp(scene.colors, tone);
    for (let n = 0; n < 3; n++) {
      pos[at + n] = p[n];
      col[at + n] = c[n];
    }
  }
  return { pos, col, move };
}

function dust(rand) {
  const a = rand() * TAU;
  const y = rand() * 2 - 1;
  const r = 0.9 + rand() * 0.55;
  const q = Math.sqrt(1 - y * y);
  return [Math.cos(a) * q * r, y * r * 0.85, Math.sin(a) * q * r * 0.6];
}
