/* Night Shift: one canvas. A hazard trefoil with a Cherenkov core, and a chain reaction
   of neutrons around it. Scroll moves it between scenes: hero → side → dim → join. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;

requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('in')));
const top = $('.top');

/* ---------- canvas ---------- */
const cv = $('#core'), x = cv.getContext('2d');
let W, H, dpr, phone, atoms = [], ns = [], flashes = [];
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function size() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = cv.clientHeight || innerHeight; phone = W < 760;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = rng(11);
  // a loose field of nuclei across the screen
  atoms = Array.from({ length: phone ? 70 : 150 }, () => ({ x: r() * W, y: r() * H, cool: 0, s: .6 + r() * 1.2 }));
}
addEventListener('resize', size);

/* scene targets */
const SC = {
  hero:  () => phone ? { cx: .5, cy: .3, R: .4 * W, a: 1, fire: 1 } : { cx: .76, cy: .36, R: .29 * Math.min(W, H * 1.3), a: 1, fire: 1 },
  side:  () => phone ? { cx: .95, cy: .22, R: .34 * W, a: .35, fire: .6 } : { cx: .93, cy: .5, R: .36 * H, a: .55, fire: .7 },
  dim:   () => ({ cx: .5, cy: .5, R: .6 * Math.min(W, H), a: .1, fire: .25 }),
  join:  () => phone ? { cx: .85, cy: .12, R: .28 * W, a: .5, fire: 1 } : { cx: .78, cy: .52, R: .28 * Math.min(W, H * 1.3), a: 1, fire: 1 }
};
let scene = 'hero', S = null;
function target() { return SC[scene](); }

const sections = $$('[data-scene]');
function onScroll() {
  top.classList.toggle('solid', scrollY > innerHeight * .5);
  const mid = innerHeight * .5;
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) scene = s.dataset.scene; }
  if (scrollY < innerHeight * .4) scene = 'hero';
}
addEventListener('scroll', onScroll, { passive: true });

/* ---------- trefoil ---------- */
function blade(R, a) {
  const r1 = R * .355, r2 = R;
  x.beginPath();
  x.arc(0, 0, r2, a - Math.PI / 6, a + Math.PI / 6);
  x.arc(0, 0, r1, a + Math.PI / 6, a - Math.PI / 6, true);
  x.closePath();
}
function drawTrefoil(cx, cy, R, rot, alpha, t, pulse) {
  x.save(); x.translate(cx, cy); x.globalAlpha = alpha;
  // Cherenkov glow
  let g = x.createRadialGradient(0, 0, 0, 0, 0, R * 1.9);
  g.addColorStop(0, `rgba(47,123,255,${.55 * pulse})`); g.addColorStop(.35, `rgba(47,123,255,${.18 * pulse})`); g.addColorStop(1, 'rgba(47,123,255,0)');
  x.fillStyle = g; x.fillRect(-R * 2, -R * 2, R * 4, R * 4);
  // gauge ring
  x.save(); x.rotate(-rot * .6);
  x.strokeStyle = 'rgba(255,212,0,.55)'; x.lineWidth = Math.max(1, R * .008);
  x.beginPath(); x.arc(0, 0, R * 1.16, 0, TAU); x.stroke();
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * TAU, l = i % 6 ? R * .03 : R * .07;
    x.beginPath(); x.moveTo(Math.cos(a) * R * 1.16, Math.sin(a) * R * 1.16); x.lineTo(Math.cos(a) * (R * 1.16 + l), Math.sin(a) * (R * 1.16 + l)); x.stroke();
  }
  x.restore();
  x.rotate(rot);
  // extruded depth
  for (let d = 6; d >= 1; d--) {
    x.save(); x.translate(d * R * .006, d * R * .009);
    x.fillStyle = d > 1 ? '#5C4A00' : '#8A6F00';
    for (let k = 0; k < 3; k++) { blade(R, Math.PI / 2 + k * TAU / 3); x.fill(); }
    x.beginPath(); x.arc(0, 0, R * .25, 0, TAU); x.fill();
    x.restore();
  }
  // blades
  g = x.createLinearGradient(-R, -R, R, R);
  g.addColorStop(0, '#FFF07A'); g.addColorStop(.5, '#FFD400'); g.addColorStop(1, '#E3B200');
  x.fillStyle = g;
  for (let k = 0; k < 3; k++) { blade(R, Math.PI / 2 + k * TAU / 3); x.fill(); }
  // machined grooves
  x.strokeStyle = 'rgba(10,10,10,.22)'; x.lineWidth = Math.max(1, R * .006);
  for (let k = 0; k < 3; k++) for (const f of [.55, .72, .88]) {
    const a = Math.PI / 2 + k * TAU / 3;
    x.beginPath(); x.arc(0, 0, R * f, a - Math.PI / 6 + .03, a + Math.PI / 6 - .03); x.stroke();
  }
  // core: the moon, lit from below by the pool
  x.rotate(-rot);
  const cr = R * .25;
  x.fillStyle = '#0A0A0A'; x.beginPath(); x.arc(0, 0, cr, 0, TAU); x.fill();
  x.save(); x.beginPath(); x.arc(0, 0, cr * .92, 0, TAU); x.clip();
  g = x.createRadialGradient(0, cr * .6, 0, 0, cr * .6, cr * 1.4);
  g.addColorStop(0, '#CFEFFF'); g.addColorStop(.4, '#2F7BFF'); g.addColorStop(1, '#0B2A66');
  x.fillStyle = g; x.fillRect(-cr, -cr, cr * 2, cr * 2);
  x.fillStyle = '#0A0A0A'; x.beginPath(); x.arc(0, -cr * .5, cr * .93, 0, TAU); x.fill();
  x.restore();
  x.strokeStyle = '#FFD400'; x.lineWidth = Math.max(1.5, R * .014); x.beginPath(); x.arc(0, 0, cr, 0, TAU); x.stroke();
  x.restore();
}

/* ---------- chain reaction ---------- */
let lastEmit = 0;
function emit(cx, cy, n, sp) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = (sp || 1) * (140 + Math.random() * 160);
    ns.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 1.6 + Math.random() * 1.4 });
  }
}
function stepParticles(dt, cx, cy, R, fire, now) {
  if (!RM && now - lastEmit > 90 / Math.max(fire, .05) && ns.length < 260) { emit(cx, cy, 1, 1); lastEmit = now; }
  for (const a of atoms) a.cool = Math.max(0, a.cool - dt);
  for (let i = ns.length - 1; i >= 0; i--) {
    const p = ns[i]; p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life > p.max || p.x < -50 || p.x > W + 50 || p.y < -50 || p.y > H + 50) { ns.splice(i, 1); continue; }
    if (Math.hypot(p.x - cx, p.y - cy) < R * 1.1) continue;   // nothing splits inside the core
    for (const a of atoms) {
      if (a.cool > 0) continue;
      if (Math.abs(a.x - p.x) < 7 && Math.abs(a.y - p.y) < 7) {
        a.cool = 3.5; flashes.push({ x: a.x, y: a.y, t: 0 });
        if (ns.length < 260) emit(a.x, a.y, Math.random() < fire ? 2 : 1, .8);
        ns.splice(i, 1); break;
      }
    }
  }
}
function drawParticles(dt, alpha) {
  // nuclei
  for (const a of atoms) {
    x.fillStyle = a.cool > 0 ? `rgba(143,211,255,${.15 + .5 * (a.cool / 3.5)})` : 'rgba(242,240,234,.16)';
    x.beginPath(); x.arc(a.x, a.y, a.s * (a.cool > 0 ? 1.8 : 1.2), 0, TAU); x.fill();
  }
  // flashes
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i]; f.t += dt; if (f.t > .6) { flashes.splice(i, 1); continue; }
    const k = f.t / .6, r = 4 + k * 26;
    x.strokeStyle = `rgba(143,211,255,${(1 - k) * .8 * alpha})`; x.lineWidth = 1.5;
    x.beginPath(); x.arc(f.x, f.y, r, 0, TAU); x.stroke();
    x.fillStyle = `rgba(255,255,255,${(1 - k) * alpha})`; x.beginPath(); x.arc(f.x, f.y, 2.5 * (1 - k) + 1, 0, TAU); x.fill();
  }
  // neutrons as streaks
  x.lineCap = 'round';
  for (const p of ns) {
    const fade = 1 - p.life / p.max;
    x.strokeStyle = `rgba(143,211,255,${fade * alpha})`; x.lineWidth = 1.6;
    x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); x.stroke();
  }
}

/* ---------- loop ---------- */
let rot = 0, prev = performance.now();
const born = prev;
function frame(now) {
  const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  const t = (now - born) / 1000;
  const T = target();
  if (!S) S = { ...T, a: 0 };
  const e = RM ? 1 : 1 - Math.pow(.001, dt);   // frame-rate independent easing
  for (const k of ['cx', 'cy', 'R', 'a', 'fire']) S[k] = lerp(S[k], T[k], e);
  const intro = RM ? 1 : clamp((t - .2) / 1.4), ie = 1 - Math.pow(1 - intro, 3);
  rot += dt * (RM ? 0 : .12 + .25 * S.fire);
  const cx = S.cx * W, cy = S.cy * H, R = S.R * (.7 + .3 * ie);

  x.fillStyle = '#0A0A0A'; x.fillRect(0, 0, W, H);
  stepParticles(dt, cx, cy, R, S.fire, now);
  drawParticles(dt, .4 + .6 * S.a);
  drawTrefoil(cx, cy, R, rot + (1 - ie) * -1.2, S.a * ie, t, RM ? 1 : .85 + .15 * Math.sin(t * 2.1));

  if (!document.hidden) requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { prev = performance.now(); requestAnimationFrame(frame); } });

/* ---------- reveal on view: bars, counters, log ---------- */
$$('.bars').forEach(ol => ol.style.setProperty('--max', ol.dataset.max));
function countUp(el) {
  const to = +el.dataset.to, dp = +(el.dataset.dp || 0), comma = el.dataset.fmt === 'comma';
  const fmt = v => comma ? Math.round(v).toLocaleString('en-GB') : v.toFixed(dp);
  if (RM) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 1600;
  (function step(now) { const p = clamp((now - t0) / dur), k = 1 - Math.pow(1 - p, 4); el.textContent = fmt(to * k); if (p < 1) requestAnimationFrame(step); })(t0);
}
const io = new IntersectionObserver(es => es.forEach(en => {
  if (!en.isIntersecting) return;
  const el = en.target; io.unobserve(el);
  if (el.classList.contains('count')) countUp(el); else el.classList.add('on');
}), { threshold: .35 });
$$('.bars, .count, .log li').forEach(el => io.observe(el));

/* ---------- join ---------- */
const form = $('#joinForm'), done = $('#done');
const fmsg = $('.form-msg', form), fbtn = $('.submit', form), nameIn = $('#j-name'), emailIn = $('#j-email'), consent = form.elements.consent;
const say = (t, ok) => { fmsg.textContent = t; fmsg.classList.toggle('ok', !!ok); };
form.addEventListener('submit', async ev => {
  ev.preventDefault();
  if (form.elements.website.value) return;   // honeypot
  const email = emailIn.value.trim(), first = nameIn.value.trim();
  const bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  emailIn.classList.toggle('err', bad); consent.closest('label').classList.toggle('err', !consent.checked);
  if (bad) { say('Please enter a valid email address.'); emailIn.focus(); return; }
  if (!consent.checked) { say('Please tick the box so we can email you.'); consent.focus(); return; }
  if (!window.empDb || !window.empDb.ready) { say('Sign-ups open very soon. Nothing has been saved.'); return; }
  const consentText = $('.consent-text', form).textContent.replace(/\s+/g, ' ').trim();
  fbtn.disabled = true; say('Clocking you on…', 1);
  try { await window.empDb.join(email, first, consentText); }
  catch (_) { fbtn.disabled = false; say("Something went wrong and you weren't signed up. Please try again in a minute."); return; }
  fbtn.disabled = false; say('');
  const name = first.split(' ')[0];
  $('h3', done).textContent = name ? `${name}, you're on the shift.` : "You're on the shift.";
  form.hidden = true; done.hidden = false;
  if (S && !RM) emit(S.cx * W, S.cy * H, 40, 1.4);   // your own chain reaction
  if (total !== null) { total += 1; tN.textContent = total.toLocaleString('en-GB'); }
});
const url = location.origin + location.pathname, msg = 'Clean power that never clocks off. I just joined the Night Shift:';
$('#shareBtn').addEventListener('click', () => navigator.share ? navigator.share({ title: 'Night Shift', text: msg, url }).catch(() => {}) : navigator.clipboard.writeText(url));
$('#waBtn').href = 'https://wa.me/?text=' + encodeURIComponent(msg + ' ' + url);
$('#copyBtn').addEventListener('click', e => navigator.clipboard.writeText(url).then(() => { e.target.textContent = 'Copied'; }));

/* ---------- counter (sign-ups before this hour, rounded down to 10) ---------- */
const tally = $('#tally'), tN = $('#tallyN');
let total = null;
if (window.empDb && window.empDb.ready && window.empDb.count) {
  window.empDb.count().then(n => {
    if (typeof n !== 'number' || n < 10) return;
    total = n; tN.textContent = n.toLocaleString('en-GB'); tally.hidden = false;
  }).catch(() => {});
}

size(); onScroll(); requestAnimationFrame(frame);
})();
