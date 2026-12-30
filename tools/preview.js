// node tools/preview.js out.png : lays every sprite out on grass so they can be checked by eye
const A = require("../web/sprites.js"), zlib = require("zlib"), fs = require("fs"), K = 3, W = 640, H = 420, S = new A.S(W, H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) S.set(x, y, A.C.grass[3]);
let x = 4, y = 4, rh = 0; const add = s => { if (x + s.w > W) { x = 4; y += rh + 4; rh = 0; } S.put(s, x, y); x += s.w + 5; rh = Math.max(rh, s.h); };
[A.cottage(), A.barn(), A.mill(), A.blades(.3), A.coop(), A.oak()].forEach(add);
[A.tree(1), A.tree(2, "apple"), A.tree(3, "blossom"), A.pine(1), A.pine(2), A.bush(1), A.bush(2, "rose"), A.lamp(), A.fence(), A.fence("v"), A.board(), A.scarecrow(), A.hive(), A.hay()].forEach(add);
for (const d of ["down", "side", "up"]) for (let f = 0; f < 4; f++) add(A.farmer(d, f)); add(A.farmer("down", 0, true)); add(A.farmer("side", 1, true));
[A.cow(0), A.cow(1), A.cow(0, 1), A.sheep(0), A.sheep(1, 1), A.sheep(0, 0, 1), A.horse(0), A.horse(1, 1), A.hen(0), A.hen(1, 1), A.hen(0, 0, 1), A.dog(0), A.dog(1), A.dog(0, 1), A.duck(0)].forEach(add);
for (const k of ["tulip", "tulip2", "sun", "carrot", "berry", "pumpkin"]) add(A.crop(k, 3)); for (const a of [0, 1, 2]) add(A.crop("sun", a)); add(A.soil()); add(A.soil(1)); for (const k in A.item) add(A.item[k](k === "speaker"));
const raw = Buffer.alloc((W * K * 3 + 1) * H * K); for (let j = 0; j < H * K; j++) for (let i = 0; i < W * K; i++) { const c = S.get(i / K | 0, j / K | 0), o = j * (W * K * 3 + 1) + 1 + i * 3; raw[o] = c >> 16; raw[o + 1] = c >> 8 & 255; raw[o + 2] = c & 255; }
const crc = b => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; }, chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]); }, h = Buffer.alloc(13); h.writeUInt32BE(W * K); h.writeUInt32BE(H * K, 4); h[8] = 8; h[9] = 2;
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", h), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
