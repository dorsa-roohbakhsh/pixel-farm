"use strict";
/* Dock icons, 18 x 18. */
const Icons = (() => {
  const { S, C, tone } = Art, box = (r, o) => new S(18, 18).box(0, 0, 18, 18, 4, r, o);
  return {
    Finder() { const s = box(C.blue.slice(2), { base: .75, k: .35 }); for (let y = 0; y < 18; y++) for (let x = 9; x < 18; x++) if (s.get(x, y) >= 0) s.set(x, y, y > 13 ? C.white[2] : C.white[4]); s.line(10, 1, 8, 9, C.blue[0]).line(8, 9, 10, 9, C.blue[0]).line(10, 9, 10, 16, C.blue[0]); s.rect(4, 5, 1, 3, C.blue[0]).rect(13, 5, 1, 3, C.blue[0]); s.line(3, 11, 6, 13, C.blue[0]).line(6, 13, 12, 13, C.blue[0]).line(12, 13, 15, 11, C.blue[0]); return s; },
    Apps() { const s = box(C.white.slice(2), { base: 1, k: .5 }), c = [C.red[3], C.orange[2], C.gold[3], C.leaf[3], C.blue[3], C.purple[2], C.rose[2], C.blue[4], C.leaf[4]]; c.forEach((k, i) => s.rect(3 + (i % 3) * 4.5, 3 + (i / 3 | 0) * 4.5, 3, 3, k)); return s; },
    Browser() { const s = box(C.white.slice(2), { base: 1, k: .5 }); s.blob(9, 9, 5.5, 5, C.gold, { base: .6, k: .4 }); for (let x = 3; x < 15; x++) for (let y = 11; y < 15; y++) if (s.get(x, y) !== C.white[4] && s.get(x, y) !== C.white[3] && (x + y) % 2) s.set(x, y, C.orange[2]); return s; },
    Calendar() { const s = box(C.white.slice(2), { base: 1, k: .5 }); for (let y = 0; y < 5; y++) for (let x = 0; x < 18; x++) if (s.get(x, y) >= 0) s.set(x, y, y < 1 ? C.red[4] : C.red[3]); const d = String(new Date().getDate()); let x = 9 - d.length * 3; for (const n of d) { font(s, n, x, 7, C.ink); x += 6; } return s; },
    Notes() { const s = box(C.white.slice(2), { base: 1, k: .4 }); for (let y = 0; y < 5; y++) for (let x = 0; x < 18; x++) if (s.get(x, y) >= 0) s.set(x, y, y < 1 ? C.gold[4] : C.gold[3]); for (const y of [8, 11, 14]) s.rect(3, y, y === 14 ? 7 : 12, 1, C.white[1]); return s; },
    Photos() { const s = box(C.white.slice(2), { base: 1, k: .4 }); [C.orange[2], C.gold[3], C.leaf[4], C.leaf[3], C.blue[3], C.purple[2], C.rose[2], C.red[3]].forEach((k, i) => { const a = i * Math.PI / 4 - Math.PI / 2; s.blob(9 + Math.cos(a) * 4, 9 + Math.sin(a) * 4, 2.2, 2.2, [k]); }); s.rect(8, 8, 2, 2, C.white[4]); return s; },
    Music() { const s = box(C.rose, { base: .75, k: .5 }); s.rect(7, 4, 7, 2, C.white[4]).rect(7, 4, 1, 9, C.white[4]).rect(13, 4, 1, 8, C.white[4]).rect(4, 12, 4, 2, C.white[4]).rect(10, 11, 4, 2, C.white[4]); return s; },
    Settings() { const s = box(C.stone, { base: .75, k: .4 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s.rect(8 + Math.cos(a) * 5, 8 + Math.sin(a) * 5, 2, 2, C.stone[5]); } s.blob(9, 9, 4.8, 4.8, [C.stone[5]]); s.blob(9, 9, 2, 2, [C.stone[1]]); return s; },
    Trash(full) { const s = new S(18, 18); boards(s); if (full) { s.blob(6, 4, 3, 2.6, C.cream).blob(11, 4, 3, 2.6, C.white); } s.rect(1, 5, 16, 2, C.wood[4]); s.rect(1, 7, 16, 1, C.wood[1]); return s; },
  };
  function boards(s) { for (let y = 6; y < 18; y++) for (let x = 2 + (y > 12 ? 1 : 0); x < 16 - (y > 12 ? 1 : 0); x++) s.set(x, y, tone(C.wood, .62 - (x % 4 === 1 ? .28 : 0) - x * .012)); s.rect(2, 10, 14, 1, C.stone[2]).rect(3, 15, 12, 1, C.stone[2]); }
})();
// tiny 3 x 5 letters
const GL = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], "+": [0, 2, 7, 2, 0], S: [7, 4, 7, 1, 7], M: [17, 27, 21, 17, 17], T: [7, 2, 2, 2, 2], W: [17, 17, 21, 27, 17], F: [7, 4, 6, 4, 4] };
function font(s, t, x, y, c) { for (const ch of String(t)) { (GL[ch] || []).forEach((r, j) => { const w = /[MW]/.test(ch) ? 5 : 3; for (let i = 0; i < w; i++) if (r & (1 << (w - 1 - i))) s.set(x + i, y + j, c); }); x += 4; } return s; }
