// Turns a design file (JSON) into 3D shapes. The file format is the one of
// github.com/bhoult/container (GPL-3.0); this drawing code is new and simpler.
// World metres: x right, y up, z towards the front. Works in a page and in Node.
(function (root) {
const W = 2.438, H = 2.896, FLOOR = 0.17, CEIL = 2.676, IN = 0.10;
const LEN = { 20: 6.058, 40: 12.192 };
const COL = { floor_oak: '#c39a6b', floor_slate: '#6d7276', floor_hex: '#d9ddd8', wood_deck: '#a87b4f', cedar_clad: '#a9683c', shiplap: '#f1ede3', plaster: '#f3eee3', steel_galvanized: '#b9bfc2', steel_painted: '#4a4a40', tile_zellige: '#a9c0bd', tile_subway: '#eef0ec', brick_white: '#e4e0d8' };
const paint = (f, d) => (f && (f.tint || COL[f.set])) || d;

// clay floor tiles: 'tile:colour:width:length:x:z', the size of one tile and where the pattern starts, so whole tiles fit between the edges
const TILE = .28, TILES = 4, tiled = (c, x0, z0, x1, z1, wx, wz) => { const a = (x1 - x0) / Math.max(1, Math.round((x1 - x0) / (wx || TILE))), b = (z1 - z0) / Math.max(1, Math.round((z1 - z0) / (wz || wx || TILE))), o = (v, t) => (((v % (t * TILES)) + t * TILES + 1e-4) % (t * TILES)).toFixed(3); return ['tile', c, a.toFixed(4), b.toFixed(4), o(x0, a), o(z0, b)].join(':'); };

// how deep the ribbed steel lies at a distance t along a wall: .012 on a raised rib, .048 in a groove
const PITCH = .278, ribDepth = d => { const t = (d % PITCH + PITCH) % PITCH; return .012 + .036 * (t < .072 ? 0 : t < .14 ? (t - .072) / .068 : t < .208 ? 1 : 1 - (t - .208) / .07); };

// The thinna: a running red oxide verandah at sitting height round the two boxes, on its own legs, open below for air and cats.
// Reads D.thinna from the design file. In house.js, call it as  thinna(D.thinna, boxes, buf, box);  just before "// inside walls".
function thinna(T, boxes, buf, box) {
  if (!T) return;
  const { height: H, depth: W, slab: S, off, leg: L, leg_back: K, inset: I, corner: R, soft: B, joint: J } = T, top = 'matt:' + T.tint, low = 'matt:' + T.tint_legs;
  // a flat, bulging shape (points a, y), stretched from c0 to c1; at(a, y, c) puts it in the world; every face looks outwards
  const push = (m, poly, c0, c1, at) => {
    const p = buf(m).pos, n = poly.length, mid = [0, 1].map(k => poly.reduce((s, q) => s + q[k], 0) / n), O = at(...mid, (c0 + c1) / 2);
    const tri = (A, B, C) => { const e = B.map((v, i) => v - A[i]), f = C.map((v, i) => v - A[i]), out = (e[1] * f[2] - e[2] * f[1]) * (A[0] - O[0]) + (e[2] * f[0] - e[0] * f[2]) * (A[1] - O[1]) + (e[0] * f[1] - e[1] * f[0]) * (A[2] - O[2]); p.push(...A, ...(out < 0 ? C : B), ...(out < 0 ? B : C)); };
    for (let i = 0; i < n; i++) {
      const q = poly[i], r = poly[(i + 1) % n];
      tri(at(...q, c0), at(...r, c0), at(...r, c1)); tri(at(...q, c0), at(...r, c1), at(...q, c1));
      for (const c of [c0, c1]) tri(at(...mid, c), at(...q, c), at(...r, c));
    }
  };
  // one straight run: u goes along the wall from u0 to u1, d is the distance from the wall
  const run = (joints, at0, ends, beyond, D = W, N = T.rows || 1) => { // D: how deep this run is, N: rows of tops
    const n = joints.length - 1, u0 = joints[0], u1 = joints[n];
    // every top falls evenly to its front edge; a corner falls both ways as one flat slab, so its edges meet those beside it
    const clay = (a, b, c, d) => { if (!T.tiles) return top; const p = at0(a, H, c), q = at0(b, H, d); return tiled(T.tint, Math.min(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[2], q[2])); };
    const at = (u, v, d) => at0(u, v * (1 - (T.fall || 0) / H * (Math.max(0, d - off) / W + (beyond ? beyond(u) / W : 0))), d);
    for (let i = 0; i < n; i++) { // the tops: separate slabs, front edge rounded
      const f = off + D, y = H, s = k => off + D * k / N, a = [[s(N - 1) + (N > 1 ? J / 2 : 0), H - S], [f - B * .5, H - S], [f, H - S + B * .5], [f, y - B], [f - B * .3, y - B * .3], [f - B, y], [s(N - 1) + (N > 1 ? J / 2 : 0), H]];
      for (let k = 0; k < N; k++) { const p = s(k) + (k ? J / 2 : 0), q = s(k + 1) - J / 2; push(clay(joints[i], joints[i + 1], s(k), s(k + 1)), k === N - 1 ? a : [[p, H - S], [q, H - S], [q, H], [p, H]], joints[i] + J / 2, joints[i + 1] - J / 2, (d, v, u) => at(u, v, d)); }
    }
    for (let i = 0; i <= n; i++) { // the legs: one under each joint, spreading at the top, so the openings have round corners
      const first = i === 0, last = i === n, lw = first ? ends[0] : last ? ends[1] : L, a = first ? u0 : last ? u1 - lw : joints[i] - L / 2, b = a + lw, g = H - S, l = [], r = [];
      for (let k = 0; k <= 6; k++) { const q = Math.PI / 2 * k / 6, s = R * (1 - Math.cos(q)), v = g - R + R * Math.sin(q); if (!first) l.push([a - s, v]); if (!last) r.push([b + s, v]); }
      const from = first && ends[2] || last && ends[2] ? off : off + K, rows = [[a, b, 0], ...Array.from({ length: 7 }, (_, k) => [first ? a : l[k][0], last ? b : r[k][0], l[k] ? l[k][1] : r[k][1]])];
      for (let k = 0; k + 1 < rows.length; k++) { const [p, q, v] = rows[k], [s, t, w] = rows[k + 1]; for (const [d0, d1] of T.leg_deep ? [[from, from + T.leg_deep], ...(D > 1.5 ? [[off + D / 2 - T.leg_deep / 2, off + D / 2 + T.leg_deep / 2]] : []), [off + D - I - T.leg_deep, off + D - I]] : [[from, off + D - I]]) push(low, [[p, v], [q, v], [t, w], [s, w]], d0, d1, at); }
      if (T.leg_deep) push(low, [[a, g - T.beam], [b, g - T.beam], [b, g], [a, g]], from + T.leg_deep, off + D - I - T.leg_deep, at); // the beam between them: under it cats walk along the house
    }
  };
  for (const c of Object.values(boxes)) {
    const west = c.x < 0, o = off + W, G = T.gravel, B2 = (T.balcony || {}).c === c.id ? T.balcony : null, far = B2 ? B2.depth : W; // a balcony: the south end of one box, deeper than the rest
    const X = d => west ? c.x - d : c.x1 + d, z0 = c.z - o, z1 = c.z1 + off + far;
    const even = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
    run([z0, ...even(c.z - off, c.z1 + off, T.long - 2), ...(B2 ? even(c.z1 + off, z1, B2.corner).slice(1) : [z1])], (u, v, d) => [X(d), v, u], [L, L, 1], u => Math.max(0, c.z - off - u, u - c.z1 - off)); // the long side takes both corners, which stand on full legs
    // the two short sides stop at the steps of the red floor
    const e0 = west ? c.x - off + J : c.x + T.steps_gap, e1 = west ? c.x1 - T.steps_gap : c.x1 + off - J, legs = west ? [T.leg_corner, L, 0] : [L, T.leg_corner, 0];
    run(even(e0, e1, T.short), (u, v, d) => [u, v, c.z1 + d], legs, null, far, B2 ? B2.rows : T.rows);
    run(even(e0, e1, T.short), (u, v, d) => [u, v, c.z - d], legs);
    // gravel below the seat and out past the edge of the roof
    const g = 'matt:' + G.tint, h = G.top, xo = X(G.reach), xi = X(-.3), xs = west ? c.x1 - .02 : c.x + .02;
    box(g, [Math.min(xo, xi), 0, c.z - G.reach_ends], [Math.max(xo, xi), h, c.z1 + G.reach_ends + far - W]);
    for (const [a, b] of [[c.z - G.reach_ends, c.z + .3], [c.z1 - .3, c.z1 + G.reach_ends + far - W]]) box(g, [Math.min(xs, xi), 0, a], [Math.max(xs, xi), h, b]);
  }
  // cats: round shapes, for scale
  for (const k of T.cats || []) {
    const q = k.r * Math.PI / 180, C = Math.cos(q), N = Math.sin(q), m = 'matt:' + k.tint, w = 'matt:' + (k.tint2 || k.tint);
    const ball = (m, x, y, z, a, b, c) => { const P = (i, j) => { const t = Math.PI * i / 10, f = 2 * Math.PI * j / 18, X = x + a * Math.sin(t) * Math.cos(f), Z = z + c * Math.sin(t) * Math.sin(f); return [k.p[0] + X * C + Z * N, k.p[1] + y + b * Math.cos(t), k.p[2] - X * N + Z * C]; }; for (let i = 0; i < 10; i++) for (let j = 0; j < 18; j++) buf(m).pos.push(...P(i, j), ...P(i, j + 1), ...P(i + 1, j + 1), ...P(i, j), ...P(i + 1, j + 1), ...P(i + 1, j)); };
    if (k.pose === 'walk') { ball(m, 0, .19, 0, .07, .075, .17); ball(m, 0, .25, .2, .055, .052, .055); ball(w, 0, .235, .245, .028, .024, .022); for (const x of [-.04, .04]) { for (const z of [-.12, .11]) ball(w, x, .08, z + x * .6, .018, .09, .022); ball(m, x * .85, .3, .195, .016, .028, .012); } for (let i = 0; i < 16; i++) ball(m, 0, .21 + i * .013, -.155 - .045 * Math.sin(i * .28) - i * .003, .014, .017, .015); }
    else { ball(m, 0, .075, 0, .1, .078, .17); ball(m, .035, .1, .16, .055, .05, .055); ball(w, .04, .088, .205, .027, .023, .02); for (const x of [-.03, .03]) ball(m, .035 + x, .15, .155, .016, .026, .012); for (let i = 0; i < 16; i++) ball(m, .1 + .045 * Math.sin(i * .2), .02, -.13 + i * .015, .016, .016, .018); }
  }
}

// Clay jali screens: square blocks with a diamond in each, in a steel frame on posts and pads of its own, clear of the verandah. Reads D.jali; east sides only.
function jali(J, box, quad, trim) {
  if (!J) return;
  const clay = (J.glazed ? 'polish:' : 'matt:') + J.tint, F = 'matt:' + trim, { block: B, bar: b, deep: d, post: P, bottom: y0, rows } = J, y1 = y0 + rows * B;
  for (const S of J.screens) {
    const [z0, z1] = S.span, n = Math.round((z1 - z0) / B), x0 = S.x, x1 = S.x + d, m = x0 + d / 2;
    for (let i = 0; i <= n; i++) box(clay, [x0, y0, z0 + i * B - b / 2], [x1, y1, z0 + i * B + b / 2]);
    for (let k = 0; k <= rows; k++) box(clay, [x0, y0 + k * B - b / 2, z0], [x1, y0 + k * B + b / 2, z1]);
    // the diamonds, drawn as long slanting bars from edge to edge
    const w = z1 - z0, h = rows * B, slant = (p, q) => { const e = b / 2 * Math.SQRT2, c = [[p[0], p[1] - e], [q[0], q[1] - e], [q[0], q[1] + e], [p[0], p[1] + e]].map(([z, y]) => [z0 + z, Math.min(y1, Math.max(y0, y0 + y))]), f = x => c.map(([z, y]) => [x, y, z]), a = f(x0 + .006), g = f(x1 - .006); quad(clay, a[0], a[1], a[2], a[3]); quad(clay, g[3], g[2], g[1], g[0]); quad(clay, a[1], a[0], g[0], g[1]); quad(clay, a[3], a[2], g[2], g[3]); };
    for (let c = B / 2; c < w + h; c += B) { const t0 = Math.max(0, c - h), t1 = Math.min(w, c); slant([t0, c - t0], [t1, c - t1]); const u0 = Math.max(0, c - h), u1 = Math.min(w, c); slant([w - u1, c - u1], [w - u0, c - u0]); }
    // the frame, its posts and their pads
    for (const y of [y0 - P, y1]) box(F, [m - P / 2, y, z0 - P], [m + P / 2, y + P, z1 + P]);
    const k = Math.max(1, Math.round(w / 1.6)); for (let i = 0; i <= k; i++) { const z = i === 0 ? z0 - P / 2 : i === k ? z1 + P / 2 : z0 + Math.round(n * i / k) * B; box(F, [m - P / 2, 0, z - P / 2], [m + P / 2, y1 + P, z + P / 2]); box('matt:#b9b6ae', [m - .17, 0, z - .17], [m + .17, .05, z + .17]); }
  }
}

function build(D, paint_) {
  const parts = {}, labels = [], ends = [], hinges = []; let sash = null;
  const P = D.palette, trim = P.trim || '#2b2d2e', T = P.item_tints || {};
  let grp = 'base';
  const buf = (mat) => (parts[grp + '|' + mat] ||= { group: grp, mat, pos: [] });
  const quad = (m, a, b, c, d) => buf(m).pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  // a box from lo to hi, turned by deg about y at (ox, oz)
  const box = (m, lo, hi, o) => {
    const c = []; for (let i = 0; i < 8; i++) {
      let x = i & 1 ? hi[0] : lo[0], y = i & 2 ? hi[1] : lo[1], z = i & 4 ? hi[2] : lo[2];
      if (o) { const r = o.r * Math.PI / 180, s = Math.sin(r), k = Math.cos(r); [x, z] = [o.x + x * k + z * s, o.z - x * s + z * k]; y += o.y; }
      c.push([x, y, z]);
    }
    for (const [a, b, d, e] of [[4, 5, 7, 6], [1, 0, 2, 3], [5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4]]) quad(m, c[a], c[b], c[d], c[e]);
  };
  // a square bar between two points
  const bar = (m, p, q, t) => {
    const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d), u = d.map(v => v / l), up = Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let s = X(u, up); const n = Math.hypot(...s); s = s.map(v => v / n * t / 2); const w = X(s, u);
    const C = (e, i, j) => e.map((v, k) => v + s[k] * i + w[k] * j);
    const a = [C(p, -1, -1), C(p, 1, -1), C(p, 1, 1), C(p, -1, 1)], b = [C(q, -1, -1), C(q, 1, -1), C(q, 1, 1), C(q, -1, 1)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(m, a[j], a[i], b[i], b[j]); } quad(m, a[0], a[1], a[2], a[3]); quad(m, b[3], b[2], b[1], b[0]);
  };
  // pieces of a wall left over once its holes are taken out
  const pieces = (u0, u1, v0, v1, holes) => {
    const us = [...new Set([u0, u1, ...holes.flatMap(h => [h[0], h[1]])])].filter(u => u >= u0 && u <= u1).sort((a, b) => a - b), out = [];
    for (let i = 0; i + 1 < us.length; i++) {
      const m = (us[i] + us[i + 1]) / 2; let v = v0;
      for (const h of holes.filter(h => h[0] < m && h[1] > m).sort((a, b) => a[2] - b[2])) { if (h[2] > v + .001) out.push([us[i], us[i + 1], v, h[2]]); v = Math.max(v, h[3]); }
      if (v < v1 - .001) out.push([us[i], us[i + 1], v, v1]);
    }
    return out;
  };

  const boxes = Object.fromEntries(D.containers.map(c => {
    const L = LEN[c.size]; return [c.id, { ...c, x1: c.x + (c.dir === 'x' ? L : W), z1: c.z + (c.dir === 'x' ? W : L) }];
  }));
  const holesOf = (id, side) => D.openings.filter(o => o.c === id && o.side === side);

  // the front of a side: place(u, v, depth) with depth 0 at the outside and growing inwards
  const face = (c, side) => ({
    north: { u: [c.x, c.x1], at: (u, v, d) => [u, v, c.z + d], flip: 1 }, south: { u: [c.x, c.x1], at: (u, v, d) => [u, v, c.z1 - d], flip: 0 },
    west: { u: [c.z, c.z1], at: (u, v, d) => [c.x + d, v, u], flip: 0 }, east: { u: [c.z, c.z1], at: (u, v, d) => [c.x1 - d, v, u], flip: 1 } })[side];
  const slab = (m, f, u0, u1, v0, v1, d0, d1) => { const a = f.at(u0, v0, d0), b = f.at(u1, v1, d1); box(m, a.map((v, i) => Math.min(v, b[i])), a.map((v, i) => Math.max(v, b[i]))); };

  for (const c of Object.values(boxes)) {
    const steel = 'steel:' + (c.color || P.shell), y = c.y;
    // ground supports
    if (y < 1) for (const x of [c.x + .2, c.x1 - .2]) for (const z of c.dir === 'z' ? [c.z + .2, (c.z + c.z1) / 2, c.z1 - .2] : [c.z + .2, c.z1 - .2]) box('matt:#b9b6ae', [x - .2, 0, z - .2], [x + .2, y, z + .2]);
    // corner posts, rails and castings
    for (const x of [c.x, c.x1 - .16]) for (const z of [c.z, c.z1 - .16]) { box(steel, [x, y, z], [x + .16, y + H, z + .16]); for (const v of [y, y + H - .118]) box(steel, [x - .006, v - .004, z - .006], [x + .166, v + .122, z + .166]); }
    for (const [v, t] of [[y, .16], [y + H - .1, .1]]) { for (const z of [c.z, c.z1 - .1]) box(steel, [c.x + .1, v, z], [c.x1 - .1, v + t, z + .1]); for (const x of [c.x, c.x1 - .1]) box(steel, [x, v, c.z + .1], [x + .1, v + t, c.z1 - .1]); }
    // floor
    box('matt:#6b5a45', [c.x + .1, y + .02, c.z + .1], [c.x1 - .1, y + FLOOR - .015, c.z1 - .1]);
    for (const side of ['north', 'south', 'west', 'east']) {
      const f = face(c, side), hs = holesOf(c.id, side).map(o => [o.span[0], o.span[1], y + FLOOR + (o.sill || 0), y + FLOOR + o.head]);
      const cargo = c.doors === side && !c.doors_open, ins = cargo ? .2 : IN;
      // ribbed steel, cut round the holes
      for (const [u0, u1, v0, v1] of pieces(f.u[0] + .15, f.u[1] - .15, y + .15, y + H - .09, hs)) {
        if (cargo) { slab(steel, f, u0, u1, v0, v1, .02, .06); continue; }
        const pts = [u0], pitch = PITCH; for (let k = Math.floor((u0 - f.u[0]) / pitch); k * pitch + f.u[0] < u1; k++) for (const o of [0, .072, .14, .208]) { const u = f.u[0] + k * pitch + o; if (u > u0 + .001 && u < u1 - .001) pts.push(u); } pts.push(u1);
        const dep = u => ribDepth(u - f.u[0]);
        for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], q = [f.at(a, v0, dep(a)), f.at(b, v0, dep(b)), f.at(b, v1, dep(b)), f.at(a, v1, dep(a))]; f.flip ? quad(steel, q[1], q[0], q[3], q[2]) : quad(steel, ...q); }
      }
      if (cargo) { const m = (f.u[0] + f.u[1]) / 2; slab('matt:#22252a', f, m - .008, m + .008, y + .16, y + H - .1, .012, .03); for (const u of [m - .82, m - .32, m + .32, m + .82]) slab('metal:#9aa0a3', f, u - .017, u + .017, y + .1, y + H - .08, -.03, .01); for (const u of [m - .32, m + .32]) slab('metal:#9aa0a3', f, u - .22, u + .22, y + 1.15, y + 1.2, -.035, 0); }
      // finished wall inside, in the colour of the room behind it
      for (const [u0, u1, v0, v1] of pieces(f.u[0] + IN, f.u[1] - IN, y + FLOOR, y + CEIL, hs)) {
        const cuts = [u0, u1]; for (const r of D.rooms) if (r.c === c.id && !r.outdoor) for (const e of side === 'north' || side === 'south' ? [r.rect[0], r.rect[2]] : [r.rect[1], r.rect[3]]) if (e > u0 + .01 && e < u1 - .01) cuts.push(e);
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i++) { const p = f.at((cuts[i] + cuts[i + 1]) / 2, 0, .3), r = D.rooms.find(r => r.c === c.id && !r.outdoor && p[0] > r.rect[0] && p[0] < r.rect[2] && p[2] > r.rect[1] && p[2] < r.rect[3]); slab('matt:' + paint((r && r.accent && r.accent[side]) || (r && r.wall), paint(P.wall, '#f2eee4')), f, cuts[i], cuts[i + 1], v0, v1, .055, ins); }
      }
      for (const o of holesOf(c.id, side)) hole(o, f, y + FLOOR);
    }
    grp = 'roof';
    box('matt:' + paint(P.ceiling, '#f5f1e8'), [c.x + IN, y + CEIL, c.z + IN], [c.x1 - IN, y + CEIL + .03, c.z1 - IN]);
    box(steel, [c.x + .08, y + H - .05, c.z + .08], [c.x1 - .08, y + H - .02, c.z1 - .08]);
    grp = 'base';
  }

  // a logo painted on a ribbed wall: it follows the ribs
  if (paint_) {
    const L = paint_, c = boxes[L.container], f = face(c, L.side), left = L.side === 'west' || L.side === 'south', wide = L.wide, at0 = L.start; // start: where the word begins along the wall, counted from the lower end
    const U = x => left ? at0 + x * L.unit : at0 + (wide - x) * L.unit, V = y => L.bottom + (800 - y) * L.unit;
    for (const s of L.shapes) {
      const p = s.pts.map(([x, y]) => [U(x), V(y)]), a = Math.min(...p.map(q => q[0])), b = Math.max(...p.map(q => q[0])), cut = [a, b, ...p.map(q => q[0])];
      for (let k = Math.floor((a - f.u[0]) / PITCH); k * PITCH + f.u[0] < b; k++) for (const o of [0, .072, .14, .208]) { const u = f.u[0] + k * PITCH + o; if (u > a && u < b) cut.push(u); }
      const us = [...new Set(cut)].sort((m, n) => m - n), m = 'paint:' + (s.fill === 'letter' ? L.letter : s.fill);
      // top and bottom of the shape at u, seen from the strip that lies towards n
      const span = (u, n) => { const e = u + (n - u) * 1e-5, v = []; p.forEach((q, i) => { const w = p[(i + 1) % p.length]; if ((q[0] - e) * (w[0] - e) < 0) v.push(q[1] + (w[1] - q[1]) * (e - q[0]) / (w[0] - q[0])); }); return [Math.min(...v), Math.max(...v)]; };
      for (let i = 0; i + 1 < us.length; i++) { const x = us[i], y = us[i + 1]; if (y - x < 1e-6) continue; const [l0, h0] = span(x, y), [l1, h1] = span(y, x), d0 = ribDepth(x - f.u[0]) - .005, d1 = ribDepth(y - f.u[0]) - .005; const q = [f.at(x, l0, d0), f.at(y, l1, d1), f.at(y, h1, d1), f.at(x, h0, d0)]; f.flip ? quad(m, q[1], q[0], q[3], q[2]) : quad(m, ...q); }
    }
  }

  // windows and doors in an outside wall
  function hole(o, f, y) {
    const [a, b] = o.span, s = y + (o.sill || 0), h = y + o.head, F = 'matt:' + trim, t = .05, n = o.panes || 1, st = o.style || '';
    if (st === 'logo') { // the O of the logo: a green frame, a quarter of the window wide at the sides and a fifth above and below around glass in the logo's two yellows
      const w = (b - a) / 4, k = (h - s) / 5, G = 'paint:' + (paint_ ? paint_.letter : trim), c = [f.at(b - w, h - k, .055), f.at(a + w, h - k, .055), f.at(a + w, s + k, .055), f.at(b - w, s + k, .055)];
      const r = .05; // the outer 5 cm of the frame stay on the wall, so the O still reads when the window stands open
      for (const e of [[a, a + r, s, h], [b - r, b, s, h], [a + r, b - r, h - r, h], [a + r, b - r, s, s + r]]) slab(G, f, ...e, -.035, .12);
      grp = 'sash'; sash = { at: f.at((a + b) / 2, h - r, -.035), size: b - a - 2 * r }; // frame and glass are one piece that hangs from its top edge and swings out
      for (const e of [[a + r, a + w, s + r, h - r], [b - w, b - r, s + r, h - r], [a + w, b - w, h - k, h - r], [a + w, b - w, s + r, s + k]]) slab(G, f, ...e, -.035, .075);
      buf('lit:#f6bd3a').pos.push(...c[0], ...c[3], ...c[1]); buf('lit:#e8952b').pos.push(...c[1], ...c[3], ...c[2]); grp = 'base'; return;
    }
    const jam = o.type === 'open' ? paint({ set: 'cedar_clad' }) : trim;
    for (const e of [[a, a + t, s, h], [b - t, b, s, h], [a, b, h - t, h]]) slab('matt:' + jam, f, ...e, -.012, .12);
    if (o.sill || o.type !== 'open') slab('matt:' + jam, f, a, b, s, s + (o.sill ? t : .025), -.012, .12);
    if (o.type === 'open') return;
    if (o.type === 'door') {
      const glass = st.includes('glass');
      if (!glass) slab('matt:' + trim, f, a + t, b - t, s + .02, h - t, .04, .085);
      else { slab('glass', f, a + .13, b - .13, s + .13, h - .13, .06, .07); for (const e of [[a + t, a + .13, s, h - t], [b - .13, b - t, s, h - t], [a + t, b - t, s + .02, s + .13], [a + t, b - t, h - .15, h - t]]) slab(F, f, ...e, .04, .085); }
      slab('metal:#c9b88f', f, b - .12, b - .09, s + .95, s + 1.1, .005, .04); return;
    }
    if (st === 'slide') { // glass leaves on rails outside the wall: open, they stand one over the other beside the opening (`stack`: at its low or its high end). Drawn shut; south and north walls only
      const id = 'end' + ends.length, z = f.at(0, 0, 0)[2], out = o.side === 'north' ? -1 : 1, Z = (a, b) => out > 0 ? [z + a, z + b] : [z - b, z - a], bx = (m, x0, x1, y0, y1, d0, d1) => { const [p, q] = Z(d0, d1); box(m, [x0, y0, p], [x1, y1, q]); }, // d: how far outside the wall
        dir = o.stack === 'low' ? -1 : 1, step = (b - a) / n, over = .035, lo = s + .01, hi = h + .02, e0 = dir < 0 ? a - step - over : a, e1 = dir < 0 ? b : b + step + over, deep = .03 + n * .05;
      ends.push({ id, at: [(a + b) / 2, (s + h) / 2, z + .1 * out], size: [b - a, h - s] });
      bx(F, e0, e1, s - .06, s, 0, deep); bx(F, e0, e1, h - .01, h + .08, 0, deep); // the lower and the upper rail
      bx(F, a, b, s - .02, s + .004, -.1, 0);
      for (let i = 0; i < n; i++) { // leaf 0 is the one beside the stack and moves least
        const x0 = dir < 0 ? a + i * step - over : b - (i + 1) * step, x1 = x0 + step + over, di = .03 + i * .05, q = .045;
        grp = id + 'leaf' + i; hinges.push({ id: grp, end: id, at: [0, 0, 0], slide: dir * (i + 1) * step });
        for (const e of [[x0, x0 + q, lo, hi], [x1 - q, x1, lo, hi], [x0, x1, hi - .06, hi], [x0, x1, lo, lo + .08]]) bx(F, ...e, di, di + .036);
        bx('glass', x0 + q, x1 - q, lo + .08, hi - .06, di + .014, di + .022);
      }
      grp = 'base'; return;
    }
    if (st.includes('louvre')) { for (let i = 1; i < n; i++) { const u = a + (b - a) * i / n; slab(F, f, u - .025, u + .025, s, h, .02, .1); } const k = Math.max(3, Math.round((h - s - .1) / .11)); for (let i = 0; i < k; i++) { const v = s + t + (h - s - 2 * t) * (i + .5) / k, p = f.at(a + t, v - .028, .02), q = f.at(b - t, v - .028, .02), r = f.at(b - t, v + .028, .1), w = f.at(a + t, v + .028, .1); quad('slat', p, q, r, w); } return; }
    for (let i = 1; i < n; i++) { const u = a + (b - a) * i / n; slab(F, f, u - .025, u + .025, s, h, .02, .09); }
    slab('glass', f, a + t, b - t, s + .03, h - t, .055, .065);
  }

  thinna(D.thinna, boxes, buf, box);
  jali(D.jali, box, quad, trim);

  // inside walls
  for (const p of D.partitions || []) {
    const c = boxes[p.c], y = c.y + FLOOR, alongX = Math.abs(p.from[1] - p.to[1]) < .001, t = (p.t || .09) / 2, k = alongX ? p.from[1] : p.from[0];
    let [a, b] = alongX ? [p.from[0], p.to[0]] : [p.from[1], p.to[1]]; const lo = alongX ? c.x + IN : c.z + IN, hi = alongX ? c.x1 - IN : c.z1 - IN; a = Math.max(a, lo); b = Math.min(b, hi);
    const B = (m, u0, u1, v0, v1, w) => alongX ? box(m, [u0, v0, k - w], [u1, v1, k + w]) : box(m, [k - w, v0, u0], [k + w, v1, u1]);
    for (const q of pieces(a, b, y, y + (p.h || CEIL - FLOOR), (p.openings || []).map(o => [o.span[0], o.span[1], y + (o.sill || 0), y + (o.head || 2.1)]))) B('matt:' + paint(P.wall, '#f2eee4'), ...q, t);
    for (const o of p.openings || []) { const [u0, u1] = o.span, h = y + (o.head || 2.1);
      if (o.type === 'fixed' || o.type === 'glass' || o.type === 'slider') { B('glass', u0 + .06, u1 - .06, y + .06, h - .06, .006); for (const e of [[u0, u0 + .06, y, h], [u1 - .06, u1, y, h], [u0, u1, h - .06, h], [u0, u1, y, y + .06]]) B('matt:' + trim, ...e, .04); }
      else if (o.type === 'door') { const hx = o.hinge === 'b' ? u1 : u0, dir = (o.swing || 1), w = u1 - u0; const at = alongX ? [hx - .02, y + .01, k + (dir > 0 ? 0 : -w)] : [k + (dir > 0 ? 0 : -w), y + .01, hx - .02]; box('matt:#d8cdb8', at, alongX ? [hx + .02, h - .02, at[2] + w] : [at[0] + w, h - .02, hx + .02]); } }
  }

  // floors and room names
  for (const r of D.rooms) {
    const lvl = levelOf(r); labels.push({ name: r.name, at: [(r.rect[0] + r.rect[2]) / 2, lvl + .1, (r.rect[1] + r.rect[3]) / 2], up: r.type === 'roofdeck', size: (r.rect[2] - r.rect[0]) * (r.rect[3] - r.rect[1]) });
    if (r.outdoor) continue; const c = boxes[r.c];
    const fl = r.floor || P.floor, fx = [c.x + IN, c.z + IN, c.x1 - IN, c.z1 - IN];
    box(fl && fl.set === 'terracotta' ? tiled(fl.tint, ...fx, .3) : 'matt:' + paint(r.floor, paint(P.floor, '#c39a6b')), [Math.max(r.rect[0], c.x + IN), lvl - .015, Math.max(r.rect[1], c.z + IN)], [Math.min(r.rect[2], c.x1 - IN), lvl, Math.min(r.rect[3], c.z1 - IN)]);
  }
  function levelOf(r) {
    if (!r.outdoor) return boxes[r.c].y + FLOOR;
    const d = (D.decks || []).find(d => !!d.on_roof === (r.type === 'roofdeck') && d.rect[0] < r.rect[2] && d.rect[2] > r.rect[0] && d.rect[1] < r.rect[3] && d.rect[3] > r.rect[1]); return d ? d.y : 0;
  }

  for (const d of D.decks || []) {
    const [x0, z0, x1, z1] = d.rect; if (d.on_roof) grp = 'roof';
    const m = 'matt:' + paint({ set: d.set || 'wood_deck', tint: d.wood }, '#a87b4f'), alongZ = d.boards === 'z', n = Math.round((alongZ ? x1 - x0 : z1 - z0) / .145), w = (alongZ ? x1 - x0 : z1 - z0) / n;
    if (d.finish === 'polished' || d.finish === 'tiles') box(d.finish === 'tiles' ? tiled(d.tint, x0, z0, x1, z1, .3) : 'polish:' + d.tint, [x0, d.y - .06, z0], [x1, d.y, z1]); // one smooth floor in place of boards
    else for (let i = 0; i < n; i++) alongZ ? box(m, [x0 + i * w + .003, d.y - .03, z0], [x0 + (i + 1) * w - .003, d.y, z1]) : box(m, [x0, d.y - .03, z0 + i * w + .003], [x1, d.y, z0 + (i + 1) * w - .003]);
    box('matt:#7a5a3a', [x0 + .02, d.y - (d.on_roof ? .08 : .2), z0 + .02], [x1 - .02, d.y - .032, z1 - .02]);
    if (!d.on_roof) for (let x = x0 + .2; x < x1; x += (x1 - x0 - .4) / Math.max(1, Math.round((x1 - x0) / 2.2)) - .0001) for (let z = z0 + .2; z < z1; z += (z1 - z0 - .4) / Math.max(1, Math.round((z1 - z0) / 2.2)) - .0001) box('matt:#b9b6ae', [x - .08, 0, z - .08], [x + .08, d.y - .2, z + .08]);
    for (const s of d.steps || []) { const k = Math.ceil(d.y / .185), rise = d.y / k; for (let i = 1; i < k; i++) { const v = d.step_top ? d.step_top * (k - i) / (k - 1) : d.y - rise * i, g = .3 * i; if (s === 'south') box(m, [x0, Math.max(0, v - rise), z1 + g - .3], [x1, v, z1 + g]); if (s === 'north') box(m, [x0, Math.max(0, v - rise), z0 - g], [x1, v, z0 - g + .3]); if (s === 'west') box(m, [x0 - g, v - rise, z0], [x0 - g + .3, v, z1]); if (s === 'east') box(m, [x1 + g - .3, v - rise, z0], [x1 + g, v, z1]); } }
    for (const s of d.rail || []) { const X = s === 'north' || s === 'south', k = { north: z0, south: z1, west: x0, east: x1 }[s], [a, b] = X ? [x0, x1] : [z0, z1];
      const gaps = (d.rail_gaps || []).filter(g => Math.abs((X ? g[1] : g[0]) - k) < .5).map(g => [(X ? g[0] : g[1]) - g[2] / 2, (X ? g[0] : g[1]) + g[2] / 2, 0, 9]);
      for (const [u0, u1] of pieces(a, b, 0, 1, gaps)) { const pt = (u, v) => X ? [u, d.y + v, k] : [k, d.y + v, u], R = 'matt:' + trim; if (u1 - u0 < .1) continue; bar(R, pt(u0, 1), pt(u1, 1), .045); for (const v of [.12, .3, .48, .66, .84]) bar(R, pt(u0, v), pt(u1, v), .014); const n = Math.max(1, Math.round((u1 - u0) / 1.4)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; bar(R, pt(u, 0), pt(u, 1), .04); } } }
    grp = 'base';
  }

  // roofs
  for (const r of D.roofs || []) {
    grp = 'roof'; const [x0, z0, x1, z1] = r.rect, m = 'metal:' + (r.tint || COL[r.set] || '#4a4a40'), so = 'matt:' + (r.soffit_tint || COL[r.soffit] || '#a9683c'), g = r.type === 'gable' && r.rise > 0, alongZ = !r.high || r.high === 'north' || r.high === 'south', t = .12;
    const hgt = (x, z) => !g ? r.y : r.y + r.rise * (1 - Math.abs(2 * (alongZ ? (x - x0) / (x1 - x0) : (z - z0) / (z1 - z0)) - 1));
    const planes = !g ? [[[x0, z1], [x1, z1], [x1, z0], [x0, z0], 'south']] : alongZ ? [[[x0, z0], [x0, z1], [(x0 + x1) / 2, z1], [(x0 + x1) / 2, z0], 'west'], [[x1, z1], [x1, z0], [(x0 + x1) / 2, z0], [(x0 + x1) / 2, z1], 'east']] : [[[x0, z1], [x1, z1], [x1, (z0 + z1) / 2], [x0, (z0 + z1) / 2], 'south'], [[x1, z0], [x0, z0], [x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2], 'north']];
    for (const [a, b, c, d, side] of planes) {
      const U = (p, o) => [p[0], hgt(...p) + o, p[1]], A = U(a, t), B = U(b, t), C = U(c, t), E = U(d, t);
      quad(m, A, B, C, E); quad(so, U(b, 0), U(a, 0), U(d, 0), U(c, 0)); const e = 'matt:' + trim; quad(e, U(a, 0), U(b, 0), B, A); quad(e, U(b, 0), U(c, 0), C, B); quad(e, U(d, 0), U(a, 0), A, E); if (!g) quad(e, U(c, 0), U(d, 0), E, C);
      const mix = (s, v, o) => { const p = i => (1 - v) * ((1 - s) * A[i] + s * B[i]) + v * ((1 - s) * E[i] + s * C[i]); return [p(0), p(1) + o, p(2)]; };
      const wid = Math.hypot(B[0] - A[0], B[2] - A[2]), len = Math.hypot(...E.map((v, i) => v - A[i]));
      if (g) for (let i = 0; i <= Math.round(wid / .45); i++) { const s = i / Math.round(wid / .45); bar(m, mix(s, 0, .015), mix(s, 1, .015), .03); }
      for (const S of r.solar || []) if ((S.side || planes[0][4]) === side) { const R = S.rows || 1, w = 1.15, h = Math.min(1.74, len / R - .1); for (let i = 0; i < S.cols; i++) for (let j = 0; j < R; j++) { const s = (S.z === undefined ? .5 : (S.z - A[2]) / (B[2] - A[2])) + (i - S.cols / 2) * w / wid, v = (S.from_ridge ? 1 - S.from_ridge / len : .5) + (j - R / 2) * h / len, ds = (w - .03) / wid, dv = (h - .03) / len, q = [mix(s, v, .11), mix(s + ds, v, .11), mix(s + ds, v + dv, .11), mix(s, v + dv, .11)]; quad('solar', ...q); const k = q.map(p => [p[0], p[1] - .025, p[2]]); quad('matt:#33383c', k[3], k[2], k[1], k[0]); } }
    }
    // the closed gable ends above the boxes
    if (g && r.walls !== false) for (const c of Object.values(boxes)) if (c.y + H > r.y - .6 && c.y + H < r.y + 1) { const w = 'steel:' + (c.color || P.shell), y = c.y + H; if (alongZ) for (const [z, f] of [[c.z + .02, 1], [c.z1 - .02, 0]]) { const q = [[c.x, y, z], [c.x1, y, z], [c.x1, hgt(c.x1, z), z], [c.x, hgt(c.x, z), z]]; f ? quad(w, q[1], q[0], q[3], q[2]) : quad(w, ...q); } if (alongZ) for (const [x, f] of [[c.x + .02, 0], [c.x1 - .02, 1]]) { const q = [[x, y, c.z], [x, y, c.z1], [x, hgt(x, 0), c.z1], [x, hgt(x, 0), c.z]]; f ? quad(w, q[1], q[0], q[3], q[2]) : quad(w, ...q); } }
    for (const [x, z, y] of r.posts || []) bar('matt:#24272a', [x, y, z], [x, hgt(x, z), z], .09);
    grp = 'base';
  }

  // furniture, as plain shapes at real sizes: [back at 0, front towards +z] for things on a wall, else centred
  const tint = (m, k, d) => { const p = Object.keys(T).filter(p => m.startsWith(p)).sort((a, b) => b.length - a.length)[0]; return 'matt:' + ((p && T[p][k]) || d); };
  const num = (m, d) => { const n = /_(\d+)(?:x(\d+))?/.exec(m); return n ? [n[1] / 100, (n[2] || 0) / 100] : [d, 0]; };
  for (const it of D.items) {
    const m = it.m, room = it.on && it.on !== 'ground' ? D.rooms.find(r => r.id === it.on) : it.on ? null : D.rooms.find(r => it.p[0] >= r.rect[0] && it.p[0] <= r.rect[2] && it.p[2] >= r.rect[1] && it.p[2] <= r.rect[3]);
    if (room && room.type === 'roofdeck') grp = 'roof';
    const o = { x: it.p[0], y: (room ? levelOf(room) : 0) + it.p[1], z: it.p[2], r: it.r || 0 }, s = it.s || [1, 1, 1];
    const b = (mat, x0, y0, z0, x1, y1, z1) => box(mat, [x0 * s[0], y0 * s[1], z0 * s[2]], [x1 * s[0], y1 * s[1], z1 * s[2]], o);
    const legs = (mat, w, d, h, t = .04) => { for (const x of [-w / 2 + t, w / 2 - t]) for (const z of [-d / 2 + t, d / 2 - t]) b(mat, x - t / 2, 0, z - t / 2, x + t / 2, h, z + t / 2); };
    const A = tint(m, 'a', '#8a7a66'), B = tint(m, 'b', '#e9e3d5'), C = tint(m, 'c', '#7f9fa5'), wood = 'matt:#b08658', dark = 'matt:#2c2e2f', white = 'matt:#f4f3ef', green = 'leaf'; const [n0, n1] = num(m, 1);
    if (/^bed_/.test(m)) { const w = /queen/.test(m) ? 1.56 : /king/.test(m) ? 1.9 : 1.42, l = 2.06; b(wood, -w / 2, .1, -l / 2, w / 2, .3, l / 2); b(B, -w / 2 + .02, .3, -l / 2 + .05, w / 2 - .02, .5, l / 2 - .02); b(C, -w / 2, .32, -.25, w / 2, .53, l / 2); b(wood, -w / 2, .1, -l / 2 - .04, w / 2, 1.0, -l / 2); for (const x of [-w / 4, w / 4]) b(white, x - .3, .5, -l / 2 + .08, x + .3, .63, -l / 2 + .48); }
    else if (/^sofa_out/.test(m)) { const w = n0; b(wood, -w / 2, .1, -.38, w / 2, .26, .38); b(C, -w / 2 + .06, .26, -.3, w / 2 - .06, .43, .36); b(C, -w / 2 + .06, .43, -.38, w / 2 - .06, .78, -.22); for (const x of [-w / 2, w / 2 - .06]) b(wood, x, 0, -.38, x + .06, .58, .38); }
    else if (/^sofa_/.test(m)) { const w = n0; b(A, -w / 2, .1, -.44, w / 2, .4, .44); b(A, -w / 2, .4, -.44, w / 2, .8, -.22); for (const x of [-w / 2, w / 2 - .16]) b(A, x, .1, -.44, x + .16, .6, .44); b(B, -w / 2 + .17, .4, -.22, -.01, .49, .42); b(B, .01, .4, -.22, w / 2 - .17, .49, .42); }
    else if (/^(armchair|lounge_chair|adirondack)/.test(m)) { const f = /out|adir/.test(m) ? wood : A, c = /out/.test(m) ? B : f; b(f, -.36, .12, -.36, .36, .3, .36); b(c, -.28, .3, -.28, .28, .42, .36); b(c, -.3, .42, -.38, .3, .88, -.24); for (const x of [-.37, .3]) b(f, x, 0, -.36, x + .07, .58, .36); }
    else if (/^(dining_chair|office_chair)/.test(m)) { b(/_c$/.test(m) ? A : wood, -.21, .42, -.21, .21, .46, .21); b(/_c$/.test(m) ? A : wood, -.21, .46, -.21, .21, .84, -.17); legs(dark, .42, .42, .42, .035); }
    else if (/^dining_set_out/.test(m)) { b(wood, -.75, .7, -.42, .75, .74, .42); legs(wood, 1.4, .76, .7, .06); for (const z of [-.72, .72]) for (const x of [-.36, .36]) { b(wood, x - .21, .42, z - .21, x + .21, .46, z + .21); b(wood, x - .21, .46, z > 0 ? z + .17 : z - .21, x + .21, .84, z > 0 ? z + .21 : z - .17); for (const q of [-.18, .18]) for (const v of [-.18, .18]) b(wood, x + q - .02, 0, z + v - .02, x + q + .02, .42, z + v + .02); } }
    else if (/^(dining_table|coffee_table|desk_|side_table|nightstand|console)/.test(m)) { const low = /coffee/.test(m), sm = /side|night/.test(m), h = low ? .38 : sm ? .48 : .74, w = low ? 1 : sm ? .42 : n0, d = low ? .55 : sm ? .38 : /desk/.test(m) ? .58 : .8; b(sm ? A : wood, -w / 2, h - .04, -d / 2, w / 2, h, d / 2); legs(sm ? A : wood, w, d, h - .04, .05); if (/night/.test(m)) b(A, -.2, .2, -.18, .2, .44, .18); }
    else if (/^bench/.test(m)) { const w = n0 || 1.4; b(wood, -w / 2, .4, -.17, w / 2, .45, .17); legs(wood, w, .32, .4, .06); if (m === 'bench_out') b(wood, -w / 2, .45, -.18, w / 2, .8, -.14); }
    else if (/^shoe_bench/.test(m)) { b(wood, -.45, 0, -.17, .45, .46, .17); }
    else if (/^k_hood/.test(m)) { b('metal:#c4c8ca', -.3, 0, 0, .3, .08, .48); b('metal:#c4c8ca', -.13, .08, 0, .13, .95, .26); }
    else if (/^k_wall/.test(m)) b(A, -n0 / 2, 0, 0, n0 / 2, .72, .34);
    else if (/^k_(fridge|tall)/.test(m)) { const f = /fridge/.test(m); b(f ? 'metal:#d5d8d9' : A, -.3, 0, 0, .3, f ? 1.86 : 2.2, .62); b(dark, -.3, f ? 1.2 : 1.35, .62, .3, f ? 1.21 : 1.36, .624); }
    else if (/^k_/.test(m)) { b(dark, -n0 / 2, 0, .05, n0 / 2, .1, .54); b(A, -n0 / 2 + .004, .1, 0, n0 / 2 - .004, .87, .6); b(B, -n0 / 2, .87, 0, n0 / 2, .91, .63); if (/oven/.test(m)) { b(dark, -.27, .3, .6, .27, .78, .61); b(dark, -.28, .91, .06, .28, .916, .56); } if (/sink/.test(m)) { b('metal:#aeb4b6', -.3, .905, .12, .3, .913, .5); b('metal:#aeb4b6', -.015, .91, .06, .015, 1.18, .09); b('metal:#aeb4b6', -.015, 1.16, .06, .015, 1.18, .28); } }
    else if (/^(closet|wardrobe|pantry)/.test(m)) { const w = n0, d = /pantry/.test(m) ? .4 : .56, k = Math.max(1, Math.round(w / .5)); if (/open/.test(m)) { b(A, -w / 2, 0, 0, w / 2, 2.3, .03); for (const x of [-w / 2, w / 2 - .03]) b(A, x, 0, 0, x + .03, 2.3, d); for (const y of [.05, .35, 1.85, 2.27]) b(A, -w / 2, y, 0, w / 2, y + .03, d); b(C, -w / 2 + .1, .75, .1, w / 2 - .12, 1.75, .45); } else { b(A, -w / 2, 0, 0, w / 2, 2.3, d); for (let i = 1; i < k; i++) b(dark, -w / 2 + w * i / k - .003, .08, d, -w / 2 + w * i / k + .003, 2.28, d + .003); for (let i = 0; i < k; i++) b(C, -w / 2 + w * (i + .85) / k, 1, d, -w / 2 + w * (i + .85) / k + .02, 1.25, d + .025); } }
    else if (/^shoe_cab/.test(m)) b(A, -n0 / 2, 0, 0, n0 / 2, 1.0, .2);
    else if (/^washer/.test(m)) { const k = /stack/.test(m) ? 2 : 1; for (let i = 0; i < k; i++) { b(white, -.3, i * .85, 0, .3, i * .85 + .845, .6); b(dark, -.17, i * .85 + .25, .6, .17, i * .85 + .6, .615); } }
    else if (/^shower_\d/.test(m)) { b(white, -n0 / 2, 0, 0, n0 / 2, .05, n1 || .8); b('glass', -n0 / 2, .05, (n1 || .8) - .01, n0 / 2, 2, n1 || .8); b('metal:#c4c8ca', -.02, 1.0, 0, .02, 2.1, .04); b('metal:#c4c8ca', -.1, 2.08, .05, .1, 2.1, .3); }
    else if (/^toilet_wall/.test(m)) { b(white, -.18, .18, 0, .18, .42, .54); b(white, -.12, .95, 0, .12, 1.1, .015); }
    else if (/^(vanity|basin)/.test(m)) { const w = n0; b(/vanity/.test(m) ? A : white, -w / 2, .4, 0, w / 2, .82, /vanity/.test(m) ? .46 : .3); b(white, -w / 2, .82, 0, w / 2, .88, /vanity/.test(m) ? .48 : .32); b('metal:#aeb4b6', -.015, .88, .05, .015, 1.05, .08); b('metal:#aeb4b6', -.015, 1.03, .05, .015, 1.05, .2); }
    else if (/^mirror/.test(m)) { const w = n0 === 1 ? .55 : n0; b('mirror', -w / 2, 0, 0, w / 2, /rect/.test(m) ? .8 : /arch/.test(m) ? 1 : w, .02); }
    else if (/^stove/.test(m)) { const h = /tall/.test(m) ? 1.15 : .72; b(dark, -.23, .1, -.2, .23, h, .2); b('fire', -.15, .3, .2, .15, h - .18, .206); b(dark, -.07, h, -.07, .07, 2.5, .07); grp = 'roof'; b(dark, -.09, 2.5, -.09, .09, 4.0 + (g0() ? .9 : 0), .09); grp = room && room.type === 'roofdeck' ? 'roof' : 'base'; }
    else if (/^hearth/.test(m)) b(dark, -.45, 0, -.45, .45, .012, .45);
    else if (/^rug_round/.test(m)) b(B, -.75, .002, -.75, .75, .014, .75);
    else if (/^rug_/.test(m)) { const [w, d] = [n0, n1]; b(A, -w / 2, .002, -d / 2, w / 2, .014, d / 2); b(B, -w / 2 + .1, .014, -d / 2 + .1, w / 2 - .1, .017, d / 2 - .1); }
    else if (/^tv_/.test(m)) b(dark, -.48, 0, 0, .48, .56, .05);
    else if (/^art_/.test(m)) { b(wood, -.3, 0, 0, .3, .75, .02); b(C, -.26, .04, .02, .26, .71, .025); }
    else if (/^plant_(tall|mid)|^pots_group/.test(m)) { const h = /tall/.test(m) ? 1.7 : 1; b('matt:#b5694a', -.17, 0, -.17, .17, .34, .17); for (let i = 0; i < 9; i++) { const q = i * 2.4, rr = .1 + (i % 3) * .08, y = .4 + (h - .6) * (i / 9); b(green, Math.cos(q) * rr - .13, y, Math.sin(q) * rr - .13, Math.cos(q) * rr + .13, y + .22, Math.sin(q) * rr + .13); } }
    else if (/^planter/.test(m)) { const w = /120|herb/.test(m) ? 1.2 : .45; b('matt:#b5694a', -w / 2, 0, -.2, w / 2, .4, .2); for (let i = 0; i < w * 6; i++) { const x = -w / 2 + .1 + i / 6; b(green, x - .1, .38, -.14 + (i % 2) * .06, x + .08, .62 + (i % 3) * .08, .1 + (i % 2) * .05); } }
    else if (/^plant_small/.test(m)) { b('matt:#b5694a', -.06, 0, -.06, .06, .11, .06); b(green, -.09, .1, -.09, .09, .26, .09); }
    else if (/^floor_lamp/.test(m)) { b(dark, -.14, 0, -.14, .14, .02, .14); b(dark, -.012, 0, -.012, .012, 1.4, .012); b('lamp', -.17, 1.3, -.17, .17, 1.56, .17); }
    else if (/^table_lamp/.test(m)) { b(A, -.04, 0, -.04, .04, .22, .04); b('lamp', -.11, .2, -.11, .11, .38, .11); }
    else if (/^pendant/.test(m)) { const w = /120/.test(m) ? 1.2 : .34; b(dark, -.006, 1.75, -.006, .006, 2.5, .006); b('lamp', -w / 2, 1.62, -.06, w / 2, 1.75, .06); }
    else if (/^curtain/.test(m)) { const w = n0; for (const [a, c] of /pair/.test(m) ? [[-w / 2, -w / 2 + .35], [w / 2 - .35, w / 2]] : [[-w / 2, w / 2]]) b(A, a, -2.3, .03, c, 0, .09); }
    else if (/^stair_spiral/.test(m)) { const h = 2.9, k = 15; b(dark, -.05, 0, -.05, .05, h + 1, .05); for (let i = 1; i <= k; i++) { const q = -Math.PI / 2 - (k - i) * .42, y = h * i / k; const c = Math.cos(q), z = Math.sin(q), px = -z, pz = c, t = (r, w) => [r * c + px * w, r * z + pz * w]; const R = o.r * Math.PI / 180, X = ([x, v]) => [o.x + x * Math.cos(R) + v * Math.sin(R), o.y + y, o.z - x * Math.sin(R) + v * Math.cos(R)]; const p = [X(t(.05, -.04)), X(t(.05, .04)), X(t(.74, .17)), X(t(.74, -.17))]; quad(dark, ...p); quad(dark, ...[...p].reverse()); const e = X(t(.72, 0)); bar(dark, e, [e[0], e[1] + .95, e[2]], .02); } }
    else if (/^pergola/.test(m)) { for (const x of [-1.45, 1.37]) for (const z of [-1.15, 1.07]) b(wood, x, 0, z, x + .08, 2.3, z + .08); for (let i = 0; i <= 10; i++) b(wood, -1.5 + i * .29, 2.3, -1.2, -1.44 + i * .29, 2.4, 1.2); }
    else if (/^umbrella_out/.test(m)) { b(wood, -.025, 0, -.025, .025, 2.4, .025); for (let i = 0; i < 4; i++) b('matt:#efe8d8', -1.2 + i * .3, 2 + i * .1, -1.2 + i * .3, 1.2 - i * .3, 2.1 + i * .1, 1.2 - i * .3); }
    else if (/^sun_lounger/.test(m)) { b(wood, -.33, .2, -.95, .33, .28, .95); b(B, -.3, .28, -.4, .3, .36, .92); b(B, -.3, .3, -.92, .3, .62, -.78); }
    else if (/^string_lights/.test(m)) for (let i = 0; i <= 10; i++) { const x = -2 + i * .4; b('lamp', x - .03, -.22 + Math.abs(i - 5) * .035, -.03, x + .03, -.14 + Math.abs(i - 5) * .035, .03); }
    else if (/^firewood/.test(m)) b('matt:#8a6845', -1, .1, -.22, 1, 1.2, .22);
    else if (/^heat_pump/.test(m)) b(white, -.45, .1, 0, .45, .75, .32);
    else if (/^rain_barrel/.test(m)) b('matt:#3f5b52', -.28, 0, -.28, .28, .95, .28);
    else if (/^bbq/.test(m)) { b(dark, -.6, .1, -.25, .6, .85, .25); b('metal:#9aa0a3', -.38, .85, -.25, .38, 1.1, .25); }
    else if (/^(coat_hooks|towel_hooks)/.test(m)) { b(wood, -.4, .7, 0, .4, .78, .02); b(C, -.3, 0, .02, -.12, .7, .1); }
    grp = 'base';
  }
  function g0() { return (D.roofs || []).some(r => r.type === 'gable'); }
  return { parts: Object.values(parts), labels, sash, ends, hinges, boxes: Object.values(boxes) };
}
if (typeof module !== 'undefined') module.exports = { build }; else root.buildHouse = build;
})(this);
