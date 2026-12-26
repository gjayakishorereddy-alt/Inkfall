'use strict';
/* Inkfall: world data, generation, meshing and the woodblock-print shaders. */

const W = 256, D = 576, H = 60, SEA = 15, CS = 16, NC = W / CS, NCZ = D / CS, MID = 128;
// zone 0: the four old realms, zone 1: Arclight across the southern sea, zone 2: the Spectral Land (reached only by gate), zone 3: the Whispering Woods, further south
const zoneAt = (x, z) => z < 256 ? 0 : z >= 416 ? 3 : x < 128 ? 1 : 2;

/* ---------- blocks ---------- */
const B = { AIR: 0, TURF: 1, LOAM: 2, SLATE: 3, SAND: 4, WATER: 5, TIMBER: 6, BLOSSOM: 7, SNOW: 8, NEEDLE: 9, CLAY: 10,
  OCHRE: 11, EMBER: 12, ICE: 13, BAMBOO: 14, PLANK: 15, TILE: 16, PAPER: 17, LANTERN: 18, STAR: 19, DEEP: 20, MAPLE: 21,
  GRAIN: 22, BEAM: 23, BELL: 24, BRAZIER: 25, LIT: 26, PATH: 27, MARSH: 28,
  COPPER: 29, PLATE: 30, GLASS: 31, COIL: 32, LAMP: 33, SPRING: 34, CORE: 35, CORELIT: 36, MOSS: 37, HUSH: 38, PALE: 39, WILLOW: 40, LILY: 41, MOON: 42,
  BARK: 43, FERNTURF: 44, LITTER: 45, LEAF: 46, AMBER: 47, GLOWCAP: 48, SHELF: 49, STALK: 50, FERN: 51 };

const DEF = [];
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
function def(id, name, top, side, hard, o = {}) {
  DEF[id] = Object.assign({ id, name, top: hex(top), side: hex(side), hard, solid: true, opaque: true, place: true, light: 0, glow: 0, drop: id }, o);
}
def(B.AIR, 'Air', 0, 0, 0, { solid: false, opaque: false, place: false });
def(B.TURF, 'Vale turf', 0x86a85c, 0x9a7550, .35, { drop: B.LOAM });
def(B.LOAM, 'Loam', 0x9a7550, 0x8a6646, .35);
def(B.SLATE, 'Slate', 0x7d8a92, 0x6d7a84, 1.1);
def(B.SAND, 'Shell sand', 0xe9d19a, 0xd9bd82, .3);
def(B.WATER, 'Water', 0x2f6f8f, 0x2f6f8f, 0, { solid: false, opaque: false, place: false });
def(B.TIMBER, 'Timber', 0xa8765a, 0x8f5d47, .7);
def(B.BLOSSOM, 'Blossom', 0xf0a8ae, 0xe58f9b, .15);
def(B.SNOW, 'Snowcap', 0xf4f3ea, 0xc5d6dc, .3);
def(B.NEEDLE, 'Pine needles', 0x3f7a72, 0x2f635f, .15);
def(B.CLAY, 'Red clay', 0xc9673f, 0xb4532f, .5);
def(B.OCHRE, 'Ochre clay', 0xe0a34e, 0xcf8c3c, .5);
def(B.EMBER, 'Emberstone', 0xff8a3a, 0xf06a28, 1, { light: 6, glow: .8 });
def(B.ICE, 'Blue ice', 0xb4dde2, 0x8fc6d1, .5);
def(B.BAMBOO, 'Bamboo', 0xa9bd58, 0x7fa04a, .25, { opaque: false, box: [.34, 0, .34, .66, 1, .66] });
def(B.PLANK, 'Planks', 0xc99a68, 0xb98655, .5, { tiled: true });
def(B.TILE, 'Roof tile', 0x2f5673, 0x24465f, .6, { tiled: true });
def(B.PAPER, 'Paper screen', 0xf7ecd0, 0xf7ecd0, .2, { tiled: true, glow: .28 });
def(B.LANTERN, 'Lantern', 0xd8432b, 0xffd98a, .15, { opaque: false, box: [.24, .05, .24, .76, .85, .76], light: 9, glow: 1 });
def(B.STAR, 'Starstone', 0x8fe0d2, 0x6fc9c4, 1.6, { light: 4, glow: .6 });
def(B.DEEP, 'Deep ink', 0x1c2438, 0x1c2438, Infinity, { place: false });
def(B.MAPLE, 'Maple leaf', 0xe2703a, 0xcc5630, .15);
def(B.GRAIN, 'Wild grain', 0xd9b957, 0xa9b04e, .05, { solid: false, opaque: false, plant: true, drop: 'grain', place: false });
def(B.BEAM, 'Cinnabar beam', 0xd8432b, 0xc43a25, .6);
def(B.BELL, 'Village bell', 0xc9a24a, 0xa9843a, Infinity, { opaque: false, place: false, box: [.08, .1, .08, .92, 1, .92] });
def(B.BRAZIER, 'Cold brazier', 0x3a4456, 0x4a566a, Infinity, { opaque: false, place: false, box: [.05, 0, .05, .95, .8, .95] });
def(B.LIT, 'Lit brazier', 0xffb347, 0x4a566a, Infinity, { opaque: false, place: false, box: [.05, 0, .05, .95, .8, .95], light: 14, glow: .9 });
def(B.PATH, 'Paving stone', 0xd2c6a8, 0xa99d84, .8, { tiled: true });
def(B.MARSH, 'Marsh turf', 0x9fae5e, 0x7e7650, .35, { drop: B.LOAM });
// Arclight
def(B.COPPER, 'Copper plate', 0xd08a5a, 0xb8703f, .8);
def(B.PLATE, 'Deck plate', 0xdfe3d6, 0x9fb0ac, .7, { tiled: true });
def(B.GLASS, 'Glass panel', 0xa9e0d6, 0x8fd0c8, .2, { opaque: false, tiled: true, glass: true });
def(B.COIL, 'Signal coil', 0x7ff0c4, 0x4fd6ae, .5, { tiled: true, light: 4, glow: .75 });
def(B.LAMP, 'Arc lamp', 0xe8fff2, 0xc8ffe6, .2, { opaque: false, box: [.2, .1, .2, .8, .9, .8], light: 10, glow: 1 });
def(B.SPRING, 'Spring pad', 0xffc35c, 0xb8703f, .4, { tiled: true, glow: .35 });
def(B.CORE, 'Cold dynamo', 0x4a566a, 0x3a4456, Infinity, { opaque: false, place: false, box: [.08, 0, .08, .92, .95, .92] });
def(B.CORELIT, 'Running dynamo', 0xb8ffe0, 0x7ff0c4, Infinity, { opaque: false, place: false, box: [.08, 0, .08, .92, .95, .92], light: 14, glow: .9 });
// Spectral Land
def(B.MOSS, 'Moon moss', 0xb9d8c4, 0x8fb0ae, .35);
def(B.HUSH, 'Hush stone', 0x8ea6b4, 0x7890a2, .9);
def(B.PALE, 'Ghostwood', 0xe6e2d2, 0xc9c8bc, .6, { glow: .16 });
def(B.WILLOW, 'Lantern willow', 0xe6f7dc, 0xc4ecd4, .15, { glow: .58 });
def(B.LILY, 'Hush lily', 0xffd9b8, 0x8fc4b0, .05, { solid: false, opaque: false, plant: true, drop: 'grain', place: false, glow: .5 });
def(B.MOON, 'Moonstone', 0xfff3d6, 0xf0dfba, .8, { light: 7, glow: .7 });
// Whispering Woods
def(B.BARK, 'Whisperwood', 0x86664f, 0x6b4f43, .8);
def(B.FERNTURF, 'Fern turf', 0x6f9a55, 0x7d5f47, .35, { drop: B.LOAM });
def(B.LITTER, 'Leaf litter', 0xc98f4c, 0xa8743f, .3);
def(B.LEAF, 'Whisper leaf', 0x5f9450, 0x477a48, .15);
def(B.AMBER, 'Amber leaf', 0xe3b04b, 0xc9913a, .15);
def(B.GLOWCAP, 'Glowcap', 0xffc46e, 0xf79a4a, .2, { opaque: false, box: [.14, .32, .14, .86, .68, .86], stem: [.37, 0, .37, .63, .34, .63], light: 6, glow: .8 });
def(B.SHELF, 'Shelf cap', 0xe58a4e, 0xd4733f, .4);
def(B.STALK, 'Cap stalk', 0xf3e6c4, 0xe6d3a6, .4);
def(B.FERN, 'Fern', 0x8fbf5f, 0x4f8a4c, .05, { solid: false, opaque: false, plant: true, drop: 'grain', place: false });
const OP = Uint8Array.from({ length: 64 }, (_, i) => DEF[i] && DEF[i].opaque ? 1 : 0);

/* ---------- realms ---------- */
const REALMS = [
  { name: 'Petalreach', x: 62, z: 62, base: 24, color: '#e58f9b', need: B.BLOSSOM, count: 12, mote: [.96, .68, .72], fall: -.9,
    skill: 'Petal drift', how: 'Hold Space while falling to glide.' },
  { name: 'Rimestep', x: 194, z: 62, base: 29, color: '#8fc6d1', need: B.ICE, count: 10, mote: [1, 1, 1], fall: -1.5,
    skill: 'Rime stars', how: 'Your throwing stars now freeze what they hit.' },
  { name: 'Kilnfold', x: 194, z: 194, base: 26, color: '#e2703a', need: B.EMBER, count: 6, mote: [1, .6, .25], fall: .7,
    skill: 'Kiln step', how: 'Your dash leaves a trail that burns spirits.' },
  { name: 'Reedmere', x: 62, z: 194, base: 18, color: '#a9bd58', need: B.BAMBOO, count: 8, mote: [.92, .88, .55], fall: -.25,
    skill: 'Water walking', how: 'You can now run across open water.' },
  { name: 'Arclight', x: 60, z: 330, base: 19, color: '#4fd6ae', need: B.COIL, count: 8, mote: [.62, 1, .85], fall: .5, core: 'dynamo', cold: B.CORE, on: B.CORELIT,
    skill: 'Arc hook', how: 'Press G to zip to whatever you are looking at.' },
  { name: 'Spectral Land', x: 196, z: 336, base: 30, color: '#fff3d6', mote: [.98, .95, .82], fall: .35 },
  { name: 'Whispering Woods', x: 128, z: 496, base: 22, color: '#8fbf5f', need: B.GLOWCAP, count: 8, mote: [.93, .82, .42], fall: -.55,
    skill: 'Hush step', how: 'Spirits no longer notice you until you come close or strike them.' },
];
const SPEC = REALMS[5], WOOD = REALMS[6], SHRINES = REALMS.filter(q => q.skill);

/* ---------- noise ---------- */
let SEED = 1;
const smooth = t => t * t * (3 - 2 * t);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => smooth(clamp((v - a) / (b - a), 0, 1));
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177) ^ Math.imul(SEED, 144269);
  h = Math.imul(h ^ h >>> 13, 1103515245); h = Math.imul(h ^ h >>> 16, 1597334677);
  return ((h ^ h >>> 15) >>> 0) / 4294967296;
}
function noise2(x, z, k = 0) {
  const X = Math.floor(x), Z = Math.floor(z), u = smooth(x - X), v = smooth(z - Z);
  return lerp(lerp(hash(X, k, Z), hash(X + 1, k, Z), u), lerp(hash(X, k, Z + 1), hash(X + 1, k, Z + 1), u), v);
}
function noise3(x, y, z) {
  const Y = Math.floor(y), v = smooth(y - Y);
  return lerp(noise2(x, z, Y * 7 + 500), noise2(x, z, Y * 7 + 507), v);
}
const fbm = (x, z, k = 0) => noise2(x, z, k) * .55 + noise2(x * 2.1, z * 2.1, k + 1) * .28 + noise2(x * 4.3, z * 4.3, k + 2) * .17;

/* ---------- world storage ---------- */
const data = new Uint8Array(W * D * H), hmap = new Uint8Array(W * D), realmMap = new Uint8Array(W * D);
let edits = {}, lights = [], wards = [];
const at = (x, y, z) => x + z * W + y * W * D;
const isWard = id => id === B.LANTERN || id === B.LAMP || id === B.LIT || id === B.CORELIT;
function get(x, y, z) {
  if (y >= H) return B.AIR;
  if (y < 0) return B.DEEP;
  if (x < 0 || z < 0 || x >= W || z >= D) return y <= 8 ? B.DEEP : y <= SEA ? B.WATER : B.AIR;
  return data[at(x, y, z)];
}
const op = (x, y, z) => OP[get(x, y, z)];
function put(x, y, z, id) { if (x >= 0 && z >= 0 && x < W && z < D && y > 0 && y < H) data[at(x, y, z)] = id; }
const realmAt = (x, z) => realmMap[clamp(x | 0, 0, W - 1) + clamp(z | 0, 0, D - 1) * W];
function groundY(x, z) { // first free cell above the highest solid block
  x = clamp(x | 0, 0, W - 1); z = clamp(z | 0, 0, D - 1);
  for (let y = H - 1; y > 0; y--) if (DEF[data[at(x, y, z)]].solid) return y + 1;
  return 1;
}

const standY = (x, z) => { const k = zoneAt(x, z); return k === 2 ? floorBelow(x, SPEC.base + 6, z) : k === 3 ? floorBelow(x, WOOD.base + 6, z) : groundY(x, z); }; // where someone would stand, ignoring canopies

function generate(seed) {
  SEED = seed; data.fill(0); lights = []; wards = [];
  const heights = new Uint8Array(W * W);
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const wx = x - MID + (fbm(x * .03, z * .03, 40) - .5) * 40, wz = z - MID + (fbm(x * .03, z * .03, 50) - .5) * 40;
    const e = sstep(-16, 16, wx), s = sstep(-16, 16, wz);
    const w = [(1 - e) * (1 - s), e * (1 - s), e * s, (1 - e) * s];
    let r = 0; for (let i = 1; i < 4; i++) if (w[i] > w[r]) r = i;
    const f = fbm(x * .02, z * .02), g = fbm(x * .045, z * .045, 9);
    const ridge = 1 - Math.abs(fbm(x * .022, z * .022, 20) * 2 - 1);
    const mesa = clamp((fbm(x * .024, z * .024, 30) - .28) * 2, 0, 1) * 6;
    const terrace = (Math.floor(mesa) + sstep(.7, 1, mesa % 1)) * 4;
    let h = w[0] * (15 + f * 15 + g * 3) + w[1] * (15 + ridge * ridge * 26 + g * 4) + w[2] * (15 + terrace + g * 1.5) + w[3] * (9.5 + f * 7 + g * 5);
    const vd = Math.hypot(x - MID, z - MID); h = lerp(19, h, sstep(27, 44, vd));
    for (const q of REALMS.slice(0, 4)) h = lerp(q.base, h, sstep(9, 18, Math.hypot(x - q.x, z - q.z)));
    h = lerp(7, h, sstep(2, 24, Math.min(x, z, W - 1 - x, W - 1 - z) + g * 6));
    h = clamp(Math.round(h), 4, H - 16);
    heights[x + z * W] = h; realmMap[x + z * W] = r;
    const beach = h <= SEA + 1;
    const top = r === 1 ? (beach ? B.SLATE : B.SNOW) : beach ? B.SAND : r === 2 ? (h % 8 < 4 ? B.CLAY : B.OCHRE) : r === 3 ? B.MARSH : B.TURF;
    const under = r === 1 ? B.SLATE : r === 2 ? B.CLAY : beach ? B.SAND : B.LOAM;
    for (let y = 0; y <= h; y++) {
      let id = y === 0 ? B.DEEP : y === h ? top : y > h - 4 ? (r === 2 ? (y % 8 < 4 ? B.CLAY : B.OCHRE) : under) : B.SLATE;
      if (y > 1 && y < h - 3 && vd > 30 && h > SEA) {
        const c = noise3(x * .075, y * .13, z * .075), c2 = noise3(x * .075 + 90, y * .13, z * .075 + 40);
        if (Math.abs(c - .5) < .075 && Math.abs(c2 - .5) < .11) id = B.AIR;
      }
      if (id === B.SLATE && y < h - 2) {
        const o = hash(x >> 1, (y >> 1) + 900, z >> 1);
        if (o < .011 && y < 20) id = B.STAR; else if (r === 2 && o > .984) id = B.EMBER;
      }
      data[at(x, y, z)] = id;
    }
    for (let y = h + 1; y <= SEA; y++) data[at(x, y, z)] = r === 1 && y === SEA ? B.ICE : B.WATER;
  }
  // plants and trees
  for (let z = 6; z < W - 6; z++) for (let x = 6; x < W - 6; x++) {
    const h = heights[x + z * W], r = realmMap[x + z * W], a = hash(x, 77, z);
    if (h <= SEA || Math.hypot(x - MID, z - MID) < 31 || REALMS.some(q => Math.hypot(x - q.x, z - q.z) < 11)) continue;
    const spaced = x % 5 === (hash(x / 5 | 0, 3, z / 5 | 0) * 5 | 0) && z % 5 === (hash(x / 5 | 0, 4, z / 5 | 0) * 5 | 0);
    if (r === 0) {
      if (spaced && a < .34) cloudTree(x, h + 1, z, B.BLOSSOM); else if (a > .93) put(x, h + 1, z, B.GRAIN);
    } else if (r === 1) {
      if (spaced && a < .4 && h < 34) pine(x, h + 1, z);
    } else if (r === 2) {
      if (spaced && a < .12) cloudTree(x, h + 1, z, B.MAPLE); else if (a > .996) put(x, h, z, B.EMBER); else if (a > .975) put(x, h + 1, z, B.GRAIN);
    } else {
      if (noise2(x * .11, z * .11, 60) > .6 && a < .3) { const n = 4 + (hash(x, 5, z) * 5 | 0); for (let i = 1; i <= n; i++) put(x, h + i, z, B.BAMBOO); }
      else if (a > .87) put(x, h + 1, z, B.GRAIN);
    }
  }
  village(); REALMS.slice(0, 4).forEach(shrine); arclight(); spectral(); woods();
  for (const k in edits) data[+k] = edits[k];
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) skyline(x, z);
  for (let i = 0; i < data.length; i++) if (DEF[data[i]].light) { lights.push(i); if (isWard(data[i])) wards.push(i); }
}
function skyline(x, z) { let y = H - 1; while (y > 0 && !OP[data[at(x, y, z)]]) y--; hmap[x + z * W] = y; }

function cloudTree(x, y, z, leaf) { // leaning trunk under flat, stacked canopies
  const t = 5 + (hash(x, 8, z) * 4 | 0), dx = hash(x, 9, z) < .5 ? 1 : -1, dz = hash(x, 10, z) < .5 ? 1 : -1;
  let cx = x, cz = z;
  for (let i = 0; i < t; i++) { if (i === 2) cx += dx; if (i === 4) cz += dz; put(cx, y + i, cz, B.TIMBER); }
  disc(cx, y + t, cz, 3.4, leaf); disc(cx, y + t + 1, cz, 2.1, leaf); disc(cx - dx * 3, y + t - 2, cz + dz, 2.1, leaf);
}
function pine(x, y, z) {
  const t = 7 + (hash(x, 8, z) * 4 | 0);
  for (let i = 0; i < t; i++) put(x, y + i, z, B.TIMBER);
  for (let i = 0; i < 4; i++) disc(x, y + t - i * 2, z, .8 + i * .75, B.NEEDLE);
  put(x, y + t + 1, z, B.SNOW);
}
function disc(cx, y, cz, r, id) {
  const n = Math.ceil(r);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++)
    if (i * i + j * j <= r * r && !get(cx + i, y, cz + j)) put(cx + i, y, cz + j, id);
}
function box(x0, y0, z0, x1, y1, z1, id) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) put(x, y, z, id); }
function roof(cx, y, cz, rx, rz, n) { for (let i = 0; i < n; i++) if (rx - i >= 0 && rz - i >= 0) box(cx - rx + i, y + i, cz - rz + i, cx + rx - i, y + i, cz + rz - i, B.TILE); }

const LAIR = { x: MID - 18, z: MID + 2, yaw: 1.2 }; // where the bell dragon rests by day
function village() {
  const g = 19;
  for (let z = -30; z <= 30; z++) for (let x = -30; x <= 30; x++) {
    const d = Math.hypot(x, z); if (d > 30) continue;
    box(MID + x, g + 1, MID + z, MID + x, H - 1, MID + z, B.AIR);
    if (d < 9 || Math.abs(x) < 2 || Math.abs(z) < 2) put(MID + x, g, MID + z, B.PATH);
  }
  // bell tower: open base, three roofs
  box(MID - 4, g, MID - 4, MID + 4, g, MID + 4, B.SLATE);
  for (const [t, r] of [[0, 4], [1, 3], [2, 2]]) {
    const y = g + 1 + t * 6;
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(MID + a * (r - 1), y, MID + b * (r - 1), MID + a * (r - 1), y + 4, MID + b * (r - 1), B.BEAM);
    if (t) for (let i = -r + 2; i <= r - 2; i++) for (const s of [-1, 1]) { box(MID + i, y, MID + s * (r - 1), MID + i, y + 3, MID + s * (r - 1), B.PAPER); box(MID + s * (r - 1), y, MID + i, MID + s * (r - 1), y + 3, MID + i, B.PAPER); }
    roof(MID, y + 4, MID, r + 1, r + 1, 2);
  }
  box(MID, g + 18, MID, MID, g + 22, MID, B.BEAM);
  put(MID, g + 3, MID, B.BELL); put(MID, g + 4, MID, B.TIMBER);
  for (const [x, z] of [[-3, -3], [3, 3]]) put(MID + x + (x < 0 ? 1 : -1), g + 1, MID + z + (z < 0 ? 1 : -1), B.LANTERN);
  for (const [x, z, rx, rz] of [[-16, -13, 4, 3], [15, -14, 3, 4], [16, 12, 4, 3], [-15, 14, 3, 4], [-7, -22, 3, 2], [8, 22, 3, 2]]) house(MID + x, g, MID + z, rx, rz);
  for (const [x, z, alongX] of [[0, -27, 1], [0, 27, 1], [-27, 0, 0], [27, 0, 0]]) gate(MID + x, g + 1, MID + z, alongX);
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, x = MID + Math.round(Math.cos(a) * 23), z = MID + Math.round(Math.sin(a) * 23); if (Math.hypot(x - LAIR.x, z - LAIR.z) > 7) post(x, g + 1, z); }
  for (const [x, z] of [[-6, 20], [21, -5]]) cloudTree(MID + x, g + 1, MID + z, B.BLOSSOM);
  ringGate(MID - 12, g, MID - 5, B.COPPER, B.COIL); ringGate(MID + 13, g, MID + 5, B.MOON, B.MOON); ringGate(MID + 13, g, MID - 5, B.BARK, B.LEAF);
}
function ringGate(x, g, z, id, id2) { // a standing ring, sunk one block into the ground
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const d = Math.hypot(a, b); if (d >= 2.5 && d < 3.7) put(x + a, g + 3 + b, z, (a + b) & 1 ? id : id2); else if (d < 2.5) put(x + a, g + 3 + b, z, B.AIR); }
}

/* ---------- Arclight: an engineered harbour city ---------- */
const TOWERS = [30, 60, 120, 150, 210, 240, 300, 330].map((a, i) => ({ x: Math.round(60 + Math.cos(a * Math.PI / 180) * 35), z: Math.round(330 + Math.sin(a * Math.PI / 180) * 35), n: 2 + (i * 5 % 3 ? 1 : 0) }));
function arclight() {
  const { x: cx, z: cz, base: g } = REALMS[4];
  for (let z = 256; z < 416; z++) for (let x = 0; x < 128; x++) {
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), cross = Math.abs(dx) < 3 || Math.abs(dz) < 3; realmMap[x + z * W] = 4;
    put(x, 0, z, B.DEEP); data[at(x, 0, z)] = B.DEEP;
    if (d > 50.5) { const h = 5 + Math.round(noise2(x * .08, z * .08, 70) * 4); box(x, 1, z, x, h, z, B.SAND); box(x, h + 1, z, x, SEA, z, B.WATER); continue; }
    if (d > 44.5) { box(x, 1, z, x, SEA, z, B.SLATE); put(x, SEA + 1, z, cross && d > 45 && d < 46.5 ? B.SPRING : B.PLATE); continue; }
    box(x, 1, z, x, g - 3, z, B.SLATE); box(x, g - 2, z, x, g - 1, z, B.COPPER);
    const sector = ((Math.atan2(dz, dx) / Math.PI * 180 + 360) % 60 + 7.5) % 60;
    let id = B.PLATE;
    if (Math.abs(d - 15) < .5 || Math.abs(d - 41) < .5 || Math.abs(dx) === Math.abs(dz) && d > 15 && d < 27) id = B.COIL;
    else if (d > 30 && d < 40 && !cross && sector < 26) id = B.TURF;
    put(x, g, z, id);
    if (d >= 27 && d < 29.6 && !cross) box(x, g - 1, z, x, g, z, B.WATER);
    if (d > 43.4 && !cross) put(x, g + 1, z, B.COPPER);
  }
  for (const [ti, t] of TOWERS.entries()) { const frame = ti % 2 ? B.COPPER : B.TILE, band = ti % 2 ? B.COPPER : B.PLATE; // stepped glass towers: ride the spring pads from ledge to ledge
    put(t.x + (t.x < cx ? 5 : -5), g, t.z, B.SPRING);
    for (let i = 0; i < t.n; i++) {
      const r = 4 - i, y = g + 1 + i * 8;
      for (let k = 0; k < 8; k++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
        const ea = Math.abs(a) === r, eb = Math.abs(b) === r;
        put(t.x + a, y + k, t.z + b, k === 7 ? (ea || eb ? frame : B.PLATE) : ea && eb ? frame : ea || eb ? (k === 3 ? band : B.GLASS) : B.AIR);
      }
      put(t.x, y + 6, t.z, B.LAMP); if (i < t.n - 1) put(t.x + (i & 1 ? -r : r), y + 7, t.z, B.SPRING);
    }
    box(t.x - 1, g + 1, t.z + (t.z < cz ? 4 : -4), t.x + 1, g + 2, t.z + (t.z < cz ? 4 : -4), B.AIR); put(t.x, g + 1 + t.n * 8, t.z, B.COPPER); put(t.x, g + 2 + t.n * 8, t.z, B.LAMP);
  }
  for (const a of [-15, 15]) for (const b of [-15, 15]) { // glasshouses
    const x = cx + a, z = cz + b;
    for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) for (let j = 0; j <= 5; j++) { const d = Math.hypot(i, j, k); if (d < 4.4 && !j) put(x + i, g, z + k, B.TURF); if (d >= 4.4 && d < 5.4) put(x + i, g + 1 + j, z + k, j ? B.GLASS : B.COPPER); }
    for (let i = -1; i <= 1; i++) box(x + i, g + 1, z - Math.sign(b) * 5, x + i, g + 2, z - Math.sign(b) * 4, B.AIR);
    for (let j = 1; j < 4; j++) put(x, g + j, z, B.TIMBER); disc(x, g + 4, z, 1.6, a * b > 0 ? B.BLOSSOM : B.MAPLE); for (const [i, k] of [[2, 1], [-2, 2], [1, -3], [-3, -1]]) put(x + i, g + 1, z + k, B.GRAIN);
  }
  for (let y = 0; y <= 30; y++) { // the spire: four legs that meet above the dynamo
    const span = y => Math.round(9 * (1 - y / 30) ** 1.35), o = span(y), was = y ? span(y - 1) : o;
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (let i = o; i <= Math.max(o, was); i++) for (let j = o; j <= Math.max(o, was); j++) put(cx + a * i, g + 1 + y, cz + b * j, y % 6 === 5 ? B.COIL : B.COPPER);
    if (y === 13 || y === 21) for (let i = -o; i <= o; i++) for (const s of [-o, o]) { put(cx + i, g + 1 + y, cz + s, B.COPPER); put(cx + s, g + 1 + y, cz + i, B.COPPER); }
  }
  box(cx, g + 30, cz, cx, g + 36, cz, B.COIL); put(cx, g + 37, cz, B.LAMP);
  box(cx - 2, g + 1, cz - 2, cx + 2, g + 1, cz + 2, B.COPPER); box(cx - 1, g + 2, cz - 1, cx + 1, g + 2, cz + 1, B.PLATE); put(cx, g + 3, cz, B.CORE);
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * Math.PI * 2, d = i & 1 ? 23 : 42, x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d); if (get(x, g + 1, z)) continue; box(x, g + 1, z, x, g + 3, z, B.COPPER); put(x, g + 4, z, B.LAMP); }
  ringGate(cx, g, cz + 34, B.COPPER, B.COIL);
}

/* ---------- the Spectral Land: quiet islands over mist ---------- */
const ISLES = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * Math.PI * 2 + .3; return { x: Math.round(196 + Math.cos(a) * 43), z: Math.round(336 + Math.sin(a) * 43), r: 9 + i * 5 % 3, y: 27 + i * 4 % 8 }; });
function spectral() {
  const { x: cx, z: cz, base: g } = SPEC, all = [{ x: cx, z: cz, r: 27, y: g, main: true }, ...ISLES];
  for (let z = 256; z < 416; z++) for (let x = 128; x < W; x++) {
    realmMap[x + z * W] = 5;
    for (const q of all) {
      const raw = Math.hypot(x - q.x, z - q.z), d = raw + (fbm(x * .07, z * .07, 90) - .5) * 8; if (d >= q.r) continue;
      const k = 1 - d / q.r, top = q.y + (raw < (q.main ? 13 : 4) ? 0 : Math.round((fbm(x * .06, z * .06, 95) - .42) * 9 * Math.min(1, k * 2.5)));
      const low = top - 2 - Math.floor(k ** .7 * 12 + noise2(x * .3, z * .3, 97) * 4);
      for (let y = Math.max(2, low); y <= top; y++) put(x, y, z, y === top ? B.MOSS : y === low && hash(x, 98, z) < .1 ? B.MOON : B.HUSH);
    }
  }
  for (const q of ISLES) { // ghostwood bridges
    const n = Math.hypot(q.x - cx, q.z - cz), ux = (q.x - cx) / n, uz = (q.z - cz) / n; let y0 = groundY(cx + ux * 17, cz + uz * 17) - 1;
    for (let s = 17; s < n - 3; s += .5) { const y = Math.round(lerp(y0, q.y, (s - 17) / (n - 20))); for (let w = -1; w <= 1; w++) { const x = Math.round(cx + ux * s - uz * w), z = Math.round(cz + uz * s + ux * w); put(x, y, z, B.PALE); for (let h = 1; h < 4; h++) put(x, y + h, z, B.AIR); } }
  }
  for (let z = 270; z < 404; z++) for (let x = 134; x < W - 6; x++) {
    const y = groundY(x, z), a = hash(x, 99, z), d = Math.hypot(x - cx, z - cz); if (y < 6 || data[at(x, y - 1, z)] !== B.MOSS || d < 12 || Math.abs(x - cx) < 3 && z > cz) continue;
    if (x % 6 === 2 && z % 6 === 3 && a < .5) willow(x, y, z); else if (a > .92) put(x, y, z, B.LILY);
  }
  ISLES.forEach((q, i) => { if (i % 2) return; box(q.x - 3, q.y + 1, q.z - 3, q.x + 3, q.y + 7, q.z + 3, B.AIR); box(q.x - 3, q.y, q.z - 3, q.x + 3, q.y, q.z + 3, B.PALE); for (const a of [-2, 2]) for (const b of [-2, 2]) box(q.x + a, q.y + 1, q.z + b, q.x + a, q.y + 4, q.z + b, B.PALE); for (let k = 0; k < 3; k++) box(q.x - 3 + k, q.y + 5 + k, q.z - 3 + k, q.x + 3 - k, q.y + 5 + k, q.z + 3 - k, B.HUSH); put(q.x, q.y + 4, q.z, B.LANTERN); });
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 9; j++) if (Math.hypot(i, Math.min(j, 0)) < 5.4 && Math.abs(i) < (j > 4 ? 2 : 6)) put(cx + i, g, cz + j, B.PALE);
  ringGate(cx, g, cz, B.MOON, B.MOON);
}
function willow(x, y, z) { // glowing canopy with trailing strands
  const t = 5 + (hash(x, 8, z) * 3 | 0); for (let i = 0; i < t; i++) put(x, y + i, z, B.PALE);
  disc(x, y + t, z, 3.2, B.WILLOW); disc(x, y + t + 1, z, 1.9, B.WILLOW);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const d = Math.hypot(i, j); if (d < 2.6 || d > 3.2) continue; const n = hash(x + i, 11, z + j) * 5 | 0; for (let k = 1; k <= n; k++) if (!get(x + i, y + t - k, z + j)) put(x + i, y + t - k, z + j, B.WILLOW); }
}
/* ---------- the Whispering Woods: an old forest around a hollow tree ---------- */
const NESTS = [[17, 17], [-17, 17], [-17, -17], [17, -17]].map(([a, b]) => ({ x: WOOD.x + a, z: WOOD.z + b })), DECK = WOOD.base + 11;
function woods() {
  const { x: cx, z: cz, base: g } = WOOD, river = z => cx - 40 + Math.sin(z * .07) * 6;
  for (let z = 416; z < D; z++) for (let x = 0; x < W; x++) {
    const dx = x - cx, dz = z - cz, raw = Math.hypot(dx, dz), d = raw + (fbm(x * .035, z * .035, 112) - .5) * 26; realmMap[x + z * W] = 6;
    let h = g + (fbm(x * .03, z * .03, 110) - .42) * 17 + (noise2(x * .1, z * .1, 114) - .5) * 2;
    const flat = Math.min(raw - 25, dz > 0 ? Math.hypot(dx, Math.max(0, dz - 35)) - 5 : 99); // the glade, and the path in from the gate
    h = lerp(g, h, sstep(0, 11, flat)); h = lerp(h, 7, sstep(49, 63, d)); h = clamp(Math.round(lerp(13, h, sstep(1.5, 10, Math.abs(x - river(z))))), 5, 34);
    const beach = h <= SEA + 1, path = Math.abs(dx) < 2.2 + noise2(z * .3, x * .3, 116) && dz > 6 && dz < 42, top = beach ? B.SAND : path || noise2(x * .13, z * .13, 115) > .68 ? B.LITTER : B.FERNTURF;
    data[at(x, 0, z)] = B.DEEP;
    for (let y = 1; y <= h; y++) data[at(x, y, z)] = y === h ? top : y > h - 4 ? (beach ? B.SAND : B.LOAM) : y < 20 && hash(x >> 1, (y >> 1) + 900, z >> 1) < .013 ? B.STAR : B.SLATE;
    for (let y = h + 1; y <= SEA; y++) data[at(x, y, z)] = B.WATER;
  }
  listeningTree(cx, g, cz);
  for (let z = 424; z < D - 8; z++) for (let x = 40; x < W - 40; x++) {
    const y = floorBelow(x, 36, z), id = get(x, y - 1, z), raw = Math.hypot(x - cx, z - cz), a = hash(x, 77, z); if (id !== B.FERNTURF && id !== B.LITTER || y <= SEA + 2 || get(x, y, z)) continue;
    const road = Math.abs(x - cx) < 6 && z > cz && z < cz + 44, spot = x % 7 === (hash(x / 7 | 0, 3, z / 7 | 0) * 5 | 0) && z % 7 === (hash(x / 7 | 0, 4, z / 7 | 0) * 5 | 0);
    if (spot && raw > 28 && !road && a < .86) elder(x, y, z);
    else if (spot && raw > 12 && raw < 28 && Math.abs(x - cx) > 4 && !NESTS.some(q => Math.hypot(x - q.x, z - q.z) < 7) && a < .5) parasol(x, y, z);
    else if (id === B.FERNTURF && a > .8 && a < .965) put(x, y, z, B.FERN); else if (a > .991 && Math.abs(x - cx) > 2) put(x, y, z, B.GLOWCAP);
  }
  for (const z of [cz - 14, cz + 16]) { const x0 = Math.round(river(z)); let l = x0, r = x0; while (get(l, SEA + 2, z) === 0 && l > x0 - 14) l--; while (get(r, SEA + 2, z) === 0 && r < x0 + 14) r++; box(l, SEA + 2, z - 1, r, SEA + 2, z + 1, B.BARK); box(l, SEA + 3, z - 1, r, SEA + 6, z + 1, B.AIR); } // fallen-log bridges
  ringGate(cx, g, cz + 34, B.BARK, B.LEAF);
}
function elder(x, y, z) { // tall forest trees whose canopies touch
  const big = hash(x, 12, z) < .34, t = 9 + (hash(x, 8, z) * 6 | 0), leaf = hash(x, 13, z) < .2 ? B.AMBER : B.LEAF, R = big ? 4.6 : 3.7;
  for (let i = -1; i < t; i++) { put(x, y + i, z, B.BARK); if (big) { put(x + 1, y + i, z, B.BARK); put(x, y + i, z + 1, B.BARK); put(x + 1, y + i, z + 1, B.BARK); } }
  if (big) for (const [a, b] of [[-1, 0], [2, 1], [0, 2], [1, -1]]) box(x + a, y - 1, z + b, x + a, y + (hash(x + a, 14, z + b) * 2 | 0), z + b, B.BARK);
  const a = hash(x, 9, z) * 6.28, bx = Math.round(Math.cos(a) * 3), bz = Math.round(Math.sin(a) * 3);
  disc(x, y + t, z, R, leaf); disc(x, y + t + 1, z, R - .6, leaf); disc(x, y + t + 2, z, R - 2.2, leaf); disc(x + bx, y + t - 3, z + bz, 2.2, leaf); put(x + Math.sign(bx), y + t - 3, z + Math.sign(bz), B.BARK);
  for (let i = 0; i < 5; i++) { const q = hash(x, 15 + i, z) * 6.28, vx = x + Math.round(Math.cos(q) * (R - .6)), vz = z + Math.round(Math.sin(q) * (R - .6)), n = 1 + (hash(vx, 16, vz) * 4 | 0); for (let k = 1; k <= n; k++) if (!get(vx, y + t - k, vz)) put(vx, y + t - k, vz, leaf); }
}
function parasol(x, y, z) { // giant caps
  const t = 3 + (hash(x, 8, z) * 3 | 0); for (let i = 0; i < t; i++) put(x, y + i, z, B.STALK); disc(x, y + t, z, 2.4, B.SHELF); disc(x, y + t + 1, z, 1.3, B.SHELF); put(x + 1, y, z + 1, B.GLOWCAP);
}
function listeningTree(cx, g, cz) {
  const TAU = Math.PI * 2, top = g + 27;
  for (let y = g - 2; y <= top; y++) for (let a = -13; a <= 13; a++) for (let b = -13; b <= 13; b++) { // buttressed trunk with a room inside
    const k = y - g, d = Math.hypot(a, b), root = Math.max(0, Math.cos(Math.atan2(b, a) * 6)) * 6 * Math.exp(-Math.max(0, k) / 3), R = 6.4 - k * .05 + root; if (d > R) continue;
    if (k > 0 && k < 10 && d < 4.3 - Math.max(0, k - 6) * .9) { put(cx + a, y, cz + b, B.AIR); continue; }
    put(cx + a, y, cz + b, k === 0 && d < 5 ? B.LITTER : B.BARK);
  }
  for (const s of [-1, 1]) for (let k = 1; k <= 4; k++) for (let b = 3; b <= 13; b++) for (let a = -2; a <= 2; a++) if (Math.abs(a) < (k > 3 ? 1.5 : 2.5)) put(cx + a, g + k, cz + b * s, B.AIR); // two doorways
  for (const [y, R, c] of [[24, 13, 1], [25, 16.5, 0], [26, 17.5, 0], [27, 16, 1], [28, 14, 0], [29, 11, 0], [30, 7, 1]]) for (let a = -20; a <= 20; a++) for (let b = -20; b <= 20; b++) { const d = Math.hypot(a, b) + (noise2(a * .35 + 60, b * .35 + 60, 118 + y) - .5) * 5; if (d < R && !get(cx + a, g + y, cz + b)) put(cx + a, g + y, cz + b, c && hash(a, y, b) < .35 ? B.AMBER : B.LEAF); }
  for (let i = 0; i < 40; i++) { const a = hash(i, 119, 1) * TAU, d = 9 + hash(i, 119, 2) * 7, x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d), n = 1 + (hash(i, 119, 3) * 6 | 0); for (let k = 0; k < n; k++) if (!get(x, g + 24 - k, z)) put(x, g + 24 - k, z, B.LEAF); if (i % 5 === 0) put(x, g + 23 - n, z, B.LANTERN); }
  const deck = (y, r0, r1) => { for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) { const d = Math.hypot(a, b); if (d >= r0 && d < r1) { put(cx + a, y, cz + b, B.PLANK); for (let k = 1; k < 4; k++) if (get(cx + a, y + k, cz + b) !== B.BARK) put(cx + a, y + k, cz + b, B.AIR); } } };
  deck(DECK, 5.4, 10.4); deck(g + 21, 4.6, 8.6);
  for (const q of NESTS) { // four lookout trees, joined to the middle by bridges
    for (let y = g; y <= g + 19; y++) disc2(q.x, y, q.z, y < g + 3 ? 2.9 : 2.2, B.BARK);
    for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const d = Math.hypot(a, b); if (d < 5.3 && d >= 2.3) put(q.x + a, DECK, q.z + b, B.PLANK); }
    for (const [y, R] of [[18, 5.5], [19, 7], [20, 6.2], [21, 4]]) disc(q.x, g + y, q.z, R, B.LEAF);
    const n = Math.hypot(q.x - cx, q.z - cz), ux = (q.x - cx) / n, uz = (q.z - cz) / n;
    for (let s = 9.5; s < n - 4; s += .4) for (let w = -1; w <= 1; w += .5) put(Math.round(cx + ux * s - uz * w), DECK, Math.round(cz + uz * s + ux * w), B.PLANK);
    put(q.x + Math.round(ux * 4), DECK + 1, q.z + Math.round(uz * 4), B.LANTERN);
  }
  for (let s = 0; s < 21; s++) { // shelf caps wind up the trunk
    const a = Math.PI * .25 + .35 + s * (s < 11 ? .235 : .25), r = s < 11 ? 8.7 : 7.9, x = Math.round(cx + Math.cos(a) * r), z = Math.round(cz + Math.sin(a) * r), y = g + 1 + s;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = 1; k < 4; k++) if (Math.hypot(x + i - cx, z + j - cz) > 6.3) put(x + i, y + k, z + j, B.AIR);
    for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + i, y, z + j, B.SHELF);
  }
  box(cx - 1, g + 1, cz - 1, cx + 1, g + 1, cz + 1, B.STALK); put(cx, g + 2, cz, B.STALK); put(cx, g + 3, cz, B.BRAZIER); put(cx, g + 8, cz, B.LANTERN);
  for (const [a, b] of [[3, 2], [-3, 2], [3, -2], [-3, -2]]) put(cx + a, g + 1, cz + b, B.GLOWCAP);
}
function disc2(cx, y, cz, r, id) { const n = Math.ceil(r); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= r * r) put(cx + i, y, cz + j, id); }
function post(x, y, z) { if (get(x, y, z)) return; put(x, y, z, B.TIMBER); put(x, y + 1, z, B.TIMBER); put(x, y + 2, z, B.LANTERN); }
function house(cx, g, cz, rx, rz) {
  box(cx - rx, g, cz - rz, cx + rx, g, cz + rz, B.PLANK);
  for (let y = 1; y <= 3; y++) for (let x = -rx; x <= rx; x++) for (let z = -rz; z <= rz; z++) {
    const ex = Math.abs(x) === rx, ez = Math.abs(z) === rz; if (!ex && !ez) continue;
    put(cx + x, g + y, cz + z, ex && ez ? B.TIMBER : y === 1 ? B.PLANK : (x + z) & 1 ? B.PAPER : B.PLANK);
  }
  const s = cz > MID ? -1 : 1; // door faces the tower
  box(cx, g + 1, cz + s * rz, cx, g + 2, cz + s * rz, B.AIR);
  put(cx + 1, g + 3, cz + s * (rz + 1), B.LANTERN);
  roof(cx, g + 4, cz, rx + 1, rz + 1, 4);
  put(cx - rx + 1, g + 1, cz, B.LANTERN);
}
function gate(x, y, z, alongX) {
  const p = (o, h, id) => alongX ? put(x + o, y + h, z, id) : put(x, y + h, z + o, id);
  for (let h = 0; h < 6; h++) { p(-3, h, B.BEAM); p(3, h, B.BEAM); }
  for (let o = -3; o <= 3; o++) p(o, 4, B.BEAM);
  for (let o = -4; o <= 4; o++) p(o, 6, B.TILE);
  p(0, 3, B.LANTERN);
}
function shrine(q) {
  const { x, z, base: g } = q;
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) if (Math.hypot(i, j) < 9) { box(x + i, g + 1, z + j, x + i, H - 1, z + j, B.AIR); if (Math.hypot(i, j) < 6) put(x + i, g, z + j, B.PATH); }
  box(x - 2, g + 1, z - 2, x + 2, g + 1, z + 2, B.SLATE); box(x - 1, g + 2, z - 1, x + 1, g + 2, z + 1, B.SLATE);
  put(x, g + 3, z, B.BRAZIER);
  for (const a of [-4, 4]) for (const b of [-4, 4]) { box(x + a, g + 1, z + b, x + a, g + 4, z + b, B.BEAM); put(x + a, g + 5, z + b, B.TILE); }
  gate(x, g + 1, z + (z < MID ? 7 : -7), 1);
}

/* ---------- shaders ---------- */
const U = { // shared uniforms
  uFog: { value: new THREE.Color(0xf3dcae) }, uNear: { value: 55 }, uFar: { value: 118 }, uSun: { value: new THREE.Color(1, 1, 1) },
  uTime: { value: 0 }, uNight: { value: 0 }, uEye: { value: new THREE.Vector3() },
};
const GLSL_NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const terrainMat = new THREE.ShaderMaterial({
  uniforms: U, extensions: { derivatives: true },
  vertexShader: `attribute vec3 col;attribute vec4 edge;attribute vec4 lit;varying vec3 vC,vW;varying vec4 vE,vL;varying vec2 vU;
  void main(){vC=col;vE=edge;vL=lit;vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform vec3 uFog,uSun,uEye;uniform float uNear,uFar,uNight;varying vec3 vC,vW;varying vec4 vE,vL;varying vec2 vU;${GLSL_NOISE}
  void main(){
    float dist=distance(vW,uEye);
    vec4 d=vec4(vU.x,1.-vU.x,vU.y,1.-vU.y)+(1.-step(.5,vE))*9.;
    float e=min(min(d.x,d.y),min(d.z,d.w));
    float px=max(fwidth(vU.x),fwidth(vU.y));
    float wob=vn(vW.xz*2.3+vW.y*3.1)*.022;
    if(vL.w>1.5){float gl=fract((vU.x+vU.y)*.5+.18);if(e>max(.075,px*1.2)&&!(gl>.40&&gl<.45)&&!(gl>.49&&gl<.51))discard;}
    float w=max(.026+wob,px*.8);
    float line=(1.-smoothstep(w,w+max(px,.012),e))*exp(-dist*.017);
    float grain=vn(vec2((vW.x+vW.z)*.8,vW.y*7.+(vW.x-vW.z)*3.));
    vec3 c=vC*(.955+.09*grain);
    float warm=max(vL.z,uNight*.55*max(0.,1.-dist/10.));
    vec3 light=uSun*vL.y*vL.x+vec3(1.,.74,.42)*warm*(.35+.65*uNight)*mix(vL.x,1.,.4);
    c=mix(c*light,vC*1.05,vL.w>1.5?.3:vL.w);
    c=mix(c,vec3(.09,.12,.2)*(.5+.5*uSun),line*.82);
    gl_FragColor=vec4(mix(c,uFog,smoothstep(uNear,uFar,dist)),1.);
  }`,
});
const waterMat = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false,
  vertexShader: `varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader: `uniform vec3 uFog,uSun,uEye;uniform float uNear,uFar,uTime;varying vec3 vW;${GLSL_NOISE}
  void main(){
    float dist=distance(vW,uEye);
    float n=vn(vW.xz*.16+uTime*.05)*3.+vn(vW.xz*.5-uTime*.08);
    float band=fract(n*1.6+vW.z*.12);
    float foam=smoothstep(.0,.05,band)*(1.-smoothstep(.09,.15,band));
    vec3 c=mix(vec3(.10,.32,.47),vec3(.24,.53,.62),vn(vW.xz*.07+uTime*.02));
    c=mix(c,vec3(.93,.93,.85),foam*.75*exp(-dist*.015));
    c=c*(uSun*.95+.05);
    gl_FragColor=vec4(mix(c,uFog,smoothstep(uNear,uFar,dist)),.84);
  }`,
});

/* ---------- chunk meshing ---------- */
const FACES = [
  { n: [1, 0, 0], o: [1, 0, 1], u: [0, 0, -1], v: [0, 1, 0], s: .84 }, { n: [-1, 0, 0], o: [0, 0, 0], u: [0, 0, 1], v: [0, 1, 0], s: .76 },
  { n: [0, 1, 0], o: [0, 1, 1], u: [1, 0, 0], v: [0, 0, -1], s: 1 }, { n: [0, -1, 0], o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], s: .55 },
  { n: [0, 0, 1], o: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], s: .9 }, { n: [0, 0, -1], o: [1, 0, 0], u: [-1, 0, 0], v: [0, 1, 0], s: .68 },
];
const AO = [.56, .72, .87, 1], CORNER = [[0, 0], [1, 0], [1, 1], [0, 1]];
const chunks = Array.from({ length: NC * NCZ }, (_, i) => ({ cx: i % NC, cz: i / NC | 0, mesh: null, water: null, dirty: true }));
const worldGroup = new THREE.Group();

function skyAt(x, y, z) {
  let s = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const X = x + i, Z = z + j; s += X < 0 || Z < 0 || X >= W || Z >= D || y > hmap[X + Z * W] ? 1 : .46; }
  return s / 9;
}
function buildChunk(c) {
  c.dirty = false;
  const pos = [], uv = [], col = [], edge = [], lit = [], idx = [], wp = [], wi = [];
  const x0 = c.cx * CS, z0 = c.cz * CS;
  const near = [];
  for (const i of lights) {
    const lx = i % W, lz = (i / W | 0) % D;
    if (lx > x0 - 15 && lx < x0 + CS + 15 && lz > z0 - 15 && lz < z0 + CS + 15) near.push([lx, i / (W * D) | 0, lz, DEF[data[i]].light]);
  }
  const lamp = (x, y, z) => { let m = 0; for (const l of near) { const k = 1 - Math.hypot(x - l[0], y - l[1], z - l[2]) / l[3]; if (k > m) m = k; } return m; };
  const push = (P, a, b, C, E, L) => { pos.push(P[0], P[1], P[2]); uv.push(a, b); col.push(C[0], C[1], C[2]); edge.push(E[0], E[1], E[2], E[3]); lit.push(L[0], L[1], L[2], L[3]); };
  const ALL = [1, 1, 1, 1], NONE = [0, 0, 0, 0], CREAMY = [.97, .91, .78];
  for (let y = 0; y < H; y++) for (let z = z0; z < z0 + CS; z++) for (let x = x0; x < x0 + CS; x++) {
    const id = data[at(x, y, z)]; if (!id) continue;
    const d = DEF[id];
    if (id === B.WATER) {
      if (get(x, y + 1, z) !== B.WATER && !op(x, y + 1, z)) { const b = wp.length / 3, Y = y + .88; wp.push(x, Y, z + 1, x + 1, Y, z + 1, x + 1, Y, z, x, Y, z); wi.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      continue;
    }
    const tint = .94 + noise2(x * .09, z * .09, 80) * .12;
    if (d.plant) {
      const s = skyAt(x, y, z), l = lamp(x, y, z);
      for (let k = 0; k < 5; k++) {
        const a = hash(x, k + 20, z) * 6.28, px = x + .2 + hash(x, k + 30, z) * .6, pz = z + .2 + hash(x, k + 40, z) * .6, h = .45 + hash(x, k + 50, z) * .5, dx = Math.cos(a) * .07, dz = Math.sin(a) * .07;
        const b = pos.length / 3, lean = (hash(x, k + 60, z) - .5) * .3;
        push([px - dx, y, pz - dz], 0, 0, d.side, NONE, [1, s, l, d.glow]); push([px + dx, y, pz + dz], 1, 0, d.side, NONE, [1, s, l, d.glow]); push([px + lean, y + h, pz + lean], .5, 1, d.top, NONE, [1, s, l, d.glow]);
        idx.push(b, b + 1, b + 2, b, b + 2, b + 1);
      }
      continue;
    }
    for (let f = 0; f < 6; f++) {
      const F = FACES[f], n = F.n, u = F.u, v = F.v, nx = x + n[0], ny = y + n[1], nz = z + n[2];
      if (!d.box && op(nx, ny, nz)) continue;
      if (!d.box && d.opaque === false && get(nx, ny, nz) === id) continue;
      if (y === 0 && f === 3) continue;
      const base = f === 2 ? d.top : d.side, C = [base[0] * tint, base[1] * tint, base[2] * tint];
      const s = skyAt(nx, ny, nz), l = lamp(nx, ny, nz), b = pos.length / 3;
      if (d.box) {
        for (const q of d.stem ? [d.box, d.stem] : [d.box]) {
          const n0 = pos.length / 3;
          for (const [a, e] of CORNER) {
            const P = [0, 1, 2].map(i => { const t = F.o[i] + u[i] * a + v[i] * e; return [x, y, z][i] + (t ? q[i + 3] : q[i]); });
            push(P, a, e, q === d.stem ? CREAMY : C, ALL, [F.s, s, l, id === B.LIT ? (f === 2 ? 1 : 0) : d.glow]);
          }
          idx.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3);
        }
        continue;
      }
      const flat = (sx, sy, sz) => op(x + sx, y + sy, z + sz) && !op(nx + sx, ny + sy, nz + sz) ? 0 : 1;
      const E = d.tiled ? ALL : [flat(-u[0], -u[1], -u[2]), flat(u[0], u[1], u[2]), flat(-v[0], -v[1], -v[2]), flat(v[0], v[1], v[2])];
      const ao = [];
      for (const [a, e] of CORNER) {
        const i = a * 2 - 1, j = e * 2 - 1;
        const s1 = op(nx + u[0] * i, ny + u[1] * i, nz + u[2] * i), s2 = op(nx + v[0] * j, ny + v[1] * j, nz + v[2] * j);
        const k = s1 && s2 ? 0 : 3 - s1 - s2 - op(nx + u[0] * i + v[0] * j, ny + u[1] * i + v[1] * j, nz + u[2] * i + v[2] * j);
        ao.push(k);
        push([x + F.o[0] + u[0] * a + v[0] * e, y + F.o[1] + u[1] * a + v[1] * e, z + F.o[2] + u[2] * a + v[2] * e], a, e, C, E, [F.s * AO[k], s, l, d.glass ? 2 : d.glow]);
      }
      if (ao[0] + ao[2] < ao[1] + ao[3]) idx.push(b + 1, b + 2, b + 3, b + 1, b + 3, b); else idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  for (const k of ['mesh', 'water']) if (c[k]) { worldGroup.remove(c[k]); c[k].geometry.dispose(); c[k] = null; }
  const geo = (P, I, extra) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    for (const [n, a, s] of extra) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    g.setIndex(I); g.computeBoundingSphere(); return g;
  };
  if (idx.length) { c.mesh = new THREE.Mesh(geo(pos, idx, [['uv', uv, 2], ['col', col, 3], ['edge', edge, 4], ['lit', lit, 4]]), terrainMat); worldGroup.add(c.mesh); }
  if (wi.length) { c.water = new THREE.Mesh(geo(wp, wi, []), waterMat); c.water.renderOrder = 2; worldGroup.add(c.water); }
}
function dirtyAround(x, z, r) {
  for (let cz = Math.max(0, (z - r) / CS | 0); cz <= Math.min(NCZ - 1, (z + r) / CS | 0); cz++)
    for (let cx = Math.max(0, (x - r) / CS | 0); cx <= Math.min(NC - 1, (x + r) / CS | 0); cx++) chunks[cx + cz * NC].dirty = true;
}
function buildSome(px, pz, budgetMs) { // nearest dirty chunks first
  const t = performance.now(), todo = chunks.filter(c => c.dirty);
  if (!todo.length) return 0;
  const D = c => (c.cx * CS + 8 - px) ** 2 + (c.cz * CS + 8 - pz) ** 2;
  todo.sort((a, b) => D(a) - D(b));
  let n = 0;
  for (const c of todo) { buildChunk(c); n++; if (performance.now() - t > budgetMs) break; }
  return todo.length - n;
}
function setBlock(x, y, z, id) { // player edits: stored, relit and remeshed
  if (x < 0 || z < 0 || x >= W || z >= D || y < 1 || y >= H) return;
  const i = at(x, y, z), old = data[i];
  data[i] = id; edits[i] = id; skyline(x, z);
  if (DEF[old].light) lights = lights.filter(l => l !== i);
  if (DEF[id].light) lights.push(i);
  if (isWard(old)) wards = wards.filter(l => l !== i);
  if (isWard(id)) wards.push(i);
  dirtyAround(x, z, Math.max(DEF[old].light, DEF[id].light, 1));
}
function flood(x, y, z) { // water runs into a freshly opened cell
  const q = [[x, y, z]]; let n = 0;
  while (q.length && n < 80) {
    const [a, b, c] = q.shift(); if (get(a, b, c) !== B.AIR) continue;
    if (![[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(d => get(a + d[0], b + d[1], c + d[2]) === B.WATER)) continue;
    setBlock(a, b, c, B.WATER); n++;
    q.push([a + 1, b, c], [a - 1, b, c], [a, b - 1, c], [a, b, c + 1], [a, b, c - 1]);
  }
}
const lanternNear = (x, y, z, r) => wards.some(i => {
  const id = data[i], R = id === B.LIT || id === B.CORELIT ? r + 5 : r, dx = i % W + .5 - x, dz = (i / W | 0) % D + .5 - z, dy = (i / (W * D) | 0) + .5 - y;
  return dx * dx + dz * dz + dy * dy * .5 < R * R;
});
function convertEdits(old, depth) { // older saves used a shallower map: 256 rows, then 416
  const o = {}; for (const k in old) o[at(k % W, k / (W * depth) | 0, (k / W | 0) % depth)] = old[k]; return o;
}

/* ---------- physics and rays ---------- */
function blocked(x, y, z, hw, h) {
  for (let Y = Math.floor(y); Y <= Math.floor(y + h); Y++) for (let Z = Math.floor(z - hw); Z <= Math.floor(z + hw); Z++) for (let X = Math.floor(x - hw); X <= Math.floor(x + hw); X++) {
    const d = DEF[get(X, Y, Z)]; if (!d.solid) continue;
    const b = d.box; if (!b) return true;
    if (x + hw > X + b[0] && x - hw < X + b[3] && z + hw > Z + b[2] && z - hw < Z + b[5] && y + h > Y + b[1] && y < Y + b[4]) return true;
  }
  return false;
}
function moveBody(e, dt) { // e: {p, v, hw, h}
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(e.v.x), Math.abs(e.v.y), Math.abs(e.v.z)) * dt / .4)), s = dt / n;
  e.ground = false; e.wall = false;
  for (let i = 0; i < n; i++) for (const a of ['x', 'z', 'y']) {
    const old = e.p[a], d = e.v[a] * s; if (!d) continue;
    e.p[a] = old + d;
    if (!blocked(e.p.x, e.p.y, e.p.z, e.hw, e.h)) continue;
    let lo = 0, hi = 1;
    for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; e.p[a] = old + d * m; if (blocked(e.p.x, e.p.y, e.p.z, e.hw, e.h)) hi = m; else lo = m; }
    e.p[a] = old + d * lo;
    if (a === 'y') { if (d < 0) e.ground = true; } else e.wall = true;
    e.v[a] = 0;
  }
  keepIn(e.p);
}
function keepIn(p) { // the Spectral Land is walled off from the living world
  if (zoneAt(p.x, p.z) === 2) { p.x = clamp(p.x, 130, W - 2); p.z = clamp(p.z, 258, 414); return; }
  p.x = clamp(p.x, 2, W - 2); p.z = clamp(p.z, 2, D - 2); if (p.z <= 254 || p.z >= 418 || p.x <= 126) return;
  const n = p.z - 254, s = 418 - p.z, w = p.x - 126, m = Math.min(n, s, w); if (m === n) p.z = 254; else if (m === s) p.z = 418; else p.x = 126;
}
function floorBelow(x, y, z) { for (let Y = Math.min(H - 1, Math.floor(y)); Y > 0; Y--) if (DEF[get(Math.floor(x), Y, Math.floor(z))].solid) return Y + 1; return 0; }
function raycast(o, d, max) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z), t = 0, n = [0, 0, 0];
  const st = [Math.sign(d.x), Math.sign(d.y), Math.sign(d.z)], D = [d.x, d.y, d.z], O = [o.x, o.y, o.z], c = [x, y, z];
  const inv = D.map(v => v ? Math.abs(1 / v) : Infinity), tm = D.map((v, i) => v ? ((v > 0 ? c[i] + 1 - O[i] : O[i] - c[i]) * inv[i]) : Infinity);
  while (t <= max) {
    const id = get(c[0], c[1], c[2]), q = DEF[id];
    if (id && id !== B.WATER) {
      if (!q.box) return { x: c[0], y: c[1], z: c[2], n, t, id };
      let a = 0, b = max; // slab test for slim blocks
      for (let i = 0; i < 3; i++) { const l = (c[i] + q.box[i] - O[i]) / (D[i] || 1e-9), h = (c[i] + q.box[i + 3] - O[i]) / (D[i] || 1e-9); a = Math.max(a, Math.min(l, h)); b = Math.min(b, Math.max(l, h)); }
      if (a <= b) return { x: c[0], y: c[1], z: c[2], n: n[0] || n[1] || n[2] ? n : [0, 1, 0], t: a, id };
    }
    const i = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2;
    t = tm[i]; tm[i] += inv[i]; c[i] += st[i]; n = [0, 0, 0]; n[i] = -st[i];
  }
  return null;
}
