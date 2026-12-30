"use strict";
/* Every picture in the game is drawn here, pixel by pixel, with a small palette. */
const Art = (() => {
  const hex = s => parseInt(s.slice(1), 16), R = (...a) => a.map(hex);
  const C = {
    ink: hex("#2a1c33"), grass: R("#3d7a44", "#4f9447", "#67ad4c", "#80c153", "#a0d361", "#c3e478"), leaf: R("#1c4240", "#265c45", "#357a48", "#52994a", "#7dba50", "#b4d963"),
    pine: R("#16353f", "#1d4d4a", "#2a6a52", "#3f8a5a", "#69ab62"), rose: R("#7a2c56", "#b0436c", "#dc6d86", "#f39ea4", "#fdd0c4"), wood: R("#43262a", "#643a30", "#8a5637", "#b27a43", "#d5a35a", "#efcb82"),
    red: R("#5a1f35", "#86293a", "#b23c3e", "#d25a48", "#e98660"), blue: R("#24305c", "#304c86", "#4273ab", "#639fc8", "#97cbdc", "#cdeceb"), stone: R("#443f58", "#625f78", "#8a8898", "#b2b1b6", "#d8d6cf", "#f1efe2"),
    cream: R("#a87c62", "#cfa67d", "#eacb9a", "#f7e4bd", "#fff5da"), dirt: R("#6f4634", "#946241", "#b58253", "#cfa06a", "#e3bd86"), soil: R("#432a2f", "#5b3a35", "#75503f", "#8f684c"),
    water: R("#255d92", "#3480b3", "#4fa6cd", "#80cfe0", "#d2f4ef"), white: R("#7f7a9c", "#aeabc4", "#d5d4de", "#f2f0ee", "#ffffff"), black: R("#1f1a2e", "#322b45", "#4a4260", "#6a6180"),
    skin: R("#a85c4b", "#d98f6c", "#f3bd92", "#fcd9b2"), pink: R("#b0566b", "#de8390", "#f5b3b0"), gold: R("#8a4a24", "#c47a2c", "#eeaf3c", "#fbdb62", "#fff3a8"), brown: R("#3b2230", "#5b3338", "#824c40", "#a86c4c", "#cb9562", "#e8c08a"),
    straw: R("#8c5a2e", "#bd8638", "#e2b44e", "#f6d874", "#fdf0a8"), orange: R("#8f3a26", "#cc5a28", "#f08a35", "#fbb857"), purple: R("#3a2a66", "#5c4596", "#8a6cc4", "#bb9ee4"), hair: R("#241a2c", "#3d2836", "#5c3b40"),
  };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, reseed = n => { seed = n * 7919 % 2147483646 + 1; };
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, tone = (r, t) => r[clamp(Math.floor(t * r.length), 0, r.length - 1)];
  const mix = (a, b, t) => { const f = s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return f(16) | f(8) | f(0); };
  class S {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Int32Array(w * h).fill(-1); }
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
    get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : -1; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
    line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t, c); return this; }
    // ball or egg with light from the top left
    blob(cx, cy, rx, ry, r, o = {}) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry, q = nx * nx + ny * ny; if (q > 1) continue;
        const l = -.42 * nx - .62 * ny + .5 * Math.sqrt(1 - q); this.set(x, y, tone(r, (o.base ?? .42) + l * (o.k ?? .5)));
      } return this;
    }
    // soft box: body of an animal
    box(x, y, w, h, rad, r, o = {}) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const dx = Math.max(rad - i - .5, i + .5 - (w - rad), 0), dy = Math.max(rad - j - .5, j + .5 - (h - rad), 0); if (dx * dx + dy * dy > rad * rad) continue;
        const t = (o.base ?? .95) - (j / h) * (o.k ?? .62) - (i / w) * .14; this.set(x + i, y + j, tone(r, t));
      } return this;
    }
    art(x, y, rows, map) { rows.forEach((row, j) => [...row].forEach((c, i) => { if (map[c] !== undefined) this.set(x + i, y + j, map[c]); })); return this; }
    put(s, x, y, flip) { for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.d[j * s.w + i]; if (c >= 0) this.set(x + (flip ? s.w - 1 - i : i), y + j, c); } return this; }
    flip() { return new S(this.w, this.h).put(this, 0, 0, true); }
    outline(k = .72, ink = C.ink) {
      const o = new S(this.w + 2, this.h + 2); o.put(this, 1, 1);
      for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { if (this.get(x - 1, y - 1) >= 0) continue; for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const c = this.get(x - 1 + a, y - 1 + b); if (c >= 0) { o.d[y * o.w + x] = mix(c, ink, k); break; } } }
      return o;
    }
  }

  /* ---------- plants ---------- */
  function crown(s, list, ramp, top, bottom) {
    // lower leaves first, higher leaves on top of them
    list.sort((a, b) => b.y - a.y);
    for (const c of list) {
      const ph = rnd() * 6.28, n = 5 + (rnd() * 3 | 0);
      for (let y = Math.floor(c.y - c.r - 2); y <= c.y + c.r + 2; y++) for (let x = Math.floor(c.x - c.r - 2); x <= c.x + c.r + 2; x++) {
        const dx = x + .5 - c.x, dy = y + .5 - c.y, a = Math.atan2(dy, dx), rr = c.r * (1 + .10 * Math.sin(a * n + ph)), q = Math.hypot(dx, dy * 1.12) / rr; if (q > 1) continue;
        const l = (-.45 * dx - .75 * dy) / rr, hgt = 1 - (y - top) / (bottom - top), j = (hash(x >> 1, y) - .5) * .16; s.set(x, y, tone(ramp, .30 + l * .30 + hgt * .30 + j - (q > .86 && dy > 0 ? .14 : 0)));
      }
      for (let i = 0; i < c.r * 1.3; i++) { const a = -2.2 + (rnd() - .5) * 2.2, q = rnd() * .8 * c.r, x = Math.round(c.x + Math.cos(a) * q), y = Math.round(c.y + Math.sin(a) * q), k = s.get(x, y), n2 = ramp.indexOf(k); if (n2 >= 0 && n2 < ramp.length - 1) { s.set(x, y, ramp[n2 + 1]); s.set(x + 1, y, ramp[n2 + 1]); if (rnd() > .5) s.set(x + 1, y + 1, ramp[n2 + 1]); } }
    }
  }
  function trunk(s, cx, y0, y1, w, r = C.wood) { for (let y = y0; y < y1; y++) { const f = (y - y0) / (y1 - y0), ww = w + (f > .75 ? (f - .75) * 4 * w * .35 : 0); for (let x = -ww; x < ww; x++) { const t = .62 - (x / ww) * .34 + (hash(Math.round(cx + x), y >> 2) - .5) * .28; s.set(cx + x, y, tone(r, t * .8)); } } }
  function tree(n, kind = "leaf") {
    reseed(n + 3); const s = new S(46, 56), r = kind === "blossom" ? C.rose : C.leaf; trunk(s, 23, 36, 54, 3); const l = [];
    for (const [x, y, q] of [[23, 13, 9], [13, 20, 9], [33, 20, 9], [23, 24, 11], [11, 29, 8], [35, 30, 8], [23, 34, 9]]) l.push({ x: x + (rnd() - .5) * 3, y: y + (rnd() - .5) * 3, r: q + rnd() });
    crown(s, l, r, 3, 44); if (kind === "apple") for (const [x, y] of [[14, 22], [27, 15], [34, 29], [21, 32], [12, 32]]) { s.blob(x, y, 2.4, 2.4, C.red); s.set(x - 1, y - 1, C.red[4]); }
    return s.outline();
  }
  function pine(n) {
    reseed(n + 40); const s = new S(34, 54); trunk(s, 17, 44, 53, 2.4);
    for (const [y0, h, w] of [[26, 20, 15], [14, 19, 12], [2, 18, 8.5]]) for (let y = 0; y < h; y++) { const ww = (y / h) * w * (1 - .18 * ((y % 6) / 6)) + 1; for (let x = -ww; x <= ww; x++) { if (y > h - 3 && (Math.round(x + 40) % 4) < y - h + 3) continue; s.set(17 + x, y0 + y, tone(C.pine, .62 - (x / w) * .30 - (y / h) * .26 + (hash(17 + Math.round(x) >> 1, y0 + y) - .5) * .30)); } }
    return s.outline();
  }
  function bush(n, berry) { reseed(n + 90); const s = new S(24, 18), l = []; for (const [x, y, r] of [[7, 10, 6], [16, 10, 6], [12, 7, 6.5]]) l.push({ x, y: y + rnd(), r }); crown(s, l, C.leaf, 0, 18); if (berry) for (const [x, y] of [[6, 9], [12, 6], [17, 11], [11, 12]]) s.set(x, y, C[berry][3]).set(x + 1, y, C[berry][2]).set(x, y + 1, C[berry][2]); return s.outline(); }

  /* ---------- building blocks ---------- */
  // rows of rounded tiles inside a shape given by its left and right edge
  function shingles(s, y0, y1, L, Rr, ramp, o = {}) {
    const th = o.th || 5, tw = o.tw || 7;
    for (let y = y0; y < y1; y++) { const row = Math.floor((y - y0) / th), f = (y - y0) % th; for (let x = Math.ceil(L(y)); x < Rr(y); x++) {
      const u = x + (row % 2 ? tw / 2 | 0 : 0), i = ((u % tw) + tw) % tw, col = Math.floor(u / tw); let t = .60 + (hash(col, row + (o.n || 0)) - .5) * .20 - (f / th) * .10 + (o.light ? o.light(x, y) : 0);
      if (f === 0) t += .16; if (f === th - 1) t -= i === 0 || i === tw - 1 ? .42 : .20; else if (i === tw - 1 && f > 1) t -= .24; s.set(x, y, tone(ramp, t)); } }
  }
  function boards(s, x, y, w, h, ramp, o = {}) { const bw = o.bw || 5; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = o.flat ? j : i, b = Math.floor(k / bw), e = k % bw; let t = (o.base ?? .56) + (hash(b, 3 + (o.n || 0)) - .5) * .14; if (e === bw - 1) t -= .24; else if (e === 0) t += .10; if (hash(i, (j + b * 5) >> 2) > .95) t -= .14; if (j < (o.shade ?? 4)) t -= .24; s.set(x + i, y + j, tone(ramp, t)); } }
  function windowPane(s, x, y, w, h, frame = C.wood[4]) { s.rect(x - 1, y - 1, w + 2, h + 2, frame); s.rect(x - 1, y + h, w + 2, 1, C.wood[2]); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.set(x + i, y + j, tone(C.blue, .72 - (i + j) / (w + h) * .4)); s.rect(x + (w >> 1), y, 1, h, frame); s.rect(x, y + (h >> 1), w, 1, frame); s.set(x + 1, y + 1, C.blue[5]); }
  function flowers(s, x, y, w, cols) { for (let i = 0; i < w; i++) { s.set(x + i, y + 2, C.leaf[2 + (i % 2)]); s.set(x + i, y + 1, hash(i, x) > .4 ? C.leaf[3] : C.leaf[4]); if (i % 3 === 1) { const c = C[cols[(i / 3 | 0) % cols.length]]; s.set(x + i, y, c[3]).set(x + i + 1, y, c[2]); } } s.rect(x, y + 3, w, 2, C.wood[3]); s.rect(x, y + 5, w, 1, C.wood[1]); }
  function door(s, x, y, w, h, ramp) { s.rect(x - 1, y - 1, w + 2, h + 1, C.wood[1]); boards(s, x, y, w, h, ramp, { bw: 4, shade: 0, base: .55 }); s.set(x + w - 3, y + (h >> 1), C.gold[3]).set(x + w - 3, y + (h >> 1) + 1, C.gold[1]); }

  function cottage() {
    const s = new S(98, 88), wx = 13, wy = 44, ww = 72, wh = 40;
    for (let j = 0; j < wh; j++) for (let i = 0; i < ww; i++) { let t = .74 - (j < 6 ? .30 : 0) - (i > ww - 5 ? .16 : 0); if (hash((wx + i) >> 2, (wy + j) >> 1) > .90) t -= .10; s.set(wx + i, wy + j, tone(C.cream, t)); }
    for (let i = 0; i < ww; i += 1) for (let j = 0; j < 6; j++) { const b = Math.floor((i + (j > 2 ? 4 : 0)) / 8), e = (i + (j > 2 ? 4 : 0)) % 8; s.set(wx + i, wy + wh - 6 + j, tone(C.stone, .56 + (hash(b, j > 2) - .5) * .3 - (e === 7 || j % 3 === 2 ? .26 : 0))); }
    for (const x of [wx, wx + ww - 4, wx + 24, wx + 44]) for (let j = 0; j < wh - 6; j++) for (let i = 0; i < 3; i++) s.set(x + i, wy + j, tone(C.wood, (j < 6 ? .26 : .5) - i * .10));
    // chimney
    for (let j = 0; j < 24; j++) for (let i = 0; i < 12; i++) { const b = Math.floor((i + ((j >> 2) % 2) * 3) / 6); s.set(68 + i, 4 + j, tone(C.stone, .62 - i * .025 + (hash(b, j >> 2) - .5) * .26 - (j % 4 === 3 ? .2 : 0))); } s.rect(66, 2, 16, 3, C.stone[4]); s.rect(66, 5, 16, 1, C.stone[1]);
    // roof
    shingles(s, 10, 50, y => 20 - (y - 10) * .47, y => 78 + (y - 10) * .47, C.blue, { light: (x, y) => .12 - (y - 10) * .004 - Math.max(0, x - 70) * .010 });
    s.rect(18, 8, 62, 3, C.blue[4]); s.rect(18, 11, 62, 1, C.blue[1]); s.rect(1, 50, 96, 1, C.blue[0]);
    // little roof window
    for (let j = 0; j < 16; j++) for (let i = 0; i < 20; i++) if (j > 7 || Math.abs(i - 9.5) < j * 1.3 + 1) s.set(39 + i, 22 + j, j < 8 && Math.abs(i - 9.5) > j * 1.3 - 1.8 ? C.blue[4] : C.cream[j < 9 ? 2 : 3]); windowPane(s, 45, 30, 8, 7);
    door(s, 41, 60, 14, 23, C.red); s.rect(38, 57, 20, 3, C.wood[3]); s.rect(38, 60, 20, 1, C.wood[1]); s.rect(43, 63, 10, 5, C.gold[2]); s.rect(47, 63, 1, 5, C.red[1]); s.rect(37, 83, 22, 2, C.stone[4]); s.rect(37, 85, 22, 2, C.stone[2]);
    windowPane(s, 20, 57, 14, 11); windowPane(s, 63, 57, 14, 11); flowers(s, 18, 69, 18, ["rose", "gold", "white"]); flowers(s, 61, 69, 18, ["purple", "rose", "gold"]);
    for (const [x, y] of [[14, 48], [15, 52], [14, 57], [16, 61], [14, 66], [15, 71], [17, 54], [14, 76]]) s.blob(x, y, 2.6, 2.4, C.leaf);
    return s.outline();
  }
  function barn() {
    const s = new S(104, 94), L = y => y < 24 ? 52 - (y - 3) * 1.35 : y < 44 ? 23.6 - (y - 24) * .62 : 12, Rt = y => 104 - L(y);
    for (let y = 12; y < 90; y++) for (let x = Math.ceil(L(y)); x < Rt(y); x++) { const b = Math.floor(x / 5), e = x % 5; let t = .60 + (hash(b, 9) - .5) * .12 - (e === 4 ? .22 : 0) + (e === 0 ? .08 : 0) - Math.max(0, x - 80) * .006; if (Math.min(x - L(y), Rt(y) - x) < 9 && y < 50) t -= .22; if (hash(x, y >> 2) > .965) t -= .12; s.set(x, y, tone(C.red, t)); }
    s.rect(12, 86, 80, 4, C.stone[2]); for (let i = 0; i < 80; i++) if (i % 9 === 8) s.rect(12 + i, 86, 1, 4, C.stone[1]); s.rect(12, 86, 80, 1, C.stone[4]);
    // roof edges
    const eave = (x0, y0, x1, y1) => { const n = Math.abs(x1 - x0) + Math.abs(y1 - y0); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let k = 0; k < 9; k++) s.set(x, y + k, k < 1 ? C.stone[5] : k < 5 ? tone(C.stone, .56 - k * .05 - (Math.round(x) % 6 === 0 ? .14 : 0)) : k < 7 ? C.white[3] : k < 8 ? C.white[1] : C.red[0]); } };
    eave(52, 1, 21, 23); eave(52, 1, 83, 23); eave(21, 23, 4, 48); eave(83, 23, 100, 48);
    // hay loft
    s.rect(41, 26, 22, 18, C.white[3]); s.rect(43, 28, 18, 14, C.wood[0]); for (let i = 0; i < 18; i++) { const h = 6 + hash(i, 1) * 3; for (let j = 0; j < h; j++) s.set(43 + i, 41 - j, tone(C.straw, .3 + j * .08 + hash(i, j) * .2)); }
    // sign and doors
    s.rect(30, 48, 44, 2, C.white[3]); s.rect(30, 50, 44, 1, C.white[1]);
    for (const x of [30, 53]) { s.rect(x, 52, 21, 34, C.white[3]); boards(s, x + 2, 54, 17, 30, C.red, { shade: 3, base: .50 }); s.line(x + 2, 54, x + 17, 82, C.white[3], 2); s.line(x + 17, 54, x + 2, 82, C.white[2], 2); s.rect(x, 52, 21, 2, C.white[4]); s.rect(x, 84, 21, 2, C.white[2]); }
    s.rect(51, 52, 2, 34, C.ink); s.rect(49, 68, 2, 5, C.black[2]); s.rect(53, 68, 2, 5, C.black[2]);
    windowPane(s, 17, 60, 9, 10, C.white[3]); windowPane(s, 78, 60, 9, 10, C.white[3]);
    return s.outline();
  }
  function mill() {
    const s = new S(62, 104), L = y => 15 - (y - 30) * .10, Rt = y => 47 + (y - 30) * .10;
    for (let y = 32; y < 100; y++) for (let x = Math.ceil(L(y)); x < Rt(y); x++) { const row = Math.floor(y / 6), i = x + (row % 2) * 5, b = Math.floor(i / 10); let t = .84 - (x - L(y)) / (Rt(y) - L(y)) * .46 + (hash(b, row) - .5) * .10; if (y % 6 === 5) t -= .10; if (((i % 10) + 10) % 10 === 9) t -= .08; if (y < 40) t -= .22; s.set(x, y, tone(C.cream, t)); }
    for (let y = 88; y < 100; y++) for (let x = Math.ceil(L(y)) - 1; x < Rt(y) + 1; x++) { const row = (y - 88) >> 2, i = x + (row % 2) * 3, b = Math.floor(i / 7); s.set(x, y, tone(C.stone, .70 - (x - L(y)) / 40 * .35 + (hash(b, row + 5) - .5) * .22 - (((i % 7) + 7) % 7 === 6 || (y - 88) % 4 === 3 ? .2 : 0))); }
    shingles(s, 8, 36, y => 31 - Math.sqrt(Math.max(0, y - 7)) * 4.1, y => 31 + Math.sqrt(Math.max(0, y - 7)) * 4.1, C.orange.concat(C.straw[3]), { th: 4, tw: 6, light: (x, y) => .08 - (x - 31) * .012 }); s.rect(8, 36, 46, 2, C.wood[4]); s.rect(9, 38, 44, 1, C.wood[1]);
    s.rect(29, 2, 4, 6, C.wood[4]); s.set(31, 1, C.gold[3]);
    windowPane(s, 26, 58, 9, 9); flowers(s, 24, 68, 13, ["rose", "white"]); door(s, 24, 80, 13, 19, C.blue); s.rect(22, 77, 17, 3, C.wood[4]); s.rect(20, 99, 21, 2, C.stone[4]);
    return s.outline();
  }
  function blades(a) { // four sails around the middle
    const n = 78, s = new S(n, n), m = n / 2;
    for (let k = 0; k < 4; k++) { const t = a + k * Math.PI / 2, c = Math.cos(t), d = Math.sin(t); for (let q = 4; q < 36; q += .5) for (let w = -1; w <= 9; w += .5) { const x = m + c * q - d * w, y = m + d * q + c * w; if (w > 0 && q < 9) continue; const edge = w <= 0, bar = w >= 8.5 || q >= 35 || q < 9.6, slat = Math.floor(q) % 6 === 0 || Math.abs(w - 4.5) < .3; s.set(Math.floor(x), Math.floor(y), edge ? C.wood[2] : bar || slat ? C.wood[4] : (Math.floor(q / 6) % 2 ? C.cream[4] : C.cream[3])); } }
    s.blob(m, m, 4, 4, C.wood); s.set(m - 1, m - 1, C.gold[3]); return s.outline(.6);
  }
  function coop() {
    const s = new S(66, 58); for (const x of [10, 30, 52]) s.rect(x, 44, 4, 12, C.wood[1]);
    boards(s, 8, 22, 50, 26, C.wood, { flat: true, bw: 5, base: .66, shade: 6 }); s.rect(8, 46, 50, 2, C.wood[1]); s.rect(8, 22, 2, 26, C.wood[5]); s.rect(56, 22, 2, 26, C.wood[2]);
    shingles(s, 4, 26, y => 14 - (y - 4) * .55, y => 52 + (y - 4) * .55, C.red, { light: (x, y) => .12 - Math.max(0, x - 46) * .012 }); s.rect(12, 2, 42, 3, C.red[4]); s.rect(2, 26, 62, 1, C.red[0]);
    for (let y = 0; y < 15; y++) for (let x = 0; x < 13; x++) if (y > 5 || Math.hypot(x - 6, y - 6) < 6.6) s.set(16 + x, 31 + y, x < 1 || x > 11 || (y < 6 && Math.hypot(x - 6, y - 6) > 5.4) ? C.white[3] : C.black[0]);
    windowPane(s, 39, 32, 11, 8, C.white[3]); for (let i = 0; i < 12; i++) { s.rect(12 - i * .3, 46 + i, 14, 1, i % 3 === 0 ? C.wood[5] : C.wood[3]); } for (let i = 0; i < 10; i++) s.set(40 + i, 41, C.straw[3]).set(39 + i * 1.1, 42, C.straw[2]);
    s.blob(31, 12, 5, 5, C.white); s.rect(29, 10, 1, 1, C.ink); return s.outline();
  }
  function oak() {
    reseed(77); const s = new S(108, 112); trunk(s, 54, 58, 108, 13); for (const d of [-1, 1]) { s.line(54 + d * 8, 66, 54 + d * 27, 50, C.wood[2], 5); s.line(54 + d * 14, 102, 54 + d * 23, 107, C.wood[2], 4); }
    const l = []; for (const [x, y, r] of [[54, 18, 14], [34, 24, 13], [74, 25, 13], [20, 40, 13], [88, 41, 13], [54, 36, 16], [36, 46, 14], [72, 47, 14], [16, 55, 9], [92, 56, 9], [54, 55, 12], [30, 60, 9], [79, 61, 9]]) l.push({ x: x + rnd() * 2, y: y + rnd() * 2, r: r + rnd() }); crown(s, l, C.leaf, 4, 74);
    // round door, window, lantern
    for (let y = 0; y < 24; y++) for (let x = 0; x < 16; x++) { const inn = y > 7 ? Math.min(x, 15 - x) : 8 - Math.hypot(x - 7.5, y - 8); if (inn < 0) continue; s.set(46 + x, 84 + y, inn < 1.6 ? C.wood[4] : tone(C.purple, .62 - ((x >> 2) % 2) * .16)); } s.set(58, 97, C.gold[3]).set(58, 98, C.gold[2]);
    s.blob(54, 75, 5.6, 5.6, C.wood, { base: .8, k: .2 }); s.blob(54, 75, 4, 4, C.gold, { base: .62, k: .3 }); s.rect(54, 71, 1, 8, C.wood[3]); s.rect(50, 75, 8, 1, C.wood[3]);
    // stack of books
    for (const [x, y, w, c] of [[68, 103, 14, "blue"], [69, 100, 12, "red"], [70, 97, 11, "gold"]]) { s.rect(x, y, w, 3, C[c][2]); s.rect(x, y, w, 1, C[c][3]); s.rect(x + w - 2, y + 1, 2, 1, C.cream[3]); }
    return s.outline();
  }
  function lamp() { const s = new S(10, 26); s.rect(4, 8, 2, 17, C.black[2]); s.rect(3, 24, 4, 2, C.black[1]); s.rect(2, 1, 6, 1, C.black[2]); s.rect(2, 2, 6, 6, C.gold[3]); s.rect(4, 3, 2, 3, C.gold[4]); s.rect(1, 8, 8, 1, C.black[2]); s.rect(4, 0, 2, 1, C.black[2]); return s.outline(); }
  function fence(t) { const s = new S(16, 14); if (t !== "v") for (const y of [4, 8]) { s.rect(0, y, 16, 2, C.wood[4]); s.rect(0, y + 2, 16, 1, C.wood[2]); } for (const x of t === "v" ? [6] : [2, 10]) { s.rect(x, 1, 3, 12, C.wood[4]); s.rect(x, 0, 3, 1, C.wood[5]); s.rect(x + 2, 1, 1, 12, C.wood[2]); s.rect(x, 12, 3, 1, C.wood[1]); } return s.outline(.75); }
  function board() { const s = new S(30, 28); s.rect(4, 14, 3, 13, C.wood[2]); s.rect(23, 14, 3, 13, C.wood[2]); s.rect(1, 3, 28, 16, C.wood[3]); s.rect(1, 3, 28, 1, C.wood[5]); s.rect(1, 18, 28, 1, C.wood[1]); s.rect(3, 5, 24, 12, C.wood[4]); s.rect(5, 6, 8, 9, C.cream[4]); s.rect(6, 8, 6, 1, C.cream[0]).rect(6, 10, 5, 1, C.cream[0]).rect(6, 12, 6, 1, C.cream[0]); s.rect(15, 7, 9, 7, C.cream[3]); s.rect(16, 9, 6, 1, C.red[2]).rect(16, 11, 5, 1, C.cream[0]); s.set(9, 6, C.red[3]).set(19, 7, C.blue[3]); shingles(s, 0, 4, () => 0, () => 30, C.red, { th: 4, tw: 5 }); return s.outline(); }

  /* ---------- crops for the calendar field: 4 ages each ---------- */
  function crop(kind, age) {
    const s = new S(12, 16), g = C.leaf, stem = (x, y0, y1) => s.rect(x, y0, 1, y1 - y0, g[3]);
    if (age === 0) { s.set(5, 14, C.straw[3]).set(8, 13, C.straw[2]).set(3, 13, C.straw[3]); return s; }
    if (age === 1) { stem(6, 11, 15); s.art(3, 9, ["b...b", "ab.ba", ".aba."], { a: g[3], b: g[4] }); return s.outline(.6); }
    if (age === 2) { stem(6, 6, 15); s.art(2, 5, ["..b.b..", ".ab.ba.", "a.bab.a", ".abab..", "a..b..a", ".a.b.a."], { a: g[3], b: g[4] }); return s.outline(.6); }
    if (kind === "tulip" || kind === "tulip2") { const r = kind === "tulip" ? C.rose : C.gold; for (const [x, y] of [[3, 5], [8, 3]]) { stem(x, y + 3, 15); s.rect(x - 1, y, 3, 4, r[2]); s.set(x - 1, y - 1, r[3]).set(x + 1, y - 1, r[3]).set(x - 1, y, r[4]).set(x, y + 3, r[1]); } s.line(1, 9, 3, 13, g[4]); s.line(10, 8, 8, 13, g[3]); }
    if (kind === "sun") { stem(6, 7, 15); s.rect(6, 7, 1, 8, g[3]); s.blob(6, 5, 5, 5, C.gold, { base: .62, k: .3 }); s.blob(6, 5, 2.6, 2.6, C.brown); s.line(3, 12, 5, 10, g[4]); s.line(9, 11, 7, 13, g[4]); }
    if (kind === "carrot") { for (const x of [3, 6, 8]) s.line(6, 11, x, 4 + (x % 3), g[x === 6 ? 5 : 4]); s.line(6, 9, 2, 7, g[3]); s.line(6, 9, 10, 7, g[3]); s.rect(4, 11, 5, 3, C.orange[2]); s.rect(4, 11, 2, 1, C.orange[3]); s.rect(5, 14, 3, 1, C.orange[1]); }
    if (kind === "berry") { s.blob(6, 9, 5.4, 5, g); for (const [x, y] of [[4, 8], [8, 7], [6, 11], [9, 11], [3, 12]]) s.set(x, y, C.red[3]).set(x, y + 1, C.red[2]).set(x + 1, y, C.red[2]); }
    if (kind === "pumpkin") { s.blob(6, 10, 5.6, 4.6, C.orange); s.rect(5, 6, 1, 8, C.orange[1]); s.rect(8, 7, 1, 7, C.orange[1]); s.rect(5, 4, 2, 2, g[3]); s.set(8, 5, g[4]).set(9, 6, g[4]); }
    return s.outline(.65);
  }
  function soil(wet, past) { const s = new S(16, 14), r = C.soil; for (let y = 0; y < 14; y++) for (let x = 0; x < 16; x++) { const e = Math.min(x, 15 - x, y, 13 - y); if (e === 0 && (x % 15 === 0 && y % 13 === 0)) continue; let t = (wet ? .30 : .62) + (y % 4 === 1 ? .22 : y % 4 === 3 ? -.20 : 0) + (hash(x, y + 9) - .5) * .12; if (e === 0) t = wet ? .1 : .30; s.set(x, y, tone(r, t)); } return s; }

  /* ---------- people and animals ---------- */
  function farmer(dir, f, carry) { // f: 0 stand, 1 and 3 steps, 2 pass
    const s = new S(18, 26), H = C.hair, K = C.skin, up = f === 1 || f === 3 ? 1 : 0, y = up, L = f === 1 ? 2 : 0, Rg = f === 3 ? 2 : 0, side = dir === "side";
    const boot = (x, lift) => { s.rect(x, 20, 3, 3 - lift, C.blue[1]); s.rect(x, 23 - lift, side ? 4 : 3, 2, C.brown[1]); s.set(x, 23 - lift, C.brown[3]); };
    if (side) { boot(f === 1 ? 5 : f === 3 ? 9 : 7, 0); boot(f === 1 ? 9 : f === 3 ? 5 : 8, up); } else { boot(5, L); boot(10, Rg); }
    // body: blue dungarees over a striped shirt
    s.box(side ? 6 : 4, 13 + y, side ? 7 : 10, 8, 2, C.blue, { base: .66, k: .36 }); if (dir === "down") { s.rect(4, 13 + y, 10, 2, C.cream[4]); s.rect(6, 13 + y, 1, 3, C.blue[3]); s.rect(11, 13 + y, 1, 3, C.blue[3]); s.set(6, 15 + y, C.gold[3]).set(11, 15 + y, C.gold[3]); } else { s.rect(side ? 6 : 4, 13 + y, side ? 7 : 10, 2, C.cream[4]); s.rect(8, 13 + y, 1, 2, C.blue[3]); }
    const arm = (x, sw) => { if (carry) { s.rect(x, 7 + y, 2, 8, C.red[3]); s.rect(x, 5 + y, 2, 2, K[2]); } else { s.rect(x, 13 + y + (sw < 0 ? 1 : 0), 2, 5, C.red[3]); s.set(x + 1, 15 + y, C.red[1]); s.rect(x + (side ? sw : 0), 18 + y - Math.abs(sw), 2, 2, K[2]); } };
    if (side) arm(8, f === 1 ? 2 : f === 3 ? -2 : 0); else { arm(2, f === 1 ? -1 : 0); arm(14, f === 3 ? -1 : 0); }
    // head
    s.box(3, 4 + y, 12, 10, 4, H, { base: .72, k: .4 });
    if (dir === "down") { s.box(4, 6 + y, 10, 8, 3, K, { base: .92, k: .28 }); s.rect(4, 6 + y, 10, 2, H[1]); s.set(5, 8 + y, H[1]).set(12, 8 + y, H[1]); s.rect(6, 9 + y, 1, 2, C.ink).rect(11, 9 + y, 1, 2, C.ink); s.set(5, 11 + y, C.pink[1]).set(12, 11 + y, C.pink[1]); s.rect(8, 12 + y, 2, 1, K[0]); s.rect(2, 9 + y, 2, 6, H[1]); s.rect(14, 9 + y, 2, 6, H[1]); s.set(2, 15 + y, C.red[3]).set(15, 15 + y, C.red[3]); }
    if (side) { s.box(7, 6 + y, 8, 8, 3, K, { base: .92, k: .28 }); s.rect(6, 6 + y, 6, 3, H[1]); s.rect(12, 9 + y, 1, 2, C.ink); s.set(11, 12 + y, C.pink[1]); s.rect(4, 9 + y, 3, 7, H[1]); s.set(4, 16 + y, C.red[3]).set(5, 16 + y, C.red[3]); }
    if (dir === "up") { s.rect(2, 9 + y, 2, 6, H[1]); s.rect(14, 9 + y, 2, 6, H[1]); }
    // straw hat
    s.box(4, y, 10, 6, 3, C.straw, { base: .96, k: .4 }); s.rect(4, 4 + y, 10, 1, C.red[2]); s.rect(1, 5 + y, 16, 2, C.straw[3]); s.rect(1, 7 + y, 16, 1, C.straw[1]); s.rect(2, 5 + y, 6, 1, C.straw[4]);
    return s.outline(.8);
  }
  function legs(s, xs, y, h, f, r, hoof) { xs.forEach((x, i) => { const lift = f && ((i + f) % 2) ? 2 : 0; s.rect(x, y, 3, h - lift, r[2]); s.rect(x + 2, y, 1, h - lift, r[1]); s.rect(x, y + h - lift - 2, 3, 2, hoof); }); }
  function cow(f, look) {
    const s = new S(42, 30), W = C.white, B = C.black; legs(s, [11, 16, 27, 32], 20, 9, f, W, B[1]);
    s.box(8, 7, 28, 16, 6, W, { base: .98, k: .52 });
    const patch = (cx, cy, rx, ry) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1 + .25 * Math.sin(x * 1.7 + y)) { const k = s.get(cx + x, cy + y); if (k >= 0) s.set(cx + x, cy + y, tone(B, .72 - (y + ry) / ry * .22)); } }; patch(17, 11, 5, 4); patch(29, 14, 6, 5); patch(12, 19, 3, 3);
    s.rect(24, 22, 6, 2, C.pink[2]); s.set(25, 24, C.pink[1]).set(28, 24, C.pink[1]); s.line(36, 10, 39, 17, W[1]); s.rect(38, 17, 2, 3, B[1]);
    const hy = look ? 9 : 3; s.box(1, hy, 12, 12, 4, W, { base: 1, k: .35 }); s.rect(8, hy + 1, 4, 5, B[1]); s.rect(1, hy + 8, 10, 5, C.pink[2]); s.rect(1, hy + 12, 10, 1, C.pink[1]); s.set(3, hy + 10, C.pink[0]).set(8, hy + 10, C.pink[0]); s.rect(3, hy + 5, 1, 2, C.ink).rect(8, hy + 5, 1, 2, C.ink); s.rect(2, hy - 2, 2, 3, C.cream[3]).rect(9, hy - 2, 2, 3, C.cream[3]); s.rect(12, hy + 2, 3, 2, B[1]); s.rect(0, hy + 2, 1, 2, W[2]);
    s.rect(6, hy + 13, 3, 3, C.gold[3]); s.set(8, hy + 15, C.gold[1]); return s.outline(.78);
  }
  function sheep(f, look, black) {
    const s = new S(30, 24), W = black ? C.black.concat([hex("#8d84a0")]) : C.white, D = C.brown; legs(s, [9, 13, 19, 23], 16, 7, f, D, D[0]);
    reseed(black ? 9 : 5); for (const [x, y, r] of [[23, 14, 5], [9, 14, 5], [16, 15, 6], [24, 9, 5], [17, 7, 6], [10, 8, 5], [16, 11, 6]]) s.blob(x, y, r, r * .92, W, { base: .60, k: .42 });
    for (const [x, y] of [[12, 6], [18, 5], [23, 8], [14, 11], [20, 12], [10, 12]]) s.set(x, y, W[4]).set(x + 1, y - 1, W[4]).set(x + 1, y + 1, W[2]);
    const hy = look ? 9 : 5; s.box(2, hy, 8, 9, 3, D.slice(1), { base: .72, k: .3 }); s.blob(6, hy, 4, 2.6, W, { base: .7, k: .3 }); s.rect(3, hy + 4, 1, 2, C.white[4]).rect(7, hy + 4, 1, 2, C.white[4]); s.set(3, hy + 5, C.ink).set(7, hy + 5, C.ink); s.rect(10, hy + 2, 2, 2, D[2]); s.rect(0, hy + 2, 2, 2, D[2]); s.rect(4, hy + 8, 3, 1, D[0]);
    return s.outline(.72);
  }
  function horse(f, look) {
    const s = new S(46, 40), B = C.brown.slice(1), M = C.hair; legs(s, [14, 19, 31, 35], 26, 12, f, B, C.brown[0]); s.box(11, 14, 29, 15, 6, B, { base: .90, k: .52 });
    s.line(40, 17, 43, 23, M[1], 2); s.rect(42, 22, 3, 9, M[1]); s.rect(42, 24, 1, 6, M[2]);
    const d = look ? 9 : 0; for (let i = 0; i < 13; i++) s.rect(9 + i * .55 - (look ? 3 : 0), 5 + d + i * (look ? .6 : 1), 9, 2, tone(B, .72 - i * .02)); s.box(1, 4 + d, 14, 8, 3, B, { base: .94, k: .4 }); s.rect(1, 8 + d, 4, 4, B[3]); s.set(2, 9 + d, C.ink); s.rect(9, 6 + d, 2, 2, C.ink); s.set(9, 6 + d, C.white[4]); s.rect(6, 5 + d, 1, 5, C.white[3]); s.rect(12, 1 + d, 2, 4, B[2]); s.rect(9, 2 + d, 2, 3, M[1]);
    for (let i = 0; i < 13; i++) s.rect(15 + i * .55 - (look ? 3 : 0), 3 + d + i * (look ? .6 : 1), 4, 2, M[i % 3 ? 1 : 2]);
    s.box(20, 12, 11, 6, 2, C.red, { base: .9, k: .4 }); s.rect(24, 17, 2, 9, C.red[1]); return s.outline(.78);
  }
  function hen(f, look, chick) {
    const s = new S(16, 16), W = chick ? C.gold : C.white; if (chick) { s.blob(8, 11, 3.6, 3.4, W, { base: .7, k: .3 }); s.set(6, 10, C.ink); s.rect(3, 11, 2, 1, C.orange[2]); s.set(7, 15 - (f ? 1 : 0), C.orange[1]).set(9, 15, C.orange[1]); return s.outline(.6); }
    s.rect(6, 13, 1, 3 - (f === 1 ? 1 : 0), C.orange[2]); s.rect(9, 13, 1, 3 - (f === 2 ? 1 : 0), C.orange[2]); s.blob(8.5, 10, 5.6, 4.4, W, { base: .66, k: .4 }); s.line(12, 7, 14, 4, W[3], 2); s.set(14, 7, W[2]);
    const y = look ? 5 : 0; s.box(3, 2 + y, 5, 7, 2, W, { base: 1, k: .3 }); s.rect(4, y, 3, 2, C.red[3]); s.set(5, y - 1, C.red[3]); s.set(4, 4 + y, C.ink); s.rect(1, 5 + y, 2, 1, C.gold[2]); s.rect(3, 6 + y, 1, 2, C.red[3]); s.line(8, 9, 11, 11, W[1]); return s.outline(.72);
  }
  function dog(f, sit) {
    const s = new S(24, 20), B = C.brown.slice(2), W = C.cream.slice(2); if (sit) { s.box(9, 8, 9, 11, 4, B, { base: .9, k: .4 }); s.rect(9, 12, 3, 7, W[1]); s.rect(9, 17, 4, 2, W[2]); s.rect(15, 17, 4, 2, W[1]); s.line(18, 16, 21, f ? 11 : 13, B[2], 2); } else { legs(s, [7, 10, 15, 18], 13, 6, f, W, W[0]); s.box(6, 8, 15, 8, 3, B, { base: .92, k: .5 }); s.rect(8, 13, 9, 2, W[1]); s.line(20, 9, 22, f % 2 ? 4 : 5, B[2], 2); }
    s.box(2, 2, 11, 9, 3, B, { base: 1, k: .36 }); s.rect(1, 6, 6, 4, W[2]); s.rect(1, 9, 6, 1, W[1]); s.rect(1, 6, 2, 2, C.ink); s.rect(5, 4, 1, 2, C.ink); s.rect(10, 2, 3, 7, B[1]); s.rect(6, 1, 1, 4, W[2]); s.rect(4, 11, 8, 1, C.red[3]); s.set(6, 12, C.gold[3]); return s.outline(.76);
  }
  function duck(f) { const s = new S(16, 14); s.blob(9, 9, 5.4, 3.6, C.white, { base: .7, k: .35 }); s.blob(5, 5, 3, 3, C.leaf, { base: .6, k: .3 }); s.rect(4, 7, 3, 1, C.white[4]); s.rect(0, 5, 3, 2, C.gold[2]); s.set(4, 4, C.ink); s.line(12, 7, 14, 5, C.white[2]); s.rect(8, 8, 4, 2, C.brown[3]); return s.outline(.7); }
  function scarecrow() { const s = new S(26, 32); s.rect(12, 18, 2, 13, C.wood[3]); s.rect(2, 14, 22, 2, C.wood[3]); s.box(7, 12, 12, 11, 2, C.red, { base: .8, k: .3 }); s.rect(3, 12, 5, 5, C.red[2]).rect(18, 12, 5, 5, C.red[2]); for (const x of [1, 23]) s.rect(x, 13, 2, 3, C.straw[3]); for (let i = 0; i < 12; i += 2) s.rect(7 + i, 22, 1, 3, C.straw[2 + (i % 4 ? 1 : 0)]); s.blob(13, 8, 5, 5, C.cream); s.set(11, 7, C.ink).set(15, 7, C.ink); s.rect(11, 10, 5, 1, C.brown[1]); s.box(8, 0, 10, 5, 2, C.straw, { base: .9, k: .4 }); s.rect(4, 5, 18, 2, C.straw[2]); s.rect(8, 4, 10, 1, C.purple[1]); return s.outline(); }
  function hive() { const s = new S(20, 26); for (const x of [4, 14]) s.rect(x, 18, 2, 7, C.wood[2]); s.rect(1, 17, 18, 2, C.wood[4]); for (let i = 0; i < 5; i++) s.box(3 + [4, 2, 1, 0, 1][i], 2 + i * 3, 14 - 2 * [4, 2, 1, 0, 1][i], 3, 1, C.straw, { base: .9 - i * .06, k: .35 }); s.rect(8, 12, 4, 3, C.brown[0]); return s.outline(); }
  function hay() { const s = new S(26, 18); s.box(1, 2, 24, 15, 3, C.straw, { base: .92, k: .45 }); reseed(3); for (let i = 0; i < 34; i++) { const x = 2 + rnd() * 20, y = 3 + rnd() * 12; s.rect(x, y, 2 + rnd() * 2, 1, C.straw[rnd() > .5 ? 3 : 1]); } s.rect(7, 2, 1, 15, C.red[2]).rect(18, 2, 1, 15, C.red[2]); return s.outline(); }

  /* ---------- small things ---------- */
  const item = {
    scroll() { const s = new S(12, 13); s.rect(1, 1, 10, 11, C.cream[4]); s.rect(1, 10, 10, 2, C.cream[2]); s.rect(0, 0, 12, 2, C.cream[3]); s.rect(0, 11, 12, 2, C.cream[1]); for (const y of [4, 6, 8]) s.rect(3, y, 6 - (y === 8 ? 3 : 0), 1, C.cream[0]); s.rect(7, 8, 2, 2, C.red[2]); return s.outline(); },
    photo() { const s = new S(14, 13); s.rect(0, 0, 14, 13, C.white[4]); s.rect(1, 1, 12, 8, C.blue[4]); s.rect(1, 6, 12, 3, C.grass[3]); s.blob(5, 8, 4, 3, C.grass); s.rect(1, 9, 12, 4, C.white[4]); s.rect(9, 2, 2, 2, C.gold[3]); s.rect(0, 12, 14, 1, C.white[2]); return s.outline(); },
    chest() { const s = new S(16, 13); s.box(0, 1, 16, 6, 2, C.wood, { base: .95, k: .3 }); s.rect(0, 6, 16, 7, C.wood[3]); s.rect(0, 12, 16, 1, C.wood[1]); s.rect(0, 6, 16, 1, C.wood[0]); for (const x of [2, 12]) s.rect(x, 1, 2, 12, C.gold[1]); s.rect(6, 5, 4, 4, C.gold[3]); s.rect(7, 7, 2, 1, C.ink); return s.outline(); },
    egg() { const s = new S(8, 9); s.blob(4, 5, 3.6, 4.4, C.cream.slice(1), { base: .75, k: .35 }); return s.outline(.6); },
    coin(f = 0) { const s = new S(9, 9), w = [4, 3, 1.2, 3][f]; s.blob(4.5, 4.5, w, 4, C.gold, { base: .62, k: .3 }); if (w > 2) s.rect(4, 3, 1, 3, C.gold[1]); return s.outline(.6); },
    heart() { const s = new S(9, 8); s.art(0, 0, [".aa.aa...", "abaaaaa..", "abaaaac..", ".aaaac...", "..aac....", "...c....."], { a: C.red[3], b: C.rose[4], c: C.red[2] }); return s.outline(.7); },
    milk() { const s = new S(8, 12); s.rect(2, 0, 4, 2, C.red[3]); s.rect(2, 2, 4, 2, C.white[2]); s.box(0, 4, 8, 8, 2, C.white, { base: 1, k: .3 }); s.rect(1, 7, 6, 2, C.blue[4]); return s.outline(.7); },
    wool() { const s = new S(12, 10); for (const [x, y] of [[4, 6], [8, 6], [6, 4]]) s.blob(x, y, 3.6, 3.2, C.white, { base: .7, k: .35 }); return s.outline(.6); },
    can() { const s = new S(15, 12); s.box(3, 3, 8, 8, 1, C.blue, { base: .9, k: .4 }); s.line(3, 8, 0, 4, C.blue[3]); s.line(4, 8, 1, 4, C.blue[2]); s.line(11, 4, 13, 6, C.blue[2]); s.line(13, 6, 11, 9, C.blue[2]); s.rect(4, 1, 6, 1, C.blue[2]); return s.outline(); },
    shoe() { const s = new S(12, 11); s.art(0, 0, [".ab....ba...", "ab......ba..", "ab......ba..", "ab......ba..", "ab......ba..", ".ab....ba...", ".aab..baa...", "..aa..aa...."], { a: C.stone[2], b: C.stone[4] }); return s.outline(); },
    speaker(on) { const s = new S(13, 11); s.rect(0, 3, 3, 5, C.cream[4]); for (let i = 0; i < 4; i++) s.rect(3 + i, 3 - i, 1, 5 + i * 2, C.cream[4]); if (on) { s.rect(9, 3, 1, 5, C.cream[4]); s.rect(11, 1, 1, 9, C.cream[4]); } else { s.line(9, 3, 12, 7, C.red[4]); s.line(12, 3, 9, 7, C.red[4]); } return s.outline(); },
    sun() { const s = new S(15, 15); s.blob(7.5, 7.5, 4.6, 4.6, C.gold, { base: .66, k: .3 }); for (const [x, y] of [[7, 0], [7, 13], [0, 7], [13, 7], [2, 2], [12, 2], [2, 12], [12, 12]]) s.rect(x, y, x % 7 ? 1 : (y === 7 ? 2 : 1), x === 7 ? 2 : 1, C.gold[3]); return s.outline(.55); },
    moon() { const s = new S(15, 15); for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) if (Math.hypot(x - 7, y - 7) < 6.4 && Math.hypot(x - 10, y - 5) > 5.2) s.set(x, y, x < 5 ? C.gold[4] : C.gold[3]); return s.outline(.6); },
  };
  return { C, S, R, hex, hash, tone, mix, tree, pine, bush, cottage, barn, mill, blades, coop, oak, lamp, fence, board, crop, soil, farmer, cow, sheep, horse, hen, dog, duck, scarecrow, hive, hay, item };
})();
if (typeof module !== "undefined") module.exports = Art;
