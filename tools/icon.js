// node tools/icon.js folder : writes icon.ppm, the app icon as big pixels (64 x 64 art)
const A = require("../web/sprites.js"), fs = require("fs"), s = new A.S(64, 64), C = A.C;
s.box(0, 0, 64, 64, 14, C.grass.slice(2), { base: .95, k: .5 }); const b = A.barn(); // the barn, smaller than its frame
const o = new A.S(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { let c = s.get(x, y); if (c >= 0 && y > 46) c = A.tone(C.dirt, .8 - (y - 46) / 40 + (A.hash(x >> 1, y) > .9 ? .2 : 0)); o.set(x, y, c); }
const h = A.cow(0), f = A.farmer("down", 0); const k = new A.S(b.w >> 1, b.h >> 1); for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) k.set(x, y, b.get(x * 2, y * 2));
o.put(k, 6, 4); o.put(f, 38, 27); const sh = A.sheep(0); o.put(sh, 6, 33);
let t = `P7\nWIDTH 64\nHEIGHT 64\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n`; const d = Buffer.alloc(64 * 64 * 4); for (let i = 0; i < 4096; i++) { const c = s.d[i] >= 0 ? o.d[i] : -1; if (c < 0) continue; d[i * 4] = c >> 16; d[i * 4 + 1] = c >> 8 & 255; d[i * 4 + 2] = c & 255; d[i * 4 + 3] = 255; }
fs.writeFileSync(process.argv[2] + "/icon.pam", Buffer.concat([Buffer.from(t), d]));
