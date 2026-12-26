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
  town: ['When the sun drops, we go indoors. You should stand by a lantern.', 'The Hollow Host cannot bear lantern light. Ring your camp with it.', 'The shrines went cold the same night. Five old spirits swallowed the flames. We call them the Lampeaters.',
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
  e.hp -= dmg; e.hurt = .18; e.woke = true; if (e.lord) { puff(e.p.x - kx * e.r, e.p.y + 1.8, e.p.z - kz * e.r, e.k.c, 9, { spread: 2 }); return; } // too heavy to push
  e.v.x += kx * 7; e.v.z += kz * 7; e.v.y = Math.max(e.v.y, 3.5);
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
    const b = bolts[i]; b.life -= dt; b.v.y -= (b.g === undefined ? 3 : b.g) * dt; if (b.home) { dg.set(player.p.x, player.p.y + 1, player.p.z).sub(b.m.position).normalize().multiplyScalar(7.5); b.v.lerp(dg, Math.min(1, dt * b.home)); b.m.lookAt(player.p.x, player.p.y + 1, player.p.z); } b.m.position.addScaledVector(b.v, dt); const p = b.m.position;
    if (Math.random() < .6) puff(p.x, p.y, p.z, b.c || 0xff8a3a, 1, { g: -1, speed: .4, life: .4 });
    const hit = Math.hypot(p.x - player.p.x, p.y - player.p.y - .9, p.z - player.p.z) < .85;
    if (hit) { if (b.chill && player.safe <= 0) player.chill = b.chill; hooks.hit(b.dmg, b.v.x / 12, b.v.z / 12, b.who || 'Drummer'); }
    if (hit || b.life < 0 || DEF[get(p.x | 0, p.y | 0, p.z | 0)].solid) { puff(p.x, p.y, p.z, b.c || 0xff8a3a, 8); scene.remove(b.m); bolts.splice(i, 1); }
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

/* ---------- the Lampeaters: five old spirits, one of each, one to a realm, out only at night ---------- */
const LORDS = [
  { name: 'Dame Bramble', title: 'the Thorn Queen', at: 0, hp: 190, speed: 2.4, r: 1.4, top: 4.6, flame: 0xff4f8b, c: 0x5a3a63, hint: 'Her roots come up wherever a red ring shows. Step out of it, then strike.' },
  { name: 'Old Shiver', title: 'the Cold Hunger', at: 1, hp: 175, speed: 3.4, r: 1.2, top: 5.8, flame: 0x4fdcff, c: 0x8fc6d1, hint: 'When he pulls his head back, he is about to lunge. Dash sideways.' },
  { name: 'Brother Kiln', title: 'the War Furnace', at: 2, hp: 240, speed: 1.8, r: 1.8, top: 4.9, flame: 0xff7a1f, c: 0x8d4a34, hint: 'He is slow. Keep moving while his pots fall, and stay off the burning ground.' },
  { name: 'Grandfather Gulp', title: 'the Drowning Mouth', at: 3, hp: 180, speed: 4.6, r: 1.9, top: 3.8, flame: 0xc8f04a, c: 0x47684c, hint: 'He lands where the ring shows. The best time to strike is just after.' },
  { name: 'The Quiet Guest', title: 'the Last Face You See', at: 6, hp: 170, speed: 2.4, r: 1.2, top: 5.2, flame: 0xa56bff, c: 0x34386a, hint: 'It vanishes, then folds itself up behind you. Turn around quickly.' },
];
const lords = [], zones = [], fx = [], embers = [];
const VOID = 0x0b0812, OLDBONE = 0xc2b08e, FANG = 0xe6dcc0;
const lordMat = rim => { // dark, but with an edge of its own fire so the shape cuts out of the night
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = q => {
    q.uniforms.uRim = { value: new THREE.Color(rim) };
    q.vertexShader = q.vertexShader.replace('void main() {', 'varying float vRim;\nvoid main() {').replace('#include <lights_lambert_vertex>', '#include <lights_lambert_vertex>\nvRim = pow(1. - abs(dot(normalize(transformedNormal), normalize(-mvPosition.xyz))), 2.2);');
    q.fragmentShader = q.fragmentShader.replace('void main() {', 'varying float vRim; uniform vec3 uRim;\nvoid main() {').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .6 + uRim * vRim * .55;');
  }; return m;
};
const skull = (y, z, s, hue, bone = OLDBONE) => [ // a cracked mask: sunken sockets, burning slits, too many teeth
  [G.ball(.5, 1), bone, [0, y, z], [0, 0, 0], [s, s * 1.08, s * .42]], [G.cone(.36, .85, 5), bone, [0, y - .5 * s, z + .02 * s], [Math.PI, 0, 0], [s, s, s * .52]],
  ...[-1, 1].flatMap(k => [[G.ball(.17, 1), VOID, [k * .2 * s, y + .04 * s, z + .17 * s], [0, 0, k * .4], [s * 1.15, s * .85, s * .4]], [G.box(.26 * s, .075 * s, .06), hue, [k * .2 * s, y + .03 * s, z + .25 * s], [0, 0, k * .5]], [G.box(.4 * s, .1 * s, .12), VOID, [k * .22 * s, y + .19 * s, z + .2 * s], [0, 0, k * .5]]]),
  [G.box(.52 * s, .26 * s, .08), VOID, [0, y - .4 * s, z + .19 * s]], ...[-2, -1, 0, 1, 2].map(k => [G.cone(.05 * s, .2 * s, 3), FANG, [k * .105 * s, y - .34 * s, z + .245 * s], [Math.PI, 0, 0]]), ...[-1.5, -.5, .5, 1.5].map(k => [G.cone(.045 * s, .16 * s, 3), FANG, [k * .105 * s, y - .47 * s, z + .245 * s]]),
  [G.box(.03 * s, .3 * s, .05), VOID, [.07 * s, y + .36 * s, z + .17 * s], [0, 0, .35]], [G.box(.025 * s, .2 * s, .05), VOID, [-.02 * s, y + .3 * s, z + .19 * s], [0, 0, -.6]]];
const SIZE = [1.3, 1.25, 1.3, 1.2, 1.3];
function makeLord(i) {
  const g = new THREE.Group(), body = new THREE.Group(), hue = LORDS[i].flame, mat = lordMat(hue), o = { g, body, mat, limbs: [] }; g.add(body); scene.add(g);
  const solid = (p, to = body) => { const m = model(p, mat, inkLineBig); to.add(m); return m; }, glow = (p, to = body) => { const m = new THREE.Mesh(merge(p), maskMat); to.add(m); return m; };
  const limb = (x, y, z, p, lit) => { const l = new THREE.Group(); l.position.set(x, y, z); solid(p, l); if (lit) glow(lit, l); body.add(l); o.limbs.push(l); return l; };
  const TAU = Math.PI * 2, round = (n, f) => Array.from({ length: n }, (_, k) => f(k / n * TAU, k)), crack = (list, w = .06) => glow(list.map(([x, y, z, a, l = .5]) => [G.box(w, l, .06), hue, [x, y, z], [0, 0, a]]));
  if (i === 0) { // a thorn queen: six bladed legs, a crown of spikes, and a second mouth where the belly should be
    solid([[G.ball(1.05, 1), 0x2b0c22, [0, 1.75, 0], [0, 0, 0], [1, 1.15, 1]], [G.ball(.66, 1), 0x3a1030, [0, 2.65, 0]], ...round(13, a => [G.cone(.13, 1.05, 4), 0x6b1836, [Math.cos(a) * 1.15, 1.85 + Math.sin(a * 3) * .5, Math.sin(a) * 1.1 - .25], [Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3]]),
      ...round(9, a => [G.cone(.24, 1.05, 4), 0xa31640, [Math.cos(a) * .85, 2.5, Math.sin(a) * .75 - .1], [Math.sin(a) * 1.05, 0, -Math.cos(a) * 1.05], [1, 1, .4]]), ...[-.62, -.4, -.18, .06, .28, .5, .7].map((x, k) => [G.cone(.1, [.8, 1.15, 1.5, 1.8, 1.45, 1.1, .8][k], 4), 0x4c0f2c, [x, 3.55 - Math.abs(x) * .45, -.1], [-.12, 0, -x * .9]])]);
    glow(skull(3, .68, 1.15, 0xff2a55)); glow([[G.ball(.6, 1), VOID, [0, 1.62, .72], [0, 0, 0], [.85, 1.15, .6]], [G.ball(.34, 1), 0xff2a55, [0, 1.6, .92], [0, 0, 0], [.7, 1.3, .5]], ...[-1, 1].flatMap(k => [0, 1, 2, 3, 4].map(j => [G.cone(.075, .42, 3), FANG, [k * (.42 - Math.abs(j - 2) * .07), 2.1 - j * .26, 1.06], [.15, 0, k * 1.5]]))]);
    round(6, a => limb(Math.cos(a) * .7, 1.35, Math.sin(a) * .7, [[G.cyl(.09, .15, 1.3, 4), 0x3a1030, [Math.cos(a) * .4, .3, Math.sin(a) * .4], [Math.sin(a) * .95, 0, -Math.cos(a) * .95]], [G.cyl(.01, .15, 2, 4), 0x6b1836, [Math.cos(a) * .98, -.4, Math.sin(a) * .98], [Math.PI - Math.sin(a) * .12, 0, Math.cos(a) * .12]], [G.cone(.09, .6, 4), 0xa31640, [Math.cos(a) * 1, .75, Math.sin(a) * 1]]]));
    for (const k of [-1, 1]) limb(.85 * k, 2.2, .2, [[G.cyl(.08, .15, 1.5, 4), 0x3a1030, [.45 * k, .35, .1], [0, 0, -.95 * k]], [G.cyl(.005, .16, 2.4, 4), 0xa31640, [1.15 * k, .3, .95], [1.4, 0, .3 * k], [1, 1, .5]], [G.cone(.11, .75, 4), 0x6b1836, [.85 * k, 1, .1], [0, 0, -.3 * k]]]);
  } else if (i === 1) { // a dead heron: bare ribs, a beak full of teeth, wings made of knives
    solid([[G.ball(.7, 1), 0x0d2438, [0, 2.75, -.25], [.25, 0, 0], [.75, .75, 1.35]], [G.cyl(.13, .24, 1.05, 6), 0x123049, [0, 3.35, .7], [.75, 0, 0]], [G.cyl(.11, .14, .9, 6), 0x123049, [0, 4.02, .95], [-.25, 0, 0]], ...[0, 1, 2, 3, 4].map(j => [G.cone(.08, .5, 3), 0x7fd3e6, [0, 3.2 + j * .3, .32 + j * .09], [-1.2, 0, 0]]),
      ...[-.5, -.25, 0, .25, .5].map(x => [G.cone(.15, 2.2 - Math.abs(x) * 1.4, 4), 0x2c7f9e, [x, 2.65, -1.7], [-1.8, 0, -x], [1, 1, .5]])]);
    glow([0, 1, 2, 3].flatMap(j => [-1, 1].map(k => [G.cyl(.035, .06, .95, 4), OLDBONE, [k * .36, 2.65 - j * .04, .62 - j * .3], [.2, 0, k * .55]]))); glow([[G.ball(.27, 1), 0x4fdcff, [0, 2.65, .35]]]);
    const h = new THREE.Group(); h.position.set(0, 4.45, 1.05); body.add(h); solid([-.3, -.15, 0, .15, .3].map(x => [G.cone(.075, 1.35 - Math.abs(x) * 1.6, 4), 0x7fd3e6, [x, .65 - Math.abs(x) * .3, -.32], [-.65, 0, -x * 1.8]]), h);
    glow([[G.ball(.33, 1), OLDBONE, [0, .03, 0], [0, 0, 0], [.95, .95, 1.1]], [G.cone(.2, 1.9, 4), OLDBONE, [0, .02, 1.05], [1.5, 0, 0], [1, 1, .7]], [G.cone(.15, 1.5, 4), 0x9b8a6c, [0, -.32, .82], [1.85, 0, 0], [1, 1, .6]], [G.box(.2, .16, .7), VOID, [0, -.13, .5]], ...[0, 1, 2, 3, 4, 5].flatMap(j => [-1, 1].map(k => [G.cone(.035, .17, 3), FANG, [k * (.13 - j * .017), -.12 - j * .008, .42 + j * .18], [Math.PI, 0, 0]])), ...[-1, 1].flatMap(k => [[G.ball(.15, 1), VOID, [.21 * k, .1, .17], [0, 0, 0], [.8, .9, 1]], [G.box(.07, .07, .22), 0x4fdcff, [.31 * k, .11, .22], [.45, k * .35, 0]], [G.box(.12, .07, .4), VOID, [.24 * k, .24, .22], [.4, k * .35, 0]]])], h); o.head = h;
    for (const k of [-1, 1]) limb(.35 * k, 2.35, -.1, [[G.cyl(.05, .1, 1.25, 5), 0x1a4a63, [0, -.55, -.18], [.3, 0, 0]], [G.cyl(.04, .06, 1.3, 5), 0x1a4a63, [0, -1.68, -.15], [-.3, 0, 0]], [G.cone(.07, .5, 4), 0x7fd3e6, [0, -1.05, -.5], [-1.9, 0, 0]], ...[-.6, 0, .6].map(a => [G.cone(.08, .75, 4), 0x7fd3e6, [Math.sin(a) * .28, -2.27, .2 + Math.cos(a) * .15], [1.65, 0, -a]])]);
    for (const k of [-1, 1]) limb(.55 * k, 3.1, 0, [0, 1, 2, 3, 4, 5].map(j => [G.cone(.17, 2.5 - j * .25, 3), j % 2 ? 0x7fd3e6 : 0x15415a, [.12 * k, -.75 + j * .04, .45 - j * .34], [Math.PI + .2 + j * .13, 0, .14 * k], [1, 1, .35]]));
  } else if (i === 2) { // a war furnace: black iron, horns, and a fire behind iron teeth
    solid([[G.cyl(1.1, 1.5, 1.3, 9), 0x241619, [0, 1.35, 0]], [G.cyl(.55, 1.1, .9, 9), 0x2e1a1b, [0, 2.45, 0]], [G.cyl(.36, .46, .9, 7), 0x1a1013, [0, 3.3, -.15]], [G.cyl(.55, .4, .22, 7), 0x3a2022, [0, 3.8, -.15]], [G.ring(1.27, .11), 0x5a2a20, [0, 1.95, 0], [1.571, 0, 0]], [G.ring(1.52, .12), 0x5a2a20, [0, .75, 0], [1.571, 0, 0]],
      ...round(12, a => [G.cone(.11, .55, 4), 0x5a2a20, [Math.cos(a) * 1.6, .78, Math.sin(a) * 1.6], [Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5]]), ...[-1, 1].flatMap(k => [[G.cyl(.17, .27, .8, 6), 0x3a2022, [k * .82, 2.95, .25], [.1, 0, -k * 1.05]], [G.cone(.17, 1.25, 6), 0x8a3a22, [k * 1.24, 3.6, .3], [.12, 0, -k * .12]], [G.box(.62, .2, .3), 0x1a1013, [k * .36, 2.72, .72], [-.4, k * .3, k * .5]], ...[0, 1, 2].map(j => [G.cone(.14, .8 - j * .12, 4), 0x5a2a20, [k * (1.1 + j * .16), 2.55 - j * .1, -.35 + j * .3], [0, 0, -k * (.35 + j * .25)]])])]);
    glow([[G.box(1.5, 1, .1), VOID, [0, 1.36, 1.2], [-.14, 0, 0]], [G.box(1.3, .72, .1), 0xff5a14, [0, 1.36, 1.25], [-.14, 0, 0]], [G.box(.8, .36, .1), 0xffd870, [0, 1.3, 1.29], [-.14, 0, 0]], ...[-.6, -.36, -.12, .12, .36, .6].map(x => [G.cone(.15, .62, 4), 0x120b0e, [x, 1.68 - Math.abs(x) * .12, 1.36], [Math.PI - .14, 0, 0]]), ...[-.48, -.24, 0, .24, .48].map(x => [G.cone(.15, .55, 4), 0x120b0e, [x, 1.06 + Math.abs(x) * .15, 1.42], [-.14, 0, 0]]), [G.cyl(.38, .38, .06, 7), 0xff5a14, [0, 3.89, -.15]]]);
    glow([-1, 1].map(k => [G.box(.44, .13, .08), 0xffd23a, [k * .34, 2.5, .88], [-.4, k * .3, k * .5]])); crack([[.95, 2.15, .72, .6], [1.08, 1.85, .72, -.5, .4], [-1, 1.9, .78, -.5, .6], [-.86, 2.3, .66, .5, .4], [.2, 2.85, .56, -.6, .4], [-.25, 3.2, .3, .4, .5]]);
    for (const k of [-1, 1]) limb(.65 * k, .75, 0, [[G.cyl(.38, .52, .75, 7), 0x1a1013, [0, -.36, .05]], ...[-.3, 0, .3].map(x => [G.cone(.12, .5, 4), 0x8a3a22, [x, -.62, .55], [1.6, 0, 0]])]);
    for (const k of [-1, 1]) limb(1.25 * k, 2.1, .1, [[G.cyl(.2, .28, 1.1, 6), 0x2e1a1b, [.3 * k, -.4, .1], [0, 0, .5 * k]], [G.cyl(.5, .34, .62, 7), 0x1a1013, [.62 * k, -1.05, .2]], ...[-.32, 0, .32].map(x => [G.cone(.13, .85, 4), 0x8a3a22, [.62 * k + x, -1.55, .42], [2.6, 0, 0]])], [[G.cyl(.4, .4, .05, 7), 0xff5a14, [.62 * k, -.74, .2]], [G.box(.06, .5, .05), 0xff5a14, [.5 * k, -1.05, .64], [0, 0, .4]]]);
  } else if (i === 3) { // the thing in the marsh: mostly mouth
    const arc = (n, w, f) => Array.from({ length: n }, (_, k) => f((k / (n - 1) - .5) * w, k));
    solid([[G.ball(1.6, 1), 0x14301f, [0, 1.35, -.3], [0, 0, 0], [1.12, .82, 1.1]], [G.ball(1.1, 1), 0x1b3d26, [0, 2.3, .72], [0, 0, 0], [1.25, .6, 1]], [G.ball(1.1, 1), 0x24381e, [0, .88, .8], [0, 0, 0], [1.28, .44, 1.08]], ...[0, 1, 2, 3, 4, 5].map(j => [G.cone(.2, 1.35 - Math.abs(j - 2) * .2, 4), 0x5f8a24, [0, 2.95 - j * .17, .15 - j * .42], [-.35 - j * .16, 0, 0], [.5, 1, 1]]), ...[-1, 1].flatMap(k => [0, 1, 2, 3].map(j => [G.cone(.15, .8 - j * .08, 4), 0x44701f, [k * (.75 + j * .18), 2.5 - j * .28, -.3 - j * .35], [-.5, 0, -k * (.6 + j * .15)]])),
      ...[-1, 1].flatMap(k => [[G.ball(.4, 1), 0x1b3d26, [.78 * k, 2.88, .92]], [G.box(.85, .2, .5), 0x0e2416, [.76 * k, 3.1, 1.1], [.25, k * .2, k * .5]], [G.cone(.16, .9, 4), 0x5f8a24, [1.2 * k, 3.45, .7], [-.4, 0, -k * .5]]])]);
    glow([[G.ball(1.05, 1), 0x1c0508, [0, 1.52, .72], [0, 0, 0], [1.24, .6, 1]], [G.ball(.5, 1), 0xa01c2c, [0, 1.3, 1.3], [0, 0, 0], [1.3, .35, .9]], ...arc(11, 2.7, a => [G.cone(.1, .62, 4), FANG, [Math.sin(a) * 1.28, 1.72, .74 + Math.cos(a) * 1.02], [Math.PI, 0, 0]]), ...arc(10, 2.5, a => [G.cone(.1, .52, 4), FANG, [Math.sin(a) * 1.28, 1.34, .8 + Math.cos(a) * 1.06]])]);
    glow([-1, 1].flatMap(k => [[G.ball(.27, 1), 0xd8ff3a, [.78 * k, 2.84, 1.18]], [G.box(.07, .42, .08), VOID, [.79 * k, 2.84, 1.45], [0, 0, k * .35]], [G.ball(.1, 1), 0xff4a2a, [.38 * k, 2.78, 1.42]], [G.ball(.08, 1), 0xff4a2a, [.2 * k, 2.92, 1.22]], [G.ball(.08, 1), 0xff4a2a, [1.22 * k, 2.5, 1.18]]]));
    for (const k of [-1, 1]) limb(1.4 * k, 1, -.7, [[G.ball(.75, 1), 0x14301f, [.1 * k, -.25, 0], [0, 0, 0], [.7, .95, 1.25]], [G.cone(.15, .7, 4), 0x5f8a24, [.4 * k, .35, -.2], [-.3, 0, -k * .7]], ...[-.35, 0, .35].map(x => [G.cone(.13, .85, 4), 0x5f8a24, [.3 * k + x, -.88, .85], [1.6, 0, -x * .6]])]);
    for (const k of [-1, 1]) limb(1.05 * k, .9, .95, [[G.cyl(.2, .28, .9, 5), 0x14301f, [.1 * k, -.42, .05]], ...[-.3, 0, .3].map(x => [G.cone(.11, .75, 4), 0x5f8a24, [.14 * k + x, -.8, .45], [1.6, 0, -x * .7]])]);
  } else { // a black folding screen with something standing behind every panel
    solid([-2, -1, 0, 1, 2].flatMap(k => { const y = 2.35 - Math.abs(k) * .22, h = 3.6 - Math.abs(k) * .45, z = k % 2 ? -.12 : .12, a = k % 2 ? .5 : -.5, c = k % 2 ? 0x160d2c : 0x22123f; return [[G.box(.6, h, .07), c, [k * .5, y, z], [0, a, 0]], [G.cone(.3, 1.3 - Math.abs(k) * .2, 4), 0x3d1f7a, [k * .5, y + h / 2 + .5, z], [0, a, -k * .1], [1, 1, .3]], ...[-.17, .05, .2].map((x, j) => [G.cone(.11, .8 + j * .3, 3), c, [k * .5 + x, y - h / 2 - .3 - j * .12, z], [Math.PI, 0, 0], [1, 1, .3]])]; }));
    crack([[-.9, 2.5, .27, .4, .7], [.45, 3, .27, .5, .6], [.95, 2.3, .27, -.4, .7], [-.55, 1.7, .27, -.5, .5], [.55, 1.5, .27, .3, .6]], .035); glow([[-1, 1.75], [-.5, 2.35], [0, 1.45], [0, 2.05], [.5, 2.1], [1, 1.65]].flatMap(([x, y], j) => [-1, 1].map(k => [G.box(.13, .045, .05), j % 2 ? 0xff3a5a : 0xc79bff, [x + k * .11, y, .3], [0, 0, k * .5]])));
    o.masks = [0, 1, 2, 3].map(k => glow(skull(0, 0, 1.05, [0xff3a2a, 0xa56bff, 0x4fc6ff, 0xffb02a][k])));
    for (const k of [-1, 1]) limb(1.15 * k, 3, .1, [[G.box(.13, 1.7, .06), 0x22123f, [.3 * k, -.7, .1], [.2, 0, .35 * k]], [G.box(.1, 1.7, .06), 0x160d2c, [.6 * k, -1.8, .6], [-.7, 0, 0]], ...[-.24, -.08, .08, .24].map(x => [G.cone(.06, 1.15, 3), 0x8f6ae0, [.6 * k + x, -2.55, 1.45], [2.2, 0, -x]])]);
  }
  // what they share: a stolen shrine flame burning in a broken ring of blades, and torn black banners
  const [hy, hz, hr] = [[3.6, -.75, 1.45], [4.6, 0, 1.1], [3.95, -1, 1.5], [4, -1.1, 1.45], [4.25, -.6, 1.5]][i], halo = new THREE.Group(), cloth = new THREE.Group(); halo.position.set(0, hy, hz); cloth.position.set(0, hy - .7, hz - .05); body.add(halo, cloth);
  solid([0, 1, 2].flatMap(k => { const a = k * 2.094; return [[new THREE.TorusGeometry(hr, .08, 4, 9, 1.55), 0x1c1726, [0, 0, 0], [0, 0, a]], ...[.15, .78, 1.4].map((q, j) => [G.cone(.12, j === 1 ? 1.15 : .7, 4), 0x3a3048, [Math.cos(a + q) * (hr + (j === 1 ? .55 : .32)), Math.sin(a + q) * (hr + (j === 1 ? .55 : .32)), 0], [0, 0, a + q - 1.571], [1, 1, .4]])]; }), halo);
  o.halo = halo; o.fire = new THREE.Group(); o.fire.position.set(0, hy, hz); body.add(o.fire); glow([[G.ball(.36, 1), hue], [G.cone(.33, 1.2, 5), hue, [0, .6, 0]], [G.cone(.16, .75, 4), hue, [.29, .46, 0], [0, 0, -.45]], [G.cone(.16, .7, 4), hue, [-.29, .42, 0], [0, 0, .45]], [G.ball(.2, 1), 0xfff6dc, [0, -.02, .22]]], o.fire);
  o.cloth = [-1.5, -.5, .5, 1.5].map(k => { const c = new THREE.Group(); c.position.x = k * .5; c.rotation.z = k * .16; solid([[G.box(.42, 1.8, .04), 0x120d1c, [0, -.85, 0]], ...[-.13, .02, .15].map((x, j) => [G.cone(.1, .7 + j * .35, 3), 0x120d1c, [x, -2 - j * .15, 0], [Math.PI, 0, 0], [1, 1, .2]])], c); glow([[G.box(.06, 1.3, .06), hue, [k > 0 ? .13 : -.13, -.75, 0]]], c); cloth.add(c); return c; });
  body.scale.setScalar(SIZE[i]); o.skins = []; body.traverse(m => { if (m.material === mat) o.skins.push(m); }); g.visible = false; return o;
}
function addLords() { LORDS.forEach((k, i) => lords.push({ ...makeLord(i), i, k, lord: true, name: k.name, title: k.title, r: k.r, top: k.top, hw: .55, h: 2.5, p: V3(), v: V3(), home: V3(), hp: k.hp, on: false, up: false, t: rnd(9), cool: 2, hurt: 0, frozen: 0, thaw: 0, burn: 0, angry: false, act: null, dir: 0, stuck: 0, calm: 0, side: 1 })); }
const LEAFY = new Set([B.BLOSSOM, B.NEEDLE, B.MAPLE, B.TIMBER, B.BAMBOO, B.LEAF, B.AMBER, B.BARK, B.BEAM, B.TILE, B.WATER]);
function openGround(x, z, a, b, realm) { // a clear standing place between a and b blocks from here, or null
  for (let n = 0; n < 130; n++) { // look for headroom first, then settle for less
    const roomy = n < 90, q = rnd(6.28), d = rnd(a, b), X = Math.floor(x + Math.cos(q) * d), Z = Math.floor(z + Math.sin(q) * d); if (X < 5 || Z < 5 || X > W - 6 || Z > D - 6 || realmAt(X, Z) !== realm || Math.hypot(X - MID, Z - MID) < 38) continue;
    const y = realm === 6 ? floorBelow(X, WOOD.base + 10, Z) : hmap[X + Z * W] + 1; if (y <= SEA + 1 || LEAFY.has(get(X, y - 1, Z)) || LEAFY.has(get(X, y - 2, Z)) || blocked(X + .5, y, Z + .5, roomy ? 1.4 : .6, roomy ? 6 : 3)) continue; return V3(X + .5, y, Z + .5);
  }
  return null;
}
function clearLords() { zones.forEach(z => scene.remove(z.g)); fx.forEach(f => scene.remove(f.m)); zones.length = fx.length = embers.length = 0; for (const e of lords) { e.angry = false; e.act = null; e.cool = 3; } }
function resetLords(gone) { clearLords(); lords.forEach((e, i) => { e.up = !!(gone && gone[i]); e.on = false; e.g.visible = false; }); } // one beaten tonight stays away, even after a reload
const ringG = new THREE.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), discG = new THREE.CircleGeometry(.9, 32).rotateX(-Math.PI / 2), ringM = new THREE.MeshBasicMaterial({ color: 0xff5a36, side: THREE.DoubleSide, fog: false, depthWrite: false, transparent: true }), discM = new THREE.MeshBasicMaterial({ color: 0xff5a36, side: THREE.DoubleSide, fog: false, depthWrite: false, transparent: true, opacity: .38 });
function warn(x, z, y0, r, T, boom) { // a red ring fills up, then something happens inside it
  let y = floorBelow(x, y0 + 2.5, z); for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const q = floorBelow(x + a * .7, y + 1.5, z + b * .7); if (q > y) y = q; }
  const g = new THREE.Group(), ring = new THREE.Mesh(ringG, ringM), disc = new THREE.Mesh(discG, discM); g.add(ring, disc); g.position.set(x, y + .09, z); ring.scale.setScalar(r); disc.scale.setScalar(.01); g.renderOrder = ring.renderOrder = disc.renderOrder = 3; scene.add(g); zones.push({ g, disc, x, y, z, r, t: 0, T, boom });
}
const inRing = (z, p) => Math.hypot(p.p.x - z.x, p.p.z - z.z) < z.r + .2 && p.p.y - z.y < 1.9 && p.p.y - z.y > -2.5;
const effect = (m, T, step) => { scene.add(m); fx.push({ m, t: 0, T, step }); };
const thornG = merge([0, 1, 2, 3, 4, 5, 6].map(i => [G.cone(.2, i ? 1.5 : 2.3, 5), i % 2 ? 0x4c0f2c : 0xa31640, [Math.cos(i * 1.05) * (i ? .8 : 0), i ? .6 : 1, Math.sin(i * 1.05) * (i ? .8 : 0)], [Math.sin(i * 1.05) * .35, 0, -Math.cos(i * 1.05) * .35]])), potG = merge([[G.cyl(.34, .22, .5, 8), 0x6d3a2c], [G.cyl(.28, .28, .06, 8), 0xffb347, [0, .26, 0]]]), shardG = G.cone(.13, .75, 5).rotateX(Math.PI / 2), shardM = new THREE.MeshBasicMaterial({ color: 0xc8f0ff });
const maskG = merge(skull(0, 0, .9, 0xa56bff)), tongueG = new THREE.CylinderGeometry(.13, .13, 1, 6).rotateX(Math.PI / 2), tongueM = new THREE.MeshBasicMaterial({ color: 0xe8788a });
const lv = V3();
function lordsThink(e, dt, player, hooks, dx, dz, d, dy) { // choose and run one attack at a time
  const sx = dx / d, sz = dz / d, P = player.p, lead = (k = .4) => [P.x + player.v.x * k, P.z + player.v.z * k], go = (name, T, end, each) => { e.act = { name, t: 0, T, end, each }; };
  if (e.act) { const a = e.act; a.t += dt; if (a.each) a.each(a.t / a.T, a); if (a.t >= a.T && e.act === a) { e.act = null; if (a.end) a.end(a); } return a.name; }
  if (e.cool > 0 || player.hp <= 0) return '';
  if (e.i === 0) {
    if (d < 4.4 && Math.abs(dy) < 3) { e.cool = 2.6; warn(e.p.x, e.p.z, e.p.y, 4.4, .8, q => { hooks.sound('swing'); if (inRing(q, player)) hooks.hit(1.5, sx, sz, e.name); }); go('raise', .8, () => go('sweep', .3)); }
    else if (d < 26) { e.cool = 4.4; go('raise', 1.3, null, (k, a) => { a.n = a.n || 0; if (k > a.n * .33 && a.n < 3) { a.n++; const [x, z] = lead(); warn(x, z, P.y, 1.7, .95, q => { const m = new THREE.Mesh(thornG, e.mat); m.position.set(q.x, q.y, q.z); effect(m, .8, k => { m.scale.y = Math.max(.02, Math.sin(Math.min(1, k * 1.15) * Math.PI)); }); puff(q.x, q.y + .3, q.z, 0x5a3a63, 12); hooks.sound('dig'); if (inRing(q, player)) hooks.hit(1.5, 0, 0, e.name); }); } }); }
  } else if (e.i === 1) {
    if (d < 11 && Math.random() < .6) { e.cool = 2.8; go('draw', .65, () => { const x = sx, z = sz, fast = clamp((d - 1.2) / .42, 11, 21); let done = false; hooks.sound('dash'); if (dy > .4) e.v.y = Math.min(12, 6.5 + dy * 1.4); go('lunge', .42, null, () => { if (e.wall && e.v.y < 4) e.v.y = 8; e.v.x = x * fast; e.v.z = z * fast; if (!done && Math.hypot(P.x - e.p.x, P.z - e.p.z) < 2.5 && Math.abs(P.y - e.p.y) < 3) { done = true; hooks.hit(2, x, z, e.name); } }); }); }
    else if (d < 24) { e.cool = 3.6; go('wings', .6, () => { hooks.sound('star'); for (let i = -2; i <= 2; i++) { const m = new THREE.Mesh(shardG, shardM), a = Math.atan2(P.x - e.p.x, P.z - e.p.z) + i * .17; m.position.set(e.p.x, e.p.y + 2.4, e.p.z); m.rotation.y = a; scene.add(m); bolts.push({ m, v: V3(Math.sin(a) * 13, clamp((P.y - e.p.y - 1.2) / d * 13, -8, 8), Math.cos(a) * 13), life: 2.4, dmg: 1, who: e.name, chill: 2.2, c: 0xb4dde2, g: .6 }); } }); }
  } else if (e.i === 2) {
    if (d < 5.2) { e.cool = 3; const x = e.p.x, z = e.p.z; warn(x, z, e.p.y, 4.8, .9, q => { hooks.sound('drum'); puff(q.x, q.y + .3, q.z, 0xc9673f, 34, { speed: 5, spread: 5 }); if (inRing(q, player)) { hooks.hit(2, (P.x - q.x) / 4, (P.z - q.z) / 4, e.name); } }); go('stomp', .95); }
    else if (d < 26) { e.cool = 4.6; go('throw', .5, () => { hooks.sound('drum'); for (let i = 0; i < 3; i++) { const [x, z] = lead(.5), X = x + (i ? rnd(-3.5, 3.5) : 0), Z = z + (i ? rnd(-3.5, 3.5) : 0), m = new THREE.Mesh(potG, maskMat), from = V3(e.p.x, e.p.y + 3, e.p.z), T = 1.15 + i * .18; warn(X, Z, P.y, 1.9, T, q => { hooks.sound('pop'); puff(q.x, q.y + .4, q.z, 0xff8a3a, 22, { speed: 4 }); embers.push({ x: q.x, y: q.y, z: q.z, t: 3 }); if (inRing(q, player)) hooks.hit(1.5, 0, 0, e.name); }); const to = zones[zones.length - 1]; effect(m, T, k => { m.position.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * 6, lerp(from.z, to.z, k)); m.rotation.x += .2; }); } }); }
  } else if (e.i === 3) {
    if (d > 4 && d < 13 && Math.random() < .45) { e.cool = 3.6; go('gape', .6, () => { const from = V3(e.p.x + sx * 1.6, e.p.y + 1.6, e.p.z + sz * 1.6), to = V3(P.x, P.y + 1, P.z); lv.copy(to).sub(from); const L = lv.length(), wall = raycast(from, lv.normalize(), L), m = new THREE.Mesh(tongueG, tongueM); m.position.copy(from).add(to).multiplyScalar(.5); m.lookAt(to); effect(m, .3, k => { m.scale.z = L * (1 - k * .6); }); hooks.sound('spring'); if (!wall && L < 14 && player.dash <= 0) { hooks.hit(1, 0, 0, e.name); player.v.set((e.p.x - P.x) / L * 15, 4, (e.p.z - P.z) / L * 15); } }); }
    else if (d < 20) { e.cool = 5; const [x, z] = lead(.2), from = e.p.clone(); warn(x, z, P.y, 3, 1.25, q => { hooks.sound('drum'); puff(q.x, q.y + .3, q.z, 0x9fae5e, 34, { speed: 5, spread: 4 }); if (inRing(q, player)) hooks.hit(1.5, 0, 0, e.name); }); const to = zones[zones.length - 1]; hooks.sound('spring'); go('leap', 1.25, () => { e.p.set(to.x, to.y + .05, to.z); if (blocked(e.p.x, e.p.y, e.p.z, e.hw, e.h)) e.p.y = floorBelow(e.p.x, e.p.y + 4, e.p.z); e.v.set(0, 0, 0); e.rest = 1.7; }, k => { e.p.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * 7, lerp(from.z, to.z, k)); e.v.set(0, 0, 0); }); }
  } else if (Math.random() < .6 || d < 4) { // vanish, then unfold behind you
    e.cool = 3; puff(e.p.x, e.p.y + 2, e.p.z, 0x34386a, 26, { g: -1, size: .28, spread: 3 }); hooks.sound('gate'); go('gone', .7, () => {
      const bx = P.x + Math.sin(player.yaw) * 3.4, bz = P.z + Math.cos(player.yaw) * 3.4, by = floorBelow(bx, P.y + 2, bz), spot = Math.abs(by - P.y) < 3 && !blocked(bx, by, bz, e.hw, e.h) ? V3(bx, by, bz) : openGround(P.x, P.z, 3, 6, e.k.at); if (spot) e.p.copy(spot); e.v.set(0, 0, 0);
      puff(e.p.x, e.p.y + 2, e.p.z, 0x9d92e0, 22, { g: -1, size: .22, spread: 3 }); warn(e.p.x, e.p.z, e.p.y, 3.3, .85, q => { hooks.sound('swing'); if (inRing(q, player)) hooks.hit(1.5, (P.x - q.x) / 3, (P.z - q.z) / 3, e.name); }); go('raise', .85, () => go('sweep', .3)); });
  } else if (d < 24) { e.cool = 4; go('cast', .6, () => { hooks.sound('star'); for (let i = -1; i <= 1; i++) { const m = new THREE.Mesh(maskG, maskMat), a = Math.atan2(P.x - e.p.x, P.z - e.p.z) + i * .8; m.position.set(e.p.x, e.p.y + 2.8, e.p.z); scene.add(m); bolts.push({ m, v: V3(Math.sin(a) * 7, 1, Math.cos(a) * 7), life: 3.6, dmg: 1, who: e.name, c: 0x9d92e0, g: 0, home: 2.2 }); } }); }
  return '';
}
function stepLords(dt, night, player, zone, hooks) {
  for (const e of lords) {
    const k = e.k, q = REALMS[k.at]; e.t += dt;
    if (night !== e.up) {
      e.up = night; if (e.on && !night && e.p.distanceTo(player.p) < 70) puff(e.p.x, e.p.y + 2, e.p.z, k.c, 40, { g: -1.5, size: .3, spread: 4 });
      e.on = false; e.angry = false; e.act = null; if (night) { const s = openGround(q.x, q.z, 17, 26, k.at) || openGround(q.x, q.z, 11, 34, k.at); if (s) { e.on = true; e.hp = k.hp; e.p.copy(s); e.home.copy(s); e.v.set(0, 0, 0); e.cool = 2; e.met = false; } }
    }
    const dx = player.p.x - e.p.x, dz = player.p.z - e.p.z, d = Math.hypot(dx, dz) || 1, dy = player.p.y - e.p.y; e.d = d;
    e.g.visible = e.on && zone !== 2 && d < 112 && !(e.act && e.act.name === 'gone'); if (!e.on || zone === 2 || d > 120) continue;
    for (const s of ['cool', 'hurt', 'frozen', 'thaw', 'rest', 'side2']) e[s] = (e[s] || 0) - dt; const fury = e.hp < k.hp * .4; if (fury && e.angry) { e.cool -= dt * .4; if (!e.mad) { e.mad = true; puff(e.p.x, e.p.y + 2.5, e.p.z, k.flame, 50, { g: -1, size: .3, spread: 4, speed: 5 }); hooks.sound('lord'); } } else if (!fury) e.mad = false; if (e.burn > 0) { e.burn -= dt; e.hp -= 3 * dt; if (Math.random() < .4) puff(e.p.x, e.p.y + 1.5, e.p.z, 0xff8a3a, 1, { g: -2, spread: 3 }); }
    if (e.hp <= 0) { e.on = false; e.g.visible = false; e.angry = false; puff(e.p.x, e.p.y + 2, e.p.z, k.c, 60, { size: .3, spread: 5, speed: 4 }); puff(e.p.x, e.p.y + 2.5, e.p.z, 0xffd98a, 40, { g: -2, size: .2, spread: 4, life: 1.6 }); hooks.felled(e); continue; }
    const here = realmAt(player.p.x, player.p.z) === k.at && Math.hypot(player.p.x - MID, player.p.z - MID) > 33 && !player.ride && player.hp > 0, sees = here && d < (hooks.hushed() ? 10 : 27) && Math.abs(dy) < 14;
    if (!e.angry && here && (sees || e.woke) && d < 46) { e.angry = true; e.cool = 1.6; if (!e.met) { e.met = true; hooks.meet(e); } } else if (e.angry && (!here || d > 48)) { e.angry = false; e.act = null; } e.woke = false;
    let name = '', want = 0, sx = dx / d, sz = dz / d; const chilled = e.frozen > 0, lit = lanternNear(e.p.x, e.p.y, e.p.z, 5); if (lit) e.hp -= dt * 1.5;
    if (chilled) { e.v.x = e.v.z = 0; }
    else if (e.angry) {
      e.calm = 0; name = lordsThink(e, dt, player, hooks, dx, dz, d, dy);
      if (!name && !(e.rest > 0)) { want = e.i === 1 ? (d > 9 ? k.speed : d < 6 ? -k.speed * .7 : 0) : d > (e.i === 2 ? 4 : 2.8) ? k.speed : 0; if (e.i === 1 && !want) { [sx, sz] = [-sz * e.side, sx * e.side]; want = 1.8; if (Math.random() < dt * .4) e.side *= -1; } if (lit) want *= .5; }
    } else { // wander near home and heal
      e.calm += dt; if (e.calm > 8) e.hp = Math.min(k.hp, e.hp + dt * 5); const hx = e.home.x + Math.cos(e.t * .15) * 6 - e.p.x, hz = e.home.z + Math.sin(e.t * .19) * 6 - e.p.z, h = Math.hypot(hx, hz) || 1; sx = hx / h; sz = hz / h; want = h > 1.5 ? k.speed * .45 : 0;
    }
    if (name !== 'leap' && name !== 'gone') {
      if (e.side2 > 0) { [sx, sz] = [-sz * e.side, sx * e.side]; }
      if (name !== 'lunge' && !(e.i === 3 && !e.ground)) { const f = Math.min(1, dt * 6); let w = want; if (e.i === 3) { w = 0; if (e.ground && want && (e.hop = (e.hop || 0) - dt) < 0) { e.hop = .55; e.v.set(sx * want, 7.5, sz * want); } } if (!(e.i === 3 && e.v.y > 1)) { e.v.x += (sx * w - e.v.x) * f; e.v.z += (sz * w - e.v.z) * f; } }
      const wet = get(e.p.x | 0, (e.p.y + .3) | 0, e.p.z | 0) === B.WATER; e.v.y -= (wet ? -7 : 24) * dt; if (wet) e.v.y = Math.min(e.v.y, 2.6);
      const gap = k.r + 1.1; if (d < gap && Math.abs(dy) < 3.4 && name !== 'lunge') { const m = Math.min(9, (gap - d) * 14); e.v.x -= dx / d * m; e.v.z -= dz / d * m; }
      const ox = e.p.x, oz = e.p.z; moveBody(e, dt); if (e.wall && (e.ground || wet) && want) { e.v.y = 8.8; if (Math.random() < .25 && !(e.side2 > 0)) { e.side2 = .8; e.side *= -1; } }
      e.stuck = want && Math.hypot(e.p.x - ox, e.p.z - oz) < dt * .3 * Math.abs(want) ? e.stuck + dt : Math.max(0, e.stuck - dt * 2);
      if (e.stuck > 2.5 && (d > 7 || !e.angry)) { const s = e.angry ? openGround(player.p.x, player.p.z, 8, 13, k.at) : openGround(e.home.x, e.home.z, 0, 8, k.at); e.stuck = 0; if (s) { puff(e.p.x, e.p.y + 1.5, e.p.z, k.c, 24, { size: .28, spread: 3 }); e.p.copy(s); e.v.set(0, 0, 0); puff(s.x, s.y + 1.5, s.z, k.c, 24, { size: .28, spread: 3 }); } } // sinks into its own ink and rises nearby
    }
    if (!e.g.visible) continue;
    if (Math.random() < dt * 14) puff(e.p.x + rnd(-1.2, 1.2), e.p.y + .3, e.p.z + rnd(-1.2, 1.2), pick([0x0b0812, 0x1a1428, k.c]), 1, { g: -.9, speed: .5, size: .34, life: 1.3 }); if (e.angry && (e.beat = (e.beat || 0) - dt) < 0) { e.beat = d < 9 ? .75 : 1.25; hooks.sound('heart'); }
    poseLord(e, dt, name, Math.hypot(e.v.x, e.v.z), e.angry ? Math.atan2(dx, dz) : Math.atan2(sx, sz)); const mat = e.hurt > 0 ? flashMat : chilled ? iceMat : e.mat; if (e.skin !== mat) { e.skin = mat; e.skins.forEach(m => { m.material = mat; }); }
  }
  for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; z.t += dt; z.disc.scale.setScalar(Math.max(.01, z.r * Math.min(1, z.t / z.T))); if (z.t >= z.T) { zones.splice(i, 1); scene.remove(z.g); z.boom(z); } }
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; if (f.t >= f.T) { scene.remove(f.m); fx.splice(i, 1); } else f.step(f.t / f.T); }
  for (let i = embers.length - 1; i >= 0; i--) { const f = embers[i]; f.t -= dt; if (Math.random() < .7) puff(f.x, f.y + .2, f.z, pick([0xff8a3a, 0xffc35c, 0xd8432b]), 2, { g: -4, size: .2, speed: .8, spread: 4 }); if (Math.hypot(player.p.x - f.x, player.p.z - f.z) < 1.5 && Math.abs(player.p.y - f.y) < 1.2) hooks.hit(.5, 0, 0, 'Brother Kiln'); if (f.t < 0) embers.splice(i, 1); }
}
function poseLord(e, dt, name, speed, face) {
  const b = e.body, t = e.t, L = e.limbs, to = (o, k, v, r = 9) => { o.rotation[k] += (v - o.rotation[k]) * Math.min(1, dt * r); }, up = name === 'raise', cut = name === 'sweep';
  e.dir = turn(e.dir, face, dt * (name === 'lunge' ? 0 : 5)); e.g.position.copy(e.p); e.g.rotation.y = e.dir; const step = t * (3 + speed * 1.6), mv = Math.min(1, speed / 2);
  e.halo.rotation.z += dt * (e.mad ? 5 : e.angry ? 2 : .5); const big = e.mad ? 1.7 : 1; e.fire.scale.set(big * (1 + Math.sin(t * 11) * .07), big * (1 + Math.sin(t * 8.3) * .16), big); e.cloth.forEach((c, j) => { c.rotation.x = .16 + Math.min(.7, speed * .09) + Math.sin(t * 2 + j * 1.3) * .1; }); if (Math.random() < dt * 5) { e.fire.getWorldPosition(lv); puff(lv.x, lv.y + .4, lv.z, e.k.flame, 1, { g: -1.6, speed: .5, size: .13, life: 1.2 }); }
  if (e.i === 0) { b.position.y = Math.sin(step * 2) * .07; b.rotation.y = cut ? b.rotation.y + dt * 18 : b.rotation.y * (1 - Math.min(1, dt * 8)); for (let j = 0; j < 6; j++) { L[j].rotation.x = Math.sin(step + j * 2.1) * .16 * mv; L[j].position.y = 1.35 + Math.max(0, Math.sin(step + j * 2.1)) * .22 * mv; } [6, 7].forEach((j, i) => { to(L[j], 'z', (i ? 1 : -1) * (up ? .9 : cut ? -.5 : Math.sin(t * 1.6 + i) * .15)); to(L[j], 'x', cut ? .5 : up ? -.6 : 0); }); }
  else if (e.i === 1) { b.position.y = Math.abs(Math.sin(step)) * .12 * mv; to(b, 'x', name === 'lunge' ? .5 : name === 'draw' ? -.22 : 0, 14); L[0].rotation.x = Math.sin(step) * .6 * mv; L[1].rotation.x = -Math.sin(step) * .6 * mv; [2, 3].forEach((j, i) => to(L[j], 'z', (i ? 1 : -1) * (name === 'wings' ? 1.7 : .12 + Math.sin(t * 1.4) * .05), 7)); e.head.position.z += ((name === 'draw' ? .45 : name === 'lunge' ? 1.6 : 1.05) - e.head.position.z) * Math.min(1, dt * 14); }
  else if (e.i === 2) { b.rotation.z = Math.sin(step) * .09 * mv; b.position.y = name === 'stomp' ? Math.sin(Math.min(1, e.act ? e.act.t / .9 : 1) * Math.PI) * 1.1 : Math.abs(Math.sin(step)) * .1 * mv; L[0].rotation.x = Math.sin(step) * .5 * mv; L[1].rotation.x = -Math.sin(step) * .5 * mv; [2, 3].forEach((j, i) => to(L[j], 'x', name === 'throw' ? -2.4 : Math.sin(step + i * 3.1) * .3 * mv)); if (Math.random() < dt * 9) puff(e.p.x, e.p.y + 4.1, e.p.z, pick([0x4a4450, 0x6d6470, 0xff8a3a]), 1, { g: -2.2, size: .24, speed: .5, life: 1.3 }); }
  else if (e.i === 3) { const air = name === 'leap' || !e.ground, br = Math.sin(t * 2.2) * .03; b.scale.set(SIZE[3] + br, SIZE[3] * (air ? 1.08 : e.rest > 1.3 ? .7 : 1) - br, SIZE[3] + br); to(b, 'x', air ? -.18 : name === 'gape' ? -.28 : 0); [0, 1].forEach(j => to(L[j], 'x', air ? 1.1 : 0)); [2, 3].forEach(j => to(L[j], 'x', air ? -.8 : 0)); }
  else { b.position.y = .45 + Math.sin(t * 1.5) * .16; b.rotation.z = Math.sin(t * .9) * .05; to(b, 'x', cut ? .35 : up ? -.2 : .04); e.masks.forEach((m, j) => { const a = t * (name === 'cast' ? 4 : .9) + j * 1.571; m.position.set(Math.sin(a) * 1.25, 3.2 + Math.sin(a * 2) * .15, .35 + Math.cos(a) * .75); m.rotation.y = Math.sin(a) * .5; }); [0, 1].forEach(j => { to(L[j], 'x', up ? -2.3 : cut ? .7 : name === 'cast' ? -1.4 : Math.sin(t * 1.2 + j) * .12); }); }
}
