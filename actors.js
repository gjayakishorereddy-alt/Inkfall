'use strict';
/* Inkfall: everyone who moves. Wardens, villagers and the bell dragon by day, the Hollow Host by night. */

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf3dcae, 55, 118);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a6a, .7), sunLight = new THREE.DirectionalLight(0xfff2dc, .55);
scene.add(hemi, sunLight, sunLight.target, worldGroup);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

/* ---------- model kit: merged, vertex-coloured parts with an ink outline ---------- */
const toon = new THREE.MeshLambertMaterial({ vertexColors: true });
const toonGlow = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x334466 });
const inkLine = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { uFog: U.uFog, uNear: U.uNear, uFar: U.uFar, uW: { value: .022 } },
  vertexShader: `uniform float uW;varying float vD;void main(){vec4 m=modelViewMatrix*vec4(position+normal*uW,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform vec3 uFog;uniform float uNear,uFar;varying float vD;void main(){gl_FragColor=vec4(mix(vec3(.07,.09,.16),uFog,smoothstep(uNear,uFar,vD)),1.);}`,
});
const inkLineBig = inkLine.clone(); Object.assign(inkLineBig.uniforms, { uFog: U.uFog, uNear: U.uNear, uFar: U.uFar }); inkLineBig.uniforms.uW.value = .06;

const G = {
  cyl: (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), cone: (r, h, n = 9) => new THREE.ConeGeometry(r, h, n),
  ball: (r, d = 1) => new THREE.IcosahedronGeometry(r, d), box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  ring: (r, t) => new THREE.TorusGeometry(r, t, 5, 12),
};
function merge(parts) { // [geometry, colour, [x,y,z], [rx,ry,rz], [sx,sy,sz]]
  const P = [], N = [], C = [], m = new THREE.Matrix4(), e = new THREE.Euler();
  for (const [g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of parts) {
    const q = g.index ? g.toNonIndexed() : g.clone(), k = hex(c);
    m.compose(V3(...p), new THREE.Quaternion().setFromEuler(e.set(...r)), V3(...s)); q.applyMatrix4(m);
    P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array);
    for (let i = 0; i < q.attributes.position.count; i++) C.push(...k);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return o;
}
function model(parts, mat = toon, line = inkLine) {
  const g = merge(parts), m = new THREE.Mesh(g, mat); if (line) m.add(new THREE.Mesh(g, line)); return m;
}
const INK = 0x1a2036, SKIN = [0xf0c9a0, 0xd9a274, 0xb57d55, 0x8c5c3e];

function makePerson(o) { // robe-shaped figures: no legs, just hem and sandals
  const g = new THREE.Group(), skin = o.skin || pick(SKIN), k = o.size || 1;
  const parts = [
    [G.cyl(.19, .43, .98), o.robe, [0, .62, 0]], [G.cyl(.4, .445, .12), o.trim, [0, .19, 0]], [G.cyl(.265, .3, .15), o.trim, [0, .84, 0]],
    [G.ball(.24), o.robe, [0, 1.08, 0], [0, 0, 0], [1.15, .55, .8]], [G.ball(.235), skin, [0, 1.38, 0]],
    [G.ball(.03, 0), INK, [-.085, 1.39, .215]], [G.ball(.03, 0), INK, [.085, 1.39, .215]],
  ];
  if (o.hat === 'cone') parts.push([G.cone(.5, .28, 11), 0xe0bd73, [0, 1.65, 0]], [G.cyl(.2, .2, .05), o.trim, [0, 1.54, 0]]);
  if (o.hat === 'bun') parts.push([G.ball(.25), INK, [0, 1.45, -.05], [0, 0, 0], [1, .9, .95]], [G.ball(.1), INK, [0, 1.72, -.06]], [G.cyl(.015, .015, .34, 4), 0xd8432b, [0, 1.72, -.06], [0, 0, 1.2]]);
  if (o.hat === 'fur') parts.push([G.cyl(.27, .3, .2), 0xf4f3ea, [0, 1.56, 0]], [G.ball(.24), o.trim, [0, 1.68, 0], [0, 0, 0], [1, .6, 1]]);
  if (o.hat === 'wrap') parts.push([G.cyl(.255, .265, .13), o.trim, [0, 1.54, 0]], [G.ball(.23), o.trim, [0, 1.58, -.01], [0, 0, 0], [1, .7, 1]]);
  if (o.hat === 'goggles') parts.push([G.ball(.25), o.trim, [0, 1.46, -.05], [0, 0, 0], [1, .85, .95]], ...[-1, 1].map(k => [G.cyl(.075, .085, .07, 8), 0x7ff0c4, [.095 * k, 1.55, .19], [1.2, 0, 0]]), [G.cyl(.012, .012, .26, 4), 0xb8703f, [.2, 1.72, -.05], [0, 0, -.3]], [G.ball(.04), 0xffc35c, [.24, 1.85, -.05]]);
  if (o.hat === 'hood') parts.push([G.ball(.27), o.cape, [0, 1.42, -.06], [0, 0, 0], [1, 1.05, .95]], [G.cone(.17, .42, 6), o.cape, [0, 1.72, -.2], [-.9, 0, 0]], [G.cone(.09, .26, 4), 0xe3b04b, [.17, 1.62, .04], [.2, 0, -.6], [1, 1, .4]]);
  if (o.warden) parts.push( // half-cape, collar and a crescent back-blade
    [G.cyl(.25, .47, .62, 7), o.cape, [0, .92, -.07], [.08, 0, 0], [1, 1, .9]], [G.cyl(.21, .24, .17), o.cape, [0, 1.2, 0]],
    [new THREE.TorusGeometry(.34, .03, 4, 12, 3.4), 0xdfe6e8, [0, .98, -.36], [0, 0, .7]], [G.ball(.07, 0), o.trim, [0, 1.13, .22]]);
  g.add(model(parts));
  const arm = s => {
    const a = new THREE.Group(); a.position.set(.27 * s, 1.08, 0);
    const p = [[G.cyl(.07, .13, .46, 6), o.warden ? o.cape : o.robe, [0, -.2, 0]], [G.ball(.07), skin, [0, -.46, 0]]];
    if (o.warden && s > 0) p.push([G.cyl(.025, .035, .2, 5), INK, [0, -.48, .1], [1.57, 0, 0]], [G.box(.035, .09, .72), 0xdfe6e8, [0, -.48, .54]]);
    a.add(model(p)); g.add(a); return a;
  };
  g.arms = [arm(-1), arm(1)];
  g.feet = [-1, 1].map(s => { const f = model([[G.box(.15, .08, .27), 0x6f4636]], toon, null); f.position.set(.14 * s, .05, .05); g.add(f); return f; });
  g.scale.setScalar(k); return g;
}
function swing(g, t, move) { // walk cycle
  g.children[0].position.y = Math.abs(Math.sin(t * 9)) * .06 * move; g.children[0].rotation.z = Math.sin(t * 9) * .05 * move;
  g.arms[0].rotation.x = Math.sin(t * 9) * .7 * move; if (!g.busy) g.arms[1].rotation.x = -Math.sin(t * 9) * .7 * move;
  g.arms[0].rotation.z = -.22; g.arms[1].rotation.z = .22;
  g.feet[0].position.z = .05 + Math.sin(t * 9) * .2 * move; g.feet[1].position.z = .05 - Math.sin(t * 9) * .2 * move;
}

/* ---------- particles ---------- */
const PN = 700, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), ps = new Float32Array(PN), pv = Array.from({ length: PN }, () => ({ v: V3(), life: 0, max: 1, g: 0, s: 0 }));
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pGeo.setAttribute('col', new THREE.BufferAttribute(pc, 3)); pGeo.setAttribute('size', new THREE.BufferAttribute(ps, 1));
const dotMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uFog: U.uFog, uNear: U.uNear, uFar: U.uFar },
  vertexShader: `attribute vec3 col;attribute float size;varying vec3 vC;varying float vD;void main(){vC=col;vec4 m=modelViewMatrix*vec4(position,1.);vD=length(m.xyz);gl_PointSize=min(90.,size*620./max(.6,-m.z));gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform vec3 uFog;uniform float uNear,uFar;varying vec3 vC;varying float vD;void main(){vec2 p=gl_PointCoord-.5;p.y*=1.35;if(dot(p,p)>.22)discard;gl_FragColor=vec4(mix(vC,uFog,smoothstep(uNear,uFar,vD)),.95);}`,
});
const pMesh = new THREE.Points(pGeo, dotMat); pMesh.frustumCulled = false; scene.add(pMesh);
let pi = 0;
function puff(x, y, z, c, n = 10, o = {}) {
  const k = Array.isArray(c) ? c : hex(c);
  for (let i = 0; i < n; i++) {
    const q = pv[pi], j = pi * 3, s = o.speed || 2.4; pi = (pi + 1) % PN;
    pp[j] = x + rnd(-.3, .3) * (o.spread || 1); pp[j + 1] = y + rnd(-.3, .3) * (o.spread || 1); pp[j + 2] = z + rnd(-.3, .3) * (o.spread || 1);
    const d = .8 + rnd(.35); pc[j] = k[0] * d; pc[j + 1] = k[1] * d; pc[j + 2] = k[2] * d;
    q.v.set(rnd(-s, s), rnd(0, s * 1.3), rnd(-s, s)); q.g = o.g === undefined ? 7 : o.g; q.s = (o.size || .13) * rnd(.6, 1.3); q.life = q.max = (o.life || .7) * rnd(.6, 1.2);
  }
}
function stepParticles(dt) {
  for (let i = 0; i < PN; i++) {
    const q = pv[i]; if (q.life <= 0) { ps[i] = 0; continue; }
    q.life -= dt; q.v.y -= q.g * dt; pp[i * 3] += q.v.x * dt; pp[i * 3 + 1] += q.v.y * dt; pp[i * 3 + 2] += q.v.z * dt; ps[i] = Math.max(0, q.s * Math.min(1, q.life / q.max * 1.8));
  }
  for (const k of ['position', 'col', 'size']) pGeo.attributes[k].needsUpdate = true;
}
// drifting motes that wrap around the player and change with the realm
const MN = 260, mp = new Float32Array(MN * 3), mc = new Float32Array(MN * 3), ms = new Float32Array(MN);
for (let i = 0; i < MN; i++) { mp[i * 3] = rnd(-24, 24); mp[i * 3 + 1] = rnd(-12, 14); mp[i * 3 + 2] = rnd(-24, 24); }
const mGeo = new THREE.BufferGeometry();
mGeo.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mGeo.setAttribute('col', new THREE.BufferAttribute(mc, 3)); mGeo.setAttribute('size', new THREE.BufferAttribute(ms, 1));
const motes = new THREE.Points(mGeo, dotMat); motes.frustumCulled = false; scene.add(motes);
function stepMotes(dt, c, t, night) {
  const q = REALMS[realmAt(c.x, c.z)], wrap = (v, o, r) => o + ((v - o + r) % (2 * r) + 2 * r) % (2 * r) - r;
  for (let i = 0; i < MN; i++) {
    const j = i * 3, f = q.fall * (.6 + (i % 7) * .12);
    mp[j] = wrap(mp[j] + (Math.sin(t * .7 + i) * .7 + .5) * dt, c.x, 24); mp[j + 1] = wrap(mp[j + 1] + f * dt, c.y, 13); mp[j + 2] = wrap(mp[j + 2] + Math.cos(t * .5 + i * 2) * .6 * dt, c.z, 24);
    const d = 1 - night * .45; mc[j] = q.mote[0] * d; mc[j + 1] = q.mote[1] * d; mc[j + 2] = q.mote[2] * d; ms[i] = q === WOOD || mp[j + 1] > hmap[clamp(mp[j] | 0, 0, W - 1) + clamp(mp[j + 2] | 0, 0, D - 1) * W] ? .075 : 0;
  }
  for (const k of ['position', 'col', 'size']) mGeo.attributes[k].needsUpdate = true;
}

/* ---------- day folk ---------- */
const WARDENS = [
  { name: 'Sennu', title: 'Petalreach warden', robe: 0x6b4a6e, cape: 0xe58f9b, trim: 0xf7ecd0, hat: 'bun', realm: 0 },
  { name: 'Halvek', title: 'Rimestep warden', robe: 0x3d5f78, cape: 0xe9eee8, trim: 0x8fc6d1, hat: 'fur', realm: 1 },
  { name: 'Orra', title: 'Kilnfold warden', robe: 0x5a3430, cape: 0xe0a34e, trim: 0xd8432b, hat: 'wrap', realm: 2 },
  { name: 'Tamsin', title: 'Reedmere warden', robe: 0x3f6450, cape: 0xbfcf74, trim: 0xe9d19a, hat: 'cone', realm: 3 },
  { name: 'Ilex', title: 'Arclight engineer', robe: 0x2f5a5e, cape: 0xd08a5a, trim: 0x7ff0c4, hat: 'goggles', realm: 4 },
  { name: 'Linden', title: 'Whispering Woods warden', robe: 0x4a4038, cape: 0x7fa64e, trim: 0xffc98a, hat: 'hood', realm: 5 },
];
const FOLK = {
  names: ['Bexley', 'Oduya', 'Marrow', 'Pim', 'Isolde', 'Quill', 'Tovi', 'Juniper', 'Wren', 'Hask', 'Lumi', 'Corin', 'Dova', 'Fenn', 'Nadi', 'Ottoline', 'Sable', 'Yarrow'],
  robes: [0xc9673f, 0x4f7f86, 0x86a85c, 0xe0a34e, 0x7a5f86, 0x2f5673, 0xb9656e], trims: [0xf7ecd0, 0x24465f, 0xe9d19a, 0xd8432b],
  town: ['When the sun drops, we go indoors. You should stand by a lantern.', 'The Hollow Host cannot bear lantern light. Ring your camp with it.', 'The shrines went cold the same night. Now ink walks around wearing masks.',
    'Have you met Carillon? The big dragon on the plaza. She is gentle, go and say good morning.', 'Rest at the tower bell if you want to wait for dusk or dawn.', 'Two timber and a drop of ink make a pair of lanterns. Spirit oil, basically.',
    'Wild grain makes rice cakes. Rice cakes make brave people.'],
  realm: [
    ['The petals never stop here. We sweep them just to feel useful.', 'Our shrine wants blossom, a good armful of it.', 'Climb to the canopy. You can see all four realms on a clear morning.'],
    ['Mind the lake ice. It holds, mostly.', 'The shrine wants blue ice and ink from the Host.', 'Starstone hides deep, under the old slate.'],
    ['The terraces stay warm from below. Good for clay, bad for sandals.', 'Emberstone glows in the cliff faces. The shrine is hungry for it.', 'Fire our clay and you have roof tile. Best roofs in six realms.'],
    ['Cut bamboo grows on you. Not literally. Mostly.', 'Our shrine takes bamboo and a little ink.', 'Tamsin runs across the water every morning. Show-off.'],
    ['Welcome to Arclight. The tide turns the wheels and the wheels light the lamps.', 'Stand on a yellow spring pad. Go on. Then lean toward the next ledge.', 'The pips deliver parcels all day and chase ink spirits all night. We only asked for the parcels.'],
    ['Keep your voice down. The trees repeat everything.', 'Our shrine sits inside the Listening Tree. It wants glowcaps, the little lit ones on the forest floor.', 'Shelf caps wind all the way up the great trunk. The bridges start halfway.'],
  ],
  moths: ['Psst. Starstone sleeps deep, under the old slate.', 'Psst. Spirits hate lantern light. Carry some.', 'Psst. The top deck is worth the climb.', 'Psst. Somebody in Hearthbell snores. We will not say who.', 'Psst. Under a leaf, everyone is the same size.'],
  pips: ['Beep. Parcel for you. Contents: good luck.', 'Boop. This unit has counted every lamp. There are many lamps.', 'Whirr. Ink spirits detected at night. Zapping is polite and brief.', 'Ping. You are taller than a parcel. Filing you under friend.'],
};
const folk = [];
function addFolk(o, x, z, lines, roam, body) {
  const y = standY(x, z), g = body || makePerson(o);
  const f = { kind: 'folk', g, name: o.name, title: o.title || 'Villager', warden: o.warden, realm: o.realm, lines, li: 0, home: V3(x + .5, y, z + .5), p: V3(x + .5, y, z + .5), v: V3(), hw: .3, h: 1.6, t: rnd(10), wait: rnd(3), dir: rnd(6.28), roam, away: false, spar: o.spar };
  scene.add(g); folk.push(f); return f;
}
function openSpot(x, z, r) { for (let i = 0; i < 40; i++) { const a = rnd(6.28), d = rnd(r * .4, r), X = Math.round(x + Math.cos(a) * d), Z = Math.round(z + Math.sin(a) * d), y = standY(X, Z), wood = zoneAt(X, Z) === 3; if (wood ? y === WOOD.base + 1 && !get(X, y, Z) && !get(X, y + 1, Z) : hmap[X + Z * W] === y - 1 && y > SEA && Math.abs(y - groundY(x + 6, z)) < 3) return [X, Z]; } return [Math.round(x + 5), Math.round(z)]; }
function populate() {
  folk.forEach(f => scene.remove(f.g)); folk.length = 0;
  const names = FOLK.names.slice(), someone = () => ({ name: names.shift() || 'Traveller', robe: pick(FOLK.robes), trim: pick(FOLK.trims), hat: pick(['cone', 'bun', 'wrap', 'cone']), size: rnd(.86, 1.02) });
  for (let i = 0; i < 6; i++) { const s = openSpot(MID, MID, 15); addFolk(someone(), s[0], s[1], [FOLK.town[i], FOLK.town[(i + 3) % 7]], 7); }
  SHRINES.forEach((q, r) => {
    for (let i = 0; i < 3; i++) { const s = r === 5 ? openSpot(q.x, q.z + 17, 8) : openSpot(q.x, q.z, 7.5); addFolk(r === 4 ? { ...someone(), hat: 'goggles', trim: pick([0xd08a5a, 0x4fd6ae]) } : someone(), s[0], s[1], FOLK.realm[r].slice(i).concat(FOLK.realm[r].slice(0, i)), 5); }
    const w = WARDENS[r]; addFolk({ ...w, warden: true }, q.x + (r === 5 ? 3 : 5), q.z + (r === 5 ? 13 : 0), null, 1.5);
  });
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + .6, f = addFolk({ name: `Pip ${['One', 'Two', 'Six', 'Nine', 'Eleven'][i]}`, title: 'Courier robot' }, Math.round(REALMS[4].x + Math.cos(a) * 19), Math.round(REALMS[4].z + Math.sin(a) * 19), [FOLK.pips[i % 4], FOLK.pips[(i + 1) % 4]], 6, makePip()); f.always = f.pip = true; f.zap = 0; }
  ['Hush', 'Flit', 'Sigh', 'Lull', 'Rustle'].forEach((name, i) => { // lantern moths: three on the forest floor, two up on the lookouts
    const n = NESTS[i % 4], f = i < 3 ? addFolk({ name, title: 'Lantern moth' }, WOOD.x + [-9, 11, 5][i], WOOD.z + [19, 14, 27][i], [FOLK.moths[i], FOLK.moths[(i + 3) % 5]], 7, makeMoth()) : addFolk({ name, title: 'Lantern moth' }, n.x + 3, n.z, [FOLK.moths[i], FOLK.moths[(i + 2) % 5]], 4, makeMoth());
    if (i > 2) f.p.y = f.home.y = DECK + 1; f.always = f.pip = f.moth = true; f.zap = Infinity;
  });
  // two wardens train on the plaza each morning
  const a = addFolk({ ...WARDENS[0], name: 'Ruka', title: 'Bell warden', realm: undefined, robe: 0x24465f, cape: 0xd8432b, warden: true, spar: 1 }, MID + 7, MID - 1, ['Morning drills. Left mouse swings your blade, F throws a star.', 'Press Space twice to leap again in midair. Shift dashes.'], 0);
  const b = addFolk({ ...WARDENS[1], name: 'Edda', title: 'Bell warden', realm: undefined, robe: 0x4a3a5e, cape: 0xe9d19a, warden: true, hat: 'cone', spar: 1 }, MID + 7, MID + 1, ['At night we hold the lantern line. Out there, it is up to you.', 'Relight the four old shrines and Carillon will hear you call from anywhere.'], 0);
  a.dir = 0; b.dir = Math.PI;
}
function stepFolk(dt, night, player) {
  for (const f of folk) {
    f.t += dt;
    if (f.ghost) { stepGhost(f, dt, player); continue; }
    if (f.pip) { stepPip(f, dt, night, player); continue; }
    if (night !== f.away) { f.away = night; f.g.visible = !night; if (!night) { f.p.copy(f.home); f.v.set(0, 0, 0); } if (f.p.distanceTo(player.p) < 60) puff(f.p.x, f.p.y + .9, f.p.z, 0xf7ecd0, 16, { g: -.6, size: .3, speed: 1.4, spread: 1.6 }); }
    if (f.away) continue;
    const far = f.p.distanceTo(player.p); f.g.visible = far < 105; if (far > 70) continue;
    let move = 0;
    if (f.spar && far > 3.2) { // practice bout
      const k = Math.sin(f.t * 5 + (f.dir ? 1.5 : 0)); f.g.busy = true; f.g.arms[1].rotation.x = -1.3 + k * .9; f.g.arms[0].rotation.x = -.5;
      f.g.position.copy(f.p); f.g.position.y += Math.max(0, Math.sin(f.t * 2.5 + f.dir)) * .5; f.g.position.z += Math.sin(f.t * 2.5) * .25; f.g.rotation.y = f.dir; continue;
    }
    f.g.busy = false;
    if (far < 3.2 || f.talking) { f.dir = Math.atan2(player.p.x - f.p.x, player.p.z - f.p.z); f.v.x = f.v.z = 0; }
    else if ((f.wait -= dt) < 0) {
      if (f.walk) { f.walk = false; f.wait = rnd(1, 4); f.v.x = f.v.z = 0; }
      else if (f.roam) { f.walk = true; f.wait = rnd(1.5, 4); f.dir = f.p.distanceTo(f.home) > f.roam ? Math.atan2(f.home.x - f.p.x, f.home.z - f.p.z) : rnd(6.28); }
    } else if (f.walk) { f.v.x = Math.sin(f.dir) * 1.3; f.v.z = Math.cos(f.dir) * 1.3; move = 1; }
    f.v.y -= 22 * dt; moveBody(f, dt); dragonNudge(f, 3, dt); if (f.wall && f.ground && f.walk) f.v.y = 7.6;
    if (get(f.p.x | 0, f.p.y | 0, f.p.z | 0) === B.WATER) { f.p.copy(f.home); f.v.set(0, 0, 0); }
    f.g.position.copy(f.p); let d = f.dir - f.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.g.rotation.y += d * Math.min(1, dt * 8); swing(f.g, f.t, move);
  }
}

/* ---------- Arclight's courier robots ---------- */
function makePip() {
  const g = new THREE.Group(), b = model([
    [G.ball(.34, 1), 0xf7ecd0, [0, 0, 0], [0, 0, 0], [1, .82, .92]], [G.cyl(.35, .35, .1, 12), 0xd08a5a, [0, -.03, 0]], [G.cyl(.17, .19, .1, 12), 0x24465f, [0, .06, .28], [1.45, 0, 0]],
    [G.cyl(.015, .015, .26, 4), 0xb8703f, [0, .4, 0]], [G.box(.34, .24, .28), 0xc99a68, [0, -.38, 0]], [G.box(.06, .25, .29), 0xd8432b, [0, -.38, 0]],
    ...[-1, 1].map(k => [G.cone(.09, .3, 5), 0xd08a5a, [.4 * k, 0, 0], [0, 0, -1.57 * k]]),
  ]);
  b.add(new THREE.Mesh(merge([[G.ball(.085), 0x9dffd8, [0, .07, .32]], [G.ball(.06), 0xffc35c, [0, .55, 0]]]), glowMat)); g.add(b); g.body = b; return g;
}
function makeMoth() { // a folded-paper moth with a lantern for a belly
  const g = new THREE.Group(), b = model([
    [G.ball(.2, 1), 0xf7ecd0, [0, .1, .18], [0, 0, 0], [1.1, .95, 1]], [G.ball(.2, 1), 0xb98655, [0, .02, -.08], [0, 0, 0], [1.05, 1, 1.1]], [G.ball(.045, 0), INK, [-.09, .14, .35]], [G.ball(.045, 0), INK, [.09, .14, .35]],
    ...[-1, 1].flatMap(k => [[G.cyl(.01, .018, .34, 4), INK, [.12 * k, .38, .24], [.4, 0, -.5 * k]], [G.ball(.045), 0xe58a4e, [.21 * k, .53, .31]]]),
  ]);
  b.add(new THREE.Mesh(merge([[G.cyl(.13, .17, .3, 8), 0xffd98a, [0, -.12, -.3], [.7, 0, 0]], [G.ball(.1), 0xffe9b8, [0, -.26, -.42]]]), glowMat));
  g.wings = [1, -1].map(k => { const w = model([[G.cyl(.5, .5, .025, 9), 0xe58a4e, [.55 * k, 0, .08], [0, 0, 0], [1.1, 1, .75]], [G.cyl(.33, .33, .035, 9), 0xf7ecd0, [.6 * k, 0, .08], [0, 0, 0], [1.1, 1, .7]], [G.cyl(.13, .13, .045, 8), 0x3b6f5c, [.66 * k, 0, .08]], [G.cyl(.32, .32, .025, 8), 0xc9913a, [.42 * k, -.01, -.38], [0, 0, 0], [1, 1, .9]]]); w.position.set(.1 * k, .1, 0); b.add(w); return w; });
  g.add(b); g.body = b; g.scale.setScalar(1.15); return g;
}
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
function stepPip(f, dt, night, player) {
  const far = f.p.distanceTo(player.p); f.g.visible = far < 105; if (far > 70) return;
  if (far < 2.8 || f.talking) f.dir = Math.atan2(player.p.x - f.p.x, player.p.z - f.p.z);
  else {
    if ((f.wait -= dt) < 0) { f.wait = rnd(1.5, 4); f.dir = f.p.distanceTo(f.home) > f.roam ? Math.atan2(f.home.x - f.p.x, f.home.z - f.p.z) : rnd(6.28); }
    const x = f.p.x + Math.sin(f.dir) * dt * 1.8, z = f.p.z + Math.cos(f.dir) * dt * 1.8; if (blocked(x, f.p.y + .1, z, .4, 1.4)) f.wait = 0; else { f.p.x = x; f.p.z = z; }
  }
  if (night && (f.zap -= dt) < 0) { const e = hollows.find(e => e.p.distanceTo(f.p) < 9); if (e) { f.zap = 1.6; hurtHollow(e, 2, 0, 0); skyBolt(V3(f.p.x, f.p.y + 1.2, f.p.z), V3(e.p.x, e.p.y + .8, e.p.z), .12); } }
  f.g.position.set(f.p.x, f.p.y + 1.15 + Math.sin(f.t * 2.4) * .12, f.p.z); f.g.rotation.y += Math.atan2(Math.sin(f.dir - f.g.rotation.y), Math.cos(f.dir - f.g.rotation.y)) * Math.min(1, dt * 6); f.g.body.rotation.z = Math.sin(f.t * 1.7) * .08;
  if (f.moth) { const a = Math.sin(f.t * 13) * .75; f.g.wings[0].rotation.z = a; f.g.wings[1].rotation.z = -a; if (Math.random() < dt * 2) puff(f.p.x, f.g.position.y - .3, f.p.z, 0xffdc9a, 1, { g: .5, speed: .3, size: .07, life: 1.4 }); }
}

/* ---------- the kind dead ---------- */
const ghostMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .8, emissive: 0x4f7a78 });
function makeGhost(o) { // rounded shawls that thin into a trailing ribbon, closed smiling eyes
  const g = new THREE.Group(), c = o.robe, smile = (x, y, r, flip) => [new THREE.TorusGeometry(r, .012, 4, 8, Math.PI), 0x2f4a5c, [x, y, .222], [flip ? Math.PI : 0, 0, 0]];
  const p = [
    [G.cyl(.17, .38, .62, 10), c, [0, .86, 0]], [G.ball(.38), c, [0, .58, 0], [0, 0, 0], [1, .5, 1]], [G.cone(.3, .7, 8), c, [0, .28, -.08], [Math.PI + .25, 0, 0]], [G.cone(.13, .55, 6), c, [0, -.06, -.26], [Math.PI + .9, 0, 0]],
    [G.cyl(.24, .33, .26, 10), o.shawl, [0, 1.08, 0]], [G.ball(.235, 2), 0xf4f6ea, [0, 1.38, 0]], smile(-.085, 1.4, .036), smile(.085, 1.4, .036), smile(0, 1.325, .05, true),
    [G.ball(.035), 0xffb9a0, [-.14, 1.34, .185]], [G.ball(.035), 0xffb9a0, [.14, 1.34, .185]],
    ...[-1, 1].map(k => [G.cone(.1, .46, 7), o.shawl, [.3 * k, .92, .12], [-.7, 0, .5 * k]]),
  ];
  if (o.look === 'bun') p.push([G.ball(.245), 0xdfe6e8, [0, 1.45, -.05], [0, 0, 0], [1, .85, .95]], [G.ball(.11), 0xdfe6e8, [0, 1.7, -.08]]);
  if (o.look === 'cap') p.push([G.cyl(.2, .26, .14, 9), o.shawl, [0, 1.58, 0]], [G.box(.3, .03, .18), o.shawl, [0, 1.53, .24]]);
  if (o.look === 'puff') p.push([G.cyl(.23, .21, .12, 9), 0xfffdf2, [0, 1.6, 0]], [G.ball(.27), 0xfffdf2, [0, 1.76, 0], [0, 0, 0], [1, .6, 1]]);
  if (o.look === 'flower') for (let i = 0; i < 6; i++) p.push([G.ball(.06), i % 2 ? 0xffd9b8 : 0xf0a8ae, [Math.cos(i * 1.05) * .2, 1.56, Math.sin(i * 1.05) * .2]]);
  const b = new THREE.Mesh(merge(p), ghostMat); b.renderOrder = 3; g.add(b); g.body = b; g.scale.setScalar(o.size || 1); return g;
}
const DEAD = [
  { name: 'Grandmother Ash', title: 'Weaver, long ago', look: 'bun', robe: 0xb9d8d4, shawl: 0xe8c9b8, lines: ['Oh, you came early, dear. Never mind. Nothing hurts here.', 'I wove the banners in Hearthbell. Are they still up? Good.'] },
  { name: 'Bram', title: 'Ferryman', look: 'cap', robe: 0xa9c8d8, shawl: 0x6f9ab0, lines: ['Easy now. Everyone wobbles the first time.', 'I rowed people across Reedmere for fifty years. This is just one more crossing.'] },
  { name: 'Little Noor', title: 'Hide-and-seek champion', look: 'flower', size: .72, robe: 0xd8e6c4, shawl: 0xf0b8b0, lines: ['You can see me! Do you want to play tag? I always win, I go through trees.', 'Carillon hums to us at night, from way up on the peaks. We hum back.'] },
  { name: 'Teodor', title: 'Baker', look: 'puff', robe: 0xe6dcc4, shawl: 0xc9b49a, lines: ['Sit, sit. I would offer you a rice cake, but you would drop it straight through me.', 'Eat before a fight next time, yes? Half of courage is lunch.'] },
  { name: 'Captain Vesper', title: 'Bell warden, retired', look: 'cap', robe: 0x9fb4cc, shawl: 0xc98a7a, lines: ['I fell to a Lank myself. Never saw the leap. Watch the legs, not the mask.', 'There is no shame in falling. I have checked with everyone here.'] },
  { name: 'Sister Wick', title: 'Lantern lighter', look: 'bun', robe: 0xcfe0c8, shawl: 0xe8d49a, lines: ['We light the willows so that nobody arrives in the dark.', 'Do you know what the spirits in masks are? People who got lost on the way here.'] },
  { name: 'Old Hollis', title: 'Gardener', look: 'flower', robe: 0xb4d0b8, shawl: 0x8fb89a, lines: ['Mind the lilies. No, go on, step on them. They do not mind either.', 'Whoever misses you is still up there. Best not keep them waiting.'] },
];
const FREED = ['Anselm', 'Ketty', 'Rook', 'Jory', 'Mabel', 'Osric'];
function populateGhosts(freed) {
  for (let i = folk.length - 1; i >= 0; i--) if (folk[i].ghost) { scene.remove(folk[i].g); folk[i].g.body.geometry.dispose(); folk.splice(i, 1); }
  const spots = [[-9, 6], [10, 3], [6, 12], [-7, -9], [9, -10], [-15, -2], [-4, 15], [15, 10], [-14, 12], [2, -16], [17, -4], [-18, 6], [-3, -20]];
  const add = (o, i) => { const x = SPEC.x + spots[i][0], z = SPEC.z + spots[i][1], f = addFolk(o, x, z, o.lines, 4, makeGhost(o)); f.p.y = f.home.y = floorBelow(x, SPEC.base + 4, z) || SPEC.base + 1; f.ghost = f.always = true; };
  DEAD.forEach(add);
  FREED.slice(0, Math.min(6, freed)).forEach((n, i) => add({ name: n, title: 'Freed spirit', look: ['cap', 'bun', 'flower'][i % 3], robe: 0xbcc4de, shawl: 0x8a90c0, lines: ['I wore a mask for a hundred nights. You cut it loose. Thank you.', 'It is quiet here. I had forgotten quiet.'] }, 7 + i));
}
function stepGhost(f, dt, player) {
  const far = f.p.distanceTo(player.p); f.g.visible = far < 100; if (!f.g.visible) return;
  const dx = player.p.x - f.p.x, dz = player.p.z - f.p.z, d = Math.hypot(dx, dz) || 1, helping = spirit && spirit.got.length < 3 && !spirit.got.includes(f.name); let vx = 0, vz = 0;
  if (f.talking || d < 2.7) f.dir = Math.atan2(dx, dz);
  else { // ghosts with a light to give drift over to you; the rest wander near home
    const go = helping && d < 15, tx = go ? dx / d : f.home.x + Math.cos(f.t * .2) * 3 - f.p.x, tz = go ? dz / d : f.home.z + Math.sin(f.t * .26) * 3 - f.p.z, n = Math.hypot(tx, tz) || 1, sp = go ? 1.9 : Math.min(.8, n); vx = tx / n * sp; vz = tz / n * sp;
    for (const o of folk) if (o !== f && o.ghost) { const a = f.p.x - o.p.x, b = f.p.z - o.p.z, q = Math.hypot(a, b); if (q < 1.6 && q > .01) { vx += a / q * 1.4; vz += b / q * 1.4; } }
    f.dir = Math.atan2(vx, vz);
  }
  f.p.x += vx * dt; f.p.z += vz * dt; const y = floorBelow(f.p.x, f.p.y + 2.2, f.p.z); if (y > 8) f.p.y += (y - f.p.y) * Math.min(1, dt * 3);
  f.g.position.set(f.p.x, f.p.y + .42 + Math.sin(f.t * 1.5) * .12, f.p.z); f.g.rotation.y += Math.atan2(Math.sin(f.dir - f.g.rotation.y), Math.cos(f.dir - f.g.rotation.y)) * Math.min(1, dt * 4); f.g.body.rotation.x = Math.hypot(vx, vz) * .09; f.g.body.rotation.z = Math.sin(f.t * 1.1) * .06;
  if (helping && Math.random() < dt * 5) puff(f.p.x, f.p.y + 1.5, f.p.z, 0xffe2a8, 1, { g: -.8, speed: .4, size: .1, life: 1.2 });
}

/* ---------- moving scenery ---------- */
const cityBits = new THREE.Group(), deadBits = new THREE.Group(), beams = new THREE.Group(), beamMat = new THREE.MeshBasicMaterial({ color: 0xffeeb8, transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false, fog: false }), rotors = [], pods = [], floaters = []; scene.add(cityBits, deadBits, beams);
function buildScenery() {
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 13 + i * 5 % 27, m = new THREE.Mesh(new THREE.CylinderGeometry(.7, 1.5 + i % 3 * .5, 26, 7, 1, true), beamMat); m.position.set(WOOD.x + Math.cos(a) * d, WOOD.base + 12, WOOD.z + Math.sin(a) * d); m.rotation.z = .24; m.renderOrder = 5; beams.add(m); }
  TOWERS.forEach((t, i) => { if (i % 2) return; const m = model([0, 1, 2].flatMap(k => [[G.box(.35, .08, 3.4), 0xf7ecd0, [Math.sin(k * 2.094) * 1.7, 0, Math.cos(k * 2.094) * 1.7], [.22, k * 2.094, 0]]]).concat([[G.cyl(.25, .3, .5), 0xd08a5a]])); m.position.set(t.x + .5, REALMS[4].base + 4.6 + t.n * 8, t.z + .5); cityBits.add(m); rotors.push(m); });
  for (let i = 0; i < 5; i++) { const m = model([[G.ball(1, 1), [0xd8432b, 0xf7ecd0, 0xffc35c, 0x4fd6ae, 0x2f5673][i], [0, 0, 0], [0, 0, 0], [.85, .75, 1.5]], [G.ball(.8, 1), 0x9adfd6, [0, .28, .55], [0, 0, 0], [.85, .7, 1]], [G.box(2.3, .08, .5), 0xd08a5a, [0, -.1, -.3]], [G.cone(.28, .7, 6), 0xd08a5a, [0, 0, -1.6], [-1.57, 0, 0]]]); cityBits.add(m); pods.push(m); }
  const lamp = merge([[G.cyl(.3, .24, .6, 8), 0xffdf9e], [G.cyl(.32, .32, .06, 8), 0xd8432b, [0, .32, 0]], [G.cyl(.25, .25, .06, 8), 0xd8432b, [0, -.32, 0]]]);
  for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(lamp, glowMat), a = rnd(6.28), d = rnd(9, 56); m.userData = { x: SPEC.x + Math.cos(a) * d, z: SPEC.z + Math.sin(a) * d, y: rnd(40), s: rnd(.35, .9) }; m.scale.setScalar(rnd(.6, 1.2)); deadBits.add(m); floaters.push(m); }
}
function stepScenery(dt, t, zone) {
  cityBits.visible = zone !== 2; deadBits.visible = zone === 2; beamMat.opacity = .1 * (1 - U.uNight.value) * (.8 + .2 * Math.sin(t * .4)); beams.visible = zone === 3 && beamMat.opacity > .01;
  if (zone === 2) for (const m of floaters) { const u = m.userData; u.y = (u.y + dt * u.s) % 40; m.position.set(u.x + Math.sin(t * .3 + u.x) * 1.5, 18 + u.y, u.z + Math.cos(t * .25 + u.z) * 1.5); m.rotation.z = Math.sin(t + u.x) * .1; }
  else { rotors.forEach((m, i) => m.rotation.y += dt * (1.2 + i * .25)); pods.forEach((m, i) => { const a = t * .16 + i * 1.257, y = REALMS[4].base + 15 + Math.sin(t * .7 + i * 2) * 1.2; m.position.set(REALMS[4].x + .5 + Math.cos(a) * 28, y, REALMS[4].z + .5 + Math.sin(a) * 28); m.rotation.set(0, -a, -.12); }); }
}

/* ---------- the Hollow Host ---------- */
const HOST = {
  murk: { name: 'Murk', hp: 8, speed: 2.5, dmg: 1, reach: 1.9, hw: .4, h: 1.4, ink: 1 },
  lank: { name: 'Lank', hp: 6, speed: 4.3, dmg: 1.5, reach: 2, hw: .35, h: 2.3, ink: 1 },
  drummer: { name: 'Drummer', hp: 11, speed: 1.9, dmg: 1.5, reach: 13, hw: .5, h: 1.7, ink: 2 },
};
const SHADE = 0x2a2f55, SHADE2 = 0x3d3f73, BONE = 0xf4ead2, GLARE = 0xff5a36;
const maskMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const mask = (y, z, s, tall) => [[G.ball(.3), BONE, [0, y, z], [0, 0, 0], [s, s * tall, s * .4]], [G.box(.16 * s, .05 * s, .06), GLARE, [-.12 * s, y + .04, z + .12 * s], [0, 0, -.35]], [G.box(.16 * s, .05 * s, .06), GLARE, [.12 * s, y + .04, z + .12 * s], [0, 0, .35]], [G.box(.03, .24 * s, .05), INK, [.03, y - .16 * s, z + .11 * s], [0, 0, .3]]];
function makeHollow(kind) {
  const g = new THREE.Group(); let p;
  if (kind === 'murk') p = [[G.ball(.5, 1), SHADE, [0, .5, 0], [0, 0, 0], [1, .85, 1]], [G.cone(.36, .8, 7), SHADE2, [0, 1.05, -.08], [-.25, 0, 0]], [G.ball(.22, 1), SHADE, [.42, .3, .1]], [G.ball(.18, 1), SHADE, [-.45, .25, -.1]], ...mask(.78, .38, 1, 1)];
  else if (kind === 'lank') p = [[G.cone(.34, 1.5, 6), SHADE, [0, 1.45, 0]], ...[-.24, .24].flatMap(x => [-.18, .18].map(z => [G.cyl(.03, .05, 1, 5), SHADE2, [x, .45, z], [z * 1.2, 0, -x * 1.2]])), [G.cyl(.02, .06, .9, 5), SHADE2, [.42, 1.3, .25], [1.1, 0, .5]], [G.cyl(.02, .06, .9, 5), SHADE2, [-.42, 1.3, .25], [1.1, 0, -.5]], ...mask(1.95, .16, .85, 1.7)];
  else p = [[G.ball(.6, 1), SHADE, [0, .7, 0], [0, 0, 0], [1, 1.05, .9]], [G.cyl(.36, .36, .4, 12), 0x8d3a2c, [0, .72, .55], [1.57, 0, 0]], [G.cyl(.33, .33, .42, 12), BONE, [0, .72, .55], [1.57, 0, 0]], [G.ring(.75, .04), 0xe0a34e, [0, 1.05, -.35]], ...mask(1.45, .3, 1.05, .9)];
  const body = model(p.slice(0, -4), toonGlow); body.add(new THREE.Mesh(merge(p.slice(-4)), maskMat)); g.add(body); g.body = body; return g;
}
const hollows = [], bolts = [];
function spawnHollow(kind, x, y, z) {
  const k = HOST[kind], g = makeHollow(kind); scene.add(g); puff(x, y + .5, z, SHADE, 16, { g: -1, size: .28 });
  const e = { kind, k, g, woke: false, hp: k.hp, p: V3(x, y, z), v: V3(), hw: k.hw, h: k.h, t: rnd(10), cool: 1, hurt: 0, frozen: 0, burn: 0 }; hollows.push(e); return e;
}
function hurtHollow(e, dmg, kx, kz) {
  e.hp -= dmg; e.hurt = .18; e.woke = true; e.v.x += kx * 7; e.v.z += kz * 7; e.v.y = Math.max(e.v.y, 3.5);
  puff(e.p.x, e.p.y + e.h * .6, e.p.z, e.frozen > 0 ? 0xb4dde2 : SHADE, 9);
}
const lightningMat = new THREE.MeshBasicMaterial({ color: 0xe6fbff, side: THREE.DoubleSide, fog: false });
function removeHollow(i, burst) {
  const e = hollows[i]; if (burst) { puff(e.p.x, e.p.y + .8, e.p.z, SHADE, 26, { size: .24, spread: 2 }); puff(e.p.x, e.p.y + 1, e.p.z, BONE, 8); }
  scene.remove(e.g); e.g.traverse(o => o.geometry && o.geometry.dispose()); hollows.splice(i, 1);
}
const boltGeo = G.ball(.2, 1), boltMat = new THREE.MeshBasicMaterial({ color: 0xff7a4a });
function stepHollows(dt, night, player, hooks) {
  for (let i = hollows.length - 1; i >= 0; i--) {
    const e = hollows[i]; e.t += dt; e.cool -= dt; e.hurt -= dt; e.frozen -= dt;
    if (e.burn > 0) { e.burn -= dt; e.hp -= 2.5 * dt; if (Math.random() < .3) puff(e.p.x, e.p.y + .8, e.p.z, 0xff8a3a, 1, { g: -2 }); }
    const dx = player.p.x - e.p.x, dz = player.p.z - e.p.z, d = Math.hypot(dx, dz) || 1, dy = player.p.y - e.p.y;
    if (e.hp <= 0) { removeHollow(i, true); hooks.kill(e); continue; }
    if (!night || d > 70) { removeHollow(i, d < 50); continue; }
    const lit = lanternNear(e.p.x, e.p.y, e.p.z, 5.2);
    if (e.frozen > 0) { e.v.x = e.v.z = 0; }
    else {
      const slow = e.hurt > 0 ? .1 : 1; let want = e.k.speed, sx = dx / d, sz = dz / d; if (d < 6 || !hooks.hushed()) e.woke = true;
      if (!e.woke) { const a = e.t * .3 + e.hw * 40; sx = Math.sin(a); sz = Math.cos(a); want *= .35; } // hush step: spirits wander until you are close
      else if (e.kind === 'drummer' && d < 11) want = d < 7 ? -e.k.speed : 0;
      if (e.woke && e.kind === 'lank' && e.ground && d < 7 && d > 3 && Math.random() < dt * 1.2) { e.v.y = 8; e.v.x = sx * 8; e.v.z = sz * 8; }
      const nx = e.p.x + sx * Math.sign(want) * 1.2, nz = e.p.z + sz * Math.sign(want) * 1.2;
      if (lit) { want = -Math.abs(want); e.hp -= dt * .8; if (Math.random() < .15) puff(e.p.x, e.p.y + 1, e.p.z, 0xffd98a, 1, { g: -2 }); }
      else if (lanternNear(nx, e.p.y, nz, 5.4)) { const a = Math.sin(e.t * .4 + i) > 0 ? 1 : -1; [sx, sz] = [-sz * a, sx * a]; want *= .6; }
      const f = Math.min(1, dt * 7 * slow); e.v.x += (sx * want - e.v.x) * f; e.v.z += (sz * want - e.v.z) * f;
      if (e.woke && e.cool < 0 && player.hp > 0) {
        if (e.kind === 'drummer') {
          if (d < e.k.reach + 3 && d > 2) {
            e.cool = 2.6; const m = new THREE.Mesh(boltGeo, boltMat); m.position.set(e.p.x, e.p.y + 1.1, e.p.z); scene.add(m);
            const v = V3(dx, dy + .4 + d * .07, dz).normalize().multiplyScalar(12); bolts.push({ m, v, life: 3, dmg: e.k.dmg }); hooks.sound('drum');
          }
        } else if (d < e.k.reach && Math.abs(dy) < 2) { e.cool = 1.1; e.lunge = .25; hooks.hit(e.k.dmg, sx, sz, e.k.name); }
      }
    }
    e.lunge = (e.lunge || 0) - dt;
    const wet = get(e.p.x | 0, (e.p.y + .3) | 0, e.p.z | 0) === B.WATER; e.v.y -= (wet ? -6 : 24) * dt; if (wet) e.v.y = Math.min(e.v.y, 2.5);
    const gap = 1.15 + e.hw; // never stand inside the player's view
    if (d < gap && Math.abs(dy) < 2.2) { const k = Math.min(9, (gap - d) * 14); e.v.x -= dx / d * k; e.v.z -= dz / d * k; }
    moveBody(e, dt); if (e.wall && e.ground) e.v.y = 8.4;
    e.g.position.copy(e.p); e.g.rotation.y = Math.atan2(dx, dz);
    const b = e.g.body, bob = e.frozen > 0 ? 0 : Math.sin(e.t * (e.kind === 'lank' ? 11 : 6));
    b.rotation.x = e.lunge > 0 ? .5 : 0; b.rotation.z = bob * .07; b.scale.set(1 + bob * .04, 1 - bob * .05, 1 + bob * .04); b.position.y = Math.abs(bob) * .06;
    b.material = e.hurt > 0 ? flashMat : e.frozen > 0 ? iceMat : toonGlow;
  }
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i]; b.life -= dt; b.v.y -= 3 * dt; b.m.position.addScaledVector(b.v, dt); const p = b.m.position;
    if (Math.random() < .6) puff(p.x, p.y, p.z, 0xff8a3a, 1, { g: -1, speed: .4, life: .4 });
    const hit = Math.hypot(p.x - player.p.x, p.y - player.p.y - .9, p.z - player.p.z) < .85;
    if (hit) hooks.hit(b.dmg, b.v.x / 12, b.v.z / 12, 'Drummer');
    if (hit || b.life < 0 || DEF[get(p.x | 0, p.y | 0, p.z | 0)].solid) { puff(p.x, p.y, p.z, 0xff8a3a, 8); scene.remove(b.m); bolts.splice(i, 1); }
  }
}
const flashMat = new THREE.MeshBasicMaterial({ color: 0xffe9d0 }), iceMat = new THREE.MeshLambertMaterial({ color: 0xb4dde2, emissive: 0x3a7488 });

/* ---------- sparks from the courier robots ---------- */
const boltsSky = [];
function skyBolt(a, b, j) {
  const pos = [], n = 12, pts = []; for (let i = 0; i <= n; i++) { const k = i / n, w = i && i < n ? j : 0; pts.push(V3(lerp(a.x, b.x, k) + rnd(-w, w), lerp(a.y, b.y, k), lerp(a.z, b.z, k) + rnd(-w, w))); }
  for (let i = 0; i < n; i++) for (const [x, z] of [[.04, 0], [0, .04]]) { const p = pts[i], q = pts[i + 1]; pos.push(p.x - x, p.y, p.z - z, p.x + x, p.y, p.z + z, q.x + x, q.y, q.z + z, p.x - x, p.y, p.z - z, q.x + x, q.y, q.z + z, q.x - x, q.y, q.z - z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(g, lightningMat); m.frustumCulled = false; scene.add(m); boltsSky.push({ m, t: .22 });
}
function stepBolts(dt) { for (let i = boltsSky.length - 1; i >= 0; i--) { const b = boltsSky[i]; b.t -= dt; b.m.visible = Math.random() < .8; if (b.t < 0) { scene.remove(b.m); b.m.geometry.dispose(); boltsSky.splice(i, 1); } } }

/* ---------- Carillon, the bell dragon: one of a kind, on the plaza by day ---------- */
const HIDE = 0x4aa68e, HIDE2 = 0x358272, CREAM = 0xf7ecd0, RUST = 0xe2703a, BRASS = 0xe0a34e, WOODY = 0x8a5a3e;
function pleat(r0, r1, a) { // one flat wedge of a paper fan, pointing along +x
  const g = G.box(1, .07, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const r = lerp(r0, r1, p.getX(i) + .5), t = p.getZ(i) * a; p.setXYZ(i, Math.cos(t) * r, p.getY(i), Math.sin(t) * r); } return g;
}
function makeDragon() {
  const g = new THREE.Group(), big = p => model(p, toon, inkLineBig), hang = (to, m, x, y, z) => { m.position.set(x, y, z); to.add(m); return m; };
  const pair = f => [-1, 1].flatMap(f);
  const body = hang(g, big([
    [G.ball(1.65, 2), HIDE, [0, 3.1, 1], [0, 0, 0], [1, 1.02, 1.15]], [G.ball(1.55, 2), HIDE, [0, 2.95, -.8], [0, 0, 0], [1, .95, 1.2]], [G.ball(1.4, 2), HIDE, [0, 2.95, -2.3], [0, 0, 0], [1, .98, 1.05]],
    [G.ball(1.5, 2), CREAM, [0, 2.75, 1.25], [0, 0, 0], [.86, .98, 1.15]], [G.ball(1.4, 2), CREAM, [0, 2.45, -.7], [0, 0, 0], [.85, .9, 1.3]],
    ...[1.9, .9, -.1, -1.1, -2.1, -3].map((z, i) => [G.cone(.42, 1.15 - i * .08, 5), RUST, [0, 4.75 - Math.abs(i - 1) * .13, z - .25], [-.75, 0, 0], [.45, 1, 1]]),
    ...pair(k => [[2.7, .9], [3.5, .1], [2.9, -.9], [3.6, -1.7], [2.8, -2.5]].map(([y, z], i) => [G.ball(.24, 1), i % 2 ? 0x8fd6b8 : BRASS, [k * (1.5 - Math.abs(y - 3) * .22), y, z], [0, 0, 0], [.3, 1, 1]])),
  ]), 0, 0, 0);
  const legs = [[1.3, 3, 1.55, 1], [-1.3, 3, 1.55, 1], [1.25, 2.9, -2.1, 1.15], [-1.25, 2.9, -2.1, 1.15]].map(([x, y, z, w]) => hang(g, big([
    [G.ball(.82 * w, 1), HIDE, [0, -.15, 0], [0, 0, 0], [.82, 1.15, 1]], [G.cyl(.42, .5, 1.7, 8), HIDE2, [0, -1.45, .05]], [G.cyl(.56, .5, .28, 8), CREAM, [0, -1.95, .06]], [G.ball(.62, 1), HIDE, [0, -y + .35, .3], [0, 0, 0], [1, .58, 1.3]],
    ...[-1, 0, 1].map(i => [G.cone(.15, .42, 5), CREAM, [i * .34, -y + .2, 1.12 - Math.abs(i) * .1], [1.75, 0, 0]]),
  ]), x, y, z));
  const neck = []; let at = g;
  for (let i = 0; i < 7; i++) {
    const w = 1.02 - i * .075, m = big([[G.cyl(w * .92, w, 1.02, 10), i % 2 ? HIDE2 : HIDE, [0, .42, 0]], [G.cyl(w * .72, w * .78, .98, 8), CREAM, [0, .42, w * .36]], ...[-1, 0, 1].map(k => [G.cone(.3, 1.05 + (i % 2) * .25, 4), k ? RUST : 0xf0954e, [k * w * .5, .5, -w * .85], [-2.15, k * .3, 0], [1, 1, .5]])]);
    hang(at, m, 0, i ? .85 : 3.75, i ? 0 : 1.9); neck.push(m); at = m;
  }
  const head = hang(at, big([
    [G.ball(.86, 2), HIDE, [0, .25, .15], [0, 0, 0], [1, .84, 1.08]], [G.ball(.62, 2), HIDE, [0, .06, 1.05], [0, 0, 0], [.95, .66, 1.25]], [G.ball(.34, 1), 0x8fd6b8, [0, .34, 1.62], [0, 0, 0], [1.25, .6, .7]], [G.box(.95, .1, 1.5), CREAM, [0, -.22, 1.05]],
    ...pair(k => [
      [G.ball(.07), INK, [.2 * k, .5, 1.8]], [G.ball(.3, 1), HIDE2, [.52 * k, .78, .5], [0, 0, -.5 * k], [1.1, .35, 1.2]], [G.cone(.34, 1.25, 4), HIDE2, [1.02 * k, .32, -.3], [-.6, 0, -1.25 * k], [1, 1, .35]], [G.cone(.2, .85, 4), 0xf0a8ae, [1 * k, .34, -.24], [-.6, 0, -1.25 * k], [1, 1, .35]],
      [G.cyl(.02, .06, 1.9, 4), BRASS, [.95 * k, -.12, 1.75], [.35, 0, -1.15 * k]],
      [G.cyl(.09, .15, 1.1, 6), WOODY, [.46 * k, 1.35, -.15], [-.35, 0, -.35 * k]], [G.cyl(.05, .09, 1.05, 5), WOODY, [.95 * k, 2.2, -.45], [-.3, 0, -.6 * k]], [G.cyl(.04, .08, .85, 5), WOODY, [.55 * k, 2.2, .05], [.5, 0, .1 * k]], [G.cyl(.04, .07, .7, 5), WOODY, [.98 * k, 1.7, .05], [.4, 0, -1.1 * k]],
      ...[[1.26, 2.72, -.6, .3], [1.05, 2.45, -.3, .22], [.5, 2.66, .26, .26], [1.34, 1.88, .2, .25], [.75, 1.85, -.4, .2]].map(([x, y, z, q], i) => [G.ball(q, 1), i % 2 ? 0xf7d3d2 : 0xf0a8ae, [x * k, y, z], [0, 0, 0], [1.15, .8, 1.15]]),
    ]),
    ...[-1, 0, 1].map(i => [G.cone(.3, 1, 4), i ? RUST : 0xf0954e, [i * .38, .72, -.6], [-1.9, i * .4, 0], [1, 1, .5]]),
  ]), 0, .85, .1);
  const eyes = hang(head, big(pair(k => [[G.ball(.23, 2), 0xfff6dc, [.62 * k, 0, 0], [0, 0, 0], [.6, 1, 1]], [G.ball(.14, 1), 0x7a4a1e, [.73 * k, 0, .06], [0, 0, 0], [.5, 1.1, 1]], [G.ball(.075, 1), INK, [.8 * k, .01, .08], [0, 0, 0], [.4, 1.3, 1]]])), 0, .5, .62);
  const jaw = hang(head, big([[G.ball(.52, 1), CREAM, [0, -.08, .72], [0, 0, 0], [.85, .34, 1.4]], [G.cone(.2, .7, 5), RUST, [0, -.3, 1], [2.7, 0, 0], [1, 1, .6]]]), 0, -.24, .2);
  const wings = [1, -1].map(k => {
    const w = new THREE.Group(), flip = new THREE.Group(); flip.scale.x = k; flip.position.set(1.05 * k, 4.2, .5); g.add(flip); flip.add(w);
    w.blades = [6, 6.8, 7.2, 7, 6.4, 5.5, 4.4].map((L, i) => { const o = L * .84, m = big([[pleat(.5, L * .5, .33), i % 2 ? 0xc43a25 : 0xd8432b], [pleat(L * .5, L * .72, .33), CREAM], [pleat(L * .72, o, .33), 0x24465f], [G.cyl(L * .15, L * .15, .03, 12), i % 2 ? BRASS : 0xf0b862, [o, 0, 0]], [G.cyl(.05, .1, L * .95, 5), WOODY, [L * .475, .08, 0], [0, 0, -1.571]]]); m.position.y = i * .08; w.add(m); return m; });
    return w;
  });
  const tail = []; at = g;
  for (let i = 0; i < 9; i++) {
    const w = .98 - i * .09, p = [[G.cyl(w * .9, w, 1, 9), i % 2 ? HIDE2 : HIDE, [0, 0, -.42], [-1.571, 0, 0]], [G.cone(w * .42, w * 1.1, 4), RUST, [0, w * 1.02, -.5], [-.7, 0, 0], [.45, 1, 1]]];
    if (i === 8) p.push([G.cyl(.05, .05, .5, 5), WOODY, [0, 0, -1.15], [1.571, 0, 0]], [G.cyl(.3, .62, .85, 10), BRASS, [0, -.32, -1.4]], [G.cyl(.68, .68, .14, 10), 0xc9893a, [0, -.74, -1.4]], [G.ball(.31), BRASS, [0, .1, -1.4]], [G.ball(.17), INK, [0, -.88, -1.4]], ...pair(k => [[G.cone(.3, 1.1, 4), RUST, [.42 * k, .2, -1.1], [-1.3, 0, -.9 * k], [1, 1, .4]]]));
    const m = big(p); hang(at, m, 0, i ? 0 : 3.05, i ? -.85 : -3.1); tail.push(m); at = m;
  }
  scene.add(g); return { g, body, legs, neck, head, eyes, jaw, wings, tail };
}
const DRAGON_REST = [.8, -.05, -.38, -.42, -.28, -.1, 0], DRAGON_BOW = [-.5, .5, .7, .8, .7, .3, -.3], DRAGON_FLY = [1.2, .2, -.06, -.12, -.1, 0, 0];
let dragon = null;
function addDragon() { dragon = Object.assign(makeDragon(), { p: V3(LAIR.x, 20, LAIR.z), v: V3(), seat: V3(), near: V3(), yaw: LAIR.yaw, bank: 0, pitch: 0, fly: 0, bow: 0, look: 0, tilt: 0, state: 'home', t: 0, blink: 3, name: 'Carillon', title: 'Bell dragon' }); dragon.talk = { name: dragon.name, title: dragon.title, p: dragon.near, dragon: true }; }
function settleDragon(night) { const k = dragon; k.state = night ? 'away' : 'home'; k.fly = night ? 1 : 0; k.v.set(0, 0, 0); k.bank = k.pitch = 0; k.yaw = LAIR.yaw; k.p.set(LAIR.x, night ? 95 : hmap[LAIR.x + LAIR.z * W] + 1, LAIR.z); }
function dragonNudge(e, r, dt) { // keep feet out from under her
  const k = dragon; if (!k || k.state !== 'home' || Math.abs(e.p.y - k.p.y) > 4) return; const S = Math.sin(k.yaw), C = Math.cos(k.yaw), t = clamp((e.p.x - k.p.x) * S + (e.p.z - k.p.z) * C, -3.2, 4.6), dx = e.p.x - k.p.x - S * t, dz = e.p.z - k.p.z - C * t, d = Math.hypot(dx, dz) || .01; if (d >= r) return;
  const m = Math.min(r - d, dt * 9), x = e.p.x + dx / d * m, z = e.p.z + dz / d * m; if (!blocked(x, e.p.y, z, e.hw, e.h)) { e.p.x = x; e.p.z = z; }
}
const dg = V3(), turn = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, f);
function stepDragon(dt, night, player, living, hooks) {
  const k = dragon, ridden = player.ride === k, floor = hmap[LAIR.x + LAIR.z * W] + 1; k.t += dt;
  if (!ridden) {
    if (night && ['home', 'arrive', 'come'].includes(k.state)) { k.state = 'leave'; if (living && k.p.distanceTo(player.p) < 90) hooks.sound('call'); }
    if (!night && k.state === 'away') { k.state = 'arrive'; k.p.set(LAIR.x + 25, 78, LAIR.z - 75); k.v.set(0, 0, 0); } else if (!night && k.state === 'leave') k.state = 'arrive';
    if (k.state === 'home') { k.v.set(0, 0, 0); k.p.set(LAIR.x, floor, LAIR.z); }
    else if (k.state !== 'away') {
      const flat = Math.hypot(LAIR.x - k.p.x, LAIR.z - k.p.z); let cap = 15;
      if (k.state === 'arrive') dg.set(LAIR.x, floor + Math.min(18, Math.max(0, flat - 1) * .55), LAIR.z); else if (k.state === 'leave') dg.set(LAIR.x + 20, 105, LAIR.z - 95); else { dg.copy(player.p); dg.y += 1.5; cap = 27; }
      dg.sub(k.p); const L = dg.length() || 1;
      if (k.state === 'come' && (L < 6.5 || Math.hypot(player.p.x - k.p.x, player.p.z - k.p.z) < 5 && k.p.y - player.p.y < 26)) return hooks.mount(k); // she can scoop you up through the leaves
      if (k.state === 'come' && (k.wait -= dt) < 0) { k.state = 'arrive'; hooks.lost(); }
      if (k.state === 'arrive' && L < .5 && flat < .5) { k.state = 'home'; if (living && k.p.distanceTo(player.p) < 60) hooks.sound('bell'); }
      if (k.state === 'leave' && k.p.y > 84) k.state = 'away';
      k.v.lerp(dg.multiplyScalar(clamp(L * 1.1, 1.2, cap) / L), Math.min(1, dt * (L < 12 ? 4 : 1.8)));
      const low = hmap[clamp(k.p.x | 0, 0, W - 1) + clamp(k.p.z | 0, 0, D - 1) * W] + 3; if (flat > 9 && k.p.y < low) k.v.y = Math.max(k.v.y, 9);
    }
  }
  k.p.addScaledVector(k.v, dt); k.g.visible = living && k.state !== 'away' && k.p.distanceTo(player.p) < 150;
  // pose: everything blends between resting (fly 0) and flying (fly 1)
  const flatHome = Math.hypot(LAIR.x - k.p.x, LAIR.z - k.p.z), want = k.state === 'home' ? 0 : k.state === 'arrive' ? sstep(1, 9, k.p.distanceTo(dg.set(LAIR.x, floor, LAIR.z))) : 1; k.fly += clamp(want - k.fly, -dt * 1.3, dt * 1.8);
  const F = smooth(k.fly), hs = Math.hypot(k.v.x, k.v.z), was = k.yaw; k.yaw = k.state === 'home' || k.state === 'arrive' && flatHome < 7 ? turn(k.yaw, LAIR.yaw, dt * 2.5) : hs > 1 ? turn(k.yaw, Math.atan2(k.v.x, k.v.z), dt * 3) : k.yaw;
  k.bank += (clamp(Math.atan2(Math.sin(k.yaw - was), Math.cos(k.yaw - was)) / Math.max(dt, .001) * -.35, -.6, .6) * F - k.bank) * Math.min(1, dt * 3); k.pitch += ((hs > 1 ? clamp(-Math.atan2(k.v.y, hs) * .6, -.6, .6) : 0) * F - k.pitch) * Math.min(1, dt * 3);
  const beat = Math.sin(k.t * 4.2), breath = Math.sin(k.t * 1.3); k.g.position.set(k.p.x, k.p.y - beat * .22 * F, k.p.z); k.g.rotation.set(k.pitch, k.yaw, k.bank, 'YXZ'); k.g.updateMatrixWorld();
  k.seat.set(0, 4.35, -.4).applyMatrix4(k.g.matrixWorld);
  const S = Math.sin(k.yaw), C = Math.cos(k.yaw), dx = player.p.x - k.p.x, dz = player.p.z - k.p.z, reach = clamp(dx * S + dz * C, -3, 5.5); k.near.set(k.p.x + S * reach, k.p.y, k.p.z + C * reach);
  if (!k.g.visible) return;
  const far = Math.hypot(dx, dz), side = Math.atan2(Math.sin(Math.atan2(dx, dz) - k.yaw), Math.cos(Math.atan2(dx, dz) - k.yaw)), sees = k.state === 'home' && far < 34;
  k.bow += ((sees && far < 11 && Math.abs(side) < 1.7 ? 1 : 0) - k.bow) * Math.min(1, dt * 1.6); k.look += ((sees ? clamp(side, -1.5, 1.5) : Math.sin(k.t * .3) * .5 * (1 - F)) - k.look) * Math.min(1, dt * 2);
  let sum = 0; k.neck.forEach((m, i) => { const a = lerp(lerp(DRAGON_REST[i], DRAGON_BOW[i], k.bow), DRAGON_FLY[i], F) + Math.sin(k.t * 1.3 - i * .6) * .018 + beat * .02 * F; sum += a; m.rotation.set(a, k.look / 7, 0); });
  const eyeY = k.p.y + lerp(9.2, 4.9, k.bow), aim = sees ? Math.atan2(eyeY - player.p.y - 1.5, Math.max(2, far - 5)) : .08; k.tilt += (aim - k.tilt) * Math.min(1, dt * 2.5); k.head.rotation.set(-sum + lerp(k.tilt, .05, F), 0, Math.sin(k.t * .7) * .06 * (1 - F));
  if ((k.blink -= dt) < -.14) k.blink = rnd(2, 5); k.eyes.scale.y = k.blink < 0 ? .12 : 1; k.jaw.rotation.x = k.talk.talking ? .16 + Math.sin(k.t * 9) * .12 : .05 + F * .08;
  k.body.scale.set(1 + breath * .012, 1 + breath * .015, 1);
  k.wings.forEach(w => { const open = lerp(.72 + breath * .03 + k.bow * .2, 1, F); w.rotation.set(lerp(1.18, -.08 + Math.cos(k.t * 4.2) * .12, F), lerp(.42, 0, F), lerp(.05, .18 + beat * .62, F)); w.blades.forEach((b, i) => { b.rotation.y = lerp(1.2 + i * .03, -.12 + i * .3, open); }); });
  k.legs.forEach((m, i) => { m.rotation.x = F * (i < 2 ? 1.05 : 1.3) + beat * .05 * F; });
  k.tail.forEach((m, i) => { m.rotation.set(lerp([-.42, -.2, .06, .14, .14, .1, .1, .16, .25][i], Math.sin(k.t * 2.4 - i * .5) * .1, F), lerp(.27, 0, F) + Math.sin(k.t * .9 - i * .55) * (.045 + .03 * F), 0); });
  if (Math.random() < dt * 3) { k.head.getWorldPosition(dg); puff(dg.x, dg.y + 1.8, dg.z, pick([0xf0a8ae, 0xf7d3d2]), 1, { g: .7, speed: .6, size: .12, life: 3, spread: 4 }); }
}
