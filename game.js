'use strict';
/* Inkfall: sky, sound, player, crafting, quests, HUD and the main loop. */

const $ = id => document.getElementById(id);
const SAVE = 'inkfall-save-v1', gentle = matchMedia('(prefers-reduced-motion:reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
const camera = new THREE.PerspectiveCamera(72, 1, .05, 700); camera.rotation.order = 'YXZ'; scene.add(camera);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ---------- sky ---------- */
const skyU = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: V3(0, 1, 0) }, uMoonDir: { value: V3(0, -1, 0) }, uNight: U.uNight, uTime: U.uTime, uSpec: { value: 0 } };
const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: skyU,
  vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform vec3 uTop,uMid,uHor,uSunDir,uMoonDir;uniform float uNight,uTime,uSpec;varying vec3 vD;${GLSL_NOISE}
  void main(){
    vec3 d=normalize(vD);float h=d.y;
    vec3 c=mix(uHor,uMid,smoothstep(.02,.26,h));c=mix(c,uTop,smoothstep(.22,.8,h));
    vec2 g=floor(vec2(atan(d.z,d.x)*60.,h*70.));float st=step(.988,h21(g))*smoothstep(.12,.4,h);
    vec2 f=fract(vec2(atan(d.z,d.x)*60.,h*70.))-.5;c+=st*uNight*(1.-smoothstep(.02,.12,dot(f,f)))*(.6+.4*sin(uTime*2.+g.x));
    float s=dot(d,uSunDir);c=mix(c,vec3(.90,.30,.19),smoothstep(.9925,.9931,s)*(1.-uNight));
    c=mix(c,vec3(.97,.80,.55),(smoothstep(.985,.9856,s)-smoothstep(.9868,.9874,s))*(1.-uNight)*.6);
    float m=dot(d,uMoonDir),m2=dot(d,normalize(uMoonDir+vec3(.055,.03,.0)));
    c=mix(c,vec3(.97,.93,.80),smoothstep(.9945,.995,m)*(1.-.8*smoothstep(.9950,.9956,m2))*uNight);
    vec2 p=d.xz/(max(h,.0)+.22);float cl=vn(p*vec2(.9,3.6)+uTime*.012)*.65+vn(p*vec2(2.1,8.)-uTime*.01)*.35;
    float band=smoothstep(.57,.585,cl)*smoothstep(.04,.14,h);
    c=mix(c,mix(vec3(.97,.94,.86),uMid*1.35,uNight),band*.82);
    c=mix(c,mix(vec3(.17,.35,.48),vec3(.05,.07,.16),uNight),(smoothstep(.545,.557,cl)-smoothstep(.57,.582,cl))*smoothstep(.04,.14,h)*.55);
    float a=atan(d.z,d.x);
    float far=.055+.035*sin(a*3.+1.)+.018*sin(a*7.+2.)+.012*abs(sin(a*17.));float pk=abs(a+1.1);float peak=.30*exp(-pk*4.2)*(1.+.03*sin(a*60.));
    float M=max(far,peak);vec3 mc=mix(uHor,uMid,.35+.65*smoothstep(0.,M,h));
    float snow=step(.17+.02*sin(a*70.)+.012*sin(a*131.),h);mc=mix(mc,mix(vec3(.98,.97,.92),vec3(.55,.62,.78),uNight),snow);
    c=mix(c,mc,smoothstep(.002,-.002,h-M));
    c=mix(uHor,c,smoothstep(-.01,.05,h));
    if(uSpec>.5){ // the Spectral Land has its own still sky
      c=mix(uHor,uMid,smoothstep(0.,.32,h));c=mix(c,uTop,smoothstep(.25,.85,h));
      c+=st*.8*(1.-smoothstep(.02,.12,dot(f,f)));
      float q=abs(fract(vn(p*vec2(.7,1.7)+uTime*.02)*3.)-.5);c=mix(c,vec3(.80,.95,.87),(1.-smoothstep(.04,.075,q))*.42*smoothstep(.08,.3,h));
      float L=dot(d,normalize(vec3(-.28,.40,-1.)));
      c=mix(c,vec3(.55,.74,.74),smoothstep(.945,.9465,L)*.55);c=mix(c,vec3(.98,.95,.84),smoothstep(.963,.9642,L));
      c=mix(c,vec3(.90,.88,.76),smoothstep(.963,.9642,L)*smoothstep(.56,.6,vn(d.xy*17.+3.))*.8);
      c=mix(uHor,c,smoothstep(-.02,.14,h));
    }
    gl_FragColor=vec4(c,1.);
  }` }));
dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
const seaPlanes = new THREE.Group(); scene.add(seaPlanes);
for (const [x, z, w, d] of [[-250, D / 2, 500, D + 1000], [W + 250, D / 2, 500, D + 1000], [MID, -250, W, 500], [MID, D + 250, W, 500], [192, 336, 128, 160]]) { // open sea beyond the map
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), waterMat); m.position.set(x, SEA + .88, z); seaPlanes.add(m);
}
const C3 = h => new THREE.Color(h);
const PAL = { day: ['#2a6f97', '#8cc4c8', '#f6dfae'].map(C3), dusk: ['#33507f', '#d9808a', '#ffb871'].map(C3), night: ['#0a1330', '#1d2f5e', '#33497c'].map(C3), dead: ['#12303f', '#3f7f8a', '#cfe6da'].map(C3), wood: ['#5f9a8a', '#a9c98f', '#d9dc9a'].map(C3), woodNight: ['#0c2030', '#1c4348', '#2c5a52'].map(C3) };
const LIGHT = { day: C3('#fffaf0'), dusk: C3('#f3c1a2'), night: C3('#5a6da6'), dead: C3('#cfe4de') };
let zone = 0, time = .03, dayF = 1, woodF = 0; const CYCLE = 420, tint = new THREE.Color();
const isNight = () => time > .6 && time < .975;
function stepSky(dt) {
  const w = time > .5 ? time - 1 : time;
  dayF = time < .3 || time > .9 ? sstep(-.035, .03, w) : 1 - sstep(.55, .62, time);
  const dusk = Math.max(0, 1 - Math.abs(w) / .055, 1 - Math.abs(time - .575) / .055);
  ['uTop', 'uMid', 'uHor'].forEach((k, i) => skyU[k].value.copy(PAL.night[i]).lerp(PAL.day[i], dayF).lerp(PAL.dusk[i], dusk * .85));
  woodF = clamp(woodF + (zone === 3 ? dt : -dt) * .8, 0, 1); if (woodF) ['uTop', 'uMid', 'uHor'].forEach((k, i) => skyU[k].value.lerp(tint.copy(PAL.woodNight[i]).lerp(PAL.wood[i], dayF), woodF * .72));
  U.uFog.value.copy(skyU.uHor.value); scene.fog.color.copy(skyU.uHor.value);
  U.uSun.value.copy(LIGHT.night).lerp(LIGHT.day, dayF).lerp(LIGHT.dusk, dusk * .7); U.uNight.value = 1 - dayF; U.uTime.value += dt;
  const dead = zone === 2; skyU.uSpec.value = dead ? 1 : 0; U.uNear.value = scene.fog.near = dead ? 34 : 55 - woodF * 25; U.uFar.value = scene.fog.far = dead ? 92 : 118 - woodF * 22; seaPlanes.visible = !dead;
  if (dead) { ['uTop', 'uMid', 'uHor'].forEach((k, i) => skyU[k].value.copy(PAL.dead[i])); U.uFog.value.copy(PAL.dead[2]); scene.fog.color.copy(PAL.dead[2]); U.uSun.value.copy(LIGHT.dead); U.uNight.value = .3; }
  const a = time / .6 * Math.PI, b = (time - .6) / .4 * Math.PI;
  skyU.uSunDir.value.set(Math.cos(a), Math.sin(a) * .8, -.42).normalize(); skyU.uMoonDir.value.set(Math.cos(b), Math.sin(b) * .8, -.45).normalize();
  hemi.color.copy(U.uSun.value); hemi.intensity = .72; sunLight.intensity = dead ? .25 : .2 + dayF * .35; sunLight.color.copy(U.uSun.value);
  sunLight.position.copy(camera.position).addScaledVector(dayF > .4 ? skyU.uSunDir.value : skyU.uMoonDir.value, 40); sunLight.target.position.copy(camera.position);
}

/* ---------- sound: everything is synthesised ---------- */
let ac = null, master, muted = false, nextNote = 0;
function audioOn() { if (ac) { ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination); } catch (e) { ac = null; } }
function tone(f, len, vol, type = 'triangle', to, when = 0) {
  if (!ac || muted) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len);
}
let hiss; function noise(len, vol, freq, q = 1, to, when = 0) {
  if (!ac || muted) return; if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + when, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len); f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * .5); s.stop(t + len);
}
const SFX = {
  swing: () => noise(.16, .25, 1800, 1.5, 600), hit: () => { noise(.12, .5, 500); tone(180, .16, .3, 'square', 70); }, dig: () => noise(.07, .22, 420, 2), pop: () => { noise(.1, .4, 700); tone(260, .1, .2, 'sine', 130); },
  place: () => tone(170, .1, .4, 'sine', 90), star: () => { noise(.2, .16, 4200, 6, 2400); tone(1500, .1, .05); }, jump: () => noise(.12, .08, 900), dash: () => noise(.28, .3, 700, 1, 2600), ouch: () => tone(240, .25, .35, 'sawtooth', 90),
  drum: () => { tone(110, .35, .6, 'sine', 45); noise(.05, .25, 300); }, call: () => { tone(147, 1.5, .22, 'triangle', 220); tone(294, 1.4, .08, 'sine', 440, .08); noise(1.2, .08, 420, 2, 800); [1, 2.4, 3.1].forEach((k, i) => tone(523 * k, 1.8, .07 / (i + 1), 'sine', 0, .5 + i * .05)); },
  hook: () => { tone(420, .25, .16, 'square', 1400); noise(.2, .15, 3000, 3); }, spring: () => tone(140, .35, .4, 'triangle', 620), light: () => [0, 4, 7, 11].forEach((n, i) => tone(523 * 2 ** (n / 12), 1.4, .13, 'sine', 0, i * .09)), gate: () => { noise(1.1, .18, 500, 2, 2200); [0, 7, 12].forEach((n, i) => tone(262 * 2 ** (n / 12), 1.6, .12, 'sine', 0, i * .14)); },
  bell: () => [1, 2.01, 2.98, 4.2].forEach((k, i) => tone(196 * k, 3.2 - i * .6, .3 / (i + 1), 'sine')), heart: () => { tone(52, .22, .3, 'sine', 38); tone(48, .2, .2, 'sine', 34, .2); }, lord: () => { tone(73, 2.2, .4, 'sawtooth', 55); tone(110, 1.8, .16, 'triangle', 104, .1); noise(1.6, .16, 220, 2, 90); [0, .32, .64].forEach(t => tone(98, .3, .4, 'sine', 48, t)); }, win: () => [0, 3, 5, 7, 10, 12].forEach((n, i) => tone(330 * 2 ** (n / 12), 1.2, .2, 'triangle', 0, i * .11)), eat: () => { noise(.08, .3, 900); tone(520, .2, .15, 'triangle', 700, .1); }, craft: () => { tone(620, .12, .2); tone(930, .2, .2, 'triangle', 0, .09); },
};
const sound = k => SFX[k] && SFX[k]();
function music(dt) { // sparse plucks: brighter scale by day, low and slow at night
  if (!ac || muted || (nextNote -= dt) > 0) return;
  if (zone === 2) { const f = 262 * 2 ** (pick([0, 2, 4, 7, 9, 12]) / 12); tone(f, 3.2, .07, 'sine'); tone(f / 2, 3.4, .06, 'sine', 0, .1); nextNote = rnd(.9, 2.4); return; }
  if (zone === 1 && Math.random() < .6) { const r = 392 * 2 ** (pick([0, 2, 4, 7]) / 12); [0, 1, 2].forEach(i => tone(r * [1, 1.5, 2][i], .16, .035, 'square', 0, i * .11)); }
  if (zone === 3 && Math.random() < .3) { let t = 0; for (let i = 3 + rnd(5) | 0; i > 0; i--) { const f = rnd(1500, 3600); noise(rnd(.08, .2), .045, f, 5, f * rnd(.7, 1.3), t); t += rnd(.09, .2); } } // the trees whisper
  const n = isNight(), S = n ? [0, 1, 5, 7, 8] : [0, 2, 4, 7, 9], base = n ? 98 : 196;
  const f = base * 2 ** ((pick(S) + 12 * (Math.random() * 2 | 0)) / 12); tone(f, 1.6, .1); tone(f * 2.003, .6, .03); if (Math.random() < .3) tone(f * 1.5, 1.4, .05, 'triangle', 0, .18);
  if (n && Math.random() < .3) tone(62, .5, .3, 'sine', 40); nextNote = n ? rnd(.9, 2.6) : pick([.32, .64, .64, 1.3, 2]);
}

/* ---------- items ---------- */
const poly = (p, c) => `<path d="${p}" fill="${c}" stroke="#1a2036" stroke-width="2" stroke-linejoin="round"/>`;
const rgb = (c, k = 1) => `rgb(${c.map(v => Math.min(255, v * 255 * k) | 0)})`;
const ICON = {
  ink: poly('M18 3c7 10 11 15 11 20a11 11 0 0 1-22 0c0-5 4-10 11-20z', '#3d3f73'), grain: poly('M17 34 18 16M10 8c6 2 8 6 8 10-6 0-9-4-8-10zM26 5c1 6-2 10-8 12 0-6 3-10 8-12zM27 18c-1 6-5 8-9 8 0-5 3-8 9-8z', '#d9b957'),
  cake: poly('M18 4 33 29q0 3-3 3H6q-3 0-3-3z', '#f7ecd0') + poly('M12 21h12v11H12z', '#24465f'),
  blade1: poly('M29 3 33 7 14 26l-4-4z', '#7d8a92') + poly('M8 20l8 8-2 2-3-2-5 5-3-3 5-5-2-3z', '#6f4636'), blade2: poly('M29 3 33 7 14 26l-4-4z', '#8fe0d2') + poly('M8 20l8 8-2 2-3-2-5 5-3-3 5-5-2-3z', '#d8432b'),
};
const icon = k => { if (ICON[k]) return `<svg viewBox="0 0 36 36">${ICON[k]}</svg>`; const d = DEF[k], b = d.box ? 7 : 0; return `<svg viewBox="0 0 36 36">${poly(`M18 3 ${32 - b} 10 18 17 ${4 + b} 10z`, rgb(d.top))}${poly(`M${4 + b} 10 18 17V34L${4 + b} 26z`, rgb(d.side))}${poly(`M${32 - b} 10 18 17V34L${32 - b} 26z`, rgb(d.side, .8))}</svg>`; };
const NAMES = { ink: 'Ink drop', grain: 'Wild grain', cake: 'Rice cake', blade1: 'Slate blade', blade2: 'Starstone blade' };
const nameOf = k => NAMES[k] || DEF[k].name;
const RECIPES = [
  [B.PLANK, 4, { [B.TIMBER]: 1 }], ['cake', 2, { grain: 3 }], [B.LANTERN, 2, { [B.TIMBER]: 2, ink: 1 }], [B.PAPER, 3, { [B.BAMBOO]: 2 }], [B.TILE, 4, { [B.CLAY]: 2 }],
  [B.BEAM, 3, { [B.TIMBER]: 3, [B.CLAY]: 1 }], [B.PATH, 4, { [B.SLATE]: 2, [B.SAND]: 1 }], [B.GLASS, 4, { [B.SAND]: 3 }], [B.LAMP, 2, { [B.GLASS]: 1, [B.COIL]: 1 }], [B.SPRING, 1, { [B.COPPER]: 2, [B.COIL]: 1 }], ['blade1', 1, { [B.TIMBER]: 3, [B.SLATE]: 12 }], ['blade2', 1, { [B.STAR]: 6, ink: 4 }],
];
const BLADES = [{ dmg: 3, dig: 1 }, { dmg: 4.5, dig: 1.9 }, { dmg: 7, dig: 3.4 }];

/* ---------- player state ---------- */
const player = { p: V3(MID + .5, 21, MID + 12.5), v: V3(), hw: .3, h: 1.72, hp: 10, yaw: 0, pitch: -.05, jumps: 0, dash: 0, dashCool: 0, star: 0, swing: 0, safe: 0, chill: 0, run: 0, ride: null };
let inv = {}, slots = Array(8).fill(null), slot = 0, blade = 0, lit = SHRINES.map(() => false), freed = 0, felled = LORDS.map(() => 0), spirit = null, seed = 0, mode = 'title', third = false, mount = false;
const count = k => inv[k] || 0;
function give(k, n = 1) { inv[k] = count(k) + n; if (typeof k === 'number' && !slots.includes(k)) { const i = slots.indexOf(null); if (i >= 0) slots[i] = k; } drawBar(); }
function take(k, n) { inv[k] = count(k) - n; if (inv[k] <= 0) { delete inv[k]; slots = slots.map(s => s === k ? null : s); } drawBar(); }
const skill = i => lit[i], fourLit = () => lit.slice(0, 4).every(Boolean);
const state = () => ({ v: 3, freed, felled, gone: lords.map(e => e.up && !e.on), spirit, seed, edits, inv, slots, blade, lit, time, hp: player.hp, at: [player.p.x, player.p.y, player.p.z, player.yaw] });
function save() { if (mode === 'title') return; try { localStorage.setItem(SAVE, JSON.stringify(state())); } catch (e) { /* storage unavailable */ } }

function loadWorld(s) {
  seed = s && s.seed || 1 + (Math.random() * 1e6 | 0); edits = s && s.edits ? s.v === 3 ? s.edits : convertEdits(s.edits, s.v === 2 ? 416 : 256) : {}; generate(seed); chunks.forEach(c => c.dirty = true);
  inv = s && s.inv || { [B.LANTERN]: 4, [B.PLANK]: 16, cake: 2 }; slots = s && s.slots || [B.LANTERN, B.PLANK, null, null, null, null, null, null]; blade = s && s.blade || 0; lit = SHRINES.map((q, i) => !!(s && s.lit && s.lit[i])); freed = s && s.freed || 0; felled = LORDS.map((k, i) => s && s.felled && s.felled[i] || 0); resetLords(s && s.gone); spirit = s && s.spirit || null; player.hook = null;
  time = s ? s.time : .035; player.hp = s && s.hp > 0 ? s.hp : 10; if (s && s.at) { player.p.set(...s.at.slice(0, 3)); player.yaw = s.at[3]; } else { player.p.set(MID + .5, 20, MID + 12.5); player.yaw = .92; player.pitch = .13; }
  player.v.set(0, 0, 0); player.ride = null; while (hollows.length) removeHollow(0); settleDragon(isNight()); populate(); populateGhosts(freed); drawBar();
}

/* ---------- HUD ---------- */
function toast(t, big, ms = 3200) { const p = document.createElement('p'); p.textContent = t; if (big) p.className = 'big'; $('toasts').append(p); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); setTimeout(() => p.style.opacity = 0, big ? ms + 1800 : ms); setTimeout(() => p.remove(), (big ? ms + 1800 : ms) + 500); }
function drawBar() {
  $('bar').innerHTML = slots.map((k, i) => `<button data-i="${i}" class="${i === slot ? 'on' : ''}" aria-label="Slot ${i + 1}: ${k ? nameOf(k) : 'empty'}" tabindex="-1">${k ? icon(k) + `<b>${count(k)}</b>` : ''}</button>`).join('');
  $('held').textContent = slots[slot] ? nameOf(slots[slot]) : ''; $('pouch').innerHTML = ['ink', 'cake'].map(k => `<span>${icon(k).replace('<svg', '<svg width="20" height="20"')}${count(k)}</span>`).join('');
}
$('bar').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { slot = +b.dataset.i; drawBar(); } });
const marks = [...SHRINES.map(q => ({ x: q.x, z: q.z, name: q.name, c: q.color })), { x: MID, z: MID, name: 'Bell tower', c: '#d8432b' }, { x: SPEC.x, z: SPEC.z, name: 'Moon gate', c: '#fff3d6', dead: true }, ...LORDS.map((k, i) => ({ x: 0, z: 0, name: k.name, c: '#d8432b', lord: i }))].map(m => { const s = document.createElement('span'); s.textContent = m.name; s.style.setProperty('--c', m.c); $('compass').append(s); return { ...m, s }; });
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
let hudT = 0, realmNow = -1;
function drawHud(dt) {
  const shown = []; // nearest first, so distant names give way instead of overlapping
  const foe = lords.filter(e => e.on && zone !== 2 && realmAt(player.p.x, player.p.z) === e.k.at).sort((a, b) => a.d - b.d)[0], bar = foe && (foe.angry || foe.d < 30) && !player.ride ? foe : null;
  $('lord').hidden = !bar; $('dread').style.opacity = bar ? clamp(1.25 - bar.d / 26, .25, 1) : 0; if (bar) { $('lord').firstChild.textContent = bar.name; $('lord').children[1].textContent = bar.title; $('lord').lastChild.firstChild.style.width = Math.max(0, bar.hp / bar.k.hp * 100) + '%'; }
  for (const m of marks) if (m.lord !== undefined) { const e = lords[m.lord]; m.x = e.p.x; m.z = e.p.z; m.off = foe !== e || Math.hypot(player.p.x - MID, player.p.z - MID) < 34; }
  for (const m of marks) { m.far = Math.hypot(player.p.x - m.x, player.p.z - m.z); m.d = wrapA(Math.atan2(player.p.x - m.x, player.p.z - m.z) - player.yaw); }
  for (const m of marks.slice().sort((a, b) => a.far - b.far)) { const on = Math.abs(m.d) < 1.1 && !!m.dead === (zone === 2) && !m.off; m.s.style.display = on ? '' : 'none'; if (!on) continue; const x = 50 - m.d / 1.1 * 50; m.s.style.left = x + '%'; const near = shown.length ? Math.min(...shown.map(o => Math.abs(o - x))) : 99; m.s.classList.toggle('dot', near < 24); if (near < 11) { m.s.style.display = 'none'; continue; } shown.push(x); }
  if ((hudT -= dt) > 0) return; hudT = .2;
  const inTown = Math.hypot(player.p.x - MID, player.p.z - MID) < 32, r = zone === 2 ? 5 : realmAt(player.p.x, player.p.z), where = inTown ? -2 : r;
  if (where !== realmNow) { realmNow = where; $('realm').textContent = inTown ? 'Hearthbell' : REALMS[r].name; }
  const left = SHRINES.map((q, i) => ({ q, i, d: Math.hypot(player.p.x - q.x, player.p.z - q.z) })).filter(o => !lit[o.i]).sort((a, b) => a.d - b.d)[0], need = l => l.map(([i, t, n, m]) => `<li class="${n >= m ? 'ok' : ''}">${i.replace('<svg', '<svg width="20" height="20"')}${t} ${Math.min(n, m)}/${m}</li>`).join('');
  if (zone === 2) {
    const got = spirit ? spirit.got.length : 3; $('goal').textContent = !spirit ? 'You are a welcome guest here. Leave by the moon gate whenever you like.' : got < 3 ? 'The kind dead will see you home. Talk to three of them.' : 'You have light enough. Go home through the moon gate.';
    $('needs').innerHTML = spirit ? need([[icon(B.LANTERN), 'Lights', got, 3]]) : '';
  } else if (left) {
    $('goal').textContent = `${left.q.core ? 'Wake the ' + left.q.name + ' dynamo' : 'Relight the ' + left.q.name + ' shrine'} (${lit.filter(Boolean).length} of ${SHRINES.length} lit).${fourLit() ? ' R calls Carillon by day.' : ''} Bring:`;
    $('needs').innerHTML = need([[icon(left.q.need), nameOf(left.q.need), count(left.q.need), left.q.count], [icon('ink'), nameOf('ink'), count('ink'), 4]]);
  } else { $('goal').textContent = 'Every shrine burns. R calls Carillon by day, G throws your arc hook.'; $('needs').innerHTML = ''; }
  $('hp').firstChild.style.width = Math.max(0, player.hp) * 10 + '%';
  const n = isNight(), k = n ? (time - .6) / .4 : (time > .9 ? 0 : time / .6), a = Math.PI * (1 - k), o = $('orb'); o.setAttribute('cx', 60 + Math.cos(a) * 52); o.setAttribute('cy', 56 - Math.sin(a) * 47); o.setAttribute('fill', zone === 2 ? '#fff3d6' : n ? '#dfe6f4' : '#d8432b'); if (zone === 2) { o.setAttribute('cx', 60); o.setAttribute('cy', 9); $('phase').textContent = 'Stillness'; return; }
  $('phase').textContent = n ? 'Night' : time < .12 || time > .9 ? 'Morning' : time > .5 ? 'Dusk is near' : 'Day';
}

/* ---------- crafting sheet ---------- */
function drawCraft() {
  $('items').innerHTML = Object.keys(inv).map(k => isNaN(k) ? k : +k).map(k => `<button data-k="${k}" ${typeof k === 'string' ? 'disabled' : ''}>${icon(k)}<span>${nameOf(k)}</span><b>${count(k)}</b></button>`).join('') || '<p>Nothing yet. Hold the left mouse button on a block to gather it.</p>';
  $('recipes').innerHTML = RECIPES.map(([k, n, c], i) => {
    const owned = k === 'blade1' ? blade >= 1 : k === 'blade2' ? blade >= 2 : false, ok = !owned && Object.entries(c).every(([q, m]) => count(q) >= m);
    return `<button data-i="${i}" ${ok ? '' : 'disabled'}>${icon(k)}<span>${nameOf(k)}${n > 1 ? ' x' + n : ''}</span><small>${owned ? 'Already forged' : Object.entries(c).map(([q, m]) => `${nameOf(q)} ${Math.min(count(q), m)}/${m}`).join(', ')}</small></button>`;
  }).join('');
}
$('items').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const k = +b.dataset.k, i = slots.indexOf(k); if (i >= 0) slots[i] = slots[slot]; slots[slot] = k; drawBar(); sound('place'); };
$('recipes').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const [k, n, c] = RECIPES[+b.dataset.i]; for (const q in c) take(isNaN(q) ? q : +q, c[q]);
  if (k === 'blade1') blade = Math.max(blade, 1); else if (k === 'blade2') blade = 2; else give(k, n); if (k === 'blade1' || k === 'blade2') { buildHand(); toast(nameOf(k) + ' forged. It hits harder and digs faster.'); } sound('craft'); drawCraft(); drawBar();
};
function openCraft() { setMode('craft'); drawCraft(); $('craft').hidden = false; }
$('closeCraft').onclick = () => resume();

/* ---------- modes and pointer ---------- */
const touchy = matchMedia('(pointer:coarse)').matches; let locked = false, lockFails = 0;
const KEYS = [['WASD', 'Move'], ['Space', 'Jump, again to leap in midair'], ['Shift', 'Dash'], ['Left mouse', 'Strike, hold to gather'], ['Right mouse', 'Place block'], ['F', 'Throw star'], ['G', 'Arc hook, once learned'], ['E', 'Talk, ring, offer'], ['R', 'Ride the dragon, or land'], ['C', 'Satchel and crafting'], ['1 to 8, wheel', 'Choose block'], ['Q', 'Eat a rice cake'], ['V', 'Change camera'], ['M', 'Mute'], ['Esc or P', 'Pause']];
$('keys').innerHTML = touchy ? '<dt>Left stick</dt><dd>Move</dd><dt>Drag</dt><dd>Look around</dd><dt>Buttons</dt><dd>Everything else</dd>' : KEYS.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
function lock() { if (touchy) return; try { const r = $('view').requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { lockFails++; } }
document.addEventListener('pointerlockerror', () => lockFails++);
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === $('view'); if (locked) lockFails = 0; if (was && !locked && mode === 'play') pause(); });
function setMode(m) { mode = m; held.clear(); mouse.l = mouse.r = false; if (m !== 'play' && document.pointerLockElement) document.exitPointerLock(); }
function pause() { setMode('pause'); save(); $('title').hidden = false; $('play').textContent = 'Keep playing'; $('fresh').hidden = false; $('hud').hidden = true; }
function resume() { $('craft').hidden = true; $('title').hidden = true; $('hud').hidden = false; $('touch').hidden = !touchy; setMode('play'); lock(); }
$('play').onclick = () => { audioOn(); const first = mode === 'title'; $('play').blur(); resume(); if (first) { sound('bell'); if (time < .04) toast('Welcome to Hearthbell. Say good morning to Carillon, the bell dragon.', false, 5000); } };
let sure = 0; $('fresh').onclick = () => { if (performance.now() - sure > 4000) { sure = performance.now(); $('fresh').textContent = 'Erase this world?'; return; } sure = 0; $('fresh').textContent = 'New world'; audioOn(); loadWorld(null); buildHand(); resume(); save(); };

/* ---------- input ---------- */
const held = new Set(), mouse = { l: false, r: false, x: .5 };
const look = (dx, dy, k = .0023) => { player.yaw -= dx * k; player.pitch = clamp(player.pitch - dy * k, -1.54, 1.54); };
addEventListener('mousemove', e => { mouse.x = e.clientX / innerWidth; if (mode === 'play' && !touchy) look(clamp(e.movementX, -150, 150), clamp(e.movementY, -150, 150)); });
$('view').addEventListener('mousedown', e => { if (mode !== 'play' || touchy) return; if (!locked && lockFails < 4) lock(); if (e.button === 0) { mouse.l = true; strike(); } if (e.button === 2) { mouse.r = true; placeT = 0; } });
addEventListener('mouseup', e => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (mode === 'play' && e.deltaY) { slot = (slot + Math.sign(e.deltaY) + 8) % 8; drawBar(); } }, { passive: true });
addEventListener('blur', () => { held.clear(); mouse.l = mouse.r = false; });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey && e.code !== 'ControlLeft') return;
  if (mode === 'craft' && (e.code === 'KeyC' || e.code === 'Escape' || e.code === 'KeyE')) { e.preventDefault(); return resume(); }
  if (mode !== 'play') return; if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; held.add(e.code); press(e.code);
});
addEventListener('keyup', e => held.delete(e.code));
function press(c) {
  if (c === 'Space') jump(); else if (c === 'ShiftLeft' || c === 'ShiftRight') dash(); else if (c === 'KeyF') throwStar(); else if (c === 'KeyE') use(); else if (c === 'KeyC' || c === 'Tab') openCraft();
  else if (c === 'KeyQ') eat(); else if (c === 'KeyV') third = !third; else if (c === 'KeyM') { muted = !muted; toast(muted ? 'Sound off' : 'Sound on'); } else if (c === 'KeyR') ride(); else if (c === 'KeyG') arcHook(); else if (c === 'Escape' || c === 'KeyP') pause();
  else if (/^Digit[1-8]$/.test(c)) { slot = +c[5] - 1; drawBar(); }
}
if (touchy) {
  const stick = $('stick'), nub = stick.firstChild; let sid = null, lid = null, lx, ly; player.tx = player.tz = 0;
  const mv = e => { const r = stick.getBoundingClientRect(), x = clamp((e.clientX - r.left - 60) / 50, -1, 1), y = clamp((e.clientY - r.top - 60) / 50, -1, 1); player.tx = x; player.tz = y; nub.style.transform = `translate(${x * 36}px,${y * 36}px)`; };
  stick.addEventListener('pointerdown', e => { sid = e.pointerId; stick.setPointerCapture(sid); mv(e); }); stick.addEventListener('pointermove', e => e.pointerId === sid && mv(e));
  for (const k of ['pointerup', 'pointercancel']) stick.addEventListener(k, () => { sid = null; player.tx = player.tz = 0; nub.style.transform = ''; });
  $('view').addEventListener('pointerdown', e => { lid = e.pointerId; lx = e.clientX; ly = e.clientY; }); $('view').addEventListener('pointermove', e => { if (e.pointerId !== lid || mode !== 'play') return; look(e.clientX - lx, e.clientY - ly, .006); lx = e.clientX; ly = e.clientY; });
  $('pads').innerHTML = [['Strike', 'l'], ['Place', 'r'], ['Jump', 'Space'], ['Dash', 'ShiftLeft'], ['Star', 'KeyF'], ['Use', 'KeyE'], ['Craft', 'KeyC'], ['Eat', 'KeyQ'], ['Ride', 'KeyR'], ['Hook', 'KeyG'], ['Pause', 'KeyP']].map(([n, k]) => `<button data-k="${k}">${n}</button>`).join('');
  $('pads').addEventListener('pointerdown', e => { const k = e.target.dataset.k; if (!k) return; if (k === 'l') { mouse.l = true; strike(); } else if (k === 'r') { mouse.r = true; placeT = 0; } else { held.add(k); press(k); } });
  for (const k of ['pointerup', 'pointercancel']) $('pads').addEventListener(k, () => { mouse.l = mouse.r = false; held.clear(); });
}

/* ---------- actions ---------- */
const eye = V3(), dir = V3(), tmp = V3(); let target = null, dig = 0, digKey = '', digSnd = 0, placeT = 0, hit = 0;
const stars = [], fires = []; const starModel = merge([0, 1, 2, 3].map(i => [G.cone(.07, .24, 4), 0xdfe6e8, [Math.cos(i * 1.571) * .1, 0, Math.sin(i * 1.571) * .1], [Math.PI / 2, 0, -i * 1.571 + Math.PI / 2 + Math.PI], [1, 1, .35]]).concat([[G.ball(.06, 0), 0xd8432b]]));
function jump() {
  if (player.ride) return; if (player.ground || player.wet || player.onWater) { player.v.y = 8.7; player.jumps = 1; player.onWater = false; sound('jump'); }
  else if (player.jumps < 2) { player.v.y = 8.9; player.jumps = 2; sound('jump'); puff(player.p.x, player.p.y, player.p.z, 0xf7ecd0, 8, { g: 1, size: .16 }); }
}
function moveDir(o) { let f = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0), s = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0); if (touchy) { f -= player.tz; s += player.tx; } const S = Math.sin(player.yaw), C = Math.cos(player.yaw); o.set(-S * f + C * s, 0, -C * f - S * s); if (o.lengthSq() > 1) o.normalize(); o.f = f; return o; }
function dash() { if (player.ride || player.dashCool > 0) return; const d = moveDir(tmp); if (!d.lengthSq()) d.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)); player.dashDir = d.clone().normalize(); player.dash = .19; player.dashCool = .85; player.safe = Math.max(player.safe, .3); sound('dash'); }
function throwStar() { if (player.star > 0) return; player.star = .42; const m = new THREE.Mesh(starModel, toon); m.position.copy(eye).addScaledVector(dir, .6); m.position.y -= .12; scene.add(m); stars.push({ m, v: dir.clone().multiplyScalar(30), life: 2.2 }); sound('star'); player.swing = Math.max(player.swing, .18); }
function eat() { if (!count('cake')) return toast('No rice cakes. Craft them from wild grain.'); if (player.hp >= 10) return toast('You are not hungry.'); take('cake', 1); player.hp = Math.min(10, player.hp + 4); sound('eat'); }
const foes = () => hollows.concat(lords.filter(e => e.on && e.g.visible));
function aimHollow(reach) { // nearest foe under the crosshair
  let best = null, bt = 99; const flat = Math.max(.2, Math.hypot(dir.x, dir.z));
  for (const e of foes()) {
    const far = Math.hypot(e.p.x - eye.x, e.p.z - eye.z), r = e.r || e.hw, y = e.lord ? clamp(eye.y + dir.y / flat * far, e.p.y + .3, e.p.y + e.top) : e.p.y + e.h * .55;
    tmp.set(e.p.x, y, e.p.z).sub(eye); const t = tmp.dot(dir), side = Math.sqrt(Math.max(0, tmp.lengthSq() - t * t)); if (t > 0 && t < reach + (e.lord ? r : 0) && t < bt && side < r + .6) { bt = t; best = e; }
  }
  return best;
}
function strike() {
  if (player.swing > .02) return; player.swing = .3; hit = 0; const e = aimHollow(3.9), b = BLADES[blade];
  if (e) { hurtHollow(e, b.dmg, dir.x, dir.z); sound('hit'); hit = .35; return; }
  sound('swing');
}
function breakBlock(t) {
  const d = DEF[t.id]; puff(t.x + .5, t.y + .5, t.z + .5, d.side, 14); sound('pop'); setBlock(t.x, t.y, t.z, B.AIR); give(d.drop, 1);
  const up = DEF[get(t.x, t.y + 1, t.z)]; if (up.plant) { setBlock(t.x, t.y + 1, t.z, B.AIR); give(up.drop, 1); } flood(t.x, t.y, t.z);
}
function placeBlock() {
  const k = slots[slot]; if (!k || !target || !count(k)) return; let { x, y, z, n, id } = target; if (!DEF[id].plant) { x += n[0]; y += n[1]; z += n[2]; }
  const c = DEF[get(x, y, z)]; if (c.solid || y < 1 || y >= H - 1 || x < 2 || z < 2 || x > W - 3 || z > D - 3) return;
  if (DEF[k].solid && x + 1 > player.p.x - .3 && x < player.p.x + .3 && z + 1 > player.p.z - .3 && z < player.p.z + .3 && y + 1 > player.p.y && y < player.p.y + player.h) return;
  setBlock(x, y, z, k); take(k, 1); sound('place'); player.swing = Math.max(player.swing, .2);
}
let promptAct = null, talking = null;
function findPrompt() {
  promptAct = null; let label = '', best = 3.1;
  if (!player.ride) {
    for (const f of folk) { if (f.away) continue; const d = f.p.distanceTo(player.p); if (d < best) { best = d; label = `E  Talk to ${f.name}`; promptAct = () => talk(f); } }
    if (dragon.state === 'home' && zone === 0 && dragon.near.distanceTo(player.p) < (promptAct ? best + 1.4 : 5.4)) { label = `E  Talk to Carillon    R  ${touchy ? 'or Ride: climb on' : 'Climb on'}`; promptAct = () => talk(dragon.talk); }
    for (const g of GATES) if (g.zone === zone && Math.hypot(player.p.x - g.x - .5, player.p.z - g.z - .5) < 3 && Math.abs(player.p.y - g.y) < 5) { label = g.label(); promptAct = g.go; }
    SHRINES.forEach((q, i) => { if (Math.hypot(player.p.x - q.x - .5, player.p.z - q.z - .5) < 3.6 && Math.abs(player.p.y - q.base - 1) < 5) { label = lit[i] ? q.core ? 'The dynamo is humming' : 'The shrine is burning' : 'E  Make an offering'; promptAct = lit[i] ? null : () => offer(i); } });
    if (Math.hypot(player.p.x - MID - .5, player.p.z - MID - .5) < 3 && Math.abs(player.p.y - 20) < 4) { label = isNight() ? 'E  Ring the bell and rest until dawn' : 'E  Ring the bell and rest until dusk'; promptAct = rest; }
  }
  if (talking) label = ''; $('prompt').hidden = !label; if ($('prompt').textContent !== label) $('prompt').textContent = label;
}
function use() { if (talking) return nextLine(); if (promptAct) promptAct(); }
function linesFor(f) {
  if (f.dragon) return ['Good morning, small ninja. I am Carillon. The bell on my tail is older than the one in the tower.', fourLit() ? 'The four old shrines ring again. Press R anywhere by day and I will hear you.' : 'I keep the sky over Hearthbell by day. When the sun sets I fly up to the high peaks to sleep.', `Climb on, if you like. ${touchy ? 'Tap Ride' : 'Press R'} beside me, push forward to fly where you look, and ${touchy ? 'tap Ride' : 'press R'} again to step off.`];
  if (f.ghost) return !spirit || spirit.got.length >= 3 ? f.lines.concat(spirit ? ['You have all the light you need. The moon gate is open. Off you go.'] : []) : spirit.got.includes(f.name) ? ['You have my light already. Try one of the others. We are all friendly.'] : f.lines.concat(['Here, take my light. Three of us together can show you the way home.']);
  if (f.realm === undefined || !f.warden) return f.lines; const q = SHRINES[f.realm];
  const foe = LORDS.find(k => REALMS[k.at] === q), tip = foe ? [`At night ${foe.name} walks these parts. ${foe.hint}`] : ['The Lampeaters stay out of Arclight. Too many lamps for their taste.'];
  return lit[f.realm] ? [`${q.name} breathes again. Thank you.`, `Remember: ${q.how}`, ...tip] : [q.core ? `I am ${f.name}. Our dynamo stopped the night the shrines went cold.` : `I am ${f.name}. That brazier behind me has been cold for a hundred nights.`, `Offer it ${q.count} ${nameOf(q.need).toLowerCase()} and 4 ink drops. The Host drops ink when it falls.`, `Do that and I will teach you ${q.skill.toLowerCase()}. ${q.how}`, ...tip];
}
function talk(f) { talking = { f, i: -1, lines: linesFor(f) }; f.talking = true; nextLine(); }
function nextLine() {
  const t = talking; if (++t.i >= t.lines.length) { t.f.talking = false; talking = null; $('talk').hidden = true; return; }
  const [h, p, s] = $('talk').children; h.textContent = `${t.f.name}, ${t.f.title.toLowerCase()}`; p.textContent = t.lines[t.i]; s.textContent = t.i + 1 < t.lines.length ? 'E for more' : 'E to finish'; $('talk').hidden = false;
  if (t.f.ghost && spirit && spirit.got.length < 3 && !spirit.got.includes(t.f.name) && t.i === t.lines.length - 1) { spirit.got.push(t.f.name); sound('light'); puff(t.f.p.x, t.f.p.y + 1.4, t.f.p.z, 0xffe2a8, 26, { g: -1.5, size: .18, life: 1.5 }); if (spirit.got.length === 3) toast('Three lights. The moon gate is open.', true); hudT = 0; save(); }
  tone(rnd(300, 420), .09, .12); tone(rnd(300, 420), .09, .1, 'triangle', 0, .1);
}
function offer(i) {
  const q = SHRINES[i]; if (count(q.need) < q.count || count('ink') < 4) return toast(`The ${q.core || 'brazier'} wants ${q.count} ${nameOf(q.need).toLowerCase()} and 4 ink drops.`);
  take(q.need, q.count); take('ink', 4); lit[i] = true; setBlock(q.x, q.base + 3, q.z, q.on || B.LIT); puff(q.x + .5, q.base + 4, q.z + .5, 0xffb347, 60, { speed: 5, g: -1, size: .3, life: 1.6 }); sound('win'); sound('bell'); player.hp = 10;
  toast(`${q.name} is alight. You learned ${q.skill.toLowerCase()}.`, true); toast(q.how, false, 6500); if (i < 4 && fourLit()) setTimeout(() => toast('The four old shrines burn. Carillon can hear you from anywhere now. Press R by day.', true, 6000), 3500); save();
}
function rest() { sound('bell'); if (isNight()) { time = .985; player.hp = 10; toast('You wake to birdsong, practice swords and wingbeats.'); } else { time = .585; toast('The sun goes down. Keep your blade close.'); } save(); }
function ride() { // climb on, call or step off
  const k = dragon;
  if (player.ride) { player.ride = null; k.state = isNight() ? 'leave' : 'arrive'; player.v.set(k.v.x * .3, 3, k.v.z * .3); player.jumps = 0; player.safe = 2; return; }
  if (talking) return; if (zone === 2) return toast('Carillon cannot hear you from here.');
  if (k.state === 'home' && zone === 0 && k.near.distanceTo(player.p) < 5.5) { sound('call'); return hooks.mount(k); }
  if (isNight()) return toast('Carillon is asleep on the high peaks. She is back at sunrise.');
  if (!fourLit()) return toast('Walk up to Carillon in Hearthbell to climb on. Light the four old shrines and she will hear you from anywhere.', false, 5000);
  if (k.p.distanceTo(player.p) > 90) { k.p.set(player.p.x + 45, Math.min(82, player.p.y + 38), player.p.z + (player.p.z > 128 ? -45 : 45)); k.v.set(0, 0, 0); } k.state = 'come'; k.wait = 16; sound('call'); toast('You hear a bell. Carillon is on her way.');
}
const hooks = {
  hit(d, x, z, who) { if (player.safe > 0 || player.hp <= 0 || mode !== 'play' || player.ride) return; player.hp -= d; player.safe = .7; player.v.x += x * 6; player.v.z += z * 6; player.v.y = Math.max(player.v.y, 3); sound('ouch'); $('hurt').style.opacity = .75; setTimeout(() => $('hurt').style.opacity = 0, 120); player.idle = 0; if (player.hp <= 0) fall(who); },
  meet(e) { toast(`${e.name}, ${e.title}, has seen you. ${e.k.hint}`, false, 6500); sound('lord'); },
  felled(e) {
    const first = !felled[e.i]; felled[e.i]++; give('ink', 6); give(B.STAR, 3); sound('win'); const n = felled.filter(Boolean).length;
    toast(`${e.name} flees until tomorrow night. 6 ink, 3 starstone.`, true); if (first) toast(n < 5 ? `${n} of 5 Lampeaters beaten.` : 'You have beaten all five Lampeaters. Hearthbell will sing about this.', n === 5, 6000); if (first && n === 5) give(B.MOON, 12); player.hp = Math.min(10, player.hp + 5); save();
  },
  kill(e) { freed++; give('ink', e.k.ink); toast(`${e.k.name} is set free. ${e.k.ink} ink.`); sound('pop'); },
  mount(k) { player.ride = k; k.state = 'ridden'; toast(touchy ? 'Push the stick up to fly where you look. Tap Ride to step off.' : 'Hold W to fly where you look. Space climbs, R steps off.', false, 5000); }, sound, hushed: () => skill(5), lost: () => toast('Carillon cannot reach you here. Find some open sky.'),
};
/* ---------- gates, and what happens when you die ---------- */
let traveling = false;
function travel(x, z, yaw, msg, then) { // fade out, move, build what is nearby, fade in
  if (traveling) return; traveling = true; $('veil').style.opacity = 1; if (talking) { talking.f.talking = false; talking = null; $('talk').hidden = true; }
  setTimeout(() => {
    const y = standY(x, z); if (player.ride) dragon.state = 'arrive'; player.p.set(x + .5, y, z + .5); player.v.set(0, 0, 0); player.yaw = yaw; player.pitch = 0; player.hook = null; player.ride = null; player.jumps = 0; player.safe = 3; zone = zoneAt(x, z);
    while (hollows.length) removeHollow(0); clearLords();
    if (then) then(); buildSome(player.p.x, player.p.z, 700); hudT = 0; $('veil').style.opacity = 0; $('hurt').style.opacity = 0; traveling = false; if (msg) { $('toasts').innerHTML = ''; toast(msg, true); } save();
  }, 420);
}
const spectralArrival = (msg, then) => travel(SPEC.x, SPEC.z + 8, 0, msg, then);
const GATES = [
  { zone: 0, x: MID - 12, y: 20, z: MID - 5, c: 0x7ff0c4, label: () => 'E  Ride the signal line to Arclight', go: () => { sound('gate'); travel(60, 361, 0, 'Arclight, the harbour that hums.'); } },
  { zone: 1, x: 60, y: 20, z: 364, c: 0x7ff0c4, label: () => 'E  Ride the signal line to Hearthbell', go: () => { sound('gate'); travel(MID - 12, MID - 2, Math.PI, 'Back in Hearthbell.'); } },
  { zone: 0, x: MID + 13, y: 20, z: MID - 5, c: 0xc6e08a, label: () => 'E  Walk into the Whispering Woods', go: () => { sound('gate'); travel(WOOD.x, WOOD.z + 31, 0, 'The Whispering Woods. Walk softly, they are listening.'); } },
  { zone: 3, x: WOOD.x, y: WOOD.base + 1, z: WOOD.z + 34, c: 0xc6e08a, label: () => 'E  Go back to Hearthbell', go: () => { sound('gate'); travel(MID + 13, MID - 2, Math.PI, 'Back in Hearthbell.'); } },
  { zone: 0, x: MID + 13, y: 20, z: MID + 5, c: 0xfff3d6, label: () => 'E  Visit the Spectral Land', go: () => { sound('gate'); spectralArrival('The Spectral Land. The kind dead are glad of visitors.', () => { spirit = null; populateGhosts(freed); }); } },
  { zone: 2, x: SPEC.x, y: SPEC.base + 1, z: SPEC.z, c: 0xfff3d6, label: () => spirit && spirit.got.length < 3 ? `The gate is dim. ${spirit.got.length} of 3 lights` : 'E  Go home to the living',
    go: () => { if (spirit && spirit.got.length < 3) return toast('The gate needs three lights. Talk to the ghosts, they want to help.'); const back = !!spirit; sound('gate'); travel(back ? MID : MID + 13, back ? MID + 12 : MID + 8, back ? .92 : Math.PI, back ? 'You wake under the bell tower, alive and well.' : 'Back among the living.', () => { spirit = null; player.hp = 10; }); } },
];
for (const g of GATES) { // shimmering discs inside the rings
  g.disc = new THREE.Mesh(new THREE.CircleGeometry(2.75, 28), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(g.c) }, uOn: { value: 1 } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uTime,uOn;uniform vec3 uC;varying vec2 vU;${GLSL_NOISE}void main(){float r=length(vU),a=atan(vU.y,vU.x);float n=vn(vec2(sin(a)*2.+r*3.-uTime*.7,cos(a)*2.+uTime*.3)*1.6);float l=abs(fract(n*3.)-.5);float k=1.-smoothstep(.06,.12,l);gl_FragColor=vec4(mix(uC*.72,vec3(1.),k*.8),(.34+.5*k)*uOn);}` }));
  g.disc.position.set(g.x + .5, g.y + 2.5, g.z + .5); g.disc.renderOrder = 4; scene.add(g.disc);
}
function fall(who) {
  toast(`${who} got you. Do not be afraid.`, true); $('hurt').style.opacity = 1; player.hook = null;
  setTimeout(() => spectralArrival('The Spectral Land. The dead here are kind.', () => { player.hp = 10; spirit = { got: [] }; populateGhosts(freed); }), 1500);
}
/* arc hook: the Arclight skill */
const hookLine = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9dffd8 })); hookLine.visible = false; hookLine.frustumCulled = false; scene.add(hookLine);
function arcHook() {
  if (!skill(4)) return toast('Wake the Arclight dynamo to learn the arc hook.'); if (player.ride || player.hp <= 0) return; if (player.hook) { player.hook = null; return; }
  const h = raycast(eye, dir, 32); if (!h) return toast('Nothing in reach to hook.'); player.hook = { p: eye.clone().addScaledVector(dir, h.t), t: 1.8 }; sound('hook'); puff(player.hook.p.x, player.hook.p.y, player.hook.p.z, 0x9dffd8, 10);
}

/* ---------- first-person hand and third-person body ---------- */
const hand = new THREE.Group(); camera.add(hand); let me;
function buildHand() {
  while (hand.children.length) hand.remove(hand.children[0]); const c = [0xa9bd58, 0xaebcc4, 0x8fe0d2][blade];
  const m = model([[G.cyl(.05, .085, .42, 7), 0x24465f, [0, -.05, .2], [1.35, 0, 0]], [G.cyl(.054, .06, .09, 7), 0xd8432b, [0, -.01, .02], [1.35, 0, 0]], [G.ball(.055), 0xd9a274, [0, .01, -.05]], [G.cyl(.017, .02, .2, 6), INK, [0, .05, -.06], [-.35, 0, 0]], [G.cyl(.045, .045, .015, 8), 0xe0a34e, [0, .144, -.094], [-.35, 0, 0]], [G.box(.012, .55, .05), c, [0, .4, -.189], [-.35, 0, 0]], [G.box(.012, .13, .036), c, [0, .706, -.312], [-.55, 0, 0]]], toon, inkLine.clone());
  m.children[0].material.uniforms.uW.value = .005; hand.add(m); if (me) scene.remove(me); me = makePerson({ robe: 0x24465f, cape: 0x17395c, trim: 0xd8432b, skin: 0xd9a274, hat: 'cone', warden: true }); scene.add(me);
}
const pickBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0xfff6dc })); scene.add(pickBox);

/* ---------- player step ---------- */
const mv = V3(); let bob = 0, spawnT = 2, wasNight = false, saveT = 10;
function stepPlayer(dt) {
  const P = player, b = BLADES[blade]; for (const k of ['swing', 'star', 'dashCool', 'safe', 'dash', 'chill']) P[k] = Math.max(0, P[k] - dt); hit = Math.max(0, hit - dt);
  if (!locked && !touchy && lockFails) { if (mouse.x < .05) P.yaw += dt * 1.8; if (mouse.x > .95) P.yaw -= dt * 1.8; } // pointer lock refused: keep turning at the edges
  moveDir(mv); const alive = P.hp > 0;
  if (P.ride) {
    const k = P.ride; tmp.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)).multiplyScalar(mv.f > 0 ? 18 : 6); if (held.has('Space')) tmp.y += 7;
    const fl = hmap[clamp(k.p.x | 0, 0, W - 1) + clamp(k.p.z | 0, 0, D - 1) * W] + 3; if (k.p.y < fl) tmp.y = Math.max(tmp.y, 9); if (k.p.y > 78) tmp.y = Math.min(tmp.y, -2);
    if (k.p.x < 6 && tmp.x < 0 || k.p.x > W - 6 && tmp.x > 0) tmp.x = 0; if (k.p.z < 6 && tmp.z < 0 || k.p.z > D - 6 && tmp.z > 0) tmp.z = 0;
    const n = k.p.z - 246, s = 426 - k.p.z, w = k.p.x - 118; if (n > 0 && s > 0 && w > 0) { const m = Math.min(n, s, w); if (m === n) tmp.z = Math.min(tmp.z, m > 2 ? -4 : 0); else if (m === s) tmp.z = Math.max(tmp.z, m > 2 ? 4 : 0); else tmp.x = Math.min(tmp.x, m > 2 ? -4 : 0); } // the Spectral Land is not reached by wing
    k.v.lerp(tmp, Math.min(1, dt * 2.5)); P.p.copy(k.seat); P.v.set(0, 0, 0);
  } else if (alive) {
    P.wet = get(P.p.x | 0, (P.p.y + .45) | 0, P.p.z | 0) === B.WATER; P.run = mv.f > 0 ? Math.min(1, P.run + dt * .9) : 0;
    const sp = (P.wet ? 3.2 : 4.9 + P.run * 1.9) * (P.chill > 0 ? .5 : 1), grip = P.ground || P.onWater ? 13 : 5;
    if (P.chill > 0 && Math.random() < .3) puff(P.p.x, P.p.y + .8, P.p.z, 0xc8f0ff, 1, { g: 1, speed: .5 });
    if (P.dash > 0) { P.v.x = P.dashDir.x * 21; P.v.z = P.dashDir.z * 21; P.v.y = Math.max(P.v.y, 0); puff(P.p.x, P.p.y + .6, P.p.z, 0x24465f, 2, { g: 0, size: .22, life: .35 }); if (skill(2) && (!fires.length || fires[fires.length - 1].p.distanceTo(P.p) > .9)) fires.push({ p: P.p.clone(), t: 3.2 }); }
    else { const f = Math.min(1, dt * grip); P.v.x += (mv.x * sp - P.v.x) * f; P.v.z += (mv.z * sp - P.v.z) * f; }
    if (P.hook) {
      const k = P.hook; k.t -= dt; tmp.copy(k.p); tmp.y -= .9; tmp.sub(P.p); const L = tmp.length();
      if (L < 1.7 || k.t < 0 || P.wall && k.t < 1.7 && L < 4) { P.hook = null; P.v.y = Math.max(P.v.y, 8.5); P.jumps = 1; } else P.v.copy(tmp.multiplyScalar(24 / L));
    } else if (P.wet) { P.v.y += (held.has('Space') ? 14 : -5) * dt; P.v.y = clamp(P.v.y, -2.6, 4); P.jumps = 1; } else P.v.y -= 25 * dt;
    if (skill(0) && held.has('Space') && P.v.y < -2 && !P.wet) { P.v.y = -2; if (Math.random() < .3) puff(P.p.x, P.p.y + 1.6, P.p.z, 0xf0a8ae, 1, { g: 1, life: 1 }); }
    const y0 = P.p.y; moveBody(P, dt); dragonNudge(P, 2.5, dt); P.onWater = false; const wy = Math.floor(P.p.y), surf = wy + .88;
    if (skill(3) && P.v.y <= 0 && y0 >= surf - .02 && P.p.y <= surf && get(P.p.x | 0, wy, P.p.z | 0) === B.WATER && get(P.p.x | 0, wy + 1, P.p.z | 0) !== B.WATER) { P.p.y = surf; P.v.y = 0; P.onWater = true; if (mv.lengthSq() > .1 && Math.random() < .4) puff(P.p.x, P.p.y, P.p.z, 0xf7ecd0, 2, { size: .1 }); }
    if (P.ground || P.onWater) P.jumps = 0;
    if (P.ground && get(Math.floor(P.p.x), Math.floor(P.p.y - .1), Math.floor(P.p.z)) === B.SPRING) { P.v.y = 21.5; P.jumps = 1; sound('spring'); puff(P.p.x, P.p.y, P.p.z, 0xffc35c, 12, { g: 2 }); }
    if (zone === 2 && P.p.y < 10) spectralArrival('A cool hand catches your sleeve and sets you back on the grass.'); if (touchy && P.wall && P.ground && mv.lengthSq() > .2) P.v.y = 8;
    P.idle = (P.idle || 0) + dt; if (P.idle > 8 && P.hp < 10) P.hp = Math.min(10, P.hp + dt * (isNight() ? .15 : .4));
  }
  // camera
  const speed = Math.hypot(P.v.x, P.v.z); if (P.ground) bob += speed * dt * 1.7; camera.rotation.set(P.pitch, P.yaw, 0); camera.getWorldDirection(dir);
  eye.set(P.p.x, P.p.y + 1.56 + (gentle ? 0 : Math.sin(bob) * .035), P.p.z); const back = P.ride ? 19 : third ? 4.6 : 0; camera.position.copy(eye);
  if (back) { tmp.copy(dir).negate(); if (P.ride) camera.position.y += 3.5; const h = raycast(camera.position, tmp, back); camera.position.addScaledVector(tmp, h ? Math.max(.4, h.t - .3) : back); }
  me.visible = back > 0; hand.visible = !back; me.position.copy(P.p); me.rotation.y = P.ride ? dragon.yaw : P.yaw + Math.PI; swing(me, bob / 5, P.ride ? 0 : clamp(speed / 5, 0, 1)); if (P.swing > 0) me.arms[1].rotation.x = -2.4 + (.3 - P.swing) * 7;
  const s = P.swing / .3, sw = Math.sin(s * Math.PI); hand.position.set(.34 - sw * .22, -.36 + Math.sin(bob) * .012 + sw * .06, -.62 - sw * .12); hand.rotation.set(-sw * 1.05, .12 + sw * .5, -.12 + sw * .5);
  if (!alive || P.ride) { target = null; pickBox.visible = false; $('dig').setAttribute('stroke-dasharray', '0 95'); return; }
  hookLine.visible = !!P.hook; if (P.hook) { tmp.copy(eye); tmp.y -= .3; hookLine.position.copy(tmp).add(P.hook.p).multiplyScalar(.5); hookLine.scale.z = tmp.distanceTo(P.hook.p); hookLine.lookAt(P.hook.p); }
  // gather and place
  target = raycast(eye, dir, 5.4); const foe = aimHollow(3.9); pickBox.visible = !!target && !foe;
  if (target) { const q = DEF[target.id].box || [0, 0, 0, 1, 1, 1]; pickBox.position.set(target.x + (q[0] + q[3]) / 2, target.y + (q[1] + q[4]) / 2, target.z + (q[2] + q[5]) / 2); pickBox.scale.set(q[3] - q[0], q[4] - q[1], q[5] - q[2]); }
  let prog = 0;
  if (mouse.l && foe && P.swing <= .02) strike();
  else if (mouse.l && target && !foe && hit <= 0) {
    const k = target.x + ',' + target.y + ',' + target.z, hard = DEF[target.id].hard; if (k !== digKey) { digKey = k; dig = 0; } dig += dt * b.dig; prog = hard === Infinity ? 0 : dig / hard; if ((digSnd -= dt) < 0) { digSnd = .19; sound('dig'); puff(target.x + .5 + target.n[0] * .55, target.y + .5 + target.n[1] * .55, target.z + .5 + target.n[2] * .55, DEF[target.id].side, 2); } if (P.swing <= 0) P.swing = .26;
    if (prog >= 1) { breakBlock(target); dig = 0; digKey = ''; prog = 0; }
  } else { dig = 0; digKey = ''; }
  $('dig').setAttribute('stroke-dasharray', `${prog * 94.2} 95`); if (mouse.r && (placeT -= dt) <= 0) { placeT = .22; placeBlock(); }
}
function stepShots(dt) {
  for (let i = stars.length - 1; i >= 0; i--) {
    const s = stars[i], p = s.m.position; s.life -= dt; s.v.y -= 4 * dt; let dead = s.life < 0; const n = 3;
    for (let j = 0; j < n && !dead; j++) {
      p.addScaledVector(s.v, dt / n); const e = foes().find(e => Math.hypot(p.x - e.p.x, p.z - e.p.z) < (e.r || e.hw) + .3 && p.y > e.p.y - .1 && p.y < e.p.y + (e.top || e.h) + .3);
      if (e) { if (skill(1) && !(e.thaw > 0)) { e.frozen = e.lord ? 1 : 2.6; if (e.lord) e.thaw = 6; } hurtHollow(e, 2, s.v.x / 60, s.v.z / 60); sound('hit'); dead = true; } else if (DEF[get(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))].solid) { puff(p.x, p.y, p.z, 0xdfe6e8, 5); dead = true; }
    }
    s.m.rotation.y += dt * 26; if (dead) { scene.remove(s.m); stars.splice(i, 1); }
  }
  for (let i = fires.length - 1; i >= 0; i--) { const f = fires[i]; f.t -= dt; if (Math.random() < .5) puff(f.p.x, f.p.y + .2, f.p.z, pick([0xff8a3a, 0xffc35c, 0xd8432b]), 2, { g: -4, size: .2, speed: .7 }); for (const e of foes()) if (Math.hypot(e.p.x - f.p.x, e.p.z - f.p.z) < 1.3 + (e.lord ? e.r : 0) && Math.abs(e.p.y - f.p.y) < 2) e.burn = 1.6; if (f.t < 0) fires.splice(i, 1); }
}
function stepNight(dt) {
  if (zone === 2) return;
  const n = isNight(); if (n !== wasNight) { wasNight = n; if (mode === 'play') { toast(n ? 'Night. The Hollow Host rises, and the five Lampeaters walk the realms.' : 'Morning. The Host dissolves, and Carillon flies home to Hearthbell.', true); sound(n ? 'drum' : 'bell'); } }
  if (!n || (spawnT -= dt) > 0 || hollows.length >= (lords.some(e => e.angry) ? 2 : Math.min(8, 4 + lit.filter(Boolean).length)) || mode !== 'play') return; spawnT = rnd(3, 5.5);
  for (let i = 0; i < 10; i++) { const a = rnd(6.28), d = rnd(15, 27), x = player.p.x + Math.cos(a) * d, z = player.p.z + Math.sin(a) * d; if (x < 5 || z < 5 || x > W - 5 || z > D - 5 || zoneAt(x, z) === 2) continue; const y = zone === 3 ? floorBelow(x, player.p.y + 7, z) : hmap[(x | 0) + (z | 0) * W] + 1; if (get(x | 0, y, z | 0) || get(x | 0, y + 1, z | 0) || Math.abs(y - player.p.y) > 14 || lanternNear(x, y, z, 7.5)) continue; const r = Math.random(); return spawnHollow(r < .5 ? 'murk' : r < .8 ? 'lank' : 'drummer', x, y, z); }
}

/* ---------- main loop ---------- */
let last = 0, orbit = .75;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; update(dt); renderer.render(scene, camera);
}
function update(dt) {
  const paused = mode === 'pause' || mode === 'craft'; if (paused) return;
  zone = mode === 'title' ? 0 : zoneAt(player.p.x, player.p.z);
  if (mode === 'title') { orbit += dt * (gentle ? 0 : .03); me.visible = hand.visible = pickBox.visible = false; camera.position.set(MID + Math.cos(orbit) * 40, 35, MID + Math.sin(orbit) * 40); camera.lookAt(MID, 25.5, MID); eye.copy(camera.position); }
  else { if (zone !== 2) time = (time + dt / CYCLE) % 1; stepPlayer(dt); findPrompt(); if (talking && talking.f.p.distanceTo(player.p) > 5.5 || talking && talking.f.away) { talking.f.talking = false; talking = null; $('talk').hidden = true; } drawHud(dt); music(dt); if ((saveT -= dt) < 0) { saveT = 12; save(); } }
  stepSky(dt); stepNight(dt); const n = isNight(), who = mode === 'title' ? ghost : player; stepFolk(dt, n, who); stepHollows(dt, n, player, hooks); stepLords(dt, n, who === ghost ? ghost : player, zone, hooks); stepDragon(dt, n, who, zone !== 2, hooks); stepBolts(dt); stepScenery(dt, U.uTime.value, zone); stepShots(dt); stepParticles(dt); stepMotes(dt, camera.position, U.uTime.value, U.uNight.value);
  U.uEye.value.copy(camera.position); dome.position.copy(camera.position); $('wet').style.opacity = mode === 'play' && get(Math.floor(camera.position.x), Math.floor(camera.position.y - .1), Math.floor(camera.position.z)) === B.WATER ? .45 : 0;
  for (const g of GATES) { g.disc.visible = (g.zone === 2) === (zone === 2); g.disc.material.uniforms.uOn.value = g.zone === 2 && spirit && spirit.got.length < 3 ? .3 : 1; }
  buildSome(camera.position.x, camera.position.z, 7); for (const c of chunks) { const v = Math.hypot(c.cx * CS + 8 - camera.position.x, c.cz * CS + 8 - camera.position.z) < 132 && (zoneAt(c.cx * CS, c.cz * CS) === 2) === (zone === 2); if (c.mesh) c.mesh.visible = v; if (c.water) c.water.visible = v; }
}
const ghost = { p: V3(MID, 20, MID + 14), v: V3(), hp: 0 };
function start(hot) {
  let s = hot && hot.seed ? hot : null; if (!s) try { s = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { s = null; }
  setTimeout(() => { addDragon(); addLords(); buildScenery(); loadWorld(s && s.seed ? s : null); buildHand(); buildSome(MID, MID, 900); $('play').disabled = false; $('play').textContent = s && s.seed ? 'Continue' : 'Begin'; $('fresh').hidden = !(s && s.seed); requestAnimationFrame(frame); }, 30);
}
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
const hotApi = window.claude && window.claude.hot; if (hotApi && hotApi.snapshot) hotApi.snapshot(() => mode === 'title' ? {} : state());
if (hotApi && hotApi.ready) hotApi.ready(start); else start(hotApi && hotApi.data);
